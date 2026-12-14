// Keep the full texts and recordings off the homepage.
const root = "/German-Pocket-Teacher/courses/";
export const series = [
  "Evidence and uncertainty",
  "Voice and attribution",
  "Negotiating agreements",
  "Public information",
  "Research and critique",
  "Culture and interpretation",
  "Public debate",
  "Synthesis and mediation",
];
export const courseHome = (level) =>
  root + level + "/" + (level === "C1" ? "" : "?workshop=all");
export const seminars = [
  {
    id: "C1-01",
    title: "A shorter wait?",
    goal: "Distinguish a reported improvement from a change in measurement.",
  },
  {
    id: "C1-02",
    title: "Whose opinion counts?",
    goal: "Identify self-selection and qualify a recommendation.",
  },
  {
    id: "C1-03",
    title: "Heat and shade",
    goal: "Separate correlation from causality in an environmental report.",
  },
  {
    id: "C1-04",
    title: "A misleading average",
    goal: "Explain how an extreme value affects interpretation.",
  },
  {
    id: "C1-05",
    title: "Brief the editorial board",
    goal: "Reconcile figures that use different denominators.",
  },
  {
    id: "C1-06",
    title: "Who said what?",
    goal: "Report a claim with Konjunktiv I while preserving its source.",
  },
  {
    id: "C1-07",
    title: "Rumour or intention?",
    goal: "Interpret modal verbs used to signal hearsay and personal claims.",
  },
  {
    id: "C1-08",
    title: "A polite refusal",
    goal: "Recognise reservations expressed through understatement.",
  },
  {
    id: "C1-09",
    title: "The limits of a quotation",
    goal: "Restore a qualification lost in a shortened quote.",
  },
  {
    id: "C1-10",
    title: "Write a balanced correction",
    goal: "Distinguish an announcement, a decision and a denial.",
  },
  {
    id: "C1-11",
    title: "Conditional agreement",
    goal: "Negotiate a concession without relinquishing a safeguard.",
  },
  {
    id: "C1-12",
    title: "Objections without offence",
    goal: "Challenge a proposal while acknowledging a legitimate concern.",
  },
  {
    id: "C1-13",
    title: "What can be delegated?",
    goal: "Distinguish responsibility from permission in a project brief.",
  },
  {
    id: "C1-14",
    title: "A concession with limits",
    goal: "Use concessive clauses to defend a boundary.",
  },
  {
    id: "C1-15",
    title: "Broker a compromise",
    goal: "Define a reversible pilot with a clear review criterion.",
  },
  {
    id: "C1-16",
    title: "Decode a public notice",
    goal: "Turn dense nominal phrases into actionable instructions.",
  },
  {
    id: "C1-17",
    title: "Rules and exceptions",
    goal: "Interpret restrictions introduced by an exception clause.",
  },
  {
    id: "C1-18",
    title: "Written confirmation",
    goal: "Separate a binding commitment from a tentative date.",
  },
  {
    id: "C1-19",
    title: "A justified appeal",
    goal: "Link a procedural objection to specific evidence.",
  },
  {
    id: "C1-20",
    title: "Rewrite a service policy",
    goal: "Translate administrative language into a precise public notice.",
  },
  {
    id: "C1-21",
    title: "What the study can show",
    goal: "Identify the limits of a short observation period.",
  },
  {
    id: "C1-22",
    title: "An alternative explanation",
    goal: "Expose a confounding factor using a counterfactual.",
  },
  {
    id: "C1-23",
    title: "Read a definition closely",
    goal: "Recognise how a technical definition changes a finding.",
  },
  {
    id: "C1-24",
    title: "When sources disagree",
    goal: "Reconcile two findings by identifying their populations.",
  },
  {
    id: "C1-25",
    title: "Peer review a conclusion",
    goal: "Draft a fair review with a testable revision.",
  },
  {
    id: "C1-26",
    title: "A narrator with an agenda",
    goal: "Infer irony from a contradiction between commentary and detail.",
  },
  {
    id: "C1-27",
    title: "Memory in two voices",
    goal: "Interpret the emotional force of recalled places.",
  },
  {
    id: "C1-28",
    title: "Translate the tone",
    goal: "Explain how register alters a public message.",
  },
  {
    id: "C1-29",
    title: "Absence as a device",
    goal: "Distinguish intentional silence from a missing explanation.",
  },
  {
    id: "C1-30",
    title: "Curate a bilingual exhibition",
    goal: "Balance accessibility and preservation of a distinctive voice.",
  },
  {
    id: "C1-31",
    title: "The hidden cost of access",
    goal: "Distinguish equality of provision from equality of access.",
  },
  {
    id: "C1-32",
    title: "A benefit for whom?",
    goal: "Examine the distributional effects of a subsidy.",
  },
  {
    id: "C1-33",
    title: "The value of a detour",
    goal: "Assess an argument from an unexpected stakeholder.",
  },
  {
    id: "C1-34",
    title: "Public space, private upkeep",
    goal: "Identify an unstated condition behind an offer.",
  },
  {
    id: "C1-35",
    title: "Chair a citizens’ forum",
    goal: "Weigh competing priorities and set a review date.",
  },
  {
    id: "C1-36",
    title: "From notes to a briefing",
    goal: "Compress a complex proposal without losing its conditions.",
  },
  {
    id: "C1-37",
    title: "Resolve an apparent paradox",
    goal: "Use perspective and time frame to reconcile two assessments.",
  },
  {
    id: "C1-38",
    title: "Mediate specialist advice",
    goal: "Reframe technical guidance for a non-specialist audience.",
  },
  {
    id: "C1-39",
    title: "Challenge your own position",
    goal: "Present the strongest objection and specify when to revise your view.",
  },
  {
    id: "C1-40",
    title: "Final project · An open archive",
    goal: "Synthesise two sources and defend a proportionate recommendation.",
  },
  {
    id: "B1-W1",
    title: "Collect a missed parcel",
    goal: "Explain a mix-up and agree on a solution.",
  },
  {
    id: "B1-W2",
    title: "A course changes rooms",
    goal: "Distinguish a single change from a new routine.",
  },
  {
    id: "B1-W3",
    title: "Exchange a damaged lamp",
    goal: "Make a complaint and respond to a choice.",
  },
  {
    id: "B1-W4",
    title: "Organise a neighbourhood lunch",
    goal: "Adapt a plan after a last-minute change.",
  },
  {
    id: "B2-W1",
    title: "Work from another city",
    goal: "Clarify what a flexible work policy actually permits.",
  },
  {
    id: "B2-W2",
    title: "Budget for a workshop",
    goal: "Compare offers with different cost structures.",
  },
  {
    id: "B2-W3",
    title: "A complaint about noise",
    goal: "Distinguish a permanent policy from a temporary compromise.",
  },
  {
    id: "B2-W4",
    title: "Training beyond the classroom",
    goal: "Weigh a promising result against a limitation.",
  },
].map((u) => {
  const [level, code] = u.id.split("-");
  const number = Number(code.replace("W", ""));
  const url =
    root + level + "/?" + (level === "C1" ? "lesson=" : "workshop=") + number;
  return { ...u, level, number, url };
});
export const c1Lessons = seminars.filter((u) => u.level === "C1");
