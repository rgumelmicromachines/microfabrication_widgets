/* Physics model – electron-beam lithography: the point-spread function of a focused electron beam in a thin resist
   on a thick substrate, the energy it deposits in a pattern of lines (proximity effect), which lines clear, and the
   time the writing takes. Lengths in µm unless a name says nm, doses in µC/cm², currents in nA, areas in mm²,
   voltages in kV, times in s.

   SOURCES (each one opened and read for this page, December 2026)
   [H] N. B. Hougs, K. S. Knudsen, M. Albrechtsen, T. Suhara, C. A. Rosiek, S. Stobbe, "Measurements, simulations,
       and models of the point-spread function of electron-beam lithography", arXiv:2506.21236, a preprint,
       https://arxiv.org/abs/2506.21236 – version 2 of 4 September 2026 read in full (HTML version); version 1 of
       26 June 2025 gives the same equations and the same Table 1, and other numbers in one row (see Table 2 below)
       eq. (2)        the point-spread function Ψ(r) is the density of energy deposited in the resist by a point
                      exposure, normalised: 2π∫Ψ(r)·r·dr = 1
       eqs. (4)–(5)   deposited dose D(x, y) = D_in·Ψ ∗ S (pattern S, incident dose D_in); after development the
                      resist is fully cleared where D(x, y) ≥ D₀. D₀, the clearing dose, is "the minimum dose required
                      to clear the center of a polygon whose size is much larger than any length scales in the PSF"
       eq. (9)        double Gaussian (2G): Ψ(r) = 1/(π(1+η)) · [ (1/α²)·e^(−r²/α²) + (η/β²)·e^(−r²/β²) ];
                      α/√2 and β/√2 are the standard deviations of the forward-scattered and the back-scattered
                      part, η their relative contribution
       eq. (10)       power law plus Gaussian (PLG):
                      Ψ(r) = 1/(π(1+η)) · [ ν⁻² / ((r/γ)^σ + e^(r²/(β/4)²)) + (η/β²)·e^(−r²/β²) ];
                      γ the radius at half maximum of the short-range part, σ the slope of the power law, ν "the
                      normalization constant of the power-law term"; η "the ratio of long- to short- and
                      intermediate-range scattering"; β and η "can be inserted directly into a 2G model"
       eq. (11)       D₀(V)/D₀(V₀) = E_tot(V₀)/E_tot(V), E_tot the energy one electron deposits in the resist
       Table 1        measured at 150 kV (Elionix ELS-F150), 180 nm of AR-P 6200 (CSAR) developed 60 s in ZED-N50:
                      on Si   D₀ = 225(5) µC/cm², β = 59(4) µm, η = 0.67(5), γ = 15(2) nm, σ = 2.69(7), ν = 24.9 nm
                      on InP  D₀ = 165(5) µC/cm², β = 23(1) µm, η = 1.16(13), γ = 12(2) nm, σ = 2.52(9), ν = 22.2 nm
                      The measured functions integrate to max(Φ) = 0.88 (Si) and 0.93 (InP) instead of 1; the
                      authors divide their cumulative curves by that value.
       Table 2        (Appendix E; "Table 1" of the Supporting Information in version 1) Monte Carlo (Geant4),
                      180 nm CSAR on Si, convolved with a beam of 4 nm full width at half maximum;
                      V (kV), E_tot (eV per electron), β (µm), η, γ (nm), σ, ν (nm):
                        5   1241  0.32  0.38  1.68  2.01  5.1        50   122   8.27  0.72  1.50  2.50  2.9
                       10    617  0.81  0.53  1.86  2.37  3.9       100    66  27.7   0.73  1.41  2.45  2.9
                       25    242  2.57  0.72  1.85  2.58  3.1       150    51  57.2   0.72  1.40  2.43  2.9
                      The 150 kV row is that of version 2; version 1 printed 48 eV, 60 µm and 0.71 there.
                      "the two model terms are poorly distinguishable at 5–10 kV, making estimates for η in this
                      range less interpretable"
       text           the 2G model "agrees well with the PPSF for large radii but fails at shorter radii, in particular
                      in the intermediate range where it deviates by up to four orders of magnitude"; the 2G curve of
                      their Fig. 5 uses the same η and β and "a value for α that replicates the short-range behavior"
                      (the value is not given); beam currents of the experiment: 0.1 nA and 10 nA; "lower currents
                      are used for small features because of intrinsically smaller spot sizes"
   [P] E. Platzgummer, C. Klein, H. Loeschner, "Electron multibeam technology for mask and wafer writing at 0.1 nm
       address grid", J. Micro/Nanolith. MEMS MOEMS 12 (2013) 031108 (open access; the copy on ims.co.at was read)
       abstract, sec. 1   512 × 512 = 262 144 programmable beams of 20 nm at 50 keV; "the max beam current through
                      the column is 1 µA"; single variable-shaped-beam mask writers provide "ca. 0.1 µA average
                      current"; "already 1 µA beam current is sufficient to meet the industrial needs of realizing 10 h
                      write time even when using a resist with an exposure dose of 100 µC/cm²"; direct writing of
                      100 wafers of 300 mm per hour would need more than 2 mA
   [N] NIST, CODATA 2022 recommended values, https://physics.nist.gov/cgi-bin/cuu/Value?h (and ?me, ?e, ?c):
       h = 6.626 070 15 × 10⁻³⁴ J/Hz (exact), m_e = 9.109 383 7139(28) × 10⁻³¹ kg, e = 1.602 176 634 × 10⁻¹⁹ C
       (exact), c = 299 792 458 m/s (exact)
   [A] Allresist GmbH, product information "AR-P 6200 (CSAR 62)" (its pages are marked "As of January 2017" to "As
       of February 2020"; the value is on a page of January 2017): dose to clear 55 µC/cm² at 30 kV for a 170 nm
       film developed in AR 600-546. Only a cross-check of the order of magnitude (another
       developer than in [H]); not used by the model. Eq. (11) puts the stack of [H] at 57 µC/cm² at 30 kV
       (between the 25 and 50 kV rows, on logarithmic axes).
   Independent sources for the same quantities – cross-checks, no number of the model comes from them:
   [E] E. H. Anderson, D. L. Olynick, W. Chao, B. Harteneck, E. Veklerov, "Influence of sub-100 nm scattering on
       high-energy electron beam lithography", J. Vac. Sci. Technol. B 19 (2001) 2504–2507 (the authors' manuscript
       at escholarship.org/uc/item/5zt36803 was read): point exposures in 40 nm of HSQ on silicon; the long range
       is a Gaussian e^(−r²/β²) with β = 8 µm at 50 kV and 26 µm at 100 kV ([H]: 8.27 and 27.7 µm); between the
       ranges the dose follows a power law of slope about 2.16 (50 kV) and 2.12 (100 kV) that "is not well
       approximated by a sum of gaussian functions" ([H]: σ = 2.50 and 2.45 for 180 nm of CSAR); below 0.5 µm the
       two voltages coincide once the 50 kV doses are doubled ([H] eq. 11: 122/66 = 1.85).
   [G] A. van de Kraats, R. Murali, "Proximity effect in e-beam lithography", note of the Georgia Tech
       nanolithography group (undated), https://www.nanolithography.gatech.edu/proximity.pdf: the double Gaussian
       in the normalised form of [H] eq. 9 (its eq. 3), and as Table I, quoted from G. Owen, J. Vac. Sci. Technol.
       B 8 (1990) 1889, for 0.5 µm of resist on silicon: α = 0.12, 0.024, 0.007 µm (calculated), β = 2.0, 9.5,
       31.2 µm and η = 0.74 (measured) at 20, 50, 100 keV. At 50 and 100 kV β of [H] lies between the two: 3–7 %
       above [E], 11–13 % below this table; η of [H] is 0.72–0.73. From 50 to 100 kV all three give β ∝ V^1.7.
   [B] H. Bartolf, K. Inderbitzin, L. B. Gómez, A. Engel, A. Schilling, J. Micromech. Microeng. 20 (2010) 125015
       (arXiv:1006.4736 read): eq. (1) is the double Gaussian in exactly the form of [H] eq. 9, traced to Chang.
   Leads that were NOT opened and are not used for any number:
   T. H. P. Chang, J. Vac. Sci. Technol. 12 (1975) 1271 (the paper the double Gaussian is usually traced to: only its
   abstract page could be read, which does not print the function); G. Owen, J. Vac. Sci. Technol. B 8 (1990) 1889
   (abstract only; its table is known here through [G]); L. D. Jackel et al., Appl. Phys. Lett. 45 (1984) 698
   (range of the back scatter on silicon against beam energy; not opened).

   THE MODEL
   A pattern exposed with the incident dose D deposits D·(Ψ ∗ pattern) ([H] eq. 4); the resist clears where that is
   at least D₀ ([H] eq. 5). All doses here are in units of D₀, so a large exposed area receives exactly 1 per unit
   dose. The point-spread function is written as a sum of Gaussians, Ψ = Σ c_k·e^(−r²/s_k²)/(π·s_k²), Σ c_k = 1. A
   rectangle x₁…x₂ by y₁…y₂ then deposits, per unit dose, Σ c_k·¼·[erf((x−x₁)/s_k) − erf((x−x₂)/s_k)]·[erf((y−y₁)/s_k)
   − erf((y−y₂)/s_k)] at the point (x, y): exact for a Gaussian.
     2G:  two components, c = 1/(1+η) with s = α and c = η/(1+η) with s = β.
     PLG: the back-scatter Gaussian as above, and the power-law term of eq. (10) replaced by a sum of Gaussians with
          non-negative weights and widths β/1.5^k, fitted by least squares to the term itself (weights from a
          multiplicative non-negative least-squares iteration). The widths have to reach β, not only the β/4 of
          the formula: the exponential in the denominator overtakes the power law only at r = 1.1–1.3 β, and
          beyond β/4 the term still holds 0.3–1 % of the dose. The sum follows eq. (10) within 4 % of the whole
          function at every radius (largest deviations inside r < 2γ, where a sum of Gaussians cannot have the
          flat top of the term) and holds the same total. Folded with a line of 100 nm or more it gives the dose
          of the exact function within 0.1 %; for a 20 nm line on the measured stacks (γ = 12–15 nm) within
          0.9 %. tests/verify.js pins all of this against a direct integration of eq. (10).
   The test pattern is a square block of side L filled with lines of width w at pitch p (the number of lines is the
   odd number nearest L/p), and one isolated line of the same width and length. Three places are evaluated, each at
   half the length of the line: the middle line of the block, its outermost line, and the isolated line.

   ASSUMPTIONS (also on the page under "Model & limitations")
   1. Threshold resist: everything that receives D₀ or more is removed, nothing else ([H] eq. 5). Real resists have a
      finite contrast and a development that proceeds in time; walls are then sloped. Near the dose at which a line
      starts to open, its width then depends on fractions of a per cent of the dose.
   2. The point-spread function does not depend on the depth in the resist, on the dose or on the place ([H]: thin
      resist on a planar, homogeneous substrate).
   3. α of the double Gaussian is a FREE PARAMETER (slider, 5–100 nm). It stands for the beam diameter, the forward
      scattering in the resist and the blur of the development together; [H] does not give the value it used. β and
      η of the 2G model are those of the PLG fit of the same stack, as [H] recommends.
   4. ν of eq. (10) is not taken from the tables but computed so that the function integrates to one ([H] eq. 2):
      ν² = 2∫r·dr/((r/γ)^σ + e^(r²/(β/4)²)). With γ and σ as tabulated this gives ν 5–15 % above the tabulated
      values for the six stacks used here (27.0 against 24.9 nm for the measured Si stack), and 3–15 % above in
      every row of both tables. Used as tabulated, the function would integrate to 1.06–1.19 instead of 1 and a
      large area would not receive its dose. Why the tables differ is not known: the rounding of γ and σ accounts
      for 5 % of ν at most (measured rows) and 1 % (simulated rows). The source calls ν the constant that
      normalises the term, which is what is computed here.
   5. Clearing doses of the simulated silicon stacks: the measured 225 µC/cm² at 150 kV scaled with E_tot of
      Table 2 by eq. (11): 47.4, 94.1, 174 and 225 µC/cm² at 25, 50, 100 and 150 kV. Not measured.
   6. The 5 kV and 10 kV rows of Table 2 are not offered: [H] warns that the two terms are "poorly
      distinguishable" there and η "less interpretable"; at 5 kV σ = 2.01 is at the edge of what can be normalised.
   7. Writing time is the exposure alone, t = D·A/I: no stage moves, no settling, no blanking, no calibration. The
      beam current is independent of α here; in a real column a larger current comes with a larger spot ([H]). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MFW_EBEAM = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  // ---------------------------------------------------------------- constants [N]
  const H_PLANCK = 6.62607015e-34, M_E = 9.1093837139e-31, Q_E = 1.602176634e-19, C_LIGHT = 299792458;

  // ---------------------------------------------------------------- stacks [H]: 180 nm CSAR; lengths as tabulated
  // V kV, Etot eV per electron, beta µm, eta, gamma nm, sigma, nuTab nm, D0 µC/cm² (measured sets only)
  const SETS = {
    si25: { V: 25, sub: 'Si', measured: false, Etot: 242, beta: 2.57, eta: 0.72, gamma: 1.85, sigma: 2.58, nuTab: 3.1 },   // Table 2
    si50: { V: 50, sub: 'Si', measured: false, Etot: 122, beta: 8.27, eta: 0.72, gamma: 1.50, sigma: 2.50, nuTab: 2.9 },   // Table 2
    si100: { V: 100, sub: 'Si', measured: false, Etot: 66, beta: 27.7, eta: 0.73, gamma: 1.41, sigma: 2.45, nuTab: 2.9 },  // Table 2
    si150: { V: 150, sub: 'Si', measured: false, Etot: 51, beta: 57.2, eta: 0.72, gamma: 1.40, sigma: 2.43, nuTab: 2.9 },  // Table 2 (v1 of the preprint: 48, 60, 0.71)
    si150m: { V: 150, sub: 'Si', measured: true, D0: 225, beta: 59, eta: 0.67, gamma: 15, sigma: 2.69, nuTab: 24.9 },      // Table 1, row "Si"
    inp150m: { V: 150, sub: 'InP', measured: true, D0: 165, beta: 23, eta: 1.16, gamma: 12, sigma: 2.52, nuTab: 22.2 },    // Table 1, row "InP"
  };
  const D0_REF = 225, ETOT_REF = 51;                       // [H] Table 1 (Si, 150 kV) and Table 2 (150 kV)
  /** Clearing dose of a large area (µC/cm²): measured, or scaled by [H] eq. (11) (assumption 5). */
  const clearingDose = key => { const s = SETS[key]; return s.measured ? s.D0 : D0_REF * ETOT_REF / s.Etot; };

  // tool currents named by the sources (nA)
  const I_GAUSS = [0.1, 10];            // [H]: the two currents of the point exposures, Gaussian beam at 150 kV
  const I_VSB = 100, I_MULTI = 1000;    // [P]: variable shaped beam "ca. 0.1 µA average", multibeam mask writer 1 µA
  const N_BEAMS = 512 * 512;            // [P]

  // ---------------------------------------------------------------- mathematics
  /** Complementary error function (Numerical Recipes "erfcc", fractional error below 1.2e-7 everywhere). */
  function erfc(x) {
    const z = Math.abs(x), t = 1 / (1 + 0.5 * z);
    const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 +
      t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
    return x >= 0 ? r : 2 - r;
  }
  /** ½·[erf(a) − erf(b)] without cancellation in the tails. */
  const halfErfDiff = (a, b) => (a > 0 && b > 0 ? 0.5 * (erfc(b) - erfc(a)) : a < 0 && b < 0 ? 0.5 * (erfc(-a) - erfc(-b)) : 0.5 * (erfc(b) - erfc(a)));

  /** Relativistic de Broglie wavelength of an electron accelerated through V kilovolts (pm). */
  function wavelength(VkV) {
    const eV = Q_E * VkV * 1e3;
    return 1e12 * H_PLANCK / Math.sqrt(2 * M_E * eV * (1 + eV / (2 * M_E * C_LIGHT * C_LIGHT)));
  }

  // ---------------------------------------------------------------- point-spread functions (r, α, β in µm; µm⁻²)
  /** [H] eq. (9); the two terms separately as .fwd and .back. */
  function psf2G(r, alpha, beta, eta) {
    const k = 1 / (Math.PI * (1 + eta));
    const fwd = k / (alpha * alpha) * Math.exp(-r * r / (alpha * alpha)), back = k * eta / (beta * beta) * Math.exp(-r * r / (beta * beta));
    return { fwd, back, total: fwd + back };
  }
  /** Fraction of the dose inside the radius r for the double Gaussian (closed form). */
  const cdf2G = (r, alpha, beta, eta) => (1 - Math.exp(-r * r / (alpha * alpha)) + eta * (1 - Math.exp(-r * r / (beta * beta)))) / (1 + eta);

  /** Short-range term of [H] eq. (10) without its prefactor: 1 at r = 0, ½ at r = γ, a power law beyond; the Gaussian
      of width β/4 in the denominator ends it near r = 1.1–1.3 β. */
  const plShape = (s, r) => 1 / ((r / (s.gamma * 1e-3)) ** s.sigma + Math.exp((4 * r / s.beta) ** 2));
  const memo = new Map();
  /** ν² (µm²) that normalises eq. (10): 2∫r·plShape dr (Simpson's rule in ln r; assumption 4). */
  function nu2(key) {
    const id = 'nu|' + key;
    if (!memo.has(id)) {
      const s = SETS[key], r0 = s.gamma * 1e-8, a = Math.log(r0), b = Math.log(3 * s.beta), n = 8000, h = (b - a) / n;
      let sum = 0;
      for (let i = 0; i <= n; i++) { const r = Math.exp(a + i * h); sum += r * r * plShape(s, r) * (i === 0 || i === n ? 1 : i % 2 ? 4 : 2); }
      memo.set(id, 2 * sum * h / 3 + r0 * r0);            // + the disc inside r0, where the term is 1
    }
    return memo.get(id);
  }
  /** [H] eq. (10) with ν from nu2(); the two terms separately as .short and .back. */
  function psfPLG(r, key) {
    const s = SETS[key], k = 1 / (Math.PI * (1 + s.eta));
    const short = k * plShape(s, r) / nu2(key), back = k * s.eta / (s.beta * s.beta) * Math.exp(-r * r / (s.beta * s.beta));
    return { short, back, total: short + back };
  }

  // ---------------------------------------------------------------- the same functions as sums of Gaussians
  /** Components [{ c: share of the dose, s: 1/e radius (µm) }] of the double Gaussian. */
  const mix2G = (alpha, beta, eta) => [{ c: 1 / (1 + eta), s: alpha }, { c: eta / (1 + eta), s: beta }];
  const MIX_Q = 1.5;
  /** Components of the PLG function: Gaussians of widths β/1.5^k for the power-law term, one for the back scatter. */
  function mixPLG(key) {
    const id = 'mix|' + key;
    if (memo.has(id)) return memo.get(id);
    const s = SETS[key], g = s.gamma * 1e-3, v2 = nu2(key);
    const sk = [];
    for (let w = s.beta; w > 0.3 * g; w /= MIX_Q) sk.push(w);
    const M = 420, r0 = 0.02 * g, r1 = 1.5 * s.beta, rs = [];
    for (let j = 0; j < M; j++) rs.push(r0 * (r1 / r0) ** (j / (M - 1)));
    // residual relative to the whole function (short-range term + back scatter), so that the far tail of the term,
    // which lies orders of magnitude under the back scatter, does not steer the fit
    const wt = rs.map(r => 1 / (plShape(s, r) + s.eta * v2 / (s.beta * s.beta) * Math.exp(-r * r / (s.beta * s.beta))));
    const A = sk.map(w => rs.map((r, j) => Math.exp(-r * r / (w * w)) * wt[j])), b = rs.map((r, j) => plShape(s, r) * wt[j]);
    const K = sk.length, AtA = [], Atb = [];
    for (let i = 0; i < K; i++) {
      const row = new Float64Array(K);
      for (let k = 0; k < K; k++) { let t = 0; for (let j = 0; j < M; j++) t += A[i][j] * A[k][j]; row[k] = t; }
      AtA.push(row);
      let t = 0; for (let j = 0; j < M; j++) t += A[i][j] * b[j];
      Atb.push(t);
    }
    // non-negative least squares by multiplicative updates (all entries of A and b are positive)
    let x = new Float64Array(K).fill(0.1);
    for (let it = 0; it < 12000; it++) {
      const y = new Float64Array(K);
      for (let i = 0; i < K; i++) { let t = 0; for (let k = 0; k < K; k++) t += AtA[i][k] * x[k]; y[i] = x[i] * Atb[i] / (t + 1e-300); }
      x = y;
    }
    // same total as the term itself: Σ x_k·s_k² = ν²
    let tot = 0; for (let k = 0; k < K; k++) tot += x[k] * sk[k] * sk[k];
    const comps = [];
    for (let k = 0; k < K; k++) { const c = x[k] * sk[k] * sk[k] / tot / (1 + s.eta); if (c > 1e-9) comps.push({ c, s: sk[k] }); }
    comps.push({ c: s.eta / (1 + s.eta), s: s.beta });
    memo.set(id, comps);
    return comps;
  }
  /** Value of a sum of Gaussians at the radius r (µm⁻²). */
  const mixValue = (comps, r) => comps.reduce((t, k) => t + k.c / (Math.PI * k.s * k.s) * Math.exp(-r * r / (k.s * k.s)), 0);
  /** Fraction of the dose inside the radius r. */
  const mixCdf = (comps, r) => comps.reduce((t, k) => t + k.c * (1 - Math.exp(-r * r / (k.s * k.s))), 0);
  /** Components for a state: { set, model: '2g' | 'plg', alpha (nm) }. */
  const mixOf = o => (o.model === 'plg' ? mixPLG(o.set) : mix2G(o.alpha * 1e-3, SETS[o.set].beta, SETS[o.set].eta));

  // ---------------------------------------------------------------- the test pattern
  const PLACES = ['centre', 'edge', 'iso'];
  /** Number of lines in the block: the odd number nearest L/p, at least 1. */
  const lineCount = (L, p) => Math.max(1, 2 * Math.round((L / p - 1) / 2) + 1);
  /** First and last line centre (µm) seen from the probed line at x = 0. */
  function extent(place, L, p) {
    const N = lineCount(L, p);
    if (place === 'iso') return { N: 1, lo: 0, hi: 0 };
    return place === 'centre' ? { N, lo: -(N - 1) / 2 * p, hi: (N - 1) / 2 * p } : { N, lo: -(N - 1) * p, hi: 0 };
  }
  /**
   * Energy deposited at x (µm from the centre of the probed line, at half the line length), per unit of incident
   * dose and in units of what a large area receives. g: { comps, w, p, L (µm), place }.
   * A component much wider than the pitch (s ≥ 3p) sees the lines as a uniform grey of density w/p: the sum over
   * the lines is replaced by its integral (midpoint rule). Narrow components are summed line by line. Against
   * the sum over every line the result differs by less than 0.1 % (0.041 % at worst in tests/verify.js).
   */
  function energy(g, x) {
    const { comps, w, p, L } = g, e = extent(g.place, L, p), single = e.N === 1;
    let sum = 0;
    for (const k of comps) {
      const s = k.s, fy = 1 - erfc(L / (2 * s));                          // lines of length L, probed at mid-length
      let t;
      if (!single && s >= 3 * p) t = (w / p) * halfErfDiff((x - e.lo + p / 2) / s, (x - e.hi - p / 2) / s);
      else {
        const reach = 6 * s + w / 2;
        const i0 = single ? 0 : Math.max(0, Math.ceil((x - reach - e.lo) / p)), i1 = single ? 0 : Math.min(e.N - 1, Math.floor((x + reach - e.lo) / p));
        t = 0;
        for (let i = i0; i <= i1; i++) { const xc = e.lo + i * p; t += halfErfDiff((x - xc + w / 2) / s, (x - xc - w / 2) / s); }
      }
      sum += k.c * t * fy;
    }
    return sum;
  }
  /** Geometry object for a state { set, model, alpha (nm), w (nm), dens (line width over pitch), L (µm) } and a place. */
  function geometry(o, place) { const w = o.w * 1e-3; return { comps: mixOf(o), w, p: w / o.dens, L: o.L, place }; }
  /** Sampled profile for plotting: energy per unit dose at n + 1 points from x0 to x1 (µm). */
  function profile(g, x0, x1, n) {
    const xs = new Float64Array(n + 1), es = new Float64Array(n + 1);
    for (let i = 0; i <= n; i++) { xs[i] = x0 + (x1 - x0) * i / n; es[i] = energy(g, xs[i]); }
    return { xs, es };
  }
  /** Root of f between a and b (f(a) and f(b) of opposite sign): regula falsi with the Illinois step, to |Δ| < tol. */
  function root(f, a, b, fa, fb, tol) {
    for (let i = 0; i < 80; i++) {
      let m = (fa * b - fb * a) / (fa - fb);
      if (!(m > Math.min(a, b) && m < Math.max(a, b))) m = (a + b) / 2;
      const fm = f(m);
      if (fm === 0 || Math.abs(b - a) < tol) return m;
      if (fm * fb < 0) { a = b; fa = fb; } else fa /= 2;
      b = m; fb = fm;
    }
    return b;
  }
  /** Root of energy(x)·dose = 1 between a (cleared) and b (not cleared). */
  function crossing(g, dose, a, b) {
    const f = x => energy(g, x) * dose - 1;
    return root(f, a, b, f(a), f(b), 1e-8);
  }
  /**
   * What the probed line looks like after development at the incident dose `dose` (in units of D₀):
   * { state: 'none' | 'line' | 'merged', width (µm), left, right (edges, µm) }.
   * 'none': the centre of the line does not clear. 'merged': the resist between this line and its neighbour clears
   * too (the middle of the space receives D₀), so no line is left to measure; width is then the pitch.
   */
  function printed(g, dose) {
    if (energy(g, 0) * dose < 1) return { state: 'none', width: 0, left: 0, right: 0 };
    const half = g.p / 2, far = g.w / 2 + 8 * g.comps.reduce((m, k) => Math.max(m, k.s), 0) + g.p;
    const inBlock = g.place !== 'iso';
    // towards the block (negative x): up to the middle of the space
    let left;
    if (inBlock) { if (energy(g, -half) * dose >= 1) return { state: 'merged', width: g.p, left: -half, right: half }; left = crossing(g, dose, 0, -half); }
    else left = crossing(g, dose, 0, -far);
    let right;
    if (g.place === 'centre') { if (energy(g, half) * dose >= 1) return { state: 'merged', width: g.p, left: -half, right: half }; right = crossing(g, dose, 0, half); }
    else right = crossing(g, dose, 0, far);
    return { state: 'line', width: right - left, left, right };
  }
  /**
   * Incident dose (units of D₀) at which the probed line clears to its designed width; Infinity if the space to the
   * neighbour clears before the line is wide enough. Also .onset, the dose at which the centre of the line starts to clear.
   */
  function doseToSize(g) {
    const onset = 1 / energy(g, 0);
    // largest dose that still leaves resist between this line and its neighbour (none for the isolated line)
    const eSpace = g.place === 'iso' ? 0 : energy(g, -g.p / 2), merge = eSpace > 0 ? 1 / eSpace : Infinity;
    if (!(merge > onset)) return { dose: Infinity, onset, merge };
    // symmetric places: both edges reach ±w/2 at the same dose
    if (g.place !== 'edge') { const d = 1 / energy(g, g.w / 2); return { dose: d < merge ? d : Infinity, onset, merge }; }
    const f = d => { const r = printed(g, d); return (r.state === 'merged' ? g.p : r.width) - g.w; };
    let hi = isFinite(merge) ? merge * (1 - 1e-9) : onset * 2;
    if (!isFinite(merge)) for (let i = 0; i < 80 && f(hi) < 0; i++) hi *= 1.5;
    const flo = f(onset), fhi = f(hi);
    if (!(fhi >= 0)) return { dose: Infinity, onset, merge };
    return { dose: flo >= 0 ? onset : root(f, onset, hi, flo, fhi, 1e-9 * onset), onset, merge };
  }
  /** Cleared intervals [[x1, x2], …] of a sampled profile at the incident dose `dose` (linear between the samples). */
  function clearedIntervals(xs, es, dose) {
    const out = [], thr = 1 / dose;
    let start = es[0] >= thr ? xs[0] : null;
    for (let i = 1; i < xs.length; i++) {
      const a = es[i - 1] >= thr, b = es[i] >= thr;
      if (a === b) continue;
      const x = xs[i - 1] + (thr - es[i - 1]) / (es[i] - es[i - 1]) * (xs[i] - xs[i - 1]);
      if (b) start = x; else { out.push([start, x]); start = null; }
    }
    if (start !== null) out.push([start, xs[xs.length - 1]]);
    return out;
  }
  /** Everything the page shows for one place at one dose. */
  function analyse(o, place) {
    const g = geometry(o, place), size = doseToSize(g), now = printed(g, o.dose);
    return { g, place, centre: energy(g, 0), space: place === 'iso' ? energy(g, g.p / 2) : energy(g, -g.p / 2), toSize: size.dose, onset: size.onset, merge: size.merge, ...now };
  }

  // ---------------------------------------------------------------- limits used in the explanations (double Gaussian)
  /** Energy per unit dose at the centre of a long line, α ≪ w ≪ β (and spaces ≫ α), where F is what the back-scatter
      Gaussian alone, folded with the pattern, gives at the line: the written share of the area within about β
      (0: isolated line; w/p: deep in a block much larger than β; half of that at a straight block edge). */
  const centreLimit = (eta, F) => (1 + eta * F) / (1 + eta);
  /** Dose to size in the same limit, in units of D₀: the edge of the line receives (½ + η·F)/(1+η) per unit dose. */
  const sizeLimit = (eta, F) => (1 + eta) / (0.5 + eta * F);

  // ---------------------------------------------------------------- writing time
  /** Exposure time (s) for the dose D (µC/cm²) over the exposed area A (mm²) with the beam current I (nA): t = D·A/I. */
  const writeTime = (D, A, I) => (D * 1e-6) * (A * 1e-2) / (I * 1e-9);
  /** Electrons per area for a dose (µC/cm²), in electrons per nm². */
  const electronsPerNm2 = D => D * 1e-6 / Q_E / 1e14;

  return { H_PLANCK, M_E, Q_E, C_LIGHT, SETS, D0_REF, ETOT_REF, I_GAUSS, I_VSB, I_MULTI, N_BEAMS, MIX_Q, PLACES,
    erfc, halfErfDiff, wavelength, clearingDose, psf2G, cdf2G, plShape, nu2, psfPLG, mix2G, mixPLG, mixValue, mixCdf, mixOf,
    lineCount, extent, energy, geometry, profile, root, crossing, printed, doseToSize, clearedIntervals, analyse, centreLimit, sizeLimit, writeTime, electronsPerNm2 };
}));
