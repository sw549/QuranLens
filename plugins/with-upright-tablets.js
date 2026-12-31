const { AndroidConfig, withAndroidManifest } = require("expo/config-plugins");

/**
 * Android 16 ignores an app's portrait setting on tablets and unfolded phones. This asks it to respect ours.
 * Android stops honouring it for apps that target API level 37.
 */
module.exports = (config) =>
  withAndroidManifest(config, (c) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(c.modResults);
    const name = "android.window.PROPERTY_COMPAT_ALLOW_RESTRICTED_RESIZABILITY";
    const others = (app.property ?? []).filter((p) => p.$["android:name"] !== name);
    app.property = [...others, { $: { "android:name": name, "android:value": "true" } }];
    return c;
  });
