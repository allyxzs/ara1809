import { test } from "node:test";
import assert from "node:assert/strict";
import { planRoute, demoPlan, validateStops, RoadTripError, DEMO_INPUT } from "../src/roadtrip.ts";
import { gerarGrafico } from "../src/grafico.ts";

test("demo packs legs into 3 driving days + 1 rest day", () => {
  const p = demoPlan();
  assert.equal(p.summary.totalKm, 1270);
  assert.equal(p.summary.totalDays, 4);
  assert.equal(p.summary.drivingDays, 3);
  assert.equal(p.summary.restDays, 1);
  assert.deepEqual(p.days.map((d) => d.km), [420, 0, 460, 390]);
  assert.deepEqual(p.days.map((d) => d.date),
    ["2026-12-18", "2026-12-19", "2026-12-20", "2026-12-21"]);
  assert.deepEqual(p.summary.overnightStops, ["Coral Cliffs", "Lagoon Port"]);
  assert.equal(p.days[3].isFinal, true);
});

test("demo fuel, longest day and tight-day warning", () => {
  const s = demoPlan().summary;
  assert.equal(s.longestDayKm, 460);
  assert.equal(s.avgKmPerDrivingDay, 423);
  assert.equal(s.fuelLiters, 101.6);
  assert.equal(s.fuelCost, 162.56);
  assert.deepEqual(s.warnings, ["tight_day"]);
  assert.ok(s.recommendations.includes("keep_tight_flexible"));
});

test("tighter limits split the route into more days", () => {
  const p = planRoute({ ...DEMO_INPUT, maxKmPerDay: 300, maxDriveMinutesPerDay: 300 });
  assert.ok(p.summary.drivingDays >= 5);
  for (const d of p.days) if (!d.rest && !d.warnings.includes("long_leg"))
    assert.ok(d.km <= 300, "day km within limit");
});

test("a single leg over the limit is flagged long_leg", () => {
  const p = planRoute({ maxKmPerDay: 300, stops: [
    { name: "A", kmFromPrev: 0 }, { name: "B", kmFromPrev: 450 }] });
  assert.ok(p.summary.warnings.includes("long_leg"));
  assert.ok(p.summary.recommendations.includes("split_long_leg"));
});

test("four driving days without rest warns no_rest_day", () => {
  const stops = [{ name: "S0", kmFromPrev: 0 }];
  for (let i = 1; i <= 4; i++) stops.push({ name: "S" + i, kmFromPrev: 400 });
  const p = planRoute({ maxKmPerDay: 450, maxDriveMinutesPerDay: 400, stops });
  assert.equal(p.summary.drivingDays, 4);
  assert.ok(p.summary.warnings.includes("no_rest_day"));
});

test("validation rejects bad input", () => {
  assert.throws(() => validateStops([{ name: "A", kmFromPrev: 0 }]), RoadTripError);
  assert.throws(() => planRoute({ stops: [
    { name: "A", kmFromPrev: 0 }, { name: "B", kmFromPrev: 0 }] }), RoadTripError);
  assert.throws(() => planRoute({ avgSpeedKmh: 5, stops: DEMO_INPUT.stops }), RoadTripError);
  assert.throws(() => planRoute({ stops: [
    { name: "A", kmFromPrev: 0 }, { name: "B", kmFromPrev: 10, scenic: 9 }] }), RoadTripError);
});

test("chart is deterministic and shows the demo days", () => {
  assert.equal(gerarGrafico(), gerarGrafico());
  assert.ok(gerarGrafico().includes("420 km"));
  assert.ok(gerarGrafico().includes("Coral Cliffs"));
});
