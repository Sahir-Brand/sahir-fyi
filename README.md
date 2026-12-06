# sahir-fyi

This is the source for [sahir.fyi](https://sahir.fyi), the research portfolio of Sahir Sharma. He's a PhD researcher at TUS Midlands Midwest in Athlone, Ireland, working on XR and no-code authoring tools for engineers.

The repo holds the public website, the pipelines that test and deploy it, and the bots that let Sahir edit it from his phone.

## At a glance

- **The site:** plain static HTML, CSS and JavaScript in `apps/site`. There's no framework and no build step, and it's hosted on Vercel.
- **Branches:**
  - `main` is live at sahir.fyi.
  - `dev` is the test site at test.sahir.fyi, behind a Vercel login.
  - All work happens on feature branches, through pull requests into `dev`.
- **Nothing outside `apps/site` is deployed.** The Vercel project's root directory is `apps/site`, so docs, CV sources and the campus map's source stay private to the repo.

## Repository layout

| Path | What it is |
| --- | --- |
| `apps/site/` | The public website. This folder, and only this folder, is deployed. |
| `apps/site/vercel.json` | Vercel settings: security headers, caching and redirects. |
| `apps/site/assets/` | Styles (`css`), scripts (`js`), images (`img`), video (`media`), 3D models (`models`), fonts, data files and third party libraries (`vendor`). |
| `apps/site/campus/` | The built TUS campus 3D map. It's generated, so don't edit it by hand (see below). |
| `apps/campus/` | Source of the campus 3D map: Manav Shah's tus-campus-3d, with Sahir's changes tracked in `CHANGES.md`. |
| `apps/bot/` | A Discord bot that edits the site through pull requests. It's deployed as its own Vercel project. |
| `cv-latex/` | LaTeX source for the downloadable CV. Not deployed. |
| `docs/` | Guides: `MIGRATION.md` (hosting and day to day workflow), `SITE-README.md` (editing pages, news posts, 3D scenes, design system), `PC-BOT.md` (the local site bot) and `SETUP-GUIDE.html`. |
| `.github/workflows/` | CI, the site bot, preview links, the weekly link check and the production smoke test. |
| `CLAUDE.md` | Standing instructions for Claude Code, including the hard rules. |

## Run it locally

You need Node 22 or later.

```bash
npm install
npm run serve      # the site at http://localhost:3000
npm run check      # the same HTML validation CI runs
```

On a local server the site also loads its review tools: text review on every page, and map notes on `/campus`. Visitors to sahir.fyi never see them.

### The campus map

The map at `/campus` is a three.js app built with Vite. Its source is in `apps/campus`, and the built files are committed to `apps/site/campus`, so the site itself still needs no build step on Vercel.

```bash
cd apps/campus && npm install      # first time only
cd ../.. && npm run build:campus   # rebuilds apps/site/campus
```

Commit the source change and the rebuilt files together, and add an entry to `apps/campus/CHANGES.md`. Mark each change either upstream (worth contributing back to the original project) or site only.

## Making a change

1. Branch from `dev`, using a short name such as `fix/footer-links` or `bot/new-post`.
2. Make the change. Page content lives in `apps/site`. `docs/SITE-README.md` explains how pages, news posts and the 3D scenes are put together.
3. Run `npm run check` and look at the page locally.
4. Open a pull request into `dev`. CI must be green.
5. Once merged, the change is on test.sahir.fyi. Production only moves when `dev` is merged into `main`, and only Sahir decides that.

Never push directly to `main` or `dev`. Both are protected.

### Conventions

- **Writing style** for anything visitors read:
  - Narrative prose.
  - No em dashes or en dashes, and as few hyphens as possible.
  - Write "to" for ranges, as in 2023 to 2025.
  - A colon after a bold label, with lower case after it.
- **Cache busting:** CSS and JS are linked with a version query such as `site.css?v=20261206f`. When you change a shared file, bump its version on every page that loads it.
- **Line endings:** files are checked out with CRLF on Windows. Keep whatever a file already uses.
- **Facts:** every claim about Sahir's work needs a source. Don't invent dates, numbers, people or links.
- **Partner material:** don't show confidential partner designs, CAD or equipment. Use a drawing with a short note instead.
- **Photos of other people:** confirm they agree before publishing (see `docs/SITE-README.md`).

## Continuous integration

| Workflow | When | What it does |
| --- | --- | --- |
| `ci.yml` | Every push and pull request | Validates the HTML, checks every internal link, and guards against secrets or source files (`.md`, `.tex`, `.env`) inside `apps/site`. Also runs the Discord bot's tests. |
| `links-external.yml` | Mondays | Reports broken outbound links. |
| `smoke.yml` | After each production deploy | Checks that the key pages of sahir.fyi load and that a missing page returns 404. |
| `site-bot.yml` | A `/site edit` command from Discord | Runs Claude Code on a `bot/*` branch and opens a pull request into `dev`. |
| `site-bot-preview.yml` | When a preview deploy is ready | Posts the preview link to Discord. |

HTML validation uses `.htmlvalidate.json`. A few rules are warnings rather than errors because of older markup. The aim is to fix those and make them errors again.

## Hosting and deploys

- Vercel builds every pull request as a preview. Previews and test.sahir.fyi need a Vercel login.
- `main` deploys to production. Nobody deploys by hand (no `vercel --prod`).
- To roll back, promote the previous production deployment in Vercel.
- DNS for the domain is managed at the registrar, not in Vercel or this repo.

## Secrets

There are no secrets in this repository, ever. Real values live in GitHub Actions secrets and in Vercel environment variables. Local `.env` files are ignored by git. An `.env.example` with placeholder names only, such as `apps/bot/.env.example`, shows what a part needs. CI fails if anything that looks like a private key or token is committed.

## Credits

- The campus 3D map is by Manav Shah. Floor plans come from the TUS Athlone campus map on Mappedin. Surroundings are © OpenStreetMap contributors. Ground levels contain Irish Public Sector Data (Geological Survey Ireland and the Office of Public Works), under CC BY 4.0.
- three.js is in `apps/site/assets/vendor`, with its licence.

## Known tidy ups

- `portfolio.html` and `cv.html` still read "Manuscript coming" for the CHI workshop paper.
- Some HTML validation warnings remain, from older markup patterns such as block content inside `<span>` and `<summary>`, and `aria-label` and `autoplay` on `<video>`. Fix them in a dedicated pull request, then switch those rules back to errors.
- `404.html` uses relative links, so on a deep missing path such as `/a/b/c` its styles may not load. Links that start with `/` would fix it.
