import designTokens from "../../design/design-tokens.json";

export const tokens = designTokens;
export const colors = designTokens.color;
export const space = designTokens.space;
export const radius = designTokens.radius;
export const typography = designTokens.typography;
export const layout = designTokens.layout;

export const shadow = {
  shadowColor: colors.ink,
  shadowOpacity: designTokens.shadow.card.opacity,
  shadowRadius: designTokens.shadow.card.blur,
  shadowOffset: { width: 0, height: designTokens.shadow.card.offsetY },
  elevation: 2
};

export const type = {
  label: {
    fontSize: typography.size.xs,
    lineHeight: typography.size.xs * typography.lineHeight.normal,
    fontWeight: "700" as const,
    letterSpacing: 0,
    textTransform: "uppercase" as const
  },
  body: {
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal
  },
  scenario: {
    fontSize: typography.size.lg,
    lineHeight: typography.size.lg * typography.lineHeight.normal,
    fontWeight: "500" as const
  },
  title: {
    fontSize: typography.size.xl,
    lineHeight: typography.size.xl * typography.lineHeight.tight,
    fontWeight: "700" as const
  }
};
