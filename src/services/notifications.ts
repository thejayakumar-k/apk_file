import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { storageGet, storageSet } from '../utils/storage';

const NOTIFICATION_PREF_KEY = 'oorunii_notifications_enabled';
const PUSH_TOKEN_KEY = 'oorunii_push_token';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export function getNotificationPreference(): boolean {
  const value = storageGet(NOTIFICATION_PREF_KEY);
  return value === 'true';
}

export function setNotificationPreference(enabled: boolean): void {
  storageSet(NOTIFICATION_PREF_KEY, JSON.stringify(enabled));
}

export function getStoredPushToken(): string | null {
  const value = storageGet(PUSH_TOKEN_KEY);
  return value ? JSON.parse(value) : null;
}

function storePushToken(token: string): void {
  storageSet(PUSH_TOKEN_KEY, JSON.stringify(token));
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!Device.isDevice) {
    return false;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return false;
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'General',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#3b82f6',
    });

    await Notifications.setNotificationChannelAsync('orders', {
      name: 'Order Updates',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#2ecc71',
    });

    await Notifications.setNotificationChannelAsync('payments', {
      name: 'Payment Updates',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#3b82f6',
    });
  }

  return true;
}

export async function registerForPushNotifications(): Promise<string | null> {
  if (!Device.isDevice) {
    return null;
  }

  const hasPermission = await requestNotificationPermission();
  if (!hasPermission) return null;

  try {
    const tokenData = await Notifications.getExpoPushTokenAsync();
    const token = tokenData.data;
    storePushToken(token);
    return token;
  } catch {
    return null;
  }
}

export async function enableNotifications(): Promise<string | null> {
  setNotificationPreference(true);
  const token = await registerForPushNotifications();
  return token;
}

export function disableNotifications(): void {
  setNotificationPreference(false);
}

let notificationSubscription: Notifications.Subscription | null = null;
let responseSubscription: Notifications.Subscription | null = null;

export function addNotificationListener(
  onReceive: (notification: Notifications.Notification) => void
): void {
  removeNotificationListener();
  notificationSubscription = Notifications.addNotificationReceivedListener(onReceive);
}

export function addNotificationResponseListener(
  onResponse: (response: Notifications.NotificationResponse) => void
): void {
  removeNotificationResponseListener();
  responseSubscription = Notifications.addNotificationResponseReceivedListener(onResponse);
}

export function removeNotificationListener(): void {
  if (notificationSubscription) {
    notificationSubscription.remove();
    notificationSubscription = null;
  }
}

export function removeNotificationResponseListener(): void {
  if (responseSubscription) {
    responseSubscription.remove();
    responseSubscription = null;
  }
}
