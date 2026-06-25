import { useEffect, useMemo, useRef, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAnalytics } from "@/analytics/useAnalytics";
import { ChallengeCard } from "@/components/ChallengeCard";
import { IconButton } from "@/components/IconButton";
import { PrimaryButton } from "@/components/PrimaryButton";
import { ScreenScaffold } from "@/components/ScreenScaffold";
import { ThreeStrokeMark } from "@/components/ThreeStrokeMark";
import { getChallengeById, getChallenges } from "@/content/loader";
import { getScenarioResetKey } from "@/domain/scenarioReset";
import { useAppState } from "@/state/AppProvider";
import { selectActiveDraft, selectToday } from "@/state/selectors";
import { colors, radius, shadow, space, typography } from "@/theme/tokens";
import { getLocalDateKey } from "@/utils/dates";

const emberGuide = require("../assets/illustrations/ember-guide.png");

export default function TodayScreen() {
  const { envelope, loaded, storageError, dispatch } = useAppState();
  const track = useAnalytics();
  const screenTracked = useRef(false);
  const [confirmingResetForId, setConfirmingResetForId] = useState<string | undefined>();
  const todayKey = getLocalDateKey();
  const today = useMemo(() => selectToday(envelope, todayKey), [envelope, todayKey]);
  const activeDraft = selectActiveDraft(envelope);
  const activeChallenge = activeDraft ? getChallengeById(activeDraft.challengeId) : undefined;
  const activeDraftResetUsed = activeDraft
    ? envelope.progress.scenarioResetKeys.includes(getScenarioResetKey(activeDraft))
    : false;
  const confirmingReset = Boolean(activeDraft && confirmingResetForId === activeDraft.id && !activeDraftResetUsed);
  const completedTodayChallenge =
    today.kind === "today-complete" ? getChallengeById(today.response.challengeId) : undefined;
  const activeDraftIsCompletedToday =
    today.kind === "today-complete" &&
    activeDraft?.mode === "canonical" &&
    activeDraft.challengeId === today.response.challengeId &&
    activeDraft.localDateKey === todayKey;
  const hasActiveDraft = Boolean(
    activeDraft && activeChallenge && activeDraft.stage !== "complete" && !activeDraftIsCompletedToday
  );
  const firstRoundPending =
    envelope.progress.totalCanonicalCompletions === 0 && envelope.responses.length === 0 && !hasActiveDraft;
  const shouldShowPurposeIntro =
    today.kind === "available" &&
    envelope.progress.totalCanonicalCompletions === 0 &&
    !hasActiveDraft &&
    !envelope.settings.purposeIntroDismissed;
  const shouldShowStats = !firstRoundPending;
  const shouldShowTrailLink = envelope.responses.length > 0 || envelope.progress.totalCanonicalCompletions > 0;
  const challenges = getChallenges();

  useEffect(() => {
    if (loaded && !screenTracked.current) {
      screenTracked.current = true;
      track("screen_view", { screen: "today" });
    }
  }, [loaded, track]);

  function startChallenge(challengeId: string, mode: "canonical" | "practice" = "canonical") {
    const challenge = getChallengeById(challengeId);
    if (!envelope.settings.purposeIntroDismissed) {
      dispatch({ type: "UPDATE_SETTINGS", settings: { purposeIntroDismissed: true } });
    }
    track("challenge_start", {
      challengeId,
      challengeSequence: challenge?.sequence,
      mode,
      source: mode === "practice" ? "developer" : "today"
    });
    dispatch({
      type: "START_CHALLENGE",
      challengeId,
      mode,
      dateKey: todayKey,
      now: new Date().toISOString()
    });
    router.push(`/play/${challengeId}`);
  }

  function resetActiveDraft() {
    if (!activeDraft || !activeChallenge || activeDraftResetUsed) return;

    setConfirmingResetForId(undefined);
    track("draft_reset", {
      challengeId: activeChallenge.id,
      challengeSequence: activeChallenge.sequence,
      mode: activeDraft.mode,
      fromStage: activeDraft.stage,
      resetUsed: false,
      source: "today"
    });
    dispatch({
      type: "RESET_DRAFT_ONCE",
      responseId: activeDraft.id,
      now: new Date().toISOString()
    });
    router.push(`/play/${activeChallenge.id}`);
  }

  if (!loaded) {
    return (
      <ScreenScaffold title="THREE" eyebrow="Three ideas. One choice. One twist.">
        <Text style={styles.loading}>Loading your ideas...</Text>
      </ScreenScaffold>
    );
  }

  return (
    <ScreenScaffold
      title="THREE"
      eyebrow={firstRoundPending ? "A three-minute game for your own thinking." : "Three ideas. One choice. One twist."}
      right={<IconButton name="settings-outline" label="Settings" onPress={() => router.push("/settings")} />}
      tone="dark"
    >
      {shouldShowStats ? (
        <View style={styles.statsRow}>
          <StatTile value={envelope.progress.currentStreak} label="day streak" />
          <StatTile value={envelope.progress.streakSaves} label="Streak Saves" completed />
        </View>
      ) : null}

      {storageError ? <Text style={styles.error}>Progress is in memory. Save retry: {storageError}</Text> : null}

      {shouldShowPurposeIntro ? (
        <PurposeIntroCard
          onDismiss={() => dispatch({ type: "UPDATE_SETTINGS", settings: { purposeIntroDismissed: true } })}
        />
      ) : null}

      {hasActiveDraft && activeDraft && activeChallenge ? (
        <>
          <ChallengeCard challenge={activeChallenge} />
          <View style={styles.panel}>
            <Text style={styles.panelLabel}>IN PROGRESS</Text>
            <Text style={styles.panelTitle}>Pick up from {activeDraft.stage.replace("-", " ")}.</Text>
            <Text style={styles.panelText}>Your draft is saved. The full scenario is above so you can get your bearings first.</Text>
            {confirmingReset ? (
              <View style={styles.resetConfirm}>
                <Text style={styles.panelTitle}>Reset this scenario?</Text>
                <Text style={styles.panelText}>
                  This clears your current draft and starts this same scenario from the beginning. You can do this once.
                </Text>
                <View style={styles.panelActions}>
                  <PrimaryButton
                    label="Keep draft"
                    icon="close"
                    variant="secondary"
                    style={styles.actionButton}
                    onPress={() => setConfirmingResetForId(undefined)}
                  />
                  <PrimaryButton
                    label="Reset"
                    icon="refresh"
                    variant="danger"
                    style={styles.actionButton}
                    onPress={resetActiveDraft}
                  />
                </View>
              </View>
            ) : (
              <View style={styles.panelActions}>
                <PrimaryButton
                  label="Continue"
                  icon="play"
                  style={styles.actionButton}
                  onPress={() => {
                    track("draft_resume", {
                      challengeId: activeChallenge.id,
                      challengeSequence: activeChallenge.sequence,
                      mode: activeDraft.mode,
                      toStage: activeDraft.stage,
                      source: "today"
                    });
                    router.push(`/play/${activeChallenge.id}`);
                  }}
                />
                <PrimaryButton
                  label={activeDraftResetUsed ? "Reset used" : "Reset once"}
                  icon="refresh"
                  variant={activeDraftResetUsed ? "secondary" : "danger"}
                  disabled={activeDraftResetUsed}
                  hint={
                    activeDraftResetUsed
                      ? "This scenario has already been reset once."
                      : "Shows a confirmation before clearing this draft. Available once."
                  }
                  style={styles.actionButton}
                  onPress={() => setConfirmingResetForId(activeDraft.id)}
                />
              </View>
            )}
          </View>
        </>
      ) : null}

      {today.kind === "available" && !hasActiveDraft ? (
        <>
          <ChallengeCard challenge={today.challenge} />
          <PrimaryButton
            label={
              envelope.progress.totalCanonicalCompletions === 0
                ? "Find three ideas"
                : today.challenge.onboarding
                  ? "Find three ideas"
                  : "Play"
            }
            icon="arrow-forward"
            onPress={() => startChallenge(today.challenge.id)}
          />
        </>
      ) : null}

      {today.kind === "today-complete" ? (
        <CompletedTodayCard
          challengeTitle={completedTodayChallenge?.title ?? "Today"}
          scenarioSetup={completedTodayChallenge?.prompt.setup}
          move={today.response.adaptationAction ?? "keep"}
          streak={envelope.progress.currentStreak}
          onReview={() => {
            track("screen_view", { screen: "trail_detail", source: "today" });
            router.push(`/trail/${today.response.id}`);
          }}
        />
      ) : null}

      {today.kind === "season-complete" ? (
        <View style={styles.panel}>
          <Text style={styles.panelLabel}>SEASON COMPLETE</Text>
          <Text style={styles.panelTitle}>All 42 idea rounds are open.</Text>
          <Text style={styles.panelText}>You can review your trail any time.</Text>
        </View>
      ) : null}

      {today.kind === "content-missing" ? (
        <View style={styles.panel}>
          <Text style={styles.panelLabel}>CONTENT UNAVAILABLE</Text>
          <Text style={styles.panelTitle}>Challenge {today.sequence} is missing.</Text>
          <Text style={styles.panelText}>Your saved ideas are still available in Trail.</Text>
        </View>
      ) : null}

      {envelope.progress.totalCanonicalCompletions >= 3 && !envelope.settings.reminderPermissionAsked ? (
        <View style={styles.reminder}>
          <Ionicons name="notifications-outline" size={22} color={colors.accent} />
          <View style={styles.reminderText}>
            <Text style={styles.reminderTitle}>Want a gentle reminder?</Text>
            <Text style={styles.reminderBody}>Set a local daily reminder after you finish three challenges.</Text>
          </View>
          <PrimaryButton label="Set" variant="secondary" onPress={() => router.push("/settings")} />
        </View>
      ) : null}

      {shouldShowTrailLink ? (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Open Trail"
          onPress={() => router.push("/trail")}
          style={({ pressed }) => [styles.trailLink, pressed && styles.pressed]}
        >
          <Text style={styles.trailText}>Open Trail</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.accent} />
        </Pressable>
      ) : null}

      {__DEV__ && envelope.settings.developerMode ? (
        <View style={styles.devPanel}>
          <Text style={styles.panelLabel}>DEVELOPER BROWSER</Text>
          {challenges.map((challenge) => (
            <Pressable
              key={challenge.id}
              accessibilityRole="button"
              accessibilityLabel={`Practice ${challenge.sequence}. ${challenge.title}`}
              onPress={() => startChallenge(challenge.id, "practice")}
              style={({ pressed }) => [styles.devRow, pressed && styles.pressed]}
            >
              <Text style={styles.devSequence}>{challenge.sequence}</Text>
              <View style={styles.devText}>
                <Text style={styles.devTitle}>{challenge.title}</Text>
                <Text style={styles.devHook}>{challenge.hook}</Text>
              </View>
              <Ionicons name="play-outline" size={20} color={colors.accent} />
            </Pressable>
          ))}
        </View>
      ) : null}
    </ScreenScaffold>
  );
}

