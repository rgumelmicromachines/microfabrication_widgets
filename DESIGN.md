---
name: Microfabrication Interactive
description: Interactive process-physics lessons laid out like a page of a component datasheet.
colors:
  ground: "#ffffff"
  surface: "#ffffff"
  surface-2: "#f3f5f7"
  hairline: "#d3d9df"
  rule-strong: "#9aa4ae"
  control-line: "#7f8a97"
  ink: "#14181d"
  ink-2: "#343c45"
  muted: "#5a646f"
  oxide-blue: "#1d3f73"
  oxide-blue-soft: "rgba(29, 63, 115, 0.08)"
  link: "#1d4a8c"
  focus: "#2452b8"
  danger: "#b3261e"
  danger-soft: "rgba(179, 38, 30, 0.07)"
  ok: "#337720"
  ok-soft: "rgba(51, 119, 32, 0.10)"
  band-hover: "rgba(255, 255, 255, 0.10)"
  band-gold: "#f7d96f"
  band: "#1d3f73"
  band-text: "#ffffff"
  band-muted: "#c5d2e6"
  band-line: "rgba(255, 255, 255, 0.44)"
  selection: "rgba(36, 82, 184, 0.18)"
  ground-dark: "#0d1116"
  surface-dark: "#12171e"
  surface-2-dark: "#19202a"
  hairline-dark: "#29313c"
  rule-strong-dark: "#4a5562"
  control-line-dark: "#66727f"
  ink-dark: "#e6e9ed"
  ink-2-dark: "#bcc4cd"
  muted-dark: "#8e98a4"
  oxide-blue-dark: "#a8c3ee"
  oxide-blue-soft-dark: "rgba(168, 195, 238, 0.10)"
  link-dark: "#a8c3ee"
  focus-dark: "#8fb2f0"
  danger-dark: "#ff8a80"
  danger-soft-dark: "rgba(255, 138, 128, 0.10)"
  ok-dark: "#83c167"
  ok-soft-dark: "rgba(131, 193, 103, 0.13)"
  band-hover-dark: "rgba(255, 255, 255, 0.08)"
  stage-dark: "#0b0e12"
  band-dark: "#142a4d"
  band-text-dark: "#eef2f7"
  band-muted-dark: "#aebcd2"
  band-line-dark: "rgba(255, 255, 255, 0.38)"
  selection-dark: "rgba(143, 178, 240, 0.28)"
typography:
  headline:
    fontFamily: "Archivo, Segoe UI, system-ui, -apple-system, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(26px, 2.5vw, 36px)"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.012em"
    fontVariation: "'wdth' 92"
  title:
    fontFamily: "Archivo, Segoe UI, system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 700
    lineHeight: 1.25
    fontVariation: "'wdth' 92"
  title-module:
    fontFamily: "Archivo, Segoe UI, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.2
    fontVariation: "'wdth' 88"
  lede:
    fontFamily: "Archivo, Segoe UI, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: "Archivo, Segoe UI, system-ui, -apple-system, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.55
    fontFeature: "'tnum'"
  body-ui:
    fontFamily: "Archivo, Segoe UI, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.4
    fontFeature: "'tnum'"
  label-condensed:
    fontFamily: "Archivo, Segoe UI, system-ui, sans-serif"
    fontSize: "13.5px"
    fontWeight: 650
    lineHeight: 1.25
    fontFeature: "'tnum'"
    fontVariation: "'wdth' 82"
  figure-number:
    fontFamily: "Archivo, Segoe UI, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1.45
    fontVariation: "'wdth' 85"
rounded:
  none: "0px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "28px"
  2xl: "48px"
  page-x: "clamp(16px, 3vw, 40px)"
components:
  button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "6px 12px"
  button-play:
    backgroundColor: "{colors.oxide-blue}"
    textColor: "{colors.ground}"
    rounded: "{rounded.none}"
    padding: "6px 12px"
    width: "96px"
  tab:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    typography: "{typography.body-ui}"
    padding: "8px 4px 7px"
  tab-selected:
    textColor: "{colors.ink}"
  header-band:
    backgroundColor: "{colors.band}"
    textColor: "{colors.band-text}"
    height: "48px"
  lesson-number:
    backgroundColor: "{colors.oxide-blue-soft}"
    textColor: "{colors.oxide-blue}"
    typography: "{typography.label-condensed}"
    rounded: "{rounded.none}"
    height: "24px"
    width: "40px"
  figure-plate:
    backgroundColor: "{colors.ground}"
    rounded: "{rounded.none}"
  characteristics-table:
    textColor: "{colors.ink-2}"
    typography: "{typography.body-ui}"
  slider-value:
    textColor: "{colors.oxide-blue}"
    width: "7.5em"
---

# Design System: Microfabrication Interactive

## Overview

**Creative North Star: "The Component Datasheet"**

