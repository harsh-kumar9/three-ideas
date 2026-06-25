# THREE design system

THREE should feel like a small, deliberate daily ritual: quick, legible, tactile, and quietly memorable. The design goal is not to look like a generic productivity app or an overproduced AI toy. It should feel authored.

## Product Point Of View

- One signature motif: the three-path fork. Three idea points converge into one choice, then a red off-axis twist. Use it as the brand rhythm across launch, challenge, completion, and store assets.
- One primary surface: the user writes, chooses, reveals, adapts, and saves. Avoid dashboards, fake metrics, decorative widgets, and filler cards that do not support that loop.
- One emotional register: calm pressure. The app should feel focused and playful, not clinical, gamified to excess, or motivational.

## Visual Principles

- Restraint first. Use white space, strong type hierarchy, and a few repeated gestures instead of dense ornament.
- Make cards earn their frame. Cards are for active choices, saved ideas, or important state; avoid adding a card just to decorate a section.
- Keep the palette mixed and specific: warm canvas, crisp white surfaces, ink text, green action, red twist, and success green. Do not drift into generic purple gradients, beige wellness, or monochrome slate.
- Keep geometry disciplined. Main cards use 8-12px radius, buttons can be pill-shaped, and repeated UI should use stable dimensions.
- Use icons only for actions or scannability. Prefer clear Ionicons already used by the app; avoid decorative icon rows.
- Maintain native mobile ergonomics: 44px minimum targets, clear selected states, no fake tap affordances on read-only content.
- No decorative gradient blobs, sparkle-coded AI affordances, bento filler, or stock productivity motifs. If a visual element does not clarify the daily loop, remove it.

## Aesthetic Bar

Borrow from the best designed apps at the level of principle, not imitation: one memorable brand gesture, a restrained color system, typography that makes the next action obvious, transitions that reveal state instead of showing off, and controls that feel native to the task. THREE should look edited, calm, and a little tactile. It should never look like a generated dashboard, a wellness template, or an AI wrapper around blank text boxes.

## Interaction Principles

- The next action should always be obvious. Each stage gets one primary action and, at most, one secondary escape or helper action.
- Reveal the twist as a moment. Twist surfaces should stay visually distinct from ordinary panels.
- Local-first privacy is part of the UX. Settings and export/delete flows should feel plain, trustworthy, and non-performative.
- Analytics must improve the product without collecting written answers. Any event expansion needs tests and privacy copy updates.

## Release Design QA

Before TestFlight or Play internal testing:

- Run `pnpm audit:design` for token contrast, radius, touch target, and palette guardrails.
- Run `pnpm audit:accessibility` so tappable controls, inputs, switches, and shared button states keep accessible affordances.
- Run `pnpm audit:content-editorial` so the season keeps authored variety and avoids generic prompt language.
- Run `pnpm release:check` so assets are regenerated and exported artifacts are audited.
- Capture iPhone simulator screenshots for Today, one play stage, Trail, and Settings.
- Check that the three-idea fork motif appears naturally but not everywhere.
- Check that no screen reads as a default card stack, marketing page, or generic LLM-generated interface.
- Check large text, small screens, and empty states for clipping or awkward wrapping.
