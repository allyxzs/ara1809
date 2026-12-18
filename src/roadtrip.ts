// roadtrip.ts — core of ARA 1809 Road Trip Itinerary Builder.
// Packs route legs into days under driving limits, inserts rest days,
// flags long legs / tight days and estimates fuel. Pure and testable.

export class RoadTripError extends Error {}

export interface Stop { name: string; kmFromPrev: number; scenic?: number; restDays?: number }
export interface RouteInput {
  startDate?: string; avgSpeedKmh?: number; maxDriveMinutesPerDay?: number;
  maxKmPerDay?: number; fuelLitersPer100Km?: number; fuelPricePerLiter?: number;
  stops: Stop[];
}
export interface Leg { from: string; to: string; km: number; driveMinutes: number }
export interface Day {
  day: number; date: string; from: string; to: string; legs: Leg[];
  km: number; driveMinutes: number; rest: boolean; isFinal: boolean;
  scenicAvg: number; warnings: string[];
}

const round1 = (v: number) => Math.round(v * 10) / 10;
const round2 = (v: number) => Math.round(v * 100) / 100;

function num(v: unknown, field: string, def: number, min: number, max: number): number {
  const x = v === undefined || v === null ? def : Number(v);
  if (!Number.isFinite(x) || x < min || x > max)
    throw new RoadTripError(field + " must be a number between " + min + " and " + max);
  return x;
}

export function validateStops(raw: unknown): Stop[] {
  if (!Array.isArray(raw) || raw.length < 2)
    throw new RoadTripError("stops must be an array with at least 2 stops");
  return raw.map((s, i) => {
    const o = (s ?? {}) as Record<string, unknown>;
    const name = String(o.name ?? "").trim();
    if (!name) throw new RoadTripError("stops[" + i + "].name is required");
    const km = num(o.kmFromPrev, "stops[" + i + "].kmFromPrev", i === 0 ? 0 : NaN, 0, 5000);
    if (i > 0 && km <= 0) throw new RoadTripError("stops[" + i + "].kmFromPrev must be > 0");
    const scenic = num(o.scenic, "stops[" + i + "].scenic", 3, 1, 5);
    const restDays = Math.round(num(o.restDays, "stops[" + i + "].restDays", 0, 0, 14));
    return { name, kmFromPrev: km, scenic, restDays };
  });
}