Each lesson reads like a page of a component datasheet: a numbered figure plate, its characteristics table and the controls that drive it. The system is flat, square and ruled. Structure comes from hairlines and two-pixel ink rules, not from boxes, cards or shadows. One deep oxide blue carries the shell band, links, focus and selected values. Each module has one further hue, taken from the figure palette, that marks where a lesson belongs (see Module colours); every other hue on the page belongs to the figure's materials. The figure is the product and the page stays out of its way.

Density is that of a reference document: 17px body text, tabular figures everywhere numbers appear, condensed Archivo for numbers, labels and table heads. Navigation and controls stay ordinary web controls (buttons, tabs, a select, range sliders) dressed in the datasheet's type, rules and palette. Light theme is the default; a dark theme maps the same roles onto a blue-black ground.

Layout never moves while the reader works: caption lines, explanation boxes, step titles, value readouts and the characteristics table all reserve their height, so dragging a slider changes numbers, never positions.

**Key Characteristics:**
- Cool white ground, near-black ink, hairline rules, square corners everywhere.
- One accent (oxide blue) for band, links, focus, selection and live values.
- Archivo variable: normal width for prose, 82-92 % width for headings, numbers and labels.
- Numbered everything: module.page lesson numbers (4.2), "Fig. 4.2" captions, "Module 4" headings, "Step 3 / 7".
- Flat: no shadows, no pills, no gradients on the page chrome.

## Colors

A monochrome ink-on-white document with a single oxide-blue accent; the figure palettes supply all other colour.

### Primary
- **Oxide Blue** (oxide-blue; oxide-blue-dark in dark): the header band, the Play button, the selected tab underline, figure numbers, lesson and module numbers, slider values, highlighted readout values, emphasised terms in the explanation, the tour hold bar and range-slider accent.
- **Oxide Blue Wash** (oxide-blue-soft): background of the lesson-number tag, the current lesson in the menu and the current step in "All steps".
- **Link Blue** (link): body links, "All steps" and "Sources" summaries, pager titles.
- **Focus Blue** (focus): the 2px focus outline (offset 2px) on every control; inside the band the outline switches to band text.

### Neutral
- **Ground / Surface** (ground, surface): page and control background; identical in light, separated in dark.
- **Bench Grey** (surface-2): hover fill on menu rows and step rows, `kbd` background.
- **Hairline** (hairline): row dividers, section rules, the pager frame, the "Enlarge figure" border.
- **Strong Rule** (rule-strong): the figure-plate border, module separators, the footer rule, thumbnail borders.
- **Control Line** (control-line, `--control`): the 1px border of every control in the page (buttons, selects, fields, the skip link). At least 3:1 against ground, surface and bench grey in both themes (WCAG 1.4.11); the strong rule is too light for that (2.5:1).
- **Ink** (ink): headings, body text, the 2px top rule of article sections, characteristics table and contents heading.
- **Ink 2** (ink-2): paragraph text inside sections, the lede, parameter labels.
- **Muted** (muted): step counter, chip numbers, speed label, lock hints, notes, footer.
- **Danger** (danger): warning values in the characteristics table, and the verdict of a wrong answer (text of the verdict line, border and drawn cross of the chosen option on Danger Wash, danger-soft).

### State
- **Ok** (ok; the green of module 6 in the figure palette and of "good" in the cleanroom run): the verdict of a right answer and of a solved task (verdict line, "Done" status, border and drawn check of the right option on Ok Wash, ok-soft). Ok and Danger are never the only sign: a drawn mark and the words go with them, and the option says its state in its accessible name. They are used for verdicts and warnings only, never as decoration.

### Band
- **Band / Band Text / Band Muted / Band Line**: the sticky 48px header. Band Line is the 1px border of band controls (at least 3:1 on the band) and the fill of the lesson number inside the lesson button. **Band Hover** is the wash a band control takes under the pointer and while its menu is open; **Band Gold** is the fill of the points bar in the chip and its flash when points arrive.

### Figure palettes (canvas, defined in assets/mfw.js)
The canvas does not read CSS. It draws through palette roles `C.*` (LIGHT and DARK: bg, text, white = strongest foreground, muted, axis, grid, and blue/teal/green/yellow/gold/red/maroon/purple/grey families with A-E steps) and material roles `MFW.MAT.*` (si, sio2, si3n4, poly, metal, gold, copper, resist, chrome, ndoped, pdoped, glass, each with fill, stroke and label). The light palette is tuned so every line colour holds at least 3:1 against the white stage; the dark palette uses the same roles on the blue-black stage. `text`, `muted` and the base step of each of the eight hue families hold 4.5:1 on the stage in both themes and may carry text; the D and E steps, `grey`, `axis` and `grid` may not (see Accessibility). Materials keep the same identity on every page: Si grey, SiO₂ blue, resist violet, n blue, p red.

### Named Rules
**The Roles-Only Rule.** No literal colour anywhere in page CSS or figure code: CSS uses the custom properties, canvases use `C.*` and `MFW.MAT.*`. A literal colour breaks the other theme.

