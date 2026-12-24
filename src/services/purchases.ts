import { Platform } from 'react-native';
import Purchases, {
  INTRO_ELIGIBILITY_STATUS,
  LOG_LEVEL,
  PACKAGE_TYPE,
  type CustomerInfo,
  type PurchasesOffering,
  type PurchasesOfferings,
  type PurchasesPackage,
} from 'react-native-purchases';
import type { ProPlan } from '../types/finance';

const RC_IOS_API_KEY = process.env.EXPO_PUBLIC_RC_IOS_KEY?.trim() ?? '';

let configured = false;
let initPromise: Promise<boolean> | null = null;
let cachedPackages: Partial<Record<ProPlan, PurchasesPackage>> = {};

export interface ProStatusSnapshot {
  isPro: boolean;
  plan?: ProPlan;
}

export interface StoreOfferingSnapshot {
  loaded: boolean;
  prices: Partial<Record<ProPlan, string>>;
  rawPrices: Partial<Record<ProPlan, number>>;
  yearlyHasFreeTrial: boolean;
  yearlyTrialDays?: number;
  error?: string;
}

export interface PurchaseOutcome {
  status: 'purchased' | 'cancelled' | 'unavailable' | 'error';
  plan?: ProPlan;
}

export interface RestoreOutcome {
  status: 'restored' | 'none' | 'unavailable' | 'error';
  plan?: ProPlan;
}

export function isNativeStorePlatform(): boolean {
  return Platform.OS === 'ios';
}

export function hasIosRevenueCatKey(): boolean {
  return Boolean(RC_IOS_API_KEY);
}

function canUseNativePurchases(): boolean {
  return isNativeStorePlatform() && hasIosRevenueCatKey();
}

export function isPurchasesConfigured(): boolean {
  return configured;
}

export function inferPlanFromCustomerInfo(info: CustomerInfo): ProPlan {
  const entitlementProductIds = Object.values(info.entitlements.active).map(
    (entry) => entry.productIdentifier
  );
  const candidates = [...entitlementProductIds, ...(info.activeSubscriptions ?? [])].map((id) =>
    id.toLowerCase()
  );

  if (candidates.some((id) => id.includes('weekly') || id.includes('week'))) {
    return 'weekly';
  }
  if (candidates.some((id) => id.includes('monthly') || id.includes('month'))) {
    return 'monthly';
  }
  return 'yearly';
}

export function extractProStatus(info: CustomerInfo): ProStatusSnapshot {
  const activeKeys = Object.keys(info.entitlements.active);
  if (activeKeys.length > 0) {
    return { isPro: true, plan: inferPlanFromCustomerInfo(info) };
  }
  return { isPro: false };
}

export async function initPurchases(): Promise<boolean> {
  if (configured) {
    return true;
  }
  if (!canUseNativePurchases()) {
    return false;
  }
  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    try {
      await Purchases.setLogLevel(__DEV__ ? LOG_LEVEL.DEBUG : LOG_LEVEL.WARN);
      const alreadyConfigured = await Purchases.isConfigured();
      if (alreadyConfigured) {
        configured = true;
        return true;
      }
      Purchases.configure({ apiKey: RC_IOS_API_KEY });
      configured = true;
      return true;
    } catch {
      configured = false;
      return false;
    } finally {
      initPromise = null;
    }
  })();

  return initPromise;
}

function selectActiveOffering(offerings: PurchasesOfferings): PurchasesOffering | null {
  if (offerings.current) return offerings.current;
  if (offerings.all?.default) return offerings.all.default;
  const fallbackList = Object.values(offerings.all ?? {});
  return fallbackList[0] ?? null;
}

function resolvePackage(offering: PurchasesOffering | null, plan: ProPlan): PurchasesPackage | null {
  if (!offering) return null;
  const available = offering.availablePackages ?? [];

  if (plan === 'weekly') {
    return (
      offering.weekly ??
      available.find((pkg) => pkg.packageType === PACKAGE_TYPE.WEEKLY) ??
      available.find((pkg) => pkg.identifier === '$rc_weekly') ??
      available.find((pkg) => pkg.product?.identifier?.toLowerCase().includes('weekly')) ??
      null
    );
  }

  if (plan === 'monthly') {
    return (
      offering.monthly ??
      available.find((pkg) => pkg.packageType === PACKAGE_TYPE.MONTHLY) ??
      available.find((pkg) => pkg.identifier === '$rc_monthly') ??
      available.find((pkg) => pkg.product?.identifier?.toLowerCase().includes('monthly')) ??
      null
    );
  }

  return (
    offering.annual ??
    available.find((pkg) => pkg.packageType === PACKAGE_TYPE.ANNUAL) ??
    available.find((pkg) => pkg.identifier === '$rc_annual') ??
    available.find((pkg) => {
      const id = pkg.product?.identifier?.toLowerCase() ?? '';
      return id.includes('yearly') || id.includes('annual');
    }) ??
    null
  );
}

export async function getProStatusFromStore(): Promise<{
  ok: boolean;
  isPro: boolean;
  plan?: ProPlan;
}> {
  if (!configured) {
    const ok = await initPurchases();
    if (!ok) return { ok: false, isPro: false };
  }
  try {
    const info = await Purchases.getCustomerInfo();
    const status = extractProStatus(info);
    return { ok: true, isPro: status.isPro, plan: status.plan };
  } catch {
    return { ok: false, isPro: false };
  }
}