function PurposeIntroCard({ onDismiss }: { onDismiss: () => void }) {
  return (
    <View style={styles.purposePanel}>
      <View style={styles.purposeTop}>
        <View style={styles.purposeCopy}>
          <Text style={styles.purposeKicker}>WHY THIS EXISTS</Text>
          <Text style={styles.purposeTitle}>Make your first move before the machine does.</Text>
        </View>
        <Image source={emberGuide} style={styles.purposeMascot} resizeMode="contain" />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Hide introduction"
          onPress={onDismiss}
          style={({ pressed }) => [styles.dismissButton, pressed && styles.pressed]}
        >
          <Ionicons name="checkmark" size={16} color={colors.accent} />
          <Text style={styles.dismissText}>I get it</Text>
        </Pressable>
      </View>
      <Text style={styles.purposeBody}>
        Everyday AI makes things easier. It can also make it tempting to skip the first thought.
        THREE turns ordinary decisions into a short game: make three ideas, compare what the AI-style deck adds, then choose and adapt.
      </Text>
      <View style={styles.purposeSteps}>
        <PurposeStep number="1" title="Make three ideas" detail="Short, imperfect ideas count." />
        <PurposeStep number="2" title="Meet the sparks" detail="Compare without handing over the wheel." />
        <PurposeStep number="3" title="Choose under a twist" detail="Practice changing course without freezing." />
      </View>
      <Text style={styles.purposeFooter}>No score. No feed. Just one focused round for a scattered moment.</Text>
    </View>
  );
}

