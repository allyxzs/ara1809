import { test } from "node:test";
import assert from "node:assert/strict";
import { criarServidor } from "../src/servidor.ts";
import { DEMO_INPUT } from "../src/roadtrip.ts";

async function withServer(fn: (base: string) => Promise<void>) {
  const server = criarServidor();
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const addr = server.address() as { port: number };
  try { await fn("http://127.0.0.1:" + addr.port); }
  finally { server.close(); }
}

test("health, demo, plan and page over HTTP", async () => {
  await withServer(async (base) => {
    const health = await (await fetch(base + "/api/health")).json();
    assert.deepEqual(health, { ok: true, agente: "ara1809", porta: 18090 });
    const demo = await (await fetch(base + "/api/demo")).json();
    assert.equal(demo.summary.totalKm, 1270);
    const res = await fetch(base + "/api/plan", { method: "POST",
      headers: { "content-type": "application/json" }, body: JSON.stringify(DEMO_INPUT) });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).summary.totalDays, 4);
    const bad = await fetch(base + "/api/plan", { method: "POST",
      headers: { "content-type": "application/json" }, body: "{}" });
    assert.equal(bad.status, 400);
    const page = await (await fetch(base + "/")).text();
    assert.ok(page.includes("ARA 1809"));
    assert.equal((await fetch(base + "/nope")).status, 404);
  });
});
