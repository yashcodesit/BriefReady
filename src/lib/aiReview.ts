import type { Analysis, BriefItem, Category } from "../types";
import { finalizeAnalysis, uncertain } from "./analyze";
import { categories } from "./categories";
import { detectVague } from "./vagueTerms";
import { verifyQuotes } from "./verifyQuotes";

const exclusionOrPending =
  /\b(?:outside(?:\s+the)?\s+scope|out of scope|excluded?|excluding|rather than|phase\s*(?:2|two)|later phase|tbd|tba)\b/i;
const approximateBudget = /\b(?:around|about|roughly|approximately)\b/i;
const ambiguousDeadline =
  /\b\d{1,2}\/\d{1,2}\/\d{2,4}\b|\b(?:asap|soon|quickly|end of (?:the |next |this )?(?:week|month|quarter|year)|in \d+ (?:days?|weeks?|months?)|(?:next|this|by) (?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)|Q[1-4])\b/i;

function cleanText(raw: unknown, max = 220): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.replace(/\s+/g, " ").trim();
  if (!trimmed || /\b(?:ai|llm|model|groq)\b/i.test(trimmed)) return undefined;
  return trimmed.slice(0, max);
}

function mustStayUnclear(
  category: Category,
  quote: string,
  value: string,
): boolean {
  if (uncertain.test(quote) || exclusionOrPending.test(quote)) return true;
  if (category === "budget" && approximateBudget.test(quote)) return true;
  if (category === "deadline" && ambiguousDeadline.test(quote)) return true;
  const vagueHits = detectVague(quote);
  if (
    vagueHits.some(
      (v) =>
        v.quote.toLowerCase() === quote.trim().toLowerCase() ||
        v.quote.toLowerCase() === value.trim().toLowerCase(),
    )
  ) {
    return true;
  }
  return false;
}

export function verifiedSuggestions(
  original: string,
  raw: unknown,
): BriefItem[] {
  if (!Array.isArray(raw)) throw new Error("Invalid review response.");
  const suggestions: BriefItem[] = [];
  const seen = new Set<string>();
  for (const entry of raw.slice(0, 24)) {
    if (
      !entry ||
      typeof entry.category !== "string" ||
      !Object.hasOwn(categories, entry.category) ||
      typeof entry.quote !== "string"
    )
      continue;
    const category = entry.category as Category;
    const [located] = verifyQuotes(original, [
      {
        id: "review-" + suggestions.length,
        category,
        status: "Unclear",
        label: categories[category][0],
        quote: entry.quote,
      },
    ]);
    const key = category + ":" + located.quoteStart + ":" + located.quoteEnd;
    if (
      !located.quote ||
      original.indexOf(located.quote, located.quoteStart! + 1) >= 0 ||
      seen.has(key)
    )
      continue;

    const rawValue =
      typeof entry.value === "string" ? entry.value.trim() : "";
    const hasSupportedValue =
      !rawValue || located.quote.includes(rawValue);
    const wantsConfirmed =
      entry.status === "Confirmed" &&
      hasSupportedValue &&
      !mustStayUnclear(category, located.quote, rawValue || located.quote);

    if (wantsConfirmed) {
      const value = rawValue || located.quote;
      suggestions.push({
        ...located,
        status: "Confirmed",
        label: value,
        value,
        checklist: ["project", "pages", "features"].includes(category),
      });
    } else {
      suggestions.push({
        ...located,
        status: "Unclear",
        label: categories[category][0],
        value: undefined,
        checklist: false,
        reason:
          cleanText(entry.reason) ?? "Needs clarification before confirming.",
        question: cleanText(entry.question),
      });
    }
    seen.add(key);
  }
  return suggestions;
}

export function withSuggestions(
  local: Analysis,
  selected: BriefItem[],
): Analysis {
  const additions = verifyQuotes(local.original, selected).filter(
    (i) => i.quote && i.status !== "Missing",
  );
  if (!additions.length) return local;

  const merged = local.items.filter(
    (i) => i.status !== "Missing" && i.reason !== "These may conflict.",
  );
  for (const item of additions) {
    const duplicate = merged.some((existing) => {
      if (existing.category !== item.category) return false;
      const overlaps =
        item.quoteStart! < existing.quoteEnd! &&
        existing.quoteStart! < item.quoteEnd!;
      const sameConfirmedValue =
        existing.status === "Confirmed" &&
        item.status === "Confirmed" &&
        (existing.value ?? existing.quote)?.toLowerCase() ===
          (item.value ?? item.quote)?.toLowerCase();
      return overlaps || sameConfirmedValue;
    });
    if (!duplicate) merged.push(item);
  }
  return finalizeAnalysis(local.original, merged);
}

export async function checkReviewAvailability(): Promise<boolean> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2000);
  try {
    const response = await fetch("/api/review", { signal: controller.signal });
    if (!response.ok) return false;
    const type = response.headers.get("content-type") ?? "";
    if (!type.includes("application/json")) return false;
    const data = await response.json();
    return data?.enabled === true;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchEnhancedFindings(
  text: string,
  signal?: AbortSignal,
): Promise<BriefItem[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 18000);
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort, { once: true });
  try {
    const response = await fetch("/api/review", {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    if (!response.ok) throw new Error("Review service unavailable");
    const data = await response.json();
    return verifiedSuggestions(text, data.findings);
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", onAbort);
  }
}
