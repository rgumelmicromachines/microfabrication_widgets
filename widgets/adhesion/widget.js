/* Substrate preparation and resist adhesion: a water drop as the gauge of the surface (spherical cap, Young's
   equation, work of adhesion of water), a schematic of the surface chemistry, and the under-etching of a resist line
   whose interface etches faster than the film. Topic: lithography. */
(function () {
  const { C, M, fmt, MAT } = MFW;
  const A = MFW_ADH;
  const degS = x => `${fmt.num(x, 0)}°`;
  const mmS = x => `${fmt.num(x, 2)} mm`;
  const umS = x => `${fmt.num(x / 1000, 2)} µm`;
  const nmS = x => `${fmt.num(x, 0)} nm`;
  const mjS = x => `${fmt.num(x, 0)} mJ/m²`;
  const N_SITES = 14;
  const ORDER = [6, 2, 10, 0, 12, 4, 8, 13, 1, 7, 3, 11, 5, 9];                 // the order in which the drawn sites are silylated
  const RANK = ORDER.reduce((r, site, i) => { r[site] = i; return r; }, []);

  MFW.widget('#app', {
    title: 'Substrate preparation & resist adhesion',
    alt: v => `A ${fmt.num(v.V, 1)} µL water drop with a contact angle of ${degS(v.theta)} on the substrate: base ${mmS(2 * v.a)} wide, ${mmS(v.h)} high, surface ${v.cls}. Work of adhesion of water ${mjS(v.Wad)}. Wet etch ${nmS(v.d)} deep under a resist line ${umS(v.Wn)} wide with interface factor ${fmt.num(v.k, 1)}: undercut ${umS(v.e.u)} per side, ${v.e.lifted ? 'no contact left, the line lifts off' : `contact width ${umS(v.e.contact)}`}.`,
    source: 'Drop: a spherical cap, valid below the capillary length of water (2.73 mm); Young’s equation and the capillary length after D. Bonn et al., <i>Rev. Mod. Phys.</i> 81 (2009) 739; work of adhesion W = γ(1 + cos θ) after W. D. Kaplan et al., <i>J. Mater. Sci.</i> 48 (2013) 5681. Surface tension of water at 20 °C, 72.75 mN/m: Vargaftik, Volkov &amp; Voljak, <i>J. Phys. Chem. Ref. Data</i> 12 (1983) 817. Measured angles: bare silicon wafer 38.9°, after HMDS vapour priming 77.2° (cleanroom report, University of Texas at Dallas, 2003), 77.8° and 81.7° (DTU Nanolab LabAdviser). Windows: 45–60° (MicroChemicals GmbH, application note “Substrate preparation: cleaning and adhesion promotion”), 65–80° (the Dallas report). The contact angle is the input: the sources give it for single recipes only (the Dallas report for nine settings of one priming oven), not as a function of bake, waiting time or humidity. The surface chemistry is a schematic. Under-etching: geometric model with one free parameter k, the ratio of the etch speed along the resist/film interface to that through the film; film 500 nm and resist 1.5 µm are illustrative, the cross-section is to scale.',
    freeText: v => `Explore – at ${degS(v.theta)} a ${fmt.num(v.V, 1)} µL drop is ${mmS(2 * v.a)} wide and ${mmS(v.h)} high, and separating water from this surface takes ${mjS(v.Wad)}. ${v.e.lifted ? 'The resist line on the right has lost its contact.' : `The resist line on the right keeps ${umS(v.e.contact)} of contact.`}`,

    params: {
      theta: { value: 39, min: 10, max: 110, step: 1, label: 'Water contact angle <i>θ</i>', format: degS },
      V: { value: 5, min: 1, max: 10, step: 0.5, label: 'Drop volume <i>V</i>', unit: 'µL', digits: 1 },
      k: { value: 1, min: 1, max: 10, step: 0.5, label: 'Interface etch factor <i>k</i> (free parameter)', digits: 1 },
      d: { value: 500, min: 0, max: 750, step: 10, label: 'Etched depth <i>d</i>', format: nmS },
      W: { value: 5, min: 2, max: 8, step: 0.5, label: 'Width of the resist line <i>W</i>', unit: 'µm', digits: 1 },
    },

    derived: v => ({ ...A.state({ theta: v.theta, V: v.V, k: v.k, d: v.d, W: v.W * 1000 }), Wn: v.W * 1000 }),

    draw(p, v) {
      // ======================================================== the drop, to scale
      const X0 = -6.9, X1 = -0.55, XC = (X0 + X1) / 2;
      const S = 0.72, ys = 1.45;                                               // scene units per mm; surface of the substrate
      const phil = v.theta < A.HYDROPHOBIC;
      p.text(`water drop of ${fmt.num(v.V, 1)} µL on the substrate, to scale`, X0, 3.72, { size: 0.19, color: C.muted });
      p.text(`contact angle ${degS(v.theta)}, ${phil ? 'below' : v.theta > A.HYDROPHOBIC ? 'above' : 'at'} 90°: ${v.cls}`, X0, 3.45, { size: 0.19, color: phil ? C.blue : C.gold, bold: true });
      p.material('sio2', X0, ys - 0.3, X1, ys, { stroke: null, noOcc: true });
      p.line(X0, ys, X1, ys, { color: MAT.sio2.stroke, width: 2, noOcc: true });
      const cy = ys - v.Rs * v.cos * S, R = v.Rs * S;
      const arcPts = M.linspace(-v.theta, v.theta, 72).map(f => [XC + R * Math.sin(f * A.RAD), cy + R * Math.cos(f * A.RAD)]);
      p.polygon(arcPts, { fill: C.blue, fillAlpha: 0.3, stroke: null, noOcc: true });
      p.path(arcPts, { color: C.blue, width: 2.5, noOcc: true });
      // contact angle at the right contact point: tangent and arc
      const xr = XC + v.a * S, tl = 0.62;
      p.line(xr, ys, xr - tl * v.cos, ys + tl * Math.sin(v.theta * A.RAD), { color: C.text, width: 1.8, noOcc: true });
      p.arc(xr, ys, 0.3, 180 - v.theta, 180, { color: C.text, width: 1.8 });
      p.text('θ', xr + 0.32, ys + 0.15, { size: 0.19, color: C.text, align: 'center', noOcc: true });
      p.text(`base ${mmS(2 * v.a)} wide, ${mmS(v.h)} high`, X0, 0.88, { size: 0.19, color: C.text });
      p.line(X1 - S, 0.88, X1, 0.88, { color: C.white, width: 3 });
      p.text('1 mm', X1 - S - 0.12, 0.88, { size: 0.18, align: 'right', color: C.text });
      if (v.flat) p.text('wider than twice the capillary length of 2.73 mm: gravity flattens a real drop', X0, 0.6, { size: 0.17, color: C.red });

      // ======================================================== the surface, schematic
      const y0 = -1.95, pitch = (X1 - X0) / N_SITES, nTms = Math.round(N_SITES * v.share);
      p.text('surface chemistry, schematic (not to scale)', X0, 0.12, { size: 0.19, color: C.muted });
      p.text(nTms === 0 ? 'hydroxyl groups hold adsorbed water' : nTms === N_SITES ? 'trimethylsilyl groups cover the surface' : 'trimethylsilyl groups replace hydroxyl groups', X0, -0.15, { size: 0.19, color: C.text, bold: true });
      p.material('sio2', X0, y0 - 0.58, X1, y0, { stroke: null, noOcc: true });
      p.line(X0, y0, X1, y0, { color: MAT.sio2.stroke, width: 2, noOcc: true });
      p.text('oxidised surface of the substrate', XC, y0 - 0.29, { size: 0.18, color: C.text, align: 'center' });
      const tms = (x, y, stem = true) => {                                      // –O–Si(CH₃)₃: stem, silicon, three methyl groups
        if (stem) p.line(x, y, x, y + 0.6, { color: C.text, width: 1.6, noOcc: true });
        [[-0.15, 0.7], [0.15, 0.7], [0, 0.86]].forEach(([dx, dy]) => p.circle(x + dx, y + dy, 0.085, { fill: C.gold, stroke: C.bg, width: 1 }));
        p.circle(x, y + 0.62, 0.075, { fill: C.purple, stroke: C.bg, width: 1 });
      };
      const water = (x, y) => p.circle(x, y, 0.12, { fill: C.blue, fillAlpha: 0.55, stroke: C.blue, width: 1.5 });
      for (let i = 0; i < N_SITES; i++) {
        const x = X0 + pitch * (i + 0.5);
        if (RANK[i] < nTms) tms(x, y0);
        else {
          p.line(x, y0, x, y0 + 0.16, { color: C.text, width: 1.6, noOcc: true });
          p.text('OH', x, y0 + 0.34, { size: 0.17, color: C.text, align: 'center' });
          p.line(x, y0 + 0.5, x, y0 + 0.64, { color: C.muted, width: 1.4, dash: [0.03, 0.04], noOcc: true });
          water(x, y0 + 0.8);
        }
      }
      water(X0 + 0.12, -2.95); p.text('adsorbed water', X0 + 0.34, -2.95, { size: 0.18, color: C.text });
      const lx = X0 + 0.34 + p.measure('adsorbed water', 0.18) + 0.55;
      tms(lx, -3.69, false); p.text('–Si(CH₃)₃ from HMDS, non-polar', lx + 0.32, -2.95, { size: 0.18, color: C.text });
      p.text('OH: polar hydroxyl group of the oxide', X0, -3.3, { size: 0.18, color: C.text });

      // ======================================================== work of adhesion of water against the contact angle
      const ax = p.axes({ x: 1.45, y: 1.2, w: 5.35, h: 1.6, xr: [0, 120], yr: [0, 160], grid: true, size: 0.19,
        xticks: [0, 15, 30, 45, 60, 75, 90, 105, 120], yticks: [0, 40, 80, 120, 160],
        xlabel: 'water contact angle θ (°)', ylabel: 'W (mJ/m²)', ylabelOffset: 0.66 }).draw();
      p.box(ax.X(A.WINDOW_M[0]), ax.y, ax.X(A.WINDOW_M[1]), ax.y + ax.h, { fill: C.teal, fillAlpha: 0.2, stroke: null, noOcc: true });
      p.box(ax.X(A.WINDOW_U[0]), ax.y, ax.X(A.WINDOW_U[1]), ax.y + ax.h, { fill: C.purple, fillAlpha: 0.17, stroke: null, noOcc: true });
      ax.plot(th => A.workAdhesion(th), { color: C.yellow, width: 3.5, samples: 120 });
      const sq = (x, y) => p.box(x - 0.065, y - 0.065, x + 0.065, y + 0.065, { fill: C.red, stroke: C.bg, width: 1, noOcc: true });
      const ring = (x, y) => p.circle(x, y, 0.07, { fill: C.bg, stroke: C.green, width: 2.2 });
      A.MEASURED.forEach(q => (q.primed ? ring : sq)(ax.X(q.theta), ax.Y(A.workAdhesion(q.theta))));
      p.line(ax.X(v.theta), ax.y, ax.X(v.theta), ax.Y(v.Wad), { color: C.text, width: 1.5, noOcc: true });
      p.circle(ax.X(v.theta), ax.Y(v.Wad), 0.12, { fill: null, stroke: C.text, width: 2.5 });
      p.text(`${degS(v.theta)}: W = ${mjS(v.Wad)}`, ax.x + ax.w - 0.08, ax.y + ax.h - 0.2, { size: 0.19, align: 'right', color: C.text, bold: true });
      // key: three rows above the plot
      const kx = 0.7, k1 = 3.72, k2 = 3.45, k3 = 3.18;
      p.line(kx, k1, kx + 0.4, k1, { color: C.yellow, width: 3.5, noOcc: true });
      p.text('W = γ(1 + cos θ): work to separate water from the surface', kx + 0.5, k1, { size: 0.17, color: C.text });
      p.text('measured', kx, k2, { size: 0.17, color: C.text });
      let x = kx + p.measure('measured', 0.17) + 0.32;
      sq(x, k2); p.text('bare Si wafer', x + 0.16, k2, { size: 0.17, color: C.text }); x += 0.16 + p.measure('bare Si wafer', 0.17) + 0.4;
      ring(x, k2); p.text('after HMDS vapour priming', x + 0.16, k2, { size: 0.17, color: C.text });
      p.text('targets', kx, k3, { size: 0.17, color: C.text }); x = kx + p.measure('targets', 0.17) + 0.25;
      [['45–60°: MicroChemicals', C.teal, 0.3], ['65–80°: UT Dallas', C.purple, 0.27]].forEach(([lab, colr, fa]) => {
        p.box(x, k3 - 0.08, x + 0.22, k3 + 0.08, { fill: colr, fillAlpha: fa, stroke: colr, width: 1, noOcc: true });
        p.text(lab, x + 0.3, k3, { size: 0.17, color: C.text });
        x += 0.3 + p.measure(lab, 0.17) + 0.3;
      });

      // ======================================================== under-etching of a resist line, to scale
      const E0 = 0.95, E1 = 6.9, EC = (E0 + E1) / 2, ke = (E1 - E0) / 9000;     // scene units per nm: 9 µm across
      const yB = -2.5, ysub = yB + 0.4, yF = ysub + A.HF * ke, yR = yF + A.HR * ke, yT = -0.52;
      const e = v.e, Wn = v.Wn, EX = q => EC + q * ke;
      p.text(`wet etch under a ${fmt.num(v.W, 1)} µm resist line, to scale`, E0, 0.08, { size: 0.19, color: C.muted });
      const [msg, colr] = v.d <= 0 ? ['not etched yet', C.muted]
        : e.lifted ? ['no contact left: the resist line lifts off', C.red]
        : [`undercut ${umS(e.u)} per side, contact ${umS(e.contact)} wide`, v.k > 1 ? C.gold : C.green];
      p.text(msg, E0, -0.2, { size: 0.19, color: colr, bold: true });
      p.clip(E0, yB, E1, yT, () => {
        p.box(E0, ysub, E1, yT, { fill: C.teal, fillAlpha: 0.1, stroke: null, noOcc: true });      // etchant
        p.material('si', E0, yB, E1, ysub, { stroke: null, noOcc: true });
        const D = Math.min(v.d, e.h), hw = y => Math.max(0, Wn / 2 - e.und(y));
        const yKink = v.d * Math.sqrt(Math.max(0, 1 - 1 / (v.k * v.k)));
        const ysm = [...M.linspace(0, D, 48), ...(yKink < D ? [yKink] : [])].sort((a, b) => a - b);
        const right = ysm.map(y => [EX(hw(y)), yF - y * ke]), left = right.map(([qx, qy]) => [2 * EC - qx, qy]).reverse();
        const fl = ysub + (e.h - D) * ke;
        p.polygon(e.clear ? [...left, ...right] : [[E0 - 1, ysub], [E0 - 1, fl], ...left, ...right, [E1 + 1, fl], [E1 + 1, ysub]], { fill: MAT.sio2.fill, stroke: null, noOcc: true });
        p.path(e.clear ? [...left, ...right] : [[E0 - 1, fl], ...left, ...right, [E1 + 1, fl]], { color: MAT.sio2.stroke, width: 1.5, noOcc: true });
        if (v.k > 1 && v.d > 0) {                                                // the ideal isotropic wall for comparison
          const iso = M.linspace(0, D, 32).map(y => [EX(Wn / 2 - Math.sqrt(Math.max(0, v.d * v.d - y * y))), yF - y * ke]);
          p.path(iso, { color: C.text, width: 1.6, dash: [0.07, 0.06], noOcc: true });
          p.path(iso.map(([qx, qy]) => [2 * EC - qx, qy]), { color: C.text, width: 1.6, dash: [0.07, 0.06], noOcc: true });
        }
        const lift = e.lifted ? 0.1 : 0;
        p.alpha(e.lifted ? 0.5 : 1, () => p.material('resist', EX(-Wn / 2), yF + lift, EX(Wn / 2), yR + lift, { width: 1.2, noOcc: true }));
      });
      let cx = E0;
      [['resist', MAT.resist.fill, MAT.resist.stroke, 1], ['film', MAT.sio2.fill, MAT.sio2.stroke, 1], ['substrate', MAT.si.fill, MAT.si.stroke, 1], ['etchant', C.teal, C.teal, 0.18]].forEach(([lab, fill, stroke, fa]) => {
        p.box(cx, -2.86, cx + 0.22, -2.7, { fill, fillAlpha: fa, stroke, width: 1, noOcc: true });
        p.text(lab, cx + 0.3, -2.78, { size: 0.18, color: C.text });
        cx += 0.3 + p.measure(lab, 0.18) + 0.3;
      });
      p.line(E1 - 0.05 - 1000 * ke, 0.08, E1 - 0.05, 0.08, { color: C.white, width: 3 });
      p.text('1 µm', E1 - 0.17 - 1000 * ke, 0.08, { size: 0.18, align: 'right', color: C.text });
      p.line(E0, -3.1, E0 + 0.4, -3.1, { color: C.text, width: 1.6, dash: [0.07, 0.06], noOcc: true });
      p.text('wall of an ideal isotropic etch (k = 1)', E0 + 0.5, -3.1, { size: 0.18, color: C.text });
      p.text(`k = ${fmt.num(v.k, 1)}: the etch runs ${v.k > 1 ? `${fmt.num(v.k, 1)} times faster` : 'no faster'} along the interface`, E0, -3.4, { size: 0.18, color: C.muted });
    },

    readout: v => MFW.chars([
      ['water contact angle', 'θ', degS(v.theta), undefined, { note: `${v.cls} (limit 90°)` }],
      ['surface tension of water, 20 °C', 'γ', `${fmt.num(v.gamma, 2)} mN/m`],
      ['difference of the solid’s tensions', 'γ<sub>SV</sub> − γ<sub>SL</sub>', `${fmt.num(v.tension, 1)} mN/m`, undefined, { f: 'γ·cos θ' }],
      ['work of adhesion of water', 'W', mjS(v.Wad), undefined, { hl: true, f: 'γ·(1 + cos θ)' }],
      ['drop: base diameter', '2a', mmS(2 * v.a)],
      ['drop: height', 'h', mmS(v.h), undefined, { f: 'a·tan(θ/2)' }],
      ['base radius ÷ capillary length', 'a/ℓ<sub>c</sub>', fmt.num(v.a / v.lc, 2), undefined, { note: 'ℓc = 2.73 mm' }],
      ['undercut at the interface', 'u', v.d > 0 ? umS(v.e.u) : '–', undefined, { f: 'k·d', note: `ideal etch: ${umS(v.d)}` }],
      ['contact width resist / film', '', v.d > 0 && v.e.lifted ? 'none' : umS(v.e.contact), undefined, { f: 'W − 2·k·d' }],
      v.flat && { warn: 'The base radius exceeds the capillary length: gravity flattens a real drop of this size, and the spherical cap overstates its height.' },
      v.e.lifted && { warn: 'The undercuts from both sides have met at the interface: the resist line has no contact and lifts off.' }]),

    // interactive tour: predict (ask) and try (goal) steps
    steps: [
      { name: 'A drop of water as the gauge', caption: 'Bare silicon wafer: 38.9° measured, the drop spreads', set: { theta: 39, V: 5, k: 1, d: 0, W: 5 }, duration: 0.5,
        text: v => `A ${fmt.num(v.V, 0)} µL drop of water on a bare silicon wafer meets the surface at about ${degS(v.theta)} (38.9° in a measurement at a university cleanroom) and spreads to ${mmS(2 * v.a)}. The oxide on the wafer carries OH groups, and water from the air sits on them. Such a surface is hydrophilic and has a poor affinity for the weakly polar resin of a photoresist (MicroChemicals). The contact angle of water is the quick test of the surface before coating.` },
      { name: 'After priming', caption: v => `${degS(v.theta)}: the same drop is ${mmS(2 * v.a)} wide and ${mmS(v.h)} high`, from: { theta: 39, V: 5 }, set: { theta: 77 }, duration: 2.5,
        ask: { q: 'The wafer is baked and primed with HMDS vapour. The contact angle rises from 39° to 77°. What happens to the footprint of the same 5 µL drop?',
          options: ['Nothing: the volume is the same', 'It shrinks to about three quarters of its diameter', 'It shrinks to about half its diameter'], correct: 1 },
        text: v => `The drop is now ${mmS(2 * v.a)} wide instead of 4.10 mm, and ${mmS(v.h)} high instead of 0.73 mm. HMDS vapour reacts with the OH groups of the heated wafer and leaves trimethylsilyl groups, whose methyl groups point away from the surface; ammonia is released (MicroChemicals). Measured after vapour priming: 77.2° on silicon (Dallas), 77.8° on silicon and 81.7° on 110 nm of oxide (DTU). Process notes call such a surface hydrophobic, meaning more water-repellent than before; by the 90° convention it is still hydrophilic.` },
      { name: 'Reading the angle from the drop', caption: v => `${fmt.num(v.V, 1)} µL, base ${mmS(2 * v.a)}: θ = ${degS(v.theta)}`, set: { theta: 77, V: 5 }, duration: 1,
        task: 'A camera looks at a wafer from above. A <b>2 µL</b> drop has a base <b>2.70 mm</b> wide. Set the <b>Drop volume</b> and find the <b>contact angle</b> that gives this drop.',
        goal: v => v.V === 2 && Math.abs(2 * v.a - 2.7) <= 0.03, solution: { V: 2, theta: 51 },
        text: v => `With ${fmt.num(v.V, 1)} µL and ${degS(v.theta)} the base is ${mmS(2 * v.a)} wide and the drop ${mmS(v.h)} high, since a small drop is a spherical cap and its volume and angle fix its size. ${v.inM ? 'This angle lies in the window of 45–60° that MicroChemicals calls optimal, provided the water angle on the resist film is the same.' : 'MicroChemicals calls 45–60° optimal, provided the water angle on the resist film is the same.'} A goniometer reads the angle from the side instead.` },
      { name: 'How strongly water is held', view: 'right', caption: v => `W = γ(1 + cos θ) = ${mjS(v.Wad)}`, from: { theta: 39, V: 5 }, set: { theta: 77 }, duration: 2.5,
        ask: { q: 'W = γ(1 + cos θ) is the work needed to separate water from one square metre of the surface. How does W change when priming raises the angle from 39° to 77°?',
          options: ['It does not change: γ of water is the same', 'It falls by about 30 %', 'It falls by about 70 %'], correct: 1 },
        text: v => `At 39° the work is 129 mJ/m², at ${degS(v.theta)} it is ${mjS(v.Wad)}: about 30 % less. On a surface that water wets completely it would be 2γ = 146 mJ/m², as much as it takes to separate water from water. Priming makes the surface hold water less strongly; MicroChemicals describes the primed surface as water-repellent and well wetted by the resist. W here is for water, not for the resist: the adhesion of the dry resist film cannot be measured with a drop.` },
      { name: 'Poor adhesion in a wet etch', view: 'right', caption: v => `k = ${fmt.num(v.k, 1)}: undercut ${umS(v.e.u)} per side`, from: { k: 1, d: 500, W: 5 }, set: { k: 4 }, duration: 2.5,
        ask: { q: 'A 500 nm film is wet-etched under a 5 µm resist line. With good adhesion the etch goes 0.5 µm under each edge and 4 µm of contact remain. Now the etchant creeps along the interface four times faster than it etches the film. How much contact is left?',
          options: ['4 µm: the etched depth is the same', '3 µm', '1 µm'], correct: 2 },
        text: v => `The etch has gone ${umS(v.e.u)} under each edge, ${fmt.num(v.k, 0)} times the etched depth, and ${umS(v.e.contact)} of contact are left. The wall is a straight slope that ends on the quarter circle of the ideal etch (dashed). An isotropic etchant always undercuts by about the etched depth; an undercut much larger than that points to poor adhesion (MicroChemicals). The factor k is a free parameter of this page: no source ties it to a contact angle.` },
      { name: 'Keeping a narrow line', view: 'right', caption: v => (v.e.lifted ? 'No contact: the line lifts off' : `Contact ${umS(v.e.contact)} wide`), set: { k: 4, d: 500, W: 3 }, duration: 1,
        task: 'A 3 µm resist line on the same film has lost its contact: narrow structures lift off first. Keep the line and the etched depth of 500 nm, and lower the <b>Interface etch factor</b> until at least <b>1 µm</b> of contact is left.',
        goal: v => v.W === 3 && v.d >= 500 && !v.e.lifted && v.e.contact >= 1000 - 1e-6, solution: { k: 2 },
        text: v => `With k = ${fmt.num(v.k, 1)} the undercut is ${umS(v.e.u)} per side and ${v.e.lifted ? 'nothing' : umS(v.e.contact)} of the ${umS(v.Wn)} line still touches the film. In the cleanroom k is lowered by the preparation: a dehydration bake, HMDS from the vapour phase, a soft bake that is neither too cool nor too hot, and a hard bake at about 140 °C after development (MicroChemicals).` },
      { name: 'Your turn', caption: 'Waiting time and humidity change the angle', duration: 1,
        text: 'Switch to <b>Explore</b>. Find the etched depth at which a 2 µm line with k = 3 lifts off, and the size of a 1 µL drop at 80°. On the wafer the angle is not fixed: after a dehydration bake water adsorbs again, faster in humid air, so the wafer is coated as soon as it has cooled (MicroChemicals). In the Dallas measurement a vapour-primed wafer kept its angle for at least two weeks; a wafer primed by spinning on liquid HMDS had fallen from about 72° to 61° after three days.' },
    ],
  });
}());
