const packageJson = require("./package.json");
const designTokens = require("./design/design-tokens.json");

const appName = process.env.APP_NAME || "THREE";
const slug = process.env.EXPO_APP_SLUG || "three";
const scheme = process.env.EXPO_APP_SCHEME || "three";
const iosBundleIdentifier = process.env.IOS_BUNDLE_IDENTIFIER || "com.creativethinking.three";
const androidPackage = process.env.ANDROID_PACKAGE || "com.creativethinking.three";
const iosBuildNumber = process.env.IOS_BUILD_NUMBER || "1";
const androidVersionCode = Number(process.env.ANDROID_VERSION_CODE || "1");
const brandCanvas = designTokens.color.canvas;
const brandAccent = designTokens.color.accent;
const brandIconField = designTokens.color.iconField;

module.exports = {
  expo: {
    name: appName,
    slug,
    version: packageJson.version,
    orientation: "portrait",
    scheme,
    userInterfaceStyle: "light",
    newArchEnabled: true,
    icon: "./assets/icon.png",
    assetBundlePatterns: ["**/*"],
    splash: {
      image: "./assets/splash-icon.png",
      resizeMode: "contain",
      backgroundColor: brandCanvas
    },
    ios: {
      bundleIdentifier: iosBundleIdentifier,
      buildNumber: iosBuildNumber,
      supportsTablet: false,
      config: {
        usesNonExemptEncryption: false
      },
      infoPlist: {
        UIUserInterfaceStyle: "Light"
      }
    },
    android: {
      package: androidPackage,
      versionCode: androidVersionCode,
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: brandIconField
      },
      edgeToEdgeEnabled: true
    },
    web: {
      bundler: "metro",
      output: "static",
      favicon: "./assets/favicon.png"
    },
    plugins: [
      "expo-router",
      "expo-font",
      [
        "expo-notifications",
        {
          icon: "./assets/notification-icon.png",
          color: brandAccent,
          defaultChannel: "daily-reminders"
        }
      ],
      [
        "expo-splash-screen",
        {
          image: "./assets/splash-icon.png",
          imageWidth: 180,
          resizeMode: "contain",
          backgroundColor: brandCanvas
        }
      ]
    ],
    extra: {
      appName,
      defaultIosBundleIdentifier: iosBundleIdentifier,
      defaultAndroidPackage: androidPackage,
      eas: {
        projectId: "5bcdd7dd-6f86-47e2-8b45-cdc5023f27de"
      }
    }
  }
};
