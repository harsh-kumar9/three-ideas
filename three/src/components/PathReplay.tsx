import { StyleSheet, Text, View } from "react-native";
import { getSelectedPathText, selectedPathIsUserIdea } from "@/domain/choices";
import type { ChallengeResponse } from "@/domain/types";
import { colors, radius, space, typography } from "@/theme/tokens";

const moveLabel = {
  keep: "kept",
  change: "changed",
  combine: "combined",
  new: "new idea"
};

export function PathReplay({ response }: { response: ChallengeResponse }) {
  const chosen = getSelectedPathText(response);
  const chosenIsUserIdea = selectedPathIsUserIdea(response);
  return (
    <View style={styles.wrap} accessible accessibilityRole="summary" accessibilityLabel="Idea replay">
      <View style={styles.stack}>
        {response.ideas.map((idea, index) => (
          <View
            key={`${idea}-${index}`}
            style={[styles.idea, chosenIsUserIdea && response.selectedIdeaIndex === index && styles.chosenIdea]}
          >
            <Text style={styles.ideaLabel}>Idea {index + 1}</Text>
            <Text style={styles.ideaText}>{idea}</Text>
          </View>
        ))}
      </View>
      <View style={styles.arrowLine} />
      <View style={styles.finalCard}>
        <Text style={styles.ideaLabel}>{chosenIsUserIdea ? "Chosen idea" : "Chosen AI spark"}</Text>
        <Text style={styles.ideaText}>{chosen}</Text>
        <Text style={styles.move}>{response.adaptationAction ? moveLabel[response.adaptationAction] : "adapted"}</Text>
        <Text style={styles.finalText}>{response.finalPath}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: space[3]
  },
  stack: {
    gap: space[2]
  },
  idea: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space[3],
    backgroundColor: colors.surface,
    borderLeftWidth: 4
  },
  chosenIdea: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft
  },
  ideaLabel: {
    color: colors.inkMuted,
    fontSize: typography.size.xs,
    lineHeight: typography.size.xs * typography.lineHeight.normal,
    fontWeight: "800",
    letterSpacing: 0,
    textTransform: "uppercase"
  },
  ideaText: {
    color: colors.ink,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal,
    fontWeight: "700"
  },
  arrowLine: {
    width: 2,
    height: 24,
    backgroundColor: colors.accent,
    alignSelf: "center"
  },
  finalCard: {
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.success,
    padding: space[4],
    backgroundColor: colors.successSoft,
    gap: space[2]
  },
  move: {
    color: colors.success,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: "800",
    textTransform: "uppercase"
  },
  finalText: {
    color: colors.ink,
    fontSize: typography.size.lg,
    lineHeight: typography.size.lg * typography.lineHeight.normal,
    fontWeight: "800"
  }
});
