# Research portfolio website, Sahir Sharma

A static, no-build website: seven main pages, 26 news posts, five template
pages, the brand guidelines and a 3D campus map, with one main stylesheet, a
few small scripts and locally vendored copies of three.js. There is nothing to
install and nothing to compile. Double-click `index.html` and it works, offline
included.

---

## 1. Run it

**Locally.** Open `index.html` in any browser. Everything, including the WebGL
scenes and the fonts, is served from the folder.

**On the web.** Upload the whole folder to any static host. It needs no server
runtime, no database and no build step.

| Host | What to do |
| --- | --- |
| GitHub Pages | Push the folder to a repo, then Settings, Pages, deploy from branch. The `.nojekyll` file is already here so the `assets` folder is served correctly. |
| Netlify, Cloudflare Pages, Vercel | Drag the folder onto the dashboard. Build command: none. Publish directory: the folder itself. |
| University or personal web space | Copy the folder over by FTP or SFTP. |

Once you have a domain, change `https://example.com/` in `sitemap.xml` and
`robots.txt` to the real one.

---

## 2. Structure

Everything that goes on sahir.fyi is in `apps/site/`. Vercel serves that folder
as it is, so nothing outside it is public. Map checked on 8 December 2026.

```
apps/site/
├── index.html                    Home: hero, numbers, partners, the work, projects, latest three news posts
├── about.html                    About: narrative, skill strips, five lessons, references
├── portfolio.html                Six STAR case studies, publications, theses, posters and service
├── projects.html                 Work beside the PhD: TRANSMIXR, volumetric capture, HackAthlone, vendor review
├── cv.html                       Web CV (the PDF is assets/docs/Sahir-Sharma-CV.pdf)
├── contact.html                  Contact form, profiles, location
├── news.html                     News list: one <li> per post, turned into a timeline by news.js
├── news-*.html                   26 posts, one file each (see the list below)
├── template-suvr.html            |
├── template-sumr.html            |
├── template-stylus-xr.html       | one page per XR template: roadmap, what it can do, what it taught us
├── template-muvr.html            |
├── template-mumr.html            |
├── 404.html                      Not found page
├── brand/                        Brand guidelines page and the public brand kit (zip, PDF, assets/)
├── campus/                       3D campus map, BUILT output. Edit apps/campus/ and rebuild, never by hand
├── vercel.json                   Headers, caching, redirects
├── robots.txt, sitemap.xml       Add every new page to sitemap.xml
└── assets/
    ├── css/
    │   ├── site.css              The whole design system, used by every page
    │   ├── sitenav.css           Site directory side panels (loaded by sitenav.js)
    │   ├── about.css, cv.css, news.css            Extras for those pages only
    │   ├── gallery.css           Photo galleries (IMX Rio and Engineering Expo posts)
    │   └── xr-explorer.css       Both XR Device Explorer posts
    ├── js/
    │   ├── main.js               Every page: theme, menu, scroll reveal, contact form, lazy video
    │   ├── sitenav.js            Every page: site directory and "On this page" panels
    │   ├── peek.js               Hover and tap cards: "i" buttons and roadmap tags (news and template pages)
    │   ├── review.js             Review mode on test only (main.js skips it on sahir.fyi)
    │   ├── scenes.js             The WebGL scenes on Home and Portfolio (uses vendor/three.min.js)
    │   ├── news.js               Timeline and card view on news.html
    │   ├── gallery.js            Gallery viewer (with gallery.css)
    │   ├── cv.js                 Picture column on cv.html
    │   ├── skills.js             Moving skill strips on about.html
    │   ├── walk3d.js             Walkable 3D rooms in the TRANSMIXR post (uses vendor/three-r183, models/)
    │   ├── xr-explorer.js        XR Device Explorer Gen 1 (data/xr-explorer-gen1.json)
    │   ├── xr-gen2.js            XR Device Explorer Gen 2 (data/xr-explorer-gen2-specs.json)
    │   └── campus-review.js      Map review on the test campus page only
    ├── data/                     JSON for the two XR Device Explorers
    ├── docs/                     CV PDF and the IMVIP short paper
    ├── fonts/                    Space Grotesk and JetBrains Mono, latin subset, with licences
    ├── img/                      Photos and drawings, named by topic (study-, drawn-, hackathlone-2026-...)
    │   ├── logos/                Partner logos on the home page
    │   ├── news/                 News thumbnails
    │   ├── rio/, expo/           Gallery photos for those posts
    │   └── skills/               Pictures for the About skill strips
    ├── media/                    Short MP4 clips, each with a .jpg poster frame
    ├── models/                   .glb models for walk3d.js
    └── vendor/                   three.js r159 (three.min.js) and r183 (three-r183/), MIT
```

