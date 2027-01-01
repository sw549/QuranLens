// Checks the four Apple secrets against Apple before the long build. Prints results only, never the values.
import { createPrivateKey, sign } from "node:crypto";

const BUNDLE_ID = "com.sw549.quranlens";
const env = (name) => (process.env[name] ?? "").trim();
const team = env("APPLE_TEAM_ID");
const keyId = env("ASC_KEY_ID");
const issuer = env("ASC_ISSUER_ID");
const problems = [];
const expect = (ok, name, problem) => {
  console.log(`${ok ? "OK     " : "PROBLEM"} ${name}${ok ? "" : `: ${problem}`}`);
  if (!ok) problems.push(name);
  return ok;
};
const shape = (name, pattern, hint) =>
  expect(pattern.test(env(name)), name, env(name) ? hint : "is missing");

shape("APPLE_TEAM_ID", /^[A-Z0-9]{10}$/, "should be 10 capital letters and numbers");
shape("ASC_KEY_ID", /^[A-Z0-9]{8,14}$/, "should be about 10 capital letters and numbers");
shape("ASC_ISSUER_ID", /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i, "should be a long code with four dashes");
let key;
try {
  key = createPrivateKey(env("ASC_KEY"));
} catch {}
expect(key?.asymmetricKeyType === "ec", "ASC_KEY", env("ASC_KEY") ? "is not the whole text of the .p8 file" : "is missing");

if (!problems.length) {
  const b64 = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const head = `${b64({ alg: "ES256", kid: keyId, typ: "JWT" })}.${b64({ iss: issuer, iat: now, exp: now + 600, aud: "appstoreconnect-v1" })}`;
  const token = `${head}.${sign("sha256", Buffer.from(head), { key, dsaEncoding: "ieee-p1363" }).toString("base64url")}`;
  const get = async (path) => {
    const res = await fetch(`https://api.appstoreconnect.apple.com/v1/${path}`, { headers: { Authorization: `Bearer ${token}` } });
    return { status: res.status, data: res.ok ? (await res.json()).data : [] };
  };
  const apps = await get(`apps?filter[bundleId]=${BUNDLE_ID}`);
  if (expect(apps.status === 200, "Apple accepts the key", `Apple answered ${apps.status}; the key, key ID and issuer ID may not belong together`)) {
    expect(apps.data.some((a) => a.attributes.bundleId === BUNDLE_ID), "App page found at Apple", `no app uses ${BUNDLE_ID}`);
    const ids = await get(`bundleIds?filter[identifier]=${BUNDLE_ID}`);
    const id = ids.data.find((b) => b.attributes.identifier === BUNDLE_ID);
    expect(id?.attributes.seedId === team, "Team ID matches the app", id ? "the app belongs to another team ID" : `Apple answered ${ids.status}`);
    const users = await get("users?limit=1");
    expect(users.status === 200, "Key has Admin access", `Apple answered ${users.status}; the key needs the Admin role`);
  }
}

console.log(problems.length ? "\nNot ready to send." : "\nEverything is ready to send.");
// A check on its own never fails the run, so it never sends a failure email.
if (problems.length && process.env.CHECK_ONLY !== "true") process.exit(1);
