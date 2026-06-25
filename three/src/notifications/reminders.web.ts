import type { AppSettings } from "@/domain/types";

export async function requestReminderPermission(): Promise<boolean> {
  return false;
}

export async function cancelReminder(): Promise<void> {
  return;
}

export async function scheduleDailyReminder(_settings: AppSettings): Promise<boolean> {
  return false;
}
