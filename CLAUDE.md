# CLAUDE.md: sahir-fyi

Standing instructions for Claude Code working in this repository. Read this fully before every task.

## What this project is

Sahir.FYI is the personal website and digital identity of Sahir Sharma, a PhD researcher at TUS Midlands Midwest (Athlone, Ireland) working on XR and no-code authoring tools. This repo is the CI/CD core engine for that identity:

1. `apps/site`: the public website. Plain static files (HTML, CSS, JS, images, PDF).
2. `apps/console`: a private super admin console at `admin.sahir.fyi`. Only Sahir can sign in.
3. `packages/connectors`: plugins that let the console act on other platforms (Discord, email, Claude API, analytics, socials).
4. `.github/workflows`: the pipelines that test and deploy everything.

The owner is learning this stack. Explain what you are about to do in plain language before doing it, and prefer small, reviewable steps over large rewrites.

## Hosting facts (do not assume otherwise)

- Domain `sahir.fyi` is registered at Porkbun. DNS is managed at Porkbun, not Vercel.
- The site moved from Dad's shared server (SFTP only, `3.109.208.241`) to Vercel on 27 November 2026, following `docs/MIGRATION.md`. sahir.fyi is now served by Vercel. Never change the DNS records at Porkbun; that is Sahir's to do (hard rule 5).
- The GitHub repo is `Sahir-Brand/sahir-fyi` (an organization owned by Sahir's `sahir-xr-dev` account). Older docs may still say `sahirsharma/sahir-fyi`.
- After migration, production is Vercel only. There is no SFTP deploy. Do not ask for, read, or use Sahir's personal key `~/.ssh/sahir_fyi`.
- The Vercel project's Root Directory is `apps/site`. Settings for headers, caching and redirects live in `apps/site/vercel.json`. Nothing outside `apps/site` is deployed, so private material (`docs/`, `cv-latex/`) must stay outside it.
- The site has no build step. Do not introduce a bundler or framework into `apps/site` without asking.
- Vercel Hobby plan: personal, non commercial use. Previews and `test.sahir.fyi` are behind Vercel Authentication (Standard Protection).

## The Discord site bot

Sahir edits the site from his phone through Discord. The moving parts:

- `apps/bot/` is a separate Vercel project (`sahir-fyi-bot`, root directory `apps/bot`). `api/interactions.js` receives Discord slash commands and button presses, checks Discord's Ed25519 signature, and only obeys user IDs in `ALLOWED_USER_IDS`.
- `/site edit` sends a `repository_dispatch` event (`site-edit`) to GitHub. `.github/workflows/site-bot.yml` then runs Claude Code headless with only Read, Edit, Write, Glob and Grep, reverts anything outside `apps/site` (and `apps/site/vercel.json`), runs the checks, and opens or updates a PR from a `bot/*` branch into `dev`.
- `.github/workflows/site-bot-preview.yml` posts the Vercel preview link to Discord when it is ready.
- The bot only merges after the `Site checks` CI job is green on the PR's latest commit: Approve merges `bot/*` into `dev`; `/site golive` merges `dev` into `main`.
- Secrets: GitHub Actions (`ANTHROPIC_API_KEY`, `BOT_GITHUB_TOKEN`, `DISCORD_BOT_TOKEN`, `DISCORD_CHANNEL_ID`) and Vercel env for the bot project (`DISCORD_PUBLIC_KEY`, `ALLOWED_USER_IDS`, `GITHUB_TOKEN`, `GITHUB_REPO`).
- Run `npm test` in `apps/bot` after any change to the bot; CI runs it as `Bot tests`.
- The cloud bot above is now the backup. The main bot runs on Sahir's PC as a Claude Code session with the Discord plugin; `docs/PC-BOT.md` explains it. Its files live in `.pc-bot/`, which is ignored through `.git/info/exclude` on that PC only and is never committed.

## Environments

| Level | Branch | Target | Gate |
| --- | --- | --- | --- |
| Test | any branch, every PR | none | all checks green |
| Dev (Sahir says "test") | `dev` | `test.sahir.fyi` on Vercel (login protected) | checks green |
| Prod (Sahir says "live") | `main` | `sahir.fyi` on Vercel | PR from `dev`, checks green, smoke test passes after deploy |

`main` is protected. Never push directly to `main` or `dev`; always work on a feature branch and open a PR with `gh pr create`.

## Hard rules

1. **No secrets in the repo, ever.** No tokens, keys, passwords, OAuth client secrets or `.env` files with real values. Use `.env.example` with placeholder names only. Before every commit, search the diff for anything that looks like a secret and say what you found.
2. **No outbound action without approval.** Any connector action that posts, sends, messages or emails must create an approval item in the console. It only executes after Sahir approves it in the UI. No exceptions, including tests against real accounts.
3. **Show, do not summarise.** When you run tests, builds, linters or deploys, paste the actual command output. If something was not tested, say so explicitly.
4. **Production is touched only by the pipeline.** Do not run `vercel --prod` by hand. Rollback is Vercel's Promote on a previous deployment, done by Sahir.
5. **DNS changes are Sahir's to make.** You may list the exact records to add at Porkbun, but never claim a DNS change is done; ask Sahir to confirm what Porkbun shows.
6. Use plan mode for anything touching more than a few files, and wait for approval of the plan.
7. Writing style for any user facing copy on the site: narrative prose, no em dashes or en dashes, minimal hyphens, "to" for ranges.

## Repo layout

```
sahir-fyi/
  apps/
    site/                 static public site
    console/              Next.js admin console
  packages/
    connectors/           one folder per connector
  .github/workflows/
    ci.yml                Test level: every push and PR
    links-external.yml    weekly outbound link report
    smoke.yml             checks sahir.fyi after each production deploy
  .env.example
  CLAUDE.md
```

Use npm workspaces when the console is added (the root `package.json` already exists).

## Build plan (do these in order, one PR each)

### Steps 1 to 3: done in the initial commit
- Repo layout, `.gitignore`, `apps/site/vercel.json`, CI (`ci.yml`: HTML validation, internal link check, secret and private file guard), weekly external link check, production smoke test after each Vercel production deploy.
- Remaining for Sahir: follow `docs/MIGRATION.md` steps 3 to 7 (GitHub, Vercel project, dev domain, rulesets, DNS cutover).
- Next CI improvements, one PR each: fix the 40 pre-existing HTML warnings then make those rules errors again; add Lighthouse CI with budgets; fix `404.html` to use root relative links.

### Step 4: console skeleton
- Next.js (App Router) + TypeScript + Tailwind + shadcn/ui in `apps/console`.
- Auth.js with GitHub provider. Allow sign in only when the GitHub numeric user ID equals `ADMIN_GITHUB_ID`. Everyone else gets a 403, including other GitHub users.
- Postgres (Neon or Supabase via Vercel Marketplace) with Drizzle. Initial tables: `connections`, `secrets` (encrypted with `CONSOLE_ENCRYPTION_KEY`, AES-GCM), `approvals`, `activity_log`, `contacts`, `suppression_list`.
- Screens: Overview, Deployments, Connections, Publish, Outreach, Strategy, Activity log, Settings. Start with Overview, Connections and Activity log; stub the rest.
- UX: dark and light mode, a left sidebar, status cards with clear colour meaning (green connected, amber needs attention, red failing), keyboard shortcut `/` for search, empty states that explain what to do next.
- Acceptance: signing in with another GitHub account is refused; signing in as Sahir shows the Overview.

### Step 5: connector framework
Every connector lives in `packages/connectors/<id>/` and exports an object matching:

```ts
export interface Connector {
  id: string;                       // "discord", "resend", "gmail", "anthropic", ...
  name: string;
  description: string;
  secrets: { key: string; label: string; help: string }[];
  test(ctx: ConnectorContext): Promise<{ ok: boolean; detail: string }>;
  actions: {
    id: string;
    label: string;
    requiresApproval: boolean;      // must be true for anything outbound
    run(ctx: ConnectorContext, input: unknown): Promise<unknown>;
  }[];
  webhooks?: { path: string; handler(req: Request, ctx: ConnectorContext): Promise<Response> }[];
}
```

The Connections screen lists every registered connector automatically, with a wizard built from `secrets`, a Test button calling `test()`, a kill switch, and last activity from `activity_log`. Every `run()` is written to `activity_log` with input, result and who triggered it.

### Step 6: connectors, in this order
1. GitHub + Vercel (deploy status, promote, rollback).
2. Analytics (Vercel Web Analytics or Plausible, Google Search Console).
3. Anthropic API for the Strategy screen (weekly review, content calendar, per channel drafts).
4. Discord: application with an HTTP interactions endpoint at `/api/connectors/discord/interactions` (verify the Ed25519 signature). Slash commands `/latest`, `/ask`. Announcements to a configured channel go through approvals.
5. Resend for newsletter and notifications from `@sahir.fyi`, with SPF/DKIM/DMARC records listed for Sahir to add at Porkbun.
6. Gmail API (OAuth) for personal outreach from Sahir's own mailbox. Every email is a draft until approved. Always check `suppression_list`; always include an opt out line. Keep volume low (EU GDPR and ePrivacy apply).
7. LinkedIn, Bluesky, X via official APIs only. Check current API access rules before building.

## Before saying anything is done

Answer these, with evidence:
- Which commands did you run, and what was the output?
- What did you not test?
- What could break in production that would not break locally?
- Is there any secret in the diff?
- If this deploy fails halfway, what state is the live site in, and how is it rolled back?
