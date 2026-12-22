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
import { CircularProgress } from '../components/CircularProgress';
import { useFinance } from '../context/FinanceContext';
import { useI18n } from '../i18n';
import { colors, shadow } from '../theme/colors';
import type { Transaction, TransactionCategory, TransactionType } from '../types/finance';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  getCategoryIcon,
  getCategoryLabelKey,
} from '../utils/finance';

interface Props {
  onOpenStats: () => void;
}

export const HomeScreen: React.FC<Props> = ({ onOpenStats }) => {
  const insets = useSafeAreaInsets();
  const { t, formatCurrency, formatDate, formatPercent } = useI18n();
  const {
    profile,
    transactions,
    togglePrivacyMode,
    addTransaction,
    completePendingTransaction,
    deleteTransaction,
  } = useFinance();

  const [addModalVisible, setAddModalVisible] = useState(false);
  const [allModalVisible, setAllModalVisible] = useState(false);
  const [allFilter, setAllFilter] = useState<'all' | TransactionType>('all');

  // Add Transaction form state
  const [txType, setTxType] = useState<TransactionType>('expense');
  const [txPending, setTxPending] = useState(false);
  const [txAmount, setTxAmount] = useState('');
  const [txTitle, setTxTitle] = useState('');
  const [txNote, setTxNote] = useState('');
  const [txCategory, setTxCategory] = useState<TransactionCategory>('food');
  const [txDayOffset, setTxDayOffset] = useState(0);
  const [formError, setFormError] = useState('');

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

  const summary = useMemo(() => {
    const totalIncome = completedTransactions
      .filter((tx) => tx.type === 'income')
      .reduce((sum, tx) => sum + tx.amount, 0);
    const totalExpense = completedTransactions
      .filter((tx) => tx.type === 'expense')
      .reduce((sum, tx) => sum + tx.amount, 0);
    const effectiveIncome = totalIncome > 0 ? totalIncome : profile.monthlySalary;
    const remaining = totalIncome - totalExpense;
    const ratio = effectiveIncome > 0 ? Math.max(0, Math.min(100, (remaining / effectiveIncome) * 100)) : 0;
    return {
      totalIncome,
      totalExpense,
      remaining: Math.max(0, totalIncome > 0 ? remaining : 0),
      ratio: totalIncome > 0 ? ratio : 0,
    };
  }, [completedTransactions, profile.monthlySalary]);

  const filteredAll = useMemo(() => {
    const sorted = [...completedTransactions];
    if (allFilter === 'all') return sorted;
    return sorted.filter((item) => item.type === allFilter);
  }, [completedTransactions, allFilter]);

  const firstName = useMemo(() => {
    const trimmed = profile.fullName.trim();
    if (!trimmed) return t('appName');
    return trimmed.split(/\s+/)[0];
  }, [profile.fullName, t]);

  const openAddModal = () => {
    setTxType('expense');
    setTxCategory('food');
    setTxPending(false);
    setTxAmount('');
    setTxTitle('');
    setTxNote('');
    setTxDayOffset(0);
    setFormError('');
    setAddModalVisible(true);
  };

  const handleSaveTx = () => {
    setFormError('');
    const amt = parseFloat(txAmount.replace(/[^0-9.,]/g, '').replace(',', '.'));
    if (!Number.isFinite(amt) || amt <= 0) {
      setFormError(t('txModal_errorAmount'));
      return;
    }
    if (!txTitle.trim()) {
      setFormError(t('txModal_errorTitle'));
      return;
    }
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + txDayOffset);

    addTransaction({
      title: txTitle.trim(),
      note: txNote.trim() || undefined,
      amount: amt,
      type: txType,
      category: txCategory,
      pending: txPending,
      date: targetDate.toISOString(),
    });
    setAddModalVisible(false);
  };

  const handleCompletedPress = (tx: Transaction) => {
    Alert.alert(
      t('home_txDetailTitle'),
      t('home_txDeleteConfirm', { title: tx.title }),
      [
        { text: t('common_cancel'), style: 'cancel' },
        {
          text: t('common_delete'),
          style: 'destructive',
          onPress: () => deleteTransaction(tx.id),
        },
      ]
    );
  };

  const handlePendingPress = (tx: Transaction) => {
    const formattedAmt = formatCurrency(tx.amount, profile.currency, profile.privacyMode);
    Alert.alert(
      t('home_pendingActionTitle'),
      t('home_pendingActionMsg', { title: tx.title, amount: formattedAmt }),
      [
        { text: t('common_cancel'), style: 'cancel' },
        {
          text: t('common_delete'),
          style: 'destructive',
          onPress: () => deleteTransaction(tx.id),
        },
        {
          text: t('home_confirmNow'),
          onPress: () => completePendingTransaction(tx.id),
        },
      ]
    );
  };

  const activeCategories = txType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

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
            percent={summary.ratio}
            label={formatPercent(summary.ratio)}
            size={76}
            strokeWidth={7}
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
          <Text style={styles.sectionTitle}>{t('home_recentTransactions')}</Text>
          <TouchableOpacity onPress={() => setAllModalVisible(true)} activeOpacity={0.7}>
            <Text style={styles.seeAllText}>{t('home_seeAll')}</Text>
          </TouchableOpacity>
        </View>

        {completedTransactions.length === 0 ? (
          <View style={[styles.emptyCard, shadow.card]}>
            <Text style={styles.emptyText}>{t('home_emptyRecent')}</Text>
          </View>
        ) : (
          <View style={styles.listGap}>
            {completedTransactions.slice(0, 4).map((tx) => (
              <TouchableOpacity
                key={tx.id}
                style={[styles.txRow, shadow.card]}
                activeOpacity={0.75}
                onPress={() => handleCompletedPress(tx)}
              >
                <View style={styles.txIconWrap}>
                  <Ionicons
                    name={getCategoryIcon(tx.category) as never}
                    size={20}
                    color={colors.primary}
                  />
                </View>
                <View style={styles.txMeta}>
                  <Text style={styles.txTitle} numberOfLines={1}>
                    {tx.title}
                  </Text>
                  <Text style={styles.txDate}>{formatDate(tx.date)}</Text>
                </View>
                <Text
                  style={[
                    styles.txAmount,
                    { color: tx.type === 'income' ? colors.income : colors.expense },
                  ]}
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
          <Text style={styles.sectionTitle}>{t('home_pendingTransactions')}</Text>
        </View>

        {pendingTransactions.length === 0 ? (
          <View style={[styles.emptyCard, shadow.card]}>
            <Text style={styles.emptyText}>{t('home_emptyPending')}</Text>
          </View>
        ) : (
          <View style={styles.listGap}>
            {pendingTransactions.map((tx) => (
              <TouchableOpacity
                key={tx.id}
                style={[styles.txRow, shadow.card]}
                activeOpacity={0.75}
                onPress={() => handlePendingPress(tx)}
              >
                <View style={styles.txIconWrap}>
                  <Ionicons name="time-outline" size={20} color={colors.primary} />
                </View>
                <View style={styles.txMeta}>
                  <Text style={styles.txTitle} numberOfLines={1}>
                    {tx.title}
                  </Text>
                  <Text style={styles.txDate}>{formatDate(tx.date)}</Text>
                </View>
                <Text
                  style={[
                    styles.txAmount,
                    { color: tx.type === 'income' ? colors.income : colors.expense },
                  ]}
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
        onPress={openAddModal}
      >
        <Ionicons name="add" size={30} color={colors.white} />
      </TouchableOpacity>

      {/* Add Transaction Modal */}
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
                <Text style={styles.modalTitle}>{t('txModal_addTitle')}</Text>
                <TouchableOpacity
                  style={styles.modalCloseBtn}
                  onPress={() => setAddModalVisible(false)}
                >
                  <Ionicons name="close" size={20} color={colors.textPrimary} />
                </TouchableOpacity>
              </View>

              <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                {/* Type Toggle */}
                <View style={styles.segmentRow}>
                  <TouchableOpacity
                    style={[
                      styles.segmentBtn,
                      txType === 'expense' && styles.segmentBtnExpense,
                    ]}
                    onPress={() => {
                      setTxType('expense');
                      setTxCategory('food');
                    }}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        txType === 'expense' && styles.segmentTextActive,
                      ]}
                    >
                      {t('txModal_typeExpense')}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.segmentBtn,
                      txType === 'income' && styles.segmentBtnIncome,
                    ]}
                    onPress={() => {
                      setTxType('income');
                      setTxCategory('salary');
                    }}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        txType === 'income' && styles.segmentTextActive,
                      ]}
                    >
                      {t('txModal_typeIncome')}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Pending switch */}
                <View style={styles.switchRow}>
                  <Text style={styles.switchLabel}>{t('txModal_pendingLabel')}</Text>
                  <Switch
                    value={txPending}
                    onValueChange={setTxPending}
                    trackColor={{ false: colors.lavenderTint, true: colors.primary }}
                    thumbColor={colors.white}
                  />
                </View>

                <Text style={styles.fieldLabel}>{t('txModal_amountLabel')}</Text>
                <TextInput
                  value={txAmount}
                  onChangeText={setTxAmount}
                  keyboardType="decimal-pad"
                  placeholder="0.00"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                />

                <Text style={styles.fieldLabel}>{t('txModal_titleLabel')}</Text>
                <TextInput
                  value={txTitle}
                  onChangeText={setTxTitle}
                  placeholder={t('txModal_titlePlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                />

                <Text style={styles.fieldLabel}>{t('txModal_categoryLabel')}</Text>
                <View style={styles.catGrid}>
                  {activeCategories.map((cat) => {
                    const selected = txCategory === cat;
                    return (
                      <TouchableOpacity
                        key={cat}
                        style={[styles.catChip, selected && styles.catChipActive]}
                        onPress={() => setTxCategory(cat)}
                      >
                        <Ionicons
                          name={getCategoryIcon(cat) as never}
                          size={16}
                          color={selected ? colors.white : colors.primary}
                        />
                        <Text
                          style={[styles.catChipText, selected && styles.catChipTextActive]}
                        >
                          {t(getCategoryLabelKey(cat))}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={styles.fieldLabel}>{t('txModal_dateLabel')}</Text>
                <View style={styles.dateChipsRow}>
                  {[
                    { offset: -1, label: t('txModal_dateYesterday') },
                    { offset: 0, label: t('txModal_dateToday') },
                    { offset: 1, label: t('txModal_dateTomorrow') },
                    { offset: 7, label: t('txModal_dateNextWeek') },
                  ].map((d) => (
                    <TouchableOpacity
                      key={d.offset}
                      style={[
                        styles.dateChip,
                        txDayOffset === d.offset && styles.dateChipActive,
                      ]}
                      onPress={() => setTxDayOffset(d.offset)}
                    >
                      <Text
                        style={[
                          styles.dateChipText,
                          txDayOffset === d.offset && styles.dateChipTextActive,
                        ]}
                      >
                        {d.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={styles.fieldLabel}>{t('txModal_noteLabel')}</Text>
                <TextInput
                  value={txNote}
                  onChangeText={setTxNote}
                  placeholder={t('txModal_notePlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                />

                {formError ? <Text style={styles.errorText}>{formError}</Text> : null}

                <TouchableOpacity style={styles.saveBtn} onPress={handleSaveTx}>
                  <Text style={styles.saveBtnText}>{t('common_save')}</Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* All Transactions Modal */}
      <Modal
        visible={allModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setAllModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={styles.modalOverlayTouch}
            onPress={() => setAllModalVisible(false)}
          />
          <View
            style={[
              styles.modalSheet,
              styles.allSheet,
              { paddingBottom: Math.max(insets.bottom, 18) },
            ]}
          >
            <View style={styles.sheetHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('txModal_allTitle')}</Text>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setAllModalVisible(false)}
              >
                <Ionicons name="close" size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <View style={styles.filterRow}>
              {(
                [
                  { id: 'all', label: t('common_all') },
                  { id: 'income', label: t('txModal_typeIncome') },
                  { id: 'expense', label: t('txModal_typeExpense') },
                ] as const
              ).map((f) => (
                <TouchableOpacity
                  key={f.id}
                  style={[styles.filterPill, allFilter === f.id && styles.filterPillActive]}
                  onPress={() => setAllFilter(f.id)}
                >
                  <Text
                    style={[
                      styles.filterPillText,
                      allFilter === f.id && styles.filterPillTextActive,
                    ]}
                  >
                    {f.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <FlatList
              data={filteredAll}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <View style={styles.allTxRow}>
                  <View style={styles.txIconWrap}>
                    <Ionicons
                      name={getCategoryIcon(item.category) as never}
                      size={18}
                      color={colors.primary}
                    />
                  </View>
                  <View style={styles.txMeta}>
                    <Text style={styles.txTitle} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={styles.txDate}>{formatDate(item.date)}</Text>
                  </View>
                  <Text
                    style={[
                      styles.txAmountSmall,
                      { color: item.type === 'income' ? colors.income : colors.expense },
                    ]}
                  >
                    {item.type === 'income' ? '+' : '-'}
                    {formatCurrency(item.amount, profile.currency, profile.privacyMode)}
                  </Text>
                  <TouchableOpacity
                    style={styles.deleteIconBtn}
                    onPress={() => handleCompletedPress(item)}
                  >
                    <Ionicons name="trash-outline" size={18} color={colors.expense} />
                  </TouchableOpacity>
                </View>
              )}
              ListEmptyComponent={
                <Text style={styles.emptyText}>{t('home_emptyRecent')}</Text>
              }
            />
          </View>
        </View>
      </Modal>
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
    fontSize: 26,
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
  },
  pendingHeader: {
    marginTop: 22,
  },
  sectionTitle: {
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
  },
  txDate: {
    marginTop: 2,
    fontSize: 12,
    color: colors.textSecondary,
  },
  txAmount: {
    fontSize: 15,
    fontWeight: '800',
  },
  txAmountSmall: {
    fontSize: 14,
    fontWeight: '800',
    marginRight: 8,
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
    maxHeight: '86%',
  },
  allSheet: {
    height: '78%',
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
  segmentRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  segmentBtn: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  segmentBtnExpense: {
    backgroundColor: colors.expense,
    borderColor: colors.expense,
  },
  segmentBtnIncome: {
    backgroundColor: colors.income,
    borderColor: colors.income,
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  segmentTextActive: {
    color: colors.white,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 14,
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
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
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.lavenderSoft,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 14,
  },
  catChipActive: {
    backgroundColor: colors.primary,
  },
  catChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  catChipTextActive: {
    color: colors.white,
  },
  dateChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  dateChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dateChipActive: {
    backgroundColor: colors.lavenderSoft,
    borderColor: colors.primary,
  },
  dateChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  dateChipTextActive: {
    color: colors.primaryDark,
  },
  errorText: {
    color: colors.expense,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  saveBtn: {
    marginTop: 8,
    marginBottom: 10,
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
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  filterPillTextActive: {
    color: colors.white,
  },
  allTxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.background,
  },
  deleteIconBtn: {
    padding: 6,
  },
});
