import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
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
import { CalendarModal } from '../components/CalendarModal';
import { ConfirmSheetModal } from '../components/ConfirmSheetModal';
import { useFinance } from '../context/FinanceContext';
import { getCurrencyMeta, useI18n } from '../i18n';
import { colors, shadow } from '../theme/colors';
import type { TransactionCategory, TransactionType } from '../types/finance';
import { formatAmountInput, numberToAmountInput, parseAmountInput } from '../utils/amountInput';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  getCategoryIcon,
  getCategoryLabelKey,
  isFutureDate,
} from '../utils/finance';

interface Props {
  transactionId: string;
  onBack: () => void;
  onOpenPaywall: () => void;
}

export const TransactionDetailScreen: React.FC<Props> = ({
  transactionId,
  onBack,
  onOpenPaywall,
}) => {
  const insets = useSafeAreaInsets();
  const { language, languageMeta, t, formatCurrency, formatShortDate, formatDate } = useI18n();
  const {
    profile,
    transactions,
    completePendingTransaction,
    updateTransaction,
    deleteTransaction,
  } = useFinance();

  const curMeta = getCurrencyMeta(profile.currency);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editType, setEditType] = useState<TransactionType>('expense');
  const [editAmountText, setEditAmountText] = useState('');
  const [editCategory, setEditCategory] = useState<TransactionCategory>('other');
  const [editDate, setEditDate] = useState<Date>(new Date());
  const [editNote, setEditNote] = useState('');
  const [calendarVisible, setCalendarVisible] = useState(false);
  const [editError, setEditError] = useState('');
  const [limitModal, setLimitModal] = useState<{ title: string; message: string } | null>(null);

  const tx = transactions.find((item) => item.id === transactionId);

  if (!tx) {
    return (
      <View style={[styles.root, { paddingTop: insets.top }]}>
        <View style={styles.headerWrap}>
          <LinearGradient
            colors={[colors.gradientStart, colors.primary]}
            style={styles.banner}
          >
            <TouchableOpacity style={styles.bannerBack} onPress={onBack}>
              <Ionicons name="arrow-back" size={24} color={colors.white} />
            </TouchableOpacity>
            <Text style={styles.bannerTitle}>{t('txDetail_title')}</Text>
            <View style={styles.bannerSpacer} />
          </LinearGradient>
        </View>
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyText}>{t('common_noResults')}</Text>
        </View>
      </View>
    );
  }

  const startEditing = () => {
    const parsedDate = new Date(tx.date);
    setEditType(tx.type);
    setEditAmountText(numberToAmountInput(tx.amount, language, curMeta.decimals));
    setEditCategory(tx.category);
    setEditDate(Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate);
    setEditNote(tx.note ?? '');
    setEditError('');
    setIsEditing(true);
  };

  const handleHeaderBack = () => {
    if (isEditing) {
      setIsEditing(false);
      setEditError('');
      return;
    }
    onBack();
  };

  const handleTypeChange = (nextType: TransactionType) => {
    setEditType(nextType);
    const validCategories = nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!validCategories.includes(editCategory)) {
      setEditCategory(validCategories[0]);
    }
  };

  const handleSaveEdit = () => {
    setEditError('');
    const amount = parseAmountInput(editAmountText, language);
    if (!Number.isFinite(amount) || amount <= 0) {
      setEditError(t('txModal_errorAmount'));
      return;
    }

    const nextPending = isFutureDate(editDate);
    if (nextPending && !tx.pending && !profile.isPro) {
      setLimitModal({
        title: t('proLock_title'),
        message: t('limit_pendingMsg'),
      });
      return;
    }

    const originalCatLabel = t(getCategoryLabelKey(tx.category));
    const nextTitle =
      editCategory !== tx.category || tx.title === originalCatLabel
        ? t(getCategoryLabelKey(editCategory))
        : tx.title;

    updateTransaction(tx.id, {
      type: editType,
      amount,
      category: editCategory,
      title: nextTitle,
      date: editDate.toISOString(),
      pending: nextPending,
      note: editNote.trim() || undefined,
    });
    setIsEditing(false);
  };

  const editCategories = editType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const amountPlaceholder =
    curMeta.decimals === 0 ? '0' : `0${languageMeta.decimalSeparator}00`;

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.headerWrap}>
        <LinearGradient
          colors={[colors.gradientStart, colors.primary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.banner, shadow.card]}
        >
          <TouchableOpacity
            style={styles.bannerBack}
            onPress={handleHeaderBack}
            activeOpacity={0.75}
          >
            <Ionicons name="arrow-back" size={24} color={colors.white} />
          </TouchableOpacity>
          <Text style={styles.bannerTitle}>{t('txDetail_title')}</Text>
          {!isEditing ? (
            <TouchableOpacity
              style={styles.bannerBack}
              onPress={startEditing}
              activeOpacity={0.75}
              accessibilityLabel={t('txDetail_editBtn')}
            >
              <Ionicons name="create-outline" size={22} color={colors.white} />
            </TouchableOpacity>
          ) : (
            <View style={styles.bannerSpacer} />
          )}
        </LinearGradient>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom, 20) + 18 },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {isEditing ? (
            <View style={[styles.editCard, shadow.card]}>
              {/* Type Selector */}
              <Text style={styles.editLabel}>{t('txDetail_type')}</Text>
              <View style={styles.typeToggleRow}>
                <TouchableOpacity
                  style={[
                    styles.typeToggleBtn,
                    editType === 'income' && styles.typeToggleBtnActiveIncome,
                  ]}
                  activeOpacity={0.8}
                  onPress={() => handleTypeChange('income')}
                >
                  <Ionicons
                    name="enter-outline"
                    size={16}
                    color={editType === 'income' ? colors.white : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.typeToggleText,
                      editType === 'income' && styles.typeToggleTextActive,
                    ]}
                  >
                    {t('txModal_typeIncome')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.typeToggleBtn,
                    editType === 'expense' && styles.typeToggleBtnActiveExpense,
                  ]}
                  activeOpacity={0.8}
                  onPress={() => handleTypeChange('expense')}
                >
                  <Ionicons
                    name="exit-outline"
                    size={16}
                    color={editType === 'expense' ? colors.white : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.typeToggleText,
                      editType === 'expense' && styles.typeToggleTextActive,
                    ]}
                  >
                    {t('txModal_typeExpense')}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Amount */}
              <Text style={styles.editLabel}>{t('form_amount')}</Text>
              <View style={styles.editAmountBox}>
                <Text style={styles.editCurrencySymbol}>{curMeta.symbol}</Text>
                <TextInput
                  value={editAmountText}
                  onChangeText={(val) => {
                    setEditAmountText((prev) =>
                      formatAmountInput(val, language, curMeta.decimals, prev)
                    );
                    if (editError) setEditError('');
                  }}
                  keyboardType="decimal-pad"
                  placeholder={amountPlaceholder}
                  placeholderTextColor={colors.textMuted}
                  style={styles.editAmountInput}
                />
              </View>

              {/* Category */}
              <Text style={styles.editLabel}>{t('txDetail_category')}</Text>
              <View style={styles.chipsWrap}>
                {editCategories.map((cat) => {
                  const active = editCategory === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      style={[styles.catChip, active && styles.catChipActive]}
                      activeOpacity={0.75}
                      onPress={() => setEditCategory(cat)}
                    >
                      <Text style={[styles.catChipText, active && styles.catChipTextActive]}>
                        {t(getCategoryLabelKey(cat))}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Date */}
              <Text style={styles.editLabel}>{t('txDetail_date')}</Text>
              <TouchableOpacity
                style={styles.editDateBox}
                activeOpacity={0.75}
                onPress={() => setCalendarVisible(true)}
              >
                <Ionicons name="calendar-outline" size={20} color={colors.primaryDark} />
                <Text style={styles.editDateText} numberOfLines={1}>
                  {formatDate(editDate)}
                </Text>
                <Ionicons name="chevron-down" size={16} color={colors.textSecondary} />
              </TouchableOpacity>

              {isFutureDate(editDate) && !tx.pending && (
                <View style={styles.pendingNote}>
                  <Ionicons name="time-outline" size={15} color={colors.primary} />
                  <Text style={styles.pendingNoteText}>{t('form_futurePendingNote')}</Text>
                </View>
              )}

              {/* Description */}
              <Text style={styles.editLabel}>{t('txDetail_description')}</Text>
              <TextInput
                value={editNote}
                onChangeText={setEditNote}
                placeholder={t('form_descriptionPlaceholder')}
                placeholderTextColor={colors.textMuted}
                style={styles.editNotesInput}
                multiline
                textAlignVertical="top"
              />

              {editError ? <Text style={styles.editErrorText}>{editError}</Text> : null}

              <View style={styles.editActionsRow}>
                <TouchableOpacity
                  style={styles.cancelEditBtn}
                  activeOpacity={0.8}
                  onPress={() => {
                    setIsEditing(false);
                    setEditError('');
                  }}
                >
                  <Text style={styles.cancelEditBtnText}>{t('common_cancel')}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.saveEditBtn, shadow.card]}
                  activeOpacity={0.85}
                  onPress={handleSaveEdit}
                >
                  <Ionicons name="checkmark" size={18} color={colors.white} />
                  <Text style={styles.btnText}>{t('common_save')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <>
              <View style={[styles.amountCard, shadow.card]}>
                <View style={styles.iconCircle}>
                  <Ionicons name="wallet-outline" size={22} color={colors.primaryDark} />
                </View>
                <View style={styles.vDivider} />
                <Text style={styles.amountText}>
                  {tx.type === 'income' ? '+ ' : '- '}
                  {formatCurrency(tx.amount, profile.currency, profile.privacyMode)}
                </Text>
              </View>

              <View style={[styles.infoCard, shadow.card]}>
                <View style={styles.iconCircle}>
                  <Ionicons
                    name={getCategoryIcon(tx.category) as never}
                    size={22}
                    color={colors.primaryDark}
                  />
                </View>
                <View style={styles.infoTextWrap}>
                  <Text style={styles.infoLabel}>{t('txDetail_category')}</Text>
                  <Text style={styles.infoValue}>{t(getCategoryLabelKey(tx.category))}</Text>
                </View>
              </View>

              <View style={[styles.infoCard, shadow.card]}>
                <View style={styles.iconCircle}>
                  <Ionicons name="calendar-outline" size={22} color={colors.primaryDark} />
                </View>
                <View style={styles.infoTextWrap}>
                  <Text style={styles.infoLabel}>{t('txDetail_date')}</Text>
                  <Text style={styles.infoValue}>{formatShortDate(tx.date)}</Text>
                </View>
              </View>

              <View style={[styles.infoCard, shadow.card]}>
                <View style={styles.iconCircle}>
                  <Ionicons
                    name={tx.type === 'income' ? 'enter-outline' : 'exit-outline'}
                    size={22}
                    color={colors.primaryDark}
                  />
                </View>
                <View style={styles.infoTextWrap}>
                  <Text style={styles.infoLabel}>{t('txDetail_type')}</Text>
                  <View style={styles.typeRow}>
                    <Text style={styles.infoValue}>
                      {tx.type === 'income' ? t('txModal_typeIncome') : t('txModal_typeExpense')}
                    </Text>
                    {tx.pending && (
                      <View style={styles.pendingBadge}>
                        <Text style={styles.pendingBadgeText}>{t('txDetail_pendingStatus')}</Text>
                      </View>
                    )}
                  </View>
                </View>
              </View>

              <View style={[styles.infoCard, shadow.card]}>
                <View style={styles.iconCircle}>
                  <Ionicons name="pencil-outline" size={22} color={colors.primaryDark} />
                </View>
                <View style={styles.infoTextWrap}>
                  <Text style={styles.infoLabel}>{t('txDetail_description')}</Text>
                  <Text style={[styles.infoValue, !tx.note && styles.noDescText]}>
                    {tx.note ? tx.note : t('txDetail_noDescription')}
                  </Text>
                </View>
              </View>

              <View style={styles.actionsWrap}>
                {tx.pending && (
                  <TouchableOpacity
                    style={[styles.confirmBtn, shadow.card]}
                    activeOpacity={0.85}
                    onPress={() => completePendingTransaction(tx.id)}
                  >
                    <Ionicons name="checkmark-circle-outline" size={20} color={colors.white} />
                    <Text style={styles.btnText}>{t('home_confirmNow')}</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={styles.editBtn}
                  activeOpacity={0.85}
                  onPress={startEditing}
                >
                  <Ionicons name="create-outline" size={20} color={colors.primaryDark} />
                  <Text style={styles.editBtnText}>{t('txDetail_editBtn')}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.deleteBtn, shadow.card]}
                  activeOpacity={0.85}
                  onPress={() => setDeleteModalOpen(true)}
                >
                  <Ionicons name="trash-outline" size={20} color={colors.white} />
                  <Text style={styles.btnText}>{t('txDetail_deleteBtn')}</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <CalendarModal
        visible={calendarVisible}
        title={t('datePicker_title')}
        selectedDate={editDate}
        onSelectDate={setEditDate}
        onClose={() => setCalendarVisible(false)}
      />

      <ConfirmSheetModal
        visible={Boolean(limitModal)}
        title={limitModal?.title ?? ''}
        message={limitModal?.message ?? ''}
        onClose={() => setLimitModal(null)}
        actions={[
          { label: t('confirm_cancelBtn'), variant: 'cancel', onPress: () => {} },
          { label: t('limit_upgradeBtn'), variant: 'primary', onPress: onOpenPaywall },
        ]}
      />

      <ConfirmSheetModal
        visible={deleteModalOpen}
        title={t('txDetail_title')}
        message={t('home_txDeleteConfirm', { title: tx.title })}
        onClose={() => setDeleteModalOpen(false)}
        actions={[
          { label: t('confirm_cancelBtn'), variant: 'cancel', onPress: () => {} },
          {
            label: t('common_delete'),
            variant: 'primary',
            onPress: () => {
              deleteTransaction(tx.id);
              onBack();
            },
          },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  headerWrap: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 14,
  },
  banner: {
    height: 54,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  bannerBack: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTitle: {
    color: colors.white,
    fontSize: 19,
    fontWeight: '700',
  },
  bannerSpacer: {
    width: 38,
  },
  content: {
    paddingHorizontal: 20,
    gap: 14,
  },
  amountCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 20,
    paddingVertical: 20,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  vDivider: {
    width: 1.5,
    height: 36,
    backgroundColor: colors.border,
    marginHorizontal: 16,
  },
  amountText: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 20,
    paddingVertical: 20,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoTextWrap: {
    flex: 1,
    marginLeft: 16,
  },
  infoLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  noDescText: {
    fontStyle: 'italic',
    fontWeight: '500',
    color: colors.textSecondary,
  },
  typeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  pendingBadge: {
    backgroundColor: colors.warningSoft,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
  },
  pendingBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.warning,
  },
  actionsWrap: {
    marginTop: 12,
    alignItems: 'center',
    gap: 10,
  },
  confirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.income,
    paddingHorizontal: 26,
    height: 48,
    borderRadius: 14,
    minWidth: 200,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.lavenderSoft,
    paddingHorizontal: 26,
    height: 48,
    borderRadius: 14,
    minWidth: 200,
  },
  editBtnText: {
    color: colors.primaryDark,
    fontSize: 15,
    fontWeight: '700',
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingHorizontal: 26,
    height: 48,
    borderRadius: 14,
    minWidth: 200,
  },
  btnText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  editCard: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  editLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: 8,
    marginTop: 10,
  },
  typeToggleRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 4,
  },
  typeToggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  typeToggleBtnActiveIncome: {
    backgroundColor: colors.income,
    borderColor: colors.income,
  },
  typeToggleBtnActiveExpense: {
    backgroundColor: colors.expense,
    borderColor: colors.expense,
  },
  typeToggleText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  typeToggleTextActive: {
    color: colors.white,
  },
  editAmountBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    height: 50,
  },
  editCurrencySymbol: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.primaryDark,
    marginRight: 8,
  },
  editAmountInput: {
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#ECEBF0',
  },
  catChipActive: {
    backgroundColor: colors.primary,
  },
  catChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  catChipTextActive: {
    color: colors.white,
    fontWeight: '700',
  },
  editDateBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.background,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    height: 48,
  },
  editDateText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  pendingNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.lavenderSoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    marginTop: 8,
  },
  pendingNoteText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  editNotesInput: {
    backgroundColor: colors.background,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 82,
    fontSize: 14,
    color: colors.textPrimary,
  },
  editErrorText: {
    color: colors.expense,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 10,
  },
  editActionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 18,
  },
  cancelEditBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelEditBtnText: {
    color: colors.primaryDark,
    fontSize: 15,
    fontWeight: '700',
  },
  saveEditBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.primary,
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 15,
    color: colors.textSecondary,
  },
});
