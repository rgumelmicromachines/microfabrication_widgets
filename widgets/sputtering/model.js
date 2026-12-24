/* Physics model – sputtering: how many target atoms one ion removes (the sputter yield Y), against the ion energy,
   the ion, the target material and the angle of incidence, and how fast a target erodes at a given ion current.
   Energies in eV, masses in u, lengths in Å, angles in degrees from the surface normal, current density in mA/cm²,
   erosion rate in nm/s. Usable in the browser and in Node tests.

   SOURCES (each one opened and read for this page, December 2026)
   [YT] Y. Yamamura, H. Tawara, "Energy dependence of ion-induced sputtering yields from monoatomic solids at normal
        incidence" (the cover's spelling; "monatomic" in the journal), report NIFS-DATA-23, National Institute for
        Fusion Science, Nagoya, March 1995, https://www.nifs.ac.jp/report/NIFS-DATA-023.pdf (scanned; read page by
        page). The journal version, At. Data Nucl. Data Tables 62 (1996) 149, was NOT opened; equation numbers below
        are those of the report.
        eq. (4)   reduced nuclear stopping, Thomas–Fermi:
                  s_n^TF(ε) = 3.441·√ε·ln(ε + 2.718) / [1 + 6.355·√ε + ε·(6.882·√ε − 1.708)]
        eq. (15)  Y(E) = 0.042 · Q(Z₂)·α*(M₂/M₁)/U_s · S_n(E) / (1 + Γ·k_e·ε^0.3) · [1 − √(E_th/E)]^s
        eq. (16)  Γ = W(Z₂) / (1 + (M₁/7)³)
        eq. (17)  α* = 0.249·(M₂/M₁)^0.56 + 0.0035·(M₂/M₁)^1.5   and   α* = 0.088·(M₂/M₁)^−0.15 + 0.165·(M₂/M₁).
                  The report prints the first line with "M₁ ≥ M₂" and the second with "M₁ ≤ M₂". Its own worked
                  example (§7, He → Au, M₂/M₁ = 48.75) uses the FIRST line and gets α* = 3.37, so the two conditions
                  are interchanged in print. This model follows the worked example: first line for M₂ ≥ M₁.
                  Two later texts from the same group, both opened, print it that way: the erratum sheet of report
                  NIFS-DATA-34 (T. Ono, T. Kawamura, K. Ishii, Y. Yamamura, April 1996, p. after the cover:
                  first line "M₁ ≤ M_k", second "M₁ ≥ M_k", with 0.088) and eq. (1.3) of [OKM], which quotes the
                  journal version and has 0.0875 in place of 0.088. With 0.0875 the two lines meet exactly at
                  M₁ = M₂ (0.2525); the yields of this page would change by less than 0.5 %. The report's 0.088 is kept.
        eq. (18)  E_th/U_s = 6.7/γ for M₁ ≥ M₂,  (1 + 5.7·(M₁/M₂))/γ for M₁ ≤ M₂
        eq. (19)  γ = 4·M₁·M₂/(M₁ + M₂)²   (energy transfer factor of an elastic head-on collision)
        eq. (20)  k_e = 0.079 · (M₁ + M₂)^(3/2) / (M₁^(3/2)·M₂^(1/2)) · Z₁^(2/3)·Z₂^(1/2) / (Z₁^(2/3) + Z₂^(2/3))^(3/4)
        eq. (21)  S_n(E) = 84.78 · Z₁·Z₂/(Z₁^(2/3) + Z₂^(2/3))^(1/2) · M₁/(M₁ + M₂) · s_n^TF(ε)
        eq. (22)  ε = 0.03255 / [Z₁·Z₂·(Z₁^(2/3) + Z₂^(2/3))^(1/2)] · M₂/(M₁ + M₂) · E(eV)
        Table 1   U_s (heat of sublimation, eV), Q, W and s for 34 targets; the twelve used here are copied below.
                  The captions of the graphs repeat Q, U_s, s and W (as a multiple of U_s) for every target; they
                  agree with Table 1 for eleven of the twelve. For molybdenum the captions say W = 0.45·U_s (3.07),
                  Table 1 has 2.39 (0.35·U_s). Table 1 is used; with 3.07 the yield would change by less than 1 %
                  for neon and by less than 0.1 % for the heavier ions.
        p. 10     "The sputtering data near the threshold energy region for some ion-target combinations cannot be
                  described by the present empirical formula".
        §7        worked example, 1 keV He → Au: ε = 0.0451, s_n = 0.318, k_e = 2.96, S_n = 19.15, Γ = 1.38,
                  α* = 3.37, γ = 0.07878, E_th = 54.0 eV, Y = 0.140 (the example takes M₂ = 195.1 for gold, which is
                  the mass of platinum; tests/verify.js repeats it with that number).
        Table 3   which ion–target pairs have measured data behind the fit: Ne, Ar, Kr and Xe ions on every target
                  used here (argon on Mo: 10 references, on Ta: 8, on W: 10).
   [OKM] T. Ono, T. Kenmotsu, T. Muramoto, "Simulation of the sputtering process", ch. 1 in D. Depla, S. Mahieu
        (eds.), Reactive Sputter Deposition, Springer Series in Materials Science 109, Springer 2008 (the publisher's
        sample pages were read: http://www2.ciando.com/img/books/extract/3540766642_lp.pdf). Eqs. (1.1)–(1.5) repeat
        the formula of [YT] from the journal version; p. 8: this formula and the revised Bohdansky formula "can
        represent experimental results within the errors of better than 30% in many cases"; p. 10: the angular
        formula, their eq. (1.6), "is acceptable for not-too-low energies, i.e., above 1 keV, though it is not correct
        for self-sputtering and for heavy projectiles with energies near the threshold energy".
   [MG] L. I. Maissel, R. Glang (eds.), Handbook of Thin Film Technology, McGraw-Hill 1970 (scan at
        https://archive.org/details/HandbookOfThinFilmTech, pages read as images).
        ch. 4 (L. I. Maissel), Table 2, p. 4-40: measured sputter yields in argon at 200, 600, 1000, 2000, 5000 and
                  10 000 eV, collected from Laegreid & Wehner (J. Appl. Phys. 32 (1961) 365) and, for the twelve
                  targets here, nine other papers (refs. 146–148, 150–154 and 157 of that chapter);
                  p. 4-41: "the actual numbers given in the table were usually obtained by reading off a curve. They
                  may therefore be in error by as much as 20%." → MEASURED below.
        ch. 3 (G. K. Wehner, G. S. Anderson), Table 1, p. 3-19: sputtering thresholds of Stuart & Wehner (J. Appl.
                  Phys. 33 (1962) 2345) for Ne, Ar, Kr and Xe ions, found by extrapolating the measured yield curve;
                  the text (p. 3-18): the thresholds "differ very little for different ions" and are "roughly 4 H"
                  (H the heat of sublimation) → MEAS_TH below.
                  p. 3-15: the yield "rises first exponentially, then linearly, then less than linearly, approaches a
                  flat maximum, and decreases again"; p. 3-17 and Fig. 4: yields rise with oblique incidence, and the
                  maximum is attributed to surface roughness; in Fig. 4 (200 eV mercury ions) molybdenum rises
                  more than sixfold, nickel and tungsten about twofold, platinum not at all. p. 3-34: a krypton discharge
                  with 5 mA/cm² of 1500 eV ions and Y = 2.2 on stainless steel sputtered 5000 Å/min, and a deposit of
                  1.6 mm grew in a 160 h run (checked in tests/verify.js).
        ch. 4, p. 4-15: "Less than 1% of the total applied power goes into the ejection of sputtered material and
                  secondary electrons. About 75% of the remaining, nonproductive power is dissipated as heat at the
                  cathode by the ions and energetic neutrals that strike it."
   [G]  M. W. Gorrilla, L. Brieda, M. R. Nakles, A. C. Barrie, "A fast method of fully characterizing sputtering
        angular dependence", AIAA paper 2008-5094, https://www.particleincell.com/files/papers/AIAA-2008-5094.pdf –
        prints the angular formula of Yamamura, Itikawa and Itoh (report IPPJ-AM-26, Nagoya 1983, which could NOT be
        opened) as its eqs. (1)–(8):
        (1) Y(θ)/Y(0) = cos^(−f)θ · exp[−Σ·(cos^(−1)θ − 1)]      (2) f = f_s·(1 + 2.5·(1 − ζ)/ζ)
        (3) Σ = f·cos θ_opt                                      (4) ζ = 1 − √(E_th-ang/E)
        (5) E_th-ang = 1.5·U_s/γ · [1 + 1.38·(M₁/M₂)^h]²,  h = 0.834 for M₂ > M₁, 0.180 for M₂ < M₁
        (7) θ_opt = 90° − 286·ψ^0.45
        (8) ψ = (a/R₀)^(3/2) · [Z₁·Z₂/(Z₁^(2/3) + Z₂^(2/3))^(1/2) · 1/E]^(1/2)
        Table 1 and text: Xe → Al at 220 eV with f_s = 1.8, a = 0.1052 Å, R₀ = 2.56 Å gives f = 7.84, Σ = 4.01
        (reproduced in tests/verify.js with that f_s; the model itself has 1.85 for aluminium, see ASSUMPTIONS). a is the Lindhard screening length of [YT] eq. (3),
        a = 0.4685·(Z₁^(2/3) + Z₂^(2/3))^(−1/2) Å, which gives the 0.1052 Å of the example.
        A conference paper is a secondary source for this formula. Two checks: (i) with these equations, R₀ = N^(−1/3)
        and one f_s for each target, the ratios Y(45°)/Y(0°) of the NPL tables for argon come out to 0.3 % at all
        five energies and for all twelve targets (tests/verify.js), so [NPL] used the same equations, eq. (5)
        included; (ii) M. Nakano, S. Hosoda, K. Nishiyama, Trans. Japan Soc. Aero. Space Sci. 58 (2015) 213 (opened),
        print eqs. (1)–(4) in the same form, but put the threshold of the normal-incidence formula into eq. (4).
   [O]  T. Ono et al., report NIFS-DATA-114, https://www.nifs.ac.jp/report/NIFS-DATA-114.pdf – only for the
        definition R₀ = N^(−1/3) (N the number density of target atoms) and the meaning of the factors of eq. (1).
   [NPL] M. P. Seah et al., National Physical Laboratory, "Sputter yield values",
        https://npl.co.uk/mass-spectrometry/secondary-ion/sputter-yield-values – tables of predicted yields for Ne,
        Ar and Xe ions at 0° and 45°, 500 eV to 10 keV (semi-empirical; the page states agreement with experiment
        "at the 10% level" for 34 elements and uses the equations of Yamamura, Itikawa and Itoh for 45°), and the
        sheet "Densities and Energies of Sublimation", from which the densities ρ below are taken. The yields at
        normal incidence are an independent check in tests/verify.js and are not in the model; the ratios of the
        45° and 0° tables for argon are what the constants f_s of the model were back-calculated from (ASSUMPTIONS).
        The six table PDFs (Ne, Ar, Xe at 0° and 45°, "Revision 27/5/05" and "30/11/2005") were opened again for that. The NPL equation builds on the older formula of
        Matsunami et al., which according to the page "appears better than the more recent formulation of Yamamura
        and Tawara"; the two sets of numbers are therefore not expected to agree closely.
   [C]  K. B. Cheney, E. E. Rogers, E. T. Pitkin, "Research on experimental evaluation of sputtering yield rates",
        report ARL 63-125, 1963 (DTIC AD0415285, copy at https://archive.org/details/DTIC_AD0415285), Appendix A,
        p. 83: measured yields of polycrystalline copper under 36–38.5 keV argon ions at five angles. The report
        counts the angle from the surface (90° = normal incidence; abstract and sec. II.C); converted here → MEAS_ANGLE.
   [W]  IUPAC Commission on Isotopic Abundances and Atomic Weights, "Standard Atomic Weights" (table of 2024),
        https://www.ciaaw.org/atomic-weights.htm – the masses below. Argon and silicon are given as intervals
        ([39.792, 39.963] and [28.084, 28.086]); 39.95 and 28.085 are used.
   Elementary charge and Avogadro constant: exact SI values.

   ASSUMPTIONS (also under "Model & limitations" on the page)
   – Normal-incidence yield: the fit formula [YT] is one curve through data of many laboratories; single data sets
     lie up to a factor of two from it (MEASURED against the curve: factor 0.50 to 1.60; the NPL tables: 0.53 to
     1.67 for Ne, Ar and Xe on the twelve targets). The extremes are Mo, Ta and W under argon: at 200 eV the curve
     is 0.50 to 0.67 times the handbook value, at 5 keV 1.44 to 1.60 times. At 5 keV the NPL tables are higher
     still (1.8 to 2.1 times the handbook; the curve is 0.67 to 0.84 times NPL). The curve is the fit of [YT] to the
     data sets they plot (their Figs. 171, 250 and 262: ten, eight and ten references, with points between about
     1.5 and 3 atoms per ion at 5 to 10 keV); the handbook's rows for Ta and W cite two papers (Laegreid & Wehner
     1961; Carlston et al., Phys. Rev. 138 (1965) A759).
   – The threshold E_th of [YT] is a parameter of that fit. Measured thresholds [MG] hardly depend on the ion; the
     fit's values rise with the ion mass (Xe → Al: 40 eV in the fit, 18 eV measured).
   – Angular factor: the constant f_s ("Sigmund's f") belongs to a pair of ion and target. [G] gives it for one
     pair (Xe → Al, 1.8); the fitted values of every pair are in report IPPJ-AM-26, which neither the writer nor
     the checkers of this page could open. The model uses one f_s per TARGET (TARGETS.fs), BACK-CALCULATED FOR THIS
     PAGE FROM THE NPL TABLES FOR ARGON AND APPLIED TO ALL FOUR GASES: Al 1.85, Si 1.85, Ti 1.78, Cr 1.76, Ni 1.73,
     Cu 1.71, Mo 1.57, Ag 1.52, Ta 1.29, W 1.28, Pt 1.25, Au 1.25. These are not published values.
     How they were found: [NPL] calculates its 45° tables "using the equations of Yamamura, Itikawa and Itoh". In
     eq. (1) ln[Y(45°)/Y(0°)] is proportional to f_s, so every entry of the tables gives one f_s. For argon the five
     energies of a target give the same value to 0.006 (Al 1.851–1.855, Si 1.851–1.857, W 1.274–1.279); the mean,
     rounded to two decimals, is the value used. With it the model returns the NPL ratios Y(45°)/Y(0°) for argon to
     0.3 % for all twelve targets at 500 eV to 10 keV (largest deviation 0.26 %, Si at 500 eV; tests/verify.js).
     What this shows: at 45° the page agrees with a second calculation that uses the same equations. It is not a
     comparison with measurement, and other angles are not checked by it.
     The other gases with the same f_s, factor at 45° against the NPL tables: neon within 0.3 % on Ti to Au, up to
     3.2 % low on Al and 4.9 % low on Si (both at 500 eV). Xenon within 0.5 % on Al, Si, Ta, W, Pt and Au; low by up
     to 1.7 % on Ag, 6.6 % on Mo, 13 % on Cu, 19 % on Ni, 26 % on Cr and 43 % on Ti (all at 500 eV; from 2 keV by at
     most 16 %, on Ti). For these pairs the NPL tables imply a larger f_s that rises towards low energy (Xe → Ti:
     2.0 at 10 keV, 3.2 at 500 eV). So on Ta, W, Pt and Au the factor follows the tables of all three gases within
     0.3 %. NPL has no table for krypton: the argon values are used for it unchecked.
     Against measurement, Ar → Cu at 37 keV [C]: the model gives 1.63, 2.51 and 3.65 times the normal yield at 45°,
     60° and 70°; measured 1.64, 2.63 and 3.80 (the model is 0.3 %, 4.8 % and 3.9 % low; f_s = 1.8 would give 1.67,
     2.63 and 3.91). Xe → Cu at 30 keV and 45°: model 1.62, measured 1.67. No measured angular data were compared
     for the other eleven targets.
     Another group fitted f_s = 2.1 for Xe → Mo (M. Tartz et al., Eur. Phys. J. D 61 (2011) 587, as quoted by
     M. E. Meyer et al., AIAA paper 2019-3987, eq. 16; only the latter was opened); this model has 1.57 for Mo.
   – The angular formula is rated "acceptable … above 1 keV" and "not correct … for heavy projectiles with energies
     near the threshold energy" [OKM]. The page uses it below 1 keV as well (tour step 7 and exercise 6 at 500 eV).
   – Eq. (2) diverges as E falls to E_th-ang. The worked example of [G] has ζ = 0.43; the factor is computed only
     for ζ ≥ 0.4 (E ≥ 2.78·E_th-ang) and reported as "not modelled" below that. That limit is this page's choice.
   – Flat, smooth, amorphous target. Real surfaces are rough, which lowers the yield at grazing incidence: the
     copper data [C] peak near 70° and have fallen to 2.3 times the normal yield at 80°, where the formula gives 4.8.
   – Erosion rate: every ion is singly charged and arrives with the full energy, the target has its bulk density,
     and nothing is redeposited: v = J·Y·M/(e·ρ·N_A). This is the rate at which the TARGET is worn away under the
     beam; the film on the wafer grows more slowly by a factor that depends on the chamber ([MG] p. 4-41 calls its
     computation from the yield "extremely difficult").
   – Energy per sputtered atom E/Y counts the ion energy only (no power for the discharge). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MFW_SPUTTER = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const E_CHARGE = 1.602176634e-19;       // C, exact
  const N_A = 6.02214076e23;              // 1/mol, exact

  /* Ions: atomic number, standard atomic weight [W]. All four have data in [YT] Table 3 for every target below. */
  const IONS = {
    Ne: { Z: 10, M: 20.1797, name: 'neon' },
    Ar: { Z: 18, M: 39.95, name: 'argon' },
    Kr: { Z: 36, M: 83.798, name: 'krypton' },
    Xe: { Z: 54, M: 131.293, name: 'xenon' },
  };
  /* Targets: Z, atomic weight M [W]; U_s (eV), Q, W, s from [YT] Table 1; density ρ (g/cm³) from the NPL sheet [NPL];
     fs: the constant f_s of the angular formula, back-calculated for this page from the NPL tables for argon and
     applied to all four gases – not a published value (see ASSUMPTIONS). */
  const TARGETS = {
    Al: { Z: 13, M: 26.9815384, Us: 3.39, Q: 1.0, W: 2.17, s: 2.5, rho: 2.698, fs: 1.85, name: 'aluminium' },
    Si: { Z: 14, M: 28.085, Us: 4.63, Q: 0.66, W: 2.32, s: 2.5, rho: 2.329, fs: 1.85, name: 'silicon' },
    Ti: { Z: 22, M: 47.867, Us: 4.85, Q: 0.54, W: 2.57, s: 2.5, rho: 4.508, fs: 1.78, name: 'titanium' },
    Cr: { Z: 24, M: 51.9961, Us: 4.10, Q: 0.93, W: 1.44, s: 2.5, rho: 7.194, fs: 1.76, name: 'chromium' },
    Ni: { Z: 28, M: 58.6934, Us: 4.44, Q: 0.94, W: 1.33, s: 2.5, rho: 8.907, fs: 1.73, name: 'nickel' },
    Cu: { Z: 29, M: 63.546, Us: 3.49, Q: 1.0, W: 0.73, s: 2.5, rho: 8.933, fs: 1.71, name: 'copper' },
    Mo: { Z: 42, M: 95.95, Us: 6.82, Q: 0.85, W: 2.39, s: 2.8, rho: 10.222, fs: 1.57, name: 'molybdenum' },
    Ag: { Z: 47, M: 107.8682, Us: 2.95, Q: 1.08, W: 1.03, s: 2.8, rho: 10.500, fs: 1.52, name: 'silver' },
    Ta: { Z: 73, M: 180.94788, Us: 8.1, Q: 0.56, W: 2.84, s: 2.8, rho: 16.670, fs: 1.29, name: 'tantalum' },
    W: { Z: 74, M: 183.84, Us: 8.9, Q: 0.72, W: 2.14, s: 2.8, rho: 19.254, fs: 1.28, name: 'tungsten' },
    Pt: { Z: 78, M: 195.084, Us: 5.84, Q: 1.03, W: 3.21, s: 2.5, rho: 21.450, fs: 1.25, name: 'platinum' },
    Au: { Z: 79, M: 196.96657, Us: 3.81, Q: 1.08, W: 1.64, s: 2.8, rho: 19.281, fs: 1.25, name: 'gold' },
  };
  /* Measured yields under argon ions at normal incidence, [energy in eV, atoms per ion]: [MG] ch. 4, Table 2,
     p. 4-40, row of each element, columns 200 / 600 / 1,000 / 2,000 / 5,000 / 10,000 (empty cells left out). */
  const MEASURED = {
    Al: [[200, 0.35], [600, 1.2], [5000, 2.0]],
    Si: [[200, 0.2], [600, 0.5], [1000, 0.6], [2000, 0.9], [5000, 1.4]],
    Ti: [[200, 0.2], [600, 0.6], [2000, 1.1], [5000, 1.7], [10000, 2.1]],
    Cr: [[200, 0.7], [600, 1.3]],
    Ni: [[200, 0.7], [600, 1.5], [1000, 2.1]],
    Cu: [[200, 1.1], [600, 2.3], [1000, 3.2], [2000, 4.3], [5000, 5.5], [10000, 6.6]],
    Mo: [[200, 0.4], [600, 0.9], [1000, 1.1], [5000, 1.5], [10000, 2.2]],
    Ag: [[200, 1.6], [600, 3.4], [10000, 8.8]],
    Ta: [[200, 0.3], [600, 0.6], [5000, 1.05]],
    W: [[200, 0.3], [600, 0.6], [5000, 1.1]],
    Pt: [[200, 0.6], [600, 1.6]],
    Au: [[200, 1.1], [600, 2.8], [1000, 3.6], [2000, 5.6], [5000, 7.9]],
  };
  /* Measured thresholds in eV, [MG] ch. 3, Table 1, p. 3-19 (Stuart & Wehner), columns Ne / Ar / Kr / Xe.
     Silicon is not in that table. */
  const MEAS_TH = {
    Al: { Ne: 13, Ar: 13, Kr: 15, Xe: 18 }, Ti: { Ne: 22, Ar: 20, Kr: 17, Xe: 18 }, Cr: { Ne: 22, Ar: 22, Kr: 18, Xe: 20 },
    Ni: { Ne: 23, Ar: 21, Kr: 25, Xe: 20 }, Cu: { Ne: 17, Ar: 17, Kr: 16, Xe: 15 }, Mo: { Ne: 24, Ar: 24, Kr: 28, Xe: 27 },
    Ag: { Ne: 12, Ar: 15, Kr: 15, Xe: 17 }, Ta: { Ne: 25, Ar: 26, Kr: 30, Xe: 30 }, W: { Ne: 35, Ar: 33, Kr: 30, Xe: 30 },
    Pt: { Ne: 27, Ar: 25, Kr: 22, Xe: 22 }, Au: { Ne: 20, Ar: 20, Kr: 20, Xe: 18 },
  };
  /* Measured yields of polycrystalline copper under argon ions against the angle, [C] Appendix A, p. 83, block
     "Argon, Copper": [run, energy in keV, angle from the NORMAL in degrees (90° minus the printed angle), yield in
     atoms per ion, estimated error]. Runs 10 to 14 carry the energy of run 6 (a ditto arrow in the table). */
  const MEAS_ANGLE = {
    ion: 'Ar', target: 'Cu', Emin: 36000, Emax: 38500,
    runs: [['1', 36.1, 0, 7.5, 1.6], ['2', 36.1, 0, 5.5, 1.7], ['12', 37.9, 0, 6.5, 0.8], ['13', 37.9, 0, 6.1, 0.8], ['14', 37.9, 0, 6.5, 0.8],
      ['10', 37.9, 45, 10.5, 1.6], ['3a', 36.0, 60, 16.9, 1.0], ['3b', 38.5, 70, 24.4, 0.8], ['5', 37.1, 80, 15.2, 1.2], ['6', 37.9, 80, 14.5, 1.0]],
  };
  /* Mean of the five runs at normal incidence: the measured yields are divided by it for the plot of Y(θ)/Y(0). */
  MEAS_ANGLE.Y0 = (() => { const n = MEAS_ANGLE.runs.filter(r => r[2] === 0); return n.reduce((a, r) => a + r[3], 0) / n.length; })();

  const FS_EXAMPLE = 1.8;   // "Sigmund's f" of [G] Table 1 (Xe → Al): the one published value that was read; used in tests only
  const ZETA_MIN = 0.4;     // the angular factor is computed only for ζ ≥ 0.4 – see ASSUMPTIONS

  // ------------------------------------------------------------------ normal incidence [YT]
  const z23 = (i, t) => i.Z ** (2 / 3) + t.Z ** (2 / 3);
  /** Reduced energy ε, eq. (22). */
  const epsilon = (E, i, t) => 0.03255 / (i.Z * t.Z * Math.sqrt(z23(i, t))) * t.M / (i.M + t.M) * E;
  /** Reduced nuclear stopping power (Thomas–Fermi), eq. (4). */
  const snTF = e => 3.441 * Math.sqrt(e) * Math.log(e + 2.718) / (1 + 6.355 * Math.sqrt(e) + e * (6.882 * Math.sqrt(e) - 1.708));
  /** Nuclear stopping cross-section S_n(E), eq. (21). */
  const Sn = (E, i, t) => 84.78 * i.Z * t.Z / Math.sqrt(z23(i, t)) * i.M / (i.M + t.M) * snTF(epsilon(E, i, t));
  /** Lindhard electronic stopping coefficient k_e, eq. (20). */
  const ke = (i, t) => 0.079 * (i.M + t.M) ** 1.5 / (i.M ** 1.5 * Math.sqrt(t.M)) * i.Z ** (2 / 3) * Math.sqrt(t.Z) / z23(i, t) ** 0.75;
  /** α* against the mass ratio r = M₂/M₁, eq. (17) with the conditions of the worked example. */
  const alphaStar = r => (r >= 1 ? 0.249 * r ** 0.56 + 0.0035 * r ** 1.5 : 0.088 * r ** -0.15 + 0.165 * r);
  /** Energy transfer factor γ, eq. (19). */
  const gamma = (i, t) => 4 * i.M * t.M / (i.M + t.M) ** 2;
  /** Threshold energy of the fit in eV, eq. (18). */
  const threshold = (i, t) => t.Us * (i.M >= t.M ? 6.7 : 1 + 5.7 * i.M / t.M) / gamma(i, t);
  /** Γ, eq. (16). */
  const Gamma = (i, t) => t.W / (1 + (i.M / 7) ** 3);
  /** Sputter yield at normal incidence in atoms per ion, eq. (15); zero at and below the threshold. */
  function yield0(E, i, t) {
    const Eth = threshold(i, t);
    if (!(E > Eth)) return 0;
    return 0.042 * t.Q * alphaStar(t.M / i.M) / t.Us * Sn(E, i, t) / (1 + Gamma(i, t) * ke(i, t) * epsilon(E, i, t) ** 0.3) * (1 - Math.sqrt(Eth / E)) ** t.s;
  }

  // ------------------------------------------------------------------ angle of incidence [G]
  /** Atoms per cm³. */
  const density = t => t.rho * N_A / t.M;
  /** R₀ = N^(−1/3) in Å [O]. */
  const R0 = t => 1e8 / Math.cbrt(density(t));
  /** Lindhard screening length in Å, [YT] eq. (3). */
  const screening = (i, t) => 0.4685 / Math.sqrt(z23(i, t));
  /** ψ of eq. (8); r0 may be given to repeat the example of [G]. */
  const psi = (E, i, t, r0 = R0(t)) => (screening(i, t) / r0) ** 1.5 * Math.sqrt(i.Z * t.Z / Math.sqrt(z23(i, t)) / E);
  /** Angle of the largest yield in degrees, eq. (7). */
  const thetaOpt = (E, i, t, r0) => 90 - 286 * psi(E, i, t, r0) ** 0.45;
  /** Threshold of the angular formula in eV, eq. (5). */
  const thresholdAng = (i, t) => 1.5 * t.Us / gamma(i, t) * (1 + 1.38 * (i.M / t.M) ** (t.M > i.M ? 0.834 : 0.18)) ** 2;
  /** ζ, eq. (4). */
  const zeta = (E, i, t) => 1 - Math.sqrt(thresholdAng(i, t) / E);
  /** Exponent f, eq. (2). */
  const fExp = (E, i, t, fs = t.fs) => { const z = zeta(E, i, t); return fs * (1 + 2.5 * (1 - z) / z); };
  /** Whether the angular factor is computed at this energy, and the lowest energy at which it is. */
  const eAngMin = (i, t) => thresholdAng(i, t) / (1 - ZETA_MIN) ** 2;
  const angValid = (E, i, t) => E >= eAngMin(i, t);
  /** Y(θ)/Y(0), eq. (1); NaN where it is not computed. */
  function angular(thetaDeg, E, i, t) {
    if (!angValid(E, i, t)) return NaN;
    if (thetaDeg >= 90) return 0;
    const f = fExp(E, i, t), c = Math.cos(thetaDeg * Math.PI / 180), Sigma = f * Math.cos(thetaOpt(E, i, t) * Math.PI / 180);
    return c ** -f * Math.exp(-Sigma * (1 / c - 1));
  }
  /** Yield at angle θ. Where the angular factor is not computed, the yield is known at θ = 0 only (NaN otherwise). */
  function yieldAt(E, thetaDeg, i, t) {
    const y0 = yield0(E, i, t);
    return thetaDeg === 0 || y0 === 0 ? y0 : y0 * angular(thetaDeg, E, i, t);
  }
  /** Angle (degrees, to 0.1°) and size of the largest angular factor. */
  function peak(E, i, t) {
    if (!angValid(E, i, t)) return { theta: NaN, factor: NaN };
    let b = 1, bt = 0;
    for (let th = 0; th < 90; th += 0.1) { const g = angular(th, E, i, t); if (g > b) { b = g; bt = th; } }
    return { theta: Math.round(bt * 10) / 10, factor: b };
  }

  // ------------------------------------------------------------------ rates and bookkeeping
  /** Erosion rate of the target in nm/s for an ion current density J in mA/cm² and a yield Y. */
  const erosionRate = (J, Y, t) => J * 1e-3 / E_CHARGE * Y / density(t) * 1e7;
  /** Ion energy spent per sputtered atom in eV (Infinity below the threshold). */
  const energyPerAtom = (E, Y) => (Y > 0 ? E / Y : Infinity);
  /** Energy at which E/Y(0) is smallest, searched between the threshold and Emax (eV), and its E/Y. */
  function cheapest(i, t, Emax = 5e4) {
    let lo = threshold(i, t) * 1.001, hi = Emax;
    const cost = E => E / yield0(E, i, t);
    for (let k = 0; k < 200; k++) { const a = lo * (hi / lo) ** (1 / 3), b = lo * (hi / lo) ** (2 / 3); if (cost(a) < cost(b)) hi = b; else lo = a; }
    const E = Math.sqrt(lo * hi);
    return { E, cost: cost(E) };
  }
  /** Target with the highest erosion rate for the ion at energy E, normal incidence. */
  function fastestTarget(E, i) {
    let best = null, bv = -1;
    for (const k of Object.keys(TARGETS)) { const v = erosionRate(1, yield0(E, i, TARGETS[k]), TARGETS[k]); if (v > bv) { bv = v; best = k; } }
    return best;
  }

  return { E_CHARGE, N_A, IONS, TARGETS, MEASURED, MEAS_TH, MEAS_ANGLE, FS_EXAMPLE, ZETA_MIN,
    epsilon, snTF, Sn, ke, alphaStar, gamma, threshold, Gamma, yield0,
    density, R0, screening, psi, thetaOpt, thresholdAng, zeta, fExp, eAngMin, angValid, angular, yieldAt, peak,
    erosionRate, energyPerAtom, cheapest, fastestTarget };
}));
