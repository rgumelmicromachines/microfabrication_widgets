/* Physics model – cleanroom air: ISO classes of air cleanliness, gravitational settling of particles onto an open
   wafer, and the share of dies that stay free of particles (Poisson yield). Pure functions, usable in the browser
   and in Node tests. Concentrations in particles per m³, particle sizes in µm, speeds in m/s, wafer and die
   dimensions in mm, defect densities in cm⁻².

   SOURCES (each one opened and read for this page, December 2026; re-opened and compared in an independent check,
   which added [W1], [W2] and [BP])
   [I99] ISO 14644-1:1999(E), "Cleanrooms and associated controlled environments – Part 1: Classification of air
        cleanliness", full text as incorporated by reference into US regulations,
        https://law.resource.org/pub/us/cfr/ibr/inc/iso/iso.14644-1.1999.pdf
        3.2, eq. (1)   C_n = 10^N × (0,1/D)^2,08 : C_n the maximum permitted concentration (particles per m³ of air)
                       of particles equal to or larger than the considered size D (µm), "rounded to the nearest
                       whole number, using no more than three significant figures"; N the ISO classification
                       number, at most 9, intermediate numbers in steps of 0,1; 0,1 a constant in µm
        2.1.4 note 3   considered sizes (lower thresholds) from 0,1 µm to 5 µm
        Table 1        class limits for N = 1…9 at 0,1 / 0,2 / 0,3 / 0,5 / 1 / 5 µm
   [I15] ISO 14644-1:2015(E), second edition, "… Part 1: Classification of air cleanliness by particle
        concentration": the publisher's free preview (foreword to clause 5),
        https://cdn.standards.iteh.ai/samples/53394/b5d9892aab0b4683bfb17888f661d555/ISO-14644-1-2015.pdf
        Table 1        33 limits: the 37 of [I99] except four cells that are no longer given (ISO 1 at 0,2 µm;
                       ISO 2 at 0,5 µm; ISO 3 at 1 µm; ISO 5 at 5 µm – see the notes below). Notes: a – all concentrations
                       are cumulative; c – "not applicable … due to very high particle concentration"; d – "sampling
                       and statistical limitations for particles in low concentrations make classification
                       inappropriate"; e – sample collection limitations above 1 µm at low concentrations; g – ISO
                       Class 9 "only applicable for the in-operation state"
        4.3            "Particle number concentrations for different threshold sizes in Table 1 do not reflect
                       actual particle size and number distribution in the air and serve as criteria for
                       classification only."
        5.3            intermediate particle sizes "shall be derived from Formula (E.1)". Annex E is not in the
                       preview and was not read; eq. (1) of [I99] reproduces every entry of the 2015 table (checked
                       in tests/verify.js) and is used here.
   [K]  J. H. Kim, G. W. Mulholland, S. R. Kukuck, D. Y. H. Pui, "Slip correction measurements of certified PSL
        nanoparticles using a nanometer differential mobility analyzer (nano-DMA) for Knudsen number from 0.5 to 83",
        J. Res. Natl. Inst. Stand. Technol. 110 (2005) 31–54, https://nvlpubs.nist.gov/nistpubs/jres/110/1/j110-1kim.pdf
        eq. (1)        Stokes drag with slip: F_D = −3πμ v D_p / C(Kn), Kn = 2λ/D_p
        abstract       C = 1 + Kn·(α + β·exp(−γ/Kn)), α = 1.165, β = 0.483, γ = 0.997 (fit to their measurements,
                       expanded uncertainty 2–3 %)
        sec. 3.1       viscosity of air at 23 °C: μ = 1.83245 × 10⁻⁵ kg m⁻¹ s⁻¹ (Birge 1945, the reference value of
                       the paper)
        sec. 3.2       mean free path of air λ = 67.3 nm at 101.3 kPa and 23 °C
        Table 1        earlier fits in the same form, among them Allen and Raabe (1985, PSL spheres): α = 1.142,
                       β = 0.558, γ = 0.999. The fit of [K] covers Kn = 0.5 … 83; this page uses it down to
                       Kn = 0.027 (5 µm), where only α matters. With the constants of Allen and Raabe C differs by
                       0.6 % at 0.1 µm and by less than 0.5 % from 0.2 µm upwards.
        p. 31          particles of a few mean free paths "settle more rapidly than predicted by Stokes's law"
   [G]  NIST, CODATA values of the constants, https://physics.nist.gov/cgi-bin/cuu/Value?gn : standard acceleration
        of gravity 9.806 65 m s⁻² (exact).
   [T]  A. C. Tribble, B. Boyadjian, J. Davis, J. Haffner, E. McCullough, "Contamination control engineering design
        guidelines for the aerospace community", NASA Contractor Report 4740 (1996),
        https://ntrs.nasa.gov/citations/19960044619 (scanned copy read; pp. 3-20 and 3-21)
        eq. 3-28       FED-STD-209E: particles per ft³ = N_c·(0.5 µm/x)^2.2, N_c the class name (exponent 2.2, not
                       the 2.08 of ISO); p. 3-19: "Viscous drag will balance the fall of particles under the
                       influence of gravity, but over time more and more particles will fall out of the atmosphere
                       onto exposed surfaces."
        Table 3-5      FED-STD-209E: class 100 is 100 particles ≥ 0.5 µm per ft³ = 3 530 per m³ (classes 1 … 100 000
                       likewise, one decade each)
        eq. 3-29       fallout onto a horizontal surface, an empirical fit to cleanrooms (after O. Hamberg,
                       J. Environ. Sci., May/June 1982, pp. 15–20, not opened): dN(5 µm, t)/dt = c·p·Ñ_c^0.773 with
                       Ñ_c the number of particles > 5 µm per ft³ of air and dN/dt the particles > 5 µm settled per
                       ft² per day (c = 1; c = 1.076 for particles per 0.1 m² per day)
        Table 3-6      p = 28 510 (still or low-velocity air, < 15 air changes/h), 2 851 (normal cleanroom, 15–20 air
                       changes/h), 578 (laminar flow bench, air velocity > 90 ft/min). The last digit of 578 is
                       blotted in the scan (the text layer has "57_"); enlarged 16 times it shows two closed loops,
                       an 8. No second print of the number was found; a last digit off by 5 moves the result by 1 %.
        Fig. 3-15      the fit with its "+95%", "+68%", "-68%" and "-95%" lines. Measured on the scan, the 95 % lines
                       lie a factor of about 10 above and below the mean (so 28 510 is the +95 % line) and the 68 %
                       lines a factor of 2.4 to 3.1. The -68 % line, which Hamberg recommends for laminar flow
                       ([BP]), therefore stands for p of about 900 to 1 200, not 578. The same holds for the figure
                       of [BP] (-68 % line at N_c = 1: about 960). The table and the figures of the report
                       disagree by a factor of 1.7; HAMBERG_P.laminar keeps the printed 578, and the page says so.
        Table 3-5      the tabulated limits of FED-STD-209E follow the exponent 2.2 only approximately (class 1 000:
                       7.00 per ft³ at 5 µm, eq. 3-28 gives 6.3); the report itself says "approximated by".
        p. 3-20        "Air quality in operational cleanrooms is generally well below maximum."
   [BP] L. E. Bareiss, R. M. Payton, H. A. Papazian, "Shuttle/Spacelab contamination environment and effects
        handbook", NASA Contractor Report 3993 (1986), https://ntrs.nasa.gov/citations/19870009168 (scanned copy,
        pp. 2-46 to 2-49)
        eq. 2.2-2      Hamberg's regression: n = 2.851 × 10³·N_c^0.773, n the particles > 5 µm settled per ft² in
                       24 h, N_c the particles > 5 µm per ft³ of air – "the mean curve" of the data
        p. 2-47        Hamberg's recommendation: the mean for conventional cleanrooms with 15 to 20 air changes per
                       hour; "the maximum 95 percent confidence limits" for rooms with far fewer air changes,
                       approaching still air; "the minimum 68 percent confidence limits" for rooms with directional
                       velocities near 90 ft/min. So the p of [T] for still air and for the laminar flow bench are
                       confidence limits of one regression, not separate measurements.
        Fig. 2.2-22    measured on the scan at N_c = 1: mean about 2.8 × 10³, upper 95 % limit about 3.0 × 10⁴,
                       lower 68 % limit about 9.6 × 10², lower 95 % limit about 2.6 × 10²
   [W1] W. Whyte, K. Agricola, M. Derks, "Airborne particle deposition in cleanrooms: Deposition mechanisms", Clean
        Air and Containment Review 24 (2015) 4–9; copy of the Glasgow University repository (eprints.gla.ac.uk/111678)
        as archived at https://web.archive.org/web/20240331063120/http://eprints.gla.ac.uk/111678/1/111678.pdf
        abstract       "The main mechanism for particles above about 0.5µm is gravitational settling. Turbulent
                       deposition and electrostatic attraction can also occur at all particle sizes, and for
                       particles below 0.5µm Brownian diffusion is important."
        p. 4           settling of spheres: about 0.0008 cm/s at 0.5 µm, 0.08 cm/s at 5 µm, 8 cm/s at 50 µm (Stokes
                       without slip; this model gives 0.00098 and 0.077 cm/s with slip)
        p. 5           the count that matters in a cleanroom is the cumulative one (all particles over a stated size)
   [W2] W. Whyte, K. Agricola, M. Derks, "Airborne particle deposition in cleanrooms: Relationship between deposition
        rate and airborne concentration", Clean Air and Containment Review 25 (2016) 4–10; copy of the Glasgow
        repository (eprints.gla.ac.uk/119091) as archived at
        https://web.archive.org/web/20240331063123/https://eprints.gla.ac.uk/119091/1/119091.pdf
        eq. 2          deposition rate = airborne concentration × deposition velocity
        p. 5           aerodynamic diameter: "the diameter of a sphere with a density of 1000kg/m³ that has the same
                       aerodynamic properties"; skin particles 1100 kg/m³, polyester of cleanroom garments
                       1380 kg/m³, "it is therefore reasonable to assume a density of 1200kg/m³ for airborne
                       particles found in cleanrooms"
        p. 5, 6        Hamberg's rule in SI units gives 230 380 particles ≥ 5 µm per m² and hour at the ISO 8 limit
                       of 29 300 per m³ (fallout5 here: 230 700) and a deposition velocity of 0.24 cm/s; Parasuraman
                       et al. (2012): 0.44 cm/s; Carr et al. (1994) measured 0.003 cm/s for the cumulative count
                       ≥ 0.3 µm during manufacture in a semiconductor cleanroom (neither paper was opened)
        Table 4        from the size distribution measured in their room (ISO 8, particles ≥ 5 µm) and Stokes' law
                       with 1200 kg/m³: 0.31 cm/s for the count ≥ 5 µm – 3.5 times the Stokes speed of a 5 µm sphere
                       of that density and 4.0 times settle(5) here, because the count holds larger particles too
        Table 5        deposition velocity of cumulative counts (cm/s): 0.0028 (≥ 0.3 µm), 0.0064 (≥ 0.5 µm),
                       0.29 (≥ 5 µm), 0.91 (≥ 10 µm), from one fit through their measurements (≥ 10 µm), the Stokes
                       calculation, Hamberg, Parasuraman and Carr; the value for ≥ 0.5 µm is an interpolation
        p. 9, 10       the values hold for an ISO 8 room; for ≥ 5 µm 1.7 times more in ISO 7, 3 times in ISO 6,
                       5 times in ISO 5; those for ≥ 0.3 and ≥ 0.5 µm "can be applied to a range of cleanroom classes"
   [B]  Yu. I. Bogdanov, N. A. Bogdanova, A. V. Rudnev, "Multilevel clustering fault model for IC manufacture",
        arXiv:physics/0310012 (2003), sec. 2 – a review of the yield formulas with their original references
        eq. (3)        Poisson yield Y = e^(−λ), λ the mean number of faults per chip
        eq. (7)        Murphy's formula (triangular spread of λ): Y = ((1 − e^(−λ0))/λ0)²
        eq. (9)        Seeds' formula (exponential spread): Y = 1/(1 + λ0)
        eq. (17)       negative binomial (gamma spread; Okabe et al. 1972, Stapper 1973): Y = (1 + λ0/a)^(−a); the
                       cluster parameter a typically 0.3 to 7; for a above 4 or 5 the formula is close to eq. (3)
        The originals (B. T. Murphy, Proc. IEEE 52 (1964) 1537; R. B. Seeds 1967; C. H. Stapper, IEEE Trans. Electron
        Devices 20 (1973) 655) were not opened.
   [Y]  International Technology Roadmap for Semiconductors, 2013 edition, "Yield Enhancement",
        https://www.semiconductors.org/wp-content/uploads/2018/08/2013Yield.pdf : "critical particle size (the size
        of particles which are thought to be detrimental to wafer yield)"; cleanrooms of "class 4 or class 5 to ISO
        14644-1", mini-environments of class 1; electrostatic attraction as a deposition mechanism; particles harm
        "not … by their physical size" alone "but also by their chemical composition". No rule that ties the critical
        size to the feature size is in the text of the chapter (its tables were not read), so the page states none.
   Not opened (no open copy): B. Y. H. Liu, K. Ahn, "Particle deposition on semiconductor wafers", Aerosol Sci.
   Technol. 6 (1987) 215–224 (bibliographic data from Crossref) – named by [W1] among the studies of the deposition
   of particles of 1 µm and smaller in semiconductor manufacturing; the kind of source one would need below 0.3 µm.

   THE MODEL
   (1) Air: C(N, D) = 10^N·(0.1/D)^2.08 per m³ ([I99] eq. 1), for N = 1…9 and D = 0.1…5 µm. The page offers the
       six sizes of Table 1 and round sizes between them (SIZE_STEPS; [I15] 5.3 takes the limit at an intermediate
       size from the formula), and round open times from 1 min to 24 h (TIME_STEPS), so that every number of the
       standard's table and of the exercises can be set exactly.
   (2) Settling: weight = Stokes drag with slip ([K] eq. 1), derived here in one line:
           (π/6)·D³·ρ_p·g = 3πμ·v·D/C(Kn)   ⇒   v_s = ρ_p·g·D²·C(Kn)/(18μ)
   (3) Deposition onto a horizontal surface: flux J = C·v_s (particles per m² and second); on a wafer of area A in
       the time t the expected number is n = C·v_s·A·t, the defect density D0 = C·v_s·t.
   (4) Yield: each particle lands independently of the others, so the number on a die of area A_die is Poisson
       distributed with mean λ = D0·A_die, and the share of dies without a particle is Y = e^(−λ) ([B] eq. 3).
   (5) The wafer map is one random draw of exactly this process: particle i (i = 1, 2, …) is on the wafer once the
       expected number n has passed its arrival mark τ_i, the τ_i being a unit-rate Poisson process; positions are
       uniform over the wafer. The same marks are used for every setting of one "wafer number", so particles only
       ever appear as n grows. The wafer number is the seed of the generator. The offset of the seed (SEED_OFFSET)
       was picked so that wafer no. 1, the wafer of the tour, is a typical draw: its particle count and its counted
       yield lie within one standard deviation of the expectation in every state of the tour and of the exercises
       (the first offset tried gave a wafer that ran 3 to 3.6 standard deviations high). The other wafers are
       whatever their seeds give; the twenty together scatter around the expectation (tests/verify.js).

   ASSUMPTIONS (also on the page under "Model & limitations")
   - The air holds exactly the class limit at the considered size. Real rooms in operation are usually well below
     it ([T] p. 3-20), so the counts are those of a room at the edge of its class.
   - Every counted particle has the threshold size D (the smallest and slowest of those counted). A cumulative
     count also holds the larger, faster particles, so this is a lower bound even for gravity alone ([W2] Table 4:
     0.31 cm/s against 0.077 cm/s here for the count ≥ 5 µm in their room). For the same reason the results for two
     sizes do not add up: the particles ≥ 5 µm are part of those ≥ 0.5 µm, but the estimate for ≥ 0.5 µm treats
     them as 0.5 µm small.
   - The particle is a sphere of density ρ_p = 1000 kg/m³ – the convention of the aerodynamic diameter ([W2] p. 5),
     a stand-in for real particles; [W2] assume 1200 kg/m³ for the particles people shed. v_s is proportional to
     the density. Buoyancy in air is neglected (0.12 %), and so is the finite Reynolds number (2.5 × 10⁻⁴ at 5 µm).
   - Gravity only, in still air at 23 °C and 101.3 kPa (the conditions of [K]). Diffusion, turbulence, electrostatic
     attraction and the air flow of the room are left out. At 5 µm the empirical fallout of [T] is 0.6 to 2.8 times
     this estimate for a laminar flow bench, 3 to 14 times for a normal cleanroom and 28 to 137 times for still air
     (ISO 5 to 8; checked in tests/verify.js). The deposition velocities of [W2] Table 5 are 6.8 times v_s for the
     count ≥ 0.3 µm, 6.5 times for ≥ 0.5 µm and 3.8 times for ≥ 5 µm (ISO 8). Below 0.3 µm, where diffusion adds to
     gravity ([W1]), no number was opened: there the model is a lower bound of unknown distance.
   - The wafer lies face up, open to the room air; every particle that lands stays, and every one of them kills the
     die it lands on. Which size kills depends on the pattern; the page leaves that choice (the considered size D)
     to the reader.
   - Particles arrive independently and uniformly (Poisson). Clustered defects (scratches, splashes, a dirty chuck)
     give a higher yield than e^(−λ) at the same mean; [B] eqs. (7), (9), (17) are provided for exercises only.
   - The wafer is a full disc of 150 mm (no flat, no edge exclusion); dies are the complete squares of a grid whose
     lines pass through the wafer centre.
   - Eq. (1) is evaluated for every class and size, also where Table 1 of [I15] gives no limit (tabulated() returns
     null there and the page says so). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MFW_CLEAN = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // ------------------------------------------------------------------ ISO 14644-1
  const SIZES = [0.1, 0.2, 0.3, 0.5, 1, 5];                 // µm, the considered sizes of Table 1 [I99], [I15]
  const D_MIN = 0.1, D_MAX = 5, N_MIN = 1, N_MAX = 9;       // range of the classification [I99] 2.1.4
  const EXPONENT = 2.08, D_REF = 0.1;                       // [I99] eq. (1)
  /** Table 1 of the 2015 edition [I15]; null where the table gives a note (c, d, e) instead of a limit. */
  const TABLE_2015 = {
    1: [10, null, null, null, null, null],
    2: [100, 24, 10, null, null, null],
    3: [1000, 237, 102, 35, null, null],
    4: [10000, 2370, 1020, 352, 83, null],
    5: [100000, 23700, 10200, 3520, 832, null],
    6: [1000000, 237000, 102000, 35200, 8320, 293],
    7: [null, null, null, 352000, 83200, 2930],
    8: [null, null, null, 3520000, 832000, 29300],
    9: [null, null, null, 35200000, 8320000, 293000],
  };
  /** Cells that Table 1 of the 1999 edition [I99] still had and the 2015 edition dropped: [class, size, limit]. */
  const DROPPED_1999 = [[1, 0.2, 2], [2, 0.5, 4], [3, 1, 8], [5, 5, 29]];

  /** Maximum permitted concentration (particles per m³) of particles ≥ D µm in ISO class N, unrounded [I99] eq. (1). */
  const limit = (N, D) => 10 ** N * (D_REF / D) ** EXPONENT;
  /** The same as the standard prints it: nearest whole number, no more than three significant figures. */
  const limitRounded = (N, D) => { const c = limit(N, D); return c >= 100 ? Number(c.toPrecision(3)) : Math.round(c); };
  /** Entry of Table 1 [I15] for an integer class and one of the six sizes, or null. */
  const tabulated = (N, D) => { const i = SIZES.findIndex(s => Math.abs(s - D) < 1e-9), row = TABLE_2015[N]; return row && i >= 0 ? row[i] : null; };
  /** Sizes between which Table 1 [I15] gives limits for class N: [smallest, largest] in µm. */
  const span = N => { const row = TABLE_2015[Math.round(N)] || [], s = SIZES.filter((_, i) => row[i] !== null); return [s[0], s[s.length - 1]]; };
  const inSpan = (N, D) => { const [a, b] = span(N); return D >= a * (1 - 1e-9) && D <= b * (1 + 1e-9); };
  /** Why Table 1 [I15] has no limit there: 'high' (note c) or 'low' (notes d, e); '' inside the span. */
  const gap = (N, D) => (inSpan(N, D) ? '' : D < span(N)[0] ? 'high' : 'low');
  /** Cleanest integer class whose limit a measured concentration c (particles ≥ D per m³) still meets; null above ISO 9. */
  const classOf = (c, D) => { for (let N = N_MIN; N <= N_MAX; N++) if (limit(N, D) >= c) return N; return null; };
  /** Class name of FED-STD-209E with the same limit at 0.5 µm: particles ≥ 0.5 µm per ft³ [T] Table 3-5; null outside 1 … 100 000. */
  const fed209 = N => (Number.isInteger(N) && N >= 3 && N <= 8 ? 10 ** (N - 3) : null);
  const M3_PER_FT3 = 1 / 35.3;                              // [T] Table 3-5: 100 per ft³ = 3 530 per m³

  // ------------------------------------------------------------------ what the sliders offer (choices of the page)
  /** Considered sizes (µm): the six of Table 1 and round sizes between them. */
  const SIZE_STEPS = [0.1, 0.15, 0.2, 0.3, 0.4, 0.5, 0.7, 1, 1.5, 2, 3, 4, 5];
  /** Times the wafer lies open (minutes): round values from 1 min to 24 h. */
  const TIME_STEPS = [1, 2, 3, 4, 5, 6, 8, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240, 360, 480, 720, 1440];
  /** Value at position i of such a list. Between two positions (the figure glides from one to the next) the
      geometric mean weighted by the fraction, so a whole position gives the listed value exactly. */
  const stepValue = (list, i) => {
    const k = Math.min(list.length - 1, Math.max(0, i)), a = Math.floor(k), f = k - a;
    return f < 1e-9 ? list[a] : list[a] * (list[a + 1] / list[a]) ** f;
  };
  /** Position of the value x in such a list, −1 if it is not one of the offered values. */
  const stepIndex = (list, x) => list.findIndex(s => Math.abs(s - x) <= 1e-9 * s);

  // ------------------------------------------------------------------ settling
  const SLIP = { alpha: 1.165, beta: 0.483, gamma: 0.997 }; // [K] abstract
  const MFP = 67.3e-9;                                      // m, mean free path of air at 101.3 kPa and 23 °C [K] sec. 3.2
  const MU = 1.83245e-5;                                    // kg m⁻¹ s⁻¹, viscosity of air at 23 °C [K] sec. 3.1
  const G = 9.80665;                                        // m/s², standard acceleration of gravity [G]
  const RHO_P = 1000;                                       // kg/m³, ASSUMED particle density (unit-density sphere)
  /** Slip correction factor C(Kn) for a particle of diameter D µm in air [K]. */
  const slip = D => { const Kn = 2 * MFP / (D * 1e-6); return 1 + Kn * (SLIP.alpha + SLIP.beta * Math.exp(-SLIP.gamma / Kn)); };
  /** Terminal settling speed (m/s) of a sphere of diameter D µm and density rho in still air: weight = [K] eq. (1). */
  const settle = (D, rho = RHO_P) => rho * G * (D * 1e-6) ** 2 * slip(D) / (18 * MU);
  /** Particles ≥ D landing per m² and second by gravity from air at the limit of class N. */
  const flux = (N, D) => limit(N, D) * settle(D);

  // ------------------------------------------------------------------ empirical fallout of particles > 5 µm [T]
  const HAMBERG_P = { still: 28510, normal: 2851, laminar: 578 };          // [T] Table 3-6
  const HAMBERG_ROOM = { still: 'still or low-velocity air (< 15 air changes/h)', normal: 'normal cleanroom (15–20 air changes/h)', laminar: 'laminar flow bench (> 90 ft/min)' };
  /** Fallout of particles > 5 µm in particles per m² and day from air with c5 such particles per m³ [T] eq. 3-29
      (c = 1.076 gives particles per 0.1 m² per day). */
  const fallout5 = (c5, room) => 10 * 1.076 * HAMBERG_P[room] * (c5 * M3_PER_FT3) ** 0.773;

  // ------------------------------------------------------------------ yield [B]
  /** Mean number of particles ≥ D µm on a die of edge a (mm) after tMin minutes in air at the limit of class N. */
  const perDie = (N, D, tMin, a) => flux(N, D) * tMin * 60 * 1e-4 * a * a / 100;
  const yPoisson = lam => Math.exp(-lam);
  const yMurphy = lam => (lam < 1e-9 ? 1 : ((1 - Math.exp(-lam)) / lam) ** 2);
  const ySeeds = lam => 1 / (1 + lam);
  const yNegBin = (lam, a) => (1 + lam / a) ** -a;

  // ------------------------------------------------------------------ wafer and dies
  const WAFER_D = 150;                                      // mm, the wafer of the figure (a choice, see ASSUMPTIONS)
  const WAFER_AREA = Math.PI * (WAFER_D / 2) ** 2;          // mm²
  /** Complete square dies of edge a (mm) on a grid through the wafer centre: [[i, j], …], die (i, j) spans
      i·a … (i + 1)·a by j·a … (j + 1)·a. */
  function dieGrid(a) {
    const R = WAFER_D / 2, n = Math.ceil(R / a), q2 = (R / a) ** 2, out = [];
    for (let j = -n; j < n; j++) for (let i = -n; i < n; i++) {
      const fx = Math.max(Math.abs(i), Math.abs(i + 1)), fy = Math.max(Math.abs(j), Math.abs(j + 1));
      if (fx * fx + fy * fy <= q2 * (1 + 1e-12)) out.push([i, j]);
    }
    return out;
  }

  // seeded random numbers (Mulberry32): the same wafer number always gives the same wafer
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const M_SIM = 20000;                                      // particles kept per wafer; beyond that see waferMap
  const SEED_OFFSET = 511;                                  // picked: wafer no. 1 is a typical draw, see THE MODEL (5)
  const sets = new Map();
  /** Particle sequence of wafer number `seed`: arrival marks tau (unit-rate Poisson process, in units of the expected
      number on the wafer) and positions x, y in units of the wafer radius, uniform over the disc. */
  function particleSet(seed) {
    seed = Math.round(seed);
    if (sets.has(seed)) return sets.get(seed);
    const r = rng(seed * 7919 + SEED_OFFSET), tau = new Float64Array(M_SIM), x = new Float32Array(M_SIM), y = new Float32Array(M_SIM);
    let t = 0;
    for (let i = 0; i < M_SIM; i++) {
      t += -Math.log(1 - r()); tau[i] = t;
      const rad = Math.sqrt(r()), th = 2 * Math.PI * r();
      x[i] = rad * Math.cos(th); y[i] = rad * Math.sin(th);
    }
    const s = { tau, x, y };
    if (sets.size > 40) sets.clear();
    sets.set(seed, s);
    return s;
  }
  /** One exponential variate per die and wafer, for the particles beyond the stored sequence. */
  const dieClock = (seed, i, j) => -Math.log(1 - rng((Math.imul(Math.round(seed), 73856093) ^ Math.imul(i, 19349663) ^ Math.imul(j, 83492791)) >>> 0)());
  /** The wafer after an expected number nbar of particles has landed: dies of edge a (mm), wafer number seed.
      Returns { K, over, dies: [{ i, j, hits, dead }], n, good, yield }. K is the number of particles of the stored
      sequence that are on the wafer. If nbar exceeds the sequence (20 000 particles), `over` is true and each die is
      also hit with the Poisson probability of the remaining expected number (an independent increment, so the
      statistics stay exact). */
  function waferMap(nbar, a, seed) {
    const s = particleSet(seed), R = WAFER_D / 2, n = Math.ceil(R / a), w = 2 * n, counts = new Int32Array(w * w);
    let lo = 0, hi = M_SIM;                                 // K = number of marks ≤ nbar
    while (lo < hi) { const m = (lo + hi) >> 1; if (s.tau[m] <= nbar) lo = m + 1; else hi = m; }
    const K = lo, k = R / a;
    for (let p = 0; p < K; p++) { const i = Math.floor(s.x[p] * k), j = Math.floor(s.y[p] * k); if (i >= -n && i < n && j >= -n && j < n) counts[(j + n) * w + i + n]++; }
    const over = K >= M_SIM, extra = over ? (nbar - s.tau[M_SIM - 1]) * a * a / WAFER_AREA : 0;
    let good = 0;
    const dies = dieGrid(a).map(([i, j]) => {
      const hits = counts[(j + n) * w + i + n], dead = hits > 0 || (extra > 0 && extra >= dieClock(seed, i, j));
      if (!dead) good++;
      return { i, j, hits, dead };
    });
    return { K, over, dies, n: dies.length, good, yield: dies.length ? good / dies.length : 0 };
  }

  /** Everything the page shows for class N, considered size D (µm), open time t (minutes), die edge a (mm) and
      wafer number seed. */
  function state(N, D, tMin, a, seed) {
    const c = limit(N, D), vs = settle(D), J = c * vs, t = tMin * 60;
    const nbar = J * (WAFER_AREA * 1e-6) * t;               // expected particles on the wafer
    const D0 = J * t * 1e-4;                                // per cm²
    const lam = D0 * a * a / 100;                           // per die (a in mm → cm²)
    return { c, cR: limitRounded(N, D), inSpan: inSpan(N, D), gap: gap(N, D), slip: slip(D), vs, fall1m: 1 / vs, J, nbar, D0, lam, yP: yPoisson(lam), map: waferMap(nbar, a, seed) };
  }

  return { SIZES, D_MIN, D_MAX, N_MIN, N_MAX, EXPONENT, D_REF, TABLE_2015, DROPPED_1999, limit, limitRounded, tabulated, span, inSpan, gap, classOf, fed209, M3_PER_FT3,
    SIZE_STEPS, TIME_STEPS, stepValue, stepIndex,
    SLIP, MFP, MU, G, RHO_P, slip, settle, flux, HAMBERG_P, HAMBERG_ROOM, fallout5, perDie, yPoisson, yMurphy, ySeeds, yNegBin,
    WAFER_D, WAFER_AREA, dieGrid, M_SIM, SEED_OFFSET, particleSet, waferMap, state };
}));
