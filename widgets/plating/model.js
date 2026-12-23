/* Physics model – electroplating of a metal through a resist mould on a seed layer: Faraday's law, current
   efficiency, filling of the mould and overgrowth over the resist.
   Usable in the browser and in Node tests. Units: µm, minutes, mA/cm², g/mol, g/cm³.

   Faraday's law: the charge z·F deposits one mole of a metal whose ion carries z elementary charges. With the
   molar mass M and the density ρ, a current density j flowing for the time t deposits the thickness
     h = η · M/(z·F·ρ) · j·t
   where the current efficiency η is the share of the current that deposits metal (the rest forms hydrogen).
   In the units used here:  h [µm] = 600 · K · j [mA/cm²] · t [min] · η,  K = M/(z·F·ρ) in cm³/C.

   Mould of resist thickness h_r with an opening of width w (a line, seen in cross-section). The nominal thickness
   H = R·t (R = deposition rate) is what the same charge gives on an open surface.
     H ≤ h_r:  the metal fills the opening to the height H.
     H > h_r:  the metal has left the mould. With the same growth rate on every part of the free metal surface the
               cap is the opening's top moved outwards by r: a flat top of width w and a quarter circle of radius r
               over each resist edge. The charge through the opening is unchanged, so the area is conserved:
                 w·r + (π/2)·r² = w·(H − h_r)   →   r = [−w + √(w² + 2π·w·(H − h_r))]/π
               height of the metal h_r + r, width of the cap w + 2r.

   SOURCES (each one opened and read for this page, December 2026):
   [N]  NIST, CODATA 2022 recommended values, https://physics.nist.gov/cgi-bin/cuu/Value?f :
        Faraday constant F = 96 485.332 12… C/mol (exact).
   [A]  IUPAC Commission on Isotopic Abundances and Atomic Weights, "Standard Atomic Weights" (table of 2024),
        https://www.ciaaw.org/atomic-weights.htm : Ni 58.6934(4), Cu 63.546(3), Au 196.966 570(4).
   [D]  NIST, X-ray mass attenuation coefficients, Table 1 "Material constants assumed in the present evaluations
        for elemental media", https://physics.nist.gov/PhysRefData/XrayMassCoef/tab1.html :
        density Ni 8.902, Cu 8.960, Au 19.32 g/cm³.
   [Cu] NB Technologies GmbH, technical data sheet "NB Semiplate Cu 100", Rev 1.4 (4 May 2016), from
        microchemicals.com: acid copper sulphate bath; cathode current density optimum 20, range 10–40 mA/cm²;
        temperature optimum 24 °C (21–27 °C). The sheet gives no deposition rate and no current efficiency.
   [Ni] NB Technologies GmbH, technical data sheet "NB Semiplate Ni 100", Rev 1.5 (12 May 2016): nickel sulphamate
        bath; cathodic current density optimum 1 A/dm², range 0.1–8.0 A/dm²; temperature optimum 52 °C; table
        "Rate of deposition" (p. 4): rows 1.1, 2.2, 3.2, 4.3, 5.4, 10.8 A/dm², columns 2.5 … 50 µm, entries
        12, 6, 4, 3, 2.4, 1.2 for 2.5 µm. The table prints no unit for its entries; they are read as minutes here
        (no other unit gives a rate below the Faraday limit and near it).
   [Au] NB Technologies GmbH, technical data sheet "NB Semiplate Au 100", Rev 2.2 (27 April 2023): sulphite bath;
        cathode current density optimum 1.5, range 1–6 mA/cm²; temperature optimum 30 °C; pH optimum 9.35;
        "Deposit weight for 2.5 microns 31.6 mg/in² (4.9 mg/cm²) (100 micro inches)"; replenishment of 7.5 g of
        gold after 60 A·min; "At pH over 10, photo resist stability may be affected".
   [M]  MicroChemicals GmbH, application notes "Electro-plating: basics" and "Electro-plating of certain metals"
        (with "Photoresist processing in the micro-electroplating"): electro-chemical equivalent M/(z·F), 0.3 g/Ah
        for Al³⁺ to 7.3 g/Ah for Au⁺; yield below 100 % from hydrogen formation; standard potentials (its Table 7) Cu²⁺ +0.345 V,
        Ni²⁺ −0.24 V, Au⁺ +1.7 V – tabulated values differ slightly between compilations; used for the sign only; ions in the three baths (Cu²⁺, Ni²⁺, Au⁺); seed layer and adhesion film; resist
        stability; current density that varies over the electrode with its shape. Statements and trends only.
   [P]  T.-J. Cheng et al. (IBM), US patent 6,896,784 B2 (2005), Table 3, column "No Mesh": average copper thickness
        on a patterned substrate plated with a thief ring and no mesh: dense area (centre) 5.06 µm, dense area (edge)
        6.17 µm, isolated area 6.63 µm. The patent gives no pattern densities for this substrate (its first example,
        Table 1, has 35–41 % of the area plated in the dense and 8 % in the isolated area).

   ASSUMPTIONS
   - The deposit has the density of the bulk metal. For gold the data sheet supports it (4.9 mg/cm² for 100 µin
     = 2.54 µm is 19.3 g/cm³); for copper and nickel it is assumed.
   - The current efficiency η is one number set by the user, independent of current density, temperature and bath
     age. Sourced figures: the nickel rate table [Ni] corresponds to 92–95 % of the Faraday value; the gold
     replenishment rule [Au] to 102 % (all of the current counted as gold); [Cu] gives none.
   - The current density is the same over the metal surface in one opening, and the mass transport of ions to the
     surface never limits the rate. No burning or rough deposits at high current density.
   - SHAPE OF THE OVERGROWTH (not sourced): equal growth on every part of the free metal surface, with the charge
     through the opening unchanged. Real caps depend on the bath's additives and on the field at the resist edge.
   - FREE PARAMETER c: an isolated feature receives the current density j·(1 + c), the dense area j. The direction
     (isolated and edge areas plate thicker) and the size of one example (+31 % and +22 %) are from [P]; no value
     for a particular tool or pattern is implied.
   - Resist: vertical sidewalls, no swelling, no attack by the bath, no metal creeping under it.
   - Seed layer: drawn 0.2 µm thick (an illustrative value). Its sheet resistance, which lowers the current far
     from the wafer's contact ring, is not modelled. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MFW_PLATE = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const F = 96485.33212;                                   // C/mol, Faraday constant, exact (CODATA 2022) [N]
  const SEED = 0.2;                                        // µm, seed layer in the drawing (illustrative)

  /* Metal and bath. M: g/mol [A]; z: charge of the ion in this bath [M]; rho: g/cm³ [D];
     jOpt, jMin, jMax: cathode current density of the data sheet, mA/cm²; T: optimum bath temperature, °C. */
  const METALS = {
    cu: { sym: 'Cu', name: 'copper', mat: 'copper', ion: 'Cu²⁺', M: 63.546, z: 2, rho: 8.960,
      bath: 'acid copper sulphate bath', short: 'sulphate bath', jOpt: 20, jMin: 10, jMax: 40, T: 24 },      // [Cu]
    ni: { sym: 'Ni', name: 'nickel', mat: 'metal', ion: 'Ni²⁺', M: 58.6934, z: 2, rho: 8.902,
      bath: 'nickel sulphamate bath', short: 'sulphamate bath', jOpt: 10, jMin: 1, jMax: 80, T: 52 },        // [Ni]: 1 A/dm², 0.1–8.0 A/dm²
    au: { sym: 'Au', name: 'gold', mat: 'gold', ion: 'Au⁺', M: 196.966570, z: 1, rho: 19.32,
      bath: 'gold sulphite bath', short: 'sulphite bath', jOpt: 1.5, jMin: 1, jMax: 6, T: 30 },              // [Au]
  };
  /* [Ni] rate table, column 2.5 µm: current density in A/dm² and the entry, read as minutes. The other columns are
     the same rates (entry ∝ thickness). */
  const NI_TABLE = { um: 2.5, rows: [[1.1, 12], [2.2, 6], [3.2, 4], [4.3, 3], [5.4, 2.4], [10.8, 1.2]] };
  /* [Au] deposit weight and replenishment rule. */
  const AU_SHEET = { um: 2.54, mgPerCm2: 4.9, gPerRefill: 7.5, AminPerRefill: 60 };
  /* [P] Table 3, column "No Mesh": average copper thickness, µm. */
  const PATTERN = { denseCentre: 5.06, denseEdge: 6.17, isolated: 6.63 };

  /** Volume deposited per charge, cm³/C: K = M/(z·F·ρ). */
  const K = m => METALS[m].M / (METALS[m].z * F * METALS[m].rho);
  /** Electro-chemical equivalent, g/Ah: M/(z·F) × 3600 s/h. */
  const equivalent = m => 3600 * METALS[m].M / (METALS[m].z * F);
  /** Deposition rate, µm/min, at j (mA/cm²) and current efficiency eta (0…1).
      cm³/C × A/cm² = cm/s; × 10⁴ µm/cm × 60 s/min × 10⁻³ A/mA = 600. */
  const rate = (m, j, eta = 1) => 600 * K(m) * j * eta;
  /** Thickness on an open surface, µm, after t minutes. */
  const thickness = (m, j, t, eta = 1) => rate(m, j, eta) * t;
  /** Charge per area, C/cm², of j (mA/cm²) for t minutes. */
  const charge = (j, t) => j * 1e-3 * t * 60;
  /** Current (A) for the current density j (mA/cm²) on a wafer of diameter d (mm) with the open fraction f. */
  const current = (j, d, f) => j * 1e-3 * Math.PI * (d / 20) ** 2 * f;
  /** Mass per area, mg/cm², of a layer h µm thick. */
  const massPerArea = (m, h) => METALS[m].rho * h * 0.1;
  /** Current efficiencies that the nickel rate table corresponds to (one per row). */
  const niTableEta = () => NI_TABLE.rows.map(([asd, min]) => (NI_TABLE.um / min) / rate('ni', 10 * asd));
  /** Gold deposited per charge by the replenishment rule, relative to the Faraday value for Au⁺. */
  const auRefillEta = () => (AU_SHEET.gPerRefill / (AU_SHEET.AminPerRefill * 60)) / (METALS.au.M / F);

  /** Overgrowth radius r (µm) for the nominal thickness H in a mould hr thick with an opening w wide. */
  const capRadius = (H, hr, w) => (H <= hr ? 0 : (-w + Math.sqrt(w * w + 2 * Math.PI * w * (H - hr))) / Math.PI);
  /** Metal in one opening. H: nominal thickness (µm). Returns the height above the seed layer, the overgrowth per
      side, the width of the cap and the cross-section area (µm²). */
  function fill(H, hr, w) {
    const r = capRadius(H, hr, w), over = H > hr + 1e-9;
    return { H, r, over, height: over ? hr + r : H, capW: w + 2 * r, area: over ? w * hr + w * r + Math.PI * r * r / 2 : w * H };
  }
  /** Height of the metal (µm) after t minutes at the rate R (µm/min). */
  const heightAt = (R, t, hr, w) => fill(R * t, hr, w).height;

  /** State. o: { metal, j (mA/cm²), t (min), eta (0…1), hr (µm), w (µm), c (fraction) }. */
  function state(o) {
    const S = METALS[o.metal];
    const site = jl => { const R = rate(o.metal, jl, o.eta); return { j: jl, R, tFill: o.hr / R, ...fill(R * o.t, o.hr, o.w) }; };
    const dense = site(o.j), iso = site(o.j * (1 + o.c));
    return { S, K: K(o.metal), R: dense.R, R100: rate(o.metal, o.j, 1), q: charge(o.j, o.t), dense, iso,
      inRange: o.j >= S.jMin - 1e-9 && o.j <= S.jMax + 1e-9 };
  }

  return { F, SEED, METALS, NI_TABLE, AU_SHEET, PATTERN, K, equivalent, rate, thickness, charge, current, massPerArea,
    niTableEta, auRefillEta, capRadius, fill, heightAt, state };
}));
