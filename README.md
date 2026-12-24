# Microfabrication Interactive

Interactive simulations for teaching microfabrication and semiconductor process technology: each page combines a free Explore mode, a tour of questions and tasks (the tab “Challenges”), key equations, exercises with answers, the model's limitations and references for every number used.
Live: https://learnmicrofab.eu/ (GitHub Pages with a custom domain; the old github.io address forwards there, branch `main`, published by `.github/workflows/pages.yml`: the physics checks run first, and only `index.html`, `assets/` and `widgets/` are served, with `robots.txt` and `sitemap.xml` beside them; `.github/workflows/checks.yml` runs the same checks on every pull request).

Licence: CC BY-NC-SA 4.0 for the content and the code, © 2026 the authors of Microfabrication Interactive; the Archivo font keeps its SIL Open Font License. See `LICENSE`.

Static site: plain HTML, CSS and JavaScript, no build step. Works from any static web host (e.g. GitHub Pages or a university web server) and also when opened straight from disk.

## Structure

```
index.html                    hub (links to all pages)
assets/mfw.js                 widget engine: drawing, plots, tour/explore modes, themes, KaTeX loader
assets/mfw.css                page + widget styles, light/dark theme tokens
widgets/<topic>/index.html    page: widget + key equations, exercises, model limitations, references
widgets/<topic>/model.js      physics only (pure functions, every constant with its source) – also runs in Node
widgets/<topic>/widget.js     the figure, parameters, readout and guided-tour steps
tests/verify.js               physics regression checks against textbook values and closed-form results
tests/overlap-audit.js        browser: finds overlapping labels/lines/formulas over all tour steps and random slider states
tests/stability.js            browser: drags every slider, reports any layout movement and the slowest frame
tests/flicker.js              browser: sweeps and wiggles every slider, reports labels, boxes or axes that jump back and forth
                              (labels that merely appear at a slider threshold are listed apart, in `result.thresholds`)
tests/tour-check.js           browser: checks an interactive tour – every task reachable by its own solution, every question well formed
tests/contact-sheet.js        browser: renders many states on one canvas for visual review
tools/                        local server, cache busting, head metadata, headless audits, screenshots, miniatures (see “Run locally”)
robots.txt, sitemap.xml       for search engines; written by tools/head.py, published with the site
```

