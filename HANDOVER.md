# Handover

State of the site and of the work, for whoever continues (person or model). The rules are in `CLAUDE.md`; the
structure and the engine API are in `README.md`; design decisions are in `DESIGN.md` and `PRODUCT.md`. This file is
the part that changes: read it first, and rewrite the dated sections when you finish a working day.

Last updated: 2026-12-23.

## Where things stand

- 31 lessons in 8 modules plus the cleanroom run (kept apart from the modules, right end of the course map), all live from `main`. 1484 physics checks in
  `tests/verify.js`, all passing. Every page passed the browser audits when it was last changed.
- Built or changed on 2026-11-28 (pull requests 10–29 and the one that adds this file):
  - lessons Development (now 3.5), Image reversal (3.6), Negative resist (3.7), Alignment & overlay (3.8), Lift-off (5.4);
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
- 2026-12-17/18, behaviour audit: every control of every page swept over its range, 150 random states per page,
  every tour step, seven reviewers judging the physics of what moves (`sweep.js` of that session, not in the repo).
  No model constant was wrong. Fixed: tour reveals now keep the state of the question (`stepState` merges `from`;
  seven questions on lift-off, image reversal and negative resist had revealed another state), `fmt.sig` rounds to
  the asked digits, implant profile under a thin resist mask (was deeper than in the window), stress-migration
  warning on the cold side, immortal lines drawn as such, SiO₂ drawn in the nitride colour, wafer bow drawn
  logarithmically, dry-etch figure anchored to the wafer, lithography verdict counts openings, vacuum tour
  questions (bake under vacuum), game: no sticking in proximity, lost pattern with film left is a short, selects
  locked while a clock runs. What was found and left is open item 11.
- 2026-12-23: new lesson **6.3 Wet etching of metals** (`widgets/metaletch`), which backs the etch station of the cleanroom
  run. It reuses the etch front of `widgets/dryetch/model.js` in its isotropic limit. Aluminium follows an Arrhenius
  law through the two data-sheet points of Transene's etchant Type A (0.53 eV, two points only; the page says so and
  draws the Type F points and Williams' 530 nm/min at 50 °C beside it, where the law gives 880). Cr, Au, Cu and Ti
  have one measured rate each (Williams et al. 2003, Tables V–VII, read as page images: the PDF's tables are
  pictures). The thickness variation ±u is a free parameter. Not checked against the lecture slides, so nothing was
  added to the discrepancy log.
- 2026-12-23: new lesson **5.5 Electroplating** (`widgets/plating`; Film stress is now 5.6). Faraday's law with the
  CODATA Faraday constant, IUPAC atomic weights and NIST bulk densities; current densities from the data sheets of
  three wafer-plating baths (NB Semiplate Cu 100, Ni 100, Au 100, PDFs on microchemicals.com). The current efficiency
  is a slider: the nickel sheet's rate table (entries without a unit, read as minutes) corresponds to 92–95 %, the
  gold sheet's replenishment rule to 102 %, the copper sheet gives none. Assumed, and said so on the page: bulk
  density of the deposit, the shape of the overgrowth (equal growth on the free surface, charge conserved), and a
  free parameter c for the extra current at an isolated feature (one measured example: US patent 6,896,784,
  Table 3). The engine got one new material role, `MAT.copper`. Not checked against the lecture slides, so nothing
  was added to the discrepancy log. Open: a textbook source for the current efficiency of acid copper and for the
  current distribution over a wafer (Schlesinger & Paunovic, *Modern Electroplating*, was not opened).
- 2026-12-23: new lesson **3.7 Hard bake, reflow & resist removal** (`widgets/hardbake`; Alignment & overlay is now 3.8).
  The quantitative part is geometry: a line or cylinder melts into a circular segment or spherical cap on the same
  footprint with the same volume (formulas as in Nussbaum et al., *Pure Appl. Opt.* 6 (1997) 617, opened from the
  University of Neuchâtel repository). Temperatures come from the MicroChemicals notes on hard bake and removal and
  from the AZ 1500 data sheet; they are ranges "from about …" without bake times, so the figure switches at the upper
  end of the softening range and at the lower ends of the other ranges (150 °C for strippers, as in the cleanroom
  run) and has no time axis. The degree of reflow φ is a free parameter with an interpolated shape. The game page
  links to the lesson. Not checked against the lecture slides, so nothing was added to the discrepancy log. Open:
  Popovic 1988 and Daly 1990 (the original reflow-lens papers) were not opened; no number for the volume lost in
  the melt beyond Nussbaum's height ratio of 1.3–1.7.