### News posts

| File | Title |
| --- | --- |
| `news-ai-personal-brand.html` | How AI Runs My Personal Brand |
| `news-bsci-workshops.html` | Building a No-Code Tool With the Engineers Who Use It |
| `news-cassini-dublin-2026.html` | Mentoring at the CASSINI Hackathon in Dublin |
| `news-cleanroom-mr.html` | From a Factory in VR to a Cleanroom in Mixed Reality |
| `news-confirm-2022.html` | My First Conference, on My Birthday |
| `news-design-review-study.html` | Experiment One: Twenty Eight Engineers and a Headset |
| `news-dmi-digital-twins.html` | Three Kinds of Digital Twin, and Where XR Fits |
| `news-eduxr-2025.html` | Stylus XR at the EduXR Symposium |
| `news-factory-in-vr.html` | A Whole Factory in Seven and a Half Minutes |
| `news-graphic-medicine-2024.html` | A Week of Comics and Medicine at TUS |
| `news-hackathlone-2023.html` | HackAthlone 2023: The First One |
| `news-hackathlone-2024.html` | HackAthlone 2024: Growing Up |
| `news-hackathlone-2025.html` | HackAthlone 2025: Learn, Launch, Lead |
| `news-hackathlone-2026.html` | HackAthlone 2026: The Fourth Edition |
| `news-imx-rio.html` | First Full Paper, and a Long Way to Rio |
| `news-itag-award.html` | An Industry Award for a Project That Nearly Was Not |
| `news-mmsys-stellenbosch.html` | Taking a Stylus to Stellenbosch |
| `news-see-through-vs-passthrough.html` | See Through or Passthrough: Two Ways to Put CAD in a Room |
| `news-spaceapps-limerick-2021.html` | Space Apps Comes to Ireland, Online |
| `news-starting-the-phd.html` | A Year Between the Interview and Day One |
| `news-thirty-minute-rule.html` | The Thirty Minute Rule |
| `news-transfer-viva.html` | The Sentence That Rewrote My Thesis |
| `news-transmixr.html` | Four Months in a Virtual Newsroom |
| `news-tus-engineering-expo.html` | Three Years at the TUS Engineering Expo |
| `news-xr-device-explorer-gen2.html` | XR Device Explorer Gen 2: Four Years of XR Headsets |
| `news-xr-device-explorer.html` | XR Device Explorer Gen 1: 29 Headsets Compared |

### Where to change what

| To change | Edit |
| --- | --- |
| Menu or footer | The `<header>` and `<footer>` blocks, repeated in every page. Change them all together. |
| Site directory panel | `assets/js/sitenav.js` |
| Colours, fonts, spacing, cards | `assets/css/site.css` |
| Latest news on Home | The three item list near the end of `index.html` |
| Add a news post | Section 7 below |
| Numbers on Home (templates, experts, sites, papers) | `index.html`, and check `portfolio.html` and `cv.html` say the same |
| A template's roadmap or demos | Its `template-*.html` page (the hover cards use `data-peek`, see peek.js) |
| Publications | `portfolio.html` and `cv.html`, both |
| Downloadable CV | `assets/docs/Sahir-Sharma-CV.pdf`, built from `cv-latex/` at the repo root (section 6) |
| Campus map | `apps/campus/`, then `npm run build:campus` from the repo root |
| Redirects or headers | `vercel.json` |

