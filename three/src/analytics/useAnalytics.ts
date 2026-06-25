import { useCallback } from "react";
import { useAppState } from "@/state/AppProvider";
import { trackAnalytics } from "./client";
import type { AnalyticsEventName, AnalyticsEventProperties } from "./events";

export function useAnalytics() {
  const { envelope } = useAppState();

  return useCallback(
    (event: AnalyticsEventName, properties: AnalyticsEventProperties = {}) => {
      void trackAnalytics(envelope, event, properties);
    },
    [envelope]
  );
}
