import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarModal } from '../components/CalendarModal';
import { ConfirmSheetModal } from '../components/ConfirmSheetModal';
import { ExpenseIllustration } from '../components/ExpenseIllustration';
import { IncomeIllustration } from '../components/IncomeIllustration';
import { useFinance } from '../context/FinanceContext';
import { getCurrencyMeta, useI18n } from '../i18n';
import { colors, shadow } from '../theme/colors';
import type { TransactionCategory } from '../types/finance';
import { formatAmountInput, parseAmountInput } from '../utils/amountInput';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  buildPaymentDayTransactions,
  getCategoryLabelKey,
  isFutureDate,
  isPaymentDayPassedThisMonth,
} from '../utils/finance';

interface Props {
  mode: 'expense' | 'income';
  onBack: () => void;
  onSaved: () => void;
  onOpenPaywall: () => void;
}

export const AddTransactionScreen: React.FC<Props> = ({
  mode,
  onBack,
  onSaved,
  onOpenPaywall,
}) => {
  const insets = useSafeAreaInsets();
  const { language, languageMeta, t, formatDate } = useI18n();
  const { profile, addTransaction, addTransactions } = useFinance();

  const isExpense = mode === 'expense';
  const categories = isExpense ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  const curMeta = useMemo(() => getCurrencyMeta(profile.currency), [profile.currency]);

  const [amountText, setAmountText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<TransactionCategory>(categories[0]);
  const [usePaymentDay, setUsePaymentDay] = useState(false);
  const [paymentDayText, setPaymentDayText] = useState(String(new Date().getDate()));
  const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());
  const [description, setDescription] = useState('');
  const [calendarVisible, setCalendarVisible] = useState(false);
  const [error, setError] = useState('');
  const [limitModal, setLimitModal] = useState<{ title: string; message: string } | null>(null);

  const parsedPaymentDay = useMemo(() => {
    const cleaned = paymentDayText.replace(/[^0-9]/g, '');
    if (!cleaned) return NaN;
    return parseInt(cleaned, 10);
  }, [paymentDayText]);

  const isPaymentDayValid =
    Number.isInteger(parsedPaymentDay) && parsedPaymentDay >= 1 && parsedPaymentDay <= 31;

  const paymentDayPassed = useMemo(
    () => (isPaymentDayValid ? isPaymentDayPassedThisMonth(parsedPaymentDay) : false),
    [isPaymentDayValid, parsedPaymentDay]
  );

  const willBePending = selectedDate ? isFutureDate(selectedDate) : false;

  const handleSave = () => {
    setError('');
    const amount = parseAmountInput(amountText, language);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError(t('txModal_errorAmount'));
      return;
    }

    const title = t(getCategoryLabelKey(selectedCategory));

    if (usePaymentDay) {
      if (!profile.isPro) {
        setLimitModal({
          title: t('proLock_title'),
          message: t('limit_pendingMsg'),
        });
        return;
      }
      if (!isPaymentDayValid) {
        setError(t('onb4_errorInvalidDay'));
        return;
      }
      const generated = buildPaymentDayTransactions({
        title,
        category: selectedCategory,
        type: mode,
        amount,
        paymentDay: parsedPaymentDay,
        note: description.trim() || undefined,
      });

      addTransactions(generated);
      onSaved();
      return;
    }

    const finalDate = selectedDate ?? new Date();
    const pending = isFutureDate(finalDate);

    // Recent (non-pending) transactions are unlimited; only pending/future-dated entries require Pro.
    if (pending && !profile.isPro) {
      setLimitModal({
        title: t('proLock_title'),
        message: t('limit_pendingMsg'),
      });
      return;
    }

    addTransaction({
      title,
      category: selectedCategory,
      type: mode,
      amount,
      date: finalDate.toISOString(),
      pending,
      note: description.trim() || undefined,
    });
    onSaved();
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.topTitle} numberOfLines={1}>
            {isExpense ? t('addChooser_expenseTitle') : t('addChooser_incomeTitle')}
          </Text>
          <View style={styles.topSpacer} />
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 20) + 18 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.heroWrap}>
            {isExpense ? (
              <ExpenseIllustration size={102} />
            ) : (
              <IncomeIllustration size={102} />
            )}
            <Text style={styles.heroTitle}>
              {isExpense ? t('addExpense_title') : t('addIncome_title')}
            </Text>
            <Text style={styles.heroSubtitle}>{t('addEntry_subtitle')}</Text>
          </View>

          <View style={[styles.formCard, shadow.card]}>
            {/* Amount */}
            <View style={styles.labelRow}>
              <Ionicons name="card-outline" size={18} color={colors.primaryDark} />
              <Text style={styles.fieldLabel}>{t('form_amount')}</Text>
            </View>
            <View style={styles.amountBox}>
              <Text style={styles.currencySymbol}>{curMeta.symbol}</Text>
              <TextInput
                value={amountText}
                onChangeText={(v) => {
                  setAmountText((prev) =>
                    formatAmountInput(v, language, curMeta.decimals, prev)
                  );
                  if (error) setError('');
                }}
                keyboardType="decimal-pad"
                placeholder={curMeta.decimals === 0 ? '0' : `0${languageMeta.decimalSeparator}00`}
                placeholderTextColor={colors.textMuted}
                style={styles.amountInput}
              />
            </View>

            {/* Category */}
            <View style={styles.labelRow}>
              <Ionicons name="grid-outline" size={18} color={colors.primaryDark} />
              <Text style={styles.fieldLabel}>{t('form_selectCategory')}</Text>
            </View>
            <View style={styles.chipsWrap}>
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.catChip, active && styles.catChipActive]}
                    activeOpacity={0.75}
                    onPress={() => setSelectedCategory(cat)}
                  >
                    <Text style={[styles.catChipText, active && styles.catChipTextActive]}>
                      {t(getCategoryLabelKey(cat))}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Payment Day Mode Toggle */}
            <View style={styles.switchRow}>
              <View style={styles.switchLabelWrap}>
                <Text style={styles.switchLabel} numberOfLines={2}>
                  {t('form_usePaymentDayToggle')}
                </Text>
                {!profile.isPro && (
                  <View style={styles.proMiniBadge}>
                    <Ionicons name="lock-closed" size={10} color={colors.white} />
                    <Text style={styles.proMiniText}>PRO</Text>
                  </View>
                )}
              </View>
              <Switch
                value={usePaymentDay}
                onValueChange={(v) => {
                  setUsePaymentDay(v);
                  if (error) setError('');
                }}
                trackColor={{ false: colors.lavenderTint, true: colors.primary }}
                thumbColor={colors.white}
              />
            </View>

            {/* Date or Payment Day */}
            {usePaymentDay ? (
              <>
                <View style={styles.labelRow}>
                  <Ionicons name="repeat-outline" size={18} color={colors.primaryDark} />
                  <Text style={styles.fieldLabel}>{t('form_paymentDayLabel')}</Text>
                </View>
                <TextInput
                  value={paymentDayText}
                  onChangeText={(val) => {
                    setPaymentDayText(val.replace(/[^0-9]/g, '').slice(0, 2));
                    if (error) setError('');
                  }}
                  keyboardType="number-pad"
                  maxLength={2}
                  placeholder="15"
                  placeholderTextColor={colors.textMuted}
                  style={styles.paymentDayInput}
                />
                {isPaymentDayValid && (
                  <View style={styles.pendingNote}>
                    <Ionicons
                      name={paymentDayPassed ? 'time-outline' : 'checkmark-circle-outline'}
                      size={16}
                      color={colors.primary}
                    />
                    <Text style={styles.pendingNoteText}>
                      {paymentDayPassed
                        ? t('form_paymentDayPastHint')
                        : t('form_paymentDayUpcomingHint')}
                    </Text>
                    {!profile.isPro && (
                      <View style={styles.proMiniBadge}>
                        <Ionicons name="lock-closed" size={10} color={colors.white} />
                        <Text style={styles.proMiniText}>PRO</Text>
                      </View>
                    )}
                  </View>
                )}
              </>
            ) : (
              <>
                <View style={styles.labelRow}>
                  <Ionicons name="calendar-outline" size={18} color={colors.primaryDark} />
                  <Text style={styles.fieldLabel}>{t('form_selectDate')}</Text>
                </View>
                <TouchableOpacity
                  style={styles.dateBox}
                  activeOpacity={0.75}
                  onPress={() => setCalendarVisible(true)}
                >
                  <Ionicons name="calendar" size={20} color={colors.primaryDark} />
                  <Text
                    style={[styles.dateText, !selectedDate && styles.datePlaceholder]}
                    numberOfLines={1}
                  >
                    {selectedDate ? formatDate(selectedDate) : t('form_selectDatePlaceholder')}
                  </Text>
                </TouchableOpacity>

                {willBePending && (
                  <View style={styles.pendingNote}>
                    <Ionicons name="time-outline" size={15} color={colors.primary} />
                    <Text style={styles.pendingNoteText}>{t('form_futurePendingNote')}</Text>
                    {!profile.isPro && (
                      <View style={styles.proMiniBadge}>
                        <Ionicons name="lock-closed" size={10} color={colors.white} />
                        <Text style={styles.proMiniText}>PRO</Text>
                      </View>
                    )}
                  </View>
                )}
              </>
            )}

            {/* Description */}
            <View style={styles.labelRow}>
              <Ionicons name="pencil-outline" size={18} color={colors.primaryDark} />
              <Text style={styles.fieldLabel}>{t('form_descriptionOptional')}</Text>
            </View>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder={t('form_descriptionPlaceholder')}
              placeholderTextColor={colors.textMuted}
              style={styles.notesInput}
              multiline
              textAlignVertical="top"
            />

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <TouchableOpacity
              style={[styles.saveBtn, shadow.card]}
              activeOpacity={0.85}
              onPress={handleSave}
            >
              <Text style={styles.saveBtnText}>
                {isExpense ? t('addExpense_save') : t('addIncome_save')}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <CalendarModal
        visible={calendarVisible}
        title={t('datePicker_title')}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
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
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 6,
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  topSpacer: {
    width: 42,
  },
  scrollContent: {
    paddingHorizontal: 18,
  },
  heroWrap: {
    alignItems: 'center',
    marginBottom: 16,
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: 10,
  },
  heroSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  formCard: {
    backgroundColor: colors.surface,
    borderRadius: 26,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
    marginTop: 10,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  amountBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 50,
    marginBottom: 6,
  },
  currencySymbol: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textSecondary,
    marginRight: 6,
  },
  amountInput: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  catChip: {
    paddingHorizontal: 13,
    paddingVertical: 9,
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
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: colors.background,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 8,
    marginBottom: 4,
  },
  switchLabelWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  switchLabel: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  proMiniBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.primary,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
    flexShrink: 0,
  },
  proMiniText: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: 0.4,
  },
  paymentDayInput: {
    backgroundColor: colors.background,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 50,
    fontSize: 18,
    fontWeight: '800',
    color: colors.primaryDark,
    marginBottom: 8,
  },
  dateBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.background,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 50,
    marginBottom: 6,
  },
  dateText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  datePlaceholder: {
    color: colors.textSecondary,
    fontWeight: '500',
  },
  pendingNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.lavenderSoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    marginBottom: 4,
  },
  pendingNoteText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  notesInput: {
    backgroundColor: colors.background,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 82,
    fontSize: 14,
    color: colors.textPrimary,
    marginBottom: 12,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.expense,
    marginBottom: 10,
  },
  saveBtn: {
    alignSelf: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 32,
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    marginBottom: 4,
  },
  saveBtnText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
});