export function subscribeToCustomerInfoUpdates(
  onUpdate: (status: ProStatusSnapshot) => void
): () => void {
  if (!isNativeStorePlatform() || !configured) {
    return () => {};
  }
  const listener = (info: CustomerInfo) => {
    onUpdate(extractProStatus(info));
  };
  try {
    Purchases.addCustomerInfoUpdateListener(listener);
  } catch {
    return () => {};
  }
  return () => {
    try {
      Purchases.removeCustomerInfoUpdateListener(listener);
    } catch {
      // Ignore listener cleanup errors
    }
  };
}

export async function fetchStoreOfferings(): Promise<StoreOfferingSnapshot> {
  if (!configured) {
    const ok = await initPurchases();
    if (!ok) {
      return {
        loaded: false,
        prices: {},
        rawPrices: {},
        yearlyHasFreeTrial: false,
        error: 'unavailable',
      };
    }
  }

  try {
    const offerings = await Purchases.getOfferings();
    const activeOffering = selectActiveOffering(offerings);
    if (!activeOffering) {
      return {
        loaded: false,
        prices: {},
        rawPrices: {},
        yearlyHasFreeTrial: false,
        error: 'no_offering',
      };
    }

    const weekly = resolvePackage(activeOffering, 'weekly');
    const monthly = resolvePackage(activeOffering, 'monthly');
    const yearly = resolvePackage(activeOffering, 'yearly');

    cachedPackages = {
      ...(weekly ? { weekly } : {}),
      ...(monthly ? { monthly } : {}),
      ...(yearly ? { yearly } : {}),
    };

    const prices: Partial<Record<ProPlan, string>> = {};
    const rawPrices: Partial<Record<ProPlan, number>> = {};

    if (weekly?.product) {
      if (weekly.product.priceString) prices.weekly = weekly.product.priceString;
      if (typeof weekly.product.price === 'number' && Number.isFinite(weekly.product.price)) {
        rawPrices.weekly = weekly.product.price;
      }
    }
    if (monthly?.product) {
      if (monthly.product.priceString) prices.monthly = monthly.product.priceString;
      if (typeof monthly.product.price === 'number' && Number.isFinite(monthly.product.price)) {
        rawPrices.monthly = monthly.product.price;
      }
    }
    if (yearly?.product) {
      if (yearly.product.priceString) prices.yearly = yearly.product.priceString;
      if (typeof yearly.product.price === 'number' && Number.isFinite(yearly.product.price)) {
        rawPrices.yearly = yearly.product.price;
      }
    }

    let yearlyHasFreeTrial = false;
    let yearlyTrialDays: number | undefined;
    const intro = yearly?.product?.introPrice;
    if (yearly?.product && intro && intro.price === 0) {
      yearlyHasFreeTrial = true;
      if (intro.periodUnit === 'DAY' && intro.periodNumberOfUnits > 0) {
        yearlyTrialDays = intro.periodNumberOfUnits;
      }
      try {
        const eligibilityMap = await Purchases.checkTrialOrIntroductoryPriceEligibility([
          yearly.product.identifier,
        ]);
        const eligibility = eligibilityMap[yearly.product.identifier];
        if (
          eligibility &&
          eligibility.status === INTRO_ELIGIBILITY_STATUS.INTRO_ELIGIBILITY_STATUS_INELIGIBLE
        ) {
          yearlyHasFreeTrial = false;
        }
      } catch {
        // Keep introPrice-based flag when eligibility check is unavailable
      }
    }

    const loaded = Boolean(prices.weekly || prices.monthly || prices.yearly);
    return {
      loaded,
      prices,
      rawPrices,
      yearlyHasFreeTrial,
      yearlyTrialDays,
      ...(loaded ? {} : { error: 'empty_packages' }),
    };
  } catch {
    return {
      loaded: false,
      prices: {},
      rawPrices: {},
      yearlyHasFreeTrial: false,
      error: 'fetch_failed',
    };
  }
}

export async function purchaseSubscriptionPlan(plan: ProPlan): Promise<PurchaseOutcome> {
  if (!configured) {
    const ok = await initPurchases();
    if (!ok) return { status: 'unavailable' };
  }

  try {
    let targetPackage = cachedPackages[plan] ?? null;
    if (!targetPackage) {
      const offerings = await Purchases.getOfferings();
      targetPackage = resolvePackage(selectActiveOffering(offerings), plan);
      if (targetPackage) {
        cachedPackages[plan] = targetPackage;
      }
    }
    if (!targetPackage) {
      return { status: 'unavailable' };
    }

    const { customerInfo } = await Purchases.purchasePackage(targetPackage);
    const status = extractProStatus(customerInfo);
    if (status.isPro) {
      return { status: 'purchased', plan: status.plan ?? plan };
    }
    return { status: 'error' };
  } catch (err: unknown) {
    if (
      typeof err === 'object' &&
      err !== null &&
      'userCancelled' in err &&
      Boolean((err as { userCancelled?: boolean }).userCancelled)
    ) {
      return { status: 'cancelled' };
    }
    return { status: 'error' };
  }
}

export async function restoreSubscriptionPurchases(): Promise<RestoreOutcome> {
  if (!configured) {
    const ok = await initPurchases();
    if (!ok) return { status: 'unavailable' };
  }
  try {
    const info = await Purchases.restorePurchases();
    const status = extractProStatus(info);
    if (status.isPro) {
      return { status: 'restored', plan: status.plan ?? 'yearly' };
    }
    return { status: 'none' };
  } catch {
    return { status: 'error' };
  }
}
