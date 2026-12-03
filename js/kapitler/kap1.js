/* Kapittel 1 – Elektriske grunnbegreper og størrelser */
(function (EV) {
  'use strict';
  const el = EV.el, svg = EV.svg;
  const e = 1.602e-19;            // elementærladning
  const nCu = 8.5e28;             // frie elektroner per m³ i kobber

  /* Materialtabell ved 20 °C (aluminium rettet, se formelsamlingen) */
  const MATERIALS = [
    { id: 'cu', name: 'Kobber', rho: 0.0175, alpha: 0.0039 },
    { id: 'al', name: 'Aluminium', rho: 0.028, alpha: 0.0039 },
    { id: 'ag', name: 'Sølv', rho: 0.016, alpha: 0.0038 },
    { id: 'ni', name: 'Nikkel', rho: 0.10, alpha: 0.005 },
    { id: 'fe', name: 'Stål (ca.)', rho: 0.13, alpha: 0.006 },
    { id: 'mn', name: 'Manganin', rho: 0.42, alpha: 0.00001 },
    { id: 'ko', name: 'Konstantan', rho: 0.50, alpha: 0 },
    { id: 'ka', name: 'Kanthal', rho: 1.42, alpha: 0.00006 }
  ];

  function figure(title, cap) {
    const f = el('div', { class: 'figure' });
    if (title) f.appendChild(el('h3', { text: title }));
    if (cap) f.appendChild(el('div', { class: 'cap', html: cap }));
    return f;
  }
  const v = (txt) => el('span', { class: 'v', text: txt });

  /* ================================================================
     Figur: strøm i en leder (elektroner i nærbilde)
     ================================================================ */
  function currentFigure(host) {
    const f = figure('Strøm i nærbilde', 'Frie elektroner i en kobberleder. Uten spenning beveger de seg tilfeldig. Med spenning driver hele «skyen» sakte mot plusspolen.');
    const canvas = el('canvas', { style: { width: '100%', height: '220px', display: 'block', borderRadius: '12px' }, 'aria-label': 'Animasjon av elektroner i en leder' });
    const grid = el('div', { class: 'fig-grid' });
    const left = el('div', {}, [canvas]);
    const ctrls = el('div', { class: 'controls' });
    let I = 2, showTech = true, Q = 0;
    const A_mm2 = 1.5;
    const sI = EV.slider({ label: 'Strøm I', min: 0, max: 16, step: 0.1, value: I, unit: 'A', oninput: x => { I = x; } });
    const seg = el('div', { class: 'seg', role: 'group', 'aria-label': 'Retning' });
    const b1 = el('button', { type: 'button', 'aria-pressed': 'true', onclick: () => { showTech = true; b1.setAttribute('aria-pressed', 'true'); b2.setAttribute('aria-pressed', 'false'); } }, 'Teknisk strømretning');
    const b2 = el('button', { type: 'button', 'aria-pressed': 'false', onclick: () => { showTech = false; b2.setAttribute('aria-pressed', 'true'); b1.setAttribute('aria-pressed', 'false'); } }, 'Elektronretning');
    seg.append(b1, b2);
    const qOut = v('0 C'), nOut = v('0'), vOut = v('');
    const reset = el('button', { type: 'button', class: 'btn ghost', onclick: () => { Q = 0; } }, 'Nullstill teller');
    ctrls.append(sI.el, seg,
      el('div', { class: 'stats' }, [EV.stat('Ladning forbi snittet, Q = I·t', qOut, 'hi'), EV.stat('Antall elektroner', nOut)]),
      EV.stat('Elektronenes driftsfart i 1,5 mm² Cu', vOut), reset);
    grid.append(left, ctrls);
    f.appendChild(grid);
    host.appendChild(f);

    const ctx = canvas.getContext('2d');
    const els = [];
    for (let i = 0; i < 70; i++) els.push({ x: Math.random(), y: Math.random(), vx: (Math.random() - .5), vy: (Math.random() - .5) });
    let W = 0, H = 0, dpr = 1;
    function resize() {
      dpr = window.devicePixelRatio || 1;
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
    }
    resize();
    window.addEventListener('resize', resize);
    const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

    EV.animate(canvas, (dt, t) => {
      if (!W) resize();
      Q += I * dt;
      qOut.textContent = EV.si(Q, 'C');
      nOut.textContent = EV.num(Q / e, 3);
      const vd = I / (nCu * e * A_mm2 * 1e-6); // m/s
      vOut.textContent = I ? EV.num(vd * 1000, 2) + ' mm/s (' + EV.num(vd * 3600 * 100, 2) + ' cm i timen)' : '0';

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const top = 40, bot = H - 40, h = bot - top;
      // Leder
      ctx.fillStyle = css('--surface-2');
      ctx.beginPath(); ctx.roundRect(10, top, W - 20, h, 18); ctx.fill();
      // Kobberioner (faste)
      ctx.fillStyle = 'rgba(200,120,60,0.35)';
      for (let x = 34; x < W - 20; x += 34) for (let y = top + 22; y < bot - 10; y += 30) {
        ctx.beginPath(); ctx.arc(x + Math.sin(t * 9 + x) * 0.8, y + Math.cos(t * 7 + y) * 0.8, 7, 0, Math.PI * 2); ctx.fill();
      }
      // Elektroner: tilfeldig bevegelse + drift mot venstre (plusspolen står til venstre)
      const drift = -I * 0.012; // visuell fart (andel av bredden per sekund)
      ctx.fillStyle = css('--dot-e');
      for (const p of els) {
        p.x += (p.vx * 0.05 + drift) * dt * (W > 0 ? 1 : 0);
        p.y += p.vy * 0.25 * dt;
        if (Math.random() < 0.04) { p.vx = Math.random() - .5; p.vy = Math.random() - .5; }
        if (p.y < 0.05 || p.y > 0.95) p.vy *= -1;
        p.y = EV.clamp(p.y, 0.05, 0.95);
        if (p.x < 0) p.x += 1;
        if (p.x > 1) p.x -= 1;
        ctx.beginPath(); ctx.arc(20 + p.x * (W - 40), top + 8 + p.y * (h - 16), 3.6, 0, Math.PI * 2); ctx.fill();
      }
      // Snittflate
      ctx.strokeStyle = css('--accent'); ctx.setLineDash([5, 5]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(W / 2, top - 6); ctx.lineTo(W / 2, bot + 6); ctx.stroke(); ctx.setLineDash([]);
      // Poler og pil
      ctx.font = '700 16px system-ui'; ctx.fillStyle = css('--hot'); ctx.fillText('+', 14, 26);
      ctx.fillStyle = css('--ink'); ctx.fillText('−', W - 24, 26);
      if (I > 0) {
        const y = H - 14;
        ctx.strokeStyle = showTech ? css('--dot') : css('--dot-e'); ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = 3;
        const x1 = W / 2 - 90, x2 = W / 2 + 90;
        const [a, b] = showTech ? [x1, x2] : [x2, x1];
        ctx.beginPath(); ctx.moveTo(a, y); ctx.lineTo(b, y); ctx.stroke();
        const d = Math.sign(b - a);
        ctx.beginPath(); ctx.moveTo(b, y); ctx.lineTo(b - 10 * d, y - 6); ctx.lineTo(b - 10 * d, y + 6); ctx.fill();
        ctx.font = '600 12px system-ui'; ctx.fillStyle = css('--ink-2'); ctx.textAlign = 'center';
        ctx.fillText(showTech ? 'Teknisk strømretning: fra + til −' : 'Elektronene går fra − til +', W / 2, y - 10);
        ctx.textAlign = 'start';
      }
    });
  }

  /* ================================================================
     Figur: spenning som «høyde» (potensial)
     ================================================================ */
  function voltageFigure(host) {
    const f = figure('Spenning er en høydeforskjell for ladning', 'Batteriet løfter ladningene opp til et høyere potensial. I lampa «faller» de ned igjen og gir fra seg energien som lys og varme. Ledningene er flate: der skjer nesten ikke noe spenningsfall.');
    const grid = el('div', { class: 'fig-grid' });
    const W = 520, H = 260;
    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'fig', role: 'img', 'aria-label': 'Potensialdiagram for en enkel krets' });
    const ctrls = el('div', { class: 'controls' });
    let U = 12, Q = 1;
    const out = el('div', { class: 'stats' });
    const wOut = v(''), uOut = v('');
    out.append(EV.stat('Energi per ladning', uOut), EV.stat('Energi W = U·Q', wOut, 'hi'));
    const sU = EV.slider({ label: 'Batterispenning U', min: 1, max: 24, step: 0.5, value: U, unit: 'V', oninput: x => { U = x; draw(); } });
    const sQ = EV.slider({ label: 'Ladning som flyttes Q', min: 0.5, max: 10, step: 0.5, value: Q, unit: 'C', oninput: x => { Q = x; draw(); } });
    ctrls.append(sU.el, sQ.el, out, el('p', { class: 'small muted', html: '1 volt betyr at hver coulomb får 1 joule energi: <b>1 V = 1 J/C</b>.' }));
    grid.append(el('div', {}, s), ctrls);
    f.appendChild(grid);
    host.appendChild(f);

    const base = 220, x0 = 70, x1 = 150, x2 = 330, x3 = 420, x4 = 470;
    const path = svg('path', { class: 'curve' });
    const fill = svg('path', { fill: 'var(--accent-soft)' });
    const labels = svg('g');
    const balls = [];
    s.append(fill, svg('line', { x1: 40, y1: base, x2: 500, y2: base, class: 'axis' }), path, labels);
    for (let i = 0; i < 14; i++) { const c = svg('circle', { r: 5, fill: 'var(--dot)' }); s.appendChild(c); balls.push(c); }
    let pts = [];
    function draw() {
      const top = base - U * 7.5;
      pts = [[x0, base], [x0, top], [x1, top], [x2 - 60, top], [x2 + 10, base], [x3, base], [x4, base], [x4, base]];
      // Sløyfe: opp i batteriet (x0), flatt (ledning), ned i lampa, flatt tilbake under
      path.setAttribute('d', `M${x0},${base} L${x0},${top} L${x2 - 60},${top} L${x2 + 10},${base} L${x4},${base}`);
      fill.setAttribute('d', `M${x0},${base} L${x0},${top} L${x2 - 60},${top} L${x2 + 10},${base} Z`);
      EV.clear(labels);
      labels.append(
        svg('text', { x: x0 - 8, y: (base + top) / 2, 'text-anchor': 'end', text: 'Batteri' }),
        svg('text', { x: (x0 + x2 - 60) / 2, y: top - 10, 'text-anchor': 'middle', text: 'ledning (+) · ' + EV.num(U) + ' V' }),
        svg('text', { x: x2 - 10, y: (base + top) / 2 - 8, text: 'lampe' }),
        svg('text', { x: (x2 + x4) / 2, y: base + 20, 'text-anchor': 'middle', text: 'ledning (−) · 0 V' })
      );
      uOut.textContent = EV.num(U) + ' J per C';
      wOut.textContent = EV.num(U * Q) + ' J';
    }
    draw();
    // Ladninger som går rundt sløyfa
    EV.animate(s, (dt, t) => {
      const top = base - U * 7.5;
      const loop = [[x0, base], [x0, top], [x2 - 60, top], [x2 + 10, base], [x4, base], [x4, base + 22], [x0, base + 22], [x0, base]];
      const lens = []; let total = 0;
      for (let i = 0; i + 1 < loop.length; i++) { const l = Math.hypot(loop[i + 1][0] - loop[i][0], loop[i + 1][1] - loop[i][1]); lens.push(l); total += l; }
      balls.forEach((b, i) => {
        let d = ((t * 60 + i * total / balls.length) % total);
        let k = 0; while (d > lens[k]) { d -= lens[k]; k++; }
        const p = loop[k], q = loop[k + 1], u = d / lens[k];
        b.setAttribute('cx', p[0] + (q[0] - p[0]) * u);
        b.setAttribute('cy', p[1] + (q[1] - p[1]) * u);
        b.style.opacity = k >= 4 ? 0.25 : 1; // returveien under aksen tones ned
      });
    });
  }

  /* ================================================================
     Figur: Ohms lov
     ================================================================ */
  function ohmFigure(host) {
    const f = figure('Ohms lov – prøv selv', 'Skru på spenningen og resistansen. Punktet viser hvor kretsen ligger på U–I-kurven. Bratt linje betyr liten resistans.');
    const grid = el('div', { class: 'fig-grid' });
    let U = 12, R = 47;
    const W = 520, H = 330, X0 = 56, Y0 = 290, XW = 440, YH = 260, UMAX = 24, IMAX = 1.2;
    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'fig', role: 'img', 'aria-label': 'Graf av strøm mot spenning' });
    const gx = u => X0 + u / UMAX * XW, gy = i => Y0 - Math.min(i, IMAX * 1.05) / IMAX * YH;
    for (let u = 0; u <= UMAX; u += 4) s.append(svg('line', { x1: gx(u), y1: Y0, x2: gx(u), y2: Y0 - YH, class: 'grid-l' }), svg('text', { x: gx(u), y: Y0 + 18, 'text-anchor': 'middle', text: u }));
    for (let i = 0; i <= IMAX + 1e-9; i += 0.2) s.append(svg('line', { x1: X0, y1: gy(i), x2: X0 + XW, y2: gy(i), class: 'grid-l' }), svg('text', { x: X0 - 8, y: gy(i) + 4, 'text-anchor': 'end', text: EV.num(i, 2) }));
    s.append(svg('line', { x1: X0, y1: Y0, x2: X0 + XW, y2: Y0, class: 'axis' }), svg('line', { x1: X0, y1: Y0, x2: X0, y2: Y0 - YH, class: 'axis' }),
      svg('text', { x: X0 + XW, y: Y0 + 34, 'text-anchor': 'end', text: 'Spenning U (V)' }), svg('text', { x: 10, y: 20, text: 'Strøm I (A)' }));
    // Referanselinjer
    for (const r of [22, 100]) {
      const u2 = Math.min(UMAX, IMAX * r);
      s.append(svg('line', { x1: gx(0), y1: gy(0), x2: gx(u2), y2: gy(u2 / r), stroke: 'var(--line)', 'stroke-width': 2 }));
      s.append(svg('text', { x: gx(u2) - 4, y: gy(u2 / r) - 6, 'text-anchor': 'end', text: r + ' Ω', style: 'font-size:11px' }));
    }
    const line = svg('line', { class: 'curve' });
    const dot = svg('circle', { r: 7, fill: 'var(--hot)' });
    const guide = svg('path', { stroke: 'var(--hot)', 'stroke-dasharray': '4 4', fill: 'none' });
    s.append(line, guide, dot);

    const ctrls = el('div', { class: 'controls' });
    const iOut = v(''), pOut = v('');
    const lamp = el('div', { class: 'ohm-lamp', 'aria-hidden': 'true' });
    const sU = EV.slider({ label: 'Spenning U', min: 0, max: 24, step: 0.5, value: U, unit: 'V', oninput: x => { U = x; draw(); } });
    const sR = EV.slider({ label: 'Resistans R', min: 10, max: 1000, log: true, value: R, unit: 'Ω', oninput: x => { R = x; draw(); } });
    // Ohms trekant
    const tri = el('div', { class: 'ohm-tri' });
    let solveFor = 'I';
    const triBtns = el('div', { class: 'seg' });
    const fOut = el('div', { class: 'ohm-formula' });
    ['U', 'I', 'R'].forEach(k => {
      const b = el('button', { type: 'button', 'aria-pressed': String(k === solveFor), onclick: () => { solveFor = k; triBtns.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.textContent.endsWith(k)))); draw(); } }, 'Finn ' + k);
      triBtns.appendChild(b);
    });
    tri.append(triBtns, fOut);
    ctrls.append(sU.el, sR.el, el('div', { class: 'stats' }, [EV.stat('Strøm I = U/R', iOut, 'hi'), EV.stat('Effekt P = U·I', pOut)]), tri, lamp);
    grid.append(el('div', {}, s), ctrls);
    f.appendChild(grid);
    host.appendChild(f);

    function draw() {
      const I = U / R;
      const u2 = Math.min(UMAX, IMAX * R);
      line.setAttribute('x1', gx(0)); line.setAttribute('y1', gy(0));
      line.setAttribute('x2', gx(u2)); line.setAttribute('y2', gy(u2 / R));
      dot.setAttribute('cx', gx(U)); dot.setAttribute('cy', gy(I));
      dot.style.opacity = I > IMAX * 1.05 ? 0 : 1;
      guide.setAttribute('d', `M${gx(U)},${Y0} L${gx(U)},${gy(I)} L${X0},${gy(I)}`);
      iOut.textContent = EV.si(I, 'A');
      pOut.textContent = EV.si(U * I, 'W');
      const glow = EV.clamp(U * I / 6, 0, 1);
      lamp.style.setProperty('--glow', glow);
      lamp.title = 'Lampa lyser sterkere jo mer effekt den får';
      const fmt = x => EV.num(x, 3);
      if (solveFor === 'I') fOut.innerHTML = `I = <span class="frac"><span>U</span><span>R</span></span> = <span class="frac"><span>${fmt(U)} V</span><span>${fmt(R)} Ω</span></span> = <b>${EV.si(I, 'A')}</b>`;
      if (solveFor === 'U') fOut.innerHTML = `U = R · I = ${fmt(R)} Ω · ${EV.si(I, 'A')} = <b>${EV.si(U, 'V')}</b>`;
      if (solveFor === 'R') fOut.innerHTML = `R = <span class="frac"><span>U</span><span>I</span></span> = <span class="frac"><span>${fmt(U)} V</span><span>${EV.si(I, 'A')}</span></span> = <b>${EV.si(R, 'Ω')}</b>`;
    }
    draw();
  }

  /* ================================================================
     Figur: kabelkalkulator (R = ρ·l/A og temperatur)
     ================================================================ */
  function cableFigure(host) {
    const f = figure('Kabelkalkulator', 'Velg materiale, lengde og tverrsnitt. Kalkulatoren regner resistansen, spenningsfallet og tapet i kabelen ved en gitt strøm.');
    const grid = el('div', { class: 'fig-grid even' });
    let mat = MATERIALS[0], len = 25, A = 1.5, both = true, temp = 20, I = 10;
    const ctrls = el('div', { class: 'controls' });
    const matSel = el('select', { 'aria-label': 'Materiale', onchange: () => { mat = MATERIALS.find(m => m.id === matSel.value); draw(); } }, MATERIALS.map(m => el('option', { value: m.id }, `${m.name} (ρ = ${EV.num(m.rho, 3)} Ω·mm²/m)`)));
    const areas = [0.75, 1, 1.5, 2.5, 4, 6, 10, 16, 25];
    const aSel = el('select', { 'aria-label': 'Tverrsnitt', onchange: () => { A = +aSel.value; draw(); } }, areas.map(a => el('option', { value: a, selected: a === A ? true : null }, EV.num(a) + ' mm²')));
    const both_ = el('input', { type: 'checkbox', checked: true, onchange: () => { both = both_.checked; draw(); } });
    ctrls.append(
      el('label', { class: 'slider' }, [el('span', { class: 'slider-label', text: 'Materiale' }), matSel]),
      EV.slider({ label: 'Kabellengde', min: 1, max: 200, step: 1, value: len, fmt: x => x + ' m', oninput: x => { len = x; draw(); } }).el,
      el('label', { class: 'slider' }, [el('span', { class: 'slider-label', text: 'Tverrsnitt A' }), aSel]),
      el('label', { class: 'small' }, [both_, ' Regn med tur og retur (l = 2 × kabellengden)']),
      EV.slider({ label: 'Ledertemperatur', min: -20, max: 90, step: 1, value: temp, fmt: x => x + ' °C', oninput: x => { temp = x; draw(); } }).el,
      EV.slider({ label: 'Strøm i kabelen', min: 0, max: 40, step: 0.5, value: I, unit: 'A', oninput: x => { I = x; draw(); } }).el
    );
    const right = el('div', {});
    const vis = svg('svg', { viewBox: '0 0 300 120', class: 'fig', role: 'img', 'aria-label': 'Tverrsnitt av lederen' });
    const res = el('div', { class: 'stats' });
    const o = { r20: v(''), rt: v(''), du: v(''), pct: v(''), p: v('') };
    res.append(EV.stat('R ved 20 °C', o.r20), EV.stat('R ved valgt temperatur', o.rt, 'hi'), EV.stat('Spenningsfall ΔU = I·R', o.du), EV.stat('Av 230 V', o.pct), EV.stat('Tap Pt = I²·R', o.p));
    const calc = el('div', { class: 'small calc' });
    right.append(vis, res, calc);
    grid.append(ctrls, right);
    f.appendChild(grid);
    host.appendChild(f);

    function draw() {
      const l = both ? 2 * len : len;
      const R20 = mat.rho * l / A;
      const Rt = R20 * (1 + mat.alpha * (temp - 20));
      o.r20.textContent = EV.si(R20, 'Ω');
      o.rt.textContent = EV.si(Rt, 'Ω');
      o.du.textContent = EV.si(I * Rt, 'V');
      const pct = I * Rt / 230 * 100;
      o.pct.textContent = EV.num(pct, 2) + ' %';
      o.pct.parentElement.classList.toggle('bad', pct > 4);
      o.p.textContent = EV.si(I * I * Rt, 'W');
      calc.innerHTML = `R = ρ·l/A = ${EV.num(mat.rho, 3)} · ${EV.num(l)} / ${EV.num(A)} = <b>${EV.si(R20, 'Ω')}</b>` +
        (mat.alpha && temp !== 20 ? `<br>R<sub>v</sub> = R<sub>k</sub>·[1 + α·(t<sub>v</sub> − t<sub>k</sub>)] = ${EV.num(R20, 3)} · [1 + ${EV.num(mat.alpha)} · (${temp} − 20)] = <b>${EV.si(Rt, 'Ω')}</b>` : '') +
        (pct > 4 ? '<br><span style="color:var(--bad)">Spenningsfallet er over 4 %, som er en vanlig grense i en kurs. Velg større tverrsnitt eller kortere kabel.</span>' : '');
      // Tverrsnitt-tegning
      EV.clear(vis);
      const r = 8 + Math.sqrt(A) * 7;
      const heat = EV.clamp(I * I * Rt / Math.max(len, 1) / 6, 0, 1); // W per meter som grov «varmefarge»
      const colMat = { cu: '#c87533', al: '#b8bcc4', ag: '#d9dde3', ni: '#9da3a8', fe: '#7d8288', mn: '#a07b4f', ko: '#a98f6b', ka: '#8d8f91' }[mat.id];
      vis.append(
        svg('circle', { cx: 70, cy: 60, r: r + 9, fill: 'var(--surface-2)', stroke: 'var(--line)' }),
        svg('circle', { cx: 70, cy: 60, r, fill: `color-mix(in oklab, ${colMat} ${Math.round(100 - heat * 70)}%, #ff3b1f)` }),
        svg('text', { x: 70, y: 115, 'text-anchor': 'middle', text: EV.num(A) + ' mm²' }),
        svg('text', { x: 140, y: 40, text: mat.name }),
        svg('text', { x: 140, y: 62, text: 'Lederlengde l = ' + EV.num(both ? 2 * len : len) + ' m' }),
        svg('text', { x: 140, y: 84, text: heat > 0.5 ? 'Lederen blir varm!' : '' })
      );
    }
    draw();
  }

  /* ================================================================
     Figur: resistans og temperatur
     ================================================================ */
  function tempFigure(host) {
    const f = figure('Resistans og temperatur', 'Metaller får høyere resistans når de blir varme (PTC). Kull og halvledere får lavere (NTC). Legeringer som konstantan endrer seg nesten ikke.');
    const W = 520, H = 260, X0 = 50, Y0 = 220, XW = 440, YH = 190;
    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'fig', role: 'img', 'aria-label': 'Resistans mot temperatur for ulike materialer' });
    const tMin = -20, tMax = 200, rMin = 0.6, rMax = 1.8;
    const gx = t => X0 + (t - tMin) / (tMax - tMin) * XW, gy = r => Y0 - (r - rMin) / (rMax - rMin) * YH;
    for (let t = 0; t <= tMax; t += 50) s.append(svg('line', { x1: gx(t), y1: Y0, x2: gx(t), y2: Y0 - YH, class: 'grid-l' }), svg('text', { x: gx(t), y: Y0 + 18, 'text-anchor': 'middle', text: t + ' °C' }));
    for (let r = 0.6; r <= 1.8001; r += 0.2) s.append(svg('text', { x: X0 - 6, y: gy(r) + 4, 'text-anchor': 'end', text: EV.num(r, 2) }));
    s.append(svg('line', { x1: X0, y1: Y0, x2: X0 + XW, y2: Y0, class: 'axis' }), svg('line', { x1: X0, y1: gy(1), x2: X0 + XW, y2: gy(1), class: 'axis' }), svg('text', { x: 6, y: 14, text: 'R / R₂₀' }));
    const series = [
      { name: 'Kobber, α = 0,0039', a: 0.0039, c: 'var(--hot)' },
      { name: 'Konstantan, α ≈ 0', a: 0, c: 'var(--good)' },
      { name: 'Kull (NTC), α ≈ −0,0005', a: -0.0005, c: 'var(--cold)' }
    ];
    series.forEach((sr, i) => {
      const r1 = 1 + sr.a * (tMin - 20), r2 = 1 + sr.a * (tMax - 20);
      s.append(svg('line', { x1: gx(tMin), y1: gy(r1), x2: gx(tMax), y2: gy(r2), stroke: sr.c, 'stroke-width': 2.5 }));
      s.append(svg('text', { x: gx(tMax) - 4, y: gy(r2) + (sr.a < 0 ? 16 : -8), 'text-anchor': 'end', text: sr.name, fill: sr.c }));
    });
    f.appendChild(s);
    host.appendChild(f);
  }

  /* ================================================================
     Labb: målinger med alle tre instrumentene
     ================================================================ */
  function labSection(host) {
    host.appendChild(el('p', { html: 'Kretsen under har et batteri, en bryter, en motstand R1 og en lampe L1 i serie. Delene i kretsen er låst, men du kan slette ledningsbiter og sette inn instrumenter. Oppgavene hakes av automatisk når målingen er riktig.' }));
    const C = EV.circuit()
      .add('battery', [1, 6], [1, 2], { E: 12, Ri: 0.1, fixed: true }, 'B1')
      .wire([1, 2], [1, 1], [4, 1])
      .add('switch', [4, 1], [6, 1], { closed: true, fixed: true }, 'S1')
      .wire([6, 1], [8, 1])
      .add('resistor', [8, 1], [10, 1], { R: 24, Pmax: 5, fixed: true }, 'R1')
      .wire([10, 1], [14, 1], [14, 3])
      .add('lamp', [14, 3], [14, 5], { U: 12, P: 3, fixed: true }, 'L1')
      .wire([14, 5], [14, 6], [1, 6]);
    const host2 = el('div');
    host.appendChild(host2);
    new EV.Bench(host2, {
      cols: 17, rows: 7,
      circuit: C.done(),
      tools: ['select', 'wire', 'voltmeter', 'ammeter', 'ohmmeter', 'delete'],
      tasks: [
        { text: 'Mål <b>strømmen</b> i kretsen med et amperemeter.',
          hint: 'Velg <i>Slett</i> og dra over to ledningsbiter (to ruter), for eksempel mellom R1 og lampa. Velg <i>Amperemeter</i> og dra det inn i bruddet, slik at strømmen må gå gjennom instrumentet. Viser det minus? Da går strømmen inn i COM. Velg instrumentet og trykk «Bytt probene».',
          check: c => { const r = c.r('L1'); return r && Math.abs(r.I) > 1e-3 && c.shows('ammeter', r.I); } },
        { text: 'Mål <b>spenningen over lampa</b> L1.',
          hint: 'Voltmeteret kobles parallelt: dra det fra den ene siden av lampa til den andre. Du trenger ikke bryte kretsen.',
          check: c => { const r = c.r('L1'); return r && Math.abs(r.Va - r.Vb) > 0.5 && c.shows('voltmeter', r.Va - r.Vb); } },
        { text: 'Mål <b>klemmespenningen</b> til batteriet mens lampa lyser.',
          hint: 'Sett voltmeteret parallelt over batteriet B1. Legg merke til at det viser litt mindre enn 12 V. Hvorfor?',
          check: c => { const r = c.r('B1'); return r && r.I > 0.01 && c.shows('voltmeter', r.Uk, 0.002); } },
        { text: 'Mål spenningen over R1 og kontroller Ohms lov: R = U/I.',
          check: c => { const r = c.r('R1'); return r && Math.abs(r.Va - r.Vb) > 0.5 && c.shows('voltmeter', r.Va - r.Vb); } },
        { text: 'Mål <b>resistansen</b> til R1 med ohmmeteret.',
          hint: 'Ohmmeteret virker bare når kretsen er spenningsløs. Klikk på bryteren S1 for å slå av strømmen før du måler.',
          check: c => c.shows('ohmmeter', 24, 0.01) },
        { text: 'Hva skjer om du kobler amperemeteret <b>parallelt</b> over batteriet? Prøv det. Bytt sikringen etterpå.',
          hint: 'Et amperemeter har nesten ingen resistans. Over batteriet blir det en kortslutning, og bare batteriets indre resistans begrenser strømmen.',
          check: c => c.circuit.elements.some(x => x.type === 'ammeter' && x.props.blown) }
      ]
    });
    host.appendChild(EV.callout('aha', 'Hvorfor viser batteriet mindre enn 12 V?', 'Batteriet har en <b>indre resistans</b> (her 0,1 Ω). Når det går strøm, faller litt av spenningen inne i batteriet selv: U<sub>k</sub> = E − I·R<sub>i</sub>. Dette kommer i kapittel 3.'));
  }

  /* ================================================================
     Oppgaver
     ================================================================ */
  const R = EV.rnd, n = EV.num;
  const GEN = [
    { id: 'ladning', title: 'Ladning og strøm', gen() {
      const I = R.pick([0.5, 1.2, 2, 2.5, 4, 6, 8, 10, 16]);
      const min = R.pick([1, 2, 5, 10, 15, 30]);
      const t = min * 60, Q = I * t;
      return { q: `En strøm på <b>${n(I)} A</b> går gjennom en leder i <b>${min} minutter</b>. Hvor stor ladning har passert et snitt av lederen?`,
        ask: [{ label: 'Ladning Q', unit: 'C', value: Q }],
        solution: EV.steps([`Gjør om tiden til sekunder: t = ${min} · 60 = ${t} s`, `Q = I · t = ${n(I)} A · ${t} s = <b>${n(Q, 4)} C</b>`]) };
    } },
    { id: 'elektroner', title: 'Antall elektroner', gen() {
      const I = R.pick([0.1, 0.25, 0.5, 1, 2]);
      const t = R.pick([1, 2, 5, 10]);
      const Q = I * t, N = Q / e;
      return { q: `En strøm på <b>${n(I)} A</b> går i <b>${t} s</b>. Hvor mange elektroner passerer et snitt av lederen? (e = 1,602·10⁻¹⁹ C)`,
        ask: [{ label: 'Antall elektroner', unit: '', value: N, tol: 0.01 }],
        solution: EV.steps([`Q = I · t = ${n(I)} · ${t} = ${n(Q)} C`, `Antall = Q / e = ${n(Q)} / 1,602·10⁻¹⁹ = <b>${n(N, 3)}</b>`, 'Skriv svaret som for eksempel 6,24e18.']) };
    } },
    { id: 'ohm-i', title: 'Ohms lov: finn strømmen', gen() {
      const U = R.pick([12, 24, 48, 110, 230]);
      const Rv = R.e12(U > 100 ? 22 : 2.2, U > 100 ? 2200 : 470);
      const I = U / Rv;
      return { q: `En motstand på <b>${EV.si(Rv, 'Ω')}</b> kobles til <b>${U} V</b>. Hvor stor blir strømmen?`,
        ask: [{ label: 'Strøm I', unit: 'A', value: I }],
        solution: EV.steps([`I = U / R`, `I = ${U} V / ${n(Rv)} Ω = <b>${EV.si(I, 'A')}</b>`]) };
    } },
    { id: 'ohm-r', title: 'Ohms lov: finn resistansen', gen() {
      const U = R.pick([6, 12, 24, 230]);
      const I = R.pick([0.05, 0.12, 0.25, 0.5, 1.5, 2, 4.6]);
      const Rv = U / I;
      return { q: `Et voltmeter viser <b>${U} V</b> over en varmetråd, og et amperemeter i serie viser <b>${EV.si(I, 'A')}</b>. Hva er resistansen?`,
        ask: [{ label: 'Resistans R', unit: 'Ω', value: Rv }],
        solution: EV.steps([`R = U / I`, `R = ${U} V / ${n(I)} A = <b>${EV.si(Rv, 'Ω')}</b>`]) };
    } },
    { id: 'ohm-u', title: 'Ohms lov: finn spenningen', gen() {
      const Rv = R.e12(10, 1000);
      const I = R.pick([0.02, 0.05, 0.1, 0.15, 0.3]);
      const U = Rv * I;
      return { q: `Det går <b>${EV.si(I, 'A')}</b> gjennom en motstand på <b>${EV.si(Rv, 'Ω')}</b>. Hvor stor er spenningen over motstanden?`,
        ask: [{ label: 'Spenning U', unit: 'V', value: U }],
        solution: EV.steps([`U = R · I`, `U = ${n(Rv)} Ω · ${n(I)} A = <b>${EV.si(U, 'V')}</b>`]) };
    } },
    { id: 'kabel', title: 'Resistans i en kabel', gen() {
      const len = R.pick([12, 18, 25, 30, 40, 55, 70]);
      const A = R.pick([1.5, 2.5, 4, 6]);
      const m = R.pick([MATERIALS[0], MATERIALS[0], MATERIALS[1]]);
      const Rv = m.rho * 2 * len / A;
      return { q: `En kurs er lagt med <b>${len} m</b> ${m.name.toLowerCase()}kabel med tverrsnitt <b>${n(A)} mm²</b>. Hva er resistansen i lederne (tur og retur)? Bruk ρ = ${n(m.rho, 3)} Ω·mm²/m.`,
        ask: [{ label: 'Resistans R', unit: 'Ω', value: Rv }],
        solution: EV.steps([`Strømmen går både fram og tilbake: l = 2 · ${len} = ${2 * len} m`, `R = ρ · l / A = ${n(m.rho, 3)} · ${2 * len} / ${n(A)} = <b>${EV.si(Rv, 'Ω')}</b>`]) };
    } },
    { id: 'temp', title: 'Resistans og temperatur', gen() {
      const Rk = R.e12(10, 470);
      const tv = R.pick([45, 60, 75, 90, 120]);
      const a = 0.0039;
      const Rv = Rk * (1 + a * (tv - 20));
      return { q: `En kobberspole har resistansen <b>${EV.si(Rk, 'Ω')}</b> ved 20 °C. Hva er resistansen når spolen er <b>${tv} °C</b> varm? (α = 0,0039 1/°C)`,
        ask: [{ label: 'Resistans varm R<sub>v</sub>', unit: 'Ω', value: Rv }],
        solution: EV.steps([`R<sub>v</sub> = R<sub>k</sub> · [1 + α · (t<sub>v</sub> − t<sub>k</sub>)]`, `R<sub>v</sub> = ${n(Rk)} · [1 + 0,0039 · (${tv} − 20)] = ${n(Rk)} · ${n(1 + a * (tv - 20), 4)} = <b>${EV.si(Rv, 'Ω')}</b>`]) };
    } },
    { id: 'spfall', title: 'Spenningsfall i kabel', gen() {
      const len = R.pick([15, 20, 30, 45]);
      const A = R.pick([1.5, 2.5]);
      const I = R.pick([10, 13, 16]);
      const Rv = 0.0175 * 2 * len / A, dU = I * Rv;
      return { q: `En ${n(A)} mm² kobberkabel er <b>${len} m</b> lang og fører <b>${I} A</b>. Hvor stort blir spenningsfallet, og hvor mange prosent er det av 230 V? (ρ = 0,0175)`,
        ask: [{ label: 'Spenningsfall ΔU', unit: 'V', value: dU }, { label: 'I prosent', unit: '%', value: dU / 230 * 100 }],
        solution: EV.steps([`R = 0,0175 · ${2 * len} / ${n(A)} = ${n(Rv, 3)} Ω`, `ΔU = I · R = ${I} · ${n(Rv, 3)} = <b>${n(dU, 3)} V</b>`, `Prosent: ${n(dU, 3)} / 230 · 100 = <b>${n(dU / 230 * 100, 3)} %</b>`]) };
    } },
    { id: 'lengde', title: 'Finn kabellengden fra måling', gen() {
      const A = R.pick([1.5, 2.5, 4]);
      const len = R.pick([20, 35, 48, 60, 85]);
      const Rv = 0.0175 * 2 * len / A;
      return { q: `Du måler resistansen i en kortsluttet sløyfe (tur og retur) i en ${n(A)} mm² kobberkabel og får <b>${n(Rv, 3)} Ω</b>. Hvor lang er kabelen? (ρ = 0,0175)`,
        ask: [{ label: 'Kabellengde', unit: 'm', value: len }],
        solution: EV.steps([`Snu formelen: l = R · A / ρ = ${n(Rv, 3)} · ${n(A)} / 0,0175 = ${n(2 * len, 3)} m`, `Dette er lederlengden tur og retur. Kabelen er halvparten: <b>${len} m</b>`]) };
    } },
    { id: 'konduktans', title: 'Konduktans', gen() {
      const Rv = R.e12(2.2, 1000);
      return { q: `Hva er konduktansen til en motstand på <b>${EV.si(Rv, 'Ω')}</b>?`,
        ask: [{ label: 'Konduktans G', unit: 'S', value: 1 / Rv }],
        solution: EV.steps([`G = 1 / R = 1 / ${n(Rv)} = <b>${EV.si(1 / Rv, 'S')}</b>`, 'Enheten er siemens (S). Stor konduktans betyr at materialet leder godt.']) };
    } }
  ];

  /* ================================================================
     Selve kapittelet
     ================================================================ */
  function render(main, ch) {
    EV.store.set('lastChapter', ch.id);
    EV.chapterPage(main, ch, [
      { id: 'strom', kicker: '1.1', title: 'Elektrisk strøm', render(s) {
        s.append(
          el('p', { html: 'Et metall er fullt av <b>frie elektroner</b>. De sitter ikke fast i ett atom, men flyter rundt mellom atomene som en sky. Uten spenning beveger de seg tilfeldig i alle retninger, og ingen retning vinner. Det går altså ingen strøm.' }),
          el('p', { html: 'Kobler vi lederen til en spenningskilde, blir elektronene dratt mot plusspolen. Hele skyen begynner å drive i samme retning. Det er <b>elektrisk strøm</b>: ladning som flytter seg.' })
        );
        currentFigure(s);
        s.append(
          el('p', { html: 'Strømmen forteller hvor mye ladning som passerer et snitt av lederen hvert sekund. Ladning måles i <b>coulomb (C)</b>, og 1 C tilsvarer omtrent 6,24·10¹⁸ elektroner.' }),
          EV.formula('I = Q / t', 'I = strøm i ampere (A), Q = ladning i coulomb (C), t = tid i sekunder (s)'),
          el('p', { html: '<b>1 ampere</b> betyr at 1 coulomb passerer hvert sekund. Legg merke til hvor sakte elektronene egentlig beveger seg: noen hundredels millimeter i sekundet. Lyset tennes likevel med en gang, fordi hele lederen allerede er full av elektroner. Når de i den ene enden begynner å bevege seg, dytter de på dem foran, omtrent som vann i et fullt rør.' }),
          EV.callout('trap', 'To strømretninger', 'Før man visste om elektronene, bestemte man at strømmen går fra <b>+ til −</b>. Det kalles <b>teknisk strømretning</b>, og den brukes i alle skjemaer og formler. Elektronene går faktisk motsatt vei, fra − til +. Du kan slå på «Elektronretning» i labbenken for å se forskjellen.'),
          EV.callout('book', 'Boka s. 10: definisjonen av ampere', 'Kraften mellom to ledere med 1 A skal være <b>2·10⁻⁷ N/m</b>, ikke 2·10⁷ N/m. Minustegnet i eksponenten mangler. Siden 2019 er ampere definert ut fra elementærladningen e = 1,602·10⁻¹⁹ C.')
        );
      } },
      { id: 'amperemeter', kicker: '1.2', title: 'Amperemeteret', render(s) {
        s.append(
          el('p', { html: 'Et amperemeter måler strømmen <b>gjennom</b> seg selv. Derfor må strømmen tvinges til å gå gjennom instrumentet: du må <b>bryte kretsen</b> og sette amperemeteret inn i bruddet. Det kalles å koble i <b>serie</b>.' }),
          el('p', { html: 'Et godt amperemeter har nesten <b>ingen indre resistans</b>, slik at det ikke påvirker strømmen det skal måle. Det er nettopp derfor det er farlig å koble det feil. Står det parallelt over en spenningskilde, blir det en kortslutning. Da går sikringen i instrumentet, eller i verste fall instrumentet.' }),
          EV.callout('tip', 'Tangamperemeter', 'I praksis måler elektrikere ofte strøm med <b>tangamperemeter</b>. Det måler magnetfeltet rundt lederen, så du slipper å bryte kretsen. Du lærer hvorfor det virker i kapittel 5 om magnetisme.')
        );
      } },
      { id: 'spenning', kicker: '1.3', title: 'Elektrisk spenning', render(s) {
        s.append(
          el('p', { html: 'Strøm går ikke av seg selv. Noe må «dytte» ladningene rundt i kretsen. Det er <b>spenningen</b>. Batteriet gir hver ladning energi. Ute i kretsen gir ladningene fra seg energien igjen, for eksempel som lys og varme i en lampe.' }),
          el('p', { html: 'Spenning er derfor energi per ladning:' }),
          EV.formula('U = W / Q', 'U = spenning i volt (V), W = energi i joule (J), Q = ladning i coulomb (C)')
        );
        voltageFigure(s);
        s.append(
          el('p', { html: 'Spenning måles alltid <b>mellom to punkter</b>. Det gir ingen mening å si «spenningen i punkt A» uten å si hva det er i forhold til. Når vi bruker ett felles referansepunkt (ofte minuspolen eller jord), kaller vi spenningen i hvert punkt for <b>potensialet</b>. Det kommer mer om dette i kapittel 2.' }),
          EV.callout('aha', 'Ems og klemmespenning', 'Spenningen en kilde lager inni seg, kalles <b>elektromotorisk spenning (ems), E</b>. Det du måler på polene når det går strøm, kalles <b>klemmespenning, U<sub>k</sub></b>. Den er litt lavere, fordi kilden har en indre resistans.')
        );
      } },
      { id: 'voltmeter', kicker: '1.4', title: 'Voltmeteret', render(s) {
        s.append(
          el('p', { html: 'Et voltmeter måler spenningen <b>mellom de to probene</b>. Du trenger ikke bryte kretsen: holder du probene på hver side av komponenten, ligger voltmeteret <b>parallelt</b> med den.' }),
          el('p', { html: 'Et godt voltmeter har svært <b>stor indre resistans</b> (ofte 10 MΩ), slik at nesten ingen strøm går gjennom det. Kobler du det i serie, blir det som et brudd i kretsen. Lampa slokner, og voltmeteret viser nesten hele kildespenningen.' }),
          EV.callout('tip', 'Rød og svart probe', 'Den svarte proben står i <b>COM</b> og den røde i <b>V</b>. Står den røde proben på det høyeste potensialet, viser instrumentet en positiv verdi. Bytter du probene, får du samme tall med minus foran.')
        );
      } },
      { id: 'resistans', kicker: '1.5', title: 'Resistans og ohmmeteret', render(s) {
        s.append(
          el('p', { html: 'Når elektronene driver gjennom metallet, kolliderer de hele tiden med atomene. Det bremser dem og lager varme. Denne motstanden mot strøm kalles <b>resistans</b>, R, og måles i <b>ohm (Ω)</b>.' }),
          el('p', { html: 'Det motsatte av resistans er <b>konduktans</b>, altså hvor godt noe leder: G = 1/R. Enheten er siemens (S).' }),
          el('p', { html: 'Et <b>ohmmeter</b> sender en liten, kjent strøm gjennom komponenten og måler spenningen som oppstår. Ut fra det regner det ut R = U/I. Det betyr to ting:' }),
          el('ul', {}, [
            el('li', { html: 'Komponenten må være <b>spenningsløs</b>. Ellers blander ohmmeterets egen strøm seg med strømmen i kretsen, og svaret blir feil. Instrumentet kan også bli skadet.' }),
            el('li', { html: 'Ohmmeteret måler <b>alt som ligger mellom probene</b>. Sitter komponenten fortsatt i kretsen, kan målestrømmen også gå andre veier. Koble derfor fra minst én leder.' })
          ]),
          EV.callout('safety', 'Spenningsløst', 'Før du måler resistans i et anlegg, skal du alltid <b>frakoble, sikre mot innkobling og kontrollere at anlegget er spenningsløst</b> med en godkjent spenningsprøver. Store kondensatorer må utlades først.')
        );
      } },
      { id: 'ohms-lov', kicker: '1.6', title: 'Ohms lov', render(s) {
        s.append(
          el('p', { html: 'Strøm, spenning og resistans henger sammen. Dobler du spenningen, dobles strømmen. Dobler du resistansen, halveres strømmen. Det er <b>Ohms lov</b>:' }),
          EV.formula('U = R · I', 'Som også kan skrives I = U/R og R = U/I')
        );
        ohmFigure(s);
        s.append(
          el('p', { html: 'For en vanlig motstand blir U–I-kurven en <b>rett linje</b> gjennom null. Da sier vi at motstanden er <b>lineær</b>. En glødelampe er ikke lineær: tråden blir varm og får høyere resistans jo mer strøm den får. Hvorfor temperaturen endrer resistansen, ser du i neste del.' })
        );
      } },
      { id: 'beregning', kicker: '1.7', title: 'Beregning av resistans', render(s) {
        s.append(
          el('p', { html: 'Resistansen i en leder avhenger av tre ting: <b>materialet</b>, <b>lengden</b> og <b>tverrsnittet</b>. Lang og tynn leder gir stor resistans. Kort og tykk gir liten.' }),
          EV.formula('R = ρ · l / A', 'ρ = resistivitet (Ω·mm²/m), l = lederlengde (m), A = tverrsnitt (mm²)')
        );
        cableFigure(s);
        s.append(
          EV.callout('trap', 'Husk tur og retur', 'Strømmen går ut i den ene lederen og tilbake i den andre. Når oppgaven oppgir <b>kabellengden</b>, er lederlengden l = 2 × kabellengden.'),
          el('h3', { text: 'Temperaturen spiller inn' }),
          el('p', { html: 'Når en metalleder blir varm, vibrerer atomene mer, og elektronene kolliderer oftere. Resistansen øker. Hvor mye den øker per grad, kalles <b>temperaturkoeffisienten α</b>.' }),
          EV.formula('R<sub>v</sub> = R<sub>k</sub> · [1 + α · (t<sub>v</sub> − t<sub>k</sub>)]', 'R<sub>k</sub> = resistans kald (målt ved t<sub>k</sub>), R<sub>v</sub> = resistans varm. α gjelder ved 20 °C.')
        );
        tempFigure(s);
        s.append(
          el('div', { class: 'table-wrap' }, el('table', {}, [
            el('thead', {}, el('tr', {}, ['Materiale', 'ρ (Ω·mm²/m)', 'α (1/°C)', 'Brukes til'].map(t => el('th', { text: t })))),
            el('tbody', {}, [
              ['Sølv', '0,016', '0,0038', 'Kontakter'], ['Kobber', '0,0175', '0,0039', 'Kabler og viklinger'], ['Aluminium', 'ca. 0,028', '0,0039', 'Kraftlinjer, store kabler'],
              ['Manganin', '0,42', '0,00001', 'Målemotstander'], ['Konstantan', '0,50', '≈ 0', 'Målemotstander'], ['Kanthal', '1,39–1,45', '0,00006', 'Varmeelementer']
            ].map(r => el('tr', {}, r.map(c => el('td', { text: c })))))
          ])),
          EV.callout('book', 'Boka s. 19 og 21', 'Aluminium skal ha ρ ≈ <b>0,028</b> Ω·mm²/m, ikke 0,0030. Med 0,0030 ville aluminium ledet bedre enn sølv. SI-enheten for resistivitet er <b>Ω·m</b> (1 Ω·m = 10⁶ Ω·mm²/m). Og halvledere er ikke metaller: silisium, germanium og kull har <b>negativ</b> temperaturkoeffisient (NTC).')
        );
      } },
      { id: 'labb', kicker: 'Labb', title: 'Mål med alle tre instrumentene', kind: 'lab', render: labSection },
      { id: 'fallgruver', kicker: 'Fallgruver', title: 'Dette går ofte galt', render(s) {
        s.appendChild(EV.traps([
          ['Amperemeter i parallell', 'Amperemeteret har nesten ingen resistans. Parallelt over en kilde blir det en kortslutning. Det skal <b>alltid i serie</b>.'],
          ['Voltmeter i serie', 'Voltmeteret har svært stor resistans. I serie stopper det nesten all strøm, og det viser nesten hele kildespenningen. Det skal <b>parallelt</b>.'],
          ['Ohmmeter på spenning', 'Ohmmeteret skal bare brukes på en <b>spenningsløs</b> komponent, med minst én leder frakoblet.'],
          ['Tur og retur', 'Kabellengde 25 m gir lederlengde l = 50 m i R = ρ·l/A.'],
          ['Enheter i R = ρ·l/A', 'Med ρ i Ω·mm²/m skal A stå i <b>mm²</b> og l i <b>meter</b>. Ikke gjør om A til m².'],
          ['Temperaturformelen', 'α i tabellen gjelder ved 20 °C. Svaret blir mest nøyaktig når R<sub>k</sub> er målt ved 20 °C.'],
          ['Ladning og tid', 'I Q = I·t skal tiden stå i <b>sekunder</b>. 5 minutter er 300 s.']
        ]));
      } },
      { id: 'oppgaver', kicker: 'Øving', title: 'Regneoppgaver', render(s) {
        s.appendChild(el('p', { html: 'Oppgavene lages med nye tall hver gang. Velg en type, eller la maskinen trekke. Resultatet lagres på denne maskinen.' }));
        const q = el('div'); s.appendChild(q);
        new EV.Quiz(q, { key: 'kap1', generators: GEN });
      } },
      { id: 'formler', kicker: 'Oppsummering', title: 'Formler i kapittel 1', render(s) {
        s.append(EV.formulaTable([
          ['Strøm', 'I = Q / t', 'A'],
          ['Elementærladning', 'e = 1,602·10⁻¹⁹ C', 'C'],
          ['Spenning', 'U = W / Q', 'V = J/C'],
          ['Ohms lov', 'U = R·I,  I = U/R,  R = U/I', 'V, A, Ω'],
          ['Konduktans', 'G = 1 / R', 'S'],
          ['Lederresistans', 'R = ρ·l / A', 'Ω'],
          ['Resistans ved ny temperatur', 'R<sub>v</sub> = R<sub>k</sub>·[1 + α·(t<sub>v</sub> − t<sub>k</sub>)]', 'Ω'],
          ['Resistansøkning', 'ΔR = R<sub>k</sub>·α·(t<sub>v</sub> − t<sub>k</sub>)', 'Ω']
        ]), el('p', { class: 'small', html: `Hele formelsamlingen med rettelser finner du i <a href="${EV.LINKS.formelsamling}" target="_blank" rel="noopener">Formelsamlingen ↗</a>. Kalkulatorene ligger i <a href="${EV.LINKS.ovingsapp}#oppslag" target="_blank" rel="noopener">Øvingsappen ↗</a>.` }));
      } }
    ]);
  }

  EV.registerChapter('kap1', {
    lead: 'Strøm, spenning og resistans er de tre størrelsene alt annet i faget bygger på. Her ser du hva de egentlig er, hvordan de henger sammen, og hvordan du måler dem riktig.',
    question: 'Hvorfor må et amperemeter kobles i serie, mens et voltmeter kobles parallelt?',
    render
  });
})(window.EV);
