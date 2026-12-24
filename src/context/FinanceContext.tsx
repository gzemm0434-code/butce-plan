import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CurrencyCode, LanguageCode } from '../i18n';
import { translate } from '../i18n';
import type {
  Debt,
  DebtCategory,
  FinanceState,
  IncomeType,
  ProPlan,
  Transaction,
  TransactionCategory,
  TransactionType,
  UserProfile,
} from '../types/finance';
import {
  buildPaymentDayTransactions,
  computeUpdatedPendingSalaryDate,
  daysInMonth,
  generateId,
  getMonthlyInstallment,
} from '../utils/finance';

const STORAGE_STATE_KEY = '@mobilcuzdanim_state_v1';

const defaultProfile: UserProfile = {
  fullName: '',
  monthlySalary: 50000,
  currency: 'TRY',
  incomeType: 'fixed',
  salaryDay: 6,
  onboardingCompleted: false,
  isPro: false,
  privacyMode: false,
  notificationsEnabled: true,
};

const defaultState: FinanceState = {
  profile: defaultProfile,
  transactions: [],
  debts: [],
};

export interface AddTransactionInput {
  title: string;
  category: TransactionCategory;
  type: TransactionType;
  amount: number;
  date: string;
  pending: boolean;
  note?: string;
}

interface AddDebtInput {
  name: string;
  bankName?: string;
  description?: string;
  category: DebtCategory;
  totalAmount: number;
  totalInstallments: number;
  paidInstallments: number;
  dueDay: number;
  startDate?: string;
  pending?: boolean;
}

