import type { CurrencyCode } from '../i18n/types';

export type IncomeType = 'fixed' | 'variable';
export type TransactionType = 'income' | 'expense';
export type ProPlan = 'weekly' | 'monthly' | 'yearly';

export type TransactionCategory =
  | 'salary'
  | 'freelance'
  | 'food'
  | 'shopping'
  | 'clothing'
  | 'bills'
  | 'transport'
  | 'health'
  | 'entertainment'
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
  category: DebtCategory;
  totalAmount: number;
  totalInstallments: number;
  paidInstallments: number;
  dueDay: number; // 1-31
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
export type StatsPeriod = 'month' | '3months' | 'all';
export type DebtSort = 'due_soon' | 'due_late' | 'amount_high' | 'amount_low';
