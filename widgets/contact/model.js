/* Physics model – the contact between a metal (or a metal silicide) and uniformly doped silicon at 300 K: measured
   barrier heights, the depletion layer under the metal, the current over the barrier (thermionic emission) and through
   it (tunnelling), and the specific contact resistance against the doping.
   Loads after widgets/semiconductor/model.js (MFW_SEMI: n_i, ε_s, E_g, kT – sources there).
   Concentrations in cm⁻³, energies in eV, potentials in V, current densities in A/cm², widths in nm, fields in V/cm,
   specific contact resistance in Ω·cm². V is the forward bias (positive: metal positive against n-type silicon,
   metal negative against p-type silicon).

   SOURCES (all five opened and read)
   [Hu] C. Hu, Modern Semiconductor Devices for Integrated Circuits, Pearson 2010, ch. 4, Part III "Metal–semiconductor
     junction", pp. 133–148 (the PDF of the chapter on the author's page chu.berkeley.edu):
     p. 134, Table 4–4   measured barrier heights of eight metals on silicon with their work functions (Hu takes the
                         table from Beadle, Tsai & Plummer, Quick Reference Manual for Silicon Integrated Circuit
                         Technology, Wiley 1985 – not opened)
     p. 134, eq. 4.16.1  φ_Bn + φ_Bp ≈ E_g;  eq. 4.16.2  φ_Bn = ψ_M − χ_Si (the ideal contact; χ_Si = 4.05 eV, Fig. 4–35)
     pp. 135–136         interface states pin the Fermi level: "it prevents φ_Bn from moving very far from around 0.7 V";
                         eq. 4.16.3  φ_Bn = 0.7 V + 0.2(ψ_M − 4.75), an approximation of Table 4–4
     p. 136, Table 4–5   measured barrier heights of ten metal silicides on silicon (no work functions given)
     p. 136, eq. 4.16.4  qφ_bi = qφ_Bn − (E_c − E_F);  eq. 4.16.5  W_dep = √(2ε_s(φ_bi + V)/(qN_d)), V the reverse bias
     pp. 138–140, eqs. 4.17.3, 4.18.2, 4.18.5, 4.18.6   thermionic emission: I = I_0(e^(qV/kT) − 1),
                         I_0 = A·K·T²·e^(−qφ_B/kT), K = 4πq·m_n·k²/h³, "K ≈ 100 A/(cm²/K²) is known as the Richardson
                         constant" (the summary on p. 148 gives the same value)
     p. 142, eq. 4.20.1  tunnelling probability P ≈ exp(−2T·√(8π²m(V_H − E)/h²)) of a barrier of thickness T
     p. 143, eqs. 4.21.1–4.21.5   ohmic contact: T ≈ W_dep/2 = √(ε_sφ_Bn/(2qN_d)), P ≈ e^(−Hφ_Bn/√N_d),
                         H ≡ (4π/h)·√(ε_s m_n/q) as printed, J_S→M ≈ ½·q·N_d·v_thx·P with v_thx = √(2kT/(πm_n)) (eq. 4.17.2)
     p. 144, eq. 4.21.7  R_c = 2·e^(Hφ_Bn/√N_d)/(q·v_thx·H·√N_d); footnote 9: the mass under the barrier is not m_n, and
                         "B and H are usually determined experimentally"; Fig. 4–45: I–V curves of TiSi₂ contacts 0.3 µm
                         in diameter on n⁺ and on p⁺ silicon; the text gives "140 Ω" and R_c ≈ 10⁻⁷ Ω·cm² (printed as
                         "107") without saying for which of the two (read from the figure at 1 mA and 25 °C: about
                         130 Ω on n⁺, 155 Ω on p⁺); Fig. 4–46: R_c of a more detailed model for φ_B = 0.3–0.6 V and
                         1–5 × 10²⁰ cm⁻³
     p. 155, Problem 4.24   takes 0.65 eV for the barrier of aluminium on n-type silicon
   [PS] F. A. Padovani, R. Stratton, "Field and thermionic-field emission in Schottky barriers", Solid-State
     Electronics 9 (1966) 695–707 (read as a scan of the journal pages):
     eq. 1    barrier Φ = Nq²(x − l)²/2ε, l the width of the space-charge region (eq. 2), image force neglected;
              p. 696: without the image force "the high energy tail of the derived emitted electron energy
              distribution will be overestimated near the top of the barrier"
     eq. 7, 13   α = 2(2m*)^½/ħ, E_00 = 2q[N/2ε]^½/α, that is E_00 = (qħ/2)·√(N/(m*ε))
     eqs. 22, 23 the exponent of the barrier's transparency at an energy E_m above the conduction-band edge of the bulk,
                 b = (1/E_00)·[E_b^½(E_b − E_m)^½ − E_m·log((E_b^½ + (E_b − E_m)^½)/E_m^½)] with E_b the band bending
                 (their E_B − E + ξ₂); eq. 22 prints the second term as E_00E_m/kT, its value at the energy of eq. 18
     eqs. 25, 27, 28, 29   thermionic-field emission: the current peaks at E_m = E_b/cosh²(E_00/kT), J = J_s·exp(E/E_0)
                 with E_0 = E_00·coth(E_00/kT), J_s = A·(πE_00)^½·(E_b)^½/(kT·cosh(E_00/kT))·exp[ξ₂/kT − (E_B + ξ₂)/E_0];
                 A = 4πm*q(kT)²/h³ is their "classical Richardson constant" times T²
     eqs. 3, 10, 11, 15    field emission from a degenerate semiconductor: J = A·exp(−b₁)/(c₁kT)²·πc₁kT/sin(πc₁kT)·
                 [1 − exp(−c₁V)], b₁ = (E_B − E)/E_00, c₁ = log{4(E_B − E)/ξ₂}/(2E_00) (eq. 15 prints 2 for the 4)
     eqs. 20, 21, 31       where each applies: thermionic-field emission needs c₁kT > 1 and a transparency below 1/e at
                 E_m, cosh²(E_00/kT)/sinh³(E_00/kT) < 2(E_B + ξ₂ − E)/(3E_00); field emission needs c₁kT < 1
     p. 705      their silicon diode: gold on n-type silicon with 8 × 10¹⁸ cm⁻³, "resulting in a value of E_00 of
                 29 meV", confirmed by the measured slopes (their Fig. 19)
   [Li] W. Li, D. Jena, H. G. Xing, "A unified thermionic and thermionic-field emission (TE–TFE) model for ideal
     Schottky reverse-bias leakage current", J. Appl. Phys. 131 (2022) 015702 (the PDF on the authors' group page):
     eq. A1   J = (A*T/k_B)·∫ T(E)·ln[1 + exp(−(E − E_Fm)/k_BT)] dE, the current of electrons that leave the metal with
              energy E towards the barrier (transverse energy excluded), T(E) the tunnelling probability; the total
              is this current below the barrier top plus thermionic emission above it (their eq. 4). They attribute
              the integral to Murphy & Good, Phys. Rev. 102 (1956) 1464 (not opened).
     Fig. 9, caption   silicon Schottky diodes: tunnelling effective mass along [111] 0.26 m₀, ε_r = 11.7, effective
              Richardson constant 112 A/(cm²K²) "adopted from Ref. 23", in which phonon scattering and
              quantum-mechanical reflection are counted
   [VZ] B. Van Zeghbroeck, Principles of Semiconductor Devices, online textbook, Boulder 2022, ch. 3
     (truenano.com/PSD20/chapter3): Table 3.2.1 – measured barrier heights of Ag, Al, Au, Cr, Ni, Pt, W on n- and
     p-type Ge, Si and GaAs with the work functions in vacuum (the table names no source); sec. 3.5.2 – a tunnel
     contact needs a depletion region "on the order of 3 nm or less", a doping of 10¹⁹ cm⁻³ or higher; sec. 3.5.3 –
     aluminium on silicon is annealed at 475 °C in forming gas, below the Al–Si eutectic, and on lightly doped
     silicon it tends to form a Schottky barrier.
   [Na] J. K. Nangoi, C. J. Palmstrøm, C. G. Van de Walle, "First-principles studies of Schottky barriers and
     tunneling properties at Al(111)/Si(111) and CoSi₂(111)/Si(111) interfaces", Phys. Rev. B 110 (2024) 035302
     (read as arXiv:2403.13986), sec. III B: "Experimentally measured n-type SBHs are in the range 0.67–0.79 eV"
     for aluminium on silicon (their refs. 5, 6: Miura et al., Appl. Phys. Lett. 61 (1992) 1057 and Phys. Rev. B 50
     (1994) 4893 – not opened). The only check of the aluminium value of [VZ] that could be opened; for aluminium
     on p-type silicon no measurement was opened.
   Constants: h = 6.62607015 × 10⁻³⁴ J·s (exact, SI), electron mass 9.1093837139 × 10⁻³¹ kg (CODATA 2022, NIST page
   physics.nist.gov/cgi-bin/cuu/Value?me, opened).

   THE CURRENT. One integral over the energy ε of the carriers above the band edge of the bulk [Li eq. A1, written for
   both directions]:
     J(V) = (A*T/k)·∫₀^∞ D(ε)·{ln[1 + e^((ξ − ε)/kT)] − ln[1 + e^((ξ − qV − ε)/kT)]} dε
   ξ is the Fermi level of the silicon above its band edge (negative in non-degenerate silicon), E_b = q(φ_B − V) + ξ
   the band bending. Above the barrier top D = 1: with Boltzmann statistics that part is exactly Hu's
   J_0(e^(qV/kT) − 1). Below it D = exp(−(E_b/E_00)·g(ε/E_b)), g(y) = √(1 − y) − y·ln((1 + √(1 − y))/√y), the WKB
   transparency of the parabolic barrier [PS eq. 1, exponent of eq. 22]. The asymptotic formulas of [PS] are
   saddle-point evaluations of this integral; tests/verify.js checks the integral against them.
   The specific contact resistance is ρ_c = (dJ/dV)⁻¹ at V = 0 = [(A*T/k)·(1/kT)·∫ D(ε)·f(ε) dε]⁻¹ with the Fermi
   function f. Its two limits: thermionic emission alone, (k/(qA*T))·e^(qφ_B/kT) (from Hu eqs. 4.18.5–4.18.6), and
   Hu's tunnelling estimate, eq. 4.21.7, which in terms of E_00 reads 2E_00·e^(qφ_B/E_00)/(q·N·v_thx).

   A NOTE ON Hu's H. Eqs. 4.20.1 and 4.21.1 with the barrier as an energy, V_H − E = qφ_Bn, give the exponent
   (4π/h)·φ_Bn·√(ε_s m_n/N_d), which is qφ_Bn/E_00 of [PS]. The printed eq. 4.21.3 has a q under the root in
   addition: that is what comes out when φ_Bn in volts is put for V_H − E, as the sentence before eq. 4.21.1 has
   it, and with it the exponent is not a pure number. This model uses the form with the barrier as an energy.

   ASSUMPTIONS (also on the page under "Model & limitations")
   - barrier heights are the tabulated room-temperature values, taken independent of doping and bias: no image-force
     lowering [PS neglect it too], no interfacial layer, no dependence on how the surface was prepared. The pair
     for aluminium comes from a table without a stated source [VZ]; 0.72 V lies inside the measured range for
     n-type silicon quoted by [Na], the p-type value could not be checked;
   - depletion approximation for the barrier shape [Hu eq. 4.16.5, PS eqs. 1–2], uniform doping, full ionisation;
   - the Fermi level of the bulk from Fermi–Dirac statistics with one effective density of states for both bands,
     n_i·exp(E_g/2kT) = 2.63 × 10¹⁹ cm⁻³ (the value that reproduces the non-degenerate model of
     widgets/semiconductor/model.js, with E_i at mid-gap); no band-gap narrowing, no impurity band;
   - WKB transparency below the barrier top, 1 above it: no quantum-mechanical reflection above the top, no
     scattering. Tunnelling through the tip of the barrier therefore adds to Hu's thermionic current even at light
     doping (19 % more for aluminium on n-type silicon with 10¹⁵ cm⁻³, half as much again at 10¹⁶ cm⁻³). This is
     an upper estimate: the tip is sharp only because the image force is left out [PS p. 696, quoted above];
   - A* = 100 A/(cm²K²), Hu's rounded value, for electrons and for holes. Hu's K contains m_n and he gives one
     value; for holes m_p takes its place (p. 144), so for holes 100 is a stand-in;
   - tunnelling mass m* = 0.26 m₀, the value [Li] use for electrons in silicon along [111]. With ε_r = 11.7 it gives
     E_00 = 30.1 meV at 8 × 10¹⁸ cm⁻³, where [PS] state 29 meV. It is used for holes too – a stand-in: no hole value
     was found in a source that was opened. Hu applies his Fig. 4–46 to n⁺ and p⁺ silicon alike (Problem 4.26);
   - the same m* serves as m_n in v_thx of Hu's estimate (eq. 4.21.7);
   - beyond flat band (V > V_bi) the integral runs with D = 1 at all energies: every carrier that arrives crosses.
     In a real contact the resistance of the silicon limits the current there; the page marks this part. The same
     holds at zero bias where the barrier is lower than the distance of the Fermi level from the band edge in the
     bulk (V_bi < 0: PtSi on p-type silicon below 3.6 × 10¹⁵ cm⁻³): a real contact has an accumulation layer
     there, the model has flat bands. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../semiconductor/model.js'));
  else root.MFW_CONTACT = factory(root.MFW_SEMI);
}(typeof globalThis !== 'undefined' ? globalThis : this, function (S) {
  'use strict';
  const T = 300;
  const kT = S.kT(T);                               // eV
  const Eg = S.Eg(T), ni = S.ni(T);
  const H_PLANCK = 6.62607015e-34;                  // J·s, exact (SI)
  const HBAR = H_PLANCK / (2 * Math.PI);
  const M0 = 9.1093837139e-31;                      // kg, CODATA 2022 [NIST]
  const A_STAR = 100;                               // A/(cm²K²) [Hu p. 139, p. 148]
  const A_FREE = 4 * Math.PI * S.Q * M0 * (S.K_EV * S.Q) ** 2 / H_PLANCK ** 3 * 1e-4;   // 4πq·m₀·k²/h³ in A/(cm²K²): 120.2 [Hu eq. 4.18.2 with m_n = m₀]
  const M_T = 0.26;                                 // tunnelling mass in m₀ [Li, Fig. 9]
  const CHI_SI = 4.05;                              // electron affinity of Si, eV [Hu Fig. 4–35]
  const N_EFF = ni * Math.exp(Eg / (2 * kT));       // effective density of states of the site's silicon model, cm⁻³
  const W_TUNNEL = 3;                               // nm: "on the order of 3 nm or less" [VZ sec. 3.5.2]
  const HU_CONTACT = { d: 0.3, R: 140 };            // µm, Ω: the TiSi₂ contacts of [Hu Fig. 4–45, text p. 144]
  const AREA_03 = Math.PI * (HU_CONTACT.d / 2 * 1e-4) ** 2;   // its area, cm²

  /** [Hu Table 4–4], in the order of the table: work function ψ_M (V), φ_Bn and, where the table has it, φ_Bp (V). */
  const HU_44 = [
    { m: 'Mg', psi: 3.7, n: 0.4 }, { m: 'Ti', psi: 4.3, n: 0.5, p: 0.61 }, { m: 'Cr', psi: 4.5, n: 0.61, p: 0.50 },
    { m: 'W', psi: 4.6, n: 0.67 }, { m: 'Mo', psi: 4.6, n: 0.68, p: 0.42 }, { m: 'Pd', psi: 5.1, n: 0.77 },
    { m: 'Au', psi: 5.1, n: 0.8, p: 0.3 }, { m: 'Pt', psi: 5.7, n: 0.9 }];
  /** The contacts the page offers: only those for which a table gives both barrier heights. psi: work function (V)
      where the table has one. */
  const CONTACTS = {
    al: { name: 'aluminium', short: 'Al', n: 0.72, p: 0.58, psi: 4.25, src: 'VZ' },       // [VZ Table 3.2.1]
    ti: { name: 'titanium', short: 'Ti', n: 0.5, p: 0.61, psi: 4.3, src: 'Hu' },          // [Hu Table 4–4]
    au: { name: 'gold', short: 'Au', n: 0.8, p: 0.3, psi: 5.1, src: 'Hu' },               // [Hu Table 4–4]
    tisi2: { name: 'titanium silicide', short: 'TiSi₂', n: 0.61, p: 0.49, psi: null, src: 'Hu' },   // [Hu Table 4–5]
    nisi2: { name: 'nickel silicide', short: 'NiSi₂', n: 0.67, p: 0.43, psi: null, src: 'Hu' },     // [Hu Table 4–5]
    ptsi: { name: 'platinum silicide', short: 'PtSi', n: 0.87, p: 0.23, psi: null, src: 'Hu' },     // [Hu Table 4–5]
  };
  /** Barrier of the ideal contact without interface states [Hu eq. 4.16.2; for holes with eq. 4.16.1 as an equality]. */
  const idealPhi = (psi, type) => (type === 'p' ? Eg - (psi - CHI_SI) : psi - CHI_SI);
  /** Hu's approximation of his Table 4–4 [eq. 4.16.3; for holes with eq. 4.16.1 as an equality]. */
  const pinnedPhi = (psi, type) => { const n = 0.7 + 0.2 * (psi - 4.75); return type === 'p' ? Eg - n : n; };

  // ---------------------------------------------------------------- Fermi level of the bulk
  /** F½(η) = (2/√π)·∫₀^∞ √x/(1 + e^(x−η)) dx, normalised so that F½ → e^η for η ≪ 0 (Simpson in t = √x). */
  function fermiHalf(eta) {
    const tmax = Math.sqrt(Math.max(eta, 0) + 40), n = 400, h = tmax / n;
    let s = 0;
    for (let i = 0; i <= n; i++) { const t = i * h; s += 2 * t * t / (1 + Math.exp(t * t - eta)) * (i === 0 || i === n ? 1 : i % 2 ? 4 : 2); }
    return s * h / 3 * 2 / Math.sqrt(Math.PI);
  }
  const etaMemo = new Map();
  /** ξ/kT: the Fermi level above the band edge of the majority carriers, from N = N_eff·F½(ξ/kT). */
  function etaOf(N) {
    if (etaMemo.has(N)) return etaMemo.get(N);
    const r = N / N_EFF;
    let lo = -40, hi = 80;
    for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (fermiHalf(mid) < r) lo = mid; else hi = mid; }
    if (etaMemo.size > 4000) etaMemo.clear();
    etaMemo.set(N, (lo + hi) / 2);
    return (lo + hi) / 2;
  }

  // ---------------------------------------------------------------- barrier and tunnelling
  /** Characteristic energy E_00 = (qħ/2)·√(N/(m*ε_s)) in eV [PS eq. 13 with eq. 7]. N in cm⁻³. */
  const E00 = N => HBAR / 2 * Math.sqrt(N * 1e6 / (M_T * M0 * S.EPS_S * 100));
  /** Doping at which E_00 equals a given energy (eV). */
  const NofE00 = e => (2 * e / HBAR) ** 2 * M_T * M0 * S.EPS_S * 100 / 1e6;
  /** g(y) of the WKB exponent (E_b/E_00)·g(ε/E_b): 1 at the band edge of the bulk, 0 at the barrier top [PS eq. 22]. */
  const gWKB = y => (y <= 0 ? 1 : y >= 1 ? 0 : Math.sqrt(1 - y) - y * Math.log((1 + Math.sqrt(1 - y)) / Math.sqrt(y)));
  /** Transparency of the barrier at energy e (eV above the band edge of the bulk): WKB below the top, 1 above it. */
  const transparency = (e, Eb, e00) => (e >= Eb ? 1 : Math.exp(-(Eb / e00) * gWKB(e / Eb)));
  /** ln(1 + e^x) without overflow: the supply of carriers per energy, in units of kT [Li eq. A1]. */
  const supply = x => (x > 30 ? x : Math.log1p(Math.exp(x)));
  const fermi = x => 1 / (1 + Math.exp(x));
  /** Depletion width (nm) for a band bending Eb (eV) [Hu eq. 4.16.5]. */
  const width = (Eb, N) => Math.sqrt(2 * S.EPS_S * Math.max(0, Eb) / (S.Q * N)) * 1e7;

  // Simpson rule over the energies below the barrier top in s = √(1 − ε/E_b) (which resolves the thin tip of the barrier,
  // where the transparency changes fastest) and over 40 kT above the top
  const N_UNDER = 600, N_OVER = 200;
  function integrate(Eb, e00, weight) {
    let under = 0, over = 0;
    if (Eb > 0) {
      const h = 1 / N_UNDER;
      for (let i = 0; i <= N_UNDER; i++) { const s = i * h, y = 1 - s * s;
        under += Math.exp(-(Eb / e00) * gWKB(y)) * weight(Eb * y) * 2 * Eb * s * (i === 0 || i === N_UNDER ? 1 : i % 2 ? 4 : 2); }
      under *= h / 3;
    }
    const h = 40 * kT / N_OVER;
    for (let i = 0; i <= N_OVER; i++) over += weight(Eb + i * h) * (i === 0 || i === N_OVER ? 1 : i % 2 ? 4 : 2);
    return { under, over: over * h / 3 };
  }

  /** P&S's three transport regimes at zero bias: 'TE', 'TFE', 'FE' [PS eqs. 11, 20, 31], or 'flat' where the barrier
      is lower than the distance of the Fermi level from the band edge in the bulk (no depletion layer). */
  function regime(phiB, xi, e00) {
    if (phiB + xi <= 0) return 'flat';
    const x = e00 / kT;
    if (xi > 0 && Math.log(4 * phiB / xi) / (2 * e00) * kT < 1) return 'FE';
    return Math.cosh(x) ** 2 / Math.sinh(x) ** 3 < 2 * (phiB + xi) / (3 * e00) ? 'TFE' : 'TE';
  }

  /** One contact: o = { metal, type 'n' | 'p', N (cm⁻³) }. */
  function contact(o) {
    const m = CONTACTS[o.metal] || CONTACTS.al, type = o.type === 'p' ? 'p' : 'n', N = o.N;
    const phiB = type === 'p' ? m.p : m.n, eta = etaOf(N), xi = eta * kT, e00 = E00(N);
    const Vbi = phiB + xi;                                                  // [Hu eq. 4.16.4]
    const c = { metal: o.metal, type, N, m, phiB, eta, xi, Vbi, E00: e00, x: e00 / kT, s: type === 'p' ? -1 : 1,
      W0: width(Vbi, N), J0: A_STAR * T * T * Math.exp(-phiB / kT),         // [Hu eq. 4.18.6]
      ideal: m.psi === null ? null : idealPhi(m.psi, type),
      regime: regime(phiB, xi, e00) };
    const g = conductance(c);
    c.rhoc = 1 / g.G; c.tunnelShare = g.share;
    c.rhocTE = rhocTE(phiB); c.rhocHu = rhocHu(phiB, N);
    c.R03 = c.rhoc / AREA_03;                                               // Ω, a contact 0.3 µm in diameter
    return c;
  }

  /** Net current density (A/cm², forward positive) at forward bias V, with its parts below and above the barrier top. */
  function current(c, V) {
    const Eb = Math.max(0, c.phiB - V + c.xi);
    const r = integrate(Eb, c.E00, e => supply((c.xi - e) / kT) - supply((c.xi - V - e) / kT));
    const pre = A_STAR * T / S.K_EV;
    return { J: pre * (r.under + r.over), under: pre * r.under, over: pre * r.over };
  }
  /** Conductance per area at zero bias (A/(cm²V)) and the share of it that passes below the barrier top. */
  function conductance(c) {
    const Eb = Math.max(0, c.Vbi);
    const r = integrate(Eb, c.E00, e => fermi((e - c.xi) / kT));
    return { G: A_STAR * T / S.K_EV / kT * (r.under + r.over), share: r.under / (r.under + r.over) };
  }
  /** Thermionic emission alone [Hu eqs. 4.18.5, 4.18.6]. */
  const currentTE = (c, V) => c.J0 * Math.expm1(V / kT);
  /** ρ_c of thermionic emission alone, Ω·cm²: (dJ/dV)⁻¹ at V = 0 of Hu's eq. 4.18.5. */
  function rhocTE(phiB) { return S.K_EV / (A_STAR * T) * Math.exp(phiB / kT); }
  /** Hu's estimate for a tunnelling contact [eq. 4.21.7], Ω·cm², with Hφ_B/√N = qφ_B/E_00 and H√N = N/E_00. */
  function rhocHu(phiB, N) {
    const e00 = E00(N), vthx = Math.sqrt(2 * kT * S.Q / (Math.PI * M_T * M0)) * 100;   // cm/s [Hu eq. 4.17.2]
    return 2 * e00 * Math.exp(phiB / e00) / (S.Q * N * vthx);
  }

  /** Everything at one bias. */
  function at(c, V) {
    const Ebr = c.phiB - V + c.xi, Eb = Math.max(0, Ebr), W = width(Eb, c.N), j = current(c, V);
    const d = dist(c, V, 96);
    return { V, Eb, W, flat: Ebr <= 0, Emax: W > 0 ? 2 * Eb / (W * 1e-7) : 0,       // V/cm
      J: j.J, Junder: j.under, Jover: j.over, JTE: currentTE(c, V),
      d, peak: d.peak, below: Math.max(0, Eb - d.peak) };                           // eV: where most carriers cross, and how far below the top
  }

  /** Energy distribution of the net current at bias V: n values between the band edge of the bulk (ε = 0) and 6 kT
      above the barrier top, normalised to their largest. At V = 0, where the net current vanishes, the distribution
      of the conductance. Returns { e: [...eV above the band edge of the bulk], w: [...0–1], peak (eV), Eb }. */
  function dist(c, V, n) {
    const Eb = Math.max(0, c.phiB - V + c.xi), top = Eb + 6 * kT, e = [], w = [];
    const wt = Math.abs(V) < 1e-4 ? x => fermi((x - c.xi) / kT) : x => Math.abs(supply((c.xi - x) / kT) - supply((c.xi - V - x) / kT));
    let mx = 0, im = 0;
    for (let i = 0; i <= n; i++) {
      // nodes crowd towards the barrier top, where the distribution is narrowest at light doping
      const u = i / n, x = Eb > 0 ? (u < 0.8 ? Eb * (1 - (1 - u / 0.8) ** 2) : Eb + (top - Eb) * (u - 0.8) / 0.2) : top * u;
      const v = transparency(x, Eb, c.E00) * wt(x);
      e.push(x); w.push(v); if (v > mx) { mx = v; im = i; }
    }
    for (let i = 0; i <= n; i++) w[i] = mx > 0 ? w[i] / mx : 0;
    return { e, w, peak: e[im], Eb };
  }

  /** J(V) on an even grid of n intervals between V0 and V1, with the thermionic current alone beside it. */
  function jv(c, V0, V1, n) {
    const out = { V: [], J: [], JTE: [], Vfb: c.Vbi };
    for (let i = 0; i <= n; i++) { const V = V0 + (V1 - V0) * i / n; out.V.push(V); out.J.push(current(c, V).J); out.JTE.push(currentTE(c, V)); }
    return out;
  }
  /** ρ_c against the doping for one contact metal and silicon type: n intervals, even in log N. */
  function rhoCurve(metal, type, N0, N1, n) {
    const out = { N: [], rho: [], hu: [], te: 0 };
    for (let i = 0; i <= n; i++) {
      const N = 10 ** (Math.log10(N0) + (Math.log10(N1) - Math.log10(N0)) * i / n), c = contact({ metal, type, N });
      out.N.push(N); out.rho.push(c.rhoc); out.hu.push(c.rhocHu); out.te = c.rhocTE;
    }
    return out;
  }
  /** Doping (cm⁻³) at which ρ_c of a contact falls to a given value (bisection in log N; ρ_c falls with N from 10¹⁶ up). */
  function dopingFor(metal, type, rho) {
    let lo = 16, hi = 21;
    for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (contact({ metal, type, N: 10 ** mid }).rhoc > rho) lo = mid; else hi = mid; }
    return 10 ** ((lo + hi) / 2);
  }

  // ---------------------------------------------------------------- the published asymptotes [PS], for the checks
  /** E_0 = E_00·coth(E_00/kT) [PS eq. 27]: the forward current rises as exp(qV/E_0). */
  const psE0 = e00 => e00 / Math.tanh(e00 / kT);
  /** Energy at which the thermionic-field current peaks, above the band edge of the bulk [PS eq. 25]. */
  const psEm = (Eb, e00) => Eb / Math.cosh(e00 / kT) ** 2;
  /** Thermionic-field emission, forward [PS eqs. 28, 29]. */
  function psTFE(c, V) {
    const e0 = psE0(c.E00), Eb = c.phiB - V + c.xi;
    return A_STAR * T * T * Math.sqrt(Math.PI * c.E00 * Eb) / (kT * Math.cosh(c.E00 / kT)) * Math.exp(c.xi / kT - (c.phiB + c.xi) / e0) * Math.exp(V / e0);
  }
  /** Field emission from a degenerate semiconductor, forward [PS eqs. 3, 10, 11]. */
  function psFE(c, V) {
    const b1 = (c.phiB - V) / c.E00, c1 = Math.log(4 * (c.phiB - V) / c.xi) / (2 * c.E00), u = Math.PI * c1 * kT;
    return A_STAR * T * T * Math.exp(-b1) / (c1 * kT) ** 2 * u / Math.sin(u) * (1 - Math.exp(-c1 * V));
  }

  return { T, kT, Eg, ni, H_PLANCK, HBAR, M0, A_STAR, A_FREE, M_T, CHI_SI, N_EFF, W_TUNNEL, HU_CONTACT, AREA_03, HU_44, CONTACTS,
    idealPhi, pinnedPhi, fermiHalf, etaOf, E00, NofE00, gWKB, transparency, supply, width, regime, contact, current,
    conductance, currentTE, rhocTE, rhocHu, at, dist, jv, rhoCurve, dopingFor, psE0, psEm, psTFE, psFE };
}));
