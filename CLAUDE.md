# Microfabrication Interactive – notes for Claude (and humans)

Interactive teaching simulations for microfabrication / semiconductor process technology. Static site, no build step:
`assets/mfw.js` (engine, namespace `MFW`), `assets/mfw.css`, one folder per page in `widgets/<topic>/`
(`model.js` physics, `widget.js` figure, `index.html` texts). Structure and engine API: see `README.md`.

## Content rules

- **English** on all pages, plain and precise; the audience is students.
- **Course-neutral.** The site is shared between institutions: no course codes, lecture numbers, slide references or
  names of a particular course or funding project on any page, in code comments or commit messages.
- **Every fact verified.** Each constant in `model.js` carries its source in a comment; each page lists references.
  Cite the original literature (textbooks, papers, datasheets), never lecture slides. If a value cannot be traced to
  a source, do not use it – say so instead of guessing.
- **Lectures are the starting point, literature decides.** The course lectures (local, see below) define what the
  pages should teach. Check every lecture value against the literature; where it is wrong, imprecise or unsourced,
  use the verified value on the page and record the discrepancy (lecture, slide, what it says, what the sources say,
  source, what the page uses) in `source_prednasky/NESROVNALOSTI.md` – a local Czech log for correcting the
  lectures, never committed.
- Every page states its model limitations ("Model & limitations" card). Schematic parts of a figure are labelled as
  schematic; to-scale parts as to scale.
- Lecture slides used for cross-checking live in `source_prednasky/` locally. They are copyrighted and **must never be
  committed** (the folder is gitignored – keep it that way, also for any other course material).

## Models: what may go on a page

- **A source counts only if it was opened and read** in the session that uses it (a PDF, a page, a table). A search
  snippet, an abstract summary by a tool, or a number remembered from training is a lead, not a source. Say in the
  citation when only an abstract was read.
