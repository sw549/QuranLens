import { createHash } from "node:crypto";

/** Photos one person (one internet address) can send per day. */
export const DAILY_LIMIT_PER_PERSON = 20;
/** Photos everyone together can send per day. This caps what a day can cost. */
export const DAILY_LIMIT_TOTAL = 100;

const DAY_SECONDS = 24 * 60 * 60;

// Counts used when no shared store is set up, or it can't be reached. Each running copy of the
// server has its own, and they reset on restart, so this only slows abuse down.
const local = new Map<string, number>();
let localDay = "";

function store(): { url: string; token: string } | null {
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  return url && token ? { url, token } : null;
}

/** Runs commands on the free Upstash Redis store connected in Vercel. */
async function redis(commands: (string | number)[][]): Promise<unknown[]> {
  const { url, token } = store()!;
  const res = await fetch(`${url}/multi-exec`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
    body: JSON.stringify(commands),
    signal: AbortSignal.timeout(2000),
  });
  if (!res.ok) throw new Error(`Usage store replied ${res.status}`);
  const replies = (await res.json()) as { result?: unknown; error?: string }[];
  return replies.map((r) => {
    if (r.error) throw new Error(`Usage store error: ${r.error}`);
    return r.result;
  });
}

async function increment(day: string, name: string): Promise<number> {
  const key = `quranlens:${day}:${name}`;
  if (store()) {
    try {
      const [count] = await redis([["INCR", key], ["EXPIRE", key, DAY_SECONDS]]);
      if (typeof count === "number") return count;
      throw new Error("Usage store sent an unexpected reply");
    } catch (err) {
      console.error("Usage store unavailable, counting on this server only", err);
    }
  }
  if (localDay !== day) {
    local.clear();
    localDay = day;
  }
  const count = (local.get(key) ?? 0) + 1;
  local.set(key, count);
  return count;
}

/** Counts this photo. Returns which limit it went over, or null if it is allowed. */
export async function countPhoto(request: Request, now = new Date()): Promise<"person" | "total" | null> {
  const day = now.toISOString().slice(0, 10);
  // Vercel sets this header itself, so callers can't fake it.
  const address = request.headers.get("x-real-ip") ?? "unknown";
  // Store a scrambled form, never the address itself.
  const person = createHash("sha256").update(`${store()?.token ?? ""}:${day}:${address}`).digest("hex").slice(0, 32);

  // Person first, so one person going over their limit can't use up everyone's.
  if ((await increment(day, person)) > DAILY_LIMIT_PER_PERSON) return "person";
  if ((await increment(day, "total")) > DAILY_LIMIT_TOTAL) return "total";
  return null;
}

/** "shared" is the full limit. "basic" means the store isn't connected; "error" means it isn't answering. */
export async function limitStatus(): Promise<"shared" | "basic" | "error"> {
  if (!store()) return "basic";
  try {
    await redis([["PING"]]);
    return "shared";
  } catch (err) {
    console.error("Usage store check failed", err);
    return "error";
  }
}
