import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = path.resolve(__dirname, "..");
const script = path.join(root, "scripts", "analyze-beta-events.mjs");
const fixture = path.join(root, "test", "fixtures", "beta-events.ndjson");

describe("beta event analysis", () => {
  it("summarizes product-learning thresholds from exported events", () => {
    const output = execFileSync("node", [script, fixture, "--json"], {
      cwd: root,
      encoding: "utf8"
    });
    const report = JSON.parse(output);

    expect(report.metrics).toMatchObject({
      testersObserved: 4,
      starters: 3,
      reachedChoose: 2,
      completed: 1,
      dataExportStarted: 0,
      localDataDeleted: 0
    });
    expect(report.metrics.firstSessionCompletionRate).toBeCloseTo(1 / 3);
    expect(report.metrics.dropBeforeChooseRate).toBeCloseTo(1 / 3);
    expect(report.metrics.nudgeBeforeChooseRate).toBeCloseTo(1 / 3);
    expect(report.metrics.backgroundDuringIdeateBeforeChooseRate).toBeCloseTo(1 / 3);
    expect(report.metrics.medianFirstCompletionMinutes).toBeCloseTo(3.5);
    expect(report.metrics.draftResumeRate).toBeCloseTo(1 / 3);
    expect(report.metrics.draftResetRate).toBeCloseTo(1 / 3);
    expect(report.metrics.completedWithNextDayOpen).toBe(1);
    expect(report.metrics.nextDayOpenAfterCompletionRate).toBeCloseTo(1);
    expect(report.privacy.ok).toBe(true);
    expect(report.thresholds.some((threshold: { ok: boolean }) => !threshold.ok)).toBe(true);
  });

  it("fails strict analysis when learning thresholds are crossed", () => {
    const result = spawnSync("node", [script, fixture, "--strict"], {
      cwd: root,
      encoding: "utf8"
    });

    expect(result.status).toBe(1);
    expect(result.stdout).toContain("REVIEW First-session completion");
  });

  it("fails when exported analytics include forbidden written-answer keys", () => {
    const directory = mkdtempSync(path.join(tmpdir(), "three-beta-events-"));
    const leakPath = path.join(directory, "events.ndjson");
    writeFileSync(
      leakPath,
      [
        JSON.stringify({
          event: "app_open",
          distinct_id: "tester-private",
          timestamp: "2026-06-24T12:00:00.000Z",
          properties: { ideaText: "private answer" }
        })
      ].join("\n")
    );

    const result = spawnSync("node", [script, leakPath], {
      cwd: root,
      encoding: "utf8"
    });

    expect(result.status).toBe(1);
    expect(result.stdout).toContain("FAIL Forbidden analytics property keys found: ideaText");
  });
});
