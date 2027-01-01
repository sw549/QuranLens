import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "recentAyahs";
/** Enough to keep things fresh. Much longer, and a photo's best matches would all be used up. */
const MAX_REMEMBERED = 20;

/** The ayahs shown first in recent results, newest first, such as "16:80". Kept only on this phone. */
export async function recentAyahs(): Promise<string[]> {
  try {
    const saved: unknown = JSON.parse((await AsyncStorage.getItem(KEY)) ?? "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export async function rememberAyah(reference: string): Promise<void> {
  const others = (await recentAyahs()).filter((r) => r !== reference);
  await AsyncStorage.setItem(KEY, JSON.stringify([reference, ...others].slice(0, MAX_REMEMBERED))).catch(() => {});
}

export function forgetAyahs(): void {
  AsyncStorage.removeItem(KEY).catch(() => {});
}
