/* Physics model – heteroepitaxy of Si₁₋ₓGeₓ on Si(001) at 300 K: lattice misfit, the strain and stress of a coherent
   (pseudomorphic) film, the equilibrium critical thickness for misfit dislocations, the metastable limit measured for
   low-temperature growth, and the equilibrium relaxation of a thicker film.
   Pure functions, usable in the browser and in Node tests. Thicknesses and lengths in nm, lattice parameters in Å,
   elastic constants in GPa, stress in GPa (tension positive), strain as a fraction, energy per area in J/m².
   x is the germanium fraction of the film.

   SOURCES (all opened and read for this model)
   [NSM]  Ioffe Institute, "New Semiconductor Materials" archive, pages "Silicon Germanium – Basic Parameters" and
          "– Mechanical Properties, Elastic Constants, Lattice Vibrations" (ioffe.ru/SVA/NSM/Semicond/SiGe), which
          tabulate F. Schäffler's data review (2001) and name the origin of each line:
            a(x) = 5.431 + 0.20x + 0.027x² Å at 300 K (Dismukes et al. 1964)
            C₁₁ = 165.8 − 37.3x GPa, C₁₂ = 63.9 − 15.6x GPa at 300 K (Schäffler 2001)
            [100] Poisson ratio ν₀ = C₁₂/(C₁₁ + C₁₂) = 0.278 − 0.005x; [100] Young's modulus
            Y₀ = (C₁₁ + 2C₁₂)(C₁₁ − C₁₂)/(C₁₁ + C₁₂) (Wortman & Evans 1965)
          The originals (Dismukes, Schäffler, Wortman & Evans) were not opened.
   [Ohring] M. Ohring, The Materials Science of Thin Films, Academic Press 1992, sec. 7.3.1, pp. 316–319 (scan on
          archive.org, item OhringMaterialScienceOfThinFilms):
            eq. 7-4  strain energy per area of the film  E_ε = 2μ(1+ν)/(1−ν)·ε²·d
            eq. 7-5  energy per area of the dislocation array  E_d = μb(f−ε)/(2π(1−ν))·ln(R₀/b + 1)
            eq. 7-6  strain that minimises the sum  ε* = b/(8π(1+ν)d)·ln(R₀/b + 1)
            eq. 7-7  critical thickness (ε* = f, R₀ = d_c)  d_c = b/(8π(1+ν)f)·ln(d_c/b + 1)   ("following Matthews")
                     Ohring prints the 1 inside the logarithm. [Zhmakin] eq. 1 and [Politi] ("the dislocation energy in
                     Matthews' paper corresponds to ln α = 1" in ln(αh/b)) both give ln(h/b) + 1; that form is used
                     here. With it and h = 13.5 nm the bracket is 4.55 instead of 3.58.
            p. 318   "in the region where d_c is approximately a few thousand angstroms, d_c ≈ b/2f"
            eqs. 7-8, 7-9  films grown at low temperature are not at equilibrium; equating the strain energy to the
                     energy per area of an isolated screw dislocation, μb²/(4πw)·ln(d/b), gives
                     d_c ≈ (1−ν)/(1+ν)·b²/(8πw f²)·ln(d_c/b), a fit to Bean's data for Si₁₋ₓGeₓ on Si "for the case
                     where w is arbitrarily chosen to be five [110] lattice spacings or ~19.6 Å" (Fig. 7-9). This is
                     the estimate of R. People and J. C. Bean, Appl. Phys. Lett. 47 (1985) 322; that letter and its
                     erratum (49 (1986) 229) are behind a paywall and were not opened.
   [Zhmakin] A. I. Zhmakin, "Strain relaxation models", arXiv:1102.5000 (2011; a review, not peer-reviewed), sec. 2:
            misfit-relieving part of the Burgers vector b₁ = b·sin α·sin β (α: angle between the glide plane and the
            interface normal, β: angle between dislocation line and Burgers vector); 60° dislocations on {111}:
            α = arctan(1/√2), β = π/3, so b₁ = b/2; 90° dislocations: α = β = π/2;
            E_tot = B·h·(f − b₁/p)² + (2/p)·E_d for two crossed arrays of spacing p, B = 2μ(1+ν)/(1−ν);
            eq. 1  E_d = μb²/(4π(1−ν))·(1 − ν cos²β)·[ln(ρh/b) + 1];
            eq. 2  (step and stacking-fault terms left out, ρ = 1)
                   h_c = b(1 − ν cos²β)·[ln(h_c/b) + 1] / (8π(1+ν)·sin α·sin β·f)
            With α = β = 90° this is Ohring's eq. 7-7 with the 1 outside the logarithm.
   [Politi] P. Politi, G. Grenet, A. Marty, A. Ponchet, J. Villain, "Instabilities in crystal growth by atomic or
            molecular beams", Phys. Rep. 324 (2000) 271 (peer-reviewed review; read as the preprint
            arXiv:cond-mat/9906289, sec. VIII B, eqs. 121–124):
            eq. 121  U = E·b²(1 − ν cos²β)/(8π(1 − ν²))·ln(αh/b) per length of a dislocation at the interface
            eq. 123  energy gained from the film: −E/(1 − ν)·f·h·b·sin β·cos φ
            eq. 124  (no step, no stacking fault)  h_c = b(1 − ν cos²β)·ln(αh_c/b) / (8π(1+ν)·sin β·cos φ·f)
            with β = 60° and φ = 54.7° (angle between glide plane and surface) for a/2⟨110⟩ on {111}: sin β·cos φ = ½.
            The same equation as [Zhmakin] eq. 2. α is "controversial": 0.6 to 2.0 in estimates, "often taken equal
            to 4" for Si–Ge, e (ln α = 1) in Matthews' expression, which is the choice made here.
   [Houghton] D. C. Houghton, C. J. Gibbings, C. G. Tuppen, M. H. Lyons, M. A. G. Halliwell, Appl. Phys. Lett. 56
            (1990) 460 (only the abstract was read): MBE films with 0 < x < 0.15 annealed at 750 or 900 °C relax
            abruptly at a critical thickness that the Matthews–Blakeslee curve for 60° a/2⟨110⟩ dislocations fits,
            x_e = (0.55/h_e)·ln(4h_e/b), h_e in nm, b ≈ 0.4 nm. This model: 75.5, 32.5, 19.6 nm at x = 0.05, 0.10,
            0.15; that curve: 72.4, 31.7, 19.3 nm.
   [Fiory] A. T. Fiory, J. C. Bean, L. C. Feldman, I. K. Robinson, J. Appl. Phys. 56 (1984) 1227: misfit
            f = (b − a)/a "up to 4.2 %"; tetragonal distortion of a commensurate film ε_T = (1+ν)/(1−ν)·f (eq. 2);
            ν = 0.280 (Si), 0.273 (Ge); coherency strain energy per area 2(1+ν)μf²h/(1−ν); Table I (x = 0.5).
   [Bean]  J. C. Bean, L. C. Feldman, A. T. Fiory, S. Nakahara, I. K. Robinson, J. Vac. Sci. Technol. A 2 (1984) 436:
            molecular-beam epitaxy on Si(100) at 5 Å/s, at 400 to 750 °C, films of 100, 500, 1000 and 2500 Å;
            "a Ge₀.₂Si₀.₈ film will grow commensurately on Si to 2500 Å, a Ge₀.₅Si₀.₅ film will grow commensurately
            only to 100 Å"; smooth growth of every composition only below about 575 °C, islands above (Fig. 1).
            A growth temperature is named only for the 1000 Å films of Figs. 3 and 4 (550 °C: x = 0.1 and 0.2 without
            dislocations, x = 0.5 and 1.0 with) and not for the films of the strain measurements (Fig. 7; [Fiory]
            Fig. 2, Table I). [Fiory] finds no dependence of the strain on growth temperature for x ≤ 0.2. That the
            critical-thickness data belong to 550 °C is the usual reading (People & Bean, not opened).
   [Ulyanenkova] T. Ulyanenkova et al., J. Appl. Cryst. 46 (2013) 898 (open access): Si₀.₄Ge₀.₆ on Si(100) grown by
            reduced-pressure CVD at 723 K: 2–6 nm fully strained, 29 nm beginning to relax ("relaxation degree is
            equal to 3%"), 50–200 nm partly relaxed;
            60° a/2⟨110⟩ misfit dislocations; Matthews–Blakeslee critical thickness "≈ 2.5 nm" for this film.

   ASSUMPTIONS (also on the page under "Model & limitations")
   - Elastically isotropic formulas for the dislocation energy with ν = ν₀(x) of the film; the same elastic constants
     in film and substrate (as [Ohring] and [Zhmakin] assume); core parameter ρ = 1 and outer cut-off radius equal to
     the film thickness.
   - Misfit dislocations are of the 60° type with b = a(x)/√2 (the a/2⟨110⟩ vector of the film), in two crossed arrays.
   - Stress and stored energy use the biaxial modulus of the (001) plane, M = Y₀/(1 − ν₀) = C₁₁ + C₁₂ − 2C₁₂²/C₁₁
     (the two [NSM] formulas combined; the same expression as in widgets/stress/model.js).
   - The metastable limit is Ohring's eq. 7-9 with w = 1.96 nm, a one-parameter fit to films grown by molecular-beam
     epitaxy (the growth temperature of the fitted films is not given in the sources read, see [Bean]). It is not a
     law of nature: hotter growth or an anneal moves the real limit down towards the
     equilibrium value. The model has no temperature and no time.
   - A film beyond the metastable limit, and an annealed film beyond the equilibrium limit, are given the equilibrium
     relaxation (the strain of eq. 7-6 in its 60° form). Real films need not be there: [Fiory] Table I gives, for
     x = 0.5, an in-plane lattice parameter 1.25 % above silicon at 50 nm (64 % of the misfit; this model: 86 %) and
     1.95 % at 100 nm (99 %; this model: 92 %). The 29 nm film of [Ulyanenkova] (x = 0.6) had relaxed by 3 %; this
     model, which puts it beyond the metastable limit of 10 nm, gives 83 %.
   - Lattice parameter and elastic constants at 300 K; the thermal-expansion difference between growth temperature and
     room temperature is left out.
   - Flat film: islanding, which Bean et al. observe for Ge-rich films above about 575 °C, is not modelled. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MFW_EPI = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const A0 = 5.431, A1 = 0.20, A2 = 0.027;              // a(x) in Å [NSM, Dismukes 1964]
  const C11 = [165.8, -37.3], C12 = [63.9, -15.6];      // GPa, linear in x [NSM, Schäffler 2001]
  const W_PB = 1.96;                                    // nm, width in eq. 7-9 [Ohring p. 319]
  const ALPHA60 = Math.atan(1 / Math.SQRT2), BETA60 = Math.PI / 3;   // 60° dislocation on {111} [Zhmakin sec. 2]
  const X_MAX = 0.9;                                    // above x ≈ 0.98 eq. 7-9 has no solution (see hcMeta)

  /** Lattice parameter of relaxed Si₁₋ₓGeₓ (Å). */
  const lattice = x => A0 + A1 * x + A2 * x * x;
  /** Misfit to silicon, f = (a_film − a_Si)/a_Si (positive: the film is compressed in the plane) [Fiory]. */
  const misfit = x => (lattice(x) - A0) / A0;
  /** Germanium fraction for a given misfit (inverse of misfit). */
  const xOfMisfit = f => (-A1 + Math.sqrt(A1 * A1 + 4 * A2 * A0 * f)) / (2 * A2);
  const c11 = x => C11[0] + C11[1] * x, c12 = x => C12[0] + C12[1] * x;
  /** Poisson ratio along [100], ν₀ = C₁₂/(C₁₁ + C₁₂) [NSM]. */
  const nu = x => c12(x) / (c11(x) + c12(x));
  /** Biaxial modulus of the (001) plane (GPa), Y₀/(1 − ν₀). */
  const biaxial = x => c11(x) + c12(x) - 2 * c12(x) * c12(x) / c11(x);
  /** Length of the Burgers vector a/2⟨110⟩ of the film (nm). */
  const burgers = x => lattice(x) / Math.SQRT2 / 10;
  /** Strain of the film normal to the interface, relative to its own relaxed lattice, for the in-plane strain −eps. */
  const strainPerp = (x, eps) => 2 * nu(x) / (1 - nu(x)) * eps;
  /** Tetragonal distortion (a⊥ − a∥)/a of a film with the in-plane strain −eps: (1+ν)/(1−ν)·eps [Fiory eq. 2]. */
  const tetragonal = (x, eps) => (1 + nu(x)) / (1 - nu(x)) * eps;
  /** In-plane stress of the film (GPa, compression negative) for the in-plane strain −eps. */
  const stress = (x, eps) => -biaxial(x) * eps;
  /** Elastic energy stored per area (J/m²) in a film of thickness h (nm) with the in-plane strain eps: M·ε²·h
      [Ohring eq. 7-4 with 2μ(1+ν)/(1−ν) = M]. */
  const energy = (x, h, eps) => biaxial(x) * 1e9 * eps * eps * h * 1e-9;

  /** Length (nm) that multiplies [ln(h/b) + 1]/f in the equilibrium condition [Zhmakin eq. 2]. Default: 60° dislocations. */
  function lineLength(x, alpha = ALPHA60, beta = BETA60) {
    const n = nu(x), cb = Math.cos(beta);
    return burgers(x) * (1 - n * cb * cb) / (8 * Math.PI * (1 + n) * Math.sin(alpha) * Math.sin(beta));
  }
  /** Larger root of h = K·(ln(h/b) + c), or NaN if there is none. */
  function solveLog(K, b, c) {
    // g(h) = K(ln(h/b) + c) − h has its maximum at h = K; no root if g(K) < 0
    if (K * (Math.log(K / b) + c) - K < 0) return NaN;
    let lo = K, hi = K * 4 + b;
    while (K * (Math.log(hi / b) + c) - hi > 0) hi *= 2;
    for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (K * (Math.log(m / b) + c) - m > 0) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }
  /** Equilibrium critical thickness (nm): above it misfit dislocations lower the energy [Ohring eq. 7-7 in the general
      form of Zhmakin eq. 2]. */
  const hcEq = (x, alpha, beta) => solveLog(lineLength(x, alpha, beta) / misfit(x), burgers(x), 1);
  /** Metastable limit (nm) of films as grown by MBE [Ohring eq. 7-9, w = 1.96 nm]. NaN above x ≈ 0.98, where
      the equation has no solution. */
  function hcMeta(x) {
    const n = nu(x), b = burgers(x), f = misfit(x);
    return solveLog((1 - n) / (1 + n) * b * b / (8 * Math.PI * W_PB * f * f), b, 0);
  }
  /** In-plane strain (magnitude) that minimises the energy of a film of thickness h: f below the critical thickness,
      K·[ln(h/b) + 1]/h above it [Ohring eq. 7-6, 60° form]. */
  function epsEq(x, h) {
    const f = misfit(x);
    return h <= hcEq(x) ? f : Math.min(f, lineLength(x) * (Math.log(h / burgers(x)) + 1) / h);
  }
  /** Equilibrium degree of relaxation, 1 − ε/f (0: coherent, 1: fully relaxed). */
  const relaxEq = (x, h) => 1 - epsEq(x, h) / misfit(x);
  /** Mean spacing (nm) of the misfit dislocations in each of the two arrays that take up the strain f − eps:
      p = b₁/(f − eps) with b₁ = b/2 for 60° dislocations [Zhmakin sec. 2]. Infinity for a coherent film. */
  const spacing = (x, eps) => { const d = misfit(x) - eps; return d > 1e-12 ? burgers(x) * Math.sin(ALPHA60) * Math.sin(BETA60) / d : Infinity; };

  /** State of a film of thickness h (nm) and germanium fraction x. annealed: taken to equilibrium.
      zone: 'stable' (below the equilibrium limit), 'meta' (between the two limits), 'relaxed' (beyond the metastable
      limit). R: degree of relaxation of the film as it is; eps: its in-plane strain (magnitude). */
  function film(x, h, annealed) {
    const f = misfit(x), he = hcEq(x), hm = hcMeta(x);
    const zone = h <= he ? 'stable' : h <= hm ? 'meta' : 'relaxed';
    const coherent = zone === 'stable' || (zone === 'meta' && !annealed);
    const eps = coherent ? f : epsEq(x, h), R = 1 - eps / f;
    return { x, h, f, he, hm, zone, coherent, eps, R, Req: relaxEq(x, h), a: lattice(x), b: burgers(x), nu: nu(x), M: biaxial(x),
      aPar: A0 * (1 + f - eps),                                   // in-plane lattice parameter (Å): a_Si when coherent
      aPerp: lattice(x) * (1 + strainPerp(x, eps)),               // lattice parameter along the growth direction (Å)
      tetra: tetragonal(x, eps), sigma: stress(x, eps), energy: energy(x, h, eps), spacing: spacing(x, eps) };
  }

  return { A0, A1, A2, C11, C12, W_PB, ALPHA60, BETA60, X_MAX, lattice, misfit, xOfMisfit, nu, biaxial, burgers, strainPerp, tetragonal, stress, energy,
    lineLength, solveLog, hcEq, hcMeta, epsEq, relaxEq, spacing, film };
}));
