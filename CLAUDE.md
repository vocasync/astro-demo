# astro-demo (@vocasync/astro showcase)

A demo Astro blog showcasing `@vocasync/astro` (audio narration + word highlighting).
Lives at `~/projects/vocasync/astro-demo/`; GitHub remote is `vocasync/astro-demo`.
Deployed as a static-assets Cloudflare Worker (`vocasync-astro-demo`, `wrangler.jsonc`) at
`astro-integration-demo.vocasync.io`, by GitHub Actions from a `v*` tag (see Deploy below).

## Package manager & runtime

Use **`bun`**.

```sh
bun install
bun run dev          # astro dev
bun run build        # astro build
bun run sync         # vocasync sync — synthesize + align all posts, write audio-map.json
bun test             # unit tests (the Cloudflare beacon helper)
```

## Plugin dependency: local link vs published

- **Local development of the plugin**: `@vocasync/astro` is linked as `file:../astro`,
  so changes to the plugin's built `dist/` are picked up (run `bun run build` in
  `../astro` after editing it).
- **Deploy and CI**: must use the **published** `@vocasync/astro` version (GitHub Actions
  has no `../astro`). Before committing, point the dependency at the published semver
  (e.g. `^2.2.0`) — never commit `file:../astro` as the deployed state.

## Deploy (Cloudflare Workers)

- **Production deploys only from a `v*` tag.** Pushing to `main` deploys nothing.
  `.github/workflows/deploy.yml` builds the tag with `bun run build` and `wrangler deploy`s
  `dist/`. It fails unless the run is on a `v*` tag (a manual dispatch
  too) and `package.json`'s version equals the tag. A tag push deploys only while the
  repository variable `AUTO_DEPLOY` is `true`; otherwise it ends green with a warning.
  If a tag push never starts a run (a dropped webhook), dispatch it at the tag, never
  re-tag: `gh workflow run deploy.yml --ref vX.Y.Z`.
- **Deploys never synthesize.** No workflow runs a real `bun run sync` or holds a VocaSync
  API key: the site builds from the committed `src/data/audio-map.json`. When post content
  or per-post voice/language/format changes, run `bun run sync` locally and commit the map
  **before tagging**. `deploy.yml` fails before building if a dry-run sync reports any post
  out of date.
- **Secrets**: `CLOUDFLARE_API_TOKEN` lives in the GitHub environment
  `cloudflare-production` (admits `main` and `v*` tags); `CF_BEACON_TOKEN` is a repository
  secret; `CLOUDFLARE_ACCOUNT_ID` and `AUTO_DEPLOY` are repository variables.
- **Analytics**: Cloudflare Web Analytics only. `src/lib/cf-beacon.ts` emits the beacon only
  when the build sets `PUBLIC_CF_BEACON_TOKEN`, which only `deploy.yml` does. CI, previews
  and local builds carry none.
- **The audio-map guard**: `bun run sync` exits 1 without `VOCASYNC_API_KEY`, even when
  nothing changed, so `ci.yml` (pushes to `main` and every PR) and `deploy.yml` run
  `VOCASYNC_API_KEY=unused bun run sync --dry-run` and fail unless it reports `0 synced` (a
  dry run makes no API call; anything else means a post changed without its
  `audio-map.json` being regenerated and committed). `ci.yml` also runs the tests,
  `bun run build` and `bunx wrangler deploy --dry-run`.
- **Preview**: `gh workflow run preview.yml --ref main` builds without the beacon, marks every
  response `X-Robots-Tag: noindex`, and runs `wrangler versions upload --preview-alias preview`
  (the live Worker is untouched), served at
  `https://preview-vocasync-astro-demo.sayedhfatimi.workers.dev/`.
- **404**: `src/pages/404.astro` builds `dist/404.html`, which the Worker serves with status 404
  for any unknown path (`not_found_handling: "404-page"`).

## Math pipeline

Math posts need this exact plugin order in `astro.config.mjs`
(remark) `remark-math` → (rehype) `rehypeMathSpeech` → `rehype-mathjax` → `rehypeAudioWords`.
`rehypeMathSpeech` reads each expression's spoken form from `audio-map.json` (produced by
`vocasync sync`), so `bun run sync` must run before the math highlights. `vocasync.config.mjs`
must have `math.enabled: true`. Engines: `mathjax-full` + `speech-rule-engine` (the CLI
uses them; the build does not).

## Currency vs math: escape `$`

With math enabled, `remark-math` treats `$…$` as inline math, so bare currency like
`$5 … $1200` gets swallowed and garbled. Escape currency dollar signs as `\$` (e.g.
`\$5`, `\$1200`) in post content — see `vocasync-by-the-numbers.md`.

## Per-post overrides

Posts set `voice` / `language` / `format` in frontmatter (validated by `content.config.ts`
and consumed by `vocasync sync`); they fall back to `vocasync.config.mjs`.

## audio-map.json

`src/data/audio-map.json` is committed — it's the cache/source of truth. Deleting it makes
the next `vocasync sync` re-synthesize everything (an API cost). It must be regenerated and
committed whenever post content or per-post voice/language/format changes.

## Commit discipline

Conventional Commits; keep version bumps in their own `chore(release): bump to vX.Y.Z`
commit (package.json + bun.lock only), separate from implementation. Never force-push or
rewrite history.

## External design memory (dev vault)

All design memory for this repo lives in the private GitHub repo **`sayedhfatimi/dev-vault`**: specs, plans, decisions, session logs and the issue tracker. Locally it is cloned at `~/Projects/dev-vault`. In a cloud session, attach it as a second repository next to this one. It is the only durable store; Claude's local memory doesn't reach other devices or cloud sessions.

This repo's folder there is **`projects/vocasync/`**.

**Before non-trivial work, read `_meta/claude-protocol.md` in the vault and follow it.** It covers pulling, what to read (including the owner's standing rules in `_shared/working-rules.md`), the mandatory end-of-session update, and committing and pushing the vault. If the vault isn't available, say so before starting work.

**Specs and implementation plans live in the vault, never in this repo.** This overrides any skill's default location (e.g. superpowers' `docs/superpowers/specs/`).

Changes to this repo's own `CLAUDE.md` are committed and pushed normally, with no version bump or release.
