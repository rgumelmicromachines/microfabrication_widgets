# Handover

State of the site and of the work, for whoever continues (person or model). The rules are in `CLAUDE.md`; the
structure and the engine API are in `README.md`; design decisions are in `DESIGN.md` and `PRODUCT.md`. This file is
the part that changes: read it first, and rewrite the dated sections when you finish a working day.

Last updated: 2026-12-24, against `main` after pull request #95 (the dated sections "2026-12-24" are current; the
rest was last rewritten as a whole on 2026-12-23, against commit 722f298, pull request #62). Rewritten as a whole on that day:
every statement below was checked against the code, `node tests/verify.js`, the texts of pull requests #45–#62 or a
screenshot, and says so where it could not be checked ("not verified"). The entries for #68 and for the accessibility pass, and open
item 19, were added later on the same day. The section "2026-12-24" below, the counts and the numbering table were
brought up to date on 2026-12-24 (pull requests #72–#78).

## Where things stand

- **42 lessons in 8 modules plus the cleanroom run** (counted from `MODULES`; the game is kept apart from the modules, at the right
  end of the course map), all live from `main`. **3459 physics checks** in `tests/verify.js`, all passing. Every
  page passed `tools/audit.js` in the pull request that last changed it.
- Numbering as it is now (the only source is `MODULES` in `assets/mfw.js`; the Lithography module was renumbered
  three times on 2026-12-23, so numbers in older notes, branch names and pull-request titles are often stale):

  | Module | Lessons |
  |---|---|
  | 1 Fundamentals | 1.1 `semiconductor`, 1.2 `pnjunction`, 1.3 `contact`, 1.4 `moscap`, 1.5 `mosfet`, 1.6 `vacuum`, 1.7 `cleanroom` |
  | 2 Substrate | 2.1 `crystal`, 2.2 `segregation` |
  | 3 Lithography | 3.1 `adhesion`, 3.2 `spincoating`, 3.3 `softbake`, 3.4 `lithography`, 3.5 `development`, 3.6 `swing`, 3.7 `imagereversal`, 3.8 `negative`, 3.9 `hardbake`, 3.10 `alignment`, 3.11 `ebeam` |
  | 4 Doping | 4.1 `diffusion`, 4.2 `implant`, 4.3 `thermalbudget` |
  | 5 Thin films | 5.1 `oxidation`, 5.2 `epitaxy`, 5.3 `cvd`, 5.4 `conformality`, 5.5 `pvd`, 5.6 `sputtering`, 5.7 `liftoff`, 5.8 `plating`, 5.9 `stress` |
  | 6 Etching | 6.1 `etching`, 6.2 `dryetch`, 6.3 `metaletch` |
  | 7 Interconnects | 7.1 `electromigration`, 7.2 `stressmigration` |
  | 8 Characterization | 8.1 `fourpoint`, 8.2 `interference`, 8.3 `ellipsometry`, 8.4 `profilometer`, 8.5 `xrd` |
  | Cleanroom run | L1 `processgame` |

- When this was written, three more branches were open in worktrees without a commit of their own (`w6-engine`,
  `w6-analyt`, `w6-mos`). What came of them is not described here: look at
  `gh pr list --state merged` for anything after #62.

What was built and changed, newest first:

- **2026-12-23, accessibility pass** (branch `w8-a11y`; engine, style sheet and the contents page only, no lesson
  text and no physics). Target WCAG 2.2 AA; what is guaranteed and how it was measured is in `DESIGN.md`,
  "Accessibility". Measured before and after with Playwright scripts on the contents page, six lessons and the
  cleanroom run in both themes (the scripts were scratch files and are not in the repository; the method is
  described in `DESIGN.md`). What changed:
  - **Focus never under the sticky figure** (2.4.11): on a phone a control that took the focus could lie wholly
    under the pinned figure strip (tabs, sliders, the dots of a tour). The page now has `scroll-padding-top`, 60 px
    for the band, set to the bottom of the strip by `Widget._scrollPad` on narrow screens. `scroll-margin-top` of the
    module headings and of the progress section went down by the same 60 px. Links at the cut edge of the course
    map's rows are scrolled into the row when focused.
  - **Figures that move by themselves can be stopped** (2.2.2; `loop: true` in dry etching, electromigration,
    pn junction, soft bake, spin coating, stress migration): a "Pause animation" button under the figure, the
    choice kept in `localStorage` under `mfw-motion`; with `prefers-reduced-motion` they start stopped. The engine
    simply stops redrawing a stopped figure, so the page's own clock runs on: spin coating has its own Pause on the
    plate as well, and with reduced motion its run starts only after "Play animation".
  - **Screen readers:** sliders say their value with its unit (`aria-valuetext`); one polite announcer per widget
    (`.mfw-sr`, `Widget._say`) says the step, the question or task, the verdict, the status of a task and, once a
    control rests, the key rows of the characteristics table. Caption, explanation and task box are no longer live
    regions (they changed with every slider step). The task box is a group named by its question; right and chosen
    answers say so in their names. Tabs follow the ARIA pattern (one stop, ← → Home End, a tabpanel: `this.panel` is
    now `.mfw-tabpanel` with `display: contents` inside `.mfw-panel`, `this.panelBox`). The lesson menu is a
    disclosure (no `aria-haspopup`), gets Home/End and closes when the focus leaves it. Names of the band's
    controls and of the buttons on a figure begin with their visible text (2.5.3): `stageBar` no longer copies the
    tooltip into `aria-label`. Step dots and slider names lose the `_` markup (`plainLabel`).
  - **Contents page:** lesson tiles are `h4` under the module's `h3` (they were `h2` under an `h3`); the footer is
    after `main` on every page, so it is the page's footer landmark.
  - **Keyboard on a phone:** the swiped figure strip, and the characteristics table when it has to scroll, are named
    tab stops that scroll with the arrow keys (only while they overflow).
  - **Colours:** new token `--control` (borders of buttons, selects and fields: 3.5:1 on white, 3.9:1 on the dark ground, at
    least 3.2:1 on bench grey; it was the strong rule at 2.5:1); Band Line raised to 0.44 / 0.38 alpha (3.4:1 and 3.3:1 on the band, was 2.6 and 2.2).
    Figure palette: light `green` #3B8526 → #357D22 (4.6 → 5.1 on the stage; green labels on a near-white box fell
    under 4.5), dark `MAT.ndoped` fill 0.35 → 0.28 alpha (labels in `C.text` on n-doped silicon 4.1 → 4.7). The
    miniatures were not made anew (the change is not visible at their size).
  - **Small things:** step names are no longer cut to two lines (at 320 px 27 names in 17 lessons lost their third
    line; two lines stay reserved); pointer targets of at least 24 px everywhere (top pager, checkbox rows) and 44 px
    with a finger for the skip link, the top pager, the folding headings and the step dots (12 px gap); printing
    opens the folded answers and notes and breaks wide equations instead of cutting them; `th scope` in the
    characteristics table; the caption of 5.7 step "Metals on silicon" (α_{Al}, α_{Si}).
  - What it found and left: open item 19.
