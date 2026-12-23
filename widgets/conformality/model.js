/* Physics model – conformality: how far a reactive gas coats the walls of a trench, with a self-limiting surface
   reaction (one precursor pulse of atomic layer deposition, ALD) and without one (steady growth, as in CVD).
   One-dimensional Knudsen diffusion down the trench with loss to the walls. Lengths in units of the trench width,
   exposure (pressure × time) in Pa·s, thickness in nm.

   SOURCES (each one opened and read in full for this page, December 2026; all three are open copies of the
   published versions)
   [Y] M. Ylilammi, O. M. E. Ylivaara, R. L. Puurunen, "Modeling growth kinetics of thin films made by atomic layer
       deposition in lateral high-aspect-ratio structures", J. Appl. Phys. 123 (2018) 205301,
       https://acris.aalto.fi/ws/portalfiles/portal/21780044/CHEM_Ylilammi_et_al_Modeling_growth_2018_Journal_of_Applied_Physics.pdf
       eq. (2)        mean speed of the molecules  v = √(8RT/(πM))
       eqs. (4)–(5)   Knudsen diffusion coefficient  D_Kn = h·√(8RT/(9πM)) = h·v/3, with the hydraulic diameter
                      h = 2/(1/H + 1/W) of a channel of height H and width W; for W ≫ H, h = 2H
       eq. (9)        adsorption density in saturation from the growth per cycle: q = (b_film/b_A)·ρ·gpc_sat·N₀/M
       eqs. (11), (14), (16)  Langmuir adsorption: rate (1 − θ)·c·Q·p per area with Q = N₀/√(2πMRT) (wall collisions
                      per area, time and unit pressure) and dθ/dt = rate/q; c is a "lumped sticking coefficient"
       eqs. (41)–(45) the model of Gordon et al. (2003) for a channel: a saturated zone grows behind a sharp front,
                      x + (3x²/16)(1/H + 1/W) = H·C·t with C = p·N₀/(2q·√(2πMRT)); for W ≫ H:
                      x_p = H·(√(1 + ¾·C·t_p) − 1)/0.375
       Table I        Al₂O₃ from Al(CH₃)₃ (TMA) and H₂O at 300 °C, 500 cycles, H = 500 nm, p = 147 Pa: fitted
                      c = 0.00572, gpc_sat = 105.6 pm
       captions of Figs. 2–5   parameter set of their calculations: q = 5 × 10¹⁸ m⁻², T = 500 K, H = 0.5 µm
       sec. VII       their pulses: 0.1 s TMA, 4 s purge, 0.1 s H₂O, 4 s purge
   [A] K. Arts, V. Vandalon, R. L. Puurunen, M. Utriainen, F. Gao, W. M. M. Kessels, H. C. M. Knoops, "Sticking
       probabilities of H₂O and Al(CH₃)₃ during atomic layer deposition of Al₂O₃ extracted from their impact on film
       conformality", J. Vac. Sci. Technol. A 37 (2019) 030908, https://pure.tue.nl/ws/files/124610732/1.5093620.pdf
       eqs. (1)–(2)   reaction–diffusion model (after Yanguas-Gil & Elam 2012, not opened):
                      ∂ñ/∂τ − ∂²ñ/∂ξ² = −α(1 − θ)ñ,  dθ/dτ = αγ(1 − θ)ñ,  ñ = n/n₀, ξ = z/L, τ = tD/L²
       sec. II B      α = ¼·L²·(S/V)·(v/D)·s₀; for a trench (S/V = 2/h, D = ⅔·v·h): α = ¾·(L/h)²·s₀. γ ≪ 1 for a
                      500 nm gap at 100 mTorr: the coverage changes much more slowly than the gas, and the coverage
                      profile depends on α and the dose only
       eq. (3)        slope of the coverage front at θ = ½, with z in units of the gap h: |∂θ/∂z̃| ≈ √(s₀/13.9)
       sec. III, Table I   s₀ = (0.5–2) × 10⁻³ for TMA and (0.8–2) × 10⁻⁴ for H₂O at a substrate temperature of
                      about 220 °C; H₂O: (1.5–2.3) × 10⁻⁵ at 150 °C; 5.72 × 10⁻³ for TMA at 300 °C from [Y];
                      (4 ± 1) × 10⁻³ (TMA) and (4 ± 1) × 10⁻⁴ (H₂O) at 300 °C by sum-frequency generation
       sec. III       estimated penetration depths in their 500 nm gap: about 220 µm and 550 µm for TMA doses of 190
                      and 1200 mTorr·s. This model gives 216 µm and 545 µm (checked in tests/verify.js).
   [G] J. R. Abelson, G. S. Girolami, "New strategies for conformal, superconformal, and ultrasmooth films by low
       temperature chemical vapor deposition", J. Vac. Sci. Technol. A 38 (2020) 030802,
       https://girolami-group.chemistry.illinois.edu/publications/publications/J.%20Vac.%20Sci.%20Technol.%20A%202020,%2038,%20030802.pdf
       sec. III       the reaction (sticking) probability β = film growth rate over impingement rate; step coverage =
                      film thickness on the side wall near the bottom over that near the top; for an aspect ratio of
                      40, β must be about 10⁻⁴ for a step coverage of 90 % and about 10⁻⁵ for 99 %
       eq. (2)        pressure drop down a trench growing at a uniform rate: proportional to AR·(1 + AR) (c = 2)
       sec. II        inner area of a trench: 21 times the opening at AR = 10, 41 times at AR = 20
       notes 8, 9     long-range (ballistic) flights are not in Knudsen diffusion; in plasma processes a reactive
                      species can also be lost by recombination on the wall
   [N] NIST, CODATA recommended values, https://physics.nist.gov/cgi-bin/cuu/Value?na and …Value?r :
       N_A = 6.022 140 76 × 10²³ mol⁻¹ (exact), R = 8.314 462 618… J mol⁻¹ K⁻¹ (exact)
   [W] IUPAC Commission on Isotopic Abundances and Atomic Weights, "Standard Atomic Weights" (table of 2024),
       https://ciaaw.org/atomic-weights.htm : H [1.007 84, 1.008 11], C [12.0096, 12.0116], Al 26.981 5384(3)
   [T] NIST Special Publication 811 (2008), Appendix B.9, https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b9 :
       1 Torr = 133.3224 Pa
   Not opened: R. G. Gordon, D. Hausmann, E. Kim, J. Shepard, Chem. Vap. Deposition 9 (2003) 73 – used in the form
   that [Y] gives in sec. VI; A. Yanguas-Gil, J. W. Elam, Chem. Vap. Deposition 18 (2012) 46 – in the form of [A].

   THE MODEL
   Quasi-steady form of [A] eqs. (1)–(2) (γ ≪ 1: the gas profile adjusts at once to the coverage):
       d²ñ/dξ² = α(1 − θ)ñ,   ñ(0) = 1,   dθ/du = (1 − θ)ñ
   u = s·Q·(p·t)/q is the dose in units of the one that covers a flat surface to 1 − 1/e ([Y] eqs. 11, 14, 16 with
   no desorption, integrated at constant pressure: θ = 1 − e^(−u)). α = ¾·s·AR², AR = depth/width.
   End wall (derived here from the same two ingredients, flux to a wall ¼·n·v·s·(1 − θ) and D = ⅔·v·w):
       −dñ/dξ = κ(1 − θ_b)ñ at ξ = 1,  κ = ⅜·s·AR
   Without self-limitation (θ ≡ 0, every reacting molecule adds film and leaves a fresh site) the gas profile is
   stationary and the growth rate follows it:
       ñ(ξ) = [cosh φ(1 − ξ) + (κ/φ)·sinh φ(1 − ξ)] / [cosh φ + (κ/φ)·sinh φ],  φ = √α
   Step coverage = ñ(1). For small φ: 1 − ⅜·s·AR·(AR + 1), the AR·(1 + AR) of [G] eq. (2).

   ASSUMPTIONS (also on the page under "Model & limitations")
   - a trench much longer than wide (W ≫ H), molecular flow (mean free path ≫ width): Knudsen diffusion only, no
     gas-phase collisions (no Bosanquet term of [Y] eq. 6), one-dimensional (valid for AR ≫ 1; slider from 5);
   - diffusion needs s ≪ 1 (many wall collisions before a reaction). For s = 1 the wall is coated by line of sight
     from the opening: flux at the depth z over the flux on the flat surface = ½·(1 − z/√(z² + w²)) (view factor of
     the opening from a wall element of a long trench, derived here), so bottom over top = 1 − AR/√(AR² + 1);
   - D = ⅔·v·w (hydraulic diameter 2w) as in [Y], [A] and [G]. It leaves out the long flights between smooth
     parallel walls ([G] note 8). A free-molecular calculation with diffuse re-emission, made when the page was
     checked (not part of the repository), gave a loss 1 − SC smaller than this model by a factor of about 1.3 at
     AR 20 and 1.8 at AR 100 for small s; within 10 % at AR 5 to 10. The model is on the pessimistic side;
   - no purge step, no loss of the reactant without film growth (recombination, [G] note 9);
   - irreversible Langmuir adsorption with one constant sticking probability; no desorption, no soft saturation,
     no surface diffusion, no reaction products in the gas;
   - constant pressure at the trench mouth during the pulse; the entrance resistance of Gordon's model (the term 2a
     below) is left out of the profile, so at low aspect ratio the profile is slightly optimistic;
   - ALD: the other reactant saturates every surface in every cycle, so the film after N cycles is N times the
     coverage profile of one pulse times the growth per cycle; the film does not narrow the trench ([Y] narrow it);
   - CVD: first-order surface reaction with a constant probability (the low-pressure limit of [G] eq. 5);
   - TMA numbers: M from [W] (72.09 g/mol; [Y] list 74.9 g/mol in their captions), 300 °C, c and gpc_sat of
     [Y] Table I, q = 5 × 10¹⁸ m⁻² as in the captions of [Y] (not derived here from a film density; with
     [Y] eq. 9 and gpc_sat = 105.6 pm it corresponds to an Al₂O₃ density of 4.0 g/cm³);
   - numerics: 200 cells along the depth. A front narrower than a few cells (√(13.9/s) widths against AR/200,
     that is s above about 0.03 at AR 2000) is drawn broader than it is; its position stays within 1 %. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MFW_CONF = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const NA = 6.02214076e23;                 // 1/mol, exact [N]
  const R = 8.314462618;                    // J/(mol K), exact [N]
  const M_TMA = (26.9815384 + 3 * 12.0106 + 9 * 1.007975) * 1e-3;   // kg/mol, Al(CH₃)₃ monomer; mid-points of the intervals of [W]
  const M_H2O = (2 * 1.007975 + 15.9994) * 1e-3;                    // kg/mol; O: mid-point of [15.999 03, 15.999 77] [W]
  const T_DEP = 573.15;                     // K: 300 °C, the deposition of [Y] Table I
  const Q_SAT = 5e18;                       // 1/m², TMA molecules adsorbed per area in saturation [Y, captions of Figs. 2–5]
  const GPC = 0.1056;                       // nm per cycle, Al₂O₃ from TMA + H₂O at 300 °C [Y Table I]
  const S_TMA = 5.72e-3;                    // lumped sticking coefficient of TMA at 300 °C [Y Table I]
  const S_TMA_220 = [0.5e-3, 2e-3];         // TMA at about 220 °C [A Table I]
  const S_H2O_220 = [0.8e-4, 2e-4];         // H₂O at about 220 °C [A Table I]
  const ARTS_SLOPE = 13.9;                  // |∂θ/∂z̃| at θ = ½ ≈ √(s₀/13.9) [A eq. 3]
  const MTORR = 0.1333224;                  // Pa per mTorr [T]

  /** Mean speed of the molecules (m/s) [Y eq. 2]. */
  const vMean = (T, M) => Math.sqrt(8 * R * T / (Math.PI * M));
  /** Wall collisions per m², second and pascal [Y eq. 14]. */
  const wallRate = (T, M) => NA / Math.sqrt(2 * Math.PI * M * R * T);
  /** Knudsen diffusion coefficient (m²/s) in a trench of width w (m), much longer than wide [Y eqs. 4–5]. */
  const dKnudsen = (w, T, M) => 2 * w * Math.sqrt(8 * R * T / (9 * Math.PI * M));
  /** Wall collisions per adsorption site for an exposure E (Pa·s). */
  const hitsPerSite = (E, T = T_DEP, M = M_TMA, q = Q_SAT) => wallRate(T, M) * E / q;
  /** Dose in units of the flat-surface e-folding dose: u = s·Q·E/q. */
  const dose = (s, E, T, M, q) => s * hitsPerSite(E, T, M, q);
  /** Coverage of a flat surface after the dose u. */
  const flat = u => 1 - Math.exp(-u);
  /** Reaction over diffusion [A sec. II B] and the same ratio for the end wall. */
  const alpha = (AR, s) => 0.75 * s * AR * AR;
  const kappa = (AR, s) => 0.375 * s * AR;

  // ---------------------------------------------------------------- Gordon's sharp-front estimate, as in [Y] eqs. 43–45
  /** Wall collisions per site needed to saturate a trench down to the depth a (in widths): 2a + ⅜a². */
  const gordonHits = a => 2 * a + 0.375 * a * a;
  /** Depth (in widths) saturated after `hits` wall collisions per site. */
  const gordonDepth = hits => (Math.sqrt(1 + 0.375 * hits) - 1) / 0.375;
  /** The same as an exposure in Pa·s. */
  const gordonExposure = (a, T = T_DEP, M = M_TMA, q = Q_SAT) => gordonHits(a) * q / wallRate(T, M);

  // ---------------------------------------------------------------- no self-limitation: stationary profile
  /** Gas density, and with it the growth rate, at the relative depth xi (0 mouth, 1 bottom), over that at the mouth. */
  function cvdProfile(AR, s, xi) {
    const phi = Math.sqrt(alpha(AR, s)), k = kappa(AR, s);
    if (phi < 1e-6) return (1 + k * (1 - xi)) / (1 + k);
    // written with decaying exponentials so that large φ does not overflow
    const e = x => Math.exp(-phi * x), r = k / phi;
    const num = (1 + r) * e(xi) + (1 - r) * e(2 - xi), den = (1 + r) + (1 - r) * e(2);
    return num / den;
  }
  /** Step coverage: growth rate at the bottom of the side wall over that at the top. */
  const stepCoverage = (AR, s) => cvdProfile(AR, s, 1);
  /** Sticking probability that gives the step coverage SC at the aspect ratio AR (bisection on a log scale). */
  function stickingFor(AR, SC) {
    let lo = -12, hi = 0;
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (stepCoverage(AR, 10 ** m) > SC) lo = m; else hi = m; }
    return 10 ** ((lo + hi) / 2);
  }
  /** Inner area of a trench over the area of its opening (two walls and the bottom) [G sec. II]. */
  const areaRatio = AR => 2 * AR + 1;

  // ---------------------------------------------------------------- self-limiting: one precursor pulse
  /** Gas profile for a given coverage: tridiagonal solve of ñ″ = α(1 − θ)ñ, ñ(0) = 1, −ñ′(1) = κ(1 − θ_b)ñ(1). */
  function gasProfile(n, a, k, th, thB, out, cp) {
    const h = 1 / n, ah2 = a * h * h;
    // unknowns ñ_1 … ñ_n; rows: −ñ_{i−1} + (2 + αh²(1 − θ_i))ñ_i − ñ_{i+1} = 0; last row with the ghost node folded in
    let bet = 2 + ah2 * (1 - th[1]);
    out[1] = 1 / bet;                                             // right-hand side: ñ_0 = 1
    for (let i = 2; i <= n; i++) {
      const last = i === n, sub = last ? -2 : -1;
      cp[i] = -1 / bet;
      const diag = 2 + ah2 * (1 - th[i]) + (last ? 2 * h * k * (1 - thB) : 0);
      bet = diag - sub * cp[i];
      out[i] = -sub * out[i - 1] / bet;
    }
    for (let i = n - 1; i >= 1; i--) out[i] -= cp[i + 1] * out[i + 1];
    out[0] = 1;
    return out;
  }
  /** Integrates the pulse up to the dose uStop (or to saturation). Calls onStep(u, θ_bottom-of-wall, θ_end-wall)
      after every step. Returns the state at the end. o.n: grid cells (default 200), o.dth: largest change of
      coverage per step anywhere (default 0.05; 0.1 leaves the front about 1 % of the exposure behind), o.dthBottom: the same for the bottom of the wall alone. */
  function integrate(AR, s, uStop, o = {}, onStep) {
    const n = o.n || 200, dth = o.dth || 0.05, a = alpha(AR, s), k = kappa(AR, s);
    const th = new Float64Array(n + 1), t1 = new Float64Array(n + 1), g0 = new Float64Array(n + 1), g1 = new Float64Array(n + 1), cp = new Float64Array(n + 2);
    let thB = 0, u = 0, steps = 0;
    gasProfile(n, a, k, th, thB, g0, cp);
    while (u < uStop && steps < 40000) {
      let rate = (1 - thB) * g0[n], minTh = thB;
      for (let i = 0; i <= n; i++) { const r = (1 - th[i]) * g0[i]; if (r > rate) rate = r; if (th[i] < minTh) minTh = th[i]; }
      if (minTh > 1 - 1e-5) break;                                 // saturated everywhere
      let du = Math.min(dth / Math.max(rate, 1e-300), uStop - u);
      if (o.dthBottom) du = Math.min(du, o.dthBottom / Math.max((1 - th[n]) * g0[n], 1e-300));   // a smooth history of the bottom
      // Heun step with the exact exponential in θ for a frozen gas profile
      for (let i = 0; i <= n; i++) t1[i] = 1 - (1 - th[i]) * Math.exp(-g0[i] * du);
      const tB1 = 1 - (1 - thB) * Math.exp(-g0[n] * du);
      gasProfile(n, a, k, t1, tB1, g1, cp);
      for (let i = 0; i <= n; i++) th[i] = 1 - (1 - th[i]) * Math.exp(-0.5 * (g0[i] + g1[i]) * du);
      thB = 1 - (1 - thB) * Math.exp(-0.5 * (g0[n] + g1[n]) * du);
      u += du; steps++;
      gasProfile(n, a, k, th, thB, g0, cp);
      if (onStep) onStep(u, th[n], thB);
    }
    return { n, u, theta: th, gas: g0, thetaEnd: thB, steps, saturated: u < uStop };
  }
  /** Coverage profile after the dose u: { xi[], theta[], gas[], thetaTop, thetaBottom, thetaEnd, half, slope }.
      half: relative depth of half coverage (1 if the whole wall is above ½, 0 if none of it is);
      slope: |dθ/dξ| there (null if there is no such point). */
  function pulse(AR, s, u, o) {
    const r = integrate(AR, s, u, o), n = r.n, xi = new Array(n + 1), theta = Array.from(r.theta), gas = Array.from(r.gas);
    if (r.saturated) { theta.fill(1); r.thetaEnd = 1; }
    for (let i = 0; i <= n; i++) xi[i] = i / n;
    let half = theta[0] < 0.5 ? 0 : 1, slope = null;
    for (let i = 1; i <= n; i++) if (theta[i - 1] >= 0.5 && theta[i] < 0.5) {
      half = (i - 1 + (theta[i - 1] - 0.5) / (theta[i - 1] - theta[i])) / n;
      const j0 = Math.max(0, i - 2), j1 = Math.min(n, i + 1);
      slope = Math.abs(theta[j1] - theta[j0]) * n / (j1 - j0);
      break;
    }
    return { xi, theta, gas, thetaTop: theta[0], thetaBottom: theta[n], thetaEnd: r.thetaEnd, half, slope };
  }
  /** Coverage at the bottom of the side wall against the dose, up to saturation: { u[], theta[] } (starts at u = 0). */
  function history(AR, s, o) {
    const U = [0], TH = [0];
    integrate(AR, s, Infinity, { dth: 0.05, dthBottom: 0.03, ...o }, (u, thb) => { U.push(u); TH.push(thb); });
    return { u: U, theta: TH };
  }
  /** Reads a history at the dose u (linear in between; 1 beyond its end). */
  function historyAt(h, u) {
    const U = h.u, n = U.length;
    if (u >= U[n - 1]) return n > 1 ? Math.max(h.theta[n - 1], 1 - 1e-5) : 0;
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (U[m] <= u) lo = m; else hi = m; }
    return h.theta[lo] + (h.theta[hi] - h.theta[lo]) * (u - U[lo]) / (U[hi] - U[lo]);
  }
  /** Dose at which a history reaches the coverage th. */
  function doseFor(h, th) {
    const T = h.theta;
    for (let i = 1; i < T.length; i++) if (T[i] >= th) return h.u[i - 1] + (h.u[i] - h.u[i - 1]) * (th - T[i - 1]) / (T[i] - T[i - 1]);
    return h.u[h.u.length - 1];
  }

  return { NA, R, M_TMA, M_H2O, T_DEP, Q_SAT, GPC, S_TMA, S_TMA_220, S_H2O_220, ARTS_SLOPE, MTORR,
    vMean, wallRate, dKnudsen, hitsPerSite, dose, flat, alpha, kappa, gordonHits, gordonDepth, gordonExposure,
    cvdProfile, stepCoverage, stickingFor, areaRatio, integrate, pulse, history, historyAt, doseFor };
}));
