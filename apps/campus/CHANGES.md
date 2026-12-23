# Campus 3D: Sahir's version tracker

This is Sahir's working copy of Manav Shah's
[tus-campus-3d](https://github.com/themanavshah/tus-campus-3d). It's hosted at sahir.fyi/campus.

There is one entry per change, newest first. Each entry is marked:
- **Upstream:** worth contributing back to Manav as a branch.
- **Site only:** only needed for sahir.fyi.

v0 is the code exactly as received, so `git diff` against the v0 commit shows everything that has changed since.

## How to build

From the repo root:

```
cd apps/campus && npm install    (first time only)
cd ../.. && npm run build:campus
```

This writes the built page into `apps/site/campus/`. Commit both the source change and the built files.

## Versions

### v0.8.3, 23 December 2026
The last of the four buildings: the Mary Ward Centre for Science.
- **Upstream: Mary Ward Centre inside** (`src/inside.js`). In by the main door on the ground floor. The Collaboration Room is a wide open space with tables and chairs, and the meeting room S21 has tables too. Lecture theatre S20 has curved rows stepping down to the front, like the Douglas Hyde Theatre, and like it is shown in use, with a lecturer and students. One stair joins the ground floor to Level 1 and another joins Level 1 to Level 2, where the corridors run past the rooms, each with its number on the door. Rooms whose use the map does not give stay closed.
- Not done: the map marks two more stairs, one on the ground floor only and one between Level 1 and Level 2 that could not be fitted where the map puts it, so they are left out. The lift only stops on the ground floor for now, so the stairs are the way up. The building's floor plan is drawn too small on Mappedin and scaled up by the data build, so its rooms are the right size but may sit a little off their real places.

### v0.8.2, 23 December 2026
The third of the four buildings: the HTL Building.
- **Upstream: HTL Building inside** (`src/inside.js`). In by the main door at the north end or by a pair of doors further south, by the lift. The corridors run the length of the ground floor, past the toilets and the lift, to the Training Restaurant, which has rows of tables and chairs and rises through Level 1. Upstairs, the corridors lead past the rooms, each with its number on the door. Rooms whose use the map does not give stay closed.
- **Upstream: the stair by the lift.** The map draws it on the ground floor as a narrow strip walled off from the hall, too narrow for a stair to be fitted there. It is one straight open stair in its place, with a half landing, rising east, and an opening with a balustrade over it on Level 1. The lift joins both floors too.
- **Upstream: an open stair along either direction** (`src/inside.js`, setting `flight`). A stair placed by hand can now rise along v as well as u (`along: 'v'`).
- Not done: the two other stairs the map marks are on the ground floor only, with nothing above them on Level 1, so they are left out. Where the real stair by the lift stands and which way it rises is from the plan, not a photo.

### v0.8.1, 23 December 2026
The second of the four buildings: the John McCormack Building.
- **Upstream: John McCormack Building inside** (`src/inside.js`). In by the main door on the west side. The Multi Purpose Hall rises through both floors under a roof light, and the Students Union has rows of tables and chairs, as does the meeting room. The stair by the Stage joins the ground floor to Level 1, where the corridor runs past the offices, with their names on the doors, to the Stage, which is open and left clear. The lift joins both floors too. Offices and the rooms whose use the map does not give stay closed.
- **Upstream: walls the map draws where none stands** (`src/inside.js`, setting `dropWalls`). The map draws the stair by the Stage as a wall across its room on Level 1, which blocked the way up. That wall is left out, and the stair is modelled in its place.
- Not done: the second stair, at the south end, sits in a corridor 1.5 m wide on the map, too narrow for a stair to be fitted, so it is left out. The real finishes and fittings can follow from photos or a review.

### v0.8.0, 23 December 2026
Asked for by Sahir: walk inside four more buildings, done one a night job at a time. First, Applied Polymer Technologies.
- **Upstream: always on the map** (`src/main.js`). A building that can be walked through is shown by default and listed with the main buildings. This covers Applied Polymer Technologies, the John McCormack Building, the HTL Building and the Mary Ward Centre as each gets its inside.
- **Upstream: Applied Polymer Technologies inside** (`src/inside.js`). In by the front door on the east side, which the map draws as one narrow door and is made a pair, 1.8 m wide. A small lobby leads to the corridors, which run along the front and west through the building to the toilets at the far end. Every room has its name on its door. Reception has a desk and chair; the labs, offices and the big hall stay closed, because nothing yet says what is in them.
- **Upstream: one storey buildings** (`src/inside.js`). A building with a single floor takes its storey height from its own settings.
- **Upstream: a short reception desk** (`src/inside-fit.js`). Where a reception room is too small for the full desk, a short one with one chair stands in its place. Rooms with space for the full desk are unchanged.
- Not done: the building's real finishes and fittings. They can follow from photos or a review, as Jim's did for the Engineering Building.

### v0.7.3, 22 December 2026
Asked for by Sahir: V204 laid out as it really is.
- **Upstream: V204** (`src/life/engineering.js`). Ten big tables where Sahir drew them on a plan from his 360 shots, each two rectangular tables pushed together, with chairs round them and a screen (or two, or a laptop), a computer, a keyboard and odds and ends at every place, all a little different. Lilac on three walls with roller blinds at different heights, windows either side of the door, the red poster boards and a plain banner by the door, the whiteboard, the projector (off), a bookcase, a grey cupboard, the wire rack, a roller cabinet, two small timber tables, a black board, a trolley of boxes and five steel poles. No people, nothing on the screens.
- Gone: the glazed screen inside the door and the long cupboard, which were misreadings of the first video.

### v0.7.2, 22 December 2026
Asked for by Sahir: credit Sukrit Roy.
- **Site only: the team** (`src/ui.js`, `apps/site/campus-team.html`). The credit line names Sukrit Roy as a reviewer beside Jim Carney, and the team page has a card for him: he works in the XR lab, reviews the map, and suggested the live weather.

### v0.7.1, 22 December 2026
Asked for by Sahir: day and night follow the real sun.
- **Upstream: real day and night** (`src/life/sun.js`, `src/life/night.js`, `src/life/index.js`, `src/life/panel.js`). The sun's height over the campus is worked out in the browser, so it needs no data and works offline. Night comes in through dusk after sunset and goes out through dawn, checked every 20 seconds. The night switch (and N) still sets day or night by hand until the sun next rises or sets; the weather card says which, gives today's sunrise and sunset, and has "Follow the sun" to go back. `?night=1` or `?night=0` sets one by hand, and a shared link carries it only when it was set by hand.
- Screenshots and checks run after dark now show night unless `night=0` is in the address.

### v0.7.0, 21 December 2026
Asked for by Sahir: live weather on the map.
- **Upstream: live weather** (`src/life/weather.js`, hooks in `src/life/index.js` and `src/life/night.js`, styles in `src/life/style.css`). The weather at the campus from Open-Meteo (free for non-commercial use, data CC BY 4.0, credited in the card), fetched when the page opens and every 15 minutes. Clouds grey the sky and dim the sun; drizzle, rain and snow fall at the rate the forecast gives, slanted by the wind; fog follows the visibility, though from above it never hides the place being looked at; a thunderstorm flashes now and then. Inside a building nothing falls indoors.
- **Upstream: the weather badge**, beside the night switch on every view (map, walk and inside; icon and temperature only on a phone). It opens a card with feels like, humidity, wind, gusts, cloud, visibility, the next four hours and buttons to show any weather by hand. `?weather=rain` (clear, cloudy, drizzle, rain, snow, fog, thunder) does the same from the address.
- If the weather cannot be fetched the map stays a clear day and the badge says so. With reduced motion asked for, nothing falls and nothing flashes.
- Not done: trees do not sway in the wind, and the painted windows do not show the rain outside.

### v0.6.1, 21 December 2026
Asked for by Sahir, from his walk-through video of his lab.
- **Upstream: V204, the XR lab and shared office** (`src/life/engineering.js`, `src/life/rooms.js`). A sage green floor, lilac piers between the windows, windows to the court as well as the front, white desks with drawers, two dark screens and black chairs (a row by the front windows, an island of two rows, a row along the poster wall), a red wall of research posters with a banner over it, a whiteboard, a glazed screen with frosted dots inside the door, a long white cupboard, a wire rack, boxes, steel poles and a projector.
- Left out on purpose: people, anything on the screens or the boards, logos, the posters' content and the Christmas tree.
- Assumed: the walls are placed from a phone video, so where each piece stands is approximate.

### v0.6.0, 17 December 2026
From Jim Carney's review of the Engineering Building (43 notes, 36 of them with photos). The settings are in `src/inside-engineering.js`, the furniture and signs in `src/life/engineering.js`, and the code that reads them in `src/inside.js`.
- **Upstream: corridors.** Timber and glass doors across the long corridor on Level 1 and Level 2, held open or opening as you come up to them. The Level 1 corridor past X204 is open. The walkways round the two courts are outdoors, behind glass.
- **Upstream: stairs.** Solid coloured walls with one narrow window (orange in U, yellow in V, lime in W, green in X), handrails against the wall, no stray rails or flicker. U300 and V300 are open from the stairs.
- **Upstream: courts and atria.** Grey blockwork with narrow windows in place of a view into the rooms. Windows and timber panels on the atrium walls, and a glazed timber screen on Level 2.
- **Upstream: entrance hall.** Glass doors, the glass front of the cafe with its red band, timber slats, tables and the drinks machine. No desk.
- **Upstream: doors.** X103 is a pair, V201 is full width, W208 and U212 are there, X101 and X102 are glazed. Signs keep clear of the next door along.
- **Upstream: fittings.** Research on Walls, the research board, the COMAND board, screens, copiers, the water dispenser, bins, lamps and handrails.
- **Upstream: no fence** along the east front (`src/campus-ground-data.js`). It had been assumed.
- Assumed: the corridor doors with no photo follow the ones in the photos, the Y and Z stairs have the same end walls, left white, and the small print on boards and posters is only lines.

### v0.5.1, 17 December 2026
Asked for by Sahir: credit for everyone involved.
- **Site only: the team** (`src/ui.js`, `src/styles.css`): the credit line names Jim Carney, the volunteer reviewer, and links to `/campus-team.html`, as does a link under the building list. The page is `apps/site/campus-team.html`, outside `apps/site/campus`, which every build empties.

### v0.5.0, 14 December 2026
Asked for by Sahir: items 1 to 6 of Manav's HackAthlone branch, for the everyday campus, without the event. Sent upstream first as Manav's PR 4 (branch campus-life), and brought in here before he merges it.
- **Upstream: the campus in use** (`src/life`, with Manav's own hooks in `src/main.js`, `src/ui.js`, `src/inside.js` and `src/inside-fit.js`):
  - Night: `N`, or the moon beside the compass, gives a dark sky with stars and the windows lit. No drones, logo or event lights.
  - People walk the route and stand about the corridors, the canteen and the hall round the timber kiosk, in everyday clothes.
  - The Douglas Hyde Theatre and the practice halls have a slide up, a lecturer and an audience.
  - The Engineering labs, workshops and makerspace are open and furnished, as named on the HackAthlone 2026 venue map. Rooms it only numbered are set out as classrooms (assumed), and the Earl of Ross is open.
  - A places panel and a tour from the gate round the three buildings. Four Creative Commons photos (credited), the rest views of the map. Links: `?place=theatre`, `?tour=3`, `?night=1`.
  - Rooms coloured by use on the floor plans, with a key in the panel.

### v0.4.1, 14 December 2026
Manav's own fixes from his main, 10 and 11 December, brought in unchanged (his commits 151f170, acbe733, 6cd6524, 54bb8c8 and 6701300).
- **From upstream: going in and out of buildings** (`src/main.js`, `src/walk.js`, `src/inside.js`, `src/jump.js`): a glide in or out only from a step or two in front of a door, and anywhere else a cut, so the view is never stuck or taken through a wall. The inside stays drawn while gliding out until the camera is through the doorway.
- **From upstream: indoor floors** (`src/main.js`): they now sit just above the paving outside, so there are no rims or flicker along the walls.
- **From upstream: stairs** (`src/inside.js`): the open edges of a room are found once, not for every place a stair could go.
- **From upstream: the theatre and the canteen** (`src/inside-fit.js`, `src/inside.js`, `src/ground.js`): tidier theatre steps, walls and panels, doors and signs kept to their walls, and no ledge indoors.
- **From upstream: upper floors** (`src/inside.js`): no thin lines on them, and links that start in the theatre or the stand.

### v0.4.0, 10 December 2026
From Sahir's review of 10 December (33 notes with photos, the Main Building and its garden), and six of the Engineering notes from 6 December.
- **Upstream: openings, stairs and doors in the floor data** (`src/inside.js`):
  - `cuts` opens part of a floor the map draws as solid, with a rail on its edges, and `flight` places one straight open stair by hand.
  - `glassAt` glazes walls near a point, `leafDoors` gives open doorways a pair of timber doors held open, and `alcoves` turns a door into an open alcove.
  - `closed` shuts off spaces that are not open to people, `rake` steps a theatre down in curved rows, and `doorFrame` colours the outside doors.
  - The ground is cut away under a sunk room (`SUNK` in `src/campus-ground-data.js`), so the rake shows.
- **Site only: the Main Building, from the photos** (`src/inside.js`, `src/inside-fit.js`):
  - The canteen is open to the glazed roof over its west half, with a gallery round it and a white straight stair up to it.
  - Inside the canteen are the bar corner with high tables, stools and rope barriers, white dining tables with grey and black chairs, and the teal Zone 2 columns.
  - Also added: the lockers, the wooden kiosk, two vending machines, the recycling station, the tray trolley, the sculpture and the Centrepoint Restaurant sign.
  - The library has a teal framed glass front on the canteen, and the doors to the theatre and the east corridor are open timber pairs.
  - The toilets off the foyer are an open alcove, and the Douglas Hyde Theatre has raked curved rows with timber desks and blue seats.
- **Site only: the garden and the front door** (`src/campus-ground-data.js`, `src/ground.js`, `src/main.js`):
  - The path from the Dublin Road gate to the front door is dark brick with hedges on both sides.
  - The garden on the path has a square fountain, two cypresses, a stone bench and the crescent sculpture.
  - The front doors have teal frames, with a yellow cross box on the brick in front.
- **Site only: Engineering notes 5, 8, 9, 11, 14 and 15** (`src/buildings/main.js`, `src/campus-ground-data.js`, `src/inside.js`):
  - Part of the Main Building's west wall is now glass (the 8 m width is a guess), and there is a railing on the path down to the Arena.
  - There are steps on the pitch path, the wall by X102 is glass, and the Level 1 hall by X204 is closed.

### v0.3.4, 8 December 2026
Asked for by Sahir: a 1 m jump on a tap and a double on a hold, for game mechanics.
- **Upstream: higher, exact jumps** (`src/jump.js`, `src/walk.js`, `src/inside.js`):
  - A tap of Space is a 1 m hop, and holding it through the top gives a second hop, 2 m in all.
  - The hop is added after the camera's easing, so the view rises the full height, and the height is the same at any frame rate.
  - Inside buildings the jump stops at 1.1 m, under the ceiling.

### v0.3.3, 8 December 2026
Asked for by Sahir: jump with the space bar, and a double jump by holding it.
- **Upstream: jumping on the walk** (`src/jump.js`, `src/walk.js`, `src/inside.js`):
  - Tap Space for a hop of about 0.6 m, or hold it through the top for a second hop, about 1.3 m in all.
  - Works on the path, walking off the path and inside buildings, where it stays under the ceiling.
  - In free flight Space still rises, as before. Walking off the path, Space now jumps instead of switching to flying; E still flies up.

### v0.3.2, 8 December 2026
Asked for by Sahir: the location prompts got in the way, and a photo of the real view is what he needs, not the phone's GPS.
- **Site only: review tool without location** (`apps/site/assets/js/campus-review.js`):
  - Use my location and the blue accuracy circle are gone, so the browser never asks for location.
  - New Photo here button, always on screen while reviewing. It opens the camera straight away (no file picker). Take a photo, and a note is made at the middle of the screen (where you were looking on the map), with the photo attached. With a note already open, the photo joins that note instead.
  - The note card now has Take photo (camera) and From gallery, instead of one Add photo that only offered uploads on some phones.
  - Tapping a spot, writing text and Move pin work as before.
- `fromGps` stays on `window.__campus.review` for now, unused, so the built map does not need a rebuild.

### v0.3.1, 7 December 2026
Asked for by Sahir: take photos at spots round the campus, place notes from the phone's real location, and send everything as one Word report.
- **Upstream: more review helpers** on `window.__campus.review` (`src/main.js`):
  - `fromGps(lat, lon)`: the ground spot at a GPS fix, in map metres, using the same projection as `scripts/build-data.mjs`. Null when the fix is off the map.
  - `show(x, y, z)`: flies the map view over a spot (from the map view only).
  - `snapshot(maxW)`: a copy of the view as it is now, drawn straight after a render so it is not blank.
- **Site only: map review tool** (`apps/site/assets/js/campus-review.js`):
  - While placing a note, Use my location drops it where the phone is, with a blue circle showing how sure the phone is. Move pin puts it somewhere else by tapping. Indoors, GPS can be 20 metres or more out and does not know the floor.
  - Add photo opens the camera or gallery. Photos are shrunk to 1280 pixels on the long side and kept on the device in IndexedDB until the note is deleted or the list is cleared.
  - Saving a note keeps a picture of the map view with its numbered pin.
  - Notes can be edited later, to add photos or change the text.
  - Word report saves a .docx with every note, its details, map picture and photos. It is built in the browser with no library. Over 10 MB it says Discord may refuse it.

### v0.3.0, 6 December 2026
Asked for by Sahir: a way to note what is wrong on the map, a way in that can be seen before entering, and no jump on entering.
- **Upstream: see the way in.** Each main entrance is now a portal. On the walk, within about 28 metres of a building's doors, the inside of that building is built and shown through the doorway, so the foyer is visible behind the glass before going in. Elsewhere the inside stays hidden behind the walls.
  - This uses the stencil buffer, so the renderer is created with `stencil: true`.
  - The code is `previewInsides` and `openDoors` in `src/main.js`, plus `preview` and `throughDoors` in `src/inside.js`.
- **Upstream: no jump.** Walking in from the walk glides through the doorway instead of cutting to the inside. Walking out glides back outside too, on the path or off it.
  - The sliding doors stay open while the walker is just inside them.
  - The code is `enter({ glide })` in `src/inside.js`, plus `start(from, glide)` and `startFree(..., glide)` in `src/walk.js`.
- **Upstream: review helpers.** `window.__campus.review` gives a page around the map three things:
  - `probe(x, y)`: what is under a point on screen, including inside buildings.
  - `where()`: map, walk or inside, with the building, floor, place and view.
  - `project(x, y, z)`: where a point shows on screen.
- **Site only: map review tool.** `apps/site/assets/js/campus-review.js` is loaded only on the test site, Vercel previews and a local server.
  - Tap Review map, then a spot, then pick a type and write a note. Numbered pins stay on their spots.
  - Send to bot copies every note with its building, floor, inside or outside, point and view, ready to paste in Discord.

### v0.2.0, 6 December 2026
Asked for by Sahir from a screenshot of the Main Building front entrance on the walk.
- **Upstream: walking in off the path.** On the walk, turn towards a building's doors with A or D (or the arrows) and hold W. The walker steps off the path and walks to the doors at walking pace, easing onto a line straight out from the middle of the opening. Once the doors are open, it goes inside.
  - While walking off the path, A and D turn rather than step sideways.
  - The label reads "Walking off the path".
  - Free mode or a stop button goes back to the path.
  - Leaving the building puts the walker back in the same mode. (`src/walk.js`, `doorAhead` and `walkIn` in `src/main.js`)
- **Upstream: sliding doors.** The main doors of the walkable buildings are now pairs of glass sliding doors, low poly, with frames and a push bar. Before, they were leaves folded back.
  - The doors slide open in 0.5 seconds when a walker is within about 6 metres in front of them, and slide shut once the walker has gone.
  - Walking in waits until they are open.
  - The setting is `SLIDE_TIME`, and the code is `slideDoors` and `openDoors` in `src/main.js`.

### v0.1.0, 6 December 2026
- **Upstream:** the credit line on the map starts with "Map by Manav Shah." (`src/ui.js`).
- **Site only:**
  - `site-build.mjs` builds into `apps/site/campus` with base `/campus/`.
  - The built page is marked `noindex`, so search engines skip it until Sahir decides to list it.
  - The npm lock file is ignored, because upstream uses pnpm.

### v0, 6 December 2026
- Manav's `main` branch as downloaded on 6 December 2026, unchanged.
- The raw sources in `source/` (Mappedin bundle, OSM extract, LiDAR tiles, about 20 MB) are left out of this repo. They're only needed to rerun `pnpm data`. They're in Manav's repo and in the zip Sahir downloaded.

## Open questions

- **Permission to republish the floor plans:** they come from Mappedin's public TUS map. Check that Mappedin and TUS agree before listing the page publicly.
- **Licence:** there's no licence file upstream yet.