- 2026-12-23: new lesson **3.1 Substrate preparation & resist adhesion** (`widgets/adhesion`; every later lithography
  lesson moved up by one, Spin coating is 3.2). A water drop drawn to scale as a spherical cap, Young's equation and
  the work of adhesion of water (Bonn et al. 2009 and Kaplan et al. 2013, both read as PDFs; surface tension from
  Vargaftik 1983, read as page images from srd.nist.gov). **The contact angle is the slider**: no opened source gives
  it as a function of bake, priming time, waiting time or humidity. Measured angles are marked on the plot: bare
  silicon 38.9° and vapour-primed 77.2° (cleanroom report of UT Dallas, tables are images), 77.8° and 81.7° (DTU
  LabAdviser). Two target windows are shown and they disagree: 45–60° (MicroChemicals) and 65–80° (Dallas); the page
  says so. The surface chemistry is a schematic. The wet-etch panel has one free parameter k (etch speed along the
  resist/film interface over that through the film); nothing ties k to the angle. De Gennes' 1985 review could not be
  opened (paywall); the 2009 review by Bonn et al. takes its place. Not checked against the lecture slides, so
  nothing was added to the discrepancy log. Open: a paper with contact angles on a cleaned (piranha or RCA) oxide
  and after a dehydration bake alone; the three web sources for measured angles are cleanroom pages, not journals.
- 2026-12-23: new lesson **1.3 MOS capacitor: accumulation, depletion, inversion** (`widgets/moscap`; Vacuum is now
  1.4). It loads `widgets/semiconductor/model.js` (n_i, ε_s, E_g) and solves the ideal capacitor exactly: surface
  charge from the first integral of the Poisson–Boltzmann equation (Lindner, *Bell Syst. Tech. J.* 41 (1962) 803,
  eq. 1; scan on archive.org, equations read as page images because the OCR text is garbled), V_G = V_FB + ψ_s −
  Q_s/C_ox, low-frequency capacitance as the derivative, high-frequency capacitance by Lindner's eqs. 7–8. Dashed
  beside it: the depletion approximation, threshold and flat-band voltage, work functions and ε_ox from Hu 2010,
  ch. 5 (PDF on the author's page). The page keeps the site's silicon constants (E_g = 1.123 eV, n_i = 9.7 × 10⁹,
  ε_r = 11.7) where Hu calculates with 1.1 eV, 10¹⁰ and about 12, so his worked numbers come out within 0.03 V.
  Found on the way: Hu's Example 5–2 prints 9 × 10¹⁰ cm⁻² for 1.7 × 10⁻⁸ C/cm² divided by q, which is 1.1 × 10¹¹
  (the page says so). Lindner's high-frequency minimum lies about 5 % below C_ox in series with ε_s/W_max; the
  readout gives both. Not modelled and said so: interface traps, poly-gate depletion, quantum effects, deep
  depletion. Garrett & Brattain 1955 (origin of the charge function) and the exact high-frequency theory
  (Brews; Nicollian & Brews) were not opened. The work function of aluminium (4.1 V) comes from the text of Hu's
  problems 5.10 and 5.11, not from a table. Not checked against the lecture slides, so nothing was added to the
  discrepancy log.
- **Nobody has tried the five new lessons by hand.** They were checked by the automated audits and by screenshots
- 2026-12-23: new lesson **3.5 Standing waves & the swing curve** (`widgets/swing`; Image reversal, Negative resist
  and Alignment moved to 3.6–3.8). The four older lithography pages said "no reflection, no standing waves"; they
  now link to it. Exact field in the stack air / top coating / resist / oxide or bottom coating / Si or Al at normal
  incidence (amplitudes from the continuity of E and H, checked against the Airy formula of the interference lesson
  and against energy conservation). Resist: n and κ of unbleached AZ 1500 at 365, 405 and 435 nm from the table in
  the MicroChemicals note on optical parameters (the table is a picture: read it as a page image). Silicon at
  365 nm is Aspnes & Studna's point at 364.7 nm, because the Green table of the oxidation model starts at 400 nm;
  aluminium is Rakić 1995 (both read in the refractiveindex.info data files). Checks against Mack's columns on
  lithoguru.com: |ρ| = 0.63∠169° on silicon and 0.93∠138° on aluminium, minimum of the example bottom coating
  (1.8 − 0.2i) at 170 nm. Swing ratio 4√(R₁R₂)·e^(−αD) from Mack's 1999 column, which quotes Brunner 1991 (not
  opened). Free parameter: the diffusion length σ of the post-exposure bake. Assumed: no bleaching (the α slider
  stands for it), g- and h-line 30 % each beside the 40 % of the i-line, an ideal top coating. Not computed: dose to
  clear and line width (the page plots absorbed energy). Not checked against the lecture slides, so nothing was
  added to the discrepancy log. Found on the way: the Development page quotes "silicon reflects roughly 30 %"
  from the MicroChemicals exposure note; the optical constants give 59 % in air and 40 % under resist at 365 nm
  (the new page says so; the Development page was left as it is).
