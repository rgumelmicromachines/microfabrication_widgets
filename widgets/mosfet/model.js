/* Physics model – the long-channel n-channel MOSFET on uniformly doped p-type silicon at 300 K: threshold voltage
   from the MOS capacitor, body effect, the gradual-channel (square-law) drain current, the bulk-charge factor,
   velocity saturation, and the surface mobility of the inversion layer. Loads after widgets/semiconductor/model.js
   (MFW_SEMI: q, ε_s) and widgets/moscap/model.js (MFW_MOS: C_ox, V_FB, φ_F, V_T – sources there).
   Voltages in V against the source, currents in A, charges per area in C/cm², capacitances in F/cm², fields in V/cm,
   mobility in cm²/Vs, the oxide thickness in nm, channel length and width in µm, depths in µm.

   SOURCE (opened and read: chapters 6 and 7 as the PDFs on the author's page chu.berkeley.edu)
   [Hu] C. Hu, Modern Semiconductor Devices for Integrated Circuits, Pearson 2010, ch. 6 "MOS Transistor":
     p. 201, eq. 6.3.1   small V_ds: I_ds = W·C_ox·(V_gs − V_t)·µ_ns·V_ds/L
     pp. 201–202, eqs. 6.3.2–6.3.6   field at the bottom and at the top of the inversion layer, ℰ_b = −Q_dep/ε_s and
                         ℰ_t = −(Q_dep + Q_inv)/ε_s; their mean is C_ox·(V_gs + V_t − 2V_fb − 2φ_st)/(2ε_s), which Hu
                         rounds to (V_gs + V_t + 0.2 V)/(6·T_ox) for an N⁺ poly-Si gate; "µ_ns is a function of
                         Q_dep + Q_inv/2" is his equivalent statement
     p. 202, eq. 6.3.7   µ_ns = 540 cm²/Vs / (1 + [(V_gs + V_t + 0.2 V)/(5.4·T_ox)]^1.85): a fit to the measurements
                         of his Fig. 6–9 (his ref. [4]: K. Chen, H. C. Wann et al., IEEE Electron Device Lett. 17
                         (1996) 202; the paper itself was not opened). With the mean field above this is 540/(1 + (ℰ/0.9 MV/cm)^1.85).
                         The electron data of the figure lie between about 0.2 and 1.8 MV/cm and come from one oxide
                         of 5.4 nm on bodies of 6 × 10¹⁶ to 2 × 10¹⁸ cm⁻³ at body biases of 0, 1 and 2.5 V (the oxides
                         of 7.0 to 17.1 nm in its legend belong to the hole data); Example 6–1 reads 190 cm²/Vs at
                         1.25 MV/cm
     p. 203              near V_t, and most in heavily doped bodies, the mobility lies below this curve (scattering by
                         dopant ions)
     p. 208, eqs. 6.4.1, 6.4.6–6.4.7   C_dep = ε_s/W_dmax; body-effect coefficient α = C_dep/C_ox = 3·T_ox/W_dmax
     p. 209, eq. 6.4.8   uniform body: V_t = V_t0 + γ·(√(2φ_B + V_sb) − √(2φ_B)), γ = √(q·N_a·2ε_s)/C_ox
     p. 210, eqs. 6.5.1–6.5.2   Q_inv(x) = −C_ox·(V_gs − m·V_cs − V_t), bulk-charge factor m = 1 + C_dep/C_ox,
                         "typically around 1.2"; "acceptable and easier at the beginning to simply assume m = 1"
     p. 211, eqs. 6.6.2–6.6.5   I_ds = (W/L)·C_ox·µ_ns·(V_gs − V_t − m·V_ds/2)·V_ds, V_dsat = (V_gs − V_t)/m
     p. 212, eqs. 6.6.6–6.6.7   I_dsat = W·C_ox·µ_ns·(V_gs − V_t)²/(2mL); Q_inv = 0 at the drain end at V_dsat
                         (pinch-off); V_cs(x) = (V_gs − V_t)/m·(1 − √(1 − x/L)) at V_ds = V_dsat; beyond V_dsat the
                         profile in the channel stays and V_ds − V_dsat drops across a short pinch-off region
     p. 219, eq. 6.8.1   v = µ_ns·ℰ/(1 + ℰ/ℰ_sat)
     p. 221, eqs. 6.9.2–6.9.3   with it, I_ds = long-channel I_ds/(1 + V_ds/(ℰ_sat·L))
     p. 221, eqs. 6.9.8, 6.9.10   ℰ_sat = 2·v_sat/µ_ns; 1/V_dsat = m/(V_gs − V_t) + 1/(ℰ_sat·L)
     p. 222              v_sat = 8 × 10⁶ cm/s for electrons (6 × 10⁶ cm/s for holes); eq. 6.9.11
                         I_dsat = long-channel I_dsat/(1 + (V_gs − V_t)/(m·ℰ_sat·L)); Example 6–2
     p. 225, sec. 6.9.1  with velocity saturation the charge at the drain end stays at I_dsat/(W·v_sat) instead of zero
   [Hu7] the same book, ch. 7 "MOSFETs in ICs":
     p. 271 (box "SiO₂ Breakdown Electric Field")   a 1 s pulse breaks 10 nm of SiO₂ at 15 V (15 MV/cm); for ten
                         years of operation the limit is about 7 MV/cm
     sec. 7.2, 7.9       subthreshold current and output conductance: read for "Model & limitations", not modelled
   The same square-law equations with m = 1 are in R. S. Muller, T. I. Kamins, Device Electronics for Integrated
   Circuits, 2nd ed., Wiley 1986 (not opened; named here because many courses follow it).

   ASSUMPTIONS (also on the page under "Model & limitations")
   - n-channel transistor with an n⁺ poly-Si gate on a uniformly doped p-type body, no oxide charge; threshold
     voltage, C_ox and φ_F are those of the MOS-capacitor model (depletion approximation, its constants);
   - gradual channel: the field along the channel is much weaker than the field across the oxide, so each slice of
     the channel is a MOS capacitor in strong inversion; no current below V_t (no subthreshold current);
   - three levels, chosen on the page: "simple" takes m = 1 (the square law of most textbooks), "bulk" takes
     m = 1 + ε_s/(W_dmax·C_ox) with W_dmax at the source (Hu eq. 6.5.2: the depletion charge under the channel grows
     towards the drain, linearised), "vsat" adds velocity saturation (Hu eqs. 6.9.3, 6.9.10) to "bulk";
   - one mobility for the whole channel, Hu's fit 6.3.7, evaluated with the mean field (Q_dep + Q_inv/2)/ε_s at the
     source end: Q_dep = q·N_a·W_dmax (with the body bias), Q_inv = C_ox·(V_gs − V_t). For an n⁺ gate this is Hu's
     general form C_ox·(V_gs + V_t − 2V_fb − 2φ_st)/(2ε_s). The page uses ε_r = 11.7 for silicon (Hu: 11.9, p. 208), so
     ε_ox/(2ε_s) = 1/6.0 where Hu rounds to 1/6. Outside the measured fields of his Fig. 6–9, and for bodies outside
     its dopings (within the sliders: lighter than 6 × 10¹⁶ cm⁻³), the fit is an extrapolation; the readout says where;
   - in saturation the length of the pinch-off region is zero: no channel-length modulation, the current is flat;
   - no series resistance of source and drain, no drain-induced lowering of V_t, no punch-through (the page only
     warns with a rough estimate: source and drain depletion widths against L, taken with the band bending
     2φ_F + V_sb (+ V_ds) of the channel ends instead of the built-in voltage of the junctions), no gate leakage, no breakdown (the
     page warns above 7 MV/cm in the oxide). Above a mean field of about 1 MV/cm the mobility fit falls faster than
     the charge grows, so the current at a small drain voltage then falls with the gate voltage; within the sliders
     this needs about 6 MV/cm or more in the oxide (tests/verify.js scans it);
   - because the mobility falls with V_gs, the saturation current is not quadratic in the overdrive, although the
     equation has the square-law form: 1 V → 2 V of overdrive gives 3.5 times the current on the opening transistor;
   - "vsat" follows Hu's piece-wise model: the current of eq. 6.9.3 is cut off at the V_dsat of eq. 6.9.10, where its
     slope is still positive, so the output curve meets its plateau with a corner (the maximum of eq. 6.9.3, at the
     V_dsat of eq. 6.9.5, lies a few per cent higher). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../semiconductor/model.js'), require('../moscap/model.js'));
  else root.MFW_FET = factory(root.MFW_SEMI, root.MFW_MOS);
}(typeof globalThis !== 'undefined' ? globalThis : this, function (S, MOS) {
  'use strict';
  const MU0 = 540;                       // cm²/Vs, prefactor of the electron surface mobility [Hu eq. 6.3.7]
  const E_MU = 0.9e6;                    // V/cm: (5.4/6) MV/cm [Hu eqs. 6.3.6 and 6.3.7]
  const MU_EXP = 1.85;                   // [Hu eq. 6.3.7]
  const E_FIT = [0.2e6, 1.8e6];          // V/cm, range of the measured points in Hu's Fig. 6–9 (read from the figure)
  const N_FIT = [6e16, 2e18];            // cm⁻³, body dopings of the electron data in Hu's Fig. 6–9 (its legend)
  const VSAT = 8e6;                      // cm/s, saturation velocity of electrons [Hu p. 222]
  const EOX_LIFE = 7e6;                  // V/cm, oxide field a gate oxide stands for ten years [Hu7 p. 271]
  const MODELS = { simple: 'square law (m = 1)', bulk: 'with bulk charge (m > 1)', vsat: 'with bulk charge and velocity saturation' };

  /** Electron surface mobility (cm²/Vs) for a mean vertical field in the inversion layer (V/cm) [Hu eq. 6.3.7]. */
  const muOfField = E => MU0 / (1 + (Math.max(0, E) / E_MU) ** MU_EXP);
  /** Field at which the velocity saturates, V/cm [Hu eq. 6.9.8]. */
  const esat = mu => 2 * VSAT / mu;
  /** Bulk-charge factor for an oxide thickness (nm) and a depletion width (µm) [Hu eq. 6.5.2]. */
  const mOf = (tox, Wd) => 1 + (S.EPS_S / (Wd * 1e-4)) / MOS.Cox(tox);
  /** Drain saturation voltage for an overdrive Vov, bulk-charge factor m and ℰ_sat·L in volts (Infinity: long
      channel) [Hu eqs. 6.6.5, 6.9.10]. */
  const vdsat = (Vov, m, EL) => (Vov <= 0 ? 0 : 1 / (m / Vov + (isFinite(EL) ? 1 / EL : 0)));

  /** One transistor. o = { N (cm⁻³), tox (nm), L (µm), W (µm), Vsb (V, ≥ 0), model: 'simple' | 'bulk' | 'vsat' }. */
  function device(o) {
    const cap = MOS.device({ type: 'p', N: o.N, tox: o.tox, gate: 'npoly', Nox: 0 });
    const Vsb = Math.max(0, o.Vsb || 0), model = MODELS[o.model] ? o.model : 'simple';
    const psi = 2 * cap.phiF + Vsb;                                        // band bending at the source end in inversion
    const gamma = Math.sqrt(2 * S.EPS_S * S.Q * o.N) / cap.Cox;            // body-effect parameter, √V [Hu eq. 6.4.8]
    const VT = cap.VT + gamma * (Math.sqrt(psi) - Math.sqrt(2 * cap.phiF));
    const Wd = Math.sqrt(2 * S.EPS_S * psi / (S.Q * o.N)) * 1e4;           // µm, depletion width under the source end
    const Qdep = S.Q * o.N * Wd * 1e-4;                                    // C/cm²
    const mBulk = mOf(o.tox, Wd);
    return { ...o, Vsb, model, cap, Cox: cap.Cox, phiF: cap.phiF, Vfb: cap.Vfb, VT0: cap.VT, VT, gamma, psi, Wd, Qdep,
      mBulk, m: model === 'simple' ? 1 : mBulk, WL: o.W / o.L };
  }

  /** Mean vertical field in the inversion layer at the source end (V/cm) and the mobility there; inFit and inDoping
      say whether the field and the body doping lie within the measurements behind the fit. */
  function mobility(d, Vgs) {
    const Vov = Math.max(0, Vgs - d.VT), Eeff = (d.Qdep + d.Cox * Vov / 2) / S.EPS_S;
    return { Eeff, mu: muOfField(Eeff), inFit: Eeff >= E_FIT[0] && Eeff <= E_FIT[1], inDoping: d.N >= N_FIT[0] && d.N <= N_FIT[1] };
  }

  /** Everything at one bias point. */
  function at(d, Vgs, Vds) {
    const Vov = Vgs - d.VT, mob = mobility(d, Vgs), mu = mob.mu, m = d.m;
    const Esat = esat(mu), EL = d.model === 'vsat' ? Esat * d.L * 1e-4 : Infinity;   // ℰ_sat·L in volts
    const k = d.WL * mu * d.Cox;                                          // A/V²
    // field in the oxide at the source end: the charge in the silicon below it over ε_ox (Gauss)
    const Eox = (Vov > 0 ? d.Qdep + d.Cox * Vov : S.Q * d.N * depth(d, surfacePot(d, Vgs)) * 1e-4) / MOS.EPS_OX;
    const base = { Vgs, Vds, Vov, mu, Eeff: mob.Eeff, inFit: mob.inFit, inDoping: mob.inDoping, m, Esat, EL, k, Eox };
    if (Vov <= 0) return { ...base, Vdsat: 0, Id: 0, Idsat: 0, regime: 'off', Vd: 0, QinvS: 0, QinvD: 0 };
    const Vdsat = vdsat(Vov, m, EL), Vd = Math.min(Math.max(0, Vds), Vdsat);
    const f = V => k * (Vov - m * V / 2) * V / (1 + (isFinite(EL) ? V / EL : 0));    // [Hu eqs. 6.6.4, 6.9.3]
    return { ...base, Vdsat, Id: f(Vd), Idsat: f(Vdsat), regime: Vds < Vdsat ? 'linear' : 'saturation', Vd,
      QinvS: d.Cox * Vov, QinvD: d.Cox * (Vov - m * Vd) };                // C/cm², magnitudes [Hu eq. 6.5.1]
  }
  const current = (d, Vgs, Vds) => at(d, Vgs, Vds).Id;

  /** Channel voltage V(x) and inversion charge along the channel: n + 1 points from the source (x/L = 0) to the drain
      end of the channel (x/L = 1). From Hu's eq. 6.9.2 with the upper limits x and V: k·(Vov·V − m·V²/2) −
      I_d·V/(ℰ_sat·L) = I_d·x/L. In saturation the profile is that of V_ds = V_dsat; the rest of V_ds drops at x = L. */
  function channel(d, Vgs, Vds, n) {
    const a = at(d, Vgs, Vds), N = n || 60, x = [], V = [], Q = [];
    const b = a.Vov - (isFinite(a.EL) && a.k > 0 ? a.Id / (a.k * a.EL) : 0);
    for (let i = 0; i <= N; i++) {
      const xi = i / N;
      let v = 0;
      if (a.Id > 0) v = (b - Math.sqrt(Math.max(0, b * b - 2 * a.m * a.Id * xi / a.k))) / a.m;
      x.push(xi); V.push(v); Q.push(a.Vov > 0 ? d.Cox * Math.max(0, a.Vov - a.m * v) : 0);
    }
    return { a, x, V, Q };
  }

  /** Band bending at the surface under the gate at the source end (V): the depletion approximation of the MOS
      capacitor with the gate-to-body voltage V_gs + V_sb, held at 2φ_F + V_sb once the channel exists. */
  function surfacePot(d, Vgs) {
    const xg = Vgs + d.Vsb - d.Vfb;
    if (xg <= 0) return 0;
    const r = -d.gamma / 2 + Math.sqrt(d.gamma * d.gamma / 4 + xg);
    return Math.min(r * r, d.psi);
  }
  /** Depletion width (µm) under a surface with band bending psi (V). */
  const depth = (d, psi) => Math.sqrt(2 * S.EPS_S * Math.max(0, psi) / (S.Q * d.N)) * 1e4;
  /** Rough punch-through test: the depletion widths at the source and at the drain end together reach L. */
  function punch(d, Vds) {
    const ws = depth(d, d.psi), wd = depth(d, d.psi + Math.max(0, Vds));
    return { ws, wd, through: ws + wd >= d.L };
  }

  /** I_d against V_ds at fixed V_gs, and against V_gs at fixed V_ds, on even grids. */
  function output(d, Vgs, V0, V1, n) { const V = [], I = []; for (let i = 0; i <= n; i++) { const x = V0 + (V1 - V0) * i / n; V.push(x); I.push(current(d, Vgs, x)); } return { V, I }; }
  function transfer(d, Vds, V0, V1, n) { const V = [], I = []; for (let i = 0; i <= n; i++) { const x = V0 + (V1 - V0) * i / n; V.push(x); I.push(current(d, x, Vds)); } return { V, I }; }
  /** Gate voltage at which the drain current reaches I at the given V_ds (bisection; the current rises with V_gs). */
  function vgsFor(d, I, Vds) {
    let lo = d.VT, hi = d.VT + 50;
    for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (current(d, mid, Vds) < I) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }

  return { MU0, E_MU, MU_EXP, E_FIT, N_FIT, VSAT, EOX_LIFE, MODELS, muOfField, esat, mOf, vdsat, device, mobility, at, current, channel,
    surfacePot, depth, punch, output, transfer, vgsFor };
}));
