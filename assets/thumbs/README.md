# Contents-page miniatures

Each `<slug>-light.jpg` / `<slug>-dark.jpg` is a screenshot of that lesson's own figure (`.mfw-stage`) in the
tour (the step that shows most of the figure; for the cleanroom run the tested wafer), taken in a 1940 × 1180 browser window (spin coating frozen at t = 6 s with `MFW_SPIN_TP`),
cropped by the 1 px plate border and scaled to 800 px wide (JPEG, quality 88). Nothing is drawn by hand.
`pnjunction` has a 4:3 figure: its miniature is cut below the field plot (scene y = −2.26), scaled to 800 px wide
and padded to 800 × 450 with the figure's background colour (state N_A = 10¹⁷, N_D = 10¹⁶ cm⁻³, V = 0).
`moscap` (4:3 as well) is cut above the charge panel (scene y = −0.45) and padded in the same way (default device,
V_G = 2 V).

Regenerate after a figure changes visibly, with the site served locally:

    node tools/shot.js <slug> 1940 light thumb-light '{"param": value}'
    node tools/shot.js <slug> 1940 dark  thumb-dark  '{"param": value}'
    python tools/thumbs.py <slug>

The cleanroom run needs its finished state: set the hidden parameters `stage: 8, prog: 1, peek: 0` together with a
good run (see the `good` object in the process-game section of `tests/verify.js`, with `ox`, `oy`, `oth` at 0) and call
`window.MFW_GAME_UI.sync()` in the page before the screenshot.
