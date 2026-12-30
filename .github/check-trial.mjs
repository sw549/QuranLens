// Downloads the free iPhone trial the way Expo Go does, including every font and the app code.
const url = "https://u.expo.dev/a2bddebf-09fb-4b26-89bd-9e6327c8c467?runtime-version=1.0.0&channel-name=iphone-test";
const res = await fetch(url, {
  headers: { "expo-platform": "ios", "expo-protocol-version": "1", accept: "multipart/mixed,application/expo+json,application/json" },
});
const parts = (await res.text()).split(/\r?\n/).filter((l) => l.startsWith("{")).map((l) => JSON.parse(l));
const manifest = parts.find((p) => p.launchAsset);
const headers = parts.find((p) => p.assetRequestHeaders)?.assetRequestHeaders ?? {};
if (!manifest) throw new Error(`No app in the reply: ${res.status}`);
const sizes = [];
let ok = manifest.extra.expoClient.sdkVersion === "58.0.0";
for (const a of [manifest.launchAsset, ...manifest.assets]) {
  const r = await fetch(a.url, { headers: headers[a.key] ?? {} });
  sizes.push(`${r.status}:${(await r.arrayBuffer()).byteLength}`);
  ok &&= r.ok;
}
console.log(`::${ok ? "notice" : "error"}::made ${manifest.createdAt}, sdk ${manifest.extra.expoClient.sdkVersion}, files ${sizes.join(" ")}`);
process.exit(ok ? 0 : 1);
