import { formatCurrency, translate, type CurrencyCode, type LanguageCode } from '../i18n';
import type { Debt } from '../types/finance';
import { buildInstallmentSchedule, getMonthlyInstallment, isSameDay } from './finance';

export const DEBT_REMINDER_HOUR = 9;
export const MAX_DEBT_NOTIFICATIONS = 60;

export type DebtReminderKind = 'debt_start' | 'installment_due';

export interface ScheduledDebtReminder {
  key: string;
  debtId: string;
  debtName: string;
  kind: DebtReminderKind;
  installmentNumber: number;
  totalInstallments: number;
  amount: number;
  targetDate: Date;
  fireDate: Date;
}

export function getOneDayBeforeAtNine(targetDate: Date): Date {
  return new Date(
    targetDate.getFullYear(),
    targetDate.getMonth(),
    targetDate.getDate() - 1,
    DEBT_REMINDER_HOUR,
    0,
    0,
    0
  );
}

export function getDebtReminderDisplayName(debt: Debt): string {
  return debt.bankName?.trim() || debt.name.trim();
}

export function buildDebtNotificationPlan(
  debts: Debt[],
  referenceDate: Date = new Date(),
  maxNotifications: number = MAX_DEBT_NOTIFICATIONS
): ScheduledDebtReminder[] {
  if (maxNotifications <= 0) {
    return [];
  }

  const refTime = referenceDate.getTime();
  const reminders: ScheduledDebtReminder[] = [];

  for (const debt of debts) {
    const totalInstallments = Math.max(1, debt.totalInstallments);
    if (debt.paidInstallments >= totalInstallments) {
      continue;
    }

    const schedule = buildInstallmentSchedule(debt);
    const monthlyAmount = getMonthlyInstallment(debt);
    const debtName = getDebtReminderDisplayName(debt);

    let startFireDate: Date | null = null;
    if (debt.paidInstallments === 0 && debt.startDate) {
      const parsedStart = new Date(debt.startDate);
      if (!Number.isNaN(parsedStart.getTime())) {
        const startTarget = new Date(
          parsedStart.getFullYear(),
          parsedStart.getMonth(),
          parsedStart.getDate(),
          DEBT_REMINDER_HOUR,
          0,
          0,
          0
        );
        const computedStartFire = getOneDayBeforeAtNine(startTarget);
        if (computedStartFire.getTime() > refTime) {
          startFireDate = computedStartFire;
          reminders.push({
            key: `${debt.id}:start`,
            debtId: debt.id,
            debtName,
            kind: 'debt_start',
            installmentNumber: 1,
            totalInstallments,
            amount: monthlyAmount,
            targetDate: startTarget,
            fireDate: computedStartFire,
          });
        }
      }
    }

    for (const inst of schedule) {
      if (inst.paid) {
        continue;
      }
      const instFire = getOneDayBeforeAtNine(inst.dueDate);
      if (instFire.getTime() <= refTime) {
        continue;
      }
      // Deduplicate when a debt's startDate falls on the same calendar day as installment #1.
      if (inst.number === 1 && startFireDate && isSameDay(instFire, startFireDate)) {
        continue;
      }

      reminders.push({
        key: `${debt.id}:inst:${inst.number}`,
        debtId: debt.id,
        debtName,
        kind: 'installment_due',
        installmentNumber: inst.number,
        totalInstallments,
        amount: inst.amount,
        targetDate: inst.dueDate,
        fireDate: instFire,
      });
    }
  }

  reminders.sort((a, b) => {
    const timeDiff = a.fireDate.getTime() - b.fireDate.getTime();
    if (timeDiff !== 0) return timeDiff;
    if (a.kind !== b.kind) return a.kind === 'debt_start' ? -1 : 1;
    const idDiff = a.debtId.localeCompare(b.debtId);
    if (idDiff !== 0) return idDiff;
    return a.installmentNumber - b.installmentNumber;
  });

  return reminders.slice(0, maxNotifications);
}

export function buildDebtNotificationContent(
  reminder: ScheduledDebtReminder,
  currency: CurrencyCode,
  lang: LanguageCode,
  hideAmounts = false
): { title: string; body: string } {
  const amount = formatCurrency(reminder.amount, currency, lang, hideAmounts);
  if (reminder.kind === 'debt_start') {
    return {
      title: translate(lang, 'notif_debtStartTitle'),
      body: translate(lang, 'notif_debtStartBody', {
        name: reminder.debtName,
        amount,
      }),
    };
  }
  return {
    title: translate(lang, 'notif_installmentDueTitle'),
    body: translate(lang, 'notif_installmentDueBody', {
      name: reminder.debtName,
      num: reminder.installmentNumber,
      total: reminder.totalInstallments,
      amount,
    }),
  };
}
