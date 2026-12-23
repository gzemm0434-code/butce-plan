import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DonutChart } from '../components/DonutChart';
import { MonthlyLineChart } from '../components/MonthlyLineChart';
import { useFinance } from '../context/FinanceContext';
import { useI18n } from '../i18n';
import { categoryColors, colors, shadow } from '../theme/colors';
import type { StatsPeriod, TransactionCategory } from '../types/finance';
import {
  buildLast6MonthsSeries,
  getCategoryIcon,
  getCategoryLabelKey,
  getRemainingDebtAmount,
} from '../utils/finance';

interface Props {
  onBack: () => void;
  onOpenDebts: () => void;
  onOpenPaywall: () => void;
}

export const StatsScreen: React.FC<Props> = ({ onBack, onOpenDebts, onOpenPaywall }) => {
  const insets = useSafeAreaInsets();
  const { t, formatCurrency, formatPercent, formatShortMonth } = useI18n();
  const { profile, transactions, debts } = useFinance();
  const [period, setPeriod] = useState<StatsPeriod>('month');

  const filteredTx = useMemo(() => {
    const now = new Date();
    return transactions.filter((tx) => {
      if (tx.pending) return false;
      if (period === 'all') return true;
      const dt = new Date(tx.date);
      if (period === 'month') {
        return dt.getMonth() === now.getMonth() && dt.getFullYear() === now.getFullYear();
      }
      const cutoff = new Date(now);
      cutoff.setDate(now.getDate() - (period === '1year' ? 365 : 90));
      return dt >= cutoff;
    });
  }, [transactions, period]);

  const metrics = useMemo(() => {
    const income = filteredTx
      .filter((tx) => tx.type === 'income')
      .reduce((sum, tx) => sum + tx.amount, 0);
    const expense = filteredTx
      .filter((tx) => tx.type === 'expense')
      .reduce((sum, tx) => sum + tx.amount, 0);
    const savings = income - expense;
    const totalFlow = income + expense;
    const expenseShareOfIncome =
      income > 0 ? Math.min(100, Math.max(0, (expense / income) * 100)) : expense > 0 ? 100 : 0;
    const incomeBalancePct =
      income > 0 ? Math.max(0, Math.min(100, ((income - expense) / income) * 100)) : totalFlow > 0 ? 0 : 0;

    const categoryTotals: Record<string, number> = {};
    for (const tx of filteredTx) {
      if (tx.type !== 'expense') continue;
      categoryTotals[tx.category] = (categoryTotals[tx.category] ?? 0) + tx.amount;
    }
    const breakdown = Object.entries(categoryTotals)
      .map(([cat, amount]) => ({
        category: cat as TransactionCategory,
        amount,
        percent: expense > 0 ? (amount / expense) * 100 : 0,
        color: categoryColors[cat] ?? colors.primary,
      }))
      .sort((a, b) => b.amount - a.amount);

    return { income, expense, savings, expenseShareOfIncome, incomeBalancePct, breakdown };
  }, [filteredTx]);

  const monthlySeries = useMemo(
    () =>
      buildLast6MonthsSeries(transactions).map((p) => ({
        label: formatShortMonth(p.monthIndex),
        income: p.income,
        expense: p.expense,
      })),
    [transactions, formatShortMonth]
  );

  const totalDebtRemaining = useMemo(
    () => debts.filter((d) => !d.pending).reduce((sum, d) => sum + getRemainingDebtAmount(d), 0),
    [debts]
  );

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <View style={styles.headerIconBox}>
            <Ionicons name="stats-chart" size={24} color={colors.primaryDark} />
          </View>
          <View style={styles.headerTextWrap}>
            <Text style={styles.title}>{t('stats_title')}</Text>
            <Text style={styles.subtitle}>{t('stats_subtitleNew')} 💜</Text>
          </View>
        </View>

        {/* Back Arrow + 4 Period Pills */}
        <View style={styles.periodBar}>
          <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={22} color={colors.primaryDark} />
          </TouchableOpacity>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.periodScroll}
          >
            {(
              [
                { id: 'all', label: t('common_all') },
                { id: 'month', label: t('stats_periodMonth') },
                { id: '3months', label: t('stats_period3Months') },
                { id: '1year', label: t('stats_period1Year') },
              ] as const
            ).map((item) => {
              const active = period === item.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.periodPill, active && styles.periodPillActive]}
                  onPress={() => setPeriod(item.id)}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.periodPillText, active && styles.periodPillTextActive]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Large Centered KPI Cards */}
        <View style={styles.kpiRow}>
          <View style={[styles.kpiCard, shadow.card]}>
            <View style={[styles.kpiCircle, { backgroundColor: colors.primary }]}>
              <Ionicons name="wallet" size={24} color={colors.white} />
            </View>
            <Text style={styles.kpiLabel} numberOfLines={1}>
              {t('stats_totalIncome')}
            </Text>
            <Text style={styles.kpiValue} numberOfLines={1} adjustsFontSizeToFit>
              {formatCurrency(metrics.income, profile.currency, profile.privacyMode)}
            </Text>
            <View style={styles.kpiBadgeGreen}>
              <Ionicons name="trending-up" size={14} color={colors.income} />
              <Text style={styles.kpiBadgeGreenText}>
                {formatPercent(metrics.incomeBalancePct)}
              </Text>
            </View>
          </View>

          <View style={[styles.kpiCard, shadow.card]}>
            <View style={[styles.kpiCircle, { backgroundColor: '#9B85D6' }]}>
              <Ionicons name="cart" size={24} color={colors.white} />
            </View>
            <Text style={styles.kpiLabel} numberOfLines={1}>
              {t('stats_totalExpense')}
            </Text>
            <Text style={styles.kpiValue} numberOfLines={1} adjustsFontSizeToFit>
              {formatCurrency(metrics.expense, profile.currency, profile.privacyMode)}
            </Text>
            <View style={styles.kpiBadgeRed}>
              <Ionicons name="trending-down" size={14} color={colors.expense} />
              <Text style={styles.kpiBadgeRedText}>
                {formatPercent(metrics.expenseShareOfIncome)}
              </Text>
            </View>
          </View>
        </View>

        {/* Monthly Summary Line Chart (Pro-only) */}
        <View style={[styles.card, shadow.card]}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardHeaderLeft}>
              <Ionicons name="trending-up-outline" size={20} color={colors.primaryDark} />
              <Text style={styles.cardTitle} numberOfLines={1}>
                {t('stats_monthlySummary')}
              </Text>
            </View>
            {profile.isPro ? (
              <View style={styles.legendInline}>
                <View style={styles.legendDotRow}>
                  <View style={[styles.tinyDot, { backgroundColor: colors.primaryDark }]} />
                  <Text style={styles.tinyLegendText}>{t('txModal_typeIncome')}</Text>
                </View>
                <View style={styles.legendDotRow}>
                  <View style={[styles.tinyDot, { backgroundColor: '#9B86DC' }]} />
                  <Text style={styles.tinyLegendText}>{t('txModal_typeExpense')}</Text>
                </View>
              </View>
            ) : (
              <View style={styles.proBadgePill}>
                <Ionicons name="lock-closed" size={11} color={colors.white} />
                <Text style={styles.proBadgeText}>PRO</Text>
              </View>
            )}
          </View>
          {profile.isPro ? (
            <MonthlyLineChart data={monthlySeries} height={190} />
          ) : (
            <TouchableOpacity
              style={styles.proLockCard}
              activeOpacity={0.85}
              onPress={onOpenPaywall}
            >
              <View style={styles.proLockIconWrap}>
                <Ionicons name="lock-closed" size={24} color={colors.primary} />
              </View>
              <Text style={styles.proLockTitle}>{t('proLock_title')}</Text>
              <Text style={styles.proLockDesc}>{t('proLock_monthlyChartDesc')}</Text>
              <View style={styles.proLockBtn}>
                <Text style={styles.proLockBtnText}>{t('proLock_upgradeBtn')}</Text>
              </View>
            </TouchableOpacity>
          )}
        </View>

        {/* Side-by-Side Expense Category Donut Card (Pro-only) */}
        <View style={[styles.card, shadow.card]}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardHeaderLeft}>
              <Ionicons name="pie-chart" size={20} color={colors.primaryDark} />
              <Text style={styles.cardTitle} numberOfLines={1}>
                {t('stats_expenseCategoryDist')}
              </Text>
            </View>
            {!profile.isPro && (
              <View style={styles.proBadgePill}>
                <Ionicons name="lock-closed" size={11} color={colors.white} />
                <Text style={styles.proBadgeText}>PRO</Text>
              </View>
            )}
          </View>

          {!profile.isPro ? (
            <TouchableOpacity
              style={styles.proLockCard}
              activeOpacity={0.85}
              onPress={onOpenPaywall}
            >
              <View style={styles.proLockIconWrap}>
                <Ionicons name="lock-closed" size={24} color={colors.primary} />
              </View>
              <Text style={styles.proLockTitle}>{t('proLock_title')}</Text>
              <Text style={styles.proLockDesc}>{t('proLock_expenseChartDesc')}</Text>
              <View style={styles.proLockBtn}>
                <Text style={styles.proLockBtnText}>{t('proLock_upgradeBtn')}</Text>
              </View>
            </TouchableOpacity>
          ) : metrics.breakdown.length === 0 ? (
            <Text style={styles.emptyText}>{t('stats_noExpenses')}</Text>
          ) : (
            <View style={styles.donutSideRow}>
              <DonutChart
                size={134}
                strokeWidth={14}
                segments={metrics.breakdown.map((b) => ({
                  key: b.category,
                  value: b.amount,
                  color: b.color,
                }))}
                centerTitle={t('stats_ofExpenses')}
                centerValue={formatPercent(metrics.expenseShareOfIncome)}
              />
              <View style={styles.donutLegendCol}>
                {metrics.breakdown.slice(0, 6).map((item) => (
                  <View key={item.category} style={styles.donutLegendRow}>
                    <View style={[styles.tinyDot, { backgroundColor: item.color }]} />
                    <Text style={styles.donutLegendName} numberOfLines={1}>
                      {t(getCategoryLabelKey(item.category))}
                    </Text>
                    <Text style={styles.donutLegendPct}>{formatPercent(item.percent)}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>

        {/* Detailed Category Breakdown (Pro-only) */}
        {profile.isPro && metrics.breakdown.length > 0 && (
          <View style={[styles.card, shadow.card]}>
            <Text style={styles.cardTitleSolo}>{t('stats_categoryBreakdown')}</Text>
            <View style={styles.breakdownList}>
              {metrics.breakdown.map((item) => (
                <View key={item.category} style={styles.breakdownRow}>
                  <View style={[styles.catCircle, { backgroundColor: `${item.color}1E` }]}>
                    <Ionicons
                      name={getCategoryIcon(item.category) as never}
                      size={18}
                      color={item.color}
                    />
                  </View>
                  <View style={styles.breakdownMid}>
                    <View style={styles.breakdownTop}>
                      <Text style={styles.breakdownName} numberOfLines={1}>
                        {t(getCategoryLabelKey(item.category))}
                      </Text>
                      <Text style={styles.breakdownAmount} numberOfLines={1}>
                        {formatCurrency(item.amount, profile.currency, profile.privacyMode)}
                      </Text>
                    </View>
                    <View style={styles.miniTrack}>
                      <View
                        style={[
                          styles.miniFill,
                          { width: `${item.percent}%`, backgroundColor: item.color },
                        ]}
                      />
                    </View>
                  </View>
                  <Text style={styles.breakdownPct}>{formatPercent(item.percent)}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Quick Link to Debts */}
        <TouchableOpacity
          style={[styles.debtLinkCard, shadow.card]}
          activeOpacity={0.8}
          onPress={onOpenDebts}
        >
          <View style={styles.debtIconWrap}>
            <Ionicons name="card-outline" size={22} color={colors.primary} />
          </View>
          <View style={styles.debtLinkText}>
            <Text style={styles.debtLinkLabel}>{t('stats_totalDebtCardTitle')}</Text>
            <Text style={styles.debtLinkValue}>
              {formatCurrency(totalDebtRemaining, profile.currency, profile.privacyMode)}
            </Text>
          </View>
          <View style={styles.debtActionBadge}>
            <Text style={styles.debtActionText}>{t('stats_totalDebtCardAction')}</Text>
            <Ionicons name="chevron-forward" size={14} color={colors.primaryDark} />
          </View>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 96,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    gap: 12,
  },
  headerIconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: {
    flex: 1,
  },
  title: {
    fontSize: 23,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 1,
  },
  periodBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodScroll: {
    gap: 8,
    paddingRight: 4,
  },
  periodPill: {
    paddingHorizontal: 16,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  periodPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  periodPillTextActive: {
    color: colors.white,
    fontWeight: '700',
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 22,
    paddingVertical: 18,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  kpiCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  kpiLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  kpiValue: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: 4,
    marginBottom: 10,
  },
  kpiBadgeGreen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.incomeSoft,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  kpiBadgeGreenText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  kpiBadgeRed: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.expenseSoft,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  kpiBadgeRedText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 8,
    flexWrap: 'wrap',
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primaryDark,
    flexShrink: 1,
  },
  proBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
  },
  proBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: 0.5,
  },
  proLockCard: {
    marginTop: 14,
    backgroundColor: '#F6F2FC',
    borderRadius: 18,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#D6C8F0',
    paddingHorizontal: 20,
    paddingVertical: 22,
    alignItems: 'center',
  },
  proLockIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  proLockTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primaryDark,
    marginBottom: 4,
    textAlign: 'center',
  },
  proLockDesc: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 14,
  },
  proLockBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 18,
  },
  proLockBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.white,
  },
  cardTitleSolo: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primaryDark,
    marginBottom: 12,
  },
  legendInline: {
    flexDirection: 'row',
    gap: 10,
  },
  legendDotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tinyDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  tinyLegendText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  emptyText: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: 20,
  },
  donutSideRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: 14,
  },
  donutLegendCol: {
    flex: 1,
    gap: 8,
  },
  donutLegendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  donutLegendName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  donutLegendPct: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  breakdownList: {
    gap: 12,
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  catCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  breakdownMid: {
    flex: 1,
  },
  breakdownTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  breakdownName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  breakdownAmount: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  miniTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.background,
    overflow: 'hidden',
  },
  miniFill: {
    height: '100%',
    borderRadius: 3,
  },
  breakdownPct: {
    width: 40,
    textAlign: 'right',
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  debtLinkCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  debtIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  debtLinkText: {
    flex: 1,
  },
  debtLinkLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  debtLinkValue: {
    fontSize: 17,
    color: colors.primaryDark,
    fontWeight: '800',
    marginTop: 2,
  },
  debtActionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.lavenderSoft,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 12,
  },
  debtActionText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primaryDark,
  },
});
