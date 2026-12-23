import { Platform } from 'react-native';
import Purchases, {
  PACKAGE_TYPE,
  type PurchasesOffering,
  type PurchasesPackage,
} from 'react-native-purchases';
import type { ProPlan } from '../types/finance';

const RC_IOS_API_KEY = process.env.EXPO_PUBLIC_RC_IOS_KEY?.trim() ?? '';

let configured = false;
let initPromise: Promise<boolean> | null = null;

function canUseNativePurchases(): boolean {
  return Platform.OS === 'ios' && Boolean(RC_IOS_API_KEY);
}

export function isPurchasesConfigured(): boolean {
  return configured;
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

function resolvePackage(offering: PurchasesOffering | null, plan: ProPlan): PurchasesPackage | null {
  if (!offering) return null;
  if (plan === 'weekly') {
    return (
      offering.weekly ??
      offering.availablePackages.find((pkg) => pkg.packageType === PACKAGE_TYPE.WEEKLY) ??
      null
    );
  }
  if (plan === 'monthly') {
    return (
      offering.monthly ??
      offering.availablePackages.find((pkg) => pkg.packageType === PACKAGE_TYPE.MONTHLY) ??
      null
    );
  }
  return (
    offering.annual ??
    offering.availablePackages.find((pkg) => pkg.packageType === PACKAGE_TYPE.ANNUAL) ??
    null
  );
}

export async function hasActiveProEntitlement(): Promise<boolean> {
  if (!configured) {
    const ok = await initPurchases();
    if (!ok) return false;
  }
  try {
    const info = await Purchases.getCustomerInfo();
    return Object.keys(info.entitlements.active).length > 0;
  } catch {
    return false;
  }
}

export async function getStorePrices(): Promise<Partial<Record<ProPlan, string>>> {
  if (!configured) {
    const ok = await initPurchases();
    if (!ok) return {};
  }
  try {
    const offerings = await Purchases.getOfferings();
    const current = offerings.current;
    if (!current) return {};

    const result: Partial<Record<ProPlan, string>> = {};
    const weekly = resolvePackage(current, 'weekly');
    const monthly = resolvePackage(current, 'monthly');
    const yearly = resolvePackage(current, 'yearly');

    if (weekly?.product?.priceString) result.weekly = weekly.product.priceString;
    if (monthly?.product?.priceString) result.monthly = monthly.product.priceString;
    if (yearly?.product?.priceString) result.yearly = yearly.product.priceString;
    return result;
  } catch {
    return {};
  }
}

export type PurchaseResult = 'purchased' | 'cancelled' | 'fallback' | 'error';

export async function purchaseSubscriptionPlan(plan: ProPlan): Promise<PurchaseResult> {
  if (!configured) {
    const ok = await initPurchases();
    if (!ok) return 'fallback';
  }
  try {
    const offerings = await Purchases.getOfferings();
    const targetPackage = resolvePackage(offerings.current, plan);
    if (!targetPackage) {
      return 'fallback';
    }
    const { customerInfo } = await Purchases.purchasePackage(targetPackage);
    if (Object.keys(customerInfo.entitlements.active).length > 0) {
      return 'purchased';
    }
    return 'error';
  } catch (err: unknown) {
    if (
      typeof err === 'object' &&
      err !== null &&
      'userCancelled' in err &&
      Boolean((err as { userCancelled?: boolean }).userCancelled)
    ) {
      return 'cancelled';
    }
    return 'error';
  }
}

export type RestoreResult = 'restored' | 'none' | 'unavailable' | 'error';

export async function restoreSubscriptionPurchases(): Promise<RestoreResult> {
  if (!configured) {
    const ok = await initPurchases();
    if (!ok) return 'unavailable';
  }
  try {
    const info = await Purchases.restorePurchases();
    return Object.keys(info.entitlements.active).length > 0 ? 'restored' : 'none';
  } catch {
    return 'error';
  }
}
