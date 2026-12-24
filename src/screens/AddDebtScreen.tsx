import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { PickerModal, type PickerOption } from '../components/PickerModal';
import { getDebtLocaleConfig } from '../config/debtLocaleOptions';
import { useFinance } from '../context/FinanceContext';
import { getCurrencyMeta, useI18n } from '../i18n';
import { colors, shadow } from '../theme/colors';
import type { DebtCategory } from '../types/finance';
import { formatAmountInput, parseAmountInput } from '../utils/amountInput';
import { FREE_LIMIT_ACTIVE_DEBTS, FREE_LIMIT_PENDING_DEBTS, isFutureDate } from '../utils/finance';

interface Props {
  onClose: () => void;
  onOpenPaywall: () => void;
}

const MONTH_PRESETS = [3, 6, 9, 12, 24, 36, 48, 60];

export const AddDebtScreen: React.FC<Props> = ({ onClose, onOpenPaywall }) => {
  const insets = useSafeAreaInsets();
  const { language, t, formatCurrency, formatDate } = useI18n();
  const { profile, debts, addDebt } = useFinance();
  const curMeta = useMemo(() => getCurrencyMeta(profile.currency), [profile.currency]);
  const localeDebtConfig = useMemo(() => getDebtLocaleConfig(language), [language]);

  const [category, setCategory] = useState<DebtCategory>('loan');

  // Loan fields
  const [loanTypeId, setLoanTypeId] = useState<string>(localeDebtConfig.loanTypes[0].id);
  const [loanBank, setLoanBank] = useState('');
  const [loanTypeModalVisible, setLoanTypeModalVisible] = useState(false);

  // Credit card fields
  const [selectedBankId, setSelectedBankId] = useState<string>(
    localeDebtConfig.creditCardBanks[0].id
  );
  const [cardDesc, setCardDesc] = useState('');
  const [bankModalVisible, setBankModalVisible] = useState(false);

  // Personal debt fields
  const [personName, setPersonName] = useState('');
  const [personalDesc, setPersonalDesc] = useState('');

  // Installment calculation fields
  const [totalText, setTotalText] = useState('');
  const [installmentsText, setInstallmentsText] = useState('');
  const [dueDayText, setDueDayText] = useState('');
  const [paidText, setPaidText] = useState('');

  // Pending / start date (default to pending if Free active slot is full and pending slot is open)
  const [isPending, setIsPending] = useState(
    () =>
      !profile.isPro &&
      debts.filter((d) => !d.pending).length >= FREE_LIMIT_ACTIVE_DEBTS &&
      debts.filter((d) => d.pending).length < FREE_LIMIT_PENDING_DEBTS
  );
  const [startDate, setStartDate] = useState<Date>(new Date());
  const [calendarVisible, setCalendarVisible] = useState(false);

  const [error, setError] = useState('');
  const [limitMessage, setLimitMessage] = useState<string | null>(null);

  const prevLanguageRef = useRef(language);
  useEffect(() => {
    if (prevLanguageRef.current !== language) {
      prevLanguageRef.current = language;
      setLoanTypeId(localeDebtConfig.loanTypes[0].id);
      setSelectedBankId(localeDebtConfig.creditCardBanks[0].id);
      setLoanTypeModalVisible(false);
      setBankModalVisible(false);
      setError('');
    }
  }, [language, localeDebtConfig]);

  const parsedTotal = useMemo(
    () => parseAmountInput(totalText, language),
    [totalText, language]
  );

  const parsedInst = useMemo(() => {
    const cleaned = installmentsText.replace(/[^0-9]/g, '');
    if (!cleaned) return 0;
    return parseInt(cleaned, 10);
  }, [installmentsText]);

  const monthlyCalc = useMemo(() => {
    if (parsedTotal > 0 && parsedInst > 0) {
      return parsedTotal / parsedInst;
    }
    return 0;
  }, [parsedTotal, parsedInst]);

  const loanOptions = useMemo<PickerOption<string>[]>(
    () => localeDebtConfig.loanTypes.map((item) => ({ value: item.id, label: item.label })),
    [localeDebtConfig]
  );

  const bankOptions = useMemo<PickerOption<string>[]>(
    () => [
      ...localeDebtConfig.creditCardBanks.map((b) => ({ value: b.id, label: b.label })),
      { value: 'other', label: t('bank_other') },
    ],
    [localeDebtConfig, t]
  );

  const selectedLoanTypeLabel =
    localeDebtConfig.loanTypes.find((item) => item.id === loanTypeId)?.label ??
    localeDebtConfig.loanTypes[0].label;

  const selectedBankLabel =
    selectedBankId === 'other'
      ? t('bank_other')
      : (localeDebtConfig.creditCardBanks.find((b) => b.id === selectedBankId)?.label ??
        localeDebtConfig.creditCardBanks[0].label);

  const handleSave = () => {
    setError('');

    const effectivePending = isPending || isFutureDate(startDate);
    if (!profile.isPro) {
      const activeCount = debts.filter((d) => !d.pending).length;
      const pendingCount = debts.filter((d) => d.pending).length;
      if (!effectivePending && activeCount >= FREE_LIMIT_ACTIVE_DEBTS) {
        setLimitMessage(t('limit_activeDebtMsg'));
        return;
      }
      if (effectivePending && pendingCount >= FREE_LIMIT_PENDING_DEBTS) {
        setLimitMessage(t('limit_pendingDebtMsg'));
        return;
      }
    }

    let finalName = '';
    let finalBankName: string | undefined;
    let finalDesc: string | undefined;

    if (category === 'loan') {
      finalName = selectedLoanTypeLabel;
      finalBankName = loanBank.trim() || finalName;
      finalDesc = selectedLoanTypeLabel;
    } else if (category === 'credit_card') {
      finalBankName = selectedBankLabel;
      finalName = selectedBankLabel;
      finalDesc = cardDesc.trim() || t('debts_catCreditCard');
    } else {
      if (!personName.trim()) {
        setError(t('debtModal_errorName'));
        return;
      }
      finalName = personName.trim();
      finalBankName = personName.trim();
      finalDesc = personalDesc.trim() || t('debts_catPersonal');
    }

    if (parsedTotal <= 0) {
      setError(t('debtModal_errorAmount'));
      return;
    }

    if (parsedInst < 1) {
      setError(t('debtModal_errorInstallments'));
      return;
    }

    const dueRaw = dueDayText.replace(/[^0-9]/g, '');
    const dueDay = dueRaw ? parseInt(dueRaw, 10) : 15;
    if (!Number.isFinite(dueDay) || dueDay < 1 || dueDay > 31) {
      setError(t('debtModal_errorDueDay'));
      return;
    }

    const paidRaw = paidText.replace(/[^0-9]/g, '');
    const paidInstallments = paidRaw
      ? Math.max(0, Math.min(parsedInst, parseInt(paidRaw, 10)))
      : 0;

    // When "Bekleyen borc olarak ekle" toggle is ON, startDate input is hidden
    // and FinanceContext automatically computes a future startDate from dueDay.
    addDebt({
      name: finalName,
      bankName: finalBankName,
      description: finalDesc,
      category,
      totalAmount: parsedTotal,
      totalInstallments: parsedInst,
      paidInstallments,
      dueDay,
      startDate: isPending ? undefined : startDate.toISOString(),
      pending: effectivePending,
    });
    onClose();
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTextWrap}>
            <Text style={styles.headerTitle}>{t('addDebt_title')}</Text>
            <Text style={styles.headerSubtitle}>{t('addDebt_subtitle')}</Text>
          </View>
          <TouchableOpacity style={styles.closeBtn} activeOpacity={0.75} onPress={onClose}>
            <Ionicons name="close" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 22) + 16 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Debt Area Selector */}
          <Text style={styles.areaLabel}>{t('addDebt_areaLabel')}</Text>
          <View style={styles.areaRow}>
            {(
              [
                { id: 'loan', icon: 'business', label: t('debts_catLoan') },
                { id: 'credit_card', icon: 'card', label: t('debts_catCreditCard') },
                { id: 'personal', icon: 'person', label: t('debts_catPersonal') },
              ] as const
            ).map((item) => {
              const active = category === item.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.areaCard, active && styles.areaCardActive]}
                  activeOpacity={0.8}
                  onPress={() => {
                    setCategory(item.id);
                    setError('');
                  }}
                >
                  <Ionicons
                    name={item.icon}
                    size={26}
                    color={active ? colors.primaryDark : colors.primary}
                  />
                  <Text
                    style={[styles.areaCardText, active && styles.areaCardTextActive]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Dynamic Details Card */}
          <View style={[styles.card, shadow.card]}>
            {category === 'loan' && (
              <>
                <Text style={styles.fieldLabel}>{t('addDebt_loanTypeLabel')}</Text>
                <TouchableOpacity
                  style={styles.dropdownBox}
                  activeOpacity={0.75}
                  onPress={() => setLoanTypeModalVisible(true)}
                >
                  <Text style={styles.dropdownText}>{selectedLoanTypeLabel}</Text>
                  <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, styles.fieldSpacing]}>
                  {t('addDebt_bankOptional')}
                </Text>
                <TextInput
                  value={loanBank}
                  onChangeText={setLoanBank}
                  placeholder={t('debtModal_bankPlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                />
              </>
            )}

            {category === 'credit_card' && (
              <>
                <Text style={styles.fieldLabel}>{t('addDebt_bankName')}</Text>
                <TouchableOpacity
                  style={styles.dropdownBox}
                  activeOpacity={0.75}
                  onPress={() => setBankModalVisible(true)}
                >
                  <Text style={styles.dropdownText}>{selectedBankLabel}</Text>
                  <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, styles.fieldSpacing]}>
                  {t('addDebt_spendDesc')}
                </Text>
                <TextInput
                  value={cardDesc}
                  onChangeText={setCardDesc}
                  placeholder={t('addDebt_spendDescPlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                />
              </>
            )}

            {category === 'personal' && (
              <>
                <Text style={styles.fieldLabel}>{t('addDebt_personName')}</Text>
                <TextInput
                  value={personName}
                  onChangeText={(v) => {
                    setPersonName(v);
                    if (error) setError('');
                  }}
                  placeholder={t('addDebt_personPlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                />

                <Text style={[styles.fieldLabel, styles.fieldSpacing]}>
                  {t('addDebt_debtDesc')}
                </Text>
                <TextInput
                  value={personalDesc}
                  onChangeText={setPersonalDesc}
                  placeholder={t('addDebt_debtDescPlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                />
              </>
            )}
          </View>

          {/* Installment Calculator Card */}
          <View style={[styles.card, shadow.card]}>
            <Text style={styles.calcTitle}>{t('addDebt_calcTitle')}</Text>

            <View style={styles.twoColRow}>
              <View style={styles.col}>
                <Text style={styles.fieldLabel}>
                  {t('addDebt_totalAmount', { symbol: curMeta.symbol })}
                </Text>
                <TextInput
                  value={totalText}
                  onChangeText={(v) => {
                    setTotalText((prev) =>
                      formatAmountInput(v, language, curMeta.decimals, prev)
                    );
                    if (error) setError('');
                  }}
                  keyboardType="decimal-pad"
                  placeholder={t('addDebt_placeholderAmount')}
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                />
              </View>

              <View style={styles.col}>
                <Text style={styles.fieldLabel}>{t('addDebt_installmentCount')}</Text>
                <TextInput
                  value={installmentsText}
                  onChangeText={(v) => {
                    setInstallmentsText(v.replace(/[^0-9]/g, ''));
                    if (error) setError('');
                  }}
                  keyboardType="number-pad"
                  placeholder={t('addDebt_placeholderInst')}
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                />
              </View>
            </View>

            <Text style={[styles.fieldLabel, styles.fieldSpacing]}>
              {t('addDebt_monthlyAmount', { symbol: curMeta.symbol })}
            </Text>
            <View style={styles.autoCalcPill}>
              <Text style={styles.autoCalcText}>
                {monthlyCalc > 0
                  ? formatCurrency(monthlyCalc, profile.currency, false)
                  : t('addDebt_autoCalc')}
              </Text>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.presetsScroll}
            >
              {MONTH_PRESETS.map((m) => {
                const active = parsedInst === m;
                return (
                  <TouchableOpacity
                    key={m}
                    style={[styles.presetChip, active && styles.presetChipActive]}
                    activeOpacity={0.75}
                    onPress={() => {
                      setInstallmentsText(String(m));
                      if (error) setError('');
                    }}
                  >
                    <Text style={[styles.presetChipText, active && styles.presetChipTextActive]}>
                      {t('addDebt_monthsPreset', { count: m })}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={styles.twoColRow}>
              <View style={styles.col}>
                <Text style={styles.fieldLabel}>{t('addDebt_payDay')}</Text>
                <TextInput
                  value={dueDayText}
                  onChangeText={(v) => setDueDayText(v.replace(/[^0-9]/g, '').slice(0, 2))}
                  keyboardType="number-pad"
                  maxLength={2}
                  placeholder={t('addDebt_placeholderDay')}
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                />
              </View>

              <View style={styles.col}>
                <Text style={styles.fieldLabel}>{t('addDebt_paidCount')}</Text>
                <TextInput
                  value={paidText}
                  onChangeText={(v) => setPaidText(v.replace(/[^0-9]/g, ''))}
                  keyboardType="number-pad"
                  placeholder={t('addDebt_placeholderPaid')}
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                />
              </View>
            </View>

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>{t('debtModal_pendingLabel')}</Text>
              <Switch
                value={isPending}
                onValueChange={setIsPending}
                trackColor={{ false: colors.lavenderTint, true: colors.primary }}
                thumbColor={colors.white}
              />
            </View>

            {!isPending && (
              <View style={styles.fieldSpacing}>
                <Text style={styles.fieldLabel}>{t('addDebt_startDate')}</Text>
                <TouchableOpacity
                  style={styles.dropdownBox}
                  activeOpacity={0.75}
                  onPress={() => setCalendarVisible(true)}
                >
                  <Ionicons name="calendar-outline" size={18} color={colors.primaryDark} />
                  <Text style={[styles.dropdownText, styles.flex]}>{formatDate(startDate)}</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <TouchableOpacity
            style={[styles.saveBtn, shadow.card]}
            activeOpacity={0.85}
            onPress={handleSave}
          >
            <Text style={styles.saveBtnText}>{t('addDebt_saveBtn')}</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      <PickerModal
        visible={loanTypeModalVisible}
        title={t('addDebt_loanTypeLabel')}
        options={loanOptions}
        selectedValue={loanTypeId}
        onSelect={setLoanTypeId}
        onClose={() => setLoanTypeModalVisible(false)}
      />

      <PickerModal
        visible={bankModalVisible}
        title={t('addDebt_bankName')}
        options={bankOptions}
        selectedValue={selectedBankId}
        onSelect={setSelectedBankId}
        onClose={() => setBankModalVisible(false)}
        searchable
        searchPlaceholder={t('common_search')}
        emptyText={t('common_noResults')}
      />

      <CalendarModal
        visible={calendarVisible}
        title={t('addDebt_startDate')}
        selectedDate={startDate}
        onSelectDate={setStartDate}
        onClose={() => setCalendarVisible(false)}
      />

      <ConfirmSheetModal
        visible={Boolean(limitMessage)}
        title={t('limit_title')}
        message={limitMessage ?? ''}
        onClose={() => setLimitMessage(null)}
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
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
    gap: 12,
  },
  headerTextWrap: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  areaLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 12,
  },
  areaRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  areaCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 18,
    paddingVertical: 16,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
    gap: 8,
  },
  areaCardActive: {
    backgroundColor: colors.lavenderSoft,
    borderColor: colors.primary,
  },
  areaCardText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  areaCardTextActive: {
    color: colors.primaryDeep,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  calcTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  fieldSpacing: {
    marginTop: 14,
  },
  dropdownBox: {
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  dropdownText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  input: {
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.textPrimary,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 12,
  },
  col: {
    flex: 1,
  },
  autoCalcPill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.lavenderSoft,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 14,
    marginBottom: 14,
  },
  autoCalcText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  presetsScroll: {
    gap: 8,
    paddingBottom: 16,
  },
  presetChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  presetChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  presetChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  presetChipTextActive: {
    color: colors.white,
    fontWeight: '700',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    backgroundColor: colors.background,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  switchLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    flex: 1,
    paddingRight: 8,
  },
  errorText: {
    color: colors.expense,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 10,
    textAlign: 'center',
  },
  saveBtn: {
    alignSelf: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 46,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  saveBtnText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
    fontStyle: 'italic',
  },
});
