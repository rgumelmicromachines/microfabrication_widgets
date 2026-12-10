# Handover

State of the site and of the work, for whoever continues (person or model). The rules are in `CLAUDE.md`; the
structure and the engine API are in `README.md`; design decisions are in `DESIGN.md` and `PRODUCT.md`. This file is
the part that changes: read it first, and rewrite the dated sections when you finish a working day.

Last updated: 2026-11-28.

## Where things stand

- 23 lessons in 8 modules plus the cleanroom run (kept apart from the modules, right end of the course map), all live from `main`. 538 physics checks in
  `tests/verify.js`, all passing. Every page passed the browser audits when it was last changed.
- Built or changed on 2026-11-28 (pull requests 10–29 and the one that adds this file):
  - lessons Development (3.4), Image reversal (3.5), Negative resist (3.6), Alignment & overlay (3.7), Lift-off (5.4);
  - the cleanroom run (level L1): an AZ 1500 lithography run for an aluminium meander resistor, scored out of 100;
  - points, ranks and badges across the site (`MFW.progress` in `assets/mfw.js`), course map navigation, folding
    cards, module colours, the µ mark;
  - a wording pass over the 18 older lessons and a check of their claims against the application notes;
  - sources re-opened: soda-lime expansion (now 9.0 × 10⁻⁶ /K, a certified standard glass), the 1981 design-rule
    paper, the notes on alignment marks; the game uses a measured thin-film resistivity (4.8 µΩ·cm, sputtered film).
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

## Shared models (a change here means auditing every page that loads it)

| Model | Loaded by |
|---|---|
| `widgets/lithography/model.js` | lithography, development, imagereversal, negative, processgame |
| `widgets/development/model.js` (Dill, Mack, `sweep`) | development, imagereversal, negative, processgame |
| `widgets/imagereversal/model.js` (`measure`) | imagereversal, negative |
| `widgets/oxidation/model.js` | oxidation, dryetch, interference, processgame |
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
- **Figure conventions that kept the audits clean:** fixed positions or `p.place` for labels, curve keys in a row
  above the plot, fixed axis ranges, a row of colour chips instead of labels inside a cross-section, verdict text
  under the drawing.

## Known behaviour worth knowing before changing things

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
