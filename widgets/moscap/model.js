/* Physics model – the ideal MOS capacitor on uniformly doped silicon at 300 K: exact surface charge from the first
   integral of the Poisson–Boltzmann equation, gate voltage, low- and high-frequency capacitance, and the depletion
   approximation beside it. Loads after widgets/semiconductor/model.js (MFW_SEMI: n_i, ε_s, E_g, kT – sources there).
   Concentrations in cm⁻³, charges in C/cm², capacitances in F/cm², depths in µm, the oxide thickness in nm,
   potentials in V. The body is the voltage reference.

   SOURCES (both opened and read: the chapter as the PDF on the author's page chu.berkeley.edu, the paper as the
   scan on archive.org, item bstj41-3-803)
   [Hu] C. Hu, Modern Semiconductor Devices for Integrated Circuits, Pearson 2010, ch. 5 "MOS Capacitor":
     p. 159, Fig. 5–4   electron affinity of Si 4.05 eV; SiO₂: band gap 9 eV, electron affinity 0.95 eV, so the
                        Si–SiO₂ barrier is 3.1 eV for electrons (and 4.8 eV for holes with his E_g)
     p. 160, eq. 5.1.1  V_fb = ψ_g − ψ_s (work functions in volts); N⁺ poly-Si gate: ψ_g = 4.05 V (E_F at E_c);
                        body: ψ_s = 4.05 V + (E_c − E_F)/q
     p. 176, Ex. 5–3    P⁺ poly-Si gate: V_fb = E_g/q − (kT/q)·ln(N_c/N_d), i.e. E_F of the gate at E_v, ψ_g = 4.05 V + E_g/q
     pp. 188–189        aluminium gate: work function 4.1 V (given in Problem 5.10 and in Fig. 5–37)
     p. 161, eq. 5.2.2  V_g = V_fb + φ_s + V_ox;  eq. 5.2.6  V_ox = −Q_sub/C_ox
     p. 162, eqs. 5.3.1–5.3.3  depletion: V_ox = qN_aW_dep/C_ox = √(2qN_aε_sφ_s)/C_ox, φ_s = qN_aW_dep²/(2ε_s)
     p. 163, eqs. 5.4.1–5.4.3  φ_B = (kT/q)·ln(N_a/n_i) (with N_c = N_v), φ_st = 2φ_B,
                        V_t = V_fb + 2φ_B + √(qN_a·2ε_s·2φ_B)/C_ox;  ε_ox = 3.9 (also p. 186)
     p. 164, eqs. 5.4.4–5.4.6  N-type body: φ_st = −2φ_B, V_t = V_fb + φ_st − √(2qN_dε_s|φ_st|)/C_ox
     p. 164, eq. 5.5.1  W_dmax = √(2ε_s·2φ_B/(qN_a));  p. 165, eq. 5.5.3  Q_inv = −C_ox·(V_g − V_t)
     p. 168, eq. 5.6.1  C = −dQ_sub/dV_g;  p. 169, eqs. 5.6.2–5.6.4  C_dep = ε_s/W_dep, 1/C = 1/C_ox + 1/C_dep,
                        1/C = √(1/C_ox² + 2(V_g − V_fb)/(qN_aε_s))
     pp. 170–171, Figs. 5–17d, 5–18  high-frequency capacitor C–V: Q_inv cannot follow, C stays at C_ox in series
                        with ε_s/W_dmax beyond V_t
     p. 173, eq. 5.7.1  V_fb = ψ_g − ψ_s − Q_ox/C_ox (sheet charge Q_ox at the SiO₂–Si interface)
   [Lindner] R. Lindner, "Semiconductor surface varactor", Bell Syst. Tech. J. 41 (1962) 803–831:
     eq. (1)   exact space charge  Q_sc = ∓e·n_i·ℒ·[λ(e^(−Y) − 1) + λ⁻¹(e^Y − 1) + (λ − λ⁻¹)Y]^½, where Y is the
               surface potential in kT/q, λ the doping over n_i (p-type: λ = p₀/n_i) and e·n_i·ℒ = √(2ε_s kT n_i);
               he takes it from Garrett & Brattain, Phys. Rev. 99 (1955) 376 (not opened)
     eqs. (5)–(6), p. 809   C = C_si·C_f/(C_si + C_f), C_si = dQ/d(surface potential); equilibrium (low frequency):
               C_sc = ε_si·[λ(1 − e^(−Y)) − λ⁻¹(1 − e^Y)] / (ℒ·[…]^½) with the bracket of eq. (1)
     eqs. (7)–(8), p. 810, derived in his appendix (pp. 828–830)   minority carriers cannot follow the signal:
               p-type  C_si = ε_si·λ^½·(1 − e^(−Y)) / (ℒ·(e^(−Y) − 1 + Y)^½)            for Y ≤ y₁
                       C_si = ε_si·λ^½·ℒ⁻¹·(y₁ − 1)^½ / (y₁ − e^(−(Y − y₁)/2))          for Y > y₁,  y₁ − 1 = e^(y₁)·λ⁻²
               (n-type: the mirror image). Below y₁ only the majority carriers and the ions answer; above y₁ the
               capacitance is ε_si over the distance to the edge of the depleted region. Lindner compared the
               space-charge thickness of this approximation with a numerical integration of his eq. (18) and gives,
               "for λ = 10⁵, for instance", a largest error of C_si of 1.2 % on the low side (p. 830).
   In the notation used here: λ^½/ℒ = 1/(√2·L_D) with the Debye length L_D = √(ε_s kT/(q²N)) of the majority carriers.

   NOTATION: ψ_s is the surface potential (Hu: φ_s), φ_F = (kT/q)·ln(N/n_i) the bulk potential (Hu: φ_B), Φ_g and Φ_s
   the work functions of gate and body in volts (Hu: ψ_g, ψ_s).

   ASSUMPTIONS (also on the page under "Model & limitations")
   - ideal oxide: no leakage, no interface traps, no mobile ions; a fixed sheet charge Q_ox ≥ 0 exactly at the
     SiO₂–Si interface (Hu's simplification, eq. 5.7.1);
   - uniform doping, full ionisation, Boltzmann statistics, 300 K, E_i at mid-gap (N_c = N_v, as Hu assumes for
     eq. 5.4.1). With mid-gap E_i the body work function is Φ_s = χ + E_g/(2q) ± φ_F; Hu's Example 5–3 uses N_c
     itself and gets 0.15 V where this model gets 0.144 V for 10¹⁷ cm⁻³;
   - E_g, n_i and ε_r = 11.7 are those of widgets/semiconductor/model.js (Hu calculates with E_g ≈ 1.1 eV,
     n_i = 10¹⁰ cm⁻³ and ε_r ≈ 12), so his worked numbers are reproduced to within about 0.03 V;
   - gates: E_F of N⁺ poly-Si at E_c and of P⁺ poly-Si at E_v (Hu), no depletion of the poly-Si gate (Hu, sec. 5.8),
     no quantum-mechanical thickness of the inversion and accumulation layers (Hu, sec. 5.9);
   - the high-frequency curve is Lindner's approximation, eqs. (7)–(8); the exact theory (redistribution of the
     inversion charge) is not modelled. A numerical solution of the linearised Poisson equation (tests/verify.js,
     "smallSignal") reproduces Lindner's 1.2 % with the minority carriers held in place; against the exact theory,
     in which the inversion charge keeps its amount but rearranges within its layer, his C_si is 3 % (10¹⁸ cm⁻³),
     4 % (10¹⁶) and 6 % (10¹⁴) low deep in inversion. For the default device the curve ends 6 % below
     C_ox ∥ ε_s/W_dmax, the exact solution 2.6 % below it. Deep depletion (Hu, Fig. 5–29: the bias itself swept too fast for the
     inversion layer to form) is not modelled either. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../semiconductor/model.js'));
  else root.MFW_MOS = factory(root.MFW_SEMI);
}(typeof globalThis !== 'undefined' ? globalThis : this, function (S) {
  'use strict';
  const T = 300;
  const Vt = S.kT(T);                    // thermal voltage kT/q, V
  const ni = S.ni(T), Eg = S.Eg(T);
  const EPS_OX_R = 3.9;                  // SiO₂ [Hu p. 163, p. 186]
  const EPS_OX = EPS_OX_R * S.EPS0;      // F/cm
  const CHI_SI = 4.05;                   // electron affinity of Si, eV [Hu p. 159]
  const BARRIER_E = 3.1;                 // Si–SiO₂ barrier for electrons, eV [Hu p. 159]
  const EG_OX = 9;                       // band gap of SiO₂, eV [Hu p. 159]
  const PHI_AL = 4.1;                    // work function of aluminium, V [Hu p. 188 (Problem 5.10), p. 189 (Fig. 5–37)]
  /** Gate materials: work function Φ_g in volts. */
  const GATES = {
    npoly: { phi: CHI_SI, name: 'n⁺ poly-Si', poly: true },              // E_F at E_c [Hu p. 160]
    ppoly: { phi: CHI_SI + Eg, name: 'p⁺ poly-Si', poly: true },         // E_F at E_v [Hu p. 176]
    al: { phi: PHI_AL, name: 'aluminium', poly: false },
  };

  // f(w) = e^w − 1 − w without cancellation for small |w|
  const f = w => (Math.abs(w) < 1e-3 ? w * w * (0.5 + w * (1 / 6 + w / 24)) : Math.expm1(w) - w);

  /** Oxide capacitance per area (F/cm²) for a thickness in nm. */
  const Cox = tox => EPS_OX / (tox * 1e-7);

  /** The uniformly doped body. type 'p' | 'n', N in cm⁻³. s = +1 (p) or −1 (n): the sign of the surface potential and
      of V_g − V_fb that depletes and inverts the surface. */
  function body(type, N) {
    const c = S.carriers(type === 'n' ? N : 0, type === 'n' ? 0 : N, T);
    const s = type === 'n' ? -1 : 1, phiF = Math.abs(c.EFi);              // (kT/q)·ln(N/n_i) [Hu eq. 5.4.1]
    const maj = type === 'n' ? c.n : c.p;
    const LD = Math.sqrt(S.EPS_S * Vt / (S.Q * maj));                     // Debye length of the majority carriers, cm
    // Lindner's y₁: y₁ − 1 = e^(y₁)·(n_i/N)², the larger root (fixed-point iteration, converges in a few steps)
    let y1 = 2 * Math.log(maj / ni) + 3;
    for (let i = 0; i < 60; i++) y1 = 2 * Math.log(maj / ni) + Math.log(y1 - 1);
    return { type, N, s, n0: c.n, p0: c.p, maj, phiF, LD, y1,
      phiS: CHI_SI + Eg / 2 + s * phiF,                                   // work function of the body, V [Hu p. 160, mid-gap E_i]
      Wmax: Math.sqrt(2 * S.EPS_S * 2 * phiF / (S.Q * N)) * 1e4,          // µm [Hu eq. 5.5.1]
      Qdmax: Math.sqrt(2 * S.EPS_S * S.Q * N * 2 * phiF) };               // C/cm², magnitude [Hu eq. 5.4.3, third term × C_ox]
  }

  /** Σ(ψ) = p₀·f(−u) + n₀·f(u), u = ψ/V_t (cm⁻³): the bracket of Lindner's eq. (1) times n_i. E² = 2qV_t·Σ/ε_s. */
  const sigma = (b, psi) => { const u = psi / Vt; return b.p0 * f(-u) + b.n0 * f(u); };
  /** Charge per area in the silicon (C/cm², signed) for a surface potential ψ_s [Lindner eq. 1]. */
  const Qs = (b, psi) => (psi === 0 ? 0 : -Math.sign(psi) * Math.sqrt(2 * S.EPS_S * S.Q * Vt * sigma(b, psi)));
  /** Field in the silicon where the potential is ψ (V/cm, magnitude). */
  const field = (b, psi) => Math.sqrt(2 * S.Q * Vt * sigma(b, psi) / S.EPS_S);

  /** Low-frequency (equilibrium) capacitance of the silicon, −dQ_s/dψ_s, F/cm² [Lindner p. 809]. */
  function CsLF(b, psi) {
    const u = psi / Vt;
    if (Math.abs(u) < 1e-4) return S.EPS_S * Math.sqrt(S.Q * (b.p0 + b.n0) / (S.EPS_S * Vt));   // flat band: ε_s/L_D
    const num = Math.abs(-b.p0 * Math.expm1(-u) + b.n0 * Math.expm1(u));
    return Math.sqrt(S.EPS_S * S.Q / (2 * Vt)) * num / Math.sqrt(sigma(b, psi));
  }
  /** High-frequency capacitance of the silicon: the minority carriers do not follow [Lindner eqs. 7 and 8]. */
  function CsHF(b, psi) {
    const w = b.s * psi / Vt, k = S.EPS_S / (Math.SQRT2 * b.LD);
    if (Math.abs(w) < 1e-4) return S.EPS_S / b.LD;                        // Lindner's footnote to eq. (7)
    if (w <= b.y1) return k * Math.abs(Math.expm1(-w)) / Math.sqrt(f(-w));
    return k * Math.sqrt(b.y1 - 1) / (b.y1 - Math.exp(-(w - b.y1) / 2));
  }
  const series = (a, c) => a * c / (a + c);

  /** One capacitor: body, oxide, gate, fixed oxide charge. o = { type, N, tox (nm), gate, Nox (charges per cm²) }. */
  function device(o) {
    const b = body(o.type, o.N), g = GATES[o.gate] || GATES.npoly, cox = Cox(o.tox), Qox = S.Q * (o.Nox || 0);
    const Vfb0 = g.phi - b.phiS;                                          // [Hu eq. 5.1.1]
    const Vfb = Vfb0 - Qox / cox;                                         // [Hu eq. 5.7.1]
    const VT = Vfb + b.s * (2 * b.phiF + b.Qdmax / cox);                  // [Hu eqs. 5.4.3, 5.4.4]
    const CsInf = S.EPS_S / (Math.SQRT2 * b.LD) * Math.sqrt(b.y1 - 1) / b.y1;     // Lindner eq. 7, Y → ∞
    return { ...o, b, g, Cox: cox, Qox, Vfb0, Vfb, VT, phiF: b.phiF, Wmax: b.Wmax,
      CminHu: series(cox, S.EPS_S / (b.Wmax * 1e-4)),                     // C_ox in series with ε_s/W_dmax [Hu Fig. 5–17d]
      Cmin: series(cox, CsInf),                                           // limit of Lindner's curve deep in inversion
      Cfb: series(cox, S.EPS_S / b.LD) };                                 // capacitance at flat band
  }

  /** Gate voltage for a surface potential [Hu eqs. 5.2.2, 5.2.6]. */
  const VgOf = (d, psi) => d.Vfb + psi - Qs(d.b, psi) / d.Cox;
  /** Surface potential for a gate voltage (V_g rises monotonically with ψ_s: bisection). */
  function psiOf(d, Vg) {
    let lo = -2.5, hi = 2.5;
    for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (VgOf(d, mid) < Vg) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }

  // ---------------------------------------------------------------- depletion approximation [Hu]
  /** Surface potential: 0 in accumulation, eq. 5.3.3 solved for φ_s in depletion, ±2φ_F beyond threshold (Fig. 5–11). */
  function psiDep(d, Vg) {
    const b = d.b, x = b.s * (Vg - d.Vfb);
    if (x <= 0) return 0;
    if (b.s * (Vg - d.VT) >= 0) return b.s * 2 * b.phiF;
    const a = Math.sqrt(2 * S.EPS_S * S.Q * b.N) / d.Cox, r = -a / 2 + Math.sqrt(a * a / 4 + x);
    return b.s * r * r;
  }
  /** Depletion width (µm) in the depletion approximation: √(2ε_sφ_s/(qN)), at most W_dmax. */
  const Wdep = (d, Vg) => Math.sqrt(2 * S.EPS_S * Math.abs(psiDep(d, Vg)) / (S.Q * d.b.N)) * 1e4;
  /** Capacitance in the depletion approximation: C_ox in accumulation, eq. 5.6.4 in depletion, beyond threshold C_ox
      (hf false, Fig. 5–16) or the value at threshold (hf true, Fig. 5–18). */
  function Cdep(d, Vg, hf) {
    const b = d.b, x = b.s * (Vg - d.Vfb);
    if (x <= 0) return d.Cox;
    if (b.s * (Vg - d.VT) >= 0) return hf ? d.CminHu : d.Cox;
    return 1 / Math.sqrt(1 / (d.Cox * d.Cox) + 2 * x / (S.Q * b.N * S.EPS_S));
  }

  /** Bias regime, as Hu names them (Fig. 5–33). tol: half-width in V of what counts as "at" flat band or threshold. */
  function regime(d, Vg, tol) {
    const t = tol === undefined ? 0.005 : tol, x = d.b.s * (Vg - d.Vfb), y = d.b.s * (Vg - d.VT);
    return Math.abs(x) <= t ? 'flatband' : x < 0 ? 'accumulation' : Math.abs(y) <= t ? 'threshold' : y < 0 ? 'depletion' : 'inversion';
  }

  /** Charge of the minority carriers per area (C/cm², signed): q·∫(minority density − its bulk value) dx, integrated
      over the potential, dx = dψ/E(ψ). The rest of Q_s belongs to the majority carriers and the dopant ions. */
  function Qminority(b, psi) {
    const w = b.s * psi / Vt;
    if (Math.abs(w) < 1e-9) return 0;
    const m0 = b.s > 0 ? b.n0 : b.p0, sg = Math.sign(w), L = Math.sqrt(S.EPS_S * Vt / (S.Q * (b.p0 + b.n0)));
    // excess per area Δ = V_t·∫₀^|w| m₀·(e^(±τ) − 1)/E dτ (τ: band bending in V_t); the integrand tends to ±m₀·L_D/V_t at τ → 0
    const g = tau => (tau < 1e-9 ? sg * m0 * L / Vt : m0 * Math.expm1(sg * tau) / field(b, b.s * sg * tau * Vt));
    const n = 2 * Math.max(40, Math.ceil(Math.abs(w) * 12)), h = Math.abs(w) / n;
    let sum = g(0) + g(Math.abs(w));
    for (let i = 1; i < n; i++) sum += g(i * h) * (i % 2 ? 4 : 2);       // Simpson
    return -b.s * S.Q * Vt * sum * h / 3;
  }

  /** Everything at one gate voltage. */
  function at(d, Vg) {
    const b = d.b, psi = psiOf(d, Vg), q = Qs(b, psi);
    const cLF = series(d.Cox, CsLF(b, psi)), cHF = series(d.Cox, CsHF(b, psi));
    const qMin = Qminority(b, psi);
    const u = psi / Vt;
    return { Vg, psi, Qs: q, Vox: -(q + d.Qox) / d.Cox, Qgate: -(q + d.Qox), Qmin: qMin, Qmaj: q - qMin,   // V_ox = Q_gate/C_ox
      CLF: cLF, CHF: cHF, regime: regime(d, Vg),
      ns: b.n0 * Math.exp(u), ps: b.p0 * Math.exp(-u),                    // surface densities [Hu eq. 5.2.1]
      psiDep: psiDep(d, Vg), Wdep: Wdep(d, Vg), CdepLF: Cdep(d, Vg, false), CdepHF: Cdep(d, Vg, true),
      Es: field(b, psi), Eox: Math.abs(q + d.Qox) / EPS_OX };             // V/cm
  }

  /** Potential in the silicon against depth: dψ/dx = −sign(ψ)·E(ψ) from the surface inwards (RK4 in w = |ψ|/V_t).
      Returns nodes { x (µm), psi (V) } out to xmax (µm). */
  function profile(d, psiS, xmax) {
    const b = d.b, sg = Math.sign(psiS) || 1, X = xmax * 1e-4;
    const g = w => -field(b, sg * w * Vt) / Vt;
    const xs = [0], ps = [psiS];
    let x = 0, w = Math.abs(psiS) / Vt;
    for (let i = 0; i < 4000 && x < X && w > 1e-7; i++) {
      const dw = Math.min(0.12 * w, 0.2), sl = g(w);
      if (sl === 0) break;
      const h = Math.min(dw / -sl, X - x);
      const k1 = sl, k2 = g(Math.max(0, w + h / 2 * k1)), k3 = g(Math.max(0, w + h / 2 * k2)), k4 = g(Math.max(0, w + h * k3));
      w = Math.max(0, w + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)); x += h;
      xs.push(x * 1e4); ps.push(sg * w * Vt);
    }
    if (x < X) { xs.push(X * 1e4); ps.push(0); }
    return { x: xs, psi: ps };
  }
  /** Potential of the depletion approximation at depth x (µm): ψ_s·(1 − x/W)² inside W, 0 beyond. */
  function psiDepAt(d, Vg, x) {
    const W = Wdep(d, Vg), p0 = psiDep(d, Vg);
    return W > 0 && x < W ? p0 * (1 - x / W) ** 2 : 0;
  }

  /** C–V and ψ_s–V curves on an even grid of gate voltages. */
  function curves(d, V0, V1, n) {
    const out = { V: [], psi: [], CLF: [], CHF: [], psiDep: [], CdepLF: [], CdepHF: [] };
    for (let i = 0; i <= n; i++) {
      const Vg = V0 + (V1 - V0) * i / n, psi = psiOf(d, Vg);
      out.V.push(Vg); out.psi.push(psi);
      out.CLF.push(series(d.Cox, CsLF(d.b, psi)) / d.Cox); out.CHF.push(series(d.Cox, CsHF(d.b, psi)) / d.Cox);
      out.psiDep.push(psiDep(d, Vg)); out.CdepLF.push(Cdep(d, Vg, false) / d.Cox); out.CdepHF.push(Cdep(d, Vg, true) / d.Cox);
    }
    return out;
  }

  // ---------------------------------------------------------------- reading a measured C–V curve
  /** Oxide thickness (nm) from the capacitance in accumulation. */
  const toxFromCox = cox => EPS_OX / cox * 1e7;
  /** Doping (cm⁻³) from C_ox and the high-frequency minimum, with W_dmax = ε_s·(1/C_min − 1/C_ox) and eq. 5.5.1:
      N·W² = 4ε_s·(kT/q)·ln(N/n_i)/q, solved by iteration. */
  function dopingFromCmin(cox, cmin) {
    const W = S.EPS_S * (1 / cmin - 1 / cox);                             // cm
    let N = 1e16;
    for (let i = 0; i < 100; i++) N = 4 * S.EPS_S * Vt * Math.log(N / ni) / (S.Q * W * W);
    return { W: W * 1e4, N };
  }

  return { T, Vt, ni, Eg, EPS_OX_R, EPS_OX, CHI_SI, BARRIER_E, EG_OX, PHI_AL, GATES,
    Cox, body, sigma, Qs, field, CsLF, CsHF, series, device, VgOf, psiOf, psiDep, Wdep, Cdep, regime, Qminority, at,
    profile, psiDepAt, curves, toxFromCox, dopingFromCmin };
}));
