import { afterEach, describe, expect, it, vi } from "vitest";
import { defaultSettings } from "@/state/initialState";

const notifications = vi.hoisted(() => ({
  setNotificationHandler: vi.fn(),
  getPermissionsAsync: vi.fn(),
  requestPermissionsAsync: vi.fn(),
  cancelAllScheduledNotificationsAsync: vi.fn(),
  scheduleNotificationAsync: vi.fn(),
  getExpoPushTokenAsync: vi.fn()
}));

vi.mock("expo-notifications", () => notifications);

afterEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
});

describe("local reminders", () => {
  it("keeps web reminders as explicit no-ops", async () => {
    const { requestReminderPermission, scheduleDailyReminder, cancelReminder } = await import(
      "../src/notifications/reminders.web"
    );

    await expect(requestReminderPermission()).resolves.toBe(false);
    await expect(scheduleDailyReminder(defaultSettings)).resolves.toBe(false);
    await expect(cancelReminder()).resolves.toBeUndefined();
    expect(notifications.getPermissionsAsync).not.toHaveBeenCalled();
    expect(notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
    expect(notifications.cancelAllScheduledNotificationsAsync).not.toHaveBeenCalled();
  });

  it("uses existing notification permission without asking again", async () => {
    notifications.getPermissionsAsync.mockResolvedValueOnce({ granted: true });

    const { requestReminderPermission } = await import("@/notifications/reminders");
    const granted = await requestReminderPermission();

    expect(granted).toBe(true);
    expect(notifications.getPermissionsAsync).toHaveBeenCalledOnce();
    expect(notifications.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it("returns false and does not schedule when notification permission is denied", async () => {
    notifications.getPermissionsAsync.mockResolvedValueOnce({ granted: false });
    notifications.requestPermissionsAsync.mockResolvedValueOnce({ granted: false });

    const { scheduleDailyReminder } = await import("@/notifications/reminders");
    const scheduled = await scheduleDailyReminder(defaultSettings);

    expect(scheduled).toBe(false);
    expect(notifications.cancelAllScheduledNotificationsAsync).not.toHaveBeenCalled();
    expect(notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
    expect(notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
  });

  it("cancels stale reminders before scheduling one repeating local reminder", async () => {
    notifications.getPermissionsAsync.mockResolvedValueOnce({ granted: false });
    notifications.requestPermissionsAsync.mockResolvedValueOnce({ granted: true });
    notifications.cancelAllScheduledNotificationsAsync.mockResolvedValueOnce(undefined);
    notifications.scheduleNotificationAsync.mockResolvedValueOnce("notification-id");

    const { scheduleDailyReminder } = await import("@/notifications/reminders");
    const scheduled = await scheduleDailyReminder({
      ...defaultSettings,
      reminderHour: 8,
      reminderMinute: 45
    });

    expect(scheduled).toBe(true);
    expect(notifications.cancelAllScheduledNotificationsAsync).toHaveBeenCalledOnce();
    expect(notifications.scheduleNotificationAsync).toHaveBeenCalledWith({
      content: {
        title: "THREE",
        body: "Today's three ideas are ready."
      },
      trigger: {
        hour: 8,
        minute: 45,
        repeats: true
      }
    });
    expect(notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
  });

  it("cancels local reminders without touching push tokens", async () => {
    notifications.cancelAllScheduledNotificationsAsync.mockResolvedValueOnce(undefined);

    const { cancelReminder } = await import("@/notifications/reminders");
    await cancelReminder();

    expect(notifications.cancelAllScheduledNotificationsAsync).toHaveBeenCalledOnce();
    expect(notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
  });
});
