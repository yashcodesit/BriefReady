# Verification results

Executed on Windows with Node.js 24.16.0, npm 11.7.0 and Vitest 3.2.6.

| Check | Result |
| --- | --- |
| `npm test` | 53 passed across 5 test files, 0 failed. Total run time 15.98 seconds. |
| Analysis tests | 36 passed. Coverage includes all six exact examples, quote offsets, rejected evidence, repeated terms, dates, question ordering, checklist and brief provenance, non-English input and the 10,000-character boundary. |
| AI endpoint and evidence tests | 8 passed using mocked provider responses. Includes access checks, invented quotes, repeated quotes, model refusals and incomplete results. Live model quality requires a configured key. |
| Context regressions | 3 passed. Business context, unsupported values paired with real quotes, and alternative dates. |
| React workspace tests | 6 passed. Covered opt-in AI selection, input, examples, filters, evidence navigation, editing, copying, clipboard fallback, priorities, resets and protecting manual edits during regeneration. |
| `npm run build` | Passed strict TypeScript checking and Vite 6.4.1 production bundling. Generated HTML, CSS and JavaScript in `dist/`. |
| Browser smoke check | Loaded the landing screen, selected the Contradictory example and reviewed it. Saw all three status groups, the two quoted spans, the scope conflict message and the generated working documents. |

React interaction tests use jsdom. The browser smoke check used a local development server. Production hosting, native clipboard permissions across browsers, screen-reader behaviour and physical mobile devices were outside the executed checks. A matching source quote can still be interpreted incorrectly by a rule, so review the generated brief before sending it.

