import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WalletIllustration } from '../components/WalletIllustration';
import { useI18n } from '../i18n';
import { colors, shadow } from '../theme/colors';

interface Props {
  onBack: () => void;
  onSelectExpense: () => void;
  onSelectIncome: () => void;
}

export const AddChooserScreen: React.FC<Props> = ({
  onBack,
  onSelectExpense,
  onSelectIncome,
}) => {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} activeOpacity={0.7} onPress={onBack}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <View style={styles.illustrationWrap}>
          <WalletIllustration size={120} />
        </View>

        <Text style={styles.title}>{t('addChooser_title')}</Text>
        <Text style={styles.subtitle}>{t('addChooser_subtitle')}</Text>

        <View style={styles.cardsWrap}>
          <TouchableOpacity
            style={[styles.choiceCard, shadow.card]}
            activeOpacity={0.8}
            onPress={onSelectExpense}
          >
            <View style={styles.iconBox}>
              <Ionicons name="cart" size={26} color={colors.primaryDark} />
            </View>
            <View style={styles.cardTextWrap}>
              <Text style={styles.cardTitle}>{t('addChooser_expenseTitle')}</Text>
              <Text style={styles.cardDesc}>{t('addChooser_expenseDesc')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color={colors.primaryDark} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.choiceCard, shadow.card]}
            activeOpacity={0.8}
            onPress={onSelectIncome}
          >
            <View style={styles.iconBox}>
              <Ionicons name="briefcase" size={26} color={colors.primaryDark} />
            </View>
            <View style={styles.cardTextWrap}>
              <Text style={styles.cardTitle}>{t('addChooser_incomeTitle')}</Text>
              <Text style={styles.cardDesc}>{t('addChooser_incomeDesc')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color={colors.primaryDark} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 4,
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: 22,
    paddingTop: 4,
    alignItems: 'center',
  },
  illustrationWrap: {
    marginBottom: 14,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.primaryDark,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 30,
  },
  cardsWrap: {
    width: '100%',
    gap: 18,
  },
  choiceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 24,
    paddingVertical: 22,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconBox: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: colors.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 18,
  },
  cardTextWrap: {
    flex: 1,
    paddingRight: 10,
  },
  cardTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.primaryDark,
    marginBottom: 3,
  },
  cardDesc: {
    fontSize: 13,
    color: colors.textSecondary,
  },
});
