/* Kapittel 11 – Energiforsyningssystemer (TN, TT, IT) */
(function (EV) {
  'use strict';
  const el = EV.el, svg = EV.svg, num = EV.num, si = EV.si, Y = EV.sym, T = Y.text;
  const v = t => el('span', { class: 'v', text: t });
  const COL = ['#b0703c', 'var(--ink)', '#8a8f98'], NCOL = '#3b82f6', PECOL = '#4caf50', EARTH = '#9a7b4f';
  const yL = [40, 70, 100], yN = 130, yPE = 160, yG = 240;

  function earthSym(x, y, label) {
    return svg('g', {}, [
      svg('line', { x1: x, y1: y - 12, x2: x, y2: y, stroke: PECOL, 'stroke-width': 2.5 }),
      svg('line', { x1: x - 12, y1: y, x2: x + 12, y2: y, stroke: 'var(--ink)', 'stroke-width': 2.5 }),
      svg('line', { x1: x - 8, y1: y + 5, x2: x + 8, y2: y + 5, stroke: 'var(--ink)', 'stroke-width': 2 }),
      svg('line', { x1: x - 4, y1: y + 10, x2: x + 4, y2: y + 10, stroke: 'var(--ink)', 'stroke-width': 2 }),
      label ? T(x + 16, y + 4, label, 'font-size:12px;font-weight:600') : null
    ]);
  }
  function zigzag(x1, y1, x2, y2, label) {
    const n = 5, pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, off = (i % 2 ? 7 : -7) * (i > 0 && i < n ? 1 : 0);
      const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
      pts.push([x1 + dx * t - dy / L * off, y1 + dy * t + dx / L * off]);
    }
    return svg('g', {}, [Y.wire(pts, { color: 'var(--hot)', width: 3 }), label ? T(x2 + 6, (y1 + y2) / 2, label, 'font-size:11px;font-weight:700;fill:var(--hot)') : null]);
  }
  function person(x, y) {
    return svg('g', { stroke: 'var(--ink)', 'stroke-width': 2.5, fill: 'none' }, [
      svg('circle', { cx: x, cy: y - 92, r: 9 }), svg('line', { x1: x, y1: y - 83, x2: x, y2: y - 40 }),
      svg('line', { x1: x, y1: y - 72, x2: x - 22, y2: y - 104 }), svg('line', { x1: x, y1: y - 40, x2: x - 10, y2: y }), svg('line', { x1: x, y1: y - 40, x2: x + 10, y2: y })
    ]);
  }

  /** Tegner et forsyningssystem. sys: 'TN-C' | 'TN-S' | 'TN-C-S' | 'TT' | 'IT'. o: {fault, second, person} */
  function drawSystem(g, sys, o) {
    o = o || {};
    const isIT = sys === 'IT', hasN = !isIT;
    // jord
    g.append(svg('line', { x1: 10, y1: yG, x2: 630, y2: yG, stroke: EARTH, 'stroke-width': 2, 'stroke-dasharray': '8 4' }), T(16, yG + 15, 'jord', 'font-size:11px;fill:' + EARTH));
    // trafo
    g.append(svg('rect', { x: 20, y: 25, width: 80, height: 120, rx: 8, fill: 'var(--surface-2)', stroke: 'var(--ink)', 'stroke-width': 2 }), T(60, 78, 'Trafo', 'font-size:13px;font-weight:700', 'middle'), T(60, 95, isIT ? '230 V' : '400/230 V', 'font-size:11px', 'middle'));
    // faseledere
    yL.forEach((y, i) => {
      const end = (i === 0) ? 550 : (isIT && i === 1) ? 520 : 440;
      g.append(Y.wire([[100, y], [end, y]], { color: COL[i] }), T(108, y - 5, 'L' + (i + 1), 'font-size:11px;font-weight:700;fill:' + COL[i]));
      if (end === 440) g.append(T(446, y + 4, '…', 'font-size:12px;fill:var(--muted)'));
    });
    // nøytralpunkt, N, PE
    if (sys === 'TN-C') {
      g.append(Y.wire([[100, yN], [520, yN]], { color: PECOL, width: 3 }), Y.wire([[100, yN], [100, yN]], {}), T(108, yN - 5, 'PEN', 'font-size:11px;font-weight:700;fill:' + PECOL), Y.wire([[470, yN], [470, yN]]), Y.dot(470, yN));
    } else if (sys === 'TN-S') {
      g.append(Y.wire([[100, yN], [520, yN]], { color: NCOL }), T(108, yN - 5, 'N', 'font-size:11px;font-weight:700;fill:' + NCOL),
        Y.wire([[125, yN], [125, yPE], [470, yPE]], { color: PECOL }), Y.dot(125, yN), T(132, yPE - 5, 'PE', 'font-size:11px;font-weight:700;fill:' + PECOL));
    } else if (sys === 'TN-C-S') {
      g.append(Y.wire([[100, yN], [300, yN]], { color: PECOL, width: 3 }), T(108, yN - 5, 'PEN', 'font-size:11px;font-weight:700;fill:' + PECOL),
        Y.wire([[300, yN], [520, yN]], { color: NCOL }), T(310, yN - 5, 'N', 'font-size:11px;font-weight:700;fill:' + NCOL),
        Y.wire([[300, yN], [300, yPE], [470, yPE]], { color: PECOL }), Y.dot(300, yN), T(310, yPE - 5, 'PE', 'font-size:11px;font-weight:700;fill:' + PECOL),
        Y.wire([[300, yPE], [300, 203]], { color: PECOL }), earthSym(300, 215, 'RA'));
    } else if (sys === 'TT') {
      g.append(Y.wire([[100, yN], [520, yN]], { color: NCOL }), T(108, yN - 5, 'N', 'font-size:11px;font-weight:700;fill:' + NCOL),
        Y.wire([[470, yPE], [400, yPE], [400, 203]], { color: PECOL }), T(408, yPE - 5, 'PE', 'font-size:11px;font-weight:700;fill:' + PECOL), earthSym(400, 215, 'RA'));
    } else {
      g.append(Y.wire([[470, yPE], [340, yPE]], { color: PECOL }), T(346, yPE - 5, 'PE', 'font-size:11px;font-weight:700;fill:' + PECOL),
        Y.wire([[400, yPE], [400, 203]], { color: PECOL }), Y.dot(400, yPE), earthSym(400, 215, 'RA'));
      // kabelkapasitanser
      [0, 1, 2].forEach(i => {
        const x = 180 + i * 28;
        g.append(svg('line', { x1: x, y1: yL[i], x2: x, y2: 205, stroke: 'var(--muted)', 'stroke-dasharray': '2 3' }), Y.dot(x, yL[i]),
          svg('line', { x1: x - 8, y1: 205, x2: x + 8, y2: 205, stroke: 'var(--muted)', 'stroke-width': 2 }), svg('line', { x1: x - 8, y1: 211, x2: x + 8, y2: 211, stroke: 'var(--muted)', 'stroke-width': 2 }),
          svg('line', { x1: x, y1: 211, x2: x, y2: yG, stroke: 'var(--muted)', 'stroke-dasharray': '2 3' }));
      });
      g.append(T(208, 228, 'C', 'font-size:11px;fill:var(--muted)', 'middle'));
    }
    // systemjording ved trafo
    if (sys !== 'IT') g.append(Y.wire([[60, 145], [60, 203]], { color: PECOL }), earthSym(60, 215, 'RB'), Y.wire([[100, yN], [100, yN]]));
    else g.append(svg('line', { x1: 60, y1: 145, x2: 60, y2: 175, stroke: 'var(--muted)', 'stroke-dasharray': '3 3' }), T(68, 172, 'isolert', 'font-size:11px;fill:var(--muted)'));
    // apparat med metallkapsling og last
    g.append(svg('rect', { x: 470, y: 25, width: 100, height: 150, rx: 4, fill: 'none', stroke: 'var(--muted)', 'stroke-width': 3, 'stroke-dasharray': '6 3' }), T(520, 190, 'Apparat i metall', 'font-size:11px', 'middle'));
    const ret = isIT ? yL[1] : yN, mid = (yL[0] + ret) / 2;
    g.append(Y.wire([[520, yL[0]], [520, mid - 10]]), svg('rect', { x: 508, y: mid - 10, width: 24, height: 20, fill: 'var(--surface)', stroke: 'var(--ink)', 'stroke-width': 2 }), Y.wire([[520, mid + 10], [520, ret]]), Y.dot(520, yL[0]));
    if (sys !== 'TN-C') g.append(Y.dot(470, yPE));
    if (o.fault) g.append(zigzag(550, yL[0], 570, 78, 'feil'));
    if (o.second) g.append(zigzag(360, yL[1], 360, yPE, '2. feil'), Y.dot(360, yL[1]), Y.dot(360, yPE));
    if (o.person) g.append(person(605, yG), svg('line', { x1: 583, y1: yG - 104, x2: 570, y2: yG - 110, stroke: 'var(--ink)', 'stroke-width': 2.5 }));
  }

  /** Strømveien for feilstrømmen i hvert system */
  function faultPaths(sys, second) {
    const start = [[100, yL[0]], [550, yL[0]], [570, 78], [570, yPE]];
    if (sys === 'TN-C') return [[[100, yL[0]], [550, yL[0]], [570, 78], [570, yN], [100, yN]]];
    if (sys === 'TN-S') return [start.concat([[470, yPE], [125, yPE], [125, yN], [100, yN]])];
    if (sys === 'TN-C-S') return [start.concat([[470, yPE], [300, yPE], [300, yN], [100, yN]])];
    if (sys === 'TT') return [start.concat([[470, yPE], [400, yPE], [400, yG], [60, yG], [60, 145]])];
    if (second) return [start.concat([[470, yPE], [360, yPE], [360, yL[1]], [100, yL[1]]])];
    return [start.concat([[470, yPE], [400, yPE], [400, yG], [236, yG], [236, yL[2]]]), [[400, yG], [208, yG], [208, yL[1]]]];
  }

  /* ================================================================
     Figur 1: systemene
     ================================================================ */
  function systemFigure(host) {
    const f = EV.figure('Fem systemer', 'Velg system og se hvordan transformatorens nøytralpunkt og apparatets metallkapsling er koblet til jord.');
    let sys = 'TN-C-S';
    const s = svg('svg', { viewBox: '0 0 640 260', class: 'fig', role: 'img', 'aria-label': 'Skisse av forsyningssystem' });
    const g = svg('g'); s.appendChild(g);
    const info = el('div', { class: 'small calc' });
    const TXT = {
      'TN-C': '<b>T</b>: nøytralpunktet er jordet. <b>N</b>: kapslingen er koblet til nøytralpunktet. <b>C</b>: N og PE er <b>samme leder</b> (PEN). Brukes i fordelingsnettet, men ikke i nye boliginstallasjoner. Ryker PEN, kan kapslingene få spenning.',
      'TN-S': '<b>T</b>: nøytralpunktet er jordet. <b>N</b>: kapslingen er koblet til nøytralpunktet. <b>S</b>: N og PE er <b>separate</b> ledere hele veien fra trafoen.',
      'TN-C-S': 'PEN fram til inntaket, og deretter separat N og PE. Ved inntaket er PE også koblet til en lokal jordelektrode. Vanlig i nye 400 V-anlegg i Norge.',
      'TT': '<b>T</b>: nøytralpunktet er jordet. <b>T</b>: kapslingen har sin <b>egen jordelektrode</b> R<sub>A</sub>. Feilstrømmen må gå gjennom jorda, så den blir liten. Jordfeilbryter er nødvendig.',
      'IT': '<b>I</b>: nøytralpunktet er <b>isolert</b> fra jord (eller jordet over høy impedans). <b>T</b>: kapslingen har egen jordelektrode. Vanlig 230 V-nett i eldre norske boliger. Den første jordfeilen gir bare en liten kapasitiv strøm.'
    };
    const ctrls = el('div', { class: 'controls' }, [EV.segmented(['TN-C', 'TN-S', 'TN-C-S', 'TT', 'IT'].map(x => ({ value: x, label: x })), sys, x => { sys = x; draw(); }), info]);
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s]), ctrls]));
    host.appendChild(f);
    function draw() { EV.clear(g); drawSystem(g, sys, {}); info.innerHTML = TXT[sys]; }
    draw();
  }

  /* ================================================================
     Labb: jordfeilsimulator
     ================================================================ */
  function labSection(host) {
    host.appendChild(el('p', { html: 'L1 får kontakt med metallkapslingen på et apparat, og en person tar på kapslingen. Velg system og vern, og se hvor feilstrømmen går, hvor stor berøringsspenningen blir, og om vernet kobler ut. Kursen har automatsikring <b>B16</b>, som løser ut momentant ved 5·I<sub>n</sub> = 80 A.' }));
    const st0 = { sys: 'TN-C-S', rcd: false, second: false, Zs: 1.2, RA: 50, RB: 5, C: 1 };
    const st = Object.assign({}, st0);
    const f = EV.figure('Jordfeil i anlegget', null);
    const s = svg('svg', { viewBox: '0 0 640 260', class: 'fig', role: 'img', 'aria-label': 'Jordfeil med strømvei' });
    const g = svg('g'), gp = svg('g'); s.append(g, gp);
    const outs = { I: v(''), Ub: v(''), Ib: v(''), dev: v('') };
    const zS = EV.slider({ label: 'Sløyfeimpedans Z<sub>s</sub>', min: 0.2, max: 5, step: 0.05, value: st.Zs, unit: 'Ω', fmt: x => num(x, 3) + ' Ω', oninput: x => { st.Zs = x; update(); } });
    const raS = EV.slider({ label: 'Jordelektrode R<sub>A</sub>', min: 1, max: 2000, log: true, value: st.RA, unit: 'Ω', oninput: x => { st.RA = x; update(); } });
    const rbS = EV.slider({ label: 'Systemjord R<sub>B</sub>', min: 0.5, max: 50, log: true, value: st.RB, unit: 'Ω', oninput: x => { st.RB = x; update(); } });
    const cS = EV.slider({ label: 'Kapasitans per fase C', min: 0.1, max: 10, log: true, value: st.C, fmt: x => si(x * 1e-6, 'F'), oninput: x => { st.C = x; update(); } });
    const secondBox = el('label', { class: 'small' }, [el('input', { type: 'checkbox', onchange: e => { st.second = e.target.checked; update(); } }), ' 2. feil: L2 mot PE i et annet apparat']);
    const ctrls = el('div', { class: 'controls' }, [
      EV.segmented(['TN-C-S', 'TT', 'IT'].map(x => ({ value: x, label: x })), st.sys, x => { st.sys = x; update(); }),
      el('label', { class: 'small' }, [el('input', { type: 'checkbox', onchange: e => { st.rcd = e.target.checked; update(); } }), ' Jordfeilbryter 30 mA']),
      secondBox, zS.el, raS.el, rbS.el, cS.el,
      el('div', { class: 'stats' }, [EV.stat('Feilstrøm', outs.I, 'hi'), EV.stat('Berøringsspenning U<sub>B</sub>', outs.Ub, 'hi'), EV.stat('Strøm gjennom personen (≈ U<sub>B</sub>/1000 Ω)', outs.Ib), EV.stat('Vern', outs.dev)])
    ]);
    const note = el('div', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, note]), ctrls]));
    host.appendChild(f);
    const tasks = EV.taskList([
      { text: '<b>TN-C-S</b> uten jordfeilbryter: få automatsikringen til å løse ut momentant.', hint: 'Feilstrømmen I<sub>k</sub> = 230 V/Z<sub>s</sub> må være minst 80 A. Det krever Z<sub>s</sub> ≤ 230/80 = 2,875 Ω.', check: r => r.sys === 'TN-C-S' && !r.rcd && r.mcb },
      { text: '<b>TN-C-S</b>: øk Z<sub>s</sub> til automaten <b>ikke</b> løser ut momentant. Hva er da farlig?', hint: 'Over 2,875 Ω går strømmen under 80 A. Kapslingen står på ca. 115 V så lenge feilen varer.', check: r => r.sys === 'TN-C-S' && !r.rcd && !r.mcb },
      { text: '<b>TT</b> uten jordfeilbryter: se at automaten ikke løser ut, og at personen er i fare.', hint: 'Feilstrømmen må gjennom R<sub>A</sub> og R<sub>B</sub> i jorda og blir bare noen få ampere.', check: r => r.sys === 'TT' && !r.rcd && r.Ub > 50 },
      { text: '<b>TT</b> med jordfeilbryter: få en sikker utkobling.', hint: 'Slå på jordfeilbryteren. Den løser ut når feilstrømmen er over 30 mA.', check: r => r.sys === 'TT' && r.rcd && r.tripped },
      { text: '<b>IT</b>, første feil uten jordfeilbryter: hvor stor er berøringsspenningen?', hint: 'Strømmen går bare gjennom kabelkapasitansen og blir liten. Ingen utkobling, men jordfeilvarslingen skal gi alarm.', check: r => r.sys === 'IT' && !r.second && !r.rcd && r.Ub < 50 },
      { text: '<b>IT</b>, andre feil (på en annen fase): løser automaten ut?', hint: 'Kryss av for 2. feil. Nå blir det kortslutning mellom L1 og L2 gjennom PE.', check: r => r.sys === 'IT' && r.second && r.mcb }
    ], 'Oppgaver i labben');
    host.appendChild(tasks.el);
    let paths = [], off = 0;
    EV.animate(s, dt => { off = (off - dt * 60) % 1000; paths.forEach(p => p.setAttribute('stroke-dashoffset', off)); });
    function update(init) {
      const U0 = 230, w = 2 * Math.PI * 50;
      let I = 0, Ub = 0, txt = '';
      if (st.sys === 'TN-C-S') { I = U0 / st.Zs; Ub = I * st.Zs / 2; txt = `I<sub>k</sub> = U<sub>0</sub>/Z<sub>s</sub> = 230/${num(st.Zs, 3)} = <b>${si(I, 'A')}</b>. Feilstrømmen går i PE tilbake til trafoen. Er PE og faseleder like tykke, får kapslingen ca. halve spenningen: U<sub>B</sub> ≈ ${num(Ub, 3)} V til vernet kobler ut.`; }
      else if (st.sys === 'TT') { I = U0 / (st.RA + st.RB); Ub = I * st.RA; txt = `I<sub>f</sub> = U<sub>0</sub>/(R<sub>A</sub> + R<sub>B</sub>) = 230/(${num(st.RA, 3)} + ${num(st.RB, 3)}) = <b>${si(I, 'A')}</b>. U<sub>B</sub> = I<sub>f</sub>·R<sub>A</sub> = ${num(Ub, 3)} V. Krav: R<sub>A</sub>·I<sub>Δn</sub> ≤ 50 V.`; }
      else if (!st.second) { const Uf = U0 / Math.sqrt(3); I = 3 * Uf * w * st.C * 1e-6; Ub = I * st.RA; txt = `Første feil: strømmen går tilbake gjennom kapasitansen til L2 og L3. I<sub>C</sub> = 3·U<sub>f</sub>·ω·C = 3·${num(Uf, 4)}·314·${num(st.C, 3)}·10⁻⁶ = <b>${si(I, 'A')}</b>. U<sub>B</sub> = I<sub>C</sub>·R<sub>A</sub> = ${num(Ub, 3)} V. De friske fasene får nå 230 V mot jord i stedet for 133 V.`; }
      else { I = U0 / (2 * st.Zs); Ub = U0 / 2; txt = `Andre feil: kortslutning L1–L2 gjennom PE. I<sub>k</sub> = U/(2·Z<sub>s</sub>) = 230/(2·${num(st.Zs, 3)}) = <b>${si(I, 'A')}</b>. Kapslingene får ca. U/2 = 115 V til vernet kobler ut.`; }
      const mcb = I >= 80, rcdTrip = st.rcd && I >= 0.03, tripped = mcb || rcdTrip;
      outs.I.textContent = si(I, 'A'); outs.Ub.textContent = num(Ub, 3) + ' V'; outs.Ib.textContent = si(Ub / 1000, 'A');
      outs.dev.textContent = mcb ? 'B16 løser ut' : rcdTrip ? 'Jordfeilbryter løser ut' : 'Ingen utkobling';
      const danger = !tripped && Ub > 50;
      note.innerHTML = txt + '<br>' + (mcb ? '<b style="color:var(--good)">Automatsikringen kobler ut momentant.</b>' : rcdTrip ? '<b style="color:var(--good)">Jordfeilbryteren kobler ut (innen 40 ms ved 5·I<sub>Δn</sub>).</b>' : danger ? '<b style="color:var(--hot)">Ingen utkobling, og kapslingen har farlig spenning (over 50 V)!</b>' : '<b>Ingen utkobling, men berøringsspenningen er under 50 V.</b>' + (st.sys === 'IT' ? ' Jordfeilvarslingen skal gi alarm, og feilen må rettes raskt.' : ''));
      secondBox.style.display = st.sys === 'IT' ? '' : 'none';
      zS.el.style.display = st.sys === 'TT' || (st.sys === 'IT' && !st.second) ? 'none' : '';
      raS.el.style.display = st.sys === 'TT' || (st.sys === 'IT' && !st.second) ? '' : 'none';
      rbS.el.style.display = st.sys === 'TT' ? '' : 'none';
      cS.el.style.display = st.sys === 'IT' && !st.second ? '' : 'none';
      EV.clear(g); EV.clear(gp);
      drawSystem(g, st.sys, { fault: true, second: st.sys === 'IT' && st.second, person: true });
      paths = faultPaths(st.sys, st.second).map(pts => svg('polyline', { points: pts.map(p => p.join(',')).join(' '), fill: 'none', stroke: tripped ? 'var(--good)' : 'var(--hot)', 'stroke-width': 4, 'stroke-dasharray': '8 10', opacity: 0.85, 'stroke-linecap': 'round' }));
      gp.append(...paths, T(320, 16, tripped ? 'Feilstrømmens vei (vernet kobler ut)' : 'Feilstrømmens vei', 'font-size:12px;font-weight:700;fill:' + (tripped ? 'var(--good)' : 'var(--hot)'), 'middle'));
      if (danger) gp.append(T(605, 112, '⚠', 'font-size:20px;fill:var(--hot)', 'middle'));
      if (!init) tasks.update({ sys: st.sys, rcd: st.rcd, second: st.second, mcb, tripped, Ub });
    }
    update(true);
  }

  /* ================================================================
     Oppgaver
     ================================================================ */
  const R = EV.rnd;
  const GEN = [
    { id: 'tt', title: 'Jordfeil i TT-nett', gen() {
      const RA = R.pick([20, 50, 100, 200]), RB = R.pick([2, 5, 10]);
      const I = 230 / (RA + RB);
      return { q: `I et TT-anlegg (230 V mot jord) får en kapsling kontakt med fase. R<sub>A</sub> = <b>${RA} Ω</b> og R<sub>B</sub> = <b>${RB} Ω</b>. Finn feilstrømmen og berøringsspenningen.`,
        ask: [{ label: 'I<sub>f</sub>', unit: 'A', value: I }, { label: 'U<sub>B</sub>', unit: 'V', value: I * RA }],
        solution: EV.steps([`I<sub>f</sub> = U<sub>0</sub>/(R<sub>A</sub> + R<sub>B</sub>) = 230/${RA + RB} = <b>${num(I, 4)} A</b>`, `U<sub>B</sub> = I<sub>f</sub>·R<sub>A</sub> = <b>${num(I * RA, 4)} V</b>`, 'Strømmen er for liten til at en automatsikring løser ut. Det trengs jordfeilbryter.']) };
    } },
    { id: 'ttRA', title: 'Krav til jordelektrode i TT', gen() {
      const IDn = R.pick([0.03, 0.1, 0.3, 0.5]);
      return { q: `Hvor stor kan jordelektroden R<sub>A</sub> maksimalt være i et TT-anlegg med jordfeilbryter på <b>${si(IDn, 'A')}</b>, når berøringsspenningen ikke skal overstige 50 V?`,
        ask: [{ label: 'R<sub>A,maks</sub>', unit: 'Ω', value: 50 / IDn }],
        solution: EV.steps([`Krav: R<sub>A</sub>·I<sub>Δn</sub> ≤ 50 V`, `R<sub>A</sub> ≤ 50/${num(IDn)} = <b>${num(50 / IDn, 4)} Ω</b>`]) };
    } },
    { id: 'tnIk', title: 'Jordfeilstrøm i TN', gen() {
      const Zs = R.pick([0.5, 0.8, 1.2, 2, 2.5, 3.5]), In = R.pick([10, 16, 20]);
      const Ik = 230 / Zs;
      return { q: `I et TN-anlegg er sløyfeimpedansen målt til <b>${num(Zs)} Ω</b>. Kursen har automatsikring <b>B${In}</b>. Hvor stor blir jordfeilstrømmen, og hvor stor strøm trengs for momentan utløsning (5·I<sub>n</sub>)?`,
        ask: [{ label: 'I<sub>k</sub>', unit: 'A', value: Ik }, { label: '5·I<sub>n</sub>', unit: 'A', value: 5 * In }],
        solution: EV.steps([`I<sub>k</sub> = U<sub>0</sub>/Z<sub>s</sub> = 230/${num(Zs)} = <b>${num(Ik, 4)} A</b>`, `B-karakteristikk løser ut momentant ved 5·I<sub>n</sub> = <b>${5 * In} A</b>`, Ik >= 5 * In ? 'I<sub>k</sub> er stor nok: vernet kobler ut momentant.' : '<b>Ikke</b> stor nok. Kursen må få lavere Z<sub>s</sub> (tykkere eller kortere kabel), annet vern eller jordfeilbryter.']) };
    } },
    { id: 'zsmaks', title: 'Største tillatte sløyfeimpedans', gen() {
      const In = R.pick([10, 13, 16, 20, 25, 32]), kar = R.pick(['B', 'C']);
      const k = kar === 'B' ? 5 : 10, Z = 230 / (k * In);
      return { q: `Hvor stor kan sløyfeimpedansen maksimalt være i et 230 V TN-anlegg for at en <b>${kar}${In}</b>-automat skal løse ut momentant?`,
        ask: [{ label: 'Z<sub>s,maks</sub>', unit: 'Ω', value: Z }],
        solution: EV.steps([`${kar}-karakteristikk løser ut momentant ved ${k}·I<sub>n</sub> = ${k * In} A`, `Z<sub>s</sub> ≤ U<sub>0</sub>/I<sub>a</sub> = 230/${k * In} = <b>${num(Z, 4)} Ω</b>`]) };
    } },
    { id: 'itIc', title: 'Første jordfeil i IT', gen() {
      const C = R.pick([0.5, 1, 2, 4]), RA = R.pick([10, 50, 100]);
      const Uf = 230 / Math.sqrt(3), Ic = 3 * Uf * 2 * Math.PI * 50 * C * 1e-6;
      return { q: `Et 230 V IT-nett har kapasitans <b>${num(C)} µF</b> per fase mot jord. En fase får jordfeil i et apparat med jordelektrode R<sub>A</sub> = <b>${RA} Ω</b>. Finn den kapasitive feilstrømmen og berøringsspenningen.`,
        ask: [{ label: 'I<sub>C</sub>', unit: 'A', value: Ic }, { label: 'U<sub>B</sub>', unit: 'V', value: Ic * RA }],
        solution: EV.steps([`U<sub>f</sub> = 230/√3 = ${num(Uf, 4)} V`, `I<sub>C</sub> = 3·U<sub>f</sub>·ω·C = 3·${num(Uf, 4)}·314,2·${num(C)}·10⁻⁶ = <b>${si(Ic, 'A')}</b>`, `U<sub>B</sub> = I<sub>C</sub>·R<sub>A</sub> = <b>${num(Ic * RA, 4)} V</b>`]) };
    } },
    { id: 'it2', title: 'Andre jordfeil i IT', gen() {
      const Zs = R.pick([0.6, 0.8, 1, 1.5]);
      const Ik = 230 / (2 * Zs);
      return { q: `I et 230 V IT-nett får L1 og L2 jordfeil i to ulike kurser. Hver kurs har sløyfeimpedans (fase + PE) på <b>${num(Zs)} Ω</b>. Hvor stor blir kortslutningsstrømmen?`,
        ask: [{ label: 'I<sub>k</sub>', unit: 'A', value: Ik }],
        solution: EV.steps(['Strømmen går L1 → kapsling 1 → PE → kapsling 2 → L2. Drivspenningen er linjespenningen 230 V.', `I<sub>k</sub> = U/(2·Z<sub>s</sub>) = 230/(2·${num(Zs)}) = <b>${num(Ik, 4)} A</b>`]) };
    } },
    { id: 'kropp', title: 'Strøm gjennom kroppen', gen() {
      const Ub = R.pick([50, 115, 150, 230]), Rk = R.pick([1000, 1500, 2000]);
      return { q: `En person berører en kapsling med <b>${Ub} V</b> mot jord. Kroppens motstand (hånd til føtter) er ca. <b>${Rk} Ω</b>. Hvor stor strøm går gjennom kroppen?`,
        ask: [{ label: 'I<sub>kropp</sub>', unit: 'A', value: Ub / Rk }],
        solution: EV.steps([`I = U<sub>B</sub>/R<sub>kropp</sub> = ${Ub}/${Rk} = <b>${si(Ub / Rk, 'A')}</b>`, 'Over ca. 30 mA kan det gi hjerteflimmer. Derfor løser jordfeilbrytere for personvern ut ved 30 mA.']) };
    } },
    { id: 'tnUb', title: 'Berøringsspenning i TN', gen() {
      const AL = R.pick([1.5, 2.5, 4]), APE = R.pick([1.5, 2.5]), l = R.pick([20, 30, 40]);
      const rPE = 0.0175 * l / APE, rLi = 0.0175 * l / AL;
      const Ub = 230 * rPE / (rLi + rPE);
      return { q: `En kurs i TN-nett er <b>${l} m</b> lang med faseleder <b>${num(AL)} mm²</b> og PE <b>${num(APE)} mm²</b> (kobber, ρ = 0,0175). Se bort fra resten av nettet. Hvor stor berøringsspenning får kapslingen ved jordfeil i enden?`,
        ask: [{ label: 'U<sub>B</sub>', unit: 'V', value: Ub }],
        solution: EV.steps([`R<sub>L</sub> = ρ·l/A = 0,0175·${l}/${num(AL)} = ${num(rLi, 4)} Ω`, `R<sub>PE</sub> = 0,0175·${l}/${num(APE)} = ${num(rPE, 4)} Ω`, `Spenningen deles: U<sub>B</sub> = 230·R<sub>PE</sub>/(R<sub>L</sub> + R<sub>PE</sub>) = <b>${num(Ub, 4)} V</b>`]) };
    } },
    { id: 'itfrisk', title: 'Spenning på friske faser', gen() {
      const U = R.pick([230, 400, 690]);
      return { q: `Et IT-nett har linjespenning <b>${U} V</b>. Hva er spenningen fra en frisk fase til jord før og etter at en annen fase har fått jordslutning?`,
        ask: [{ label: 'Før', unit: 'V', value: U / Math.sqrt(3) }, { label: 'Etter', unit: 'V', value: U }],
        solution: EV.steps([`Før feilen ligger jord i midten (stjernepunktet): U<sub>f</sub> = ${U}/√3 = <b>${num(U / Math.sqrt(3), 4)} V</b>`, `Etter feilen er den feilbefengte fasen på jordpotensial. De friske fasene får hele linjespenningen mot jord: <b>${U} V</b>`]) };
    } }
  ];

  /* ================================================================
     Kapittelet
     ================================================================ */
  function render(main, ch) {
    EV.chapterPage(main, ch, [
      { id: 'bokstaver', kicker: '11.1', title: 'Bokstavkoden', render(s) {
        s.append(
          el('p', { html: 'Et forsyningssystem beskrives med to eller tre bokstaver. De forteller hvordan nettet er jordet, og hvordan metalldeler i anlegget (utsatte deler) er koblet til jord.' }),
          el('div', { class: 'table-wrap' }, el('table', {}, [el('thead', {}, el('tr', {}, ['Plass', 'Bokstav', 'Betyr'].map(t => el('th', { text: t })))),
            el('tbody', {}, [
              ['1. bokstav: trafoens nøytralpunkt', 'T', 'Direkte jordet (fransk <i>terre</i>)'], ['', 'I', 'Isolert fra jord, eller jordet over høy impedans'],
              ['2. bokstav: utsatte deler (kapslinger)', 'T', 'Egen jordelektrode, uavhengig av nettets jording'], ['', 'N', 'Koblet til nettets nøytralpunkt via PE'],
              ['3. bokstav (bare TN)', 'C', 'N og PE er én felles leder (PEN)'], ['', 'S', 'N og PE er separate ledere'], ['', 'C-S', 'Felles PEN først, deretter delt']
            ].map(r => el('tr', {}, r.map(c => el('td', { html: c })))))]))
        );
      } },
      { id: 'systemer', kicker: '11.2', title: 'TN, TT og IT', render(s) {
        systemFigure(s);
        s.append(
          EV.callout('note', 'Norske forhold', 'Norge har mye 230 V IT-nett og TT-nett, i motsetning til resten av Europa. Nye boligområder bygges med 400/230 V TN-C-S. Mange eldre hus har fortsatt 230 V IT, der enfaselast kobles mellom to faser.'),
          EV.callout('safety', 'PEN må aldri brytes', 'I TN-C-delen er PEN både nøytralleder og beskyttelsesleder. Ryker den, kan alle kapslinger som er koblet til PE, få spenning. PEN skal derfor aldri sikres eller brytes alene.')
        );
      } },
      { id: 'jordfeil', kicker: '11.3', title: 'Hvor går feilstrømmen?', render(s) {
        s.append(
          el('div', { class: 'table-wrap' }, el('table', {}, [el('thead', {}, el('tr', {}, ['System', 'Feilstrømmen går …', 'Størrelse', 'Hva kobler ut?'].map(t => el('th', { text: t })))),
            el('tbody', {}, [
              ['TN', 'i PE (og PEN) tilbake til trafoen', 'Stor: I<sub>k</sub> = U<sub>0</sub>/Z<sub>s</sub>', 'Automatsikring eller smeltesikring'],
              ['TT', 'gjennom R<sub>A</sub>, jorda og R<sub>B</sub>', 'Liten: I<sub>f</sub> = U<sub>0</sub>/(R<sub>A</sub> + R<sub>B</sub>)', 'Jordfeilbryter'],
              ['IT, 1. feil', 'gjennom kabelkapasitansen til de friske fasene', 'Svært liten: I<sub>C</sub> = 3·U<sub>f</sub>·ω·C', 'Ingenting, men jordfeilvarsling gir alarm'],
              ['IT, 2. feil', 'fra fase til fase gjennom PE', 'Stor: I<sub>k</sub> = U/(2·Z<sub>s</sub>)', 'Automatsikring eller smeltesikring']
            ].map(r => el('tr', {}, r.map(c => el('td', { html: c })))))])),
          EV.callout('book', 'Krav til utkobling', 'NEK 400 krever automatisk utkobling slik at berøringsspenningen ikke blir farlig. Grensen for berøringsspenning er normalt 50 V AC. For sluttkurser opp til 32 A er største utkoblingstid 0,4 s i TN-system og 0,2 s i TT-system (230 V). Sjekk alltid gjeldende utgave av normen.'),
          el('div', { class: 'table-wrap' }, el('table', {}, [el('thead', {}, el('tr', {}, ['Karakteristikk', 'Momentan utløsning', 'Typisk bruk'].map(t => el('th', { text: t })))),
            el('tbody', {}, [['B', '3–5 · I<sub>n</sub>', 'Bolig, lys og stikk'], ['C', '5–10 · I<sub>n</sub>', 'Motorer, lysrør, innkoblingsstrømmer'], ['D', '10–20 · I<sub>n</sub>', 'Transformatorer, store innkoblingsstrømmer']].map(r => el('tr', {}, r.map(c => el('td', { html: c })))))]))
        );
      } },
      { id: 'labb', kicker: 'Labb', title: 'Jordfeilsimulator', kind: 'lab', render: labSection },
      { id: 'fallgruver', kicker: 'Fallgruver', title: 'Dette går ofte galt', render(s) {
        s.appendChild(EV.traps([
          ['U<sub>0</sub> og U', 'U<sub>0</sub> er spenningen fra fase til jord (230 V i TN 400 V). I et 230 V IT-nett er linjespenningen 230 V, og fase til jord er 133 V før feil.'],
          ['TT uten jordfeilbryter', 'Feilstrømmen gjennom jord er for liten til å løse ut en automatsikring. Kapslingen kan bli stående med farlig spenning.'],
          ['Første feil i IT', 'Den gir ingen utkobling. Det betyr ikke at alt er i orden. Feilen må finnes før den andre feilen kommer.'],
          ['Momentan utløsning', 'B16 løser bare momentant når strømmen er minst 5·16 = 80 A. Ved lavere strøm brukes den termiske delen, som er mye tregere.'],
          ['Jordfeilbryter er ikke overstrømsvern', 'Den reagerer på strøm som lekker til jord, ikke på overlast eller kortslutning mellom faser.']
        ]));
      } },
      { id: 'oppgaver', kicker: 'Øving', title: 'Regneoppgaver', render(s) {
        const q = el('div'); s.appendChild(q);
        new EV.Quiz(q, { key: 'kap11', generators: GEN });
      } },
      { id: 'formler', kicker: 'Oppsummering', title: 'Formler i kapittel 11', render(s) {
        s.append(EV.formulaTable([
          ['Jordfeilstrøm TN', 'I<sub>k</sub> = U<sub>0</sub>/Z<sub>s</sub>', 'A'],
          ['Største Z<sub>s</sub>', 'Z<sub>s</sub> ≤ U<sub>0</sub>/I<sub>a</sub> (I<sub>a</sub> = 5·I<sub>n</sub> for B, 10·I<sub>n</sub> for C)', 'Ω'],
          ['Jordfeilstrøm TT', 'I<sub>f</sub> = U<sub>0</sub>/(R<sub>A</sub> + R<sub>B</sub>)', 'A'],
          ['Berøringsspenning TT', 'U<sub>B</sub> = I<sub>f</sub>·R<sub>A</sub>', 'V'],
          ['Krav TT', 'R<sub>A</sub>·I<sub>Δn</sub> ≤ 50 V', ''],
          ['Første feil IT', 'I<sub>C</sub> = 3·U<sub>f</sub>·ω·C', 'A'],
          ['Andre feil IT', 'I<sub>k</sub> = U/(2·Z<sub>s</sub>)', 'A'],
          ['Strøm gjennom kroppen', 'I = U<sub>B</sub>/R<sub>kropp</sub>', 'A']
        ]));
      } }
    ]);
  }

  EV.registerChapter('kap11', {
    generators: GEN,
    lead: 'TN, TT og IT: hvordan nettet er jordet, avgjør hvor stor feilstrømmen blir og hva som kobler ut. Her følger du feilstrømmen og ser når en person er i fare.',
    question: 'Hvorfor løser ikke automatsikringen ut ved jordfeil i et TT-anlegg?',
    render
  });
})(window.EV);
