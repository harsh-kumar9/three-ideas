import { StyleSheet, View } from "react-native";
import type { ViewStyle } from "react-native";
import { colors } from "@/theme/tokens";

type ThreeStrokeMarkSize = "sm" | "md";

type Point = [number, number];

export function ThreeStrokeMark({
  size = "md",
  completed = false
}: {
  size?: ThreeStrokeMarkSize;
  completed?: boolean;
}) {
  const scale = size === "sm" ? 0.8 : 1;
  const width = 40 * scale;
  const height = 28 * scale;
  const stroke = 4 * scale;
  const node = 4.8 * scale;
  const hub = 5.8 * scale;
  const twist = 5.8 * scale;
  const top: Point = [8 * scale, 6 * scale];
  const middle: Point = [8 * scale, 14 * scale];
  const bottom: Point = [8 * scale, 22 * scale];
  const joint: Point = [23 * scale, 14 * scale];
  const twistPoint: Point = [34 * scale, 20 * scale];
  const palette = completed
    ? {
        ideaTop: colors.success,
        ideaMiddle: colors.accent,
        ideaBottom: colors.success,
        line: colors.success,
        joint: colors.success,
        twist: colors.accent
      }
    : {
        ideaTop: colors.accent,
        ideaMiddle: colors.ink,
        ideaBottom: colors.success,
        line: colors.accent,
        joint: colors.accent,
        twist: colors.twist
      };

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={[styles.mark, { width, height }]}
    >
      <Segment from={top} to={joint} color={palette.line} thickness={stroke} />
      <Segment from={middle} to={joint} color={palette.line} thickness={stroke} />
      <Segment from={bottom} to={joint} color={palette.line} thickness={stroke} />
      <Segment from={joint} to={twistPoint} color={palette.twist} thickness={stroke} />
      <Dot center={top} radius={node} color={palette.ideaTop} />
      <Dot center={middle} radius={node} color={palette.ideaMiddle} />
      <Dot center={bottom} radius={node} color={palette.ideaBottom} />
      <Dot center={joint} radius={hub} color={palette.joint} />
      <Dot center={twistPoint} radius={twist} color={palette.twist} />
    </View>
  );
}

function Segment({ from, to, color, thickness }: { from: Point; to: Point; color: string; thickness: number }) {
  return <View style={segmentStyle(from, to, color, thickness)} />;
}

function Dot({ center, radius, color }: { center: Point; radius: number; color: string }) {
  return (
    <View
      style={[
        styles.dot,
        {
          left: center[0] - radius,
          top: center[1] - radius,
          width: radius * 2,
          height: radius * 2,
          borderRadius: radius,
          backgroundColor: color
        }
      ]}
    />
  );
}

function segmentStyle(from: Point, to: Point, color: string, thickness: number): ViewStyle {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const length = Math.sqrt(dx * dx + dy * dy);
  const angle = `${Math.atan2(dy, dx)}rad`;
  return {
    position: "absolute",
    left: (from[0] + to[0]) / 2 - length / 2,
    top: (from[1] + to[1]) / 2 - thickness / 2,
    width: length,
    height: thickness,
    borderRadius: thickness,
    backgroundColor: color,
    transform: [{ rotate: angle }]
  };
}

const styles = StyleSheet.create({
  mark: {
    position: "relative"
  },
  dot: {
    position: "absolute"
  }
});
