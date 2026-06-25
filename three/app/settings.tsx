import { Alert, Share, StyleSheet, Switch, Text, View } from "react-native";
import { useEffect, useRef, useState } from "react";
import Constants from "expo-constants";
import { router } from "expo-router";
import { clearAnalyticsQueue, trackAnalytics } from "@/analytics/client";
import { useAnalytics } from "@/analytics/useAnalytics";
import { IconButton } from "@/components/IconButton";
import { PrimaryButton } from "@/components/PrimaryButton";
import { ScreenScaffold } from "@/components/ScreenScaffold";
import { buildFeedbackPrompt } from "@/feedback/prompt";
import { cancelReminder, scheduleDailyReminder } from "@/notifications/reminders";
import { buildExportDocument, clearEnvelope } from "@/storage/repository";
import { useAppState } from "@/state/AppProvider";
import { colors, radius, space, typography } from "@/theme/tokens";

export default function SettingsScreen() {
  const { envelope, dispatch } = useAppState();
  const track = useAnalytics();
  const [busy, setBusy] = useState(false);
  const screenTracked = useRef(false);
  const settings = envelope.settings;

  useEffect(() => {
    if (!screenTracked.current) {
      screenTracked.current = true;
      track("screen_view", { screen: "settings" });
    }
  }, [track]);

  async function toggleReminder(enabled: boolean) {
    if (!enabled) {
      dispatch({ type: "UPDATE_SETTINGS", settings: { reminderEnabled: false, reminderPermissionAsked: true } });
      track("settings_changed", { setting: "reminder", enabled: false });
      await cancelReminder().catch(() => undefined);
      return;
    }

    setBusy(true);
    const nextSettings = { ...settings, reminderEnabled: true, reminderPermissionAsked: true };
    const granted = await scheduleDailyReminder(nextSettings).catch(() => false);
    dispatch({
      type: "UPDATE_SETTINGS",
      settings: { reminderEnabled: granted, reminderPermissionAsked: true }
    });
    track("settings_changed", { setting: "reminder", enabled: granted });
    track("reminder_permission_result", { permissionGranted: granted });
    setBusy(false);
    if (!granted) {
      Alert.alert("Reminder unavailable", "You can keep playing without reminders. Settings will stay usable.");
    }
  }

  async function adjustReminder(deltaMinutes: number) {
    const total = settings.reminderHour * 60 + settings.reminderMinute + deltaMinutes + 24 * 60;
    const wrapped = total % (24 * 60);
    const reminderHour = Math.floor(wrapped / 60);
    const reminderMinute = wrapped % 60;
    const nextSettings = { ...settings, reminderHour, reminderMinute };
    dispatch({ type: "UPDATE_SETTINGS", settings: { reminderHour, reminderMinute } });
    track("settings_changed", { setting: "reminder", enabled: settings.reminderEnabled });
    if (settings.reminderEnabled) {
      await scheduleDailyReminder(nextSettings).catch(() => undefined);
    }
  }

  async function exportData() {
    Alert.alert(
      "Export local data",
      "The export contains your written answers. Share it only somewhere you trust.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Export",
          onPress: () => {
            track("data_export_started", { source: "settings" });
            void Share.share({
              title: "THREE data export",
              message: buildExportDocument(envelope)
            });
          }
        }
      ]
    );
  }

  function shareFeedback() {
    track("feedback_started", { source: "settings" });
    void Share.share({
      title: "THREE beta feedback",
      message: buildFeedbackPrompt()
    });
  }

  function deleteData() {
    Alert.alert(
      "Delete local data?",
      "This removes your saved ideas, streak, settings, and drafts from this device.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            const snapshot = envelope;
            void Promise.race([
              trackAnalytics(snapshot, "local_data_deleted", {
                source: "settings",
                currentStreak: snapshot.progress.currentStreak,
                totalCanonicalCompletions: snapshot.progress.totalCanonicalCompletions,
                responseCount: snapshot.responses.length,
                hasActiveDraft: Boolean(snapshot.activeDraftId)
              }),
              wait(1200)
            ]).finally(() => {
              void clearAnalyticsQueue();
            });
            dispatch({ type: "RESET_ALL_DATA", now: new Date().toISOString() });
            void clearEnvelope();
            router.replace("/");
          }
        }
      ]
    );
  }

  return (
    <ScreenScaffold
      title="Settings"
      eyebrow="Local controls"
      right={<IconButton name="home-outline" label="Today" onPress={() => router.replace("/")} />}
    >
      <View style={styles.panel}>
        <SettingRow
          label="Daily reminder"
          helper="Local notification only."
          value={settings.reminderEnabled}
          onValueChange={(value) => void toggleReminder(value)}
          disabled={busy}
        />
        <View style={styles.timeRow}>
          <PrimaryButton label="-15" variant="secondary" onPress={() => void adjustReminder(-15)} />
          <Text style={styles.timeText}>{formatTime(settings.reminderHour, settings.reminderMinute)}</Text>
          <PrimaryButton label="+15" variant="secondary" onPress={() => void adjustReminder(15)} />
        </View>
      </View>

      <View style={styles.panel}>
        <SettingRow
          label="Haptics"
          helper="Optional tactile feedback."
          value={settings.hapticsEnabled}
          onValueChange={(value) => {
            dispatch({ type: "UPDATE_SETTINGS", settings: { hapticsEnabled: value } });
            track("settings_changed", { setting: "haptics", enabled: value });
          }}
        />
        <SettingRow
          label="Reduced motion"
          helper="Uses simpler state changes."
          value={settings.reducedMotion}
          onValueChange={(value) => {
            dispatch({ type: "UPDATE_SETTINGS", settings: { reducedMotion: value } });
            track("settings_changed", { setting: "reduced_motion", enabled: value });
          }}
        />
      </View>

      <View style={styles.panel}>
        <Text style={styles.label}>PRIVACY</Text>
        <Text style={styles.body}>Your written answers stay on this device unless you export them. Anonymous usage analytics help improve the game and never include idea or final idea text.</Text>
        <SettingRow
          label="Usage analytics"
          helper="Challenge flow events, no written answers."
          value={settings.analyticsEnabled}
          onValueChange={(value) => {
            dispatch({ type: "UPDATE_SETTINGS", settings: { analyticsEnabled: value } });
            if (value) {
              void trackAnalytics(
                { ...envelope, settings: { ...envelope.settings, analyticsEnabled: true } },
                "settings_changed",
                { setting: "analytics", enabled: true }
              );
            } else {
              void clearAnalyticsQueue();
            }
          }}
        />
        <PrimaryButton label="Export data" variant="secondary" icon="share-outline" onPress={() => void exportData()} />
        <PrimaryButton label="Privacy details" variant="secondary" icon="lock-closed-outline" onPress={() => router.push("/privacy")} />
        <PrimaryButton label="Support" variant="secondary" icon="help-circle-outline" onPress={() => router.push("/support")} />
        <PrimaryButton label="Delete local data" variant="danger" icon="trash-outline" onPress={deleteData} />
      </View>

      <View style={styles.panel}>
        <Text style={styles.label}>BETA FEEDBACK</Text>
        <Text style={styles.body}>Share a short note about what felt clear, stuck, useful, or worth repeating. The prompt does not include your local answers.</Text>
        <PrimaryButton label="Share feedback" variant="secondary" icon="chatbubble-ellipses-outline" onPress={shareFeedback} />
      </View>

      {__DEV__ ? (
        <View style={styles.panel}>
          <SettingRow
            label="Developer mode"
            helper="Browse all 42 challenges and reset local data."
            value={settings.developerMode}
            onValueChange={(value) => {
              dispatch({ type: "UPDATE_SETTINGS", settings: { developerMode: value } });
              track("settings_changed", { setting: "developer_mode", enabled: value });
            }}
          />
        </View>
      ) : null}

      <View style={styles.version}>
        <Text style={styles.versionText}>THREE {Constants.expoConfig?.version ?? "0.1.0"}</Text>
      </View>
    </ScreenScaffold>
  );
}

