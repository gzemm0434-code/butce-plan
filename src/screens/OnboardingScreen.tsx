import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BackHandler,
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppLogo } from '../components/AppLogo';
import { PickerModal, type PickerOption } from '../components/PickerModal';
import { WalletIllustration } from '../components/WalletIllustration';
import { useFinance } from '../context/FinanceContext';
import {
  CURRENCIES,
  LANGUAGES,
  getCurrencyMeta,
  useI18n,
  type CurrencyCode,
  type LanguageCode,
} from '../i18n';
import { colors, shadow } from '../theme/colors';
import type { IncomeType } from '../types/finance';
import { formatAmountInput, numberToAmountInput, parseAmountInput } from '../utils/amountInput';
import { computeNextSalaryDate, isPaymentDayPassedThisMonth } from '../utils/finance';

interface Props {
  onFinished: () => void;
}

export const OnboardingScreen: React.FC<Props> = ({ onFinished }) => {
  const insets = useSafeAreaInsets();
  const { language, languageMeta, setLanguage, t, formatCurrency, formatDate, formatPercent } =
    useI18n();
  const { profile, completeOnboarding } = useFinance();

  const [step, setStep] = useState(1);
  const [fullName, setFullName] = useState(profile.fullName);
  const [currency, setCurrency] = useState<CurrencyCode>(profile.currency);
  const [salaryText, setSalaryText] = useState(() =>
    numberToAmountInput(
      profile.monthlySalary || 50000,
      language,
      getCurrencyMeta(profile.currency).decimals
    )
  );
  const [incomeType, setIncomeType] = useState<IncomeType>(profile.incomeType);
  const [salaryDayText, setSalaryDayText] = useState(String(profile.salaryDay || 6));
  const [error, setError] = useState('');

  const [langModalVisible, setLangModalVisible] = useState(false);
  const [currencyModalVisible, setCurrencyModalVisible] = useState(false);

  const curMeta = useMemo(() => getCurrencyMeta(currency), [currency]);
  const prevLangRef = useRef<LanguageCode>(language);

  useEffect(() => {
    if (prevLangRef.current !== language) {
      const numeric = parseAmountInput(salaryText, prevLangRef.current);
      prevLangRef.current = language;
      if (numeric > 0) {
        setSalaryText(numberToAmountInput(numeric, language, curMeta.decimals));
      }
    }
  }, [language, curMeta.decimals, salaryText]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step > 1) {
        setError('');
        setStep((s) => s - 1);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [step]);

  const parsedSalary = useMemo(
    () => parseAmountInput(salaryText, language),
    [salaryText, language]
  );

  const parsedSalaryDay = useMemo(() => {
    const cleaned = salaryDayText.replace(/[^0-9]/g, '');
    if (!cleaned) return NaN;
    return parseInt(cleaned, 10);
  }, [salaryDayText]);

  const isSalaryDayValid =
    Number.isInteger(parsedSalaryDay) && parsedSalaryDay >= 1 && parsedSalaryDay <= 31;

  const nextPaydayLabel = useMemo(() => {
    if (!isSalaryDayValid) return t('onb4_invalidDayPrompt');
    return formatDate(computeNextSalaryDate(parsedSalaryDay));
  }, [isSalaryDayValid, parsedSalaryDay, formatDate, t]);

  const languageOptions = useMemo<PickerOption<LanguageCode>[]>(
    () =>
      LANGUAGES.map((l) => ({
        value: l.code,
        label: l.nativeName,
        subtitle: `${l.englishName} • ${l.regionLabel}`,
        leading: l.flag,
        searchKeywords: `${l.code} ${l.nativeName} ${l.englishName} ${l.regionLabel}`,
      })),
    []
  );

  const currencyOptions = useMemo<PickerOption<CurrencyCode>[]>(
    () =>
      CURRENCIES.map((c) => ({
        value: c.code,
        label: c.label,
        subtitle: c.code,
        leading: c.symbol,
        searchKeywords: `${c.code} ${c.symbol} ${c.label}`,
      })),
    []
  );

  const progressPercent = step * 25;

  const handleBack = () => {
    setError('');
    if (step > 1) setStep((s) => s - 1);
  };

  const handleNext = () => {
    setError('');
    if (step === 1) {
      setStep(2);
      return;
    }
    if (step === 2) {
      if (!fullName.trim()) {
        setError(t('onb2_errorEmpty'));
        return;
      }
      setStep(3);
      return;
    }
    if (step === 3) {
      if (incomeType === 'fixed' && parsedSalary <= 0) {
        setError(t('onb3_errorInvalid'));
        return;
      }
      setStep(4);
      return;
    }
    if (step === 4) {
      if (!isSalaryDayValid) {
        setError(t('onb4_errorInvalidDay'));
        return;
      }
      completeOnboarding(
        {
          fullName: fullName.trim(),
          monthlySalary: parsedSalary,
          currency,
          incomeType,
          salaryDay: parsedSalaryDay,
        },
        language
      );
      onFinished();
    }
  };

  const handleCurrencySelect = (nextCur: CurrencyCode) => {
    setCurrency(nextCur);
    const meta = getCurrencyMeta(nextCur);
    setSalaryText(numberToAmountInput(meta.defaultSalary, language, meta.decimals));
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Top bar */}
        <View style={styles.topHeader}>
          <View style={styles.headerRow}>
            {step > 1 ? (
              <TouchableOpacity style={styles.backBtn} onPress={handleBack} activeOpacity={0.7}>
                <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
              </TouchableOpacity>
            ) : (
              <View style={styles.backPlaceholder} />
            )}

            <Text style={styles.stepLabel}>
              {t('common_stepOf', { step, total: 4 })}
            </Text>

            <Text style={styles.percentLabel}>{formatPercent(progressPercent)}</Text>
          </View>

          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
          </View>
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 20) + 16 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {step === 1 && (
            <View style={styles.stepBody}>
              <TouchableOpacity
                style={styles.langPill}
                activeOpacity={0.8}
                onPress={() => setLangModalVisible(true)}
              >
                <Text style={styles.langPillFlag}>{languageMeta.flag}</Text>
                <Text style={styles.langPillText}>{languageMeta.nativeName}</Text>
                <Ionicons name="chevron-down" size={16} color={colors.primaryDark} />
              </TouchableOpacity>

              <View style={styles.centerIllustration}>
                <AppLogo size={88} style={shadow.card} />
                <Text style={styles.brandWordmark}>{t('appName')}</Text>
              </View>

              <Text style={styles.titleCenter}>{t('onb1_title')}</Text>
              <Text style={styles.subtitleCenter}>{t('onb1_subtitle')}</Text>

              <View style={styles.featureList}>
                <FeatureItem
                  icon="calendar-outline"
                  title={t('onb1_feature1_title')}
                  desc={t('onb1_feature1_desc')}
                />
                <FeatureItem
                  icon="card-outline"
                  title={t('onb1_feature2_title')}
                  desc={t('onb1_feature2_desc')}
                />
                <FeatureItem
                  icon="globe-outline"
                  title={t('onb1_feature3_title')}
                  desc={t('onb1_feature3_desc')}
                />
              </View>
            </View>
          )}

          {step === 2 && (
            <View style={styles.stepBody}>
              <View style={styles.centerIllustration}>
                <WalletIllustration size={114} />
              </View>

              <Text style={styles.title}>{t('onb2_title')}</Text>
              <Text style={styles.subtitle}>{t('onb2_subtitle')}</Text>

              <View style={[styles.card, shadow.card]}>
                <Text style={styles.cardInputLabel}>{t('onb2_label')}</Text>
                <TextInput
                  value={fullName}
                  onChangeText={(val) => {
                    setFullName(val);
                    if (error) setError('');
                  }}
                  placeholder={t('onb2_placeholder')}
                  placeholderTextColor={colors.textMuted}
                  style={styles.textInput}
                  autoCapitalize="words"
                  returnKeyType="done"
                  onSubmitEditing={handleNext}
                />
              </View>

              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              <View style={styles.infoBox}>
                <Ionicons name="bulb-outline" size={20} color={colors.primary} />
                <Text style={styles.infoBoxText}>{t('onb2_info')}</Text>
              </View>
            </View>
          )}

          {step === 3 && (
            <View style={styles.stepBody}>
              <Text style={styles.title}>{t('onb3_title')}</Text>
              <Text style={styles.subtitle}>{t('onb3_subtitle')}</Text>

              <View style={[styles.card, shadow.card]}>
                <View style={styles.cardTopRow}>
                  <Text style={styles.microLabel}>{t('onb3_amountLabel')}</Text>
                  <TouchableOpacity
                    style={styles.currencyBtn}
                    onPress={() => setCurrencyModalVisible(true)}
                    activeOpacity={0.75}
                  >
                    <Text style={styles.currencyBtnText}>{curMeta.label}</Text>
                    <Ionicons name="chevron-down" size={16} color={colors.textPrimary} />
                  </TouchableOpacity>
                </View>

                <View style={styles.bigAmountRow}>
                  <Text style={styles.bigCurrencySymbol}>{curMeta.symbol}</Text>
                  <TextInput
                    value={salaryText}
                    onChangeText={(val) => {
                      setSalaryText((prev) =>
                        formatAmountInput(val, language, curMeta.decimals, prev)
                      );
                      if (error) setError('');
                    }}
                    keyboardType="decimal-pad"
                    placeholder="0"
                    placeholderTextColor={colors.lavenderTint}
                    style={styles.bigAmountInput}
                  />
                </View>

                <View style={styles.presetsWrap}>
                  {curMeta.presets.map((preset) => (
                    <TouchableOpacity
                      key={preset}
                      style={[
                        styles.presetPill,
                        parsedSalary === preset && styles.presetPillActive,
                      ]}
                      activeOpacity={0.75}
                      onPress={() => {
                        setSalaryText(numberToAmountInput(preset, language, curMeta.decimals));
                        setError('');
                      }}
                    >
                      <Text
                        style={[
                          styles.presetPillText,
                          parsedSalary === preset && styles.presetPillTextActive,
                        ]}
                      >
                        {formatCurrency(preset, currency, false, 0)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <TouchableOpacity
                style={[
                  styles.radioCard,
                  incomeType === 'fixed' && styles.radioCardActive,
                ]}
                activeOpacity={0.8}
                onPress={() => setIncomeType('fixed')}
              >
                <View style={styles.radioIconCircle}>
                  <Ionicons name="briefcase-outline" size={22} color={colors.white} />
                </View>
                <View style={styles.radioTextWrap}>
                  <Text style={styles.radioTitle}>{t('onb3_fixedTitle')}</Text>
                  <Text style={styles.radioDesc}>{t('onb3_fixedDesc')}</Text>
                </View>
                <View
                  style={[
                    styles.radioOuter,
                    incomeType === 'fixed' && styles.radioOuterActive,
                  ]}
                >
                  {incomeType === 'fixed' && <View style={styles.radioInner} />}
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.radioCard,
                  incomeType === 'variable' && styles.radioCardActive,
                ]}
                activeOpacity={0.8}
                onPress={() => setIncomeType('variable')}
              >
                <View style={styles.radioIconCircle}>
                  <Ionicons name="trending-up-outline" size={22} color={colors.white} />
                </View>
                <View style={styles.radioTextWrap}>
                  <Text style={styles.radioTitle}>{t('onb3_variableTitle')}</Text>
                  <Text style={styles.radioDesc}>{t('onb3_variableDesc')}</Text>
                </View>
                <View
                  style={[
                    styles.radioOuter,
                    incomeType === 'variable' && styles.radioOuterActive,
                  ]}
                >
                  {incomeType === 'variable' && <View style={styles.radioInner} />}
                </View>
              </TouchableOpacity>

              {error ? <Text style={styles.errorText}>{error}</Text> : null}
            </View>
          )}

          {step === 4 && (
            <View style={styles.stepBody}>
              <Text style={styles.title}>{t('onb4_title')}</Text>
              <Text style={styles.subtitle}>{t('onb4_subtitle')}</Text>

              <View style={[styles.card, shadow.card]}>
                <Text style={styles.microLabel}>{t('onb4_cardTitle')}</Text>
                <View style={styles.dayRow}>
                  <Text style={styles.dayInlineText}>{t('onb4_everyMonthPrefix')}</Text>
                  <TextInput
                    value={salaryDayText}
                    onChangeText={(val) => {
                      const cleaned = val.replace(/[^0-9]/g, '').slice(0, 2);
                      setSalaryDayText(cleaned);
                      if (error) setError('');
                    }}
                    keyboardType="number-pad"
                    maxLength={2}
                    placeholder="6"
                    placeholderTextColor={colors.lavenderTint}
                    style={styles.dayInputBox}
                    textAlign="center"
                  />
                  <Text style={styles.dayInlineText}>{t('onb4_everyMonthSuffix')}</Text>
                </View>
              </View>

              <View style={[styles.card, shadow.card]}>
                <View style={styles.nextSalaryTop}>
                  <View style={styles.calendarIconWrap}>
                    <Ionicons name="calendar-outline" size={20} color={colors.primary} />
                  </View>
                  <Text style={styles.nextSalaryMicro}>{t('onb4_nextSalaryTitle')}</Text>
                  <View style={styles.salaryBadge}>
                    <Text style={styles.salaryBadgeText}>
                      +{formatCurrency(parsedSalary, currency)}
                    </Text>
                  </View>
                </View>
                <Text
                  style={[
                    styles.nextSalaryValue,
                    !isSalaryDayValid && styles.nextSalaryInvalid,
                  ]}
                >
                  {nextPaydayLabel}
                </Text>
              </View>

              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              {isSalaryDayValid && (
                <View style={styles.infoBox}>
                  <Ionicons
                    name={
                      isPaymentDayPassedThisMonth(parsedSalaryDay)
                        ? 'time-outline'
                        : 'checkmark-circle-outline'
                    }
                    size={20}
                    color={colors.primary}
                  />
                  <Text style={styles.infoBoxText}>
                    {isPaymentDayPassedThisMonth(parsedSalaryDay)
                      ? t('onb4_pastHint')
                      : t('onb4_upcomingHint')}
                  </Text>
                </View>
              )}

              <View style={styles.infoBox}>
                <Ionicons name="sparkles-outline" size={20} color={colors.primary} />
                <Text style={styles.infoBoxText}>{t('onb4_info')}</Text>
              </View>
            </View>
          )}

          {/* Primary Action Button */}
          <TouchableOpacity
            style={[styles.primaryBtn, shadow.card]}
            activeOpacity={0.85}
            onPress={handleNext}
          >
            <Text style={styles.primaryBtnText}>
              {step === 4 ? t('common_start') : t('common_continue')}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      <PickerModal
        visible={langModalVisible}
        title={t('settings_languagePickerTitle')}
        options={languageOptions}
        selectedValue={language}
        onSelect={(code) => {
          setLanguage(code);
        }}
        onClose={() => setLangModalVisible(false)}
        searchable
        searchPlaceholder={t('settings_languageSearchPlaceholder')}
        emptyText={t('common_noResults')}
      />

      <PickerModal
        visible={currencyModalVisible}
        title={t('settings_currencyPickerTitle')}
        options={currencyOptions}
        selectedValue={currency}
        onSelect={handleCurrencySelect}
        onClose={() => setCurrencyModalVisible(false)}
        searchable
        searchPlaceholder={t('common_search')}
        emptyText={t('common_noResults')}
      />
    </View>
  );
};

