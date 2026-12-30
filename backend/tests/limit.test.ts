import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import type Anthropic from "@anthropic-ai/sdk";
import { countPhoto, limitStatus, DAILY_LIMIT_PER_PERSON, DAILY_LIMIT_TOTAL } from "../lib/limit.js";
import { handleReflect } from "../api/reflect.js";

process.env.ANTHROPIC_API_KEY = "test-key";
const realFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = realFetch;
  delete process.env.KV_REST_API_URL;
  delete process.env.KV_REST_API_TOKEN;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
});

function from(ip: string, body: unknown = {}) {
  return new Request("http://localhost/api/reflect", {
    method: "POST",
    headers: { "x-real-ip": ip },
    body: JSON.stringify(body),
  });
}

/** Stands in for the Upstash REST API. */
function fakeStore() {
  process.env.KV_REST_API_URL = "https://store.test";
  process.env.KV_REST_API_TOKEN = "token";
  const counts = new Map<string, number>();
  const expires = new Map<string, number>();
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    assert.equal(url, "https://store.test/multi-exec");
    assert.equal(new Headers(init.headers).get("authorization"), "Bearer token");
    const replies = (JSON.parse(init.body as string) as [string, string, number][]).map(([cmd, key, arg]) => {
      if (cmd === "PING") return { result: "PONG" };
      if (cmd === "EXPIRE") return expires.set(key, arg), { result: 1 };
      counts.set(key, (counts.get(key) ?? 0) + 1);
      return { result: counts.get(key) };
    });
    return Response.json(replies);
  }) as typeof fetch;
  return { counts, expires };
}

test("one person is stopped at their limit without using up everyone's, and starts again the next day", async () => {
  const { counts, expires } = fakeStore();
  const today = new Date("2027-01-01T12:00:00Z");
  for (let i = 0; i < DAILY_LIMIT_PER_PERSON; i++) assert.equal(await countPhoto(from("1.1.1.1"), today), null);
  for (let i = 0; i < 5; i++) assert.equal(await countPhoto(from("1.1.1.1"), today), "person");
  assert.equal(counts.get("quranlens:2027-01-01:total"), DAILY_LIMIT_PER_PERSON);
  assert.equal(await countPhoto(from("2.2.2.2"), today), null);
  assert.equal(await countPhoto(from("1.1.1.1"), new Date("2027-01-02T12:00:00Z")), null);
  for (const key of counts.keys()) {
    assert.ok(!key.includes("1.1.1.1"));
    assert.equal(expires.get(key), 86400);
  }
});

test("everyone together is stopped at the total limit", async () => {
  fakeStore();
  const day = new Date("2027-01-03T12:00:00Z");
  for (let i = 0; i < DAILY_LIMIT_TOTAL; i++) assert.equal(await countPhoto(from(`10.0.0.${i}`), day), null);
  assert.equal(await countPhoto(from("10.0.1.1"), day), "total");
});

test("still limits when the store is missing or down", async () => {
  assert.equal(await limitStatus(), "basic");
  const day = new Date("2027-01-04T12:00:00Z");
  for (let i = 0; i < DAILY_LIMIT_PER_PERSON; i++) await countPhoto(from("3.3.3.3"), day);
  assert.equal(await countPhoto(from("3.3.3.3"), day), "person");

  fakeStore();
  assert.equal(await limitStatus(), "shared");
  globalThis.fetch = async () => new Response("down", { status: 500 });
  assert.equal(await limitStatus(), "error");
  for (let i = 0; i < DAILY_LIMIT_PER_PERSON; i++) assert.equal(await countPhoto(from("4.4.4.4"), day), null);
  assert.equal(await countPhoto(from("4.4.4.4"), day), "person");
});

test("a photo over the limit gets a clear message and never reaches Claude; bad requests aren't counted", async () => {
  const { counts } = fakeStore();
  let calls = 0;
  const client = {
    beta: { messages: { create: async () => (calls++, { stop_reason: "refusal", content: [] }) } },
  } as unknown as Anthropic;
  await handleReflect(from("5.5.5.5"), () => client);
  assert.equal(counts.size, 0);
  const photo = { imageBase64: "aGVsbG8=" };
  for (let i = 0; i < DAILY_LIMIT_PER_PERSON; i++) await handleReflect(from("5.5.5.5", photo), () => client);
  const res = await handleReflect(from("5.5.5.5", photo), () => client);
  assert.equal(res.status, 429);
  assert.match((await res.json()).error, /today's limit of 20 photos/);
  assert.equal(calls, DAILY_LIMIT_PER_PERSON);
});

test("finds a store connected from Upstash's side, which uses other setting names", async () => {
  fakeStore();
  process.env.UPSTASH_REDIS_REST_URL = process.env.KV_REST_API_URL;
  process.env.UPSTASH_REDIS_REST_TOKEN = process.env.KV_REST_API_TOKEN;
  delete process.env.KV_REST_API_URL;
  delete process.env.KV_REST_API_TOKEN;
  assert.equal(await limitStatus(), "shared");
});
