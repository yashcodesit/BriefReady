import { describe, it, expect } from "vitest";
import { analyze, splitClauses } from "../src/lib/analyze";
import { examples } from "../src/lib/examples";
import { keys } from "../src/lib/categories";
import { detectVague, vagueTerms } from "../src/lib/vagueTerms";
import { verifyQuotes } from "../src/lib/verifyQuotes";
import { generateBrief } from "../src/lib/generateBrief";
import { generateChecklist, checklistText } from "../src/lib/generateChecklist";
import { generateQuestions, priorities } from "../src/lib/generateQuestions";
import { highlight } from "../src/lib/highlight";
import type { BriefItem } from "../src/types";

const input: BriefItem = {
  id: "a",
  category: "project",
  label: "website",
  status: "Confirmed",
  quote: "WEBSITE",
};
describe("source evidence", () => {
  it("restores original case and honours a valid repeated offset", () => {
    expect(
      verifyQuotes("WEBSITE Website", [{ ...input, quoteStart: 8 }])[0],
    ).toMatchObject({ quote: "Website", quoteStart: 8, quoteEnd: 15 });
  });
  it.each(["Confirmed", "Unclear"] as const)(
    "downgrades %s invented evidence and removes unverified data",
    (status) => {
      expect(verifyQuotes("Nothing here", [{ ...input, status }])[0]).toEqual(
        expect.objectContaining({ status: "Missing" }),
      );
      expect(
        verifyQuotes("Nothing here", [{ ...input, status }])[0],
      ).not.toHaveProperty("quote");
    },
  );
  it("requires both conflict quotes", () =>
    expect(
      verifyQuotes("Website", [
        { ...input, extra: { quote: "nope", quoteStart: 0, quoteEnd: 4 } },
      ])[0].status,
    ).toBe("Missing"));
  it("treats regex punctuation literally", () =>
    expect(verifyQuotes("aXb", [{ ...input, quote: "a.b" }])[0].status).toBe(
      "Missing",
    ));
  it("preserves clause offsets across punctuation and emails", () => {
    const s = "   Text.\n email a@b.com; last!";
    expect(
      splitClauses(s).map((c) => s.slice(c.start, c.start + c.text.length)),
    ).toEqual(["Text", "email a@b.com", "last"]);
  });
});
describe("vocabulary and dates", () => {
  it("covers the dictionary with reasons and questions", () => {
    expect(vagueTerms.length).toBeGreaterThanOrEqual(60);
    for (const v of vagueTerms) {
      expect(v.reason).toBeTruthy();
      expect(v.question).toBeTruthy();
    }
  });
  it("matches boundaries, longest phrases, repeats, and endpoint offsets", () => {
    expect(
      detectVague("FAST breakfast the usual stuff fast").map((t) => [
        t.quote,
        t.quoteStart,
      ]),
    ).toEqual([
      ["FAST", 0],
      ["the usual stuff", 15],
      ["fast", 31],
    ]);
  });
  it.each(["by March 5", "Deadline is 15 March 2026", "Launch by 2026-03-15"])(
    "accepts explicit dates in %s",
    (s) =>
      expect(
        analyze(s).items.some(
          (i) => i.category === "deadline" && i.status === "Confirmed",
        ),
      ).toBe(true),
  );
  it.each(["in 2 weeks", "next Friday", "by 5/3/2026", "end of month"])(
    "flags ambiguous dates in %s",
    (s) =>
      expect(
        analyze(s).items.some(
          (i) => i.category === "deadline" && i.status === "Unclear",
        ),
      ).toBe(true),
  );
  it("preserves conflicting deadline statements as unresolved", () =>
    expect(
      analyze("Deadline is March 5. Deadline is March 8.")
        .items.filter((i) => i.category === "deadline")
        .every((i) => i.status === "Unclear"),
    ).toBe(true));
});
describe("six built-in requests", () => {
  it.each(examples)(
    "%s maintains evidence, brief, question and checklist invariants",
    (_, s) => {
      const a = analyze(s),
        brief = generateBrief(a),
        questions = generateQuestions(a);
      expect(new Set(a.items.map((i) => i.category)).size).toBe(keys.length);
      for (const i of a.items) {
        if (i.status === "Missing") expect(i.quote).toBeUndefined();
        else expect(s.slice(i.quoteStart, i.quoteEnd)).toBe(i.quote);
        if (i.status === "Confirmed") {
          expect(i.quote).toContain(i.value);
          expect(brief).toContain(i.value + ' [Source: "' + i.quote + '"]');
        } else
          expect(
            questions.filter((q) => q.relatedItemId === i.id),
          ).toHaveLength(1);
      }
      for (const line of brief.split("\n").filter((l) => /^\d+\./.test(l)))
        expect(line).toMatch(/: To be confirmed$|\[Source: "/);
      expect(
        highlight(s, a.items)
          .map((p) => p.text)
          .join(""),
      ).toBe(s);
      expect(questions.map((q) => priorities.indexOf(q.priority))).toEqual(
        questions.map((q) => priorities.indexOf(q.priority)).sort(),
      );
      expect(checklistText(generateChecklist(a))).toContain(
        "Open items (needs client answer)",
      );
    },
  );
  it("vague website keeps its exact project phrase and only two unclear findings", () => {
    const a = analyze(examples[0][1]);
    expect(
      a.items
        .filter((i) => i.status === "Confirmed")
        .map((i) => [i.value, i.quote]),
    ).toEqual([["website", "Build a modern website"]]);
    expect(
      a.items.filter((i) => i.status === "Unclear").map((i) => i.quote),
    ).toEqual(["modern", "quickly"]);
    for (const k of [
      "pages",
      "features",
      "content",
      "done",
      "budget",
      "audience",
    ])
      expect(a.items.find((i) => i.category === k)?.status).toBe("Missing");
  });
  it("bakery names a page and feature without inferring audience", () => {
    const a = analyze(examples[1][1]);
    expect(a.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ value: "menu page" }),
        expect.objectContaining({ value: "contact form" }),
        expect.objectContaining({ category: "audience", status: "Missing" }),
      ]),
    );
  });
  it("detailed example confirms most findings and distinguishes asset and delivery dates", () => {
    const a = analyze(examples[2][1]);
    expect(
      a.items.filter((i) => i.status === "Confirmed").length,
    ).toBeGreaterThan(a.items.length / 2);
    expect(
      a.items.filter((i) => i.category === "deadline").map((i) => i.value),
    ).toEqual(["15 March 2026"]);
    expect(a.items.find((i) => i.category === "pages")?.quote).toContain(
      "Pricing, Contact",
    );
    expect(a.items.find((i) => i.category === "after")?.status).toBe("Missing");
  });
  it("messy chat captures app and responsibility without inferring features", () => {
    const a = analyze(examples[3][1]);
    expect(a.items.some((i) => i.value === "app")).toBe(true);
    expect(
      a.items.some(
        (i) => i.category === "roles" && i.quote?.includes("cousin"),
      ),
    ).toBe(true);
    expect(a.items.find((i) => i.category === "features")?.status).toBe(
      "Missing",
    );
  });
  it("scope conflict carries both source spans", () => {
    const a = analyze(examples[4][1]),
      c = a.items.find((i) => i.reason === "These may conflict.");
    expect(c?.quote).toContain("one-page");
    expect(c?.extra?.quote).toContain("booking system");
  });
  it("logo project keeps price approximate and Friday unresolved", () => {
    const a = analyze(examples[5][1]);
    expect(
      generateChecklist(a)
        .filter((r) => !r.open)
        .map((r) => r.text),
    ).toEqual(["Logo", "Brand colours", "Three concepts"]);
    expect(a.items.find((i) => i.category === "budget")?.status).toBe(
      "Unclear",
    );
    expect(a.items.find((i) => i.category === "deadline")?.status).toBe(
      "Unclear",
    );
  });
  it("attaches source quotes, related unclear terms, and priority groups to checklist rows", () => {
    const a = analyze(examples[0][1]);
    const rows = generateChecklist(a);
    const website = rows.find((r) => !r.open);
    expect(website?.text).toBe("Website");
    expect(website?.quote).toBe("Build a modern website");
    expect(website?.unclear?.map((u) => u.quote)).toContain("modern");

    const deadline = rows.find((r) => r.open && r.category === "deadline");
    expect(deadline?.priority).toBe("High");
    expect(deadline?.status).toBe("Unclear");
    expect(deadline?.label).toBe("Deadline / timeline");

    const goal = rows.find((r) => r.open && r.category === "goal");
    expect(goal?.priority).toBe("Low");
    expect(goal?.status).toBe("Missing");

    const exported = checklistText(rows);
    expect(exported).toContain('- [ ] Website [Build a modern website]');
    expect(exported).toContain('- [ ] Deadline / timeline: To be confirmed [quickly]');
  });
});
it.each(["", "   ", "你好！", '<> & "😀"', "x".repeat(10000)])(
  "handles edge inputs",
  (s) =>
    expect(analyze(s).items.every((i) => i.status === "Missing")).toBe(true),
);
it.each([
  "Do not build a website with login.",
  "Maybe build a website.",
  "If we need a website, use React.",
])("withholds uncertain scope in %s", (s) =>
  expect(analyze(s).items.filter((i) => i.status === "Confirmed")).toHaveLength(
    0,
  ),
);
