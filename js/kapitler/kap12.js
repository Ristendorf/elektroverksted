/* Kapittel 12 – Måling på trefasesystemer */
(function (EV) {
  'use strict';
  const el = EV.el, svg = EV.svg, num = EV.num, si = EV.si, Y = EV.sym, T = Y.text;
  const v = t => el('span', { class: 'v', text: t });
  const S3 = Math.sqrt(3), RAD = Math.PI / 180, RHO = 0.0175;
  const COL = ['#b0703c', 'var(--ink)', '#8a8f98'], NCOL = '#3b82f6';

  /* ================================================================
     Figur 1: kortslutningsstrøm
     ================================================================ */
  function ikFigure(host) {
    const f = EV.figure('Kortslutningsstrøm i starten og enden av en kurs', 'Den <b>største</b> kortslutningsstrømmen (I<sub>k3</sub> ved inntaket) bestemmer hvor stor bryteevne vernet må ha. Den <b>minste</b> (I<sub>k2</sub> eller I<sub>k1</sub> i enden av kursen) bestemmer om vernet løser ut raskt nok.');
    let Ik3in = 3000, l = 30, A = 2.5, In = 16, net = 'IT';
    const s = svg('svg', { viewBox: '0 0 600 200', class: 'fig', role: 'img', 'aria-label': 'Kurs fra inntak til siste punkt' });
    const g = svg('g'); s.appendChild(g);
    const outs = { Zn: v(''), R: v(''), Ik3: v(''), Ikmin: v(''), ok: v('') };
    const ctrls = el('div', { class: 'controls' }, [
      EV.segmented([{ value: 'IT', label: '230 V IT' }, { value: 'TN', label: '400/230 V TN' }], net, x => { net = x; draw(); }),
      EV.slider({ label: 'I<sub>k3</sub> ved inntaket (fra nettselskapet)', min: 500, max: 20000, log: true, value: Ik3in, unit: 'A', oninput: x => { Ik3in = x; draw(); } }).el,
      EV.slider({ label: 'Kabellengde l', min: 1, max: 150, step: 1, value: l, unit: 'm', oninput: x => { l = x; draw(); } }).el,
      EV.segmented([1.5, 2.5, 4, 6, 10].map(x => ({ value: x, label: num(x) + ' mm²' })), A, x => { A = +x; draw(); }),
      EV.segmented([10, 16, 20, 25, 32].map(x => ({ value: x, label: 'B' + x })), In, x => { In = +x; draw(); }),
      el('div', { class: 'stats' }, [EV.stat('Nettimpedans Z<sub>n</sub>', outs.Zn), EV.stat('R per leder i kabelen', outs.R), EV.stat('I<sub>k3</sub> ved inntaket', outs.Ik3), EV.stat('Minste I<sub>k</sub> i enden', outs.Ikmin, 'hi'), EV.stat('Momentan utløsning?', outs.ok, 'hi')])
    ]);
    const calc = el('div', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, calc]), ctrls]));
    host.appendChild(f);
    function draw() {
      const U = net === 'IT' ? 230 : 400, Zn = U / (S3 * Ik3in), R = RHO * l / A;
      // Forenklet: impedansene legges sammen aritmetisk (gir litt for lav strøm, altså på den sikre siden)
      let Ikmin, lines;
      if (net === 'IT') {
        Ikmin = U / (2 * (Zn + R));
        lines = [`Z<sub>n</sub> = U/(√3·I<sub>k3</sub>) = 230/(1,732·${num(Ik3in, 4)}) = ${num(Zn * 1000, 3)} mΩ per fase`, `R = ρ·l/A = 0,0175·${l}/${num(A)} = ${num(R * 1000, 3)} mΩ per leder`, `Minste strøm er topolet kortslutning i enden: I<sub>k2</sub> = U/(2·(Z<sub>n</sub> + R)) = <b>${si(Ikmin, 'A')}</b>`];
      } else {
        Ikmin = 230 / (2 * Zn + 2 * R);
        lines = [`Z<sub>n</sub> = U/(√3·I<sub>k3</sub>) = 400/(1,732·${num(Ik3in, 4)}) = ${num(Zn * 1000, 3)} mΩ per fase`, `R = ρ·l/A = 0,0175·${l}/${num(A)} = ${num(R * 1000, 3)} mΩ per leder`, `Minste strøm er jordfeil (fase–PE) i enden. Forenklet med sløyfe 2·(Z<sub>n</sub> + R): I<sub>k1</sub> = 230/(2·(Z<sub>n</sub> + R)) = <b>${si(Ikmin, 'A')}</b>`];
      }
      const ok = Ikmin >= 5 * In;
      outs.Zn.textContent = num(Zn * 1000, 3) + ' mΩ'; outs.R.textContent = num(R * 1000, 3) + ' mΩ'; outs.Ik3.textContent = si(Ik3in, 'A'); outs.Ikmin.textContent = si(Ikmin, 'A');
      outs.ok.textContent = ok ? 'Ja (≥ ' + 5 * In + ' A)' : 'Nei (< ' + 5 * In + ' A)';
      lines.push(ok ? `${si(Ikmin, 'A')} ≥ 5·${In} = ${5 * In} A: B${In} løser ut momentant.` : `<b style="color:var(--hot)">${si(Ikmin, 'A')} < ${5 * In} A: B${In} løser ikke ut momentant.</b> Velg kortere kabel, større tverrsnitt eller lavere merkestrøm.`);
      calc.innerHTML = EV.steps(lines);
      EV.clear(g);
      g.append(svg('rect', { x: 20, y: 50, width: 90, height: 80, rx: 8, fill: 'var(--surface-2)', stroke: 'var(--ink)', 'stroke-width': 2 }), T(65, 85, 'Inntak', 'font-weight:700', 'middle'), T(65, 103, 'Ik3 = ' + si(Ik3in, 'A'), 'font-size:11px', 'middle'),
        svg('rect', { x: 130, y: 70, width: 40, height: 40, rx: 4, fill: 'var(--surface)', stroke: 'var(--ink)', 'stroke-width': 2 }), T(150, 95, 'B' + In, 'font-size:12px;font-weight:700', 'middle'),
        Y.wire([[110, 90], [130, 90]]), Y.wire([[170, 90], [520, 90]], { width: 2 + A }), T(345, 80, l + ' m, ' + num(A) + ' mm²', 'font-size:12px', 'middle'),
        svg('rect', { x: 520, y: 70, width: 50, height: 40, rx: 4, fill: 'var(--surface)', stroke: 'var(--ink)', 'stroke-width': 2 }), T(545, 95, 'Last', 'font-size:12px', 'middle'),
        T(150, 140, 'Størst Ik her', 'font-size:11px;fill:var(--muted)', 'middle'), T(520, 140, 'Minst Ik her: ' + si(Ikmin, 'A'), 'font-size:12px;font-weight:700;fill:' + (ok ? 'var(--good)' : 'var(--hot)'), 'middle'));
      [[200, 3], [300, 2], [400, 1.4], [500, 1]].forEach(([x, w]) => g.appendChild(svg('circle', { cx: x, cy: 90, r: 3 + w * 2, fill: ok ? 'var(--good)' : 'var(--hot)', opacity: 0.25 })));
    }
    draw();
  }

  /* ================================================================
     Figur 2: to-wattmetermetoden
     ================================================================ */
  function aronFigure(host) {
    const f = EV.figure('Effektmåling med to wattmetre (Aron-kobling)', 'I et trefasenett uten N kan den totale effekten måles med bare <b>to</b> wattmetre, uansett om lasten er symmetrisk. Summen P<sub>1</sub> + P<sub>2</sub> er den totale effekten.');
    let U = 400, I = 10, cos = 0.8;
    const s = svg('svg', { viewBox: '0 0 600 210', class: 'fig', role: 'img', 'aria-label': 'To wattmetre i trefase' });
    const g = svg('g'); s.appendChild(g);
    const outs = { P1: v(''), P2: v(''), P: v(''), cos: v('') };
    const ctrls = el('div', { class: 'controls' }, [
      EV.slider({ label: 'Linjestrøm I', min: 1, max: 50, step: 0.5, value: I, unit: 'A', oninput: x => { I = x; draw(); } }).el,
      EV.slider({ label: 'cos φ for lasten (induktiv)', min: 0.1, max: 1, step: 0.01, value: cos, fmt: x => num(x, 3), oninput: x => { cos = x; draw(); } }).el,
      el('div', { class: 'stats' }, [EV.stat('W1 viser P<sub>1</sub>', outs.P1), EV.stat('W2 viser P<sub>2</sub>', outs.P2), EV.stat('P = P<sub>1</sub> + P<sub>2</sub>', outs.P, 'hi'), EV.stat('cos φ beregnet fra målingene', outs.cos)])
    ]);
    const calc = el('div', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, calc]), ctrls]));
    host.appendChild(f);
    function draw() {
      const phi = Math.acos(cos), P1 = U * I * Math.cos(30 * RAD - phi), P2 = U * I * Math.cos(30 * RAD + phi), P = P1 + P2;
      const phiM = Math.atan(S3 * (P1 - P2) / P);
      outs.P1.textContent = si(P1, 'W'); outs.P2.textContent = si(P2, 'W'); outs.P.textContent = si(P, 'W'); outs.cos.textContent = num(Math.cos(phiM), 3);
      calc.innerHTML = EV.steps([
        `P<sub>1</sub> = U·I·cos(30° − φ) = ${num(P1, 4)} W, P<sub>2</sub> = U·I·cos(30° + φ) = ${num(P2, 4)} W`,
        `P = P<sub>1</sub> + P<sub>2</sub> = <b>${num(P, 4)} W</b> (kontroll: √3·U·I·cos φ = ${num(S3 * U * I * cos, 4)} W)`,
        `tan φ = √3·(P<sub>1</sub> − P<sub>2</sub>)/(P<sub>1</sub> + P<sub>2</sub>) gir cos φ = <b>${num(Math.cos(phiM), 3)}</b>`,
        P2 < 0 ? '<b>cos φ < 0,5: W2 viser negativt.</b> Snu spenningsspolen på W2 og trekk verdien fra.' : (Math.abs(cos - 0.5) < 0.005 ? 'Ved cos φ = 0,5 viser W2 null.' : 'Ved ren resistiv last viser de to wattmetrene likt.')
      ]);
      EV.clear(g);
      [40, 90, 140].forEach((y, i) => g.append(T(30, y + 5, 'L' + (i + 1), 'font-weight:700;fill:' + COL[i], 'end'), Y.wire([[36, y], [480, y]], { color: COL[i] })));
      g.append(svg('rect', { x: 480, y: 25, width: 90, height: 130, rx: 8, fill: 'var(--surface-2)', stroke: 'var(--ink)', 'stroke-width': 2 }), T(525, 85, 'Last', 'font-weight:700', 'middle'), T(525, 103, 'cos φ ' + num(cos, 3), 'font-size:11px', 'middle'));
      // W1 i L1, W2 i L3, spenningsspoler mot L2
      [[0, 40, 'W1', P1], [2, 140, 'W2', P2]].forEach(([i, y, n, p]) => {
        const x = 200;
        g.append(svg('rect', { x: x - 30, y: y - 14, width: 60, height: 28, rx: 4, fill: 'var(--surface)', stroke: p < 0 ? 'var(--hot)' : 'var(--accent)', 'stroke-width': 2 }), T(x, y + 5, n, 'font-weight:700;font-size:13px', 'middle'),
          svg('line', { x1: x + 40, y1: y, x2: x + 40, y2: 90, stroke: 'var(--accent)', 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }), Y.dot(x + 40, y), Y.dot(x + 40, 90),
          T(x + 50, y + (i === 0 ? 24 : -16), 'spenningsspole mot L2', 'font-size:10px;fill:var(--muted)'),
          T(x - 40, y + (i === 0 ? -20 : 32), si(p, 'W'), 'font-size:12px;font-weight:700;fill:' + (p < 0 ? 'var(--hot)' : 'var(--accent)')));
      });
    }
    draw();
  }

  /* ================================================================
     Figur 3: harmoniske strømmer
     ================================================================ */
  function harmFigure(host) {
    const f = EV.figure('Overharmoniske strømmer og nøytrallederen', 'Ikke-lineære laster (LED-drivere, PC-er, frekvensomformere) trekker strøm som ikke er sinusformet. Strømmen kan deles i grunntonen (50 Hz) og overharmoniske (150 Hz, 250 Hz …). Den <b>3. harmoniske</b> fra de tre fasene er i fase og <b>summeres</b> i N.');
    let h3 = 40, h5 = 20, I1 = 10;
    const s = svg('svg', { viewBox: '0 0 600 280', class: 'fig', role: 'img', 'aria-label': 'Fasestrøm og strøm i N med overharmoniske' });
    const g = svg('g'); s.appendChild(g);
    const outs = { Irms: v(''), thd: v(''), IN: v(''), avg: v('') };
    const ctrls = el('div', { class: 'controls' }, [
      EV.slider({ label: '3. harmoniske (150 Hz)', min: 0, max: 80, step: 1, value: h3, unit: '%', fmt: x => x + ' %', oninput: x => { h3 = x; draw(); } }).el,
      EV.slider({ label: '5. harmoniske (250 Hz)', min: 0, max: 60, step: 1, value: h5, unit: '%', fmt: x => x + ' %', oninput: x => { h5 = x; draw(); } }).el,
      el('div', { class: 'stats' }, [EV.stat('Fasestrøm, true RMS', outs.Irms), EV.stat('THD<sub>I</sub>', outs.thd), EV.stat('Strøm i N (symmetrisk last!)', outs.IN, 'hi'), EV.stat('Vanlig (ikke true RMS) måler viser ca.', outs.avg)])
    ]);
    const calc = el('div', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, calc]), ctrls]));
    host.appendChild(f);
    function draw() {
      const a3 = h3 / 100, a5 = h5 / 100, pk = I1 * Math.SQRT2;
      const ph = (x, k) => pk * (Math.sin((x - 120 * k) * RAD) + a3 * Math.sin(3 * (x - 120 * k) * RAD) + a5 * Math.sin(5 * (x - 120 * k) * RAD));
      const iN = x => ph(x, 0) + ph(x, 1) + ph(x, 2);
      const Irms = I1 * Math.sqrt(1 + a3 * a3 + a5 * a5), IN = 3 * a3 * I1, thd = Math.sqrt(a3 * a3 + a5 * a5);
      let sAbs = 0; const n = 720; for (let i = 0; i < n; i++) sAbs += Math.abs(ph(i * 360 / n, 0)); const avg = sAbs / n * 1.1107;
      outs.Irms.textContent = si(Irms, 'A'); outs.thd.textContent = num(thd * 100, 3) + ' %'; outs.IN.textContent = si(IN, 'A'); outs.avg.textContent = si(avg, 'A');
      EV.clear(g);
      const ymax = pk * (1 + a3 + a5) * 1.05, ymaxN = Math.max(ymax, 3 * pk * a3 * 1.05, 1);
      const top = EV.plot(g, { x0: 40, y0: 120, w: 540, h: 100, xs: [0, 720], ys: [-ymax, ymax], curves: [{ fn: x => pk * Math.sin(x * RAD), color: 'var(--muted)', dash: '4 4', width: 1.5 }, { fn: x => ph(x, 0), color: COL[0] }, { fn: x => ph(x, 1), color: COL[1], width: 1.2 }, { fn: x => ph(x, 2), color: COL[2], width: 1.2 }], n: 400 });
      g.append(T(44, 18, 'Fasestrømmene (L1 tykk, stiplet = bare grunntone)', 'font-size:11px'));
      EV.plot(g, { x0: 40, y0: 270, w: 540, h: 100, xs: [0, 720], ys: [-ymaxN, ymaxN], curves: [{ fn: iN, color: NCOL, n: 400 }] });
      g.append(T(44, 160, 'Strøm i N = i₁ + i₂ + i₃ (150 Hz)', 'font-size:11px;fill:' + NCOL));
      void top;
      calc.innerHTML = EV.steps([
        `Grunntonen og 5. harmoniske er 120° forskjøvet mellom fasene og blir borte i N.`,
        `3. harmoniske: 3·120° = 360°, altså <b>i fase</b>. I<sub>N</sub> = 3·I<sub>3</sub> = 3·${num(a3 * I1, 3)} = <b>${si(IN, 'A')}</b>, mens hver fase har ${si(Irms, 'A')}.`,
        `THD<sub>I</sub> = √(I<sub>3</sub>² + I<sub>5</sub>²)/I<sub>1</sub> = <b>${num(thd * 100, 3)} %</b>. True RMS = I<sub>1</sub>·√(1 + THD²) = ${si(Irms, 'A')}.`
      ]);
    }
    draw();
  }

  /* ================================================================
     Labb: isolasjonsmåling
     ================================================================ */
  function labSection(host) {
    host.appendChild(el('p', { html: 'Et nytt 400/230 V-anlegg skal sluttkontrolleres. Tavla har seks kurser. Én av dem har en isolasjonsfeil. Mål isolasjonsresistansen og finn kursen som ikke er godkjent. Kravet (NEK 400-6) for anlegg opp til 500 V er <b>minst 1 MΩ</b> målt med <b>500 V DC</b>.' }));
    let Rk = [], bad = 0, Uprov = 250, sel = 'alle', mode = 'LN-PE', loadsOff = false, reading = null;
    const st = { u500: false, alle: false, en: false, found: false, lnLoad: false, lnFree: false };
    function newBoard() {
      bad = EV.rnd.int(0, 5);
      Rk = [0, 1, 2, 3, 4, 5].map(i => i === bad ? EV.rnd.pick([0.15, 0.3, 0.45, 0.6, 0.8]) : EV.rnd.pick([40, 80, 150, 300, 500, 1000, 2000]));
      reading = null; st.found = false; ans.value = ''; ans.classList.remove('ok'); show();
    }
    const NAMES = ['1 Lys stue', '2 Stikk stue', '3 Kjøkken', '4 Bad (varmekabel)', '5 Vaskemaskin', '6 Utelys'];
    const f = EV.figure('Isolasjonstester', null);
    const lcd = el('div', { class: 'lcd', text: '– – –' });
    const sub = el('div', { class: 'small' });
    const kursSel = el('select', { onchange: e => { sel = e.target.value; reading = null; show(); } }, [el('option', { value: 'alle', text: 'Alle kurser samlet (hovedbryter)' }), ...NAMES.map((n, i) => el('option', { value: String(i), text: 'Kurs ' + n }))]);
    const ans = el('input', { type: 'text', placeholder: 'kurs nr.', style: 'width:6em' });
    const ctrls = el('div', { class: 'controls' }, [
      el('div', {}, [el('div', { class: 'small', text: 'Prøvespenning (DC)' }), EV.segmented([{ value: 250, label: '250 V' }, { value: 500, label: '500 V' }, { value: 1000, label: '1000 V' }], Uprov, x => { Uprov = +x; reading = null; show(); })]),
      el('div', {}, [el('div', { class: 'small', text: 'Hva måles mellom?' }), EV.segmented([{ value: 'LN-PE', label: 'L+N mot PE' }, { value: 'L-N', label: 'L mot N' }], mode, x => { mode = x; reading = null; show(); })]),
      el('label', { class: 'small' }, ['Kurs: ', kursSel]),
      el('label', { class: 'small' }, [el('input', { type: 'checkbox', onchange: e => { loadsOff = e.target.checked; reading = null; show(); } }), ' Alt utstyr er koblet fra (lamper, apparater)']),
      el('div', { class: 'row' }, [el('button', { type: 'button', class: 'btn', onclick: measure }, 'Mål (trykk TEST)'), el('button', { type: 'button', class: 'btn ghost', onclick: newBoard }, 'Ny tavle')]),
      el('div', { class: 'row' }, [el('span', { class: 'small', text: 'Feilen er på kurs: ' }), ans, el('button', { type: 'button', class: 'btn ghost', onclick: () => { const ok = +ans.value === bad + 1; ans.classList.toggle('ok', ok); st.found = st.found || ok; fb.innerHTML = ok ? '<b style="color:var(--good)">Riktig!</b> Kurs ' + NAMES[bad] + ' har ' + si(Rk[bad] * 1e6, 'Ω') + ', under kravet på 1 MΩ.' : 'Nei, mål kursene én og én.'; tasks.update(st); } }, 'Svar')]),
      el('p', { class: 'small' })
    ]);
    const fb = ctrls.lastChild;
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [el('div', { class: 'np-title', text: 'Isolasjonstester' }), lcd, sub]), ctrls]));
    host.appendChild(f);
    const tasks = EV.taskList([
      { text: 'Velg riktig prøvespenning for et 230/400 V-anlegg og gjør en måling.', hint: 'Anlegg til og med 500 V måles med 500 V DC. 250 V brukes for SELV/PELV, og 1000 V for anlegg over 500 V.', check: s => s.u500 },
      { text: 'Mål <b>alle kursene samlet</b>. Hvorfor blir verdien lavere enn for hver kurs?', hint: 'Isolasjonsresistansene står i parallell: 1/R = 1/R<sub>1</sub> + 1/R<sub>2</sub> + …', check: s => s.alle },
      { text: 'Mål <b>L mot N</b> mens utstyret er tilkoblet, og mål så på nytt med utstyret frakoblet.', hint: 'Mellom L og N står lampene og apparatene. Da måler du lasten, ikke isolasjonen.', check: s => s.lnLoad && s.lnFree },
      { text: 'Finn kursen med isolasjonsfeil og skriv nummeret.', hint: 'Velg kurs én og én, mål L+N mot PE med 500 V, og se hvilken som er under 1 MΩ.', check: s => s.found }
    ], 'Oppgaver i labben');
    host.appendChild(tasks.el);
    function show() {
      if (reading == null) { lcd.textContent = '– – –'; sub.innerHTML = `Prøvespenning ${Uprov} V DC · ${mode === 'LN-PE' ? 'L+N mot PE' : 'L mot N'} · ${sel === 'alle' ? 'alle kurser' : 'kurs ' + NAMES[+sel]}`; return; }
      lcd.textContent = reading > 999 ? '> 999 MΩ' : reading < 0.01 ? si(reading * 1e6, 'Ω') : num(reading, 3) + ' MΩ';
      const okv = reading >= 1;
      if (reading < 0.01) { sub.innerHTML = '<b style="color:var(--hot)">Du måler gjennom lampene og apparatene som står mellom L og N, ikke isolasjonen.</b> Koble fra utstyret, eller mål L+N mot PE.'; return; }
      sub.innerHTML = `Prøvespenning ${Uprov} V DC. Lekkasjestrøm I = U/R = ${si(Uprov / (reading * 1e6), 'A')}. ` + (Uprov !== 500 ? '<b>Feil prøvespenning for dette anlegget.</b>' : okv ? '<b style="color:var(--good)">Godkjent (≥ 1 MΩ)</b>' : '<b style="color:var(--hot)">Ikke godkjent (< 1 MΩ)</b>');
    }
    function measure() {
      const idx = sel === 'alle' ? [0, 1, 2, 3, 4, 5] : [+sel];
      let G = idx.reduce((a, i) => a + 1 / Rk[i], 0);
      if (mode === 'L-N' && !loadsOff) G += idx.length * 1 / 0.0001; // lampe/apparat ≈ 100 Ω
      // Litt avhengighet av prøvespenningen (svake punkter slår gjennom ved høyere spenning)
      let R = 1 / G;
      if (mode === 'LN-PE' && idx.includes(bad) && Uprov >= 500) R = 1 / (G + 0.15 / Rk[bad]);
      reading = R;
      if (Uprov === 500) st.u500 = true;
      if (sel === 'alle' && mode === 'LN-PE') st.alle = true;
      if (mode === 'L-N' && !loadsOff) st.lnLoad = true;
      if (mode === 'L-N' && loadsOff) st.lnFree = true;
      show(); tasks.update(st);
    }
    newBoard();
    show();
  }

  /* ================================================================
     Oppgaver
     ================================================================ */
  const R = EV.rnd;
  const GEN = [
    { id: 'isopar', title: 'Isolasjonsresistanser i parallell', gen() {
      const rs = [R.pick([20, 50, 100]), R.pick([40, 80, 200]), R.pick([10, 25, 60]), R.pick([100, 300, 500])];
      const Rt = 1 / rs.reduce((a, r) => a + 1 / r, 0);
      return { q: `Fire kurser har isolasjonsresistans <b>${rs.join(' MΩ, ')} MΩ</b>. Hva viser instrumentet når alle måles samlet fra hovedbryteren?`,
        ask: [{ label: 'R<sub>total</sub>', unit: 'MΩ', value: Rt }],
        solution: EV.steps(['Isolasjonsresistansene står i parallell.', `1/R = ${rs.map(r => '1/' + r).join(' + ')} = ${num(1 / Rt, 4)} 1/MΩ`, `R = <b>${num(Rt, 4)} MΩ</b>`]) };
    } },
    { id: 'lekk', title: 'Lekkasjestrøm', gen() {
      const U = R.pick([250, 500, 1000]), Rm = R.pick([0.5, 1, 2, 10, 50]);
      return { q: `En isolasjonstester gir <b>${U} V DC</b> og viser <b>${num(Rm)} MΩ</b>. Hvor stor strøm går gjennom isolasjonen?`,
        ask: [{ label: 'I', unit: 'A', value: U / (Rm * 1e6) }],
        solution: EV.steps([`I = U/R = ${U}/(${num(Rm)}·10⁶) = <b>${si(U / (Rm * 1e6), 'A')}</b>`]) };
    } },
    { id: 'ik2', title: 'To- og trepolet kortslutning', gen() {
      const Ik3 = R.pick([1500, 2500, 4000, 6000, 10000]);
      return { q: `Den trepolede kortslutningsstrømmen et sted i anlegget er <b>${num(Ik3)} A</b>. Hvor stor er den topolede?`,
        ask: [{ label: 'I<sub>k2</sub>', unit: 'A', value: Ik3 * S3 / 2 }],
        solution: EV.steps(['I<sub>k3</sub> = U/(√3·Z) og I<sub>k2</sub> = U/(2·Z)', `I<sub>k2</sub> = (√3/2)·I<sub>k3</sub> = 0,866·${num(Ik3)} = <b>${num(Ik3 * S3 / 2, 4)} A</b>`]) };
    } },
    { id: 'zn', title: 'Nettimpedans fra I<sub>k3</sub>', gen() {
      const U = R.pick([230, 400]), Ik3 = R.pick([2000, 3000, 5000, 8000]);
      const Z = U / (S3 * Ik3);
      return { q: `Nettselskapet oppgir I<sub>k3</sub> = <b>${num(Ik3)} A</b> ved inntaket i et <b>${U} V</b>-nett. Hvor stor er nettimpedansen per fase?`,
        ask: [{ label: 'Z<sub>n</sub>', unit: 'Ω', value: Z }],
        solution: EV.steps([`Z<sub>n</sub> = U/(√3·I<sub>k3</sub>) = ${U}/(1,732·${num(Ik3)}) = <b>${num(Z * 1000, 4)} mΩ</b>`]) };
    } },
    { id: 'lmaks', title: 'Største kabellengde', gen() {
      const In = R.pick([10, 16, 20]), A = R.pick([1.5, 2.5, 4]), Z0 = R.pick([0.2, 0.3, 0.5]);
      const Zmax = 230 / (5 * In), lmax = (Zmax - Z0) * A / (2 * RHO);
      return { q: `En kurs i TN-nett skal ha <b>B${In}</b> og kabel <b>${num(A)} mm²</b> kobber (PE like tykk). Sløyfeimpedansen fram til fordelingen er <b>${num(Z0)} Ω</b>. Hvor lang kan kursen maksimalt være for momentan utløsning?`,
        ask: [{ label: 'l<sub>maks</sub>', unit: 'm', value: lmax }],
        solution: EV.steps([`Z<sub>s,maks</sub> = 230/(5·${In}) = ${num(Zmax, 4)} Ω`, `Kabelen kan bidra med ${num(Zmax, 4)} − ${num(Z0)} = ${num(Zmax - Z0, 4)} Ω`, `Sløyfen er fase + PE: 2·ρ·l/A ≤ ${num(Zmax - Z0, 4)} Ω`, `l ≤ ${num(Zmax - Z0, 4)}·${num(A)}/(2·0,0175) = <b>${num(lmax, 4)} m</b>`]) };
    } },
    { id: 'aron', title: 'To wattmetre', gen() {
      const P1 = R.pick([3000, 4000, 5200]), P2 = R.pick([800, 1500, 2600]);
      const P = P1 + P2, phi = Math.atan(S3 * (P1 - P2) / P);
      return { q: `Med to-wattmetermetoden viser W1 <b>${num(P1)} W</b> og W2 <b>${num(P2)} W</b>. Lasten er symmetrisk. Finn total effekt og cos φ.`,
        ask: [{ label: 'P', unit: 'W', value: P }, { label: 'cos φ', unit: '', value: Math.cos(phi) }],
        solution: EV.steps([`P = P<sub>1</sub> + P<sub>2</sub> = <b>${num(P)} W</b>`, `tan φ = √3·(P<sub>1</sub> − P<sub>2</sub>)/(P<sub>1</sub> + P<sub>2</sub>) = 1,732·${num(P1 - P2)}/${num(P)} = ${num(Math.tan(phi), 4)}`, `φ = ${num(EV.deg(phi), 4)}°, cos φ = <b>${num(Math.cos(phi), 3)}</b>`]) };
    } },
    { id: 'aron2', title: 'Hva viser wattmetrene?', gen() {
      const U = 400, I = R.pick([10, 16, 25]), c = R.pick([0.4, 0.5, 0.7, 0.9]);
      const phi = Math.acos(c), P1 = U * I * Math.cos(30 * RAD - phi), P2 = U * I * Math.cos(30 * RAD + phi);
      return { q: `En symmetrisk last på <b>400 V</b> trekker <b>${I} A</b> med cos φ = <b>${num(c)}</b>. Hva viser de to wattmetrene i Aron-kobling?`,
        ask: [{ label: 'P<sub>1</sub>', unit: 'W', value: P1 }, { label: 'P<sub>2</sub>', unit: 'W', value: P2 }],
        solution: EV.steps([`φ = ${num(EV.deg(phi), 4)}°`, `P<sub>1</sub> = U·I·cos(30° − φ) = <b>${num(P1, 4)} W</b>`, `P<sub>2</sub> = U·I·cos(30° + φ) = <b>${num(P2, 4)} W</b>`, P2 < 0 ? 'P<sub>2</sub> er negativ fordi cos φ < 0,5.' : `Kontroll: P<sub>1</sub> + P<sub>2</sub> = ${num(P1 + P2, 4)} W = √3·U·I·cos φ`]) };
    } },
    { id: 'n3h', title: '3. harmoniske i N', gen() {
      const I1 = R.pick([10, 16, 20]), p = R.pick([20, 30, 50, 70]);
      const I3 = I1 * p / 100;
      return { q: `Hver fase har grunntone <b>${I1} A</b> og <b>${p} %</b> 3. harmoniske. Lasten er ellers symmetrisk. Hvor stor strøm går i N, og hva er true RMS-strømmen i hver fase (se bort fra andre harmoniske)?`,
        ask: [{ label: 'I<sub>N</sub>', unit: 'A', value: 3 * I3 }, { label: 'I<sub>fase</sub>', unit: 'A', value: Math.hypot(I1, I3) }],
        solution: EV.steps([`I<sub>3</sub> = ${p} % av ${I1} A = ${num(I3, 4)} A`, `3. harmoniske er i fase i alle tre faser: I<sub>N</sub> = 3·I<sub>3</sub> = <b>${num(3 * I3, 4)} A</b>`, `I<sub>fase</sub> = √(I<sub>1</sub>² + I<sub>3</sub>²) = <b>${num(Math.hypot(I1, I3), 4)} A</b>`, 3 * I3 > Math.hypot(I1, I3) ? 'N fører mer strøm enn fasene! N må dimensjoneres for det.' : '']) };
    } },
    { id: 'thd', title: 'THD', gen() {
      const I1 = R.pick([5, 10, 20]), a = R.pick([10, 20, 30]), b = R.pick([5, 10, 15]);
      const thd = Math.hypot(a, b);
      return { q: `En strøm har grunntone <b>${I1} A</b>, 3. harmoniske <b>${num(I1 * a / 100)} A</b> og 5. harmoniske <b>${num(I1 * b / 100)} A</b>. Finn THD<sub>I</sub> og true RMS-verdien.`,
        ask: [{ label: 'THD<sub>I</sub>', unit: '%', value: thd }, { label: 'I<sub>RMS</sub>', unit: 'A', value: I1 * Math.sqrt(1 + (thd / 100) ** 2) }],
        solution: EV.steps([`THD<sub>I</sub> = √(I<sub>3</sub>² + I<sub>5</sub>²)/I<sub>1</sub> = √(${num(I1 * a / 100)}² + ${num(I1 * b / 100)}²)/${I1} = <b>${num(thd, 4)} %</b>`, `I<sub>RMS</sub> = √(I<sub>1</sub>² + I<sub>3</sub>² + I<sub>5</sub>²) = <b>${num(I1 * Math.sqrt(1 + (thd / 100) ** 2), 4)} A</b>`]) };
    } }
  ];

  /* ================================================================
     Kapittelet
     ================================================================ */
  function render(main, ch) {
    EV.chapterPage(main, ch, [
      { id: 'sluttkontroll', kicker: '12.1', title: 'Målinger ved sluttkontroll', render(s) {
        s.append(
          el('p', { html: 'Før et anlegg tas i bruk skal det kontrolleres og måles. De viktigste målingene er:' }),
          el('div', { class: 'table-wrap' }, el('table', {}, [el('thead', {}, el('tr', {}, ['Måling', 'Hva du finner ut', 'Instrument'].map(t => el('th', { text: t })))),
            el('tbody', {}, [
              ['Kontinuitet i PE og utjevningsforbindelser', 'At PE er hel og har lav resistans', 'Lavohmmeter (≥ 200 mA)'],
              ['Isolasjonsresistans', 'At isolasjonen mellom ledere og mot jord er god', 'Isolasjonstester (250/500/1000 V DC)'],
              ['Polaritet og fasefølge', 'At bryterne bryter fasen, og at motorer får riktig dreieretning', 'Fasefølgeindikator'],
              ['Sløyfeimpedans og kortslutningsstrøm', 'At vernet løser ut raskt nok ved feil', 'Sløyfeimpedansmåler'],
              ['Jordelektrode R<sub>A</sub> (TT/IT)', 'At jordingen er god nok for vernet', 'Jordmåler'],
              ['Test av jordfeilbryter', 'At den løser ut innen kravet ved I<sub>Δn</sub>', 'Installasjonstester'],
              ['Spenningsfall', 'At spenningen ute på kursen er god nok', 'Beregning eller måling']
            ].map(r => el('tr', {}, r.map(c => el('td', { html: c })))))])),
          el('div', { class: 'table-wrap' }, el('table', {}, [el('thead', {}, el('tr', {}, ['Anleggets spenning', 'Prøvespenning DC', 'Minste isolasjonsresistans'].map(t => el('th', { text: t })))),
            el('tbody', {}, [['SELV og PELV', '250 V', '0,5 MΩ'], ['Til og med 500 V (230 V og 400 V)', '500 V', '1,0 MΩ'], ['Over 500 V (690 V)', '1000 V', '1,0 MΩ']].map(r => el('tr', {}, r.map(c => el('td', { html: c })))))])),
          EV.callout('book', 'Kilde', 'Verdiene for isolasjonsmåling er fra NEK 400-6. Sjekk alltid gjeldende utgave av normen.'),
          EV.callout('safety', 'Før isolasjonsmåling', 'Anlegget skal være spenningsløst, og elektronikk (dimmere, LED-drivere, overspenningsvern, varmekabeltermostater) kobles fra, ellers kan det bli ødelagt av prøvespenningen. Utlad kabelen etterpå: den er en kondensator og kan holde på spenningen.')
        );
      } },
      { id: 'labb', kicker: 'Labb', title: 'Isolasjonsmåling av tavla', kind: 'lab', render: labSection },
      { id: 'kortslutning', kicker: '12.2', title: 'Kortslutningsstrøm', render(s) {
        s.append(EV.formulaTable([
          ['Trepolet', 'I<sub>k3</sub> = U/(√3·Z)', 'A'],
          ['Topolet', 'I<sub>k2</sub> = U/(2·Z) = 0,866·I<sub>k3</sub>', 'A'],
          ['Enpolet (TN, fase–PE)', 'I<sub>k1</sub> = U<sub>0</sub>/Z<sub>s</sub>', 'A']
        ]));
        ikFigure(s);
        s.append(EV.callout('note', 'Forenkling', 'Her legges impedansene sammen som tall (aritmetisk), og kabelens resistans er regnet ved 20 °C. En varm leder har høyere resistans, og i praksis brukes beregningsprogram eller målte verdier.'));
      } },
      { id: 'effektmaling', kicker: '12.3', title: 'Effektmåling i trefase', render(s) {
        s.append(el('ul', {}, [
          el('li', { html: '<b>Ett wattmeter</b> (fase–N) ×3: bare ved symmetrisk last og med N tilgjengelig.' }),
          el('li', { html: '<b>Tre wattmetre</b>: én per fase mot N. Fungerer alltid i nett med N. P = P<sub>1</sub> + P<sub>2</sub> + P<sub>3</sub>.' }),
          el('li', { html: '<b>To wattmetre (Aron)</b>: i nett uten N, for eksempel 230 V IT. P = P<sub>1</sub> + P<sub>2</sub>.' })
        ]));
        aronFigure(s);
      } },
      { id: 'harmoniske', kicker: '12.4', title: 'Overharmoniske strømmer', render(s) {
        harmFigure(s);
        s.append(
          EV.callout('trap', 'Bruk true RMS-instrument', 'Et vanlig (middelverdiretting) instrument regner om fra middelverdi med formfaktoren 1,11 for sinus. Med forvrengt strøm blir avlesningen feil. Et true RMS-instrument måler riktig.'),
          EV.callout('safety', 'Overbelastet N', 'Med mange LED-drivere og PC-er kan N få mer strøm enn fasene, selv om lasten er jevnt fordelt. N sikres ikke, så den kan bli overopphetet. Dette er grunnen til at N ikke skal ha mindre tverrsnitt enn fasene når andelen 3. harmoniske er stor.')
        );
      } },
      { id: 'fallgruver', kicker: 'Fallgruver', title: 'Dette går ofte galt', render(s) {
        s.appendChild(EV.traps([
          ['Isolasjonsmåling med last tilkoblet', 'Måler du L mot N med lamper tilkoblet, måler du lampene. Koble fra, eller mål L+N mot PE.'],
          ['Parallelle isolasjonsresistanser', 'Samlet verdi for hele tavla er lavere enn hver kurs. En lav samlet verdi betyr ikke nødvendigvis at én kurs er dårlig.'],
          ['Største og minste I<sub>k</sub>', 'Største I<sub>k</sub> (ved inntaket) brukes for bryteevne. Minste I<sub>k</sub> (i enden) brukes for utløsning.'],
          ['Negativ visning på W2', 'Ved cos φ under 0,5 viser det ene wattmeteret negativt. Det skal trekkes fra, ikke legges til.'],
          ['3. harmoniske i N', 'Den opphever seg ikke. Den summeres: I<sub>N</sub> = 3·I<sub>3</sub>.']
        ]));
      } },
      { id: 'oppgaver', kicker: 'Øving', title: 'Regneoppgaver', render(s) {
        const q = el('div'); s.appendChild(q);
        new EV.Quiz(q, { key: 'kap12', generators: GEN });
      } },
      { id: 'formler', kicker: 'Oppsummering', title: 'Formler i kapittel 12', render(s) {
        s.append(EV.formulaTable([
          ['Isolasjon i parallell', '1/R = 1/R<sub>1</sub> + 1/R<sub>2</sub> + …', 'Ω'],
          ['Nettimpedans', 'Z<sub>n</sub> = U/(√3·I<sub>k3</sub>)', 'Ω'],
          ['Topolet kortslutning', 'I<sub>k2</sub> = 0,866·I<sub>k3</sub>', 'A'],
          ['Største kabellengde (TN)', 'l = (Z<sub>s,maks</sub> − Z<sub>0</sub>)·A/(2·ρ)', 'm'],
          ['To wattmetre', 'P = P<sub>1</sub> + P<sub>2</sub>, tan φ = √3·(P<sub>1</sub> − P<sub>2</sub>)/(P<sub>1</sub> + P<sub>2</sub>)', 'W'],
          ['3. harmoniske i N', 'I<sub>N</sub> = 3·I<sub>3</sub>', 'A'],
          ['THD', 'THD<sub>I</sub> = √(I<sub>3</sub>² + I<sub>5</sub>² + …)/I<sub>1</sub>', '%'],
          ['True RMS', 'I = √(I<sub>1</sub>² + I<sub>3</sub>² + I<sub>5</sub>² + …)', 'A']
        ]));
      } }
    ]);
  }

  EV.registerChapter('kap12', {
    generators: GEN,
    lead: 'Et anlegg skal måles før det tas i bruk. Her isolasjonsmåler du en tavle, finner kortslutningsstrømmen, måler effekt med to wattmetre og ser hvorfor overharmoniske kan overbelaste N.',
    question: 'Hvordan kan N få mer strøm enn fasene når lasten er helt jevnt fordelt?',
    render
  });
})(window.EV);