**The One Accent Rule.** Oxide blue is the only chrome hue. Any other hue on screen belongs to a material or a plotted quantity in the figure.

## Typography

**Display Font:** none (headings use the text family)
**Body Font:** Archivo variable, self-hosted (weight 100-900, width 62-125 %, OFL), with Segoe UI, system-ui, Roboto, Helvetica Neue, Arial
**Label/Mono Font:** Archivo condensed (82-88 % width) for labels; `ui-monospace, Cascadia Mono, Consolas` only for `code` and `kbd`

**Character:** One grotesque used at two widths: normal width for reading, narrowed width for anything that is a number, a label or a heading, like the condensed heads of a datasheet. Tabular figures are on for the whole body.

### Hierarchy
- **Headline** (700, clamp(26px, 2.5vw, 36px), 1.15, width 92 %, -0.012em): the page H1, on lessons and on the overview. Balanced wrapping.
- **Title** (700, 21px, 1.25, width 92 %): section heads in the article below the figure. Contents heading 22px width 90 %; module titles 20px width 88 %; lesson tiles 18.5px width 92 %.
- **Lede** (400, 18px, 1.5; 16.5px on phones): one paragraph under the H1, max 72ch.
- **Body** (400, 17px, 1.55; 16px at 640px and below): paragraphs max 75ch, pretty wrapping. The explanation beside the figure is 16.5px.
- **UI text** (15-15.5px): controls, tables, parameter labels, references, footer. Captions 16px (15px on phones).
- **Label** (650, 13.5-15px, width 80-85 %): lesson and module numbers, step counter, step-list numbers, table heads, lock badges. Sentence case, never uppercase.
- **Figure number** (700, width 85 %, oxide blue): "Fig. 4.2" opening each caption.

### Named Rules
**The Narrow Numbers Rule.** Numbers that index or measure (4.2, Step 3 / 7, Module 4, slider values) are set condensed and semibold, with tabular figures, so columns align and nothing shifts as values change.

**The Sentence Case Rule.** Labels are sentence case. No uppercase tracked kickers or eyebrows above headings.

## Layout

- **Page:** content at most 1600px wide, centred. One gutter, `--page-x` = max(clamp(16px, 3vw, 40px), 50% - 800px), is the horizontal padding of the header band, the course map and the page, so the three keep one left edge at every width. 22px top, 56px bottom. Page head max 80ch.
- **Lesson, 1180px and wider:** two columns, figure left (fluid) and panel right (clamp(350px, 30vw, 600px); a panel 500px or wider sets the sliders in two columns), gap 18px 28px. The left column holds the figure plate and, under it, the characteristics table (a datasheet plate with its table); the right column holds the tour or the sliders. The left column is pinned 66px from the top while the panel scrolls when it fits the viewport; when it does not, the plate and its caption alone are pinned and the table scrolls away under them (`Widget._pin`), so the figure stays whole while a slider far down the panel is used. Its width is capped by viewport height, (100svh - 170px) x aspect, so the whole plate fits on a 1280x720 projector.
- **Lesson, below 1180px with at least 560px of height:** one column; the figure plate sticks under the band (top 48px) at 42svh height with a hairline under it, and the panel scrolls beneath it. Only the plate sticks (with the stage-bar buttons a figure puts under it on a phone); the caption and the "Whole figure" / "Enlarge figure" row scroll away with the page. For this `.mfw-figcol` and `.mfw-stagewrap` are `display: contents` at these widths and `.mfw-stagescroll` is the sticky box.
- **Article below the figure:** auto-fit columns of at least 460px, column gap 48px; sections are separated by their 2px ink top rule, not by boxes. A section can span the full width.
<<<<<<< HEAD
- **Pager:** two halves between hairlines, the right half divided by a vertical hairline; stacks to one column at 640px.
- **Overview:** a factual H1 and one sentence (no hero), then "Contents" with a count of lessons and modules ("42 lessons in 8 modules, and one game" on 2026-12-24; the game is not counted as a module) over a 2px ink rule, then one row per module: module heading in a 150-220px left column, a grid of lesson tiles (auto-fill, min 280px, gap 22px 26px) on the right; the heading goes above the grid at 880px and below (beside it there was room for one column of tiles only). At 560px and below the tiles become a list: miniature at the left (38 % of the width), number, title and two clamped lines of text beside it, rows divided by hairlines.
=======
- **Pager:** two halves between strong rules (2 : 3, "next" the wider), divided by a vertical rule; each at least 72px high with a drawn arrow in the module colour at its outer edge, on the page gutter. "Next" carries the larger title (20px against 17px). Stacks to one column at 640px.
- **Overview:** a factual H1 and one sentence (no hero), then "Contents" with a count of lessons and modules ("36 lessons in 8 modules, and one game" on 2026-12-24; the game is not counted as a module) over a 2px ink rule, then one row per module: module heading in a 150-220px left column, a grid of lesson tiles (auto-fill, min 280px, gap 22px 26px) on the right; the heading goes above the grid at 880px and below (beside it there was room for one column of tiles only). At 560px and below the tiles become a list: miniature at the left (38 % of the width), number, title and two clamped lines of text beside it, rows divided by hairlines.
>>>>>>> w13-ds
- **Breakpoints:** 1180px (two-column lesson), 1100px (band drops the "Interactive" subtitle), 880px (module rows stack), 700px (phone figure strip), 640px (phone: smaller body, crumb hidden, wordmark replaced by the µ mark, pager stacks, feedback button and points chip shrink), 560px (contents as a list, "Game" in the course map), 360px (lesson button without the title, characteristics table may wrap), height 560px and more (sticky figure on narrow screens), landscape with a height of 500px or less (figure at full width, page scrolls). Touch rules hang on `pointer: coarse` and hover styles on `hover: hover`, not on a width.
- **Spacing rhythm:** 4 / 8 / 12 / 16 / 28 / 48px, with 18-22px for page head and module padding.

