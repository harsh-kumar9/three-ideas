import { Image, StyleSheet, Text, View } from "react-native";
import { getChallengeStoryBrief } from "@/domain/challengeStory";
import type { Challenge } from "@/domain/types";
import { colors, radius, shadow, space, typography } from "@/theme/tokens";
import { ConstraintChip } from "./ConstraintChip";
import { ThreeStrokeMark } from "./ThreeStrokeMark";

const rainyScenario = require("../../assets/illustrations/rainy-scenario.png");

export function ChallengeCard({ challenge, completed = false }: { challenge: Challenge; completed?: boolean }) {
  const story = getChallengeStoryBrief(challenge);
  return (
    <View
      style={styles.card}
      accessible
      accessibilityRole="summary"
      accessibilityLabel={`${challenge.title}. ${challenge.hook}. ${story.situation} ${story.decision} ${story.boundaries}`}
    >
      <View style={styles.topLine}>
        <ThreeStrokeMark completed={completed} />
        <Text style={styles.duration}>about 3 min</Text>
      </View>
      <Image source={rainyScenario} style={styles.art} resizeMode="cover" />
      <View style={styles.storySheet}>
        <Text style={styles.eyebrow}>{completed ? "TODAY COMPLETE" : "TODAY'S CHALLENGE"}</Text>
        <Text style={styles.title}>{challenge.title}</Text>
        <Text style={styles.hook}>{challenge.hook}</Text>
        <View style={styles.storyBlock}>
          <Text style={styles.storyLabel}>Situation</Text>
          <Text style={styles.scenario}>{story.situation}</Text>
          <Text style={styles.storyLabel}>Decision</Text>
          <Text style={styles.question}>{story.decision}</Text>
          <Text style={styles.storyLabel}>Boundaries</Text>
          <Text style={styles.scenario}>{story.boundaries}</Text>
        </View>
      </View>
      <View style={styles.chips}>
        {challenge.constraints.map((constraint) => (
          <ConstraintChip key={constraint} label={constraint} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    minWidth: 0,
    backgroundColor: colors.nightRaised,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.nightBorder,
    padding: space[3],
    gap: space[3],
    overflow: "hidden",
    ...shadow
  },
  topLine: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space[3],
    minWidth: 0
  },
  art: {
    width: "100%",
    aspectRatio: 1.55,
    borderRadius: radius.lg,
    backgroundColor: colors.nightPanel
  },
  storySheet: {
    backgroundColor: colors.cream,
    borderRadius: radius.lg,
    padding: space[5],
    gap: space[3]
  },
  eyebrow: {
    color: colors.teal,
    fontSize: typography.size.xs,
    lineHeight: typography.size.xs * typography.lineHeight.normal,
    fontWeight: "900",
    letterSpacing: 0
  },
  title: {
    color: colors.ink,
    fontSize: typography.size.xxl,
    lineHeight: typography.size.xxl * typography.lineHeight.tight,
    fontWeight: "800"
  },
  hook: {
    color: colors.ink,
    fontSize: typography.size.lg,
    lineHeight: typography.size.lg * typography.lineHeight.normal,
    fontWeight: "500"
  },
  storyBlock: {
    gap: space[2]
  },
  storyLabel: {
    color: colors.accent,
    fontSize: typography.size.xs,
    lineHeight: typography.size.xs * typography.lineHeight.normal,
    fontWeight: "900",
    letterSpacing: 0,
    textTransform: "uppercase"
  },
  scenario: {
    color: colors.ink,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal,
    fontWeight: "500"
  },
  question: {
    color: colors.inkMuted,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal,
    fontWeight: "700"
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "flex-start",
    gap: space[2],
    minWidth: 0
  },
  duration: {
    flexShrink: 1,
    textAlign: "right",
    color: colors.onNightMuted,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: "600"
  }
});
