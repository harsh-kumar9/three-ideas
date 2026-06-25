import { useEffect, useRef } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useAnalytics } from "@/analytics/useAnalytics";
import { ChoiceChip } from "@/components/ChoiceChip";
import { IconButton } from "@/components/IconButton";
import { IdeaCard } from "@/components/IdeaCard";
import { PathReplay } from "@/components/PathReplay";
import { PrimaryButton } from "@/components/PrimaryButton";
import { ScreenScaffold } from "@/components/ScreenScaffold";
import { getChallengeById } from "@/content/loader";
import { selectedPathIsUserIdea } from "@/domain/choices";
import { useAppState } from "@/state/AppProvider";
import { selectResponse } from "@/state/selectors";
import { colors, radius, space, typography } from "@/theme/tokens";
import { formatFriendlyDate, getLocalDateKey } from "@/utils/dates";

export default function TrailDetailScreen() {
  const params = useLocalSearchParams<{ responseId: string }>();
  const responseId = Array.isArray(params.responseId) ? params.responseId[0] : params.responseId;
  const { envelope, dispatch } = useAppState();
  const track = useAnalytics();
  const screenTracked = useRef(false);
  const response = responseId ? selectResponse(envelope, responseId) : undefined;
  const challenge = response ? getChallengeById(response.challengeId) : undefined;

  useEffect(() => {
    if (!screenTracked.current) {
      screenTracked.current = true;
      track("screen_view", { screen: "trail_detail" });
    }
  }, [track]);

  if (!response || !challenge) {
    return (
      <ScreenScaffold title="Idea" right={<IconButton name="arrow-back" label="Back to Trail" onPress={() => router.replace("/trail")} />}>
        <Text style={styles.muted}>This idea is not available.</Text>
      </ScreenScaffold>
    );
  }

  const reason = challenge.reasonOptions.find((item) => item.id === response.choiceReasonId);
  const reflection = challenge.reflection.options.find((item) => item.id === response.reflectionId);
  const chosenIsUserIdea = selectedPathIsUserIdea(response);

  return (
    <ScreenScaffold
      title={challenge.title}
      eyebrow={response.mode === "practice" ? "PRACTICE IDEA" : formatFriendlyDate(response.localDateKey)}
      right={<IconButton name="arrow-back" label="Back to Trail" onPress={() => router.replace("/trail")} />}
    >
      <PathReplay response={response} />

      <View style={styles.panel}>
        <Text style={styles.label}>THREE IDEAS</Text>
        {response.ideas.map((idea, index) => (
          <IdeaCard
            key={index}
            index={index}
            value={idea}
            selected={chosenIsUserIdea && response.selectedIdeaIndex === index}
          />
        ))}
      </View>

      <View style={styles.panel}>
        <Text style={styles.label}>CHOICE REASON</Text>
        <Text style={styles.body}>{reason?.label ?? response.choiceReasonId ?? "No reason stored"}</Text>
      </View>

      <View style={styles.twistPanel}>
        <Text style={styles.twistLabel}>{challenge.twist.eyebrow}</Text>
        <Text style={styles.body}>{challenge.twist.text}</Text>
      </View>

      <View style={styles.panel}>
        <Text style={styles.label}>REFLECTION</Text>
        {reflection ? <ChoiceChip label={reflection.label} selected /> : <Text style={styles.muted}>Skipped</Text>}
      </View>

      <PrimaryButton
        label="Practice again"
        variant="secondary"
        icon="refresh-outline"
        onPress={() => {
          track("challenge_start", {
            challengeId: challenge.id,
            challengeSequence: challenge.sequence,
            mode: "practice",
            source: "trail_detail"
          });
          dispatch({
            type: "START_CHALLENGE",
            challengeId: challenge.id,
            mode: "practice",
            dateKey: getLocalDateKey(),
            now: new Date().toISOString()
          });
          router.push(`/play/${challenge.id}`);
        }}
      />
    </ScreenScaffold>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderColor: colors.border,
    borderWidth: 1,
    padding: space[4],
    gap: space[3]
  },
  twistPanel: {
    backgroundColor: colors.twistSoft,
    borderRadius: radius.md,
    borderColor: colors.twist,
    borderWidth: 1,
    padding: space[4],
    gap: space[2]
  },
  label: {
    color: colors.inkMuted,
    fontSize: typography.size.xs,
    lineHeight: typography.size.xs * typography.lineHeight.normal,
    fontWeight: "800",
    letterSpacing: 0
  },
  twistLabel: {
    color: colors.twist,
    fontSize: typography.size.xs,
    lineHeight: typography.size.xs * typography.lineHeight.normal,
    fontWeight: "800",
    letterSpacing: 0,
    textTransform: "uppercase"
  },
  body: {
    color: colors.ink,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal,
    fontWeight: "700"
  },
  muted: {
    color: colors.inkMuted,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal
  }
});