- **2026-12-23, three engine faults found by a tester after #68** (fixed on the same branch, `assets/mfw.js` and
  `mfw.css`):
  - A task completed while the mouse button was still held on its slider, when the task box had the focus (after
    Next or a step dot): the hold was ended by `blur` listened to on `window` in the capture phase, which also sees
    the blur of any element. Now only the blur of the window itself ends a hold. Reproduced before and after with
    a real mouse press held for 1.2 s inside the goal (CVD step 2, soft bake step 4).
  - The enlarged view in Explore offered the tour's Back / Next; Next switched to Challenges step 1 and reset the
    sliders without saying so. The two buttons are now shown only in Challenges.
  - A layer named only in `cfg.explore.show` stayed visible after switching to Challenges with the tab, but not
    when the page was opened with `#tour` (ellipsometry, layer `bare`; the other 20 pages with `explore.show` name
    those layers in a step). `setMode('tour')` now puts such layers back to their state in `cfg.layers`.
- **2026-12-23, engine fixes from playing the tours (#68).** A task completes when the slider is released, not while
  it is held (`_held`, `_dragging`); on a one-column screen the controls a task needs are lent to the task box for
  that step (`_dockApply`); on wide screens the plate alone stays pinned when the column with the table does not fit
  the window (`_pin`, `is-pinned-stage`); pop-ups sit at the top over the header band, one at a time, closed by a
  tap; the characteristics table splits a value into number and unit only for a bare number with a unit symbol,
  values in words take one cell that may wrap; the enlarged figure on an upright phone takes the full height and is
  swiped sideways; a step that needs an answer leaves the enlarged view and moves the focus to the task. This is
  what open item 13 listed; the items were not re-tested one by one for this entry.
- **2026-12-23, documentation and miniatures.** This file rewritten; counts and lists in `README.md`, `PRODUCT.md`
  and `DESIGN.md` brought in line with the code; 25 of the 31 pairs of miniatures made anew (states in
  `assets/thumbs/README.md`); description and link-preview tags in the head of the contents page.
- **2026-12-23, tours played by hand (#61).** A working session clicked through 29 lesson tours and the contents page
  in the real, non-instant flow at 1280 × 900 and at 390 × 844 with touch, once with wrong answers and the sliders,
  once with right answers and "Show me". 19 fixes on 15 pages: answers that were visible before the question (hard
  bake, spin coating, implant), questions asked in the wrong state (development, alignment, plating), a "Your turn"
  step that undid the task just solved (PVD, wet etching of metals), texts that disagreed with the number beside
  them (CVD, lithography, etching, electromigration, wet etching of metals, lift-off, pn junction). Four faults of
  the engine were found and left: open item 13. Which of the 32 lessons was not played is not verified.
- **2026-12-23, six new lessons**, each with a tour of 7 or 8 steps and its checks in `tests/verify.js`. None was
  compared with the lecture slides, so nothing was added to the discrepancy log. Three independent fact-checks
  followed (#56, #59, #62): every cited source re-opened, the models recomputed with separate code.
  - **2.1 Silicon crystal: planes, directions & wafer flats** (`widgets/crystal`, #60, #62). Geometry of the
    diamond-cubic cell from one constant, the CODATA 2022 lattice parameter: atoms and cut bonds per area for any
    (hkl), the reflection rule, the traces of the {111} planes on (100), (110) and (111) wafers and the groove they
    bound. Flat positions from a figure in the MicroChemicals wafer note, angles and lengths from a supplier's
    drawing and one EPFL wafer specification (SEMI M1 is not freely available and was not read). Only 76.2, 100 and
    150 mm wafers are offered. The engine got one addition for it: page texts keep `<span class="ob">` (a barred
    Miller index; `.ob` in `mfw.css`); on the canvas the lesson's own helper draws the bar.
  - **3.1 Substrate preparation & resist adhesion** (`widgets/adhesion`, #57, #59). A water drop to scale, Young's
    equation and the work of adhesion. **The contact angle is the slider.** Measured angles on the plot come from
    cleanroom web pages (UT Dallas, DTU LabAdviser), and the two target windows shown disagree (45–60° and 65–80°);
    the page says so. The fact-check found that the Dallas report does give the angle against priming time (nine
    settings); the page now quotes it. The wet-etch panel has a free parameter k.
  - **3.6 Standing waves & the swing curve** (`widgets/swing`, #58, #59). Exact field in the stack air / top coating
    / resist / oxide or bottom coating / Si or Al at normal incidence; checked against Mack's published reflection
    coefficients (0.63∠169° on Si, 0.93∠138° on Al). The fact-check replaced silicon values that had been
    interpolated across 50 nm by Green's 10 nm rows. The four older lithography pages, which declare "no reflection,
    no standing waves", link to it. Free parameter: the diffusion length of the post-exposure bake.
  - **3.9 Hard bake, reflow & resist removal** (`widgets/hardbake`, #55, #59). Reflow as geometry (same footprint,
    same volume; Nussbaum et al. 1997). The temperatures are ranges "from about …" out of the MicroChemicals notes
    and the AZ 1500 data sheet, without bake times, so the figure has no time axis. The degree of reflow is a free
    parameter. The strip limit (150 °C) is the one the cleanroom run uses; `tests/verify.js` pins the two together.
  - **5.5 Electroplating** (`widgets/plating`, #52, #56). Faraday's law with CODATA, IUPAC and NIST constants;
    current densities from the data sheets of three wafer-plating baths. Current efficiency is a slider. The extra
    current at an isolated feature is a free parameter. New material role `MAT.copper` in the engine.
  - **6.3 Wet etching of metals** (`widgets/metaletch`, #47, #56). Backs the etch station of the cleanroom run and
    reuses the etch front of `widgets/dryetch/model.js` in its isotropic limit. Aluminium follows an Arrhenius law
    through the two data-sheet points of Transene Type A (the page says that two points carry it); Cr, Au, Cu and Ti
    have one measured rate each (Williams et al. 2003).
- **2026-12-23, findings of the behaviour audit fixed** (#48 pn junction, carriers, vacuum; #49 and #56 cleanroom
  run; #50 lithography, development, soft bake, spin coating; #51 lift-off, alignment, stress, etching, dry etch,
  image reversal, negative resist; #54 consistency across pages). What is left of them is open item 12. Two changes
  that alter how a page behaves:
  - **Cleanroom run, scoring** (#49): the resistance part is the mean deviation over all 69 dies, a die without a
    measurable resistance counting as the full 20 %; full marks up to 5 % deviation; a resist film outside the
    ordered 1.3–1.6 µm costs 10 points.
  - **Cleanroom run, soft bake** (#49, corrected by #56): the development-rate parameters follow the fraction of
    photoactive compound the soft bake destroys, between Mack's sets for 70 °C and 100 °C. Every bake in the data
    sheet's range (90–110 °C, 60–90 s) with 60 s of development gives 69 passing dies. The bake time of Mack's sets
    is assumed (open item 11).
- **2026-12-23, phone and layout pass** (#53): on a phone only the figure strip is sticky; touch targets of 44 px;
  the contents page is a list with miniatures at 560 px and below; a skip link is the first tab stop; band, course
  map and page share one left edge.
- **2026-12-17/18, behaviour audit** (#45, merged 2026-12-21): every control of every page swept over its range,
  150 random states per page, every tour step, seven reviewers judging the physics of what moves. No model
  constant was wrong. Fixed in the engine: a tour question's reveal keeps the state the question was asked in
  (`stepState` merges `from`), `fmt.sig` rounds to the asked digits. Fixed on the pages: see the text of #45.
- **2026-12-17, security review** (#46): KaTeX is loaded with Subresource Integrity hashes; `checks.yml` runs
  `tests/verify.js` on every pull request. The settings it asked for are open item 15.
- **2026-12-14:** lesson **1.2 Inside the pn junction** (`widgets/pnjunction`): Poisson's equation with Boltzmann
  carriers solved exactly, the depletion approximation dashed beside it. Pitfall: for doping ratios above about 50
  the exact field has a thin peak at the abrupt step, so exact and approximate charge differ by 15 % (ratio 50) to
  40 % (ratio 100); real physics of the idealised step, stated on the page. Previous/next row above the title.
  **Larger figure text on every page** (`Painter.fs`, `config.textBoost`). **Phones:** below 700 px the figure is
  drawn 720 px wide in a strip that is swiped sideways, with a "Whole figure" switch (`mfw-fit` in localStorage).
- **2026-12-11:** sources opened and applied: vacuum outgassing follows the CERN Accelerator School lecture
  (Chiggiato, eq. 13 and Table 3), which makes unbaked steel and aluminium equal and moved the tour's target to
  10⁻⁵ Pa; soft bake keeps the plateaus of Gardiner's Fig. 2 with one mean starting value (27.6 wt%); Mack 1987,
  Mack & Carback 1985 and Black 1969 read in full; P in SiO₂ at 20 keV re-read (27.5 nm). Publishing moved to the
  workflow, licence chosen, the site moved to learnmicrofab.eu, feedback button added.
- **2026-12-10:** the game renamed to **Cleanroom run**. A factual audit of the 24 pages of that day recomputed
  every exercise answer and tour number (all correct) and led to about 40 corrections of wording, attribution and
  stated accuracy, no change of a model constant.
- **2026-11-29/30** (#31–#33): the game set apart from the lesson modules in the course map; page switches
  without a half-built page (see "Known behaviour"); page background from the first frame in Firefox.
- **2026-11-28** (pull requests 10–30): lessons Development (now 3.5), Image reversal (3.7), Negative resist (3.8),
  Alignment & overlay (3.10), Lift-off (5.4); the cleanroom run (level L1); points, ranks and badges
  (`MFW.progress`), course map, folding cards, module colours, the µ mark; a wording pass over the older lessons;
  the game uses a measured thin-film resistivity (4.8 µΩ·cm, sputtered film).

- 2026-12-23, later: new lesson **8.3 Ellipsometry** (`widgets/ellipsometry`): Ψ and Δ of a film on silicon from the
  film formula of McCrackin et al. (J. Res. NBS 67A (1963) 363, eqs. 40–48; their Table 6 is reproduced) and the
  rotating-analyser signal and uncertainties of NIST SP 260-109 (1988). It reuses the optical constants of the
  oxidation and interference models. No textbook was opened; not yet fact-checked independently.

- 2026-12-23, later: new lesson **1.3 MOS capacitor** (`widgets/moscap`; Vacuum technology is now 1.4): exact surface
  charge from the Poisson–Boltzmann first integral and the high-frequency capacitance of Lindner (Bell Syst. Tech. J.
  41 (1962) 803, eqs. 1, 5–8), depletion approximation, flat-band and threshold voltage, work functions and oxide
  charge from Hu (2010) ch. 5, whose Examples 5-1 to 5-3 are reproduced within 0.03 V (the page uses the site's
  silicon constants). Not yet fact-checked independently.

- 2026-12-23, later: new lesson **5.3 Conformality: ALD & CVD** (`widgets/conformality`; Evaporation & sputtering is
  now 5.4, Lift-off 5.5, Electroplating 5.6, Film stress 5.7): one gas diffusing down a trench (Knudsen diffusion,
  sticking probability s, α = ¾·s·(L/w)²), once with a self-limiting surface reaction (one ALD pulse: saturation,
  growth per cycle, exposure against aspect ratio) and once without (steady growth: step coverage). Reaction–diffusion
  model as in Arts et al. (J. Vac. Sci. Technol. A 37 (2019) 030908, eqs. 1–3), kinetic formulas, Gordon's
  sharp-front estimate and the TMA numbers from Ylilammi et al. (J. Appl. Phys. 123 (2018) 205301), step coverage in
  CVD from Abelson & Girolami (J. Vac. Sci. Technol. A 38 (2020) 030802). The model reproduces Arts' slope relation
  within 3 % and their penetration depths (216 and 545 µm against "about 220 and 550 µm"). Open points: Gordon et al.
  (2003), Yanguas-Gil & Elam (2012) and the review of Cremers et al. (Appl. Phys. Rev. 6 (2019) 021302) were not
  opened (the open copy of the review refused automated access); the end-wall boundary condition and the steady
  (CVD) profile are derived on the page's own account from the cited equations; q = 5 × 10¹⁸ m⁻² is the value in
  Ylilammi's figure captions, not derived from a film density; no CVD sticking probabilities of real processes
  (TEOS, silane) are given, because no source for them was opened. The lectures' step-coverage figures per sticking
  coefficient are logged in the discrepancy log. Not yet fact-checked independently.

## 2026-12-24 (pull requests #72–#78)

- **Three lessons added** (#75), each then fact-checked by an independent pass (#76) and clicked through by hand
  on desktop and phone size (#77):
  - `mosfet` (1.4): gradual-channel model, threshold from `widgets/moscap/model.js` (a shared model now – see
    "Shared models"), bulk-charge factor, velocity saturation, surface mobility from the universal fit. Only
    source: Hu, *Modern Semiconductor Devices for Integrated Circuits* (2010), ch. 6–7. The "square law" is not
    quadratic on the page because the mobility falls with the gate field; the page says so.
  - `epitaxy` (5.2): SiGe on Si(001), misfit, stress, equilibrium critical thickness for 60° dislocations, the
    metastable limit as a fit (good to about a factor of two), 13 measured films. Matthews & Blakeslee 1974 and
    People & Bean 1985 could not be opened and are listed as not read.
  - `profilometer` (8.4): rigid sphere-on-cone tip dilating the profile (Villarrubia 1997). The stylus is chosen
    from a list of 13 in which every entry is named by a source: step-profiler tips with the 45° cone, the 50 nm
    needle with a 30° cone (features capped at its 1 µm height), ISO 3274 roughness styli.
  - Rejected for lack of sources that could be opened: silicon growth from chlorosilanes (growth/etch turnover),
    autodoping, oxide breakdown and plasma charging damage, HF etching of SiO₂. A lesson on any of them needs the
    primary papers first.
- **Figures readable without colour** (#72, #73, #74): no canvas text below 4.5:1, every plot with a second cue
  besides colour (dash shown in the key, or the name on the curve), tour texts no longer point at a curve by
  colour alone. A new curve needs a second cue too (rule in `DESIGN.md`, "Accessibility").
- **Cleanroom run**: "Clock speed" choice (normal to a tenth; `localStorage` key `mfw-game-clock`), which only
  slows the clock of development and etch.
- **Engine** (#78):
  - a tour step may carry `view: 'left' | 'right' | <0…1>`: on a phone the swiped figure strip moves to that part
    when the step is entered (`widget.view()` for page code). As soon as one step of a tour has it, steps without
    it go back to the left. Applied to 32 lessons by reading each step's text; the doubtful choices are listed in
    the text of pull request #78.
  - log sliders reach both ends exactly (40 of 49 used to stop short of one end);
  - a task now completes when the slider was moved while the step's start animation was still running.
- **Miniatures**: all 37 pairs were compared with their live figure on 2026-12-24; exact states are in
  `assets/thumbs/README.md`. `conformality` and `mosfet` are 800 × 600, the others 800 × 450.
- **Head metadata, sitemap and a loading-time pass** (branch `w13-seo`; no lesson text, model or figure touched):
  - `tools/head.py` writes one block into the head of all 38 pages (between the comments `head:begin` and
    `head:end`): canonical address, theme colour that follows the page's theme, manifest link, Open Graph and
    Twitter card tags with the lesson's light miniature, JSON-LD (`LearningResource`; the contents page is a
    `WebSite` listing the lessons), and a preconnect to the KaTeX CDN on pages with formulas. It also writes
    `sitemap.xml` and `robots.txt` (repository root; `pages.yml` copies them) and `assets/site.webmanifest`, and
    gives every miniature tag on the contents page its real size and lazy loading. Texts come from each page's own
    `<title>` and `<meta name="description">`; the script stops when two pages share one. Run it after a lesson is
    added (`python tools/head.py`, then `python tools/cache-bust.py`); twice in a row changes nothing.
  - **KaTeX loader** (`ensureKaTeX` in `assets/mfw.js`, the only engine change): KaTeX counts as loaded when script
    and style sheet have both arrived (a refused style sheet used to show every formula twice); after a failure
    later calls fall back to text at once (they used to wait for ever); when the CDN has not answered after 8 s the
    formulas are shown as plain text and rendered properly if it answers later (they used to stay raw LaTeX until
    the browser gave up).
  - **Measured and left** (Playwright, desktop and a phone profile with 4× CPU and "Slow 4G"; the table of
    numbers is in the message of the commit):
    - the contents page fetches 16 miniatures (0.9 MB) on a desktop and 27 (1.6 MB) on a slow phone connection
      before any scrolling, because browsers load lazy images far ahead on slow links. The files are 800 px wide;
      a tile shows them 119–340 CSS px wide (357–680 device pixels). A second, 400 px set offered with `srcset`
      would cut most of it; the miniatures were not made anew.
    - the plain-text fallback of formulas (`texToText`) drops commands it does not know: of 1272 formulas on the
      pages 153 lose a symbol when KaTeX is missing (`\varphi` 50 times, `\psi` 21, `\kappa` 14, `\Phi` 13,
      `\arctan` 12, `\eta` 12, `\mathcal` 12, `\Psi` 10, `\bar`, `\Lambda`, `\ll`, `\gg`, `\ell`, `\chi`,
      `\sum`, `\int` …), and `^\circ` is left as `^°`. Adding them to the table `GREEK` cures most of it.
    - sliders with frames over 50 ms on the phone profile (none on a desktop): Development, resist thickness
      (`develop2D`, `sweep`, `arrival` in `widgets/development/model.js`; up to 170 ms per frame) and development
      time; Diffusion, drive-in time (`prof2` in `widgets/diffusion/widget.js` through `erfc`; 90 ms); Film colour,
      angle (`stack` in `widgets/interference/model.js`; 80 ms); Lithography, half pitch (`aerialImage`; 80 ms).
      On every page `Widget._holdHeight` forces a layout in each frame that changes the table (a quarter to a
      third of the script time of a drag).
    - the cleanroom run computes its whole process about ten times before the first paint (`_primeExplain` runs
      the page's `freeText` at the ends of every slider): 240 ms on a desktop.
    - tried and not adopted (phone profile, five loads each of two lessons): `defer` on the scripts paints a bare
      page 0.3 s earlier, the figure no earlier, and the page then jumps (the pages hold their first paint until
      the scripts have run, `rel="expect"`, for that reason); a preload of KaTeX brings the formulas 0.5 s earlier
      and the first paint 0.3–0.45 s later, because the files share the line; without the font preload the first
      paint comes 0.3 s earlier, but with the fallback font and a jump when Archivo arrives. The preconnect costs
      no bandwidth; Chrome ignores it in private windows, so a headless test context does not show it.
- **Not done / open from this day**: nothing was tested with a real screen reader, on Firefox or on Safari (iOS
  in particular: the enlarged view on a portrait phone and the glide of the figure strip); the epitaxy plot draws
  partly relaxed and fully relaxed films with one marker; the MOSFET page gives no number for the accuracy of the
  bulk-charge factor (the textbook states none); the lecture discrepancies found while writing the three lessons
  are in the local log only.

## 2026-12-24, third part: wrap-up (pull requests #86–#95)

State at the end: 42 lessons, 3459 checks, every page passed `tools/audit.js` on `main` after #95. Supersedes
what the section below says is "started" or "given to a worker".

- **The six lessons of #83 are fact-checked** by independent passes (#86 thermal budget, #87 X-ray diffraction, #88
  contacts, #90 cleanroom, e-beam, sputtering) **and were clicked through** on desktop and phone size, with the
  findings applied (#91, #92, #94). What stays unverified or open in them:
  - `thermalbudget`: the lamp-anneal ramp-down of about 75 °C/s (abstract not reachable); no measured ramp rate of
    a furnace was opened (10 °C/min is a recipe setting).
  - `contact`: aluminium's barrier on p-type silicon (0.58 V) rests on an online table that names no source;
    the heading's boundary between thermionic and thermionic-field emission follows the textbook condition, not the
    share of the current; A* = 100 A/(cm²K²) is used for holes as a stand-in (a lead, not opened: 32 for holes).
  - `cleanroom`: deposition is gravity only, a lower bound – measured deposition is 4–7 times higher for the counts
    offered (Whyte, Agricola & Derks, read in full); one coefficient of the NASA fallout rule (578) contradicts the
    same report's figure and needs Hamberg's 1982 paper.
  - `ebeam`: the main source is still an unpublished preprint (v2 of September 2026 is what the page uses); three
    published sources agree with its proximity parameters within their own spread.
  - `sputtering`: the angular formula uses one constant per target, back-calculated for the page from the NPL
    tables for argon (owner may revert to the single stand-in 1.8: `fs` in `model.js`); those tables are themselves
    calculated, so this is not agreement with measurement; krypton is unchecked; xenon at 500 eV on Ti–Cu is up to
    43 % low against NPL.
  - `xrd`: drawn powder intensities are up to 2–4 times too high at high angles (stated); `\phi`-style details in
    the limitations card.
- **Design pass** (#89): green/red verdicts with drawn marks, filled "Next" once a step is answered, points chip
  that counts up, pager with a large "next", module tags and module progress on the contents page, motion tokens.
  Judgment calls that are one rule each in `mfw.css`: the three-line cut of tile teasers, the wording "n of m
  lessons finished", the state colour `--ok`.
- **Phone fixes** (#93): numbers that tasks ask about are live labels in the visible half; header formulas split
  per half; the cleanroom run keeps its next button in view.
- **Engine** (#95): Explore is redrawn after leaving a tour; a task's controls are docked under the task text at
  every width; `view` accepts `{ left: x }` / `{ right: x }` and a fraction is a place in the figure; focus on the
  last step; `texToText` loses no symbol (`node tools/tex-fallback.js`); 400 px miniatures through `srcset`
  (`tools/thumbs.py` writes both sizes, `tools/head.py` writes the attributes, `node tools/tile-sizes.js` checks the
  `sizes` list after a change of the contents-page layout).
- **Open after the wrap-up:**
  - nothing was tested on Firefox, Safari (iOS) or with a screen reader; `srcset` selection was measured in Chrome
    only;
  - labels still cut on 360 px phones in figures the phone pass did not touch; three-panel and very wide figures
    (conformality, lithography, etching) in the phone strip; a phone-only text class so that "on a phone, swipe the
    figure" need not show on desktop;
  - etching and stress tasks name 5–6 controls in their `solution`, all now shown under the task – trim them;
  - two small layout shifts that predate the docking: 6.5 px figure offset at 1920×1080 when the panel is shorter
    than the figure column; 17 px scroll on softbake step 6 when the caption wraps;
  - toasts cover the header for a moment; nine step dots wrap on a phone (ebeam, sputtering, xrd);
  - moscap, dark theme, step 4: the E_F label in the gate landed above its line in one of three identical runs
    (a placement race);
  - the image-reversal decision and the measured-but-not-done items of the section below still stand, except the
    miniatures and `texToText`, which are done.

## 2026-12-24, second part (pull requests #79–#84)

- **Six lessons added** (#83): `contact` (1.3), `cleanroom` (1.7), `ebeam` (3.11), `thermalbudget` (4.3), `sputtering`
  (5.6), `xrd` (8.5). Their independent fact-checks and hands-on tests were STARTED on the same day (branches
  `w14-k1` … `w14-k6`, testers report-only); until those are merged the six pages count as not fact-checked.
  What each writer was unsure about is in the text of pull request #83 and in the header of each `model.js`.
- **Numerical re-check of all 24 older lessons** with independent code (#80, #81, #83): about 480 new checks. One
  model error found and fixed (`lithography`: too few source points in the projection image; a tour step printed a
  127 nm space where 100 nm is right). Everything else was text: limitations added, rounded numbers corrected.
- **Open decision, image reversal:** the page said no Dill parameters exist for AZ 5214E; the MicroChemicals table it
  cites lists them (A = 0.6181 /µm, B = 0.0314 /µm, C = 0.0284 cm²/mJ at 365 nm). With that set the model exposes
  the film almost evenly and gives hardly any undercut, so the lesson's undercut comes from the stand-in resist's
  absorption. The page now says so. Switching sets means retuning every tour dose, the tasks, the checks and the
  miniatures of `imagereversal` (and checking `negative`, which loads the model): owner's call. Open item 5 of the
  list below is therefore half out of date.
- **Phone** (#82): the part of the figure each tour step shows was reviewed step by step with screenshots and
  corrected in 15 lessons. What that review found and could not fix by scrolling (labels cut at the strip edge, tasks
  pointing at an off-screen readout, about 40 steps that need both halves, the cleanroom run's "go on" button behind
  the pinned figure) was given to a fix worker (branch `w14-ph`); the engine-level items are: a fractional `view`
  should be anchored to a scene coordinate (the fractions are tuned for a 390 px phone), docked task controls are
  below the fold when a step opens, the completion toasts cover the header for a moment.
- **Metadata** (#84): `tools/head.py` writes the generated head block of every page and `sitemap.xml`; run it after
  adding a page (it is in the checklist of `CLAUDE.md`). The equation loader falls back to plain text when the CDN
  does not answer; that fallback (`texToText`) still drops φ, ψ, κ, η, Φ, Ψ, Λ, \sum, \int, \bar and a few more
  (153 of 1272 formulas) – add them to its table.
- **Publishing** (#79): the deploy step is tried up to three times; four runs on 2026-12-23 had failed on the
  host's side and sent failure e-mails.
- **Measured, not done:** the contents page fetches 0.9–1.6 MB of 800 px miniatures before any scrolling – a 400 px
  set through `srcset` would cut most of it; at phone speed four sliders drop frames (development: resist
  thickness, 167 ms; diffusion: drive-in time; film colour: angle; lithography: half pitch), and
  `Widget._holdHeight` forces a layout in every frame that changes the readout table.
- **Topics rejected for lack of sources that could be opened** (in addition to the list above): zone refining
  (Pfann), oxygen in CZ silicon, the SEM interaction volume (Kanaya–Okayama), growth modes and nucleation,
  thin-film resistivity (Fuchs–Sondheimer), LPCVD depletion along the boat, concentration-dependent diffusion (a
  strong candidate: its model follows from the table the diffusion page already uses).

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
- The game is called **Cleanroom run** (2026-12-10, #34); the word "game" stays in the phone label, the icon and
  the badges.
- **Vacuum follows the CERN rates** (2026-12-11, #36): outgassing from Chiggiato's CERN Accelerator School lecture,
  although it makes unbaked steel and aluminium equal.
- Workflow agreed for this repo: one branch and one pull request per piece, merged by the working session once
  `tests/verify.js` and the browser audits pass; the owner tests on the live site (no access to a local server).
- A lift-off level for the game was proposed and **postponed** by the owner.
- Licence (2026-12-11): CC BY-NC-SA 4.0 for content and code, held by "the authors of Microfabrication Interactive"
  (no names). The repository stays public; only the site files are served.
- Larger figure text and the previous/next row above the title were asked for by the owner (2026-12-14).

Made by the working session, not by the owner (on 2026-12-23 the owner left the session free to improve the site and
to add lessons). They are in force; **the owner may revert any of them**:

- Cleanroom run: scoring by yield (all 69 dies count), the 5 % band for full marks, the 10 points for a resist film
  outside 1.3–1.6 µm (#49). The handover of 2026-12-18 had left these as "owner's call".
- The contents page as a list with miniatures on phones (560 px and below), two tile columns on tablets (#53).
- Which lessons were added (2.1, 3.1, 3.6, 3.9, 5.5, 6.3) and where they sit in their modules.

## Open items

People and product:

1. **No person has tried the six new lessons**, and nobody has heard the sounds (chimes) or timed the live clocks
   of the game. The pass of #61 was a working session driving a browser. Still wanted from before: a human pass
   over Image reversal, Negative resist, Lift-off, Development and the game on the live site.
2. Lift-off level of the cleanroom run (postponed by the owner; the lessons it needs exist).
3. Post-exposure bake as its own page. Parts of it are in 3.6 (diffusion that smooths the standing waves), 3.7 and
   3.8. Resist removal is part of 3.9.

Sources (each page says what it rests on):

4. Evaporated aluminium, about 500 nm, room-temperature resistivity: nothing citable on the open web. Unread lead
   behind a paywall: *Thin Solid Films*, PII S0040609002004546 (e-beam Al on glass, 30–650 nm).
5. Stated gaps that stay on the pages until a source turns up: no Mack parameters and no dark erosion for AZ 1500
   (AZ 1350J stands in); TMAH attack on aluminium, 10 against 70 nm/min in two manufacturer documents; no Dill or
   Mack set for an image-reversal resist; no gel dose or development rate for a negative resist (relative units).
6. The reference for alignment targets and verniers is another university's lecture notes
   (`widgets/alignment/index.html`, reference list), which sits badly with "cite the literature, never lecture
   slides". Replace it when a textbook page with the same numbers is opened.
7. Unread after the source hunt of 2026-12-11: Blech 1976, Filippi 2009 and McPherson & Dunn 1987 (paywalled;
   values confirmed in opened secondary sources, named in the model headers); the printed Plummer book (Table 7-5
   and the etch-bias definition were read in the authors' 1999 course handouts); Mayadas 1968 (abstract only).
8. CVD: Grove's Fig. 1.4 could not be seen (lending-only scan). Confirmed from snippets: k₀, E_a, best fit
   h_G = 5–10 cm/s. Not confirmed: which h_G curves the figure shows and its mole fraction; the page does not
   claim to reproduce the figure. Needs the printed book.
9. Spin coating: the form t = k·p²/√w with t in Å is in US patent 6,448,183 (cited); the range k = 80–100 appears
   only in lecture notes. Wolf & Tauber vol. 1 is the likely origin (also of the total etch bias B = d_f − d_m);
   needs a library copy. The −25 % soft-bake thinning there against −14 % on the soft-bake page is stated, not
   resolved.
10. Implant: no tabulated SRIM values for SiO₂ or resist were found; the tables are read from a published graph.
    P in SiO₂ at 10 and 20 keV is hidden under another curve there and interpolated from its neighbours.
11. From the lessons and rules of 2026-12-23:
    - **Cleanroom run:** the bake time of Mack's two parameter sets is assumed to be one hour (`ANCHOR_T` in
      `widgets/processgame/model.js`). Mack 1987 gives only the prebake temperatures; the paper of Dill et al.
      (IEEE Trans. Electron Devices ED-22 (1975) 445) that holds the data could not be opened. A shorter time would
      move every hot bake towards the 100 °C set.
    - **Standing waves:** Brunner 1991 (the swing-ratio formula) was not read; the page takes it from Mack's 1999
      column. A measured curve in the manufacturer's note swings by about ±18 % in dose to clear where the model
      gives ±12 % for unbleached resist on bare silicon; the substrate of the measurement is not stated. Dose to
      clear and line width are not computed (the page plots absorbed energy).
    - **Development** still says "silicon reflects roughly 30 %" (quoted from a MicroChemicals note); the optical
      constants of the standing-wave lesson give 59 % in air and 40 % under resist at 365 nm.
    - **Oxidation model, silicon table:** `SI_NK` in `widgets/oxidation/model.js` has Green's values every 50 nm
      and interpolates between them. The standing-wave lesson found this 22 % off in k at 435 nm and carries its
      own 10 nm rows; the oxidation, film-colour and dry-etch pages still use the coarse table (colours and the
      He–Ne signal at 632.8 nm). The effect on them has not been computed. A finer table changes numbers on three
      pages, their checks and their miniatures.
    - **Hard bake:** the bars for the high-performance stripper and the oxygen plasma are drawn over the whole
      range to 200 °C; the notes give no upper temperature for either (said in the reference list of the page).
      Popovic 1988 and Daly 1990, the original reflow-lens papers, were not opened, and there is no number for the
      volume lost in the melt beyond Nussbaum's height ratio (both from the builder's note, not verified).
    - **Adhesion:** the measured contact angles come from cleanroom web pages, not from journals. No opened source
      gives the angle against the dehydration bake, the waiting time or the humidity, or on a piranha- or
      RCA-cleaned oxide. De Gennes' 1985 review could not be opened (Bonn et al. 2009 takes its place). Nothing ties
      the etch parameter k to the angle.
    - **Silicon crystal:** the second flat of a 150 mm n-type (100) wafer is at 180° in the supplier's drawing and
      at 135° in a second-hand quotation of SEMI M1 (a mailing-list post of 2006); the figure follows the drawing
      and the page says so. SEMI M1 itself was not read. Drawn by assumption: the {110} flat of the (111) wafer,
      the position of the notch, no flats on the (110) wafer. Wafers of 50.8 and 125 mm are left out because two
      sources disagree on their flats. The oxidation factor 1.68 comes from a thesis that quotes Plummer.
    - **Electroplating:** no textbook source for the current efficiency of acid copper or for the current
      distribution over a wafer (Schlesinger & Paunovic, *Modern Electroplating*, was not opened; from the builder's
      note).
    - **Wet etching of metals:** the Arrhenius law for aluminium rests on two data-sheet points and gives
      880 nm/min at 50 °C where Williams measured 530; both are on the page.
    - **Etching silicon** uses a KOH (100):(111) ratio of 40 (after Seidel), below the 60–290 plotted in the
      MicroChemicals etching note; each page names its source.

Behaviour and figures:

12. Left over from the behaviour audit of 2026-12-17/18:
    - Electromigration prints very long extrapolated lifetimes without a remark (6.5 × 10⁷ years at 0.03 MA/cm²
      and 25 °C, seen on 2026-12-23).
    - Film colour and oxidation: warm oxide and nitride colours were found pinker or greyer than the chart names
      (white point?). No pull request touched it; not re-examined.
    - Carriers & the pn junction: the breakdown estimate is the one-sided one and is labelled so; a value for a
      two-sided junction needs a source.
13. Engine faults found in #61 and not fixed in `main` at 722f298 (not re-tested here; a branch `w6-engine` was
    open): a task completes while the slider is still held; "Enlarge figure" on a portrait phone; pop-ups (toasts)
    over the answer buttons; the figure scrolling out of view on some pages.
14. Seen in the screenshots for the miniatures (1940 px window, 2026-12-23; the audits had passed, and nothing was
    changed): Film colour – the degree sign of the caption "two reflections interfere (schematic), θ₀ = 0°" touches
    the colour disc; Cleanroom run, finished state – the line "dashed: contact windows under the film …" runs
    directly under the label "Al 3.91–4.45 µm"; Ion implantation, tour step 6 – the label x_j sits on the junction
    contour.

Settings and housekeeping:

15. Security, settings for the owner (re-checked on 2026-12-23 with `gh api` and a DNS query): `main` has no
    protection and no ruleset, so both write accounts can push to the live site (a ruleset can now require the
    check of `checks.yml`); Actions are allowed "all" (only GitHub-owned are used); the domain has no SPF and no
    DMARC record; GitHub Pages cannot send HSTS or CSP headers (option: self-host KaTeX and add a CSP meta tag).
16. `tools/cache-bust.py` and line endings: see "How to work here". Until it is fixed, the stamps of six pages
    flip between two values depending on where the script runs.
17. **Done on 2026-12-24** (branch `w13-seo`): `robots.txt` and `sitemap.xml` are written by `tools/head.py` into
    the repository root, and the step "Collect the site" of `.github/workflows/pages.yml` copies them (a missing
    file does not stop the release). Still to do by the owner, if wanted: submit the sitemap in a search console.
18. `DESIGN.md`, "Open items": the site name and the µ mark are open decisions of the owner.

Accessibility:

19. **Done on 2026-12-24 (pull requests 72 and 73), kept for the record:** the three items below were fixed page by
    page – every canvas text reaches 4.5:1 (one subscript on the implant page measured 4.47:1 in one random state),
    every plot has a second cue besides colour (dashes or names on the curves; a new curve needs one too), and the
    cleanroom run has a "Clock speed" choice (key `mfw-game-clock`), a constant button name and `--control` borders.
    Still open from it: miniatures of MOS capacitor, pn junction, metal etch, conformality, plating and hard bake
    show the old line styles; nothing was tested with a real screen reader, Firefox or Safari.
    Original entry: left by the accessibility pass of 2026-12-23 (measured, not fixed: the figures and the game belong to their
    pages, and five of them were being edited by another session that day):
    - **Canvas text under 4.5:1**, 26 colour pairs on 10 pages (of 61 644 texts measured where they are drawn, over
      all pages, tour steps and control extremes, both themes). Text at reduced alpha: spin coating ("k = 80 … 100",
      "standard speeds …", 1.6–3.0), swing ("after the bake", "analytical envelope …", 2.1–2.6). Text on a fill:
      MOS capacitor (gold "E", "F" on the gate metal 2.2–2.4 and on the pale oxide 4.0), CVD (purple and gold on
      silicon, 2.7–4.1), etching ("undercut …" gold on silicon 3.0), oxidation (white on the film-colour swatch
      3.0), implant ("x", "j" on the dose colours 3.6–4.2), soft bake ("hotplate at 125 °C" on the hot plate, 3.5
      dark), dry etching (purple "plasma" on its glow, 3.9 dark), electromigration ("−", "+" on the metal, 2.5
      dark). The cure is per page: full alpha, `C.text` or the A/B step of the hue, or the label beside the fill.
    - **Curves told apart by colour only**: at least one plot on 13 pages draws two or more solid curves of
      different colours with no label on the curve (the key above the plot is matched by colour): pn junction,
      MOS capacitor, segregation, soft bake (4 plots), swing, oxidation, CVD, conformality (2), plating, dry
      etching, wet etching of metals, electromigration (2), four-point probe. Several pairs have almost the same
      lightness (gold and red 1.04:1), so they also merge in greyscale. There is no engine switch for it: the
      keys are drawn by each page. Cure per page: `dash` on the second curve, or `ax.labelCurve`.
    - **Cleanroom run:** development and etch run on a live clock (8 and 10 process seconds per second) that the
      reader stops with a button; it cannot be slowed or replaced by a typed time (WCAG 2.2.1 unless the timing is
      held to be essential to the game), and the button's text changes every frame while it has the focus. The
      border of the name field in the report (`#report input`) still uses the strong rule (2.5:1): switch it to
      `var(--control)`. A typed value marked wrong is no longer focusable (the field is disabled); the mark and
      the right value are in the field's label and in the report.
    - **Not tested:** a real screen reader (NVDA, VoiceOver, TalkBack), speech input, Windows high-contrast
      mode, Firefox and Safari. Everything above was measured in headless Chrome.
    - `PRODUCT.md` still names WCAG 2.1 AA as the target; the pass worked to 2.2 AA.

Dropped from the list of 2026-12-18 (old item 11), with the evidence:

| Finding | Evidence that it is fixed |
|---|---|
| Game: score ignores dead dies; design point scores 97; legend clipped | #49; rubric table in `widgets/processgame/index.html`; `tests/verify.js` |
| Game: hot soft bake costs nothing | #49, #56; `ANCHOR_T` rule in the model header |
| Game: 1 µm test lines "resolved" through a 20 µm gap; stuck film without a message; cross-linked resist stripped | #49; rules in the model header and in `widget.js` |
| pn junction: approximation drawn above V_bi; low-injection readout; barrier wording; 10⁻¹⁶⁶ cm⁻³; no breakdown warning | #48; "not defined", "≈ 0" and "= q(V_bi − V) at low injection" in `widgets/pnjunction/widget.js` |
| pn junction: "ten times wider" is 8.8× | no such statement is left in either widget (the tour now compares x_p with x_n, which is exactly a factor of ten) |
| Vacuum: two conductances in one plot; Q at the start of a step | #48 |
| Lithography: 200 nm contact lines "printed"; gap label; cone not labelled | #50; image judged at three depths, "schematic: cone angle θ not to scale" in the figure |
| Development: sloped segment; "too much dose" at a reversed image; step 7; column grid | #50; the miniature of 2026-12-23 shows the curve in two pieces (the column width was not looked up in the code) |
| Soft bake: oven run ends in the warm-up; arrow through a label; step 1 text | #50 |
| Spin coating: status line; no warning for the spread speed; speed ranges | #50 |
| Spin coating: formula overlay clipped above 10 µm | not reproduced: a screenshot at 25 µm (1280 px) shows the whole formula; the sliders now end at 12.25 µm |
| Lift-off: edge blur; "bare from γ ≥ 110°"; walls through the resist; arrows | #51; bisection in the model, "never bare" in the widget |
| Image reversal, negative: "resist thickness left" after lift; dose curve floor | #51 |
| Alignment: vernier range | #51; the figure says "valid within ±1.75 µm" |
| Stress: deposition above the melting point; unlabelled arrows | #51 |
| Etching: break-through time at W ≈ 700 µm; scallops wider than the trench | #51 |
| Dry etch: silent clamp; end point beyond the slider; Si recess width | #51 |
| Consistency: fused silica 0.49 against 0.54; n_i 9.65 against 9.7; the quantities not yet compared | #54 (every number with its unit compared by quantity; both values explained on the pages) |
| "Nobody has tried the new lessons by hand" (automated checks only) | #61, as far as a working session can; a person is still open item 1 |

## Shared models (a change here means auditing every page that loads it)

Built from the `<script>` tags of every `widgets/*/index.html` on 2026-12-23; the rows for `semiconductor` and `moscap`
were extended on 2026-12-24. In Node the same dependencies are
`require` calls in the model files.

| Model | Loaded by |
|---|---|
| `widgets/lithography/model.js` | lithography, development, imagereversal, negative, processgame |
| `widgets/development/model.js` (Dill, Mack, `sweep`) | development, swing (Dill A, B only), imagereversal, negative, processgame |
| `widgets/imagereversal/model.js` (`measure`) | imagereversal, negative |
| `widgets/oxidation/model.js` (Deal–Grove, n and k of Si, n of SiO₂, colour) | oxidation, dryetch, metaletch, interference, swing, processgame |
| `widgets/dryetch/model.js` (etch front) | dryetch, metaletch, processgame |
| `widgets/semiconductor/model.js` (n_i, ε_s, depletion approximation) | semiconductor, pnjunction, moscap, mosfet |
| `widgets/moscap/model.js` (V_T, C_ox, φ_F, body effect) | moscap, mosfet |
| `widgets/softbake/model.js`, `alignment`, `pvd`, `fourpoint` | their own page and processgame |
| `assets/mfw.js`, `assets/mfw.css` | every page: audit all of them after an engine change |

Every other model is loaded by its own page only. Two links that are not script tags: `tests/verify.js` compares
the strip limit of `hardbake` with the rule of the cleanroom run, and the game's soft-bake rule uses the kinetics
of `softbake`.

## How to work here (what took time to find out)

- **Serve and audit:** `python tools/serve.py` (launch config `site`, port 8765), then `node tools/audit.js <slug> …`.
  A full run for one page takes one to three minutes; run several pages in the background. The in-app preview pane
  stalls `requestAnimationFrame` when hidden, so the stability and flicker tests need the headless runner.
- **Several workers at once:** one git worktree and one branch per worker (`git worktree add <dir> -b <branch>`),
  and one server per worktree on its own port: `python tools/serve.py 8797`, then
  `MFW_BASE=http://localhost:8797 node tools/audit.js …` (`audit.js` and `shot.js` read `MFW_BASE`). A server on
  8765 serves the main checkout, not the worktree. Note the server's process id and stop only that process.
  Shared files (`assets/mfw.js`, `mfw.css`, `tests/verify.js`, `index.html`, this file) are where the merges
  conflict: let one worker own each, or merge one branch at a time.
- **Look at it:** `node tools/shot.js <slug> 1280 light <name> '{"param": value}'`, also at 375 px and in the dark
  theme. Audits passing with an ugly figure happened more than once (legends on top of curves, blocky fills).
- **Miniatures:** `assets/thumbs/README.md` has the recipe and the state of every miniature. Regenerate when a
  figure changes visibly or shows a number that changed. A full-page screenshot of the contents page shows empty
  frames for lazily loaded miniatures unless the script scrolls through the page first and waits for `img.decode()`.
- **Cache-bust last:** `python tools/cache-bust.py` after the final `.js`/`.css` edit, or the live site serves stale
  files. Delete `.playwright-mcp/` before committing.
- **Cache-bust and line endings (found 2026-12-23).** The script hashes the bytes of the file in the working
  folder. `.gitattributes` (`* text=auto eol=lf`) makes the repository and every fresh checkout LF, but in the main
  checkout on the Windows machine four working files still have CRLF (`git ls-files --eol` shows `i/lf w/crlf`):
  `widgets/lithography/model.js`, `widgets/segregation/model.js`, `tests/contact-sheet.js` and
  `.claude/launch.json`. The two model files have not changed since the first commit, so git never rewrote them.
  Their committed stamps (`?v=694ee77c66` and `?v=d08968bc69`) are the hashes of the CRLF bytes; a worktree or the
  GitHub runner sees LF bytes (`18128d6866`, `c75bd2cb82`). So in a worktree the script restamps six pages that
  nobody touched (development, imagereversal, lithography, negative, processgame, segregation), and on the main
  checkout it stamps them back. The site is not harmed (the stamp is only a cache key and still changes with the
  content), but the diffs are noise and can conflict. Until fixed: run the script on the main checkout after every
  merge, and in a worktree revert the restamp of those six pages unless you edited them. Fix, not done: let the
  script hash `read_bytes().replace(b'\r\n', b'\n')` so that the stamp no longer depends on the checkout, or
  rewrite the four working files once in the main checkout (delete them and `git checkout -- <files>`, with nothing
  uncommitted in them); then one run of the script and one commit of the six pages.
- **Editing by script:** patch files with Python and `assert s.count(old) == 1` before replacing. Use raw strings
  (`r'…'`) for anything with LaTeX: `\rho` in a normal string becomes a carriage return and the match fails. Write
  with `newline='\n'`. On this Windows machine `print` of text with arrows or Greek letters fails under the
  default code page: set `PYTHONIOENCODING=utf-8`.
- **Cleanroom run in tests:** open it with `#all` (all stations' controls visible). Finished state for a screenshot:
  hidden parameters `stage: 8, prog: 1, peek: 0`, then `window.MFW_GAME_UI.sync()`.
- **Animated pages in screenshots:** `window.MFW_SPIN_TP = <seconds>` (spin coating) and `window.MFW_PN_T = 1`
  (pn junction) freeze the time; set them before the page's scripts run (Playwright: `addInitScript`).
- **Pull requests as the record:** `gh pr list --state merged --limit 40 --json number,title,body` gives what each
  piece changed and how it was checked. Numbers in titles are the lesson numbers of that hour, not of today.
- **Sources:** PDFs fetched from the web can be read with `pypdf`; scanned PDFs and tables that are pictures can be
  read page by page as images. Many publisher pages refuse automated fetches; say so instead of quoting a search
  snippet. An independent fact-check after a lesson is built has found something every time (#56, #59, #62).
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
- **Tours:** a question must not show its answer in the figure or the readout before it is answered, must be asked
  in the state it is about (`from`), and "Your turn" must not undo the task before it. `tests/tour-check.js` does
  not catch these; #61 found them by playing.

## Known behaviour worth knowing before changing things

- Publishing: `.github/workflows/pages.yml` (Pages source "GitHub Actions" since 2026-12-11) runs `tests/verify.js`
  and serves only `index.html`, `assets/`, `widgets/` (without `assets/thumbs/README.md`). A failing check blocks
  the release. `.github/workflows/checks.yml` runs the same checks on every pull request with a read-only token.
  Live at https://learnmicrofab.eu/ since 2026-12-11 (DNS at WEDOS: four A, four AAAA records to GitHub, `www`
  CNAME to rgumelmicromachines.github.io, TXT `_github-pages-challenge-rgumelmicromachines` for the domain
  verification on the personal account – keep it). With the Actions source there is no CNAME file: the domain is
  set in Settings → Pages. Points and badges are stored per address, so progress from the github.io address did
  not carry over.
- KaTeX comes from jsDelivr, pinned to one version, with integrity hashes (`MFW.config.katexIntegrity`). A new
  KaTeX version needs new hashes, or the browser refuses the file and the equations are shown as plain text
  (`texToText`), as they are when the CDN cannot be reached. `tools/head.py` reads the address for the preconnect.
- Page switches: every page holds its first paint until the scripts at the end of `<body>` have run (`rel="expect"`
  on `#page-end`), `mfw.js` builds the navigation as soon as it runs (not at DOMContentLoaded), and Chrome/Edge/Safari
  crossfade for 0.14 s between pages (`@view-transition`). Without this a switch showed a bare page, raw LaTeX and
  a jump of the content. Firefox ignores both: there the content stays hidden until the navigation is built. Firefox
  may also paint an empty frame before the stylesheet arrives (random: when GitHub Pages' 10-minute cache has run
  out); an inline `<style>` in each page's head gives that frame the page's background instead of Firefox's own
  (black in a dark Firefox theme).
- Tours: the reveal of a question keeps the state the question was asked in (`stepState` merges `from` under `set`).
  A step that should reveal another state must set every parameter it needs.
- Phones: below 700 px the audits at 375 px test the zoomed figure (720 px strip). Only the figure strip is sticky
  on a narrow screen; the caption and the "Whole figure" / "Enlarge figure" row scroll away. The cleanroom run
  catches a finger on the figure at the alignment station (drag the cross) and scrolls the strip to the marks.
- The development front solver (`sweep`) falls back to the one-sided update where the two-sided one has no
  solution. Before 2026-11-28 it left such nodes unreached; the game's dose window moved slightly when that was fixed.
- In the game, scoring is relative to the target resistance, so a different resistivity changes the numbers shown
  but not how the game plays. The development-rate set depends on the soft bake (temperature and time) since #56.
- `tests/flicker.js` depends on what ran before it on the same page load. Always run overlap → tour → stability →
  flicker in that order (the audit tool does).
- The lesson count appears in `tests/verify.js` (progress section), `PRODUCT.md` and `DESIGN.md`, the check count in
  `PRODUCT.md` and at the top of this file; the contents page counts by itself.
- What the browser keeps (localStorage): `mfw-theme`, `mfw-speed`, `mfw-cards`, `mfw-fit`, `mfw-progress`,
  `mfw-motion` (`off` or `on`: looping figures stopped or running, whatever the system setting says).
- Engine, since the accessibility pass: `widget.panel` is the tabpanel (`.mfw-tabpanel`, `display: contents`) on
  pages with a tour and `.mfw-panel` itself on pages without (the cleanroom run); `widget.panelBox` is always
  `.mfw-panel`. Append controls to `widget.panel`, as before. `html` has `scroll-padding-top`, so `scrollIntoView`
  and links to an id already clear the sticky band: do not add a `scroll-margin-top` of the band's height on top.
