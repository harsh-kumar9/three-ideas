import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import type { ReactNode } from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, layout, space, typography } from "@/theme/tokens";
import { ThreeStrokeMark } from "./ThreeStrokeMark";

interface ScreenScaffoldProps {
  title?: string;
  eyebrow?: string;
  right?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  tone?: "light" | "dark";
}

export function ScreenScaffold({ title, eyebrow, right, children, footer, tone = "light" }: ScreenScaffoldProps) {
  const dark = tone === "dark";
  return (
    <SafeAreaView style={[styles.safe, dark && styles.safeDark]} edges={["top", "left", "right"]}>
      <StatusBar style={dark ? "light" : "dark"} />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.keyboard}
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            {eyebrow ? <Text style={[styles.eyebrow, dark && styles.eyebrowDark]}>{eyebrow}</Text> : null}
            {title ? (
              <View style={styles.titleRow}>
                <Text style={[styles.title, dark && styles.titleDark]}>{title}</Text>
                {title === "THREE" ? <ThreeStrokeMark /> : null}
              </View>
            ) : null}
          </View>
          {right}
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
        {footer ? <View style={[styles.footer, dark && styles.footerDark]}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const webSafeGutter = Platform.OS === "web" ? layout.screenGutter : 0;
const containedHorizontalPadding = Platform.OS === "web" ? 0 : layout.screenGutter;

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.canvas,
    paddingHorizontal: webSafeGutter
  },
  safeDark: {
    backgroundColor: colors.night
  },
  keyboard: {
    flex: 1
  },
  header: {
    width: "100%",
    maxWidth: layout.maxContentWidth,
    minWidth: 0,
    alignSelf: "center",
    paddingHorizontal: containedHorizontalPadding,
    paddingTop: space[4],
    paddingBottom: space[3],
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space[3]
  },
  headerText: {
    flex: 1,
    minWidth: 0
  },
  eyebrow: {
    color: colors.inkMuted,
    fontSize: typography.size.xs,
    lineHeight: typography.size.xs * typography.lineHeight.normal,
    fontWeight: "700"
  },
  eyebrowDark: {
    color: colors.onNightMuted
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: space[3]
  },
  title: {
    color: colors.ink,
    fontSize: typography.size.xl,
    lineHeight: typography.size.xl * typography.lineHeight.tight,
    fontWeight: "800"
  },
  titleDark: {
    color: colors.onNight
  },
  content: {
    width: "100%",
    maxWidth: layout.maxContentWidth,
    minWidth: 0,
    alignSelf: "center",
    paddingHorizontal: containedHorizontalPadding,
    paddingTop: space[2],
    paddingBottom: space[12],
    gap: space[4]
  },
  footer: {
    width: "100%",
    maxWidth: layout.maxContentWidth,
    minWidth: 0,
    alignSelf: "center",
    paddingHorizontal: containedHorizontalPadding,
    paddingBottom: space[4],
    paddingTop: space[2],
    backgroundColor: colors.canvas
  },
  footerDark: {
    backgroundColor: colors.night
  }
});