## Elevation & Depth

Flat. No box shadows on page chrome. Depth is expressed by rules (1px hairline, 1px strong rule, 2px ink rule), by the Bench Grey hover fill and by the sticky band and sticky figure. The only overlays are the lesson menu (surface with a 1px strong-rule border, no shadow) and the full-screen figure (fixed, covering the page on the ground colour).

### Named Rules
**The Rule-Not-Box Rule.** Sections, tables and the pager are delimited by horizontal rules. Do not wrap content in shadowed or filled cards.

## Shapes

Square corners everywhere (radius 0): buttons, selects, tabs, tags, menu, figure plate, thumbnails. Borders are 1px; the selected tab uses a 3px bottom bar; section heads, the contents heading and the characteristics table use a 2px ink top rule. Icons are 24-unit line drawings with a 1.8 stroke and round caps (sun, moon, chevrons, play, pause, enlarge, close, lock), sized 1em.

## Components

### Buttons
- **Shape:** square (0px), 1px control-line border, surface fill, 15px text, 6px 12px padding.
- **Hover / Active:** the border darkens to ink and a button without a fill of its own takes Bench Grey (`--t-fast`); a press scales to 0.97 (`--t-press`, removed under reduced motion). Band controls take Band Hover and scale to 0.96. Hover styles apply under `(hover: hover)` only.
- **Play:** filled oxide blue with ground-coloured text, semibold, minimum 96px, play/pause icon; hover mixes 12 % ink into the blue.
- **Back / Next:** standard buttons with chevron icons; disabled at 40 % opacity with a hairline border.
- **Enlarge figure:** quiet button under the plate (control-line border, transparent fill, ink-2 text, 14px, condensed), icon plus visible label at every width, including phones; becomes "Close" in full-screen view.
- **Pause animation:** the same quiet button, only under a figure that moves by itself (`loop: true` in the widget): it stops the redraw of that figure and of every other one (remembered in `localStorage` under `mfw-motion`); where the system asks for reduced motion the figures start stopped and the button reads "Play animation". Icon only below 700px.
- **Theme toggle:** 34px square in the band, band-line border, sun/moon icon.

### Tabs
- Two equal tabs ("Explore", "Challenges") over a strong rule; semibold condensed muted text; selected tab ink with a 3px bottom bar in the module colour. While the tour still holds points and Explore is open, "Challenges" carries a small dot in the module colour (`data-points-open` on the widget, set by `Widget._tourPoints`); the dot takes no room, so the label does not move when the tab is chosen. One tab stop; ← → Home End move between the tabs and select; everything under them is one tabpanel (`.mfw-tabpanel`, `display: contents`).

### Inputs / Fields
- **Range sliders:** native range input, full width, 22px tall, accent oxide blue. The label sits left and the live value right-aligned in oxide blue, semibold, in a fixed 7.5em x 1.4em box so the value never reflows the row.
- **Locked slider:** at 45 % opacity with a "set by the tour" lock badge; one lock hint above the sliders explains it.
- **Select:** same square border as buttons (speed 0.5x-2x).
- **Checkbox:** native, 17px, accent oxide blue.
- **Touch (`pointer: coarse`):** every control is a target of about 44px. Controls in the page grow (tabs, selects, buttons, answer options, step rows, folding headings, course-map and menu rows at least 44px high; sliders 44px high). Controls that must keep their size (the 34px band buttons, the 32px step dots, buttons on the plate) get a larger hit area from an `::after` box instead. Back / Next of the enlarged view are 44px high as well. Sliders take `touch-action: pan-y`, so a vertical swipe that starts on one scrolls the page. Hover styles of panel buttons apply only under `(hover: hover)`.

