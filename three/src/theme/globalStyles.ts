import { StyleSheet } from "react-native";
import { colors, layout, radius, shadow, space, type } from "./tokens";

export const globalStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.canvas
  },
  content: {
    width: "100%",
    maxWidth: layout.maxContentWidth,
    alignSelf: "center",
    paddingHorizontal: layout.screenGutter,
    paddingBottom: space[10]
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space[5],
    ...shadow
  },
  raisedCard: {
    backgroundColor: colors.surfaceRaised,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: space[6],
    ...shadow
  },
  label: {
    ...type.label,
    color: colors.inkMuted
  },
  title: {
    ...type.title,
    color: colors.ink
  },
  body: {
    ...type.body,
    color: colors.ink
  },
  muted: {
    ...type.body,
    color: colors.inkMuted
  }
});
