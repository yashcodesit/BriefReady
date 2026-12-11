# BriefReady

BriefReady turns one client request into an editable project brief, a deliverables checklist and prioritised clarification questions. Click a quoted finding to see its evidence in the original. Select a highlighted phrase to jump back to its finding. Select it again to cycle through overlapping findings.

## Try it with one sentence

Paste **“Build a modern website quickly.”** and select **Review request**.

| What the review shows | Evidence | What goes into the brief |
| --- | --- | --- |
| Confirmed project type | “Build a modern website” | Website, with the source quote attached |
| Unclear design direction | “modern” | **To be confirmed**, with the original wording alongside it |
| Unclear timeline | “quickly” | **To be confirmed**, with a question asking for the delivery date |
| Missing budget | No budget was mentioned | **To be confirmed** |

The six built-in examples cover a vague website enquiry, a bakery website, a detailed React marketing site, an informal dog-walking app request, a one-page site with several features, and a café branding project. Try **Contradictory** to see the two pieces of evidence behind a possible scope conflict.

## Run locally

Use Node.js 24 and npm. To start from GitHub, run:

```sh
git clone https://github.com/yashcodesit/BriefReady.git
cd BriefReady
npm ci
npm run dev
```

Open the local URL Vite prints. If you downloaded the [project archive](https://github.com/yashcodesit/BriefReady/raw/refs/heads/main/downloads/BriefReady.zip), extract it, open the directory containing `package.json`, and start with `npm ci`. Choose an example or paste up to 10,000 characters, then select **Review request**.

```sh
npm test
npm run build
npm run preview
```

The build type-checks the source and tests, then produces a static site in `dist/`. The preview command serves that build locally. The archive includes the compiled site as well as the editable source.

## Working with a draft

Edit the brief directly, tick or change checklist rows, or edit the greeting, questions and closing. Changing a question’s priority moves it into the corresponding group. The initial view shows up to eight questions. **Copy questions** includes the entire current list, even when some questions are collapsed. **Copy everything** includes all three documents. **Reset edits** restores one section. Reviewing a revised request or starting over prompts before discarding manual edits.

## How analysis works

1. Split the input into clauses while retaining offsets in the untouched original string.
2. Apply English request, scope, assignment, platform, date and budget patterns. Match vague phrases using whole-word boundaries. Keep each occurrence and prefer the longest phrase on overlap.
3. Classify evidence by category. Flag relative dates, approximate budgets, alternative dates and a potential one-page scope conflict. Separate content handoff dates from the project deadline.
4. Verify every cited span, including both parts of a conflict. Restore source casing. Downgrade a finding to Missing if its quote cannot be located or its extracted value lacks support in the quote.
5. Generate the 14-field brief from verified Confirmed values. Preserve **To be confirmed** as the unresolved field value and show unclear wording on a separate line. Generate client questions from every Unclear or Missing finding.

Standard review and editing run in browser memory. Refreshing or closing the tab clears the draft. Copy anything you want to keep. Standard review works without accounts or API keys.

## Optional AI evidence review

Open **Optional AI review** under the input form. On a configured deployment, enter the private review access code and choose **Send request to OpenAI**. This sends the original request through a Vercel Function to OpenAI. The function sets `store: false`. BriefReady does not save the request or the access code.

The model proposes a category and a verbatim excerpt. The server discards excerpts absent from the request. The browser independently checks the survivors, restores source offsets and discards duplicate suggestions. Each suggestion starts at **Skip**. Choose **Unclear** to generate a follow-up question or **I confirm this requirement** to include the literal quote as a confirmed value. Then select **Review request**. Check the whole request for negation, conditions and later corrections before confirming. Editing the request clears previous suggestions.

### Enable AI on Vercel

In the project's Production environment variables, set `OPENAI_API_KEY` to a funded OpenAI project key and `BRIEFREADY_AI_ACCESS_CODE` to a long random secret shared only with approved reviewers. Both are server-only. Do not prefix either with `VITE_`. Redeploy after changing them. `OPENAI_MODEL` optionally overrides the default `gpt-5.4-mini` with a Responses API model that supports strict structured outputs. Paid calls use the key owner's OpenAI account. The endpoint caps request length and output size. Rotate the code if it is disclosed.

Use `vercel dev` with server-only environment variables for local AI testing. Plain Vite, the prebuilt static files, and static-only Netlify hosting support standard review. The AI endpoint is implemented in [api/review.mjs](api/review.mjs). [OpenAI structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs)

## Project structure

| Location | Purpose |
| --- | --- |
| [src/App.tsx](src/App.tsx) | Coordinates request entry, review, editing, and discard confirmation. |
| [src/components](src/components) | Request form, source highlighting, review filters, editable documents and clipboard controls. |
| [src/lib/analyze.ts](src/lib/analyze.ts) | Extracts candidate findings, classifies ambiguity and checks for scope conflicts. |
| [src/lib/verifyQuotes.ts](src/lib/verifyQuotes.ts) | Validates evidence against the original request before rendering or document generation. |
| [src/lib](src/lib) | Category definitions, vague terms, examples, question templates and document generators. |
| [tests](tests) | Vitest analysis and regression tests, plus React Testing Library interaction tests using jsdom. |
| [dist](dist) | Prebuilt production HTML, JavaScript and CSS for a static host. |

The UI uses React 18, TypeScript, Tailwind CSS and Lucide icons. Vite runs the development server and bundles the production assets. Dependency versions are recorded in the npm lockfile.

## Verification

Run `npm test` to exercise all six examples and the editing workflow. Run `npm run build` to type-check and compile. The [verification report](TEST-RESULTS.md) describes the 53 automated tests, the browser smoke check and the limits of the checks performed.

## Deployment

**Vercel.** Put the extracted source in a Git repository and import the repository into Vercel. Set the project root to the folder containing `package.json`. Select Vite, set the build command to `npm run build` and the output directory to `dist`. Select Node.js 24 and deploy. [Vite deployment guide for Vercel](https://vite.dev/guide/static-deploy.html#vercel)

**Netlify.** Import the repository into Netlify, select the deployment branch and set the base directory to the project root. Use `npm run build` as the build command and `dist` as the publish directory. Select Node.js 24 and deploy. [Vite deployment guide for Netlify](https://vite.dev/guide/static-deploy.html#netlify)

Open the deployed URL, load **Very vague**, and review it. The project type should be **website**, with **modern** and **quickly** marked Unclear. Both hosts can serve this as a single static page.

## Assumptions and limits

- The category covering audience and purpose is split into two decisions, matching the requested brief. Summary counts represent findings, so a category can include both explicit scope and unresolved wording.
- Relative dates have no assumed start date. Numeric slash dates require clarification. Currency and dates retain their original spelling. The parser does not convert currencies or calculate deadlines.
- The interface uses a light theme and keeps drafts in memory. Manual edits are user-authored and can change any text after generation.
- Rules favour explicit English phrases. Unusual grammar, cross-sentence corrections, dates used in multiple contexts, negation and indirect requests can still be missed or misclassified. Quote verification establishes that the words occurred. The user should review what they mean in context before sending a brief.

## Three future improvements

1. Add locale-aware date and currency rules with regression cases for ambiguous formats.
2. Extend the evaluation corpus with indirect requests, scope changes and excluded work.
3. Add optional local draft history so users can compare revisions and recover earlier wording.

See `FILE-TREE.txt` for the complete archive inventory and `TEST-RESULTS.md` for the executed checks.

