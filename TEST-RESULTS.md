# Verification results

Executed on Windows with Node.js 24.16.0, npm 11.7.0 and Vitest 3.2.6.

| Check | Result |
| --- | --- |
| `npm test` | 60 passed across 5 test files, 0 failed. |
| Analysis tests | 37 passed. Coverage includes all six exact examples, quote offsets, rejected evidence, repeated terms, dates, question ordering, checklist and brief provenance, non-English input and the 10,000-character boundary. |
| AI endpoint and evidence tests | 11 passed using mocked Groq responses. Includes optional access code checks, invented quotes, repeated quotes, exclusion/uncertainty/approximation guards, model refusals and incomplete results. A live synthetic request through the local development server returned HTTP 200 and two findings. Both quotes matched the original request. |
| Context regressions | 3 passed. Business context, unsupported values paired with real quotes, and alternative dates. |
| React workspace tests | 9 passed. Covered on-device processing, seamless single-click review, silent local fallback, input, examples, filters, evidence navigation, checklist priority groups/quotes/client answers/Ask client jump/undo, editing, copying, clipboard fallback, priorities, resets and protecting manual edits during regeneration. |
| `npm run build` | Passed strict TypeScript checking and Vite 6.4.1 production bundling. Generated HTML, CSS and JavaScript in `dist/`. |

React interaction tests use jsdom. Production hosting, native clipboard permissions across browsers, screen-reader behaviour and physical mobile devices were outside the executed checks. A matching source quote can still be interpreted incorrectly by a rule, so review the generated brief before sending it.
