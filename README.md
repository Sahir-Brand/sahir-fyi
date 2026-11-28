# sahir-fyi

Source for [sahir.fyi](https://sahir.fyi), the research portfolio of Sahir Sharma, and the start of its CI/CD core engine.

| Path | What it is |
| --- | --- |
| `apps/site/` | The public website. Plain HTML, CSS and JS, no build step. This folder, and only this folder, is deployed. |
| `apps/site/vercel.json` | Vercel settings: security headers, caching, redirects. |
| `apps/bot/` | Discord bot that edits the site through pull requests. Deployed as its own Vercel project. |
| `docs/SETUP-GUIDE.html` | Laptop setup guide for GitHub, Vercel and the Discord bot. |
| `cv-latex/` | LaTeX source for the downloadable CV. Not deployed. |
| `docs/MIGRATION.md` | The runbook for moving from Dad's server to Vercel, and the day to day workflow. |
| `docs/SITE-README.md` | The original site guide: editing pages, news posts, logos, the 3D scenes, design system. |
| `docs/CONTENT-SOURCES.md` | Where every claim on the site comes from. Private, not deployed. |
| `.github/workflows/` | CI (every push), the site bot, preview links to Discord, weekly external link check, production smoke test. |
| `CLAUDE.md` | Standing instructions for Claude Code. |

## Environments

| Level | Branch | Where |
| --- | --- | --- |
| Test | any branch, every PR | GitHub Actions + a Vercel preview link |
| Dev (test) | `dev` | test.sahir.fyi (login protected) |
| Prod | `main` | sahir.fyi |

## Run locally

```powershell
npm install
npm run serve      # http://localhost:3000
npm run check      # the same HTML validation CI runs
```

Or just double click `apps/site/index.html`.

## Known tidy ups

- `projects.html` and `news-hackathlone.html` each show three visible `TODO` markers for HackAthlone registrations (2023, 2024, 2025).
- `portfolio.html` and `cv.html` still read "Manuscript coming" for the CHI workshop paper.
- 40 HTML validation warnings, all pre-existing markup patterns (block content inside `<span>` and `<summary>`, `aria-label` and `autoplay` on `<video>`). CI reports them as warnings, not failures; fix them in a dedicated PR and then switch the rules in `.htmlvalidate.json` back to errors.
- `404.html` uses relative links, so on a deep missing path such as `/a/b/c` its styles may not load. Switching its links to start with `/` fixes it now that the site is hosted at the domain root.
- Photographs with other people in them: confirm consent (see `docs/SITE-README.md`, section 3).
