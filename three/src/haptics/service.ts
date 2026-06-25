import * as Haptics from "expo-haptics";
import type { AppSettings } from "@/domain/types";

export type HapticEvent = "ideaAdded" | "choiceLocked" | "twistRevealed" | "completed";

export async function playHaptic(event: HapticEvent, settings: AppSettings): Promise<void> {
  if (!settings.hapticsEnabled || settings.reducedMotion) return;

  try {
    if (event === "ideaAdded") {
      await Haptics.selectionAsync();
    } else if (event === "choiceLocked") {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } else if (event === "twistRevealed") {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid);
    } else {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  } catch {
    // Unsupported platforms should stay silent.
  }
}
