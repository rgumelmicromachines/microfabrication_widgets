/* Physics model – inside an abrupt silicon pn junction: the exact (numerical) solution of the Poisson–Boltzmann
   equation next to the depletion approximation. Loads after widgets/semiconductor/model.js (MFW_SEMI: n_i, ε_s,
   built-in voltage, depletion approximation – sources there). Concentrations in cm⁻³, x in µm, V in volts, 300 K.

   Equations (W. Shockley, "The theory of p-n junctions in semiconductors and p-n junction transistors",
   Bell Syst. Tech. J. 28 (1949) 435):
     Poisson with mobile carriers, eqs. (2.8)–(2.11):  d²ψ/dx² = −(q/ε_s)·(p − n + N_D − N_A)
     carriers from the quasi-Fermi potentials, eqs. (2.26)–(2.27):  p = n_i·exp((φ_p − ψ)/V_t),  n = n_i·exp((ψ − φ_n)/V_t)
     pseudo-equilibrium under bias, eq. (2.25) and p. 446: φ_p and φ_n constant through the junction, φ_p − φ_n = V
     Debye length, eqs. (2.12)–(2.13): a deviation from neutrality decays as exp(−x/L_D), L_D = √(ε_s·kT/(q²·N)) in an
       extrinsic region (his L_D/√cosh u₀ with cosh u₀ ≈ N/2n_i)
     rectifier equation, eq. (4.22):  J = J_s·(exp(V/V_t) − 1)
   Depletion approximation and the boundary condition at the depletion edges: C. Hu, Modern Semiconductor Devices for
   Integrated Circuits, Pearson 2010, ch. 4 – eqs. (4.1.2), (4.2.1)–(4.2.12), and n(x_p) = n_p0·exp(qV/kT), eq. (4.6.2).

   Method: in a uniformly doped side the first integral of Poisson's equation is exact,
     E²(ψ) = (2q/ε_s)·[V_t·(p + n − p_b − n_b) − (N_D − N_A)·(ψ − ψ_b)]   (b: neutral bulk, E = 0 there),
   so the field at the junction follows from E_p(ψ₀) = E_n(ψ₀) (continuity of ψ and of ε_s·E) and the profile from
   dψ/dx = |E(ψ)| (one ordinary differential equation per side, integrated outwards with RK4).

   ASSUMPTIONS (also on the page under "Model & limitations"):
   - abrupt junction, uniform doping on each side, full ionisation, Boltzmann statistics (N ≤ 10¹⁸ cm⁻³), 300 K;
   - φ_p and φ_n flat over the whole window (pseudo-equilibrium). In the transition region this is Shockley's
     approximation; in the neutral regions it keeps the minority-carrier density at its edge value, i.e. it treats the
     diffusion length as long compared with the window (Hu, Example 4-4: diffusion lengths are much larger than IC
     dimensions). No recombination, generation or series resistance;
   - for V ≥ V_bi the depletion approximation has no solution (dep.defined is false): only the exact curves exist;
   - no breakdown: the reverse-bias curves continue beyond the avalanche and tunnelling limits (dep.VB, one-sided
     estimates, sources in widgets/semiconductor/model.js);
   - the current is given only relative to the saturation current J_s, which depends on lifetimes and mobilities
     that the model does not contain. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../semiconductor/model.js'));
  else root.MFW_PN = factory(root.MFW_SEMI);
}(typeof globalThis !== 'undefined' ? globalThis : this, function (S) {
  'use strict';
  const T = 300;
  const Vt = S.kT(T);                    // thermal voltage kT/q in V (k in eV/K)
  const ni = S.ni(T);

  // f(w) = e^w − 1 − w without cancellation for small |w|
  const f = w => (Math.abs(w) < 1e-3 ? w * w * (0.5 + w * (1 / 6 + w / 24)) : Math.expm1(w) - w);

  /** One uniformly doped side in pseudo-equilibrium at bias V. w ≥ 0 measures the band bending (in V_t) from the bulk
      towards the junction: majority density M·e^(−w), minority density m·e^(+w). */
  function side(N, V) {
    const v = V / Vt, nie2 = ni * ni * Math.exp(v);                       // n·p = n_i²·e^(V/V_t)
    const M = N / 2 + Math.sqrt(N * N / 4 + nie2), lm = Math.log(nie2) - Math.log(M);   // minority kept as a logarithm
    const m = Math.exp(lm);
    return {
      N, M, m, lm,
      S: w => Math.exp(lm + w) - m - m * w + M * f(-w),                    // E²·ε_s/(2qV_t), cm⁻³ (≥ 0)
      maj: w => M * Math.exp(-w), min: w => Math.exp(lm + w),
    };
  }
  const E_of = s => Math.sqrt(Math.max(0, 2 * S.Q * Vt * s / S.EPS_S));   // V/cm

  /** Debye length of a side with doping N (µm). */
  const debye = N => Math.sqrt(S.EPS_S * Vt / (S.Q * N)) * 1e4;

  /** Exact solution. Returns the band bending Δ (V_t units), the split at the junction, the field and charge there, and
      the profile on each side out to xmax (µm). */
  function solve(NA, ND, V, xmax) {
    const P = side(NA, V), Nn = side(ND, V);
    const D = Math.log(Nn.M) + Math.log(P.M) - Math.log(ni * ni * Math.exp(V / Vt));   // ψ_n,bulk − ψ_p,bulk in V_t (≥ 0)
    // E_p(w_p) = E_n(D − w_p): S_p grows with w_p, S_n(D − w_p) falls → bisection
    let lo = 0, hi = D;
    for (let i = 0; i < 200 && hi - lo > 1e-14 * Math.max(1, D); i++) {
      const mid = (lo + hi) / 2;
      if (P.S(mid) < Nn.S(D - mid)) lo = mid; else hi = mid;
    }
    const wp0 = (lo + hi) / 2, wn0 = D - wp0, E0 = E_of(P.S(wp0));
    const prof = s => integrate(s, s === P ? wp0 : wn0, xmax * 1e-4);
    return { D, barrier: D * Vt, wp0, wn0, E0, Qs: S.EPS_S * E0, P, Nn, pSide: prof(P), nSide: prof(Nn) };
  }

  /** dw/dx = −|E(w)|/V_t from the junction (x = 0, w = w0) outwards to x = X (cm). Returns nodes {x (µm), w}. */
  function integrate(s, w0, X) {
    const g = w => -E_of(s.S(w)) / Vt;
    const xs = [0], ws = [w0];
    let x = 0, w = w0;
    for (let i = 0; i < 20000 && x < X && w > 1e-9; i++) {
      const d = g(w);
      if (d === 0) break;
      // steps of at most 15 % of w, and of at most 0.2 V_t where the minority density (∝ e^w) still matters
      const dw = s.min(w) > 1e-9 * s.N ? Math.min(0.15 * w, 0.2) : 0.15 * w;
      const h = Math.min(dw / -d, X - x);
      const k1 = g(w), k2 = g(Math.max(0, w + h / 2 * k1)), k3 = g(Math.max(0, w + h / 2 * k2)), k4 = g(Math.max(0, w + h * k3));
      w = Math.max(0, w + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)); x += h;
      xs.push(x * 1e4); ws.push(w);
    }
    if (x < X) { xs.push(X * 1e4); ws.push(Math.min(w, 1e-9)); }
    return { x: xs, w: ws };
  }

  /** Everything at one position x (µm, p side x < 0): densities, charge density/q, field, potential (V, from the p bulk). */
  function at(sol, x) {
    const onN = x >= 0, s = onN ? sol.Nn : sol.P, pr = onN ? sol.nSide : sol.pSide, ax = Math.abs(x);
    // linear interpolation of w between the RK4 nodes (they are dense where w changes)
    const a = pr.x;
    let w;
    if (ax >= a[a.length - 1]) w = pr.w[pr.w.length - 1];
    else {
      let lo = 0, hi = a.length - 1;
      while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (a[mid] <= ax) lo = mid; else hi = mid; }
      const t = (ax - a[lo]) / (a[hi] - a[lo] || 1);
      w = Math.exp(Math.log(Math.max(pr.w[lo], 1e-300)) * (1 - t) + Math.log(Math.max(pr.w[hi], 1e-300)) * t);   // w decays ~exponentially
    }
    const maj = s.maj(w), min = s.min(w);
    const n = onN ? maj : min, p = onN ? min : maj;
    return { x, w, n, p, rho: p - n + (onN ? sol.Nn.N : -sol.P.N), E: E_of(s.S(w)), psi: Vt * (onN ? sol.D - w : w) };
  }

  /** The whole picture for one state: exact solution, depletion approximation, window, readout values. */
  function junction(NA, ND, V, xmax) {
    const dep = S.junction(NA, ND, V, T);
    const LDp = debye(NA), LDn = debye(ND);
    const X = xmax || Math.max(1.3 * Math.max(dep.xp, dep.xn) + 6 * Math.max(LDp, LDn), 0.02);
    const sol = solve(NA, ND, V, 4 * X);                                       // room for a zoomed-out view
    const np0 = ni * ni / NA, pn0 = ni * ni / ND, boost = Math.exp(V / Vt);
    return { NA, ND, V, Vt, ni, dep, LDp, LDn, X, sol, Vbi: dep.Vbi, barrier: sol.barrier,
      Emax: sol.E0, Qs: sol.Qs, QsDep: S.Q * NA * dep.xp * 1e-4,                 // V/cm, C/cm²
      np0, pn0, npEdge: np0 * boost, pnEdge: pn0 * boost, Jrel: Math.expm1(V / Vt),   // npEdge, pnEdge: low-injection law
      npEx: sol.P.m, pnEx: sol.Nn.m,                       // minority densities of the plotted solution (n·p = n_i²·e^(V/V_t) with the true majority density)
      highInj: Math.max(np0 * boost / NA, pn0 * boost / ND) > 0.1 };
  }

  /** Where the majority density has fallen to half the doping (µm from the junction, ≥ 0), on the p or the n side:
      the edge of the region that is actually depleted. 0 if the side is depleted by less than half anywhere. */
  function halfEdge(sol, onN) {
    const pr = onN ? sol.nSide : sol.pSide, L = Math.LN2;
    if (pr.w[0] <= L) return 0;
    for (let i = 1; i < pr.x.length; i++) if (pr.w[i] <= L) {
      const t = (Math.log(pr.w[i - 1]) - Math.log(L)) / (Math.log(pr.w[i - 1]) - Math.log(pr.w[i]));
      return pr.x[i - 1] + t * (pr.x[i] - pr.x[i - 1]);
    }
    return pr.x[pr.x.length - 1];
  }

  return { T, Vt, ni, side, solve, integrate, at, junction, debye, halfEdge };
}));
