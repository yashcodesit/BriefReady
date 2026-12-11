import type { Analysis, Category, Check, Priority } from "../types";
import { categories, keys } from "./categories";

const openPriority: Record<Category, Priority> = {
  project: "High",
  pages: "High",
  features: "High",
  deadline: "High",
  budget: "High",
  done: "High",
  content: "Medium",
  roles: "Medium",
  tech: "Medium",
  approval: "Medium",
  goal: "Low",
  audience: "Low",
  design: "Low",
  after: "Low",
};

function capitalize(value: string): string {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function overlaps(
  aStart?: number,
  aEnd?: number,
  bStart?: number,
  bEnd?: number,
): boolean {
  if (
    aStart === undefined ||
    aEnd === undefined ||
    bStart === undefined ||
    bEnd === undefined
  ) {
    return false;
  }
  return aStart < bEnd && bStart < aEnd;
}

export function generateChecklist({ items }: Analysis): Check[] {
  const facts = items.filter((i) => i.status === "Confirmed" && i.checklist);
  const unique = new Map(
    facts.map((i) => [(i.value ?? i.quote!).toLowerCase(), i]),
  );
  const unclearItems = items.filter((i) => i.status === "Unclear");

  const deliverables: Check[] = Array.from(unique.values(), (i) => {
    const relatedUnclear: { quote: string; reason?: string }[] = [];
    const seenQuotes = new Set<string>();
    for (const u of unclearItems) {
      if (!u.quote) continue;
      const related =
        overlaps(i.quoteStart, i.quoteEnd, u.quoteStart, u.quoteEnd) ||
        overlaps(
          i.quoteStart,
          i.quoteEnd,
          u.extra?.quoteStart,
          u.extra?.quoteEnd,
        ) ||
        u.category === i.category;
      if (related && !seenQuotes.has(u.quote)) {
        seenQuotes.add(u.quote);
        relatedUnclear.push({ quote: u.quote, reason: u.reason });
      }
    }
    return {
      id: i.id,
      text: capitalize(i.value ?? i.quote!),
      done: false,
      open: false,
      category: i.category,
      quote: i.quote,
      unclear: relatedUnclear.length ? relatedUnclear : undefined,
    };
  });

  const openItems: Check[] = keys
    .filter((k) =>
      items.some((i) => i.category === k && i.status !== "Confirmed"),
    )
    .map((k) => {
      const unresolved = items.filter(
        (i) => i.category === k && i.status !== "Confirmed",
      );
      const unclear = unresolved.find((i) => i.status === "Unclear");
      const first = unclear ?? unresolved[0];
      const quotes = unresolved
        .map((i) => i.quote)
        .filter((q): q is string => Boolean(q));
      const uniqueQuotes = Array.from(new Set(quotes));
      return {
        id: "open-" + k,
        text: categories[k][0],
        done: false,
        open: true,
        category: k,
        priority: openPriority[k],
        status: unclear ? "Unclear" : "Missing",
        label: categories[k][0],
        reason: first.reason ?? categories[k][2],
        quote: uniqueQuotes.length ? uniqueQuotes.join(" / ") : undefined,
        relatedItemId: first.id,
      };
    });

  return [...deliverables, ...openItems];
}

export function checklistText(rows: Check[]) {
  const deliverables = rows
    .filter((r) => !r.open)
    .map(
      (r) =>
        `- [${r.done ? "x" : " "}] ${r.text}${r.quote ? ` [${r.quote}]` : ""}`,
    );

  const open = rows
    .filter((r) => r.open)
    .map((r) => {
      const label = r.label || r.text || "Open item";
      const quoteSuffix = r.quote ? ` [${r.quote}]` : "";
      if (r.done) {
        const answer = r.answer?.trim() || "Answered";
        return `- [x] ${label}: Confirmed by client: ${answer}${quoteSuffix}`;
      }
      return `- [ ] ${label}: To be confirmed${quoteSuffix}`;
    });

  return [
    "Deliverables checklist",
    ...deliverables,
    "",
    "Open items (needs client answer)",
    ...open,
  ].join("\n");
}
