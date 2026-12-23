/* Physics model – wetting of a prepared substrate by a water drop (Young's equation, spherical-cap drop, work of
   adhesion of water) and the under-etching of a resist line whose interface to the film etches faster than the film.
   Usable in the browser and in Node tests.
   Units: contact angle in degrees, drop volume in µL (1 µL = 1 mm³), lengths of the drop in mm, surface tension in
   mN/m (= mJ/m²); etch geometry in nm.

   Drop: below the capillary length ℓ_c = √(γ/(ρ·g)) gravity does not change the shape and the drop is a spherical cap
   [B, p. 743]. For the contact angle θ and the volume V
     radius of the sphere     R_s = [3V / (π·(2 − 3·cos θ + cos³θ))]^(1/3)
     base radius              a   = R_s·sin θ
     height                   h   = R_s·(1 − cos θ) = a·tan(θ/2)
     volume from a and h      V   = π·h·(3a² + h²)/6
   Wetting: Young's equation γ_SV = γ_SL + γ·cos θ [B, eq. 1]; work of adhesion W = γ_SV + γ − γ_SL [K, eq. 3], with
   Young's equation W = γ·(1 + cos θ) [K, eq. 4]; spreading coefficient S = γ·(cos θ − 1) [B, eq. 2].

   Under-etching: an isotropic etch advances d in every direction, so the wall under a mask edge is a quarter circle
   of radius d (the wet-etching lesson). Here the etch also runs along the resist/film interface, k times faster than
   through the film. The front is then the envelope of circles of radius d − s/k around every interface point s ≤ k·d:
   a straight wall from the tip (k·d, 0) that touches the circle of radius d around the mask edge. With the depth y
   below the interface:
     undercut at depth y      u(y) = k·d − y·√(k² − 1)      for y ≤ d·√(1 − 1/k²)
                              u(y) = √(d² − y²)              below that (the quarter circle)
     undercut at the interface  k·d;   contact width left of a line of width W:  W − 2·k·d

   SOURCES (each one opened and read for this page, December 2026):
   [V] N. B. Vargaftik, B. N. Volkov, L. D. Voljak, "International tables of the surface tension of water",
       J. Phys. Chem. Ref. Data 12 (1983) 817–820, read as page images from https://srd.nist.gov/JPCRD/jpcrd231.pdf.
       Table 1 (p. 819): σ = 72.75 mN/m at 20 °C, 71.99 at 25 °C, 71.20 at 30 °C, each ± 0.36. Eq. (1) (p. 820):
       σ = B·τ^µ·(1 + b·τ), τ = (T_c − T)/T_c, B = 235.8 mN/m, b = −0.625, µ = 1.256, T_c = 647.15 K.
   [N] NIST Chemistry WebBook, "Isobaric properties for water" (IAPWS-95 formulation of Wagner & Pruß 2002),
       https://webbook.nist.gov/chemistry/fluid/ : density 998.21 kg/m³ at 20 °C and 0.101325 MPa.
   [G] NIST, CODATA values of the constants, https://physics.nist.gov/cgi-bin/cuu/Value?gn : standard acceleration
       of gravity 9.80665 m/s² (exact).
   [B] D. Bonn, J. Eggers, J. Indekeu, J. Meunier, E. Rolley, "Wetting and spreading", Rev. Mod. Phys. 81 (2009)
       739–805 (author's copy, https://people.maths.bris.ac.uk/~majge/rmp.pdf). Eq. (1), p. 741: Young's equation.
       Eq. (2): spreading coefficient. P. 743: capillary length, spherical cap, thin-drop relation θ = 4V/(π·R³)
       (eq. 9). P. 747: Cassie relation (eq. 13, the cosine of the angle is linear in the share of one of two surface
       species) and contact-angle hysteresis (a few degrees on careful surfaces, often several tens of degrees).
   [K] W. D. Kaplan, D. Chatain, P. Wynblatt, W. C. Carter, "A review of wetting versus adsorption, complexions, and
       related phenomena: the rosetta stone of wetting", J. Mater. Sci. 48 (2013) 5681–5717 (open access). Eq. (3):
       work of adhesion; eq. (4): Young–Dupré equation.
   [M] MicroChemicals GmbH, application note "Substrate preparation: cleaning and adhesion promotion":
       water contact angle < 90° = hydrophilic, > 90° = hydrophobic; resist adhesion called optimal when the water
       angles on the bare substrate and on the resist film are equal and between 45° and 60°. Further notes
       "Rehydration of photoresists", "Wet chemical etching – basics", "Solvents and solubilities" and
       "Photolithography trouble shooter" for statements and
       trends (see the page). No number of the model comes from them except the 45–60° window.
   [U] J. Daggett, S. Villareal, R. Robbins, J. Goodnight, "HMDS process", technical report of the University of
       Texas at Dallas cleanroom (2003), https://cores.research.utdallas.edu/?p=21312 (tables read as images).
       5 µL drops of de-ionised water on 200 mm virgin silicon wafers, goniometer accuracy ± 2°: bare wafer 38.9°
       (centre); after vapour priming at 150 °C for 300 s: 76.2, 78.1, 75.0, 80.0, 76.7° at five places, mean 77.2°.
       "Best microlithography results are obtained with contact angles between 65° and 80°." Table 1 of the report
       is a designed experiment in that oven: 61, 64, 68, 72° after 20, 60, 100, 140 s of priming at 90 °C; 63, 66,
       69, 73° at 120 °C; 77° after 300 s at 150 °C (the prime time has the largest effect; the regression equation
       is not printed). Longevity plot: the vapour-primed wafer stays at 72–77° over ten days ("at least two
       weeks" in the text); a wafer primed by spinning on HMDS starts at 69–74° and is at about 61° after three days."
   [D] DTU Nanolab LabAdviser, "Specific Process Knowledge/Lithography/Pretreatment" (page version of 22 April 2025),
       https://labadviser.nanolab.dtu.dk/ : after HMDS vapour priming in an oven at 150 °C, Si with native oxide
       77.8°, 110 nm SiO₂ 81.7°, borosilicate glass 97.6°.
   [E] EPFL Center of MicroNanoTechnology, "HMDS application", https://www.epfl.ch/research/facilities/cmi/process/
       hmds-application/ : 65–75° expected after HMDS, more than 80° measured with a freshly filled bubbler.

   ASSUMPTIONS
   - The drop is a spherical cap: no gravity (valid for a base radius well below ℓ_c = 2.73 mm; the state flags
     a > ℓ_c), one contact angle all around, no evaporation. A real surface has an advancing and a receding angle [B];
     the slider is the angle a goniometer would read on a drop that has just been put down.
   - THE CONTACT ANGLE IS THE INPUT. Only [U] gives the angle against process settings (nine runs of one priming
     oven, priming temperature and time); nothing opened for this page gives it against the dehydration bake, the
     waiting time or the humidity. The nine runs belong to that oven and were not turned into a model; the
     measured angles of [U], [D] and [E] are marked on the plot instead.
   - Surface tension and density of pure water at 20 °C; a developer or an etchant has other values.
   - The work of adhesion is that of WATER on the bare substrate. The adhesion of the dried resist film is not
     calculated: it cannot be measured with a drop [M], and no source gives it as a number.
   - Schematic of the surface: the share of silylated sites drawn is f = (cos θ_a − cos θ)/(cos θ_a − cos θ_b) with
     θ_a = 10° and θ_b = 110°, the ends of the slider. The form follows the Cassie relation [B, eq. 13]; the two end
     angles are NOT measured coverages, so the drawing is labelled schematic.
   - FREE PARAMETER k: the etch advances along the resist/film interface k times faster than through the film
     (k = 1: ideal adhesion, the isotropic quarter circle). [M] states only that an undercut much larger than the
     etched depth points to poor adhesion; no source relates k to a contact angle, so k has its own slider.
   - Film 500 nm and resist 1.5 µm thick in the drawing (illustrative values, drawn to scale); the substrate is not
     etched; no etch rate and no time enter: the etched depth d is the input. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MFW_ADH = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const RAD = Math.PI / 180;

  // ---------------------------------------------------------------- water
  const SIGMA_TABLE = [{ T: 20, s: 72.75 }, { T: 25, s: 71.99 }, { T: 30, s: 71.20 }];   // mN/m, [V] Table 1
  const SIGMA_UNC = 0.36;                                  // mN/m, uncertainty of each of these table values [V]
  const SIGMA_EQ = { B: 235.8, b: -0.625, mu: 1.256, Tc: 647.15 };                       // [V] eq. (1)
  /** Surface tension of water (mN/m) at T (°C), interpolating equation of [V]. */
  const sigmaWater = T => { const tau = (SIGMA_EQ.Tc - (T + 273.15)) / SIGMA_EQ.Tc; return SIGMA_EQ.B * tau ** SIGMA_EQ.mu * (1 + SIGMA_EQ.b * tau); };
  const GAMMA = 72.75;                                     // mN/m, water at 20 °C: the table value of [V]
  const RHO = 998.21;                                      // kg/m³, water at 20 °C and 1 atm [N]
  const G = 9.80665;                                       // m/s², standard acceleration of gravity [G]
  /** Capillary length (mm) for a surface tension gamma (mN/m) and a density rho (kg/m³) [B, p. 743]. */
  const capLength = (gamma = GAMMA, rho = RHO) => 1000 * Math.sqrt(gamma * 1e-3 / (rho * G));
  const LC = capLength();                                  // 2.726 mm

  // ---------------------------------------------------------------- drop: spherical cap
  /** Spherical cap of volume V (µL = mm³) with contact angle theta (°): sphere radius Rs, base radius a, height h (mm). */
  function cap(V, theta) {
    const c = Math.cos(theta * RAD), Rs = Math.cbrt(3 * V / (Math.PI * (2 - 3 * c + c ** 3)));
    return { Rs, a: Rs * Math.sin(theta * RAD), h: Rs * (1 - c) };
  }
  /** Volume (µL) of a cap with base radius a and height h (mm). */
  const capVolume = (a, h) => Math.PI * h * (3 * a * a + h * h) / 6;
  /** Contact angle (°) of a cap from its base radius and height: tan(θ/2) = h/a. */
  const angleFromShape = (a, h) => 2 * Math.atan2(h, a) / RAD;
  /** Contact angle (°) of a drop of volume V (µL) seen from above with base radius a (mm): bisection on cap(). */
  function angleFromBase(V, a) {
    let lo = 0.01, hi = 179.99;
    for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (cap(V, m).a > a) lo = m; else hi = m; }   // a falls as θ rises (θ < ~180°)
    return (lo + hi) / 2;
  }
  /** Thin-drop limit [B, eq. 9]: contact angle (°) ≈ 4V/(π·a³). */
  const thinAngle = (V, a) => 4 * V / (Math.PI * a ** 3) / RAD;

  // ---------------------------------------------------------------- Young's equation, work of adhesion
  /** Contact angle (°) from the three tensions (same unit); null when Young's equation has no solution. */
  function youngAngle(gSV, gSL, gamma = GAMMA) {
    const c = (gSV - gSL) / gamma;
    return c >= 1 ? 0 : c <= -1 ? 180 : Math.acos(c) / RAD;   // c ≥ 1: complete wetting; c ≤ −1: complete drying
  }
  /** γ_SV − γ_SL = γ·cos θ (mN/m). */
  const wettingTension = (theta, gamma = GAMMA) => gamma * Math.cos(theta * RAD);
  /** Work of adhesion of the liquid on the solid, W = γ·(1 + cos θ) (mJ/m²) [K, eq. 4]. */
  const workAdhesion = (theta, gamma = GAMMA) => gamma * (1 + Math.cos(theta * RAD));
  /** Spreading coefficient S = γ·(cos θ − 1) (mJ/m²), zero for complete wetting [B, eq. 2]. */
  const spreading = (theta, gamma = GAMMA) => gamma * (Math.cos(theta * RAD) - 1);

  // ---------------------------------------------------------------- measured angles and stated windows
  const MEASURED = [
    { id: 'bare', theta: 38.9, src: 'U', surface: 'bare Si wafer', primed: false },
    { id: 'hmdsU', theta: 77.2, src: 'U', surface: 'Si wafer, HMDS vapour, 150 °C, 300 s', primed: true },
    { id: 'hmdsSi', theta: 77.8, src: 'D', surface: 'Si with native oxide, HMDS vapour, 150 °C', primed: true },
    { id: 'hmdsOx', theta: 81.7, src: 'D', surface: '110 nm SiO₂, HMDS vapour, 150 °C', primed: true },
  ];
  const UTD_PRIMED = [76.2, 78.1, 75.0, 80.0, 76.7];       // °, the five places on the primed wafer [U]
  const GLASS_PRIMED = 97.6;                               // °, borosilicate glass after HMDS [D]
  const WINDOW_M = [45, 60];                               // °, [M]: optimum, equal on substrate and resist film
  const WINDOW_U = [65, 80];                               // °, [U]: "best microlithography results"
  const WINDOW_E = [65, 75];                               // °, [E]: expected after HMDS
  const HYDROPHOBIC = 90;                                  // °, [M]: hydrophilic below, hydrophobic above
  const wetClass = theta => (theta < HYDROPHOBIC ? 'hydrophilic' : theta > HYDROPHOBIC ? 'hydrophobic' : 'at the limit');

  // ---------------------------------------------------------------- schematic of the surface
  const TH_A = 10, TH_B = 110;                             // °, ends of the slider (not measured coverages, see ASSUMPTIONS)
  /** Share of sites drawn silylated for the angle theta (°), 0…1: linear in cos θ (form of the Cassie relation). */
  const drawnShare = theta => Math.min(1, Math.max(0, (Math.cos(TH_A * RAD) - Math.cos(theta * RAD)) / (Math.cos(TH_A * RAD) - Math.cos(TH_B * RAD))));

  // ---------------------------------------------------------------- under-etching along the interface
  const HF = 500, HR = 1500;                               // nm, film and resist thickness in the drawing (illustrative)
  /** Undercut (nm) at depth y below the interface after an etched depth d, interface factor k ≥ 1. */
  function undercut(y, d, k) {
    if (y < 0 || y > d) return 0;
    const yT = d * Math.sqrt(Math.max(0, 1 - 1 / (k * k)));
    return y <= yT ? k * d - y * Math.sqrt(k * k - 1) : Math.sqrt(Math.max(0, d * d - y * y));
  }
  /** The same by brute force: the envelope of circles of radius d − s/k around the interface points s (for tests). */
  function undercutEnvelope(y, d, k, n = 20000) {
    let best = 0;
    for (let i = 0; i <= n; i++) { const s = k * d * i / n, r = d - s / k; if (r >= y) best = Math.max(best, s + Math.sqrt(r * r - y * y)); }
    return best;
  }
  /** State of the etch. o: { k, d (nm), W (nm), h (nm, default HF) }. */
  function etch(o) {
    const h = o.h === undefined ? HF : o.h, u = o.k * o.d, contact = o.W - 2 * u;
    const clear = o.d >= h - 1e-9;
    return { h, u, contact, lifted: o.d > 0 && contact <= 0, clear, over: o.d / h - 1,
      iso: o.d, ratio: o.k,                                // undercut of an ideal isotropic etch; undercut ÷ etched depth
      foot: clear ? o.W - 2 * undercut(h, o.d, o.k) : null,   // width of the film line on the substrate
      dLift: o.W / (2 * o.k),                              // etched depth at which the contact is lost
      und: y => undercut(y, o.d, o.k) };
  }

  /** Everything the page shows. o: { theta (°), V (µL), k, d (nm), W (nm) }. */
  function state(o) {
    const c = cap(o.V, o.theta);
    return { ...c, gamma: GAMMA, lc: LC, bond: (c.a / LC) ** 2, flat: c.a > LC, cls: wetClass(o.theta),
      cos: Math.cos(o.theta * RAD), tension: wettingTension(o.theta), Wad: workAdhesion(o.theta), S: spreading(o.theta),
      share: drawnShare(o.theta), inM: o.theta >= WINDOW_M[0] && o.theta <= WINDOW_M[1], inU: o.theta >= WINDOW_U[0] && o.theta <= WINDOW_U[1],
      e: etch(o) };
  }

  return { RAD, SIGMA_TABLE, SIGMA_UNC, SIGMA_EQ, sigmaWater, GAMMA, RHO, G, capLength, LC, cap, capVolume, angleFromShape, angleFromBase,
    thinAngle, youngAngle, wettingTension, workAdhesion, spreading, MEASURED, UTD_PRIMED, GLASS_PRIMED, WINDOW_M, WINDOW_U, WINDOW_E,
    HYDROPHOBIC, wetClass, TH_A, TH_B, drawnShare, HF, HR, undercut, undercutEnvelope, etch, state };
}));