### Navigation
- **Header band:** sticky, 48px, oxide-blue band. Wordmark (700, width 88 %) plus muted "Interactive"; the home link carries an aria-label. On lesson pages the lesson button shows the number tag and the current title ("4.2 Ion implantation") with a chevron.
- **Lesson menu:** square popover (min 290px, max min(92vw, 380px)), grouped by module with a number-and-title group head ("4 Doping"); rows show the number tag and title; current lesson in Oxide Blue Wash, semibold; ends with "Contents – all lessons". Opens with a 0.14s fade-and-drop; arrow keys, Home and End move, Escape closes and returns the focus to the button, and it closes when the focus leaves it.
- **Skip link:** the first tab stop of every page ("Skip to the lesson" / "Skip to the contents"), built by `buildNav`, visible only when focused; it jumps past the band and the course map to `main`.
- **Pager:** "Previous · 4.1 Doping" / "Next · ..." in muted condensed small text over the link-blue title, with the arrows described under Layout; under the pointer the arrow moves 4px outwards and the title is underlined.
- **Footer:** strong rule above, muted 15px note and the licence line.
- **Feedback button:** in the header band before the points chip, outlined like the chip: speech-bubble icon and "Feedback" (icon only at 640px and below); the full wording "Suggest a topic or report an error" is its tooltip and accessible name. It opens a Google Form (no account needed, built by `tools/feedback-form.gs`); on lesson pages the "Lesson" question is pre-filled with the lesson number and title. At 360px and below the lesson button shows only the number and the arrow, so the header still fits.

### Figure plate (signature)
The canvas sits in a square-cornered plate with a 1px strong-rule border on the stage colour, sized to its aspect ratio (16:9 by default). Below it, never on it, a caption line starts with "Fig. m.p" in oxide blue; the caption line is always reserved (min 1.45em) and fades over 0.2s when it changes. Full-screen view fixes the plate and caption on the ground colour and adds Back / Next beside the caption. It shows neither questions nor controls, so a step that needs an answer or a task leaves it and brings the task into view. On a phone held upright the enlarged figure takes the full height and is swiped sideways (fitted to the width it would be smaller than the strip of the page); held sideways it shows the whole figure. Labels inside the figure are placed by the engine's sticky placement helpers and audited for overlaps and movement. Figure text is sized in scene units (the frame is 14.22 units wide); the engine draws every size through `Painter.fs`, which adds `config.textBoost` (0.04 units below 0.18, tapering to nothing at 0.30), so a typical 0.18-unit label comes out at about 12 px on a 1280 px laptop screen. Keep labels at 0.17 units or more; measure with `p.measure`, which applies the same boost. On a phone (below 700 px) the plate is drawn 720 px wide in a sideways-swiped strip, with "swipe ⇆" and a "Whole figure" switch under it (the switch exists only at these widths); a phone held sideways gets the full width. The strip opens on its left part. A tour step that is about the right part carries `view: 'right'` (or a fraction of the way from the left end to the right end) and the strip glides there when the step is entered, so the reader does not have to find out that the answer is off-screen; steps without the key bring it back to the left. The strip moves only on entering a step: a swipe by the reader stays until the next step, and a finger on the strip keeps it where it is. The enlarged view of an upright phone, which is swiped as well, follows the same rule. A figure that needs an on-plate switch uses the stage bar: small square buttons in a top corner on a translucent surface, the pressed one outlined in oxide blue.

