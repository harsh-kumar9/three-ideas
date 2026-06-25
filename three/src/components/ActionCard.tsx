import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { AdaptationAction } from "@/domain/types";
import { colors, radius, space, typography } from "@/theme/tokens";

const iconByAction: Record<AdaptationAction, React.ComponentProps<typeof Ionicons>["name"]> = {
  keep: "checkmark-done-outline",
  change: "return-down-forward-outline",
  combine: "copy-outline",
  new: "git-branch-outline"
};

export function ActionCard({
  id,
  label,
  helper,
  selected,
  onPress
}: {
  id: AdaptationAction;
  label: string;
  helper?: string | undefined;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}. ${helper ?? ""}`}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.card, selected && styles.selected, pressed && styles.pressed]}
    >
      <View style={styles.iconWrap}>
        <Ionicons name={iconByAction[id]} size={22} color={selected ? colors.surface : colors.accent} />
      </View>
      <View style={styles.textWrap}>
        <Text style={[styles.label, selected && styles.selectedLabel]}>{label}</Text>
        {helper ? <Text style={[styles.helper, selected && styles.selectedHelper]}>{helper}</Text> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 140,
    minHeight: 104,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: space[4],
    gap: space[3],
    overflow: "hidden"
  },
  selected: {
    backgroundColor: colors.accent,
    borderColor: colors.accent
  },
  pressed: {
    opacity: 0.78
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center"
  },
  textWrap: {
    gap: space[1]
  },
  label: {
    color: colors.ink,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal,
    fontWeight: "800"
  },
  helper: {
    color: colors.inkMuted,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal
  },
  selectedLabel: {
    color: colors.surface
  },
  selectedHelper: {
    color: colors.surface
  }
});
