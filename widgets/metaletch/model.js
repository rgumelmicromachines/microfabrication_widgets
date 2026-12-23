/* Physics model – wet etching of a metal film through a resist line: isotropic undercut, temperature dependence of
   the etch rate, over-etch for a film whose thickness varies across the wafer, selectivity to resist and substrate.
   Usable in the browser (needs ../oxidation/model.js and ../dryetch/model.js loaded first) and in Node tests.
   Units: nm, seconds, °C; etch rates in nm/min as in the sources.

   Geometry: the etch front of the dry-etching lesson with equal vertical and lateral rate (R_l = R_v = R), which is
   the isotropic limit: the wall under each resist edge is a quarter circle of radius r = R·t around that edge.
   For a resist line of width W on a film of thickness h:
     undercut at depth y below the resist      u(y) = √(r² − y²)            (0 ≤ y ≤ min(r, h))
     width at the top of the line              w_t  = W − 2r
     width at the foot, once the film is clear w_f  = W − 2·√(r² − h²)      (r ≥ h)
     mean width over the film thickness        w_m  = W − (1/h)·[h·√(r² − h²) + r²·asin(h/r)]
   The film is clear when r ≥ h, at t_c = h/R. Over-etch = t/t_c − 1 = r/h − 1, counted against the nominal thickness.

   SOURCES (each one opened and read for this page):
   [T] Transene Company, "Aluminum Etchants" product page, https://transene.com/aluminum/ (read 2026-12-23).
       Type A: etch rate 30 Å/s at 25 °C and 80 Å/s at 40 °C; isotropic; operating range 20–80 °C, 30–40 °C most
       common; "the rate will approximately double with every 10 °C". Type F (for Al and Al–Si): 30, 80, 100, 240 and
       550 Å/s at 25, 40, 50, 65 and 75 °C.
   [W] K. R. Williams, K. Gupta, M. Wasilik, "Etch rates for micromachining processing – Part II",
       J. Microelectromech. Syst. 12 (2003) 761–778. Table I (p. 762): etchants, compositions and temperatures.
       Table II (p. 763): Si. Table III (p. 764): thermal oxide. Table V (p. 766): Al, Ti, Cr. Table VI (p. 767): Cu, Au,
       Ni. Table VII (p. 768): photoresists. All rates in nm/min; "~20 °C" in Table I is given here as 20 °C.
   [M] MicroChemicals GmbH, application notes "Wet-chemical etching of metals" and "Wet chemical etching – basics":
       roles of the components of the aluminium etchant, hydrogen bubbles, attack of the developer on the native oxide,
       undercut that cannot fall below the etched depth with isotropic etchants, lifting of small resist structures.
       Used for statements and trends only; no number of the model comes from them.

   ASSUMPTIONS
   - Ideal isotropic etch at a constant rate from t = 0: no induction time for the native oxide, no hydrogen bubbles,
     no depletion of the etchant in narrow gaps, no effect of stirring.
   - Temperature law of aluminium etchant Type A: an Arrhenius law through the two data-sheet points of [T]. The
     activation energy (0.53 eV) rests on those two points. It is not a fit: [T] gives no further temperature for
     Type A. Checks against other data are in tests/verify.js and on the page: the five Type F points of [T] give
     0.49 eV by least squares, and the law passes above the rate measured at 50 °C in [W] (530 nm/min, evaporated Al).
   - The other four metal/etchant pairs have one measured rate each, at the temperature of the measurement in [W].
     No temperature dependence is modelled for them.
   - FREE PARAMETER u: the film thickness varies by ±u across the wafer (h·(1 − u) at the thinnest place, h·(1 + u)
     at the thickest). No source gives a number for a particular deposition tool; a variation of the etch rate across
     the wafer would act on the clearing time in the same way and is not modelled separately.
   - Resist: 1.5 µm thick in the drawing (an illustrative value, drawn to scale) and not attacked. [W] Table VII,
     positive resist S1822: 0 nm/min in four of the five etchants (in AU-5 some of the film peeled) and < 0.5 nm/min
     in the titanium etchant. The second positive resist, OCG 820, was measured in Al Etch A and the titanium etchant
     only (0 nm/min in both).
   - Substrate: thermal SiO₂. It loses R_sub·(t − t_c) where the film has cleared; under the undercut it is drawn flat.
   - When the two undercuts meet under the resist (2r ≥ W) the line counts as lost. What happens to the metal ridge
     after the resist has floated away is not modelled. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../dryetch/model.js'));
  else root.MFW_METAL = factory(root.MFW_DRY);
}(typeof globalThis !== 'undefined' ? globalThis : this, function (DR) {
  'use strict';
  const KB = 8.617333e-5;                                  // eV/K, Boltzmann constant (CODATA 2018: 8.617333262e-5)
  const AS = 6;                                            // 1 Å/s = 6 nm/min
  const HR = 1500;                                         // nm, resist thickness in the drawing (illustrative)

  // Aluminium etchant Type A: the two data-sheet points [T], in Å/s
  const AL_A = [{ T: 25, As: 30 }, { T: 40, As: 80 }];
  // Aluminium etchant Type F, same page of [T] – used only to check the temperature law, not in the model
  const AL_F = [{ T: 25, As: 30 }, { T: 40, As: 80 }, { T: 50, As: 100 }, { T: 65, As: 240 }, { T: 75, As: 550 }];
  // [W] Table V, row "Al Etch A" (50 °C, Table I): evaporated Al 530 nm/min, sputtered Al + 2 % Si 660 nm/min
  const AL_W = { T: 50, evap: 530, alsi: 660 };

  const kelvin = T => T + 273.15;
  /** Activation energy (eV) of an Arrhenius law through two points {T (°C), As}. */
  const eaTwoPoint = (a, b) => KB * Math.log(b.As / a.As) / (1 / kelvin(a.T) - 1 / kelvin(b.T));
  /** Activation energy (eV) from a least-squares line of ln(rate) against 1/T through any number of points. */
  function eaFit(pts) {
    const xs = pts.map(p => 1 / kelvin(p.T)), ys = pts.map(p => Math.log(p.As)), n = pts.length;
    const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
    let sxy = 0, sxx = 0;
    for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; }
    return -KB * sxy / sxx;
  }
  const EA_AL = eaTwoPoint(AL_A[0], AL_A[1]);              // 0.526 eV
  /** Etch rate of aluminium in etchant Type A at T (°C), nm/min. */
  const alRate = T => AL_A[0].As * AS * Math.exp(-EA_AL / KB * (1 / kelvin(T) - 1 / kelvin(AL_A[0].T)));
  /** Temperature step (K) that doubles the rate at T (°C). */
  const doublingStep = T => { const Tk = kelvin(T); return Tk * Tk * KB * Math.LN2 / (EA_AL - Tk * KB * Math.LN2); };

  /* Metal / etchant pairs. rate: nm/min of the metal; resist: nm/min of positive photoresist (S1822 in [W] Table VII;
     lim = the source gives an upper limit); sub: nm/min of wet-grown thermal oxide ([W] Table III; null = the source
     gives no number). T: temperature of the measurement, °C. */
  const SYSTEMS = {
    al: { metal: 'Al', name: 'aluminium', mat: 'metal', etchant: 'aluminium etchant Type A', short: 'Type A',
      mix: 'H₃PO₄ / HNO₃ / CH₃COOH / H₂O', T: null, rate: null, resist: 0, sub: 0 },          // rate [T]; components [W] Table I; resist and oxide: [W] at 50 °C
    cr: { metal: 'Cr', name: 'chromium', mat: 'chrome', etchant: 'chromium etchant CR-7', short: 'CR-7',
      mix: '(NH₄)₂Ce(NO₃)₆ / HClO₄ / H₂O', T: 20, rate: 170, resist: 0, sub: 0.02 },          // [W] Tables V, VII, III (evaporated Cr)
    au: { metal: 'Au', name: 'gold', mat: 'gold', etchant: 'gold etchant AU-5', short: 'AU-5',
      mix: 'I₂ / KI / H₂O', T: 20, rate: 660, resist: 0, sub: null },                          // [W] Tables VI, VII; oxide: "slow or zero, not measured"
    cu: { metal: 'Cu', name: 'copper', mat: 'metal', etchant: 'copper etchant APS 100', short: 'APS 100',
      mix: '(NH₄)₂S₂O₈ / H₂O', T: 30, rate: 2500, resist: 0, sub: null },                      // [W] Tables VI, VII; oxide not tested
    ti: { metal: 'Ti', name: 'titanium', mat: 'metal', etchant: 'titanium etchant', short: 'HF / H₂O₂',
      mix: '20 H₂O : 1 H₂O₂ : 1 HF', T: 20, rate: 1100, resist: 0.5, resistLim: true, sub: 12 }, // [W] Tables V, VII, III (sputtered Ti)
  };
  /* What the same etchants do to other metals ([W] Tables V and VI, nm/min) – for the table on the page. */
  const CROSS = {
    al: { Ti: 0, Ni: 29, Cu: 2900, CuLow: true },           // Cu: "> 2900"
    cr: { Al: 3.8, Cu: 280, Au: 0, Ni: 1.7 },
    au: { Cr: 0, Ni: 0 },
    cu: { Al: 0.3, AlLim: true, Ni: 0, Cr: 0 },             // Al: "< 0.3"
    ti: { Al: 150, Cr: 0 },
  };

  /** Etch rate (nm/min) of pair `sys`; T (°C) is used for aluminium only. */
  const rate = (sys, T) => (sys === 'al' ? alRate(T) : SYSTEMS[sys].rate);
  /** Temperature (°C) the rate belongs to. */
  const tempOf = (sys, T) => (sys === 'al' ? T : SYSTEMS[sys].T);

  /** Mean undercut per side over the film thickness, nm (r ≥ h). */
  const meanUndercut = (r, h) => 0.5 * (h * Math.sqrt(Math.max(0, r * r - h * h)) + r * r * Math.asin(Math.min(1, h / r))) / h;

  /** One place on the wafer with local film thickness hl (nm). o as in state(). */
  function site(o, hl, R) {
    const D = DR.state({ hf: hl, Rv: R, Rl: R, W: 0, t: o.t / 60, Ssi: Infinity, Sr: Infinity, hr: HR });   // W = 0: edge(y) is the undercut
    const r = D.r, clear = r >= hl - 1e-6, tc = 60 * hl / R;
    const und = y => (y <= Math.min(r, hl) ? D.edge(Math.max(0, y)) || 0 : 0);
    const top = o.W - 2 * r, foot = clear ? o.W - 2 * Math.sqrt(Math.max(0, r * r - hl * hl)) : null;
    const S = SYSTEMS[o.sys];
    return { h: hl, tc, clear, rem: clear ? 0 : hl - r, und, top, foot,
      mean: clear ? o.W - 2 * meanUndercut(r, hl) : null,
      gone: top <= 0, none: clear && foot <= 0,
      subLoss: S.sub === null ? null : S.sub * Math.max(0, o.t - tc) / 60 };
  }

  /** State of the etch. o: { sys, T (°C), h (nm), W (nm), u (fraction), t (s) }. */
  function state(o) {
    const R = rate(o.sys, o.T), r = R * o.t / 60, S = SYSTEMS[o.sys];
    const thin = site(o, o.h * (1 - o.u), R), thick = site(o, o.h * (1 + o.u), R);
    const tc = 60 * o.h / R;
    return { R, Tm: tempOf(o.sys, o.T), r, tc, over: o.t / tc - 1, thin, thick,
      clearAll: thick.clear, clearAny: thin.clear, top: o.W - 2 * r, gone: o.W - 2 * r <= 0,
      tLost: 60 * o.W / (2 * R),                           // time at which the undercuts meet under the resist
      resistLoss: S.resist * o.t / 60, S };
  }

  return { KB, AS, HR, AL_A, AL_F, AL_W, EA_AL, SYSTEMS, CROSS, eaTwoPoint, eaFit, alRate, doublingStep, rate, tempOf, meanUndercut, state };
}));
