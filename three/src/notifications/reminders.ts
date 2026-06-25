import * as Notifications from "expo-notifications";
import type { AppSettings } from "@/domain/types";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true
  })
});

export async function requestReminderPermission(): Promise<boolean> {
  const existing = await Notifications.getPermissionsAsync();
  if (existing.granted) return true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

export async function cancelReminder(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

export async function scheduleDailyReminder(settings: AppSettings): Promise<boolean> {
  const granted = await requestReminderPermission();
  if (!granted) return false;

  await cancelReminder();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "THREE",
      body: "Today's three ideas are ready."
    },
    trigger: {
      hour: settings.reminderHour,
      minute: settings.reminderMinute,
      repeats: true
    } as Notifications.NotificationTriggerInput
  });

  return true;
}
