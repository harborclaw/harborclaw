# Ops agent SOP

Manual for any agent that runs the daily radar flow, whatever model it runs on. Follow it literally. When a step does not fit, stop and label the issue `needs-human`.

Merge rule (Lman's approval on item 329, 2026-12-21): an **L1** `agent` PR on `harborclaw/harborclaw` may be merged by the agent once every check is `SUCCESS` and `mergeable=MERGEABLE`. Anything in the L2 list below is still opened as a PR only, and Lman merges it. Scheduled runs stay OFF.

## What the agent must never do

- Read raw snapshot text. `radar:apply` reads it; the agent only reads the summary.
- Touch `.github/workflows/`, any repo other than `harborclaw/harborclaw`, `main` directly, `SITE_INDEXABLE`, domains, Polar, or Cloudflare.
- Merge an L2 PR (list below), merge by any route other than `--merge`, force push, skip hooks, or edit `data/*.json` by hand.
- Print, write down, or put the token in a URL. Never run `gh auth login`.

## Merging (L1 only)

L2, owner-only (the agent opens the PR, Lman merges): `.github/workflows`, direct pushes to `main`, `SITE_INDEXABLE`, robots and noindex, domains, routes and wrangler config, Polar, Cloudflare, `src/lib/launch-gate.ts`, `data/coffee.json` (plans, prices, checkout links), Terms, Privacy and Refund content, any locale beyond `en` and `zh-tw`, pricing, external posts and emails. The path part of this list is `L2_DENYLIST` in `scripts/open-pr.ts` (it also covers the merge gate itself, `package.json` and the lockfile, so an agent PR cannot loosen its own rules). Anything not in code that is L2 (posts, emails, Polar and Cloudflare dashboards) is not a path, so the agent simply never does it.

One command, same fail-closed token form as a push. Never `gh pr merge` by hand:

```
T="$(security find-generic-password -s harborclaw -w)" && [ -n "$T" ] && GH_TOKEN="$T" npx tsx scripts/open-pr.ts --merge <pr-number>
```

It refuses (non-zero exit, nothing merged, every reason printed) unless all of this holds:

- `origin` is on the allowlist and the repo is `harborclaw/harborclaw`;
- the PR is open, its base is `main`, it has the `agent` label, and its author is the user of the PAT;
- every check run and status on the head SHA is completed with `success` (at least one check run exists, a pending or skipped check blocks), and `mergeable` is `MERGEABLE`;
- every commit in the PR has an `Agent-Run:` trailer;
- no changed file (including a rename source) matches the L2 denylist, and no changed line mentions `SITE_INDEXABLE`.

Then it runs `gh pr merge <n> --rebase --match-head-commit <sha checked>`. No `--admin`, no `--auto`, no fallback to a merge commit or squash: if the rebase is refused, stop and report. After the merge it deletes the remote branch only when it is under `agent/`.

Why rebase: the weekly report counts commits on the first-parent history of `main` that lack the `Agent-Run:` trailer. A rebase puts each PR commit there with its own trailer, so none counts as a human intervention. A merge commit has no trailer and is only excluded by the "merged-in side has the trailer" rule; a squash commit carries a GitHub-built message whose trailer is not guaranteed. Checked against the real history (week of 2026-12-14): the three commits made before the pipeline existed are the only interventions, and each merge commit made through the GitHub merge button counts as one if the exclusion is switched off (15 instead of 3).

## Token

`GH_TOKEN` is a fine-grained PAT (two repos) stored in the macOS login keychain under the service name `harborclaw`. Lman's own `gh` login and git credential can write to other repos, so **never fall back to them**. Every command below fails closed.

Before every push or `gh` call, check that the entry exists (no `-w`, nothing is printed):

```
security find-generic-password -s harborclaw >/dev/null 2>&1
```

If it fails, do not push and do not call `gh`. Finish the work, commit locally, and report "waiting for PAT". Do not poll.

**gh, always in this form** (read the token, abort if empty, run gh with a fresh empty config dir so it cannot use `~/.config/gh/hosts.yml`). One command at a time:

```
T="$(security find-generic-password -s harborclaw -w)" && [ -n "$T" ] && GH_TOKEN="$T" GH_CONFIG_DIR="$(mktemp -d)" gh issue list --label radar-change --state open
```

**There is no raw push or branch-delete command in this SOP.** Every push goes through `scripts/open-pr.ts`, which does the fail-closed work itself. It aborts with an error before any git or gh call when `GH_TOKEN` is empty, runs gh with an empty throwaway `GH_CONFIG_DIR`, resets both credential helpers for `git push` and answers only from `GH_TOKEN`, and refuses to push unless `origin` is exactly `https://github.com/harborclaw/harborclaw.git` or `https://github.com/harborclaw/harborclaw-pro.git` (no variant without `.git`, no old `lmanchu/` redirect, no ssh, no URL with credentials). Run it like this:

```
T="$(security find-generic-password -s harborclaw -w)" && [ -n "$T" ] && GH_TOKEN="$T" npx tsx scripts/open-pr.ts --run-id <run-id> --branch <branch> --title "<title>" --body-file <file> --paths <a,b>
```

Never `export` the token, echo it, write it to a file, put it in a remote URL, or run `gh auth login`.

### One-time check (once per machine, and after any keychain change)

1. `T="$(security find-generic-password -s harborclaw -w)" && [ -n "$T" ] && GH_TOKEN="$T" GH_CONFIG_DIR="$(mktemp -d)" gh auth status` must show the token source as `GH_TOKEN` and no other login.
2. Run the token check. It is one command and it cleans up after itself:

```
npx tsx scripts/open-pr.ts --token-check
```

It loads the PAT fail closed (the keychain entry must exist, an empty token aborts, `GH_CONFIG_DIR` is an empty temp dir, both credential helpers are reset), builds the branch name itself as `agent/token-check-YYYYMMDD` (and refuses anything that does not match `^agent/token-check-[0-9]{8}$`), makes an empty commit on top of `origin/main` with the `Agent-Run:` trailer (it cannot touch `.github/workflows`: the commit has the same tree as `origin/main`), pushes it without force, deletes the branch through the REST API (`DELETE /repos/<owner>/<repo>/git/refs/heads/agent/token-check-<date>`) with the same PAT, then reads the ref again and requires HTTP 404. It prints `token-check ok` on success. On any failure it exits non-zero and prints `LEFT BEHIND: ...` (for example a branch that still exists) and never prints the token. If it fails, stop and report the output; do not delete anything by hand with raw git or gh commands.

If the token check fails on authentication, report it as a blocker. Do not work around it with a URL that contains the token.

## Daily flow

```
radar-change issue open?
  no  -> done
  yes -> download artifact -> radar:apply -> exit code
           0 -> branch + commit + PR, link on issue
           3 -> comment "no data change", close issue
           4 -> label needs-human, comment, stop
           2 -> usage/config/eval-gate error: label needs-human, comment, stop
```

1. List open issues: `gh issue list --label radar-change --state open --json number,title` (in the gh form from the Token section).
2. Find the run id from the issue body (`Raw snapshots (artifact)` link). Download the artifact into a fresh, empty temp dir outside the repo:
   `D="$(mktemp -d)"` then `gh run download <run-id> -n radar-snapshots -D "$D"`. Never open the files in it.
3. From a clean checkout of `origin/main`: `npm ci`, then
   `npm run radar:apply -- --snapshots "$D"` (add `--sources a,b` to limit to some sources; default is the `changed` list in `report.json`).
   The command prints a JSON summary to stdout and writes the same JSON to a file outside the repo (`--summary <path>`, default under the system temp dir). Read only the summary.
4. Act on the exit code:

| Exit | Meaning | Action |
|---|---|---|
| 0 | Changes written to `data/api-pricing.json` / `data/plans.json` (`verification: "auto"`, new `observed_at`, `source_url`) and one entry per real change appended to `data/changes.json` (the summary's `change_entries` lists their ids) | Steps 5 to 7 |
| 3 | Sources changed but no data value did (layout, copy) | Comment "no data change" with the summary's `no_data_change` list, close the issue |
| 4 | Missing known plan or model, ambiguous match, extractor or validation error. Nothing was written | Add label `needs-human`, comment with the summary's `missing_known_plans`, `missing_known_models`, `ambiguous` and `errors`, leave the issue open |
| 2 | Bad arguments, unknown source, missing snapshot report, or the model failed the eval gate | Add label `needs-human`, comment with the one-line message, leave the issue open |

5. Branch and PR. Run `npm run ci` first (it runs `validate:data`, `build`, `check:perf` and `npm test`; `npm test` alone fails without a build because it checks the build output). Then, on a detached HEAD at `origin/main` with the changes uncommitted:
   `T="$(security find-generic-password -s harborclaw -w)" && [ -n "$T" ] && GH_TOKEN="$T" npx tsx scripts/open-pr.ts --run-id <run-id> --branch agent/radar-<date> --title "Radar: price update <date>" --body-file <file> --paths data/api-pricing.json,data/plans.json,data/changes.json`
   The `/changes` page and both feeds pick the entries up on the next build, so no other file needs editing. Entry ids are `<date>-<data row id>-price`; running `radar:apply` again for the same snapshot adds nothing (exit 3, or an id that already exists is skipped). The entry text is generated, flagged as auto-extracted and not yet reviewed; Lman can rewrite it in the PR. The body lists each change from the summary as `old -> new` with its `source_url`. `open-pr` adds the `Agent-Run: <id>` trailer and the `agent` label.
6. Link the PR on the issue with a comment (`gh issue comment <n> --body "PR: <url>"`, gh form from the Token section).
7. If the PR is L1 (the radar flow only touches `data/api-pricing.json`, `data/plans.json`, `data/changes.json`), wait for the checks, then run the `--merge` command from "Merging (L1 only)". If it refuses, leave the PR for Lman and say why. The issue closes when the PR is merged or when the next run sees no change.

## Counting human interventions

The weekly report counts merged PRs or commits on `main` that carry neither the `Agent-Run:` trailer nor the `agent` label. A merge by Lman or by `--merge` of an agent PR does not count. Anything the agent cannot do alone and Lman fixes by hand (a `needs-human` item resolved with a manual commit) counts, so do not hide a failure by editing data by hand; label it. See "Agent PRs and `human_interventions`" in the README.

## Changing the model

The extractor model ids live in `config/models.yaml` (default `cli:claude:claude-haiku-5-5`). Any other model must first run `npm run eval:extract -- --candidate <spec>` and reach 20/20 on the golden set. `radar:apply` enforces it: it exits 2 when `eval/results/` has no 20/20 result for the configured extractor. Commit the passing result file in the same PR as the config change.
