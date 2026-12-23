/* Physics model – hard bake, reflow and removal of a developed photoresist structure.
   Usable in the browser and in Node tests. Units: µm, °C, degrees.

   REFLOW GEOMETRY (no material constant). A developed resist line of width w and height h has the cross-section
   area A = w·h; a resist cylinder of diameter w and height h has the volume V = π(w/2)²·h. Fully melted, with the
   edge of the footprint staying where it is and the volume kept, surface tension leaves a circular segment (line)
   or a spherical cap (cylinder) with base half-width a = w/2, apex height s, radius of curvature R and contact
   angle θ at the edge:
     both shapes        R = (s² + a²)/(2s),   sin θ = a/R,   tan(θ/2) = s/a
     circular segment   A = R²·(θ − sin θ·cos θ)                       → θ from  (θ − sin θ cos θ)/(4 sin²θ) = h/w
     spherical cap      V = (π/6)·s·(3a² + s²)                         → s from  s³ + 3a²·s − 6a²·h = 0
     lens in air        f = R/(n − 1)   (plano-convex, paraxial; for the line: a cylindrical lens with a focal line)
   Limits: h → 0 gives s → 1.5·h (line) or 2·h (cylinder), θ → 0, R → ∞; a semicircle (s = a, θ = 90°) needs
   h = π·w/8, a hemisphere needs h = w/3.

   SOURCES (each one opened and read for this page, December 2026):
   [H] MicroChemicals GmbH, application note "Hardbake, reflow and DUV hardening" (PDF, pp. 1–4). Softening: AZ 1500,
       AZ 4500 and AZ 9260 "from approximately 100 - 110°C on", AZ ECI 3000 "only from 110 - 120°C", AZ 701 MiR and
       AZ 5214 E "beginning at 130 - 135°C"; cross-linked negative resists (AZ nLOF 2000, AZ 15 nXT) "do not thermally
       reflow at all" (p. 3). The upper edges round "while the contact points of the resist/substrate largely remain"
       (p. 1). Positive resists: "a significant fraction of the photoinitiator decomposes within a few minutes from
       about 120°C" (p. 1); embrittlement "from about 120 - 130°C" (p. 2); "increasingly strong thermal cross-linking
       of the resin … from about 130° - 140°C" (p. 2); "conventional strippers like the AZ 100 remover or organic
       solvents reach their limits from hardbake temperatures of approx. 150 - 160°C", for cross-linked negative
       resists "already at 130 - 140°C" (p. 2). Residual solvent and first cross-linking slow the reflow down and
       "freeze" the shape; flat structures can end "donut-shaped" (p. 4). DUV hardening: a cross-linked crust a few
       10 nm thick (p. 4).
   [R] MicroChemicals GmbH, application note "Photoresist removal" (PDF, pp. 1–2). "Positive resists begin to
       thermally cross-link from about 140°C"; acetone not recommended; NMP can be heated to 80 °C; DMSO at 60–80 °C;
       2–3 % KOH or NaOH at room temperature; AZ 100 Remover at 60–80 °C; TechniStrip P1316 at around 75 °C dissolves
       strongly cross-linked resists (novolak-based, "including all AZ positive resists"); TechniStrip NI555 for
       novolak-based negative resists (AZ nLOF 2000, AZ 15 nXT) and very thick positive resists; O₂ plasma when wet
       removers fail. No upper hard-bake temperature is given for these strippers or for the plasma.
   [S] MicroChemicals GmbH, application note "Solvents and solubilities" (PDF, Table 5, p. 4): boiling point, vapour
       pressure at 20 °C and flash point of acetone, NMP and DMSO.
   [D] MicroChemicals GmbH, application note "Dry etching with photoresist masks" (PDF, pp. 2–3): softening of
       AZ 1500, 4500, 9200 "approx. 100 - 110 °C"; surface cross-linking by heat and deep-UV light of the plasma; a bake
       "at approx. 80 - 100°C (always below the resist softening point!)" against water in the film.
   [I] MicroChemicals GmbH, application note "Ion implantation with photoresist masks" (PDF, pp. 2–3): strong
       cross-linking where the ions stop; a film thick enough to stop them about 1 µm above the substrate leaves
       soluble resist underneath.
   [T] Merck KGaA, technical data sheet "AZ 1500 Series – Positive Tone Photoresist", Rev. 03/21
       (PDF at microchemicals.com, pp. 2, 6, 7). Hard bake "in the 100°C to 110°C range to ensure minimal thermal
       distortion of the pattern"; patterns processed "above 140°C" may cross-link and become more difficult to
       remove. Optical constants of the unexposed film: Cauchy A = 1.5996, B = 0.013498 µm², C = 1.90·10⁻⁴ µm⁴,
       n = 1.63447 at 633 nm.
   [N] Ph. Nussbaum, R. Völkel, H. P. Herzig, M. Eisner, S. Haselbeck, "Design, fabrication and testing of microlens
       arrays for sensors and microsystems", Pure Appl. Opt. 6 (1997) 617–636 (author's copy, University of Neuchâtel
       repository, read in full up to section 3.3). Eq. (2) R = (h_L² + r²)/(2h_L) for a sphere, eq. (3) f = R/(n − 1),
       eq. (10) V_L = (π/6)·h_L·(3r² + h_L²), eq. (11) h_C ≤ h_L/2 + h_L³/(6r²) and "usually, the lens is 1.3–1.7 times
       higher than the resist cylinder", eq. (12) sin α = r/R; resist cylinders "melted at a temperature of
       150–200 °C"; "a minimum contact angle of the order of 10°" on a resist base layer, below which "the lens profile
       is deformed in the middle"; lenses with h_L/Ø > 1/2 have been made.
   The Cauchy formula n = N₁ + N₂/λ² + N₃/λ⁴ (λ in µm, valid in the visible range only) is quoted from the
   MicroChemicals note "Optical parameters of photoresists" (p. 1).

   ASSUMPTIONS
   - End state of the reflow: the footprint keeps its width (pinned edge, after [H] p. 1), the resist keeps its
     volume, and the free surface is a circular arc. Real resist loses solvent and cross-links while it flows: [N]
     finds lenses 1.3–1.7 times as high as the cylinder, where volume conservation gives 1.5 to 2 times.
   - Whether the profile flows is decided by the temperature alone: it flows when the bake temperature lies above
     the upper end of the softening range of the resist family in [H]; in and below the range it is drawn as
     developed. For AZ 1500 this agrees with [T] (100–110 °C "minimal thermal distortion"). The sources give ranges
     "from approximately …", no sharp thresholds, and no bake times: the bake time is not a parameter.
   - FREE PARAMETER φ, the degree of reflow (0 = as developed, 1 = fully rounded). The sources give no kinetics. The
     intermediate profile is an interpolation between the two end shapes in polar coordinates around the centre of
     the footprint, ρ(β)² (line) or ρ(β)³ (cylinder) mixed linearly, which keeps the area or the volume exact. It
     is not a flow simulation: a real profile rounds its corners first.
   - Removal after the bake follows the hard-bake temperature only, in three levels taken from the lower ends of
     the ranges in [H] and [R]: not cross-linked; cross-linking begun (positive resists from 130 °C); conventional
     strippers and solvents at their limit (positive from 150 °C, negative from 130 °C). 150 °C is also the limit
     used in the cleanroom run.
   - Refractive index for the focal length: the data-sheet value of unexposed AZ 1500 at 633 nm [T]. A baked or
     bleached film and other resists differ.
   - Contact angles above 90° (more resist than a semicircle or hemisphere over the footprint) are calculated with
     the same geometry; whether the edge then stays in place depends on wetting, which is not modelled. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MFW_HB = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const DEG = 180 / Math.PI;

  /* Resist families and the temperature range in which they start to soften, °C [H] p. 3 ([D] p. 2 for AZ 9200).
     soften: null = does not reflow. positive: DNQ/novolak resist (photoinitiator, thermal cross-linking). */
  const RESISTS = {
    az1500: { name: 'AZ 1500 / 4500 / 9260', short: 'AZ 1500', soften: [100, 110], positive: true },
    eci: { name: 'AZ ECI 3000', short: 'AZ ECI 3000', soften: [110, 120], positive: true },
    mir: { name: 'AZ 701 MiR / AZ 5214 E', short: 'AZ 701 MiR', soften: [130, 135], positive: true },
    neg: { name: 'cross-linked negative resist (AZ nLOF 2000, AZ 15 nXT)', short: 'negative resist', soften: null, positive: false },
  };
  const T_PAC = 120;                 // °C: photoinitiator of positive resists decomposes within minutes "from about 120°C" [H] p. 1
  const T_BRITTLE = [120, 130];      // °C: the film starts to embrittle "from about 120 - 130°C" [H] p. 2
  const T_XLINK = [130, 140];        // °C: thermal cross-linking of positive resists "from about 130° - 140°C" [H] p. 2; "about 140°C" [R] p. 1, [T] p. 7
  const T_STRIP = [150, 160];        // °C: conventional strippers and solvents "reach their limits" for positive resists [H] p. 2
  const T_STRIP_NEG = [130, 140];    // °C: the same for cross-linked negative resists [H] p. 2
  const T_HARDBAKE = [100, 110];     // °C: recommended hard bake of the AZ 1500 series [T] p. 6
  const T_WATER = [80, 100];         // °C: bake after development against water in the film, below the softening point [D] p. 3
  const T_LENS = [150, 200];         // °C: melting temperature of the resist cylinders in [N] section 3.1
  const THETA_MIN = 10;              // degrees: smallest contact angle of a melted lens on a resist base layer [N] section 3.2
  const GAMMA = [1.3, 1.7];          // lens height / cylinder height found in practice [N] eq. (11)
  const REMOVER_T = { nmp: 80, dmso: [60, 80], az100: [60, 80], p1316: 75 };   // °C, working temperatures [R] pp. 1–2
  /* [S] Table 5: boiling point (°C), vapour pressure at 20 °C (hPa), flash point (°C) */
  const SOLVENTS = {
    acetone: { name: 'Acetone', bp: 56, pv: 246, flash: -18 },
    nmp: { name: 'NMP', bp: 203, pv: 0.32, flash: 86 },
    dmso: { name: 'DMSO', bp: 189, pv: 0.06, flash: 88 },
  };
  const CAUCHY = { A: 1.5996, B: 0.013498, C: 1.90e-4 };                    // AZ 1500, unexposed film [T] p. 2 (B in µm², C in µm⁴)
  /** Refractive index of unexposed AZ 1500 at the wavelength lam (µm); Cauchy fit, visible range only. */
  const index = lam => CAUCHY.A + CAUCHY.B / (lam * lam) + CAUCHY.C / lam ** 4;
  const N_633 = index(0.633);                                                // 1.6345; the data sheet prints 1.63447

  /** Contact angle (rad) of the circular segment with chord w and the area w·h. */
  function segmentAngle(w, h) {
    const g = th => (th - Math.sin(th) * Math.cos(th)) / (4 * Math.sin(th) ** 2) - h / w;
    let lo = 1e-6, hi = Math.PI - 1e-9;
    for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (g(m) > 0) hi = m; else lo = m; }
    return (lo + hi) / 2;
  }
  /** Apex height of the spherical cap over a base of radius a with the volume π·a²·h (Cardano; one real root). */
  function capHeight(a, h) {
    const p = a * a, q = 3 * a * a * h, d = Math.sqrt(q * q + p * p * p);
    return Math.cbrt(q + d) + Math.cbrt(q - d);
  }
  /** Fully reflowed shape. shape: 'line' | 'disc'; w width or diameter, h height of the developed structure (µm). */
  function reflow(shape, w, h) {
    const a = w / 2;
    let s, th;
    if (shape === 'disc') { s = capHeight(a, h); th = 2 * Math.atan(s / a); }
    else { th = segmentAngle(w, h); s = a * Math.tan(th / 2); }
    const R = (s * s + a * a) / (2 * s);
    return { a, s, theta: th * DEG, R, ratio: s / h, f: R / (N_633 - 1), fNumber: R / (N_633 - 1) / w };
  }
  /** Area of a circular segment (chord 2a, apex height s) and volume of a spherical cap (base radius a, height s). */
  const segmentArea = (a, s) => { const R = (s * s + a * a) / (2 * s), th = 2 * Math.atan(s / a); return R * R * (th - Math.sin(th) * Math.cos(th)); };
  const capVolume = (a, s) => Math.PI / 6 * s * (3 * a * a + s * s);
  /** Height of the developed structure that melts into a shape of apex height s (inverse of reflow). */
  const heightFor = (shape, w, s) => (shape === 'disc' ? capVolume(w / 2, s) / (Math.PI * w * w / 4) : segmentArea(w / 2, s) / w);
  /** Apex height that gives the radius of curvature R over a base of width w (the flatter of the two solutions). */
  const sagFor = (w, R) => R - Math.sqrt(R * R - w * w / 4);

  /** Outline of the cross-section at the degree of reflow phi, from the right edge over the top to the left edge:
      [[x, y], …] in µm, x measured from the centre of the footprint. See ASSUMPTIONS for the interpolation. */
  function profile(shape, w, h, phi, n = 180) {
    const a = w / 2, e = shape === 'disc' ? 3 : 2, r = reflow(shape, w, h), c = r.s - r.R, f = Math.min(1, Math.max(0, phi));
    const bc = Math.atan2(h, a), betas = [];
    for (let i = 0; i <= n; i++) betas.push(Math.PI * i / n);
    betas.push(bc, Math.PI - bc);                                             // the corners of the rectangle
    betas.sort((x, y) => x - y);
    return betas.map(b => {
      const cb = Math.cos(b), sb = Math.sin(b);
      const rr = Math.min(a / Math.max(Math.abs(cb), 1e-12), h / Math.max(sb, 1e-12));
      const rc = c * sb + Math.sqrt(Math.max(0, r.R * r.R - c * c * cb * cb));
      const rho = ((1 - f) * rr ** e + f * rc ** e) ** (1 / e);
      return [rho * cb, rho * sb];
    });
  }
  /** Area under an outline from profile() (shoelace), and volume of the body of revolution around x = 0. */
  function outlineArea(pts) { let s = 0; for (let i = 0; i < pts.length - 1; i++) s += pts[i][0] * pts[i + 1][1] - pts[i + 1][0] * pts[i][1]; return s / 2; }
  function outlineVolume(pts) {
    let v = 0;                                                               // right half only: Σ of cone frusta between the origin rays
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      if (x1 < -1e-12 || x2 < -1e-12) break;
      v += Math.PI / 3 * (x1 * y2 - x2 * y1) * (x1 + x2);                     // Pappus: triangle (0, P1, P2), centroid at (x1 + x2)/3
    }
    return v;
  }

  /** Does a developed structure of this resist flow at the bake temperature T (°C)? See ASSUMPTIONS. */
  const flows = (resist, T) => { const s = RESISTS[resist].soften; return !!s && T > s[1]; };
  /** 'none' (does not reflow) | 'below' | 'in' | 'above' the softening range. */
  const softState = (resist, T) => { const s = RESISTS[resist].soften; return !s ? 'none' : T < s[0] ? 'below' : T <= s[1] ? 'in' : 'above'; };
  /** Removal after a hard bake at T: 0 = not cross-linked by the bake, 1 = thermal cross-linking has begun,
      2 = conventional strippers and solvents at their limit. */
  function removal(resist, T) {
    const pos = RESISTS[resist].positive, lim = pos ? T_STRIP : T_STRIP_NEG;
    return T >= lim[0] ? 2 : pos && T >= T_XLINK[0] ? 1 : 0;
  }

  /** State of the page. o: { resist, T (°C), shape, w, h (µm), phi (0…1) }. */
  function state(o) {
    const g = reflow(o.shape, o.w, o.h), fl = flows(o.resist, o.T), phi = fl ? Math.min(1, Math.max(0, o.phi)) : 0;
    const e = o.shape === 'disc' ? 3 : 2, RS = RESISTS[o.resist];
    return { ...g, RS, flows: fl, soft: softState(o.resist, o.T), phiEff: phi, done: fl && phi >= 1,
      apex: ((1 - phi) * o.h ** e + phi * g.s ** e) ** (1 / e),                // apex height of the interpolated profile
      level: removal(o.resist, o.T), stripLimit: RS.positive ? T_STRIP : T_STRIP_NEG,
      pac: RS.positive && o.T >= T_PAC, brittle: o.T >= T_BRITTLE[0], xlink: RS.positive && o.T >= T_XLINK[0],
      flat: g.theta < THETA_MIN, over: g.theta > 90 + 1e-9, n: N_633 };
  }

  return { RESISTS, T_PAC, T_BRITTLE, T_XLINK, T_STRIP, T_STRIP_NEG, T_HARDBAKE, T_WATER, T_LENS, THETA_MIN, GAMMA, REMOVER_T, SOLVENTS,
    CAUCHY, N_633, index, segmentAngle, capHeight, reflow, segmentArea, capVolume, heightFor, sagFor, profile, outlineArea, outlineVolume,
    flows, softState, removal, state };
}));
