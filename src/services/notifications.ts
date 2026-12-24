import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { CurrencyCode, LanguageCode } from '../i18n';
import { translate } from '../i18n';
import type { Debt } from '../types/finance';
import { buildDebtNotificationContent, buildDebtNotificationPlan } from '../utils/debtNotifications';

export const DEBT_REMINDERS_CHANNEL_ID = 'debt-reminders';
export const DEBT_REMINDER_SCOPE = 'debt_reminder';

export type NotificationPermissionState = 'granted' | 'denied' | 'undetermined';

export type SyncDebtNotificationsResult = {
  scheduled: number;
  permission: NotificationPermissionState | 'unsupported' | 'disabled' | 'superseded';
};

let syncQueue: Promise<void> = Promise.resolve();
let latestSyncSeq = 0;

function isNativeNotificationsSupported(): boolean {
  return Platform.OS === 'ios' || Platform.OS === 'android';
}

if (isNativeNotificationsSupported()) {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  } catch {
    // Ignore unsupported runtime handler setup errors
  }
}

function enqueueSerial<T>(task: () => Promise<T>): Promise<T> {
  const result = syncQueue.then(task, task);
  syncQueue = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

function mapPermissionStatus(
  settings: Notifications.NotificationPermissionsStatus
): NotificationPermissionState {
  if (Platform.OS === 'ios' && settings.ios) {
    const iosStatus = settings.ios.status;
    if (
      iosStatus === Notifications.IosAuthorizationStatus.AUTHORIZED ||
      iosStatus === Notifications.IosAuthorizationStatus.PROVISIONAL ||
      iosStatus === Notifications.IosAuthorizationStatus.EPHEMERAL
    ) {
      return 'granted';
    }
    if (iosStatus === Notifications.IosAuthorizationStatus.NOT_DETERMINED) {
      return 'undetermined';
    }
    return 'denied';
  }

  if (settings.granted) {
    return 'granted';
  }
  if (settings.status === Notifications.PermissionStatus.UNDETERMINED) {
    return 'undetermined';
  }
  return 'denied';
}

async function cancelScopedDebtNotificationsInternal(): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const item of scheduled) {
    const data = item.content.data as Record<string, unknown> | undefined;
    if (data?.scope === DEBT_REMINDER_SCOPE) {
      await Notifications.cancelScheduledNotificationAsync(item.identifier);
    }
  }
}

export async function ensureDebtNotificationChannelAsync(lang: LanguageCode): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(DEBT_REMINDERS_CHANNEL_ID, {
      name: translate(lang, 'notif_channelName'),
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#6D28D9',
    });
  } catch {
    // Ignore Android channel creation failures gracefully
  }
}

export async function getNotificationPermissionStateAsync(): Promise<NotificationPermissionState> {
  if (!isNativeNotificationsSupported()) return 'denied';
  try {
    const settings = await Notifications.getPermissionsAsync();
    return mapPermissionStatus(settings);
  } catch {
    return 'denied';
  }
}

export async function ensureNotificationPermissionsAsync(
  requestIfNeeded: boolean,
  lang: LanguageCode
): Promise<NotificationPermissionState> {
  if (!isNativeNotificationsSupported()) return 'denied';
  try {
    // Android 13+ requires at least one notification channel before prompting for permission.
    if (Platform.OS === 'android') {
      await ensureDebtNotificationChannelAsync(lang);
    }

    const current = await getNotificationPermissionStateAsync();
    if (current === 'granted' || !requestIfNeeded) {
      return current;
    }

    const requested = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: false,
        allowSound: true,
      },
    });
    return mapPermissionStatus(requested) === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

export async function cancelAllDebtNotificationsAsync(): Promise<void> {
  const seq = ++latestSyncSeq;
  if (!isNativeNotificationsSupported()) return;

  await enqueueSerial(async () => {
    if (seq !== latestSyncSeq) return;
    try {
      await cancelScopedDebtNotificationsInternal();
    } catch {
      // Never throw during notification cleanup
    }
  });
}

export async function syncDebtNotificationsAsync(params: {
  enabled: boolean;
  debts: Debt[];
  currency: CurrencyCode;
  lang: LanguageCode;
  privacyMode?: boolean;
  requestPermission?: boolean;
}): Promise<SyncDebtNotificationsResult> {
  const seq = ++latestSyncSeq;
  if (!isNativeNotificationsSupported()) {
    return { scheduled: 0, permission: 'unsupported' };
  }

  return enqueueSerial(async () => {
    if (seq !== latestSyncSeq) {
      return { scheduled: 0, permission: 'superseded' };
    }

    try {
      if (!params.enabled) {
        await cancelScopedDebtNotificationsInternal();
        return { scheduled: 0, permission: 'disabled' };
      }

      const plan = buildDebtNotificationPlan(params.debts);
      if (plan.length === 0) {
        await cancelScopedDebtNotificationsInternal();
        return { scheduled: 0, permission: 'granted' };
      }

      const permission = await ensureNotificationPermissionsAsync(
        Boolean(params.requestPermission),
        params.lang
      );
      if (seq !== latestSyncSeq) {
        return { scheduled: 0, permission: 'superseded' };
      }
      if (permission !== 'granted') {
        await cancelScopedDebtNotificationsInternal();
        return { scheduled: 0, permission };
      }

      await cancelScopedDebtNotificationsInternal();
      if (seq !== latestSyncSeq) {
        return { scheduled: 0, permission: 'superseded' };
      }

      let scheduled = 0;
      for (const item of plan) {
        if (seq !== latestSyncSeq) break;
        const { title, body } = buildDebtNotificationContent(
          item,
          params.currency,
          params.lang,
          Boolean(params.privacyMode)
        );
        await Notifications.scheduleNotificationAsync({
          content: {
            title,
            body,
            sound: 'default',
            color: '#6D28D9',
            data: {
              scope: DEBT_REMINDER_SCOPE,
              debtId: item.debtId,
              kind: item.kind,
              installmentNumber: item.installmentNumber,
            },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: item.fireDate,
            ...(Platform.OS === 'android' ? { channelId: DEBT_REMINDERS_CHANNEL_ID } : {}),
          },
        });
        scheduled += 1;
      }

      return { scheduled, permission: 'granted' };
    } catch {
      return { scheduled: 0, permission: 'denied' };
    }
  });
}

export function subscribeToDebtNotificationTaps(onOpenDebts: () => void): () => void {
  if (!isNativeNotificationsSupported()) {
    return () => {};
  }

  let active = true;

  const handleResponse = (response: Notifications.NotificationResponse | null | undefined) => {
    if (!active || !response) return;
    const data = response.notification?.request?.content?.data as Record<string, unknown> | undefined;
    if (data?.scope === DEBT_REMINDER_SCOPE) {
      onOpenDebts();
      try {
        Notifications.clearLastNotificationResponse();
      } catch {
        // Ignore clear errors gracefully
      }
    }
  };

  try {
    handleResponse(Notifications.getLastNotificationResponse());
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      handleResponse(response);
    });
    return () => {
      active = false;
      try {
        sub.remove();
      } catch {
        // Ignore cleanup errors gracefully
      }
    };
  } catch {
    return () => {
      active = false;
    };
  }
}
