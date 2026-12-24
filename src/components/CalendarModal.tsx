import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useI18n } from '../i18n';
import { colors } from '../theme/colors';
import { daysInMonth, isSameDay } from '../utils/finance';

interface Props {
  visible: boolean;
  title: string;
  selectedDate: Date | null;
  onSelectDate: (date: Date) => void;
  onClearDate?: () => void;
  onClose: () => void;
}

export const CalendarModal: React.FC<Props> = ({
  visible,
  title,
  selectedDate,
  onSelectDate,
  onClearDate,
  onClose,
}) => {
  const { t, formatMonthYear } = useI18n();
  const initial = selectedDate ?? new Date();
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());

  useEffect(() => {
    if (visible) {
      const target = selectedDate ?? new Date();
      setViewYear(target.getFullYear());
      setViewMonth(target.getMonth());
    }
  }, [visible, selectedDate]);

  const today = useMemo(() => new Date(), []);

  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const mondayOffset = (firstDay + 6) % 7; // Mon=0..Sun=6
    const count = daysInMonth(viewYear, viewMonth);
    const list: (number | null)[] = [];
    for (let i = 0; i < mondayOffset; i++) list.push(null);
    for (let d = 1; d <= count; d++) list.push(d);
    while (list.length % 7 !== 0) list.push(null);
    return list;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.dialog}>
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Ionicons name="close" size={20} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          <View style={styles.monthRow}>
            <TouchableOpacity style={styles.navBtn} onPress={goPrevMonth}>
              <Ionicons name="chevron-back" size={18} color={colors.primaryDark} />
            </TouchableOpacity>
            <Text style={styles.monthLabel}>{formatMonthYear(viewYear, viewMonth)}</Text>
            <TouchableOpacity style={styles.navBtn} onPress={goNextMonth}>
              <Ionicons name="chevron-forward" size={18} color={colors.primaryDark} />
            </TouchableOpacity>
          </View>

          <View style={styles.grid}>
            {cells.map((day, idx) => {
              if (day === null) {
                return <View key={`empty-${idx}`} style={styles.dayCell} />;
              }
              const cellDate = new Date(viewYear, viewMonth, day, 12, 0, 0, 0);
              const isSelected = selectedDate ? isSameDay(cellDate, selectedDate) : false;
              const isToday = isSameDay(cellDate, today);

              return (
                <TouchableOpacity
                  key={`d-${day}`}
                  style={styles.dayCell}
                  activeOpacity={0.7}
                  onPress={() => {
                    onSelectDate(cellDate);
                    onClose();
                  }}
                >
                  <View
                    style={[
                      styles.dayBubble,
                      isToday && !isSelected && styles.todayBubble,
                      isSelected && styles.selectedBubble,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        isToday && !isSelected && styles.todayText,
                        isSelected && styles.selectedText,
                      ]}
                    >
                      {day}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.footerRow}>
            {onClearDate && (
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => {
                  onClearDate();
                  onClose();
                }}
              >
                <Text style={styles.secondaryText}>{t('datePicker_clear')}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.todayBtn}
              onPress={() => {
                onSelectDate(new Date());
                onClose();
              }}
            >
              <Text style={styles.todayBtnText}>{t('datePicker_today')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  dialog: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 14,
  },
  dayCell: {
    width: '14.285%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayBubble: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayBubble: {
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  selectedBubble: {
    backgroundColor: colors.primary,
  },
  dayText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  todayText: {
    color: colors.primaryDark,
    fontWeight: '800',
  },
  selectedText: {
    color: colors.white,
    fontWeight: '800',
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'flex-end',
  },
  secondaryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: colors.lavenderSoft,
  },
  secondaryText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  todayBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: colors.primary,
  },
  todayBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.white,
  },
});
