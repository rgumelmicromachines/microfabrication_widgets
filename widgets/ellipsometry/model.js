/* Physics model – ellipsometry of a transparent film on silicon: the ellipsometric angles Ψ and Δ, the signal of a
   rotating-analyser ellipsometer, and the film thickness that a measured pair (Ψ, Δ) stands for.
   Usable in the browser (needs ../oxidation/model.js and ../interference/model.js loaded first: optical constants of
   Si, SiO₂ and Si₃N₄) and in Node tests. Units: nm, degrees.

   SOURCES (both opened and read; equation and page numbers as printed there)
   [M] F. L. McCrackin, E. Passaglia, R. R. Stromberg, H. L. Steinberg, "Measurement of the thickness and refractive
       index of very thin films and the optical properties of surfaces by ellipsometry", J. Res. Natl. Bur. Stand. 67A
       (1963) 363–377, https://nvlpubs.nist.gov/nistpubs/jres/67A/jresv67An4p363_A1b.pdf, pp. 373–374:
         cos φ₂ = [1 − (n₁ sin φ₁ / n₂)²]^½                                        (40)
         r₁₂ᵖ = (n₂ cos φ₁ − n₁ cos φ₂)/(n₂ cos φ₁ + n₁ cos φ₂)                    (41)
         r₁₂ˢ = (n₁ cos φ₁ − n₂ cos φ₂)/(n₁ cos φ₁ + n₂ cos φ₂)                    (42)
         Rᵖ = (r₁₂ᵖ + r₂₃ᵖ·exp D)/(1 + r₁₂ᵖ·r₂₃ᵖ·exp D), Rˢ alike                  (43, 44)
         D = −4πj·n₂·cos φ₂·d/λ                                                    (45)
         ρ = Rᵖ/Rˢ = tan ψ·exp(jΔ)                                                 (46, 47)
         n₃ = n₁·tan φ₁·[1 − 4ρ·sin²φ₁/(ρ + 1)²]^½   (bare substrate)              (48)
       Medium 1 (index n₁, real) / film 2 (index n₂, thickness d) / substrate 3; absorbing media are written
       n = N − jK (their Tables 3, 4, 6). The model keeps exactly this sign convention, so Δ comes out as an
       ellipsometer reports it. Check value, their Table 6: n₁ = 1.359, φ₁ = 60°, n₃ = 3.316 − 4.383j, n₂ = 1.456,
       d = 660 Å, mercury green line 5460.73 Å (p. 366) → Δ = 133.96°, ψ = 36.30° (pinned in tests/verify.js).
   [N] G. A. Candela, D. Chandler-Horowitz, J. F. Marchiando, D. B. Novotny, B. J. Belzer, M. C. Croarkin,
       "Preparation and certification of SRM-2530, ellipsometric parameters Δ and ψ and derived thickness and
       refractive index of a silicon dioxide layer on silicon", NIST Special Publication 260-109 (1988),
       https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication260-109.pdf:
         R_p/R_s = tan ψ·e^{iΔ}, Δ = Δ_p − Δ_s, tan ψ = |R_p|/|R_s|                (3)–(5), p. 5
         rotating analyser: I(t) = I₀·(1 + α·cos 2A + β·sin 2A)                    (6)
         α = (tan²ψ − tan²P)/(tan²ψ + tan²P),  β = 2·tan ψ·tan P·cos Δ/(tan²ψ + tan²P)   (7), (8)
         the sign of Δ does not follow from α and β (eq. 10 and the sentence after it, p. 6)
         helium–neon laser, 632.82 nm ± 0.01 nm (p. 6); principal angle of incidence: Δ = 90° (p. 11)
         total uncertainties of their instrument: δΔ = ±0.042°, δψ = ±0.039° (Table III, p. 12), for
         measurements near the principal angle, where δΔ and δψ are smallest (p. 11)
         thermal oxide (dry O₂, 1050 °C) on (100) Si at 632.8 nm, two-layer model: n_f = 1.461 ± 0.001,
         n_s = 3.875 ± 0.003 with k_s = 0.018 taken from the literature, interlayer 1.0 ± 0.3 nm of index 2.8;
         certified thickness (film + interlayer) 54.9 ± 0.5, 98.9 ± 0.5, 203.3 ± 0.6 nm (Table IV, p. 14);
         one-layer model: n_f = 1.468, 1.465, 1.458 for the 50, 100 and 200 nm wafers (p. 16);
         a contamination film of 0.1–0.2 nm per week forms on the oxide in storage (p. 4).
   Optical constants: SiO₂ – Malitson 1965, Si – Green 2008 (both in ../oxidation/model.js), Si₃N₄ – Bååk 1982
   (../interference/model.js). At 632.8 nm they give 1.457 for the oxide and 3.877 − 0.016j for silicon, against
   1.461 and 3.875 − 0.018j in [N].

   ASSUMPTIONS
   - One homogeneous, isotropic, non-absorbing film with sharp, smooth interfaces on bulk silicon, in air (n₁ = 1).
     No interlayer, no roughness, no native oxide under a deposited film, no back-side reflection.
   - Fused-silica index (Malitson) for the thermal oxide: 0.004 below the value [N] fitted. Stoichiometric CVD nitride.
   - Silicon between 400 and 700 nm from a table with 50 nm steps, interpolated linearly.
   - Perfect polariser and analyser, monochromatic collimated light; no compensator, as in [N]. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../oxidation/model.js'), require('../interference/model.js'));
  else root.MFW_EL = factory(root.MFW_OX, root.MFW_TF);
}(typeof globalThis !== 'undefined' ? globalThis : this, function (OX, TF) {
  'use strict';
  const RAD = Math.PI / 180;
  /** Laser and lamp lines (nm): helium–neon as used in [N] (632.82 nm there), mercury green line as used in [M]. */
  const LINES = { hene: 632.8, hg: 546.1 };

  // complex helpers on [re, im]
  const cadd = (a, b) => [a[0] + b[0], a[1] + b[1]], csub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const cdiv = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
  /** Principal square root (real part ≥ 0). */
  const csqrt = a => { const m = Math.hypot(a[0], a[1]), re = Math.sqrt((m + a[0]) / 2), im = Math.sqrt(Math.max(0, (m - a[0]) / 2)); return [re, a[1] < 0 ? -im : im]; };
  const cabs = a => Math.hypot(a[0], a[1]);

  /** Total reflection coefficients of medium n₁ / film / substrate, eqs. (40)–(47) of [M].
      n1 real; n2 and n3 as [N, K] meaning N − jK; d and λ in the same unit; φ₁ in degrees.
      Returns { Rp, Rs, rho } (complex), psi and delta in degrees (0 ≤ Δ < 360), and the two intensity reflectances. */
  function reflect(n1, n2, n3, d, lambda, phi) {
    const N2 = [n2[0], -n2[1]], N3 = [n3[0], -n3[1]];
    const s1 = Math.sin(phi * RAD), c1 = [Math.cos(phi * RAD), 0], a1 = [n1, 0];
    const cosIn = N => csqrt(csub([1, 0], cdiv([n1 * n1 * s1 * s1, 0], cmul(N, N))));        // eq. (40)
    const c2 = cosIn(N2), c3 = cosIn(N3);
    const rp = (na, ca, nb, cb) => cdiv(csub(cmul(nb, ca), cmul(na, cb)), cadd(cmul(nb, ca), cmul(na, cb)));   // eq. (41)
    const rs = (na, ca, nb, cb) => cdiv(csub(cmul(na, ca), cmul(nb, cb)), cadd(cmul(na, ca), cmul(nb, cb)));   // eq. (42)
    // exp D with D = −4πj·n₂·cos φ₂·d/λ, eq. (45)
    const g = cmul(N2, c2), x = 4 * Math.PI * d / lambda;
    const mag = Math.exp(x * g[1]), eD = [mag * Math.cos(x * g[0]), -mag * Math.sin(x * g[0])];
    const total = (r12, r23) => { const y = cmul(r23, eD); return cdiv(cadd(r12, y), cadd([1, 0], cmul(r12, y))); };   // eqs. (43), (44)
    const Rp = total(rp(a1, c1, N2, c2), rp(N2, c2, N3, c3)), Rs = total(rs(a1, c1, N2, c2), rs(N2, c2, N3, c3));
    const rho = cdiv(Rp, Rs);                                                                // eq. (46)
    let delta = Math.atan2(rho[1], rho[0]) / RAD;
    if (delta < 0) delta += 360;
    return { Rp, Rs, rho, psi: Math.atan(cabs(rho)) / RAD, delta, RpI: Rp[0] * Rp[0] + Rp[1] * Rp[1], RsI: Rs[0] * Rs[0] + Rs[1] * Rs[1] };
  }

  const filmIndex = (film, lnm) => TF.FILMS[film].n(lnm);
  /** Ψ, Δ (degrees) of air / film / Si. film: key of the films of the interference model; d, λ in nm; φ in degrees. */
  const psiDelta = (film, d, lnm, phi) => reflect(1, [filmIndex(film, lnm), 0], OX.nkSi(lnm), d, lnm, phi);
  /** Thickness period (nm): exp D of eq. (45) returns to its value when d grows by λ/(2·n₂·cos φ₂) = λ/(2·√(n₂² − sin²φ₁)). */
  const period = (film, lnm, phi) => { const n = filmIndex(film, lnm), s = Math.sin(phi * RAD); return lnm / (2 * Math.sqrt(n * n - s * s)); };
  /** Brewster angle (degrees) of a transparent medium of index n seen from air: r₁₂ᵖ of eq. (41) vanishes at tan φ₁ = n. */
  const brewster = n => Math.atan(n) / RAD;
  /** Principal angle of incidence (degrees) of the bare silicon surface: Δ = 90° there ([N], p. 11). Bisection. */
  function principalAngle(lnm) {
    let a = 45, b = 89.9;
    for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (psiDelta('sio2', 0, lnm, m).delta > 90) a = m; else b = m; }
    return (a + b) / 2;
  }
  /** Complex index [N, K] (meaning N − jK) of a bare surface from its Ψ, Δ (degrees) in air, eq. (48) of [M]. */
  function substrateIndex(psi, delta, phi, n1 = 1) {
    const t = Math.tan(psi * RAD), rho = [t * Math.cos(delta * RAD), t * Math.sin(delta * RAD)];
    const s = Math.sin(phi * RAD), p1 = cadd(rho, [1, 0]);
    const root = csqrt(csub([1, 0], cdiv(cmul([4 * s * s, 0], rho), cmul(p1, p1))));
    const k = n1 * Math.tan(phi * RAD);
    return [k * root[0], -k * root[1]];
  }

  /** Rotating-analyser ellipsometer, eqs. (6)–(8) of [N]: Fourier coefficients for the polariser azimuth P (degrees). */
  function fourier(psi, delta, P = 45) {
    const t2 = Math.tan(psi * RAD) ** 2, p = Math.tan(P * RAD), den = t2 + p * p;
    return { alpha: (t2 - p * p) / den, beta: 2 * Math.tan(psi * RAD) * p * Math.cos(delta * RAD) / den };
  }
  /** Detector signal I/I₀ at the analyser azimuth A (degrees), eq. (6) of [N]. */
  const signal = (f, A) => 1 + f.alpha * Math.cos(2 * A * RAD) + f.beta * Math.sin(2 * A * RAD);
  /** What the rotating analyser returns, eqs. (9), (10) of [N]: Ψ and |cos Δ| with its sign, i.e. Δ or 360° − Δ. */
  function fromFourier(alpha, beta, P = 45) {
    const psi = Math.atan(Math.sqrt((1 + alpha) / (1 - alpha)) * Math.abs(Math.tan(P * RAD))) / RAD;
    const c = Math.max(-1, Math.min(1, beta / Math.sqrt(1 - alpha * alpha)));
    return { psi, cosDelta: c, delta: Math.acos(c) / RAD };
  }
  /** Polarisation ellipse of the reflected light for linear light at the azimuth P (degrees, from the plane of
      incidence): E_p ∝ tan ψ·cos P·cos(τ + Δ), E_s ∝ sin P·cos τ, scaled to a largest amplitude of 1.
      Returns n points [E_p, E_s] and the ratio of the minor to the major axis. */
  function ellipse(psi, delta, P = 45, n = 72) {
    const ap = Math.tan(psi * RAD) * Math.cos(P * RAD), as = Math.sin(P * RAD), m = Math.max(ap, as, 1e-12);
    const pts = [];
    for (let i = 0; i <= n; i++) { const tau = 2 * Math.PI * i / n; pts.push([ap / m * Math.cos(tau + delta * RAD), as / m * Math.cos(tau)]); }
    // axes from the Stokes parameters: sin 2χ = 2·a_p·a_s·sin Δ/(a_p² + a_s²)   ([M], eqs. 4, 5)
    const chi = 0.5 * Math.asin(Math.max(-1, Math.min(1, 2 * ap * as * Math.sin(delta * RAD) / (ap * ap + as * as))));
    return { pts, axisRatio: Math.abs(Math.tan(chi)) };
  }

  /** Distance (degrees) between two points of the (Ψ, Δ) plane, Δ taken around the circle. */
  const mismatch = (psiA, deltaA, psiB, deltaB) => { let dd = Math.abs(deltaA - deltaB) % 360; if (dd > 180) dd = 360 - dd; return Math.hypot(psiA - psiB, dd); };
  /** Film thickness (nm) within the first period that reproduces a measured (Ψ, Δ) best: scan and golden-section
      refinement of the mismatch. Returns { d, miss } – every d + m·period fits equally well. */
  function thicknessFrom(psi, delta, film, lnm, phi) {
    const D = period(film, lnm, phi), f = d => { const r = psiDelta(film, d, lnm, phi); return mismatch(r.psi, r.delta, psi, delta); };
    const N = 600; let best = 0, fb = Infinity;
    for (let i = 0; i < N; i++) { const v = f(D * i / N); if (v < fb) { fb = v; best = i; } }
    let a = D * (best - 1) / N, b = D * (best + 1) / N; const gr = (Math.sqrt(5) - 1) / 2;
    for (let i = 0; i < 60; i++) { const c = b - gr * (b - a), e = a + gr * (b - a); if (f(c) < f(e)) b = e; else a = c; }
    let d = (a + b) / 2; const miss = f(d);
    d = ((d % D) + D) % D;
    return { d, miss, period: D };
  }
  /** Change of Δ and Ψ (degrees) per nanometre of film at thickness d (central difference over ±0.05 nm). */
  function sensitivity(film, d, lnm, phi) {
    const a = psiDelta(film, Math.max(0, d - 0.05), lnm, phi), b = psiDelta(film, d + 0.05, lnm, phi), h = d + 0.05 - Math.max(0, d - 0.05);
    let dd = b.delta - a.delta; if (dd > 180) dd -= 360; if (dd < -180) dd += 360;
    return { dDelta: dd / h, dPsi: (b.psi - a.psi) / h };
  }

  /** Values of the NIST standard [N] used on the page. */
  const NIST = { lambda: 632.82, nOxide: 1.461, nSi: 3.875, kSi: 0.018, interlayer: 1.0, nInterlayer: 2.8, dDelta: 0.042, dPsi: 0.039, certified: [54.9, 98.9, 203.3], uCert: [0.5, 0.5, 0.6] };

  return { LINES, NIST, reflect, filmIndex, psiDelta, period, brewster, principalAngle, substrateIndex, fourier, signal, fromFourier, ellipse, mismatch, thicknessFrom, sensitivity };
}));
