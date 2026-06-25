import { StyleSheet, View } from "react-native";
import { colors, radius, space } from "@/theme/tokens";

export function ProgressPips({ step }: { step: 1 | 2 | 3 | 4 }) {
  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${step} of 4`}
    >
      {[1, 2, 3, 4].map((item) => (
        <View key={item} style={[styles.pip, item <= step && styles.active]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: space[2],
    alignSelf: "center",
    justifyContent: "center"
  },
  pip: {
    width: 9,
    height: 9,
    borderRadius: radius.pill,
    backgroundColor: colors.nightPanel,
    borderWidth: 1,
    borderColor: colors.nightBorder
  },
  active: {
    backgroundColor: colors.coral,
    borderColor: colors.coral
  }
});
