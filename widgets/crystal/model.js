/* Geometry model – the silicon crystal: diamond-cubic cell, Miller indices, angles between planes, plane spacings,
   atoms and bonds per area of a plane, traces of planes on a wafer surface, wafer flats.
   Usable in the browser and in Node tests. Units: Å for lengths in the crystal, cm⁻² and cm⁻³ for densities,
   mm for wafers, degrees for angles. Miller indices are plain arrays [h, k, l].

   THE GEOMETRY (no material constant except the lattice constant a)
     diamond structure  a face-centred cubic lattice with two atoms per lattice point, the second one displaced by
                        (¼, ¼, ¼)·a: 8 atoms in the cubic cell, each bound to 4 neighbours at √3·a/4, bond angle
                        arccos(−1/3) = 109.47°
     atomic density     8/a³
     plane (hkl)        normal vector [hkl] (cubic crystals only); it cuts the axes at a/h, a/k, a/l
     angle              cos θ = (n₁·n₂)/(|n₁||n₂|) between two directions or between the normals of two planes
     spacing            d = a/√(h² + k² + l²)
     X-ray reflection   the sum of e^{2πi(hx+ky+lz)} over the 8 atoms is non-zero only for h, k, l all odd, or all
                        even with h + k + l a multiple of 4 (111, 220, 311, 400, 331, 422 …)
     atoms on a plane   m atoms of the cell lie on one atomic plane normal to the primitive [h′k′l′]; such planes
                        repeat every a/|n′|, so one plane carries m/(a²·|n′|) atoms per area
     trace              a plane with normal n meets a surface with normal N along the direction N × n

   SOURCES (each one opened and read for this page, December 2026)
   [N]  NIST, CODATA recommended values of the fundamental physical constants 2022, "lattice parameter of silicon":
        5.431 020 511(89) × 10⁻¹⁰ m, https://physics.nist.gov/cgi-bin/cuu/Value?asil ; "lattice spacing of ideal
        Si (220)": 1.920 155 716(32) × 10⁻¹⁰ m, https://physics.nist.gov/cgi-bin/cuu/Value?d220sil (both pages read;
        they state no temperature or pressure).
   [C]  MicroChemicals GmbH, application note "Crystallography of silicon" (PDF, pp. 1–3). Diamond lattice from two
        face-centred cubic lattices displaced by a quarter of the edge length, edge length 5.43 Å, bond angle 109.5°,
        distance of bonded atoms 2.35 Å (p. 1); <100> six, <110> twelve and <111> eight direction vectors (pp. 1–2);
        Fig. 14 (p. 3): anisotropic etching stops on {111} surfaces, which form square-based pyramids on {100}
        surfaces and the side walls of rectangular trenches on {110} surfaces.
   [W]  MicroChemicals GmbH, application note "Silicon wafer production and specifications" (PDF, pp. 1, 3–4).
        Fig. 16 (a picture, read as a page image): "the usual (SEMI-standard) arrangement of the flats" – p-type
        <111> one flat; p-type <100> a second flat at 90°; n-type <111> a second flat at 45°; n-type <100> a second
        flat opposite the first (180°); "wafers with an 8 inch diameter and above use a single notch to convey wafer
        orientation, independent from the doping type" (p. 1). Orientation tolerance "generally +/- 0.5°" (p. 3);
        usual thickness 380 µm (3 inch), 525 µm (4 inch), 675 µm (6 inch), 725 µm (8 inch) (p. 4).
   [E]  MicroChemicals GmbH, application note "Wet-chemical etching of silicon and SiO2" (PDF, pp. 1–2). "The {100}
        and {110} planes are much more rapidly etched than the stable {111} plane that act as etch stops", because
        "the Si atoms of the different crystal planes have different activation energies for the etching reaction";
        (111) wafers "hardly attacked", (100) wafers form square-based pyramids, (110) wafers perpendicular trenches
        with {111} side walls (p. 1). Fig. 121 (a picture): ratio of the etch rates (100)/(111) 60–290 in KOH and
        13–50 in TMAH over the concentrations and temperatures plotted (p. 2).
   [G]  MicroChemicals GmbH, application note "Silicon ingot production process for wafers" (PDF, p. 3): the seed
        crystal has "the desired crystal orientation (e.g. <100>, <110> or <111>)".
   [S]  Ecole Polytechnique Fédérale de Lausanne, Centre of MicroNanoTechnology, "Silicon prime wafers –
        specification 100/P/DS/01-05", Rev. 2.2 (2003), PDF at epfl.ch: p-type <100> wafer, 100 ± 0.2 mm, primary
        flat orientation <110> ± 1°, primary flat length 32.5 ± 2.5 mm, secondary flat 90° clockwise from the
        primary flat, 18 ± 2 mm.
   [T]  TopLine Corp., drawing A174001A "Wafer dimensions 2 ~ 12 inch" (2019), PDF at topline.tv, sheets 1–8.
        Primary / secondary flat length: 22.22 / 11.18 mm (76.2 mm wafer), 32.5 / 18 mm (100 mm), 57.5 / 37.5 mm
        (150 mm); secondary flat 90°, 45° or 180° (± 5°) clockwise from the primary flat; 200 mm and 300 mm: a notch
        1.0 mm deep with a 90° opening instead of flats. Thickness 381, 525 (or 625), 675 (or 625), 725, 775 µm.
        The drawing is a supplier's summary; the standard itself (SEMI M1) is not freely available and was not read.
   [H]  T. Hoshi, Y. Iguchi, T. Fujiwara, "Nanoscale structures formed in silicon cleavage studied with large-scale
        electronic structure calculations", arXiv:cond-mat/0409142v3 (2005; Phys. Rev. B 72, 075323), introduction:
        the easiest cleaved surface of Si is (111); "the (110) cleavage plane is also experimentally observed but less favorable".
   [F]  L. Filipovic, "Topography simulation of novel processing techniques", doctoral thesis, TU Wien (2012),
        section 2.3.1.3 (iue.tuwien.ac.at/phd/filipovic/node31.html), eqs. 57–58: the rate constant B is the same
        on (111) and (100) silicon, B/A is 1.68 times larger on (111); "surfaces which provide more available
        reaction sites to silicon have a higher oxidation rate". (The thesis calls B/A the parabolic constant in the
        text; the equations are those of the linear constant B/A, as on this site's oxidation page.)

   ASSUMPTIONS (also listed under "Model & limitations" on the page)
   (1) The ideal, unreconstructed crystal at the CODATA lattice constant: no thermal expansion, no surface
       reconstruction or relaxation, no miscut. Atoms and bonds per area are counted on the bulk-terminated plane.
   (2) The (100) wafer is drawn as the (100) plane with its primary flat on (0 1̄ 1̄), a {110} plane as in [S]. For
       the (111) wafer no opened source names the plane of the flat; it is drawn on a {110} plane, (1̄ 1 0), like
       that of the (100) wafer. For the (110) wafer no flat convention was found; it is drawn without flats.
   (3) The notch of 200 mm and 300 mm wafers is drawn where the primary flat would be, and enlarged; the opened
       sources give its size [T] but not its crystal direction.
   (4) Secondary flats are drawn on the side shown in Fig. 16 of [W] (clockwise from the primary flat, as [S] and
       [T] word it). Which face of the wafer this refers to is not stated in the sources read, and the sketches of
       [T] itself show the second flat counter-clockwise (the mirror image of Fig. 16). Fig. 16 prints no angles and
       [T] no doping types: the code combines the positions of Fig. 16 with the angles of [T].
       Open: a post on the MEMS-talk mailing list (J. Beall, 22 March 2006, isicopy.memsnet.org/memstalk/17683,
       read) quotes SEMI M1-0701 with the second flat of a 150 mm n-type {100} wafer at 135° instead of 180°. [T]
       shows 180° on its 150 mm sheet; the model follows [T], the page says so, and no exercise uses that case.
   (5) Flat lengths: the 100 mm values are in [S] and [T]; those of 76.2 mm and 150 mm are in [T] alone. Thickness:
       [W] and [T] agree within 1 µm for 76.2–200 mm; 775 µm for 300 mm is in [T] alone.
   (6) The groove in the cross-section is the shape bounded by {111} planes only (an ideal etch stop); its width is
       arbitrary. Etch rates are on the page "Etching silicon". */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MFW_XTAL = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const A_SI = 5.431020511;          // Å, lattice parameter of silicon, CODATA 2022 [N]
  const D220_NIST = 1.920155716;     // Å, lattice spacing of ideal Si (220), CODATA 2022 [N]; equals A_SI/√8
  const A_NOTE = 5.43;               // Å, edge length of the cell in [C]
  const BOND_NOTE = 2.35;            // Å, distance of bonded atoms in [C]
  const BOND_ANGLE = Math.acos(-1 / 3) * 180 / Math.PI;   // 109.47°, tetrahedral angle ([C] gives 109.5°)
  const KOH_RATIO = [60, 290], TMAH_RATIO = [13, 50];     // (100)/(111) etch-rate ratios read from Fig. 121 of [E]
  const OX_RATIO_111_100 = 1.68;     // linear rate constant B/A, (111) over (100) [F]; the oxidation page uses the same
  const ORIENT_TOL = 0.5;            // °, usual tolerance of the wafer orientation [W]

  // ------------------------------------------------------------ vectors
  const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const norm = u => Math.sqrt(dot(u, u));
  const unit = u => { const L = norm(u); return [u[0] / L, u[1] / L, u[2] / L]; };
  const DEG = 180 / Math.PI;
  /** Angle between two directions (0…180°). */
  function angle(u, v) { return Math.acos(Math.max(-1, Math.min(1, dot(u, v) / (norm(u) * norm(v))))) * DEG; }
  /** Angle between two planes given by their normals (0…90°). */
  function planeAngle(u, v) { const t = angle(u, v); return Math.min(t, 180 - t); }
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a; };
  /** Primitive indices of (hkl) and the common factor g: (220) → [1, 1, 0], 2. */
  function primitive(n) { const g = gcd(gcd(n[0], n[1]), n[2]) || 1; return { n: [n[0] / g, n[1] / g, n[2] / g], g }; }
  const parallel = (u, v) => norm(cross(u, v)) < 1e-9 * norm(u) * norm(v);
  /** Is (hkl) a member of the family {111}? */
  const is111 = n => Math.abs(n[0]) === Math.abs(n[1]) && Math.abs(n[1]) === Math.abs(n[2]) && n[0] !== 0;
  /** Family of a low-index plane: '100', '110', '111' or null. */
  function family(n) {
    const p = primitive(n).n.map(Math.abs).sort((a, b) => a - b).join('');
    return p === '001' ? '100' : p === '011' ? '110' : p === '111' ? '111' : null;
  }

  // ------------------------------------------------------------ the diamond cell (coordinates in units of a)
  const FCC = [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]];
  const BASIS = FCC.concat(FCC.map(p => [p[0] + 0.25, p[1] + 0.25, p[2] + 0.25]));       // the 8 atoms of the cell
  const NEIGHBOURS = [[0.25, 0.25, 0.25], [0.25, -0.25, -0.25], [-0.25, 0.25, -0.25], [-0.25, -0.25, 0.25]];   // bonds of an atom of the first lattice
  /** Atoms drawn for one cubic cell, faces and corners included: 18 positions, each with the share that belongs to
      the cell (corner 1/8, face 1/2, inside 1). The shares add up to 8. */
  function cellAtoms() {
    const out = [], seen = new Set();
    for (const b of BASIS) for (let i = 0; i <= 1; i++) for (let j = 0; j <= 1; j++) for (let k = 0; k <= 1; k++) {
      const p = [b[0] + i, b[1] + j, b[2] + k];
      if (p.some(c => c > 1 + 1e-9)) continue;
      const key = p.join(',');
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ p, share: p.reduce((s, c) => s * (c === 0 || c === 1 ? 0.5 : 1), 1) });
    }
    return out;
  }
  /** Bonds between the atoms drawn for one cell: pairs at the distance √3/4. There are 16. */
  function cellBonds() {
    const at = cellAtoms(), out = [];
    for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) {
      const d = [0, 1, 2].map(q => at[i].p[q] - at[j].p[q]);
      if (Math.abs(dot(d, d) - 3 / 16) < 1e-9) out.push([at[i].p, at[j].p]);
    }
    return out;
  }
  const bondLength = (a = A_SI) => Math.sqrt(3) * a / 4;                 // Å
  const atomicDensity = (a = A_SI) => 8 / (a * 1e-8) ** 3;                // atoms per cm³

  // ------------------------------------------------------------ planes
  /** Spacing of the planes (hkl), Å. */
  const spacing = (n, a = A_SI) => a / norm(n);
  /** Magnitude of the structure factor of the cubic cell for the reflection hkl (atoms of equal scattering power). */
  function structureFactor(n) {
    let re = 0, im = 0;
    for (const p of BASIS) { const ph = 2 * Math.PI * dot(n, p); re += Math.cos(ph); im += Math.sin(ph); }
    return Math.hypot(re, im);
  }
  /** Selection rule of the diamond structure: all odd, or all even with h + k + l a multiple of 4. */
  function allowed(n) {
    const odd = n.map(x => Math.abs(x) % 2);
    if (odd[0] && odd[1] && odd[2]) return true;
    return !odd[0] && !odd[1] && !odd[2] && (n[0] + n[1] + n[2]) % 4 === 0 && norm(n) > 0;
  }
  const frac = x => { const f = x - Math.floor(x + 1e-9); return f < 1e-9 ? 0 : f; };
  /** Atomic planes normal to [hkl] within one period a/|n′|: [{ s (fraction of the period), m (atoms of the cell) }]. */
  function layers(n) {
    const pr = primitive(n).n, map = new Map();
    for (const p of BASIS) { const s = Math.round(frac(dot(pr, p)) * 1e6) / 1e6; map.set(s, (map.get(s) || 0) + 1); }
    return [...map.entries()].map(([s, m]) => ({ s, m })).sort((a, b) => a.s - b.s);
  }
  /** Distances between neighbouring atomic planes normal to [hkl] over one period, Å. */
  function layerGaps(n, a = A_SI) {
    const L = layers(n), per = a / norm(primitive(n).n);
    return L.map((q, i) => ((i + 1 < L.length ? L[i + 1].s : 1 + L[0].s) - q.s) * per);
  }
  /** Atoms of the cell on the plane hx + ky + lz = a (the plane (hkl) nearest to an atom at the origin). */
  function planeAtoms(n) {
    const { g } = primitive(n), s = frac(1 / g), hit = layers(n).find(q => Math.abs(q.s - s) < 1e-6);
    return hit ? hit.m : 0;
  }
  /** Atoms per cm² on that plane. */
  function arealDensity(n, a = A_SI) { return planeAtoms(n) / (norm(primitive(n).n) * (a * 1e-8) ** 2); }
  /** Bonds cut by a plane normal to [hkl], per cm², for every position of the cut between two atomic planes;
      min is the cut that breaks the fewest bonds. */
  function bondsCut(n, a = A_SI) {
    const pr = primitive(n).n, L = layers(n), cuts = [];
    for (let i = 0; i < L.length; i++) {
      const c = (L[i].s + (i + 1 < L.length ? L[i + 1].s : 1 + L[0].s)) / 2;
      let nb = 0;
      for (const p of FCC) for (const d of NEIGHBOURS) {
        const s0 = dot(pr, p), s1 = s0 + dot(pr, d), lo = Math.min(s0, s1), hi = Math.max(s0, s1);
        nb += Math.max(0, Math.ceil(hi - c - 1e-9) - Math.floor(lo - c + 1e-9) - 1);      // integers j with lo < c + j < hi
      }
      cuts.push({ c, bonds: nb, perArea: nb / (norm(pr) * (a * 1e-8) ** 2), perAtom: nb / L[i].m });
    }
    const min = cuts.reduce((m, q) => (q.bonds < m.bonds ? q : m), cuts[0]);
    return { cuts, min };
  }
  /** Corners of the polygon in which the plane (hkl) nearest to the origin cuts the unit cube. For a negative index
      the origin is moved to the far corner along that axis (the usual way to draw such a plane). Units of a. */
  function planePolygon(n) {
    if (!norm(n)) return [];
    const O = n.map(x => (x < 0 ? 1 : 0)), f = p => dot(n, [p[0] - O[0], p[1] - O[1], p[2] - O[2]]) - 1, pts = [];
    const add = p => { if (!pts.some(q => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 1e-9)) pts.push(p); };
    for (let ax = 0; ax < 3; ax++) for (let i = 0; i <= 1; i++) for (let j = 0; j <= 1; j++) {
      const p0 = [0, 0, 0], p1 = [0, 0, 0];
      p0[(ax + 1) % 3] = p1[(ax + 1) % 3] = i; p0[(ax + 2) % 3] = p1[(ax + 2) % 3] = j; p1[ax] = 1;
      const f0 = f(p0), f1 = f(p1);
      if (Math.abs(f0) < 1e-9) add(p0);
      if (Math.abs(f1) < 1e-9) add(p1);
      if (f0 * f1 < -1e-18) { const t = f0 / (f0 - f1); add(p0.map((c, q) => c + t * (p1[q] - c))); }
    }
    if (pts.length < 3) return pts;
    const c = [0, 1, 2].map(q => pts.reduce((s, p) => s + p[q], 0) / pts.length), w = unit(n);
    const u = unit(cross(w, Math.abs(w[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])), v = cross(w, u);
    const ang = p => { const d = [p[0] - c[0], p[1] - c[1], p[2] - c[2]]; return Math.atan2(dot(d, v), dot(d, u)); };
    return pts.sort((p, q) => ang(p) - ang(q));
  }
  /** Is the point p (units of a) on the plane drawn by planePolygon? */
  function onPlane(n, p) {
    const O = n.map(x => (x < 0 ? 1 : 0));
    return Math.abs(dot(n, [p[0] - O[0], p[1] - O[1], p[2] - O[2]]) - 1) < 1e-9;
  }

  // ------------------------------------------------------------ wafers
  const F111 = [[1, 1, 1], [1, 1, -1], [1, -1, 1], [-1, 1, 1]];          // the four {111} planes (up to sign)
  /* N: surface normal. x, y: crystal directions drawn to the right and upwards when looking at the surface
     (x × y = N). The primary flat, where there is one, is at the bottom: its plane has the normal −y. */
  const WAFERS = {
    100: { name: '(100)', N: [1, 0, 0], x: [0, 1, -1], y: [0, 1, 1], flat: [0, -1, -1] },
    111: { name: '(111)', N: [1, 1, 1], x: [-1, -1, 2], y: [1, -1, 0], flat: [-1, 1, 0], assumedFlat: true },
    110: { name: '(110)', N: [1, 1, 0], x: [-1, 1, 0], y: [0, 0, 1], flat: null },
  };
  /* Flat lengths in mm ([T]; the 100 mm values also in [S]) and usual thickness in µm ([W] p. 4, [T]). notch: [T]. */
  const SIZES = {
    76: { D: 76.2, primary: 22.22, secondary: 11.18, t: 381, label: '76.2 mm (3 inch)' },
    100: { D: 100, primary: 32.5, secondary: 18, t: 525, label: '100 mm' },
    150: { D: 150, primary: 57.5, secondary: 37.5, t: 675, label: '150 mm' },
    200: { D: 200, notch: true, t: 725, label: '200 mm' },
    300: { D: 300, notch: true, t: 775, label: '300 mm' },
  };
  const NOTCH = { depth: 1.0, opening: 90 };                              // mm, degrees [T]
  /* Position of the secondary flat, degrees clockwise from the primary flat; null = no secondary flat [W] Fig. 16. */
  const SECONDARY = { p100: 90, n100: 180, p111: null, n111: 45 };
  /** Which wafer does a pair of flats mean? angle: clockwise from the primary flat, null for a single flat. */
  function flatCode(angleCW) { const k = Object.keys(SECONDARY).find(q => SECONDARY[q] === angleCW); return k ? { type: k[0], wafer: k.slice(1) } : null; }
  /** Chord geometry of a flat of length L on a wafer of diameter D (mm): half-angle (°) and depth of the cut. */
  function flatGeometry(D, L) { const R = D / 2; return { half: Math.asin(L / D) * DEG, sag: R - Math.sqrt(R * R - L * L / 4) }; }

  /** Trace of the plane with normal n on the surface of a wafer: direction N × n as a crystal vector, its angle
      on the drawing (0…180° from the x direction, counter-clockwise) and the tilt of the plane against the surface. */
  function trace(wafer, n) {
    const Wf = WAFERS[wafer], tilt = planeAngle(Wf.N, n);
    if (parallel(Wf.N, n)) return { parallel: true, tilt: 0, dir: null, ang: null };
    const t = cross(Wf.N, n), g = gcd(gcd(Math.round(t[0]), Math.round(t[1])), Math.round(t[2])) || 1;
    let ang = Math.atan2(dot(t, unit(Wf.y)), dot(t, unit(Wf.x))) * DEG;
    ang = ((ang % 180) + 180) % 180; if (ang > 180 - 1e-6) ang = 0;
    return { parallel: false, tilt, dir: t.map(c => Math.round(c) / g), ang };
  }
  /** Traces of the four {111} planes: [{ n, tilt, ang, dir }]; the plane parallel to the surface has no trace. */
  function traces111(wafer) { return F111.map(n => ({ n, ...trace(wafer, n) })); }
  /** Trace directions of {111} on the wafer: angs – all distinct directions on the drawing; steep – tilt of the
      steepest {111} planes; crossing – angle at which the traces of those steepest planes cross. */
  function traceSet(wafer) {
    const tr = traces111(wafer).filter(t => !t.parallel), steep = Math.max(...tr.map(t => t.tilt));
    const distinct = list => { const a = []; for (const t of list) if (!a.some(q => Math.abs(q - t.ang) < 1e-6)) a.push(t.ang); return a.sort((p, q) => p - q); };
    const angs = distinct(tr), st = distinct(tr.filter(t => Math.abs(t.tilt - steep) < 1e-6));
    let crossing = null;
    if (st.length > 1) { crossing = 180; for (let i = 0; i < st.length; i++) for (let j = i + 1; j < st.length; j++) { const d = Math.abs(st[i] - st[j]); crossing = Math.min(crossing, d, 180 - d); } }
    return { angs, steep, steepAngs: st, crossing };
  }
  /** Cross-section of the wafer cut at right angles to the trace of plane n. In the cut, u points to the right along
      the surface and the silicon is below. alpha: angle (0…180°) from +u down to the line in which the plane
      appears. walls: the {111} planes that stand edge-on in this cut and are not the surface itself. groove: the
      shape those planes leave under a mask opening – 'V' (two walls leaning towards each other), 'trench' (walls at
      90°) or null. */
  function section(wafer, n) {
    const Wf = WAFERS[wafer], tr = trace(wafer, n);
    if (tr.parallel) return { parallel: true, alpha: 0, walls: [], groove: null };
    const t = unit(cross(Wf.N, n)), w = unit(Wf.N), u = cross(t, w);
    const alphaOf = m => { let du = dot(m, w), dw = -dot(m, u); if (dw > 0 || (Math.abs(dw) < 1e-12 && du < 0)) { du = -du; dw = -dw; } return Math.atan2(-dw, du) * DEG; };
    const walls = F111.filter(m => Math.abs(dot(m, t)) < 1e-9 && !parallel(m, Wf.N)).map(m => ({ n: m, alpha: alphaOf(m), tilt: planeAngle(m, Wf.N) }));
    let groove = null;
    const lo = walls.filter(q => q.alpha < 90 - 1e-6), hi = walls.filter(q => q.alpha > 90 + 1e-6), up = walls.filter(q => Math.abs(q.alpha - 90) < 1e-6);
    if (lo.length && hi.length) groove = { kind: 'V', left: lo[0].alpha, right: hi[0].alpha, depthPerWidth: 1 / (1 / Math.tan(lo[0].alpha / DEG) - 1 / Math.tan(hi[0].alpha / DEG)) };
    else if (up.length) groove = { kind: 'trench' };
    return { parallel: false, alpha: alphaOf(n), walls, groove };
  }

  /** State of the page. o: { h, k, l, wafer: '100' | '110' | '111', type: 'p' | 'n', dia: key of SIZES }. */
  function state(o) {
    const n = [Math.round(o.h), Math.round(o.k), Math.round(o.l)], valid = norm(n) > 0, Wf = WAFERS[o.wafer], size = SIZES[o.dia];
    const base = { n, valid, Wf, size, a: A_SI, atomic: atomicDensity(), bond: bondLength(), ts: traceSet(o.wafer),
      secondary: Wf.flat && !size.notch ? SECONDARY[o.type + o.wafer] : null, hasFlats: !!Wf.flat && !size.notch };
    if (!valid) return base;
    const tr = trace(o.wafer, n), L = layers(n);
    return { ...base, prim: primitive(n), fam: family(n), is111: is111(primitive(n).n), d: spacing(n), allowed: allowed(n),
      onPlane: planeAtoms(n), areal: arealDensity(n), gaps: layerGaps(n), nLayers: L.length, cut: bondsCut(n).min,
      tilt: tr.tilt, tr, sec: section(o.wafer, n), cosT: Math.abs(dot(n, Wf.N)) / (norm(n) * norm(Wf.N)) };
  }

  return { A_SI, D220_NIST, A_NOTE, BOND_NOTE, BOND_ANGLE, KOH_RATIO, TMAH_RATIO, OX_RATIO_111_100, ORIENT_TOL,
    dot, cross, norm, unit, angle, planeAngle, primitive, parallel, is111, family,
    FCC, BASIS, cellAtoms, cellBonds, bondLength, atomicDensity,
    spacing, structureFactor, allowed, layers, layerGaps, planeAtoms, arealDensity, bondsCut, planePolygon, onPlane,
    F111, WAFERS, SIZES, NOTCH, SECONDARY, flatCode, flatGeometry, trace, traces111, traceSet, section, state };
}));
