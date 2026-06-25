export function buildFeedbackPrompt(): string {
  return [
    "THREE beta feedback",
    "",
    "1. What did you think the app was asking you to do?",
    "",
    "2. Where did you hesitate or feel friction?",
    "",
    "3. Did the twist change your thinking, or did it feel decorative?",
    "",
    "4. Did you trust the app with your written answers?",
    "",
    "5. Would you do one tomorrow? Why or why not?",
    "",
    "Please do not include private answers unless you intentionally want to share them."
  ].join("\n");
}
