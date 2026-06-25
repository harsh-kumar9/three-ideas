import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, radius, space, typography } from "@/theme/tokens";

export function ChoiceChip({
  label,
  selected,
  onPress
}: {
  label: string;
  selected: boolean;
  onPress?: (() => void) | undefined;
}) {
  const content = <Text style={[styles.label, selected && styles.selectedLabel]}>{label}</Text>;
  if (!onPress) {
    return (
      <View
        accessible
        accessibilityRole="text"
        accessibilityLabel={selected ? `${label}, selected` : label}
        style={[styles.chip, selected && styles.selected]}
      >
        {content}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && styles.selected, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 44,
    borderRadius: radius.md,
    paddingHorizontal: space[4],
    paddingVertical: space[2],
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface
  },
  selected: {
    backgroundColor: colors.accent,
    borderColor: colors.accent
  },
  pressed: {
    opacity: 0.76
  },
  label: {
    color: colors.ink,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: "700"
  },
  selectedLabel: {
    color: colors.surface
  }
});
