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
import { useFinance } from '../context/FinanceContext';
import { useI18n } from '../i18n';
import { categoryColors, colors, shadow } from '../theme/colors';
import type { StatsPeriod, TransactionCategory } from '../types/finance';
import {
  getCategoryIcon,
  getCategoryLabelKey,
  getRemainingDebtAmount,
} from '../utils/finance';

interface Props {
  onOpenDebts: () => void;
}

export const StatsScreen: React.FC<Props> = ({ onOpenDebts }) => {
  const insets = useSafeAreaInsets();
  const { t, formatCurrency, formatPercent } = useI18n();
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
      cutoff.setDate(now.getDate() - 90);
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
    const rate = income > 0 ? Math.max(0, (savings / income) * 100) : 0;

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

    return { income, expense, savings, rate, breakdown };
  }, [filteredTx]);

  const totalDebtRemaining = useMemo(
    () => debts.reduce((sum, d) => sum + getRemainingDebtAmount(d), 0),
    [debts]
  );

  const compareMax = Math.max(metrics.income, metrics.expense, 1);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>{t('stats_title')}</Text>
        <Text style={styles.subtitle}>{t('stats_subtitle')}</Text>

        {/* Period Filter */}
        <View style={styles.periodRow}>
          {(
            [
              { id: 'month', label: t('stats_periodMonth') },
              { id: '3months', label: t('stats_period3Months') },
              { id: 'all', label: t('stats_periodAll') },
            ] as const
          ).map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[styles.periodPill, period === item.id && styles.periodPillActive]}
              onPress={() => setPeriod(item.id)}
              activeOpacity={0.75}
            >
              <Text
                style={[
                  styles.periodPillText,
                  period === item.id && styles.periodPillTextActive,
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* KPI Cards */}
        <View style={styles.kpiRow}>
          <View style={[styles.kpiCard, shadow.card]}>
            <View style={[styles.kpiDot, { backgroundColor: colors.incomeSoft }]}>
              <Ionicons name="arrow-down" size={16} color={colors.income} />
            </View>
            <Text style={styles.kpiLabel} numberOfLines={1}>
              {t('stats_totalIncome')}
            </Text>
            <Text style={[styles.kpiValue, { color: colors.income }]} numberOfLines={1} adjustsFontSizeToFit>
              {formatCurrency(metrics.income, profile.currency, profile.privacyMode)}
            </Text>
          </View>

          <View style={[styles.kpiCard, shadow.card]}>
            <View style={[styles.kpiDot, { backgroundColor: colors.expenseSoft }]}>
              <Ionicons name="arrow-up" size={16} color={colors.expense} />
            </View>
            <Text style={styles.kpiLabel} numberOfLines={1}>
              {t('stats_totalExpense')}
            </Text>
            <Text style={[styles.kpiValue, { color: colors.expense }]} numberOfLines={1} adjustsFontSizeToFit>
              {formatCurrency(metrics.expense, profile.currency, profile.privacyMode)}
            </Text>
          </View>
        </View>

        <View style={[styles.savingsCard, shadow.card]}>
          <View style={styles.savingsLeft}>
            <Text style={styles.kpiLabel}>{t('stats_netSavings')}</Text>
            <Text
              style={[
                styles.savingsValue,
                { color: metrics.savings >= 0 ? colors.primaryDark : colors.expense },
              ]}
            >
              {formatCurrency(metrics.savings, profile.currency, profile.privacyMode)}
            </Text>
          </View>
          <View style={styles.rateBadge}>
            <Text style={styles.rateBadgeText}>
              {t('stats_savingsRate', { percent: formatPercent(metrics.rate) })}
            </Text>
          </View>
        </View>

        {/* Donut Chart */}
        <View style={[styles.card, shadow.card]}>
          <Text style={styles.cardTitle}>{t('stats_categoryDistribution')}</Text>
          {metrics.breakdown.length === 0 ? (
            <Text style={styles.emptyText}>{t('stats_noExpenses')}</Text>
          ) : (
            <View style={styles.chartWrap}>
              <DonutChart
                segments={metrics.breakdown.map((b) => ({
                  key: b.category,
                  value: b.amount,
                  color: b.color,
                }))}
                centerTitle={t('stats_totalExpense')}
                centerValue={formatCurrency(metrics.expense, profile.currency, profile.privacyMode, 0)}
              />
              <View style={styles.legendWrap}>
                {metrics.breakdown.slice(0, 6).map((item) => (
                  <View key={item.category} style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: item.color }]} />
                    <Text style={styles.legendLabel} numberOfLines={1}>
                      {t(getCategoryLabelKey(item.category))}
                    </Text>
                    <Text style={styles.legendPercent}>{formatPercent(item.percent)}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>

        {/* Income vs Expense Comparison */}
        <View style={[styles.card, shadow.card]}>
          <Text style={styles.cardTitle}>{t('stats_incomeVsExpense')}</Text>

          <View style={styles.barGroup}>
            <View style={styles.barHeader}>
              <Text style={styles.barLabel}>{t('txModal_typeIncome')}</Text>
              <Text style={[styles.barAmount, { color: colors.income }]}>
                {formatCurrency(metrics.income, profile.currency, profile.privacyMode)}
              </Text>
            </View>
            <View style={styles.barTrack}>
              <View
                style={[
                  styles.barFill,
                  {
                    backgroundColor: colors.income,
                    width: `${(metrics.income / compareMax) * 100}%`,
                  },
                ]}
              />
            </View>
          </View>

          <View style={styles.barGroup}>
            <View style={styles.barHeader}>
              <Text style={styles.barLabel}>{t('txModal_typeExpense')}</Text>
              <Text style={[styles.barAmount, { color: colors.expense }]}>
                {formatCurrency(metrics.expense, profile.currency, profile.privacyMode)}
              </Text>
            </View>
            <View style={styles.barTrack}>
              <View
                style={[
                  styles.barFill,
                  {
                    backgroundColor: colors.expense,
                    width: `${(metrics.expense / compareMax) * 100}%`,
                  },
                ]}
              />
            </View>
          </View>
        </View>

        {/* Category Breakdown */}
        {metrics.breakdown.length > 0 && (
          <View style={[styles.card, shadow.card]}>
            <Text style={styles.cardTitle}>{t('stats_categoryBreakdown')}</Text>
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
                      <Text style={styles.breakdownName}>
                        {t(getCategoryLabelKey(item.category))}
                      </Text>
                      <Text style={styles.breakdownAmount}>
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

        {/* Quick link to debts */}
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
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 100,
  },
  title: {
    fontSize: 25,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  subtitle: {
    marginTop: 3,
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 16,
  },
  periodRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  periodPill: {
    flex: 1,
    height: 38,
    borderRadius: 19,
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
    fontWeight: '700',
    color: colors.textSecondary,
  },
  periodPillTextActive: {
    color: colors.white,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  kpiDot: {
    width: 32,
    height: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  kpiValue: {
    marginTop: 4,
    fontSize: 19,
    fontWeight: '800',
  },
  savingsCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    flexWrap: 'wrap',
    gap: 8,
  },
  savingsLeft: {
    flex: 1,
  },
  savingsValue: {
    fontSize: 22,
    fontWeight: '800',
    marginTop: 2,
  },
  rateBadge: {
    backgroundColor: colors.lavenderSoft,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
  },
  rateBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primaryDark,
    marginBottom: 14,
  },
  emptyText: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: 20,
  },
  chartWrap: {
    alignItems: 'center',
    gap: 16,
  },
  legendWrap: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  legendItem: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendLabel: {
    flex: 1,
    fontSize: 12,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  legendPercent: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '700',
  },
  barGroup: {
    marginBottom: 14,
  },
  barHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  barLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  barAmount: {
    fontSize: 13,
    fontWeight: '800',
  },
  barTrack: {
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.lavenderSoft,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 5,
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
