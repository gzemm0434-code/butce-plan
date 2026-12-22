import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import { DebtsScreen } from './src/screens/DebtsScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { PaywallScreen } from './src/screens/PaywallScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { StatsScreen } from './src/screens/StatsScreen';
import { colors } from './src/theme/colors';
import type { MainTab } from './src/types/finance';

const AppShell: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { hydrated, profile } = useFinance();
  const { t } = useI18n();

  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [showPaywall, setShowPaywall] = useState(false);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (showPaywall) {
        setShowPaywall(false);
        return true;
      }
      if (profile.onboardingCompleted && activeTab !== 'home') {
        setActiveTab('home');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [showPaywall, profile.onboardingCompleted, activeTab]);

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
        {activeTab === 'home' && <HomeScreen onOpenStats={() => setActiveTab('stats')} />}
        {activeTab === 'stats' && <StatsScreen onOpenDebts={() => setActiveTab('debts')} />}
        {activeTab === 'debts' && <DebtsScreen />}
        {activeTab === 'settings' && <SettingsScreen onOpenPaywall={() => setShowPaywall(true)} />}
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