Where each claim comes from is in `docs/CONTENT-SOURCES.md`. Read it before
changing research facts.

Content lives directly in the HTML rather than in a data file, so it is
editable without a build step and readable by search engines with JavaScript
switched off.

---

## 3. Things to change before you publish

| What | Where | Note |
| --- | --- | --- |
| HackAthlone registrant counts | `projects.html` and `news-hackathlone.html`, the `.years` block | Three `TODO` markers, one per year. Type the 2023, 2024 and 2025 numbers over them. Search for `class="todo"`. |
| CHI workshop manuscript | `portfolio.html` and `cv.html` | Both currently read "Manuscript coming". Drop the PDF into `assets/docs/` and swap the marker for the link that sits commented out beside it. |
| Availability line | `index.html`, the `hero__status` paragraph | Currently "PhD thesis submitted 2026, open to postdoctoral and industry roles". A comment marks it. |
| Partner logos | `index.html`, the `<ul class="orgs">` block | See section 4. |
| Headshot | `assets/img/sahir-headshot.jpg`, used on `about.html` | A plain professional headshot at 1:1 would serve better than the current photograph. |
| Photographs with other people in them | Hero image, the ITAG award photo, the expo and hackathon photographs | Several show colleagues and members of the public. Confirm they are happy to appear on a public site, or crop. |
| Domain | `robots.txt`, `sitemap.xml` | Replace `https://example.com/`. |

There is deliberately nothing on the site about the proposed postdoctoral
project or the PhD studentship that would sit under it. The only trace is a
single line on the home page and one in the About narrative saying you are open
to postdoctoral positions and partnerships. Add the detail when a call is
actually advertised.

---

## 4. Partner logos

The chips on the home page are typographic placeholders, deliberately. Real
organisation marks are theirs to license, so download each from the owner's own
brand or press page and drop the file in:

```
assets/img/logos/tus.svg
assets/img/logos/boston-scientific.svg
assets/img/logos/research-ireland.svg
assets/img/logos/adapt.svg
assets/img/logos/confirm.svg
assets/img/logos/transmixr.svg
assets/img/logos/nasa-space-apps.svg
```

Then swap a chip's inner markup, keeping the `<li class="org">`:

```html
<!-- before -->
<li class="org"><span class="org__mark"><span class="org__name">TUS</span><span class="org__sub">Midlands Midwest</span></span></li>

<!-- after -->
<li class="org"><img src="assets/img/logos/tus.svg" alt="TUS Midlands Midwest"></li>
```

The chip sizing already caps logo height at 30px, so mixed formats line up.
Check each organisation's usage rules: some require the logo only to indicate
funding, with set wording.

---

## 5. The contact form

It ships in **mailto mode**. Submitting it opens the visitor's mail client with
the message prepared. No backend, no third party, no data stored anywhere, and
it works from the first minute the site is live.

If you would rather receive submissions as email without the visitor's client
being involved, create a form on Formspree, Basin, Netlify Forms or similar,
then add one attribute in `contact.html`:

```html
<form data-contact-form data-mailto="sharma.sahir@gmail.com"
      data-endpoint="https://formspree.io/f/YOUR_ID" novalidate>
```

`assets/js/main.js` detects the attribute and posts to it instead, with the
mailto address kept as the fallback message if the post fails.

---

## 6. The downloadable CV

`assets/docs/Sahir-Sharma-CV.pdf` is **not** printed from `cv.html`. It is
compiled from the LaTeX source in `cv-latex/`, which is the `twentysecondcv`
template you already had, so the download keeps that design. It is two pages.

```
cv-latex/
├── template.tex          Edit this
├── twentysecondcv.cls    The class, patched to load the fonts from fonts/
├── fonts/                Clear Sans as TTF, plus FontAwesome.otf
└── img/trophy.png
```

To rebuild it:

```
cd cv-latex
xelatex template.tex     # run twice so the layout settles
```

then copy `template.pdf` over `assets/docs/Sahir-Sharma-CV.pdf`.

