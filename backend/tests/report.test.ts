import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { POST } from "../api/report.js";
import { DAILY_REPORTS_PER_PERSON } from "../lib/limit.js";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
  delete process.env.KV_REST_API_URL;
  delete process.env.KV_REST_API_TOKEN;
});

const good = { reason: "offensive", references: ["2:255"], text: "words" };
const send = (body: unknown) =>
  POST(new Request("http://localhost/api/report", { method: "POST", headers: { "x-real-ip": "1.2.3.4" }, body: JSON.stringify(body) }));

test("a report is saved for 90 days, up to a daily limit", async () => {
  process.env.KV_REST_API_URL = "https://store.test";
  process.env.KV_REST_API_TOKEN = "token";
  const saved: (string | number)[][] = [];
  let count = 0;
  globalThis.fetch = (async (_url: string, init: RequestInit) => {
    const commands = JSON.parse(init.body as string) as (string | number)[][];
    saved.push(...commands.filter(([name]) => name === "SET"));
    return Response.json(commands.map(([name]) => ({ result: name === "INCR" ? ++count : 1 })));
  }) as typeof fetch;

  assert.equal((await send({ ...good, text: "x".repeat(9000), photo: "secret" })).status, 200);
  const [, key, value, ex, seconds] = saved[0];
  assert.match(String(key), /^quranlens:report:/);
  assert.deepEqual(JSON.parse(String(value)), { ...good, text: "x".repeat(6000) });
  assert.deepEqual([ex, seconds], ["EX", 90 * 24 * 60 * 60]);

  for (let i = 1; i < DAILY_REPORTS_PER_PERSON; i++) assert.equal((await send(good)).status, 200);
  assert.equal((await send(good)).status, 429);
});

test("a report that can't be kept is not called sent", async () => {
  assert.equal((await send(good)).status, 503);
});

test("bad reports are refused", async () => {
  for (const body of [null, {}, { ...good, reason: "nope" }, { ...good, references: "2:255" }]) {
    assert.equal((await send(body)).status, 400);
  }
});
