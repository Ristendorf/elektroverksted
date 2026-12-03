/* Kapittel 8 – Effekt, effektfaktor og virkningsgrad */
(function (EV) {
  'use strict';
  const el = EV.el, svg = EV.svg, num = EV.num, si = EV.si, Y = EV.sym, T = Y.text;
  const v = t => el('span', { class: 'v', text: t });
  const PI2 = 2 * Math.PI, SQ2 = Math.SQRT2;
  const va = (x, u) => si(x, u);

  /* ================================================================
     Figur 1: momentan effekt p = u·i
     ================================================================ */
  function instFigure(host) {
    const f = EV.figure('Momentan effekt p = u · i', 'Effekten i hvert øyeblikk er u ganger i. I en motstand er den alltid positiv. Med faseforskyvning blir den negativ en del av tiden: da sender spolen eller kondensatoren energi <b>tilbake</b> til nettet.');
    let phi = 0;
    const U = 230, I = 10;
    const s = svg('svg', { viewBox: '0 0 600 280', class: 'fig', role: 'img', 'aria-label': 'Kurver for spenning, strøm og effekt' });
    const g = svg('g'); s.appendChild(g);
    const outs = { P: v(''), Q: v(''), S: v('') };
    const pS = EV.slider({ label: 'Faseforskyvning φ', min: -90, max: 90, step: 1, value: phi, fmt: x => num(x) + '°', oninput: x => { phi = x; draw(); } });
    const ctrls = el('div', { class: 'controls' }, [
      pS.el,
      el('div', { class: 'row' }, [['Motstand', 0], ['Motor', 37], ['Ren spole', 90]].map(([n, p]) => el('button', { type: 'button', class: 'btn ghost', onclick: () => pS.set(p) }, n))),
      el('div', { class: 'stats' }, [EV.stat('Middeleffekt P = U·I·cos φ', outs.P, 'hi'), EV.stat('Reaktiv Q = U·I·sin φ', outs.Q), EV.stat('S = U·I', outs.S)])
    ]);
    const note = el('p', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, note]), ctrls]));
    host.appendChild(f);
    function draw() {
      const p = EV.rad(phi), Um = U * SQ2, Im = I * SQ2, P = U * I * Math.cos(p);
      outs.P.textContent = si(P, 'W'); outs.Q.textContent = si(Math.abs(U * I * Math.sin(p)), 'VAr'); outs.S.textContent = si(U * I, 'VA');
      EV.clear(g);
      const w = PI2 * 50, pmax = Um * Im;
      const { fx, fy } = EV.plot(g, { x0: 40, y0: 262, w: 540, h: 225, xs: [0, 0.04], ys: [-pmax * 0.55, pmax * 1.05], curves: [
        { fn: t => Um * Math.sin(w * t) * pmax / Um / 2.2, color: 'var(--hot)', width: 1.5 },
        { fn: t => Im * Math.sin(w * t - p) * pmax / Im / 3.2, color: 'var(--accent)', width: 1.5 },
        { fn: t => Um * Math.sin(w * t) * Im * Math.sin(w * t - p), color: 'var(--good)', width: 3, n: 400 }] });
      // Skyggelegg negativ effekt
      const pts = [];
      for (let i = 0; i <= 400; i++) { const t = 0.04 * i / 400, pv = Um * Math.sin(w * t) * Im * Math.sin(w * t - p); pts.push(fx(t).toFixed(1) + ',' + fy(Math.min(0, pv)).toFixed(1)); }
      g.appendChild(svg('polygon', { points: fx(0) + ',' + fy(0) + ' ' + pts.join(' ') + ' ' + fx(0.04) + ',' + fy(0), fill: 'color-mix(in oklab, var(--bad) 35%, transparent)' }));
      g.append(svg('line', { x1: fx(0), y1: fy(P), x2: fx(0.04), y2: fy(P), stroke: 'var(--good)', 'stroke-dasharray': '6 4' }), T(fx(0.04), fy(P) - 5, 'P (middelverdi)', 'font-size:12px;fill:var(--good)', 'end'),
        T(48, 22, 'p = u·i', 'font-size:13px;font-weight:700;fill:var(--good)'), T(110, 22, 'u', 'font-weight:700;fill:var(--hot)'), T(130, 22, 'i', 'font-weight:700;fill:var(--accent)'));
      note.innerHTML = Math.abs(phi) < 1 ? 'Ren motstand: p er alltid positiv. Toppeffekten er 2·P, og middeleffekten er P = U·I.'
        : `Det røde er energi som går tilbake til nettet. Middeleffekten P = U·I·cos φ = 230·10·${num(Math.cos(p), 3)} = <b>${si(P, 'W')}</b>.` + (Math.abs(phi) >= 89.5 ? ' Ren spole: like mye fram som tilbake, P = 0.' : '');
    }
    draw();
  }

  /* ================================================================
     Figur 2: effekttrekanten
     ================================================================ */
  function triangleFigure(host) {
    const f = EV.figure('Effekttrekanten', 'P (aktiv effekt) gjør nyttig arbeid. Q (reaktiv effekt) pendler fram og tilbake. S (tilsynelatende effekt) er det kabelen, sikringen og transformatoren må tåle. De henger sammen med Pytagoras.');
    let U = 230, I = 10, cos = 0.8, ind = true;
    const s = svg('svg', { viewBox: '0 0 600 260', class: 'fig', role: 'img', 'aria-label': 'Effekttrekant' });
    const g = svg('g'); s.appendChild(g);
    const outs = { P: v(''), Q: v(''), S: v(''), phi: v('') };
    const ctrls = el('div', { class: 'controls' }, [
      EV.segmented([{ value: 1, label: 'Induktiv last' }, { value: 0, label: 'Kapasitiv last' }], 1, x => { ind = +x === 1; draw(); }),
      EV.slider({ label: 'Spenning U', min: 100, max: 400, step: 1, value: U, unit: 'V', oninput: x => { U = x; draw(); } }).el,
      EV.slider({ label: 'Strøm I', min: 0.5, max: 50, step: 0.5, value: I, unit: 'A', oninput: x => { I = x; draw(); } }).el,
      EV.slider({ label: 'Effektfaktor cos φ', min: 0.1, max: 1, step: 0.01, value: cos, fmt: x => num(x, 3), oninput: x => { cos = x; draw(); } }).el,
      el('div', { class: 'stats' }, [EV.stat('S = U·I', outs.S), EV.stat('P = U·I·cos φ', outs.P, 'hi'), EV.stat('Q = U·I·sin φ', outs.Q), EV.stat('φ', outs.phi)])
    ]);
    const calc = el('div', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, calc]), ctrls]));
    host.appendChild(f);
    function draw() {
      const S = U * I, P = S * cos, phi = Math.acos(cos), Q = S * Math.sin(phi);
      outs.S.textContent = va(S, 'VA'); outs.P.textContent = va(P, 'W'); outs.Q.textContent = va(Q, 'VAr'); outs.phi.textContent = num(EV.deg(phi), 3) + '°';
      EV.clear(g);
      const k = 380 / S, ox = 80, oy = ind ? 220 : 40, sgn = ind ? -1 : 1;
      const px = ox + P * k, qy = oy + sgn * Q * k;
      g.append(
        svg('polygon', { points: `${ox},${oy} ${px},${oy} ${px},${qy}`, fill: 'color-mix(in oklab, var(--accent) 10%, transparent)' }),
        Y.arrow(ox, oy, px, oy, null, 'var(--good)'), Y.arrow(px, oy, px, qy, null, 'var(--hot)'), Y.arrow(ox, oy, px, qy, null, 'var(--accent)'),
        T((ox + px) / 2, oy + (ind ? 22 : -10), 'P = ' + va(P, 'W'), 'font-size:13px;font-weight:700;fill:var(--good)', 'middle'),
        T(px + 8, (oy + qy) / 2 + 4, 'Q = ' + va(Q, 'VAr'), 'font-size:13px;font-weight:700;fill:var(--hot)'),
        T((ox + px) / 2 - 20, (oy + qy) / 2 + (ind ? -10 : 18), 'S = ' + va(S, 'VA'), 'font-size:13px;font-weight:700;fill:var(--accent)', 'end')
      );
      if (phi > 0.05) g.append(svg('path', { d: `M${ox + 50},${oy} A50,50 0 0 ${ind ? 0 : 1} ${ox + 50 * Math.cos(phi)},${oy + sgn * 50 * Math.sin(phi)}`, fill: 'none', stroke: 'var(--ink-2)', 'stroke-width': 1.5 }), T(ox + 58, oy + sgn * 14 + (ind ? 0 : 6), 'φ', 'font-weight:700'));
      calc.innerHTML = EV.steps([`S = U·I = ${num(U)}·${num(I)} = <b>${va(S, 'VA')}</b>`, `P = S·cos φ = <b>${va(P, 'W')}</b>, Q = S·sin φ = <b>${va(Q, 'VAr')}</b>`, `Kontroll: √(P² + Q²) = ${num(Math.hypot(P, Q), 4)} VA = S`]);
    }
    draw();
  }

  /* ================================================================
     Figur 3: hvorfor dårlig effektfaktor koster
     ================================================================ */
  function costFigure(host) {
    const f = EV.figure('Hvorfor lav cos φ er dårlig', 'Lasten trenger samme aktive effekt uansett. Men jo lavere cos φ, jo større strøm må gå i kabelen. Tapet i kabelen er I²·R, så det vokser raskt.');
    let P = 10000, cos = 0.6;
    const U = 230, Rl = 0.1;
    const s = svg('svg', { viewBox: '0 0 600 200', class: 'fig', role: 'img', 'aria-label': 'Søyler for strøm og tap' });
    const g = svg('g'); s.appendChild(g);
    const outs = { I: v(''), S: v(''), loss: v('') };
    const ctrls = el('div', { class: 'controls' }, [
      EV.slider({ label: 'Aktiv effekt P', min: 1000, max: 20000, step: 100, value: P, unit: 'W', oninput: x => { P = x; draw(); } }).el,
      EV.slider({ label: 'cos φ', min: 0.3, max: 1, step: 0.01, value: cos, fmt: x => num(x, 3), oninput: x => { cos = x; draw(); } }).el,
      el('div', { class: 'stats' }, [EV.stat('Strøm I = P/(U·cos φ)', outs.I, 'hi'), EV.stat('S = P/cos φ', outs.S), EV.stat('Tap i kabelen (0,1 Ω)', outs.loss)])
    ]);
    const note = el('p', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, note]), ctrls]));
    host.appendChild(f);
    function draw() {
      const I = P / (U * cos), I1 = P / U, loss = I * I * Rl, loss1 = I1 * I1 * Rl;
      outs.I.textContent = si(I, 'A'); outs.S.textContent = si(P / cos, 'VA'); outs.loss.textContent = si(loss, 'W');
      EV.clear(g);
      const Imax = 20000 / (230 * 0.3), sc = 420 / Imax;
      const bar = (y, lbl, val, col, txt) => g.append(T(20, y + 16, lbl, 'font-size:13px'), svg('rect', { x: 150, y, width: Math.max(2, val * sc), height: 24, rx: 4, fill: col }), T(156 + Math.max(2, val * sc), y + 17, txt, 'font-size:12px;font-weight:600'));
      bar(30, 'cos φ = 1', I1, 'var(--good)', si(I1, 'A') + ', tap ' + si(loss1, 'W'));
      bar(80, 'cos φ = ' + num(cos, 2), I, 'var(--hot)', si(I, 'A') + ', tap ' + si(loss, 'W'));
      g.append(T(20, 150, `Strømmen er ${num(1 / cos, 3)} ganger større, og tapet ${num(1 / (cos * cos), 3)} ganger større.`, 'font-size:13px'));
      note.innerHTML = `I = P/(U·cos φ) = ${num(P)}/(230·${num(cos, 3)}) = <b>${si(I, 'A')}</b>. Netteiere tar derfor betalt for reaktiv effekt hos store kunder, og vi <b>fasekompenserer</b> med kondensatorer (kapittel 9).`;
    }
    draw();
  }

  /* ================================================================
     Figur 4: merkeskiltet på en motor
     ================================================================ */
  function plateFigure(host) {
    const f = EV.figure('Les merkeskiltet', 'Effekten på merkeskiltet til en motor er <b>avgitt effekt på akselen</b> (P<sub>2</sub>). Tilført effekt fra nettet er større, fordi motoren har tap.');
    let P2 = 1.5, U = 230, eta = 0.82, cos = 0.85;
    const plate = el('div', { class: 'nameplate' });
    const outs = { P1: v(''), I: v(''), S: v(''), Q: v(''), loss: v('') };
    const ctrls = el('div', { class: 'controls' }, [
      EV.slider({ label: 'P<sub>2</sub> (akseleffekt)', min: 0.25, max: 7.5, step: 0.05, value: P2, fmt: x => num(x, 3) + ' kW', oninput: x => { P2 = x; draw(); } }).el,
      EV.slider({ label: 'Spenning U (enfase)', min: 100, max: 240, step: 1, value: U, unit: 'V', oninput: x => { U = x; draw(); } }).el,
      EV.slider({ label: 'Virkningsgrad η', min: 0.5, max: 0.97, step: 0.01, value: eta, fmt: x => num(x * 100, 3) + ' %', oninput: x => { eta = x; draw(); } }).el,
      EV.slider({ label: 'cos φ', min: 0.5, max: 1, step: 0.01, value: cos, fmt: x => num(x, 3), oninput: x => { cos = x; draw(); } }).el,
      el('div', { class: 'stats' }, [EV.stat('Tilført P<sub>1</sub> = P<sub>2</sub>/η', outs.P1), EV.stat('Merkestrøm I = P<sub>1</sub>/(U·cos φ)', outs.I, 'hi'), EV.stat('S = U·I', outs.S), EV.stat('Q', outs.Q), EV.stat('Tap (varme)', outs.loss)])
    ]);
    const calc = el('div', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [plate, calc]), ctrls]));
    host.appendChild(f);
    function draw() {
      const P1 = P2 * 1000 / eta, I = P1 / (U * cos), S = U * I, Q = S * Math.sin(Math.acos(cos));
      outs.P1.textContent = si(P1, 'W'); outs.I.textContent = si(I, 'A'); outs.S.textContent = si(S, 'VA'); outs.Q.textContent = si(Q, 'VAr'); outs.loss.textContent = si(P1 - P2 * 1000, 'W');
      plate.innerHTML = `<div class="np-title">ELMOTOR 1~</div><div class="np-grid"><span>${num(U)} V</span><span>50 Hz</span><span><b>${num(P2, 3)} kW</b></span><span>${num(I, 3)} A</span><span>cos φ ${num(cos, 2)}</span><span>η ${num(eta * 100, 3)} %</span><span>2850 r/min</span><span>IP55</span></div>`;
      calc.innerHTML = EV.steps([`P<sub>1</sub> = P<sub>2</sub>/η = ${num(P2 * 1000)}/${num(eta, 3)} = <b>${si(P1, 'W')}</b>`, `I = P<sub>1</sub>/(U·cos φ) = ${num(P1, 4)}/(${num(U)}·${num(cos, 3)}) = <b>${si(I, 'A')}</b>`]);
    }
    draw();
  }

  /* ================================================================
     Labb: mål effektfaktoren til en ukjent last
     ================================================================ */
  function labSection(host) {
    let load;
    const newLoad = () => {
      const R = EV.rnd.pick([8, 12, 15, 20, 25, 30, 40]), XL = R * EV.rnd.pick([0.5, 0.75, 1, 1.33, 2]);
      load = { R, XL, U: 230 };
      [sI, cI, qI, rI, xI].forEach(i => { i.value = ''; i.classList.remove('ok', 'invalid'); });
      ans = {};
    };
    let ans = {};
    host.appendChild(el('p', { html: 'En ukjent last (en spole med resistans, for eksempel en motor) er koblet til 230 V. Du har et wattmeter, et voltmeter og et amperemeter. Bruk målingene til å finne S, cos φ og Q, og til slutt R og X<sub>L</sub> i lasten.' }));
    const f = EV.figure('Målebenken', null);
    const s = svg('svg', { viewBox: '0 0 600 220', class: 'fig', role: 'img', 'aria-label': 'Wattmeter, voltmeter og amperemeter koblet til en last' });
    const g = svg('g'); s.appendChild(g);
    const inp = ph => el('input', { type: 'text', placeholder: ph, style: 'width:8em' });
    const sI = inp('VA'), cI = inp(''), qI = inp('VAr'), rI = inp('Ω'), xI = inp('Ω');
    const ctrls = el('div', { class: 'controls' }, [
      el('label', { class: 'field' }, [el('span', { text: 'Tilsynelatende effekt S' }), sI]),
      el('label', { class: 'field' }, [el('span', { text: 'Effektfaktor cos φ' }), cI]),
      el('label', { class: 'field' }, [el('span', { text: 'Reaktiv effekt Q' }), qI]),
      el('label', { class: 'field' }, [el('span', { text: 'Resistans R i lasten' }), rI]),
      el('label', { class: 'field' }, [el('span', { html: 'Reaktans X<sub>L</sub> i lasten' }), xI]),
      el('div', { class: 'row' }, [el('button', { type: 'button', class: 'btn', onclick: () => check() }, 'Sjekk svarene'), el('button', { type: 'button', class: 'btn ghost', onclick: () => { newLoad(); update(); } }, 'Ny last')])
    ]);
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s]), ctrls]));
    host.appendChild(f);
    const tasks = EV.taskList([
      { text: 'Regn ut <b>S</b> fra voltmeteret og amperemeteret.', hint: 'S = U·I', check: st => st.S },
      { text: 'Finn <b>cos φ</b>.', hint: 'cos φ = P/S, der P er det wattmeteret viser.', check: st => st.c },
      { text: 'Finn <b>Q</b>.', hint: 'Q = √(S² − P²)', check: st => st.Q },
      { text: 'Finn <b>R</b> og <b>X<sub>L</sub></b> i lasten (seriemodell).', hint: 'R = P/I² og X<sub>L</sub> = Q/I². Eller: Z = U/I, R = Z·cos φ, X<sub>L</sub> = Z·sin φ.', check: st => st.R && st.X }
    ], 'Oppgaver i labben');
    host.appendChild(tasks.el);
    function vals() { const Z = Math.hypot(load.R, load.XL), I = load.U / Z, P = I * I * load.R, S = load.U * I; return { Z, I, P, S, Q: I * I * load.XL, c: P / S }; }
    function check() {
      const m = vals();
      const t = (i, val, key, tol) => { const x = EV.parseNum(i.value); const ok = isFinite(x) && Math.abs(x - val) / Math.abs(val) < (tol || 0.02); ans[key] = ok; i.classList.toggle('ok', ok); i.classList.toggle('invalid', i.value !== '' && !ok); };
      t(sI, m.S, 'S'); t(cI, m.c, 'c', 0.015); t(qI, m.Q, 'Q'); t(rI, load.R, 'R', 0.03); t(xI, load.XL, 'X', 0.03);
      update();
    }
    [sI, cI, qI, rI, xI].forEach(i => i.addEventListener('change', check));
    function update() {
      const m = vals();
      EV.clear(g);
      g.append(Y.acSource(50, 110, null), T(50, 150, '230 V', 'font-size:12px', 'middle'), Y.wire([[50, 94], [50, 40], [120, 40]]), Y.wire([[50, 126], [50, 190], [470, 190], [470, 136]]),
        Y.meter(140, 40, 'A'), Y.wire([[156, 40], [230, 40]]), svg('rect', { x: 230, y: 25, width: 90, height: 30, rx: 6, fill: 'var(--surface)', stroke: 'var(--accent)', 'stroke-width': 2 }), T(275, 45, 'W', 'font-weight:800;fill:var(--accent)', 'middle'),
        Y.wire([[320, 40], [470, 40], [470, 84]]), Y.wire([[275, 55], [275, 190]], { dash: '4 4' }), Y.dot(275, 190),
        Y.wire([[400, 40], [400, 94]]), Y.meter(400, 110, 'V'), Y.wire([[400, 126], [400, 190]]), Y.dot(400, 40), Y.dot(400, 190),
        svg('rect', { x: 446, y: 84, width: 48, height: 52, rx: 6, fill: 'var(--surface-2)', stroke: 'var(--ink)', 'stroke-width': 2 }), T(470, 115, '?', 'font-size:22px;font-weight:800', 'middle'));
      const lcd = (x, y, t) => g.append(svg('rect', { x: x - 48, y, width: 96, height: 24, rx: 4, fill: '#0d1a12' }), T(x, y + 17, t, 'font:700 14px ui-monospace,Consolas,monospace;fill:#7dfca0', 'middle'));
      lcd(140, 0, num(m.I, 4) + ' A'); lcd(275, 62, num(m.P, 4) + ' W'); lcd(400, 140, num(230) + ' V');
      tasks.update(ans);
    }
    newLoad(); update();
  }

  /* ================================================================
     Oppgaver
     ================================================================ */
  const R = EV.rnd;
  const GEN = [
    { id: 'pqs', title: 'P, Q og S', gen() {
      const U = R.pick([230, 400]), I = R.pick([5, 8, 10, 16, 20]), cos = R.pick([0.6, 0.7, 0.8, 0.85, 0.9]);
      const S = U * I, P = S * cos, Q = S * Math.sin(Math.acos(cos));
      return { q: `En enfaselast på <b>${U} V</b> trekker <b>${I} A</b> med cos φ = <b>${num(cos)}</b>. Finn S, P og Q.`,
        ask: [{ label: 'S', unit: 'VA', value: S }, { label: 'P', unit: 'W', value: P }, { label: 'Q', unit: 'VAr', value: Q }],
        solution: EV.steps([`S = U·I = <b>${num(S)} VA</b>`, `P = U·I·cos φ = <b>${num(P, 4)} W</b>`, `sin φ = √(1 − ${num(cos)}²) = ${num(Math.sin(Math.acos(cos)), 3)}, Q = U·I·sin φ = <b>${num(Q, 4)} VAr</b>`]) };
    } },
    { id: 'cosfi', title: 'Effektfaktor fra måling', gen() {
      const U = R.pick([220, 230]), I = R.pick([4, 6, 8, 10]), cos = R.pick([0.55, 0.6, 0.7, 0.75, 0.85]);
      const P = Math.round(U * I * cos);
      return { q: `Et wattmeter viser <b>${P} W</b>, et voltmeter <b>${U} V</b> og et amperemeter <b>${I} A</b>. Finn cos φ, φ og Q.`,
        ask: [{ label: 'cos φ', unit: '', value: P / (U * I) }, { label: 'φ', unit: '°', value: EV.deg(Math.acos(P / (U * I))) }, { label: 'Q', unit: 'VAr', value: Math.sqrt((U * I) ** 2 - P * P) }],
        solution: EV.steps([`cos φ = P/(U·I) = ${P}/(${U}·${I}) = <b>${num(P / (U * I), 3)}</b>`, `φ = <b>${num(EV.deg(Math.acos(P / (U * I))), 3)}°</b>`, `Q = √(S² − P²) = √(${U * I}² − ${P}²) = <b>${num(Math.sqrt((U * I) ** 2 - P * P), 4)} VAr</b>`]) };
    } },
    { id: 'pq2s', title: 'S fra P og Q', gen() {
      const P = R.pick([1200, 1840, 3000, 4800, 6300]), Q = R.pick([900, 1380, 2400, 4000, 8400]);
      const S = Math.hypot(P, Q);
      return { q: `En last har P = <b>${num(P)} W</b> og Q = <b>${num(Q)} VAr</b>. Finn S og cos φ. Hvor stor blir strømmen på 230 V?`,
        ask: [{ label: 'S', unit: 'VA', value: S }, { label: 'cos φ', unit: '', value: P / S }, { label: 'I', unit: 'A', value: S / 230 }],
        solution: EV.steps([`S = √(P² + Q²) = <b>${num(S, 4)} VA</b>`, `cos φ = P/S = <b>${num(P / S, 3)}</b>`, `I = S/U = <b>${num(S / 230, 4)} A</b>`]) };
    } },
    { id: 'strom', title: 'Strøm fra P og cos φ', gen() {
      const P = R.pick([2000, 3500, 6300, 9200]), cos = R.pick([0.6, 0.7, 0.8, 0.95, 1]), U = 230;
      return { q: `En last på <b>${num(P)} W</b> med cos φ = <b>${num(cos)}</b> kobles til ${U} V. Hvor stor blir strømmen og S?`,
        ask: [{ label: 'S', unit: 'VA', value: P / cos }, { label: 'I', unit: 'A', value: P / (U * cos) }],
        solution: EV.steps([`S = P/cos φ = <b>${num(P / cos, 4)} VA</b>`, `I = S/U = <b>${num(P / (U * cos), 4)} A</b>`]) };
    } },
    { id: 'motor', title: 'Merkeskilt', gen() {
      const P2 = R.pick([0.75, 1.1, 1.5, 2.2, 3]), eta = R.pick([0.75, 0.8, 0.85]), cos = R.pick([0.8, 0.85, 0.9]), U = 230;
      const P1 = P2 * 1000 / eta;
      return { q: `En enfasemotor er merket <b>${num(P2)} kW</b>, ${U} V, η = <b>${num(eta * 100)} %</b>, cos φ = <b>${num(cos)}</b>. Finn tilført effekt og merkestrøm.`,
        ask: [{ label: 'P<sub>1</sub>', unit: 'W', value: P1 }, { label: 'I', unit: 'A', value: P1 / (U * cos) }],
        solution: EV.steps([`Effekten på skiltet er akseleffekt: P<sub>1</sub> = P<sub>2</sub>/η = ${num(P2 * 1000)}/${num(eta)} = <b>${num(P1, 4)} W</b>`, `I = P<sub>1</sub>/(U·cos φ) = <b>${num(P1 / (U * cos), 4)} A</b>`]) };
    } },
    { id: 'rx', title: 'R og X fra effekter', gen() {
      const I = R.pick([2, 4, 5, 8]), Rr = R.pick([10, 20, 30]), X = R.pick([10, 20, 40]);
      const P = I * I * Rr, Q = I * I * X;
      return { q: `En last trekker <b>${I} A</b>. Den bruker <b>${P} W</b> og <b>${Q} VAr</b>. Finn R og X i en seriemodell, og Z.`,
        ask: [{ label: 'R', unit: 'Ω', value: Rr }, { label: 'X', unit: 'Ω', value: X }, { label: 'Z', unit: 'Ω', value: Math.hypot(Rr, X) }],
        solution: EV.steps([`R = P/I² = ${P}/${I * I} = <b>${Rr} Ω</b>`, `X = Q/I² = ${Q}/${I * I} = <b>${X} Ω</b>`, `Z = √(R² + X²) = <b>${num(Math.hypot(Rr, X), 4)} Ω</b>`]) };
    } },
    { id: 'toppeffekt', title: 'Toppeffekt i motstand', gen() {
      const U = R.pick([12, 24, 230]), Rr = R.pick([10, 23, 46, 100]);
      const P = U * U / Rr;
      return { q: `En motstand på <b>${Rr} Ω</b> er koblet til <b>${U} V</b> vekselspenning. Hva er middeleffekten og toppeffekten?`,
        ask: [{ label: 'P', unit: 'W', value: P }, { label: 'P<sub>m</sub>', unit: 'W', value: 2 * P }],
        solution: EV.steps([`P = U²/R = ${U}²/${Rr} = <b>${num(P, 4)} W</b> (med effektivverdier)`, `P<sub>m</sub> = U<sub>m</sub>·I<sub>m</sub> = 2·P = <b>${num(2 * P, 4)} W</b>`]) };
    } },
    { id: 'forbedring', title: 'Mindre strøm med bedre cos φ', gen() {
      const P = R.pick([5000, 8000, 10000]), c1 = R.pick([0.6, 0.65, 0.7]), c2 = R.pick([0.9, 0.95, 1]);
      const I1 = P / (230 * c1), I2 = P / (230 * c2);
      return { q: `En last på <b>${num(P)} W</b> og 230 V har cos φ = <b>${num(c1)}</b>. Hvor mye mindre blir strømmen hvis cos φ forbedres til <b>${num(c2)}</b>? Hvor mange prosent mindre blir tapet i kabelen?`,
        ask: [{ label: 'I før', unit: 'A', value: I1 }, { label: 'I etter', unit: 'A', value: I2 }, { label: 'Mindre tap', unit: '%', value: (1 - (I2 / I1) ** 2) * 100 }],
        solution: EV.steps([`I<sub>før</sub> = P/(U·cos φ<sub>1</sub>) = <b>${num(I1, 4)} A</b>`, `I<sub>etter</sub> = P/(U·cos φ<sub>2</sub>) = <b>${num(I2, 4)} A</b>`, `Tapet er ∝ I²: 1 − (${num(I2, 4)}/${num(I1, 4)})² = <b>${num((1 - (I2 / I1) ** 2) * 100, 3)} %</b> mindre`]) };
    } },
    { id: 'energi', title: 'Energi og kostnad', gen() {
      const U = 230, I = R.pick([4, 6, 10]), cos = R.pick([0.7, 0.8, 0.9]), h = R.pick([8, 10, 24]), pris = R.pick([1, 1.5, 2]);
      const kWh = U * I * cos * h / 1000;
      return { q: `En maskin på 230 V trekker <b>${I} A</b> med cos φ = <b>${num(cos)}</b> i <b>${h} timer</b>. Strømprisen er <b>${num(pris)} kr/kWh</b>. Hvor mye energi brukes, og hva koster det?`,
        ask: [{ label: 'W', unit: 'kWh', value: kWh }, { label: 'Kostnad', unit: 'kr', value: kWh * pris }],
        solution: EV.steps([`P = U·I·cos φ = ${num(U * I * cos, 4)} W`, `W = P·t = ${num(U * I * cos / 1000, 4)} kW·${h} h = <b>${num(kWh, 4)} kWh</b>`, `Kostnad = <b>${num(kWh * pris, 4)} kr</b>. Det er P (ikke S) som måles og betales.`]) };
    } }
  ];

  /* ================================================================
     Kapittelet
     ================================================================ */
  function render(main, ch) {
    EV.chapterPage(main, ch, [
      { id: 'momentan', kicker: '8.1', title: 'Effekt i vekselstrømskretser', render(s) {
        s.append(el('p', { html: 'I likestrøm er P = U·I. I vekselstrøm endrer både spenning og strøm seg hele tiden. Effekten i hvert øyeblikk er p = u·i. Det vi måler og betaler for, er <b>middelverdien</b> av den.' }));
        instFigure(s);
      } },
      { id: 'trekant', kicker: '8.2', title: 'Aktiv, reaktiv og tilsynelatende effekt', render(s) {
        s.append(
          el('div', { class: 'table-wrap' }, el('table', {}, [el('thead', {}, el('tr', {}, ['Effekt', 'Formel', 'Enhet', 'Hva den betyr'].map(t => el('th', { text: t })))),
            el('tbody', {}, [
              ['Aktiv P', 'U·I·cos φ = I²·R', 'W', 'Gjør nyttig arbeid: varme, lys, bevegelse'],
              ['Reaktiv Q', 'U·I·sin φ = I²·X', 'VAr', 'Pendler mellom nettet og spoler/kondensatorer'],
              ['Tilsynelatende S', 'U·I = √(P² + Q²)', 'VA', 'Belastningen på kabel, sikring og transformator'],
              ['Effektfaktor', 'cos φ = P/S', '–', 'Hvor stor del av S som er nyttig']
            ].map(r => el('tr', {}, r.map(c => el('td', { html: c })))))]))
        );
        triangleFigure(s);
        s.append(EV.callout('note', 'Enheten for reaktiv effekt', 'Boka skriver «kvar» med liten k. Riktig enhet er VAr, og kilo-VAr skrives kVAr.'));
      } },
      { id: 'effektfaktor', kicker: '8.3', title: 'Effektfaktoren og hvorfor den betyr noe', render(s) {
        s.append(el('p', { html: 'Motorer, transformatorer og lysrørsarmaturer med drossel er induktive og har cos φ under 1. De trenger magnetiseringsstrøm som ikke gjør arbeid, men som likevel må gjennom kablene.' }));
        costFigure(s);
        s.append(EV.callout('tip', 'Mål cos φ', 'Med wattmeter, voltmeter og amperemeter: cos φ = P/(U·I). Mange tangamperemetre og effektanalysatorer viser cos φ direkte.'));
      } },
      { id: 'virkningsgrad', kicker: '8.4', title: 'Virkningsgrad og merkeskilt', render(s) {
        s.append(
          el('p', { html: 'For en motor er η = P<sub>2</sub>/P<sub>1</sub>, der P<sub>2</sub> er avgitt mekanisk effekt og P<sub>1</sub> er tilført elektrisk effekt. Tapene er kobbertap i viklingene, jerntap i kjernen og friksjon og ventilasjon.' })
        );
        plateFigure(s);
        s.append(EV.callout('trap', 'kW på skiltet er akseleffekt', 'En motor merket 1,5 kW tar mer enn 1,5 kW fra nettet. Strømmen må regnes ut fra tilført effekt: I = P<sub>2</sub>/(η·U·cos φ).'));
      } },
      { id: 'labb', kicker: 'Labb', title: 'Mål effektfaktoren', kind: 'lab', render: labSection },
      { id: 'fallgruver', kicker: 'Fallgruver', title: 'Dette går ofte galt', render(s) {
        s.appendChild(EV.traps([
          ['P = U·I gjelder bare når cos φ = 1', 'Med faseforskyvning er U·I lik S (VA), ikke P (W).'],
          ['Effekter legges sammen geometrisk', 'S = √(P² + Q²), ikke P + Q. Men P-er kan legges sammen direkte, og Q-er også (med fortegn: induktiv +, kapasitiv −).'],
          ['Enheter', 'P i W, Q i VAr, S i VA. Bruk riktig enhet. Det viser at du vet hvilken effekt det er.'],
          ['Motorens kW', 'Merkeeffekt er akseleffekt. Tilført effekt er P<sub>2</sub>/η.'],
          ['sin φ', 'Finn sin φ fra cos φ med sin φ = √(1 − cos² φ), eller via vinkelen på kalkulatoren.']
        ]));
      } },
      { id: 'oppgaver', kicker: 'Øving', title: 'Regneoppgaver', render(s) {
        const q = el('div'); s.appendChild(q);
        new EV.Quiz(q, { key: 'kap8', generators: GEN });
      } },
      { id: 'formler', kicker: 'Oppsummering', title: 'Formler i kapittel 8', render(s) {
        s.append(EV.formulaTable([
          ['Momentan effekt', 'p = u·i', 'W'],
          ['Aktiv effekt', 'P = U·I·cos φ = I²·R', 'W'],
          ['Reaktiv effekt', 'Q = U·I·sin φ = I²·X', 'VAr'],
          ['Tilsynelatende effekt', 'S = U·I = √(P² + Q²)', 'VA'],
          ['Effektfaktor', 'cos φ = P/S = R/Z', '–'],
          ['Strøm', 'I = S/U = P/(U·cos φ)', 'A'],
          ['Toppeffekt, resistiv', 'P<sub>m</sub> = U<sub>m</sub>·I<sub>m</sub> = 2·P', 'W'],
          ['Virkningsgrad', 'η = P<sub>2</sub>/P<sub>1</sub>', '–'],
          ['Motorstrøm, enfase', 'I = P<sub>2</sub>/(η·U·cos φ)', 'A']
        ]));
      } }
    ]);
  }

  EV.registerChapter('kap8', {
    generators: GEN,
    lead: 'Hvorfor viser wattmeteret mindre enn spenning ganger strøm? Her lærer du forskjellen på P, Q og S, hva effektfaktoren betyr, og hvordan du leser merkeskiltet på en motor.',
    question: 'Hvorfor trekker en motor mer strøm enn effekten på skiltet tilsier?',
    render
  });
})(window.EV);
