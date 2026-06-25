import { useEffect, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";
import { AccessibilityInfo, Image, ImageBackground, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { TextInput as TextInputType } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAnalytics } from "@/analytics/useAnalytics";
import { ActionCard } from "@/components/ActionCard";
import { ChoiceChip } from "@/components/ChoiceChip";
import { ConstraintChip } from "@/components/ConstraintChip";
import { IconButton } from "@/components/IconButton";
import { IdeaCard } from "@/components/IdeaCard";
import { PathReplay } from "@/components/PathReplay";
import { PrimaryButton } from "@/components/PrimaryButton";
import { ProgressPips } from "@/components/ProgressPips";
import { ScreenScaffold } from "@/components/ScreenScaffold";
import { getChallengeById } from "@/content/loader";
import { getAiSparks } from "@/content/aiSparks";
import { isValidAdaptation } from "@/domain/adaptation";
import { getChallengeStoryBrief } from "@/domain/challengeStory";
import { getSelectedPathText, selectedPathIsUserIdea } from "@/domain/choices";
import type {
  AdaptationAction,
  AiImpactValue,
  ChallengeResponse,
  ChallengeStage,
  ChoiceSource,
  IdeaIndex
} from "@/domain/types";
import { playHaptic } from "@/haptics/service";
import { useAppState } from "@/state/AppProvider";
import { selectActiveDraft } from "@/state/selectors";
import { colors, radius, shadow, space, typography } from "@/theme/tokens";
import { getLocalDateKey } from "@/utils/dates";
import { areThreeIdeasValid, normalizeExactDuplicate } from "@/utils/text";

const stageStep = {
  intro: 1,
  ideate: 1,
  choose: 2,
  "twist-cover": 3,
  adapt: 3,
  reflect: 4,
  complete: 4
} as const;

const likertOptions: { value: AiImpactValue; label: string }[] = [
  { value: 1, label: "Strongly disagree" },
  { value: 2, label: "Disagree" },
  { value: 3, label: "Agree" },
  { value: 4, label: "Strongly agree" }
];

function hasAiPulse(settings: { aiIdeaImpact?: AiImpactValue; aiDecisionImpact?: AiImpactValue }) {
  return settings.aiIdeaImpact !== undefined && settings.aiDecisionImpact !== undefined;
}

const emberGuide = require("../../assets/illustrations/ember-guide.png");
const rainyScenario = require("../../assets/illustrations/rainy-scenario.png");
const pathMap = require("../../assets/illustrations/path-map.png");

export default function PlayScreen() {
  const params = useLocalSearchParams<{ challengeId: string }>();
  const challengeId = Array.isArray(params.challengeId) ? params.challengeId[0] : params.challengeId;
  const challenge = challengeId ? getChallengeById(challengeId) : undefined;
  const { envelope, loaded, dispatch } = useAppState();
  const track = useAnalytics();
  const activeDraft = selectActiveDraft(envelope);
  const response = activeDraft?.challengeId === challengeId ? activeDraft : undefined;
  const todayKey = getLocalDateKey();
  const completedToday = Boolean(
    challengeId &&
      envelope.responses.some(
        (item) =>
          item.challengeId === challengeId &&
          item.mode === "canonical" &&
          item.stage === "complete" &&
          item.localDateKey === todayKey
      )
  );
  const [nudgeCursor, setNudgeCursor] = useState(0);
  const completedHapticSent = useRef(false);
  const trackedStage = useRef<ChallengeStage | undefined>(undefined);
  const playScreenTracked = useRef(false);
  const introNeedsPulse = challenge?.onboarding && !hasAiPulse(envelope.settings);

  useEffect(() => {
    if (!loaded || !challenge || response) return;
    if (completedToday) {
      router.replace("/");
      return;
    }
    track("challenge_start", {
      challengeId: challenge.id,
      challengeSequence: challenge.sequence,
      mode: "canonical",
      source: "auto"
    });
    dispatch({
      type: "START_CHALLENGE",
      challengeId: challenge.id,
      mode: "canonical",
      dateKey: todayKey,
      now: new Date().toISOString()
    });
  }, [challenge, completedToday, dispatch, loaded, response, todayKey, track]);

  useEffect(() => {
    if (!response || !challenge || playScreenTracked.current) return;
    playScreenTracked.current = true;
    track("screen_view", {
      screen: "play",
      challengeId: challenge.id,
      challengeSequence: challenge.sequence,
      mode: response.mode,
      toStage: response.stage
    });
  }, [challenge, response, track]);

  useEffect(() => {
    if (!response || !challenge) return;
    const previous = trackedStage.current;
    if (previous && previous !== response.stage) {
      track("stage_transition", {
        challengeId: challenge.id,
        challengeSequence: challenge.sequence,
        mode: response.mode,
        fromStage: previous,
        toStage: response.stage
      });
    }
    trackedStage.current = response.stage;
  }, [challenge, response, track]);

  useEffect(() => {
    if (response?.stage === "complete" && !completedHapticSent.current) {
      completedHapticSent.current = true;
      void playHaptic("completed", envelope.settings);
    }
  }, [envelope.settings, response?.stage]);

  if (!challenge) {
    return (
      <ScreenScaffold title="Unavailable" right={<IconButton name="close" label="Go home" onPress={() => router.replace("/")} />}>
        <Text style={styles.muted}>This challenge is not available.</Text>
      </ScreenScaffold>
    );
  }

  if (!response) {
    return (
      <ScreenScaffold title={challenge.title}>
        <Text style={styles.muted}>Opening challenge...</Text>
      </ScreenScaffold>
    );
  }

  return (
    <ScreenScaffold
      title={challenge.title}
      eyebrow={response.mode === "practice" ? "PRACTICE" : "TODAY"}
      right={<IconButton name="home-outline" label="Save and leave" onPress={() => router.replace("/")} />}
      tone="dark"
      footer={
        response.stage === "intro" ? (
          <PrimaryButton
            label={introNeedsPulse ? "Answer quick pulse" : challenge.onboarding ? "Start the round" : "Start"}
            icon="arrow-forward"
            disabled={introNeedsPulse}
            onPress={() => dispatch({ type: "ADVANCE_TO_IDEATE", responseId: response.id })}
          />
        ) : null
      }
    >
      {response.stage !== "complete" ? <ProgressPips step={stageStep[response.stage]} /> : null}
      {response.stage === "intro" ? <IntroStage challenge={challenge} /> : null}
      {response.stage === "ideate" ? <IdeateStage response={response} challenge={challenge} nudgeCursor={nudgeCursor} setNudgeCursor={setNudgeCursor} /> : null}
      {response.stage === "choose" ? <ChooseStage response={response} challenge={challenge} /> : null}
      {response.stage === "twist-cover" ? <TwistCoverStage response={response} challenge={challenge} /> : null}
      {response.stage === "adapt" ? <AdaptStage response={response} challenge={challenge} /> : null}
      {response.stage === "reflect" ? <ReflectStage response={response} challenge={challenge} /> : null}
      {response.stage === "complete" ? <CompleteStage response={response} challenge={challenge} /> : null}
    </ScreenScaffold>
  );
}

function IntroStage({ challenge }: { challenge: NonNullable<ReturnType<typeof getChallengeById>> }) {
  const { envelope, dispatch } = useAppState();
  const needsPulse = challenge.onboarding && !hasAiPulse(envelope.settings);
  return (
    <View style={styles.stageGap}>
      <View style={styles.tutorialHero}>
        <View style={styles.tutorialCopy}>
          <Text style={styles.pulseLabel}>QUICK PULSE</Text>
          <Text style={styles.tutorialTitle}>Before the round, notice your AI reflex.</Text>
          <Text style={styles.tutorialBody}>
            AI can make the first move feel optional. This round asks you to make your move first, then compare.
          </Text>
        </View>
        <Image source={emberGuide} style={styles.tutorialMascot} resizeMode="contain" />
      </View>
      <View style={styles.pulsePanel}>
        <Text style={styles.pulseTitle}>Mark your starting point.</Text>
        <LikertQuestion
          label="Using AI affects how I come up with ideas"
          value={envelope.settings.aiIdeaImpact}
          onSelect={(value) => dispatch({ type: "UPDATE_SETTINGS", settings: { aiIdeaImpact: value } })}
        />
        <LikertQuestion
          label="Using AI affects how I make decisions"
          value={envelope.settings.aiDecisionImpact}
          onSelect={(value) => dispatch({ type: "UPDATE_SETTINGS", settings: { aiDecisionImpact: value } })}
        />
        {needsPulse ? <Text style={styles.pulseHint}>Choose one answer for each to unlock the first round.</Text> : null}
      </View>
      <ScenarioStoryCard challenge={challenge} />
      <WhyThisGamePanel />
    </View>
  );
}

function WhyThisGamePanel() {
  return (
    <ImageBackground source={pathMap} resizeMode="cover" imageStyle={styles.whyMapImage} style={styles.whyPanel}>
      <View style={styles.whyScrim}>
        <Text style={styles.whyTitle}>Why this is a game</Text>
        <LoopStep number="1" title="Make ideas" detail="Your brain goes first." />
        <LoopStep number="2" title="Meet sparks" detail="AI-style options become opponents, not orders." />
        <LoopStep number="3" title="Pick and bend" detail="A twist trains the decision, not just the idea." />
      </View>
    </ImageBackground>
  );
}

function LikertQuestion({
  label,
  value,
  onSelect
}: {
  label: string;
  value?: AiImpactValue | undefined;
  onSelect: (value: AiImpactValue) => void;
}) {
  return (
    <View style={styles.likertBlock}>
      <Text style={styles.likertLabel}>{label}</Text>
      <View style={styles.likertScale}>
        <View pointerEvents="none" style={styles.likertRail} />
        <View style={styles.likertScaleOptions}>
          {likertOptions.map((option) => {
            const selected = value === option.value;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="button"
                accessibilityLabel={`${label}: ${option.label}`}
                accessibilityState={{ selected }}
                onPress={() => onSelect(option.value)}
                style={({ pressed }) => [styles.likertOption, pressed && styles.pressed]}
              >
                <View style={[styles.likertNode, selected && styles.likertNodeSelected]}>
                  <Text style={[styles.likertNumber, selected && styles.likertNumberSelected]}>
                    {option.value}
                  </Text>
                </View>
                <Text
                  numberOfLines={2}
                  style={[styles.likertText, selected && styles.likertTextSelected]}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

function ScenarioStoryCard({ challenge }: { challenge: NonNullable<ReturnType<typeof getChallengeById>> }) {
  const story = getChallengeStoryBrief(challenge);
  return (
    <View style={styles.storyCard}>
      <Image source={rainyScenario} style={styles.storyImage} resizeMode="cover" />
      <View style={styles.storySheet}>
        <Text style={styles.smallLabel}>TODAY STORY</Text>
        <Text style={styles.hook}>{challenge.hook}</Text>
        <Text style={styles.storyLabel}>Situation</Text>
        <Text style={styles.storySetup}>{story.situation}</Text>
        <Text style={styles.storyLabel}>Decision</Text>
        <Text style={styles.storyQuestion}>{story.decision}</Text>
        <Text style={styles.storyLabel}>Boundaries</Text>
        <Text style={styles.storySetup}>{story.boundaries}</Text>
        <View style={styles.chipWrap}>
          {challenge.constraints.map((constraint) => (
            <ConstraintChip key={constraint} label={constraint} />
          ))}
        </View>
      </View>
    </View>
  );
}

function LoopStep({ number, title, detail }: { number: string; title: string; detail: string }) {
  return (
    <View style={styles.loopStep}>
      <Text style={styles.loopNumber}>{number}</Text>
      <View style={styles.loopCopy}>
        <Text style={styles.loopTitle}>{title}</Text>
        <Text style={styles.loopDetail}>{detail}</Text>
      </View>
    </View>
  );
}

function IdeateStage({
  response,
  challenge,
  nudgeCursor,
  setNudgeCursor
}: {
  response: ChallengeResponse;
  challenge: NonNullable<ReturnType<typeof getChallengeById>>;
  nudgeCursor: number;
  setNudgeCursor: (value: number) => void;
}) {
  const { dispatch, envelope } = useAppState();
  const track = useAnalytics();
  const firstRef = useRef<TextInputType>(null);
  const secondRef = useRef<TextInputType>(null);
  const thirdRef = useRef<TextInputType>(null);
  const refs: Record<IdeaIndex, RefObject<TextInputType | null>> = {
    0: firstRef,
    1: secondRef,
    2: thirdRef
  };
  const errors = useMemo(() => getIdeaErrors(response.ideas), [response.ideas]);
  const canContinue = areThreeIdeasValid(response.ideas);
  const visibleNudge = response.nudgesViewed.length > 0 ? challenge.nudges[nudgeCursor % challenge.nudges.length] : undefined;

  function showNudge() {
    const nextCursor = response.nudgesViewed.length === 0 ? 0 : (nudgeCursor + 1) % challenge.nudges.length;
    setNudgeCursor(nextCursor);
    const nudge = challenge.nudges[nextCursor];
    if (nudge) {
      track("nudge_viewed", {
        challengeId: challenge.id,
        challengeSequence: challenge.sequence,
        mode: response.mode,
        nudgeId: nudge.id,
        nudgeCount: response.nudgesViewed.includes(nudge.id) ? response.nudgesViewed.length : response.nudgesViewed.length + 1
      });
      dispatch({ type: "USE_NUDGE", responseId: response.id, nudgeId: nudge.id });
    }
  }

  return (
    <View style={styles.stageGap}>
      <Text style={styles.stageTitle}>Find three ideas</Text>
      <Text style={styles.question}>{challenge.prompt.question}</Text>
      <View style={styles.guidance}>
        <Ionicons name="help-circle-outline" size={18} color={colors.accent} />
        <Text style={styles.guidanceText}>{challenge.ideaGuidance}</Text>
      </View>
      {([0, 1, 2] as IdeaIndex[]).map((index) => (
        <IdeaCard
          key={index}
          index={index}
          value={response.ideas[index]}
          placeholder={challenge.ideaPlaceholder}
          editable
          autoFocus={index === 0}
          inputRef={refs[index]}
          onSubmitEditing={() => {
            if (index < 2) refs[(index + 1) as IdeaIndex].current?.focus();
          }}
          error={errors[index]}
          onChangeText={(value) => {
            dispatch({
              type: "SET_IDEA",
              responseId: response.id,
              index,
              value,
              maxLength: challenge.maxCharactersPerIdea
            });
          }}
          maxLength={challenge.maxCharactersPerIdea}
        />
      ))}
      {visibleNudge ? (
        <View style={styles.nudge}>
          <Text style={styles.nudgeLabel}>ANGLE</Text>
          <Text style={styles.nudgeText}>{visibleNudge.text}</Text>
        </View>
      ) : null}
      <PrimaryButton
        label={visibleNudge ? "Another angle" : "Change the angle"}
        variant="secondary"
        icon="compass-outline"
        onPress={showNudge}
      />
      <PrimaryButton
        label="Choose one"
        icon="arrow-forward"
        disabled={!canContinue}
        onPress={() => {
          void playHaptic("ideaAdded", envelope.settings);
          dispatch({ type: "CONTINUE_IDEAS", responseId: response.id });
        }}
      />
    </View>
  );
}

function ChooseStage({
  response,
  challenge
}: {
  response: ChallengeResponse;
  challenge: NonNullable<ReturnType<typeof getChallengeById>>;
}) {
  const { dispatch, envelope } = useAppState();
  const track = useAnalytics();
  const canLock = response.selectedIdeaIndex !== undefined && Boolean(response.choiceReasonId);
  const aiSparks = getAiSparks(challenge);
  const selectedSource = response.selectedIdeaSource ?? "user";
  return (
    <View style={styles.stageGap}>
      <Text style={styles.stageTitle}>Pick an idea</Text>
      <Text style={styles.question}>What would you actually do?</Text>
      <Text style={styles.helperText}>{challenge.choicePrompt}</Text>
      <View style={styles.pathColumns}>
        <PathChoiceSection title="Your ideas" source="user">
          {response.ideas.map((idea, index) => (
            <PathChoiceCard
              key={`user-${index}`}
              label={`${index + 1}`}
              value={idea}
              source="user"
              selected={selectedSource === "user" && response.selectedIdeaIndex === index}
              onPress={() =>
                dispatch({
                  type: "SELECT_IDEA",
                  responseId: response.id,
                  index: index as IdeaIndex,
                  source: "user",
                  value: idea
                })
              }
            />
          ))}
        </PathChoiceSection>
        <PathChoiceSection title="AI sparks" source="ai">
          {aiSparks.map((spark, index) => (
            <PathChoiceCard
              key={`ai-${index}`}
              label={`${index + 1}`}
              value={spark}
              source="ai"
              selected={selectedSource === "ai" && response.selectedIdeaIndex === index}
              onPress={() =>
                dispatch({
                  type: "SELECT_IDEA",
                  responseId: response.id,
                  index: index as IdeaIndex,
                  source: "ai",
                  value: spark
                })
              }
            />
          ))}
        </PathChoiceSection>
      </View>
      <View style={styles.aiSparkNote}>
        <Ionicons name="shield-checkmark-outline" size={18} color={colors.twist} />
        <Text style={styles.aiSparkNoteText}>AI sparks are built into this round. Your written ideas stay on this device.</Text>
      </View>
      <ChoiceMapPanel />
      {response.selectedIdeaIndex !== undefined ? (
        <View style={styles.chipWrap}>
          {challenge.reasonOptions.map((reason) => (
            <ChoiceChip
              key={reason.id}
              label={reason.label}
              selected={response.choiceReasonId === reason.id}
              onPress={() => dispatch({ type: "SELECT_REASON", responseId: response.id, reasonId: reason.id })}
            />
          ))}
        </View>
      ) : null}
      <PrimaryButton
        label="Lock it in"
        icon="lock-closed-outline"
        disabled={!canLock}
        onPress={() => {
          void playHaptic("choiceLocked", envelope.settings);
          track("choice_locked", {
            challengeId: challenge.id,
            challengeSequence: challenge.sequence,
            mode: response.mode,
            selectedIdeaIndex: response.selectedIdeaIndex,
            selectedIdeaSource: selectedSource,
            reasonId: response.choiceReasonId
          });
          dispatch({ type: "LOCK_CHOICE", responseId: response.id });
        }}
      />
    </View>
  );
}

function ChoiceMapPanel() {
  return (
    <ImageBackground source={pathMap} resizeMode="cover" imageStyle={styles.choiceMapImage} style={styles.choiceMap}>
      <View style={styles.choiceMapScrim}>
        <Text style={styles.choiceMapTitle}>{"Your call, not the deck's."}</Text>
        <Text style={styles.choiceMapText}>Pick the idea you would actually live with once the story changes.</Text>
      </View>
    </ImageBackground>
  );
}

function PathChoiceSection({
  title,
  source,
  children
}: {
  title: string;
  source: ChoiceSource;
  children: React.ReactNode;
}) {
  return (
    <View style={[styles.choiceSection, source === "ai" && styles.choiceSectionAi]}>
      <Text style={[styles.choiceSectionTitle, source === "ai" && styles.choiceSectionTitleAi]}>
        {source === "ai" ? <Ionicons name="sparkles" size={15} color={colors.teal} /> : <Ionicons name="person-outline" size={15} color={colors.coral} />}
        {" "}
        {title}
      </Text>
      <View style={styles.choiceCards}>{children}</View>
    </View>
  );
}

function PathChoiceCard({
  label,
  value,
  source,
  selected,
  onPress
}: {
  label: string;
  value: string;
  source: ChoiceSource;
  selected: boolean;
  onPress: () => void;
}) {
  const accessibleSource = source === "ai" ? "AI spark" : "Your idea";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${accessibleSource} ${label}: ${value}`}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.pathChoice,
        source === "ai" && styles.aiChoice,
        selected && styles.pathChoiceSelected,
        pressed && styles.pressed
      ]}
    >
      <View style={styles.pathChoiceTop}>
        <View style={[styles.pathBadge, source === "ai" && styles.aiPathBadge, selected && styles.selectedPathBadge]}>
          <Text style={[styles.pathBadgeText, selected && styles.selectedBadgeText]}>{label}</Text>
        </View>
        <Ionicons
          name={source === "ai" ? "sparkles" : "flag"}
          size={17}
          color={selected ? colors.surface : source === "ai" ? colors.teal : colors.coral}
        />
      </View>
      <Text style={[styles.pathChoiceText, selected && styles.pathChoiceTextSelected]}>{value}</Text>
    </Pressable>
  );
}

function TwistCoverStage({
  response,
  challenge
}: {
  response: ChallengeResponse;
  challenge: NonNullable<ReturnType<typeof getChallengeById>>;
}) {
  const { dispatch, envelope } = useAppState();
  const track = useAnalytics();
  const chosen = getSelectedPathText(response);
  return (
    <View style={styles.stageGap}>
      <View style={styles.twistCover}>
        <Text style={styles.twistEyebrow}>{challenge.twist.eyebrow}</Text>
        <Ionicons name="file-tray-full-outline" size={42} color={colors.twist} />
        <Text style={styles.twistHidden}>The twist stays hidden until your choice is locked.</Text>
      </View>
      <View style={styles.anchorCard}>
        <Text style={styles.smallLabel}>CHOSEN IDEA</Text>
        <Text style={styles.anchorText}>{chosen}</Text>
      </View>
      <PrimaryButton
        label="Reveal the twist"
        icon="eye-outline"
        onPress={() => {
          track("twist_revealed", {
            challengeId: challenge.id,
            challengeSequence: challenge.sequence,
            mode: response.mode
          });
          dispatch({ type: "REVEAL_TWIST", responseId: response.id, now: new Date().toISOString() });
          void playHaptic("twistRevealed", envelope.settings);
          AccessibilityInfo.announceForAccessibility(`Twist revealed. ${challenge.twist.text}`);
        }}
      />
    </View>
  );
}

function AdaptStage({
  response,
  challenge
}: {
  response: ChallengeResponse;
  challenge: NonNullable<ReturnType<typeof getChallengeById>>;
}) {
  const { dispatch } = useAppState();
  const track = useAnalytics();
  const canContinue = isValidAdaptation(response);
  const action = response.adaptationAction;

  return (
    <View style={styles.stageGap}>
      <View style={styles.twistFace}>
        <Text style={styles.twistEyebrow}>{challenge.twist.eyebrow}</Text>
        <Text style={styles.twistText}>{challenge.twist.text}</Text>
      </View>
      <Text style={styles.stageTitle}>{challenge.adaptationPrompt}</Text>
      <View style={styles.actionGrid}>
        {challenge.adaptationOptions.map((option) => (
          <ActionCard
            key={option.id}
            id={option.id as AdaptationAction}
            label={option.label}
            helper={option.helper}
            selected={action === option.id}
            onPress={() => {
              track("adaptation_selected", {
                challengeId: challenge.id,
                challengeSequence: challenge.sequence,
                mode: response.mode,
                adaptationAction: option.id as AdaptationAction
              });
              dispatch({
                type: "SELECT_ADAPTATION",
                responseId: response.id,
                action: option.id as AdaptationAction
              });
            }}
          />
        ))}
      </View>
      {action ? <AdaptationFields response={response} challenge={challenge} /> : null}
      <PrimaryButton
        label="Continue"
        icon="arrow-forward"
        disabled={!canContinue}
        onPress={() => dispatch({ type: "CONTINUE_ADAPT", responseId: response.id })}
      />
    </View>
  );
}

function AdaptationFields({
  response,
  challenge
}: {
  response: ChallengeResponse;
  challenge: NonNullable<ReturnType<typeof getChallengeById>>;
}) {
  const { dispatch } = useAppState();
  const action = response.adaptationAction;

  return (
    <View style={styles.stageGap}>
      {action === "change" ? (
        <View style={styles.stageGap}>
          <Text style={styles.helperText}>Choose one of the two ideas you did not lock.</Text>
          {response.ideas.map((idea, index) =>
            selectedPathIsUserIdea(response) && index === response.selectedIdeaIndex ? null : (
              <IdeaCard
                key={index}
                index={index}
                value={idea}
                selected={response.changeSourceIndex === index}
                onPress={() => dispatch({ type: "SET_CHANGE_SOURCE", responseId: response.id, index: index as IdeaIndex })}
              />
            )
          )}
        </View>
      ) : null}

      {action === "combine" ? (
        <View style={styles.stageGap}>
          <Text style={styles.helperText}>Select exactly two source cards.</Text>
          {response.ideas.map((idea, index) => {
            const selected = response.combinationSourceIndexes?.includes(index as IdeaIndex) ?? false;
            return (
              <IdeaCard
                key={index}
                index={index}
                value={idea}
                source={selected}
                onPress={() => {
                  const current = response.combinationSourceIndexes ?? [];
                  const next = selected
                    ? current.filter((item) => item !== index)
                    : current.length < 2
                      ? [...current, index as IdeaIndex]
                      : [current[1], index as IdeaIndex];
                  dispatch({ type: "SET_COMBINATION_SOURCES", responseId: response.id, indexes: next as IdeaIndex[] });
                }}
              />
            );
          })}
        </View>
      ) : null}

      {action === "new" ? (
        <View style={styles.collapsedIdeas}>
          <Text style={styles.smallLabel}>ORIGINAL IDEAS</Text>
          {response.ideas.map((idea, index) => (
            <Text key={index} style={styles.collapsedIdea}>{index + 1}. {idea}</Text>
          ))}
        </View>
      ) : null}

      {action === "keep" ? (
        <View style={styles.anchorCard}>
          <Text style={styles.smallLabel}>ORIGINAL CHOICE</Text>
          <Text style={styles.anchorText}>{getSelectedPathText(response)}</Text>
        </View>
      ) : null}

      <View style={styles.finalBox}>
        <Text style={styles.smallLabel}>FINAL IDEA</Text>
        <TextInput
          accessibilityLabel="Final idea"
          accessibilityHint="Write or edit the idea you would use now."
          value={response.finalPath ?? ""}
          onChangeText={(value) =>
            dispatch({ type: "SET_FINAL_PATH", responseId: response.id, value, maxLength: 120 })
          }
          placeholder={challenge.finalPrompt}
          placeholderTextColor={colors.inkMuted}
          maxLength={120}
          multiline
          style={styles.finalInput}
        />
        {(response.finalPath ?? "").length > 90 ? (
          <Text style={styles.count}>{(response.finalPath ?? "").length} / 120</Text>
        ) : null}
      </View>
    </View>
  );
}

function ReflectStage({
  response,
  challenge
}: {
  response: ChallengeResponse;
  challenge: NonNullable<ReturnType<typeof getChallengeById>>;
}) {
  const { dispatch } = useAppState();
  const track = useAnalytics();
  function finish(reflectionId?: string) {
    const completedAt = new Date();
    track("challenge_completed", {
      challengeId: challenge.id,
      challengeSequence: challenge.sequence,
      mode: response.mode,
      adaptationAction: response.adaptationAction,
      nudgeCount: response.nudgesViewed.length,
      reasonId: response.choiceReasonId,
      reflectionSelected: Boolean(reflectionId),
      ...(reflectionId ? { reflectionId } : {}),
      durationMs: Math.max(0, completedAt.getTime() - new Date(response.startedAt).getTime())
    });
    const base = {
      responseId: response.id,
      dateKey: getLocalDateKey(),
      now: completedAt.toISOString(),
      challengeSequence: challenge.sequence
    };
    if (reflectionId) {
      dispatch({ type: "SELECT_REFLECTION", ...base, reflectionId });
    } else {
      dispatch({ type: "SKIP_REFLECTION", ...base });
    }
  }

  return (
    <View style={styles.stageGap}>
      <Text style={styles.stageTitle}>One-tap reflection</Text>
      <Text style={styles.question}>{challenge.reflection.prompt}</Text>
      <View style={styles.reflectionDeck}>
        {challenge.reflection.options.map((option, index) => (
          <ReflectionRow key={option.id} index={index} label={option.label} onPress={() => finish(option.id)} />
        ))}
      </View>
      <PrimaryButton label="Skip" variant="quiet" onPress={() => finish()} />
    </View>
  );
}

function ReflectionRow({ index, label, onPress }: { index: number; label: string; onPress: () => void }) {
  const tone = reflectionTones[index % reflectionTones.length] ?? reflectionTones[0];
  return (
    <Pressable
      accessible
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.reflectionRow, pressed && styles.reflectionPressed]}
    >
      <View style={[styles.reflectionIndex, { backgroundColor: tone.soft }]}>
        <Text style={[styles.reflectionIndexText, { color: tone.ink }]}>{String(index + 1).padStart(2, "0")}</Text>
      </View>
      <Text style={styles.reflectionLabel}>{label}</Text>
      <Ionicons name="arrow-forward" size={18} color={colors.accent} />
    </Pressable>
  );
}

function CompleteStage({
  response,
  challenge
}: {
  response: ChallengeResponse;
  challenge: NonNullable<ReturnType<typeof getChallengeById>>;
}) {
  const { envelope, dispatch } = useAppState();
  return (
    <View style={styles.stageGap}>
      <View style={styles.completion}>
        <Text style={styles.completionTitle}>{challenge.completion.headline}</Text>
        <Text style={styles.completionLine}>{challenge.completion.line}</Text>
      </View>
      <PathReplay response={response} />
      <View style={styles.panel}>
        <Text style={styles.setup}>Streak: {envelope.progress.currentStreak}</Text>
        <Text style={styles.muted}>{envelope.progress.totalCanonicalCompletions * 3} ideas made in total</Text>
      </View>
      <PrimaryButton
        label="Done"
        icon="checkmark"
        onPress={() => {
          router.replace("/");
          dispatch({ type: "DONE_RESPONSE", responseId: response.id });
        }}
      />
      <PrimaryButton
        label="Review idea"
        variant="secondary"
        onPress={() => {
          router.replace(`/trail/${response.id}`);
          dispatch({ type: "DONE_RESPONSE", responseId: response.id });
        }}
      />
    </View>
  );
}

function getIdeaErrors(ideas: [string, string, string]): [string | undefined, string | undefined, string | undefined] {
  const normalized = ideas.map(normalizeExactDuplicate);
  return ideas.map((idea, index) => {
    if (idea.trim().length === 0) return undefined;
    const duplicate = normalized[index] && normalized.filter((item) => item === normalized[index]).length > 1;
    return duplicate ? "Exact duplicate" : undefined;
  }) as [string | undefined, string | undefined, string | undefined];
}

const styles = StyleSheet.create({
  stageGap: {
    gap: space[4]
  },
  pressed: {
    opacity: 0.76
  },
  hook: {
    color: colors.ink,
    fontSize: typography.size.xl,
    lineHeight: typography.size.xl * typography.lineHeight.tight,
    fontWeight: "800"
  },
  tutorialHero: {
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: space[3],
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.nightBorder,
    backgroundColor: colors.nightRaised,
    padding: space[4],
    overflow: "hidden"
  },
  tutorialCopy: {
    flex: 1,
    minWidth: 0,
    gap: space[2]
  },
  tutorialTitle: {
    color: colors.onNight,
    fontSize: typography.size.lg,
    lineHeight: typography.size.lg * typography.lineHeight.tight,
    fontWeight: "900"
  },
  tutorialBody: {
    color: colors.onNightMuted,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: "600"
  },
  tutorialMascot: {
    width: 86,
    height: 98,
    borderRadius: radius.lg
  },
  panel: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderColor: colors.border,
    borderWidth: 1,
    padding: space[5],
    gap: space[2],
    ...shadow
  },
  storyCard: {
    backgroundColor: colors.nightRaised,
    borderRadius: radius.lg,
    borderColor: colors.nightBorder,
    borderWidth: 1,
    padding: space[3],
    gap: space[2],
    overflow: "hidden",
    ...shadow
  },
  storyImage: {
    width: "100%",
    aspectRatio: 1.45,
    borderRadius: radius.lg,
    backgroundColor: colors.nightPanel
  },
  storySheet: {
    backgroundColor: colors.cream,
    borderRadius: radius.lg,
    padding: space[5],
    gap: space[3]
  },
  pulsePanel: {
    backgroundColor: colors.nightPanel,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.nightBorder,
    padding: space[4],
    gap: space[3],
    ...shadow
  },
  pulseLabel: {
    color: colors.coral,
    fontSize: typography.size.xs,
    lineHeight: typography.size.xs * typography.lineHeight.normal,
    fontWeight: "900",
    letterSpacing: 0,
    textTransform: "uppercase"
  },
  pulseTitle: {
    color: colors.onNight,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.tight,
    fontWeight: "900"
  },
  pulseHint: {
    color: colors.onNightMuted,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: "700"
  },
  loopPanel: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space[4],
    gap: space[3]
  },
  loopStep: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: space[3],
    minWidth: 0
  },
  loopNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: colors.coral,
    color: colors.ink,
    fontSize: typography.size.sm,
    lineHeight: 28,
    fontWeight: "800",
    textAlign: "center"
  },
  loopCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2
  },
  loopTitle: {
    color: colors.onNight,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal,
    fontWeight: "800"
  },
  loopDetail: {
    color: colors.onNightMuted,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: "600"
  },
  setup: {
    color: colors.ink,
    fontSize: typography.size.lg,
    lineHeight: typography.size.lg * typography.lineHeight.relaxed,
    fontWeight: "500"
  },
  storySetup: {
    color: colors.ink,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.relaxed,
    fontWeight: "500"
  },
  storyQuestion: {
    color: colors.ink,
    fontSize: typography.size.lg,
    lineHeight: typography.size.lg * typography.lineHeight.normal,
    fontWeight: "800"
  },
  storyLabel: {
    color: colors.teal,
    fontSize: typography.size.xs,
    lineHeight: typography.size.xs * typography.lineHeight.normal,
    fontWeight: "900",
    letterSpacing: 0,
    textTransform: "uppercase"
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: space[2]
  },
  likertBlock: {
    gap: space[2]
  },
  likertLabel: {
    color: colors.onNight,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: "800"
  },
  likertScale: {
    position: "relative",
    paddingTop: space[1]
  },
  likertRail: {
    position: "absolute",
    left: "12%",
    right: "12%",
    top: 23,
    height: 2,
    borderRadius: 1,
    backgroundColor: colors.nightBorder
  },
  likertScaleOptions: {
    flexDirection: "row",
    alignItems: "flex-start"
  },
  likertOption: {
    flex: 1,
    minWidth: 0,
    minHeight: 74,
    alignItems: "center",
    gap: space[1],
    paddingHorizontal: 1
  },
  likertNode: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: colors.nightBorder,
    backgroundColor: colors.nightRaised,
    alignItems: "center",
    justifyContent: "center"
  },
  likertNodeSelected: {
    borderColor: colors.coral,
    backgroundColor: colors.coral
  },
  likertNumber: {
    color: colors.onNight,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.tight,
    fontWeight: "900"
  },
  likertNumberSelected: {
    color: colors.ink
  },
  likertText: {
    color: colors.onNightMuted,
    fontSize: typography.size.xs,
    lineHeight: typography.size.xs * typography.lineHeight.normal,
    fontWeight: "800",
    flexShrink: 1,
    minHeight: 30,
    textAlign: "center"
  },
  likertTextSelected: {
    color: colors.ink
  },
  whyPanel: {
    minHeight: 240,
    borderRadius: radius.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.nightBorder,
    backgroundColor: colors.nightRaised
  },
  whyMapImage: {
    borderRadius: radius.lg
  },
  whyScrim: {
    flex: 1,
    justifyContent: "flex-end",
    gap: space[3],
    padding: space[5],
    backgroundColor: "rgba(7,21,37,0.38)"
  },
  whyTitle: {
    color: colors.onNight,
    fontSize: typography.size.lg,
    lineHeight: typography.size.lg * typography.lineHeight.tight,
    fontWeight: "900"
  },
  reflectionDeck: {
    gap: space[2]
  },
  reflectionRow: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    gap: space[3],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: space[3],
    paddingVertical: space[2]
  },
  reflectionPressed: {
    opacity: 0.76
  },
  reflectionIndex: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center"
  },
  reflectionIndexText: {
    fontSize: typography.size.xs,
    lineHeight: typography.size.xs * typography.lineHeight.normal,
    fontWeight: "800"
  },
  reflectionLabel: {
    flex: 1,
    color: colors.ink,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal,
    fontWeight: "700"
  },
  stageTitle: {
    color: colors.onNight,
    fontSize: typography.size.xl,
    lineHeight: typography.size.xl * typography.lineHeight.tight,
    fontWeight: "800"
  },
  question: {
    color: colors.onNight,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal,
    fontWeight: "600"
  },
  guidance: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: space[2],
    padding: space[3],
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft
  },
  guidanceText: {
    flex: 1,
    color: colors.ink,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: "600"
  },
  nudge: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space[4],
    gap: space[1]
  },
  nudgeLabel: {
    color: colors.accent,
    fontSize: typography.size.xs,
    lineHeight: typography.size.xs * typography.lineHeight.normal,
    fontWeight: "800",
    letterSpacing: 0
  },
  nudgeText: {
    color: colors.ink,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal,
    fontWeight: "600"
  },
  twistCover: {
    minHeight: 220,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.twist,
    backgroundColor: colors.twistSoft,
    alignItems: "center",
    justifyContent: "center",
    padding: space[6],
    gap: space[4]
  },
  twistEyebrow: {
    color: colors.twist,
    fontSize: typography.size.xs,
    lineHeight: typography.size.xs * typography.lineHeight.normal,
    fontWeight: "800",
    letterSpacing: 0,
    textTransform: "uppercase"
  },
  twistHidden: {
    color: colors.ink,
    textAlign: "center",
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal,
    fontWeight: "700"
  },
  anchorCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space[4],
    gap: space[1]
  },
  smallLabel: {
    color: colors.inkMuted,
    fontSize: typography.size.xs,
    lineHeight: typography.size.xs * typography.lineHeight.normal,
    fontWeight: "800",
    letterSpacing: 0
  },
  anchorText: {
    color: colors.ink,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal,
    fontWeight: "800"
  },
  twistFace: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.twist,
    backgroundColor: colors.twistSoft,
    padding: space[5],
    gap: space[2]
  },
  twistText: {
    color: colors.ink,
    fontSize: typography.size.lg,
    lineHeight: typography.size.lg * typography.lineHeight.normal,
    fontWeight: "800"
  },
  actionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: space[3]
  },
  helperText: {
    color: colors.onNightMuted,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: "600"
  },
  choiceSection: {
    flex: 1,
    minWidth: 150,
    gap: space[2],
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.coral,
    backgroundColor: colors.coral,
    padding: space[2]
  },
  choiceSectionAi: {
    borderColor: colors.teal,
    backgroundColor: colors.nightPanel
  },
  choiceSectionTitle: {
    color: colors.ink,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: "900",
    letterSpacing: 0,
    textTransform: "uppercase"
  },
  choiceSectionTitleAi: {
    color: colors.teal
  },
  pathColumns: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: space[2]
  },
  choiceCards: {
    gap: space[2]
  },
  pathChoice: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.coralSoft,
    backgroundColor: colors.cream,
    padding: space[3],
    minHeight: 92,
    gap: space[2]
  },
  aiChoice: {
    backgroundColor: colors.tealSoft,
    borderColor: colors.teal
  },
  aiSparkNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: space[2],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.nightBorder,
    backgroundColor: colors.nightPanel,
    padding: space[3]
  },
  aiSparkNoteText: {
    flex: 1,
    color: colors.onNight,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: "700"
  },
  pathChoiceSelected: {
    backgroundColor: colors.coral,
    borderColor: colors.coral
  },
  pathChoiceTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: space[2]
  },
  pathBadge: {
    minWidth: 28,
    height: 28,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.coral
  },
  aiPathBadge: {
    backgroundColor: colors.teal
  },
  selectedPathBadge: {
    backgroundColor: colors.ink
  },
  pathBadgeText: {
    color: colors.surface,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal,
    fontWeight: "900"
  },
  selectedBadgeText: {
    color: colors.coral
  },
  pathChoiceText: {
    color: colors.ink,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: "800"
  },
  pathChoiceTextSelected: {
    color: colors.surface
  },
  choiceMap: {
    minHeight: 168,
    borderRadius: radius.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.nightBorder,
    backgroundColor: colors.nightRaised
  },
  choiceMapImage: {
    borderRadius: radius.lg
  },
  choiceMapScrim: {
    flex: 1,
    justifyContent: "flex-end",
    padding: space[5],
    gap: space[1],
    backgroundColor: "rgba(7,21,37,0.18)"
  },
  choiceMapTitle: {
    color: colors.onNight,
    fontSize: typography.size.lg,
    lineHeight: typography.size.lg * typography.lineHeight.tight,
    fontWeight: "900"
  },
  choiceMapText: {
    color: colors.onNightMuted,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: "700"
  },
  collapsedIdeas: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space[4],
    gap: space[2]
  },
  collapsedIdea: {
    color: colors.ink,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: "600"
  },
  finalBox: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: space[4],
    gap: space[2]
  },
  finalInput: {
    color: colors.ink,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal,
    minHeight: 76,
    padding: 0,
    textAlignVertical: "top"
  },
  count: {
    alignSelf: "flex-end",
    color: colors.inkMuted,
    fontSize: typography.size.xs,
    lineHeight: typography.size.xs * typography.lineHeight.normal,
    fontWeight: "700"
  },
  completion: {
    backgroundColor: colors.successSoft,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.success,
    padding: space[5],
    gap: space[2]
  },
  completionTitle: {
    color: colors.success,
    fontSize: typography.size.xl,
    lineHeight: typography.size.xl * typography.lineHeight.tight,
    fontWeight: "800"
  },
  completionLine: {
    color: colors.ink,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal,
    fontWeight: "600"
  },
  muted: {
    color: colors.inkMuted,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal
  }
});

const reflectionTones = [
  { soft: colors.accentSoft, ink: colors.accent },
  { soft: colors.twistSoft, ink: colors.twist },
  { soft: colors.successSoft, ink: colors.success }
] as const;