- 2026-12-23: new lesson **2.1 Silicon crystal: planes, directions & wafer flats** (`widgets/crystal`; Dopant
  segregation is now 2.2). Pure geometry of the diamond-cubic cell with one constant, the CODATA 2022 lattice
  parameter (NIST page read; the NIST value of d(220) is a check). The model counts atoms and cut bonds per area for
  any (hkl), gives the reflection rule from the structure factor, the traces of the {111} planes on (100), (110) and
  (111) wafers and the groove they bound. Flats: the arrangement is Fig. 16 of the MicroChemicals wafer note (a
  picture, read as a page image); lengths are from a supplier's drawing (TopLine) and one EPFL wafer specification,
  because SEMI M1 is paywalled. Only 76.2, 100 and 150 mm are offered: for 50.8 and 125 mm the TopLine drawing and a
  dealer's page (universitywafer.com) disagree. Assumed and said so on the page: the {110} flat of the (111) wafer,
  the position of the notch, no flats on the (110) wafer. Cleavage on {111}: Hoshi et al., arXiv:cond-mat/0409142.
  Oxidation factor 1.68: a TU Wien thesis that quotes Plummer (Plummer itself not opened). Not from an opened source,
  therefore not on the page: Seidel's back-bond argument for the slow {111} etch. The engine got one line: page texts
  keep `<span class="ob">` (a barred digit of a Miller index; `.ob` in `mfw.css`); on the canvas the bar is drawn by
  the lesson's own helper, because the figure font has no combining marks. The etching page links to the lesson.
  Found on the way: the etching page uses a KOH (100):(111) ratio of 40 (after Seidel), below the 60–290 plotted in
  the MicroChemicals etching note (Fig. 121); both pages name their source. Not checked against the lecture slides,
  so nothing was added to the discrepancy log.
- **Nobody has tried the new lessons by hand.** They were checked by the automated audits and by screenshots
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
3. Lessons not yet built from the application notes: post-exposure bake as its own page (partly covered by 3.5 and 3.6). Resist removal is part of 3.7 since 2026-12-23.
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

