import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  BackHandler,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { FinanceProvider, useFinance } from './src/context/FinanceContext';
import { I18nProvider, useI18n } from './src/i18n';
import { AddChooserScreen } from './src/screens/AddChooserScreen';
import { AddDebtScreen } from './src/screens/AddDebtScreen';
import { AddTransactionScreen } from './src/screens/AddTransactionScreen';
import { AllTransactionsScreen } from './src/screens/AllTransactionsScreen';
import { DebtsScreen } from './src/screens/DebtsScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { PaywallScreen } from './src/screens/PaywallScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { StatsScreen } from './src/screens/StatsScreen';
import { TransactionDetailScreen } from './src/screens/TransactionDetailScreen';
import {
  cancelAllDebtNotificationsAsync,
  subscribeToDebtNotificationTaps,
  syncDebtNotificationsAsync,
} from './src/services/notifications';
import {
  getProStatusFromStore,
  initPurchases,
  subscribeToCustomerInfoUpdates,
} from './src/services/purchases';
import { colors } from './src/theme/colors';
import type { AppOverlay, MainTab } from './src/types/finance';

const AppShell: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { hydrated, profile, debts, syncProStatus, setNotificationsEnabled } = useFinance();
  const { language, t } = useI18n();
  const prevOnboardingRef = useRef<boolean | null>(null);
  const prevDebtIdsRef = useRef<Set<string> | null>(null);

  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [showPaywall, setShowPaywall] = useState(false);
  const [overlay, setOverlay] = useState<AppOverlay | null>(null);
  const [notifRefreshTick, setNotifRefreshTick] = useState(0);

  useEffect(() => {
    if (!profile.onboardingCompleted) {
      setActiveTab('home');
      setOverlay(null);
      setShowPaywall(false);
    }
  }, [profile.onboardingCompleted]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        setNotifRefreshTick((tick) => tick + 1);
      }
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (!profile.onboardingCompleted) {
      prevDebtIdsRef.current = new Set();
      void cancelAllDebtNotificationsAsync();
      return;
    }

    const currentIds = new Set(debts.map((d) => d.id));
    const hasNewDebt =
      prevDebtIdsRef.current !== null && debts.some((d) => !prevDebtIdsRef.current!.has(d.id));
    prevDebtIdsRef.current = currentIds;

    let active = true;
    (async () => {
      const res = await syncDebtNotificationsAsync({
        enabled: profile.notificationsEnabled,
        debts,
        currency: profile.currency,
        lang: language,
        privacyMode: profile.privacyMode,
        requestPermission: hasNewDebt,
      });
      if (active && hasNewDebt && res.permission === 'denied') {
        setNotificationsEnabled(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [
    hydrated,
    profile.onboardingCompleted,
    profile.notificationsEnabled,
    profile.currency,
    profile.privacyMode,
    debts,
    language,
    notifRefreshTick,
    setNotificationsEnabled,
  ]);

  useEffect(() => {
    if (!hydrated || !profile.onboardingCompleted) return;
    return subscribeToDebtNotificationTaps(() => {
      setShowPaywall(false);
      setOverlay(null);
      setActiveTab('debts');
    });
  }, [hydrated, profile.onboardingCompleted]);

  useEffect(() => {
    if (!hydrated) return;

    let active = true;
    let unsubscribe = () => {};

    (async () => {
      const ok = await initPurchases();
      if (!ok || !active) return;

      unsubscribe = subscribeToCustomerInfoUpdates((status) => {
        if (active) {
          syncProStatus(status.isPro, status.plan);
        }
      });

      const storeStatus = await getProStatusFromStore();
      if (active && storeStatus.ok) {
        syncProStatus(storeStatus.isPro, storeStatus.plan);
      }
    })();

    return () => {
      active = false;
      unsubscribe();
    };
  }, [hydrated, syncProStatus]);

  useEffect(() => {
    if (!hydrated) return;
    const prev = prevOnboardingRef.current;
    prevOnboardingRef.current = profile.onboardingCompleted;

    if (prev === false && profile.onboardingCompleted) {
      let active = true;
      (async () => {
        const storeStatus = await getProStatusFromStore();
        if (active && storeStatus.ok) {
          syncProStatus(storeStatus.isPro, storeStatus.plan);
        }
      })();
      return () => {
        active = false;
      };
    }
  }, [hydrated, profile.onboardingCompleted, syncProStatus]);

  const handleOverlayBack = () => {
    if (!overlay) return false;
    if (overlay.type === 'add_expense' || overlay.type === 'add_income') {
      setOverlay({ type: 'add_chooser' });
      return true;
    }
    if (overlay.type === 'tx_detail') {
      setOverlay(overlay.returnTo === 'all_transactions' ? { type: 'all_transactions' } : null);
      return true;
    }
    setOverlay(null);
    return true;
  };

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (showPaywall) {
        setShowPaywall(false);
        return true;
      }
      if (overlay) {
        return handleOverlayBack();
      }
      if (profile.onboardingCompleted && activeTab !== 'home') {
        setActiveTab('home');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [showPaywall, overlay, profile.onboardingCompleted, activeTab]);

  if (!hydrated) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>{t('common_loading')}</Text>
      </View>
    );
  }

  if (!profile.onboardingCompleted) {
    return (
      <>
        <StatusBar style="dark" />
        <OnboardingScreen onFinished={() => setShowPaywall(true)} />
      </>
    );
  }

  if (showPaywall) {
    return (
      <>
        <StatusBar style="light" />
        <PaywallScreen onClose={() => setShowPaywall(false)} />
      </>
    );
  }

  if (overlay) {
    if (overlay.type === 'add_chooser') {
      return (
        <>
          <StatusBar style="dark" />
          <AddChooserScreen
            onBack={() => setOverlay(null)}
            onSelectExpense={() => setOverlay({ type: 'add_expense' })}
            onSelectIncome={() => setOverlay({ type: 'add_income' })}
          />
        </>
      );
    }
    if (overlay.type === 'add_expense' || overlay.type === 'add_income') {
      return (
        <>
          <StatusBar style="dark" />
          <AddTransactionScreen
            mode={overlay.type === 'add_expense' ? 'expense' : 'income'}
            onBack={() => setOverlay({ type: 'add_chooser' })}
            onSaved={() => setOverlay(null)}
            onOpenPaywall={() => setShowPaywall(true)}
          />
        </>
      );
    }
    if (overlay.type === 'all_transactions') {
      return (
        <>
          <StatusBar style="dark" />
          <AllTransactionsScreen
            onBack={() => setOverlay(null)}
            onSelectTransaction={(transactionId) =>
              setOverlay({
                type: 'tx_detail',
                transactionId,
                returnTo: 'all_transactions',
              })
            }
          />
        </>
      );
    }
    if (overlay.type === 'add_debt') {
      return (
        <>
          <StatusBar style="dark" />
          <AddDebtScreen
            onClose={() => setOverlay(null)}
            onOpenPaywall={() => setShowPaywall(true)}
          />
        </>
      );
    }
    if (overlay.type === 'tx_detail') {
      return (
        <>
          <StatusBar style="dark" />
          <TransactionDetailScreen
            transactionId={overlay.transactionId}
            onBack={handleOverlayBack}
            onOpenPaywall={() => setShowPaywall(true)}
          />
        </>
      );
    }
  }

  const tabs: { id: MainTab; icon: string; activeIcon: string; label: string }[] = [
    { id: 'home', icon: 'home-outline', activeIcon: 'home', label: t('tab_home') },
    { id: 'stats', icon: 'stats-chart-outline', activeIcon: 'stats-chart', label: t('tab_stats') },
    { id: 'debts', icon: 'card-outline', activeIcon: 'card', label: t('tab_debts') },
    { id: 'settings', icon: 'settings-outline', activeIcon: 'settings', label: t('tab_settings') },
  ];

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <View style={styles.screenArea}>
        {activeTab === 'home' && (
          <HomeScreen
            onOpenStats={() => setActiveTab('stats')}
            onOpenAddChooser={() => setOverlay({ type: 'add_chooser' })}
            onOpenAllTransactions={() => setOverlay({ type: 'all_transactions' })}
            onOpenTransactionDetail={(transactionId) =>
              setOverlay({ type: 'tx_detail', transactionId, returnTo: 'home' })
            }
          />
        )}
        {activeTab === 'stats' && (
          <StatsScreen
            onBack={() => setActiveTab('home')}
            onOpenDebts={() => setActiveTab('debts')}
            onOpenPaywall={() => setShowPaywall(true)}
          />
        )}
        {activeTab === 'debts' && (
          <DebtsScreen
            onOpenAddDebt={() => setOverlay({ type: 'add_debt' })}
            onOpenPaywall={() => setShowPaywall(true)}
          />
        )}
        {activeTab === 'settings' && (
          <SettingsScreen onOpenPaywall={() => setShowPaywall(true)} />
        )}
      </View>

      <View
        style={[
          styles.tabBar,
          { paddingBottom: Math.max(insets.bottom, 10) },
        ]}
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              style={styles.tabItem}
              activeOpacity={0.75}
              onPress={() => setActiveTab(tab.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={tab.label}
            >
              <Ionicons
                name={(active ? tab.activeIcon : tab.icon) as never}
                size={24}
                color={active ? colors.primary : colors.textSecondary}
              />
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <I18nProvider>
        <FinanceProvider>
          <AppShell />
        </FinanceProvider>
      </I18nProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  screenArea: {
    flex: 1,
  },
  loadingWrap: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 10,
    paddingHorizontal: 12,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
});
