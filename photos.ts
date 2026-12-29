import { Platform, ToastAndroid } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Asset, requestPermissionsAsync } from "expo-media-library";

/**
 * Opens the phone's own photo picker. It needs no permission: the app is only handed the one
 * photo the person taps, and never sees the rest of the gallery. Returns null if they back out.
 */
export async function pickPhoto(): Promise<string | null> {
  const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: "images" });
  return picked.canceled ? null : (picked.assets[0]?.uri ?? null);
}

/** Android 11 and newer let an app add its own photos to the gallery without asking. */
const canSaveWithoutAsking = Platform.OS === "android" && Platform.Version >= 30;

/** Copies a photo taken in the app to the phone's gallery. Never throws, so the verses still come. */
export async function saveToGallery(uri: string): Promise<void> {
  try {
    // "true" asks only to add photos, not to look through them.
    if (!canSaveWithoutAsking && !(await requestPermissionsAsync(true)).granted) return;
    await Asset.create(uri);
  } catch (e) {
    console.warn("Couldn't save the photo to the gallery.", e);
    if (Platform.OS === "android") {
      ToastAndroid.show("This photo couldn’t be saved to your gallery.", ToastAndroid.LONG);
    }
  }
}
