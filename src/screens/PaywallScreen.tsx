import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppLogo } from '../components/AppLogo';
import { ConfirmSheetModal } from '../components/ConfirmSheetModal';
import { useFinance } from '../context/FinanceContext';
import { getPaywallPrices, useI18n } from '../i18n';
import {
  fetchStoreOfferings,
  isNativeStorePlatform,
  purchaseSubscriptionPlan,
  restoreSubscriptionPurchases,
  type StoreOfferingSnapshot,
} from '../services/purchases';
import { colors, shadow } from '../theme/colors';
import type { ProPlan } from '../types/finance';
import { PRIVACY_POLICY_URL, TERMS_OF_USE_URL, openExternalUrl } from '../utils/legal';

interface Props {
  onClose: () => void;
}

interface FeedbackModalState {
  title: string;
  message: string;
  closeOnOk?: boolean;
}

const EMPTY_OFFERING: StoreOfferingSnapshot = {
  loaded: false,
  prices: {},
  rawPrices: {},
  yearlyHasFreeTrial: false,
};

export const PaywallScreen: React.FC<Props> = ({ onClose }) => {
  const insets = useSafeAreaInsets();
  const { t, formatCurrency } = useI18n();
  const { profile, activatePro, syncProStatus } = useFinance();
  const isIosStore = isNativeStorePlatform();
  const mountedRef = useRef(true);

  const [selectedPlan, setSelectedPlan] = useState<ProPlan>(profile.proPlan ?? 'yearly');
  const [feedbackModal, setFeedbackModal] = useState<FeedbackModalState | null>(null);
  const [offeringsSnapshot, setOfferingsSnapshot] = useState<StoreOfferingSnapshot>(EMPTY_OFFERING);
  const [loadingPrices, setLoadingPrices] = useState<boolean>(isIosStore);
  const [submitting, setSubmitting] = useState(false);
  const [restoring, setRestoring] = useState(false);

  const loadOfferings = useCallback(async () => {
    if (!isIosStore) {
      setLoadingPrices(false);
      return;
    }
    setLoadingPrices(true);
    try {
      const snapshot = await fetchStoreOfferings();
      if (mountedRef.current) {
        setOfferingsSnapshot(snapshot);
      }
    } catch {
      if (mountedRef.current) {
        setOfferingsSnapshot({ ...EMPTY_OFFERING, error: 'fetch_failed' });
      }
    } finally {
      if (mountedRef.current) {
        setLoadingPrices(false);
      }
    }
  }, [isIosStore]);

  useEffect(() => {
    mountedRef.current = true;
    void loadOfferings();
    return () => {
      mountedRef.current = false;
    };
  }, [loadOfferings]);

  const offlinePreviewPrices = useMemo(
    () => getPaywallPrices(profile.currency),
    [profile.currency]
  );

  const weeklyPriceLabel = isIosStore
    ? offeringsSnapshot.prices.weekly ?? (loadingPrices ? '...' : '—')
    : formatCurrency(offlinePreviewPrices.weekly, profile.currency);

  const monthlyPriceLabel = isIosStore
    ? offeringsSnapshot.prices.monthly ?? (loadingPrices ? '...' : '—')
    : formatCurrency(offlinePreviewPrices.monthly, profile.currency);

  const yearlyPriceLabel = isIosStore
    ? offeringsSnapshot.prices.yearly ?? (loadingPrices ? '...' : '—')
    : formatCurrency(offlinePreviewPrices.yearly, profile.currency);

  const yearlyHasTrial = isIosStore
    ? offeringsSnapshot.loaded && offeringsSnapshot.yearlyHasFreeTrial
    : false;

  const yearlySavingsLabel = useMemo(() => {
    if (!isIosStore) {
      return t('paywall_yearlySavings');
    }
    const yearlyRaw = offeringsSnapshot.rawPrices.yearly;
    if (!yearlyRaw || yearlyRaw <= 0) {
      return undefined;
    }
    const baselineAnnual = offeringsSnapshot.rawPrices.weekly
      ? offeringsSnapshot.rawPrices.weekly * 52
      : offeringsSnapshot.rawPrices.monthly
      ? offeringsSnapshot.rawPrices.monthly * 12
      : 0;
    if (baselineAnnual <= yearlyRaw) {
      return undefined;
    }
    const pct = Math.round((1 - yearlyRaw / baselineAnnual) * 100);
    if (pct <= 0) return undefined;
    return t('paywall_yearlySavings').replace(/\d+/, String(pct));
  }, [isIosStore, offeringsSnapshot.rawPrices, t]);

  const pricesUnavailableOnIos = isIosStore && !loadingPrices && !offeringsSnapshot.loaded;
  const purchaseDisabled =
    submitting || restoring || (isIosStore && (loadingPrices || !offeringsSnapshot.loaded));

  const yearlyDisclosure = useMemo(() => {
    if (isIosStore && !offeringsSnapshot.loaded) {
      return undefined;
    }
    return yearlyHasTrial
      ? t('paywall_yearlyRenewalDisclosure', { price: yearlyPriceLabel })
      : t('paywall_yearlyAutoRenewNoTrial', { price: yearlyPriceLabel });
  }, [isIosStore, offeringsSnapshot.loaded, yearlyHasTrial, yearlyPriceLabel, t]);

  const handleSubscribe = async () => {
    if (purchaseDisabled) return;
    setSubmitting(true);
    try {
      const outcome = await purchaseSubscriptionPlan(selectedPlan);
      if (outcome.status === 'purchased') {
        activatePro(outcome.plan ?? selectedPlan);
        setFeedbackModal({
          title: t('paywall_activatedTitle'),
          message: t('paywall_activatedMsg'),
          closeOnOk: true,
        });
      } else if (outcome.status === 'unavailable' || outcome.status === 'error') {
        setFeedbackModal({
          title: t('paywall_purchaseErrorTitle'),
          message: t('paywall_purchaseErrorMsg'),
        });
      }
    } finally {
      if (mountedRef.current) {
        setSubmitting(false);
      }
    }
  };

  const handleRestore = async () => {
    if (submitting || restoring) return;
    setRestoring(true);
    try {
      const outcome = await restoreSubscriptionPurchases();
      if (outcome.status === 'restored') {
        activatePro(outcome.plan ?? 'yearly');
        setFeedbackModal({
          title: t('paywall_restoreSuccessTitle'),
          message: t('paywall_restoreSuccessMsg'),
          closeOnOk: true,
        });
      } else if (outcome.status === 'none') {
        syncProStatus(false);
        setFeedbackModal({
          title: t('paywall_restoreEmptyTitle'),
          message: t('paywall_restoreEmptyMsg'),
        });
      } else {
        setFeedbackModal({
          title: t('paywall_restoreEmptyTitle'),
          message: t('paywall_restoreErrorMsg'),
        });
      }
    } finally {
      if (mountedRef.current) {
        setRestoring(false);
      }
    }
  };

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: Math.max(insets.bottom, 20) + 12 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={[colors.gradientStart, colors.gradientEnd]}
          style={[styles.hero, { paddingTop: Math.max(insets.top, 16) + 8 }]}
        >
          <View style={styles.topRow}>
            <View style={styles.brandBadgeRow}>
              <AppLogo size={32} />
              <View style={styles.proBadge}>
                <Ionicons name="ribbon-outline" size={14} color={colors.white} />
                <Text style={styles.proBadgeText}>{t('paywall_badge')}</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={onClose}
              activeOpacity={0.75}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityRole="button"
              accessibilityLabel={t('common_close')}
            >
              <Ionicons name="close" size={22} color={colors.white} />
            </TouchableOpacity>
          </View>

          <Text style={styles.heroTitle}>{t('paywall_title')}</Text>

          <View style={styles.checklistCard}>
            <ChecklistRow text={t('paywall_feat1')} />
            <ChecklistRow text={t('paywall_feat2')} />
            <ChecklistRow text={t('paywall_feat3')} />
          </View>
        </LinearGradient>

        <View style={styles.plansWrap}>
          {loadingPrices ? (
            <View style={styles.storeStatusCard}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.storeStatusText}>{t('paywall_loadingPrices')}</Text>
            </View>
          ) : null}

          {pricesUnavailableOnIos ? (
            <View style={styles.storeErrorCard}>
              <Ionicons name="cloud-offline-outline" size={22} color={colors.primaryDark} />
              <Text style={styles.storeErrorText}>{t('paywall_pricesUnavailable')}</Text>
              <TouchableOpacity
                style={styles.retryBtn}
                activeOpacity={0.8}
                onPress={() => void loadOfferings()}
              >
                <Ionicons name="refresh" size={15} color={colors.white} />
                <Text style={styles.retryBtnText}>{t('common_retry')}</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          <PlanCard
            selected={selectedPlan === 'weekly'}
            title={t('paywall_weeklyTitle', { price: weeklyPriceLabel })}
            period={t('paywall_weeklyPeriod')}
            onPress={() => setSelectedPlan('weekly')}
          />

          <PlanCard
            selected={selectedPlan === 'monthly'}
            title={t('paywall_monthlyTitle', { price: monthlyPriceLabel })}
            period={t('paywall_monthlyPeriod')}
            onPress={() => setSelectedPlan('monthly')}
          />

          <PlanCard
            selected={selectedPlan === 'yearly'}
            featured
            title={t('paywall_yearlyTitle', { price: yearlyPriceLabel })}
            period={t('paywall_yearlyPeriod')}
            badge={t('paywall_bestValue')}
            trialBadge={yearlyHasTrial ? t('paywall_yearlyTrial') : undefined}
            disclosure={yearlyDisclosure}
            savings={yearlySavingsLabel}
            onPress={() => setSelectedPlan('yearly')}
          />

          <TouchableOpacity
            style={[styles.ctaBtn, shadow.card, purchaseDisabled && styles.btnDisabled]}
            activeOpacity={0.85}
            disabled={purchaseDisabled}
            onPress={() => void handleSubscribe()}
          >
            {submitting ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.ctaText}>
                {selectedPlan === 'yearly' && yearlyHasTrial
                  ? t('paywall_ctaTrial')
                  : t('paywall_ctaSubscribe')}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.restoreBtn}
            activeOpacity={0.75}
            disabled={submitting || restoring}
            onPress={() => void handleRestore()}
          >
            {restoring ? (
              <View style={styles.restoringRow}>
                <ActivityIndicator size="small" color={colors.primaryDark} />
                <Text style={styles.restoreBtnText}>{t('paywall_restoring')}</Text>
              </View>
            ) : (
              <Text style={styles.restoreBtnText}>{t('paywall_restoreBtn')}</Text>
            )}
          </TouchableOpacity>

          <Text style={styles.noteText}>
            {yearlyHasTrial ? t('paywall_note') : t('paywall_noteNoTrial')}
          </Text>

          <View style={styles.legalRow}>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => void openExternalUrl(PRIVACY_POLICY_URL)}
            >
              <Text style={styles.legalLinkText}>{t('legal_privacyPolicy')}</Text>
            </TouchableOpacity>
            <Text style={styles.legalDot}>•</Text>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => void openExternalUrl(TERMS_OF_USE_URL)}
            >
              <Text style={styles.legalLinkText}>{t('legal_termsOfUse')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      <ConfirmSheetModal
        visible={Boolean(feedbackModal)}
        title={feedbackModal?.title ?? ''}
        message={feedbackModal?.message ?? ''}
        onClose={() => setFeedbackModal(null)}
        actions={[
          {
            label: t('common_ok'),
            variant: 'primary',
            onPress: () => {
              if (feedbackModal?.closeOnOk) {
                onClose();
              }
            },
          },
        ]}
      />
    </View>
  );
};

