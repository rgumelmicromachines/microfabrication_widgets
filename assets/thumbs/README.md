# Contents-page miniatures

Each `<slug>-light.jpg` / `<slug>-dark.jpg` is a screenshot of that lesson's own figure (`.mfw-stage`), taken in a
1940 × 1180 browser window (the figure is then about 990 px wide), cropped by the 1 px plate border and scaled to
800 × 450 px (JPEG, quality 88). Nothing is drawn by hand. The state is a step of the lesson's tour, the one that
shows most of the figure; for the cleanroom run it is the tested wafer.

Regenerate after a figure changes visibly or shows a number that changed, with the site served locally:

    node tools/shot.js <slug> 1940 light thumb-light '{"param": value}'
    node tools/shot.js <slug> 1940 dark  thumb-dark  '{"param": value}'
    python tools/thumbs.py <slug>
    python tools/head.py

## Two sizes

Every miniature exists twice: `<slug>-light.jpg` (800 px wide) and `<slug>-light-400.jpg` (400 px wide, the same
picture scaled down with the same JPEG quality; about a third of the bytes), and the same for `-dark`. The contents
page offers both to the browser (`srcset` and `sizes` on each `<img>`, written by `tools/head.py`); the browser takes
the small file where the tile needs no more than 400 device pixels – every tile on an ordinary desktop screen and
the list on a phone – and the large one on a 2× desktop screen. The 800 px file stays the `src`, the picture of
link previews (`og:image`) and the master: the small copy is always made from it.

- `python tools/thumbs.py <slug>` writes both sizes.
- After a miniature was cut or padded by hand (see below): `python tools/thumbs.py --small <slug>` writes its small
  copies; without a slug, those of every miniature.
- Then `python tools/head.py` (a new file needs its `srcset`; a tile without a small copy keeps loading the large one
  and the script says so).
- `sizes` states how wide a tile is at each window width. It repeats the layout of the contents page
  (`TILE_SIZES` in `tools/head.py`, with the reasoning); after a change to that layout run
  `node tools/tile-sizes.js`, which measures stated against real width.

The light and the dark picture are two `<img>` elements, one of them hidden by the style sheet. Both are
`loading="lazy"`, and a hidden lazy image is not fetched, so a visitor loads one theme only; switching the theme
fetches the other set in the size that fits.

Measured on 2026-12-24 (Chrome, nothing scrolled): a 1280 px desktop window fetched 18 miniatures, 1085 kB before
and 347 kB with the small set; a 390 px phone with three device pixels per px on a slow connection 26 miniatures,
1569 kB before and 503 kB after (a 2× desktop screen keeps the large files: 926 kB).

## Making one by hand

`tools/shot.js` sets parameters in Explore. To take a tour step instead, and to freeze an animated page, a copy of
the script needs three changes (this is how the set of 2026-12-23 was made; the copy is not in the repository):

- before `page.goto`: `await page.addInitScript(() => { window.MFW_SPIN_TP = 6; window.MFW_PN_T = 1; });`
  (spin coating frozen at t = 6 s, the carriers of the pn junction frozen);
- instead of `.set(...)`: `[...MFW.instances][0].goStep(i, { instant: true })` with the step index `i` (from 0);
- for the cleanroom run: `.set({...})` with the state below, then `window.MFW_GAME_UI.sync()`.

## States of the current miniatures

Step numbers are indices into `steps` in the page's `widget.js`, counted from 0. "Made" is the day the pair was last
written; "older" means the pair is older than 2026-12-23 and still matches the page. All 43 pairs were compared with
their live figure in the state listed here on 2026-12-24, after the figure changes of 2026-12-23 and 24 (a fresh
screenshot, processed as above, against the stored file, pixel by pixel): 30 pairs were written again; 13 came out
the same and were left (`moscap`, `cleanroom`, `crystal`, `hardbake`, `alignment`, `ebeam`, `epitaxy`, `mosfet`,
`sputtering`, `plating`, `dryetch`, `ellipsometry`, `profilometer`).

Five figures move on their own: the carriers of `contact`, the plasma of `dryetch`, the electrons of
`electromigration`, the solvent of `softbake` and the vacancies of `stressmigration`. Two screenshots of the same
state differ there and nowhere else, so a comparison of these pairs shows a small difference in that part only.

