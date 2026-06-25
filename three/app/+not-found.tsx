import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { IconButton } from "@/components/IconButton";
import { PrimaryButton } from "@/components/PrimaryButton";
import { ScreenScaffold } from "@/components/ScreenScaffold";
import { colors, radius, space, typography } from "@/theme/tokens";

export default function NotFoundScreen() {
  return (
    <ScreenScaffold
      title="Off trail"
      eyebrow="Page missing"
      right={<IconButton name="home-outline" label="Today" onPress={() => router.replace("/")} />}
    >
      <View style={styles.panel}>
        <Text style={styles.heading}>Page could not be found.</Text>
        <Text style={styles.body}>This page is not part of THREE. Return to Today to start or continue the daily loop.</Text>
        <PrimaryButton label="Return to Today" icon="arrow-back" onPress={() => router.replace("/")} />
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
  body: {
    color: colors.ink,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal
  }
});