const ChecklistRow: React.FC<{ text: string }> = ({ text }) => (
  <View style={styles.checkRow}>
    <View style={styles.checkCircle}>
      <Ionicons name="checkmark" size={14} color={colors.white} />
    </View>
    <Text style={styles.checkText}>{text}</Text>
  </View>
);

const PlanCard: React.FC<{
  selected: boolean;
  featured?: boolean;
  title: string;
  period: string;
  badge?: string;
  trialBadge?: string;
  disclosure?: string;
  savings?: string;
  onPress: () => void;
}> = ({ selected, featured, title, period, badge, trialBadge, disclosure, savings, onPress }) => (
  <TouchableOpacity
    style={[
      styles.planCard,
      featured && styles.planCardFeatured,
      selected && styles.planCardSelected,
    ]}
    activeOpacity={0.8}
    onPress={onPress}
  >
    {badge ? (
      <View style={styles.bestBadge}>
        <Text style={styles.bestBadgeText}>{badge}</Text>
      </View>
    ) : null}

    <View style={styles.planMainRow}>
      <View style={[styles.radioOuter, selected && styles.radioOuterSelected]}>
        {selected && <View style={styles.radioInner} />}
      </View>
      <View style={styles.planTextWrap}>
        <Text style={[styles.planTitle, featured && styles.planTitleFeatured]}>
          {title}{' '}
          <Text style={[styles.planPeriod, featured && styles.planPeriodFeatured]}>{period}</Text>
        </Text>
        {(trialBadge || savings) && (
          <View style={styles.planMetaRow}>
            {trialBadge ? (
              <View style={styles.trialPill}>
                <Ionicons name="sparkles-outline" size={12} color={colors.primaryDark} />
                <Text style={styles.trialPillText}>{trialBadge}</Text>
              </View>
            ) : null}
            {savings ? (
              <View style={styles.savingsRow}>
                <Ionicons name="trending-up-outline" size={13} color={colors.income} />
                <Text style={styles.savingsText}>{savings}</Text>
              </View>
            ) : null}
          </View>
        )}
        {disclosure ? <Text style={styles.disclosureText}>{disclosure}</Text> : null}
      </View>
    </View>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    flexGrow: 1,
  },
  hero: {
    paddingHorizontal: 22,
    paddingBottom: 30,
    borderBottomLeftRadius: 34,
    borderBottomRightRadius: 34,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  brandBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  proBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
  },
  proBadgeText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    color: colors.white,
    fontSize: 26,
    lineHeight: 34,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 22,
  },
  checklistCard: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    padding: 18,
    gap: 14,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkText: {
    flex: 1,
    color: colors.white,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  plansWrap: {
    paddingHorizontal: 20,
    paddingTop: 26,
    gap: 14,
  },
  storeStatusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: colors.lavenderSoft,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  storeStatusText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  storeErrorCard: {
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F6F2FC',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#D6C8F0',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  storeErrorText: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.textSecondary,
    textAlign: 'center',
    fontWeight: '500',
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 18,
    marginTop: 2,
  },
  retryBtnText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '700',
  },
  planCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 16,
    position: 'relative',
  },
  planCardFeatured: {
    padding: 20,
    borderColor: colors.lavenderTint,
  },
  planCardSelected: {
    borderColor: colors.primary,
    backgroundColor: '#FAF8FF',
  },
  bestBadge: {
    position: 'absolute',
    top: -11,
    right: 16,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  bestBadgeText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  planMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  radioOuter: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  radioOuterSelected: {
    borderColor: colors.primary,
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.primary,
  },
  planTextWrap: {
    flex: 1,
  },
  planTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  planTitleFeatured: {
    fontSize: 22,
    fontWeight: '900',
    color: colors.primaryDeep,
  },
  planPeriod: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  planPeriodFeatured: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  planMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    flexWrap: 'wrap',
    gap: 8,
  },
  trialPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.lavenderSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  trialPillText: {
    fontSize: 12,
    color: colors.primaryDark,
    fontWeight: '700',
  },
  savingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  savingsText: {
    fontSize: 12,
    color: colors.income,
    fontWeight: '700',
  },
  disclosureText: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.textSecondary,
    fontWeight: '500',
    marginTop: 8,
  },
  ctaBtn: {
    marginTop: 6,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnDisabled: {
    opacity: 0.65,
  },
  ctaText: {
    color: colors.white,
    fontSize: 17,
    fontWeight: '700',
  },
  restoreBtn: {
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restoringRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  restoreBtnText: {
    color: colors.primaryDark,
    fontSize: 14,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  noteText: {
    textAlign: 'center',
    fontSize: 11,
    lineHeight: 16,
    color: colors.textMuted,
    marginTop: 4,
  },
  legalRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  legalLinkText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primaryDark,
    textDecorationLine: 'underline',
  },
  legalDot: {
    fontSize: 12,
    color: colors.textMuted,
  },
});
