import { expect, it } from "vitest";
import { analyze } from "../src/lib/analyze";
import { verifyQuotes } from "../src/lib/verifyQuotes";

it("keeps a client's business separate from requested features", () => {
  const result = analyze("I need a website for my shop.");
  expect(result.items.find(item => item.category === "features")?.status).toBe("Missing");
});

it("requires both the quoted span and the extracted value to be supported", () => {
  const [item] = verifyQuotes("Build a website", [{
    id: "1", category: "project", status: "Confirmed", label: "Project type",
    value: "mobile app", quote: "Build a website"
  }]);
  expect(item.status).toBe("Missing");
  expect(item.value).toBeUndefined();
});

it("does not pick a date from alternatives in a single sentence", () => {
  const a = analyze("Deliver by March 5 or March 8.");
  expect(a.items.filter(i => i.category === "deadline").map(i => i.status)).toEqual(["Unclear", "Unclear"]);
});

