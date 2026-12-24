/* MOSFET: cross-section of an n-channel transistor (schematic) with the inversion channel and the depletion edge,
   below it the channel potential and the inversion charge along the channel (to scale), and on the right the output
   characteristic I_D(V_DS) and the transfer characteristic I_D(V_GS). Topic: fundamentals. */
(function () {
  const { C, fmt, MAT } = MFW;
  const FET = MFW_FET;
  const conc = c => `${fmt.sci(c, 1)} cm⁻³`;
  const volt = v => `${fmt.num(Math.abs(v) < 0.005 ? 0 : v, 2)} V`;
  const nm = x => `${fmt.sig(x, x < 10 ? 2 : 3)} nm`;
  const um = x => `${fmt.sig(x, x < 1 ? 2 : 3)} µm`;
  const UNITS = [['A', 1], ['mA', 1e-3], ['µA', 1e-6], ['nA', 1e-9]];
  const unitOf = I => UNITS.find(u => I >= u[1] * 0.9995) || UNITS[3];
  const amp = I => { if (I <= 0) return '0 µA'; const [u, f] = unitOf(I); return I < 1e-10 ? '< 0.1 nA' : `${fmt.sig(I / f, 3)} ${u}`; };
  const trim = x => String(+x.toPrecision(3)).replace('-', '−');
  // what the figure calls the state: v.rg is the model's regime, except that a drain voltage within one slider step of
  // V_Dsat counts as the onset of saturation ('onset') – the slider cannot be set to V_Dsat itself
  const PINCH_TOL = 0.01;
  const regimeName = v => ({ off: 'Off', linear: 'Linear region', onset: v.model === 'vsat' ? 'Saturation begins' : 'Pinch-off', saturation: 'Saturation' })[v.rg];
  const regimeText = v => ({
    off: 'no channel, V_GS is below V_T',
    linear: 'the channel reaches from source to drain',
    onset: v.model === 'vsat' ? 'V_DS is at V_Dsat, electrons just reach their saturation velocity at the drain' : 'V_DS is at V_Dsat, the channel charge just reaches zero at the drain',
    saturation: v.model === 'vsat' ? 'electrons reach their saturation velocity at the drain' : 'the channel is pinched off at the drain',
  })[v.rg];
  const regimeColor = v => ({ off: C.text, linear: C.teal, onset: C.gold, saturation: C.gold })[v.rg];
  const MODEL_SHORT = { simple: 'square law', bulk: 'with bulk charge', vsat: 'with velocity saturation' };
  // a tour question is waiting for its answer (tour only): 'vds' hides what lies beyond the drain voltage and the
  // saturation voltage, 'vgs' what other gate voltages would give; 'len' keeps both current axes at the range of the
  // channel length L_AFTER while the question about shortening the channel is open and answered, so that the curves
  // grow on fixed axes instead of the axes shrinking under them
  const quizOf = (v, w) => (w && w.mode === 'tour' ? v.quiz : 'none');

  // ---------------------------------------------------------- layout (scene units, 4:3 frame: x ±7.11, y ±5.33)
  const XL0 = -6.75, XL1 = -0.75;                               // left column
  const XS0 = XL0 + 0.2, XC0 = -5.5, XC1 = -2.0, XD1 = XL1 - 0.2;   // source well | channel | drain well
  const YSURF = 3.0, YBODY = 0.95, YOX = YSURF + 0.16, YGATE = YOX + 0.52, WELL = 0.62;
  const KD = 0.28;                                              // drawn depletion depth per √V (schematic)
  const AY0 = -4.2, AH = 3.55;                                  // plot along the channel
  const PX = 1.25, PW = 5.2;                                    // plots on the right
  const OY0 = 1.2, OH = 2.9, TY0 = -4.2, TH = 2.9;
  const VMAX = 5;
  const T_TITLE = 0.24, T_KEY = 0.2, T_TICK = 0.2, T_LAB = 0.2, T_FOOT = 0.18;
  const DASH = [0.07, 0.07], DOT = [0.03, 0.06], LONG = [0.2, 0.08];
  const I_LIST = [-9, -8, -7, -6, -5, -4, -3, -2, -1, 0].flatMap(e => [1, 1.5, 2, 3, 4, 6, 8].map(m => +(m * 10 ** e).toPrecision(2))).concat([10]);
  const FAMILY = [5, 4, 3, 2, 1];
  const L_AFTER = 1;                                            // µm, see quizOf

  MFW.widget('#app', {
    title: 'MOSFET',
    aspect: 4 / 3,
    alt: v => `n-channel MOSFET, channel ${um(v.L)} long and ${um(v.W)} wide, ${nm(v.tox)} of gate oxide, p-type body with ${conc(v.N)}, model: ${MODEL_SHORT[v.model]}. Threshold voltage ${volt(v.d.VT)}. At a gate voltage of ${volt(v.VGS)} and a drain voltage of ${volt(v.VDS)} the transistor is ${{ off: 'off', linear: 'in the linear region', onset: v.model === 'vsat' ? 'at the onset of saturation' : 'at pinch-off, the onset of saturation', saturation: 'in saturation' }[v.rg]}: drain current ${amp(v.a.Id)}${v.a.regime === 'off' ? '' : `, saturation voltage ${volt(v.a.Vdsat)}`}.`,
    source: 'Drain current of the gradual-channel model, I<sub>D</sub> = (W/L)·µ<sub>n</sub>C<sub>ox</sub>·(V<sub>GS</sub> − V<sub>T</sub> − mV<sub>DS</sub>/2)·V<sub>DS</sub> up to V<sub>Dsat</sub>, bulk-charge factor m, body effect, velocity saturation (v<sub>sat</sub> = 8 × 10⁶ cm/s) and the surface mobility µ<sub>n</sub> = 540 cm²/Vs / (1 + (ℰ/0.9 MV/cm)<sup>1.85</sup>): C. Hu, <i>Modern Semiconductor Devices for Integrated Circuits</i>, 2010, ch. 6 (eqs. 6.3.7, 6.4.8, 6.5.2, 6.6.4–6.6.7, 6.9.3, 6.9.10). Threshold voltage and C<sub>ox</sub> from the model of “MOS capacitor” (n⁺ poly-Si gate, no oxide charge). No current below V<sub>T</sub>, no channel-length modulation. The plot along the channel is to scale; the cross-section is schematic.',
    freeText: v => `Explore – ${regimeName(v)}: ${regimeText(v).replace(/_(\w+)/g, '<sub>$1</sub>')}. Move the <b>Gate voltage</b> through V<sub>T</sub> = ${volt(v.d.VT)} and the <b>Drain voltage</b> through V<sub>Dsat</sub>, then change oxide, doping, length and width and watch both characteristics.`,

    params: {
      VGS: { value: 2, min: 0, max: VMAX, step: 0.01, label: 'Gate voltage <i>V</i>_{GS}', format: volt },
      VDS: { value: 3, min: 0, max: VMAX, step: 0.01, label: 'Drain voltage <i>V</i>_{DS}', format: volt },
      tox: { value: 10, min: 5, max: 50, log: true, label: 'Oxide thickness <i>t</i>_{ox}', format: nm },
      N: { value: 1e17, min: 1e15, max: 1e18, log: true, label: 'Doping of the body <i>N</i>_A', format: conc },
      L: { value: 2, min: 0.1, max: 20, log: true, label: 'Channel length <i>L</i>', format: um },
      W: { value: 10, min: 1, max: 100, log: true, label: 'Channel width <i>W</i>', format: um },
      VSB: { value: 0, min: 0, max: 5, step: 0.05, label: 'Source–body voltage <i>V</i>_{SB}', format: volt },
      model: { value: 'simple', label: 'Model', options: { simple: 'Square law (m = 1)', bulk: 'With bulk charge (m > 1)', vsat: 'With bulk charge and velocity saturation' } },
      quiz: { value: 'none', hidden: true, options: { none: 'none', vds: 'beyond the drain voltage hidden', vgs: 'other gate voltages hidden', len: 'current axes held at the range of the 1 µm channel' } },
    },

    derived: v => {
      const o = { N: v.N, tox: v.tox, L: v.L, W: v.W, Vsb: v.VSB };
      const d = FET.device({ ...o, model: v.model }), ds = v.model === 'simple' ? d : FET.device({ ...o, model: 'simple' });
      const ch = FET.channel(d, v.VGS, v.VDS, 60);
      const a = ch.a, rg = a.regime !== 'off' && v.VDS > 0 && Math.abs(v.VDS - a.Vdsat) < PINCH_TOL ? 'onset' : a.regime;
      return { d, ds, a, rg, ch, pt: FET.punch(d, v.VDS) };
    },

    draw(p, v, w) {
      const d = v.d, a = v.a, quiz = quizOf(v, w), on = a.regime !== 'off', sat = a.regime === 'saturation';
      const refined = v.model !== 'simple';

      // ---------------------------------------------------------- heading
      p.text(regimeName(v), XL0, 5.02, { size: 0.32, bold: true, color: regimeColor(v) });
      p.text(`I_D = ${amp(a.Id)}`, XL1, 5.02, { size: 0.26, bold: true, color: C.text, align: 'right' });
      p.text(`V_T = ${volt(d.VT)},  V_{GS} − V_T = ${volt(a.Vov)},  ${!on ? 'no channel' : quiz === 'vds' ? 'V_{Dsat} = ?' : `V_{Dsat} = ${volt(a.Vdsat)}`}`, XL0, 4.66, { size: T_LAB, color: C.text });

      // ---------------------------------------------------------- cross-section (schematic)
      p.box(XL0, YBODY, XL1, YSURF, { fill: MAT.si.fill, stroke: MAT.si.stroke, width: 1.5, noOcc: true });
      for (const [x1, x2] of [[XS0, XC0], [XC1, XD1]]) {
        p.box(x1, YSURF - WELL, x2, YSURF, { fill: MAT.ndoped.fill, stroke: MAT.ndoped.stroke, width: 1.5, noOcc: true });
        p.box(x1 + 0.22, YSURF, x2 - 0.22, YSURF + 0.36, { fill: MAT.metal.fill, stroke: MAT.metal.stroke, width: 1.5, noOcc: true });
        p.text('n⁺', (x1 + x2) / 2, YSURF - WELL / 2, { size: T_LAB, color: C.text, align: 'center' });
      }
      p.box(XC0, YSURF, XC1, YOX, { fill: MAT.sio2.fill, stroke: MAT.sio2.stroke, width: 1.2, noOcc: true });
      p.box(XC0, YOX, XC1, YGATE, { fill: MAT.poly.fill, stroke: MAT.poly.stroke, width: 1.5, noOcc: true });
      p.text(`L = ${um(v.L)}`, (XC0 + XC1) / 2, (YOX + YGATE) / 2, { size: T_LAB, color: C.text, align: 'center' });
      p.arrow(XC0 + 1.0, (YOX + YGATE) / 2, XC0 + 0.08, (YOX + YGATE) / 2, { color: C.text, width: 1.6, head: 0.12, noOcc: true });
      p.arrow(XC1 - 1.0, (YOX + YGATE) / 2, XC1 - 0.08, (YOX + YGATE) / 2, { color: C.text, width: 1.6, head: 0.12, noOcc: true });
      p.text('S: 0 V', XC0 - 0.2, YSURF + 0.62, { size: T_LAB, color: C.text, align: 'right' });
      p.text(`G: ${volt(v.VGS)}`, (XC0 + XC1) / 2, YGATE + 0.22, { size: T_LAB, color: C.text, align: 'center' });
      p.text(`D: ${volt(v.VDS)}`, XC1 + 0.2, YSURF + 0.62, { size: T_LAB, color: C.text });
      // edge of the depletion layer: around the wells and under the gate, depth ∝ √(band bending)
      { const ch = v.ch, dep = psi => KD * Math.sqrt(Math.max(0, psi));
        const yS = YSURF - WELL - dep(d.psi), yD = YSURF - WELL - dep(d.psi + v.VDS), psi0 = on ? null : FET.surfacePot(d, v.VGS);
        const pts = [[XL0, yS], [XC0 - 0.02, yS]];
        const n = ch.x.length - 1, x0 = XC0 + 0.3, x1 = XC1 - 0.3;
        for (let i = 0; i <= n; i++) pts.push([x0 + (x1 - x0) * i / n, YSURF - dep(on ? d.psi + ch.V[i] : psi0)]);
        pts.push([XC1 + 0.02, yD], [XL1, yD]);
        p.clip(XL0, YBODY, XL1, YSURF, () => p.path(pts, { color: C.greyB, width: 1.6, dash: DASH })); }
      // inversion channel: thickness drawn ∝ √(charge), schematic
      if (on) {
        const ch = v.ch, top = [], bot = [], n = ch.x.length - 1;
        for (let i = 0; i <= n; i++) {
          const x = XC0 + (XC1 - XC0) * i / n, t = 0.2 * Math.sqrt(Math.min(1, ch.Q[i] / d.Cox / 4));
          top.push([x, YSURF]); bot.push([x, YSURF - t]);
        }
        p.polygon(top.concat(bot.reverse()), { fill: C.blue, stroke: null, noOcc: true });
      }
      p.text(!on ? 'no channel: only a depletion layer' : v.rg === 'onset' ? (v.model === 'vsat' ? 'electrons just reach v_{sat} at the drain end' : 'channel just pinched off at the drain end') : sat ? (v.model === 'vsat' ? 'electrons at v_{sat} at the drain end' : 'channel pinched off at the drain end') : 'channel open from source to drain', (XL0 + XL1) / 2, YBODY + 0.24, { size: T_LAB, color: C.text, align: 'center' });
      p.text(`p-type body ${conc(v.N)} at ${volt(-v.VSB)}, oxide ${nm(v.tox)}, W = ${um(v.W)}`, XL0, YBODY - 0.2, { size: T_FOOT, color: C.muted });
      p.text('Schematic, not to scale. Blue: channel. Dashed: depletion edge.', XL0, YBODY - 0.46, { size: T_FOOT, color: C.muted });

      // ---------------------------------------------------------- along the channel (to scale)
      const axA = p.axes({ x: XC0, y: AY0, w: XC1 - XC0, h: AH, xr: [0, 1], yr: [0, 6], xticks: [0, 0.5, 1], yticks: [0, 2, 4, 6], grid: true, size: T_TICK,
        xfmt: x => (x === 0 ? '0' : x === 1 ? 'L' : 'L/2'), yfmt: y => fmt.num(y, 0), xlabel: 'position along the channel' }).draw();
      p.text('along the channel, in volts (to scale)', XL0, AY0 + AH + 0.66, { size: T_TITLE, color: C.greyA, bold: true });
      { let x = XL0; const y = AY0 + AH + 0.3;
        for (const k of [{ label: 'potential V(x)', color: C.gold }, { label: 'charge |Q_{inv}|/C_{ox}', color: C.blue, dash: LONG }]) {
          p.line(x, y, x + 0.42, y, { color: k.color, width: 2.6, dash: k.dash, noOcc: true });
          p.text(k.label, x + 0.5, y, { size: T_KEY, color: C.text }); x += 0.5 + p.measure(k.label.replace(/[_{}]/g, ''), T_KEY) + 0.25;
        } }
      p.clip(axA.x, axA.y, axA.x + axA.w, axA.y + axA.h + 0.02, () => {
        axA.curve(v.ch.x, v.ch.Q.map(q => q / d.Cox), { color: C.blue, width: 3, dash: LONG });
        axA.curve(v.ch.x, v.ch.V, { color: C.gold, width: 3 });
        if (sat && v.VDS - a.Vdsat > 0.005) p.line(axA.X(1), axA.Y(a.Vdsat), axA.X(1), axA.Y(v.VDS), { color: C.gold, width: 3.4, noOcc: true });
      });
      // what the rest of the drain voltage does (beside the plot, at fixed height)
      { const drop = sat ? v.VDS - a.Vdsat : 0, al = sat && drop > 0.005 ? 1 : 0.001, x = XC1 + 0.14, y = AY0 + AH - 0.2;
        p.text('the rest,', x, y, { size: T_FOOT, color: C.gold, alpha: al });
        p.text(`${volt(drop)},`, x, y - 0.27, { size: T_FOOT, color: C.gold, alpha: al });
        p.text('drops at', x, y - 0.54, { size: T_FOOT, color: C.gold, alpha: al });
        p.text('the drain', x, y - 0.81, { size: T_FOOT, color: C.gold, alpha: al }); }

      // ---------------------------------------------------------- current scales
      const scale = (key, need) => {
        const RT = w.nice(key, I_LIST, Math.max(need, 1e-9)), R = w.smooth(key, RT, { log: true }), [u, f] = unitOf(RT);
        return { R, u, yticks: [0, R / 2, R], yfmt: y => trim(y / R * RT / f) };
      };
      // both scales hold the curves of the selected model; the dashed square law may leave the plot (note between the plots)
      const ds = v.ds, dAx = quiz === 'len' && v.L > L_AFTER ? FET.device({ N: v.N, tox: v.tox, L: L_AFTER, W: v.W, Vsb: v.VSB, model: v.model }) : d;
      const iTop = Math.max(...FAMILY.map(g => FET.current(dAx, g, VMAX)));
      const sO = scale('io', 1.04 * iTop), sT = scale('it', 1.04 * Math.max(...FET.transfer(dAx, v.VDS, 0, VMAX, 50).I, 1e-3 * iTop));
      const veil = (ax, x0) => { if (ax.x + ax.w - x0 > 2.2) p.text('after your answer', (x0 + ax.x + ax.w) / 2, ax.y + ax.h * 0.6, { size: T_KEY, color: C.muted, align: 'center', bg: true }); };

      // ---------------------------------------------------------- output characteristic
      const axO = p.axes({ x: PX, y: OY0, w: PW, h: OH, xr: [0, VMAX], yr: [0, sO.R], xticks: [0, 1, 2, 3, 4, 5], yticks: sO.yticks, yfmt: sO.yfmt, grid: true, size: T_TICK,
        xfmt: x => fmt.num(x, 0), xlabel: 'drain voltage V_{DS} (V)' }).draw();
      p.text(`output: I_D (${sO.u}) against V_{DS}`, PX, 5.02, { size: T_TITLE, color: C.greyA, bold: true });
      const keyRow = (y, list) => { let x = PX + PW;
        for (const k of list.slice().reverse()) { x -= p.measure(k.label.replace(/[_{}]/g, ''), T_KEY); p.alpha(k.a === undefined ? 1 : k.a, () => { p.text(k.label, x, y, { size: T_KEY, color: C.text }); p.line(x - 0.5, y, x - 0.1, y, { color: k.color, width: k.width || 2.6, dash: k.dash, noOcc: true }); }); x -= 0.5 + 0.28; } };
      keyRow(4.7, [{ label: `V_{GS} = ${volt(v.VGS)}`, color: C.teal }, { label: 'V_{GS} = 1 … 5 V', color: C.grey, width: 1.6 }]);
      keyRow(4.4, [{ label: 'square law', color: C.greyB, dash: DASH, a: refined ? 1 : 0.001 }, { label: 'saturation begins', color: C.gold, dash: DOT }]);
      const outTo = quiz === 'vds' ? Math.min(axO.x + axO.w, Math.max(axO.x, axO.X(v.VDS))) : axO.x + axO.w;
      const fam = quiz !== 'vds' && quiz !== 'vgs';
      p.clip(axO.x, axO.y, axO.x + axO.w, axO.y + axO.h, () => {
        if (fam && iTop > 0) {
          for (const g of FAMILY) { const c = FET.output(d, g, 0, VMAX, 100); axO.curve(c.V, c.I, { color: C.grey, width: 1.6 }); }
          // where saturation begins: the points (V_Dsat, I_Dsat) for every gate voltage
          const lx = [], ly = [];
          for (let i = 0; i <= 120; i++) { const b = FET.at(d, d.VT + (VMAX + 1 - Math.min(0, d.VT)) * i / 120, VMAX + 2); lx.push(b.Vdsat); ly.push(b.Idsat); }
          axO.curve(lx, ly, { color: C.gold, width: 2, dash: DOT });
        }
        axO.vline(v.VDS, { color: C.yellow, width: 1.6, dash: null });
      });
      p.clip(axO.x, axO.y, outTo, axO.y + axO.h, () => {
        if (refined) { const c = FET.output(ds, v.VGS, 0, VMAX, 200); axO.curve(c.V, c.I, { color: C.greyB, width: 1.8, dash: DASH }); }
        const c = FET.output(d, v.VGS, 0, VMAX, 200); axO.curve(c.V, c.I, { color: C.teal, width: 3.2 });
      });
      if (quiz === 'vds') veil(axO, outTo);
      axO.dot(v.VDS, Math.min(a.Id, sO.R), { color: C.teal, r: 0.08 });
      // gate voltages of the family, beside the right end of each curve
      { let last = Infinity;
        for (const g of FAMILY) {
          const I = FET.current(d, g, VMAX), y = axO.Y(I), show = fam && I > 0 && I <= sO.R && last - y >= 0.27 && y - axO.y >= 0.14;
          if (show) { p.text(`${g} V`, PX + PW + 0.17, y, { size: T_FOOT, color: C.muted }); last = y; }
        } }

      p.text(`square law (dashed) at these voltages: ${amp(FET.current(ds, v.VGS, v.VDS))}`, PX, -0.1, { size: T_FOOT, color: C.greyA, alpha: refined && fam ? 1 : 0.001 });

      // ---------------------------------------------------------- transfer characteristic
      const axT = p.axes({ x: PX, y: TY0, w: PW, h: TH, xr: [0, VMAX], yr: [0, sT.R], xticks: [0, 1, 2, 3, 4, 5], yticks: sT.yticks, yfmt: sT.yfmt, grid: true, size: T_TICK,
        xfmt: x => fmt.num(x, 0), xlabel: 'gate voltage V_{GS} (V)' }).draw();
      p.text(`transfer: I_D (${sT.u}) against V_{GS} at V_{DS} = ${volt(v.VDS)}`, PX, TY0 + TH + 0.62, { size: T_TITLE, color: C.greyA, bold: true });
      const trTo = quiz === 'vgs' ? Math.min(axT.x + axT.w, Math.max(axT.x, axT.X(v.VGS))) : axT.x + axT.w;
      const vtIn = d.VT > 0.02 && d.VT < VMAX - 0.02;
      p.clip(axT.x, axT.y, axT.x + axT.w, axT.y + axT.h, () => {
        if (vtIn) axT.vline(d.VT, { color: C.greyB, width: 1.3, dash: DOT });
        axT.vline(v.VGS, { color: C.yellow, width: 1.6, dash: null });
      });
      p.clip(axT.x, axT.y, trTo, axT.y + axT.h, () => {
        if (refined) { const c = FET.transfer(ds, v.VDS, 0, VMAX, 200); axT.curve(c.V, c.I, { color: C.greyB, width: 1.8, dash: DASH }); }
        const c = FET.transfer(d, v.VDS, 0, VMAX, 200); axT.curve(c.V, c.I, { color: C.purple, width: 3.2 });
      });
      if (quiz === 'vgs') veil(axT, trTo);
      axT.dot(v.VGS, Math.min(a.Id, sT.R), { color: C.purple, r: 0.08 });
      p.text(vtIn ? 'V_T' : d.VT <= 0.02 ? 'V_T ≤ 0: on at V_{GS} = 0' : 'V_T > 5 V: stays off', vtIn ? axT.X(d.VT) : PX + 0.1, TY0 + TH + 0.2, { size: T_LAB, color: C.greyA, align: vtIn ? 'center' : 'left' });
    },

    readout: (v, w) => {
      const d = v.d, a = v.a, on = a.regime !== 'off', hide = quizOf(v, w) === 'vds';
      const [ku, kf] = unitOf(a.k);
      return MFW.chars([
        ['drain current', 'I<sub>D</sub>', amp(a.Id), undefined, { hl: true, f: `${regimeName(v)}: ${regimeText(v).replace(/_(\w+)/g, '<sub>$1</sub>')}` }],
        ['threshold voltage', 'V<sub>T</sub>', volt(d.VT), undefined, { f: `V<sub>FB</sub> + 2φ<sub>F</sub> + γ√(2φ<sub>F</sub> + V<sub>SB</sub>) = ${fmt.num(d.Vfb, 2)} + ${fmt.num(2 * d.phiF, 2)} + ${fmt.num(d.gamma * Math.sqrt(d.psi), 2)} V` }],
        ['overdrive', 'V<sub>GS</sub> − V<sub>T</sub>', volt(a.Vov)],
        hide ? ['saturation voltage', 'V<sub>Dsat</sub>', '?', undefined, { note: 'predict it first' }]
          : ['saturation voltage', 'V<sub>Dsat</sub>', on ? volt(a.Vdsat) : '–', on ? undefined : '', { f: v.model === 'vsat' ? `1/V<sub>Dsat</sub> = m/(V<sub>GS</sub> − V<sub>T</sub>) + 1/(ℰ<sub>sat</sub>L); ℰ<sub>sat</sub>L = ${fmt.sig(a.EL, 3)} V` : v.model === 'bulk' ? '(V<sub>GS</sub> − V<sub>T</sub>)/m' : 'V<sub>GS</sub> − V<sub>T</sub>' }],
        ['surface mobility of the electrons', 'µ<sub>n</sub>', `${fmt.sig(a.mu, 3)} cm²/Vs`, undefined, { f: `mean field across the inversion layer ${fmt.sig(a.Eeff / 1e6, 2)} MV/cm`, ...(a.inFit && a.inDoping ? {} : { note: !a.inDoping && !a.inFit ? 'outside the measured fields and body dopings' : a.inFit ? 'body lighter than the measured 6 × 10¹⁶ cm⁻³' : 'outside the measured 0.2–1.8 MV/cm' }) }],
        ['oxide capacitance', 'C<sub>ox</sub>', `${fmt.sig(d.Cox * 1e9, 3)} nF/cm²`, undefined, { f: 'ε<sub>ox</sub>/t<sub>ox</sub>' }],
        ['gain factor', 'µ<sub>n</sub>C<sub>ox</sub>W/L', `${fmt.sig(a.k / kf, 3)} ${ku}/V²`],
        ['bulk-charge factor', 'm', fmt.num(d.mBulk, 2), '', { f: '1 + ε<sub>s</sub>/(W<sub>dmax</sub>C<sub>ox</sub>)', ...(v.model === 'simple' ? { note: 'not used: m = 1' } : {}) }],
        ['field in the gate oxide', 'ℰ<sub>ox</sub>', `${fmt.sig(a.Eox / 1e6, 2)} MV/cm`, undefined, a.Eox > FET.EOX_LIFE ? { warn: true, note: 'above 7 MV/cm: no oxide lasts ten years' } : { f: 'at the source end' }],
        ['depletion widths at source and drain', 'W<sub>S</sub> + W<sub>D</sub>', um(v.pt.ws + v.pt.wd), undefined, v.pt.through ? { warn: true, note: 'reach L: punch-through, the model fails' } : { f: 'rough check against L' }],
      ]);
    },

    steps: [
      { name: 'Capacitor with two contacts', caption: 'A MOS capacitor between two n⁺ regions: the gate switches the channel', set: { VGS: 2, VDS: 0.1, tox: 10, N: 1e17, L: 2, W: 10, VSB: 0, model: 'simple', quiz: 'none' }, duration: 1,
        text: v => `Take the MOS capacitor and put an n⁺ region on each side of the gate: source and drain. Below the threshold voltage, V<sub>T</sub> = ${volt(v.d.VT)} for this oxide and doping, the p-type body separates them and no current flows. Above it the inversion layer joins them: a sheet of electrons, C<sub>ox</sub>·(V<sub>GS</sub> − V<sub>T</sub>) per area, that the source supplies at once. With a small drain voltage this sheet is a resistor, and ${amp(v.a.Id)} flow at V<sub>DS</sub> = ${volt(v.VDS)}. The lower left plot follows the channel from source to drain; the two plots on the right are the two characteristics measured on every transistor.` },
      { name: 'Threshold', view: 0.88, caption: v => `V_{GS} = ${volt(v.VGS)}: I_D = ${amp(v.a.Id)}`, set: { VGS: 0, VDS: 0.1, tox: 10, N: 1e17, L: 2, W: 10, VSB: 0, model: 'simple', quiz: 'none' }, duration: 1,
        task: 'Raise the <b>Gate voltage</b> until the drain current reaches 50 µA (± 3 µA).',
        goal: v => Math.abs(v.a.Id - 50e-6) <= 3e-6, solution: { VGS: 0.98 },
        text: v => `Up to V<sub>T</sub> = ${volt(v.d.VT)} nothing flows in this model. Beyond it every extra volt on the gate adds the same charge to the channel, so at a small drain voltage the current rises along a nearly straight line: I<sub>D</sub> ≈ (W/L)·µ<sub>n</sub>C<sub>ox</sub>·(V<sub>GS</sub> − V<sub>T</sub>)·V<sub>DS</sub> = ${amp(v.a.Id)} at V<sub>GS</sub> = ${volt(v.VGS)}. Extrapolating this line back to zero current is how V<sub>T</sub> is read from a measured transfer curve. The line bends because a stronger gate field holds the electrons closer to the oxide interface, where they scatter more: µ<sub>n</sub> = ${fmt.sig(v.a.mu, 3)} cm²/Vs here.` },
      { name: 'Drain voltage', view: 'right', caption: v => `V_{DS} = ${volt(v.VDS)}: I_D = ${amp(v.a.Id)}`, from: { VGS: 2, VDS: 0.1, tox: 10, N: 1e17, L: 2, W: 10, VSB: 0, model: 'simple', quiz: 'vds' }, set: { VDS: 3, quiz: 'none' }, duration: 3,
        ask: { q: v => `At V<sub>GS</sub> = 2 V and V<sub>DS</sub> = 0.1 V the channel carries ${amp(v.a.Id)}. The drain voltage is now raised to 3 V. What does the current do?`,
          options: ['It rises thirtyfold: the channel is a resistor', 'It rises at first, then levels off', 'It rises, then falls again: the drain repels the electrons'], correct: 1 },
        text: v => `The channel potential rises from 0 V at the source to V<sub>DS</sub> at the drain (solid curve, lower left; on a phone, swipe the figure). The charge at each point is set by the voltage between the gate and the channel below it, so it thins towards the drain (dashed curve). At V<sub>DS</sub> = V<sub>GS</sub> − V<sub>T</sub> = ${volt(v.a.Vdsat)} it reaches zero at the drain: pinch-off. From there on the current stays at ${amp(v.a.Id)}, far below thirty times the first value.` },
      { name: 'Pinch-off', caption: v => `V_{DS} = ${volt(v.VDS)}, V_{Dsat} = ${volt(v.a.Vdsat)}`, set: { VGS: 2, VDS: 0.5, tox: 10, N: 1e17, L: 2, W: 10, VSB: 0, model: 'simple', quiz: 'none' }, duration: 1,
        task: 'Set the <b>Drain voltage</b> to the saturation voltage: the dashed charge curve in the lower left plot must just reach zero at the drain (V<sub>Dsat</sub> ± 0.03 V).',
        goal: v => v.a.Vov > 0 && Math.abs(v.VDS - v.a.Vdsat) <= 0.03, solution: { VDS: 1.66 },
        text: v => `At V<sub>DS</sub> = ${volt(v.VDS)} the channel holds ${v.a.QinvS > 0 ? fmt.num(100 * v.a.QinvD / v.a.QinvS, 0) : '0'} % of its source-end charge at the drain end. Pinch-off does not stop the current. The electrons that arrive at the end of the channel are pulled through the depleted region into the drain, as in a reverse-biased junction. Any drain voltage above V<sub>Dsat</sub> = ${volt(v.a.Vdsat)} drops across that short region, the channel in front of it keeps its potential and its charge, and so the current keeps its value: I<sub>Dsat</sub> = (W/2L)·µ<sub>n</sub>C<sub>ox</sub>·(V<sub>GS</sub> − V<sub>T</sub>)² = ${amp(v.a.Idsat)}.` },
      { name: 'Gate voltage', view: 'right', caption: v => `V_{GS} = ${volt(v.VGS)}: saturation from ${volt(v.a.Vdsat)}`, from: { VGS: 2, VDS: 4, tox: 10, N: 1e17, L: 2, W: 10, VSB: 0, model: 'simple', quiz: 'vgs' }, set: { VGS: 3, quiz: 'none' }, duration: 2.5,
        ask: { q: 'With V<sub>GS</sub> = 2 V the current saturates from V<sub>DS</sub> = 1.66 V. The gate voltage is raised to 3 V. From which drain voltage does the current saturate now?',
          options: ['Still from 1.66 V: pinch-off depends on the drain voltage only', 'From 2.66 V: one volt more on the gate, one volt later', 'From 3 V: V_{Dsat} equals V_{GS}'], correct: 1 },
        text: v => { const a2 = FET.at(v.d, 2, v.VDS), sq = a2.Vov > 0 && v.a.Vov > 0 ? a2.Id * (v.a.Vov / a2.Vov) ** 2 : 0;
          return `Pinch-off needs the channel at the drain to come within V<sub>T</sub> of the gate, so V<sub>Dsat</sub> = V<sub>GS</sub> − V<sub>T</sub> = ${volt(v.a.Vdsat)}. The dotted curve in the output plot joins these points for all gate voltages. At a fixed mobility the saturation current grows with the square of the overdrive, because more gate voltage gives more charge and also allows more voltage along the channel. Here it is ${amp(v.a.Id)}${sq > 0 && v.a.Id < 0.995 * sq ? `, ${fmt.num(100 * (1 - v.a.Id / sq), 0)} % less than the square alone would give from the current at 2 V, because the mobility has fallen to ${fmt.sig(v.a.mu, 3)} cm²/Vs` : ` at a mobility of ${fmt.sig(v.a.mu, 3)} cm²/Vs`}.`; } },
      { name: 'Channel length', view: 'right', caption: v => `L = ${um(v.L)}: I_D = ${amp(v.a.Id)}`, from: { VGS: 2, VDS: 4, tox: 10, N: 1e17, L: 5, W: 10, VSB: 0, model: 'simple', quiz: 'len' }, set: { L: 1 }, duration: 2.5,
        ask: { q: 'A new lithography step shrinks the channel length from 5 µm to 1 µm. Width, oxide and voltages stay. What does the square law give for the saturation current?',
          options: ['The same: in saturation the current no longer depends on the channel', 'Five times more', 'Twenty-five times more'], correct: 1 },
        text: v => { const o = { N: v.N, tox: v.tox, W: v.W, Vsb: v.VSB, model: 'vsat' }, r = FET.current(FET.device({ ...o, L: 1 }), 2, 4) / FET.current(FET.device({ ...o, L: 5 }), 2, 4);
          return `The same voltage now drops along a fifth of the length, the field along the channel is five times stronger and the same charge moves five times faster: I<sub>D</sub> ∝ W/L, ${amp(v.a.Id)} at L = ${um(v.L)}. A larger current charges the next gate sooner, which is one reason for making channels short. The square law assumes that the electron velocity keeps growing with the field. It does not: it saturates near 8 × 10⁶ cm/s. With the bulk charge and velocity saturation included (the <b>Model</b> control), the step from 5 µm to 1 µm gives ${fmt.num(r, 1)} times the current instead of 5.`; } },
      { name: 'Body doping', caption: v => `N_A = ${conc(v.N)}: V_T = ${volt(v.d.VT)}`, set: { VGS: 2, VDS: 4, tox: 10, N: 1e17, L: 2, W: 10, VSB: 0, model: 'simple', quiz: 'none' }, duration: 1,
        task: 'A threshold of 0.34 V is too low for this circuit. Raise the <b>Doping of the body</b> until V<sub>T</sub> = 0.70 V (± 0.03 V).',
        goal: v => Math.abs(v.d.VT - 0.7) <= 0.03, solution: { N: 2.7e17 },
        text: v => `With ${conc(v.N)} the threshold is ${volt(v.d.VT)}: a more heavily doped body has more acceptor ions in its depletion layer, and the gate must balance them before any electrons gather. In production an implant under the gate does this job. It costs current, though. At the same V<sub>GS</sub> = ${volt(v.VGS)} the overdrive is ${volt(v.a.Vov)} and the transistor delivers ${amp(v.a.Id)}; with 10¹⁷ cm⁻³ it was 1.02 mA. A thinner oxide moves V<sub>T</sub> the other way and raises C<sub>ox</sub> as well.` },
      { name: 'Your turn', caption: 'Oxide, width, body bias and the two refinements', duration: 1,
        text: 'Now switch to <b>Explore</b>. Thin the oxide to 5 nm and compare current and threshold. Raise the source–body voltage and watch V<sub>T</sub> climb (body effect). Lower the doping to 10¹⁵ cm⁻³: V<sub>T</sub> turns negative and the transistor conducts at V<sub>GS</sub> = 0. The readout below then warns of punch-through, because the depletion layers of source and drain are wider than this channel is long: a lightly doped body needs a long channel. Set the doping back to 10¹⁷ cm⁻³, set <b>Model</b> to “With bulk charge and velocity saturation”, shorten the channel to 0.5 µm and compare with the dashed square law.' },
    ],
  });
}());
