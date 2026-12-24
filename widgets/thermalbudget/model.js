/* Physics model – thermal budget: how the hot steps after an implant add up and widen the dopant profile.
   Loads after widgets/diffusion/model.js (MFW_DIFF: intrinsic diffusivities D(T), n_i(T) – sources there) and
   widgets/implant/model.js (MFW_IMPL: projected range and straggle from SRIM-2013, erfc – sources there).
   Units: temperatures in °C, times in s, ramp rates in °C/s, depths in nm, D·t in cm², concentrations in cm⁻³,
   dose in cm⁻².

   SOURCES (opened and read for this page)
   [PDG7] J. D. Plummer, M. D. Deal, P. B. Griffin, class handout no. 12 "Diffusion – Chapter 7" (1999), the authors'
          own course notes to Silicon VLSI Technology (Prentice Hall 2000), 28 pages:
            p. 10, eq. 13   D = D⁰·exp(−E_A/kT), with B 1.0 cm²/s and 3.5 eV, P 4.70 and 3.68, As 9.17 and 3.99
            p. 11, eq. 14   "Effect of successive diffusions": (Dt)_eff = Σ Dt = D₁t₁ + D₂t₂ + …, and the remark that
                            "some of the Dt steps may be negligible in a process"
            pp. 13–14       worked example: Dt = 3.7 × 10⁻⁹ cm² at 1100 °C, D_B = 1.5 × 10⁻¹³ cm²/s → 6.8 hours
            p. 18, eq. 19   the charge-state components that widgets/diffusion/model.js sums (its table DIFF)
            pp. 20–21       dose loss at the surface: "may consume up to 50% of the dose in a shallow layer"; an
                            arsenic implant after 30 s at 1050 °C. The handout contradicts itself on that
                            measurement: the figure is labelled 1 × 10¹⁵ cm⁻² as implanted and 6.8 × 10¹⁴ cm⁻²
                            after the anneal (32 % lost), the sentence below it says "40% of the dose was lost".
                            The page therefore quotes only "between a third and 40 %"
            pp. 22–24       oxidation injects interstitials (oxidation-enhanced diffusion); fraction of the
                            diffusion that goes by interstitials: boron 1.0, phosphorus 1.0, arsenic 0.4
   [PDG8] the same authors, class handout no. 14 "Ion implantation – Chapter 8" (1999), 25 pages:
            p. 7, eq. 7     an implanted Gaussian after diffusion:
                            C(x,t) = Q/√(2π(ΔR_p² + 2Dt)) · exp(−(x − R_p)²/(2(ΔR_p² + 2Dt))), "ΔR_p is equivalent to
                            √(2Dt)"; p. 8: valid "assuming the surface doesn't come into play", the other closed form
                            being the one-sided Gaussian of a shallow implant
            pp. 16, 19–25   transient enhanced diffusion: {311} defects "anneal out in sec – min at moderate
                            temperatures (800 – 1000˚C)" and release interstitials; "profiles can diffuse more at low
                            temperatures than at high temperatures for the same Dt"; interstitial supersaturation
                            above 10⁵ at 750 °C (p. 21, from a simulated C_I after 0.1 s); p. 22: the diffusivity is
                            enhanced by the supersaturation C_I/C_I*; p. 23, curve of the maximum supersaturation
                            against temperature, read from the figure (±20 %): 7 × 10³ at 800 °C, 8 × 10² at 1000 °C
                            (and 1.4 × 10⁴ at 750 °C, which does not agree with the 10⁵ of p. 21; the page quotes
                            the curve, in words only)
   [Kwok] C. T. M. Kwok, R. D. Braatz, S. Paul, W. Lerch, E. G. Seebauer, J. Appl. Phys. 105 (2009) 063514, pp. 1–3, 9:
            "roughly 1 s in rapid thermal processing" against "roughly 1 ms or less" in flash and laser annealing;
            soak anneal 1 h at 900 °C; spike anneals with peaks of 1000–1050 °C and an experimental ramp-up rate of
            168 °C/s; fast ramps "on the order of 400 °C/s"; flash peaks of 1256–1322 °C at 2 × 10⁵ °C/s
   [Agar] A. Agarwal, H.-J. Gossmann, A. T. Fiory, J. Electron. Mater. 28 (1999) 1333–1339 – ABSTRACT ONLY: the
            ramp-down is in practice limited to about 75 °C/s while about 400 °C/s can be reached on the way up
   [Hebb] J. Hebb, A. Agarwal, M. Ameen, 203rd Meeting of the Electrochemical Society (2003), abstract 892 (one page):
            thermal budget of a spike anneal defined as the "total time above T_p – 50 °C"; Table 1: the junction depth
            of a 500 eV boron implant changes by 1 % per °C of peak temperature at 1050 °C
   [Temp] Tempress Systems, Process Manual M220.383.02 (January 2004) of a horizontal diffusion / LPCVD furnace:
            sec. 3.1.2.1, a recipe has a "Load/Unload temperature" and "Process temperature(s)", each with a setpoint
            and a slope; sec. 3.1.3, the standby step sets "a low temperature"; the example recipes (all of them
            LPCVD: nitride at 800 °C, sec. 3.3.5 and 4.1.7, and others at 610 and 425 °C) set "Slope 10.00 °C/min".
            The manual has no example recipe of an oxidation or a drive-in, so 10 °C/min is the slope this maker
            programs, not a measured ramp of a diffusion step. (The Furnace Reference Manual M320_01, p. 4-6, "Paddles
            and wafer boats: Insert at 500 to 800 °C and ramp up", is about the first high-temperature clean of new
            boats, not about wafers; the page does not use it.)

   EQUATIONS
   hold:    (Dt) = D(T)·t                                                    [PDG7 eq. 14, term by term]
   ramp:    (Dt) = ∫ D(T(t)) dt = (1/r)·∫ D(T′) dT′ for a linear ramp at the rate r; to first order in kT/E_a this is
            D(T_p)·k·T_p²/(E_a·r): one ramp counts like k·T_p²/(E_a·r) seconds at the peak. Derived here from the
            Arrhenius law (with u = E_a/kT_p the integral from a cold wafer is D(T_p)·(kT_p²/E_a)·(1 − 2/u + 6/u² − …));
            no source for this form was opened. The first-order form is 4 to 7 % above the integral for the dopants
            and temperatures of the page (u = 27 to 42). It needs a ramp that starts far enough below the peak: D
            falls to 1/e within kT_p²/E_a = 26 to 53 °C, so a ramp that starts 200 °C below the peak collects 99 % of
            the cold-wafer value and one that starts 100 °C below it 88 to 99 %. The model integrates numerically.
   profile: exact solution of ∂C/∂t = D·∂²C/∂x² for the implanted Gaussian cut off at the surface, with no flux
            through the surface (method of images), a = ΔR_p², b = 2·Σ(Dt), σ² = a + b:
            C(x) = Q/(√(2π)·σ) · { exp(−(x − R_p)²/2σ²)·½erfc(−m₊/(√2·s)) + exp(−(x + R_p)²/2σ²)·½erfc(−m₋/(√2·s)) },
            m± = (R_p·b ± x·a)/σ², s² = a·b/σ². Far from the surface this is [PDG8] eq. 7; for σ ≫ R_p it is the
            one-sided Gaussian Q/√(π·Dt′)·exp(−x²/4Dt′) with 2Dt′ = σ² ([PDG7] eq. 8). Derived here; tests/verify.js
            checks both limits, the dose and the differential equation.

   ASSUMPTIONS (also on the page under "Model & limitations")
   - intrinsic diffusion: D depends on the temperature only. That holds while the dopant concentration stays below
     n_i at the anneal temperature. The example implant (DOSE, below) is chosen so that it does at every setting of
     the page; tests/verify.js scans it. The margin is smallest for arsenic at 10 keV and 800 °C: the peak is
     0.43·n_i, where the charge-state terms of [PDG7] eq. 18–19 give a D 14 % above the intrinsic one (boron at
     10 keV: 4 %); from 1000 °C up no peak is above 0.12·n_i;
   - no transient enhanced diffusion: the first anneal after an implant moves the dopant further than D·t, by an
     amount that depends on the damage [PDG8]. This model starts from a profile whose damage is already gone;
   - the surface neither takes nor gives dopant (no segregation into an oxide, no evaporation, no pile-up), and the
     ambient is inert (no oxidation-enhanced diffusion [PDG7 pp. 22–24], also where a text calls a step an
     oxidation);
   - as-implanted profile: the Gaussian of the implant page (amorphous target, no channeling). The part of that
     Gaussian that would lie outside the wafer is dropped, so the dose in the silicon is slightly below the nominal
     dose for the shallowest implants (dose() below);
   - ramps: linear in time, the same rate up and down, coming from and returning to a temperature at which nothing
     diffuses (the integral runs over the 600 K below the hold temperature). Real lamp systems cool more slowly than
     they heat [Agar], and a furnace ramps from and to the load temperature of its recipe [Temp];
   - the example values DOSE and NB and the reference temperature T_REF are choices of this page, not data. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../diffusion/model.js'), require('../implant/model.js'));
  else root.MFW_TB = factory(root.MFW_DIFF, root.MFW_IMPL);
}(typeof globalThis !== 'undefined' ? globalThis : this, function (DF, IM) {
  'use strict';
  const KB = 8.617333e-5;            // eV/K, as in widgets/diffusion/model.js
  const DOSE = 1e12;                 // cm⁻², example implant (a threshold-adjust or well dose; a choice of this page)
  const NB = 1e15;                   // cm⁻³, background doping of the wafer, opposite type (a choice of this page)
  const T_REF = 1000;                // °C, the temperature the whole recipe is converted to (a choice of this page)
  const RAMP_SPAN = 600;             // K below the hold temperature over which a ramp is integrated
  const SQ2 = Math.SQRT2, SQ2PI = Math.sqrt(2 * Math.PI);

  /** Intrinsic diffusivity (cm²/s) at T (°C): the sum of charge-state terms of the diffusion model. */
  const D = (dop, TC) => DF.D(dop, TC);
  /** Local activation energy (eV) of that sum at T: E_a = Σ D_i·E_i / Σ D_i. */
  function Ea(dop, TC) {
    const T = TC + 273.15;
    let s = 0, se = 0;
    for (const [D0, E] of DF.DIFF[dop]) { const d = D0 * Math.exp(-E / (KB * T)); s += d; se += d * E; }
    return se / s;
  }
  /** D·t (cm²) collected on ONE linear ramp between a cold wafer and T (°C) at the rate r (°C/s): (1/r)·∫D dT. */
  function rampDt(dop, TC, r) {
    const n = 600, h = RAMP_SPAN / n;
    let s = D(dop, TC - RAMP_SPAN) + D(dop, TC);
    for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * D(dop, TC - RAMP_SPAN + i * h);
    return s * h / 3 / r;
  }
  /** The same ramp as seconds at the hold temperature. */
  const rampSeconds = (dop, TC, r) => rampDt(dop, TC, r) / D(dop, TC);
  /** First-order estimate of rampSeconds: k·T²/(E_a·r). */
  const rampSecondsApprox = (dop, TC, r) => { const T = TC + 273.15; return KB * T * T / (Ea(dop, TC) * r); };
  /** One step { T, t, r, ramps }: D·t of the hold and of its two ramps (cm²). */
  function step(dop, s) {
    const hold = D(dop, s.T) * s.t, ramp = s.ramps ? 2 * rampDt(dop, s.T, s.r) : 0;
    return { D: D(dop, s.T), hold, ramp, total: hold + ramp };
  }
  /** A recipe (list of steps): the parts and their sum [PDG7 eq. 14]. */
  function budget(dop, steps) {
    const parts = steps.map(s => step(dop, s));
    return { parts, total: parts.reduce((a, p) => a + p.total, 0) };
  }
  /** Time (s) at T (°C) that gives the same D·t. */
  const equivTime = (dop, Dt, TC) => Dt / D(dop, TC);
  /** Total time (s) above T_p − dT of a step with linear ramps: hold + 2·dT/r (the definition of [Hebb], dT = 50). */
  const timeAbove = (t, r, dT = 50) => t + 2 * dT / r;
  /** Diffusion length √(Dt) in nm for D·t in cm². */
  const length = Dt => Math.sqrt(Dt) * 1e7;
  /** Width (standard deviation, nm) of the implanted Gaussian after D·t (cm²): σ² = ΔR_p² + 2Dt [PDG8 eq. 7]. */
  const sigma = (dRp, Dt) => Math.sqrt(dRp * dRp + 2 * Dt * 1e14);
  /** Dose (cm⁻²) that lies inside the silicon: the Gaussian without the part outside the surface. */
  const dose = (Q, Rp, dRp) => Q * 0.5 * IM.erfc(-Rp / (SQ2 * dRp));

  /** Concentration (cm⁻³) at depth x (nm) after D·t (cm²); see EQUATIONS in the header. */
  function profile(x, Q, Rp, dRp, Dt) {
    const a = dRp * dRp, b = 2 * Dt * 1e14;
    if (!(b > a * 1e-9)) return x < 0 ? 0 : IM.gauss(x, Q, Rp, dRp);
    const s2 = a + b, sg = Math.sqrt(s2), s = Math.sqrt(a * b / s2);
    const term = xx => Math.exp(-((xx - Rp) ** 2) / (2 * s2)) * 0.5 * IM.erfc(-((Rp * b + xx * a) / s2) / (SQ2 * s));
    return Q / (SQ2PI * sg * 1e-7) * (term(x) + term(-x));
  }
  /** Junctions of a profile f(x) with the background N: { deep, shallow } in nm (null where there is none). The
      profile has one maximum, at the surface or below it. */
  function junctions(f, N, xmax) {
    const n = 600, h = xmax / n;
    let last = -1, first = -1;
    for (let i = 0; i <= n; i++) if (f(i * h) > N) { if (first < 0) first = i; last = i; }
    if (last < 0) return { deep: null, shallow: null };
    const bis = (lo, hi, up) => { for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if ((f(m) > N) === up) hi = m; else lo = m; } return (lo + hi) / 2; };
    const deep = last >= n ? xmax : bis(last * h, (last + 1) * h, false);
    const shallow = first > 0 ? bis((first - 1) * h, first * h, true) : null;
    return { deep, shallow };
  }
  /** Everything the page shows for an implant (ion, energy in keV) and a recipe (list of steps). */
  function solve(ion, E, steps) {
    const r = IM.range(ion, 'Si', E), bud = budget(ion, steps);
    const cum = [0]; bud.parts.forEach(p => cum.push(cum[cum.length - 1] + p.total));
    const sig = cum.map(Dt => sigma(r.dRp, Dt));
    const prof = i => x => profile(x, DOSE, r.Rp, r.dRp, cum[i]);
    const xmaxOf = i => r.Rp + 8 * sig[i];
    const junc = cum.map((_, i) => junctions(prof(i), NB, xmaxOf(i)));
    // highest concentration: at the surface or near R_p
    const peakOf = i => { const f = prof(i); let m = 0; for (let k = 0; k <= 200; k++) m = Math.max(m, f((r.Rp + 2 * r.dRp) * k / 200)); return m; };
    return { Rp: r.Rp, dRp: r.dRp, parts: bud.parts, total: bud.total, cum, sig, prof, junc, peak: cum.map((_, i) => peakOf(i)) };
  }

  return { KB, DOSE, NB, T_REF, D, Ea, rampDt, rampSeconds, rampSecondsApprox, step, budget, equivTime, timeAbove, length, sigma, dose, profile, junctions, solve };
}));
