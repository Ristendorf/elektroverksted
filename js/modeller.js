/* 3D-modellene til «Slik virker det». Hver modell har deler med navn og forklaring,
   egne kontroller og en animasjon som viser hvordan den virker. */
(function (EV) {
  'use strict';
  const el = EV.el, num = EV.num, { S, Model, rgb } = EV.m3d, PI = Math.PI;
  const C = {
    paint: '#3f6fa3', iron: '#7a838f', iron2: '#68717d', copper: '#c87533', copper2: '#a95f28', alu: '#c3c9d2', steel: '#a7afb8',
    dark: '#3a3f46', plastic: '#e2e0da', plastic2: '#b9bcc2', plasticDark: '#454b55', brass: '#c9a33b', red: '#c23b2e', silver: '#dfe3e8',
    brown: '#8b5a2b', blue: '#2f6fdb', yellow: '#e8c547'
  };
  const RED = rgb('#e5372b'), BLUE = rgb('#2f6fdb'), HOT = rgb('#ff9a2e'), GLOW = rgb('#ffd23f');
  EV.models = [];
  const def = m => EV.models.push(m);

  /* Felles hjelpere til kontroller og statistikk */
  function toggle(label, on, cb) {
    const b = el('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: () => { on = !on; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); cb(on); } }, label);
    return b;
  }
  function statBox(items) {
    const vals = {};
    const box = el('div', { class: 'stats' }, items.map(([k, l, hi]) => { vals[k] = el('span', { class: 'v' }); return EV.stat(l, vals[k], hi ? 'hi' : ''); }));
    return { el: box, set: (k, t) => { vals[k].textContent = t; } };
  }
  /** Tegner en pil i skjermkoordinater */
  function arrow2d(ctx, a, b, color, w, head) {
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0] - Math.cos(ang) * head * 0.8, b[1] - Math.sin(ang) * head * 0.8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(b[0], b[1]);
    ctx.lineTo(b[0] - Math.cos(ang - 0.45) * head, b[1] - Math.sin(ang - 0.45) * head);
    ctx.lineTo(b[0] - Math.cos(ang + 0.45) * head, b[1] - Math.sin(ang + 0.45) * head); ctx.closePath(); ctx.fill();
  }
  function label2d(ctx, p, text, color, dpr, size) {
    ctx.font = `700 ${(size || 15) * dpr}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4 * dpr; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.strokeText(text, p[0], p[1]);
    ctx.fillStyle = color; ctx.fillText(text, p[0], p[1]); ctx.textAlign = 'start';
  }
  /** Lamellert jern: et rør delt i skiver med vekslende farge */
  function laminated(r0, r1, w0, w1, n, o) {
    const out = [];
    for (let i = 0; i < n; i++) out.push(...S.tube(r0, r1, w0 + (w1 - w0) * i / n, w0 + (w1 - w0) * (i + 1) / n, Object.assign({}, o, { color: i % 2 ? C.iron2 : C.iron })));
    return out;
  }

  /* =====================================================================
     1. Trefase asynkronmotor
     ===================================================================== */
  def({
    id: 'motor', title: 'Asynkronmotoren', short: 'Trefase asynkronmotor',
    lead: 'Den vanligste motoren i industrien. Tre viklinger lager et magnetfelt som går rundt, og rotoren blir dratt med – uten at noe er koblet til den.',
    view: { yaw: 0.75, pitch: 0.32, dist: 6.2, explodeTarget: [0, 0.6, 0.3] },
    create() {
      const M = new Model();
      // Motorhus med kjøleribber og føtter
      const hus = M.part('hus', { name: 'Motorhus', label: [0.75, 0.75, 0.6], explode: [0, 1.7, 0],
        info: 'Huset holder statoren og leder bort varmen. Kjøleribbene gir større flate, slik at viften kan blåse varmen bort. Føttene skrus fast i underlaget.' });
      hus.add(S.tube(0.95, 1.04, -1, 1, { seg: 36, color: C.paint, innerColor: C.dark }));
      for (let k = 0; k < 20; k++) {
        const a = k * 2 * PI / 20;
        if (Math.abs(a - PI / 2) < 0.35 || Math.abs(a - 1.5 * PI) < 0.6) continue;
        hus.add(S.rotate(S.box(1.1, 0, 0, 0.13, 0.04, 1.9, C.paint), 'z', a));
      }
      [-0.62, 0.62].forEach(z => hus.add(S.box(0, -1.1, z, 1.8, 0.1, 0.32, C.paint), S.box(-0.55, -0.97, z, 0.22, 0.22, 0.3, C.paint), S.box(0.55, -0.97, z, 0.22, 0.22, 0.3, C.paint)));
      // Klemmekasse med klemmebrett og lokk
      M.part('kk', { name: 'Klemmekasse', label: [0.31, 1.2, 0.2], explode: [0, 1.7, 0], info: 'Her kobles tilførselen til motoren. Kabelen kommer inn gjennom en nippel på siden.' })
        .add(S.box(0, 1.17, 0.2, 0.62, 0.28, 0.62, C.paint));
      const brett = M.part('brett', { name: 'Klemmebrett', label: [0.15, 1.38, 0.32], explode: [0, 2.15, 0],
        info: 'Seks klemmer: U1 V1 W1 og W2 U2 V2. Laskene bestemmer om viklingene kobles i stjerne eller trekant. Her står laskene i stjerne. Øv på dette under Koblingsoppgaver.' });
      brett.add(S.box(0, 1.33, 0.2, 0.5, 0.04, 0.42, C.plastic));
      [-0.15, 0, 0.15].forEach(x => [0.08, 0.32].forEach(z => brett.add(S.cyl(0.035, 1.35, 1.41, { axis: 'y', seg: 10, at: [x, 0, z], color: C.brass }))));
      brett.add(S.box(0, 1.42, 0.32, 0.36, 0.02, 0.06, C.brass));
      M.part('lokk', { name: 'Lokk', explode: [0, 2.6, 0], info: 'Lokket på klemmekassa. Det skal alltid være på når motoren står under spenning.' })
        .add(S.box(0, 1.47, 0.2, 0.68, 0.07, 0.68, C.paint));
      // Statorkjerne og vikling
      M.part('stator', { name: 'Statorkjerne', label: [0, 0.86, 0.8], info: 'Statoren er bygd av tynne, isolerte jernplater (blikk) som er presset sammen. Platene hindrer virvelstrømmer, som ellers ville varmet opp jernet. Viklingene ligger i spor på innsiden.' })
        .add(laminated(0.66, 0.95, -0.8, 0.8, 6, { seg: 32 }));
      const LBL = ['−V', 'U', '−W', 'V', '−U', 'W'];
      for (let k = 0; k < 6; k++) {
        const a0 = k * PI / 3 + 0.06, a1 = (k + 1) * PI / 3 - 0.06;
        const p = M.part('v' + k, { name: 'Statorvikling', label: k === 1 ? [0, 0.75, 0.9] : null, beta: (k + 0.5) * PI / 3, lbl: LBL[k],
          info: 'Tre viklinger, én for hver fase (U, V og W), lagt 120° fra hverandre rundt statoren. Med trefasestrøm lager de et magnetfelt som roterer: dreiefeltet. Fargen viser strømmen akkurat nå (rød og blå er motsatt retning).' });
        p.add(S.tube(0.58, 0.66, -0.95, 0.95, { a0, a1, seg: 6, color: C.copper }),
          S.tube(0.6, 0.86, 0.8, 0.95, { a0, a1, seg: 6, color: C.copper }), S.tube(0.6, 0.86, -0.95, -0.8, { a0, a1, seg: 6, color: C.copper }));
      }
      // Rotor: jern, bur av aluminium, aksel, vifte
      const R = { axis: 'z', a: 0 };
      M.part('rotor', { name: 'Rotor', label: [0, 0.35, 0.82], rot: R, explode: [0, 0, 2.0], info: 'Rotoren er bygd av jernblikk og sitter fast på akselen. Det er denne delen som roterer.' })
        .add(laminated(0.12, 0.5, -0.8, 0.8, 4, { seg: 28 }));
      const bur = M.part('bur', { name: 'Kortslutningsbur', label: [0.5, 0, 0.5], rot: R, explode: [0, 0, 2.0],
        info: 'Staver av aluminium i rotoren, kortsluttet med en ring i hver ende. Dreiefeltet induserer strøm i stavene, og strøm i et magnetfelt gir kraft (motorprinsippet). Den røde staven viser at rotoren går litt saktere enn feltet: slippen.' });
      for (let k = 0; k < 16; k++) bur.add(S.rotate(S.box(0.5, 0, 0, 0.06, 0.08, 1.64, k ? C.alu : C.red), 'z', k * 2 * PI / 16));
      bur.add(S.tube(0.3, 0.53, 0.8, 0.9, { seg: 28, color: C.alu }), S.tube(0.3, 0.53, -0.9, -0.8, { seg: 28, color: C.alu }));
      M.part('aksel', { name: 'Aksel', label: [0, 0.11, 1.6], rot: R, explode: [0, 0, 2.0], info: 'Akselen overfører dreiemomentet til maskinen motoren driver. Kilen låser koblingen eller reimskiva til akselen.' })
        .add(S.cyl(0.11, -1.5, 1.8, { seg: 16, color: C.steel }), S.box(0, 0.12, 1.6, 0.06, 0.04, 0.32, C.dark));
      [1, -1].forEach(s => M.part('lager' + s, { name: 'Kulelager', label: s > 0 ? [0.24, 0, 1.07] : null, explode: [0, 0, 2.0],
        info: 'Lagrene holder akselen midt i statoren, slik at luftgapet mellom rotor og stator blir like stort hele veien rundt. Luftgapet er bare noen tidels millimeter.' })
        .add(S.tube(0.11, 0.25, s > 0 ? 1.0 : -1.14, s > 0 ? 1.14 : -1.0, { seg: 20, color: C.silver })));
      [1, -1].forEach(s => M.part('skjold' + s, { name: 'Lagerskjold', label: s > 0 ? [0.7, -0.4, 1.12] : null, explode: [0, 0, s > 0 ? 3.1 : -1.0],
        info: 'Endedekslene holder lagrene og lukker motoren i hver ende.' })
        .add(S.tube(0.25, 1.04, s > 0 ? 1.0 : -1.12, s > 0 ? 1.12 : -1.0, { seg: 36, color: C.paint }), S.tube(0.25, 0.36, s > 0 ? 1.12 : -1.22, s > 0 ? 1.22 : -1.12, { seg: 20, color: C.paint })));
      const vifte = M.part('vifte', { name: 'Vifte', label: [0, 0.8, -1.37], rot: R, explode: [0, 0, -1.6],
        info: 'Viften sitter på akselen og blåser luft langs kjøleribbene. Ved lavt turtall, for eksempel med frekvensomformer, kjøler den dårligere.' });
      vifte.add(S.tube(0.11, 0.22, -1.46, -1.3, { seg: 16, color: C.plasticDark }));
      for (let k = 0; k < 8; k++) vifte.add(S.rotate(S.box(0.56, 0, -1.38, 0.68, 0.035, 0.14, C.plasticDark), 'z', k * PI / 4));
      const deksel = M.part('deksel', { name: 'Viftedeksel', label: [0, -1.0, -1.4], explode: [0, 0, -2.3], info: 'Dekselet hindrer at noen kommer borti viften, og leder lufta langs huset.' });
      deksel.add(S.tube(0.98, 1.04, -1.62, -1.12, { seg: 36, color: C.paint }));
      [[0.88, 1.04], [0.6, 0.7], [0.3, 0.4]].forEach(([a, b]) => deksel.add(S.tube(a, b, -1.68, -1.62, { seg: 28, color: C.paint })));
      for (let k = 0; k < 4; k++) deksel.add(S.rotate(S.box(0.66, 0, -1.65, 0.76, 0.06, 0.06, C.paint), 'z', k * PI / 2 + PI / 4));

      // Tilstand og kontroller
      const st = { f: 50, poles: 2, load: 0.6, field: true, play: true, dir: 1, phi: 0, rotor: 0 };
      const stats = statBox([['ns', 'Synkront turtall n<sub>s</sub>', true], ['n', 'Rotorens turtall n'], ['s', 'Slipp s'], ['fp', 'Polpar p']]);
      function calc() {
        const p = st.poles / 2, ns = 60 * st.f / p, s = 0.006 + 0.05 * st.load, n = ns * (1 - s);
        stats.set('ns', num(ns, 4) + ' o/min'); stats.set('n', num(n, 4) + ' o/min'); stats.set('s', num(s * 100, 2) + ' %'); stats.set('fp', String(p));
        st.ns = ns; st.s = s;
      }
      const controls = el('div', { class: 'controls' }, [
        EV.slider({ label: 'Frekvens f', min: 5, max: 60, step: 1, value: 50, unit: 'Hz', oninput: v => { st.f = v; calc(); } }).el,
        el('div', {}, [el('div', { class: 'small muted', text: 'Antall poler' }), EV.segmented([{ value: 2, label: '2 poler' }, { value: 4, label: '4 poler' }, { value: 6, label: '6 poler' }], 2, v => { st.poles = v; calc(); })]),
        EV.slider({ label: 'Belastning', min: 0, max: 100, step: 5, value: 60, fmt: v => v + ' %', oninput: v => { st.load = v / 100; calc(); } }).el,
        el('div', { class: 'row' }, [toggle('Vis dreiefeltet', true, v => { st.field = v; }), toggle('Animasjon', true, v => { st.play = v; }),
          el('button', { type: 'button', class: 'btn ghost small-btn', onclick: () => { st.dir = -st.dir; } }, 'Bytt to faser')]),
        stats.el,
        el('p', { class: 'small muted', html: 'Modellen er 2-polet. Tallene regnes ut for poltallet du velger. Animasjonen går mye saktere enn virkeligheten, og slippen er forstørret.' })
      ]);
      calc();
      const vind = [0, 1, 2, 3, 4, 5].map(k => M.byId['v' + k]);
      function update(dt) {
        if (!st.play) { vind.forEach(p => { const i = Math.sin(p.beta - st.phi); p.tint = st.field ? [i > 0 ? RED : BLUE, Math.abs(i) * 0.75] : null; }); return false; }
        const w = 2 * PI * 0.45 * (st.ns / 3000) * (st.poles / 2) * st.dir; // feltets synlige vinkelfart
        st.phi += w * dt; st.rotor += w * (1 - Math.min(0.5, st.s * 4)) * dt;
        R.a = st.rotor;
        vind.forEach(p => { const i = Math.sin(p.beta - st.phi); p.tint = st.field ? [i > 0 ? RED : BLUE, Math.abs(i) * 0.75] : null; });
        return true;
      }
      function overlay(ctx, v, dpr) {
        if (!st.field) return;
        const r = 0.42, c = Math.cos(st.phi), s = Math.sin(st.phi);
        const A = v.project([-r * c, -r * s, 0.97]), B = v.project([r * c, r * s, 0.97]);
        arrow2d(ctx, A, B, '#ffd23f', 5 * dpr, 16 * dpr);
        label2d(ctx, v.project([(r + 0.12) * c, (r + 0.12) * s, 0.97]), 'N', '#ff6b60', dpr);
        label2d(ctx, v.project([-(r + 0.12) * c, -(r + 0.12) * s, 0.97]), 'S', '#8fb4ff', dpr);
        if (v.explode > 0.4) vind.forEach(p => label2d(ctx, v.project([0.76 * Math.cos(p.beta), 0.76 * Math.sin(p.beta), 1.0]), p.lbl, '#fff', dpr, 12));
      }
      return { model: M, controls, update, overlay };
    },
    text: [
      ['Dreiefeltet', `<p>Statoren har tre viklinger som er lagt 120° fra hverandre. De kobles til hver sin fase. Strømmene er også forskjøvet 120° i tid, og summen av de tre magnetfeltene blir et felt med konstant styrke som <b>går rundt</b>. Det kalles dreiefeltet.</p>
        <p>Feltet går rundt med det synkrone turtallet:</p><div class="formula-big"><div class="f">n<sub>s</sub> = 60 · f / p</div><div class="cap">f er frekvensen i Hz, p er antall polpar. 50 Hz og 2 poler (1 polpar) gir 3000 o/min.</div></div>`],
      ['Hvorfor rotoren går rundt', `<p>Rotoren har ingen tilkobling. Når dreiefeltet sveiper forbi stavene i kortslutningsburet, induseres det en spenning i dem (generatorprinsippet). Stavene er kortsluttet i endene, så det går strøm. Strøm i et magnetfelt gir kraft (motorprinsippet), og rotoren blir dratt med feltet.</p>
        <p>Rotoren kan aldri gå like fort som feltet. Da ville feltet stå stille i forhold til stavene, og det ville ikke bli indusert noen strøm. Forskjellen kalles <b>slipp</b>:</p>
        <div class="formula-big"><div class="f">s = (n<sub>s</sub> − n) / n<sub>s</sub></div><div class="cap">Typisk 2–6 % ved full last. Mer last gir mer slipp og mer strøm i rotoren.</div></div>`],
      ['Retning, start og styring', `<ul><li><b>Dreieretning:</b> bytt om to av fasene, så snur dreiefeltet. Prøv knappen «Bytt to faser».</li>
        <li><b>Startstrøm:</b> ved start er slippen 100 %, og motoren trekker 5–8 ganger merkestrømmen. Derfor brukes stjerne-trekant-start, mykstarter eller frekvensomformer på store motorer.</li>
        <li><b>Turtallsregulering:</b> turtallet bestemmes av frekvensen. En frekvensomformer endrer f og dermed n<sub>s</sub>.</li>
        <li><b>Stjerne eller trekant:</b> på klemmebrettet. En 230/400 V-motor kobles i stjerne på et 400 V-nett.</li></ul>`]
    ],
    questions: [
      ['En 4-polet motor går på 50 Hz. Hva er det synkrone turtallet?', '4 poler er 2 polpar. n<sub>s</sub> = 60 · 50 / 2 = 1500 o/min. Selve motoren går litt saktere, for eksempel 1440 o/min.'],
      ['Merkeskiltet sier 1440 o/min ved 50 Hz. Hva er slippen?', 'Nærmeste synkrone turtall over 1440 er 1500 o/min. s = (1500 − 1440) / 1500 = 0,04 = 4 %.'],
      ['Hvorfor er statoren bygd av tynne plater og ikke massivt jern?', 'Vekselfeltet induserer virvelstrømmer i jernet. Tynne, isolerte plater stopper virvelstrømmene, så tapet og varmen blir mye mindre.'],
      ['Motoren går feil vei. Hva gjør du?', 'Gjør anlegget spenningsløst og bytt om to av fasene, for eksempel L1 og L2 på klemmebrettet eller i kontaktoren.']
    ],
    links: [['kap5', 'Kapittel 5: motor- og generatorprinsippet'], ['kap10', 'Kapittel 10: trefase, stjerne og trekant'], ['#/kobling/stjerne', 'Koblingsoppgave: motor i stjerne']]
  });

  /* =====================================================================
     2. Spolen og elektromagneten
     ===================================================================== */
  // Feltlinjer for en sylinderspole (Biot–Savart), regnet én gang
  let FIELD = null;
  function fieldLines() {
    if (FIELD) return FIELD;
    const R = 0.42, turns = 12, x0 = -0.74, x1 = 0.74, seg = 36, loops = [];
    for (let i = 0; i < turns; i++) loops.push(x0 + (x1 - x0) * (i + 0.5) / turns);
    function B(x, y) {
      let bx = 0, by = 0;
      for (const lx of loops) for (let k = 0; k < seg; k++) {
        const a = 2 * PI * (k + 0.5) / seg, da = 2 * PI / seg;
        const px = lx, py = R * Math.cos(a), pz = R * Math.sin(a);
        const dl = [0, -R * Math.sin(a) * da, R * Math.cos(a) * da];
        const r = [x - px, y - py, -pz], r3 = Math.pow(r[0] * r[0] + r[1] * r[1] + r[2] * r[2], 1.5) + 1e-9;
        bx += (dl[1] * r[2] - dl[2] * r[1]) / r3; by += (dl[2] * r[0] - dl[0] * r[2]) / r3;
      }
      return [bx, by];
    }
    const lines = [];
    // Følg feltet fra et startpunkt inne i spolen. Går linja ut av bildet, følges den også bakover.
    function trace(y0, sgn) {
      const pts = [[0, y0]]; let p = [0, y0], closed = false;
      for (let i = 0; i < 1400; i++) {
        const h = 0.025 * sgn, b1 = B(p[0], p[1]), l1 = Math.hypot(b1[0], b1[1]);
        const q = [p[0] + b1[0] / l1 * h / 2, p[1] + b1[1] / l1 * h / 2], b2 = B(q[0], q[1]), l2 = Math.hypot(b2[0], b2[1]);
        p = [p[0] + b2[0] / l2 * h, p[1] + b2[1] / l2 * h];
        pts.push(p);
        if (Math.abs(p[0]) > 3.4 || Math.abs(p[1]) > 2.6) break;
        if (i > 40 && Math.hypot(p[0], p[1] - y0) < 0.03) { closed = true; break; }
      }
      return { pts, closed };
    }
    for (const y0 of [0.06, 0.16, 0.26, 0.34]) {
      const f = trace(y0, 1);
      lines.push(f.closed ? f.pts : trace(y0, -1).pts.reverse().concat(f.pts.slice(1)));
    }
    return (FIELD = lines);
  }

  def({
    id: 'spole', title: 'Spolen og elektromagneten', short: 'Spole med jernkjerne',
    lead: 'Strøm i en ledning gir et magnetfelt rundt den. Vikler du ledningen til en spole, legger feltene seg sammen, og spolen blir en magnet du kan slå av og på.',
    view: { yaw: 0.45, pitch: 0.3, dist: 6.2 },
    create() {
      const M = new Model();
      M.part('kropp', { name: 'Spolekropp', label: [0, -0.62, 0.3], info: 'Spolekroppen er av plast og holder viklingen på plass. Kjernen går gjennom hullet i midten.' })
        .add(S.tube(0.29, 0.34, -0.8, 0.8, { axis: 'x', seg: 24, color: C.plasticDark }), S.tube(0.29, 0.62, -0.86, -0.8, { axis: 'x', seg: 28, color: C.plasticDark }), S.tube(0.29, 0.62, 0.8, 0.86, { axis: 'x', seg: 28, color: C.plasticDark }));
      M.part('vikling', { name: 'Vikling', label: [0.2, 0.45, 0.1], explode: [0, 0.9, 0], info: 'Lakkert kobbertråd viklet i mange vindinger. Lakken isolerer vindingene fra hverandre. Feltet blir sterkere jo flere vindinger og jo mer strøm.' })
        .add(S.helix({ axis: 'x', R: 0.42, r: 0.055, turns: 12, w0: -0.74, w1: 0.74, steps: 16, sides: 6, color: C.copper }),
          S.sweep([[-0.74, 0.42, 0], [-0.74, 0.8, 0], [-0.95, 1.05, 0], [-1.35, 1.05, 0]], 0.04, { color: C.copper, ref: [0, 0, 1] }),
          S.sweep([[0.74, 0.42, 0], [0.74, 0.8, 0], [0.95, 1.05, 0], [1.35, 1.05, 0]], 0.04, { color: C.copper, ref: [0, 0, 1] }));
      const kjerne = M.part('kjerne', { name: 'Jernkjerne', label: [-0.9, 0.26, 0], explode: [-1.6, 0, 0], info: 'Jern leder magnetisk fluks mye bedre enn luft (stor permeabilitet μ<sub>r</sub>). Med jernkjerne blir feltet mange ganger sterkere for samme strøm.' });
      kjerne.add(S.cyl(0.25, -1.15, 1.15, { axis: 'x', seg: 24, color: C.iron }));
      const st = { I: 0.6, core: 1, coreTarget: 1, lines: true };
      const stats = statBox([['H', 'Feltstyrke H', true], ['B', 'Flukstetthet B (luft)'], ['L', 'Induktans L (luft)'], ['N', 'Nordpolen er']]);
      const N = 100, l = 0.1, d = 0.02, A = PI * d * d / 4, mu0 = 4e-7 * PI;
      function calc() {
        const H = N * st.I / l;
        stats.set('H', num(Math.abs(H), 3) + ' A/m'); stats.set('B', EV.si(mu0 * Math.abs(H), 'T', 3)); stats.set('L', EV.si(mu0 * N * N * A / l, 'H', 3));
        stats.set('N', st.I === 0 ? 'ingen strøm' : st.I > 0 ? 'til høyre' : 'til venstre');
      }
      const controls = el('div', { class: 'controls' }, [
        EV.slider({ label: 'Strøm I', min: -1, max: 1, step: 0.05, value: 0.6, unit: 'A', oninput: v => { st.I = v; calc(); } }).el,
        EV.segmented([{ value: 1, label: 'Med jernkjerne' }, { value: 0, label: 'Uten jernkjerne' }], 1, v => { st.coreTarget = v; }),
        el('div', { class: 'row' }, [toggle('Vis feltlinjer', true, v => { st.lines = v; })]),
        stats.el,
        el('p', { class: 'small muted', html: 'Tallene regner med N = 100 vindinger, l = 10 cm og d = 2 cm uten kjerne. Modellen viser bare 12 vindinger.' })
      ]);
      calc();
      function update(dt) {
        if (Math.abs(st.core - st.coreTarget) < 0.001) return false;
        st.core += Math.sign(st.coreTarget - st.core) * Math.min(Math.abs(st.coreTarget - st.core), dt * 1.5);
        kjerne.off = [-3.2 * (1 - st.core), 0, 0];
        return true;
      }
      function overlay(ctx, v, dpr) {
        if (!st.lines || !st.I) return;
        const L = fieldLines(), strength = Math.abs(st.I), dir = Math.sign(st.I);
        const use = st.core > 0.5 ? L : [L[0], L[2]];
        ctx.globalAlpha = Math.min(0.7, 0.2 + strength * (st.core > 0.5 ? 0.55 : 0.3));
        const col = '#5aa7ff';
        for (const line of use) for (const [sy, plane] of [[1, 0], [-1, 0], [1, 1], [-1, 1]]) {
          const P = q => v.project(plane ? [q[0], 0, sy * q[1]] : [q[0], sy * q[1], 0]);
          ctx.strokeStyle = col; ctx.lineWidth = (st.core > 0.5 ? 1.8 : 1.2) * dpr; ctx.beginPath();
          line.forEach((q, i) => { const s = P(q); if (i) ctx.lineTo(s[0], s[1]); else ctx.moveTo(s[0], s[1]); }); ctx.stroke();
          for (let i = 30; i < line.length - 2; i += 70) {
            const a = P(line[i]), b = P(line[i + (dir > 0 ? 2 : -2)]);
            arrow2d(ctx, a, [a[0] + (b[0] - a[0]) * 3, a[1] + (b[1] - a[1]) * 3], col, 2 * dpr, 9 * dpr);
          }
        }
        ctx.globalAlpha = 1;
        label2d(ctx, v.project([dir * 1.3, 0, 0]), 'N', '#ff6b60', dpr, 18);
        label2d(ctx, v.project([-dir * 1.3, 0, 0]), 'S', '#8fb4ff', dpr, 18);
        // Strømretning i vindingene
        for (const x of [-0.45, 0, 0.45]) { const a = v.project([x, 0.5, -0.12 * dir]), b = v.project([x, 0.5, 0.12 * dir]); arrow2d(ctx, a, b, '#ffd23f', 3 * dpr, 10 * dpr); }
      }
      return { model: M, controls, update, overlay };
    },
    text: [
      ['Høyrehåndsregelen', `<p>Grip rundt spolen med høyre hånd slik at fingrene peker i strømretningen rundt vindingene. Da peker tommelen mot <b>nordpolen</b>. Snur du strømmen, bytter polene plass. Prøv med strømmen negativ.</p>`],
      ['Hvor sterkt blir feltet?', `<p>Feltstyrken bestemmes av strømmen, antall vindinger og lengden:</p><div class="formula-big"><div class="f">H = N · I / l &nbsp;&nbsp; B = μ<sub>0</sub> · μ<sub>r</sub> · H</div><div class="cap">μ<sub>0</sub> = 4π · 10⁻⁷ H/m. For luft er μ<sub>r</sub> = 1. For jern kan μ<sub>r</sub> være flere tusen.</div></div>
        <p>Jernkjernen gjør feltet mye sterkere. Med en rett kjerne som her må feltet likevel gå gjennom luft utenfor spolen, så økningen blir mindre enn μ<sub>r</sub>. I en lukket jernkrets, som i en kontaktor eller transformator, blir den nær μ<sub>r</sub>.</p>`],
      ['Selvinduksjon', `<p>En spole motsetter seg endringer i strømmen. Når strømmen endres, endres fluksen, og det induseres en spenning som virker mot endringen (Lenz’ lov). Derfor kan det slå gnister når du bryter strømmen til en spole, og derfor brukes det frihjulsdiode over reléspoler med likestrøm.</p>
        <div class="formula-big"><div class="f">L = μ<sub>0</sub> · μ<sub>r</sub> · N² · A / l</div><div class="cap">Induktansen øker med kvadratet av antall vindinger.</div></div>`]
    ],
    questions: [
      ['Hva skjer med feltet hvis du dobler antall vindinger, men beholder strømmen?', 'H = N · I / l, så feltstyrken dobles. Induktansen blir fire ganger så stor, fordi den øker med N².'],
      ['Hvorfor er det jernkjerne i kontaktorer, releer og transformatorer?', 'Jern leder fluks mye bedre enn luft. Da får du et sterkt felt med liten strøm, og fluksen holder seg inne i jernet der den skal brukes.'],
      ['Strømmen snus. Hva skjer med polene?', 'Nord- og sydpolen bytter plass. Feltlinjene peker motsatt vei.']
    ],
    links: [['kap5', 'Kapittel 5: magnetisme, induksjon og spolen'], ['kap7', 'Kapittel 7: reaktans i spolen']]
  });
  EV.modelKit = { C, RED, BLUE, HOT, GLOW, toggle, statBox, arrow2d, label2d, laminated, def };
})(window.EV);
