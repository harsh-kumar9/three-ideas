import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from "react";
import type { MutableRefObject } from "react";
import { AppState } from "react-native";
import type { AppStateStatus } from "react-native";
import { flushAnalytics, trackAnalytics } from "@/analytics/client";
import { buildLifecycleProperties, shouldTrackAppOpen, type AnalyticsAppState } from "@/analytics/lifecycle";
import type { AppEnvelope } from "@/domain/types";
import { loadEnvelope, saveEnvelope } from "@/storage/repository";
import { createInitialEnvelope } from "./initialState";
import { appReducer, type AppAction } from "./reducer";

interface AppContextValue {
  envelope: AppEnvelope;
  loaded: boolean;
  storageError?: string;
  dispatch: (action: AppAction) => void;
  flush: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const [storageError, setStorageError] = useState<string | undefined>();
  const [envelope, dispatchBase] = useReducer(appReducer, undefined, () => createInitialEnvelope());
  const latestEnvelope = useRef(envelope);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const initialAppOpenTracked = useRef(false);
  const lastAppOpenTrackedAt = useRef<number | undefined>(undefined);
  const appState = useRef<AppStateStatus>(AppState.currentState);

  useEffect(() => {
    latestEnvelope.current = envelope;
  }, [envelope]);

  useEffect(() => {
    let mounted = true;
    loadEnvelope()
      .then((loadedEnvelope) => {
        if (!mounted) return;
        dispatchBase({ type: "LOAD_ENVELOPE", envelope: loadedEnvelope });
      })
      .catch((error: unknown) => {
        if (mounted) setStorageError(error instanceof Error ? error.message : "Could not load saved progress.");
      })
      .finally(() => {
        if (mounted) setLoaded(true);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const flush = useCallback(async () => {
    if (!loaded) return;
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = undefined;
    }
    try {
      await saveEnvelope(latestEnvelope.current);
      setStorageError(undefined);
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : "Could not save progress.");
    }
  }, [loaded]);

  useEffect(() => {
    if (!loaded) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      void flush();
    }, 320);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [envelope, flush, loaded]);

  useEffect(() => {
    if (!loaded || initialAppOpenTracked.current) return;
    initialAppOpenTracked.current = true;
    trackAppOpenIfNeeded(envelope, lastAppOpenTrackedAt);
  }, [envelope, loaded]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (status: AppStateStatus) => {
      const previousStatus = appState.current;
      appState.current = status;
      if (previousStatus === "active" && status !== "active") {
        const snapshot = latestEnvelope.current;
        void trackAnalytics(
          snapshot,
          "app_backgrounded",
          buildLifecycleProperties(snapshot, normalizeAppStateStatus(status))
        );
      }
      if (previousStatus !== "active" && status === "active") {
        trackAppOpenIfNeeded(latestEnvelope.current, lastAppOpenTrackedAt);
      }
      if (status !== "active") {
        void flush();
        void flushAnalytics(latestEnvelope.current);
      }
    });
    return () => subscription.remove();
  }, [flush]);

  const dispatch = useCallback((action: AppAction) => {
    dispatchBase(action);
  }, []);

  const value = useMemo(
    () => ({
      envelope,
      loaded,
      ...(storageError ? { storageError } : {}),
      dispatch,
      flush
    }),
    [dispatch, envelope, flush, loaded, storageError]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

function normalizeAppStateStatus(status: AppStateStatus): AnalyticsAppState {
  if (status === "active" || status === "inactive" || status === "background") return status;
  if (status === "extension") return "extension";
  return "unknown";
}

function trackAppOpenIfNeeded(envelope: AppEnvelope, lastTrackedAt: MutableRefObject<number | undefined>) {
  const nowMs = Date.now();
  if (!shouldTrackAppOpen(lastTrackedAt.current, nowMs)) return;
  lastTrackedAt.current = nowMs;
  void trackAnalytics(envelope, "app_open");
}

export function useAppState() {
  const value = useContext(AppContext);
  if (!value) {
    throw new Error("useAppState must be used inside AppProvider");
  }
  return value;
}