interface FinanceContextValue {
  hydrated: boolean;
  profile: UserProfile;
  transactions: Transaction[];
  debts: Debt[];
  completeOnboarding: (
    data: {
      fullName: string;
      monthlySalary: number;
      currency: CurrencyCode;
      incomeType: IncomeType;
      salaryDay: number;
    },
    lang: LanguageCode
  ) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  togglePrivacyMode: () => void;
  toggleNotifications: () => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  activatePro: (plan: ProPlan) => void;
  syncProStatus: (isPro: boolean, plan?: ProPlan) => void;
  addTransaction: (input: AddTransactionInput) => void;
  addTransactions: (inputs: AddTransactionInput[]) => void;
  updateTransaction: (id: string, patch: Partial<Omit<Transaction, 'id'>>) => void;
  completePendingTransaction: (id: string) => void;
  deleteTransaction: (id: string) => void;
  addDebt: (input: AddDebtInput) => void;
  activatePendingDebt: (id: string) => void;
  payDebtInstallment: (id: string, recordAsExpense: boolean, lang: LanguageCode) => void;
  undoDebtInstallment: (id: string) => void;
  deleteDebt: (id: string) => void;
  resetAllData: () => void;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<FinanceState>(defaultState);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_STATE_KEY)
      .then((raw) => {
        if (!active) return;
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<FinanceState>;
          setState({
            profile: { ...defaultProfile, ...(parsed.profile ?? {}) },
            transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
            debts: Array.isArray(parsed.debts) ? parsed.debts : [],
          });
        }
      })
      .catch(() => {
        // Keep clean default state
      })
      .finally(() => {
        if (active) setHydrated(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(STORAGE_STATE_KEY, JSON.stringify(state)).catch(() => {
      // Ignore persistence failures
    });
  }, [state, hydrated]);

  const value = useMemo<FinanceContextValue>(() => {
    return {
      hydrated,
      profile: state.profile,
      transactions: state.transactions,
      debts: state.debts,

      completeOnboarding: (data, lang) => {
        setState((prev) => {
          const nextProfile: UserProfile = {
            ...prev.profile,
            ...data,
            onboardingCompleted: true,
          };

          const seededTransactions: Transaction[] = [];
          if (
            data.incomeType === 'fixed' &&
            data.monthlySalary > 0 &&
            prev.transactions.length === 0
          ) {
            const salaryTitle = translate(lang, 'sample_salary');
            const generated = buildPaymentDayTransactions({
              title: salaryTitle,
              category: 'salary',
              type: 'income',
              amount: data.monthlySalary,
              paymentDay: data.salaryDay,
            });
            for (const item of generated) {
              seededTransactions.push({ id: generateId('tx'), ...item });
            }
          }

          // Never delete or overwrite existing transactions
          return {
            ...prev,
            profile: nextProfile,
            transactions: prev.transactions.length > 0 ? prev.transactions : seededTransactions,
          };
        });
      },

      updateProfile: (patch) => {
        setState((prev) => {
          const nextProfile: UserProfile = { ...prev.profile, ...patch };
          const salaryAmountChanged = patch.monthlySalary !== undefined;
          const salaryDayChanged = patch.salaryDay !== undefined;

          if (!salaryAmountChanged && !salaryDayChanged) {
            return {
              ...prev,
              profile: nextProfile,
            };
          }

          const now = new Date();
          const hasCurrentMonthCompletedSalary = prev.transactions.some((tx) => {
            if (tx.pending || tx.type !== 'income' || tx.category !== 'salary') return false;
            const d = new Date(tx.date);
            return (
              !Number.isNaN(d.getTime()) &&
              d.getFullYear() === now.getFullYear() &&
              d.getMonth() === now.getMonth()
            );
          });

          const nextSalary = nextProfile.monthlySalary;
          const nextSalaryDay = nextProfile.salaryDay;

          const nextTransactions = prev.transactions.map((tx) => {
            if (!tx.pending || tx.type !== 'income' || tx.category !== 'salary') {
              return tx;
            }
            return {
              ...tx,
              amount: salaryAmountChanged && nextSalary > 0 ? nextSalary : tx.amount,
              date: salaryDayChanged
                ? computeUpdatedPendingSalaryDate(
                    tx.date,
                    nextSalaryDay,
                    hasCurrentMonthCompletedSalary,
                    now
                  )
                : tx.date,
            };
          });

          return {
            ...prev,
            profile: nextProfile,
            transactions: nextTransactions,
          };
        });
      },

      togglePrivacyMode: () => {
        setState((prev) => ({
          ...prev,
          profile: { ...prev.profile, privacyMode: !prev.profile.privacyMode },
        }));
      },

      toggleNotifications: () => {
        setState((prev) => ({
          ...prev,
          profile: { ...prev.profile, notificationsEnabled: !prev.profile.notificationsEnabled },
        }));
      },

      setNotificationsEnabled: (enabled) => {
        setState((prev) => {
          if (prev.profile.notificationsEnabled === enabled) return prev;
          return {
            ...prev,
            profile: { ...prev.profile, notificationsEnabled: enabled },
          };
        });
      },

      activatePro: (plan) => {
        setState((prev) => ({
          ...prev,
          profile: { ...prev.profile, isPro: true, proPlan: plan },
        }));
      },

      syncProStatus: (isPro, plan) => {
        setState((prev) => ({
          ...prev,
          profile: {
            ...prev.profile,
            isPro,
            proPlan: isPro ? (plan ?? prev.profile.proPlan ?? 'yearly') : undefined,
          },
        }));
      },

      addTransaction: (input) => {
        const tx: Transaction = {
          id: generateId('tx'),
          ...input,
        };
        setState((prev) => ({
          ...prev,
          transactions: [tx, ...prev.transactions],
        }));
      },

      addTransactions: (inputs) => {
        if (inputs.length === 0) return;
        const created: Transaction[] = inputs.map((item) => ({
          id: generateId('tx'),
          ...item,
        }));
        // Strictly append; never remove existing recent or pending transactions
        setState((prev) => ({
          ...prev,
          transactions: [...created, ...prev.transactions],
        }));
      },

      updateTransaction: (id, patch) => {
        setState((prev) => ({
          ...prev,
          transactions: prev.transactions.map((tx) =>
            tx.id === id ? { ...tx, ...patch, id: tx.id } : tx
          ),
        }));
      },

      completePendingTransaction: (id) => {
        setState((prev) => ({
          ...prev,
          transactions: prev.transactions.map((tx) =>
            tx.id === id ? { ...tx, pending: false, date: new Date().toISOString() } : tx
          ),
        }));
      },

      deleteTransaction: (id) => {
        setState((prev) => ({
          ...prev,
          transactions: prev.transactions.filter((tx) => tx.id !== id),
        }));
      },

      addDebt: (input) => {
        let computedStart = input.startDate;
        if (input.pending && !computedStart) {
          const now = new Date();
          const nextMonth = now.getMonth() + 1;
          const nextYear = nextMonth > 11 ? now.getFullYear() + 1 : now.getFullYear();
          const normalized = nextMonth % 12;
          const clampedDay = Math.min(Math.max(1, input.dueDay), daysInMonth(nextYear, normalized));
          computedStart = new Date(nextYear, normalized, clampedDay, 9, 0, 0, 0).toISOString();
        }
        const debt: Debt = {
          id: generateId('debt'),
          ...input,
          startDate: computedStart,
          pending: Boolean(input.pending),
          createdAt: new Date().toISOString(),
        };
        setState((prev) => ({
          ...prev,
          debts: [debt, ...prev.debts],
        }));
      },

      activatePendingDebt: (id) => {
        setState((prev) => ({
          ...prev,
          debts: prev.debts.map((d) => (d.id === id ? { ...d, pending: false } : d)),
        }));
      },

      payDebtInstallment: (id, recordAsExpense, _lang) => {
        setState((prev) => {
          const target = prev.debts.find((d) => d.id === id);
          if (!target || target.paidInstallments >= target.totalInstallments) {
            return prev;
          }
          const updatedDebts = prev.debts.map((d) =>
            d.id === id ? { ...d, paidInstallments: d.paidInstallments + 1 } : d
          );
          const roundedInstallment = Math.round(getMonthlyInstallment(target) * 100) / 100;
          const nextTransactions = recordAsExpense
            ? [
                {
                  id: generateId('tx'),
                  title: target.name,
                  category: 'debt_loan' as TransactionCategory,
                  type: 'expense' as TransactionType,
                  amount: roundedInstallment,
                  date: new Date().toISOString(),
                  pending: false,
                  note: target.bankName,
                },
                ...prev.transactions,
              ]
            : prev.transactions;

          return {
            ...prev,
            debts: updatedDebts,
            transactions: nextTransactions,
          };
        });
      },

      undoDebtInstallment: (id) => {
        setState((prev) => ({
          ...prev,
          debts: prev.debts.map((d) => {
            if (d.id !== id) return d;
            // Completed debts only allow Delete and Plan viewing
            if (d.paidInstallments >= d.totalInstallments) return d;
            return { ...d, paidInstallments: Math.max(0, d.paidInstallments - 1) };
          }),
        }));
      },

      deleteDebt: (id) => {
        setState((prev) => ({
          ...prev,
          debts: prev.debts.filter((d) => d.id !== id),
        }));
      },

      resetAllData: () => {
        setState(defaultState);
        void AsyncStorage.removeItem(STORAGE_STATE_KEY).catch(() => {
          // Ignore storage removal errors
        });
      },
    };
  }, [state, hydrated]);

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
};

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) {
    throw new Error('useFinance must be used within FinanceProvider');
  }
  return ctx;
}
