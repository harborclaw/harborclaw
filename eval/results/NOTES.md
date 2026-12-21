# Eval notes, 2026-12-21

One run per candidate (the Claude run was repeated once after fixing two bugs: plan names in the golden set followed
the page's hidden `data-plan` keys instead of its visible names, and the scorer rejected `billing: null` on a single-price plan).

| Candidate | Result |
| --- | --- |
| `cli:claude:claude-haiku-5-5` (`claude -p`, no tools) | scored, see `2026-12-21-cli-claude-claude-haiku-5-5.json` |
| `cli:codex:gpt-6-luna` (`codex exec`, read-only) | not run: codex CLI is installed but its login token expired ("Your access token could not be refreshed"). Needs `codex login` by Lman. |
| `cli:gemini:gemini-3.8-flash` (`gemini -p`) | not run: gemini CLI is installed but not logged in (it asks for browser OAuth). Needs a login by Lman. |
| opencode, pi | installed; not wired as adapters. opencode has an OpenAI OAuth login stored but no verified no-tools lockdown yet; pi only routes to a local proxy outside this repo's scope. |

Tokens and wall time are as reported by each CLI. `reported_cost_usd` is an API-equivalent figure from the Claude CLI; the run itself used the stored subscription login.

## Update: known plan ids and the `missing` flag

The first final run scored 19/20: the model did not return the Gemini Team Standard plan at all, and nothing flagged it.
Fix: for plan sources the extractor now receives the plan ids from the previous verified snapshot (`knownPlans`; in this eval, the verified plans in the golden set for that source). It must return one record per id, or `{"product": <id>, "missing": true, ...nulls}` when it cannot find it. The scorer counts a flagged-missing or silently absent known plan as a failed entry and lists it under `missing_known_plans` (also printed by `eval/run.ts`).

Rerun once, same candidate: `cli:claude:claude-haiku-5-5` scored **20/20** (96.3 s, 8 calls, 128,520 input and 22,744 output tokens, `missing_known_plans` empty). The Team Standard plan is now returned with price 25 monthly.
This is one run of a small golden set, so 20/20 shows the fix works on this page; it is not a general accuracy claim. Known ids also make a plan that disappears from a page visible instead of silent, which is the point for the radar.
