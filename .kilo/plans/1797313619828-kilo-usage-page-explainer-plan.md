# Plan: Explain `app.kilo.ai/usage`

## Goal
Deliver a concise, accurate explanation of Kilo's Usage page at `https://app.kilo.ai/usage` — what it shows, how to read/filter it, and common gotchas. No code changes to `E:\Nexora`.

## Decision (confirmed by user)
- Intent: **Explain usage page** (not integrate usage API into Nexora, not audit/reduce the user's personal spend, not troubleshoot a specific balance).
- Out of scope: accessing the user's personal account data (page requires Kilo sign-in; unauthenticated fetch returns “Sign in to Kilo”), Nexora source edits, Analytics API implementation.

## Verified facts to cover (from Kilo docs, fetched 2026-12-15)
Sources:
- `https://kilo.ai/docs/gateway/usage-and-billing`
- `https://kilo.ai/docs/collaborate/teams/analytics`
- `https://kilo.ai/docs/getting-started/cost-controls-and-usage-safeguards`
- `https://kilo.ai/docs/getting-started/adding-credits`

### 1. What the page is / scope
- Authenticated dashboard for **Kilo Gateway** usage only — does **not** include usage via the extension/CLI to non-Kilo providers.
- Separate balances/scopes: **Personal vs Organization** are not shared; switch scope (IDE environment selector, CLI `/teams`, or web profile/org selector) if numbers look wrong. FAQ: credits “in one environment” showing low balance in the other is expected.
- Org-wide data visibility: Owners/Admins/Billing Managers; other roles see only their own usage in that org (server-enforced, mirrored in native clients).

### 2. Headline metrics
- Total Spent (USD), Total Requests, Avg Cost per Request, Total Tokens (input+output), Active Users.

### 3. Filters & breakdowns (web)
- Periods: Past Week (7d), Past Month (30d), Past Year (365d), All.
- “Only my usage” toggle: personal vs team-wide (org scope).
- Views: **By Day** (date/cost/requests/tokens/users; expand row → per-user), **By Model & Day** (model ID e.g. `anthropic/claude-sonnet-4`, expand → users), **By Project** (name from `.git/config` `origin` remote, e.g. `example-repo`; override via `.kilo/config.json` `{ "project": { "id": "my-project" } }`, legacy `.kilocode/config.json` fallback).
- Cloud Agent compute shown in its own section, separate from inference; billed per second while container awake; counts toward spend alerts.
- Request Logs (org Owners/Admins/Billing Managers): per-request time/user/model/provider/cost/input+output tokens/BYOK flag, routing/failover attempts.

### 4. How cost is calculated
- Microdollar precision (1 USD = 1,000,000 microdollars); flow: balance check → upstream request → token/cost extraction → atomic balance deduction.
- Charged at upstream provider rates, no markup (docs vary on payment-processing fee wording — avoid asserting current fee %; say check checkout/`kilo.ai/pricing`).
- Token fields: input, output, cache-write, cache-hit (discounted); tokens from upstream model's native tokenizer, not re-tokenized by Gateway.

### 5. $0 rows that still appear (call out explicitly — common confusion)
- Free models (`:free`, e.g. `kilo-auto/free`): tracked, not billed; rate-limited 200 req/hour/IP → HTTP 429.
- BYOK (own API key): $0 on Kilo's side, billed directly by provider.
- Sign in with ChatGPT (`openai-chatgpt` provider filter): $0, token totals still shown; not covered by buying Kilo credits if ChatGPT limit hit.

### 6. Balance, limits, alerts (where to act from Usage/billing views)
- Balance zero → paid requests HTTP 402 with `buyCreditsUrl: https://app.kilo.ai/credits`.
- Org: shared credit pool, per-user daily limits (reset midnight UTC), auto top-up (min $50 balance / $100 purchase per cost-controls doc; viewing balance/expiry alone never triggers a charge), minimum-balance alerts.
- Spend alerts per scope (Personal and each Org separate): spending-limit rule (rolling 24h/7d/30d) and spend-spike rule (1h vs previous 14d hourly rate, 1x–50x), email to billing contacts + optional mobile push.
- Credit expiry: paid one-time/auto-top-up credits expire 1 calendar year after purchase (UTC); Kilo Pass allotments expire 1 year after each issuance; Apple IAP credits don't expire; earliest-expiring spent first, non-expiring last; existing balances keep prior terms.

### 7. How to read an unexpectedly high number (troubleshooting checklist)
1. Confirm correct Personal vs Org scope and “Only my usage” toggle.
2. By Model & Day: accidental frontier model on routine work.
3. Long/uncompacted sessions (history re-billed as input every request), unused MCP servers (tool definitions in every system prompt), `@folder` attaches, doom-loop/auto-approve retries.
4. Filter provider `openai-chatgpt` / BYOK / `:free` before concluding billed spend is real.

## Deliverable format
Short structured answer (not a Nexora change):
1. One-line: what `/usage` is + sign-in/scope caveat.
2. Metrics table, filters/breakdowns, $0-row callout.
3. “Why does my number look wrong?” checklist (scope, $0 rows, non-Gateway providers excluded).
4. Links to the 4 doc sources above.
Keep under ~350 words in chat unless user asks for depth; no personal figures invented.

## Risks / accuracy notes
- Docs/pricing/fees change without notice — date-stamp claims and link sources; do not hard-code fee % (docs currently conflict across pages).
- UI labels may differ slightly between web, VS Code Profile → Usage row, and mobile (7/30/90-day native view per `llms.txt`) — note web `/usage` is canonical for this answer.
- Do not claim to have viewed the user's data.
