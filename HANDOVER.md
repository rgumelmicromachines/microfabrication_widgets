# Handover

State of the site and of the work, for whoever continues (person or model). The rules are in `CLAUDE.md`; the
structure and the engine API are in `README.md`; design decisions are in `DESIGN.md` and `PRODUCT.md`. This file is
the part that changes: read it first, and rewrite the dated sections when you finish a working day.

Last updated: 2026-12-14.

## Where things stand

- 24 lessons in 8 modules plus the cleanroom run (kept apart from the modules, right end of the course map), all live from `main`. 597 physics checks in
  `tests/verify.js`, all passing. Every page passed the browser audits when it was last changed.
- Built or changed on 2026-11-28 (pull requests 10–29 and the one that adds this file):
  - lessons Development (3.4), Image reversal (3.5), Negative resist (3.6), Alignment & overlay (3.7), Lift-off (5.4);
  - the cleanroom run (level L1): an AZ 1500 lithography run for an aluminium meander resistor, scored out of 100;
  - points, ranks and badges across the site (`MFW.progress` in `assets/mfw.js`), course map navigation, folding
    cards, module colours, the µ mark;
  - a wording pass over the 18 older lessons and a check of their claims against the application notes;
  - sources re-opened: soda-lime expansion (now 9.0 × 10⁻⁶ /K, a certified standard glass), the 1981 design-rule
    paper, the notes on alignment marks; the game uses a measured thin-film resistivity (4.8 µΩ·cm, sputtered film).
- 2026-12-10: the game was renamed from "Process game" to **Cleanroom run** (owner's choice; the word "game" stays
  in the phone label, the icon and the badges). A factual audit of all 24 pages recomputed every exercise answer and
  tour number from the models (all correct) and compared constants with sources that could be opened. It led to
  about 40 corrections of wording, attribution and stated accuracy, no change of a model constant; what it could
  not settle went to a source hunt on 2026-12-11 (see below); what is left is under "Open items" 7–10.
