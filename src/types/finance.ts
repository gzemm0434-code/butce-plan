import type { CurrencyCode } from '../i18n/types';

export type IncomeType = 'fixed' | 'variable';
export type TransactionType = 'income' | 'expense';
export type ProPlan = 'weekly' | 'monthly' | 'yearly';

export type TransactionCategory =
  | 'rent'
  | 'debt_loan'
  | 'bills'
  | 'groceries'
  | 'clothing'
  | 'transport'
  | 'food'
  | 'entertainment'
  | 'health'
  | 'salary'
  | 'bonus'
  | 'rent_income'
  | 'side_income'
  | 'investment'
  | 'freelance'
  | 'extra_job'
  | 'scholarship'
  | 'shopping'
  | 'education'
  | 'other';

export interface Transaction {
  id: string;
  title: string;
  category: TransactionCategory;
  type: TransactionType;
  amount: number;
  date: string; // ISO string
  pending: boolean;
  note?: string;
}

export type DebtCategory = 'loan' | 'credit_card' | 'personal';
export type DebtStatus = 'active' | 'paid' | 'overdue';

export interface Debt {
  id: string;
  name: string;
  bankName?: string;
  description?: string;
  category: DebtCategory;
  totalAmount: number;
  totalInstallments: number;
  paidInstallments: number;
  dueDay: number; // 1-31
  startDate?: string; // ISO string
  pending?: boolean;
  createdAt: string;
}

export interface UserProfile {
  fullName: string;
  monthlySalary: number;
  currency: CurrencyCode;
  incomeType: IncomeType;
  salaryDay: number; // 1-31
  onboardingCompleted: boolean;
  isPro: boolean;
  proPlan?: ProPlan;
  privacyMode: boolean;
  notificationsEnabled: boolean;
}

export interface FinanceState {
  profile: UserProfile;
  transactions: Transaction[];
  debts: Debt[];
}

export type MainTab = 'home' | 'stats' | 'debts' | 'settings';
export type StatsPeriod = 'all' | 'month' | '3months' | '1year';
export type DebtSort =
  | 'due_soon'
  | 'due_late'
  | 'amount_low'
  | 'amount_high'
  | 'installments_low'
  | 'installments_high';

export type AppOverlay =
  | { type: 'add_chooser' }
  | { type: 'add_expense' }
  | { type: 'add_income' }
  | { type: 'add_debt' }
  | { type: 'all_transactions' }
  | { type: 'tx_detail'; transactionId: string; returnTo: 'home' | 'all_transactions' };
