/* Physics model – standing waves in a photoresist film on a reflecting substrate and the swing curve.
   Usable in the browser (needs ../oxidation/model.js and ../development/model.js loaded first) and in Node tests.
   Units: nm for lengths and wavelengths, 1/µm for absorption coefficients.

   Stack, from the top: air / [top anti-reflective coating] / resist / [SiO₂ or bottom anti-reflective coating] /
   substrate (silicon or aluminium, taken as infinitely thick). A plane wave falls on it at normal incidence.
   Every layer has a complex refractive index N = n + i·κ (the sources write n − i·κ; the sign only fixes the sign of
   the time dependence). In each layer the field is the sum of a wave going down and a wave going up,
     E(z) = E⁺·e^{+i·2π·N·z/λ} + E⁻·e^{−i·2π·N·z/λ},
   and E and H ∝ N·(E⁺ − E⁻) are continuous at every interface. The amplitudes are found exactly by starting in the
   substrate (only a wave going down) and stepping upwards through the interfaces: the same result as the Airy sum of
   all multiple reflections (M. Born, E. Wolf, Principles of Optics, 7th ed., §1.6; for one film it is eq. (1) of [M86]).
     relative intensity in the resist        I(z)/I₀ = n·|E(z)|²/|E₀⁺|²       ([M86] eq. (2) contains the same factor n in T₁₂)
     absorbed per unit depth                 dA/dz = α·I(z)/I₀,   α = 4π·κ/λ   ([M94a] eq. (1))
     energy flux (fraction of the incident)  S(z) = Re[conj(E)·N·(E⁺ − E⁻)]/|E₀⁺|²
     reflectivity R = |E₀⁻/E₀⁺|²,  absorbed in the resist A = S(top) − S(bottom),  R + A(all layers) + T(substrate) = 1.

   SOURCES (each one opened and read for this page, 2026-12-23)
   [M86]  C. A. Mack, "Analytical expression for the standing wave intensity in photoresist", Appl. Opt. 25 (1986)
          1958–1961 (PDF on lithoguru.com). Eq. (1): field in a film on a substrate; eq. (2): intensity for a weakly
          absorbing film; p. 1958: "the intensity within the thin film varies sinusoidally with a period of λ/2n₂";
          eq. (3), p. 1959: further films under the resist enter through an effective reflection coefficient.
   [M94a] C. A. Mack, "Standing waves in photoresist", The Lithography Tutor, Microlithography World, Spring 1994
          (lithoguru.com). Eq. (1): α = 4πκ/λ; eqs. (2), (3): τ_ij = 2N_i/(N_i + N_j), ρ_ij = (N_i − N_j)/(N_i + N_j);
          eq. (10): total field; eq. (12): period λ/2n₂; less reflection or more absorption (a dye) lowers the amplitude.
   [M94b] C. A. Mack, "Swing curves", The Lithography Tutor, Summer 1994. Eq. (5): reflectivity of the coated wafer
          against resist thickness; eq. (6): period λ/2n₂, the same as that of the standing wave; dose to clear and
          line width swing with the reflectivity; ρ₂₃ = 0 (bottom coating) or ρ₁₂ = 0 (top coating) removes the swing.
   [M97a] C. A. Mack, "Lithography on reflective substrates", The Lithography Expert, Spring 1997: at the i-line a
          typical resist on silicon has |ρ| ≈ 0.63, on aluminium |ρ| = 0.93; a film under the resist shifts the phase
          of the reflection and with it the swing curve. Same series, Fall 1997 ("Effect of numerical aperture
          and partial coherence on swing curves"): every angle of incidence has its own swing curve.
   [M97b] C. A. Mack, "Antireflective coatings", The Lithography Expert, Summer 1997. Eqs. (5), (6): a transparent
          quarter-wave layer D = λ/(4n) with n = √(n₁·n₃) reflects nothing (the top coating); Fig. 2: resist on a bottom
          coating with index 1.8 − i·0.2 on silicon, period about 102 nm, second minimum "at about 170 nm".
   [M99]  C. A. Mack, "Absorption and reflectivity: designing the right photoresist", The Lithography Expert, Spring
          1999. Eq. (6): swing amplitude ≈ 4·ρ₁₂·ρ₂₃·e^{−αD}, quoted there from T. A. Brunner, Proc. SPIE 1466 (1991)
          297 (Brunner's paper itself was not opened).
   [M06]  C. A. Mack, "Diffusion and resolution", The Lithography Expert, May 2006: diffusion in the post-exposure bake
          is a convolution with a Gaussian of standard deviation σ_D (the diffusion length), which multiplies a
          harmonic of period p by exp(−2·(π·σ_D/p)²).
   [MC1]  MicroChemicals GmbH, application note "Optical parameters of photoresists", table on p. 2, column AZ 1500:
          unbleached n, κ = 1.7123, 0.0358 (365 nm); 1.6906, 0.0336 (405 nm); 1.6948, 0.0227 (435 nm);
          bleached n, κ = 1.6994, 0.0058 (365 nm); 1.6714, 0.0010 (405 nm); 1.6571, 0.0003 (435 nm).
          Dill parameters at 365 nm (A = 1.0133 /µm, B = 0.2177 /µm): taken from ../development/model.js.
   [MC2]  MicroChemicals GmbH, application note "Exposure of photoresists": a mercury lamp without filters emits the
          g- (435 nm), h- (405 nm) and i-line (365 nm); "the i-line intensity usually accounts for approx. 40 % of the
          total emission of all three emission lines".
   [MC3]  MicroChemicals GmbH, application notes "Anti-reflective coatings" and "Post exposure bake": period 114 nm
          for n = 1.6 at 365 nm, ripples on the sidewalls, smoother swing with broadband exposure, top and bottom
          coatings, smoothing by diffusion in the bake. Used for statements and trends only.
   [AS]   D. E. Aspnes, A. A. Studna, Phys. Rev. B 27 (1983) 985, tabulated n, k of silicon as distributed by the
          refractiveindex.info database (file Si/nk/Aspnes.yml, public domain): 364.7 nm (3.4 eV) 6.522, 2.705.
   [RA]   A. D. Rakić, Appl. Opt. 34 (1995) 4755, tabulated n, k of evaporated aluminium as distributed by the
          refractiveindex.info database (file Al/nk/Rakic.yml): 364.66 nm 0.39877, 4.3957; 413.28 nm 0.52135, 5.0008;
          442.80 nm 0.6079, 5.3676.
   [GR]   M. A. Green, "Self-consistent optical parameters of intrinsic silicon at 300 K including temperature
          coefficients", Sol. Energy Mater. Sol. Cells 92 (2008) 1305–1310, tabulated n, k as distributed by the
          refractiveindex.info database (file Si/nk/Green-2008.yml, rows every 10 nm): 400 nm 5.613, 0.296;
          410 nm 5.330, 0.227; 420 nm 5.119, 0.176; 430 nm 4.949, 0.138; 440 nm 4.812, 0.107; 450 nm 4.691, 0.0863.
          The oxidation model keeps only every fifth row (400, 450, … nm); a straight line between 400 and 450 nm
          would give 4.97 + 0.149i at 435 nm instead of 4.88 + 0.123i, so the 10 nm rows are used here.
   SiO₂ (Malitson 1965): ../oxidation/model.js, with its source.

   ASSUMPTIONS
   - Plane wave at normal incidence, coherent and monochromatic for each line; flat, smooth, parallel interfaces.
     No lens angles, no diffraction at a mask edge, no topography.
   - The resist does not bleach: the optical constants are those of the unexposed film throughout the exposure. The
     slider for α stands for everything that changes the absorption (bleaching lowers it towards B, a dye raises it);
     the real part of the index stays at its unbleached value.
   - The other two lines scale with the slider: α_h/α_i and α_g/α_i keep the ratios of the unbleached film in [MC1].
   - Broadband exposure: three lines added as intensities with the weights 0.40 (i), 0.30 (h), 0.30 (g). The 40 % of
     the i-line is from [MC2]; the equal split of the rest is assumed. The different sensitivity of the resist to
     the three lines is not included: the plotted quantity is absorbed energy.
   - Silicon at 365 nm is the tabulated point at 364.7 nm [AS]; silicon at 405 and 435 nm is interpolated linearly
     between the 10 nm rows of [GR], aluminium between the rows of [RA]. Native oxides on silicon and on aluminium are left out.
   - Bottom coating: the example index of [M97b] (1.8 − 0.2i there, 1.8 + 0.2i in the convention of this file), used
     at all three lines. It is not a product value.
   - Top coating: the ideal transparent quarter-wave layer of [M97b] for the i-line, n = √n_resist, D = λ/(4n); the
     same film (same index, same thickness) is kept for the other two lines.
   - FREE PARAMETER σ: diffusion length of the photoproduct in the post-exposure bake. No measured value for a
     DNQ resist was found. The bake acts on the depth profile only (Gaussian convolution with mirror boundaries),
     and the profile it smooths is the intensity I(z), which is proportional to the exposed fraction for a small dose.
   - "Dose for the same absorbed energy" is the ratio of the period-averaged absorbed fraction to the actual one.
     Dose to clear and line width follow it [M94b]; neither is computed here. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../oxidation/model.js'), require('../development/model.js'));
  else root.MFW_SWING = factory(root.MFW_OX, root.MFW_DEV);
}(typeof globalThis !== 'undefined' ? globalThis : this, function (OX, DEV) {
  'use strict';
  // ---------------------------------------------------------------- complex numbers as [re, im]
  const cadd = (a, b) => [a[0] + b[0], a[1] + b[1]], csub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const cdiv = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
  const cexpi = z => { const m = Math.exp(-z[1]); return [m * Math.cos(z[0]), m * Math.sin(z[0])]; };   // e^{i·z}
  const abs2 = a => a[0] * a[0] + a[1] * a[1];

  // ---------------------------------------------------------------- sourced constants
  /** Exposure lines of a mercury lamp, nm, as the resist table lists them [MC1], and their share of the three-line
      emission: 0.40 for the i-line [MC2], the rest split equally (assumption). */
  const LINES = { i: { lambda: 365, w: 0.40 }, h: { lambda: 405, w: 0.30 }, g: { lambda: 435, w: 0.30 } };
  /** AZ 1500 resist, [MC1] p. 2: n and κ of the unbleached and the fully bleached film. */
  const RESIST = {
    i: { n: 1.7123, k: 0.0358, nB: 1.6994, kB: 0.0058 },
    h: { n: 1.6906, k: 0.0336, nB: 1.6714, kB: 0.0010 },
    g: { n: 1.6948, k: 0.0227, nB: 1.6571, kB: 0.0003 },
  };
  /** Absorption coefficient α = 4πκ/λ in 1/µm ([M94a] eq. (1)). */
  const alphaOf = (k, lnm) => 4 * Math.PI * k / lnm * 1000;
  const kappaOf = (alpha, lnm) => alpha * lnm / (4000 * Math.PI);
  /** Unbleached and bleached absorption of AZ 1500 at 365 nm from the Dill parameters: A + B and B, 1/µm. */
  const ALPHA0 = DEV.DILL.A + DEV.DILL.B, ALPHA_BLEACHED = DEV.DILL.B;
  /** Silicon [AS] at the i-line; [GR] between 400 and 450 nm (λ nm, n, k); the oxidation model above that. */
  const SI_365 = [6.522, 2.705];
  const SI_GREEN = [[400, 5.613, 0.296], [410, 5.330, 0.227], [420, 5.119, 0.176], [430, 4.949, 0.138], [440, 4.812, 0.107], [450, 4.691, 0.0863]];
  function nkSi(lnm) {
    if (lnm < 400) return SI_365;
    const t = SI_GREEN;
    for (let j = 1; j < t.length; j++) if (lnm <= t[j][0]) {
      const u = (lnm - t[j - 1][0]) / (t[j][0] - t[j - 1][0]);
      return [t[j - 1][1] + u * (t[j][1] - t[j - 1][1]), t[j - 1][2] + u * (t[j][2] - t[j - 1][2])];
    }
    return OX.nkSi(lnm);
  }
  /** Evaporated aluminium [RA]: λ nm, n, k. */
  const AL_NK = [[364.66, 0.39877, 4.3957], [413.28, 0.52135, 5.0008], [442.80, 0.6079, 5.3676]];
  function nkAl(lnm) {
    const t = AL_NK;
    if (lnm <= t[0][0]) return [t[0][1], t[0][2]];
    for (let j = 1; j < t.length; j++) if (lnm <= t[j][0]) {
      const u = (lnm - t[j - 1][0]) / (t[j][0] - t[j - 1][0]);
      return [t[j - 1][1] + u * (t[j][1] - t[j - 1][1]), t[j - 1][2] + u * (t[j][2] - t[j - 1][2])];
    }
    return [t[t.length - 1][1], t[t.length - 1][2]];
  }
  /** Example bottom anti-reflective coating of [M97b], Fig. 2. */
  const BARC_N = [1.8, 0.2];
  /** Ideal top coating for the i-line [M97b] eqs. (5), (6): index and thickness (nm). */
  const TARC = { n: Math.sqrt(RESIST.i.n), d: LINES.i.lambda / (4 * Math.sqrt(RESIST.i.n)) };

  /** Period of the standing wave and of the swing curve at the i-line, λ/(2n), nm ([M86], [M94b] eq. (6)). */
  const PERIOD = LINES.i.lambda / (2 * RESIST.i.n);

  const SUBSTRATES = {
    si: { name: 'silicon', short: 'Si', mat: 'si', under: null },
    al: { name: 'aluminium', short: 'Al', mat: 'metal', under: null },
    ox: { name: 'SiO₂ on silicon', short: 'Si', mat: 'si', under: 'sio2' },
    barc: { name: 'bottom coating on silicon', short: 'Si', mat: 'si', under: 'barc' },
  };

  // ---------------------------------------------------------------- the stack
  /** Layers of the stack for one line. o: { sub, du (nm, thickness of the oxide or bottom coating), D (nm, resist),
      alpha (1/µm at 365 nm), tarc (bool) }. Returns { lam, layers: [{ N, d, id }], Nsub, ir (index of the resist) }. */
  function stackOf(o, line = 'i') {
    const lam = LINES[line].lambda, rs = RESIST[line];
    const alpha = o.alpha * alphaOf(rs.k, lam) / alphaOf(RESIST.i.k, LINES.i.lambda);   // the other lines scale with the slider
    const layers = [];
    if (o.tarc) layers.push({ N: [TARC.n, 0], d: TARC.d, id: 'tarc' });
    const ir = layers.length;
    layers.push({ N: [rs.n, kappaOf(alpha, lam)], d: o.D, id: 'resist' });
    const S = SUBSTRATES[o.sub];
    if (S.under === 'sio2' && o.du > 0) layers.push({ N: [OX.nSiO2(lam), 0], d: o.du, id: 'under' });
    if (S.under === 'barc' && o.du > 0) layers.push({ N: BARC_N, d: o.du, id: 'under' });
    return { lam, layers, Nsub: o.sub === 'al' ? nkAl(lam) : nkSi(lam), ir, alpha };
  }

  /** Exact fields in a stack. Nin: index of the medium the light comes from (real), layers: [{ N, d }] from the top,
      Nsub: substrate. Returns { r (complex amplitude reflection), R, T (flux into the substrate), amp: per layer the
      amplitudes [E⁺, E⁻] at its top, relative to the incident amplitude }. */
  function fields(Nin, layers, Nsub, lam) {
    const k0 = 2 * Math.PI / lam, m = layers.length;
    // below → above: fields just under an interface (medium Nb) to the fields just above it (medium Na)
    const up = (Na, Nb, Ep, Em) => {
      const s = cadd(Ep, Em), q = cdiv(cmul(Nb, csub(Ep, Em)), Na);
      return [[(s[0] + q[0]) / 2, (s[1] + q[1]) / 2], [(s[0] - q[0]) / 2, (s[1] - q[1]) / 2]];
    };
    let Ep = [1, 0], Em = [0, 0], Nb = Nsub;
    const amp = new Array(m);
    for (let j = m - 1; j >= 0; j--) {
      const L = layers[j];
      [Ep, Em] = up(L.N, Nb, Ep, Em);                                         // at the bottom of layer j
      const ph = [k0 * L.N[0] * L.d, k0 * L.N[1] * L.d];                      // complex phase thickness
      Ep = cmul(Ep, cexpi([-ph[0], -ph[1]])); Em = cmul(Em, cexpi(ph));       // at the top of layer j
      amp[j] = [Ep, Em];
      Nb = L.N;
    }
    [Ep, Em] = up(Nin, Nb, Ep, Em);                                           // in the medium of incidence
    const norm = Ep, r = cdiv(Em, Ep), n0 = Nin[0];
    for (let j = 0; j < m; j++) amp[j] = [cdiv(amp[j][0], norm), cdiv(amp[j][1], norm)];
    return { r, R: abs2(r), T: Nsub[0] / (n0 * abs2(norm)), amp, k0, n0 };
  }
  /** Energy flux (fraction of the incident flux) at depth z below the top of layer j. */
  function flux(F, layers, j, z) {
    const N = layers[j].N, ph = [F.k0 * N[0] * z, F.k0 * N[1] * z];
    const a = cmul(F.amp[j][0], cexpi(ph)), b = cmul(F.amp[j][1], cexpi([-ph[0], -ph[1]]));
    const E = cadd(a, b), H = cmul(N, csub(a, b));
    return (E[0] * H[0] + E[1] * H[1]) / F.n0;
  }
  /** Relative intensity n·|E|²/|E₀|² at depth z below the top of layer j. */
  function intensity(F, layers, j, z) {
    const N = layers[j].N, ph = [F.k0 * N[0] * z, F.k0 * N[1] * z];
    const a = cmul(F.amp[j][0], cexpi(ph)), b = cmul(F.amp[j][1], cexpi([-ph[0], -ph[1]]));
    return N[0] * abs2(cadd(a, b)) / F.n0;
  }

  /** One line: reflectivity, absorbed fractions and the two reflectivities the swing ratio needs. */
  function solveLine(o, line = 'i') {
    const st = stackOf(o, line), F = fields([1, 0], st.layers, st.Nsub, st.lam), ir = st.ir, Nr = st.layers[ir].N;
    const A = flux(F, st.layers, ir, 0) - flux(F, st.layers, ir, o.D);
    // reflection seen from inside the resist: downwards at everything below it, upwards at everything above it
    const below = fields(Nr, st.layers.slice(ir + 1), st.Nsub, st.lam);
    const above = fields(Nr, st.layers.slice(0, ir).reverse(), [1, 0], st.lam);
    const R1 = abs2(above.r), R2 = abs2(below.r), aD = st.alpha * o.D / 1000;
    // the same film with the intensities of all partial beams added instead of their fields (no interference)
    const e = Math.exp(-aD), den = 1 - R1 * R2 * e * e;
    const Rbar = R1 + (1 - R1) ** 2 * R2 * e * e / den, Abar = (1 - R1) * (1 - e) * (1 + R2 * e) / den;
    return { line, lam: st.lam, n: Nr[0], kappa: Nr[1], alpha: st.alpha, R: F.R, A, T: F.T, rest: 1 - F.R - A - F.T,
      Rbar, Abar, R1, R2, rho2: below.r, phase2: Math.atan2(below.r[1], below.r[0]) * 180 / Math.PI,
      S: 4 * Math.sqrt(R1 * R2) * Math.exp(-aD), period: st.lam / (2 * Nr[0]), F, st };
  }
  const linesOf = spec => (spec === 'ghi' ? ['i', 'h', 'g'] : ['i']);
  /** Weighted over the lines of the spectrum ('i' or 'ghi'): R, A, T as fractions of the incident light. */
  function solve(o) {
    const ls = linesOf(o.spec), per = ls.map(l => solveLine(o, l));
    const ws = ls.length === 1 ? [1] : ls.map(l => LINES[l].w);
    const sum = key => per.reduce((s, q, j) => s + ws[j] * q[key], 0);
    return { per, ws, R: sum('R'), A: sum('A'), T: sum('T'), rest: sum('rest'), Rbar: sum('Rbar'), Abar: sum('Abar'), i: per[0] };
  }
  /** Relative intensity I(z)/I₀ in the resist at nz + 1 depths from 0 to D (weighted over the lines). */
  function profile(o, nz = 200, sol = solve(o)) {
    const out = new Float64Array(nz + 1);
    sol.per.forEach((q, j) => { for (let m = 0; m <= nz; m++) out[m] += sol.ws[j] * intensity(q.F, q.st.layers, q.st.ir, o.D * m / nz); });
    return out;
  }
  /** The lowest period of the standing wave, just above the bottom of the resist, sampled every 0.5 nm:
      modulation (I_max − I_min)/(I_max + I_min) and the ratio I_min/I_max. */
  function nearSubstrate(o, sol = solve(o)) {
    let lo = Infinity, hi = 0;
    for (let z = o.D - PERIOD; z <= o.D + 1e-9; z += 0.5) {
      let s = 0;
      sol.per.forEach((q, j) => { s += sol.ws[j] * intensity(q.F, q.st.layers, q.st.ir, z); });
      lo = Math.min(lo, s); hi = Math.max(hi, s);
    }
    return { mod: (hi - lo) / (hi + lo), ratio: lo / hi, max: hi, min: lo };
  }
  /** Mack's approximate intensity for a weakly absorbing film on a substrate, [M86] eq. (2) – one line, no top
      coating. [M86] writes N = n − iκ, so its im{ρ₂₃} is the negative of the one computed here. */
  function mackIntensity(o, z, line = 'i') {
    const q = solveLine({ ...o, tarc: false }, line), n = q.n, a = q.alpha / 1000, D = o.D;
    const r12 = (1 - n) / (1 + n), T12 = 4 * n / (1 + n) ** 2, r23 = q.rho2;
    const g = d => 2 * Math.exp(-a * d) * (r23[0] * Math.cos(4 * Math.PI * n * d / q.lam) - r23[1] * Math.sin(4 * Math.PI * n * d / q.lam));
    return T12 * Math.exp(-a * z) * (1 + g(D - z) + q.R2 * Math.exp(-2 * a * (D - z))) / (1 + r12 * g(D) + r12 * r12 * q.R2 * Math.exp(-2 * a * D));
  }

  /** R, A and their values without interference against resist thickness: arrays over Ds (nm). */
  function sweep(o, Ds) {
    const n = Ds.length, R = new Float64Array(n), A = new Float64Array(n), Rbar = new Float64Array(n), Abar = new Float64Array(n);
    Ds.forEach((D, j) => { const s = solve({ ...o, D }); R[j] = s.R; A[j] = s.A; Rbar[j] = s.Rbar; Abar[j] = s.Abar; });
    return { R, A, Rbar, Abar };
  }
  /** One i-line period of the swing curve centred on the thickness o.D (n samples): extremes of R and A measured
      against the same film without interference. swingR = peak-to-peak of the reflectivity; swingA = peak-to-peak of
      the absorbed fraction divided by its value without interference at o.D. */
  function onePeriod(o, n = 48) {
    let rMax = -9, rMin = 9, aMax = -9, aMin = 9, DRmin = o.D, DRmax = o.D;
    for (let j = 0; j < n; j++) {
      const D = o.D + PERIOD * ((j + 0.5) / n - 0.5), s = solve({ ...o, D }), dr = s.R - s.Rbar, da = s.A - s.Abar;
      if (dr > rMax) { rMax = dr; DRmax = D; }
      if (dr < rMin) { rMin = dr; DRmin = D; }
      aMax = Math.max(aMax, da); aMin = Math.min(aMin, da);
    }
    const s0 = solve(o);
    return { period: PERIOD, swingR: rMax - rMin, swingA: (aMax - aMin) / s0.Abar, DRmin, DRmax };
  }

  /** Gaussian convolution of a depth profile sampled every dz (nm) with standard deviation sigma (nm); the film
      surfaces are mirrors for the diffusing species (no flux through them). [M06] */
  function diffuse(ys, dz, sigma) {
    if (!(sigma > 0)) return Float64Array.from(ys);
    const n = ys.length, h = Math.min(Math.ceil(4 * sigma / dz), 4 * (n - 1)), w = new Float64Array(2 * h + 1);
    let ws = 0;
    for (let j = -h; j <= h; j++) { w[j + h] = Math.exp(-0.5 * (j * dz / sigma) ** 2); ws += w[j + h]; }
    const out = new Float64Array(n), per = 2 * (n - 1);
    for (let m = 0; m < n; m++) {
      let s = 0;
      for (let j = -h; j <= h; j++) { let q = ((m + j) % per + per) % per; if (q >= n) q = per - q; s += w[j + h] * ys[q]; }
      out[m] = s / ws;
    }
    return out;
  }
  /** Factor by which a diffusion length sigma damps a modulation of period p ([M06]). */
  const damping = (sigma, p) => Math.exp(-2 * (Math.PI * sigma / p) ** 2);
  /** Modulation (max − min)/(max + min) of a sampled profile between the indices a and b. */
  function modulation(ys, a = 0, b = ys.length - 1) {
    let lo = Infinity, hi = -Infinity;
    for (let j = a; j <= b; j++) { lo = Math.min(lo, ys[j]); hi = Math.max(hi, ys[j]); }
    return hi + lo > 0 ? (hi - lo) / (hi + lo) : 0;
  }

  return { LINES, RESIST, ALPHA0, ALPHA_BLEACHED, SI_365, SI_GREEN, AL_NK, BARC_N, TARC, SUBSTRATES, alphaOf, kappaOf, nkSi, nkAl,
    PERIOD, stackOf, fields, flux, intensity, solveLine, solve, profile, nearSubstrate, mackIntensity, sweep, onePeriod, diffuse, damping, modulation };
}));
