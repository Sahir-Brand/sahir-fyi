# Research portfolio website, Sahir Sharma

A static, no-build website. Seven pages plus five news posts, one stylesheet,
two small scripts and a locally vendored copy of three.js. There is nothing to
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

```
research-portfolio-website/
├── index.html                  Home: hero, partners, evidence, case teasers, latest news
├── about.html                  About and bio: narrative, competency matrix, five positions
├── portfolio.html              Six STAR case studies, publications, theses, posters and service
├── projects.html               Read-more pages for the four strands outside the doctorate
├── news.html                   News index
├── news-transfer-viva.html     |
├── news-hackathlone.html       |
├── news-imx-rio.html           | five posts, drafted from the weekly reports
├── news-mmsys-stellenbosch.html|
├── news-itag-award.html        |
├── cv.html                     Web CV
├── contact.html                Contact form, profiles, location
├── 404.html                    Not-found page
├── robots.txt, sitemap.xml, .nojekyll
├── CONTENT-SOURCES.md          Which weekly report backs which claim. Read this.
├── cv-latex/                   Editable LaTeX source for the downloadable CV
└── assets/
    ├── css/site.css            The whole design system, commented by section
    ├── js/main.js              Theme toggle, mobile nav, scroll reveal, form, lazy video
    ├── js/scenes.js            The two WebGL scenes
    ├── vendor/three.min.js     three.js r159 (MIT), vendored, see section 8
    ├── fonts/                  Space Grotesk and JetBrains Mono, latin subset
    ├── img/                    Photographs, favicon, and the logos/ drop folder
    ├── media/                  Short MP4 clips with poster frames
    └── docs/                   Sahir-Sharma-CV.pdf
```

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