### Tour panel (signature)
Order, top to bottom: tabs; stepper (Back | "Step n / N" over the step name, with two lines always reserved; a name that needs a third line, at 320px or with enlarged text spacing, is shown whole, never cut | Next); Play and speed; a 2px hold bar that fills linearly while a step is held for reading; the explanation (16.5px, reserved height, emphasised terms in oxide blue); the collapsible "All steps (N)" list with numbered rows (done steps' numbers in oxide blue, current row in Oxide Blue Wash); the characteristics table; the lock hint; the sliders; "Sources & model notes". In Explore the sliders are the task: they follow the short intro directly and the characteristics table moves below them. On a one-column screen (below 1180px) the controls a task needs (those of its `solution`) are lent to the task box for that step, under the task text and its tag, so the text and the slider are seen together; they return to their place when the step is left. The tag names the kind of control (“move the slider”, “change the setting”, “set the controls”). A task completes when the slider is released, not while it is held. Answering a question moves nothing (measured: 0px for the question, the answers, the stepper, the dots and the points bar at 1280, 768 and 390px): the tag “Your turn …” and the verdict line share one grid cell under the question, so the promise of points turns into the points in place; the tag is hidden, not removed. The mark of an answered option (a drawn check or cross at its right end) has its room from the start, and no weight changes, so the text of an option never re-wraps. The right option takes the Ok border, a second inner line and Ok Wash; a wrong choice the Danger border and Danger Wash; the others go muted on a hairline. The “Watch again” button (shown only when the answer sets the figure in motion) has its room from the start, and the caption line is reserved for the caption that comes with the answer. Back and Next are 40px high and centred on the step name. In a tour of questions and tasks, Next is filled oxide blue once the step is answered or solved (or asks for nothing) and plain while the step still waits for the reader; both states have the same width. In the tour the table keeps its place above the sliders and reserves only the height the current step needs over the free sliders' extremes.

### Characteristics table (signature)
Built by `MFW.chars(rows)`: columns Parameter · Symbol · Value · Unit under a condensed muted head row; "Characteristics" head (700, condensed) over a 2px ink rule; rows divided by hairlines and closed by a 1px ink rule. Formulas or conditions sit small and muted under the parameter, comments after the unit; one key value per table in oxide blue bold, warnings in danger as full-width rows. Values right-aligned with tabular figures. A value is split into number and unit only when it is a bare number followed by a unit symbol; a value in words (“not within 100 h”, “2.3 % of the dose”) takes one cell that may wrap. Under the figure the table is at most 780px wide; on narrow screens it sits in the panel. In the tour its height is reserved for the current step over the free sliders' extremes and options, so it never moves the sliders below it; in Explore it sits below the sliders.

### Lesson tiles (overview)
A 16:9 miniature of the lesson's real figure (light and dark versions, swapped by theme) in a strong-rule frame, then number and title, then one sentence in ink-2, cut after three lines above 560px so that the tiles of a row end level (the whole sentence is the lede's business on the lesson page). Hover takes the frame to the module colour, underlines the title and enlarges the miniature by 3 % inside its frame (pointer devices, not with reduced motion). A lesson that was begun shows a bar and "n of m challenges · points"; a finished one a drawn check. A module heading carries its number as a filled tag in the module colour and, once one of its lessons was begun, a bar with "n of m lessons finished" (written by `progress.refresh`). At 560px and below a tile is a list row (see Layout, Overview).

## Navigation

Under the header band sits the course map: one row with the eight lesson modules (number in the module colour, the current one underlined in it), and at its right end, behind a thin divider and outside the scrolling part, the cleanroom run (gamepad icon, game colour, "Game" at 560px and below) so it reads as something other than a lesson; on a lesson page, a second row with the lessons of that module (the current one filled with the module colour). Both rows scroll sideways on a phone and bring the current item into view. The band keeps the lesson menu and stays sticky; the course map scrolls away with the page.

A lesson opens in “Explore”; the tour is the second tab, “Challenges”.

## Mark

`assets/logo.svg`: the letter µ drawn as an etched trench (white) in a substrate (oxide blue) under the opening of a mask (yellow), on a 32-unit grid with every edge on a whole or half unit, so it stays sharp at 16 px. It is the favicon; in the header band it appears as a light tile with a blue µ. The wordmark stays “Microfabrication” (bold) “Interactive” (regular) in Archivo.

## Page order

A lesson reads top to bottom as: title and one-paragraph lede, the figure with its panel, then one column of folding sections (equations, exercises, limitations, references; closed at first, top rule in the module colour), then the links to the previous and next lesson. The cleanroom run puts the game first and its work order in the first folding section, open by default (`data-fold="open"` on a card).

## Module colours

Added 2026-11-28 at the owner's request, to give the pages more colour without touching the figures. One hue per module (`--m-base`, `--m-substrate`, `--m-litho`, `--m-doping`, `--m-films`, `--m-etch`, `--m-metal`, `--m-char`, `--m-game` in `assets/mfw.css`, light and dark values from the figure palette, each at least 4.5:1 on its ground). `data-module` on `<body>` (lesson pages) or on a module section (contents page) sets `--mod`.

It is used for: the 4 px stripe under the header band, the lesson-number chip, the top rule of the cards, the figure number, the step dots and the selected tab of a tour (and the dot on "Challenges"), the arrows of the pager, the number tag of a module and the rule under its thumbnails on the contents page, progress bars and their check marks, the top rule of a pop-up, and the badges. Text set on a module colour uses `--on-mod`.

It is not used for body text, links, sliders, buttons or anything inside a figure.

## Progress panel

Points, ranks and badges are a layer the reader can switch off. A new badge, a finished tour and a new rank are announced by a pop-up at the top of the window, over the header band, one at a time (the one element with a shadow, because it floats over the page; there it covers neither the figure nor the answers and sliders, and a click or tap closes it) and by a short synthesised chime. Every pop-up carries a medallion: the badge, the lesson number for a finished lesson, the points of the rank for a new rank; its top rule takes the medallion's colour. A point gives a soft tick, and the page answers in three places without moving anything: the number in the header chip counts up (under half a second) and swells once while the chip flashes Band Gold and its bar grows; the points bar of the lesson in the tour grows and its number swells; the verdict takes the place of the "Your turn" tag in Ok green. With reduced motion the numbers and bars change at once. The chip keeps room for two digits, so the first points do not push the band's buttons aside. In the list of badges the words "not yet" are kept for screen readers only. Sound can be switched off in the progress panel. Where the reader has to act, a filled tag in the module colour says so (“Your turn”, “Your input”) together with what the step is worth; never use a coloured side stripe for this. Badges are round medallions filled with the colour of their family (a module, the cleanroom run, or oxide blue for the general ones) and carry a mark of letters or digits; a badge not yet earned is a dashed outline. No emoji, no glyph icons.