const FeatureItem: React.FC<{ icon: string; title: string; desc: string }> = ({
  icon,
  title,
  desc,
}) => (
  <View style={[styles.featureCard, shadow.card]}>
    <View style={styles.featureIconWrap}>
      <Ionicons name={icon as never} size={22} color={colors.primary} />
    </View>
    <View style={styles.featureTextWrap}>
      <Text style={styles.featureTitle}>{title}</Text>
      <Text style={styles.featureDesc}>{desc}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  topHeader: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  backPlaceholder: {
    width: 40,
    height: 40,
  },
  stepLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  percentLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
    minWidth: 40,
    textAlign: 'right',
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.lavenderTint,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  stepBody: {
    flexGrow: 1,
  },
  langPill: {
    alignSelf: 'flex-end',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
    marginBottom: 6,
  },
  langPillFlag: {
    fontSize: 16,
  },
  langPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  centerIllustration: {
    alignItems: 'center',
    marginVertical: 14,
  },
  brandWordmark: {
    marginTop: 10,
    fontSize: 16,
    fontWeight: '800',
    color: colors.primaryDark,
    letterSpacing: 0.3,
  },
  title: {
    fontSize: 28,
    lineHeight: 35,
    fontWeight: '800',
    color: colors.primaryDark,
    marginTop: 6,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.textSecondary,
    marginBottom: 20,
  },
  titleCenter: {
    fontSize: 27,
    lineHeight: 34,
    fontWeight: '800',
    color: colors.primaryDark,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitleCenter: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 20,
    paddingHorizontal: 8,
  },
  featureList: {
    gap: 12,
    marginBottom: 20,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  featureIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  featureTextWrap: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  featureDesc: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.textSecondary,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  cardInputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 10,
  },
  textInput: {
    height: 50,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: 14,
    fontSize: 16,
    color: colors.textPrimary,
    backgroundColor: colors.background,
  },
  microLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: colors.textSecondary,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  currencyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.background,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: colors.border,
  },
  currencyBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  bigAmountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  bigCurrencySymbol: {
    fontSize: 34,
    fontWeight: '800',
    color: colors.primaryDark,
    marginRight: 8,
  },
  bigAmountInput: {
    flex: 1,
    fontSize: 36,
    fontWeight: '800',
    color: colors.primary,
    paddingVertical: 4,
  },
  presetsWrap: {
    gap: 8,
  },
  presetPill: {
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  presetPillActive: {
    backgroundColor: colors.lavenderSoft,
    borderColor: colors.primary,
  },
  presetPillText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  presetPillTextActive: {
    color: colors.primaryDark,
  },
  radioCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
    marginBottom: 12,
  },
  radioCardActive: {
    borderColor: colors.primary,
    backgroundColor: '#FAF8FF',
  },
  radioIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  radioTextWrap: {
    flex: 1,
    paddingRight: 10,
  },
  radioTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primaryDark,
    marginBottom: 2,
  },
  radioDesc: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.textSecondary,
  },
  radioOuter: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.lavenderTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterActive: {
    borderColor: colors.primary,
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.primary,
  },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    marginBottom: 6,
    gap: 12,
    flexWrap: 'wrap',
  },
  dayInlineText: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  dayInputBox: {
    width: 78,
    height: 68,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: colors.primary,
    fontSize: 32,
    fontWeight: '800',
    color: colors.primary,
    backgroundColor: '#FAF8FF',
  },
  nextSalaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  calendarIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextSalaryMicro: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
    letterSpacing: 0.3,
  },
  salaryBadge: {
    backgroundColor: colors.incomeSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  salaryBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.income,
  },
  nextSalaryValue: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  nextSalaryInvalid: {
    fontSize: 15,
    color: colors.expense,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.lavenderSoft,
    borderRadius: 16,
    padding: 14,
    gap: 10,
    marginBottom: 18,
  },
  infoBoxText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
  },
  errorText: {
    color: colors.expense,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 12,
    marginTop: -4,
  },
  primaryBtn: {
    backgroundColor: colors.primary,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  primaryBtnText: {
    color: colors.white,
    fontSize: 17,
    fontWeight: '700',
  },
});
