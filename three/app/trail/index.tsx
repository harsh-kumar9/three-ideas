import { useEffect, useRef } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAnalytics } from "@/analytics/useAnalytics";
import { IconButton } from "@/components/IconButton";
import { ScreenScaffold } from "@/components/ScreenScaffold";
import { getChallengeById } from "@/content/loader";
import { getSelectedPathText } from "@/domain/choices";
import { useAppState } from "@/state/AppProvider";
import { selectCompletedResponses, selectInsights } from "@/state/selectors";
import { colors, radius, shadow, space, typography } from "@/theme/tokens";
import { formatFriendlyDate } from "@/utils/dates";

const moveLabel = {
  keep: "Kept",
  change: "Changed",
  combine: "Combined",
  new: "New idea"
};

export default function TrailScreen() {
  const { envelope } = useAppState();
  const track = useAnalytics();
  const screenTracked = useRef(false);
  const completed = selectCompletedResponses(envelope);
  const insights = selectInsights(envelope);

  useEffect(() => {
    if (!screenTracked.current) {
      screenTracked.current = true;
      track("screen_view", { screen: "trail" });
    }
  }, [track]);

  return (
    <ScreenScaffold
      title="Trail"
      eyebrow="Completed ideas"
      right={<IconButton name="home-outline" label="Today" onPress={() => router.replace("/")} />}
    >
      <View style={styles.insights}>
        <Insight label="Completed" value={insights.challengesCompleted} tone="accent" />
        <Insight label="Ideas" value={insights.initialPathsWritten} tone="success" />
        <Insight label="Keeps" value={insights.holds} tone="accent" />
        <Insight label="Changes" value={insights.changes} tone="twist" />
        <Insight label="Combines" value={insights.combinations} tone="success" />
        <Insight label="New" value={insights.newPaths} tone="twist" />
      </View>
      <View style={styles.note}>
        <Ionicons name="information-circle-outline" size={20} color={colors.accent} />
        <Text style={styles.noteText}>These are play patterns, not a score of your creativity.</Text>
      </View>

      {completed.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>No completed ideas yet.</Text>
          <Text style={styles.emptyText}>Challenge 1 starts on Today and teaches the loop through play.</Text>
        </View>
      ) : null}

      {completed.map((response) => {
        const challenge = getChallengeById(response.challengeId);
        return (
          <Pressable
            key={response.id}
            accessibilityRole="button"
            accessibilityLabel={`Open ${challenge?.title ?? "completed idea"}`}
            onPress={() => {
              track("screen_view", { screen: "trail_detail", source: "trail" });
              router.push(`/trail/${response.id}`);
            }}
            style={({ pressed }) => [styles.card, pressed && styles.pressed]}
          >
            <View style={styles.cardTop}>
              <Text style={styles.date}>{formatFriendlyDate(response.localDateKey)}</Text>
              <Text style={styles.move}>{response.adaptationAction ? moveLabel[response.adaptationAction] : "Adapted"}</Text>
            </View>
            <Text style={styles.title}>{challenge?.title ?? response.challengeId}</Text>
            <Text style={styles.path} numberOfLines={3}>{response.finalPath}</Text>
            <Text style={styles.selected} numberOfLines={2}>
              Chose: {getSelectedPathText(response) || "Unknown"}
            </Text>
          </Pressable>
        );
      })}
    </ScreenScaffold>
  );
}

function Insight({ label, value, tone }: { label: string; value: number; tone: "accent" | "success" | "twist" }) {
  return (
    <View style={[styles.insight, tone === "success" && styles.insightSuccess, tone === "twist" && styles.insightTwist]}>
      <Text style={styles.insightValue}>{value}</Text>
      <Text style={styles.insightLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  insights: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: space[2]
  },
  insight: {
    minWidth: "30%",
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderTopWidth: 3,
    borderTopColor: colors.accent,
    padding: space[3]
  },
  insightSuccess: {
    borderTopColor: colors.success
  },
  insightTwist: {
    borderTopColor: colors.twist
  },
  insightValue: {
    color: colors.ink,
    fontSize: typography.size.xl,
    lineHeight: typography.size.xl * typography.lineHeight.tight,
    fontWeight: "800"
  },
  insightLabel: {
    color: colors.inkMuted,
    fontSize: typography.size.xs,
    lineHeight: typography.size.xs * typography.lineHeight.normal,
    fontWeight: "800",
    letterSpacing: 0,
    textTransform: "uppercase"
  },
  note: {
    flexDirection: "row",
    gap: space[2],
    backgroundColor: colors.accentSoft,
    borderRadius: radius.md,
    padding: space[3],
    borderWidth: 1,
    borderColor: colors.accent
  },
  noteText: {
    flex: 1,
    color: colors.ink,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: "700"
  },
  empty: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderColor: colors.border,
    borderWidth: 1,
    padding: space[5],
    gap: space[2]
  },
  emptyTitle: {
    color: colors.ink,
    fontSize: typography.size.lg,
    lineHeight: typography.size.lg * typography.lineHeight.normal,
    fontWeight: "800"
  },
  emptyText: {
    color: colors.inkMuted,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderColor: colors.border,
    borderWidth: 1,
    padding: space[5],
    gap: space[2],
    ...shadow
  },
  pressed: {
    opacity: 0.74
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space[3]
  },
  date: {
    color: colors.inkMuted,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: "700"
  },
  move: {
    color: colors.accent,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: "800"
  },
  title: {
    color: colors.ink,
    fontSize: typography.size.lg,
    lineHeight: typography.size.lg * typography.lineHeight.normal,
    fontWeight: "800"
  },
  path: {
    color: colors.ink,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal,
    fontWeight: "700"
  },
  selected: {
    color: colors.inkMuted,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: "600"
  }
});
