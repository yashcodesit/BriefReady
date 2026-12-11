import type { Category, Evidence } from "../types";
type Group = [Category, string, string, string];
const groups: Group[] = [
  [
    "design",
    "modern|clean|simple|minimal|sleek|professional|nice|beautiful|attractive|fresh|creative|premium|elegant|catchy|eye-catching|stylish|trendy|like Apple",
    "Visual preferences vary between people.",
    "Which visual reference shows the look you want?",
  ],
  [
    "deadline",
    "as soon as possible|short time|right away|this week|next week|ASAP|quickly|quick|soon|urgent|fast|immediately",
    "The wording gives no fixed delivery date.",
    "What exact delivery date should we plan for?",
  ],
  [
    "pages",
    "a few|some|several|many|a couple|lots of|multiple|enough",
    "The quantity has no agreed count.",
    "What items and quantities do you need?",
  ],
  [
    "features",
    "user-friendly|easy to use|intuitive|responsive|high quality|good|great|best|powerful|robust|scalable|secure|optimised|optimized|SEO friendly|SEO-friendly",
    "The expected behaviour has no measurable threshold.",
    "How would you test whether this meets your expectations?",
  ],
  [
    "project",
    "basic|basics|standard|usual|the usual stuff|something like|etc|and so on|as needed|whatever works|you decide|similar to|like uber",
    "The scope could cover different deliverables.",
    "What specifically should be included or excluded?",
  ],
  [
    "budget",
    "cheap|affordable|low cost|low budget|reasonable|flexible",
    "The wording leaves the amount open.",
    "What amount and currency should we work within?",
  ],
];
export const vagueTerms = groups.flatMap(
  ([category, words, reason, question]) =>
    words.split("|").map((term) => ({ category, term, reason, question })),
);
// Prefer the longest matching phrase so "the usual stuff" is one occurrence.
const ordered = [...vagueTerms].sort((a, b) => b.term.length - a.term.length);
const lookup = new Map(ordered.map((v) => [v.term.toLowerCase(), v]));
export function detectVague(text: string) {
  const pattern = new RegExp(
    "\\b(?:" + ordered.map((v) => v.term).join("|") + ")\\b",
    "gi",
  );
  return Array.from(
    text.matchAll(pattern),
    (m) =>
      ({
        ...lookup.get(m[0].toLowerCase())!,
        quote: m[0],
        quoteStart: m.index!,
        quoteEnd: m.index! + m[0].length,
      }) satisfies Evidence & (typeof ordered)[number],
  );
}
