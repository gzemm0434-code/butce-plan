import React, { useMemo } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CircularProgress } from '../components/CircularProgress';
import { useFinance } from '../context/FinanceContext';
import { useI18n } from '../i18n';
import { colors, shadow } from '../theme/colors';
import { computeBudgetSummary, getCategoryIcon } from '../utils/finance';

interface Props {
  onOpenStats: () => void;
  onOpenAddChooser: () => void;
  onOpenAllTransactions: () => void;
  onOpenTransactionDetail: (transactionId: string) => void;
}

export const HomeScreen: React.FC<Props> = ({
  onOpenStats,
  onOpenAddChooser,
  onOpenAllTransactions,
  onOpenTransactionDetail,
}) => {
  const insets = useSafeAreaInsets();
  const { t, formatCurrency, formatShortDate, formatPercent } = useI18n();
  const { profile, transactions, togglePrivacyMode } = useFinance();

  const completedTransactions = useMemo(
    () =>
      transactions
        .filter((item) => !item.pending)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [transactions]
  );

  const pendingTransactions = useMemo(
    () =>
      transactions
        .filter((item) => item.pending)
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
    [transactions]
  );

  const summary = useMemo(
    () => computeBudgetSummary(transactions, profile.monthlySalary),
    [transactions, profile.monthlySalary]
  );

  const firstName = useMemo(() => {
    const trimmed = profile.fullName.trim();
    if (!trimmed) return t('appName');
    return trimmed.split(/\s+/)[0];
  }, [profile.fullName, t]);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Greeting Header */}
        <View style={styles.greetingRow}>
          <View style={styles.greetingTextWrap}>
            <Text style={styles.greetingTitle} numberOfLines={1}>
              {t('home_greeting', { name: firstName })} 👋
            </Text>
            <Text style={styles.greetingSubtitle}>{t('home_subtitle')}</Text>
          </View>
          <TouchableOpacity
            style={styles.eyeBtn}
            activeOpacity={0.75}
            onPress={togglePrivacyMode}
          >
            <Ionicons
              name={profile.privacyMode ? 'eye-off-outline' : 'eye-outline'}
              size={22}
              color={colors.textPrimary}
            />
          </TouchableOpacity>
        </View>

        {/* Hero Purple Budget Card */}
        <LinearGradient
          colors={[colors.gradientStart, colors.gradientEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.heroCard, shadow.card]}
        >
          <View style={styles.heroLeft}>
            <View style={styles.walletCircle}>
              <Ionicons name="wallet-outline" size={32} color={colors.white} />
            </View>
            <View style={styles.heroTextWrap}>
              <Text style={styles.heroLabel}>{t('home_remainingBudget')}</Text>
              <Text style={styles.heroValue} numberOfLines={1} adjustsFontSizeToFit>
                {formatCurrency(summary.remaining, profile.currency, profile.privacyMode)}
              </Text>
              <Text style={styles.heroSubValue} numberOfLines={1}>
                {t('home_monthlyIncome', {
                  amount: formatCurrency(summary.totalIncome, profile.currency, profile.privacyMode),
                })}
              </Text>
            </View>
          </View>

          <CircularProgress
            percent={summary.expenseRatio}
            label={formatPercent(summary.expenseRatio)}
            size={78}
            strokeWidth={7}
            progressColor={colors.emeraldRing}
          />
        </LinearGradient>

        {/* See Stats Shortcut */}
        <TouchableOpacity
          style={[styles.statsCard, shadow.card]}
          activeOpacity={0.78}
          onPress={onOpenStats}
        >
          <View style={styles.statsIconWrap}>
            <Ionicons name="stats-chart" size={20} color={colors.primary} />
          </View>
          <Text style={styles.statsCardText}>{t('home_seeStats')}</Text>
          <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
        </TouchableOpacity>

        {/* Recent Transactions */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle} numberOfLines={1}>
            {t('home_recentTransactions')}
          </Text>
          <TouchableOpacity onPress={onOpenAllTransactions} activeOpacity={0.7}>
            <Text style={styles.seeAllText}>{t('home_seeAll')}</Text>
          </TouchableOpacity>
        </View>

        {completedTransactions.length === 0 ? (
          <View style={styles.listGap}>
            <TouchableOpacity
              style={styles.sampleTxRow}
              activeOpacity={0.78}
              onPress={onOpenAddChooser}
            >
              <View style={styles.txIconWrap}>
                <Ionicons name="cash-outline" size={20} color={colors.primary} />
              </View>
              <View style={styles.txMeta}>
                <View style={styles.sampleTitleRow}>
                  <Text style={styles.txTitle} numberOfLines={1}>
                    {t('sample_salary')}
                  </Text>
                  <View style={styles.sampleBadge}>
                    <Text style={styles.sampleBadgeText}>{t('sample_badge')}</Text>
                  </View>
                </View>
                <Text style={styles.txDate} numberOfLines={1}>
                  {t('sample_datePrefix', { date: formatShortDate(new Date().toISOString()) })}
                </Text>
              </View>
              <Text style={[styles.txAmount, styles.sampleAmountIncome]} numberOfLines={1}>
                + {formatCurrency(profile.monthlySalary > 0 ? profile.monthlySalary : 25000, profile.currency, profile.privacyMode, 0)}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.sampleTxRow}
              activeOpacity={0.78}
              onPress={onOpenAddChooser}
            >
              <View style={styles.txIconWrap}>
                <Ionicons name="shirt-outline" size={20} color={colors.primary} />
              </View>
              <View style={styles.txMeta}>
                <View style={styles.sampleTitleRow}>
                  <Text style={styles.txTitle} numberOfLines={1}>
                    {t('cat_clothing')}
                  </Text>
                  <View style={styles.sampleBadge}>
                    <Text style={styles.sampleBadgeText}>{t('sample_badge')}</Text>
                  </View>
                </View>
                <Text style={styles.txDate} numberOfLines={1}>
                  {t('sample_tapToAdd')}
                </Text>
              </View>
              <Text style={[styles.txAmount, styles.sampleAmountExpense]} numberOfLines={1}>
                - {formatCurrency(profile.currency === 'JPY' ? 12000 : profile.currency === 'KRW' ? 95000 : profile.currency === 'TRY' ? 1250 : 120, profile.currency, profile.privacyMode, 0)}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.listGap}>
            {completedTransactions.slice(0, 4).map((tx) => (
              <TouchableOpacity
                key={tx.id}
                style={[styles.txRow, shadow.card]}
                activeOpacity={0.75}
                onPress={() => onOpenTransactionDetail(tx.id)}
              >
                <View style={styles.txIconWrap}>
                  <Ionicons
                    name={getCategoryIcon(tx.category) as never}
                    size={20}
                    color={colors.primaryDark}
                  />
                </View>
                <View style={styles.txMeta}>
                  <Text style={styles.txTitle} numberOfLines={1}>
                    {tx.title}
                  </Text>
                  <Text style={styles.txDate} numberOfLines={1}>
                    {formatShortDate(tx.date)}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.txAmount,
                    { color: tx.type === 'income' ? colors.income : colors.expense },
                  ]}
                  numberOfLines={1}
                >
                  {tx.type === 'income' ? '+ ' : '- '}
                  {formatCurrency(tx.amount, profile.currency, profile.privacyMode)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Pending Transactions */}
        <View style={[styles.sectionHeader, styles.pendingHeader]}>
          <Text style={styles.sectionTitle} numberOfLines={1}>
            {t('home_pendingTransactions')}
          </Text>
        </View>

        {pendingTransactions.length === 0 ? (
          <TouchableOpacity
            style={styles.sampleTxRow}
            activeOpacity={0.78}
            onPress={onOpenAddChooser}
          >
            <View style={styles.txIconWrap}>
              <Ionicons name="time-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.txMeta}>
              <View style={styles.sampleTitleRow}>
                <Text style={styles.txTitle} numberOfLines={1}>
                  {t('cat_rent')}
                </Text>
                <View style={styles.sampleBadge}>
                  <Text style={styles.sampleBadgeText}>{t('sample_badge')}</Text>
                </View>
              </View>
              <Text style={styles.txDate} numberOfLines={1}>
                {t('sample_tapToAdd')}
              </Text>
            </View>
            <Text style={[styles.txAmount, styles.sampleAmountExpense]} numberOfLines={1}>
              - {formatCurrency(profile.currency === 'JPY' ? 95000 : profile.currency === 'KRW' ? 850000 : profile.currency === 'TRY' ? 18000 : 1200, profile.currency, profile.privacyMode, 0)}
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.listGap}>
            {pendingTransactions.map((tx) => (
              <TouchableOpacity
                key={tx.id}
                style={[styles.txRow, shadow.card]}
                activeOpacity={0.75}
                onPress={() => onOpenTransactionDetail(tx.id)}
              >
                <View style={styles.txIconWrap}>
                  <Ionicons name="time-outline" size={20} color={colors.primary} />
                </View>
                <View style={styles.txMeta}>
                  <Text style={styles.txTitle} numberOfLines={1}>
                    {tx.title}
                  </Text>
                  <Text style={styles.txDate} numberOfLines={1}>
                    {formatShortDate(tx.date)}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.txAmount,
                    { color: tx.type === 'income' ? colors.income : colors.expense },
                  ]}
                  numberOfLines={1}
                >
                  {tx.type === 'income' ? '+ ' : '- '}
                  {formatCurrency(tx.amount, profile.currency, profile.privacyMode)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Floating + FAB */}
      <TouchableOpacity
        style={[styles.fab, shadow.fab]}
        activeOpacity={0.85}
        onPress={onOpenAddChooser}
      >
        <Ionicons name="add" size={30} color={colors.white} />
      </TouchableOpacity>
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
    paddingBottom: 112,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  greetingTextWrap: {
    flex: 1,
    paddingRight: 12,
  },
  greetingTitle: {
    fontSize: 25,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  greetingSubtitle: {
    marginTop: 2,
    fontSize: 13,
    color: colors.textSecondary,
  },
  eyeBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  heroCard: {
    borderRadius: 26,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  heroLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 12,
  },
  walletCircle: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  heroTextWrap: {
    flex: 1,
  },
  heroLabel: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 13,
    fontWeight: '600',
  },
  heroValue: {
    color: colors.white,
    fontSize: 25,
    fontWeight: '800',
    marginVertical: 4,
  },
  heroSubValue: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 12,
    fontWeight: '500',
  },
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 15,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 22,
  },
  statsIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  statsCardText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
    paddingRight: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  pendingHeader: {
    marginTop: 22,
  },
  sectionTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  listGap: {
    gap: 10,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  txIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  txMeta: {
    flex: 1,
    paddingRight: 8,
  },
  txTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    flexShrink: 1,
  },
  txDate: {
    marginTop: 2,
    fontSize: 12,
    color: colors.textSecondary,
  },
  txAmount: {
    fontSize: 15,
    fontWeight: '800',
    flexShrink: 0,
  },
  sampleTxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAF8FF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#D6C8F0',
  },
  sampleTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sampleBadge: {
    backgroundColor: colors.lavenderSoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    flexShrink: 0,
  },
  sampleBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.primaryDark,
    letterSpacing: 0.4,
  },
  sampleAmountIncome: {
    color: colors.income,
    opacity: 0.72,
  },
  sampleAmountExpense: {
    color: colors.expense,
    opacity: 0.72,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  fab: {
    position: 'absolute',
    alignSelf: 'center',
    bottom: 18,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
