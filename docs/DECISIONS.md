# Decisions, 1 January 2027

The owner asked Claude to settle the open points. Each one can be changed.

| Point | Decision | Where |
|---|---|---|
| Scoring weights | Technical 25, trade experience 25, qualification 15, safety 10, service record 10 (85). Interview performance adds 15 in the final stage (100) | Trade list, `logic.js` |
| Ratings | 0 nothing stated, 3 meets the need, 5 outstanding with proof | `app.js` |
| Qualifying score | 50%. Trainee and helper 15% | `trades.js` |
| Equal scores | Technical skills, then trade experience, then a person decides | `logic.js` |
| Trades | 20 standard trades | `trades.js` |
| Practical test | 30% of the final score once all six tasks are marked | `trades.js` |
| Trade decision | AI suggests, a person confirms. No hire without a confirmed trade | `app.js` |
| Admin absent | Hire approvals wait. HR cannot approve | `server.mjs` |
| Wrong handover | Never replaced. Write a correction note on the employee record | `server.mjs` |
| Candidates not hired | Listed for deletion after 12 months. A person deletes them | `trades.js` |
| Identity cards | Numbers are hidden in saved text. Remove the original once checked | `logic.js` |
| Offer | Open for 7 days. 6 months probation. Notice 7 days in probation, then 30 days | `trades.js` |
| Reports | 35, listed in the portal. Number 35 is for Admin only | `app.js` |
| Backup | Every 24 hours and at each start, 30 days kept | `store.mjs` |

The original specification named 35 reports without listing them, so this list is new. The offer letter conditions and the privacy rules need a check by a labour law adviser before use.

## Different from the first specification

- SQLite on your own server replaces Google Sheets and Apps Script. HR therefore never gets direct access to the data file.
- With Claude, resumes are sent to Anthropic's AI service to be read. The free reader on the web link sends nothing. The first specification had this off by default.
