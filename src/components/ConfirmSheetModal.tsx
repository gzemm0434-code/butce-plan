import React from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { colors } from '../theme/colors';

export interface ConfirmAction {
  label: string;
  onPress: () => void;
  variant?: 'cancel' | 'primary' | 'destructive';
}

interface Props {
  visible: boolean;
  title: string;
  message: string;
  actions: ConfirmAction[];
  onClose: () => void;
}

export const ConfirmSheetModal: React.FC<Props> = ({
  visible,
  title,
  message,
  actions,
  onClose,
}) => {
  const isTwoButtons = actions.length === 2;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.card}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          <View style={isTwoButtons ? styles.rowActions : styles.stackActions}>
            {actions.map((action, idx) => {
              const variant = action.variant ?? (idx === 0 && isTwoButtons ? 'cancel' : 'primary');
              const isCancel = variant === 'cancel';
              const isDestructive = variant === 'destructive';

              return (
                <TouchableOpacity
                  key={`${action.label}_${idx}`}
                  style={[
                    styles.btn,
                    isTwoButtons && styles.btnHalf,
                    isCancel && styles.btnCancel,
                    !isCancel && !isDestructive && styles.btnPrimary,
                    isDestructive && styles.btnDestructive,
                  ]}
                  activeOpacity={0.82}
                  onPress={() => {
                    onClose();
                    action.onPress();
                  }}
                >
                  <Text
                    style={[
                      styles.btnText,
                      isCancel && styles.btnTextCancel,
                      !isCancel && styles.btnTextSolid,
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {action.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(24, 18, 43, 0.42)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#F3EFFA',
    borderRadius: 28,
    paddingHorizontal: 24,
    paddingVertical: 28,
    borderWidth: 1,
    borderColor: '#E5DCF4',
    alignItems: 'center',
    shadowColor: '#2E1A59',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.primaryDark,
    textAlign: 'center',
    marginBottom: 10,
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    fontStyle: 'italic',
    color: '#766E8C',
    textAlign: 'center',
    marginBottom: 24,
  },
  rowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    width: '100%',
  },
  stackActions: {
    width: '100%',
    gap: 10,
  },
  btn: {
    height: 44,
    borderRadius: 22,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnHalf: {
    flex: 1,
  },
  btnCancel: {
    backgroundColor: '#E3DCEB',
  },
  btnPrimary: {
    backgroundColor: colors.primary,
  },
  btnDestructive: {
    backgroundColor: colors.primaryDark,
  },
  btnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  btnTextCancel: {
    color: colors.primaryDark,
    fontStyle: 'italic',
  },
  btnTextSolid: {
    color: colors.white,
  },
});
