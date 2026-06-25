import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";
import type { PressableProps, StyleProp, ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, layout, radius, space, typography } from "@/theme/tokens";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

interface PrimaryButtonProps extends PressableProps {
  label: string;
  variant?: "primary" | "secondary" | "quiet" | "danger";
  icon?: IconName;
  loading?: boolean;
  hint?: string;
  style?: StyleProp<ViewStyle>;
}

export function PrimaryButton({
  label,
  variant = "primary",
  icon,
  loading = false,
  disabled,
  hint,
  style,
  ...props
}: PrimaryButtonProps) {
  const unavailable = Boolean(disabled || loading);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled: unavailable, busy: loading }}
      disabled={unavailable}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        unavailable && styles.disabled,
        pressed && !disabled && styles.pressed,
        style
      ]}
      {...props}
    >
      {loading ? <ActivityIndicator color={variant === "primary" ? colors.ink : labelColor(variant)} /> : null}
      {!loading && icon ? <Ionicons name={icon} size={19} color={variant === "primary" ? colors.ink : labelColor(variant)} /> : null}
      <Text style={[styles.label, { color: variant === "primary" ? colors.ink : labelColor(variant) }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    maxWidth: "100%",
    minWidth: 0,
    minHeight: layout.minTouchTarget,
    borderRadius: radius.pill,
    paddingHorizontal: space[5],
    paddingVertical: space[3],
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: space[2]
  },
  primary: {
    backgroundColor: colors.coral,
    shadowColor: colors.coralPressed,
    shadowOpacity: 0.26,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 7 },
    elevation: 3
  },
  secondary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border
  },
  quiet: {
    backgroundColor: "transparent"
  },
  danger: {
    backgroundColor: colors.twistSoft,
    borderWidth: 1,
    borderColor: colors.twist
  },
  pressed: {
    opacity: 0.82
  },
  disabled: {
    opacity: 0.46
  },
  label: {
    flexShrink: 1,
    textAlign: "center",
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal,
    fontWeight: "700"
  },
});

function labelColor(variant: PrimaryButtonProps["variant"]) {
  if (variant === "danger") return colors.twist;
  return colors.accent;
}
