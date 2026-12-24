/* Sputter yield: ions arriving at a target and the atoms they remove (left, schematic), the yield against the ion
   energy with measured points (top right) and against the angle of incidence (bottom right). Topic: thin films. */
(function () {
  const { C, fmt, MAT } = MFW;
  const SP = MFW_SPUTTER;
  const E_MIN = 10, E_MAX = 5e4, L_MIN = 1, L_MAX = Math.log10(E_MAX), TH_MAX = 85;
  const ion = v => SP.IONS[v.ion], tgt = v => SP.TARGETS[v.target];
  const MATKEY = { Cu: 'copper', Au: 'gold', Si: 'si' };
  const matOf = k => MAT[MATKEY[k] || 'metal'];

  const eV = E => { const k = E >= 999.5e6 ? 3 : E >= 999.5e3 ? 2 : E >= 999.5 ? 1 : 0; return `${fmt.sig(E / 1000 ** k, 3)} ${['eV', 'keV', 'MeV', 'GeV'][k]}`; };
  const yl = Y => (Y === 0 ? '0' : Y < 0.0995 ? fmt.sig(Y, 2) : Y < 9.995 ? fmt.num(Y, 2) : fmt.sig(Y, 3));
  const deg = a => `${fmt.num(a, Math.abs(a - Math.round(a)) < 1e-6 ? 0 : 1)}°`;
  const times = x => `${fmt.sig(x, 3)}`;
  const pct = x => `${fmt.num(100 * x, 0)} %`;
  const jf = J => `${fmt.sig(J, 2)} mA/cm²`;
  const rate = r => { const m = r * 60; return m === 0 ? '0 nm/min' : m >= 1000 ? `${fmt.sig(m / 1000, 3)} µm/min` : `${fmt.sig(m, 3)} nm/min`; };
  const atoms = n => `${n} atom${n === 1 ? '' : 's'}`;
  const an = s => `${/^[aeiou]/.test(s) ? 'an' : 'a'} ${s}`;
  const thMeas = v => (SP.MEAS_TH[v.target] || {})[v.ion];
  const measAngle = v => v.ion === SP.MEAS_ANGLE.ion && v.target === SP.MEAS_ANGLE.target && v.E >= 30000 && v.E <= 45000;

  // what the tour hides until it has been predicted (Explore shows everything)
  const quiz = (v, w) => (w && w.mode === 'tour' ? { lo: v.lo, hi: v.hi, ang: !!v.quizA } : { lo: L_MIN, hi: L_MAX, ang: false });
  const fullE = q => q.lo <= L_MIN + 1e-6 && q.hi >= L_MAX - 1e-6;

  // slow parts keep their last result: they depend on the pair, or on the pair and the energy, only
  const memo = fn => { let key = null, val; return (k, ...a) => { if (k !== key) { key = k; val = fn(...a); } return val; }; };
  const cheapestOf = memo((i, t) => SP.cheapest(i, t, E_MAX)), peakOf = memo((E, i, t) => SP.peak(E, i, t));
  const maxOf = memo((i, t) => { let b = 0, be = E_MIN; for (let k = 0; k <= 400; k++) { const E = E_MIN * (E_MAX / E_MIN) ** (k / 400), y = SP.yield0(E, i, t); if (y > b) { b = y; be = E; } } return { E: be, Y: b }; });

  // ---------------------------------------------------------- layout (scene units, 4:3 frame: x ±7.11, y ±5.33)
  const XL = -6.9, XR = -1.0, XI = -3.95;                          // left panel, point of impact
  const YS = -1.5, YB = -3.5, YTOP = 3.5;                          // target surface, lower edge of the target, top of the scene
  const AX = 0.95, AW = 5.9;                                       // both plots
  const EY = 1.2, EH = 2.7, AY = -4.3, AH = 3.58;
  const T_HEAD = 0.31, T_TITLE = 0.23, T_KEY = 0.2, T_TICK = 0.2, T_FOOT = 0.19;
  const DASH = [0.11, 0.08], DOT = [0.03, 0.06];
  const N_MAX = 120, N_POOL = 136;

  // fixed places for the sputtered atoms above the point of impact: directions follow a cosine law about the normal
  // (schematic), no two closer than 0.2; the n nearest are drawn, so a growing yield only adds atoms. The pool is
  // larger than the number drawn: places under the row of ions or under the label θ are passed over
  const SPOTS = (() => {
    let s = 11; const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    const out = [];
    for (let k = 0; out.length < N_POOL && k < 60000; k++) {
      const phi = Math.asin(2 * rnd() - 1), r = 0.55 + 4.6 * rnd() ** 0.8, x = XI + r * Math.sin(phi), y = YS + r * Math.cos(phi);
      if (x < XL + 0.15 || x > XR - 0.15 || y > YTOP || y < YS + 0.22 || Math.abs(x - XI) < 0.24) continue;      // not in the column of the ions at 0°
      if (out.some(q => Math.hypot(q[0] - x, q[1] - y) < 0.2)) continue;
      out.push([x, y, r]);
    }
    out.sort((a, b) => a[2] - b[2]);                                 // the cloud grows outwards from the point of impact
    return out;
  })();

  const S0 = { ion: 'Ar', target: 'Cu', E: 500, theta: 0, J: 1 };
  const L500 = Math.log10(500);
  const Y_ = (i, t, E, th = 0) => SP.yieldAt(E, th, SP.IONS[i], SP.TARGETS[t]);
  const measAt = (t, E) => (SP.MEASURED[t].find(m => m[0] === E) || [])[1];
  const BEST = SP.cheapest(SP.IONS.Ar, SP.TARGETS.Cu, E_MAX);
  const MA = SP.MEAS_ANGLE, MA_RATIO = th => { const r = MA.runs.filter(q => q[2] === th); return r.reduce((a, q) => a + q[3], 0) / r.length / MA.Y0; };
  const MA_BEST = MA.runs.reduce((a, q) => (q[3] > a[3] ? q : a))[2];          // angle of the highest measured yield

  MFW.widget('#app', {
    title: 'Sputter yield against ion energy, target and angle',
    aspect: 4 / 3,
    alt: v => `${v.ion} ions of ${eV(v.E)} on ${an(tgt(v).name)} target at ${deg(v.theta)} from the normal: ${v.Y > 0 ? `${yl(v.Y)} atoms removed per ion, ${eV(v.cost)} of ion energy per atom` : `no atom is removed, the energy is below the threshold of ${eV(v.Eth)}`}. At ${jf(v.J)} on its surface the target erodes at ${rate(v.rate)}.`,
    source: 'Yield at normal incidence: empirical formula of Y. Yamamura and H. Tawara, report NIFS-DATA-23 (1995), eqs. 15–22 and Table 1 (published as <i>At. Data Nucl. Data Tables</i> 62 (1996) 149). Angle of incidence: formula of Yamamura, Itikawa and Itoh as printed by M. W. Gorrilla et al., AIAA paper 2008-5094, eqs. 1–8, with one constant f<sub>s</sub> per target, back-calculated for this page from the NPL tables for argon and applied to all four gases (not published values). Measured yields in argon and measured thresholds: L. I. Maissel and R. Glang (eds.), <i>Handbook of Thin Film Technology</i> (1970), ch. 4 Table 2 and ch. 3 Table 1. Measured yields of copper against the angle: K. B. Cheney et al., report ARL 63-125 (1963), Appendix A. Atomic weights: IUPAC 2024; densities: NPL. The left panel is schematic; the two plots are to scale.',
    freeText: v => (v.Y > 0
      ? `Explore – ${v.ion}⁺ on ${tgt(v).name}: ${yl(v.Y)} atoms per ion at ${eV(v.E)}. Change the <b>Target</b> and the <b>Ion</b>, sweep the <b>Ion energy</b> through the threshold, and tilt the beam.`
      : `Explore – ${eV(v.E)} is below the threshold of ${eV(v.Eth)} for ${v.ion}⁺ on ${tgt(v).name}: nothing is sputtered. Raise the <b>Ion energy</b>.`),

    params: {
      target: { value: 'Cu', label: 'Target', options: Object.fromEntries(Object.entries(SP.TARGETS).map(([k, t]) => [k, `${k} – ${t.name}`])) },
      ion: { value: 'Ar', label: 'Ion', options: Object.fromEntries(Object.entries(SP.IONS).map(([k, i]) => [k, `${k}⁺ – ${i.name}, ${fmt.num(i.M, 0)} u`])) },
      E: { value: 500, min: E_MIN, max: E_MAX, log: true, label: 'Ion energy <i>E</i>', format: eV },
      theta: { value: 0, min: 0, max: TH_MAX, step: 1, label: 'Angle of incidence <i>θ</i> (from the normal)', format: deg },
      J: { value: 1, min: 0.01, max: 100, log: true, label: 'Ion current density <i>J</i> on the target', format: jf },
      lo: { value: L_MIN, min: L_MIN, max: L_MAX, hidden: true },         // tour only: the part of the energy curve shown, log₁₀(E/eV)
      hi: { value: L_MAX, min: L_MIN, max: L_MAX, hidden: true },
      quizA: { value: false, hidden: true },                              // tour only: the angle plot is covered
    },

    derived: v => {
      const i = ion(v), t = tgt(v), key = v.ion + v.target;
      const Eth = SP.threshold(i, t), Y0 = SP.yield0(v.E, i, t), angOK = SP.angValid(v.E, i, t), Emin = SP.eAngMin(i, t);
      const g = v.theta === 0 ? 1 : angOK ? SP.angular(v.theta, v.E, i, t) : NaN;
      const noAng = v.theta > 0 && !angOK && Y0 > 0;                       // angle set, but the factor is not modelled here
      const Y = Y0 === 0 ? 0 : noAng ? Y0 : Y0 * g;
      return { Eth, Y0, angOK, Emin, g, noAng, Y, n10: Math.round(10 * Y), cost: SP.energyPerAtom(v.E, Y), gam: SP.gamma(i, t),
        rate: SP.erosionRate(v.J, Y, t), cs: Math.cos(v.theta * Math.PI / 180), pk: peakOf(key + v.E, v.E, i, t), best: cheapestOf(key, i, t), top: maxOf(key, i, t) };
    },

    draw(p, v, w) {
      const i = ion(v), t = tgt(v), q = quiz(v, w), m = matOf(v.target);
      const th = v.theta * Math.PI / 180, sn = Math.sin(th), cs = Math.cos(th);

      // ---------------------------------------------------------- heading
      p.text(`${v.ion}⁺ → ${v.target}`, XL, 5.03, { size: T_HEAD, bold: true, color: C.blue });
      p.text(`${eV(v.E)}, ${deg(v.theta)} from the normal`, XR, 5.01, { size: 0.21, color: C.text, align: 'right' });
      p.text(v.Y > 0 ? `10 ions remove ${atoms(v.n10)}: Y = ${yl(v.Y)}${v.noAng ? ' (as at 0°)' : ''}` : `below the threshold of ${eV(v.Eth)}: no atom leaves`, XL, 4.62, { size: 0.23, bold: true, color: v.Y > 0 ? C.text : C.red });
      p.text(v.Y > 0 ? `ion energy per atom ${eV(v.cost)}; binding energy U_s = ${fmt.num(t.Us, 2)} eV` : `binding energy of a surface atom U_s = ${fmt.num(t.Us, 2)} eV`, XL, 4.27, { size: T_FOOT, color: C.text });

      // ---------------------------------------------------------- the target and what leaves it (schematic)
      p.box(XL, YB, XR, YS, { fill: m.fill, stroke: null, noOcc: true });
      p.line(XL, YS, XR, YS, { color: m.stroke, width: 2, noOcc: true });
      p.clip(XL, YB, XR, YTOP + 0.3, () => {
        // sputtered atoms: the first n places that are not under the row of ions or under the label θ
        const L = Math.min(4.3, (XI - XL - 0.25) / Math.max(sn, 1e-6)), aLab = (90 + v.theta / 2) * Math.PI / 180, xLab = XI + 1.02 * Math.cos(aLab), yLab = YS + 1.02 * Math.sin(aLab);
        const under = (x, y) => { const d = (y - YS) * cs - (x - XI) * sn; return (d > 0 && d < L + 0.2 && Math.abs((x - XI) * cs + (y - YS) * sn) < 0.23) || (v.theta > 0.5 && Math.hypot(x - xLab, y - yLab) < 0.27); };
        for (let k = 0, n = Math.min(v.n10, N_MAX); k < SPOTS.length && n > 0; k++) { const [x, y, r] = SPOTS[k], ux = (x - XI) / r, uy = (y - YS) / r;
          if (under(x, y)) continue;
          n--;
          p.line(x - 0.26 * ux, y - 0.26 * uy, x, y, { color: m.stroke, width: 1.3, alpha: 0.45, noOcc: true });      // a short tail: flying away from the point of impact
          p.circle(x, y, 0.075, { fill: m.stroke, stroke: null }); }
        // normal and angle
        p.line(XI, YS, XI, YS + 1.15, { color: C.greyB, width: 1.4, dash: DOT, noOcc: true });
        if (v.theta > 0.5) {
          p.arc(XI, YS, 0.8, 90, 90 + v.theta, { color: C.greyB, width: 1.4 });
          p.text('θ', xLab, yLab, { size: 0.21, color: C.text, align: 'center', bg: true });
        }
        // the beam: ten ions on a line at the angle θ, and its track inside the target
        const gap = (L - 0.75) / 9;
        p.line(XI - L * sn, YS + L * cs, XI - 0.22 * sn, YS + 0.22 * cs, { color: C.blue, width: 1.6, noOcc: true });
        p.arrow(XI - 0.6 * sn, YS + 0.6 * cs, XI - 0.03 * sn, YS + 0.03 * cs, { color: C.blue, width: 1.6, head: 0.2 });
        for (let k = 0; k < 10; k++) { const d = 0.75 + k * gap; p.circle(XI - d * sn, YS + d * cs, 0.1, { fill: C.blue, stroke: C.bg, width: 1.5 }); }
        p.line(XI, YS, XI + 0.75 * sn, YS - 0.75 * cs, { color: C.blue, width: 1.6, dash: DOT, noOcc: true });
        p.circle(XI + 0.86 * sn, YS - 0.86 * cs, 0.1, { fill: null, stroke: C.blue, width: 1.6 });
      });
      p.text(`${t.name} target`, XR - 0.12, YB + 0.24, { size: T_KEY, color: C.text, align: 'right', bg: true });
      if (v.n10 > N_MAX) p.text(`${v.n10 - N_MAX} more atoms not drawn`, XR, YTOP + 0.25, { size: T_FOOT, color: C.text, align: 'right', bg: true });
      p.text(`erosion ${rate(v.rate)} at ${jf(v.J)} on the target`, XL, -3.86, { size: 0.21, color: C.text });
      { let x = XL; const y = -4.3;
        for (const [fill, stroke, label] of [[C.blue, null, `ion (${v.ion}⁺)`], [m.stroke, null, `sputtered atom (${v.target})`], [null, C.blue, 'ion at rest']]) {
          p.circle(x + 0.1, y, 0.09, { fill, stroke, width: 1.6 }); p.text(label, x + 0.3, y, { size: T_KEY, color: C.text }); x += 0.3 + p.measure(label, T_KEY) + 0.3; } }
      p.text('Schematic: sizes, depths and directions are not to scale.', XL, -4.72, { size: T_FOOT, color: C.muted });

      // ---------------------------------------------------------- yield against ion energy (to scale)
      const Elo = 10 ** q.lo, Ehi = 10 ** q.hi, shown = E => E >= Elo * 0.999 && E <= Ehi * 1.001;
      const oblique = v.theta > 0 && v.angOK, c0 = oblique ? C.grey : C.gold;                 // c0: colour of the curve for 0°
      p.text('yield against ion energy (atoms per ion)', AX, 5.03, { size: T_TITLE, bold: true, color: C.greyA });
      const keyLine = (x, y, colr, dash, label, a = 1) => { p.alpha(a, () => { p.line(x, y, x + 0.42, y, { color: colr, width: 3, dash, noOcc: true }); p.text(label, x + 0.54, y, { size: T_KEY, color: C.text }); }); return x + 0.54 + p.measure(label, T_KEY) + 0.4; };
      { keyLine(AX, 4.62, C.gold, null, `${v.ion}⁺ → ${v.target} at ${deg(oblique ? v.theta : 0)}`);
        const x2 = keyLine(AX + 0.54 + p.measure(`${v.ion}⁺ → ${v.target} at 88°`, T_KEY) + 0.4, 4.62, C.grey, DASH, 'at 0°', oblique ? 1 : 0.001);      // fixed place: the angle's digits must not push it
        if (shown(v.Eth)) { p.line(x2, 4.49, x2, 4.75, { color: c0, width: 3, noOcc: true }); p.text('model threshold', x2 + 0.2, 4.62, { size: T_KEY, color: C.text }); } }
      const hasM = v.ion === 'Ar', tm = thMeas(v);
      { let x = AX; const y = 4.27;
        if (hasM) { p.circle(x + 0.21, y, 0.075, { fill: C.text, stroke: null }); p.text('measured at 0°', x + 0.54, y, { size: T_KEY, color: C.text }); x += 0.54 + p.measure('measured at 0°', T_KEY) + 0.4; }
        else { p.text('measured yields: for Ar⁺ only', x, y, { size: T_KEY, color: C.muted }); x += p.measure('measured yields: for Ar⁺ only', T_KEY) + 0.4; }
        if (tm && shown(tm)) { p.polygon([[x + 0.12, y - 0.09], [x + 0.3, y - 0.09], [x + 0.21, y + 0.1]], { fill: C.teal, stroke: null, noOcc: true }); p.text('measured threshold', x + 0.44, y, { size: T_KEY, color: C.text }); } }
      const axE = p.axes({ x: AX, y: EY, w: AW, h: EH, xr: [E_MIN, E_MAX], yr: [0.01, 200], xlog: true, ylog: true, grid: true, size: T_TICK,
        xticks: [10, 100, 1000, 10000], yticks: [0.01, 0.1, 1, 10, 100], xfmt: x => (x >= 1000 ? `${x / 1000} keV` : `${x} eV`), yfmt: y => String(y), xlabel: v.theta > 0 ? `ion energy E (tilted beam: modelled from ${eV(v.Emin)})` : 'ion energy E' }).draw();
      p.clip(axE.x, axE.y, axE.x + axE.w, axE.y + axE.h, () => {
        const pts = f => { const xs = [], ys = []; for (let k = 0; k <= 320; k++) { const E = Elo * (Ehi / Elo) ** (k / 320); xs.push(E); ys.push(f(E)); } return [xs, ys]; };
        if (Ehi > Elo * 1.01) {
          if (oblique) axE.curve(...pts(E => SP.yield0(E, i, t)), { color: C.grey, width: 2.2, dash: DASH });
          axE.curve(...pts(E => { const y0 = SP.yield0(E, i, t); return oblique ? (SP.angValid(E, i, t) ? y0 * SP.angular(v.theta, E, i, t) : NaN) : y0; }), { color: C.gold, width: 3.4 });
        }
        // where the tilted curve starts: the angular formula is not used below this energy
        if (oblique && shown(v.Emin)) { const y = SP.yieldAt(v.Emin * 1.0001, v.theta, i, t); if (y >= 0.01 && y <= 200) p.circle(axE.X(v.Emin), axE.Y(y), 0.075, { fill: C.bg, stroke: C.gold, width: 2 }); }
        axE.vline(v.E, { color: C.yellow, width: 1.6, dash: null });
        // threshold of the model: the curve for 0° is zero from here down (the axis ends at 0.01 atoms per ion)
        if (shown(v.Eth)) p.line(axE.X(v.Eth), EY, axE.X(v.Eth), EY + 0.32, { color: c0, width: 3, noOcc: true });
        if (tm && shown(tm)) { const x = axE.X(tm); p.polygon([[x - 0.09, EY + 0.02], [x + 0.09, EY + 0.02], [x, EY + 0.21]], { fill: C.teal, stroke: null, noOcc: true }); }
        if (hasM) for (const [E, y] of SP.MEASURED[v.target]) if (shown(E)) axE.dot(E, y, { color: C.text, r: 0.075 });
      });
      if (v.Y >= 0.01 && v.Y <= 200) axE.dot(v.E, v.Y, { color: C.gold, r: 0.09 });
      // covered parts of the curve
      { const xa = axE.X(Elo), xb = axE.X(Ehi), ym = EY + EH * 0.3;
        if (xa - AX > 2.3) p.text('after your prediction', (AX + xa) / 2, ym, { size: T_FOOT, color: C.muted, align: 'center', bg: true });
        if (AX + AW - xb > 2.3) p.text('after your prediction', (xb + AX + AW) / 2, ym, { size: T_FOOT, color: C.muted, align: 'center', bg: true }); }

      // ---------------------------------------------------------- yield against the angle, relative to normal incidence (to scale)
      const showM = measAngle(v) && !q.ang;
      p.text('yield against the angle', AX, 0.0, { size: T_TITLE, bold: true, color: C.greyA });
      { const x1 = keyLine(AX, -0.38, C.teal, null, 'model, Y(θ)/Y(0°)');
        p.alpha(showM ? 1 : 0.001, () => { p.circle(x1 + 0.1, -0.38, 0.075, { fill: C.text, stroke: null }); p.text(`measured at ${fmt.num(MA.Emin / 1000, 0)}–${fmt.num(MA.Emax / 1000, 1)} keV`, x1 + 0.3, -0.38, { size: T_KEY, color: C.text }); }); }
      const need = q.ang || !v.angOK ? 1.6 : Math.max(v.pk.factor, showM ? 4.1 : 0) * 1.06;
      const yMax = w.nice('ang', [2, 3, 4, 5, 6, 8, 10], need);
      const axA = p.axes({ x: AX, y: AY, w: AW, h: AH, xr: [0, 90], yr: [0, yMax], grid: true, size: T_TICK, nticks: 4,
        xticks: [0, 15, 30, 45, 60, 75, 90], xfmt: x => `${x}°`, xlabel: 'angle of incidence θ, from the surface normal' }).draw();
      if (q.ang) p.text('after your prediction', AX + AW / 2, AY + AH * 0.5, { size: T_FOOT, color: C.muted, align: 'center', bg: true });
      else if (!v.angOK) {
        p.text('not modelled this close to the threshold:', AX + AW / 2, AY + AH * 0.56, { size: T_FOOT, color: C.text, align: 'center', bg: true });
        p.text(`the angular formula is used from ${eV(v.Emin)}`, AX + AW / 2, AY + AH * 0.56 - 0.33, { size: T_FOOT, color: C.text, align: 'center', bg: true });
      } else {
        p.clip(axA.x, axA.y, axA.x + axA.w, axA.y + axA.h, () => {
          axA.hline(1, { color: C.greyB, width: 1.3, dash: DOT });
          axA.vline(v.theta, { color: C.yellow, width: 1.6, dash: null });
          axA.plot(a => SP.angular(a, v.E, i, t), { color: C.teal, width: 3.4, samples: 360 });
        });
        if (showM) for (const r of MA.runs) if (r[3] / MA.Y0 <= yMax) axA.dot(r[2], r[3] / MA.Y0, { color: C.text, r: 0.075 });      // outside the clip: the dots at 0° stay whole
        if (v.g <= yMax) axA.dot(v.theta, v.g, { color: C.teal, r: 0.09 });
        p.text(`largest: × ${times(v.pk.factor)} at ${deg(v.pk.theta)}`, AX + AW, 0.0, { size: T_KEY, color: C.teal, align: 'right' });
      }
    },

    readout: (v, w) => {
      const t = tgt(v), q = quiz(v, w), tm = thMeas(v), tour = !!(w && w.mode === 'tour');
      const hideTh = q.lo > Math.log10(Math.min(v.Eth, tm || v.Eth)) + 1e-6, later = { note: 'predict it first' };
      return MFW.chars([
        ['sputter yield', 'Y', v.Y > 0 ? `${yl(v.Y)} atoms per ion` : 'no atom leaves', undefined, { hl: true, split: false, f: `${v.ion}⁺ of ${eV(v.E)} on ${t.name} at ${deg(v.noAng ? 0 : v.theta)}` }],
        ['yield at normal incidence', 'Y(0°)', yl(v.Y0), ''],
        q.ang ? ['yield relative to normal incidence', 'Y(θ)/Y(0°)', '?', '', later]
          : ['yield relative to normal incidence', 'Y(θ)/Y(0°)', v.Y0 === 0 ? '–' : isFinite(v.g) ? times(v.g) : 'not modelled', '', { f: 'cos<sup>−f</sup>θ · exp[−Σ·(1/cos θ − 1)]' }],
        q.ang ? ['angle of the largest yield (model)', 'θ', '?', '', later]
          : ['angle of the largest yield (model)', 'θ', v.angOK ? `${deg(v.pk.theta)}, × ${times(v.pk.factor)}` : `modelled from ${eV(v.Emin)}`, undefined, { split: false }],
        ['constant of the angular formula', 'f<sub>s</sub>', fmt.num(t.fs, 2), '', { f: 'back-calculated for this page from the NPL tables for argon; applied to all four gases' }],
        hideTh ? ['threshold energy', 'E<sub>th</sub>', '?', '', later]
          : ['threshold energy', 'E<sub>th</sub>', `${eV(v.Eth)} in the model${tm ? `, ${tm} eV measured` : ''}`, undefined, { split: false }],
        ['largest energy transfer in one collision', 'γ', pct(v.gam), undefined, { f: `4M<sub>1</sub>M<sub>2</sub>/(M<sub>1</sub> + M<sub>2</sub>)², M<sub>1</sub> = ${fmt.num(ion(v).M, 1)} u, M<sub>2</sub> = ${fmt.num(t.M, 1)} u` }],
        ['ion energy per sputtered atom', 'E/Y', v.Y > 0 ? eV(v.cost) : '–', undefined, { f: `binding energy U<sub>s</sub> = ${fmt.num(t.Us, 2)} eV` }],
        !tour && ['lowest energy per atom at 0°', '', `${eV(v.best.cost)} at ${eV(v.best.E)}`, undefined, { split: false }],
        ['erosion rate of the target', 'v', rate(v.rate), undefined, { f: 'J·Y·M/(e·ρ·N<sub>A</sub>), J on the target surface' }],
        ['… under a beam of fixed cross-section', 'v·cos θ', rate(v.rate * v.cs), undefined, { f: 'J in the beam: a tilted target receives J·cos θ' }],
        v.noAng && { warn: `Below ${eV(v.Emin)} the angular formula is not used for this pair: the yield shown is the one for normal incidence.` },
      ]);
    },

    steps: [
      { name: 'Atoms per ion', caption: v => `Ten ${ion(v).name} ions of ${eV(v.E)} remove ${atoms(v.n10)} from ${tgt(v).name}`, set: { ...S0, lo: L500, hi: L500, quizA: true }, duration: 1,
        text: v => `In a sputtering system, ions from a plasma or from an ion gun are accelerated onto a plate of the film material, the target. An ion sets atoms inside the target in motion, and some of them leave through the surface and condense on the wafer. The sputter yield Y counts them: atoms removed per ion. Here ten ${ion(v).name} ions of ${eV(v.E)} remove ${atoms(v.n10)} of ${tgt(v).name}, Y = ${yl(v.Y)}. The two plots fill in as you make your predictions.` },
      { name: 'A threshold', view: 'right', caption: v => `${eV(v.E)}: ${v.Y > 0 ? `Y = ${yl(v.Y)}` : 'below the threshold, nothing leaves'}`, from: { ...S0, lo: L500, hi: L500, quizA: true }, set: { E: 12, lo: L_MIN }, duration: 2.5,
        ask: { q: v => `A ${tgt(v).name} atom is bound to the surface with U<sub>s</sub> = ${fmt.num(tgt(v).Us, 2)} eV. The ion energy is lowered from ${eV(v.E)} to 12 eV, still more than three times U<sub>s</sub>. What do the ions remove now?`,
          options: [`About ${fmt.num(S0.E / 12, 0)} times fewer atoms: the yield follows the energy`, 'Nothing: 12 eV is below a threshold', 'As many atoms as before: any energy above U_s is enough'], correct: 1 },
        text: v => `No atom leaves. The ion pushes atoms into the target; to come out, an atom has to be turned round by further collisions, and each of them costs energy. The model curve leaves the plot at 0.01 atoms per ion and reaches zero at ${eV(v.Eth)}, the tick on the energy axis; the threshold measured for ${ion(v).name} on ${tgt(v).name} is ${thMeas(v)} eV: ${fmt.num(thMeas(v) / tgt(v).Us, 1)} times the binding energy. Sputtering sources work far above it.` },
      { name: 'Ten times the energy', view: 'right', caption: v => `${eV(v.E)}: Y = ${yl(v.Y)}`, from: { ...S0, lo: L_MIN, hi: L500, quizA: true }, set: { E: 5000, hi: L_MAX }, duration: 2.5,
        ask: { q: v => `At ${eV(v.E)} the yield is ${yl(v.Y)}. The ion energy is raised tenfold, to 5 keV. What is the yield then?`,
          options: ['About ten times as large', 'About three times as large', 'Smaller: the ions go in too deep'], correct: 1 },
        text: v => `Y = ${yl(v.Y)} at ${eV(v.E)}: ${fmt.num(v.Y / Y_(v.ion, v.target, S0.E), 1)} times the yield at ${eV(S0.E)} for ${fmt.sig(v.E / S0.E, 2)} times the energy. A faster ion goes deeper, and atoms set in motion far below the surface do not get out. The curve flattens and has its maximum, ${yl(v.top.Y)}, near ${eV(v.top.E)}. The dots are yields measured with argon; the curve is a fit through the data of many laboratories, and one data set can differ from it by up to a factor of two.` },
      { name: 'Energy well spent', caption: v => `${eV(v.E)}: ${eV(v.cost)} of ion energy per atom`, set: { ...S0, E: 5000, lo: L_MIN, hi: L_MAX, quizA: true }, duration: 1,
        task: 'Each ion costs its energy. Find the <b>Ion energy</b> at which a sputtered atom costs the least (row “ion energy per sputtered atom”; within 2 % of the lowest value counts).',
        goal: v => v.ion === 'Ar' && v.target === 'Cu' && v.theta === 0 && v.cost <= 1.02 * v.best.cost, solution: { E: BEST.E },
        text: v => `At ${eV(v.E)} an atom costs ${eV(v.cost)}; the lowest cost for ${ion(v).name} on ${tgt(v).name} is ${eV(v.best.cost)} at ${eV(v.best.E)}, and at 5 keV it is ${eV(5000 / Y_(v.ion, v.target, 5000))}. Even the lowest cost is ${fmt.num(v.best.cost / tgt(v).Us, 0)} times the ${fmt.num(tgt(v).Us, 2)} eV that bind the atom, and most of the ion energy becomes heat in the target. For a glow discharge the <i>Handbook of Thin Film Technology</i> gives the same order: less than 1 % of the applied power goes into ejected material and secondary electrons, and about three quarters of the rest heats the target, which has to be cooled.` },
      { name: 'A harder target', caption: v => `${v.ion}⁺ → ${v.target} at ${eV(v.E)}: Y = ${yl(v.Y)}`, from: { ...S0, lo: L_MIN, hi: L_MAX, quizA: true }, set: { target: 'W' }, duration: 1.5,
        ask: { q: v => `Copper is replaced by tungsten. A tungsten atom is bound ${fmt.num(SP.TARGETS.W.Us / tgt(v).Us, 1)} times as strongly (${fmt.num(SP.TARGETS.W.Us, 1)} eV against ${fmt.num(tgt(v).Us, 2)} eV) and is ${fmt.num(SP.TARGETS.W.M / tgt(v).M, 1)} times as heavy. What happens to the yield at ${eV(v.E)}?`,
          options: ['It hardly changes', 'It falls to about a quarter', 'It rises: a heavy atom takes more of the ion’s energy'], correct: 1 },
        text: v => `Y = ${yl(Y_('Ar', 'W', S0.E))} against ${yl(Y_('Ar', 'Cu', S0.E))} for copper. The yield is inversely proportional to the binding energy, and an argon ion (40 u) hands less of its energy to a tungsten atom (184 u): at most ${pct(SP.gamma(SP.IONS.Ar, SP.TARGETS.W))} in one collision, against ${pct(SP.gamma(SP.IONS.Ar, SP.TARGETS.Cu))} for copper. The measured table has ${measAt('W', 600)} for tungsten and ${measAt('Cu', 600)} for copper at 600 eV.` },
      { name: 'A heavier ion', caption: v => `${v.ion}⁺ → ${v.target} at ${eV(v.E)}: Y = ${yl(v.Y)}`, from: { ...S0, target: 'Al', lo: L_MIN, hi: L_MAX, quizA: true }, set: { ion: 'Xe' }, duration: 1.5,
        ask: { q: v => `An aluminium target (27 u) under argon ions (40 u) of ${eV(v.E)}: Y = ${yl(v.Y)}. Argon is swapped for xenon (131 u), more than three times the mass at the same energy. What happens to the yield?`,
          options: ['It rises about threefold', 'It rises by about a fifth', 'It falls by about a fifth'], correct: 2 },
        text: () => `Y = ${yl(Y_('Xe', 'Al', S0.E))}, against ${yl(Y_('Ar', 'Al', S0.E))} with argon. In a head-on collision a particle hands over the fraction γ = 4M_1M_2/(M_1 + M_2)² of its energy: ${pct(SP.gamma(SP.IONS.Ar, SP.TARGETS.Al))} for argon on aluminium, ${pct(SP.gamma(SP.IONS.Xe, SP.TARGETS.Al))} for xenon. At this energy an ion works best on atoms of about its own mass. On tungsten (184 u) the order is the other way round: ${yl(Y_('Xe', 'W', S0.E))} with xenon, ${yl(Y_('Ar', 'W', S0.E))} with argon. At 5 keV xenon gives the higher yield on all twelve targets (on aluminium ${yl(Y_('Xe', 'Al', 5000))} against ${yl(Y_('Ar', 'Al', 5000))}). Argon is by far the most widely used gas for sputter deposition.` },
      { name: 'Tilting the beam', view: 'right', caption: v => `${deg(v.theta)} from the normal: ${times(v.g)} times the yield at 0°`, from: { ...S0, lo: L_MIN, hi: L_MAX, quizA: true }, set: { theta: 60, quizA: false }, duration: 2.5,
        ask: { q: v => `In a plasma the ions hit the target head-on. An ion gun can send them in at an angle. Argon on copper at ${eV(v.E)}: the beam is tilted to 60° from the normal. What happens to the yield per ion?`,
          options: ['It halves, like cos 60°', 'It stays the same: the ions have the same energy', 'It nearly doubles'], correct: 2 },
        text: v => `${times(v.g)} times the yield at normal incidence: Y = ${yl(v.Y)}. At a slant the ion loses its energy closer to the surface, and an atom needs less of a turn to come out. The model has its largest yield at ${deg(v.pk.theta)} and falls to zero at 90°, where the ions glance off. The erosion rate rises by the same factor, to ${rate(v.rate)}, because the slider <b>J</b> is the current density on the target surface. A beam of fixed cross-section is spread by the tilt over 1/cos ${deg(v.theta)} = ${fmt.num(1 / v.cs, 1)} times the area, so the current density on the surface falls and the depth eroded per time changes by the factor ${fmt.num(v.g * v.cs, 2)} only (${rate(v.rate * v.cs)}, the last row of the table).` },
      { name: 'Model and measurement', view: 'right', caption: v => `${deg(v.theta)}: model × ${times(v.g)}`, set: { ...S0, E: 37000, lo: L_MIN, hi: L_MAX, quizA: false }, duration: 1.5,
        task: 'Copper under argon ions of 37 keV, far above the energies of sputter deposition. Yields were measured there at five angles: the dots show them, divided by the measured yield at 0°. Tilt the beam with <b>Angle of incidence</b> to the angle of the highest measured yield (± 2°).',
        goal: v => measAngle(v) && Math.abs(v.theta - MA_BEST) <= 2, solution: { theta: MA_BEST },
        text: v => `At ${deg(v.theta)} the model gives ${times(v.g)} times the yield at 0°; the measurement at ${MA_BEST}° gave ${fmt.num(MA_RATIO(MA_BEST), 1)} times. Up to there the model stays within 5 % of the measured values. At 80° the model still rises, to ${fmt.num(SP.angular(80, v.E, ion(v), tgt(v)), 1)} times, while the measured yield has dropped to ${fmt.num(MA_RATIO(80), 1)} times. The formula is for a flat surface. A real target is rough, and ions that arrive almost parallel to it hit the flanks of its hills at a steeper angle or not at all.` },
      { name: 'Your turn', caption: 'Other targets, other ions', set: { theta: MA_BEST }, duration: 1,
        text: 'Now switch to <b>Explore</b>. Find the target that erodes fastest under argon of 500 eV, and the slowest. Compare neon and xenon on gold. Lower the energy on silicon until the angle plot goes blank, and read why.' },
    ],
  });
}());
