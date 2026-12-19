import assert from "node:assert/strict";
import test from "node:test";
import {
  computeRollingStats,
  getAnalyticsBreakdown,
  getDashboardPrediction,
  type CycleLogEntry,
} from "../lib/cycle-math.ts";

const sampleLogs: CycleLogEntry[] = [
  {
    id: "1",
    startDate: "2026-09-01T00:00:00.000Z",
    endDate: "2026-09-05T00:00:00.000Z",
    flowIntensity: "MEDIUM",
    symptoms: ["Cramps", "Fatigue"],
    notes: null,
  },
  {
    id: "2",
    startDate: "2026-09-29T00:00:00.000Z",
    endDate: "2026-10-03T00:00:00.000Z",
    flowIntensity: "HEAVY",
    symptoms: ["Cramps", "Headache"],
    notes: null,
  },
  {
    id: "3",
    startDate: "2026-10-28T00:00:00.000Z",
    endDate: "2026-11-01T00:00:00.000Z",
    flowIntensity: "MEDIUM",
    symptoms: ["Bloating"],
    notes: null,
  },
  {
    id: "4",
    startDate: "2026-11-25T00:00:00.000Z",
    endDate: "2026-11-29T00:00:00.000Z",
    flowIntensity: "LIGHT",
    symptoms: ["Cramps"],
    notes: null,
  },
];

test("computeRollingStats calculates averages accurately", () => {
  const stats = computeRollingStats(sampleLogs, 28, 5);
  assert.equal(stats.completedCycleCount, 3);
  // Intervals: 28, 29, 28 -> avg 28.33 -> rounded 28
  assert.equal(stats.averageCycleLength, 28);
  assert.equal(stats.averagePeriodLength, 5);
});

test("getDashboardPrediction computes cycle day, phase, and next period", () => {
  const ref = new Date("2026-12-08T12:00:00.000Z");
  const pred = getDashboardPrediction(sampleLogs, ref, 28, 5);
  assert.equal(pred.hasLogs, true);
  // Nov 25 to Dec 8 inclusive = Day 14
  assert.equal(pred.currentCycleDay, 14);
  assert.equal(pred.currentPhase, "OVULATION");
  assert.equal(pred.daysUntilNextPeriod, 15);
});

test("getAnalyticsBreakdown handles 3M, 6M, and sparse data", () => {
  const ref = new Date("2026-12-18T00:00:00.000Z");
  const breakdown6M = getAnalyticsBreakdown(sampleLogs, "6M", ref, 28, 5);
  assert.equal(breakdown6M.hasSufficientData, true);
  assert.equal(breakdown6M.cycleCount, 3);
  assert.equal(breakdown6M.shortestCycle, 28);
  assert.equal(breakdown6M.longestCycle, 29);
  assert.equal(breakdown6M.topSymptoms[0].symptom, "Cramps");
  assert.equal(breakdown6M.topSymptoms[0].count, 3);

  const sparse = getAnalyticsBreakdown([sampleLogs[3]], "3M", ref, 28, 5);
  assert.equal(sparse.hasSufficientData, false);
  assert.equal(sparse.regularityLabel, "Insufficient Data");
});
