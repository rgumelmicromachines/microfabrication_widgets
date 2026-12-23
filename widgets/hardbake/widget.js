/* Hard bake, reflow and removal of a developed resist structure: the reflowed profile from volume conservation,
   and what a bake at a given temperature starts according to the manufacturer's notes. Topic: lithography. */
(function () {
  const { C, fmt, MAT } = MFW;
  const HB = MFW_HB;
  const um = x => `${+x.toFixed(x >= 100 ? 0 : x >= 10 ? 1 : 2)} µm`;
  const umL = x => (x >= 1000 ? `${fmt.sig(x / 1000, 3)} mm` : um(x));
  const deg = x => `${fmt.num(x, x < 10 ? 1 : 0)}°`;
  const degC = T => `${fmt.num(T, 0)} °C`;
  const rng = r => `${r[0]}–${r[1]} °C`;
  const SHAPE = { line: 'line', disc: 'cylinder' };
  const what = v => (v.shape === 'disc' ? `resist cylinder, Ø ${um(v.w)}, ${um(v.h)} high` : `resist line, ${um(v.w)} wide, ${um(v.h)} high`);
  const endShape = v => (v.shape === 'disc' ? 'spherical cap' : 'circular segment');
  const REMOVAL = ['common removers and solvents work', 'cross-linking has begun, harder to dissolve', 'conventional strippers at their limit'];
  const REMOVAL_LONG = [
    'not cross-linked by this bake: solvents (NMP or DMSO at 60–80 °C), AZ 100 Remover or dilute alkali remove it',
    'thermal cross-linking has begun: the resist dissolves more slowly; heat the remover (60–80 °C)',
    'conventional strippers and solvents are at their limit: a high-performance stripper (about 75 °C) or oxygen plasma'];
  // the notes name TechniStrip P1316 for positive resists and TechniStrip NI555 for cross-linked novolak-based negative resists
  const STRIPPER = v => (v.RS.positive ? 'TechniStrip P1316' : 'TechniStrip NI555');
  const removalLong = v => (v.RS.positive ? REMOVAL_LONG[v.level] : REMOVAL_LONG[v.level].replace(' (about 75 °C)', ''));
  const status = v => (v.soft === 'none' ? ['cross-linked resist: it does not flow at any temperature', C.green]
    : v.soft === 'below' ? [`below the softening range (${rng(v.RS.soften)}): shape kept`, C.green]
    : v.soft === 'in' ? [`in the softening range (${rng(v.RS.soften)}): drawn as developed`, C.gold]
    : v.phiEff <= 0 ? ['above the softening range: about to flow (φ = 0)', C.red]
    : v.phiEff < 1 ? [`flowing, φ = ${fmt.num(v.phiEff, 2)}: interpolated shape`, C.red]
    : [`flowed into a ${endShape(v)}`, C.red]);

  // a tour question about the flowed shape is waiting for its answer: the numbers of that shape stay hidden
  const asking = (v, w) => !!(v.quiz && w && w.mode === 'tour');

  const widget = MFW.widget('#app', {
    title: 'Hard bake, reflow and resist removal',
    alt: v => `Cross-section of a ${what(v)}, ${v.RS.name}, baked at ${degC(v.T)}. ${v.done ? `It has flowed into a ${endShape(v)} on the same footprint: apex ${um(v.s)}, contact angle ${deg(v.theta)}, radius of curvature ${umL(v.R)}.` : v.flows ? `It is flowing (degree of reflow ${fmt.num(v.phiEff, 2)}).` : 'It keeps its developed shape.'} Removal after this bake: ${REMOVAL[v.level]}.`,
    source: 'Reflow: geometry only. The edge of the footprint stays in place, the volume is kept and the free surface is a circular arc; the relations for the spherical cap and the focal length are those of Nussbaum et al., <i>Pure Appl. Opt.</i> 6 (1997) 617. The degree of reflow φ is a free parameter: the shapes between the two ends are an interpolation that keeps the volume, not a flow simulation. Temperatures: MicroChemicals application notes “Hardbake, reflow and DUV hardening” and “Photoresist removal”, and the AZ 1500 data sheet (Merck, Rev. 03/21). They are given as “from about …” for a bake of a few minutes; the figure switches at the upper end of the softening range and at the lower ends of the other ranges, and the bake time is not a parameter. Refractive index 1.634: unexposed AZ 1500 at 633 nm (data sheet). The cross-section is to scale; the temperature chart shows the ranges of the sources.',
    freeText: v => `Explore – ${v.RS.short} at ${degC(v.T)}: ${status(v)[0]}. ${v.flows ? 'Press <b>▶ Run reflow</b> on the picture to watch the profile round.' : v.soft === 'none' ? '' : 'Raise the <b>Bake temperature</b> above the softening range to let it flow.'} Removal afterwards: ${REMOVAL[v.level]}.`,

    params: {
      resist: { value: 'az1500', label: 'Resist', options: { az1500: 'AZ 1500 / 4500 / 9260 (softens from 100–110 °C)', eci: 'AZ ECI 3000 (110–120 °C)', mir: 'AZ 701 MiR / AZ 5214 E (130–135 °C)', neg: 'Cross-linked negative resist (no reflow)' } },
      T: { value: 130, min: 80, max: 200, step: 5, label: 'Bake temperature <i>T</i>', format: degC },
      shape: { value: 'line', label: 'Structure', options: { line: 'Long line (cross-section)', disc: 'Cylinder (melts into a lens)' } },
      w: { value: 10, min: 5, max: 100, step: 1, label: 'Width or diameter <i>w</i>', unit: 'µm', digits: 0 },
      h: { value: 2, min: 0.5, max: 10, step: 0.1, label: 'Resist thickness <i>h</i>', unit: 'µm', digits: 1 },
      phi: { value: 1, min: 0, max: 1, step: 0.01, label: 'Degree of reflow <i>φ</i> (free parameter)', digits: 2, when: v => HB.flows(v.resist, v.T) },
      // tour only: true while a prediction about the flowed shape is open, so that figure and readout do not print its answer
      quiz: { value: false, hidden: true },
    },

    derived: v => HB.state(v),

    draw(p, v, w) {
      const RS = v.RS, rm = MAT.resist;
      // ======================================================== cross-section, to scale (x = y)
      const X0 = -6.9, X1 = -0.45, XC = (X0 + X1) / 2, YT = 2.92, YB = -3.02, ys = -1.6;
      const [msg, colr] = status(v);
      p.text(`${what(v)} – to scale`, X0, 3.72, { size: 0.19, color: C.muted });
      p.text(`${degC(v.T)}: ${msg}`, X0, 3.44, { size: 0.19, color: colr, bold: true });
      if (v.soft !== 'none' && !asking(v, w)) p.text(`${v.done ? 'now' : 'fully flowed it would be'}: apex ${um(v.s)}, θ = ${deg(v.theta)}, R = ${umL(v.R)}`, X0, 3.16, { size: 0.19, color: v.done ? C.text : C.muted });
      const ext = v.over ? v.R : v.a;                                        // half-width of the widest outline
      const k = w.smooth('k', Math.min((X1 - X0) / (2.5 * ext), (YT - ys - 0.35) / Math.max(v.h, v.s)), { log: true });   // scene units per µm
      const P = ([x, y]) => [XC + x * k, ys + y * k];
      const xe = XC + v.a * k, yc = ys + (v.s - v.R) * k;                    // right edge of the footprint; centre of curvature
      p.clip(X0, YB, X1, YT, () => {
        p.material('si', X0, YB, X1, ys, { stroke: null, noOcc: true });
        p.line(X0, ys, X1, ys, { color: MAT.si.stroke, width: 1.5, noOcc: true });
        const now = HB.profile(v.shape, v.w, v.h, v.phiEff, 120).map(P);
        p.polygon(now, { fill: rm.fill, stroke: null, noOcc: true });
        p.path(now, { color: rm.stroke, width: 2.5, tag: 'soft' });
        if (v.flows && !v.done && !asking(v, w)) p.path(HB.profile(v.shape, v.w, v.h, 1, 120).map(P), { color: rm.stroke, width: 1.5, dash: [0.03, 0.07], noOcc: true });
        p.path([[-v.a, 0], [-v.a, v.h], [v.a, v.h], [v.a, 0]].map(P), { color: C.text, width: 1.5, dash: [0.09, 0.07], noOcc: true });   // as developed
        if (v.done) {
          p.line(XC, yc, XC - v.a * k, ys, { color: C.text, width: 1.5, dash: [0.05, 0.05], noOcc: true });    // radius to the left edge
          p.circle(XC, yc, 0.045, { fill: C.text, stroke: null });
          p.arc(xe, ys, 0.42, 180 - v.theta, 180, { color: C.text, width: 2 });
        }
      });
      if (v.done) {
        const ra = 0.66, am = (180 - v.theta / 2) * Math.PI / 180;
        p.place('θ', [[xe + 0.14, ys + 0.2, 'left'], [xe + ra * Math.cos(am), ys + ra * Math.sin(am), 'center'], [xe + 0.14, ys - 0.22, 'left']], { size: 0.21, color: C.text, key: 'theta', bold: true });
        const yv = Math.max(yc, YB + 0.1);                                   // lowest visible point of the radius line
        if (Math.abs(ys - yv) > 0.55) {
          const ym = (ys + yv) / 2, xm = XC - v.a * k * (ym - yc) / (ys - yc);   // point of the radius line at mid-height of its visible part
          p.place('R', [[xm + 0.12, ym + 0.2, 'left'], [xm - 0.12, ym - 0.2, 'right']], { size: 0.21, color: C.text, key: 'rad', bold: true });
        }
      }
      // colour chips, key for the dashed outline, scale bar
      let cx = X0;
      [['resist', rm.fill, rm.stroke], ['Si', MAT.si.fill, MAT.si.stroke]].forEach(([lab, fill, stroke]) => {
        p.box(cx, -3.46, cx + 0.22, -3.3, { fill, stroke, width: 1, noOcc: true });
        p.text(lab, cx + 0.3, -3.38, { size: 0.18, color: C.text });
        cx += 0.3 + p.measure(lab, 0.18) + 0.3;
      });
      p.line(cx, -3.38, cx + 0.4, -3.38, { color: C.text, width: 1.5, dash: [0.09, 0.07], noOcc: true });
      p.text('as developed', cx + 0.48, -3.38, { size: 0.18, color: C.text });
      const sb = w.nice('sb', [0.5, 1, 2, 5, 10, 20, 50], 0.55 / k);
      p.line(X1 - 0.05 - sb * k, -3.38, X1 - 0.05, -3.38, { color: C.white, width: 3 });
      p.text(`${sb} µm`, X1 - 0.17 - sb * k, -3.38, { size: 0.18, align: 'right', color: C.text });
      p.text('edge of the footprint fixed, volume kept', X0, -3.72, { size: 0.18, color: C.muted });

      // ======================================================== what the bake temperature does (ranges of the sources)
      const TX0 = 0.6, TX1 = 6.8, T0 = 80, T1 = 200, XT = T => TX0 + (TX1 - TX0) * (Math.min(T1, Math.max(T0, T)) - T0) / (T1 - T0);
      const xT = XT(v.T), BH = 0.15;
      const row = (y, label, on, colr2, paint) => {
        p.text(label, TX0, y, { size: 0.18, color: on ? C.text : C.muted });
        const yb = y - 0.37;
        p.box(TX0, yb, TX1, yb + BH, { fill: C.grey, fillAlpha: 0.14, stroke: null, noOcc: true });
        paint((a, b, alpha) => { if (b > a) p.box(XT(a), yb, XT(b), yb + BH, { fill: colr2, fillAlpha: alpha, stroke: null, noOcc: true }); });
        p.line(xT, yb - 0.06, xT, yb + BH + 0.06, { color: C.white, width: 2.5, noOcc: true });
      };
      const onset = r => f => { f(r[0], r[1], 0.4); f(r[1], T1, 0.95); };    // pale over the range "from about a–b", full beyond
      p.text(`${degC(v.T)} for a few minutes, ${RS.short}`, TX0, 3.06, { size: 0.19, color: C.text, bold: true });
      row(2.6, `hard bake in the AZ 1500 data sheet: ${rng(HB.T_HARDBAKE)}`, v.T >= HB.T_HARDBAKE[0] && v.T <= HB.T_HARDBAKE[1], C.green, f => f(HB.T_HARDBAKE[0], HB.T_HARDBAKE[1], 0.95));
      row(2.04, RS.soften ? `softens and flows: from ${rng(RS.soften)}` : 'does not soften: cross-linked', v.flows, C.purple, RS.soften ? onset(RS.soften) : () => {});
      row(1.48, RS.positive ? `photoinitiator decomposes: from about ${HB.T_PAC} °C` : 'photoinitiator: positive resists only', v.pac, C.yellow, RS.positive ? f => f(HB.T_PAC, T1, 0.95) : () => {});
      row(0.92, `turns brittle: from about ${rng(HB.T_BRITTLE)}`, v.brittle, C.gold, onset(HB.T_BRITTLE));
      row(0.36, RS.positive ? `resin cross-links: from about ${rng(HB.T_XLINK)}` : 'cross-linked by its exposure and bake', v.xlink || !RS.positive, C.red, RS.positive ? onset(HB.T_XLINK) : f => f(T0, T1, 0.4));
      p.text(`removal: ${REMOVAL[v.level]}`, TX0, -0.34, { size: 0.19, color: [C.green, C.gold, C.red][v.level], bold: true });
      row(-0.8, `solvents, AZ 100 Remover: limit at ${rng(v.stripLimit)}`, v.level < 2, C.teal, f => { f(T0, v.stripLimit[0], 0.95); f(v.stripLimit[0], v.stripLimit[1], 0.4); });
      row(-1.36, `high-performance stripper (${STRIPPER(v)})`, true, C.teal, f => f(T0, T1, 0.95));
      row(-1.92, 'oxygen plasma', true, C.teal, f => f(T0, T1, 0.95));
      // temperature axis
      const ya = -2.62;
      p.line(TX0, ya, TX1, ya, { color: C.axis, width: 2, noOcc: true });
      for (let T = T0; T <= T1; T += 10) {
        p.line(XT(T), ya, XT(T), ya - (T % 20 ? 0.06 : 0.1), { color: C.axis, width: 1.5, noOcc: true });
        if (T % 20 === 0) p.text(String(T), XT(T), ya - 0.27, { size: 0.19, align: 'center', color: C.text });
      }
      p.polygon([[xT, ya + 0.02], [xT - 0.09, ya + 0.2], [xT + 0.09, ya + 0.2]], { fill: C.white, stroke: null });
      p.text('hard-bake temperature (°C)', (TX0 + TX1) / 2, ya - 0.62, { size: 0.19, align: 'center', color: C.text });
      p.text('pale: where a range “from about …” begins', TX0, -3.72, { size: 0.18, color: C.muted });
    },

    readout: (v, w) => MFW.chars([
      ['profile after the bake', '', v.done ? endShape(v) : v.flows ? `flowing, φ = ${fmt.num(v.phiEff, 2)}` : 'as developed'],
<<<<<<< HEAD
      ['apex height, fully flowed', 's', um(v.s), undefined, { hl: true, note: `${fmt.num(v.ratio, 2)} × h` }],
      ['contact angle at the edge', 'θ', deg(v.theta), undefined, { f: 'tan(θ/2) = 2s/w' }],
      ['radius of curvature', 'R', umL(v.R), undefined, { f: '(s² + w²/4)/(2s)' }],
      [v.shape === 'disc' ? 'focal length of the lens' : 'focal length (cylindrical lens)', 'f', umL(v.f), undefined, { f: 'R/(n − 1)', note: `n = ${fmt.num(v.n, 3)} at 633 nm` }],
      ['removal after this bake', '', removalLong(v)],
      !v.flows && { text: v.soft === 'none' ? 'The values of <i>s</i>, <i>θ</i>, <i>R</i> and <i>f</i> describe a fully flowed shape, which a cross-linked resist does not reach.' : 'The values of <i>s</i>, <i>θ</i>, <i>R</i> and <i>f</i> describe the fully flowed shape, which this bake does not reach.' },
=======
      ['apex height, fully flowed', 's', asking(v, w) ? '?' : um(v.s), undefined, { hl: true, note: asking(v, w) ? 'predict it first' : `${fmt.num(v.ratio, 2)} × h` }],
      ['contact angle at the edge', 'θ', asking(v, w) ? '?' : deg(v.theta), undefined, { f: 'tan(θ/2) = 2s/w' }],
      ['radius of curvature', 'R', asking(v, w) ? '?' : umL(v.R), undefined, { f: '(s² + w²/4)/(2s)' }],
      [v.shape === 'disc' ? 'focal length of the lens' : 'focal length (cylindrical lens)', 'f', asking(v, w) ? '?' : umL(v.f), undefined, { f: 'R/(n − 1)', note: `n = ${fmt.num(v.n, 3)} at 633 nm` }],
      ['removal after this bake', '', REMOVAL_LONG[v.level], ''],                 // unit given as empty: a sentence, never split at “80 °C)”
      !v.flows && !asking(v, w) && { text: v.soft === 'none' ? 'The values of <i>s</i>, <i>θ</i>, <i>R</i> and <i>f</i> describe a fully flowed shape, which a cross-linked resist does not reach.' : 'The values of <i>s</i>, <i>θ</i>, <i>R</i> and <i>f</i> describe the fully flowed shape, which this bake does not reach.' },
>>>>>>> w4-play1
      v.flat && { warn: `Contact angle below about ${HB.THETA_MIN}°: lenses this flat came out deformed in the middle (Nussbaum et al.), and flat structures can end with a raised rim (MicroChemicals). The circular profile is not reached.` },
      v.over && { warn: 'Contact angle above 90°: more resist than a semicircle or hemisphere holds over this footprint. Whether the edge stays in place then depends on wetting, which is not modelled.' }]),

    // interactive tour: predict (ask) and try (goal) steps
    steps: [
      { name: 'After development', caption: 'A hard bake at 100–110 °C leaves the developed line as it is', set: { resist: 'az1500', T: 110, shape: 'line', w: 10, h: 2, phi: 0, quiz: true }, duration: 0.5,
        text: v => `A developed line of ${v.RS.short}, ${um(v.w)} wide and ${um(v.h)} high. Before a wet etch or electroplating it can get a <b>hard bake</b>, which improves adhesion and makes the pattern more stable; the data sheet asks for ${rng(HB.T_HARDBAKE)}, “to ensure minimal thermal distortion of the pattern”. The chart on the right lists what a bake of a few minutes starts at each temperature, as the manufacturer's notes give it. At ${degC(v.T)} the line is drawn as developed.` },
      { name: 'Above the softening range', caption: v => `${degC(v.T)}: the line has flowed, apex ${um(v.s)}, contact angle ${deg(v.theta)}`, from: { resist: 'az1500', T: 110, shape: 'line', w: 10, h: 2, phi: 0, quiz: true }, set: { T: 130, phi: 1, quiz: false }, duration: 3,
        ask: { q: 'The same line is baked at 130 °C, above the softening range of this resist (100–110 °C). The resist flows, its two edges stay where they are and no resist is lost. How high is the line afterwards?',
          options: ['Lower than 2 µm: it sags', 'Still 2 µm: only the corners round', 'About 2.8 µm: higher in the middle'], correct: 2 },
        text: v => `Surface tension pulls the free surface into a circular arc over the unchanged footprint. The resist of the two corners moves to the middle, so the apex rises to ${um(v.s)}, ${fmt.num(v.ratio, 2)} times the developed height. The wall, 90° before, now meets the substrate at θ = ${deg(v.theta)}, and the arc has the radius R = ${um(v.R)}. All three numbers follow from the width, the height and the conserved area, without any property of the resist.` },
      { name: 'Wide structures', caption: v => `${um(v.w)} wide: contact angle ${deg(v.theta)}`, set: { resist: 'az1500', T: 130, shape: 'line', w: 10, h: 2, phi: 1 }, duration: 1,
        task: 'For an etch mask the angle at the edge matters. Raise the <b>Width</b> of the line until the contact angle is below 15°.',
        goal: v => v.shape === 'line' && v.done && v.theta < 15, solution: { w: 50 },
        text: v => `A line ${um(v.w)} wide and ${um(v.h)} high ends with θ = ${deg(v.theta)}: a flat wedge where the wall was. A dry etch transfers such a slope into the layer below, so masks that need vertical walls are baked below their softening range or made of a more stable resist. A wet etch usually tolerates the rounding (MicroChemicals). Real wide structures do not reach the full arc: below about ${HB.THETA_MIN}° they end with a raised rim and a dip in the middle.` },
      { name: 'Hotter still', caption: v => `${degC(v.T)}: ${REMOVAL[v.level]}`, from: { resist: 'az1500', T: 130, shape: 'line', w: 10, h: 2, phi: 1 }, set: { T: 160 }, duration: 3,
        ask: { q: 'To make the mask as resistant as possible, the wafer is hard-baked at 160 °C. What does that mean for stripping the resist afterwards?',
          options: ['Nothing: acetone removes any positive resist', 'It takes a little longer in the usual remover', 'Solvents and the usual strippers are at their limit'], correct: 2 },
        text: v => `From about ${rng(HB.T_XLINK)} the resin of a positive resist cross-links. This raises the chemical stability and lowers the solubility in removers: after a hard bake of ${rng(HB.T_STRIP)} or more, organic solvents and conventional strippers reach their limit. What still works is a high-performance stripper at about 75 °C or burning the resist in an oxygen plasma. Plasma etching and ion implantation cross-link the resist surface in the same way, without any hard bake.` },
      { name: 'A mask for dry etching', caption: v => `${v.RS.short} at ${degC(v.T)}: ${v.flows ? 'flows' : 'keeps its shape'}; ${REMOVAL[v.level]}`, set: { resist: 'az1500', T: 160, shape: 'line', w: 10, h: 2, phi: 1 }, duration: 1,
        task: 'A dry etch needs steep walls, and the mask should be baked at 120 °C or more. Choose a <b>Resist</b> and a <b>Bake temperature</b> so that the line keeps its shape and common removers still work.',
        goal: v => v.T >= 120 && !v.flows && v.level === 0, solution: { resist: 'mir', T: 125 },
        text: v => `${v.RS.name} at ${degC(v.T)}: ${v.flows ? 'the line flows' : 'the line keeps its developed shape'}, and ${REMOVAL[v.level]}. ${v.RS.soften ? `This family softens from ${rng(v.RS.soften)}.` : 'A cross-linked negative resist does not reflow at all.'} The softening range belongs to the resist: 100–110 °C for AZ 1500, 110–120 °C for AZ ECI 3000, 130–135 °C for AZ 701 MiR. The bake stays below it, and below the 130 °C from which positive resists start to cross-link.` },
      { name: 'Reflow on purpose', caption: v => `Cylinder ${um(v.w)} × ${um(v.h)}: a lens ${um(v.s)} high`, from: { resist: 'az1500', T: 130, shape: 'disc', w: 50, h: 5, phi: 0, quiz: true }, set: { phi: 1, quiz: false }, duration: 3,
        ask: { q: 'Reflow is also used on purpose. A resist cylinder 50 µm in diameter and 5 µm high melts into a spherical cap on the same footprint. The line became 1.4 times higher. And the cylinder?',
          options: ['It stays 5 µm high', 'Also 1.4 times: 7 µm', 'About 1.9 times: 9.5 µm'], correct: 2 },
        text: v => `The cap is ${um(v.s)} high, ${fmt.num(v.ratio, 2)} times the cylinder. A cap holds less volume for its height than a segment holds area, V = (π/6)·s·(3a² + s²) with the base radius a, so the same resist has to pile up higher: twice the cylinder height for a flat lens, 1.5 times for a hemisphere. Measured lenses are 1.3 to 1.7 times as high as their cylinders (Nussbaum et al.), because the resist loses solvent and volume while it melts.` },
      { name: 'A microlens', caption: v => `R = ${umL(v.R)}, f = ${umL(v.f)}`, set: { resist: 'az1500', T: 130, shape: 'disc', w: 50, h: 5, phi: 1 }, duration: 1,
        task: 'The cap is a plano-convex lens with the focal length f = R/(n − 1). Change the <b>Resist thickness</b> until the 50 µm lens has a focal length of 100 µm (± 5 µm).',
        goal: v => v.shape === 'disc' && v.done && Math.abs(v.f - 100) <= 5, solution: { h: 2.6 },
        text: v => `A cylinder ${um(v.h)} high gives a cap ${um(v.s)} high with R = ${umL(v.R)} and, with n = ${fmt.num(v.n, 3)} (unexposed AZ 1500 at 633 nm, data sheet), f = ${umL(v.f)}. Less resist gives a flatter cap, a larger radius and a longer focal length. The coating thickness and the diameter on the mask therefore set the focal length, provided the reflow runs to its end.` },
      { name: 'Your turn', caption: 'Line or lens, bake and removal', duration: 1,
        text: 'Switch to <b>Explore</b>. Press <b>▶ Run reflow</b> and watch the profile round; the shapes on the way are an interpolation with the free parameter φ, because the sources give no rate. Then find the highest hard bake that leaves a line of AZ ECI 3000 in shape, and the cylinder height at which a 20 µm lens becomes a hemisphere (a third of its diameter).' },
    ],
  });

  // ------------------------------------------------------------ "Run reflow" / "As developed" buttons on the stage
  if (widget && widget.stage && typeof document !== 'undefined') widget.stageBar([
    { icon: '▶', label: 'Run reflow', title: 'Let the profile flow from the developed shape to the rounded one (10 °C above the softening range if the bake is cooler)', onClick: () => {
      if (widget.mode === 'tour') widget.setMode('explore');
      const v = widget.values, s = HB.RESISTS[v.resist].soften;
      if (!s) return;                                                        // cross-linked resist: nothing flows
      widget.set({ T: HB.flows(v.resist, v.T) ? v.T : s[1] + 10, phi: 0 });
      widget.animate({ phi: 1 }, 5, 'linear');
    } },
    { icon: '↺', label: 'As developed', title: 'Back to the developed shape', onClick: () => { if (widget.mode === 'tour') widget.setMode('explore'); widget.set({ phi: 0 }); } },
  ], { right: true });
}());
