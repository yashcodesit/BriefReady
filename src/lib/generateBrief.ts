import type { Analysis } from "../types";
import { categories, keys } from "./categories";
export const unresolved = "To be confirmed";
export function generateBrief({ items }: Analysis) {
  const lines = keys.map((key, n) => {
    const group = items.filter((i) => i.category === key);
    const facts = group
      .filter((i) => i.status === "Confirmed")
      .map((i) => (i.value ?? i.quote) + ' [Source: "' + i.quote + '"]');
    const unclear = group
      .filter((i) => i.status === "Unclear")
      .map(
        (i) =>
          '"' +
          i.quote +
          '"' +
          (i.extra ? ' / "' + i.extra.quote + '"' : "") +
          " (unclear wording)",
      );
    return (
      n +
      1 +
      ". " +
      categories[key][0] +
      ": " +
      (facts.join("; ") || unresolved) +
      (unclear.length ? "\n   " + unclear.join("; ") : "")
    );
  });
  return [
    "PROJECT BRIEF (DRAFT)",
    'Generated from client request. Items marked "To be confirmed" need the client\'s answer.',
    "",
    ...lines,
  ].join("\n");
}
