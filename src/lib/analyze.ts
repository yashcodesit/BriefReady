import type { Analysis, BriefItem, Category, Evidence } from "../types";
import { categories, keys } from "./categories";
import { detectVague } from "./vagueTerms";
import { verifyQuotes } from "./verifyQuotes";

const month =
  "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";
const calendar = new RegExp(
  "\\b(?:\\d{4}-\\d{2}-\\d{2}|\\d{1,2}/\\d{1,2}/\\d{4}|\\d{1,2}(?:st|nd|rd|th)? " +
    month +
    "(?: \\d{4})?|" +
    month +
    " \\d{1,2}(?:st|nd|rd|th)?(?:,? \\d{4})?)\\b",
  "i",
);
const relative =
  /\b(?:end of (?:the |next |this )?month|in \d+ (?:days?|weeks?|months?)|(?:next |by )(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday))\b/i;
const feature =
  /\b(?:contact form|log[ -]?in|sign[ -]?up|payments?|checkout|booking(?: system)?|appointments?|blog|shop|CMS|admin panel|search|newsletter|chat|analytics|SEO|multilingual|mobile[- ]friendly|dark mode|animations?)\b/gi;
const noun =
  "(?:landing page|mobile app|web app|website|site|app|online store|store|shop|portfolio|logo|dashboard)";
const request =
  /\b(?:build|create|design|develop|make|need|want|set up|include|add|implement|must have|must support|requires?)\b/i;
const project = new RegExp(
  "\\b(?:build|create|design|develop|make|need|want|set up)\\s+(?:(?:me|us|a|an|the|new|modern|simple|marketing|responsive|clean|business|company|[\\w]+-page)\\s+){0,6}(" +
    noun +
    ")\\b",
  "i",
);
const pages =
  /\b(?:(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|single)[ -]pages?(?:\s+(?:marketing )?(?:site|website))?(?:\s*\([^)]*\))?|(?:menu|home|about|contact|services|pricing|blog|FAQ|gallery|portfolio|shop) page)\b(?:\s*\([^)]*\))?/gi;
