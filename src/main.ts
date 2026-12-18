// main.ts — CLI of ARA 1809 Road Trip Itinerary Builder.
//
//   bin/ara1809 demo [--json] [--lang en|pt|es]
//   bin/ara1809 plan exemplo/rota.json [--json]
//   bin/ara1809 grafico [file.svg]
//   bin/ara1809 serve [--porta 18090]
//   bin/ara1809 --version

import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { planRoute, demoPlan, report, RoadTripError } from "./roadtrip.ts";
import { gerarGrafico } from "./grafico.ts";
import { servir, PORTA_PADRAO, VERSAO } from "./servidor.ts";

export { VERSAO };

const AJUDA = [
  "ARA 1809 · Road Trip Itinerary Builder " + VERSAO,
  "Mile markers for every day — local and private.",
  "",
  "Turns stops with distances into a day-by-day itinerary under your",
  "driving limits (minutes and km per day), with rest days, long-leg /",
  "tight-day warnings and a fuel estimate. No live traffic or maps:",
  "it reasons over the numbers you give it.",
  "",
  "Usage:",
  "  ./bin/ara1809 demo                          offline demo (fictional route)",
  "  ./bin/ara1809 demo --json                   the same demo as JSON",
  "  ./bin/ara1809 plan exemplo/rota.json        plan a route from JSON",
  "  ./bin/ara1809 grafico [out.svg]             chart SVG (stdout if no file)",
  "  ./bin/ara1809 serve                         page at http://127.0.0.1:" + PORTA_PADRAO + "/",
  "  ./bin/ara1809 --version                     version",
  "  --lang en|pt|es                             demo/report title language",
  "",
  "Input JSON: {stops:[{name, kmFromPrev, scenic?, restDays?}, ...],",
  "  startDate?, avgSpeedKmh?, maxDriveMinutesPerDay?, maxKmPerDay?,",
  "  fuelLitersPer100Km?, fuelPricePerLiter?}",
].join("\n");

function opcao(args: string[], nome: string): string | undefined {
  const i = args.indexOf(nome);
  return i >= 0 ? args[i + 1] : undefined;
}

export function main(argv: string[]): number {
  const [cmd, ...rest] = argv;
  const lang = opcao(rest, "--lang") ?? "en";
  try {
    if (!["en", "pt", "es"].includes(lang)) throw new RoadTripError("--lang must be en, pt or es");
    if (cmd === "--version" || cmd === "-v" || cmd === "version") {
      console.log("ara1809 " + VERSAO);
    } else if (cmd === undefined || cmd === "help" || cmd === "--help" || cmd === "-h") {
      console.log(AJUDA);
    } else if (cmd === "demo") {
      const demo = demoPlan();
      console.log(rest.includes("--json") ? JSON.stringify(demo, null, 2) : report(demo, lang).trimEnd());
    } else if (cmd === "plan" || cmd === "planejar") {
      const file = rest.find((x) => !x.startsWith("--") && x !== lang);
      if (!file) throw new RoadTripError("usage: ara1809 plan <route.json> [--json]");
      let parsed: unknown;
      try { parsed = JSON.parse(readFileSync(file, "utf-8")); }
      catch (e) { throw new RoadTripError("could not read JSON from " + file + ": " + (e as Error).message); }
      const plan = planRoute(parsed);
      console.log(rest.includes("--json") ? JSON.stringify(plan, null, 2) : report(plan, lang).trimEnd());
    } else if (cmd === "grafico") {
      const svg = gerarGrafico();
      const file = rest.find((x) => !x.startsWith("--"));
      if (file) { writeFileSync(file, svg); console.log("wrote " + file); }
      else process.stdout.write(svg);
    } else if (cmd === "serve") {
      const porta = Number(opcao(rest, "--porta") ?? opcao(rest, "--port") ?? PORTA_PADRAO);
      if (!Number.isInteger(porta) || porta < 1 || porta > 65535)
        throw new RoadTripError("--porta must be an integer 1..65535");
      servir(porta);
    } else {
      console.error("unknown command: " + cmd + "\n\n" + AJUDA);
      return 2;
    }
    return 0;
  } catch (e) {
    console.error("error: " + (e instanceof Error ? e.message : String(e)));
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
