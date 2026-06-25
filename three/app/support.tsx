import { useEffect, useRef } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useAnalytics } from "@/analytics/useAnalytics";
import { IconButton } from "@/components/IconButton";
import { PrimaryButton } from "@/components/PrimaryButton";
import { ScreenScaffold } from "@/components/ScreenScaffold";
import { colors, radius, space, typography } from "@/theme/tokens";

export default function SupportScreen() {
  const track = useAnalytics();
  const screenTracked = useRef(false);

  useEffect(() => {
    if (!screenTracked.current) {
      screenTracked.current = true;
      track("screen_view", { screen: "support" });
    }
  }, [track]);

  return (
    <ScreenScaffold
      title="Support"
      eyebrow="Help and feedback"
      right={<IconButton name="home-outline" label="Today" onPress={() => router.push("/")} />}
    >
      <View style={styles.panel}>
        <Text style={styles.heading}>Need help with THREE?</Text>
        <Text style={styles.body}>
          During internal testing, use Settings and Share feedback to send a short note about what felt clear, stuck,
          useful, or worth repeating. The feedback prompt does not attach your saved answers.
        </Text>
        <PrimaryButton label="Open Settings" variant="secondary" icon="settings-outline" onPress={() => router.push("/settings")} />
      </View>

      <View style={styles.panel}>
        <Text style={styles.label}>WHAT TO INCLUDE</Text>
        <Text style={styles.body}>
          Mention the build number, device, where you hesitated, whether the twist changed your choice, and whether you
          would do one again tomorrow.
        </Text>
      </View>

      <View style={styles.panel}>
        <Text style={styles.label}>PRIVACY QUESTIONS</Text>
        <Text style={styles.body}>
          Written answers stay local unless you export them. Usage analytics can be turned off in Settings and never
          include idea text or final idea text.
        </Text>
        <PrimaryButton label="Read privacy" variant="secondary" icon="lock-closed-outline" onPress={() => router.push("/privacy")} />
      </View>

      <View style={styles.panel}>
        <Text style={styles.label}>RESET AND EXPORT</Text>
        <Text style={styles.body}>
          Settings includes local data export and local data deletion. Export contains your written answers, so share it
          only somewhere you trust.
        </Text>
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
  }
});
