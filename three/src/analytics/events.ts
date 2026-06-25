import type { AdaptationAction, ChallengeStage, ChoiceSource } from "@/domain/types";

export type AnalyticsEventName =
  | "app_open"
  | "app_backgrounded"
  | "screen_view"
  | "challenge_start"
  | "draft_resume"
  | "draft_reset"
  | "nudge_viewed"
  | "stage_transition"
  | "choice_locked"
  | "twist_revealed"
  | "adaptation_selected"
  | "challenge_completed"
  | "settings_changed"
  | "reminder_permission_result"
  | "feedback_started"
  | "data_export_started"
  | "local_data_deleted";

export interface AnalyticsEventProperties {
  screen?: "today" | "play" | "trail" | "trail_detail" | "settings" | "privacy" | "support" | undefined;
  challengeId?: string | undefined;
  challengeSequence?: number | undefined;
  mode?: "canonical" | "practice" | undefined;
  appState?: "active" | "inactive" | "background" | "unknown" | "extension" | undefined;
  hasActiveDraft?: boolean | undefined;
  activeDraftStage?: ChallengeStage | undefined;
  activeDraftMode?: "canonical" | "practice" | undefined;
  resetUsed?: boolean | undefined;
  responseCount?: number | undefined;
  fromStage?: ChallengeStage | undefined;
  toStage?: ChallengeStage | undefined;
  nudgeId?: string | undefined;
  nudgeCount?: number | undefined;
  selectedIdeaIndex?: 0 | 1 | 2 | undefined;
  selectedIdeaSource?: ChoiceSource | undefined;
  reasonId?: string | undefined;
  adaptationAction?: AdaptationAction | undefined;
  reflectionSelected?: boolean | undefined;
  reflectionId?: string | undefined;
  durationMs?: number | undefined;
  currentStreak?: number | undefined;
  totalCanonicalCompletions?: number | undefined;
  setting?: "analytics" | "haptics" | "reduced_motion" | "reminder" | "developer_mode" | undefined;
  enabled?: boolean | undefined;
  permissionGranted?: boolean | undefined;
  source?: "today" | "trail" | "trail_detail" | "settings" | "developer" | "auto" | undefined;
}
