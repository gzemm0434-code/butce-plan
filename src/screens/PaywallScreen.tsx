import React, { useEffect, useMemo, useState } from 'react';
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
  getStorePrices,
  purchaseSubscriptionPlan,
  restoreSubscriptionPurchases,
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

export const PaywallScreen: React.FC<Props> = ({ onClose }) => {
  const insets = useSafeAreaInsets();
  const { t, formatCurrency } = useI18n();
  const { profile, activatePro } = useFinance();
  const [selectedPlan, setSelectedPlan] = useState<ProPlan>(profile.proPlan ?? 'yearly');
  const [feedbackModal, setFeedbackModal] = useState<FeedbackModalState | null>(null);
  const [liveTryPerUnit, setLiveTryPerUnit] = useState<number | undefined>(undefined);
  const [storePrices, setStorePrices] = useState<Partial<Record<ProPlan, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    let active = true;
    getStorePrices()
      .then((res) => {
        if (active && Object.keys(res).length > 0) {
          setStorePrices(res);
        }
      })
      .catch(() => {
        // Fallback to formatted FX-converted prices
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setLiveTryPerUnit(undefined);
    if (profile.currency === 'TRY') return;

    const controller = new AbortController();
    fetch(`https://api.frankfurter.app/latest?from=TRY&to=${profile.currency}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { rates?: Record<string, number> } | null) => {
        const foreignPerTry = data?.rates?.[profile.currency];
        if (typeof foreignPerTry === 'number' && Number.isFinite(foreignPerTry) && foreignPerTry > 0) {
          setLiveTryPerUnit(1 / foreignPerTry);
        }
      })
      .catch(() => {
        // Keep offline fallback rate
      });

    return () => controller.abort();
  }, [profile.currency]);

  const prices = useMemo(
    () => getPaywallPrices(profile.currency, liveTryPerUnit),
    [profile.currency, liveTryPerUnit]
  );

  const weeklyPriceLabel = storePrices.weekly ?? formatCurrency(prices.weekly, profile.currency);
  const monthlyPriceLabel = storePrices.monthly ?? formatCurrency(prices.monthly, profile.currency);
  const yearlyPriceLabel = storePrices.yearly ?? formatCurrency(prices.yearly, profile.currency);

  const handleSubscribe = async () => {
    if (submitting || restoring) return;
    setSubmitting(true);
    try {
      const result = await purchaseSubscriptionPlan(selectedPlan);
      if (result === 'purchased' || result === 'fallback') {
        activatePro(selectedPlan);
        setFeedbackModal({
          title: t('paywall_activatedTitle'),
          message: t('paywall_activatedMsg'),
          closeOnOk: true,
        });
      } else if (result === 'error') {
        setFeedbackModal({
          title: t('paywall_purchaseErrorTitle'),
          message: t('paywall_purchaseErrorMsg'),
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRestore = async () => {
    if (submitting || restoring) return;
    setRestoring(true);
    try {
      const result = await restoreSubscriptionPurchases();
      if (result === 'restored') {
        activatePro('yearly');
        setFeedbackModal({
          title: t('paywall_restoreSuccessTitle'),
          message: t('paywall_restoreSuccessMsg'),
          closeOnOk: true,
        });
      } else if (result === 'error') {
        setFeedbackModal({
          title: t('paywall_restoreEmptyTitle'),
          message: t('paywall_restoreErrorMsg'),
        });
      } else {
        setFeedbackModal({
          title: t('paywall_restoreEmptyTitle'),
          message: t('paywall_restoreEmptyMsg'),
        });
      }
    } finally {
      setRestoring(false);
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
            <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.75}>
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
            trialBadge={t('paywall_yearlyTrial')}
            disclosure={t('paywall_yearlyRenewalDisclosure', { price: yearlyPriceLabel })}
            savings={t('paywall_yearlySavings')}
            onPress={() => setSelectedPlan('yearly')}
          />

          <TouchableOpacity
            style={[styles.ctaBtn, shadow.card, (submitting || restoring) && styles.btnDisabled]}
            activeOpacity={0.85}
            disabled={submitting || restoring}
            onPress={() => void handleSubscribe()}
          >
            {submitting ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.ctaText}>
                {selectedPlan === 'yearly' ? t('paywall_ctaTrial') : t('paywall_ctaSubscribe')}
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

          <TouchableOpacity style={styles.freeBtn} activeOpacity={0.7} onPress={onClose}>
            <Text style={styles.freeBtnText}>{t('paywall_continueFree')}</Text>
          </TouchableOpacity>

          <Text style={styles.noteText}>{t('paywall_note')}</Text>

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
    opacity: 0.7,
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
  freeBtn: {
    paddingVertical: 6,
    alignItems: 'center',
  },
  freeBtnText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  noteText: {
    textAlign: 'center',
    fontSize: 11,
    lineHeight: 16,
    color: colors.textMuted,
    marginTop: 2,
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
