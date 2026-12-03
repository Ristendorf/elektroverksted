/* Ukas utfordring: større oppgaver som henter stoff fra flere kapitler. */
(function (EV) {
  'use strict';
  const num = EV.num, si = EV.si, R = EV.rnd, S3 = Math.sqrt(3), W = 2 * Math.PI * 50;

  EV.challenges = [
    { id: 'varmekabel', title: 'Varmeovn på lang kurs', uses: 'kapittel 1 (kabelresistans) og 4 (effekt)', gen() {
      const Pn = R.pick([2000, 3000, 3600]), l = R.pick([25, 40, 60]), A = R.pick([1.5, 2.5]);
      const Rh = 230 * 230 / Pn, Rc = 2 * 0.0175 * l / A, I = 230 / (Rh + Rc), dU = I * Rc, P = I * I * Rh;
      return { q: `En varmeovn er merket <b>${num(Pn)} W, 230 V</b>. Den står i enden av en kurs med <b>${l} m</b> kobberkabel, <b>${num(A)} mm²</b> (ρ = 0,0175). Hvor stort er spenningsfallet i kabelen, og hvor stor effekt gir ovnen egentlig? Regn ovnens resistans som konstant.`,
        ask: [{ label: 'ΔU', unit: 'V', value: dU }, { label: 'P<sub>ovn</sub>', unit: 'W', value: P }],
        solution: EV.steps([`R<sub>ovn</sub> = U²/P = 230²/${num(Pn)} = ${num(Rh, 4)} Ω`, `R<sub>kabel</sub> = ρ·2l/A = 0,0175·${2 * l}/${num(A)} = ${num(Rc, 4)} Ω`, `I = 230/(${num(Rh, 4)} + ${num(Rc, 4)}) = ${num(I, 4)} A`, `ΔU = I·R<sub>kabel</sub> = <b>${num(dU, 4)} V</b> (${num(dU / 230 * 100, 3)} %)`, `P<sub>ovn</sub> = I²·R<sub>ovn</sub> = <b>${num(P, 4)} W</b>, altså ${num(Pn - P, 3)} W mindre enn på skiltet`]) };
    } },
    { id: 'motorkomp', title: 'Kompenser en trefasemotor', uses: 'kapittel 8 (effektfaktor), 9 (kompensering) og 10 (trefase)', gen() {
      const P2 = R.pick([5500, 7500, 11000]), eta = R.pick([0.86, 0.88, 0.9]), c1 = R.pick([0.75, 0.8, 0.82]), c2 = 0.95, U = 400;
      const P1 = P2 / eta, t1 = Math.tan(Math.acos(c1)), t2 = Math.tan(Math.acos(c2)), QC = P1 * (t1 - t2), C = QC / (3 * W * U * U);
      const I1 = P1 / (S3 * U * c1), I2 = P1 / (S3 * U * c2);
      return { q: `En trefasemotor på <b>${num(P2 / 1000)} kW</b> (avgitt) har η = <b>${num(eta)}</b> og cos φ = <b>${num(c1)}</b> på <b>400 V</b>. Den skal kompenseres til cos φ = 0,95 med tre like kondensatorer koblet i <b>trekant</b>. Finn Q<sub>C</sub>, kapasitansen per kondensator og strømmen etter kompensering.`,
        ask: [{ label: 'Q<sub>C</sub>', unit: 'VAr', value: QC }, { label: 'C per kondensator', unit: 'F', value: C }, { label: 'I etter', unit: 'A', value: I2 }],
        solution: EV.steps([`P<sub>tilført</sub> = ${num(P2)}/${num(eta)} = ${num(P1, 4)} W`, `Q<sub>C</sub> = P·(tan φ<sub>1</sub> − tan φ<sub>2</sub>) = ${num(P1, 4)}·(${num(t1, 4)} − ${num(t2, 4)}) = <b>${num(QC, 4)} VAr</b>`, `I trekant får hver kondensator 400 V og Q<sub>C</sub>/3: C = Q<sub>C</sub>/(3·ω·U²) = ${num(QC, 4)}/(3·314,2·400²) = <b>${si(C, 'F')}</b>`, `Strømmen går fra ${num(I1, 4)} A til I = P/(√3·U·0,95) = <b>${num(I2, 4)} A</b>`]) };
    } },
    { id: 'kabeltap3', title: 'Tap i trefasekabel', uses: 'kapittel 1 (resistans), 4 (tap) og 10 (trefase)', gen() {
      const P = R.pick([9000, 12000, 15000]), l = R.pick([30, 50, 80]), A = R.pick([2.5, 4, 6]);
      const I = P / (S3 * 400), Rl = 0.0175 * l / A, Pt = 3 * I * I * Rl;
      return { q: `En symmetrisk resistiv trefaselast på <b>${num(P / 1000)} kW, 400 V</b> forsynes med en <b>${l} m</b> lang kobberkabel med <b>${num(A)} mm²</b> per leder. Hvor stor er linjestrømmen og det samlede effekttapet i kabelen?`,
        ask: [{ label: 'I', unit: 'A', value: I }, { label: 'P<sub>tap</sub>', unit: 'W', value: Pt }],
        solution: EV.steps([`I = P/(√3·U) = ${num(P)}/(1,732·400) = <b>${num(I, 4)} A</b>`, `R per leder = ρ·l/A = 0,0175·${l}/${num(A)} = ${num(Rl, 4)} Ω (N fører ingen strøm ved symmetrisk last)`, `P<sub>tap</sub> = 3·I²·R = 3·${num(I, 4)}²·${num(Rl, 4)} = <b>${num(Pt, 4)} W</b> (${num(Pt / P * 100, 3)} % av lasten)`]) };
    } },
    { id: 'rele', title: 'Forsinket relé', uses: 'kapittel 6 (opplading og energi)', gen() {
      const U = R.pick([12, 24]), Rr = R.pick([10e3, 47e3, 100e3]), Cu = R.pick([10, 47, 100]), f = R.pick([0.5, 0.75, 0.9]);
      const C = Cu * 1e-6, tau = Rr * C, Ut = f * U, t = -tau * Math.log(1 - f), Wc = 0.5 * C * Ut * Ut;
      return { q: `Et relé trekker når spenningen over en kondensator når <b>${num(Ut, 3)} V</b>. Kondensatoren på <b>${Cu} µF</b> lades fra <b>${U} V</b> gjennom <b>${si(Rr, 'Ω')}</b>. Hvor lang tid tar det før reléet trekker, og hvor mye energi ligger da i kondensatoren?`,
        ask: [{ label: 't', unit: 's', value: t }, { label: 'W', unit: 'J', value: Wc }],
        solution: EV.steps([`τ = R·C = ${num(Rr)}·${num(C, 3)} = ${num(tau, 4)} s`, `u<sub>C</sub> = U·(1 − e<sup>−t/τ</sup>) gir t = −τ·ln(1 − u<sub>C</sub>/U) = −${num(tau, 4)}·ln(1 − ${num(f)}) = <b>${num(t, 4)} s</b>`, `W = ½·C·u<sub>C</sub>² = 0,5·${num(C, 3)}·${num(Ut, 3)}² = <b>${si(Wc, 'J')}</b>`]) };
    } },
    { id: 'ttperson', title: 'Jordfeil i TT-anlegg med person', uses: 'kapittel 1 (Ohms lov) og 11 (TT-nett)', gen() {
      const RA = R.pick([30, 80, 150]), RB = R.pick([2, 5]), Rk = 1000;
      const If = 230 / (RA + RB), Ub = If * RA, Ik = Ub / Rk;
      return { q: `I et TT-anlegg får en vaskemaskin fase til kapslingen. R<sub>A</sub> = <b>${RA} Ω</b> og R<sub>B</sub> = <b>${RB} Ω</b>. En person med kroppsmotstand <b>1000 Ω</b> tar på maskinen. Hvor stor er berøringsspenningen og strømmen gjennom personen? (Personen er så høyohmig at den ikke endrer feilstrømmen.)`,
        ask: [{ label: 'U<sub>B</sub>', unit: 'V', value: Ub }, { label: 'I<sub>kropp</sub>', unit: 'A', value: Ik }],
        solution: EV.steps([`I<sub>f</sub> = 230/(R<sub>A</sub> + R<sub>B</sub>) = 230/${RA + RB} = ${num(If, 4)} A. Det er for lite til at en automatsikring løser ut.`, `U<sub>B</sub> = I<sub>f</sub>·R<sub>A</sub> = <b>${num(Ub, 4)} V</b>`, `I<sub>kropp</sub> = U<sub>B</sub>/1000 = <b>${si(Ik, 'A')}</b>. Over 30 mA er livsfarlig. En jordfeilbryter på 30 mA ville løst ut fordi I<sub>f</sub> = ${num(If, 3)} A er langt over 30 mA.`]) };
    } },
    { id: 'resonans', title: 'Farlig spenning ved resonans', uses: 'kapittel 7 (reaktans) og 9 (resonans)', gen() {
      const Rr = R.pick([10, 20]), L = R.pick([0.1, 0.2, 0.5]), Cu = R.pick([4.7, 10, 22]), U = R.pick([10, 20]);
      const C = Cu * 1e-6, f0 = 1 / (2 * Math.PI * Math.sqrt(L * C)), I = U / Rr, UC = I / (2 * Math.PI * f0 * C);
      return { q: `En seriekrets har R = <b>${Rr} Ω</b>, L = <b>${num(L)} H</b> og C = <b>${num(Cu)} µF</b>. Den får <b>${U} V</b> fra en signalgenerator. Ved hvilken frekvens er strømmen størst, og hvor stor spenning ligger da over kondensatoren?`,
        ask: [{ label: 'f<sub>0</sub>', unit: 'Hz', value: f0 }, { label: 'U<sub>C</sub>', unit: 'V', value: UC }],
        solution: EV.steps([`f<sub>0</sub> = 1/(2π·√(L·C)) = <b>${num(f0, 4)} Hz</b>`, `Ved resonans er Z = R: I = ${U}/${Rr} = ${num(I, 4)} A`, `X<sub>C</sub> = 1/(2π·f<sub>0</sub>·C) = ${num(1 / (2 * Math.PI * f0 * C), 4)} Ω, U<sub>C</sub> = I·X<sub>C</sub> = <b>${num(UC, 4)} V</b>. Det er ${num(UC / U, 3)} ganger kildespenningen!`]) };
    } },
    { id: 'noytraltap', title: 'Skjev last og tap i N', uses: 'kapittel 4 (effekt) og 10 (trefase)', gen() {
      const P = [R.pick([2300, 3450]), R.pick([1150, 2300]), R.pick([0, 690, 1150])], RN = R.pick([0.1, 0.2, 0.3]);
      const I = P.map(p => p / 230), IN = Math.sqrt(I[0] ** 2 + I[1] ** 2 + I[2] ** 2 - I[0] * I[1] - I[1] * I[2] - I[2] * I[0]);
      return { q: `Tre resistive laster på <b>${P.map(p => num(p)).join(' W, ')} W</b> er koblet mellom hver sin fase og N i et 400/230 V TN-nett. Hvor stor strøm går i N, og hvor stor effekt går tapt i N-lederen hvis den har <b>${num(RN)} Ω</b>?`,
        ask: [{ label: 'I<sub>N</sub>', unit: 'A', value: IN }, { label: 'P<sub>N</sub>', unit: 'W', value: IN * IN * RN }],
        solution: EV.steps([`Fasestrømmene: ${I.map((x, i) => `I<sub>${i + 1}</sub> = ${num(x, 4)} A`).join(', ')}`, `I<sub>N</sub> = √(I<sub>1</sub>² + I<sub>2</sub>² + I<sub>3</sub>² − I<sub>1</sub>I<sub>2</sub> − I<sub>2</sub>I<sub>3</sub> − I<sub>3</sub>I<sub>1</sub>) = <b>${num(IN, 4)} A</b>`, `P<sub>N</sub> = I<sub>N</sub>²·R<sub>N</sub> = <b>${num(IN * IN * RN, 4)} W</b>`]) };
    } },
    { id: 'batteribank', title: 'Batteribank med last', uses: 'kapittel 3 (ems og indre resistans) og 4 (virkningsgrad)', gen() {
      const n = R.pick([6, 10, 12]), E1 = R.pick([1.2, 2]), Ri1 = R.pick([0.02, 0.05]), Ry = R.pick([1, 2, 5]);
      const E = n * E1, Ri = n * Ri1, I = E / (Ri + Ry), Uk = I * Ry, eta = Ry / (Ri + Ry) * 100;
      return { q: `<b>${n}</b> celler på <b>${num(E1)} V</b> og <b>${num(Ri1)} Ω</b> indre resistans er koblet i serie og belastes med <b>${Ry} Ω</b>. Finn strømmen, klemmespenningen og virkningsgraden.`,
        ask: [{ label: 'I', unit: 'A', value: I }, { label: 'U<sub>k</sub>', unit: 'V', value: Uk }, { label: 'η', unit: '%', value: eta }],
        solution: EV.steps([`E = ${n}·${num(E1)} = ${num(E)} V, R<sub>i</sub> = ${n}·${num(Ri1)} = ${num(Ri, 3)} Ω`, `I = E/(R<sub>i</sub> + R<sub>y</sub>) = ${num(E)}/${num(Ri + Ry, 3)} = <b>${num(I, 4)} A</b>`, `U<sub>k</sub> = I·R<sub>y</sub> = <b>${num(Uk, 4)} V</b>`, `η = R<sub>y</sub>/(R<sub>i</sub> + R<sub>y</sub>) = <b>${num(eta, 4)} %</b>`]) };
    } }
  ];
})(window.EV);
