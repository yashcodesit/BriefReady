import type { BriefItem, Evidence } from "../types";
function locate(
  source: string,
  quote?: string,
  offset?: number,
): Evidence | undefined {
  if (!quote?.trim()) return;
  const escaped = quote.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(escaped, "i");
  const start =
    offset !== undefined &&
    offset >= 0 &&
    source.slice(offset, offset + quote.length).toLowerCase() ===
      quote.toLowerCase()
      ? offset
      : source.search(re);
  if (start < 0) return;
  return {
    quote: source.slice(start, start + quote.length),
    quoteStart: start,
    quoteEnd: start + quote.length,
  };
}
export function verifyQuotes(source: string, items: BriefItem[]): BriefItem[] {
  return items.map((item) => {
    const evidence = locate(source, item.quote, item.quoteStart);
    const extra =
      item.extra && locate(source, item.extra.quote, item.extra.quoteStart);
    const supportedValue = item.status !== "Confirmed" || !item.value || evidence?.quote.includes(item.value);
    if (item.status === "Missing" || !evidence || !supportedValue || (item.extra && !extra))
      return {
        id: item.id,
        category: item.category,
        label: item.label,
        status: "Missing",
        reason: item.reason ?? "Source evidence could not be verified.",
      };
    return { ...item, ...evidence, extra };
  });
}
