import type { CurrencyCode, LanguageCode, TranslationKey } from '../i18n';
import { translate } from '../i18n';
import type { Debt, DebtStatus, Transaction, TransactionCategory, TransactionType } from '../types/finance';

export const FREE_LIMIT_RECENT_TRANSACTIONS = 3;
export const FREE_LIMIT_PENDING_TRANSACTIONS = 1;
export const FREE_LIMIT_TOTAL_DEBTS = 2;

export const EXPENSE_CATEGORIES: TransactionCategory[] = [
  'rent',
  'debt_loan',
  'bills',
  'groceries',
  'clothing',
  'transport',
  'food',
  'entertainment',
  'health',
  'other',
];

export const INCOME_CATEGORIES: TransactionCategory[] = [
  'salary',
  'bonus',
  'rent_income',
  'side_income',
  'investment',
  'freelance',
  'extra_job',
  'scholarship',
  'other',
];

export function getCategoryIcon(category: TransactionCategory): string {
  switch (category) {
    case 'rent':
    case 'rent_income':
      return 'home';
    case 'debt_loan':
      return 'business-outline';
    case 'bills':
      return 'receipt-outline';
    case 'groceries':
    case 'shopping':
      return 'cart-outline';
    case 'clothing':
      return 'shirt-outline';
    case 'transport':
      return 'car-outline';
    case 'food':
      return 'restaurant-outline';
    case 'entertainment':
      return 'game-controller-outline';
    case 'health':
      return 'medkit-outline';
    case 'salary':
      return 'cash-outline';
    case 'bonus':
      return 'gift-outline';
    case 'side_income':
      return 'add-circle-outline';
    case 'investment':
      return 'trending-up-outline';
    case 'freelance':
      return 'laptop-outline';
    case 'extra_job':
      return 'briefcase-outline';
    case 'scholarship':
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

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isFutureDate(date: Date, reference = new Date()): boolean {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const r = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate());
  return d.getTime() > r.getTime();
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

export function isPaymentDayPassedThisMonth(paymentDay: number, referenceDate = new Date()): boolean {
  const safeDay = Math.min(31, Math.max(1, Math.floor(paymentDay)));
  const currentMonthDay = Math.min(safeDay, daysInMonth(referenceDate.getFullYear(), referenceDate.getMonth()));
  return currentMonthDay < referenceDate.getDate();
}

export function buildPaymentDayTransactions(
  params: {
    title: string;
    category: TransactionCategory;
    type: TransactionType;
    amount: number;
    paymentDay: number;
    note?: string;
  },
  referenceDate = new Date()
): Omit<Transaction, 'id'>[] {
  const safeDay = Math.min(31, Math.max(1, Math.floor(params.paymentDay)));
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();
  const todayDay = referenceDate.getDate();

  const currentMonthDay = Math.min(safeDay, daysInMonth(year, month));
  const nextMonth = month + 1;
  const nextYear = nextMonth > 11 ? year + 1 : year;
  const normalizedNextMonth = nextMonth % 12;
  const nextMonthDay = Math.min(safeDay, daysInMonth(nextYear, normalizedNextMonth));
  const nextDate = new Date(nextYear, normalizedNextMonth, nextMonthDay, 9, 0, 0, 0);

  // Rule:
  // - Passed day in current month (e.g. today 22, entered 15) -> ONLY future pending transaction.
  // - Upcoming/today day in current month (e.g. today 22, entered 25) -> BOTH current recent AND next-month pending.
  if (currentMonthDay < todayDay) {
    return [
      {
        title: params.title,
        category: params.category,
        type: params.type,
        amount: params.amount,
        date: nextDate.toISOString(),
        pending: true,
        note: params.note,
      },
    ];
  }

  const currentDate = new Date(year, month, currentMonthDay, 9, 0, 0, 0);
  return [
    {
      title: params.title,
      category: params.category,
      type: params.type,
      amount: params.amount,
      date: currentDate.toISOString(),
      pending: false,
      note: params.note,
    },
    {
      title: params.title,
      category: params.category,
      type: params.type,
      amount: params.amount,
      date: nextDate.toISOString(),
      pending: true,
      note: params.note,
    },
  ];
}

export function computeBudgetSummary(transactions: Transaction[], monthlySalary: number) {
  const completed = transactions.filter((tx) => !tx.pending);
  const totalIncome = completed
    .filter((tx) => tx.type === 'income')
    .reduce((sum, tx) => sum + tx.amount, 0);
  const totalExpense = completed
    .filter((tx) => tx.type === 'expense')
    .reduce((sum, tx) => sum + tx.amount, 0);
  const remaining = totalIncome - totalExpense;
  const denom = totalIncome > 0 ? totalIncome : Math.max(monthlySalary, totalExpense, 0);
  const expenseRatio = denom > 0 ? Math.min(100, Math.max(0, (totalExpense / denom) * 100)) : 0;
  const incomeRemainingRatio =
    totalIncome > 0 ? Math.min(100, Math.max(0, (remaining / totalIncome) * 100)) : 0;
  return {
    totalIncome,
    totalExpense,
    remaining,
    expenseRatio,
    incomeRemainingRatio,
  };
}

export interface MonthlyPoint {
  year: number;
  monthIndex: number;
  income: number;
  expense: number;
}

export function buildLast6MonthsSeries(
  transactions: Transaction[],
  referenceDate = new Date()
): MonthlyPoint[] {
  const points: MonthlyPoint[] = [];
  for (let i = 5; i >= 0; i--) {
    const dt = new Date(referenceDate.getFullYear(), referenceDate.getMonth() - i, 1);
    points.push({
      year: dt.getFullYear(),
      monthIndex: dt.getMonth(),
      income: 0,
      expense: 0,
    });
  }
  for (const tx of transactions) {
    if (tx.pending) continue;
    const d = new Date(tx.date);
    if (Number.isNaN(d.getTime())) continue;
    const match = points.find(
      (p) => p.year === d.getFullYear() && p.monthIndex === d.getMonth()
    );
    if (!match) continue;
    if (tx.type === 'income') match.income += tx.amount;
    else match.expense += tx.amount;
  }
  return points;
}

export interface InstallmentPlanItem {
  number: number;
  dueDate: Date;
  amount: number;
  paid: boolean;
}

export function buildInstallmentSchedule(debt: Debt): InstallmentPlanItem[] {
  const total = Math.max(1, debt.totalInstallments);
  const amount = getMonthlyInstallment(debt);
  const anchorRaw = debt.startDate || debt.createdAt;
  const parsed = new Date(anchorRaw);
  const baseDate = Number.isNaN(parsed.getTime()) ? new Date() : parsed;

  const items: InstallmentPlanItem[] = [];
  for (let i = 0; i < total; i++) {
    const monthOffset = baseDate.getMonth() + i;
    const year = baseDate.getFullYear() + Math.floor(monthOffset / 12);
    const month = ((monthOffset % 12) + 12) % 12;
    const day = Math.min(Math.max(1, debt.dueDay), daysInMonth(year, month));
    items.push({
      number: i + 1,
      dueDate: new Date(year, month, day, 9, 0, 0, 0),
      amount,
      paid: i < debt.paidInstallments,
    });
  }
  return items;
}

export interface MonthlyCalendarItem {
  debt: Debt;
  day: number;
  amount: number;
  installmentNumber: number;
  paid: boolean;
}

export function getMonthlyCalendarItems(
  debts: Debt[],
  year: number,
  monthIndex: number
): MonthlyCalendarItem[] {
  const items: MonthlyCalendarItem[] = [];
  for (const debt of debts) {
    const schedule = buildInstallmentSchedule(debt);
    for (const inst of schedule) {
      if (inst.dueDate.getFullYear() === year && inst.dueDate.getMonth() === monthIndex) {
        items.push({
          debt,
          day: inst.dueDate.getDate(),
          amount: inst.amount,
          installmentNumber: inst.number,
          paid: inst.paid,
        });
      }
    }
  }
  return items.sort((a, b) => a.day - b.day);
}

export function getMonthlyInstallment(debt: Debt): number {
  if (debt.totalInstallments <= 0) return debt.totalAmount;
  return debt.totalAmount / debt.totalInstallments;
}

export function getPaidDebtAmount(debt: Debt): number {
  const paidRatio = Math.min(
    1,
    Math.max(0, debt.paidInstallments / Math.max(1, debt.totalInstallments))
  );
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
  if (debt.dueDay < todayDay && debt.paidInstallments === 0 && !debt.pending) {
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

  const monthAhead = (months: number, day: number) => {
    const totalMonth = now.getMonth() + months;
    const y = now.getFullYear() + Math.floor(totalMonth / 12);
    const m = ((totalMonth % 12) + 12) % 12;
    return new Date(y, m, Math.min(day, daysInMonth(y, m)), 9, 0, 0, 0).toISOString();
  };

  const nextSalary = computeNextSalaryDate(salaryDay, now).toISOString();

  const transactions: Transaction[] = [
    {
      id: generateId('tx'),
      title: translate(lang, 'sample_salary'),
      category: 'salary',
      type: 'income',
      amount: roundAmt(54800),
      date: dayAgo(2),
      pending: false,
    },
    {
      id: generateId('tx'),
      title: translate(lang, 'cat_rent'),
      category: 'rent',
      type: 'expense',
      amount: roundAmt(25000),
      date: dayAgo(1),
      pending: false,
    },
    {
      id: generateId('tx'),
      title: translate(lang, 'sample_groceries'),
      category: 'groceries',
      type: 'expense',
      amount: roundAmt(3200),
      date: dayAgo(4),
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

  const dueCard = Math.min(28, Math.max(1, (now.getDate() + 5) % 28 || 28));
  const debts: Debt[] = [
    {
      id: generateId('debt'),
      name: translate(lang, 'sample_debtCard'),
      bankName: translate(lang, 'sample_bank'),
      description: translate(lang, 'cat_groceries'),
      category: 'credit_card',
      totalAmount: roundAmt(16000),
      totalInstallments: 6,
      paidInstallments: 2,
      dueDay: dueCard,
      startDate: dayAgo(30),
      pending: false,
      createdAt: dayAgo(60),
    },
    {
      id: generateId('debt'),
      name: translate(lang, 'sample_debtPersonal'),
      bankName: translate(lang, 'sample_bank'),
      description: translate(lang, 'loanType_mortgage'),
      category: 'loan',
      totalAmount: roundAmt(16000),
      totalInstallments: 12,
      paidInstallments: 0,
      dueDay: 16,
      startDate: monthAhead(2, 16),
      pending: true,
      createdAt: dayAgo(2),
    },
  ];

  return { transactions, debts };
}
