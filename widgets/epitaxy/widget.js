/* Heteroepitaxy of SiGe on Si(001): on the left the atoms at the interface (schematic) – a coherent film squeezed onto
   the silicon lattice, or a relaxed film with misfit dislocations; on the right the film in the plane of thickness
   against germanium fraction, with the equilibrium critical thickness, the metastable limit of low-temperature growth
   and measured films (to scale). Topic: thin films. */
(function () {
  const { C, fmt } = MFW;
  const EP = MFW_EPI;
  const X_MIN = 0.05, X_MAX = EP.X_MAX, H_MIN = 1, H_MAX = 1000;
  const pct = (v, d = 2) => `${fmt.num(100 * v, d)} %`;
  const nm = h => `${h >= 100 ? fmt.sig(h, 3) : h >= 10 ? fmt.num(h, 1) : fmt.num(h, 2)} nm`;
  const ang = a => `${fmt.num(a, 3)} Å`;
  const gpa = s => `${fmt.num(Math.abs(s) < 0.005 ? 0 : s, 2)} GPa`;
  const jm2 = e => `${e >= 10 ? fmt.sig(e, 3) : e >= 0.1 ? fmt.num(e, 2) : fmt.sig(e, 2)} J/m²`;
  const alloy = x => `Si_{${fmt.num(1 - x, 2)}}Ge_{${fmt.num(x, 2)}}`;
  const alloyH = x => `Si<sub>${fmt.num(1 - x, 2)}</sub>Ge<sub>${fmt.num(x, 2)}</sub>`;
  const STATE = { stable: 'Strained and stable', meta: 'Strained, but metastable', relaxed: 'Relaxed by misfit dislocations' };
  const stateOf = F => (F.coherent ? (F.zone === 'stable' ? 'stable' : 'meta') : 'relaxed');
  const stateText = F => ({
    stable: 'the film copies the silicon lattice; dislocations would cost energy',
    meta: 'still coherent as grown; heat lets dislocations in',
    relaxed: `misfit dislocations take up ${fmt.num(100 * F.R, 0)} % of the misfit`,
  })[stateOf(F)];
  const stateColor = F => ({ stable: C.teal, meta: C.gold, relaxed: C.red })[stateOf(F)];
  // what the tour has not asked yet is hidden (tour only): 'eq' hides everything about films above the equilibrium
  // limit (the fitted limit, the measured films, the regions above the solid curve, and the film itself once it is
  // above that curve), 'stress' the stress and the stored energy as well, 'meta' the film at any thickness, 'anneal'
  // only the hints at what heat does to a metastable film
  const quizOf = (v, w) => (w && w.mode === 'tour' ? v.quiz : 'none');
  const ratio = r => (r >= 100 ? fmt.num(r, 0) : fmt.sig(r, 2));        // h/h_c: 0.013 … 707
  // width of a label as it is drawn: the subscripts of "Si_{0.80}" are set at 0.7 of the size, the markup is not drawn
  const richW = (p, t, size) => t.split(/_\{([^}]*)\}/).reduce((w, part, i) => w + p.measure(part, size) * (i % 2 ? 0.7 : 1), 0);

  // the two limits depend on the germanium fraction only: sample them once
  const CURVE = (() => {
    const xs = [], he = [], hm = [];
    for (let i = 0; i <= 180; i++) { const x = 0.004 + (X_MAX - 0.004) * i / 180; xs.push(x); he.push(EP.hcEq(x)); hm.push(EP.hcMeta(x)); }
    return { xs, he, hm };
  })();
  /* Measured films, as grown. [x, thickness in nm, coherent?]
     x = 0.2, molecular-beam epitaxy: 50 nm (Bean et al. 1984, Fig. 7: on the line of the coherent film), 100 nm (Figs. 3
     and 4, grown at 550 °C: no dislocations), 250 nm (text; Fiory et al. 1984: one in-plane X-ray peak). The 10 nm film
     at x = 0.2 is left out: Fiory et al. call that point anomalous.
     x = 0.5, molecular-beam epitaxy: Fiory et al. 1984, Table I. The growth temperature of these films is not given;
     the 100 nm film of Bean et al., Figs. 3 and 4 (550 °C) has dislocations as well.
     x = 0.6: reduced-pressure CVD at 450 °C (Ulyanenkova et al. 2013); the 29 nm film had relaxed by 3 % only. */
  const DATA = [[0.2, 50, 1], [0.2, 100, 1], [0.2, 250, 1], [0.5, 10, 1], [0.5, 50, 0], [0.5, 100, 0], [0.5, 250, 0],
    [0.6, 2, 1], [0.6, 6, 1], [0.6, 29, 0], [0.6, 50, 0], [0.6, 100, 0], [0.6, 200, 0]];

  // ---------------------------------------------------------- layout (scene units, 4:3 frame: x ±7.11, y ±5.33)
  const XL = -6.85, S = 0.3, NC = 21, XR = XL + (NC - 1) * S;      // lattice: left column, spacing, columns
  const YI = -1.2, NS = 5, NF = 10;                                 // interface, rows of substrate and of film
  const GX0 = XL + 0.2, GX1 = XR - 0.2, GY = 3.76;                  // gauge of h/h_c above the lattice (to scale, log)
  const PX = 0.95, PW = 5.8, PY = -3.7, PH = 6.95;                   // plot
  const T_TITLE = 0.23, T_KEY = 0.2, T_TICK = 0.2, T_FOOT = 0.19;
  const DASH = [0.2, 0.1];

  const E1 = EP.film(0.2, 1, false).energy;                         // J/m² in the first nanometre at x = 0.2 (tour step 3)

  MFW.widget('#app', {
    title: 'Strained epitaxy and critical thickness',
    aspect: 4 / 3,
    alt: v => `${alloy(v.x).replace(/[_{}]/g, '')} film, ${nm(v.h)} thick, on silicon (001)${v.anneal ? ', annealed' : ', as grown'}: misfit ${pct(v.F.f)}. ${STATE[stateOf(v.F)]}: ${stateText(v.F)}. In-plane stress ${gpa(v.F.sigma)}. Equilibrium critical thickness ${nm(v.F.he)}, limit of films as grown by molecular-beam epitaxy (a fit) ${nm(v.F.hm)}.`,
    source: 'Lattice parameter and elastic constants of Si<sub>1−x</sub>Ge<sub>x</sub>: Ioffe Institute, NSM archive (after Dismukes et al. 1964 and Schäffler 2001). Equilibrium critical thickness and equilibrium strain: M. Ohring, <i>The Materials Science of Thin Films</i> (1992), eqs. 7-4 to 7-7, in the form for 60° dislocations (P. Politi et al., <i>Phys. Rep.</i> 324 (2000) 271, eq. 124; A. I. Zhmakin, arXiv:1102.5000, eqs. 1–2). Metastable limit: Ohring’s eq. 7-9 with w = 1.96 nm, a fit to films grown by molecular-beam epitaxy (MBE). Points: films measured by Bean et al., <i>J. Vac. Sci. Technol. A</i> 2 (1984) 436, Fiory et al., <i>J. Appl. Phys.</i> 56 (1984) 1227 and Ulyanenkova et al., <i>J. Appl. Cryst.</i> 46 (2013) 898. The plot and the bar of h/h<sub>c</sub> above the lattice are to scale. The lattice drawing is schematic: ten rows of atoms stand for the whole film, the mismatch is enlarged, and the dislocations are drawn as plain edge dislocations.',
    freeText: v => `Explore – ${STATE[stateOf(v.F)]}: ${stateText(v.F)}. Change the <b>Germanium fraction</b> and the <b>Film thickness</b> and cross the two limits in the plot; then tick <b>Anneal</b> and see which films survive it.`,

    params: {
      x: { value: 0.2, min: X_MIN, max: X_MAX, step: 0.01, label: 'Germanium fraction <i>x</i>', format: x => fmt.num(x, 2) },
      h: { value: 10, min: H_MIN, max: H_MAX, log: true, label: 'Film thickness <i>h</i>', format: nm },
      anneal: { value: false, label: 'Anneal: let the film reach equilibrium' },
      quiz: { value: 'none', hidden: true, options: { none: 'none', eq: 'films above the equilibrium limit hidden', stress: 'stress hidden', meta: 'state of the film hidden', anneal: 'effect of an anneal hidden' } },
    },

    derived: v => ({ F: EP.film(v.x, v.h, v.anneal) }),

    draw(p, v, w) {
      const F = v.F, quiz = quizOf(v, w), st = stateOf(F), hideGrown = quiz === 'eq' || quiz === 'stress' || quiz === 'meta';
      const hideState = quiz === 'meta' || (hideGrown && F.zone !== 'stable'), r = v.h / F.he;

      // ---------------------------------------------------------- heading
      p.text(hideState ? 'Strained or relaxed?' : STATE[st], XL, 5.02, { size: 0.31, bold: true, color: hideState ? C.text : stateColor(F) });
      p.text(`${alloy(v.x)}, ${nm(v.h)}: misfit ${pct(F.f)}${quiz === 'none' || quiz === 'anneal' ? `, stress ${gpa(F.sigma)}` : ''}`, XL, 4.64, { size: 0.21, color: C.text });

      // ---------------------------------------------------------- lattice (schematic)
      // thickness against the equilibrium limit (to scale, logarithmic): the part of the left half that follows h
      { const gx = q => GX0 + (GX1 - GX0) * (Math.log10(Math.min(1000, Math.max(0.01, q))) + 2) / 5;
        p.text(`h = ${nm(v.h)} = ${ratio(r)} × h_c`, XL, 4.2, { size: 0.21, color: C.text });
        p.text('h / h_c (to scale, log)', XR, 4.2, { size: T_FOOT, color: C.muted, align: 'right' });
        p.line(GX0, GY, gx(1), GY, { color: C.teal, width: 4, noOcc: true });
        p.line(gx(1), GY, GX1, GY, { color: C.axis, width: 2, noOcc: true });
        for (let k = -2; k <= 3; k++) { const x = gx(10 ** k);
          p.line(x, GY - 0.1, x, GY + 0.1, { color: k === 0 ? C.text : C.axis, width: k === 0 ? 2.6 : 1.2, noOcc: true });
          p.text(['0.01', '0.1', '1', '10', '100', '1000'][k + 2], x, GY - 0.33, { size: T_TICK, color: k === 0 ? C.text : C.muted, align: 'center' }); }
        p.circle(gx(r), GY, 0.13, { fill: C.yellow, stroke: C.bg, width: 2 }); }
      p.text('atoms at the interface (schematic)', XL, 2.98, { size: T_TITLE, bold: true, color: C.greyA });
      const fd = 0.03 + 3.5 * F.f;                                   // drawn mismatch (enlarged, not proportional)
      const k = (1 + F.nu) / (1 - F.nu);
      const sf = S * (1 + fd * F.R);                                 // film: in-plane spacing
      const sv = S * (1 + fd * (F.R + (1 - F.R) * k));               // film: spacing along the growth direction
      const yS = j => YI - S / 2 - j * S, yF = j => YI + sv / 2 + j * sv;
      const colSi = C.grey, colFilm = C.teal;
      p.clip(XL - 0.14, yS(NS - 1) - 0.14, XR + 0.14, 2.74, () => {
        // substrate
        for (let i = 0; i < NC; i++) p.line(XL + i * S, yS(0), XL + i * S, yS(NS - 1), { color: colSi, width: 1.2, noOcc: true });
        for (let j = 0; j < NS; j++) p.line(XL, yS(j), XR, yS(j), { color: colSi, width: 1.2, noOcc: true });
        for (let i = 0; i < NC; i++) for (let j = 0; j < NS; j++) p.circle(XL + i * S, yS(j), 0.07, { fill: colSi, stroke: null });
        if (hideState) return;
        // film: columns registered at the left edge; each bonds to the nearest substrate column
        const nf = Math.floor((XR - XL) / sf + 1e-6) + 1, taken = new Set(), last = Math.round((nf - 1) * sf / S);
        for (let i = 0; i < nf; i++) {
          const xf = XL + i * sf, is = Math.round(i * sf / S);
          taken.add(is);
          p.line(xf, yF(0), xf, yF(NF - 1), { color: colFilm, width: 1.2, noOcc: true });
          p.line(xf, yF(0), XL + is * S, yS(0), { color: colFilm, width: 1.2, noOcc: true });
        }
        for (let j = 0; j < NF; j++) p.line(XL, yF(j), XL + (nf - 1) * sf, yF(j), { color: colFilm, width: 1.2, noOcc: true });
        for (let i = 0; i < nf; i++) for (let j = 0; j < NF; j++) p.circle(XL + i * sf, yF(j), 0.08, { fill: colFilm, stroke: null });
        // a substrate column without a partner ends at the interface: a misfit dislocation
        for (let i = 0; i < last; i++) if (!taken.has(i)) {
          const xd = XL + i * S;
          p.line(xd, yS(0), xd, yS(NS - 1), { color: C.red, width: 2.6, noOcc: true });
          p.line(xd - 0.16, YI + 0.02, xd + 0.16, YI + 0.02, { color: C.red, width: 3.4, noOcc: true });
          for (let j = 0; j < NS; j++) p.circle(xd, yS(j), 0.07, { fill: C.red, stroke: null });
        }
      });
      if (hideState) p.text(quiz === 'meta' ? 'the film: after your answer' : 'above the limit: later in the tour', (XL + XR) / 2, YI + 1.9, { size: 0.22, color: C.muted, align: 'center' });
      // key
      { let x = XL; const y = -3.05;
        const item = (draw, t) => { draw(x + 0.1); p.text(t, x + 0.3, y, { size: T_KEY, color: C.text }); x += 0.3 + richW(p, t, T_KEY) + 0.38; };
        item(xx => p.circle(xx, y, 0.08, { fill: colSi, stroke: null }), 'Si substrate');
        item(xx => p.circle(xx, y, 0.08, { fill: colFilm, stroke: null }), `${alloy(v.x)} film`);
        item(xx => { p.line(xx, y - 0.11, xx, y + 0.09, { color: C.red, width: 2.6, noOcc: true }); p.line(xx - 0.11, y + 0.09, xx + 0.11, y + 0.09, { color: C.red, width: 3.2, noOcc: true }); }, 'misfit dislocation'); }
      p.text(hideState ? 'film lattice in the plane: a_∥ = ?' : `film lattice in the plane: a_∥ = ${ang(F.aPar)}${F.coherent ? ' = a_{Si}' : ''}`, XL, -3.52, { size: T_KEY, color: C.text });
      p.text(hideState ? 'along the growth direction: a_⊥ = ?' : `along the growth direction: a_⊥ = ${ang(F.aPerp)}`, XL, -3.86, { size: T_KEY, color: C.text });
      p.text(`relaxed alloy: a = ${ang(F.a)};  silicon: ${ang(EP.A0)}`, XL, -4.2, { size: T_KEY, color: C.muted });
      p.text(`Schematic: ${NF} rows of atoms stand for the film,`, XL, -4.72, { size: T_FOOT, color: C.muted });
      p.text('mismatch enlarged.', XL, -5.04, { size: T_FOOT, color: C.muted });

      // ---------------------------------------------------------- plot: thickness against germanium fraction
      p.text('film thickness h (nm)', PX - 0.75, 5.02, { size: T_TITLE, bold: true, color: C.greyA });
      const fillOf = { stable: MFW.mix(C.bg, C.teal, 0.2), meta: MFW.mix(C.bg, C.gold, 0.24), relaxed: MFW.mix(C.bg, C.red, 0.16) };
      const edgeOf = { stable: C.teal, meta: C.gold, relaxed: C.red };
      { let x = PX - 0.75; const y = 4.64;                       // key, first row: the regions. They describe films as grown; an anneal relaxes the metastable ones
        const lead = hideGrown ? '' : v.anneal ? 'after the anneal:' : 'as grown:';
        if (lead) { p.text(lead, x, y, { size: T_KEY, color: C.text }); x += p.measure(lead, T_KEY) + 0.22; }
        for (const [key, t] of hideGrown ? [['stable', 'stable']] : v.anneal ? [['stable', 'stable'], ['relaxed', 'relaxed']] : [['stable', 'stable'], ['meta', 'metastable'], ['relaxed', 'relaxed']]) {
          p.box(x, y - 0.1, x + 0.26, y + 0.1, { fill: fillOf[key], stroke: edgeOf[key], width: 1.8, noOcc: true }); p.text(t, x + 0.36, y, { size: T_KEY, color: C.text });
          x += 0.36 + p.measure(t, T_KEY) + 0.34; } }
      { const y = 4.28, x1 = PX - 0.75;                        // second row: the two limits
        p.line(x1, y, x1 + 0.46, y, { color: C.text, width: 3, noOcc: true }); p.text('equilibrium limit', x1 + 0.56, y, { size: T_KEY, color: C.text });
        const x2 = x1 + 0.56 + p.measure('equilibrium limit', T_KEY) + 0.4;
        if (!hideGrown) { p.line(x2, y, x2 + 0.5, y, { color: C.text, width: 3, dash: DASH, noOcc: true }); p.text('limit as grown by MBE (fit)', x2 + 0.6, y, { size: T_KEY, color: C.text }); } }
      if (!hideGrown) { const y = 3.92, x = PX - 0.75;        // third row: measured films
        p.circle(x + 0.09, y, 0.075, { fill: C.text, stroke: null }); p.text('measured film, coherent', x + 0.26, y, { size: T_KEY, color: C.text });
        const x2 = x + 0.26 + p.measure('measured film, coherent', T_KEY) + 0.4;
        p.circle(x2 + 0.09, y, 0.07, { fill: C.bg, stroke: C.text, width: 1.8 }); p.text('relaxing or relaxed', x2 + 0.26, y, { size: T_KEY, color: C.text }); }
      const ax = p.axes({ x: PX, y: PY, w: PW, h: PH, xr: [0, X_MAX], yr: [0.7, 2000], ylog: true, xticks: [0, 0.2, 0.4, 0.6, 0.8], yticks: [1, 10, 100, 1000], size: T_TICK,
        xfmt: x => fmt.num(x, 1), yfmt: y => String(y), xlabel: 'germanium fraction x' });
      const top = ax.yr[1], bot = ax.yr[0], clampY = y => Math.min(top, Math.max(bot, y));
      p.clip(ax.x, ax.y, ax.x + ax.w, ax.y + ax.h, () => {
        const lower = CURVE.xs.map((x, i) => [ax.X(x), ax.Y(clampY(CURVE.he[i]))]), upper = CURVE.xs.map((x, i) => [ax.X(x), ax.Y(clampY(CURVE.hm[i]))]);
        const x0 = ax.X(0), x1 = ax.X(X_MAX), yb = ax.Y(bot), yt = ax.Y(top);
        p.polygon([[x0, yb], [x0, yt], ...lower, [x1, yb]], { fill: fillOf.stable, stroke: null, noOcc: true });
        if (!hideGrown) {
          p.polygon([[x0, yt], ...upper, ...lower.slice().reverse()], { fill: v.anneal ? fillOf.relaxed : fillOf.meta, stroke: null, noOcc: true });
          p.polygon([[x0, yt], ...upper, [x1, yt]], { fill: fillOf.relaxed, stroke: null, noOcc: true });
        }
      });
      ax.draw();
      p.clip(ax.x, ax.y, ax.x + ax.w, ax.y + ax.h, () => {
        if (!hideGrown) ax.curve(CURVE.xs, CURVE.hm, { color: C.text, width: 2.6, dash: DASH });
        ax.curve(CURVE.xs, CURVE.he, { color: C.text, width: 2.6 });
        if (!hideGrown) for (const [x, h, coh] of DATA) p.circle(ax.X(x), ax.Y(h), 0.075, coh ? { fill: C.text, stroke: null } : { fill: C.bg, stroke: C.text, width: 1.8 });
        // the film
        p.line(ax.X(v.x), ax.y, ax.X(v.x), ax.Y(v.h), { color: C.yellow, width: 1.6, noOcc: true });
        p.line(ax.x, ax.Y(v.h), ax.X(v.x), ax.Y(v.h), { color: C.yellow, width: 1.6, noOcc: true });
      });
      p.circle(ax.X(v.x), ax.Y(v.h), 0.13, { fill: C.yellow, stroke: C.bg, width: 2 });
      p.text(`this film: ${ratio(r)} × the equilibrium limit of ${nm(F.he)}`, PX - 0.75, -4.72, { size: T_FOOT, color: C.text });
      if (!hideGrown) p.text('Points: films as grown by MBE (x = 0.6: CVD, 450 °C).', PX - 0.75, -5.04, { size: T_FOOT, color: C.muted });
    },

    readout: (v, w) => {
      const F = v.F, quiz = quizOf(v, w), hg = quiz === 'eq' || quiz === 'stress' || quiz === 'meta', hs = quiz === 'meta' || (hg && F.zone !== 'stable'), ha = quiz === 'anneal';
      const q = { note: quiz === 'eq' ? 'later in the tour' : 'predict it first' }, ql = { note: quiz === 'meta' ? 'predict it first' : 'later in the tour' };
      return MFW.chars([
        hs ? ['state of the film', '', '?', undefined, q] : ['state of the film', '', ha ? STATE[stateOf(F)] : `${STATE[stateOf(F)]}: ${stateText(F)}`, undefined, { hl: true }],
        ['misfit to silicon', 'f', pct(F.f), undefined, { f: `(a − a<sub>Si</sub>)/a<sub>Si</sub>, a = ${ang(F.a)}` }],
        quiz === 'stress' || hs ? ['in-plane stress', 'σ', '?', undefined, q] : ['in-plane stress', 'σ', gpa(F.sigma), undefined, { f: `−M·ε (minus: compression), M = ${fmt.sig(F.M, 3)} GPa, ε = ${pct(F.eps)}` }],
        quiz === 'stress' || hs ? ['stored strain energy', 'E<sub>ε</sub>', '?', undefined, q] : ['stored strain energy', 'E<sub>ε</sub>', jm2(F.energy), undefined, { f: 'M·ε²·h per area' }],
        ['equilibrium critical thickness', 'h<sub>c</sub>', nm(F.he), undefined, { f: '60° misfit dislocations' }],
        hg ? ['limit as grown', 'h<sub>m</sub>', '?', undefined, ql] : ['limit as grown by MBE', 'h<sub>m</sub>', nm(F.hm), undefined, { f: 'fit to films from molecular-beam epitaxy (MBE), Ohring eq. 7-9' }],
        hs ? ['relaxation', 'R', '?', undefined, q] : ['relaxation', 'R', `${fmt.num(100 * F.R, 0)} %`, undefined, ha ? {} : { f: `equilibrium: ${fmt.num(100 * F.Req, 0)} %` }],
        hs ? ['spacing of the misfit dislocations', 'p', '?', undefined, q] : ['spacing of the misfit dislocations', 'p', isFinite(F.spacing) ? nm(F.spacing) : 'none', undefined, { f: `(b/2)/(f − ε), b = a/√2 = ${fmt.num(F.b, 3)} nm` }],
      ]);
    },

    steps: [
      { name: 'Two lattices', caption: 'A thin SiGe film copies the silicon lattice in the plane', set: { x: 0.2, h: 10, anneal: false, quiz: 'eq' }, duration: 1,
        text: v => `Epitaxy continues the crystal of the wafer. A germanium atom is larger than a silicon atom, so the alloy ${alloyH(v.x)} has a lattice parameter of ${ang(v.F.a)}, ${pct(v.F.f)} more than silicon. A thin film still grows atom on atom: in the plane it takes the ${ang(EP.A0)} of the wafer, and it makes up for the squeeze by stretching along the growth direction to ${ang(v.F.aPerp)}. Such a film is called coherent, or pseudomorphic. It has no defects, but it is strained.` },
      { name: 'How much stress?', caption: v => `σ = −M·f = ${gpa(v.F.sigma)}`, from: { x: 0.2, h: 10, anneal: false, quiz: 'stress' }, set: { quiz: 'eq' }, duration: 1,
        ask: { q: 'The film is compressed by only 0.76 % in the plane. Its biaxial modulus is 172 GPa. How large is the stress in the film?',
          options: ['About 13 MPa', 'About 130 MPa', 'About 1.3 GPa'], correct: 2 },
        text: v => `σ = −M·f = −${fmt.sig(v.F.M, 3)} GPa × ${fmt.num(v.F.f, 4)} = ${gpa(v.F.sigma)}. The minus sign stands for compression. In size this is about four times the stress in a thermal oxide. Device engineers use this strain on purpose, because it changes the band structure of the film.` },
      { name: 'Thicker film', caption: v => `E_ε = M·f²·h = ${jm2(v.F.energy)}`, from: { x: 0.2, h: 1, anneal: false, quiz: 'eq' }, set: { h: 10 }, duration: 2,
        ask: { q: `The first nanometre of this film stores ${jm2(E1)} of elastic energy. Growth continues to 10 nm. How much energy does the film store then?`,
          options: [`Still ${jm2(E1)}: the strain has not changed`, `About ${jm2(10 * E1)}: every new layer is strained like the first`, `About ${jm2(100 * E1)}: the energy grows with the square of the thickness`], correct: 1 },
        text: v => `Every layer is strained by the same ${pct(v.F.f)}, so the energy grows in proportion to the thickness: ${jm2(v.F.energy)} at ${nm(v.h)}. A network of misfit dislocations at the interface would remove the strain of the whole film at once, and the cost of a dislocation grows only with the logarithm of the thickness. In a thick enough film the dislocations therefore lower the total energy.` },
      { name: 'Critical thickness', view: 'right', caption: v => `x = ${fmt.num(v.x, 2)}: equilibrium limit h_c = ${nm(v.F.he)}, film ${nm(v.h)}`, set: { x: 0.2, h: 3, anneal: false, quiz: 'eq' }, duration: 1,
        task: v => `The solid curve is the thickness at which dislocations begin to pay. Raise the <b>Film thickness</b> to this equilibrium limit for x = ${fmt.num(v.x, 2)} (h<sub>c</sub> in the table, within 10 %).`,
        goal: v => Math.abs(v.h - v.F.he) <= 0.1 * v.F.he, solution: { h: 13.5 },
        text: v => `For x = ${fmt.num(v.x, 2)} the limit is h<sub>c</sub> = ${nm(v.F.he)}, about ${fmt.num(v.F.he * 10 / v.F.a, 0)} unit cells. It solves h<sub>c</sub> = b(1 − ν/4)/(4π(1 + ν)·f)·[ln(h<sub>c</sub>/b) + 1], where b = ${fmt.num(v.F.b, 3)} nm is the Burgers vector, the lattice step that one dislocation carries: the larger the misfit f, the thinner the film must stay. The film is now at ${nm(v.h)}, ${fmt.num(v.h / v.F.he, 2)} times the limit.` },
      { name: 'Above the limit', view: 'right', caption: 'Grown at 550 °C, the film stays strained far above h_c', from: { x: 0.2, h: 100, anneal: false, quiz: 'meta' }, set: { quiz: 'anneal' }, duration: 1,
        ask: { q: 'A film with x = 0.20 is grown by molecular-beam epitaxy (MBE) at 550 °C to 100 nm, seven times the equilibrium limit of 13.5 nm. What do measurements on such a film find?',
          options: ['A film full of misfit dislocations, almost relaxed', 'A coherent film without dislocations', 'A film relaxed in its upper half only'], correct: 1 },
        text: v => `Bean and co-workers found no dislocations in this film, and a 250 nm film of the same alloy was still coherent. Equilibrium only says what would lower the energy. For it to happen, a dislocation has to nucleate and then glide through the film, and during growth both were too slow. The dashed curve is a fit to where films grown by MBE did begin to relax, good to about a factor of two (it gives ${nm(v.F.hm)} for x = ${fmt.num(v.x, 2)}). Between the two curves a film is metastable.` },
      { name: 'Anneal', caption: v => `After the anneal: ${fmt.num(100 * v.F.R, 0)} % relaxed, dislocations every ${isFinite(v.F.spacing) ? nm(v.F.spacing) : '–'}`, from: { x: 0.2, h: 100, anneal: false, quiz: 'anneal' }, set: { anneal: true, quiz: 'none' }, duration: 2.5,
        ask: { q: 'The metastable 100 nm film goes through a later process step at high temperature, long enough to reach equilibrium. What happens to it?',
          options: ['Nothing: the strain was frozen in when the film grew', 'Misfit dislocations form and the film relaxes', 'It becomes more strained: silicon and SiGe expand differently'], correct: 1 },
        text: v => `Heat gives the dislocations the mobility they lacked. At equilibrium they take up ${fmt.num(100 * v.F.R, 0)} % of the misfit, one every ${isFinite(v.F.spacing) ? nm(v.F.spacing) : '–'} in each direction, and the stress falls to ${gpa(v.F.sigma)}. The strain that the device needed is gone, and the dislocations stay. A metastable film limits the temperature of every step that follows it.` },
      { name: 'A film that survives', view: 'right', caption: v => `h = ${nm(v.h)}, x = ${fmt.num(v.x, 2)}: ${STATE[stateOf(v.F)].toLowerCase()}`, set: { x: 0.4, h: 30, anneal: true, quiz: 'none' }, duration: 1,
        task: 'A 30 nm film must stay strained through any anneal. Lower the <b>Germanium fraction</b> until the film is stable, and keep as much germanium as you can (within 0.02 of the highest stable value).',
        goal: v => v.F.zone === 'stable' && EP.hcEq(v.x + 0.021) < v.h, solution: { x: 0.1 },
        text: v => `With x = ${fmt.num(v.x, 2)} the misfit is ${pct(v.F.f)} and the equilibrium limit ${nm(v.F.he)}: the ${nm(v.h)} film is ${v.F.zone === 'stable' ? 'below it and cannot gain anything from dislocations, however long it is heated' : 'above it, and an anneal relaxes it'}. Thickness and germanium fraction are traded against each other. Processes that need more of both grow the film at low temperature and keep every later step at low temperature as well.` },
      { name: 'Your turn', caption: 'Other films', set: { x: 0.1, h: 30, anneal: true, quiz: 'none' }, duration: 1,
        text: 'Now switch to <b>Explore</b>. Find the thickest coherent film of Si<sub>0.5</sub>Ge<sub>0.5</sub> with and without the anneal, and compare with the measured points. Work out the product h<sub>c</sub>·f at x = 0.05 and at x = 0.6: is it a constant? (Task 4 below the figure compares it with b/2.) Follow the spacing of the dislocations as a relaxed film grows thicker.' },
    ],
  });
}());