## Motion

One set of tokens in `assets/mfw.css`; nothing in the shell uses a duration or curve of its own.

- `--t-press` 0.11s: a control answering a press (scale).
- `--t-fast` 0.15s: hover, focus and the colour change of a state; the lesson menu; the exit of a pop-up.
- `--t-enter` 0.22s: something entering: a pop-up, the verdict, the mark of an answered option, an opened card.
- `--t-reward` 0.45s: decoration that follows a reward (the badge settling, the number swelling, a bar growing). It never delays the page and never blocks a control.
- `--ease-out` cubic-bezier(.23, 1, .32, 1) for everything that enters or answers; `--ease-in-out` cubic-bezier(.77, 0, .175, 1) for movement on screen. No bounce, no ease-in.

Only transform, opacity and colour are animated (the three progress bars animate their width: a few pixels high, inside a fixed box). Nothing starts from scale 0. Entrances start from the state they end in, so an interrupted one never leaves a control hidden. The figure canvas is not animated by the style sheet. Under `prefers-reduced-motion` presses, entrances, the count-up and the growing bars are instant.

## Accessibility

Target: WCAG 2.2 level AA, as far as a static site can meet it. Measured on 2026-12-23 with Playwright scripts in Chrome (no person with a screen reader has tested it: see Open items) on the contents page, six lessons of different kinds (soft bake, pn junction, crystal, alignment, plating, ellipsometry) and the cleanroom run, in both themes; the canvas text and the curve styles on all 34 pages.

What is guaranteed, and how it was measured:

- **Keyboard (2.1.1, 2.1.2, 2.4.3).** Every control is reached with Tab in reading order and leaves the page at the end (1303 tab stops over 32 page/width/theme combinations, no trap): skip link, band, course map, top pager, buttons on and under the figure, tabs, controls, folding cards, pager. The lesson menu, the tabs and the tour follow the keys named under Components; ← → step through a tour from any place in the widget that does not need the arrows itself (sliders, selects, tabs, a scrolling strip). The canvas is never a tab stop. On a phone the swiped figure strip (and the characteristics table, if it has to scroll) is a named tab stop that scrolls with the arrow keys; where the whole figure is in view it is no stop.
- **Focus (2.4.7, 2.4.11, 1.4.11).** A 2px outline in Focus Blue on every focusable element, at least 3:1 against what it lies on (band text inside the band; inside the lesson menu and the figure strip the outline is drawn inwards). Nothing that takes the focus is covered by the sticky band or the sticky figure strip: `scroll-padding-top` on the page is 60px, and on a narrow lesson page the widget sets it to the bottom of the strip (`Widget._scrollPad`). Links in the scrolling rows of the course map are brought into the row as a whole when focused.
- **Names, roles, states (1.3.1, 2.5.3, 4.1.2).** One h1 per page and no skipped level (contents: h2 Contents, h3 module, h4 lesson tile); landmarks header, nav (each labelled), main, footer (after main); `lang="en"`; unique titles. Every control has a name that begins with its visible text (the band's lesson button, feedback link and points chip; buttons on the figure are named by their label and described by their tooltip). Sliders expose the shown value with its unit as `aria-valuetext`. The canvas has `role="img"` and an alt text computed from the live values (`alt: v => …` in every widget). Folding cards are a button with `aria-expanded` and `aria-controls` inside the h2. The characteristics table has column headers with `scope`.
- **Status messages (4.1.3).** Each widget has one polite, atomic announcer (`.mfw-sr`, `Widget._say`): the step with its question, task or explanation when the step changes; the verdict and the explanation after an answer; the status when a task is solved; and the key rows of the characteristics table (highlighted value, warnings; without them the alt text) once a control rests: on release of a dragged slider, about half a second after a key press. The caption, the explanation, the task box and the table are not live regions, because they change with every slider step. Pop-ups for badges are `role="status"`. After an answer the right and the chosen option say so in their names (the ✓ and ✗ are drawn by the style sheet).
- **Contrast (1.4.3, 1.4.11).** All text of the shell and the panel, in every state the scripts reach (menu open, cards open, a question, a wrong answer, a task, a solved task): at least 4.5:1, large text 3:1, computed from the rendered styles in both themes; no failure. Borders of controls at least 3:1 (Control Line, Band Line). Text on the canvas is measured where it is drawn (`fillText` wrapped, the pixels under the text read first; 61 600 texts over all pages, every tour step and the extremes of every control): see Open items for the pairs that fail.
- **Motion and time (2.2.1, 2.2.2, 2.3.1).** With `prefers-reduced-motion` nothing moves by itself: tour transitions and layer fades are instant, the figure strip of a phone jumps to the part a step is about (it does not glide), looping figures are not redrawn until the reader asks, pop-ups and the menu appear without animation, page switches do not crossfade. Looping figures have "Pause animation" for everyone. Nothing flashes. Pop-ups close after 6.5 s; what they say stays in the progress panel. The lessons have no time limit; the game's development and etch clocks are the one timed action (Open items).
- **Reflow, zoom and spacing (1.4.4, 1.4.10, 1.4.12).** No horizontal page scroll at 320px and at 200 % and 400 % zoom (640 × 450 and 320 × 256 px); the figure strip is the one two-dimensional region. With the text-spacing overrides of 1.4.12 no text is cut. Truncated on purpose, with the full text elsewhere: lesson titles in the top pager on a phone (whole in the bottom pager and in the link's name) and the two-line teaser of a tile in the phone list.
- **Targets (2.5.8).** Every pointer target is at least 24 × 24px at every width; with a finger (`pointer: coarse`) 44 × 44px (measured 2026-12-24 at 390px on the contents page, two lessons in four states and the cleanroom run: none smaller; before that the band buttons were 42px wide and the step dots 40–42px), the step dots by a 14px gap and a larger hit area.
- **States added on 2026-12-24** (computed from the rendered styles, both themes): verdict line, answered options, "Done" status, filled Next, module tags, pager, points bar and pop-ups at 5.2:1 or more; drawn marks, arrows and the borders of answered options at 4.8:1 or more; focus rings at 5.2:1 or more (inside the course map the ring is drawn inwards, on the filled current lesson in `--on-mod`). No horizontal page scroll at 320px in these states.
- **Print.** A printed lesson has every card open, the folded answers and source notes opened for the paper (`beforeprint`) and wide equations broken at their relations instead of cut; the game prints its report alone.

Rules that follow for new work:

- A control's `aria-label`, if it has one, starts with its visible text. Prefer no `aria-label` and a `title` for the longer wording.
- Never make a text that follows the sliders a live region; say it through `Widget._say`.
- Text on the canvas: `C.text`, `C.muted` or the base step of a hue, on the stage or on a light material fill. Not the D/E steps, not text at reduced alpha, not `C.text` on a saturated or mid-grey fill (measure with the method above).
- Two curves in one plot differ by more than colour: a dash, a marker or a label on the curve (`ax.labelCurve`).
- Anything sticky at the top must be counted in `scroll-padding-top`.

## Do's and Don'ts

### Do:
- **Do** colour through roles only: CSS custom properties on the page, `C.*` and `MFW.MAT.*` on the canvas.
- **Do** reserve the height of anything whose text changes (caption, step title, explanation, readout, slider value) so the layout stays still while a slider moves.
- **Do** number lessons module.page and caption every figure "Fig. m.p".
- **Do** separate content with rules: 1px hairlines between rows, a 2px ink rule over each section and table.
- **Do** use condensed Archivo with tabular figures for numbers, labels and table heads.
- **Do** keep controls standard and square, with a visible 2px focus outline.
- **Do** use the real figure for every overview miniature, never a drawn illustration.

### Don't:
- **Don't** use pills or add shadows to page chrome (the one shadow is the progress pop-up, see Progress panel).
- **Don't** add uppercase kickers, eyebrows or a marketing hero; the overview opens with a factual title.
- **Don't** introduce a second chrome accent beyond the module colours; other hues belong to the figure. Module colours never carry body text, links or controls.
- **Don't** round corners – with two exceptions that are round by nature: the numbered step dots of a tour and the badges of the progress panel.
- **Don't** put the caption or panel controls on top of the drawing; they go below the plate or in the panel. The only on-plate controls are the small corner stage-bar toggles a figure may need.
- **Don't** use glyph or emoji icons; use the line-icon set. Marks the style sheet draws (check, cross, pager arrows) are masks in the same 24-unit line style (`--i-check`, `--i-cross`, `--i-left`, `--i-right`).
- **Don't** let an answer, a pop-up or new points move anything: reserve the room, or let two states share one cell.

## Open items

Recorded as not yet done in the build:
- Accessibility, measured on 2026-12-23 and not fixed (the figures belong to the lessons; the list with ratios is in `HANDOVER.md`, open item 19): canvas text below 4.5:1 on 10 pages (text on a coloured fill or drawn at reduced alpha); plots on 13 pages whose curves differ by colour only; the game's live clocks cannot be slowed; no test with a real screen reader or by a person who depends on one.
- The characteristics table has its four columns (Parameter · Symbol · Value · Unit, `MFW.chars`); a conditions line above the table, once intended, does not exist.
- The site name and the µ mark shown on phones are open decisions and should not be treated as fixed identity.
