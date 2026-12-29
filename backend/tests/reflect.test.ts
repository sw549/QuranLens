import { test } from "node:test";
import assert from "node:assert/strict";
import type Anthropic from "@anthropic-ai/sdk";
import { assertQuranLoaded, lookupPassage } from "../lib/quran.js";
// @ts-expect-error plain JavaScript build helper
import { saheehInternational } from "../scripts/saheeh.mjs";
import { handleReflect, GET } from "../api/reflect.js";

process.env.ANTHROPIC_API_KEY = "test-key";

function fakeClient(outputs: unknown[]): { client: Anthropic; calls: any[] } {
  const calls: any[] = [];
  const client = {
    beta: {
      messages: {
        create: async (params: any) => {
          calls.push(params);
          const out = outputs[Math.min(calls.length - 1, outputs.length - 1)];
          return { stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(out) }] };
        },
      },
    },
  } as unknown as Anthropic;
  return { client, calls };
}

function req(body: unknown) {
  return new Request("http://localhost/api/reflect", { method: "POST", body: JSON.stringify(body) });
}

test("verse text loads whatever the working directory is", () => {
  const cwd = process.cwd();
  process.chdir("/");
  try {
    assertQuranLoaded();
  } finally {
    process.chdir(cwd);
  }
});

test("every English verse is exactly the Saheeh International text", () => {
  const source: string[] = saheehInternational();
  let next = 0;
  for (let surah = 1; surah <= 114; surah++) {
    for (let ayah = 1; ; ayah++) {
      const passage = lookupPassage(surah, ayah, ayah);
      if (!passage) break;
      assert.equal(passage.verses[0].english, source[next++], passage.reference);
    }
  }
  assert.equal(next, 6236);
});

test("lookupPassage returns verified text and rejects bad references", () => {
  const p = lookupPassage(2, 255, 255)!;
  assert.equal(p.reference, "2:255");
  assert.equal(p.surahTransliteration, "Al-Baqarah");
  assert.match(p.verses[0].english, /^Allah - there is no deity except Him, the Ever-Living/);
  assert.equal(lookupPassage(94, 5, 6)!.reference, "94:5-6");
  assert.equal(lookupPassage(1, 7, 7)!.verses.length, 1);
  assert.equal(lookupPassage(1, 8, 8), null); // Al-Fatiha has 7 ayahs
  assert.equal(lookupPassage(115, 1, 1), null);
  assert.equal(lookupPassage(0, 1, 1), null);
  assert.equal(lookupPassage(2, 10, 9), null);
  assert.equal(lookupPassage(2, 1, 20), null); // too long
});

test("POST returns verse text from the dataset, not from the model", async () => {
  const { client, calls } = fakeClient([
    {
      photo_check: "ok",
      scene: "A tree with green leaves.",
      passages: [
        { surah: 14, ayah_start: 24, ayah_end: 25, connection: "A good word is likened to a good tree." },
        { surah: 999, ayah_start: 1, ayah_end: 1, connection: "invalid" },
      ],
      reflection: "Reflect on (14:24-25).",
    },
  ]);
  const res = await handleReflect(req({ imageBase64: "aGVsbG8=", mediaType: "image/jpeg" }), () => client);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.passages.length, 1);
  assert.equal(body.passages[0].reference, "14:24-25");
  assert.equal(body.passages[0].verses.length, 2);
  assert.equal(body.passages[0].verses[0].english, lookupPassage(14, 24, 24)!.verses[0].english);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].model, "claude-opus-5-5");
  assert.equal(calls[0].messages[0].content[0].source.data, "aGVsbG8=");
});

test("retries once when every reference is invalid", async () => {
  const { client, calls } = fakeClient([
    { photo_check: "ok", scene: "x", passages: [{ surah: 1, ayah_start: 50, ayah_end: 50, connection: "c" }], reflection: "r" },
    { photo_check: "ok", scene: "x", passages: [{ surah: 55, ayah_start: 13, ayah_end: 13, connection: "c" }], reflection: "r" },
  ]);
  const res = await handleReflect(req({ imageBase64: "aGVsbG8=" }), () => client);
  assert.equal(res.status, 200);
  assert.equal(calls.length, 2);
  assert.match(calls[1].messages[0].content[1].text, /do not exist/);
  assert.equal((await res.json()).passages[0].reference, "55:13");
});

test("gives up after two invalid attempts", async () => {
  const { client } = fakeClient([{ photo_check: "ok", scene: "x", passages: [], reflection: "r" }]);
  const res = await handleReflect(req({ imageBase64: "aGVsbG8=" }), () => client);
  assert.equal(res.status, 502);
});

test("an unsuitable photo never gets verses, even if the model sends some", async () => {
  for (const photo_check of ["violent", "sexual", "hateful", "disgusting", "self_harm", undefined]) {
    const { client, calls } = fakeClient([
      { photo_check, scene: "x", passages: [{ surah: 55, ayah_start: 13, ayah_end: 13, connection: "c" }], reflection: "r" },
    ]);
    const res = await handleReflect(req({ imageBase64: "aGVsbG8=" }), () => client);
    assert.equal(res.status, 422);
    const body = await res.json();
    assert.deepEqual(Object.keys(body).sort(), ["declined", "error"]);
    assert.equal(body.declined, true);
    assert.match(body.error, photo_check === "self_harm" ? /helpline/ : /choose something else/);
    assert.equal(calls.length, 1); // no second, paid attempt
  }
});

test("a photo the model refuses outright is declined the same way", async () => {
  const client = {
    beta: { messages: { create: async () => ({ stop_reason: "refusal", content: [] }) } },
  } as unknown as Anthropic;
  const res = await handleReflect(req({ imageBase64: "aGVsbG8=" }), () => client);
  assert.equal(res.status, 422);
  assert.equal((await res.json()).declined, true);
});

test("the photo is judged before verses are chosen", async () => {
  const { client, calls } = fakeClient([{ photo_check: "violent", scene: "", passages: [], reflection: "" }]);
  await handleReflect(req({ imageBase64: "aGVsbG8=" }), () => client);
  assert.equal(Object.keys(calls[0].output_config.format.schema.properties)[0], "photo_check");
});

test("rejects requests without a photo", async () => {
  const { client } = fakeClient([]);
  assert.equal((await handleReflect(req({}), () => client)).status, 400);
  assert.equal((await handleReflect(req({ imageBase64: "x", mediaType: "text/html" }), () => client)).status, 400);
});

test("GET health check reports whether the key is set", async () => {
  const body = await (await GET()).json();
  assert.equal(body.ok, true);
  assert.equal(body.apiKeyConfigured, true);
  assert.equal(body.quranLoaded, true);
});

test("a badly pasted API key gets a clear message", async () => {
  const { client, calls } = fakeClient([]);
  process.env.ANTHROPIC_API_KEY = "sk-ant-\u2026abc";
  try {
    const res = await handleReflect(req({ imageBase64: "aGVsbG8=" }), () => client);
    assert.equal(res.status, 500);
    assert.match((await res.json()).error, /API key/);
    assert.equal((await (await GET()).json()).apiKeyWellFormed, false);
    assert.equal(calls.length, 0);
  } finally {
    process.env.ANTHROPIC_API_KEY = "test-key";
  }
});