Pages, grouped into modules: Fundamentals (`semiconductor`, `pnjunction`, `contact`, `moscap`, `mosfet`, `vacuum`, `cleanroom`), Substrate (`crystal`, `segregation`), Lithography (`adhesion`, `spincoating`, `softbake`, `lithography`, `development`, `swing`, `imagereversal`, `negative`, `hardbake`, `alignment`, `ebeam`), Doping (`diffusion`, `implant`, `thermalbudget`), Thin films (`oxidation`, `epitaxy`, `cvd`, `conformality`, `pvd`, `sputtering`, `liftoff`, `plating`, `stress`), Etching (`etching`, `dryetch`, `metaletch`), Interconnects (`electromigration`, `stressmigration`), Characterization (`fourpoint`, `interference`, `ellipsometry`, `profilometer`, `xrd`), Cleanroom run (`processgame` – a scored run through one lithography level that reuses the lesson models; it has stations instead of a guided tour, and `#all` at the end of its address shows every station's controls at once for the audits). The modules and their pages are listed once, in `MODULES` in `assets/mfw.js`; the lesson menu, the numbering (e.g. 4.2), the previous/next links and the grouping of the tiles on the overview page are all built from it – to add a page, add it there and add a tile to `index.html`.

## Run locally

```
python tools/serve.py
```

then open http://localhost:8765. (`python -m http.server 8765` works too, but sends no cache headers, so browsers – Firefox in particular – may keep showing an old version after an edit.) Run the physics checks with `node tests/verify.js` (all must pass before publishing).

After editing any `.js` or `.css` file run `python tools/cache-bust.py`: it stamps every script and stylesheet link in the pages with a content hash (`?v=…`), so visitors' browsers always load the current version.

After adding a page, or changing a page's `<title>`, its `<meta name="description">` or its miniature, run `python tools/head.py` (it needs `node`). It writes one block into the head of every page, between the comments `head:begin` and `head:end`: canonical address, theme colour, Open Graph and Twitter card tags with the lesson's light miniature, JSON-LD (`LearningResource`) and a preconnect to the KaTeX CDN. It also writes `sitemap.xml` and `robots.txt` from `MODULES`, `assets/site.webmanifest`, and gives every miniature on the contents page its size, lazy loading and its two files (`srcset`: 400 px and 800 px wide, see `assets/thumbs/README.md`). The block repeats the page's own title and description, so edit those and never the block; running the script twice changes nothing, and `python tools/head.py --check` only reports what is out of date.

Browser checks without clicking: `node tools/audit.js <slug> …` runs the overlap, tour, stability and flicker tests on the served site, `node tools/shot.js` takes a screenshot of a figure in a given state, `python tools/thumbs.py <slug>` turns two such screenshots into the contents-page miniatures (both sizes), `node tools/tile-sizes.js` checks the widths that `sizes` states for them, and `node tools/tex-fallback.js` opens every page without KaTeX and lists the formulas whose plain-text form loses a symbol (see the header of each script). `HANDOVER.md` describes the current state of the work and its open items.

## Adding a page

1. Copy a folder in `widgets/`, rename it. Keep the shell of the page as it is: the theme script and `<link rel="expect" href="#page-end" blocking="render">` in the head, `<div id="page-end" hidden></div>` after the last script. They hold the first paint until the navigation and the figure are built, so switching pages shows no half-built page.
2. Put the physics in `model.js` (no drawing code, cite every constant) and add checks to `tests/verify.js`.
3. Describe the figure in `widget.js` with `MFW.widget('#app', { params, derived, draw, readout, steps, ... })`.
   - `params`: number → slider (`log: true` for a log slider), `options` → select, boolean → checkbox; `when: v => …` shows a control conditionally.
   - A lesson opens in **Explore**; the tour is the second tab, **Challenges** (`startMode: 'tour'` in the config, or `#tour` at the end of the address, opens it directly).
   - `steps`: the tour (tab “Challenges”). Parameters a step `set`s are locked while the tour is active; everything else stays under the student's control. `text`/`caption` may be functions of the live values.
   - Interactive tour (all pages): keep the first step a plain introduction, then mix predict and try steps. A step with `ask: { q, options, correct }` asks a question first and moves the figure only after the answer (`from` sets the state the question is about); a step with `goal: v => …`, `task` and `solution` lets the student work the sliders until the goal holds, with a “Show me” button. `q` and `task` may be functions of the values: they are resolved in the state the question is asked in, or the task starts in. List in `solution` the controls the task is solved with: the tag (“move the slider”, “change the setting”) is worded after them, and for that step they are shown under the task text, at every width (all of them: a solution that names six controls puts six under the task). A question whose step ends in the state it was asked in (`set` equal to `from`) gets no “watch what happens” and no “Watch again”. As soon as one step has `ask` or `goal`, the tour locks nothing, has no autoplay and is navigated by numbered dots.  In a try step the text must use live values, because the student's solution differs from yours. Run `MFWTour.run()` from `tests/tour-check.js` – expect an empty list.
   - Phone: below 700 px the figure is a strip that is swiped sideways and opens on its left part. A step that is about the right part of the figure says so with `view: 'right'`, and the strip glides there when the step is entered. For a part in between, name it in scene coordinates (the scene is 14.22 units wide, x = 0 in the middle): `view: { left: -0.4 }` puts x = −0.4 at the left edge of the window on every phone – take the x where the plot's axis labels begin; `{ right: x }` does the same for the right edge, and `{ left: a, right: b }` shows the part from a to b (centred in a wider window, from a in a narrower one). A fraction still works (`view: 0.93`; 0 is the left end, 1 the right end): it is read as the place it has on a 390 × 844 px phone, where the tours were tuned, and what stands at the left edge there stands at the left edge on every phone, so the labels at the left of a plot are not cut on a 360 px screen (the right end of the plot is then outside the window; the reader swipes). The strip never goes past its ends. As soon as one step of a tour has `view`, the steps without it go back to the left part. What the reader swipes afterwards stays until the next step; nothing happens while a finger is on the strip, on a wide screen or with “Whole figure”. Outside a tour a page can call `widget.view('right')` itself (the cleanroom run does, per station). Go through the tour at 390 px when the layout of a figure changes: which half a step needs is a property of the figure.
   - `log: true` sliders count 300 whole steps between `min` and `max` (or the decades divided by `step`), and both ends are reached exactly. A `set`, `solution` or `goal` may use any value in between; the thumb then stands on the nearest step.
   - Use palette roles (`C.yellow`, `C.text`, `MFW.MAT.sio2` …), never literal colours – that is what makes light/dark mode work.
   - Labels whose position depends on the data: use `p.place(text, candidates)` / `ax.place`, `ax.labelCurve`, or `ax.legend` – they
     avoid everything already drawn and keep their position while it stays free (no hopping while a slider moves).
     Auto-zoom and changing axis ranges: `w.smooth('key', target, { log: true })` in `draw(p, v, w)` glides instead of jumping.
4. Before publishing, in the browser console of the page:
   load `../../tests/overlap-audit.js` and run `MFWAudit.run()` (expect no issues), then `../../tests/stability.js` and `MFWStability.run()` (0 px movement), then `../../tests/flicker.js` and `MFWFlicker.run()` (no label or axis jumping back and forth).
   Use `w.nice(key, list, need)` for any auto-zoomed range or scale bar (it has hysteresis, and while a slider is dragged it only grows, with 2× headroom, then settles once – no sawtooth zooming) and `MFW.chars(rows)` for the characteristics table (a value given without a unit is split only when it is a bare number followed by a unit symbol, “112 nm”; a value in words takes one cell that may wrap; `{ split: false }` in the row options keeps a value whole).
   Buttons on the figure (run, restart, pause): `widget.stageBar([{ icon, label, title, onClick }], { right: true })` – on a narrow screen the bar moves below the figure by itself; the overlap audit reports anything drawn under such a button.
5. Add a tile to `index.html` and register the page everywhere else it is counted or listed (`MODULES`, this file, `PRODUCT.md`, `DESIGN.md`, `tests/verify.js`, two miniatures): the full list is under “Adding a lesson” in `CLAUDE.md`. Then `python tools/head.py` (head metadata and sitemap) and `python tools/cache-bust.py`.

## Contributing

Read `CLAUDE.md` first: content rules (English, course-neutral, every number sourced), the visual quality bar (no overlaps, no flicker) and the checks to run before a change counts as done. Claude Code picks the file up automatically, so the same rules apply to AI-assisted work. Work on a branch and open a pull request to `main`.

Course lecture slides used for cross-checking are kept locally in `source_prednasky/` and are never committed.

## Notes

- The text font (Archivo, SIL Open Font License, `assets/fonts/`) is self-hosted; KaTeX still comes from jsDelivr, pinned to one version and checked by the browser against its hash (Subresource Integrity, `MFW.config.katexIntegrity`), so a file changed on the CDN is refused. When the CDN cannot be reached, a file is refused, or nothing has arrived after eight seconds, the formulas are shown as plain text (`MFW.texToText`: Greek letters and symbols from its tables, `x²`, `t_ox`, `exp(−E_a/kT)`, `a/(b + c)`; a command the tables do not know is written out by its name, never dropped – `node tools/tex-fallback.js` checks every formula of the site); figure and tour do not depend on KaTeX. For a server under GDPR you may prefer to self-host KaTeX too (`MFW.config.katexBase`, then set `katexIntegrity` to your own hashes or to `null`).
- The contents page shows miniatures of each lesson's figure (`assets/thumbs/`, see the README there for how they were made); regenerate them when a figure changes visibly.
- Theme and playback speed are remembered in `localStorage` (per browser only); nothing is sent anywhere.
- On lesson pages every card under the figure except the references folds away under its heading (closed at first; the reader's choice is remembered per kind of card in `localStorage` under `mfw-cards`, and printing opens them all). Nothing is needed in the page's HTML.
- Each module has a colour (`--m-…` in `assets/mfw.css`, see `DESIGN.md`); a new module needs one line there and its `data-module` rule.
- Points, ranks and badges (`MFW.progress` in `assets/mfw.js`): a reader collects points in the interactive tours (prediction right 10, wrong 3; task solved with the sliders 15, with “Show me” 5; finished tour +20) and with the best score of the cleanroom run, and earns achievements listed on the contents page. Everything is kept in `localStorage` under `mfw-progress`, can be hidden or reset on the contents page, and is only awarded for real clicks – the audits (`goStep(i, { instant: true })`) never add points. A new lesson needs nothing: its tour steps with `ask` or `goal` count automatically, and its module's achievement includes it.
