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