Two notes on the class. Clear Sans ships in TeX Live only as Type 1, which
`fontspec` cannot load, so the TTF conversions live in `cv-latex/fonts/` and
the class loads them by path. `FontAwesome.otf` is bundled for the same reason.
Both edits are commented in `twentysecondcv.cls`.

When you change the CV, change `cv.html` too. They are separate files and
nothing keeps them in step for you.

---

## 7. Writing a news post

Copy any `news-*.html`, change the title, date, tag and body, then add a row to
the list in `news.html` and, if you want it on the home page, to the three-item
list in `index.html`. Keep the date format consistent with the existing rows.
Add the new file to `sitemap.xml`.

---

## 8. The 3D

Two scenes, both in `assets/js/scenes.js`.

**Home.** A procedural machine assembly with a plane sweeping upward through
it. Below the plane the geometry renders as a shaded mesh, above it as CAD
wireframe, which is a literal picture of the CAD to XR translation the research
is about. Roughly eighteen primitives, no textures, no post-processing.

**Portfolio.** One CAD source resolving into the four templates that were
handed over, with the explored fifth drawn faint, and the labels drawn as real
HTML positioned from the projected 3D coordinates so the type stays sharp at
any zoom.

Performance rules, all already applied:

- three.js is only fetched when a scene is about to enter the viewport, so
  pages without 3D never download it
- the render loop stops when the canvas scrolls away or the tab is hidden
- device pixel ratio capped at 1.5 on phones, 2 elsewhere; antialiasing off
  below 768px
- `prefers-reduced-motion` draws one static frame and stops
- no WebGL, or a lost context, leaves a styled CSS panel in place instead

The same rule governs the video clips in `assets/media/`. They carry
`preload="none"` and a poster frame, and `main.js` only starts one once it is
actually on screen, so a case study page costs nothing until you reach it.

**About the vendored three.js.** `assets/vendor/three.min.js` is three.js r159
under the MIT licence (`three.LICENSE.txt` alongside it). It is the last
release with a classic-script build, which is what lets the site run straight
from the filesystem with no module server and no CDN. The only edit is that the
library's leading `console.warn(...)` deprecation notice is replaced by
`void 0`, so the console stays clean; a header comment in the file says so.

If you later move to a build step or a module server, swap to
`three.module.min.js` and change `loadThree()` in `scenes.js` to a dynamic
`import()`.

---

## 9. Design system

`assets/css/site.css` is organised into commented sections. Everything is
driven by custom properties at the top, so a palette change is a few lines.

- **Light and dark.** Light is the base definition; dark is redefined under
  both `prefers-color-scheme` and an explicit `[data-theme]`, so the toggle
  wins in both directions and the OS setting is respected by default. The
  choice is remembered in `localStorage` and applied by a tiny inline script in
  each `<head>` so the page never flashes the wrong palette.
- **The WebGL palette** is a separate set of plain-hex tokens (`--viz-*`) read
  by the scenes at runtime and updated live when the theme changes.
- **Explainer cards.** Any figure or tag can carry a card that opens on hover
  and on keyboard focus. The pattern is a `.pop` wrapper, a
  `<button class="pop__trigger">` so it is reachable by keyboard, and a
  `.pop__card` holding a one or two line explanation and an optional image. On
  touch devices, where there is no hover, cards marked `.pop--static` render
  inline instead of vanishing.
- **Type.** Space Grotesk for display, the system UI sans for body, JetBrains
  Mono for labels and figures. Fonts are self-hosted, latin subset only, about
  82 KB total, and nothing is requested from a third party. There is
  deliberately no `<link rel="preload">` for the fonts: it saves a few
  milliseconds when the site is hosted but throws a CORS error when the page is
  opened straight from disk. Add it back once you are live if you want it.
- **Responsive.** Everything reflows to a single column; the competency matrix
  restacks with its own row labels; the page never scrolls horizontally.

---

## 10. Accuracy

Everything on this site was drawn from your own weekly reports, your LaTeX CV
source and the published papers. `CONTENT-SOURCES.md` lists claim by claim
where each number came from and flags the handful that need your confirmation
before the site goes public. Please read it first.
