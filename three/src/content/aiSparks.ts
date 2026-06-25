import type { Challenge } from "@/domain/types";

const fallbackVerbs = ["Shrink the plan", "Change the setting", "Make it social"] as const;

const aiSparkByChallengeId: Record<string, [string, string, string]> = {
  "s01-01-rain-check": ["Covered market walk", "Library map mini-quest", "Rainy snack tasting"],
  "s01-02-the-found-hour": ["Quiet reset walk", "One small errand with a reward", "Sit somewhere new and sketch the scene"],
  "s01-03-small-win-no-spotlight": ["Tiny toast with their favorite drink", "Send a private voice note", "Make a one-song celebration"],
  "s01-04-same-street-new-eyes": ["Look for three hidden textures", "Walk it as a tourist", "Photograph only doorways"],
  "s01-05-the-queue-without-a-screen": ["Invent backstories for objects", "Do a five-sense scan", "Mentally redesign the waiting room"],
  "s01-06-the-awkward-corner": ["Make it a standing drop zone", "Turn it into a narrow display", "Use it for one rotating object"],
  "s01-07-a-better-break": ["Step outside for a weather check", "Make tea without multitasking", "Do a two-minute reset ritual"],
  "s01-08-surprise-me-specifically": ["Pick a tiny local mission", "Offer three surprise envelopes", "Choose a place with one rule"],
  "s01-09-the-quiet-arrival": ["Give them a simple role", "Ask one low-stakes question", "Pair them with the warmest regular"],
  "s01-10-birthday-without-a-production": ["Run a three-photo show-and-tell", "Make a shared toast playlist", "Play a quick memory auction"],
  "s01-11-the-reader-who-never-starts": ["Start with one page aloud", "Make a five-minute reading appointment", "Trade books for a tiny review"],
  "s01-12-the-group-chat-with-no-pulse": ["Send a one-question prompt", "Share a tiny weekly ritual", "Invite one easy photo reply"],
  "s01-13-three-energies-one-evening": ["Start outside, end calm", "Choose a place with opt-in energy", "Split the evening into two modes"],
  "s01-14-the-low-pressure-invite": ["Give a clear easy out", "Invite to one small part", "Ask with a specific time window"],
  "s01-15-dinner-without-a-table": ["Make a floor picnic route", "Serve snack stations", "Use trays as tiny tables"],
  "s01-16-the-vanishing-pens": ["Make pens visibly borrowed", "Create a return cup with a cue", "Use odd-looking desk pens"],
  "s01-17-pocket-festival": ["Host a mug parade", "Stage a two-song ceremony", "Make awards for ordinary objects"],
  "s01-18-the-empty-bench": ["Add a social permission cue", "Move the sitting affordance", "Show what the bench is for"],
  "s01-19-the-invisible-menu": ["Put three popular orders first", "Create a decision script", "Show a tiny menu map"],
  "s01-20-late-on-tuesdays": ["Trace the Tuesday handoff", "Make a Tuesday-only buffer", "Create an arrival signal"],
  "s01-21-museum-of-right-now": ["A charging cable", "A reusable cup", "A handwritten grocery list"],
  "s01-22-the-cold-mug": ["Create a tea landing pad", "Use a timed pour ritual", "Switch to a smaller cup"],
  "s01-23-meeting-without-a-microphone": ["Round-robin one sentence", "Silent notes before talk", "Assign a rotating first voice"],
  "s01-24-wilted-at-noon": ["Move it from midday heat", "Check light before water", "Create a noon shade test"],
  "s01-25-the-shelf-that-explains-itself": ["Label by next owner", "Make three clear zones", "Add a reset basket"],
  "s01-26-sold-out-half-empty": ["Send a morning reconfirm", "Create a waitlist nudge", "Release unused spots early"],
  "s01-27-the-elevator-nobody-takes": ["Make elevator trust visible", "Show when stairs are easier", "Improve the waiting cue"],
  "s01-28-the-newsletter-everyone-opens": ["Put one action at the top", "Ask for one reply", "Feature a neighbor invitation"],
  "s01-29-library-x-dinner-party": ["Use topic tables", "Create conversation shelves", "Let guests borrow questions"],
  "s01-30-same-theme-different-night": ["Lean into your distinct rule", "Make it the quieter mystery", "Partner with the other event"],
  "s01-31-garden-x-inbox": ["Weed old threads first", "Plant one reply block", "Compost low-value messages"],
  "s01-32-the-overnight-rule": ["Host a daytime swap station", "Create a pop-up help desk", "Run a lobby micro-class"],
  "s01-33-bus-stop-x-study-group": ["Make arrivals useful", "Post the next departure task", "Let people join mid-route"],
  "s01-34-a-tradition-without-a-time": ["Make it asynchronous", "Rotate the keeper", "Shrink it to a weekly signal"],
  "s01-35-museum-x-neighbourhood-walk": ["Curate three ordinary stops", "Give each person a label card", "End with a tiny exhibit"],
  "s01-36-the-mess-that-isnt-mess": ["Mark active work zones", "Separate drying from dirty", "Create a reset time cue"],
  "s01-37-restaurant-x-team-handoff": ["Use a shift note", "Call out the specials", "Create a closing checklist"],
  "s01-38-the-decoy-constraint": ["Use a welcome question", "Make a low-material challenge", "Start with pairs then merge"],
  "s01-39-weatherproof-plans": ["Create backup forecasts", "Name plan A/B/C upfront", "Decide by a trigger time"],
  "s01-40-two-half-good-ideas": ["Use board for discovery, calendar for detail", "Post weekly highlights physically", "Let QR codes update the board"],
  "s01-41-recipe-for-a-decision": ["List ingredients first", "Choose a method together", "Set a timer before tasting"],
  "s01-42-the-last-day-in-town": ["Make a relay goodbye", "Create one shared route", "Host overlapping mini-visits"]
};

export function getAiSparks(challenge: Challenge): [string, string, string] {
  return aiSparkByChallengeId[challenge.id] ?? [
    `${fallbackVerbs[0]}: ${challenge.constraints[0] ?? "make it easier"}`,
    `${fallbackVerbs[1]}: ${challenge.domain}`,
    `${fallbackVerbs[2]}: ${challenge.pattern}`
  ];
}
