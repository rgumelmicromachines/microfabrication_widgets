/* Physics model – stylus profilometry: what a contact profiler records when its diamond tip is drawn across a step,
   a trench or a line. Pure geometry: the tip and the sample are rigid, and the recorded height is the height of the
   tip's apex when the tip rests on the sample. Lengths in µm, angles in degrees unless a name says otherwise.

   SOURCES (each one opened and read for this page, December 2026)
   [V] J. S. Villarrubia, "Algorithms for scanned probe microscope image simulation, surface reconstruction, and tip
       estimation", J. Res. Natl. Inst. Stand. Technol. 102 (1997) 425–454, https://doi.org/10.6028/jres.102.030
       (open: https://nvlpubs.nist.gov/nistpubs/jres/102/4/j24vil.pdf). Read: secs. 1–4.
       sec. 3.1       the model of imaging: the tip is lowered until it first touches the surface; the position of its
                      apex is the recorded height. Contact without compression is a good approximation "at the size
                      scales large compared to 1 nm"
       eq. (1)        i(x') = −min over x of [t(x − x') − s(x)]: image i, specimen s, tip t (apex at height 0)
       eqs. (2)–(5)   the same as a dilation of the specimen by the reflected tip, i(x) = max over u of
                      [s(x − u) + p(u)], p(u) = −t(−u)
       eqs. (8)–(10)  the best reconstruction from an image and a known tip (erosion) is an upper bound of the
                      specimen: where the tip never touched, the surface cannot be recovered
   [N] T. V. Vorburger, J. Raja, "Surface Finish Metrology Tutorial", NISTIR 89-4088, National Institute of Standards
       and Technology (1990), https://nvlpubs.nist.gov/nistpubs/Legacy/IR/nistir89-4088.pdf . Read: sec. 4,
       "Measurement of surface profile" (printed pp. 53–57).
       p. 53          "According to international standards, a stylus may have an included angle of 60° or 90° and a
                      tip radius of curvature of 2, 5, or 10 µm"; the stylus "traces only an envelope of the actual
                      profile"; a profile with slopes steeper than 45° is likely to be misrepresented by a 90° stylus
       The international standard meant there was opened in the publisher's preview (pp. i–7 of 13):
       ISO 3274:1996, "Geometrical Product Specifications (GPS) – Surface texture: Profile method – Nominal
       characteristics of contact (stylus) instruments", https://cdn.standards.iteh.ai/samples/1916/912f64a3d66f4aacabf0f071abee090f/ISO-3274-1996.pdf
       cl. 4.1        "The ideal stylus shape is a cone with a spherical tip", tip radius 2 µm, 5 µm, 10 µm, cone
                      angle 60°, 90°; 60° applies if nothing else is specified
       cl. 4.2        nominal static measuring force 0,000 75 N (not used by the model)
       Whether a later standard has replaced it was not checked.
   [B] Bruker, "DektakXT Stylus Profiler" brochure, doc. B516 Rev. B2 (2014), specifications table on p. 8 (copy read:
       https://www.uottawa.ca/recherche-innovation/sites/g/files/bhrskd326/files/2022-03/DektakXT_Stylus_Profiler-Brochure.pdf )
                      stylus radius options from 50 nm to 25 µm; stylus force 1 to 15 mg (0.03 to 15 mg with the
                      low-force option); scan length 55 mm; vertical range 1 mm; vertical resolution 1 Å (at the
                      6.55 µm range); step height repeatability 4 Å, 1 sigma on steps ≤ 1 µm (30 scans using a
                      12.5 µm stylus)
       The earlier one-page specification sheet, B516 Rev. A1 (2011),
       https://mmrc.caltech.edu/DektakXT/Manuals/DektakXT%20specifications.pdf , has the same radii, force, scan
       length and range but another repeatability ("<5 Å, 1 sigma on 0.1 µm step"); the page uses Rev. B2.
   [A] M. Zecchino, "Dektak Stylus Capabilities: How to Choose the Correct Stylus for Any Application", application
       note AN526, Bruker (2010), 4 pp., all four read (scan:
       https://boisestate.edu/coen-imfl/wp-content/uploads/sites/690/2020/04/Dektak-Stylus-Capabilities-How-to-Choose-the-Correct-Stylus-for-Any-Application-AN526.pdf )
       p. 1           "The majority of tips terminate in a 45° cone with an end radius from 25 microns down to
                      0.2 microns." That the 45° is the included angle and not the half angle is said on the same
                      page: "Because Dektak tips have a 45 degree included angle, they are able to measure higher
                      aspect ratio trenches than other manufacturers' 60 degree tips."
       p. 2           standard tips, each drawn with a 45° cone: 25 µm and 12.5 µm (general purpose step height;
                      trenches "with an aspect ratio as large as 1:1"), 5 µm and 2.5 µm ("aspect ratios as large as
                      1.2:1"), 0.7 µm and 0.2 µm (recommended with the N-Lite low force sensor "for scratch-free
                      characterization of delicate samples such as gold or oxide films")
       p. 3           the 50 nm tip: "the end of a larger diameter stylus is etched with a focused ion beam to form
                      a sensitive, needle-like tip"; fig. 5 and the drawing beside it: "50nm radius, 1um high",
                      "30 degree cone angle"; it "must be used with the N-Lite low force sensor to avoid damage to
                      either the sample or the tip". The shape of the stylus above the needle is drawn in fig. 5
                      but has no dimensions. High-aspect-ratio tips (2 µm × 10 µm, 20 µm × 200 µm) for trenches
                      up to 10:1 are named there too; they are not cones and not on this page
       p. 4           "Always use the N-Lite option with sub-micron tips to avoid damaging the sample surface."
       The 1.2:1 of p. 2 is what the model gives for a bare 45° cone, 1/(2·tan 22.5°) = 1.207 (tests/verify.js).
   The angle between the {100} surface and a {111} wall, arctan √2 = 54.74°, is geometry of the cubic lattice
   (cos θ = 1/√3); it is the same constant as ANGLE in widgets/etching/model.js (compared in tests/verify.js).

   THE MODEL
   Tip: a cone with the included angle 2a that ends in a sphere of radius r, the sphere meeting the cone without a
   kink. Height of the tip surface above its apex at the lateral distance u (derived here from this shape):
       t(u) = r − √(r² − u²)                    for |u| ≤ r·cos a    (sphere)
       t(u) = r·(1 − sin a) + (|u| − r·cos a)/tan a   beyond             (cone)
   Sample: a trench or a line with flat levels and straight walls (vertical, or sloped by 54.74°), given as a polygon.
   Recorded trace [V eq. 1]: i(x) = max over q of [s(q) − t(q − x)]. For a polygon and a convex tip the maximum lies
   at a corner of the sample or where the sphere is tangent to a face, so it is evaluated exactly (no grid).

   ASSUMPTIONS (also on the page under "Model & limitations")
   - rigid tip and rigid sample, no stylus force: no indentation, no scratching, no bending of a soft film. [V] states
     that contact without compression holds for hard samples on scales well above 1 nm; a resist under a stylus
     force of several mg is not such a sample;
   - a perfect tip: exact sphere on an exact cone, not worn, not chipped, axis vertical;
   - two dimensions: the feature is a long straight trench or line crossed at a right angle. For a cone with a
     spherical end the section through the axis then decides the contact;
   - only styli that a source names are offered (STYLI below): the six standard tips of [A] with their 45° cone,
     the 50 nm needle of [A] with its 30° cone, and the styli of ISO 3274 (2, 5, 10 µm with a 60° or a 90° cone).
     Nothing in between: no free radius, no free cone angle;
   - the 50 nm needle is 1 µm high [A] and the stylus above it has no dimensions in [A]. The model has only the
     needle: for this tip the page limits the depth or height of the feature to 1 µm (the sample then never
     stands higher than 1 µm above the apex, so nothing above the needle can touch it) and says so;
   - no stylus force: [A] asks for the low-force sensor with every tip below 1 µm; the rigid model says nothing about
     scratching or about damage to the tip, and no contact pressure is computed;
   - the trace is ideal otherwise: levelled, no noise, no drift, no lateral sampling step, no dynamics (the stylus
     follows the surface at any scan speed and never lifts off);
   - walls are either vertical or a {111} facet at 54.74°; where two sloped walls of a trench meet above the asked
     depth, the trench is a V-groove of the depth (w/2)·tan 54.74° = w/√2. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MFW_PROF = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const RAD = Math.PI / 180;
  const WALL_111 = Math.atan(Math.SQRT2) / RAD;      // 54.7356°, angle between a {100} surface and a {111} wall (geometry)
  const R_STANDARD = [2, 5, 10];                     // µm, tip radii of the standard [N p. 53; ISO 3274 cl. 4.1]
  const CONE_ANGLES = [60, 90];                      // degrees, included angles of the standard [N p. 53; ISO 3274 cl. 4.1]
  const R_PROFILER = [25, 12.5, 5, 2.5, 0.7, 0.2];   // µm, standard tips of one step profiler [A p. 2]
  const CONE_PROFILER = 45;                          // degrees, included angle of those tips [A p. 1]
  const NEEDLE = { r: 0.05, cone: 30, height: 1 };   // µm, degrees, µm: the 50 nm tip of [A p. 3]
  /** Every stylus the page offers, each one named by a source: id, radius (µm), included cone angle (degrees),
      height (µm) up to which the tip has this shape, family. */
  const STYLI = [
    ...R_PROFILER.map((r, i) => ({ id: ['d25', 'd12', 'd5', 'd2', 'd07', 'd02'][i], r, cone: CONE_PROFILER, height: Infinity, family: 'profiler' })),
    { id: 'n50', r: NEEDLE.r, cone: NEEDLE.cone, height: NEEDLE.height, family: 'needle' },
    ...CONE_ANGLES.flatMap(cone => R_STANDARD.map(r => ({ id: `i${cone}_${r}`, r, cone, height: Infinity, family: 'roughness' }))),
  ];
  const R_RANGE = [0.05, 25];                        // µm, stylus radius options of one commercial profiler [B]
  const R_REFERENCE = 12.5;                          // µm, the stylus of the repeatability specification in [B]
  const FORCE_MG = [1, 15];                          // mg, stylus force [B]
  const STEP_REPEAT_NM = 0.4;                        // nm, step height repeatability, 1 sigma, steps ≤ 1 µm [B]
  const VERT_RESOLUTION_NM = 0.1;                    // nm, at the 6.55 µm range [B]
  const VERT_RANGE_UM = 1000;                        // µm [B]
  const SCAN_LENGTH_MM = 55;                         // mm [B]

  /** Tip: radius r (µm), included cone angle (degrees); height (µm) up to which the tip has this shape (the model
      itself takes the cone as endless: the caller keeps the feature below this height). */
  const tip = (r, cone, height = Infinity) => { const a = cone / 2 * RAD; return { r, cone, height, a, ut: r * Math.cos(a), zt: r * (1 - Math.sin(a)), cot: 1 / Math.tan(a) }; };
  /** Height of the tip surface above its apex at the lateral distance u. */
  function tipZ(T, u) {
    u = Math.abs(u);
    return u <= T.ut ? T.r - Math.sqrt(Math.max(0, T.r * T.r - u * u)) : T.zt + (u - T.ut) * T.cot;
  }
  /** Half-width of the tip at the height z above its apex (inverse of tipZ). */
  function tipHalf(T, z) {
    if (z <= 0) return 0;
    return z <= T.zt ? Math.sqrt(z * (2 * T.r - z)) : T.ut + (z - T.zt) / T.cot;
  }
  /** Steepest slope the tip can follow, degrees from the horizontal: that of its own flank. */
  const maxSlope = T => 90 - T.cone / 2;
  /** Largest depth-to-width ratio of a trench with vertical walls that a bare cone (r → 0) reaches: 1/(2·tan a). */
  const aspectLimit = cone => 1 / (2 * Math.tan(cone / 2 * RAD));

  /** Sample: kind 'trench' (opening w at the surface z = 0, depth h) or 'line' (top width w at z = h, foot at z = 0);
      wall in degrees from the horizontal (90 = vertical). Returns the polygon pts (left to right), the two levels,
      the real depth or height d (a V-groove is shallower than asked), the width of the lower flat (trench: bottom;
      line: none, lowFlat = Infinity) and the outer width. */
  function sample(kind, w, h, wall) {
    const run = wall >= 90 ? 0 : 1 / Math.tan(wall * RAD);            // horizontal run of a wall per unit of height
    if (kind === 'line') {
      const b = w / 2 + h * run;
      return { kind, w, h, wall, d: h, vgroove: false, top: h, low: 0, lowFlat: Infinity, highFlat: w, outer: 2 * b, inner: w,
        pts: [[-b, 0], [-w / 2, h], [w / 2, h], [b, 0]] };
    }
    const dV = run > 0 ? w / 2 / run : Infinity, d = Math.min(h, dV), vg = dV <= h;
    const b = vg ? 0 : w / 2 - d * run;
    return { kind, w, h, wall, d, vgroove: vg, top: 0, low: -d, lowFlat: 2 * b, highFlat: Infinity, outer: w, inner: 2 * b,
      pts: vg ? [[-w / 2, 0], [0, -d], [w / 2, 0]] : [[-w / 2, 0], [-b, -d], [b, -d], [w / 2, 0]] };
  }
  /** True height of the sample at x (at a vertical wall: the upper level). */
  function surfaceZ(S, x) {
    const P = S.pts, n = P.length;
    if (x <= P[0][0]) return P[0][1];
    if (x >= P[n - 1][0]) return P[n - 1][1];
    let z = -Infinity;
    for (let i = 0; i < n - 1; i++) {
      const [x0, z0] = P[i], [x1, z1] = P[i + 1];
      if (x < x0 || x > x1) continue;
      z = Math.max(z, x1 === x0 ? Math.max(z0, z1) : z0 + (z1 - z0) * (x - x0) / (x1 - x0));
    }
    return z;
  }
  /** Height of the tip's apex when the tip, at the scan position x, rests on the sample [V eq. 1], and the points
      of the sample it touches. Exact: corners of the polygon, and tangency of the sphere on each face. */
  function contact(S, T, x) {
    const P = S.pts, n = P.length, cand = [];
    const add = (q, z) => cand.push([q, z, z - tipZ(T, q - x)]);
    for (const [q, z] of P) add(q, z);
    // the two outer flats and every face between two corners
    if (x <= P[0][0]) add(x, P[0][1]);
    if (x >= P[n - 1][0]) add(x, P[n - 1][1]);
    for (let i = 0; i < n - 1; i++) {
      const [x0, z0] = P[i], [x1, z1] = P[i + 1];
      if (x1 === x0) continue;                                           // vertical wall: only its corners can touch
      const m = (z1 - z0) / (x1 - x0);
      if (Math.abs(m) >= T.cot) continue;                                // steeper than the flank: only its corners can touch
      const q = x + T.r * m / Math.sqrt(1 + m * m);                      // where the sphere has the slope of the face
      if (q >= x0 && q <= x1) add(q, z0 + m * (q - x0));
    }
    let z = -Infinity;
    for (const c of cand) z = Math.max(z, c[2]);
    const tol = 1e-9 * (1 + Math.abs(z) + T.r), pts = [];
    for (const c of cand) if (c[2] >= z - tol && !pts.some(p => Math.abs(p[0] - c[0]) < 1e-9 && Math.abs(p[1] - c[1]) < 1e-9)) pts.push([c[0], c[1]]);
    return { z, pts };
  }
  const trace = (S, T, x) => contact(S, T, x).z;

  /** The trace over [x0, x1] as arrays, n + 1 even samples plus the corners of the sample. */
  function profile(S, T, x0, x1, n = 400) {
    const xs = [];
    for (let i = 0; i <= n; i++) xs.push(x0 + (x1 - x0) * i / n);
    for (const [q] of S.pts) if (q > x0 && q < x1) xs.push(q);
    xs.sort((a, b) => a - b);
    return { x: xs, z: xs.map(x => trace(S, T, x)) };
  }

  /** What the trace says about the feature.
      dMeas   recorded depth (trench) or height (line): difference between the two levels of the trace
      err     (dMeas − d)/d
      reached the tip touches the lower level in the middle of the trench (always true for a line)
      lowMeas trench: width over which the trace lies on the bottom; line: width of the foot in the trace
      lowTrue the same width on the sample (trench: flat bottom; line: foot)
      edge    horizontal distance over which the trace passes from one level to the other at one edge */
  function measure(S, T) {
    const eps = 1e-9 * (1 + S.d);
    if (S.kind === 'line') {
      const half = S.outer / 2;
      // the trace leaves the substrate where the tip first touches the line: bisection outside the foot
      let a = half, b = half + tipHalf(T, S.d) + T.r + 1;
      for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (trace(S, T, m) > eps) a = m; else b = m; }
      const xb = (a + b) / 2;
      return { dMeas: trace(S, T, 0), d: S.d, err: (trace(S, T, 0) - S.d) / S.d, reached: true, lowMeas: 2 * xb, lowTrue: S.outer, edge: xb - S.w / 2, edgeTrue: half - S.w / 2 };
    }
    const dMeas = -trace(S, T, 0), reached = dMeas >= S.d - eps;
    let lowMeas = 0;
    if (reached && S.lowFlat > 0) {
      let a = 0, b = S.lowFlat / 2;
      if (trace(S, T, b) <= -S.d + eps) a = b;
      else for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (trace(S, T, m) <= -S.d + eps) a = m; else b = m; }
      lowMeas = 2 * a;
    }
    return { dMeas, d: S.d, err: (dMeas - S.d) / S.d, reached, lowMeas, lowTrue: S.lowFlat, edge: S.w / 2 - lowMeas / 2, edgeTrue: S.w / 2 - S.lowFlat / 2 };
  }
  /** Narrowest trench with vertical walls and the depth h whose bottom this tip touches. */
  const minWidth = (T, h) => 2 * tipHalf(T, h);
  /** Largest tip radius whose sphere touches the flat bottom (width b) of a trench with walls at the angle wall,
      for a cone whose flank is steeper than the wall: r = (b/2)/tan(wall/2). */
  const maxRadiusSloped = (b, wall) => b / 2 / Math.tan(wall / 2 * RAD);

  return { WALL_111, R_STANDARD, CONE_ANGLES, R_PROFILER, CONE_PROFILER, NEEDLE, STYLI, R_RANGE, R_REFERENCE, FORCE_MG, STEP_REPEAT_NM, VERT_RESOLUTION_NM, VERT_RANGE_UM, SCAN_LENGTH_MM,
    tip, tipZ, tipHalf, maxSlope, aspectLimit, sample, surfaceZ, contact, trace, profile, measure, minWidth, maxRadiusSloped };
}));
