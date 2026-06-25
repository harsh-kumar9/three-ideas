import { getChallenges } from "@/content/loader";
import { canonicalCompletedResponses, getDailyAvailability } from "@/domain/daily";
import { getInsightCounts } from "@/domain/insights";
import type { AppEnvelope, ChallengeResponse } from "@/domain/types";
import { getLocalDateKey } from "@/utils/dates";

export function selectActiveDraft(envelope: AppEnvelope): ChallengeResponse | undefined {
  return envelope.activeDraftId
    ? envelope.responses.find((response) => response.id === envelope.activeDraftId)
    : undefined;
}

export function selectCompletedResponses(envelope: AppEnvelope): ChallengeResponse[] {
  return canonicalCompletedResponses(envelope.responses).sort((a, b) =>
    (b.completedAt ?? "").localeCompare(a.completedAt ?? "")
  );
}

export function selectToday(envelope: AppEnvelope, todayKey = getLocalDateKey()) {
  return getDailyAvailability(getChallenges(), envelope.progress, envelope.responses, todayKey, envelope.installId);
}

export function selectInsights(envelope: AppEnvelope) {
  return getInsightCounts(envelope.responses);
}

export function selectResponse(envelope: AppEnvelope, responseId: string): ChallengeResponse | undefined {
  return envelope.responses.find((response) => response.id === responseId);
}
