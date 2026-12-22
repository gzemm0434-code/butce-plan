import type { CurrencyCode, LanguageCode, TranslationKey } from '../i18n';
import { translate } from '../i18n';
import type { Debt, DebtStatus, Transaction, TransactionCategory } from '../types/finance';

export const EXPENSE_CATEGORIES: TransactionCategory[] = [
  'food',
  'shopping',
  'clothing',
  'bills',
  'transport',
  'health',
  'entertainment',
  'education',
  'other',
];

export const INCOME_CATEGORIES: TransactionCategory[] = ['salary', 'freelance', 'other'];

export function getCategoryIcon(category: TransactionCategory): string {
  switch (category) {
    case 'salary':
      return 'wallet-outline';
    case 'freelance':
      return 'trending-up-outline';
    case 'food':
      return 'restaurant-outline';
    case 'shopping':
      return 'cart-outline';
    case 'clothing':
      return 'shirt-outline';
    case 'bills':
      return 'receipt-outline';
    case 'transport':
      return 'car-outline';
    case 'health':
      return 'medkit-outline';
    case 'entertainment':
      return 'game-controller-outline';
    case 'education':
      return 'school-outline';
    default:
      return 'pricetag-outline';
  }
}

export function getCategoryLabelKey(category: TransactionCategory): TranslationKey {
  return `cat_${category}` as TranslationKey;
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function computeNextSalaryDate(salaryDay: number, referenceDate = new Date()): Date {
  const safeDay = Math.min(31, Math.max(1, Math.floor(salaryDay)));
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();
  const todayDay = referenceDate.getDate();

  const currentMonthDay = Math.min(safeDay, daysInMonth(year, month));
  if (currentMonthDay > todayDay) {
    return new Date(year, month, currentMonthDay, 9, 0, 0, 0);
  }

  const nextMonth = month + 1;
  const nextYear = nextMonth > 11 ? year + 1 : year;
  const normalizedMonth = nextMonth % 12;
  const nextMonthDay = Math.min(safeDay, daysInMonth(nextYear, normalizedMonth));
  return new Date(nextYear, normalizedMonth, nextMonthDay, 9, 0, 0, 0);
}

export function getMonthlyInstallment(debt: Debt): number {
  if (debt.totalInstallments <= 0) return debt.totalAmount;
  return debt.totalAmount / debt.totalInstallments;
}

export function getPaidDebtAmount(debt: Debt): number {
  const paidRatio = Math.min(1, Math.max(0, debt.paidInstallments / Math.max(1, debt.totalInstallments)));
  return debt.totalAmount * paidRatio;
}

export function getRemainingDebtAmount(debt: Debt): number {
  return Math.max(0, debt.totalAmount - getPaidDebtAmount(debt));
}

export function getDebtStatus(debt: Debt, referenceDate = new Date()): DebtStatus {
  if (debt.paidInstallments >= debt.totalInstallments) {
    return 'paid';
  }
  const todayDay = referenceDate.getDate();
  if (debt.dueDay < todayDay && debt.paidInstallments === 0) {
    return 'overdue';
  }
  return 'active';
}

export function daysUntilDue(dueDay: number, referenceDate = new Date()): number {
  const today = referenceDate.getDate();
  if (dueDay >= today) {
    return dueDay - today;
  }
  const dim = daysInMonth(referenceDate.getFullYear(), referenceDate.getMonth());
  return dim - today + dueDay;
}

export function getCurrencyScale(currency: CurrencyCode): number {
  switch (currency) {
    case 'TRY':
      return 1;
    case 'JPY':
      return 8;
    case 'KRW':
      return 75;
    case 'SEK':
    case 'NOK':
      return 0.8;
    case 'DKK':
      return 0.6;
    default:
      return 0.1;
  }
}

export function createSampleData(
  currency: CurrencyCode,
  salaryDay: number,
  lang: LanguageCode
): { transactions: Transaction[]; debts: Debt[] } {
  const now = new Date();
  const scale = getCurrencyScale(currency);
  const roundAmt = (val: number) =>
    currency === 'JPY' || currency === 'KRW'
      ? Math.round((val * scale) / 100) * 100
      : Math.round(val * scale);

  const dayAgo = (days: number) => {
    const d = new Date(now);
    d.setDate(now.getDate() - days);
    return d.toISOString();
  };

  const nextSalary = computeNextSalaryDate(salaryDay, now).toISOString();

  const transactions: Transaction[] = [
    {
      id: generateId('tx'),
      title: translate(lang, 'sample_salary'),
      category: 'salary',
      type: 'income',
      amount: roundAmt(50000),
      date: dayAgo(10),
      pending: false,
    },
    {
      id: generateId('tx'),
      title: translate(lang, 'sample_groceries'),
      category: 'food',
      type: 'expense',
      amount: roundAmt(3200),
      date: dayAgo(5),
      pending: false,
    },
    {
      id: generateId('tx'),
      title: translate(lang, 'sample_clothing'),
      category: 'clothing',
      type: 'expense',
      amount: roundAmt(1500),
      date: dayAgo(3),
      pending: false,
    },
    {
      id: generateId('tx'),
      title: translate(lang, 'sample_bills'),
      category: 'bills',
      type: 'expense',
      amount: roundAmt(1850),
      date: dayAgo(2),
      pending: false,
    },
    {
      id: generateId('tx'),
      title: translate(lang, 'sample_coffee'),
      category: 'food',
      type: 'expense',
      amount: roundAmt(650),
      date: dayAgo(1),
      pending: false,
    },
    {
      id: generateId('tx'),
      title: translate(lang, 'sample_salary'),
      category: 'salary',
      type: 'income',
      amount: roundAmt(50000),
      date: nextSalary,
      pending: true,
    },
  ];

  const debts: Debt[] = [
    {
      id: generateId('debt'),
      name: translate(lang, 'sample_debtCard'),
      category: 'credit_card',
      totalAmount: roundAmt(16000),
      totalInstallments: 4,
      paidInstallments: 1,
      dueDay: Math.min(28, Math.max(1, (now.getDate() + 5) % 28 || 28)),
      createdAt: dayAgo(20),
    },
    {
      id: generateId('debt'),
      name: translate(lang, 'sample_debtLoan'),
      category: 'loan',
      totalAmount: roundAmt(60000),
      totalInstallments: 12,
      paidInstallments: 3,
      dueDay: Math.min(28, Math.max(1, (now.getDate() + 12) % 28 || 28)),
      createdAt: dayAgo(45),
    },
    {
      id: generateId('debt'),
      name: translate(lang, 'sample_debtPersonal'),
      category: 'personal',
      totalAmount: roundAmt(5000),
      totalInstallments: 2,
      paidInstallments: 0,
      dueDay: Math.min(28, Math.max(1, (now.getDate() + 18) % 28 || 28)),
      createdAt: dayAgo(7),
    },
  ];

  return { transactions, debts };
}
