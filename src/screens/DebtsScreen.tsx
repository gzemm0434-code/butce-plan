import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppLogo } from '../components/AppLogo';
import { ConfirmSheetModal, type ConfirmAction } from '../components/ConfirmSheetModal';
import { PickerModal, type PickerOption } from '../components/PickerModal';
import { useFinance } from '../context/FinanceContext';
import { useI18n, type TranslationKey } from '../i18n';
import { colors, shadow } from '../theme/colors';
import type { Debt, DebtCategory, DebtSort, DebtStatus } from '../types/finance';
import {
  FREE_LIMIT_ACTIVE_DEBTS,
  FREE_LIMIT_PENDING_DEBTS,
  buildInstallmentSchedule,
  computeBudgetSummary,
  daysUntilDue,
  getDebtStatus,
  getMonthlyCalendarItems,
  getMonthlyInstallment,
  getPaidDebtAmount,
  getRemainingDebtAmount,
} from '../utils/finance';

interface Props {
  onOpenAddDebt: () => void;
  onOpenPaywall: () => void;
}

export const DebtsScreen: React.FC<Props> = ({ onOpenAddDebt, onOpenPaywall }) => {
  const insets = useSafeAreaInsets();
  const {
    language,
    t,
    formatCurrency,
    formatDate,
    formatDayMonth,
    formatMonthYear,
    formatShortMonth,
    formatShortMonthYear,
    formatPercent,
  } = useI18n();
  const {
    profile,
    transactions,
    debts,
    activatePendingDebt,
    payDebtInstallment,
    undoDebtInstallment,
    toggleInstallmentPaid,
    deleteDebt,
  } = useFinance();

  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  const [monthModalVisible, setMonthModalVisible] = useState(false);

  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());

  const [categoryFilter, setCategoryFilter] = useState<'all' | DebtCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | DebtStatus>('all');
  const [sortBy, setSortBy] = useState<DebtSort>('due_soon');
  const [searchQuery, setSearchQuery] = useState('');

  const [statusModalVisible, setStatusModalVisible] = useState(false);
  const [sortModalVisible, setSortModalVisible] = useState(false);
  const [planDebtId, setPlanDebtId] = useState<string | null>(null);
  const [confirmSheet, setConfirmSheet] = useState<{
    title: string;
    message: string;
    actions: ConfirmAction[];
  } | null>(null);

  const planDebt = useMemo(
    () => (planDebtId ? debts.find((d) => d.id === planDebtId) ?? null : null),
    [planDebtId, debts]
  );

  const isPlanCompleted = Boolean(planDebt && planDebt.paidInstallments >= planDebt.totalInstallments);

  const budgetSummary = useMemo(
    () => computeBudgetSummary(transactions, profile.monthlySalary),
    [transactions, profile.monthlySalary]
  );

  const activeList = useMemo(() => debts.filter((d) => !d.pending), [debts]);
  const pendingList = useMemo(() => debts.filter((d) => d.pending), [debts]);

  const summary = useMemo(() => {
    const totalAmount = activeList.reduce((sum, d) => sum + d.totalAmount, 0);
    const totalPaid = activeList.reduce((sum, d) => sum + getPaidDebtAmount(d), 0);
    const remaining = activeList.reduce((sum, d) => sum + getRemainingDebtAmount(d), 0);
    const ongoingDebts = activeList.filter((d) => d.paidInstallments < d.totalInstallments);
    const dueThisMonth = ongoingDebts.reduce((sum, d) => sum + getMonthlyInstallment(d), 0);
    const activeCount = ongoingDebts.reduce(
      (sum, d) => sum + Math.max(0, d.totalInstallments - d.paidInstallments),
      0
    );
    const progressPct = totalAmount > 0 ? (totalPaid / totalAmount) * 100 : 0;

    const upcomingDebt = [...ongoingDebts].sort(
      (a, b) => daysUntilDue(a.dueDay) - daysUntilDue(b.dueDay)
    )[0];

    const byCat = (cat: DebtCategory) => {
      const subset = activeList.filter((d) => d.category === cat);
      return {
        remaining: subset.reduce((s, d) => s + getRemainingDebtAmount(d), 0),
        monthly: subset
          .filter((d) => d.paidInstallments < d.totalInstallments)
          .reduce((s, d) => s + getMonthlyInstallment(d), 0),
      };
    };

    return {
      totalAmount,
      totalPaid,
      remaining,
      dueThisMonth,
      activeCount,
      progressPct,
      upcomingDebt,
      loan: byCat('loan'),
      credit_card: byCat('credit_card'),
      personal: byCat('personal'),
    };
  }, [activeList]);

  const filterAndSort = (list: Debt[]) => {
    const q = searchQuery.trim().toLowerCase();
    return list
      .filter((d) => {
        if (categoryFilter !== 'all' && d.category !== categoryFilter) return false;
        const st = getDebtStatus(d);
        if (statusFilter !== 'all' && st !== statusFilter) return false;
        if (
          q &&
          !d.name.toLowerCase().includes(q) &&
          !(d.bankName ?? '').toLowerCase().includes(q) &&
          !(d.description ?? '').toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'due_soon':
            return daysUntilDue(a.dueDay) - daysUntilDue(b.dueDay);
          case 'due_late':
            return daysUntilDue(b.dueDay) - daysUntilDue(a.dueDay);
          case 'amount_low':
            return getRemainingDebtAmount(a) - getRemainingDebtAmount(b);
          case 'amount_high':
            return getRemainingDebtAmount(b) - getRemainingDebtAmount(a);
          case 'installments_low':
            return (
              a.totalInstallments -
              a.paidInstallments -
              (b.totalInstallments - b.paidInstallments)
            );
          case 'installments_high':
            return (
              b.totalInstallments -
              b.paidInstallments -
              (a.totalInstallments - a.paidInstallments)
            );
        }
      });
  };

  const filteredCurrent = useMemo(
    () => filterAndSort(activeList),
    [activeList, categoryFilter, statusFilter, searchQuery, sortBy]
  );

  const filteredPending = useMemo(
    () => filterAndSort(pendingList),
    [pendingList, categoryFilter, statusFilter, searchQuery, sortBy]
  );

  const calendarItems = useMemo(
    () => getMonthlyCalendarItems(debts, calYear, calMonth),
    [debts, calYear, calMonth]
  );

  const statusOptions = useMemo<PickerOption<'all' | DebtStatus>[]>(
    () => [
      { value: 'all', label: t('debts_statusAll') },
      { value: 'active', label: t('debts_statusActive') },
      { value: 'paid', label: t('debts_statusPaid') },
      { value: 'overdue', label: t('debts_statusOverdue') },
    ],
    [t]
  );

  const sortOptions = useMemo<PickerOption<DebtSort>[]>(
    () => [
      { value: 'due_soon', label: t('debts_sortDueSoon') },
      { value: 'due_late', label: t('debts_sortDueLate') },
      { value: 'amount_low', label: t('debts_sortAmountLow') },
      { value: 'amount_high', label: t('debts_sortAmountHigh') },
      { value: 'installments_low', label: t('debts_sortInstLow') },
      { value: 'installments_high', label: t('debts_sortInstHigh') },
    ],
    [t]
  );

  const getCategoryLabel = (cat: DebtCategory) => {
    if (cat === 'loan') return t('debts_catLoan');
    if (cat === 'credit_card') return t('debts_catCreditCard');
    return t('debts_catPersonal');
  };

  const getStatusLabel = (st: 'all' | DebtStatus) =>
    statusOptions.find((o) => o.value === st)?.label ?? t('debts_statusAll');

  const getSortLabel = (s: DebtSort) =>
    sortOptions.find((o) => o.value === s)?.label ?? t('debts_sortDueSoon');

  const handleOpenAddDebt = () => {
    if (
      !profile.isPro &&
      activeList.length >= FREE_LIMIT_ACTIVE_DEBTS &&
      pendingList.length >= FREE_LIMIT_PENDING_DEBTS
    ) {
      setConfirmSheet({
        title: t('limit_title'),
        message: t('limit_debtMsg'),
        actions: [
          { label: t('confirm_cancelBtn'), variant: 'cancel', onPress: () => {} },
          { label: t('limit_upgradeBtn'), variant: 'primary', onPress: onOpenPaywall },
        ],
      });
      return;
    }
    onOpenAddDebt();
  };

  const handlePayInstallment = (debt: Debt) => {
    if (debt.paidInstallments >= debt.totalInstallments) return;
    const instAmt = formatCurrency(
      getMonthlyInstallment(debt),
      profile.currency,
      profile.privacyMode
    );
    setConfirmSheet({
      title: t('debts_payConfirmTitle'),
      message: t('debts_payConfirmMsg', { name: debt.bankName || debt.name, amount: instAmt }),
      actions: [
        {
          label: t('debts_payAndRecord'),
          variant: 'primary',
          onPress: () => payDebtInstallment(debt.id, true, language),
        },
        {
          label: t('debts_payOnly'),
          variant: 'cancel',
          onPress: () => payDebtInstallment(debt.id, false, language),
        },
        { label: t('confirm_cancelBtn'), variant: 'cancel', onPress: () => {} },
      ],
    });
  };

  // Instant one-tap undo with NO confirmation modal
  const handleUndoInstallment = (debt: Debt) => {
    if (debt.paidInstallments <= 0 || debt.paidInstallments >= debt.totalInstallments) return;
    undoDebtInstallment(debt.id);
  };

  const handleDeleteDebt = (debt: Debt, fromPlanModal = false) => {
    const openSheet = () =>
      setConfirmSheet({
        title: t('debts_deleteTitle'),
        message: t('debts_deleteMsg', { name: debt.bankName || debt.name }),
        actions: [
          {
            label: t('confirm_cancelBtn'),
            variant: 'cancel',
            onPress: () => {
              if (fromPlanModal) setPlanDebtId(debt.id);
            },
          },
          {
            label: t('common_delete'),
            variant: 'destructive',
            onPress: () => {
              deleteDebt(debt.id);
            },
          },
        ],
      });

    if (fromPlanModal) {
      // Avoid stacking two simultaneous <Modal> instances on iOS
      setPlanDebtId(null);
      setTimeout(openSheet, 180);
    } else {
      openSheet();
    }
  };

  const handlePendingCardPress = (debt: Debt) => {
    setConfirmSheet({
      title: debt.bankName || debt.name,
      message: debt.description || getCategoryLabel(debt.category),
      actions: [
        {
          label: t('debts_activateBtn'),
          variant: 'primary',
          onPress: () => {
            if (!profile.isPro && activeList.length >= FREE_LIMIT_ACTIVE_DEBTS) {
              setTimeout(() => {
                setConfirmSheet({
                  title: t('limit_title'),
                  message: t('limit_activeDebtMsg'),
                  actions: [
                    { label: t('confirm_cancelBtn'), variant: 'cancel', onPress: () => {} },
                    { label: t('limit_upgradeBtn'), variant: 'primary', onPress: onOpenPaywall },
                  ],
                });
              }, 160);
              return;
            }
            activatePendingDebt(debt.id);
          },
        },
        {
          label: t('debts_planBtn'),
          variant: 'cancel',
          onPress: () => setPlanDebtId(debt.id),
        },
        {
          label: t('common_delete'),
          variant: 'destructive',
          onPress: () => deleteDebt(debt.id),
        },
        { label: t('confirm_cancelBtn'), variant: 'cancel', onPress: () => {} },
      ],
    });
  };

  const stepCalendarMonth = (delta: number) => {
    if (!profile.isPro) {
      onOpenPaywall();
      return;
    }
    const total = calMonth + delta;
    if (total < 0) {
      setCalYear((y) => y - 1);
      setCalMonth(11);
    } else if (total > 11) {
      setCalYear((y) => y + 1);
      setCalMonth(0);
    } else {
      setCalMonth(total);
    }
  };

  const scheduleItems = useMemo(
    () => (planDebt ? buildInstallmentSchedule(planDebt) : []),
    [planDebt]
  );

  const renderCurrentCard = (debt: Debt) => {
    const remainingAmt = getRemainingDebtAmount(debt);
    const monthlyAmt = getMonthlyInstallment(debt);
    const pct =
      debt.totalInstallments > 0
        ? Math.round((debt.paidInstallments / debt.totalInstallments) * 100)
        : 0;
    const status = getDebtStatus(debt);
    const isCompleted = status === 'paid';

    return (
      <View key={debt.id} style={[styles.debtCard, shadow.card]}>
        <View style={styles.debtCardTop}>
          <View style={styles.debtAvatar}>
            <Ionicons
              name={
                debt.category === 'personal'
                  ? 'person'
                  : debt.category === 'credit_card'
                  ? 'card'
                  : 'business'
              }
              size={20}
              color={colors.primary}
            />
          </View>
          <View style={styles.catBadge}>
            <Text style={styles.catBadgeText}>{getCategoryLabel(debt.category)}</Text>
          </View>
          {isCompleted ? (
            <View style={[styles.statusBadge, styles.completedTopBadge]}>
              <Ionicons name="checkmark-circle" size={14} color={colors.income} />
              <Text style={[styles.statusBadgeText, { color: colors.income }]}>
                {t('debts_completedBadge')}
              </Text>
            </View>
          ) : (
            <View style={styles.debtRightTop}>
              <Text style={styles.monthlyMicro}>{t('debts_monthlyLabel')}</Text>
              <Text style={styles.debtTotalTop} numberOfLines={1}>
                {formatCurrency(monthlyAmt, profile.currency, profile.privacyMode)}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.debtBodyBlock}>
          <Text style={styles.debtBankTitle} numberOfLines={1}>
            {debt.bankName || debt.name}
          </Text>
          <Text style={styles.debtSubInfo} numberOfLines={1}>
            {debt.description || debt.name}
          </Text>
        </View>

        <View style={styles.debtProgressRow}>
          <Text style={styles.debtProgressLabel} numberOfLines={1}>
            {t('debts_installmentShort', {
              paid: debt.paidInstallments,
              total: debt.totalInstallments,
              percent: formatPercent(pct),
            })}
          </Text>
          <Text style={styles.debtDueLabel} numberOfLines={1}>
            {t('debts_remainingShort')}{' '}
            {formatCurrency(remainingAmt, profile.currency, profile.privacyMode)}
          </Text>
        </View>

        <View style={styles.debtTrack}>
          <View
            style={[
              styles.debtTrackFill,
              {
                width: `${Math.min(100, pct)}%`,
                backgroundColor: isCompleted ? colors.income : colors.primary,
              },
            ]}
          />
        </View>

        <View style={styles.cardBtnRow}>
          <TouchableOpacity
            style={styles.outlineBtn}
            activeOpacity={0.75}
            onPress={() => setPlanDebtId(debt.id)}
          >
            <Text style={styles.outlineBtnText}>{t('debts_planBtn')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.outlineBtn, styles.deleteInsideBtn]}
            activeOpacity={0.75}
            onPress={() => handleDeleteDebt(debt)}
          >
            <Ionicons name="trash-outline" size={14} color={colors.primary} />
            <Text style={styles.outlineBtnText}>{t('common_delete')}</Text>
          </TouchableOpacity>

          <View style={styles.rightActionsWrap}>
            {!isCompleted && debt.paidInstallments > 0 && (
              <TouchableOpacity
                style={styles.undoBtn}
                activeOpacity={0.7}
                onPress={() => handleUndoInstallment(debt)}
                accessibilityLabel={t('debts_undoConfirmTitle')}
              >
                <Ionicons name="arrow-undo" size={18} color={colors.primary} />
              </TouchableOpacity>
            )}

            {!isCompleted && (
              <TouchableOpacity
                style={styles.solidActionBtn}
                activeOpacity={0.82}
                onPress={() => handlePayInstallment(debt)}
              >
                <Text style={styles.solidActionText} numberOfLines={1}>
                  {t('debts_payOneBtn')}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    );
  };

  const renderPendingCard = (debt: Debt) => {
    const startLabel = debt.startDate ? formatDate(debt.startDate) : formatDate(debt.createdAt);
    return (
      <TouchableOpacity
        key={debt.id}
        style={[styles.debtCard, shadow.card]}
        activeOpacity={0.82}
        onPress={() => handlePendingCardPress(debt)}
      >
        <View style={styles.debtCardTop}>
          <View style={styles.debtAvatar}>
            <Ionicons
              name={
                debt.category === 'personal'
                  ? 'person'
                  : debt.category === 'credit_card'
                  ? 'card'
                  : 'business'
              }
              size={20}
              color={colors.primary}
            />
          </View>
          <View style={styles.catBadge}>
            <Text style={styles.catBadgeText}>{getCategoryLabel(debt.category)}</Text>
          </View>
          <View style={styles.debtRightTop}>
            <Text style={styles.pendingNameTop} numberOfLines={1}>
              {debt.name}
            </Text>
          </View>
        </View>

        <View style={styles.pendingMidRow}>
          <View style={styles.pendingMeta}>
            <Text style={styles.debtBankTitle} numberOfLines={1}>
              {debt.bankName || debt.name}
            </Text>
            <Text style={styles.debtSubInfo} numberOfLines={1}>
              {debt.description || getCategoryLabel(debt.category)}
            </Text>
          </View>
          <Text style={styles.pendingAmt}>
            {formatCurrency(debt.totalAmount, profile.currency, profile.privacyMode, 0)}
          </Text>
        </View>

        <View style={styles.pendingFooter}>
          <View style={styles.startDatePill}>
            <Text style={styles.startDateText} numberOfLines={1}>
              {t('debts_startLabel', { date: startLabel })}
            </Text>
          </View>
          <View style={styles.waitingPill}>
            <Text style={styles.waitingPillText}>{t('debts_pendingPill')}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Top App Title + Live Balance Pill */}
        <View style={styles.headerRow}>
          <View style={styles.headerBrandWrap}>
            <AppLogo size={36} style={shadow.card} />
            <View style={styles.headerLeft}>
              <Text style={styles.appTitle} numberOfLines={1}>
                {t('appName')}
              </Text>
              <Text style={styles.headerSubtitle} numberOfLines={1}>
                {t('debts_title')}
              </Text>
            </View>
          </View>
          <View style={[styles.balancePill, shadow.card]}>
            <Ionicons name="wallet" size={16} color={colors.primaryDark} />
            <Text style={styles.balancePillText} numberOfLines={1}>
              {formatCurrency(budgetSummary.remaining, profile.currency, profile.privacyMode)}
            </Text>
          </View>
        </View>

        {/* Purple Summary Card */}
        <LinearGradient
          colors={[colors.gradientStart, colors.gradientEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.heroCard, shadow.card]}
        >
          <View style={styles.heroTopRow}>
            <View style={styles.heroLeft}>
              <Text style={styles.heroMicro}>{t('debts_remainingDebt')}</Text>
              <Text style={styles.heroAmount} numberOfLines={1} adjustsFontSizeToFit>
                {formatCurrency(summary.remaining, profile.currency, profile.privacyMode)}
              </Text>
              <Text style={styles.heroTotalSub}>
                {t('debts_totalDebt', {
                  amount: formatCurrency(summary.totalAmount, profile.currency, profile.privacyMode),
                })}
              </Text>
            </View>

            <View style={styles.heroDueBox}>
              <Text style={styles.heroDueLabel}>{t('debts_dueThisMonth')}</Text>
              <Text style={styles.heroDueAmount} numberOfLines={1} adjustsFontSizeToFit>
                {formatCurrency(summary.dueThisMonth, profile.currency, profile.privacyMode)}
              </Text>
              <Text style={styles.heroDueCount}>
                {t('debts_activeInstallments', { count: summary.activeCount })}
              </Text>
            </View>
          </View>

          <View style={styles.progressLabels}>
            <Text style={styles.progressText}>
              {t('debts_paymentProgress', {
                percent: formatPercent(summary.progressPct, 1),
              })}
            </Text>
            <Text style={styles.progressText}>
              {formatCurrency(summary.totalPaid, profile.currency, profile.privacyMode)}
            </Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${summary.progressPct}%` }]} />
          </View>

          <View style={styles.noticePill}>
            <Ionicons name="notifications-outline" size={16} color={colors.white} />
            <Text style={styles.noticeText} numberOfLines={1}>
              {summary.upcomingDebt
                ? t('debts_nextUpcoming', {
                    name: summary.upcomingDebt.bankName || summary.upcomingDebt.name,
                    day: summary.upcomingDebt.dueDay,
                  })
                : t('debts_noUpcoming')}
            </Text>
          </View>
        </LinearGradient>

        {/* Action Row */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.actionPill}
            activeOpacity={0.78}
            onPress={handleOpenAddDebt}
          >
            <Text style={styles.actionPillText}>{t('debts_addDebt')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionPill}
            activeOpacity={0.78}
            onPress={() => setMonthModalVisible(true)}
          >
            <Text style={styles.actionPillText}>
              {formatMonthYear(selectedYear, selectedMonth)}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Horizontal Category Cards */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catCardsScroll}
        >
          <CategorySummaryCard
            icon="business-outline"
            iconBg={colors.lavenderSoft}
            iconColor={colors.primaryDark}
            title={t('debts_catLoan')}
            amount={formatCurrency(summary.loan.remaining, profile.currency, profile.privacyMode)}
            monthly={`${formatCurrency(summary.loan.monthly, profile.currency, profile.privacyMode)} ${t('common_monthlySuffix')}`}
            active={categoryFilter === 'loan'}
            onPress={() => setCategoryFilter((c) => (c === 'loan' ? 'all' : 'loan'))}
          />
          <CategorySummaryCard
            icon="card-outline"
            iconBg={colors.pinkSoft}
            iconColor={colors.pinkAccent}
            title={t('debts_catCreditCard')}
            amount={formatCurrency(summary.credit_card.remaining, profile.currency, profile.privacyMode)}
            monthly={`${formatCurrency(summary.credit_card.monthly, profile.currency, profile.privacyMode)} ${t('common_monthlySuffix')}`}
            active={categoryFilter === 'credit_card'}
            onPress={() =>
              setCategoryFilter((c) => (c === 'credit_card' ? 'all' : 'credit_card'))
            }
          />
          <CategorySummaryCard
            icon="people-outline"
            iconBg={colors.infoBlueSoft}
            iconColor={colors.infoBlue}
            title={t('debts_catPersonal')}
            amount={formatCurrency(summary.personal.remaining, profile.currency, profile.privacyMode)}
            monthly={`${formatCurrency(summary.personal.monthly, profile.currency, profile.privacyMode)} ${t('common_monthlySuffix')}`}
            active={categoryFilter === 'personal'}
            onPress={() => setCategoryFilter((c) => (c === 'personal' ? 'all' : 'personal'))}
          />
        </ScrollView>

        {/* Search Input */}
        <View style={[styles.searchBox, shadow.card]}>
          <Ionicons name="search-outline" size={18} color={colors.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={t('debts_searchPlaceholder')}
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {/* Category Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
        >
          {(
            [
              { id: 'all', label: t('common_all') },
              { id: 'loan', label: t('debts_catLoan') },
              { id: 'credit_card', label: t('debts_catCreditCard') },
              { id: 'personal', label: t('debts_catPersonal') },
            ] as const
          ).map((chip) => {
            const active = categoryFilter === chip.id;
            return (
              <TouchableOpacity
                key={chip.id}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setCategoryFilter(chip.id)}
              >
                {active && <Ionicons name="checkmark" size={14} color={colors.white} />}
                <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                  {chip.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Status & Sort Dropdowns */}
        <View style={styles.dropdownRow}>
          <TouchableOpacity
            style={styles.dropdownBtn}
            onPress={() => setStatusModalVisible(true)}
            activeOpacity={0.75}
          >
            <Text style={styles.dropdownText} numberOfLines={1}>
              {getStatusLabel(statusFilter)}
            </Text>
            <Ionicons name="chevron-down" size={16} color={colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.dropdownBtn}
            onPress={() => setSortModalVisible(true)}
            activeOpacity={0.75}
          >
            <Text style={styles.dropdownText} numberOfLines={1}>
              {getSortLabel(sortBy)}
            </Text>
            <Ionicons name="chevron-down" size={16} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Current Debts */}
        <Text style={styles.sectionTitle}>{t('debts_currentDebts')}</Text>

        {activeList.length === 0 ? (
          <TouchableOpacity
            style={styles.sampleDebtCard}
            activeOpacity={0.8}
            onPress={handleOpenAddDebt}
          >
            <View style={styles.debtCardTop}>
              <View style={styles.debtAvatar}>
                <Ionicons name="person" size={20} color={colors.primary} />
              </View>
              <View style={styles.catBadge}>
                <Text style={styles.catBadgeText}>{t('debts_catPersonal')}</Text>
              </View>
              <View style={styles.debtRightTop}>
                <Text style={styles.pendingNameTop} numberOfLines={1}>
                  {t('sample_cardBadge')}
                </Text>
              </View>
            </View>
            <View style={styles.debtBodyBlock}>
              <Text style={styles.debtBankTitle} numberOfLines={1}>
                {t('sample_debtPersonal')}
              </Text>
              <Text style={styles.debtSubInfo} numberOfLines={1}>
                {t('sample_tapToAdd')}
              </Text>
            </View>
            <View style={styles.debtProgressRow}>
              <Text style={styles.debtProgressLabel} numberOfLines={1}>
                {t('debts_installmentShort', {
                  paid: 3,
                  total: 12,
                  percent: formatPercent(25),
                })}
              </Text>
              <Text style={styles.debtDueLabel} numberOfLines={1}>
                {t('debts_remainingShort')}{' '}
                {formatCurrency(
                  profile.currency === 'JPY' ? 120000 : profile.currency === 'KRW' ? 1050000 : profile.currency === 'TRY' ? 12000 : 1200,
                  profile.currency,
                  profile.privacyMode,
                  0
                )}
              </Text>
            </View>
            <View style={styles.debtTrack}>
              <View style={[styles.debtTrackFill, { width: '25%', backgroundColor: colors.primary }]} />
            </View>
          </TouchableOpacity>
        ) : filteredCurrent.length === 0 ? (
          <View style={[styles.emptyCard, shadow.card]}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="card-outline" size={28} color={colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>{t('debts_emptyTitle')}</Text>
            <Text style={styles.emptyDesc}>{t('debts_emptyDesc')}</Text>
          </View>
        ) : (
          <View style={styles.debtList}>{filteredCurrent.map(renderCurrentCard)}</View>
        )}

        {/* Pending Debts */}
        <Text style={[styles.sectionTitle, styles.sectionTopGap]}>
          {t('debts_pendingDebts')}
        </Text>

        {pendingList.length === 0 ? (
          <TouchableOpacity
            style={styles.sampleDebtCard}
            activeOpacity={0.8}
            onPress={handleOpenAddDebt}
          >
            <View style={styles.debtCardTop}>
              <View style={styles.debtAvatar}>
                <Ionicons name="business" size={20} color={colors.primary} />
              </View>
              <View style={styles.catBadge}>
                <Text style={styles.catBadgeText}>{t('debts_catLoan')}</Text>
              </View>
              <View style={styles.debtRightTop}>
                <Text style={styles.pendingNameTop} numberOfLines={1}>
                  {t('sample_cardBadge')}
                </Text>
              </View>
            </View>

            <View style={styles.pendingMidRow}>
              <View style={styles.pendingMeta}>
                <Text style={styles.debtBankTitle} numberOfLines={1}>
                  {t('sample_bank')}
                </Text>
                <Text style={styles.debtSubInfo} numberOfLines={1}>
                  {t('loanType_mortgage')}
                </Text>
              </View>
              <Text style={[styles.pendingAmt, { opacity: 0.78 }]}>
                {formatCurrency(
                  profile.currency === 'JPY' ? 160000 : profile.currency === 'KRW' ? 1400000 : profile.currency === 'TRY' ? 16000 : 1600,
                  profile.currency,
                  profile.privacyMode,
                  0
                )}
              </Text>
            </View>

            <View style={styles.pendingFooter}>
              <View style={styles.startDatePill}>
                <Text style={styles.startDateText} numberOfLines={1}>
                  {t('debts_startLabel', {
                    date: formatDate(new Date(now.getFullYear(), now.getMonth() + 2, 16)),
                  })}
                </Text>
              </View>
              <View style={styles.waitingPill}>
                <Text style={styles.waitingPillText}>{t('debts_pendingPill')}</Text>
              </View>
            </View>
          </TouchableOpacity>
        ) : filteredPending.length === 0 ? (
          <View style={[styles.emptyCard, shadow.card]}>
            <Text style={styles.emptyDesc}>{t('debts_emptyPending')}</Text>
          </View>
        ) : (
          <View style={styles.debtList}>{filteredPending.map(renderPendingCard)}</View>
        )}

        {/* Monthly Payment Calendar */}
        <View style={[styles.calendarCard, shadow.card]}>
          <View style={styles.calendarHeader}>
            <View style={styles.calendarTitleWrap}>
              <Text style={styles.calendarTitle} numberOfLines={1}>
                {t('debts_calendarTitle')}
              </Text>
              {!profile.isPro && (
                <View style={styles.calProPill}>
                  <Ionicons name="lock-closed" size={10} color={colors.white} />
                  <Text style={styles.calProText}>PRO</Text>
                </View>
              )}
            </View>
            <View style={styles.calendarNav}>
              <TouchableOpacity
                onPress={() => stepCalendarMonth(-1)}
                style={styles.calChevronBtn}
                accessibilityLabel={t('proLock_calendarTitle')}
              >
                <Ionicons name="chevron-back" size={16} color={colors.primary} />
              </TouchableOpacity>
              <Text style={styles.calMonthLabel}>
                {formatShortMonthYear(calYear, calMonth)}
              </Text>
              <TouchableOpacity
                onPress={() => stepCalendarMonth(1)}
                style={styles.calChevronBtn}
                accessibilityLabel={t('proLock_calendarTitle')}
              >
                <Ionicons name="chevron-forward" size={16} color={colors.primary} />
              </TouchableOpacity>
            </View>
          </View>

          {calendarItems.length === 0 ? (
            <Text style={styles.calEmptyText}>{t('debts_calendarEmpty')}</Text>
          ) : (
            <View style={styles.calList}>
              {calendarItems.map((item) => (
                <TouchableOpacity
                  key={`${item.debt.id}_${item.installmentNumber}`}
                  style={styles.calRow}
                  activeOpacity={0.75}
                  onPress={() => setPlanDebtId(item.debt.id)}
                >
                  <View
                    style={[
                      styles.calDateBadge,
                      item.paid && { backgroundColor: colors.incomeSoft },
                    ]}
                  >
                    <Text
                      style={[
                        styles.calDayText,
                        item.paid && { color: colors.income },
                      ]}
                    >
                      {item.day}
                    </Text>
                    <Text
                      style={[
                        styles.calMonText,
                        item.paid && { color: colors.income },
                      ]}
                    >
                      {formatShortMonth(calMonth)}
                    </Text>
                  </View>
                  <View style={styles.calMeta}>
                    <Text style={styles.calBankText} numberOfLines={1}>
                      {item.debt.bankName || item.debt.name}
                    </Text>
                    <Text style={styles.calDescText} numberOfLines={1}>
                      {item.debt.description || item.debt.name} • {item.installmentNumber}/
                      {item.debt.totalInstallments}
                    </Text>
                  </View>
                  <Text style={styles.calAmtText}>
                    {formatCurrency(item.amount, profile.currency, profile.privacyMode, 0)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Upgraded Installment Payment Plan Modal */}
      <Modal
        visible={Boolean(planDebt)}
        transparent
        animationType="slide"
        onRequestClose={() => setPlanDebtId(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={styles.modalOverlayTouch} onPress={() => setPlanDebtId(null)} />
          <View style={[styles.modalSheet, { paddingBottom: Math.max(insets.bottom, 18) }]}>
            <View style={styles.sheetHandle} />
            <View style={styles.modalHeader}>
              <View style={styles.planTitleWrap}>
                <Text style={styles.modalTitle} numberOfLines={1}>
                  {planDebt
                    ? t('debts_planTitleWithName', { name: planDebt.bankName || planDebt.name })
                    : t('debts_planModalTitle')}
                </Text>
                {planDebt ? (
                  <Text style={styles.planSubTitle} numberOfLines={1}>
                    {t('debts_planSubtitle', {
                      desc: planDebt.description || planDebt.name,
                      amount: formatCurrency(planDebt.totalAmount, profile.currency, profile.privacyMode),
                      total: planDebt.totalInstallments,
                    })}
                  </Text>
                ) : null}
              </View>
              <View style={styles.planHeaderActions}>
                {planDebt ? (
                  <TouchableOpacity
                    style={styles.planDeleteBtn}
                    activeOpacity={0.75}
                    onPress={() => handleDeleteDebt(planDebt, true)}
                    accessibilityLabel={t('common_delete')}
                  >
                    <Ionicons name="trash-outline" size={18} color={colors.expense} />
                  </TouchableOpacity>
                ) : null}
                <TouchableOpacity
                  style={styles.planCloseBtn}
                  onPress={() => setPlanDebtId(null)}
                >
                  <Ionicons name="close" size={20} color={colors.textPrimary} />
                </TouchableOpacity>
              </View>
            </View>

            {isPlanCompleted ? (
              <View style={styles.completedPlanNotice}>
                <Ionicons name="checkmark-circle" size={18} color={colors.income} />
                <Text style={styles.completedPlanNoticeText}>
                  {t('debts_completedReadOnly')}
                </Text>
              </View>
            ) : null}

            <FlatList
              data={scheduleItems}
              keyExtractor={(item) => String(item.number)}
              style={styles.planList}
              contentContainerStyle={styles.planListContent}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.planCard, item.paid && styles.planCardPaid]}
                  activeOpacity={isPlanCompleted ? 1 : 0.75}
                  disabled={isPlanCompleted}
                  onPress={() =>
                    !isPlanCompleted && planDebt && toggleInstallmentPaid(planDebt.id, item.number)
                  }
                >
                  <View
                    style={[
                      styles.planNumCircle,
                      item.paid ? styles.planNumCirclePaid : styles.planNumCircleWait,
                    ]}
                  >
                    <Text
                      style={[
                        styles.planNumText,
                        item.paid ? styles.planNumTextPaid : styles.planNumTextWait,
                      ]}
                    >
                      {item.number}
                    </Text>
                  </View>

                  <Text style={styles.planDateLabel} numberOfLines={1}>
                    {formatDayMonth(item.dueDate)}
                  </Text>

                  <Text style={styles.planAmtLabel}>
                    {formatCurrency(item.amount, profile.currency, profile.privacyMode)}
                  </Text>

                  <View
                    style={[
                      styles.planStatusPill,
                      item.paid ? styles.planStatusPaid : styles.planStatusWait,
                    ]}
                  >
                    <Text
                      style={[
                        styles.planStatusText,
                        item.paid ? styles.planStatusTextPaid : styles.planStatusTextWait,
                      ]}
                    >
                      {item.paid ? t('debts_statusPaid') : t('debts_statusWaiting')}
                    </Text>
                  </View>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* Month Picker Modal */}
      <Modal
        visible={monthModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMonthModalVisible(false)}
      >
        <View style={styles.centerBackdrop}>
          <View style={styles.monthDialog}>
            <View style={styles.monthDialogHeader}>
              <Text style={styles.modalTitle}>{t('monthModal_title')}</Text>
              <TouchableOpacity onPress={() => setMonthModalVisible(false)}>
                <Ionicons name="close" size={22} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <View style={styles.yearRow}>
              <TouchableOpacity
                style={styles.yearStepBtn}
                onPress={() => setSelectedYear((y) => y - 1)}
              >
                <Ionicons name="chevron-back" size={20} color={colors.primaryDark} />
              </TouchableOpacity>
              <Text style={styles.yearText}>{selectedYear}</Text>
              <TouchableOpacity
                style={styles.yearStepBtn}
                onPress={() => setSelectedYear((y) => y + 1)}
              >
                <Ionicons name="chevron-forward" size={20} color={colors.primaryDark} />
              </TouchableOpacity>
            </View>

            <View style={styles.monthsGrid}>
              {Array.from({ length: 12 }, (_, idx) => {
                const active = idx === selectedMonth;
                return (
                  <TouchableOpacity
                    key={idx}
                    style={[styles.monthCell, active && styles.monthCellActive]}
                    onPress={() => {
                      setSelectedMonth(idx);
                      if (profile.isPro) {
                        setCalYear(selectedYear);
                        setCalMonth(idx);
                      }
                      setMonthModalVisible(false);
                    }}
                  >
                    <Text
                      style={[styles.monthCellText, active && styles.monthCellTextActive]}
                      numberOfLines={1}
                    >
                      {t(`month_${idx}` as TranslationKey)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>

      <PickerModal
        visible={statusModalVisible}
        title={t('debts_statusAll')}
        options={statusOptions}
        selectedValue={statusFilter}
        onSelect={setStatusFilter}
        onClose={() => setStatusModalVisible(false)}
      />

      <PickerModal
        visible={sortModalVisible}
        title={t('debts_sortDueSoon')}
        options={sortOptions}
        selectedValue={sortBy}
        onSelect={setSortBy}
        onClose={() => setSortModalVisible(false)}
      />

      <ConfirmSheetModal
        visible={Boolean(confirmSheet)}
        title={confirmSheet?.title ?? ''}
        message={confirmSheet?.message ?? ''}
        actions={confirmSheet?.actions ?? []}
        onClose={() => setConfirmSheet(null)}
      />
    </View>
  );
};

const CategorySummaryCard: React.FC<{
  icon: string;
  iconBg: string;
  iconColor: string;
  title: string;
  amount: string;
  monthly: string;
  active: boolean;
  onPress: () => void;
}> = ({ icon, iconBg, iconColor, title, amount, monthly, active, onPress }) => (
  <TouchableOpacity
    style={[styles.catSummaryCard, shadow.card, active && styles.catSummaryCardActive]}
    onPress={onPress}
    activeOpacity={0.78}
  >
    <View style={[styles.catSummaryIcon, { backgroundColor: iconBg }]}>
      <Ionicons name={icon as never} size={20} color={iconColor} />
    </View>
    <Text style={styles.catSummaryTitle} numberOfLines={1}>
      {title}
    </Text>
    <Text style={styles.catSummaryAmount} numberOfLines={1} adjustsFontSizeToFit>
      {amount}
    </Text>
    <Text style={styles.catSummaryMonthly} numberOfLines={1}>
      {monthly}
    </Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 100,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    gap: 10,
  },
  headerBrandWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerLeft: {
    flex: 1,
  },
  appTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  headerSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  balancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    maxWidth: 170,
  },
  balancePillText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  heroCard: {
    borderRadius: 26,
    padding: 18,
    marginBottom: 14,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 16,
  },
  heroLeft: {
    flex: 1,
  },
  heroMicro: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  heroAmount: {
    color: colors.white,
    fontSize: 28,
    fontWeight: '800',
    marginVertical: 4,
  },
  heroTotalSub: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 12,
    fontWeight: '500',
  },
  heroDueBox: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minWidth: 124,
    maxWidth: 150,
  },
  heroDueLabel: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 11,
    fontWeight: '600',
  },
  heroDueAmount: {
    color: colors.white,
    fontSize: 17,
    fontWeight: '800',
    marginVertical: 3,
  },
  heroDueCount: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 11,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  progressText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '600',
  },
  progressTrack: {
    height: 7,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    overflow: 'hidden',
    marginBottom: 14,
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.white,
    borderRadius: 4,
  },
  noticePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
  },
  noticeText: {
    flex: 1,
    color: colors.white,
    fontSize: 12,
    fontWeight: '600',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
    flexWrap: 'wrap',
  },
  actionPill: {
    backgroundColor: colors.lavenderSoft,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 18,
  },
  actionPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  catCardsScroll: {
    gap: 12,
    paddingRight: 4,
    marginBottom: 14,
  },
  catSummaryCard: {
    width: 142,
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  catSummaryCardActive: {
    borderColor: colors.primary,
    backgroundColor: '#FAF8FF',
  },
  catSummaryIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  catSummaryTitle: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  catSummaryAmount: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: 2,
  },
  catSummaryMonthly: {
    fontSize: 11,
    color: colors.primary,
    fontWeight: '600',
    marginTop: 4,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 46,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    color: colors.textPrimary,
  },
  chipsScroll: {
    gap: 8,
    marginBottom: 12,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  filterChipTextActive: {
    color: colors.white,
  },
  dropdownRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  dropdownBtn: {
    flex: 1,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  dropdownText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 12,
  },
  sectionTopGap: {
    marginTop: 22,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  emptyIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  emptyDesc: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  debtList: {
    gap: 12,
  },
  sampleDebtCard: {
    backgroundColor: '#FAF8FF',
    borderRadius: 22,
    padding: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#D6C8F0',
  },
  debtCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  debtCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  debtAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catBadge: {
    backgroundColor: colors.lavenderSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  catBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  debtRightTop: {
    flex: 1,
    alignItems: 'flex-end',
  },
  monthlyMicro: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  debtTotalTop: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primaryDark,
    marginTop: 1,
  },
  debtBodyBlock: {
    marginBottom: 12,
  },
  debtBankTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  debtSubInfo: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  debtProgressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
    gap: 8,
  },
  debtProgressLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
    flexShrink: 1,
  },
  debtDueLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
    flexShrink: 1,
  },
  debtTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.lavenderSoft,
    overflow: 'hidden',
    marginBottom: 14,
  },
  debtTrackFill: {
    height: '100%',
    borderRadius: 4,
  },
  cardBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    rowGap: 8,
  },
  outlineBtn: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  deleteInsideBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  completedTopBadge: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.incomeSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  outlineBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  rightActionsWrap: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  undoBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  solidActionBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    flexShrink: 1,
  },
  solidActionText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.white,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  pendingNameTop: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    fontStyle: 'italic',
    textDecorationLine: 'underline',
  },
  pendingMidRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    gap: 10,
  },
  pendingMeta: {
    flex: 1,
  },
  pendingAmt: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primary,
  },
  pendingFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  startDatePill: {
    backgroundColor: colors.lavenderSoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    flexShrink: 1,
  },
  startDateText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.primary,
  },
  waitingPill: {
    backgroundColor: '#ECEBF0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  waitingPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  calendarCard: {
    marginTop: 22,
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    gap: 8,
  },
  calendarTitleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  calendarTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    flexShrink: 1,
  },
  calProPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.primary,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  calProText: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: 0.4,
  },
  calendarNav: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  calChevronBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calMonthLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
    minWidth: 68,
    textAlign: 'center',
  },
  calEmptyText: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: 14,
  },
  calList: {
    gap: 12,
  },
  calRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  calDateBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calDayText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primaryDark,
    lineHeight: 16,
  },
  calMonText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.primary,
  },
  calMeta: {
    flex: 1,
  },
  calBankText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  calDescText: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  calAmtText: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  modalOverlayTouch: {
    flex: 1,
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 10,
    maxHeight: '82%',
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    gap: 10,
  },
  planTitleWrap: {
    flex: 1,
  },
  planSubTitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 3,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  planCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  planHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  planDeleteBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F3D2D8',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF5F7',
  },
  completedPlanNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.incomeSoft,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    marginBottom: 12,
  },
  completedPlanNoticeText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#0D9668',
  },
  planList: {
    maxHeight: 440,
  },
  planListContent: {
    gap: 10,
    paddingBottom: 10,
  },
  planCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  planCardPaid: {
    backgroundColor: '#F1FCF6',
    borderColor: '#C5EED7',
  },
  planNumCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planNumCirclePaid: {
    backgroundColor: '#12B981',
  },
  planNumCircleWait: {
    backgroundColor: colors.lavenderSoft,
  },
  planNumText: {
    fontSize: 12,
    fontWeight: '800',
  },
  planNumTextPaid: {
    color: colors.white,
  },
  planNumTextWait: {
    color: colors.primaryDark,
  },
  planDateLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  planAmtLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.textPrimary,
    marginRight: 4,
  },
  planStatusPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  planStatusPaid: {
    backgroundColor: '#DEF7EA',
  },
  planStatusWait: {
    backgroundColor: colors.lavenderSoft,
  },
  planStatusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  planStatusTextPaid: {
    color: '#0D9668',
  },
  planStatusTextWait: {
    color: colors.primaryDark,
  },
  centerBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  monthDialog: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 20,
  },
  monthDialogHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  yearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    paddingHorizontal: 8,
  },
  yearStepBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  yearText: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  monthsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  monthCell: {
    width: '31%',
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: colors.background,
    alignItems: 'center',
  },
  monthCellActive: {
    backgroundColor: colors.primary,
  },
  monthCellText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  monthCellTextActive: {
    color: colors.white,
  },
});