- 2026-12-11, sources opened and applied: vacuum outgassing now follows the CERN Accelerator School lecture
  (Chiggiato, eq. 13 and Table 3; owner's decision), which makes unbaked steel and aluminium equal and moved the
  tour's target to 10⁻⁵ Pa; soft bake keeps the plateaus printed in Gardiner's Fig. 2 with one mean starting value
  (27.6 wt%; the paper's three series start at 26.6 / 28.3 / 27.9); Mack 1987 Table I, Mack & Carback 1985 Table I
  and Black 1969 were read in full and match; Morin & Maita's eq. 3 is np, the page uses its square root; P in
  SiO₂ at 20 keV re-read (27.5 nm). The PDFs are on lithoguru.com (Mack's papers), arXiv and the publishers.
- 2026-12-14: new lesson **1.2 Inside the pn junction** (`widgets/pnjunction`; Vacuum is now 1.3). It solves
  Poisson's equation with Boltzmann carriers exactly (first integral at the junction, RK4 outwards; Shockley 1949) and
  draws the depletion approximation (Hu 2010, ch. 4) dashed beside it; the cross-section shows ions and carriers on a
  fixed screen lattice. Pitfall found while building it: for doping ratios above about 50 the exact field has a thin
  peak at the abrupt step (majority carriers of the heavy side spill over by a few Debye lengths), so exact and
  approximate charge differ by 15 % (ratio 50) to 40 % (ratio 100) and more – real physics of the idealised step, stated on the page.
  The lesson pages also got a slim previous/next row above the title (owner's request).
- 2026-12-14, later: **larger figure text on every page** (owner found it hard to read). The engine draws every canvas
  text size through `Painter.fs` (`config.textBoost` in `assets/mfw.js`): +0.04 scene units below 0.18, tapering to
  nothing at 0.30, so a typical label is about 12 px instead of 10 px on a 1280 px screen. Labels, keys and captions
  that collided or ran off the frame were re-laid out on 18 pages (two-row keys, shorter captions, more `p.place`
  candidates, keys moved above plots).
- 2026-12-14, then: **phones.** At 375 px a figure label was about 5 px. Below 700 px width the figure is now drawn
  720 px wide (less on a short screen: at most about half the screen height) in a strip that is swiped sideways
  (`.mfw-stagescroll` in `assets/mfw.css`); a "Whole figure" button under it switches back to the fitted figure and
  the choice is remembered (`mfw-fit` in localStorage). A phone held sideways uses the full width. The audits at
  375 px therefore test the zoomed figure. The cleanroom run catches a finger on the figure at the alignment station
  (drag the cross) and scrolls the strip to the marks there.
- **Nobody has tried the five new lessons by hand.** They were checked by the automated audits and by screenshots
  only. Sounds (chimes) and the live clocks of the game were never heard or timed by a person.

## Decisions of the owner (do not re-open without asking)

- English, course-neutral, every fact sourced (see `CLAUDE.md`). Real products in the game (AZ 1500 series), and
  the student must open the manufacturer's data sheet.
- The tab order is **Explore** first, **Challenges** second; Challenges must not be the opening tab.
- The site should be attractive to bored students: little visible text (cards fold), colour, points that feel
  alive, badges that pop up with a chime, clear marking of where an input is needed and what gives points.
- Alignment marks are crosses (wafer cross 4 × 16 µm, chrome cross 2 × 14 µm), in the game and in the lesson.
- The game sets the exposure as a dose, not as a time.
- Game resistivity: the measured sputtered-film value, with the page saying plainly that the work order's film is
  evaporated. Swap it only for a measured value of an evaporated film of about 500 nm from a source that was opened.
- Workflow agreed for this repo: one branch and one pull request per piece, merged by the working session once
  `tests/verify.js` and the browser audits pass; the owner tests on the live site (no access to a local server).
- A lift-off level for the game was proposed and **postponed** by the owner.
- Licence (2026-12-11): CC BY-NC-SA 4.0 for content and code, held by "the authors of Microfabrication Interactive"
  (no names). The repository stays public; only the site files are served.

## Open items

1. A human pass over Image reversal, Negative resist, Lift-off, Development and the game on the live site.
2. Lift-off level of the cleanroom run (postponed; the three lessons it needs exist).
3. Lessons not yet built from the application notes: wet etching of metals (would back the game's etch station),
   resist removal (mostly qualitative), post-exposure bake as its own page (partly covered by 3.5 and 3.6).
4. Evaporated aluminium, about 500 nm, room-temperature resistivity: nothing citable on the open web. Unread lead
   behind a paywall: *Thin Solid Films*, PII S0040609002004546 (e-beam Al on glass, 30–650 nm).
5. Stated gaps that stay on the pages until a source turns up: no Mack parameters and no dark erosion for AZ 1500
   (AZ 1350J stands in); TMAH attack on aluminium, 10 against 70 nm/min in two manufacturer documents; no Dill or
   Mack set for an image-reversal resist; no gel dose or development rate for a negative resist (relative units).
6. The reference for alignment targets and verniers is another university's lecture notes, which sits badly with
   "cite the literature, never lecture slides". Replace it when a textbook page with the same numbers is opened.

7. Still unread after the source hunt of 2026-12-11 (each page says what it rests on): Blech 1976, Filippi 2009 and
   McPherson & Dunn 1987 (paywalled; their values are confirmed in opened secondary sources: Liu & Lin
   arXiv:1908.01170 and Kozlova's TU Delft thesis for 1260 A/cm, Lienig §2.2.1 for n = 1.1–1.3, Ogawa 2002 and
   McPherson's book Fig. 12.9 for the Al–Si parameters); the printed Plummer book (Table 7-5 and the etch-bias
   definition were read in the authors' 1999 course handouts, dunham.ece.uw.edu/ee528/notes/); Mayadas 1968.
8. CVD: Grove's Fig. 1.4 could not be seen (lending-only scan). Confirmed from snippets: k₀, E_a, best fit
   h_G = 5–10 cm/s. Not confirmed: which h_G curves the figure shows and its mole fraction; the page no longer
   claims to reproduce the figure. Needs the printed book.
9. Spin coating: the form t = k·p²/√w with t in Å is in US patent 6,448,183 (cited); the range k = 80–100 appears
   only in lecture notes. Wolf & Tauber vol. 1 is the likely origin (also of the total etch bias B = d_f − d_m);
   needs a library copy. The −25 % soft-bake thinning there against −14 % on the soft-bake page is stated, not resolved.
10. Implant: no tabulated SRIM values for SiO₂ or resist were found; the tables are read from Coherent's graph.
    P in SiO₂ at 10 and 20 keV is hidden under another curve there and interpolated from its neighbours.

## Shared models (a change here means auditing every page that loads it)

| Model | Loaded by |
|---|---|
| `widgets/lithography/model.js` | lithography, development, imagereversal, negative, processgame |
| `widgets/development/model.js` (Dill, Mack, `sweep`) | development, imagereversal, negative, processgame |
| `widgets/imagereversal/model.js` (`measure`) | imagereversal, negative |
| `widgets/oxidation/model.js` | oxidation, dryetch, interference, processgame |
| `widgets/semiconductor/model.js` (n_i, ε_s, depletion approximation) | semiconductor, pnjunction |
| softbake, alignment, pvd, dryetch, fourpoint | their own page and processgame |
| `assets/mfw.js`, `assets/mfw.css` | every page: audit all of them after an engine change |

## How to work here (what took time to find out)

- **Serve and audit:** `python tools/serve.py` (launch config `site`, port 8765), then `node tools/audit.js <slug> …`.
  A full run for one page takes one to three minutes; run several pages in the background. The in-app preview pane
  stalls `requestAnimationFrame` when hidden, so the stability and flicker tests need the headless runner.
- **Look at it:** `node tools/shot.js <slug> 1280 light <name> '{"param": value}'`, also at 375 px and in the dark
  theme. Audits passing with an ugly figure happened more than once (legends on top of curves, blocky fills).
- **Miniatures:** `assets/thumbs/README.md`. Regenerate when a figure changes visibly or shows a number that changed.
- **Cache-bust last:** `python tools/cache-bust.py` after the final `.js`/`.css` edit, or the live site serves stale
  files. Delete `.playwright-mcp/` before committing.
- **Editing by script:** patch files with Python and `assert s.count(old) == 1` before replacing. Use raw strings
  (`r'…'`) for anything with LaTeX: `\rho` in a normal string becomes a carriage return and the match fails.
- **Cleanroom run in tests:** open it with `#all` (all stations' controls visible). Finished state for a screenshot:
  hidden parameters `stage: 8, prog: 1, peek: 0`, then `window.MFW_GAME_UI.sync()`.
- **Sources:** PDFs fetched from the web can be read with `pypdf`; scanned PDFs can be read page by page as
  images. Many publisher pages refuse automated fetches; say so instead of quoting a search snippet.
- **Prose:** the owner uses the `unslop` skill for page and tour texts. Its main findings on this site were ledes
  that stage a question behind a dash, closing maxims at the end of a step, and metaphors where a technical term
  fits. Do not change numbers or hedges in a wording pass.
- **Local folders that never go into git:** `source_prednasky/` (lecture slides, the Czech discrepancy log
  `NESROVNALOSTI.md`, the research notes for the game) and `microchemicals/` (application-note PDFs).
- **Text size:** `size` in figure code is the asked size; the drawn size is `p.fs(size)`. Use `p.measure` (boosted
  too) for widths, and `p.fs` for any geometry derived from a font size (row spacing, legend height); a hard-coded
  height made the PVD legend sit on the axis. Keep new labels at 0.17 units or more.
- **Figure conventions that kept the audits clean:** fixed positions or `p.place` for labels, curve keys in a row
  above the plot, fixed axis ranges, a row of colour chips instead of labels inside a cross-section, verdict text
  under the drawing.

## Known behaviour worth knowing before changing things

- Publishing: `.github/workflows/pages.yml` (Pages source "GitHub Actions" since 2026-12-11) runs `tests/verify.js`
  and serves only `index.html`, `assets/`, `widgets/`. A failing check blocks the release. Before that, the whole
  repository was served, notes included. Live at https://learnmicrofab.eu/ since 2026-12-11 (DNS at WEDOS: four A, four AAAA records
  to GitHub, `www` CNAME to rgumelmicromachines.github.io, TXT `_github-pages-challenge-rgumelmicromachines` for the
  domain verification on the personal account – keep it). With the Actions source there is no CNAME file: the domain
  is set in Settings → Pages. Points and badges are stored per address, so progress from the github.io address did
  not carry over.
- Page switches: every page holds its first paint until the scripts at the end of `<body>` have run (`rel="expect"`
  on `#page-end`), `mfw.js` builds the navigation as soon as it runs (not at DOMContentLoaded), and Chrome/Edge/Safari
  crossfade for 0.14 s between pages (`@view-transition`). Without this a switch showed a bare page, raw LaTeX and
  a jump of the content. Firefox ignores both: there the content stays hidden until the navigation is built. Firefox may also paint
  an empty frame before the stylesheet arrives (random: when GitHub Pages' 10-minute cache has run out); an inline
  `<style>` in each page's head gives that frame the page's background instead of Firefox's own (black in a dark
  Firefox theme).

- The development front solver (`sweep`) falls back to the one-sided update where the two-sided one has no
  solution. Before 2026-11-28 it left such nodes unreached; the game's dose window moved slightly when that was fixed.
- In the game, scoring is relative to the target resistance, so a different resistivity changes the numbers shown
  but not how the game plays.
- `tests/flicker.js` depends on what ran before it on the same page load. Always run overlap → tour → stability →
  flicker in that order (the audit tool does).
- The lesson count appears in `tests/verify.js` (progress section), `PRODUCT.md` and `DESIGN.md`; the contents page
  counts by itself.
