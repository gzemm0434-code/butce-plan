import React, { useMemo, useState } from 'react';
import {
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppLogo } from '../components/AppLogo';
import { ConfirmSheetModal, type ConfirmAction } from '../components/ConfirmSheetModal';
import { PickerModal, type PickerOption } from '../components/PickerModal';
import { useFinance } from '../context/FinanceContext';
import {
  CURRENCIES,
  LANGUAGES,
  useI18n,
  type CurrencyCode,
  type LanguageCode,
} from '../i18n';
import { colors, shadow } from '../theme/colors';
import { PRIVACY_POLICY_URL, TERMS_OF_USE_URL, openExternalUrl } from '../utils/legal';

interface Props {
  onOpenPaywall: () => void;
}

const QUICK_CURRENCIES: { code: CurrencyCode; label: string }[] = [
  { code: 'TRY', label: '₺ TRY' },
  { code: 'USD', label: '$ USD' },
  { code: 'EUR', label: '€ EUR' },
];

export const SettingsScreen: React.FC<Props> = ({ onOpenPaywall }) => {
  const insets = useSafeAreaInsets();
  const { language, languageMeta, setLanguage, t } = useI18n();
  const {
    profile,
    updateProfile,
    togglePrivacyMode,
    toggleNotifications,
    loadSampleData,
    restartOnboarding,
    resetAllData,
  } = useFinance();

  const [langModalVisible, setLangModalVisible] = useState(false);
  const [currencyModalVisible, setCurrencyModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [confirmSheet, setConfirmSheet] = useState<{
    title: string;
    message: string;
    actions: ConfirmAction[];
  } | null>(null);

  const [editName, setEditName] = useState(profile.fullName);
  const [editSalary, setEditSalary] = useState(String(profile.monthlySalary));
  const [editSalaryDay, setEditSalaryDay] = useState(String(profile.salaryDay));
  const [editError, setEditError] = useState('');

  const displayName = profile.fullName.trim() || t('appName');

  const membershipLabel = useMemo(() => {
    if (!profile.isPro) return t('settings_freePlan');
    if (profile.proPlan === 'weekly') return t('settings_proWeekly');
    if (profile.proPlan === 'monthly') return t('settings_proMonthly');
    return t('settings_proYearly');
  }, [profile.isPro, profile.proPlan, t]);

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

  const openEditModal = () => {
    setEditName(profile.fullName);
    setEditSalary(String(profile.monthlySalary));
    setEditSalaryDay(String(profile.salaryDay));
    setEditError('');
    setEditModalVisible(true);
  };

  const handleSaveProfile = () => {
    setEditError('');
    if (!editName.trim()) {
      setEditError(t('onb2_errorEmpty'));
      return;
    }
    const salary = parseFloat(editSalary.replace(/[^0-9.,]/g, '').replace(',', '.'));
    if (!Number.isFinite(salary) || salary < 0) {
      setEditError(t('onb3_errorInvalid'));
      return;
    }
    const day = parseInt(editSalaryDay.replace(/[^0-9]/g, ''), 10);
    if (!Number.isFinite(day) || day < 1 || day > 31) {
      setEditError(t('onb4_errorInvalidDay'));
      return;
    }
    updateProfile({
      fullName: editName.trim(),
      monthlySalary: salary,
      salaryDay: day,
    });
    setEditModalVisible(false);
  };

  const handleLoadSample = () => {
    setConfirmSheet({
      title: t('settings_loadSampleTitle'),
      message: t('settings_loadSampleConfirm'),
      actions: [
        { label: t('confirm_cancelBtn'), variant: 'cancel', onPress: () => {} },
        {
          label: t('common_confirm'),
          variant: 'primary',
          onPress: () => {
            loadSampleData(language);
            setConfirmSheet({
              title: t('settings_loadSampleTitle'),
              message: t('settings_loadSampleDone'),
              actions: [{ label: t('common_ok'), variant: 'primary', onPress: () => {} }],
            });
          },
        },
      ],
    });
  };

  const handleResetAll = () => {
    setConfirmSheet({
      title: t('confirm_resetTitle'),
      message: t('confirm_resetMsg'),
      actions: [
        { label: t('confirm_cancelBtn'), variant: 'cancel', onPress: () => {} },
        { label: t('confirm_resetBtn'), variant: 'primary', onPress: resetAllData },
      ],
    });
  };

  const handleLogout = () => {
    setConfirmSheet({
      title: t('settings_logoutBtn'),
      message: t('settings_logoutConfirm'),
      actions: [
        { label: t('confirm_cancelBtn'), variant: 'cancel', onPress: () => {} },
        { label: t('common_confirm'), variant: 'primary', onPress: restartOnboarding },
      ],
    });
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Greeting Row */}
        <View style={styles.greetingRow}>
          <AppLogo size={58} style={shadow.card} />
          <View style={styles.greetingTextWrap}>
            <Text style={styles.greetingName} numberOfLines={1}>
              {t('home_greeting', { name: displayName })}
            </Text>
            <Text style={styles.greetingWelcome}>{t('settings_welcome')}</Text>
          </View>
        </View>

        <View style={styles.topDivider} />

        {/* Page Title */}
        <Text style={styles.pageTitle}>{t('settings_pageTitle')}</Text>
        <Text style={styles.pageSubtitle}>{t('settings_pageSubtitle')}</Text>

        {/* Card 1: Profile & Membership */}
        <View style={[styles.card, shadow.card]}>
          <Text style={styles.cardHeading}>{t('settings_profileCardTitle')}</Text>

          <TouchableOpacity activeOpacity={0.7} onPress={openEditModal}>
            <Text style={styles.fieldMuted}>{t('settings_fullNameLabel')}</Text>
            <Text style={styles.nameValue}>{displayName}</Text>
          </TouchableOpacity>

          <View style={styles.cardDivider} />

          <View style={styles.membershipRow}>
            <View style={styles.membershipLeft}>
              <View style={styles.membershipLabelRow}>
                <Ionicons name="ribbon" size={18} color={colors.primary} />
                <Text style={styles.membershipLabel}>{t('settings_membershipStatus')}</Text>
              </View>
              <Text style={styles.membershipValue}>{membershipLabel}</Text>
              <Text style={styles.membershipSub}>
                {profile.isPro ? t('settings_activeSubDesc') : t('settings_freeSubDesc')}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.lavenderPillBtn}
              activeOpacity={0.75}
              onPress={onOpenPaywall}
            >
              <Text style={styles.lavenderPillText}>{t('settings_changePlan')}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Card 2: Currency, Salary Settings & Language */}
        <View style={[styles.card, shadow.card]}>
          <Text style={styles.cardHeading}>{t('settings_currencyTitle')}</Text>
          <View style={styles.currencyRow}>
            {QUICK_CURRENCIES.map((cur) => {
              const active = profile.currency === cur.code;
              return (
                <TouchableOpacity
                  key={cur.code}
                  style={[styles.currencyPill, active && styles.currencyPillActive]}
                  activeOpacity={0.8}
                  onPress={() => updateProfile({ currency: cur.code })}
                >
                  <Text style={styles.currencyPillText}>{cur.label}</Text>
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity
              style={styles.moreCurBtn}
              activeOpacity={0.75}
              onPress={() => setCurrencyModalVisible(true)}
            >
              <Text style={styles.moreCurText}>{t('settings_otherCurrency')}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.cardDivider} />

          <View style={styles.settingActionRow}>
            <View style={styles.settingActionTextWrap}>
              <Text style={styles.cardHeading}>{t('settings_salarySettingsTitle')}</Text>
              <Text style={styles.italicDesc}>{t('settings_salarySettingsDesc')}</Text>
            </View>
            <TouchableOpacity
              style={styles.lavenderPillBtn}
              activeOpacity={0.75}
              onPress={openEditModal}
            >
              <Text style={styles.lavenderPillText}>{t('settings_updateBtn')}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.cardDivider} />

          <View style={styles.settingActionRow}>
            <View style={styles.settingActionTextWrap}>
              <Text style={styles.cardHeading}>{t('settings_languageTitle')}</Text>
              <Text style={styles.langInlineText}>
                {languageMeta.flag} {languageMeta.nativeName}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.lavenderPillBtn}
              activeOpacity={0.75}
              onPress={() => setLangModalVisible(true)}
            >
              <Text style={styles.lavenderPillText}>{t('settings_changeBtn')}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Card 3: Privacy Preferences */}
        <View style={[styles.card, shadow.card]}>
          <Text style={styles.cardHeading}>{t('settings_privacyCardTitle')}</Text>

          <View style={styles.cardDivider} />

          <View style={styles.toggleRow}>
            <View style={styles.toggleTextWrap}>
              <Text style={styles.toggleTitle}>{t('settings_hideBalances')}</Text>
              <Text style={styles.toggleDesc}>{t('settings_hideBalancesDesc')}</Text>
            </View>
            <Switch
              value={profile.privacyMode}
              onValueChange={togglePrivacyMode}
              trackColor={{ false: '#E2DEEC', true: colors.primary }}
              thumbColor={colors.white}
            />
          </View>

          <View style={styles.cardDivider} />

          <View style={styles.toggleRow}>
            <View style={styles.toggleTextWrap}>
              <Text style={styles.toggleTitle}>{t('settings_notificationsTitle')}</Text>
              <Text style={styles.toggleDesc}>{t('settings_notificationsDesc')}</Text>
            </View>
            <Switch
              value={profile.notificationsEnabled}
              onValueChange={toggleNotifications}
              trackColor={{ false: '#E2DEEC', true: colors.primary }}
              thumbColor={colors.white}
            />
          </View>

          <View style={styles.cardDivider} />

          <TouchableOpacity style={styles.sampleRow} activeOpacity={0.75} onPress={handleLoadSample}>
            <Ionicons name="layers-outline" size={20} color={colors.income} />
            <Text style={styles.sampleRowText}>{t('settings_loadSampleTitle')}</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Card 4: Legal */}
        <View style={[styles.card, shadow.card]}>
          <Text style={styles.cardHeading}>{t('legal_sectionTitle')}</Text>

          <View style={styles.cardDivider} />

          <TouchableOpacity
            style={styles.sampleRow}
            activeOpacity={0.75}
            onPress={() => void openExternalUrl(PRIVACY_POLICY_URL)}
          >
            <Ionicons name="shield-checkmark-outline" size={20} color={colors.primary} />
            <Text style={styles.sampleRowText}>{t('legal_privacyPolicy')}</Text>
            <Ionicons name="open-outline" size={18} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={styles.cardDivider} />

          <TouchableOpacity
            style={styles.sampleRow}
            activeOpacity={0.75}
            onPress={() => void openExternalUrl(TERMS_OF_USE_URL)}
          >
            <Ionicons name="document-text-outline" size={20} color={colors.primary} />
            <Text style={styles.sampleRowText}>{t('legal_termsOfUse')}</Text>
            <Ionicons name="open-outline" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Bottom Centered Buttons */}
        <View style={styles.bottomActions}>
          <TouchableOpacity
            style={[styles.resetPillBtn, shadow.card]}
            activeOpacity={0.85}
            onPress={handleResetAll}
          >
            <Text style={styles.resetPillText}>{t('settings_resetDefaultBtn')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.logoutPillBtn}
            activeOpacity={0.8}
            onPress={handleLogout}
          >
            <Ionicons name="log-out-outline" size={18} color={colors.primaryDark} />
            <Text style={styles.logoutPillText}>{t('settings_logoutBtn')}</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.versionText}>
          {t('settings_versionLabel', { version: '1.0.0' })}
        </Text>
      </ScrollView>

      {/* Edit Profile & Salary Modal */}
      <Modal
        visible={editModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={styles.modalOverlayTouch}
            onPress={() => setEditModalVisible(false)}
          />
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <View style={[styles.modalSheet, { paddingBottom: Math.max(insets.bottom, 18) }]}>
              <View style={styles.sheetHandle} />
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{t('settings_editProfileTitle')}</Text>
                <TouchableOpacity
                  style={styles.modalCloseBtn}
                  onPress={() => setEditModalVisible(false)}
                >
                  <Ionicons name="close" size={20} color={colors.textPrimary} />
                </TouchableOpacity>
              </View>

              <Text style={styles.fieldLabel}>{t('settings_nameLabel')}</Text>
              <TextInput
                value={editName}
                onChangeText={setEditName}
                style={styles.input}
                placeholderTextColor={colors.textMuted}
              />

              <Text style={styles.fieldLabel}>{t('onb3_amountLabel')}</Text>
              <TextInput
                value={editSalary}
                onChangeText={setEditSalary}
                keyboardType="decimal-pad"
                style={styles.input}
                placeholderTextColor={colors.textMuted}
              />

              <Text style={styles.fieldLabel}>{t('settings_salaryDayLabel')}</Text>
              <TextInput
                value={editSalaryDay}
                onChangeText={(v) => setEditSalaryDay(v.replace(/[^0-9]/g, '').slice(0, 2))}
                keyboardType="number-pad"
                maxLength={2}
                style={styles.input}
                placeholderTextColor={colors.textMuted}
              />

              {editError ? <Text style={styles.errorText}>{editError}</Text> : null}

              <TouchableOpacity style={styles.saveBtn} onPress={handleSaveProfile}>
                <Text style={styles.saveBtnText}>{t('common_save')}</Text>
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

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
        selectedValue={profile.currency}
        onSelect={(nextCur) => updateProfile({ currency: nextCur })}
        onClose={() => setCurrencyModalVisible(false)}
        searchable
        searchPlaceholder={t('common_search')}
        emptyText={t('common_noResults')}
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

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 96,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 14,
  },
  greetingTextWrap: {
    flex: 1,
  },
  greetingName: {
    fontSize: 20,
    fontWeight: '800',
    fontStyle: 'italic',
    color: colors.primaryDark,
  },
  greetingWelcome: {
    fontSize: 13,
    fontStyle: 'italic',
    color: colors.textSecondary,
    marginTop: 2,
  },
  topDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginBottom: 16,
  },
  pageTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  pageSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 3,
    marginBottom: 16,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  cardHeading: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primaryDark,
    marginBottom: 8,
  },
  fieldMuted: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 6,
    marginTop: 4,
  },
  nameValue: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
    paddingVertical: 4,
  },
  cardDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 14,
  },
  membershipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  membershipLeft: {
    flex: 1,
  },
  membershipLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  membershipLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
  membershipValue: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  membershipSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  lavenderPillBtn: {
    backgroundColor: colors.lavenderSoft,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  lavenderPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  currencyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 6,
  },
  currencyPill: {
    backgroundColor: '#9178C2',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 10,
  },
  currencyPillActive: {
    backgroundColor: colors.primaryDark,
  },
  currencyPillText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '700',
  },
  moreCurBtn: {
    backgroundColor: colors.lavenderSoft,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  moreCurText: {
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: '700',
  },
  settingActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  settingActionTextWrap: {
    flex: 1,
  },
  italicDesc: {
    fontSize: 13,
    fontStyle: 'italic',
    color: colors.textSecondary,
    marginTop: -2,
  },
  langInlineText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
    marginTop: -2,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  toggleTextWrap: {
    flex: 1,
  },
  toggleTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  toggleDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  sampleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 2,
  },
  sampleRowText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  bottomActions: {
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
    marginBottom: 14,
  },
  resetPillBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 30,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetPillText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
    fontStyle: 'italic',
  },
  logoutPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.lavenderSoft,
    paddingHorizontal: 46,
    height: 42,
    borderRadius: 21,
  },
  logoutPillText: {
    color: colors.primaryDark,
    fontSize: 14,
    fontWeight: '700',
  },
  versionText: {
    textAlign: 'center',
    fontSize: 11,
    color: colors.textMuted,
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
  errorText: {
    color: colors.expense,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  saveBtn: {
    marginTop: 8,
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
});
