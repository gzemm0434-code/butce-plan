import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PickerModal, type PickerOption } from '../components/PickerModal';
import { useFinance } from '../context/FinanceContext';
import { useI18n, type TranslationKey } from '../i18n';
import { colors, shadow } from '../theme/colors';
import type { Debt, DebtCategory, DebtSort, DebtStatus } from '../types/finance';
import {
  buildInstallmentSchedule,
  computeBudgetSummary,
  daysUntilDue,
  getDebtStatus,
  getMonthlyInstallment,
  getPaidDebtAmount,
  getRemainingDebtAmount,
} from '../utils/finance';

export const DebtsScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { language, t, formatCurrency, formatMonthYear, formatShortDate, formatPercent } = useI18n();
  const {
    profile,
    transactions,
    debts,
    addDebt,
    activatePendingDebt,
    payDebtInstallment,
    deleteDebt,
  } = useFinance();

  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  const [monthModalVisible, setMonthModalVisible] = useState(false);

  const [categoryFilter, setCategoryFilter] = useState<'all' | DebtCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | DebtStatus>('all');
  const [sortBy, setSortBy] = useState<DebtSort>('due_soon');
  const [searchQuery, setSearchQuery] = useState('');

  const [statusModalVisible, setStatusModalVisible] = useState(false);
  const [sortModalVisible, setSortModalVisible] = useState(false);
  const [planDebt, setPlanDebt] = useState<Debt | null>(null);

  // Add debt modal
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [debtName, setDebtName] = useState('');
  const [debtBankName, setDebtBankName] = useState('');
  const [debtCategory, setDebtCategory] = useState<DebtCategory>('credit_card');
  const [debtTotal, setDebtTotal] = useState('');
  const [debtInstallments, setDebtInstallments] = useState('6');
  const [debtPaid, setDebtPaid] = useState('0');
  const [debtDueDay, setDebtDueDay] = useState('15');
  const [debtPending, setDebtPending] = useState(false);
  const [formError, setFormError] = useState('');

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
          !(d.bankName ?? '').toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'due_soon') return daysUntilDue(a.dueDay) - daysUntilDue(b.dueDay);
        if (sortBy === 'due_late') return daysUntilDue(b.dueDay) - daysUntilDue(a.dueDay);
        if (sortBy === 'amount_high') {
          return getRemainingDebtAmount(b) - getRemainingDebtAmount(a);
        }
        return getRemainingDebtAmount(a) - getRemainingDebtAmount(b);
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
      { value: 'amount_high', label: t('debts_sortAmountHigh') },
      { value: 'amount_low', label: t('debts_sortAmountLow') },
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

  const openAddModal = () => {
    setDebtName('');
    setDebtBankName('');
    setDebtCategory('credit_card');
    setDebtTotal('');
    setDebtInstallments('6');
    setDebtPaid('0');
    setDebtDueDay('15');
    setDebtPending(false);
    setFormError('');
    setAddModalVisible(true);
  };

  const handleSaveDebt = () => {
    setFormError('');
    if (!debtName.trim()) {
      setFormError(t('debtModal_errorName'));
      return;
    }
    const totalAmount = parseFloat(debtTotal.replace(/[^0-9.,]/g, '').replace(',', '.'));
    if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
      setFormError(t('debtModal_errorAmount'));
      return;
    }
    const totalInst = parseInt(debtInstallments.replace(/[^0-9]/g, ''), 10);
    if (!Number.isFinite(totalInst) || totalInst < 1) {
      setFormError(t('debtModal_errorInstallments'));
      return;
    }
    const paidRaw = parseInt(debtPaid.replace(/[^0-9]/g, ''), 10);
    const paidInst = Number.isFinite(paidRaw)
      ? Math.max(0, Math.min(totalInst, paidRaw))
      : 0;
    const dueDay = parseInt(debtDueDay.replace(/[^0-9]/g, ''), 10);
    if (!Number.isFinite(dueDay) || dueDay < 1 || dueDay > 31) {
      setFormError(t('debtModal_errorDueDay'));
      return;
    }

    addDebt({
      name: debtName.trim(),
      bankName: debtBankName.trim() || undefined,
      category: debtCategory,
      totalAmount,
      totalInstallments: totalInst,
      paidInstallments: paidInst,
      dueDay,
      pending: debtPending,
    });
    setAddModalVisible(false);
  };

  const handlePayInstallment = (debt: Debt) => {
    const instAmt = formatCurrency(
      getMonthlyInstallment(debt),
      profile.currency,
      profile.privacyMode
    );
    Alert.alert(
      t('debts_payConfirmTitle'),
      t('debts_payConfirmMsg', { name: debt.name, amount: instAmt }),
      [
        { text: t('common_cancel'), style: 'cancel' },
        {
          text: t('debts_payOnly'),
          onPress: () => payDebtInstallment(debt.id, false, language),
        },
        {
          text: t('debts_payAndRecord'),
          onPress: () => payDebtInstallment(debt.id, true, language),
        },
      ]
    );
  };

  const handleDeleteDebt = (debt: Debt) => {
    Alert.alert(t('debts_deleteTitle'), t('debts_deleteMsg', { name: debt.name }), [
      { text: t('common_cancel'), style: 'cancel' },
      {
        text: t('common_delete'),
        style: 'destructive',
        onPress: () => deleteDebt(debt.id),
      },
    ]);
  };

  const scheduleItems = useMemo(() => (planDebt ? buildInstallmentSchedule(planDebt) : []), [planDebt]);

  const renderDebtCard = (debt: Debt, isPendingSection: boolean) => {
    const remainingAmt = getRemainingDebtAmount(debt);
    const pct =
      debt.totalInstallments > 0
        ? Math.round((debt.paidInstallments / debt.totalInstallments) * 100)
        : 0;
    const status = getDebtStatus(debt);

    return (
      <View key={debt.id} style={[styles.debtCard, shadow.card]}>
        <View style={styles.debtCardTop}>
          <View style={styles.debtAvatar}>
            <Ionicons
              name={debt.category === 'personal' ? 'person' : debt.category === 'credit_card' ? 'card' : 'business'}
              size={20}
              color={colors.primary}
            />
          </View>
          <View style={styles.catBadge}>
            <Text style={styles.catBadgeText}>{getCategoryLabel(debt.category)}</Text>
          </View>
          <View style={styles.debtRightTop}>
            <Text style={styles.debtNameTop} numberOfLines={1}>
              {debt.name}
            </Text>
            <Text style={styles.debtTotalTop}>
              {formatCurrency(debt.totalAmount, profile.currency, profile.privacyMode, 0)}
            </Text>
          </View>
        </View>

        <View style={styles.debtBodyBlock}>
          <Text style={styles.debtBankTitle} numberOfLines={1}>
            {debt.bankName || debt.name}
          </Text>
          <Text style={styles.debtSubInfo}>
            {t('debts_dueDayLabel', { day: debt.dueDay })}
          </Text>
        </View>

        <View style={styles.debtProgressRow}>
          <Text style={styles.debtProgressLabel}>
            {t('debts_installmentShort', {
              paid: debt.paidInstallments,
              total: debt.totalInstallments,
              percent: formatPercent(pct),
            })}
          </Text>
          <Text style={styles.debtDueLabel}>
            {t('debts_remainingShort')}{' '}
            {formatCurrency(remainingAmt, profile.currency, profile.privacyMode, 0)}
          </Text>
        </View>

        <View style={styles.debtTrack}>
          <View
            style={[
              styles.debtTrackFill,
              {
                width: `${Math.min(100, pct)}%`,
                backgroundColor: status === 'paid' ? colors.income : colors.primary,
              },
            ]}
          />
        </View>

        <View style={styles.cardBtnRow}>
          <TouchableOpacity
            style={styles.outlineBtn}
            activeOpacity={0.75}
            onPress={() => setPlanDebt(debt)}
          >
            <Text style={styles.outlineBtnText}>{t('debts_planBtn')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.outlineBtn}
            activeOpacity={0.75}
            onPress={() => handleDeleteDebt(debt)}
          >
            <Text style={styles.outlineBtnText}>{t('common_delete')}</Text>
          </TouchableOpacity>

          {isPendingSection ? (
            <TouchableOpacity
              style={styles.solidActionBtn}
              activeOpacity={0.82}
              onPress={() => activatePendingDebt(debt.id)}
            >
              <Text style={styles.solidActionText}>{t('debts_activateBtn')}</Text>
            </TouchableOpacity>
          ) : status !== 'paid' ? (
            <TouchableOpacity
              style={styles.solidActionBtn}
              activeOpacity={0.82}
              onPress={() => handlePayInstallment(debt)}
            >
              <Text style={styles.solidActionText}>{t('debts_payOneBtn')}</Text>
            </TouchableOpacity>
          ) : (
            <View style={[styles.statusBadge, { backgroundColor: colors.incomeSoft }]}>
              <Text style={[styles.statusBadgeText, { color: colors.income }]}>
                {t('debts_paidBadge')}
              </Text>
            </View>
          )}
        </View>
      </View>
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
          <View style={styles.headerLeft}>
            <Text style={styles.appTitle}>{t('appName')}</Text>
            <Text style={styles.headerSubtitle}>{t('debts_title')}</Text>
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
                    name: summary.upcomingDebt.name,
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
            onPress={openAddModal}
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

        {filteredCurrent.length === 0 ? (
          <View style={[styles.emptyCard, shadow.card]}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="card-outline" size={28} color={colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>{t('debts_emptyTitle')}</Text>
            <Text style={styles.emptyDesc}>{t('debts_emptyDesc')}</Text>
          </View>
        ) : (
          <View style={styles.debtList}>
            {filteredCurrent.map((debt) => renderDebtCard(debt, false))}
          </View>
        )}

        {/* Pending Debts */}
        <Text style={[styles.sectionTitle, styles.pendingTitle]}>
          {t('debts_pendingDebts')}
        </Text>

        {filteredPending.length === 0 ? (
          <View style={[styles.emptyCard, shadow.card]}>
            <Text style={styles.emptyDesc}>{t('debts_emptyPending')}</Text>
          </View>
        ) : (
          <View style={styles.debtList}>
            {filteredPending.map((debt) => renderDebtCard(debt, true))}
          </View>
        )}
      </ScrollView>

      {/* Installment Payment Plan Modal */}
      <Modal
        visible={Boolean(planDebt)}
        transparent
        animationType="slide"
        onRequestClose={() => setPlanDebt(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={styles.modalOverlayTouch} onPress={() => setPlanDebt(null)} />
          <View style={[styles.modalSheet, { paddingBottom: Math.max(insets.bottom, 18) }]}>
            <View style={styles.sheetHandle} />
            <View style={styles.modalHeader}>
              <View style={styles.planTitleWrap}>
                <Text style={styles.modalTitle}>{t('debts_planModalTitle')}</Text>
                {planDebt ? (
                  <Text style={styles.planSubTitle}>{planDebt.bankName || planDebt.name}</Text>
                ) : null}
              </View>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setPlanDebt(null)}
              >
                <Ionicons name="close" size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <FlatList
              data={scheduleItems}
              keyExtractor={(item) => String(item.number)}
              style={styles.planList}
              renderItem={({ item }) => (
                <View style={styles.planRow}>
                  <View
                    style={[
                      styles.planDot,
                      { backgroundColor: item.paid ? colors.income : colors.lavenderTint },
                    ]}
                  >
                    <Ionicons
                      name={item.paid ? 'checkmark' : 'time-outline'}
                      size={14}
                      color={item.paid ? colors.white : colors.primaryDark}
                    />
                  </View>
                  <View style={styles.planMeta}>
                    <Text style={styles.planRowTitle}>
                      {t('debts_installmentItem', { num: item.number })}
                    </Text>
                    <Text style={styles.planRowDate}>{formatShortDate(item.dueDate)}</Text>
                  </View>
                  <View style={styles.planRight}>
                    <Text style={styles.planRowAmt}>
                      {formatCurrency(item.amount, profile.currency, profile.privacyMode)}
                    </Text>
                    <Text
                      style={[
                        styles.planRowStatus,
                        { color: item.paid ? colors.income : colors.textSecondary },
                      ]}
                    >
                      {item.paid ? t('debts_statusPaid') : t('debts_statusWaiting')}
                    </Text>
                  </View>
                </View>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* Add Debt Modal */}
      <Modal
        visible={addModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setAddModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={styles.modalOverlayTouch}
            onPress={() => setAddModalVisible(false)}
          />
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <View style={[styles.modalSheet, { paddingBottom: Math.max(insets.bottom, 18) }]}>
              <View style={styles.sheetHandle} />
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{t('debtModal_title')}</Text>
                <TouchableOpacity
                  style={styles.modalCloseBtn}
                  onPress={() => setAddModalVisible(false)}
                >
                  <Ionicons name="close" size={20} color={colors.textPrimary} />
                </TouchableOpacity>
              </View>

              <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                <Text style={styles.fieldLabel}>{t('debtModal_nameLabel')}</Text>
                <TextInput
                  value={debtName}
                  onChangeText={setDebtName}
                  placeholder={t('debtModal_namePlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                />

                <Text style={styles.fieldLabel}>{t('debtModal_bankLabel')}</Text>
                <TextInput
                  value={debtBankName}
                  onChangeText={setDebtBankName}
                  placeholder={t('debtModal_bankPlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                />

                <Text style={styles.fieldLabel}>{t('debtModal_categoryLabel')}</Text>
                <View style={styles.catPickRow}>
                  {(['loan', 'credit_card', 'personal'] as DebtCategory[]).map((cat) => (
                    <TouchableOpacity
                      key={cat}
                      style={[
                        styles.catPickBtn,
                        debtCategory === cat && styles.catPickBtnActive,
                      ]}
                      onPress={() => setDebtCategory(cat)}
                    >
                      <Text
                        style={[
                          styles.catPickText,
                          debtCategory === cat && styles.catPickTextActive,
                        ]}
                        numberOfLines={1}
                      >
                        {getCategoryLabel(cat)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={styles.fieldLabel}>{t('debtModal_totalLabel')}</Text>
                <TextInput
                  value={debtTotal}
                  onChangeText={setDebtTotal}
                  keyboardType="decimal-pad"
                  placeholder="0.00"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                />

                <View style={styles.rowTwo}>
                  <View style={styles.flexOne}>
                    <Text style={styles.fieldLabel}>{t('debtModal_installmentsLabel')}</Text>
                    <TextInput
                      value={debtInstallments}
                      onChangeText={(v) => setDebtInstallments(v.replace(/[^0-9]/g, ''))}
                      keyboardType="number-pad"
                      style={styles.input}
                    />
                  </View>
                  <View style={styles.flexOne}>
                    <Text style={styles.fieldLabel}>{t('debtModal_paidLabel')}</Text>
                    <TextInput
                      value={debtPaid}
                      onChangeText={(v) => setDebtPaid(v.replace(/[^0-9]/g, ''))}
                      keyboardType="number-pad"
                      style={styles.input}
                    />
                  </View>
                </View>

                <Text style={styles.fieldLabel}>{t('debtModal_dueDayLabel')}</Text>
                <TextInput
                  value={debtDueDay}
                  onChangeText={(v) => setDebtDueDay(v.replace(/[^0-9]/g, '').slice(0, 2))}
                  keyboardType="number-pad"
                  maxLength={2}
                  style={styles.input}
                />

                <View style={styles.switchRow}>
                  <Text style={styles.switchLabel}>{t('debtModal_pendingLabel')}</Text>
                  <Switch
                    value={debtPending}
                    onValueChange={setDebtPending}
                    trackColor={{ false: colors.lavenderTint, true: colors.primary }}
                    thumbColor={colors.white}
                  />
                </View>

                {formError ? <Text style={styles.errorText}>{formError}</Text> : null}

                <TouchableOpacity style={styles.saveBtn} onPress={handleSaveDebt}>
                  <Text style={styles.saveBtnText}>{t('common_save')}</Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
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
  pendingTitle: {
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
  debtNameTop: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    textDecorationLine: 'underline',
  },
  debtTotalTop: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primaryDark,
    marginTop: 2,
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
  },
  debtDueLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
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
    gap: 8,
  },
  outlineBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  outlineBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  solidActionBtn: {
    marginLeft: 'auto',
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  solidActionText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.white,
  },
  statusBadge: {
    marginLeft: 'auto',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '700',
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
    maxHeight: '85%',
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
  },
  planTitleWrap: {
    flex: 1,
    paddingRight: 10,
  },
  planSubTitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planList: {
    maxHeight: 380,
  },
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: colors.background,
    gap: 12,
  },
  planDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planMeta: {
    flex: 1,
  },
  planRowTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  planRowDate: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  planRight: {
    alignItems: 'flex-end',
  },
  planRowAmt: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  planRowStatus: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: 6,
    marginTop: 4,
  },
  input: {
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.textPrimary,
    marginBottom: 10,
  },
  catPickRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  catPickBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: colors.lavenderSoft,
    alignItems: 'center',
  },
  catPickBtnActive: {
    backgroundColor: colors.primary,
  },
  catPickText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  catPickTextActive: {
    color: colors.white,
  },
  rowTwo: {
    flexDirection: 'row',
    gap: 10,
  },
  flexOne: {
    flex: 1,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 10,
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  errorText: {
    color: colors.expense,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  saveBtn: {
    marginTop: 8,
    marginBottom: 8,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '700',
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
