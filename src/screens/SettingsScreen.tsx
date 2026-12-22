import React, { useMemo, useState } from 'react';
import {
  Alert,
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
import {
  CURRENCIES,
  LANGUAGES,
  getCurrencyMeta,
  useI18n,
  type CurrencyCode,
  type LanguageCode,
} from '../i18n';
import { colors, shadow } from '../theme/colors';

interface Props {
  onOpenPaywall: () => void;
}

export const SettingsScreen: React.FC<Props> = ({ onOpenPaywall }) => {
  const insets = useSafeAreaInsets();
  const { language, languageMeta, setLanguage, t, formatCurrency } = useI18n();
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

  const [editName, setEditName] = useState(profile.fullName);
  const [editSalary, setEditSalary] = useState(String(profile.monthlySalary));
  const [editSalaryDay, setEditSalaryDay] = useState(String(profile.salaryDay));
  const [editError, setEditError] = useState('');

  const initials = useMemo(() => {
    const parts = profile.fullName.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'BP';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }, [profile.fullName]);

  const currencyMeta = useMemo(() => getCurrencyMeta(profile.currency), [profile.currency]);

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
    Alert.alert(t('settings_loadSampleTitle'), t('settings_loadSampleConfirm'), [
      { text: t('common_cancel'), style: 'cancel' },
      {
        text: t('common_confirm'),
        onPress: () => {
          loadSampleData(language);
          Alert.alert(t('settings_loadSampleTitle'), t('settings_loadSampleDone'));
        },
      },
    ]);
  };

  const handleResetAll = () => {
    Alert.alert(t('settings_resetAllTitle'), t('settings_resetAllConfirm'), [
      { text: t('common_cancel'), style: 'cancel' },
      {
        text: t('common_delete'),
        style: 'destructive',
        onPress: resetAllData,
      },
    ]);
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>{t('settings_title')}</Text>
        <Text style={styles.subtitle}>{t('settings_subtitle')}</Text>

        {/* Profile Summary Card */}
        <View style={[styles.profileCard, shadow.card]}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={styles.profileTextWrap}>
            <Text style={styles.profileName} numberOfLines={1}>
              {profile.fullName || t('appName')}
            </Text>
            <Text style={styles.profileMeta} numberOfLines={1}>
              {t('settings_salarySummary', {
                amount: formatCurrency(profile.monthlySalary, profile.currency, profile.privacyMode),
                day: profile.salaryDay,
              })}
            </Text>
          </View>
          <TouchableOpacity style={styles.editPill} onPress={openEditModal} activeOpacity={0.75}>
            <Text style={styles.editPillText}>{t('common_edit')}</Text>
          </TouchableOpacity>
        </View>

        {/* Pro Banner */}
        <TouchableOpacity activeOpacity={0.85} onPress={onOpenPaywall}>
          <LinearGradient
            colors={[colors.gradientStart, colors.gradientEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.proBanner, shadow.card]}
          >
            <View style={styles.proIconWrap}>
              <Ionicons name="ribbon-outline" size={24} color={colors.white} />
            </View>
            <View style={styles.proTextWrap}>
              <Text style={styles.proTitle}>
                {profile.isPro ? t('settings_proActiveTitle') : t('settings_proUpgradeTitle')}
              </Text>
              <Text style={styles.proDesc}>
                {profile.isPro ? t('settings_proActiveDesc') : t('settings_proUpgradeDesc')}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.white} />
          </LinearGradient>
        </TouchableOpacity>

        {/* Language & Region */}
        <Text style={styles.sectionHeader}>{t('settings_sectionLanguage')}</Text>
        <View style={[styles.groupCard, shadow.card]}>
          <TouchableOpacity
            style={styles.row}
            activeOpacity={0.75}
            onPress={() => setLangModalVisible(true)}
          >
            <View style={styles.rowIconWrap}>
              <Ionicons name="globe-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={styles.rowTitle}>{t('settings_languageTitle')}</Text>
              <Text style={styles.rowDesc}>{languageMeta.regionLabel}</Text>
            </View>
            <View style={styles.rowValueBadge}>
              <Text style={styles.flagSmall}>{languageMeta.flag}</Text>
              <Text style={styles.rowValueText}>{languageMeta.nativeName}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.row}
            activeOpacity={0.75}
            onPress={() => setCurrencyModalVisible(true)}
          >
            <View style={styles.rowIconWrap}>
              <Ionicons name="cash-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={styles.rowTitle}>{t('settings_currencyTitle')}</Text>
              <Text style={styles.rowDesc}>{currencyMeta.code}</Text>
            </View>
            <Text style={styles.rowValueOnly}>{currencyMeta.label}</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Preferences */}
        <Text style={styles.sectionHeader}>{t('settings_sectionPreferences')}</Text>
        <View style={[styles.groupCard, shadow.card]}>
          <View style={styles.row}>
            <View style={styles.rowIconWrap}>
              <Ionicons name="eye-off-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={styles.rowTitle}>{t('settings_privacyTitle')}</Text>
              <Text style={styles.rowDesc}>{t('settings_privacyDesc')}</Text>
            </View>
            <Switch
              value={profile.privacyMode}
              onValueChange={togglePrivacyMode}
              trackColor={{ false: colors.lavenderTint, true: colors.primary }}
              thumbColor={colors.white}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.row}>
            <View style={styles.rowIconWrap}>
              <Ionicons name="notifications-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={styles.rowTitle}>{t('settings_notificationsTitle')}</Text>
              <Text style={styles.rowDesc}>{t('settings_notificationsDesc')}</Text>
            </View>
            <Switch
              value={profile.notificationsEnabled}
              onValueChange={toggleNotifications}
              trackColor={{ false: colors.lavenderTint, true: colors.primary }}
              thumbColor={colors.white}
            />
          </View>
        </View>

        {/* Data & App */}
        <Text style={styles.sectionHeader}>{t('settings_sectionData')}</Text>
        <View style={[styles.groupCard, shadow.card]}>
          <TouchableOpacity style={styles.row} activeOpacity={0.75} onPress={handleLoadSample}>
            <View style={[styles.rowIconWrap, { backgroundColor: colors.incomeSoft }]}>
              <Ionicons name="layers-outline" size={20} color={colors.income} />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={styles.rowTitle}>{t('settings_loadSampleTitle')}</Text>
              <Text style={styles.rowDesc}>{t('settings_loadSampleDesc')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity style={styles.row} activeOpacity={0.75} onPress={restartOnboarding}>
            <View style={styles.rowIconWrap}>
              <Ionicons name="refresh-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={styles.rowTitle}>{t('settings_restartOnboardingTitle')}</Text>
              <Text style={styles.rowDesc}>{t('settings_restartOnboardingDesc')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity style={styles.row} activeOpacity={0.75} onPress={handleResetAll}>
            <View style={[styles.rowIconWrap, { backgroundColor: colors.expenseSoft }]}>
              <Ionicons name="trash-outline" size={20} color={colors.expense} />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={[styles.rowTitle, { color: colors.expense }]}>
                {t('settings_resetAllTitle')}
              </Text>
              <Text style={styles.rowDesc}>{t('settings_resetAllDesc')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.expense} />
          </TouchableOpacity>
        </View>

        <Text style={styles.versionText}>
          {t('settings_versionLabel', { version: '1.0.0' })}
        </Text>
      </ScrollView>

      {/* Edit Profile Modal */}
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
  profileCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  avatarCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  profileTextWrap: {
    flex: 1,
    paddingRight: 8,
  },
  profileName: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  profileMeta: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  editPill: {
    backgroundColor: colors.lavenderSoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
  },
  editPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  proBanner: {
    borderRadius: 22,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 12,
  },
  proIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  proTextWrap: {
    flex: 1,
  },
  proTitle: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '800',
  },
  proDesc: {
    color: 'rgba(255,255,255,0.86)',
    fontSize: 12,
    marginTop: 2,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 8,
    marginLeft: 4,
  },
  groupCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 18,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 10,
  },
  rowIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTextWrap: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  rowDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  rowValueBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.lavenderSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  flagSmall: {
    fontSize: 14,
  },
  rowValueText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  rowValueOnly: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  divider: {
    height: 1,
    backgroundColor: colors.background,
    marginLeft: 62,
  },
  versionText: {
    textAlign: 'center',
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 4,
    marginBottom: 10,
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
