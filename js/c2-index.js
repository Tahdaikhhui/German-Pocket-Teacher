// Only course metadata belongs in the shared search and navigation graph.
export const c2Root = "/German-Pocket-Teacher/courses/C2/";
export const modules = [
  ["Literatur und Zwischentöne", "Interpret literary voices, irony and silence."],
  ["Sprache und Verbindlichkeit", "Edit for audience, register and commitment."],
  ["Evidenz und Einwände", "Interrogate arguments and rival explanations."],
  ["Vermittlung und Verhandlung", "Reconcile interests and defend a decision."],
];
export const c2Lessons = [
  ["In aller Bescheidenheit", "Read a tribute in light of the gesture that undercuts it."],
  ["Der Nagel in der Wand", "Hold two emotional readings together without flattening either."],
  ["Eine Pause von sieben Sekunden", "Distinguish what a scene implies from what its makers intended."],
  ["Wessen Stimme hören wir?", "Edit an exhibition script that distinguishes quotation, reconstruction and performance."],
  ["Schluss mit schön", "Translate a slogan into curatorial prose while retaining its double edge."],
  ["Die Grammatik der Zusage", "Trace how an attributed intention becomes a public promise."],
  ["Schweigen im Beirat", "Preserve a right to object without inventing tacit consent."],
  ["Der Dienstag bleibt frei", "Repair a misleading announcement across email and internal briefing."],
  ["Voller und doch leerer", "Expose a shifting denominator and write a defensible headline."],
  ["Ein leerer Kalender", "Reconstruct an institution’s blind spot and negotiate an observable decision rule."],
  ["Unter den Linden", "Test a causal claim and explain why a plausible comparison can still fail."],
  ["Die Stimmen der Abwesenden", "Reconcile competing accounts of non-response and separate explanatory depth from reach."],
  ["Die letzte Fahrt", "Mediate between a personal account and a budget decision without speaking for either side."],
  ["Zwei Termine, eine Frist", "Rewrite a dense procedure so that readers can act without losing an option."],
  ["Ein Markt auf Probe", "Build a compromise with explicit conditions, costs and a stopping rule."],
  ["Wer im Verzeichnis fehlt", "Deliver a public recommendation that survives objections from people excluded by it."],
].map(([title, goal], i) => ({
  id: "C2-" + String(i + 1).padStart(2, "0"),
  level: "C2", title, goal, number: i + 1,
  group: Math.floor(i / 4), project: i % 4 === 3,
  url: c2Root + "?lesson=" + (i + 1),
}));

export const c2Steps = ["read","listen","phrases","respond","speak"];
export function c2Resume(id, read, done) {
  const step = read("atlas:c2:step:" + id);
  return !done && c2Steps.includes(step) ? "&step=" + step : "";
}
