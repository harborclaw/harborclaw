# Ops agent SOP

Manual for any agent that runs the daily radar flow, whatever model it runs on. Follow it literally. When a step does not fit, stop and label the issue `needs-human`.

Phase 1 rule: the agent opens PRs and never merges. Lman merges.

## What the agent must never do

- Read raw snapshot text. `radar:apply` reads it; the agent only reads the summary.
- Touch `.github/workflows/`, any repo other than `lmanchu/harborclaw`, `main` directly, `SITE_INDEXABLE`, domains, Polar, or Cloudflare.
- Merge a PR, force push, skip hooks, or edit `data/*.json` by hand.
- Print, write down, or put the token in a URL. Never run `gh auth login`.

## Token

`GH_TOKEN` is a fine-grained PAT stored in the macOS keychain under the service name `harborclaw`. Read it inline, for one command at a time:

```
GH_TOKEN="$(security find-generic-password -s harborclaw -w)" gh issue list --label radar-change --state open
```

Every `gh` and every `git push` that needs auth gets its own such prefix. Do not `export` the variable, do not echo it, do not put it in a file or a remote URL. `scripts/open-pr.ts` honors `GH_TOKEN` from its environment, so run it with the same prefix.

### One-time check (do once per machine, then after any keychain change)

1. `GH_TOKEN="$(security find-generic-password -s harborclaw -w)" gh auth status` must show the token source as `GH_TOKEN`, not the default `gh` login.
2. Push a throwaway branch: `git switch -c agent/token-check-<date>`, make an empty commit, then `GH_TOKEN="$(security find-generic-password -s harborclaw -w)" git push -u origin agent/token-check-<date>`. It must authenticate with that token and not the default gh login. If it asks for credentials or uses another identity, stop and report. Delete the branch afterwards: `GH_TOKEN=... git push origin --delete agent/token-check-<date>`.

If git does not use the token for push, report it as a blocker. Do not work around it with a URL that contains the token.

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

1. List open issues: `gh issue list --label radar-change --state open --json number,title` (with the token prefix).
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

5. Branch and PR. Run `npm run validate:data` and `npm test` first. Then, on a detached HEAD at `origin/main` with the changes uncommitted:
   `GH_TOKEN="$(security find-generic-password -s harborclaw -w)" npx tsx scripts/open-pr.ts --run-id <run-id> --branch agent/radar-<date> --title "Radar: price update <date>" --body-file <file> --paths data/api-pricing.json,data/plans.json,data/changes.json`
   The `/changes` page and both feeds pick the entries up on the next build, so no other file needs editing. Entry ids are `<date>-<data row id>-price`; running `radar:apply` again for the same snapshot adds nothing (exit 3, or an id that already exists is skipped). The entry text is generated, flagged as auto-extracted and not yet reviewed; Lman can rewrite it in the PR. The body lists each change from the summary as `old -> new` with its `source_url`. `open-pr` adds the `Agent-Run: <id>` trailer and the `agent` label.
6. Link the PR on the issue with a comment (`gh issue comment <n> --body "PR: <url>"`).
7. Stop. Lman merges. The issue closes when the PR is merged or when the next run sees no change.

## Counting human interventions

The weekly report counts merged PRs or commits on `main` that carry neither the `Agent-Run:` trailer nor the `agent` label. Lman's merge click on an agent PR does not count. Anything the agent cannot do alone and Lman fixes by hand (a `needs-human` item resolved with a manual commit) counts, so do not hide a failure by editing data by hand; label it. See "Agent PRs and `human_interventions`" in the README.

## Changing the model

The extractor model ids live in `config/models.yaml` (default `cli:claude:claude-haiku-5-5`). Any other model must first run `npm run eval:extract -- --candidate <spec>` and reach 20/20 on the golden set. `radar:apply` enforces it: it exits 2 when `eval/results/` has no 20/20 result for the configured extractor. Commit the passing result file in the same PR as the config change.