const assignment =
  /\b(?:we|I|you|(?:the )?client|my cousin)(?:\s+(?:will|should|must)|['’]ll)\s+(?:provide|send|supply|write|handle|do|create|deliver)\b|\bplease handle\b/i;
export const uncertain =
  /\b(?:no|not|never|without|avoid|exclude|maybe|might|could|perhaps|possibly|if|unless|instead of|existing|previous|used to|examples?|optional|either|or|wish|whether|undecided|undecided on|unsure|considering|competitor|formerly|last year|don['’]t|doesn['’]t|won['’]t|isn['’]t|can['’]t|didn['’]t|wouldn['’]t)\b/i;
export function splitClauses(text: string) {
  const clauses: { text: string; start: number }[] = [];
  let start = 0;
  for (const stop of text.matchAll(/[!?;]+|[.](?=\s|$)|\n+|$/g)) {
    const raw = text.slice(start, stop.index),
      clean = raw.trim();
    if (clean) clauses.push({ text: clean, start: start + raw.indexOf(clean) });
    start = stop.index! + stop[0].length;
  }
  return clauses;
}

export function analyze(original: string): Analysis {
  const items: BriefItem[] = [];
  const evidence = (start: number, quote: string): Evidence => ({
    quote,
    quoteStart: start,
    quoteEnd: start + quote.length,
  });
  const add = (item: Omit<BriefItem, "id">) =>
    items.push({ ...item, id: "finding-" + items.length });
  for (const c of splitClauses(original)) {
    const s = c.text;
    const hesitant =
      uncertain.test(s) ||
      (original.charAt(c.start + s.length) === "?" &&
        !/\bcan (?:you|u) (?:make|build|create)\b/i.test(s));
    function record(
      category: Category,
      quote: string,
      value = quote,
      checklist = false,
      reason?: string,
      offset = s.indexOf(quote),
    ) {
      const why =
        reason ||
        (hesitant
          ? "The wording may be conditional, excluded or undecided."
          : undefined);
      add({
        category,
        status: why ? "Unclear" : "Confirmed",
        label: why ? categories[category][0] : value,
        value: why ? undefined : value,
        checklist: checklist && !why,
        reason: why,
        ...evidence(c.start + offset, quote),
      });
    }
    const p = project.exec(s);
    if (p) record("project", p[0], p[1], true);
    if (p && /\band brand colou?rs\b/i.test(s))
      record("project", s.match(/brand colou?rs/i)![0], undefined, true);
    const concepts = s.match(/\b(?:\d+|two|three|four|five) concepts\b/i);
    if (concepts) record("project", concepts[0], undefined, true);
    if (request.test(s) || p || /^\s*(?:pages|screens):/i.test(s)) {
      for (const m of s.matchAll(pages))
        record("pages", m[0], undefined, true, undefined, m.index);
      const list = s.match(/\b(?:pages|screens)\s*:\s*([\w ,&-]+)/i);
      if (list) record("pages", list[0], undefined, true);
    }
    if (
      request.test(s) ||
      /\bmust\b/i.test(s) ||
      /^(?:features?|functionality)\s*:/i.test(s)
    ) {
      for (const f of s.matchAll(feature)) {
        // Require a feature in a requested list or the subject of a requirement.
        // A shop mentioned in "a website for my shop" is business context.
        const before = s.slice(0, f.index);
        const after = s.slice(f.index! + f[0].length);
        const scope = before.match(/\b(?:with|includes?|including|add|implement|need|want|requires?|features?:|functionality:|must (?:have|support))\s*([^:;]*)$/i);
        const inList = scope && !/\b(?:for|from|about|at|my|our|their|like|replace|remove|beside|instead)\b/i.test(scope[1]);
        if (!inList && !/^\s+(?:must|shall|needs to)\b/i.test(after)) continue;
        // A page name or a project noun alone does not establish functionality.
        if (
          s.lastIndexOf("(", f.index) > s.lastIndexOf(")", f.index) ||
          p?.[1] === f[0] ||
          /^ page\b/i.test(s.slice(f.index! + f[0].length))
        )
          continue;
        const predicate = s
          .slice(f.index!)
          .match(/^contact form must email [^\s]+/i);
        record(
          "features",
          predicate?.[0] ?? f[0],
          undefined,
          true,
          undefined,
          f.index,
        );
      }
    }
    if (assignment.test(s)) {
      record("roles", s);
      if (/\b(copy|content|text|images?|brand(?:ing)?|logos?)\b/i.test(s))
        record("content", s);
    }
    const tech = s.match(
      /\b(?:built in|using|use|deployed on|hosted on|must (?:use|run on))\s+(?:React|Vercel|WordPress|Shopify|Netlify|Vue|AWS)(?: and (?:deployed|hosted) on (?:Vercel|Netlify|AWS))?/i,
    );
    if (tech) record("tech", tech[0]);
    if (
      !tech &&
      /\b(?:must|should|need to|only|no more than|within|must support)\b.*\b(?:devices?|domain|hosting|WordPress|Shopify|React|iOS|Android|Safari|Chrome|API|integration)\b/i.test(
        s,
      )
    )
      record("tech", s);
    if (/\b(?:must|should|need|want|make)\b.*\bmobile[- ]friendly\b/i.test(s))
      record("tech", s);
    if (
      /\b(?:use|follow|match) (?:our |the )?(?:brand guidelines|brand colours|brand colors|style guide)\b/i.test(
        s,
      )
    )
      record("design", s);
    const goal =
      s.match(/\b(?:goal is|purpose is|aim is)\s+(.+)/i) ??
      s.match(/\bbut for\s+([^?!.,;]+)/i);
    if (goal) record("goal", goal[0], goal[1]);
    if (
      /\b(?:target audience is|intended for|target users are|designed for)\b/i.test(
        s,
      )
    )
      record("audience", s);
    if (
      /\b(?:approved when|done when|success means|acceptance criteria (?:are|include))\b/i.test(
        s,
      )
    )
      record("done", s);
    if (
      /\b(?:approved by|signs off|revision rounds?|rounds? of revisions?)\b/i.test(
        s,
      )
    )
      record("approval", s);
    if (
      /\b(?:will|must|include|need|want)\b.*\b(?:maintenance|handover|training|post-launch support)\b/i.test(
        s,
      )
    )
      record("after", s);
    // Asset handoff dates belong to the responsibility statement, not the project deadline.
    if (
      !assignment.test(s) &&
      !/\b(?:meeting|invoice|payment|founded|started|deposit)\b/i.test(s)
    ) {
      if (/\b(?:by|deadline|deliver|launch|due|finish)\b/i.test(s)) {
        for (const d of s.matchAll(new RegExp(calendar, "gi")))
          record(
            "deadline",
            d[0],
            undefined,
            false,
            d[0].includes("/") ? "Confirm the date format." : undefined,
            d.index,
          );
      }
      const r = relative.exec(s);
      if (r)
        record(
          "deadline",
          r[0],
          undefined,
          false,
          "A calendar date or starting point is needed.",
        );
    }
    const money = s.match(
      /(?:[$₹€£]\s?\d[\d,]*(?:\.\d+)?k?|\b\d[\d,]*(?:\.\d+)?\s*(?:dollars|rupees|euros|pounds|k)\b)/i,
    );
    if (
      money &&
      (/\b(?:budget|pay|spend|cost limit)\b/i.test(s) || s === money[0])
    )
      record(
        "budget",
        s,
        undefined,
        false,
        /\b(around|about|roughly|approximately)\b/i.test(s)
          ? "The amount is approximate."
          : undefined,
      );
  }
  for (const v of detectVague(original)) {
    let category = v.category;
    if (
      category === "pages" &&
      !/\b(?:pages?|screens?)\b/i.test(
        original.slice(v.quoteStart, v.quoteEnd + 18),
      )
    )
      category = "project";
    add({ ...v, category, status: "Unclear", label: v.quote });
  }
  return finalizeAnalysis(original, items);
}
export function finalizeAnalysis(original: string, rawItems: BriefItem[]): Analysis {
  const items = rawItems.map((item) => ({ ...item }));
  const one = items.find(
    (i) =>
      i.category === "pages" && /\b(one|1|single)[ -]page/i.test(i.quote ?? ""),
  );
  const features = items
    .filter((i) => i.category === "features" && i.status === "Confirmed")
    .sort((a, b) => (a.quoteStart ?? 0) - (b.quoteStart ?? 0));
  if (one?.quote && features.length >= 3) {
    const a = features[0].quoteStart!,
      b = features.at(-1)!.quoteEnd!;
    items.push({
      id: "finding-" + items.length,
      category: "features",
      status: "Unclear",
      label: "Potential scope conflict",
      ...(() => {
        const prefix =
          original.slice(0, one.quoteStart).match(/\bsimple\s+$/i)?.[0] ?? "";
        return {
          quote: prefix + one.quote,
          quoteStart: one.quoteStart! - prefix.length,
          quoteEnd: one.quoteStart! + one.quote.length,
        };
      })(),
      extra: { quote: original.slice(a, b), quoteStart: a, quoteEnd: b },
      reason: "These may conflict.",
      question: "Which features must fit within the one-page scope?",
    });
  }
  for (const cat of ["budget", "deadline"] as const) {
    const found = items.filter(
      (i) => i.category === cat && i.status === "Confirmed",
    );
    if (new Set(found.map((i) => (i.value ?? i.quote)?.toLowerCase())).size > 1)
      for (const item of found) {
        item.status = "Unclear";
        item.value = undefined;
        item.checklist = false;
        item.reason = "Multiple values were stated. Confirm which applies.";
      }
  }
  for (const category of keys)
    if (!items.some((i) => i.category === category))
      items.push({
        id: "finding-" + items.length,
        category,
        status: "Missing",
        label: categories[category][0],
        reason: categories[category][2],
      });
  return { original, items: verifyQuotes(original, items) };
}
