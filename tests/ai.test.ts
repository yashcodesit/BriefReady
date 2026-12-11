import { expect, it } from "vitest";
import { verifiedSuggestions, withSuggestions } from "../src/lib/aiReview";
import { analyze } from "../src/lib/analyze";
import { generateBrief } from "../src/lib/generateBrief";
import { generateChecklist } from "../src/lib/generateChecklist";

it("keeps a quoted exclusion unresolved even when the model calls it confirmed", () => {
  const text = "For phase one, leave membership outside the scope.";
  const [item] = verifiedSuggestions(text, [
    {
      category: "features",
      quote: text,
      status: "Confirmed",
      value: "Build membership",
    },
  ]);
  expect(item.status).toBe("Unclear");
  expect(item.value).toBeUndefined();
  const brief = generateBrief(withSuggestions(analyze(text), [item]));
  expect(brief).toContain("Features: To be confirmed");
  expect(brief).not.toContain("Build membership");
});

it("drops invented, duplicate, ambiguous and malformed candidates", () => {
  const text = "Friday. Friday. Delivery requires signed proof.";
  const valid = {
    category: "done",
    status: "Confirmed",
    quote: "Delivery requires signed proof.",
  };
  expect(
    verifiedSuggestions(text, [
      valid,
      valid,
      { category: "deadline", quote: "Friday" },
      null,
      { category: "tech", quote: "AWS" },
      { category: "__proto__", quote: "Friday" },
    ]),
  ).toHaveLength(1);
});

it("includes verified confirmed findings seamlessly in brief and checklist", () => {
  const text =
    "Patients must book appointments online. Release follows the signed proof.";
  const findings = verifiedSuggestions(text, [
    {
      category: "features",
      status: "Confirmed",
      quote: "Patients must book appointments online.",
      value: "book appointments online",
    },
    {
      category: "done",
      status: "Confirmed",
      quote: "Release follows the signed proof.",
      value: "signed proof",
    },
  ]);
  const result = withSuggestions(analyze(text), findings);
  expect(generateBrief(result)).toContain(
    'Definition of done: signed proof [Source: "Release follows the signed proof."]',
  );
  expect(
    generateChecklist(result)
      .filter((r) => !r.open)
      .map((r) => r.text),
  ).toContain("Book appointments online");
  expect(
    withSuggestions(analyze("Different request"), findings).items.some((i) =>
      findings.some((f) => f.id === i.id),
    ),
  ).toBe(false);
});

it("downgrades approximate budgets, relative dates, and vague terms even if marked confirmed", () => {
  const text = "Make it modern, around $150, ready by next Friday.";
  const items = verifiedSuggestions(text, [
    { category: "design", status: "Confirmed", quote: "modern", value: "modern" },
    {
      category: "budget",
      status: "Confirmed",
      quote: "around $150",
      value: "$150",
    },
    {
      category: "deadline",
      status: "Confirmed",
      quote: "ready by next Friday",
      value: "next Friday",
    },
  ]);
  expect(items).toHaveLength(3);
  expect(items.every((i) => i.status === "Unclear" && i.value === undefined)).toBe(
    true,
  );
});

it("deduplicates overlapping findings and detects merged one-page scope conflicts", () => {
  const text =
    "Build a simple one-page website with user accounts, online payments, and appointment scheduling.";
  const local = analyze(text);
  const findings = verifiedSuggestions(text, [
    {
      category: "project",
      status: "Confirmed",
      quote: "Build a simple one-page website",
      value: "website",
    },
    {
      category: "features",
      status: "Confirmed",
      quote: "user accounts",
      value: "user accounts",
    },
    {
      category: "features",
      status: "Confirmed",
      quote: "online payments",
      value: "online payments",
    },
    {
      category: "features",
      status: "Confirmed",
      quote: "appointment scheduling",
      value: "appointment scheduling",
    },
  ]);
  const merged = withSuggestions(local, findings);
  expect(merged.items.filter((i) => i.category === "project")).toHaveLength(1);
  expect(
    merged.items.some((i) => i.reason === "These may conflict."),
  ).toBe(true);
});
