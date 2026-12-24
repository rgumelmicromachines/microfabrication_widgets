/* Ellipsometry of a transparent film on silicon: the angles Ψ and Δ against the film thickness, the polarisation
   ellipse of the reflected light and the signal of a rotating-analyser ellipsometer. Topic: characterization. */
(function () {
  const { C, M, fmt, MAT } = MFW;
  const EL = MFW_EL, OX = MFW_OX, TF = MFW_TF;
  const RAD = Math.PI / 180;
  const nmS = x => `${fmt.num(x, 0)} nm`;
  const deg = x => `${fmt.num(x, 0)}°`;
  const deg1 = x => `${fmt.num(x, 1)}°`;
  const sgn = (x, n = 2) => (x < 0 ? '−' : '') + fmt.num(Math.abs(x), n);
  const lam = v => EL.LINES[v.line];
  const D_MAX = 600;

  // what an instrument "measured" in the tour (Ψ and Δ as it prints them, to 0.1°), and one reference signal
  const reading = (film, d, line, phi) => { const r = EL.psiDelta(film, d, EL.LINES[line], phi); return { film, line, phi, psi: Math.round(r.psi * 10) / 10, delta: Math.round(r.delta * 10) / 10 }; };
  const MEAS = { m1: reading('sio2', 200, 'hene', 70), m2: reading('sio2', 200, 'hg', 70) };
  const REF_D = 100;                                                        // nm: the film whose detector signal is the reference of the last task
  const REF_F = (() => { const r = EL.psiDelta('sio2', REF_D, EL.LINES.hene, 70); return EL.fourier(r.psi, r.delta, 45); })();
  const tourOn = w => !!(w && w.mode === 'tour');
  const measOf = (v, w) => (tourOn(w) && MEAS[v.meas]) || null;
  const refOn = (v, w) => tourOn(w) && v.meas === 'ref';
  // a tour question about the change of Δ is waiting for its answer: the slopes in the table stay hidden
  const asking = (v, w) => tourOn(w) && !!v.quiz;

  // Ψ(d) and Δ(d) are recomputed only when film, angle or wavelength change
  let curveKey = '', curve = null;
  function curvesFor(film, phi, line) {
    const key = film + '|' + phi + '|' + line;
    if (key === curveKey) return curve;
    const l = EL.LINES[line], ds = [], ps = [], dx = [], dy = [];
    let prev = null;
    for (let d = 0; d <= D_MAX; d++) {
      const r = EL.psiDelta(film, d, l, phi);
      ds.push(d); ps.push(r.psi);
      if (prev !== null && Math.abs(r.delta - prev) > 180) {                // Δ passed 0° = 360°: end the line at one edge, start it again at the other
        const up = r.delta < prev, t = up ? (360 - prev) / (r.delta + 360 - prev) : prev / (prev + 360 - r.delta);
        dx.push(d - 1 + t, d - 1 + t, d - 1 + t); dy.push(up ? 360 : 0, NaN, up ? 0 : 360);
      }
      dx.push(d); dy.push(r.delta); prev = r.delta;
    }
    curveKey = key; curve = { ds, ps, dx, dy };
    return curve;
  }
  const AS = M.linspace(0, 180, 91);

  MFW.widget('#app', {
    title: 'Ellipsometry: Ψ, Δ and film thickness',
    alt: v => `${nmS(v.d)} of ${v.name} on silicon, light of ${fmt.num(v.lambda, 1)} nm at ${deg(v.phi)} from the normal: the reflected light is elliptically polarised with Ψ = ${deg1(v.psi)} and Δ = ${deg1(v.delta)}. Two plots show Ψ and Δ against the film thickness from 0 to ${D_MAX} nm; both repeat every ${nmS(v.period)}. A third plot shows the detector signal of a rotating-analyser ellipsometer against the analyser angle.`,
    source: 'Ψ and Δ of air / film / silicon from the Fresnel coefficients and the film formula of McCrackin et al., <i>J. Res. NBS</i> 67A (1963) 363, eqs. 40–47; detector signal of a rotating-analyser ellipsometer with the polariser at 45° from NIST Special Publication 260-109 (1988), eqs. 6–8. Optical constants: SiO₂ – Malitson 1965; Si₃N₄ – Bååk 1982; Si – Green 2008. The plots and the polarisation ellipse are calculated; the drawing of the instrument is schematic, with the angle of incidence drawn true and the film thickness not to scale.',
    freeText: v => `Explore – ${nmS(v.d)} of ${v.name}: Ψ = ${deg1(v.psi)}, Δ = ${deg1(v.delta)}. Grow the film and follow the two dots; the same pair comes back every ${nmS(v.period)}. Then tilt the beam towards the Brewster angle of silicon, ${deg1(v.brewSi)}.`,

    params: {
      film: { value: 'sio2', label: 'Film', options: { sio2: 'SiO₂ (n ≈ 1.46)', si3n4: 'Si₃N₄ (n ≈ 2.0)' } },
      d: { value: 100, min: 0, max: D_MAX, step: 1, label: 'Film thickness <i>d</i>', format: nmS },
      phi: { value: 70, min: 45, max: 80, step: 1, label: 'Angle of incidence <i>φ</i> (from the normal)', format: deg },
      line: { value: 'hene', label: 'Light', options: { hene: 'He–Ne laser, 632.8 nm', hg: 'Mercury green line, 546.1 nm' } },
      // tour only: which measured values are drawn into the plots (ignored in Explore)
      meas: { value: 'none', hidden: true, options: { none: 'none', m1: 'measurement 1', m2: 'measurement 2', ref: 'reference signal' } },
      quiz: { value: false, hidden: true },
    },
    layers: { bare: false },
    explore: { show: ['bare'] },

    derived(v) {
      const lambda = EL.LINES[v.line], r = EL.psiDelta(v.film, v.d, lambda, v.phi), period = EL.period(v.film, lambda, v.phi);
      const nk = OX.nkSi(lambda), f = EL.fourier(r.psi, r.delta, 45), bare = EL.psiDelta(v.film, 0, lambda, v.phi);
      const ref = EL.psiDelta(v.film, REF_D, lambda, v.phi);
      const same = [];
      for (let m = -3; m <= 3; m++) { const x = v.d + m * period; if (m !== 0 && x >= 0 && x <= D_MAX) same.push(x); }
      return {
        name: TF.FILMS[v.film].name, lambda, n2: EL.filmIndex(v.film, lambda), nk, psi: r.psi, delta: r.delta, RpI: r.RpI, RsI: r.RsI,
        period, same, next: [v.d + period, v.d + 2 * period], f, ell: EL.ellipse(r.psi, r.delta, 45, 72),
        sens: EL.sensitivity(v.film, v.d, lambda, v.phi), bare, fBare: EL.fourier(bare.psi, bare.delta, 45), fRef: EL.fourier(ref.psi, ref.delta, 45),
        brewSi: EL.brewster(nk[0]), brewFilm: EL.brewster(EL.filmIndex(v.film, lambda)),
        missBare: EL.mismatch(r.psi, r.delta, bare.psi, bare.delta),
        // distance to each tour measurement (degrees in the Ψ–Δ plane); only meaningful at that measurement's settings
        miss: Object.fromEntries(Object.entries(MEAS).map(([k, m]) => [k, EL.mismatch(r.psi, r.delta, m.psi, m.delta)])),
      };
    },

    draw(p, v, w) {
      const fm = MAT[v.film], meas = measOf(v, w), ref = refOn(v, w);
      // ================================================================ instrument (schematic, angle drawn true)
      const cx = -3.75, y0 = 1.72, yB = 0.8, hw = 1.1, L = 1.7;
      p.text(`${nmS(v.d)} of ${v.name} on Si, beam at φ = ${deg(v.phi)} (schematic)`, -6.9, 3.72, { size: 0.19, color: C.muted });
      p.text('laser → polariser P at 45° → sample → rotating analyser A → detector', -6.9, 3.44, { size: 0.18, color: C.muted });
      const hf = v.d > 0 ? 0.05 + 0.35 * v.d / D_MAX : 0;
      p.material('si', cx - hw, yB, cx + hw, y0 - hf, { stroke: null });
      if (hf > 0) p.material(v.film, cx - hw, y0 - hf, cx + hw, y0, { stroke: null });
      p.line(cx - hw, y0 - hf, cx + hw, y0 - hf, { color: MAT.si.stroke, width: 1.5, noOcc: true });
      if (hf > 0) p.line(cx - hw, y0, cx + hw, y0, { color: fm.stroke, width: 1.5, noOcc: true });
      p.text('Si', cx - hw + 0.1, yB + 0.2, { size: 0.19, color: C.text });
      const s = Math.sin(v.phi * RAD), c = Math.cos(v.phi * RAD);
      p.line(cx, y0, cx, y0 + 1.05, { color: C.muted, width: 1, dash: [0.04, 0.05], noOcc: true });
      p.arc(cx, y0, 0.5, 90, 90 + v.phi, { color: C.muted, width: 1.5 });
      const am = (90 + v.phi / 2) * RAD;
      p.text('φ', cx + 0.74 * Math.cos(am), y0 + 0.74 * Math.sin(am), { size: 0.2, color: C.text, align: 'center' });
      const arm = (sx, colr, letter) => {                                    // sx = −1: incident side, +1: reflected side
        const ux = sx * s, uy = c, at = t => [cx + ux * t, y0 + uy * t];
        const [ex, ey] = at(L - 0.32), [bx, by] = at(L), nx = -uy * 0.11, ny = ux * 0.11;
        if (sx < 0) p.arrow(ex, ey, cx + ux * 0.04, y0 + uy * 0.04, { color: colr, width: 2.5, head: 0.16 });
        else p.arrow(cx + ux * 0.04, y0 + uy * 0.04, ex, ey, { color: colr, width: 2.5, head: 0.16 });
        p.polygon([[ex + nx, ey + ny], [bx + nx, by + ny], [bx - nx, by - ny], [ex - nx, ey - ny]], { fill: C.grey, fillAlpha: 0.35, stroke: C.text, width: 1.5 });   // laser or detector
        const [qx, qy] = at(0.7 * L), tx = -uy * 0.17, ty = ux * 0.17;
        p.line(qx - tx, qy - ty, qx + tx, qy + ty, { color: C.text, width: 4, noOcc: true });                                                              // polariser or analyser
        p.text(letter, qx - sx * c * 0.3, qy + s * 0.3, { size: 0.2, color: C.text, align: 'center', bold: true });
      };
      arm(-1, C.text, 'P');
      arm(1, C.teal, 'A');
      // polarisation seen along the beam: p horizontal, s vertical
      const inset = (ix, iy, title, sub, body) => {
        const a = 0.5;
        p.line(ix - a, iy, ix + a, iy, { color: C.axis, width: 1, noOcc: true });
        p.line(ix, iy - a, ix, iy + a, { color: C.axis, width: 1, noOcc: true });
        p.text('p', ix + a + 0.06, iy, { size: 0.17, color: C.muted });
        p.text('s', ix, iy + a + 0.13, { size: 0.17, color: C.muted, align: 'center' });
        p.text(title, ix, iy + a + 0.42, { size: 0.19, color: C.text, align: 'center' });
        sub.forEach((t, i) => p.text(t, ix, iy - a - 0.22 - 0.27 * i, { size: 0.19, color: C.text, align: 'center' }));
        body(a * 0.9);
      };
      inset(-6.33, 2.25, 'incident', ['linear, 45°'], a => p.line(-6.33 - a * 0.7071, 2.25 - a * 0.7071, -6.33 + a * 0.7071, 2.25 + a * 0.7071, { color: C.text, width: 3, noOcc: true }));
      inset(-1.25, 2.25, 'reflected', [`Ψ = ${deg1(v.psi)}`, `Δ = ${deg1(v.delta)}`], a => p.path(v.ell.pts.map(q => [-1.25 + a * q[0], 2.25 + a * q[1]]), { color: C.teal, width: 3, noOcc: true }));

      // ================================================================ detector signal against the analyser angle
      const sig = p.axes({ x: -6.05, y: -2.95, w: 5.4, h: 2.75, xr: [0, 180], yr: [0, 2], grid: true, size: 0.2,
        xticks: [0, 45, 90, 135, 180], yticks: [0, 0.5, 1, 1.5, 2], xlabel: 'analyser angle A (°)', ylabel: 'detector signal I / I_0', ylabelOffset: 0.72 }).draw();
      p.clip(sig.x, sig.y, sig.x + sig.w, sig.y + sig.h, () => {
        p.layer('bare', () => { if (!ref) sig.curve(AS, AS.map(A => EL.signal(v.fBare, A)), { color: C.grey, width: 2.5, dash: [0.1, 0.07] }); });
        sig.curve(AS, AS.map(A => EL.signal(v.f, A)), { color: C.teal, width: 4 });
        if (ref) sig.curve(AS, AS.map(A => EL.signal(v.fRef, A)), { color: C.gold, width: 2.5, dash: [0.1, 0.07] });   // on top: still visible where the two coincide
      });
      const ky = 0.42;
      p.line(sig.x, ky, sig.x + 0.4, ky, { color: C.teal, width: 4, noOcc: true });
      p.text('this film', sig.x + 0.5, ky, { size: 0.19, color: C.text });
      if (ref) {
        p.line(sig.x + 2.0, ky, sig.x + 2.4, ky, { color: C.gold, width: 2.5, dash: [0.1, 0.07], noOcc: true });
        p.text(`measured: the ${REF_D} nm film`, sig.x + 2.5, ky, { size: 0.19, color: C.text });
      } else p.alpha(p.vis('bare'), () => {
        p.line(sig.x + 2.0, ky, sig.x + 2.4, ky, { color: C.grey, width: 2.5, dash: [0.1, 0.07], noOcc: true });
        p.text('bare silicon', sig.x + 2.5, ky, { size: 0.19, color: C.text });
      });
      p.text(`I/I_0 = 1 + α·cos 2A + β·sin 2A,  α = ${sgn(v.f.alpha)},  β = ${sgn(v.f.beta)}`, sig.x, 0.1, { size: 0.19, color: C.text });

      // ================================================================ Ψ and Δ against the film thickness
      const cv = curvesFor(v.film, v.phi, v.line);
      const PX = 1.3, PW = 5.5, xt = [0, 100, 200, 300, 400, 500, 600];
      p.text(`${v.name} on Si, φ = ${deg(v.phi)}, λ = ${fmt.num(v.lambda, 1)} nm`, PX, 3.72, { size: 0.19, color: C.muted });
      const axP = p.axes({ x: PX, y: 0.72, w: PW, h: 2.3, xr: [0, D_MAX], yr: [0, 90], grid: true, size: 0.2, xticks: xt, xfmt: () => '', yticks: [0, 30, 60, 90], ylabel: 'Ψ (°)', ylabelOffset: 0.72 }).draw();
      const axD = p.axes({ x: PX, y: -2.95, w: PW, h: 3.05, xr: [0, D_MAX], yr: [0, 360], grid: true, size: 0.2, xticks: xt, yticks: [0, 90, 180, 270, 360], xlabel: 'film thickness d (nm)', ylabel: 'Δ (°)', ylabelOffset: 0.72 }).draw();
      const both = fn => [[axP, v.psi, C.yellow], [axD, v.delta, C.blue]].forEach(([ax, val, colr]) => fn(ax, val, colr));
      p.clip(PX, axP.y, PX + PW, axP.y + axP.h, () => axP.curve(cv.ds, cv.ps, { color: C.yellow, width: 3.5 }));
      p.clip(PX, axD.y, PX + PW, axD.y + axD.h, () => axD.curve(cv.dx, cv.dy, { color: C.blue, width: 3.5 }));
      if (meas) both((ax, val) => ax.hline(ax === axP ? meas.psi : meas.delta, { color: C.gold, width: 2.5, dash: [0.1, 0.07], noOcc: true }));
      both((ax, val) => {
        p.line(ax.X(v.d), ax.y, ax.X(v.d), ax.y + ax.h, { color: C.text, width: 1.2, dash: [0.04, 0.05], noOcc: true });
        v.same.forEach(x => p.circle(ax.X(x), ax.Y(val), 0.075, { stroke: C.text, width: 2, fill: C.bg }));
        p.circle(ax.X(v.d), ax.Y(val), 0.085, { fill: C.text, stroke: C.bg, width: 1.5 });
      });
      // keys above the upper plot, period between the plots
      const ly = 3.38;
      p.circle(PX + 0.09, ly, 0.085, { fill: C.text, stroke: null });
      p.text('this film', PX + 0.27, ly, { size: 0.19, color: C.text });
      p.circle(PX + 1.62, ly, 0.075, { stroke: C.text, width: 2, fill: C.bg });
      p.text('same Ψ and Δ', PX + 1.8, ly, { size: 0.19, color: C.text });
      if (meas) {
        p.line(PX + 3.5, ly, PX + 3.9, ly, { color: C.gold, width: 2.5, dash: [0.1, 0.07], noOcc: true });
        p.text('measured', PX + 4.0, ly, { size: 0.19, color: C.text });
      }
      p.text(`Ψ and Δ repeat every D = ${nmS(v.period)}`, PX, 0.4, { size: 0.19, color: C.text });
    },

    readout: (v, w) => {
      const meas = measOf(v, w);
      return MFW.chars([
        ['amplitude ratio angle', 'Ψ', deg1(v.psi), undefined, { hl: true, f: 'tan Ψ = |R<sub>p</sub>| / |R<sub>s</sub>|' }],
        ['phase difference', 'Δ', deg1(v.delta), undefined, { f: 'Δ = Δ<sub>p</sub> − Δ<sub>s</sub>' }],
        meas && ['measured by the instrument', 'Ψ, Δ', `${deg1(meas.psi)}, ${deg1(meas.delta)}`, '', { note: `${fmt.num(v.miss[v.meas], 1)}° away` }],
        ['film index', 'n<sub>2</sub>', fmt.num(v.n2, 3)],
        ['silicon index', 'n<sub>3</sub>', `${fmt.num(v.nk[0], 3)} − ${fmt.num(v.nk[1], 3)}j`, ''],
        ['thickness period', 'D', nmS(v.period), undefined, { f: 'λ / (2·√(n<sub>2</sub>² − sin²φ))' }],
        ['same Ψ and Δ also at', '', `${nmS(v.next[0])}, ${nmS(v.next[1])}`, '', { note: 'd + D, d + 2D' }],
        ['change of Δ per nm of film', 'dΔ/dd', asking(v, w) ? '?' : `${sgn(v.sens.dDelta)} °/nm`, undefined, asking(v, w) ? { note: 'predict it first' } : {}],
        ['change of Ψ per nm of film', 'dΨ/dd', asking(v, w) ? '?' : `${sgn(v.sens.dPsi)} °/nm`],
        ['Fourier coefficients of the signal', 'α, β', `${sgn(v.f.alpha, 3)}, ${sgn(v.f.beta, 3)}`, '', { f: 'α = −cos 2Ψ, β = sin 2Ψ·cos Δ (polariser at 45°)' }],
        ['reflected intensity, p and s', 'R<sub>p</sub>, R<sub>s</sub>', `${fmt.num(100 * v.RpI, 1)} %, ${fmt.num(100 * v.RsI, 1)} %`, ''],
        ['ellipse, minor / major axis', 'b/a', fmt.num(v.ell.axisRatio, 2)],
        v.psi < 3 && { warn: `Ψ = ${deg1(v.psi)}: at this angle the sample reflects almost no p-polarised light (Brewster angle of silicon ${deg1(v.brewSi)}). Δ is then very sensitive to the film, and the p signal is weak.` }]);
    },

    // interactive tour: predict (ask) and try (goal) steps
    steps: [
      { name: 'Two numbers from one reflection', caption: 'Reflection turns linear light into an ellipse: Ψ and Δ describe it', set: { film: 'sio2', d: 100, phi: 70, line: 'hene', meas: 'none' }, hide: ['bare'], duration: 1,
        text: v => `The polariser sends linear light at 45° to the sample: equal parts oscillate in the plane of incidence (p) and across it (s), in step. The sample reflects the two parts differently. Their amplitude ratio becomes tan Ψ and their phases move apart by Δ, so the reflected light is elliptical. For ${nmS(v.d)} of oxide on silicon, Ψ = ${deg1(v.psi)} and Δ = ${deg1(v.delta)}. The instrument reads both from the shape of the detector signal while the analyser turns; the absolute intensity does not enter.` },
      { name: 'Two nanometres', caption: v => `${nmS(v.d)} of oxide: Δ = ${deg1(v.delta)}`, from: { film: 'sio2', d: 0, phi: 70, line: 'hene', meas: 'none', quiz: true }, set: { d: 2, quiz: false }, duration: 2,
        ask: { q: 'Bare silicon at 70° gives Ψ = 10.5° and Δ = 179.3°. A native oxide of 2 nm grows on it. Seen from straight above, the reflectance changes from 34.80 % to 34.78 %; a typical reflectometer resolves about 0.1 %. What does Δ do?',
          options: ['Nothing measurable: 2 nm is 1/300 of the wavelength', 'It falls by about 6°', 'It falls by about 0.06°'], correct: 1 },
        text: v => `Δ falls to ${deg1(v.delta)}, by ${fmt.num(v.bare.delta - v.delta, 1)}°: about ${fmt.num(Math.abs(v.sens.dDelta), 1)}° per nanometre. Ψ hardly moves (${deg1(v.psi)}). The NIST research ellipsometer read Δ to ±${EL.NIST.dDelta}° under its best conditions (near Δ = 90°); at this slope that would be ${fmt.num(EL.NIST.dDelta / Math.abs(v.sens.dDelta), 3)} nm of oxide. A phase is measured, so a film far thinner than the wavelength shows up. The accuracy of the thickness is set by the optical model: NIST certifies its oxide standards to ±0.5 nm.` },
      { name: 'The same pair again', view: 'right', caption: v => `${nmS(v.d)}: Ψ = ${deg1(v.psi)}, Δ = ${deg1(v.delta)}`, set: { film: 'sio2', d: 2, phi: 70, line: 'hene', meas: 'none' }, duration: 1,
        task: 'Grow the oxide with the <b>Film thickness <i>d</i></b> and watch the two dots. Find the next thickness at which Ψ and Δ are back at the values of bare silicon (10.5° and 179.3°).',
        goal: v => v.film === 'sio2' && v.phi === 70 && v.line === 'hene' && v.d > 50 && v.missBare < 4, solution: { d: 284 },
        text: v => `At ${nmS(v.d)} the oxide gives Ψ = ${deg1(v.psi)} and Δ = ${deg1(v.delta)}; bare silicon gives ${deg1(v.bare.psi)} and ${deg1(v.bare.delta)}. The wave that crosses the film and returns is delayed by one more full wavelength each time the film grows by D = λ/(2·√(n₂² − sin²φ)) = ${nmS(v.period)}. Films of d, d + D, d + 2D … cannot be told apart at one wavelength and one angle.` },
      { name: 'Near the Brewster angle', caption: v => `φ = ${deg(v.phi)}: the 2 nm oxide shifts Δ by ${fmt.num(Math.abs(v.bare.delta - v.delta), 0)}°`, from: { film: 'sio2', d: 2, phi: 70, line: 'hene', meas: 'none' }, set: { phi: 75 }, duration: 3,
        ask: { q: 'At 70° the 2 nm oxide shifted Δ by 5.7°. The beam is tilted to 75°, just below the Brewster angle of silicon (75.5°), where a bare surface reflects almost no p-polarised light. By how much do the same 2 nm shift Δ now?',
          options: ['Less: there is less p light to carry the phase', 'About the same 6°', 'Several times more'], correct: 2 },
        text: v => `At ${deg(v.phi)} the same film moves Δ by ${fmt.num(Math.abs(v.bare.delta - v.delta), 0)}°, from ${deg1(v.bare.delta)} to ${deg1(v.delta)}. Near the Brewster angle the p reflection of the silicon surface almost vanishes, so the small contribution of the film decides its phase. But Ψ is only ${deg1(v.psi)}, so the p part of the reflected beam is weak. Ellipsometers therefore measure near this angle, typically between 50° and 75°.` },
      { name: 'From Ψ and Δ to a thickness', view: 'right', caption: v => `${nmS(v.d)}: Ψ = ${deg1(v.psi)}, Δ = ${deg1(v.delta)}`, set: { film: 'sio2', d: 20, phi: 70, line: 'hene', meas: 'm1' }, duration: 1,
        task: `An ellipsometer (He–Ne laser, 70°) measured <b>Ψ = ${deg1(MEAS.m1.psi)}</b> and <b>Δ = ${deg1(MEAS.m1.delta)}</b> on an oxidised wafer: the dashed lines. Move the <b>Film thickness <i>d</i></b> until the model reproduces both values.`,
        goal: v => v.film === 'sio2' && v.phi === 70 && v.line === 'hene' && v.miss.m1 < 1, solution: { d: 200 },
        text: v => `The model gives Ψ = ${deg1(v.psi)} and Δ = ${deg1(v.delta)} at ${nmS(v.d)}, ${fmt.num(v.miss.m1, 1)}° from the measurement. This is how the instrument works: it measures the two angles and searches for the thickness of an assumed layer model that reproduces them. The dashed Ψ line crosses the curve at several thicknesses; only where Δ fits as well is a solution. There is more than one: ${nmS(v.d)}, ${nmS(v.next[0])}, ${nmS(v.next[1])} …` },
      { name: 'Which of the periods', view: 'right', caption: v => `λ = ${fmt.num(v.lambda, 1)} nm: period ${nmS(v.period)}`, from: { film: 'sio2', d: 200, phi: 70, line: 'hene', meas: 'm1' }, set: { line: 'hg', meas: 'm2' }, duration: 2,
        ask: { q: 'The measured Ψ and Δ fit an oxide of 200 nm and one of 484 nm equally well. How can the ellipsometer itself decide between them?',
          options: ['Average more readings to lower the noise', 'Measure again at a second wavelength or angle', 'It cannot: the wafer has to be cleaved and measured in a microscope'], correct: 1 },
        text: v => { const o = EL.psiDelta('sio2', 484, v.lambda, v.phi); return `The period depends on the wavelength and on the angle. With the mercury green line it is ${nmS(v.period)} instead of 284 nm. The second measurement, Ψ = ${deg1(MEAS.m2.psi)} and Δ = ${deg1(MEAS.m2.delta)} (dashed), is met at ${nmS(v.d)}; a film of 484 nm would give ${deg1(o.psi)} and ${deg1(o.delta)}. A spectroscopic ellipsometer measures at many wavelengths and removes the ambiguity. A look at the interference colour of the wafer often does the same.`; } },
      { name: 'What the detector cannot see', caption: v => `${nmS(v.d)}: α = ${sgn(v.f.alpha)}, β = ${sgn(v.f.beta)}, Δ = ${deg1(v.delta)}`, set: { film: 'sio2', d: 60, phi: 70, line: 'hene', meas: 'ref' }, duration: 1,
        task: `The detector signal contains Ψ and cos Δ only. The dashed curve is the signal measured on a ${REF_D} nm oxide (α = ${sgn(REF_F.alpha)}, β = ${sgn(REF_F.beta)}). Find a <b>second</b> thickness below 284 nm that gives almost the same signal.`,
        goal: v => v.film === 'sio2' && v.phi === 70 && v.line === 'hene' && v.d < 284 && Math.abs(v.d - REF_D) > 20 && Math.abs(v.f.alpha - v.fRef.alpha) < 0.03 && Math.abs(v.f.beta - v.fRef.beta) < 0.03, solution: { d: 184 },
        text: v => `At ${nmS(v.d)} the signal has α = ${sgn(v.f.alpha)} and β = ${sgn(v.f.beta)}; the ${REF_D} nm film has ${sgn(v.fRef.alpha)} and ${sgn(v.fRef.beta)}. Here Δ = ${deg1(v.delta)}, there ${deg1(EL.psiDelta('sio2', REF_D, v.lambda, v.phi).delta)}: the two add up to about 360°, and cos Δ is the same. The two ellipses have the same shape and tilt; the field only runs around them in opposite senses, which a rotating analyser alone cannot tell apart. An element of known phase shift (a compensator) in the beam settles the sign of Δ.` },
      { name: 'Your turn', caption: 'Film, thickness, angle and wavelength', duration: 1,
        text: 'Switch to <b>Explore</b>. Set a 2 nm oxide and compare its signal with that of bare silicon (dashed): the curves almost coincide although Δ has moved by 6°, because the signal contains cos Δ, which is flat near 180°. From which thickness on can you tell the curves apart? Then change the film to Si₃N₄ and find its period, and look for the oxide thickness at which the reflected light is closest to circular (axis ratio near 1).' },
    ],
  });
}());