11. Behaviour audit of 2026-12-17/18, found and NOT yet fixed (reports of the seven reviewers are in the session
    log; file:line as of that day):
    - **Cleanroom run, scoring and rules (owner's call):** the resistance score ignores dead dies (20 of 69 passing
      still earns 75 points; weight by yield?); a soft bake at 140 °C for 60 s destroys 18 % of the PAC and costs
      nothing (rate parameters fixed to the 70 °C set); 1 µm test lines read "resolved" through a 20 µm gap (Talbot
      image; limit by `LI.proximityLimit`); a stuck film vanishes at exposure without a message; cross-linked resist
      can still be stripped for rework; the work order's own design point scores 97, not 100; legend text clipped
      at two-digit counts ("no contact at the pads: 69").
    - **pn junction / carriers:** for V ≥ V_bi the depletion approximation is clamped to 10⁻⁴ V and still drawn
      (W = 3.77 nm, field axis scaled to it, exact curve off the plot); readout n_p, p_n use the low-injection formula
      while the curves use the exact one; "barrier height q(V_bi − V)" wrong at high injection; reverse bias prints
      n_p = 10⁻¹⁶⁶ cm⁻³; no breakdown warning on the pn page; V_B uses the lighter doping also for symmetric
      junctions (a two-sided junction holds more: needs a source); step 3 "ten times wider" is 8.8×.
    - **Vacuum:** the solid curve uses Knudsen's C(p), the dashed "volume only" curve the molecular S_eff, so the
      solid one runs below it early on; Q is taken at the start of each log step (+3.5 %).
    - **Lithography:** "printed" in contact for 200 nm lines at the i-line (single-plane image; the polarity
      alternates through the resist depth); gap label over "glass + Cr" for gaps of 0.5–7 µm; projection cone not to
      scale and not labelled schematic.
    - **Development:** the line-width curve joins "not opened" and the first width with a sloped segment (33 dose
      samples; the dot leaves the curve by up to 0.6 µm); "line washed away: too much dose" is shown when the image
      is reversed at a gap; step 7 credits the contrast drop to the rate ratio although the 60 s limit does most of
      it; fixed 41-column grid makes the bias grow with the mask width.
    - **Soft bake:** in oven mode "Run bake" ends inside the warm-up; hot-air arrow through the label "air at …";
      step 1 text says 27.6 wt% while the state (5 s) shows 23.7.
    - **Spin coating:** status line cut by the nozzle at four-digit speeds; no warning when the spread speed exceeds
      the coating speed; formula overlay clipped above 10 µm; "usual 3000–6000 rpm" and EBR at 1000 rpm against the
      cited note's 2000–4000 rpm and 500 rpm.
    - **Image reversal / negative / lift-off / alignment:** lift-off edge blur is a grid artefact (exact
      2h·tan(asin(0.8 sin ψ))); "bare from γ ≥ 110°"; walls drawn through the opposite resist when the opening
      closes; spread arrows capped at 75°; "resist thickness left" after the line has lifted; negative dose curve
      floor at 0.1; vernier unambiguous only within ±2 µm (say so on the page).
    - **Stress:** metals can be "deposited" far above their melting point (needs sourced limits); unlabelled stress
      arrows. **Etching:** break-through time wrong for W ≈ 700 µm at ≥ 85 °C (V-groove closes just below the wafer
      thickness); scallops wider than a 5 µm DRIE trench. **Dry etch:** lateral-rate slider above R_v is clamped
      silently; end point can lie beyond the 40 min slider; Si recess drawn as wide as the film opening.
    - **Electromigration / interference:** warm oxide and nitride colours come out pinker or greyer than the chart
      names (white point?); lifetimes of 10¹⁶ years are only annotated.
    - **Consistency:** fused-silica expansion 0.49 (stress) against 0.54 × 10⁻⁶ /K (alignment); n_i(300 K) printed as
      9.65 and 9.7 × 10⁹; not compared yet: ε_Si, E_g, moduli, SiO₂ etch rates, aluminium properties, symbols.
12. Security review of 2026-12-17 (defensive, code and settings): `main` has no protection or ruleset (both write
    accounts can push to the live site); no SPF/DMARC records on the domain; GitHub Pages cannot send HSTS or CSP
    headers (option: self-host KaTeX and add a CSP meta tag); Actions allowed "all" (only GitHub-owned are used).

## Shared models (a change here means auditing every page that loads it)

| Model | Loaded by |
|---|---|
| `widgets/lithography/model.js` | lithography, development, imagereversal, negative, processgame |
| `widgets/development/model.js` (Dill, Mack, `sweep`) | development, swing (Dill A, B only), imagereversal, negative, processgame |
| `widgets/imagereversal/model.js` (`measure`) | imagereversal, negative |
| `widgets/oxidation/model.js` | oxidation, dryetch, interference, swing, processgame |
| `widgets/semiconductor/model.js` (n_i, ε_s, E_g, depletion approximation) | semiconductor, pnjunction, moscap |
| softbake, alignment, pvd, dryetch, fourpoint | their own page and processgame |
| `widgets/processgame/model.js` (`T_STRIP`) | processgame; `tests/verify.js` compares it with the removal limit of `hardbake` |
| `widgets/dryetch/model.js` (etch front) | dryetch, metaletch, processgame |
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
