import type { Analysis, BriefItem, Category } from "../types";
import { categories } from "./categories";
import { verifyQuotes } from "./verifyQuotes";

export function verifiedSuggestions(original: string, raw: unknown): BriefItem[] {
  if (!Array.isArray(raw)) throw new Error("Invalid AI response.");
  const suggestions: BriefItem[] = [];
  const seen = new Set<string>();
  for (const entry of raw.slice(0, 24)) {
    if (!entry || typeof entry.category !== "string" || !Object.hasOwn(categories, entry.category) || typeof entry.quote !== "string") continue;
    const category = entry.category as Category;
    const [item] = verifyQuotes(original, [{id: "ai-" + suggestions.length, category, status: "Unclear",
      label: categories[category][0], quote: entry.quote, reason: "AI-suggested evidence awaiting clarification."}]);
    const key = category + ":" + item.quoteStart + ":" + item.quoteEnd;
    if (item.quote && original.indexOf(item.quote, item.quoteStart! + 1) < 0 && !seen.has(key)) {
      suggestions.push(item);
      seen.add(key);
    }
  }
  return suggestions;
}

export function withSuggestions(local: Analysis, selected: BriefItem[]): Analysis {
  const additions = verifyQuotes(local.original, selected).filter(i => i.quote && i.status !== "Missing");
  if (!additions.length) return local;
  const retained = local.items.filter(i => !additions.some(a => a.category === i.category &&
    (i.status === "Missing" || a.quote === i.quote && !i.extra && !i.term)));
  return {...local, items: [...retained, ...additions]};
}
