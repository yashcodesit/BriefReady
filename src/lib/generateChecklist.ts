import type { Analysis, Check } from "../types";
import { categories, keys } from "./categories";
export function generateChecklist({ items }: Analysis): Check[] {
  const facts = items.filter((i) => i.status === "Confirmed" && i.checklist);
  const unique = new Map(
    facts.map((i) => [(i.value ?? i.quote!).toLowerCase(), i]),
  );
  return [
    ...Array.from(unique.values(), (i) => ({
      id: i.id,
      text: i.value ?? i.quote!,
      done: false,
      open: false,
    })),
    ...keys
      .filter((k) =>
        items.some((i) => i.category === k && i.status !== "Confirmed"),
      )
      .map((k) => ({
        id: "open-" + k,
        text: categories[k][0] + ": To be confirmed",
        done: false,
        open: true,
      })),
  ];
}
export function checklistText(rows: Check[]) {
  const lines = (open: boolean) =>
    rows
      .filter((r) => r.open === open)
      .map((r) => "- [" + (r.done ? "x" : " ") + "] " + r.text);
  return [
    "Deliverables checklist",
    ...lines(false),
    "",
    "Open items (needs client answer)",
    ...lines(true),
  ].join("\n");
}