function PurposeStep({ number, title, detail }: { number: string; title: string; detail: string }) {
  return (
    <View style={styles.purposeStep}>
      <Text style={styles.stepNumber}>{number}</Text>
      <View style={styles.stepCopy}>
        <Text style={styles.stepTitle}>{title}</Text>
        <Text style={styles.stepDetail}>{detail}</Text>
      </View>
    </View>
  );
}

function StatTile({ value, label, completed = false }: { value: number; label: string; completed?: boolean }) {
  return (
    <View style={[styles.stat, completed && styles.statCompleted]}>
      <View style={styles.statTop}>
        <Text style={styles.statValue}>{value}</Text>
        <ThreeStrokeMark size="sm" completed={completed} />
      </View>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function CompletedTodayCard({
  challengeTitle,
  scenarioSetup,
  move,
  streak,
  onReview
}: {
  challengeTitle: string;
  scenarioSetup?: string | undefined;
  move: string;
  streak: number;
  onReview: () => void;
}) {
  const moveLabel =
    move === "keep"
      ? "Kept the choice"
      : move === "change"
        ? "Changed course"
        : move === "combine"
          ? "Combined two ideas"
          : move === "new"
            ? "Found a new idea"
            : "Adapted the idea";
  return (
    <View style={styles.panel}>
      <View style={styles.completionTop}>
        <Text style={styles.panelLabel}>TODAY COMPLETE</Text>
        <ThreeStrokeMark size="sm" completed />
      </View>
      <Text style={styles.panelTitle}>{challengeTitle}</Text>
      {scenarioSetup ? <Text style={styles.panelText}>{scenarioSetup}</Text> : null}
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.pathSignature}
      >
        <View style={[styles.signatureSegment, styles.signatureOne]} />
        <View style={[styles.signatureSegment, styles.signatureTwo]} />
        <View style={[styles.signatureSegment, styles.signatureThree]} />
      </View>
      <Text style={styles.panelText}>3 ideas. {moveLabel}.</Text>
      <Text style={styles.panelText}>Streak: {streak}</Text>
      <PrimaryButton label="Review idea" variant="secondary" onPress={onReview} />
      <Text style={styles.tomorrow}>Next challenge opens tomorrow.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  loading: {
    color: colors.onNightMuted,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal
  },
  statsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: space[3]
  },
  stat: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 144,
    backgroundColor: colors.cream,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.nightBorder,
    borderTopWidth: 3,
    borderTopColor: colors.coral,
    padding: space[4],
    minHeight: 88
  },
  statCompleted: {
    borderTopColor: colors.success
  },
  statTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: space[3],
    minWidth: 0
  },
  statValue: {
    color: colors.ink,
    fontSize: typography.size.xxl,
    lineHeight: typography.size.xxl * typography.lineHeight.tight,
    fontWeight: "800"
  },
  statLabel: {
    flexShrink: 1,
    color: colors.inkMuted,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: "700"
  },
  panel: {
    backgroundColor: colors.cream,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.nightBorder,
    padding: space[5],
    gap: space[3],
    ...shadow
  },
  panelLabel: {
    color: colors.inkMuted,
    fontSize: typography.size.xs,
    lineHeight: typography.size.xs * typography.lineHeight.normal,
    fontWeight: "800",
    letterSpacing: 0
  },
  completionTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space[3]
  },
  pathSignature: {
    flexDirection: "row",
    alignItems: "center",
    gap: space[2],
    paddingVertical: space[1]
  },
  signatureSegment: {
    height: 4,
    borderRadius: radius.pill
  },
  signatureOne: {
    width: 54,
    backgroundColor: colors.accent
  },
  signatureTwo: {
    width: 36,
    backgroundColor: colors.twist
  },
  signatureThree: {
    width: 22,
    backgroundColor: colors.success
  },
  panelTitle: {
    color: colors.ink,
    fontSize: typography.size.xl,
    lineHeight: typography.size.xl * typography.lineHeight.tight,
    fontWeight: "800"
  },
  panelText: {
    color: colors.ink,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal
  },
  panelActions: {
    gap: space[2],
    alignItems: "stretch"
  },
  resetConfirm: {
    gap: space[3],
    padding: space[4],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.twist,
    backgroundColor: colors.twistSoft
  },
  actionButton: {
    width: "100%"
  },
  purposePanel: {
    backgroundColor: colors.nightRaised,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.nightBorder,
    padding: space[4],
    gap: space[3],
    ...shadow
  },
  purposeTop: {
    minWidth: 0,
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: space[3]
  },
  purposeCopy: {
    flex: 1,
    minWidth: 190,
    gap: space[2]
  },
  purposeMascot: {
    width: 76,
    height: 76,
    borderRadius: radius.lg
  },
  purposeKicker: {
    color: colors.coral,
    fontSize: typography.size.xs,
    lineHeight: typography.size.xs * typography.lineHeight.normal,
    fontWeight: "900",
    letterSpacing: 0
  },
  dismissButton: {
    minHeight: 34,
    flexDirection: "row",
    alignItems: "center",
    gap: space[1],
    paddingHorizontal: space[3],
    borderRadius: radius.pill,
    backgroundColor: colors.nightPanel,
    borderWidth: 1,
    borderColor: colors.nightBorder
  },
  dismissText: {
    color: colors.onNight,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: "800"
  },
  purposeTitle: {
    color: colors.onNight,
    fontSize: typography.size.xl,
    lineHeight: typography.size.xl * typography.lineHeight.tight,
    fontWeight: "800"
  },
  purposeBody: {
    color: colors.onNight,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.relaxed,
    fontWeight: "600"
  },
  purposeSteps: {
    gap: space[2]
  },
  purposeStep: {
    minWidth: 0,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: space[3]
  },
  stepNumber: {
    width: 26,
    height: 26,
    borderRadius: 13,
    overflow: "hidden",
    backgroundColor: colors.coral,
    color: colors.ink,
    fontSize: typography.size.sm,
    lineHeight: 26,
    fontWeight: "800",
    textAlign: "center"
  },
  stepCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2
  },
  stepTitle: {
    color: colors.onNight,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal,
    fontWeight: "800"
  },
  stepDetail: {
    color: colors.onNightMuted,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal
  },
  purposeFooter: {
    color: colors.onNightMuted,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: "700"
  },
  tomorrow: {
    color: colors.inkMuted,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: "700"
  },
  reminder: {
    flexDirection: "row",
    alignItems: "center",
    gap: space[3],
    backgroundColor: colors.accentSoft,
    borderRadius: radius.md,
    padding: space[4],
    borderWidth: 1,
    borderColor: colors.accent
  },
  reminderText: {
    flex: 1,
    gap: space[1]
  },
  reminderTitle: {
    color: colors.ink,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal,
    fontWeight: "800"
  },
  reminderBody: {
    color: colors.inkMuted,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal
  },
  trailLink: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.nightRaised,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.nightBorder,
    paddingHorizontal: space[4]
  },
  trailText: {
    color: colors.onNight,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal,
    fontWeight: "800"
  },
  pressed: {
    opacity: 0.7
  },
  error: {
    color: colors.twist,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: "700"
  },
  devPanel: {
    gap: space[2]
  },
  devRow: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    gap: space[3],
    padding: space[3],
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border
  },
  devSequence: {
    width: 28,
    color: colors.accent,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal,
    fontWeight: "800"
  },
  devText: {
    flex: 1
  },
  devTitle: {
    color: colors.ink,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal,
    fontWeight: "800"
  },
  devHook: {
    color: colors.inkMuted,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal
  }
});
