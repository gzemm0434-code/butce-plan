import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ConfirmSheetModal } from '../components/ConfirmSheetModal';
import { useFinance } from '../context/FinanceContext';
import { useI18n } from '../i18n';
import { colors, shadow } from '../theme/colors';
import { getCategoryIcon, getCategoryLabelKey } from '../utils/finance';

interface Props {
  transactionId: string;
  onBack: () => void;
}

export const TransactionDetailScreen: React.FC<Props> = ({ transactionId, onBack }) => {
  const insets = useSafeAreaInsets();
  const { t, formatCurrency, formatShortDate } = useI18n();
  const { profile, transactions, completePendingTransaction, deleteTransaction } = useFinance();
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  const tx = transactions.find((item) => item.id === transactionId);

  if (!tx) {
    return (
      <View style={[styles.root, { paddingTop: insets.top }]}>
        <View style={styles.headerWrap}>
          <LinearGradient
            colors={[colors.gradientStart, colors.primary]}
            style={styles.banner}
          >
            <TouchableOpacity style={styles.bannerBack} onPress={onBack}>
              <Ionicons name="arrow-back" size={24} color={colors.white} />
            </TouchableOpacity>
            <Text style={styles.bannerTitle}>{t('txDetail_title')}</Text>
            <View style={styles.bannerSpacer} />
          </LinearGradient>
        </View>
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyText}>{t('common_noResults')}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.headerWrap}>
        <LinearGradient
          colors={[colors.gradientStart, colors.primary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.banner, shadow.card]}
        >
          <TouchableOpacity style={styles.bannerBack} onPress={onBack} activeOpacity={0.75}>
            <Ionicons name="arrow-back" size={24} color={colors.white} />
          </TouchableOpacity>
          <Text style={styles.bannerTitle}>{t('txDetail_title')}</Text>
          <View style={styles.bannerSpacer} />
        </LinearGradient>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 20) + 18 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.amountCard, shadow.card]}>
          <View style={styles.iconCircle}>
            <Ionicons name="wallet-outline" size={22} color={colors.primaryDark} />
          </View>
          <View style={styles.vDivider} />
          <Text style={styles.amountText}>
            {tx.type === 'income' ? '+ ' : '- '}
            {formatCurrency(tx.amount, profile.currency, profile.privacyMode)}
          </Text>
        </View>

        <View style={[styles.infoCard, shadow.card]}>
          <View style={styles.iconCircle}>
            <Ionicons
              name={getCategoryIcon(tx.category) as never}
              size={22}
              color={colors.primaryDark}
            />
          </View>
          <View style={styles.infoTextWrap}>
            <Text style={styles.infoLabel}>{t('txDetail_category')}</Text>
            <Text style={styles.infoValue}>{t(getCategoryLabelKey(tx.category))}</Text>
          </View>
        </View>

        <View style={[styles.infoCard, shadow.card]}>
          <View style={styles.iconCircle}>
            <Ionicons name="calendar-outline" size={22} color={colors.primaryDark} />
          </View>
          <View style={styles.infoTextWrap}>
            <Text style={styles.infoLabel}>{t('txDetail_date')}</Text>
            <Text style={styles.infoValue}>{formatShortDate(tx.date)}</Text>
          </View>
        </View>

        <View style={[styles.infoCard, shadow.card]}>
          <View style={styles.iconCircle}>
            <Ionicons
              name={tx.type === 'income' ? 'enter-outline' : 'exit-outline'}
              size={22}
              color={colors.primaryDark}
            />
          </View>
          <View style={styles.infoTextWrap}>
            <Text style={styles.infoLabel}>{t('txDetail_type')}</Text>
            <View style={styles.typeRow}>
              <Text style={styles.infoValue}>
                {tx.type === 'income' ? t('txModal_typeIncome') : t('txModal_typeExpense')}
              </Text>
              {tx.pending && (
                <View style={styles.pendingBadge}>
                  <Text style={styles.pendingBadgeText}>{t('txDetail_pendingStatus')}</Text>
                </View>
              )}
            </View>
          </View>
        </View>

        <View style={[styles.infoCard, shadow.card]}>
          <View style={styles.iconCircle}>
            <Ionicons name="pencil-outline" size={22} color={colors.primaryDark} />
          </View>
          <View style={styles.infoTextWrap}>
            <Text style={styles.infoLabel}>{t('txDetail_description')}</Text>
            <Text style={[styles.infoValue, !tx.note && styles.noDescText]}>
              {tx.note ? tx.note : t('txDetail_noDescription')}
            </Text>
          </View>
        </View>

        <View style={styles.actionsWrap}>
          {tx.pending && (
            <TouchableOpacity
              style={[styles.confirmBtn, shadow.card]}
              activeOpacity={0.85}
              onPress={() => completePendingTransaction(tx.id)}
            >
              <Ionicons name="checkmark-circle-outline" size={20} color={colors.white} />
              <Text style={styles.btnText}>{t('home_confirmNow')}</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.deleteBtn, shadow.card]}
            activeOpacity={0.85}
            onPress={() => setDeleteModalOpen(true)}
          >
            <Ionicons name="trash-outline" size={20} color={colors.white} />
            <Text style={styles.btnText}>{t('txDetail_deleteBtn')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <ConfirmSheetModal
        visible={deleteModalOpen}
        title={t('txDetail_title')}
        message={t('home_txDeleteConfirm', { title: tx.title })}
        onClose={() => setDeleteModalOpen(false)}
        actions={[
          { label: t('confirm_cancelBtn'), variant: 'cancel', onPress: () => {} },
          {
            label: t('common_delete'),
            variant: 'primary',
            onPress: () => {
              deleteTransaction(tx.id);
              onBack();
            },
          },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerWrap: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 14,
  },
  banner: {
    height: 54,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  bannerBack: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTitle: {
    color: colors.white,
    fontSize: 19,
    fontWeight: '700',
  },
  bannerSpacer: {
    width: 38,
  },
  content: {
    paddingHorizontal: 20,
    gap: 14,
  },
  amountCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 20,
    paddingVertical: 20,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  vDivider: {
    width: 1.5,
    height: 36,
    backgroundColor: colors.border,
    marginHorizontal: 16,
  },
  amountText: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 20,
    paddingVertical: 20,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoTextWrap: {
    flex: 1,
    marginLeft: 16,
  },
  infoLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  noDescText: {
    fontStyle: 'italic',
    fontWeight: '500',
    color: colors.textSecondary,
  },
  typeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  pendingBadge: {
    backgroundColor: colors.warningSoft,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
  },
  pendingBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.warning,
  },
  actionsWrap: {
    marginTop: 12,
    alignItems: 'center',
    gap: 10,
  },
  confirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.income,
    paddingHorizontal: 26,
    height: 48,
    borderRadius: 14,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingHorizontal: 26,
    height: 48,
    borderRadius: 14,
  },
  btnText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 15,
    color: colors.textSecondary,
  },
});