function addDays(iso: string, days: number): string {
  const d = new Date(iso + "T12:00:00Z");
  if (Number.isNaN(d.getTime())) throw new RoadTripError("startDate must be YYYY-MM-DD");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function planRoute(raw: unknown) {
  const input = (raw ?? {}) as Record<string, unknown>;
  const stops = validateStops(input.stops);
  const startDate = typeof input.startDate === "string" ? input.startDate : "2026-12-18";
  const avgSpeedKmh = num(input.avgSpeedKmh, "avgSpeedKmh", 80, 10, 160);
  const maxDrive = num(input.maxDriveMinutesPerDay, "maxDriveMinutesPerDay", 360, 30, 900);
  const maxKm = num(input.maxKmPerDay, "maxKmPerDay", 520, 20, 2000);
  const fuelPer100 = num(input.fuelLitersPer100Km, "fuelLitersPer100Km", 8, 1, 40);
  const fuelPrice = num(input.fuelPricePerLiter, "fuelPricePerLiter", 1.6, 0, 100);

  const legs: (Leg & { scenic: number; restDays: number })[] = [];
  for (let i = 1; i < stops.length; i++) {
    const km = stops[i].kmFromPrev;
    legs.push({ from: stops[i - 1].name, to: stops[i].name, km,
      driveMinutes: Math.round((km / avgSpeedKmh) * 60),
      scenic: stops[i].scenic ?? 3, restDays: stops[i].restDays ?? 0 });
  }

  const days: Day[] = [];
  let cur: Day | null = null;
  const openDay = (from: string): Day => ({
    day: days.length + 1, date: addDays(startDate, days.length), from, to: from,
    legs: [], km: 0, driveMinutes: 0, rest: false, isFinal: false, scenicAvg: 0, warnings: [],
  });
  const closeDay = () => { if (cur) { days.push(cur); cur = null; } };

  for (const leg of legs) {
    if (!cur) cur = openDay(leg.from);
    if (cur.legs.length > 0 &&
        (cur.driveMinutes + leg.driveMinutes > maxDrive || cur.km + leg.km > maxKm)) {
      closeDay();
      cur = openDay(leg.from);
    }
    cur.legs.push({ from: leg.from, to: leg.to, km: leg.km, driveMinutes: leg.driveMinutes });
    cur.km += leg.km;
    cur.driveMinutes += leg.driveMinutes;
    cur.to = leg.to;
    if (leg.km > maxKm || leg.driveMinutes > maxDrive) cur.warnings.push("long_leg");
    if (leg.restDays > 0 && leg.to !== stops[stops.length - 1].name) {
      closeDay();
      for (let r = 0; r < leg.restDays; r++) {
        const rest = openDay(leg.to);
        rest.rest = true;
        days.push(rest);
      }
    }
  }
  closeDay();
  if (days.length) days[days.length - 1].isFinal = true;

  const scenicOf = new Map(stops.map((s) => [s.name, s.scenic ?? 3]));
  for (const d of days) {
    d.scenicAvg = d.legs.length
      ? round1(d.legs.reduce((a, l) => a + (scenicOf.get(l.to) ?? 3), 0) / d.legs.length) : 0;
    if (!d.rest && (d.driveMinutes > 0.9 * maxDrive || d.km > 0.9 * maxKm) &&
        !d.warnings.includes("long_leg")) d.warnings.push("tight_day");
  }

  const driving = days.filter((d) => !d.rest);
  const totalKm = legs.reduce((a, l) => a + l.km, 0);
  const totalDrive = legs.reduce((a, l) => a + l.driveMinutes, 0);
  const warnings = [...new Set(days.flatMap((d) => d.warnings))];
  if (driving.length >= 4 && days.every((d) => !d.rest)) warnings.push("no_rest_day");
  const recommendations: string[] = [];
  if (warnings.includes("long_leg")) recommendations.push("split_long_leg");
  if (warnings.includes("tight_day")) recommendations.push("keep_tight_flexible");
  if (warnings.includes("no_rest_day")) recommendations.push("add_rest_day");
  recommendations.push("book_overnights", "check_fuel_stops");

  const fuelLiters = round1((totalKm * fuelPer100) / 100);
  return {
    agente: "ara1809", referenceDate: startDate,
    input: { startDate, avgSpeedKmh, maxDriveMinutesPerDay: maxDrive, maxKmPerDay: maxKm,
             fuelLitersPer100Km: fuelPer100, fuelPricePerLiter: fuelPrice, stops },
    days,
    summary: {
      totalKm, totalDriveMinutes: totalDrive, totalDays: days.length,
      drivingDays: driving.length, restDays: days.length - driving.length,
      longestDayKm: Math.max(...driving.map((d) => d.km)),
      avgKmPerDrivingDay: Math.round(totalKm / driving.length),
      fuelLiters, fuelCost: round2(fuelLiters * fuelPrice),
      overnightStops: driving.filter((d) => !d.isFinal).map((d) => d.to),
      warnings, recommendations,
    },
  };
}

export const DEMO_INPUT: RouteInput = {
  "startDate": "2026-12-18",
  "avgSpeedKmh": 80,
  "maxDriveMinutesPerDay": 360,
  "maxKmPerDay": 520,
  "fuelLitersPer100Km": 8,
  "fuelPricePerLiter": 1.6,
  "stops": [
    {
      "name": "Aurora Bay",
      "kmFromPrev": 0,
      "scenic": 3
    },
    {
      "name": "Palm Junction",
      "kmFromPrev": 180,
      "scenic": 4
    },
    {
      "name": "Coral Cliffs",
      "kmFromPrev": 240,
      "scenic": 5,
      "restDays": 1
    },
    {
      "name": "Dune Town",
      "kmFromPrev": 310,
      "scenic": 3
    },
    {
      "name": "Lagoon Port",
      "kmFromPrev": 150,
      "scenic": 4
    },
    {
      "name": "Sunset Cape",
      "kmFromPrev": 390,
      "scenic": 5
    }
  ]
};

export function demoPlan() { return planRoute(DEMO_INPUT); }

export function fmtMin(m: number): string {
  const h = Math.floor(m / 60), r = m % 60;
  return h > 0 ? h + "h" + (r ? " " + String(r).padStart(2, "0") + "m" : "") : r + "m";
}

const TITLES: Record<string, string> = {
  en: "ARA 1809 — Road Trip Itinerary Builder (demo, 2026-12-18)",
  pt: "ARA 1809 — Planejador de Roteiro de Estrada (demo, 2026-12-18)",
  es: "ARA 1809 — Planificador de Ruta por Carretera (demo, 2026-12-18)",
};

export function report(plan: ReturnType<typeof planRoute>, lang = "en"): string {
  const lines = [TITLES[lang] ?? TITLES.en];
  for (const d of plan.days) {
    if (d.rest) { lines.push("- Day " + d.day + " " + d.date + "  rest at " + d.from); continue; }
    lines.push("- Day " + d.day + " " + d.date + "  " + d.from + " -> " + d.to +
      "  " + d.km + " km  " + fmtMin(d.driveMinutes) + " driving" +
      (d.isFinal ? "  (finish)" : "  overnight " + d.to) +
      (d.warnings.length ? "  [" + d.warnings.join(", ") + "]" : ""));
  }
  const s = plan.summary;
  lines.push(s.totalKm + " km · " + s.totalDays + " days (" + s.drivingDays + " driving, " +
    s.restDays + " rest) · longest day " + s.longestDayKm + " km · fuel " +
    s.fuelLiters.toFixed(1) + " L · cost " + s.fuelCost.toFixed(2) +
    (s.warnings.length ? " · warnings: " + s.warnings.join(", ") : " · no warnings"));
  return lines.join("\n") + "\n";
}