function SettingRow({
  label,
  helper,
  value,
  disabled,
  onValueChange
}: {
  label: string;
  helper: string;
  value: boolean;
  disabled?: boolean;
  onValueChange: (value: boolean) => void;
}) {
  return (
    <View style={styles.settingRow}>
      <View style={styles.settingText}>
        <Text style={styles.settingLabel}>{label}</Text>
        <Text style={styles.settingHelper}>{helper}</Text>
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        disabled={disabled}
        onValueChange={onValueChange}
        trackColor={{ false: colors.border, true: colors.accentSoft }}
        thumbColor={value ? colors.accent : colors.surface}
      />
    </View>
  );
}

function formatTime(hour: number, minute: number): string {
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(date);
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderColor: colors.border,
    borderWidth: 1,
    padding: space[5],
    gap: space[4]
  },
  settingRow: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space[3]
  },
  settingText: {
    flex: 1,
    gap: space[1]
  },
  settingLabel: {
    color: colors.ink,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal,
    fontWeight: "800"
  },
  settingHelper: {
    color: colors.inkMuted,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space[3]
  },
  timeText: {
    color: colors.ink,
    fontSize: typography.size.lg,
    lineHeight: typography.size.lg * typography.lineHeight.normal,
    fontWeight: "800"
  },
  label: {
    color: colors.inkMuted,
    fontSize: typography.size.xs,
    lineHeight: typography.size.xs * typography.lineHeight.normal,
    fontWeight: "800",
    letterSpacing: 0
  },
  body: {
    color: colors.ink,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal
  },
  version: {
    alignItems: "center",
    padding: space[4]
  },
  versionText: {
    color: colors.inkMuted,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: "700"
  }
});
