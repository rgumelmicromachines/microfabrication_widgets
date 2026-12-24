/* Physics model – X-ray diffraction in a θ–2θ scan: Bragg's law for cubic crystals, the reflections of the diamond
   and of the face-centred cubic structure, relative line intensities of a powder, line width from crystallite size,
   which reflections a single-crystal wafer shows, and the line of a strained Si₁₋ₓGeₓ layer beside that of its
   silicon substrate.
   Pure functions, usable in the browser and in Node tests. Lengths in Å (crystallite size and layer thickness in
   nm), angles in degrees, 2θ is the angle between the incident beam continued and the diffracted beam.
   Reuses widgets/crystal/model.js (lattice parameter of silicon, structure factor of the diamond cell, angles
   between planes) and widgets/epitaxy/model.js (lattice parameter and elastic constants of Si₁₋ₓGeₓ).

   SOURCES (each one opened and read for this model, December 2026)
   [B]  M. Birkholz, Thin Film Analysis by X-Ray Scattering, Wiley-VCH 2006, chapter 1 "Principles of X-ray
        diffraction" (the publisher's sample chapter, PDF, 42 pages, read in full):
          p. 9   d_hkl = a/√(h² + k² + l²) for cubic lattices; the Bragg equation 2·d_hkl·sin θ_B = λ (both printed
                 with the number 1.15 there; p. 10 refers to the Bragg equation as 1.14, p. 20 as 1.15)
          p. 10  "the phase shift 2d sin θ is a multiple of the wavelength"; the popular form 2d sin θ_B = nλ
          p. 12–13  θ/2θ scan: incident and exit angle to the surface stay equal, the detector stands at 2θ to the
                 incident beam continued; "only those lattice planes hkl that are oriented parallel to the surface
                 plane can contribute to a Bragg reflection"
          p. 13  simulated scan of a 500 nm Al film with Cu Kα, a = 0.4049 nm: "eight Bragg reflections in the
                 scattering angle range from 25° to 125°" (Fig. 1.10: 111, 200, 220, 311, 222, 400, 331, 420)
          p. 19–20  structure factor F(hkl) = Σ f_n·exp[2πi(h·x_n + k·y_n + l·z_n)] (eq. 1.23); face-centred cubic:
                 F = 4f for h, k, l all even or all odd, 0 for mixed indices (eq. 1.24)
          p. 24  multiplicity: m = 8 for 111, 6 for 200
          p. 25–26, 35  geometry factor G = 1/(2 sin θ), polarisation factor (1 + cos² 2θ)/2 (eq. 1.28), Lorentz
                 factor 1/sin 2θ: their product is the factor of [C] eq. 4-12 up to a constant. (The integral
                 intensity eq. 1.44 prints "1 + cos² θ" in its numerator; eq. 1.28 and [C] have cos² 2θ, used here.)
          p. 28  absorption factor of a film in the θ/2θ scan, A = 1 − exp(−2μt/sin θ) (eq. 1.32); Al with Cu Kα:
                 μ = 1.31 × 10⁶ m⁻¹. Not applied here, see ASSUMPTIONS.
          p. 31  Table i2.1, Kα₁ wavelengths of X-ray tube anodes: Cr 0.228975 nm, Co 0.178900 nm, Cu 0.154059 nm
                 (from the International Tables for Crystallography, vol. C, which were not opened). The table's
                 rows for Mo and Ag are printed ten times too large (0.709317 and 0.559422 nm); they are not used.
                 Cross-check: the NIST database "X-ray Transition Energies" (physics.nist.gov/XrayTrans, queried for
                 the K-L3 line of each element; direct measurement) gives Cu 1.540 592 90(50) Å, Co 1.788 9960(10) Å,
                 Cr 2.289 7260(30) Å. Birkholz's Co value is that one rounded; his Cr value is 2.4 × 10⁻⁵ Å larger,
                 which moves the lines of this model by less than 0.004° (most: Al 311 at 139.4°).
          p. 36–37  a perfect single crystal diffracts the beam several times (dynamical theory): the intensity
                 formula of a polycrystal does not give its line heights.
   [C]  B. D. Cullity, Elements of X-Ray Diffraction, Addison-Wesley 1956 (scan on archive.org, item
        elementsofxraydi030864mbp; the pages named were read as page images):
          p. 97–99  line width of a small crystal: t = 0.9·λ/(B·cos θ_B) (eq. 3-13, "the Scherrer formula", p. 99),
                 B "the width … measured, in radians, at an intensity equal to half the maximum intensity" on the 2θ
                 scale (p. 98, Fig. 3-15), t the thickness of the crystal "in a direction perpendicular to a particular
                 set of reflecting planes" (p. 97). Example on p. 99: λ = 1.5 Å, θ = 49°, t = 500 Å gives
                 B ≈ 4 × 10⁻³ rad (0.2°).
          p. 120–121  F = 4f for unmixed indices of a face-centred cell, 0 for mixed ones; "diamond has a
                 face-centered cubic lattice, but it contains eight carbon atoms per unit cell. All the reflections
                 present have unmixed indices, but reflections such as 200, 222, 420, etc., are missing."
          p. 128, 132  Lorentz-polarization factor (1 + cos² 2θ)/(sin² θ·cos θ); relative integrated intensity of a
                 powder line I = |F|²·p·(1 + cos² 2θ)/(sin² θ·cos θ) (eq. 4-12, p the multiplicity), which leaves out
                 the temperature and the absorption factor. Cullity derives it for the Debye–Scherrer camera and
                 says so (p. 132); for the θ/2θ scan [B] pp. 25–26, 35 arrive at the same angular factor.
          p. 474 (Appendix 8)  atomic scattering factors f against sin θ/λ = 0.0, 0.1 … 1.1 Å⁻¹:
                 Si 14, 11.35, 9.4, 8.2, 7.15, 6.1, 5.1, 4.2, 3.4, 2.95, 2.6, 2.3
                 Al 13, 11.0, 8.95, 7.75, 6.6, 5.5, 4.5, 3.7, 3.1, 2.65, 2.3, 2.0
   [S]  National Institute of Standards and Technology, Certificate of Standard Reference Material 640f, "Line
        position and line shape standard for powder diffraction (silicon powder)", 26 February 2019 (PDF, 5 pages):
        certified lattice parameter 0.543 114 4 ± 0.000 008 nm at 22.5 °C; Table 1, peak positions computed for
        λ = 0.15405929 nm (Cu Kα₁): 111 28.441°, 220 47.301°, 311 56.120°, 400 69.127°, 331 76.373°, 422 88.026°,
        511 94.947°, 440 106.702°, 531 114.085°, 620 127.535°, 533 136.882°; sample broadening fitted as a Lorentzian
        whose full width at half maximum varies as 1/cos θ, "interpreted as size-induced broadening … consistent
        with a mean volume-weighted domain size of approximately 0.4 µm"; the instrument used a Johansson
        incident-beam monochromator.
   [J]  J. P. Cline, M. H. Mendenhall, D. Black, D. Windover, A. Henins, "The optics and alignment of the divergent
        beam laboratory X-ray powder diffractometer and its calibration using NIST standard reference materials",
        J. Res. Natl. Inst. Stand. Technol. 120 (2015) 173–222 (open access; pp. 182, 195, 202–204, 208 and 212
        were read; the certificate [S] lists this paper under another title): a Johansson incident-beam
        monochromator removes "the Kα₂, Kα₃, and tube tails contributions" (p. 182); Lorentzian width from
        crystallite size varies as 1/cos θ, from micro-strain as tan θ (pp. 202, 212); polarisation factor without
        a monochromator (1 + cos² 2θ)/2 (eq. 4), with an incident-beam monochromator
        (1 + cos² 2θ_m·cos² 2θ)/(1 + cos² 2θ_m) (eq. 5, p. 203), 2θ_m = 27.3° for the Ge (111) crystal (p. 204); at
        high angles the line width of the instrument grows with tan θ (p. 208).
   [M]  M. C. Morris, H. F. McMurdie, E. H. Evans, B. Paretzkin, J. H. de Groot, C. R. Hubbard, S. J. Carmel,
        Standard X-ray Diffraction Powder Patterns, Section 13, NBS Monograph 25 (1976), nvlpubs.nist.gov (PDF;
        pp. 1–4 and 35 were read): silicon powder SRM 640, Cu Kα₁, 25 °C, a = 5.43088 Å; intensities "measured as
        peak heights above background … in percentages of the strongest line" (p. 3): 111 100, 220 55, 311 30,
        400 6, 331 11, 422 12, 511 6, 440 3, 531 7, 620 8, 533 3 (p. 35). Used to judge the line heights, see (3).
   [Z]  P. Zaumseil, "High-resolution characterization of the forbidden Si 200 and Si 222 reflections", J. Appl.
        Cryst. 48 (2015) 528–532 (open access, read in full): scans of Si(100) substrates "very often show a peak of
        the Si 200 reflection at about 2θ = 33°", those of Si(111) substrates "always the Si 222 reflection at
        about 2θ = 58.9°"; 200 appears by multiple diffraction at certain in-plane orientations (Renninger 1937),
        222 has a non-zero structure factor from "noncentrosymmetric parts in the atomic charge distribution".
   [U]  T. Ulyanenkova et al., J. Appl. Cryst. 46 (2013) 898–902 (open access; the full text was read for the
        names of the reflections): Si₀.₄Ge₀.₆ layers on Si(100), measured "around both symmetric 004 and
        asymmetric 224 Bragg reflections"; thickness oscillations beside the layer peak of the coherent films.
   [W]  MicroChemicals GmbH, application note "Silicon wafer production and specifications" (PDF, p. 3):
        orientation tolerances of wafers "are generally +/- 0.5°" (as in widgets/crystal/model.js).
   [N]  Lattice parameter of silicon, CODATA 2022: 5.431 020 511 Å (widgets/crystal/model.js, where it is cited).
   [E]  Si₁₋ₓGeₓ: a(x) and the elastic constants as in widgets/epitaxy/model.js (Ioffe NSM archive after Dismukes
        1964 and Schäffler 2001; tetragonal distortion after Fiory et al., J. Appl. Phys. 56 (1984) 1227).

   ASSUMPTIONS (also listed under "Model & limitations" on the page)
   (1) Positions are exact geometry: Bragg's law with one wavelength, Kα₁. Kα₂, Kβ and the continuous spectrum are
       taken as removed (as by the monochromator of [S], [J]). No refraction correction, no instrument offsets.
   (2) Silicon has the CODATA lattice parameter [N]; the powder of [S] is 2.3 × 10⁻⁵ larger, which moves its lines
       by less than 0.007°. With the lattice parameter of [S] this model returns Table 1 of [S] within 0.001°.
   (3) Powder and aluminium film: grains in all orientations with equal weight (no texture), integrated intensity
       after [C] eq. 4-12 with the scattering factors of [C] Appendix 8, interpolated linearly between the columns.
       Left out: thermal vibration (it weakens the high-angle lines) and the absorption factor of a thin film
       ([B] eq. 1.32; for a 500 nm Al film and Cu Kα it lowers the lines by 2 % at 2θ = 38° and by 21 % at 116°).
       The polarisation factor is that of an unpolarised beam, although (1) assumes a monochromator: with
       [J] eq. 5 and 2θ_m = 27.3° the silicon lines would gain up to 10 % against 111 (422, Cu Kα₁).
       HOW FAR OFF: silicon with Cu Kα₁ comes out as 100, 71, 42, 11, 17, 24, 14, 9, 19, 20, 12 (111 … 533); the
       measured peak heights of [M] are 100, 55, 30, 6, 11, 12, 6, 3, 7, 8, 3. The 220 line is drawn 1.3 times
       too high and the lines above 2θ = 85° two to four times. The two lists are not the same quantity
       (integrated intensity here, peak height there, and the lines of an instrument widen towards high angles
       [J p. 208]), so the factors are an upper bound of the error of the model.
   (4) Line shape: a Lorentzian whose width is the sum of an instrument width and the size width of [C] eq. 3-13.
       [S] fits the sample broadening as a Lorentzian; a Lorentzian instrument profile is assumed, so that the two
       widths add. THE INSTRUMENT WIDTH IS A FREE PARAMETER (slider; 0.05° by default), the same at every angle.
       Micro-strain broadening is left out.
   (5) Single crystals (wafer, substrate, epitaxial layer): only the positions are modelled. Their line heights
       need the dynamical theory [B p. 36] and are drawn equal (layer: half the substrate line). The layer line gets
       the size width of a crystal as thick as the layer; thickness fringes [U] are not modelled.
       200, 222 and the other lines the second atom cancels are exactly absent here (spherical atoms, a single
       reflection at a time). Real (111) wafers always show a 222 peak, (100) wafers a 200 peak at some in-plane orientations [Z].
       The reflection of the (100) wafer is written 400 throughout; work on epitaxial layers calls the surface
       (001) and the same reflection 004 [U].
       Choices of the drawing, not physics: the detector counts as standing on the flank of a line while it reads
       more than a tenth of the line's height (FLANK); the enlarged plot keeps 1.5 widths at half height between
       the centre of a line and its edge (WIN_MARGIN) and ends where the scan ends.
   (6) The Si₁₋ₓGeₓ layer has the in-plane lattice parameter a_Si·(1 + R·f) (R the degree of relaxation, f the
       misfit) and, along the surface normal, the relaxed alloy's parameter stretched by 2ν/(1−ν) times the
       remaining in-plane strain, as in the epitaxy model. That strain is taken as f·(1 − R), referred to
       silicon; referred to the alloy it is smaller by the factor 1/(1 + f), which would move the line of a
       coherent layer by 0.003° at x = 0.2 and by 0.02° at x = 0.5. The alloy parameter of [E] (5.431 Å for
       x = 0) is scaled to the CODATA value of silicon. R is set by hand: whether a film of that thickness
       relaxes is the subject of the lesson "Heteroepitaxy".
   (7) Wafers are cut exactly on their plane (no miscut; real wafers: within about 0.5° [W]). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../crystal/model.js'), require('../epitaxy/model.js'));
  else root.MFW_XRD = factory(root.MFW_XTAL, root.MFW_EPI);
}(typeof globalThis !== 'undefined' ? globalThis : this, function (XT, EP) {
  'use strict';
  const RAD = Math.PI / 180;
  /* Kα₁ wavelengths in Å. Cu: the value [S] computes its table with; Co, Cr: [B] Table i2.1. */
  const ANODES = {
    cu: { el: 'Cu', lam: 1.5405929 },
    co: { el: 'Co', lam: 1.78900 },
    cr: { el: 'Cr', lam: 2.28975 },
  };
  const A_SI = XT.A_SI;               // Å, CODATA 2022 [N]
  const A_SRM = 5.431144;             // Å, certified lattice parameter of the silicon powder SRM 640f at 22.5 °C [S]
  const A_AL = 4.049;                 // Å, aluminium [B p. 13]
  /* Peak positions of [S] Table 1 (hkl as printed there, 2θ in degrees) for λ = 1.5405929 Å. */
  const SRM_TABLE = [['111', 28.441], ['220', 47.301], ['311', 56.120], ['400', 69.127], ['331', 76.373], ['422', 88.026],
    ['511', 94.947], ['440', 106.702], ['531', 114.085], ['620', 127.535], ['533', 136.882]];
  const SRM_DOMAIN = 400;             // nm, "approximately 0.4 µm" [S]
  /* Atomic scattering factors against sin θ/λ = 0, 0.1 … 1.1 Å⁻¹ [C Appendix 8, p. 474]. */
  const F_TAB = {
    si: [14, 11.35, 9.4, 8.2, 7.15, 6.1, 5.1, 4.2, 3.4, 2.95, 2.6, 2.3],
    al: [13, 11.0, 8.95, 7.75, 6.6, 5.5, 4.5, 3.7, 3.1, 2.65, 2.3, 2.0],
  };
  const K_SCHERRER = 0.9;             // [C eq. 3-13]
  const TT_MIN = 20, TT_MAX = 140;    // range of the scan, degrees 2θ
  const X_MAX = 0.5;                  // largest germanium fraction offered
  const LAYER_HEIGHT = 0.5;           // drawn height of the layer line against the substrate line (not modelled, see (5))
  const WI_DEFAULT = 0.05;            // degrees: instrument width, free parameter (4)
  const FLANK = 0.1;                  // share of a line's height above which the detector stands on its flank (drawing, see (5))
  const WIN_MARGIN = 1.5;             // enlarged plot: widths at half height between a line's centre and the edge (drawing)
  const WIN_STEPS = [2, 3, 4, 5, 6, 8, 10, 12, 16, 20];   // enlarged plot: room below and above the centre, whole degrees
  const SAMPLES = {
    powder: { name: 'silicon powder', lattice: 'diamond', a: A_SI, el: 'si', poly: true },
    w100: { name: 'silicon wafer (100)', lattice: 'diamond', a: A_SI, el: 'si', wafer: '100' },
    w110: { name: 'silicon wafer (110)', lattice: 'diamond', a: A_SI, el: 'si', wafer: '110' },
    w111: { name: 'silicon wafer (111)', lattice: 'diamond', a: A_SI, el: 'si', wafer: '111' },
    al: { name: 'aluminium film', lattice: 'fcc', a: A_AL, el: 'al', poly: true },
    sige: { name: 'SiGe layer on a silicon wafer (100)', lattice: 'diamond', a: A_SI, el: 'si', wafer: '100', layer: true },
  };

  // ------------------------------------------------------------ Bragg's law
  /** Spacing of the planes with h² + k² + l² = N in a cubic crystal (Å) [B p. 9]. */
  const spacing = (N, a) => a / Math.sqrt(N);
  /** Detector angle 2θ_B (degrees) of the planes with spacing d, or NaN if λ > 2d [B eq. 1.15]. */
  const twoTheta = (d, lam) => { const s = lam / (2 * d); return s <= 1 ? 2 * Math.asin(s) / RAD : NaN; };
  /** Spacing that reflects at the detector angle tt (inverse of twoTheta). */
  const spacingAt = (tt, lam) => lam / (2 * Math.sin(tt * RAD / 2));
  /** Path difference of the waves from two neighbouring planes, 2d·sin θ, in wavelengths. */
  const pathDiff = (d, lam, tt) => 2 * d * Math.sin(tt * RAD / 2) / lam;

  // ------------------------------------------------------------ which reflections exist
  /** Index triples h ≥ k ≥ l ≥ 0 with h² + k² + l² = N. */
  function families(N) {
    const out = [], m = Math.floor(Math.sqrt(N) + 1e-9);
    for (let h = m; h >= 0; h--) for (let k = Math.min(h, m); k >= 0; k--) {
      const r = N - h * h - k * k;
      if (r < 0) continue;
      const l = Math.round(Math.sqrt(r));
      if (l * l === r && l <= k) out.push([h, k, l]);
    }
    return out;
  }
  /** Number of planes of the cubic family {hkl}: all permutations and signs of the indices [B p. 24]. */
  function multiplicity(n) {
    const set = new Set(), P = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
    for (const q of P) for (let s = 0; s < 8; s++) set.add([0, 1, 2].map(i => n[q[i]] * ((s >> i) & 1 ? -1 : 1) || 0).join(','));
    return set.size;
  }
  /** h, k, l all even or all odd [B eq. 1.24, C p. 120]. */
  const unmixed = n => { const o = n.map(x => Math.abs(x) % 2); return o[0] === o[1] && o[1] === o[2]; };
  /** |F|/f of the cubic cell: 'fcc' – 4 or 0 [B eq. 1.24]; 'diamond' – the sum over the eight atoms of the cell
      (8, 4√2 or 0), taken from the crystal model. */
  function structure(n, lattice) {
    if (lattice === 'fcc') return unmixed(n) ? 4 : 0;
    const F = XT.structureFactor(n);
    return F < 1e-9 ? 0 : F;
  }
  /** Position of the planes of the second atom of the diamond basis between two planes (hkl) of the first, as a
      fraction of the spacing: the atom at (¼, ¼, ¼) lies (h + k + l)/4 spacings further along the normal. */
  const basisShift = n => { const s = (n[0] + n[1] + n[2]) / 4; return s - Math.floor(s + 1e-9); };
  /** Atomic scattering factor at s = sin θ/λ (Å⁻¹), linear between the columns of [C Appendix 8]. */
  function formFactor(el, s) {
    const T = F_TAB[el], u = Math.min(Math.max(s, 0), 1.1) / 0.1, i = Math.min(T.length - 2, Math.floor(u));
    return T[i] + (T[i + 1] - T[i]) * (u - i);
  }
  /** Lorentz-polarization factor (1 + cos² 2θ)/(sin² θ·cos θ), θ in degrees [C p. 128]. */
  const lorentzPol = th => { const t = th * RAD; return (1 + Math.cos(2 * t) ** 2) / (Math.sin(t) ** 2 * Math.cos(t)); };
  /** Does a member of the family {n} have the direction N as its normal? */
  function parallelTo(n, N) {
    const a = n.map(Math.abs).sort((p, q) => q - p), b = N.map(Math.abs).sort((p, q) => q - p);
    return XT.parallel(a, b);
  }
  /** Smallest angle (degrees) between a plane of the family {n} and the plane with normal N. */
  function minTilt(n, N) {
    let best = 90;
    const P = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
    for (const q of P) for (let s = 0; s < 4; s++) best = Math.min(best, XT.planeAngle([n[q[0]], n[q[1]] * (s & 1 ? -1 : 1), n[q[2]] * (s & 2 ? -1 : 1)], N));
    return best;
  }
  const label = n => n.join('');

  /** All reflections with unmixed indices (those a face-centred lattice allows) of a cubic crystal between TT_MIN
      and TT_MAX: [{ N, fams, hkl, label, d, tt, th, F, cancelled, m, I, rel }], ordered by angle. F is |F|/f;
      cancelled: the basis of the diamond structure extinguishes it; I: relative integrated intensity of a powder
      line [C eq. 4-12]; rel: I divided by the largest I. */
  function reflections(lattice, a, lam, el) {
    const out = [];
    for (let N = 1; ; N++) {
      const d = spacing(N, a), tt = twoTheta(d, lam);
      if (!(tt <= TT_MAX)) break;
      if (tt < TT_MIN) continue;
      const fams = families(N).filter(unmixed);
      if (!fams.length) continue;
      const F = structure(fams[0], lattice), th = tt / 2, m = fams.reduce((s, n) => s + multiplicity(n), 0);
      const f = formFactor(el, Math.sin(th * RAD) / lam);
      out.push({ N, fams, hkl: fams[0], label: fams.map(label).join('/'), d, tt, th, F, cancelled: F === 0, m, f,
        shift: lattice === 'diamond' ? basisShift(fams[0]) : 0, I: m * (F * f) ** 2 * lorentzPol(th) });
    }
    const top = Math.max(...out.map(r => r.I));
    for (const r of out) r.rel = r.I / top;
    return out;
  }

  // ------------------------------------------------------------ line width and line shape
  /** Size width (full width at half maximum, degrees 2θ) of a crystal t nm thick normal to the reflecting planes
      [C eq. 3-13]. */
  const scherrer = (t, lam, th) => K_SCHERRER * lam / (t * 10 * Math.cos(th * RAD)) / RAD;
  /** Crystal thickness (nm) that gives the size width B (degrees 2θ): the same formula solved for t. */
  const sizeFromWidth = (B, lam, th) => K_SCHERRER * lam / (B * RAD * Math.cos(th * RAD)) / 10;
  /** Lorentzian of height 1 and full width w centred at c. */
  const lorentz = (x, c, w) => 1 / (1 + ((x - c) / (w / 2)) ** 2);

  // ------------------------------------------------------------ strained layer
  /** Si₁₋ₓGeₓ layer on Si(100) with the degree of relaxation R (0: coherent, 1: fully relaxed): lattice parameters
      (Å), spacing and angle of its 400 reflection, distance of that line from the substrate line (degrees). */
  function layer(x, R, lam) {
    const f = EP.misfit(x), eps = f * (1 - R), k = A_SI / EP.A0;
    const aRel = EP.lattice(x) * k, aPar = A_SI * (1 + f * R), aPerp = aRel * (1 + EP.strainPerp(x, eps));
    const d = aPerp / 4, tt = twoTheta(d, lam), ttSi = twoTheta(A_SI / 4, lam);
    return { x, R, f, eps, aRel, aPar, aPerp, d, tt, th: tt / 2, ttSi, dtt: tt - ttSi, strain: (aPerp - A_SI) / A_SI, nu: EP.nu(x) };
  }
  /** Germanium fraction of a coherent layer whose 400 line stands dtt degrees from the substrate line (dtt < 0). */
  function xFromSplit(dtt, lam) {
    let lo = 0, hi = 0.9;
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (layer(m, 0, lam).dtt > dtt) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }

  // ------------------------------------------------------------ the scan of a sample
  /** Reflection of the list nearest to the detector angle. prev (the N of the last choice) is kept until another
      reflection is more than `hold` degrees nearer, so a detector resting between two lines does not flip. */
  function nearest(list, tt, prev, hold = 1.2) {
    let best = list[0];
    for (const r of list) if (Math.abs(r.tt - tt) < Math.abs(best.tt - tt)) best = r;
    const old = list.find(r => r.N === prev);
    return old && Math.abs(old.tt - tt) - Math.abs(best.tt - tt) <= hold ? old : best;
  }
  /** State of the page. o: { sample, anode, tt, L (nm), wi (°), marks, x, R, hf (nm), hideLayer }; prev: N of the
      reflection chosen last (see nearest). hideLayer: the line of the layer is not shown yet (a question about it is
      open), so the detector does not see it either.
      all – every reflection with unmixed indices; each gets present (it gives a line in this scan), cand (it is
      offered to the detector: for a wafer only planes parallel to the surface), fwhm, hw (half width within which
      the detector counts as standing on the line) and height (drawn line height in the scan).
      sel – the candidate nearest to the detector; kind – 'peak' | 'layer' | 'cancelled' | 'off'.
      flank – kind 'off', but the detector reads more than FLANK of the height of the line beside it.
      zoom – enlarged plot: { c, lo, hi }, the whole degree nearest to sel and the room needed below and above it;
      win – its window [from, to] for a state at rest (see windowOf).
      pd – path difference of neighbouring planes of sel at the detector angle, in wavelengths.
      remark – for a wafer: a reflection of other, tilted planes whose Bragg angle the detector stands at. */
  function state(o, prev) {
    const S = SAMPLES[o.sample], A = ANODES[o.anode], lam = A.lam, tt = o.tt, wi = o.wi === undefined ? WI_DEFAULT : o.wi;
    const hideLay = !!S.layer && !!o.hideLayer;
    const Nw = S.wafer ? XT.WAFERS[S.wafer].N : null;
    const all = reflections(S.lattice, S.a, lam, S.el);
    for (const r of all) {
      r.par = Nw ? r.fams.find(n => parallelTo(n, Nw)) || null : null;
      r.geo = Nw ? !!r.par : true;                               // planes parallel to the surface exist in the sample
      r.present = r.geo && !r.cancelled;
      r.name = Nw && r.par ? label(r.par) : r.label;
      if (Nw && r.par && S.lattice === 'diamond') r.shift = basisShift(r.par);       // the planes drawn are those parallel to the surface
      r.size = S.poly && r.present ? scherrer(o.L, lam, r.th) : 0;
      r.fwhm = wi + r.size;
      r.hw = Math.max(r.fwhm / 2, 0.015);
      r.height = !r.present ? 0 : S.poly ? r.rel : 1;
      r.cand = r.geo && (r.present || (!!o.marks && S.lattice === 'diamond'));
    }
    const cands = all.filter(r => r.cand), sel = nearest(cands, tt, prev);
    let lay = null;
    if (S.layer) {
      lay = layer(o.x, o.R, lam);
      lay.size = scherrer(o.hf, lam, lay.th); lay.fwhm = wi + lay.size; lay.hw = Math.max(lay.fwhm / 2, 0.015);
      const zone = EP.film(o.x, o.hf, false);
      lay.he = zone.he; lay.hm = zone.hm; lay.zone = zone.zone;
    }
    // where the detector stands
    let kind = 'off';
    const dSub = Math.abs(tt - sel.tt);
    if (sel.cancelled) { if (dSub <= sel.hw) kind = 'cancelled'; }
    else {
      const onSub = dSub <= sel.hw, onLay = !!lay && !hideLay && sel.N === 16 && Math.abs(tt - lay.tt) <= lay.hw;
      if (onLay && (!onSub || Math.abs(tt - lay.tt) < dSub - 1e-9)) kind = 'layer';       // lines that coincide (x = 0): the substrate
      else if (onSub) kind = 'peak';
    }
    const dNow = kind === 'layer' ? lay.d : sel.d;
    // a wafer: planes of another family reflect at this angle in a powder, but are tilted here
    let remark = null;
    if (Nw && kind === 'off') {
      const r = all.find(q => !q.geo && !q.cancelled && Math.abs(q.tt - tt) <= Math.max(wi / 2, 0.015));
      if (r) remark = { label: r.label, tilt: Math.min(...r.fams.map(n => minTilt(n, Nw))) };
    }
    // enlarged plot: room for WIN_MARGIN widths of the chosen line on either side of its centre, at least 2°. With
    // the layer shown, room below for its line at the largest x, so that the axis rests while x and R change.
    const c = Math.round(sel.tt), zoom = { c, lo: Math.max(2, c - sel.tt + WIN_MARGIN * sel.fwhm), hi: Math.max(2, sel.tt - c + WIN_MARGIN * sel.fwhm) };
    if (lay && !hideLay && sel.N === 16) { const far = layer(X_MAX, 0, lam); zoom.lo = Math.max(zoom.lo, c - far.tt + WIN_MARGIN * (wi + scherrer(o.hf, lam, far.th))); }
    const room = need => WIN_STEPS.find(q => q >= need - 1e-9) || WIN_STEPS[WIN_STEPS.length - 1];
    const st = { S, A, lam, tt, th: tt / 2, wi, all, cands, sel, kind, lay, hideLay, zoom, win: windowOf(c, room(zoom.lo), room(zoom.hi)), remark, Nw,
      pd: pathDiff(dNow, lam, tt), dNow, on: kind === 'peak' || kind === 'layer' };
    st.signal = Math.min(1, profile(st, tt).sum);
    st.flank = kind === 'off' && st.signal >= FLANK;
    return st;
  }
  /** Window of the enlarged plot: lo degrees below and hi degrees above the whole degree c, cut where the scan ends. */
  const windowOf = (c, lo, hi) => [Math.max(TT_MIN, c - lo), Math.min(TT_MAX, c + hi)];
  /** Line shape at the angle x, relative to the top of the chosen line: { sub, lay, sum }. sub: the lines of the
      sample itself, lay: the line of the epitaxial layer (0 while it is hidden). */
  function profile(st, x) {
    const sel = st.sel, ref = sel.present ? sel.height / sel.fwhm : Math.max(...st.all.map(r => (r.present ? r.height / r.fwhm : 0)));
    let sub = 0;
    for (const r of st.all) if (r.present) sub += r.height / r.fwhm * lorentz(x, r.tt, r.fwhm);
    sub /= ref;
    const lay = st.lay && !st.hideLay ? LAYER_HEIGHT * lorentz(x, st.lay.tt, st.lay.fwhm) : 0;
    return { sub, lay, sum: sub + lay };
  }

  return { ANODES, SAMPLES, A_SI, A_SRM, A_AL, SRM_TABLE, SRM_DOMAIN, F_TAB, K_SCHERRER, TT_MIN, TT_MAX, X_MAX, LAYER_HEIGHT, WI_DEFAULT, FLANK, WIN_MARGIN, WIN_STEPS,
    spacing, twoTheta, spacingAt, pathDiff, families, multiplicity, unmixed, structure, basisShift, formFactor, lorentzPol,
    parallelTo, minTilt, reflections, scherrer, sizeFromWidth, lorentz, layer, xFromSplit, nearest, state, windowOf, profile };
}));