- **When no number exists, do not invent one.** The accepted ways out, in this order: (1) relative units (dose in gel
  doses, time in units of the clearing time – see `widgets/negative`); (2) one free parameter, named as such on the
  slider and in "Model & limitations" (the bake parameters η and κ in `widgets/imagereversal` and `widgets/negative`,
  the angular spread ψ in `widgets/liftoff`); (3) parameters of a neighbouring material as a labelled stand-in
  (Mack's AZ 1350J set for AZ 1500). Every such choice is listed under "ASSUMPTIONS" in the header of `model.js`
  and under "Model & limitations" on the page.
- **Trends may be checked against the application notes** in the local folder `microchemicals/` (copyrighted, never
  committed): a new model must reproduce the direction of every effect the note describes, and a check in
  `tests/verify.js` should pin each one.
- A value that changes moves everything derived from it: exercise answers on the page, tour texts with hard numbers,
  `tests/verify.js`, the miniature in `assets/thumbs/` if it shows the number. Grep for the old number.

## Adding a lesson

1. `widgets/<slug>/model.js` (pure functions, UMD wrapper, sources and assumptions in the header), `widget.js`,
   `index.html` (copy the shell of an existing page: lede, Key equations, Try it yourself, Model & limitations,
   References). Reuse another lesson's model by loading its `model.js` before yours rather than copying code.
2. Tour (`steps`): start with a plain step, then predictions (`ask`, with `from` for the state in which the question
   is asked and `set` for the reveal) and tasks (`goal`, with `set` as the start and a `solution`); end with
   "Your turn". Put the numbers of every `ask` and `goal` into `tests/verify.js` so that a model change cannot
   silently break the tour.
3. Register it: one entry in `MODULES` in `assets/mfw.js`, a tile in `index.html` (and renumber the tiles after
   it), the page list in `README.md`, the counts in `PRODUCT.md` and `DESIGN.md`, the lesson count in the progress
   section of `tests/verify.js`, two miniatures (`assets/thumbs/README.md`). Then `python tools/head.py`: it writes
   the page's head metadata (from its `<title>` and `<meta name="description">`, which must be unique) and the sitemap.
4. Figures: labels in fixed places or through `p.place`; keys for curves above the plot, not inside it; fixed axis
   ranges where possible, `w.nice` + `w.smooth` where not. Then the checks below.

## Visual quality bar (non-negotiable)

- **No overlaps** – labels must not collide with each other, with lines or with the plotted data, in any tour step,
  any slider state, both themes, at desktop and phone width.
- **No flicker or jumping** while a slider moves. Use `p.place` / `ax.place` / `ax.labelCurve` / `ax.legend` for
  data-dependent labels (sticky candidates) and `w.smooth(key, target)` for changing ranges and zooms – never
  hard-coded positions that a slider can push into something else.
- Colours only through palette roles (`C.*`, `MFW.MAT.*`), never literal colours – otherwise dark/light mode breaks.

## Before saying a change is done

1. `node tests/verify.js` – all physics checks pass (add checks for any new physics).
2. In the browser (served by `python tools/serve.py`, then the page's console):
   - load `../../tests/overlap-audit.js`, run `MFWAudit.run({ random: 40 })` in **both** themes
     (`MFW.setTheme('light'|'dark')`) – expect no issues;
   - load `../../tests/stability.js`, run `await MFWStability.run(20)` – expect 0 px movement.
   - load `../../tests/flicker.js`, run `MFWFlicker.run()` – expect an empty list: no label, box or axis may jump back
     and forth while a slider moves (flashing text is an accessibility hazard). Labels that merely appear at a slider
     threshold are listed apart in `result.thresholds` and are fine. Auto-zoomed ranges go through `w.nice(...)`.
   - pages with an interactive tour (`ask` / `goal` steps): load `../../tests/tour-check.js`, run `MFWTour.run()` –
     expect an empty list.
   - Animated pages: freeze time for the audit, e.g. spin coating `window.MFW_SPIN_TP = <seconds>` at several times.
   - All of the above in one go, headless: `node tools/audit.js <slug> [<slug> …]` (needs the site served on port
     8765 and `playwright-core` with a local Chrome; see the header of the script). Expect `DONE, problems: 0`.
     A change to a model that other pages load (see "Shared models" in `HANDOVER.md`) means auditing those pages too.
3. Look at it: screenshots of a few states (`node tools/shot.js <slug> <width> <theme> <name> '<json state>'`, or the
   preview browser), also at ~375 px width. Passing audits do not show a figure that is correct but unreadable.
4. `python tools/head.py` after adding a page or changing a page's title, description or miniature, `MODULES`, the
   KaTeX address or the band colour (head metadata of every page, `sitemap.xml`, `robots.txt`, the manifest; never
   edit the block between `head:begin` and `head:end` by hand). Then `python tools/cache-bust.py` after editing any
   `.js`/`.css` (stamps `?v=<hash>` into the pages).
5. Delete temporary screenshot folders (`.playwright-mcp/` is gitignored, but keep the tree clean).

## Working together

- Two people (and their Claude sessions) work on this repo: use a branch per change and a pull request to `main`;
  `git pull` before starting. Keep one page's changes in one PR where possible – `assets/mfw.js` / `mfw.css` are
  shared by every page, so engine changes deserve a note in the PR and a quick audit of all pages.
- Line endings are LF (`.gitattributes`); Windows warnings about CRLF are harmless.
- `HANDOVER.md` holds the current state: what was built last, open items, decisions of the owner, pitfalls. Read it
  before starting and update it when you finish a working day.
- The repo is public and the site is published with GitHub Pages from `main` by the workflow
  `.github/workflows/pages.yml`: it runs `tests/verify.js` and publishes only `index.html`, `assets/` and `widgets/`, plus `robots.txt` and `sitemap.xml`
  (notes, tests and tools stay unserved – a new file the pages need must live in one of those three). Licence:
  CC BY-NC-SA 4.0 for everything (`LICENSE`), the Archivo font under its own OFL. Live at
  https://learnmicrofab.eu/ (custom domain; the old github.io address forwards there) – everything merged into `main` goes live within
  minutes, so `main` must always pass the checks above. Never commit lecture material or the discrepancy log.