| Slug | State | Made |
|---|---|---|
| semiconductor | step 1 | 2026-12-24 |
| pnjunction | step 0 (N_A = 10¹⁷, N_D = 10¹⁶ cm⁻³, V = 0), carriers frozen; see below | 2026-12-24 |
| contact | Explore, `{"N":1e20}` (aluminium on n-type silicon, the end of tour step 4, counted from 0); 800 × 600, kept whole like `conformality` | 2026-12-24 |
| moscap | step 4 (V_G = 2 V, inversion); see below | 2026-12-24 |
| vacuum | step 4 | 2026-12-24 |
| cleanroom | Explore, the page's default state (ISO 6, ≥ 0.5 µm, open for 1 h, 10 mm dies, wafer no. 1; not a tour step) | 2026-12-24 |
| crystal | step 2 ((1 1 1) plane, p-type (100) wafer) | 2026-12-24 |
| segregation | step 5 | 2026-12-24 |
| adhesion | Explore, `{"theta":77,"k":3}` (not a tour step) | 2026-12-24 |
| spincoating | step 7, frozen at t = 6 s | 2026-12-24 |
| softbake | step 5 | 2026-12-24 |
| lithography | step 3 | 2026-12-24 |
| development | step 4 | 2026-12-24 |
| swing | step 2 | 2026-12-24 |
| imagereversal | step 3 | 2026-12-24 |
| negative | step 4 | 2026-12-24 |
| hardbake | Explore, `{"resist":"az1500","T":130,"shape":"line","w":20,"h":5,"phi":1}` (reflowed line, not a tour step) | 2026-12-24 |
| alignment | step 3 | 2026-12-24 |
| ebeam | Explore, the page's default state (100 kV on silicon, 100 nm lines, 2 D₀; not a tour step) | 2026-12-24 |
| diffusion | step 3 | 2026-12-24 |
| implant | step 4 | 2026-12-24 |
| thermalbudget | Explore, `{"T2":1100,"t2":60}` (the page's default with a hotter, longer second step; not a tour step) | 2026-12-24 |
| oxidation | step 6 | 2026-12-24 |
| epitaxy | Explore, `{"x":0.3,"h":100,"anneal":true}` (not a tour step); see below | 2026-12-24 |
| cvd | step 4 | 2026-12-24 |
| conformality | Explore, `{"proc":"ald","AR":300,"E":5,"cycles":500}` (not a tour step); 800 × 600, see below | 2026-12-24 |
| mosfet | Explore, `{"VGS":3,"VDS":4}` (the end of tour step 4, counted from 0); 800 × 600, kept whole like `conformality` | 2026-12-24 |
| pvd | step 2 | 2026-12-24 |
| sputtering | Explore, `{"ion":"Ar","target":"Cu","E":2000,"theta":60}` (not a tour step); 800 × 600, kept whole like `conformality` | 2026-12-24 |
| liftoff | step 3 | 2026-12-24 |
| plating | Explore, `{"metal":"cu","j":20,"t":20,"eta":100,"hr":5,"w":10,"c":30}` (isolated feature with +30 % current, overgrown; not a tour step) | 2026-12-24 |
| stress | step 5 | 2026-12-24 |
| etching | step 1 | 2026-12-24 |
| dryetch | step 5 | 2026-12-24 |
| metaletch | Explore, `{"sys":"al","T":25,"t":190,"h":500,"W":5,"u":10}` (the page's default, as tour step 7 shows it) | 2026-12-24 |
| electromigration | step 3 | 2026-12-24 |
| stressmigration | step 4 | 2026-12-24 |
| fourpoint | step 6 | 2026-12-24 |
| interference | step 6 | 2026-12-24 |
| ellipsometry | Explore, the page's default state (not a tour step) | older |
| profilometer | Explore, `{"kind":"trench","w":20,"h":2,"wall":"v","tip":"d12","pos":0.16}` (tour step 2 after its answer, stylus at x = 3.2 µm) | 2026-12-24 |
| xrd | Explore, `{"sample":"sige","tt":68.09}` (the end of tour step 5, counted from 0: detector on the line of the Si₀.₈Ge₀.₂ layer); 800 × 600, kept whole like `conformality` | 2026-12-24 |
| processgame | finished run, see below | 2026-12-24 |

`epitaxy` has a 4:3 figure: the whole figure is scaled to 450 px high (600 px wide) and centred on an 800 × 450 image in
the figure's background colour (done by hand with Pillow, as for `pnjunction`).

`pnjunction` has a 4:3 figure: its miniature is cut below the field plot (scene y = −2.26, that is 71.2 % of the
figure's height), scaled to 800 px wide and padded to 800 × 450 with the figure's background colour.
`tools/thumbs.py` does not do this; cut and pad by hand (Pillow: `crop`, `resize`, paste on a new 800 × 450 image),
then make the small copies with `python tools/thumbs.py --small pnjunction`.
The cut figure sits at the top, the padding below it.

`moscap` has a 4:3 figure as well: its miniature is the upper half, band diagram and C–V plot, cut above the
heading "charge per area" (55.1 % of the figure's height), scaled to 800 px wide (330 px high) and centred on
800 × 450 in the figure's background colour.

`conformality` also has a 4:3 figure and is kept whole: `tools/thumbs.py` writes it as 800 × 600, and the contents
page fits it into the tile.

The cleanroom run needs its finished state: the hidden parameters `stage: 8, prog: 1, peek: 0` together with a good
run (the `good` object in the cleanroom-run section of `tests/verify.js`) and `ox`, `oy`, `oth` at 0, then
`window.MFW_GAME_UI.sync()` in the page before the screenshot.

A screenshot can come out 557 or 558 px high (rounding of the figure's height), that of a 4:3 figure 743 or 744 px;
the miniature is 800 × 450 (800 × 600) either way. `tools/thumbs.py` rounds the height and writes 800 × 449 or
800 × 599 from the lower screenshot (`vacuum`, `ebeam`, `implant`, `thermalbudget` and `profilometer` give 557 px,
`contact` and `xrd` 743 px): look at the size it prints, and when it is one short, scale the cropped screenshot to
the exact size with Pillow instead, then `python tools/thumbs.py --small <slug>` and `python tools/head.py`
(which writes the real size of each file into `index.html`).
