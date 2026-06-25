import { useEffect, useRef } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useAnalytics } from "@/analytics/useAnalytics";
import { IconButton } from "@/components/IconButton";
import { PrimaryButton } from "@/components/PrimaryButton";
import { ScreenScaffold } from "@/components/ScreenScaffold";
import { colors, radius, space, typography } from "@/theme/tokens";

export default function PrivacyScreen() {
  const track = useAnalytics();
  const screenTracked = useRef(false);

  useEffect(() => {
    if (!screenTracked.current) {
      screenTracked.current = true;
      track("screen_view", { screen: "privacy" });
    }
  }, [track]);

  return (
    <ScreenScaffold
      title="Privacy"
      eyebrow="Local-first"
      right={<IconButton name="settings-outline" label="Settings" onPress={() => router.push("/settings")} />}
    >
      <View style={styles.panel}>
        <Text style={styles.heading}>Your answers stay on this device.</Text>
        <Text style={styles.body}>
          THREE stores your ideas, final ideas, streak, settings, and drafts locally. Written answers are not sent to
          analytics, a server, or another person unless you choose Settings and export them through the share sheet.
        </Text>
        <Text style={styles.meta}>Effective June 24, 2026. Published by Harsh Kumar.</Text>
      </View>

      <View style={styles.panel}>
        <Text style={styles.label}>ANALYTICS</Text>
        <Text style={styles.body}>
          If a beta build is configured with analytics and Usage analytics is on, THREE may send app-open, screen,
          challenge-stage, draft/background, nudge, completion, reminder permission, settings toggle, feedback, export,
          and local deletion events. Those events use a random install ID and never include written idea text or final idea text.
        </Text>
      </View>

      <View style={styles.panel}>
        <Text style={styles.label}>NOT IN VERSION 1</Text>
        <Text style={styles.body}>
          THREE has no account system, ads, social feed, cloud sync, public posts, payment flow, or AI chat. Local
          reminders are scheduled on the device and are optional.
        </Text>
      </View>

      <View style={styles.panel}>
        <Text style={styles.label}>YOUR CONTROLS</Text>
        <Text style={styles.body}>
          Settings lets you turn Usage analytics off, export local data, delete local data from this device, and change
          reminder preferences.
        </Text>
        <PrimaryButton label="Open Settings" variant="secondary" icon="settings-outline" onPress={() => router.push("/settings")} />
      </View>

      <View style={styles.panel}>
        <Text style={styles.label}>CONTACT</Text>
        <Text style={styles.body}>
          For support, use the public support page linked from the app store listing. Internal testers can also use
          Settings and Share feedback.
        </Text>
        <PrimaryButton label="Open Support" variant="secondary" icon="help-circle-outline" onPress={() => router.push("/support")} />
      </View>
    </ScreenScaffold>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderColor: colors.border,
    borderWidth: 1,
    padding: space[5],
    gap: space[3]
  },
  heading: {
    color: colors.ink,
    fontSize: typography.size.lg,
    lineHeight: typography.size.lg * typography.lineHeight.tight,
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
  meta: {
    color: colors.inkMuted,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: "700"
  }
});
