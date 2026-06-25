import { StyleSheet, Text, View } from "react-native";
import { colors, radius, space, typography } from "@/theme/tokens";

export function ConstraintChip({ label }: { label: string }) {
  return (
    <View style={styles.chip} accessible accessibilityRole="text" accessibilityLabel={`Constraint: ${label}`}>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    maxWidth: "100%",
    flexShrink: 1,
    minHeight: 32,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: space[3],
    paddingVertical: space[2],
    justifyContent: "center"
  },
  label: {
    flexShrink: 1,
    color: colors.inkMuted,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: "700"
  }
});
