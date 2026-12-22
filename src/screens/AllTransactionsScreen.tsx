import React, { useMemo, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarModal } from '../components/CalendarModal';
import { useFinance } from '../context/FinanceContext';
import { useI18n } from '../i18n';
import { colors, shadow } from '../theme/colors';
import type { TransactionType } from '../types/finance';
import { getCategoryIcon, isSameDay } from '../utils/finance';

interface Props {
  onBack: () => void;
  onSelectTransaction: (transactionId: string) => void;
}

export const AllTransactionsScreen: React.FC<Props> = ({
  onBack,
  onSelectTransaction,
}) => {
  const insets = useSafeAreaInsets();
  const { t, formatCurrency, formatShortDate } = useI18n();
  const { profile, transactions } = useFinance();

  const [filterType, setFilterType] = useState<'all' | TransactionType>('all');
  const [dateFilter, setDateFilter] = useState<Date | null>(null);
  const [calendarVisible, setCalendarVisible] = useState(false);

  const filtered = useMemo(() => {
    return [...transactions]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .filter((tx) => {
        if (filterType !== 'all' && tx.type !== filterType) return false;
        if (dateFilter && !isSameDay(new Date(tx.date), dateFilter)) return false;
        return true;
      });
  }, [transactions, filterType, dateFilter]);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.headerWrap}>
        <LinearGradient
          colors={[colors.gradientStart, colors.primary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.banner, shadow.card]}
        >
          <Text style={styles.bannerTitle}>{t('allTx_title')}</Text>
        </LinearGradient>
      </View>

      <View style={styles.controlRow}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={22} color={colors.primaryDark} />
        </TouchableOpacity>

        <View style={styles.pillsRow}>
          {(
            [
              { id: 'all', label: t('common_all') },
              { id: 'income', label: t('txModal_typeIncome') },
              { id: 'expense', label: t('txModal_typeExpense') },
            ] as const
          ).map((item) => {
            const active = filterType === item.id;
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.filterPill, active && styles.filterPillActive]}
                activeOpacity={0.75}
                onPress={() => setFilterType(item.id)}
              >
                <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity
          style={styles.calendarBtn}
          onPress={() => setCalendarVisible(true)}
          activeOpacity={0.75}
        >
          <Ionicons name="calendar-outline" size={20} color={colors.primaryDark} />
          <Text style={styles.calendarLabel} numberOfLines={1}>
            {t('allTx_selectDate')}
          </Text>
        </TouchableOpacity>
      </View>

      {dateFilter && (
        <View style={styles.activeDateRow}>
          <TouchableOpacity
            style={styles.activeDateChip}
            onPress={() => setDateFilter(null)}
            activeOpacity={0.75}
          >
            <Ionicons name="calendar" size={14} color={colors.primaryDark} />
            <Text style={styles.activeDateText}>{formatShortDate(dateFilter)}</Text>
            <Ionicons name="close-circle" size={16} color={colors.primaryDark} />
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: Math.max(insets.bottom, 20) + 12 },
        ]}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.rowCard, shadow.card]}
            activeOpacity={0.78}
            onPress={() => onSelectTransaction(item.id)}
          >
            <View style={styles.iconCircle}>
              <Ionicons
                name={getCategoryIcon(item.category) as never}
                size={21}
                color={colors.primaryDark}
              />
            </View>

            <View style={styles.meta}>
              <Text style={styles.rowTitle} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={styles.rowDate}>{formatShortDate(item.date)}</Text>
            </View>

            <Text
              style={[
                styles.rowAmount,
                { color: item.type === 'income' ? colors.income : colors.expense },
              ]}
            >
              {item.type === 'income' ? '+' : '-'}
              {formatCurrency(item.amount, profile.currency, profile.privacyMode)}
            </Text>
            <Ionicons name="chevron-forward" size={18} color={colors.primaryDark} />
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyText}>{t('common_noResults')}</Text>
          </View>
        }
      />

      <CalendarModal
        visible={calendarVisible}
        title={t('datePicker_title')}
        selectedDate={dateFilter}
        onSelectDate={setDateFilter}
        onClearDate={() => setDateFilter(null)}
        onClose={() => setCalendarVisible(false)}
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
    paddingBottom: 12,
  },
  banner: {
    height: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTitle: {
    color: colors.white,
    fontSize: 19,
    fontWeight: '700',
  },
  controlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    marginBottom: 12,
    gap: 8,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillsRow: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
  },
  filterPill: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  filterPillTextActive: {
    color: colors.white,
  },
  calendarBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  calendarLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: 2,
  },
  activeDateRow: {
    paddingHorizontal: 18,
    marginBottom: 10,
    flexDirection: 'row',
  },
  activeDateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.lavenderSoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  activeDateText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  listContent: {
    paddingHorizontal: 18,
    gap: 12,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 20,
    paddingVertical: 15,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  meta: {
    flex: 1,
    paddingRight: 8,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  rowDate: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  rowAmount: {
    fontSize: 15,
    fontWeight: '700',
    marginRight: 8,
  },
  emptyWrap: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
});
