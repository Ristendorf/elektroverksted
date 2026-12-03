/* 3D-modeller, del 2: kontaktor, automatsikring, transformator og jordfeilbryter. */
(function (EV) {
  'use strict';
  const el = EV.el, num = EV.num, { S, Model, rgb } = EV.m3d, PI = Math.PI;
  const { C, HOT, GLOW, toggle, statBox, arrow2d, label2d, def } = EV.modelKit;
  const GREEN = rgb('#4cc27d'), ARC = rgb('#ff8a1f');

  /** Knapp som holdes inne et lite øyeblikk (trykknapp) */
  function pushBtn(label, cls, cb) {
    let t = null;
    const b = el('button', { type: 'button', class: 'btn ' + (cls || ''), onclick: () => { clearTimeout(t); cb(true); b.classList.add('pressed'); t = setTimeout(() => { cb(false); b.classList.remove('pressed'); }, 450); } }, label);
    return b;
  }
  const approach = (v, target, rate, dt) => v + Math.sign(target - v) * Math.min(Math.abs(target - v), rate * dt);
  function housingHalves(M, w, h, explodeZ, info) {
    M.part('husB', { name: 'Hus', info }).add(S.box(0, 0, -0.27, w, h, 0.26, C.plastic));
    const f = M.part('husF', { name: 'Hus (forside)', alpha: 0.16, explode: [0, 0, explodeZ], info });
    f.add(S.box(0, 0, 0.27, w, h, 0.26, C.plastic));
    return f;
  }

  /* =====================================================================
     3. Kontaktoren
     ===================================================================== */
  def({
    id: 'kontaktor', title: 'Kontaktoren', short: 'Kontaktor med selvhold',
    lead: 'En bryter som styres av en elektromagnet. En liten styrestrøm i spolen slår av og på en stor strøm til for eksempel en motor.',
    view: { yaw: 0.45, pitch: 0.2, dist: 5.3, target: [0, 0.05, 0], explodeTarget: [0, 0.5, 0.3] },
    create() {
      const M = new Model();
      M.part('hus', { name: 'Hus', info: 'Huset er av isolerende plast. Kontaktoren festes på en DIN-skinne i tavla. Her er forsiden tatt bort, så du ser inn.' })
        .add(S.box(0, 0.05, -0.62, 2.0, 2.3, 0.08, C.plastic2), S.box(0, -1.02, 0, 2.0, 0.1, 1.2, C.plastic2));
      const E = [[-0.5, -0.97], [0.5, -0.97], [0.5, -0.45], [0.32, -0.45], [0.32, -0.77], [0.15, -0.77], [0.15, -0.45], [-0.15, -0.45], [-0.15, -0.77], [-0.32, -0.77], [-0.32, -0.45], [-0.5, -0.45]];
      M.part('kjerne', { name: 'Jernkjerne', label: [-0.45, -0.7, 0.3], info: 'E-formet kjerne av jernblikk. Når spolen får strøm, blir kjernen en elektromagnet som trekker ankeret ned.' })
        .add(S.prism(E, -0.3, 0.3, { color: C.iron }));
      M.part('ring', { name: 'Kortslutningsring', label: [0.44, -0.46, 0.3], info: 'En kobberring i polflaten. Med vekselstrøm går fluksen gjennom null 100 ganger i sekundet. Ringen lager en faseforskjøvet fluks som holder ankeret, så kontaktoren ikke brummer og klaprer.' })
        .add(S.box(-0.44, -0.47, 0, 0.06, 0.036, 0.62, C.copper), S.box(0.44, -0.47, 0, 0.06, 0.036, 0.62, C.copper));
      const spole = M.part('spole', { name: 'Spole (A1–A2)', label: [0, -0.5, 0.45], explode: [0, 0, 1.4], info: 'Styrespolen kobles til A1 og A2. Vanlige spolespenninger er 230 V AC og 24 V DC. Spolen trekker lite strøm, men styrer store strømmer i hovedkontaktene.' });
      spole.add(S.box(-0.235, -0.61, 0, 0.15, 0.28, 0.9, C.copper), S.box(0.235, -0.61, 0, 0.15, 0.28, 0.9, C.copper),
        S.box(0, -0.61, 0.375, 0.32, 0.28, 0.15, C.copper), S.box(0, -0.61, -0.375, 0.32, 0.28, 0.15, C.copper),
        S.box(-0.22, -0.61, 0.47, 0.07, 0.07, 0.04, C.brass), S.box(0.22, -0.61, 0.47, 0.07, 0.07, 0.04, C.brass));
      const mov = { off: [0, 0.14, 0] };
      const anker = M.part('anker', { name: 'Anker', label: [0.6, -0.3, 0.3], explode: [0, 1.0, 0], info: 'Den bevegelige delen av jernkjernen. Når spolen får strøm, trekkes ankeret ned mot kjernen og tar med seg kontaktbæreren.' });
      anker.add(S.box(0, -0.35, 0, 1.36, 0.2, 0.6, C.iron));
      const baerer = M.part('baerer', { name: 'Kontaktbærer', label: [0, 0.2, 0.1], explode: [0, 1.0, 0], info: 'Plastdelen som kobler ankeret til de bevegelige kontaktbroene. Alle kontaktene beveger seg samtidig.' });
      baerer.add(S.box(0, 0.155, 0, 0.24, 0.81, 0.2, C.plasticDark), S.box(0, 0.62, 0, 1.7, 0.12, 0.26, C.plasticDark));
      const broer = M.part('broer', { name: 'Kontaktbro', label: [0.4, 0.53, 0.3], explode: [0, 1.0, 0], info: 'Bevegelige broer med sølvbelagte kontakter. Hver bro bryter strømmen to steder (dobbeltbrudd). Da blir det to korte lysbuer i stedet for én lang, og de slukker lettere.' });
      const poles = [{ x: -0.74, nc: true, w: 0.08, top: '21', bot: '22' }, { x: -0.4, w: 0.12, top: 'L1', bot: 'T1' }, { x: 0, w: 0.12, top: 'L2', bot: 'T2' }, { x: 0.4, w: 0.12, top: 'L3', bot: 'T3' }, { x: 0.74, w: 0.08, top: '13', bot: '14' }];
      const fixed = M.part('fast', { name: 'Faste kontakter', label: [-0.4, 0.47, 0.22], info: 'De faste kontaktene er koblet til klemmene. Hovedkontaktene (L1–T1, L2–T2, L3–T3) og hjelpekontakten 13–14 er sluttekontakter (NO). Hjelpekontakten 21–22 er en brytekontakt (NC).' });
      const kl = M.part('klemmer', { name: 'Klemmer', label: [0.4, 1.07, -0.25], info: 'Tilførselen kobles til L1, L2 og L3 øverst, og motoren til T1, T2 og T3 nederst. 13–14 og 21–22 er hjelpekontakter til styrestrømmen.' });
      poles.forEach(p => {
        const x = p.x, w = p.w, yf = p.nc ? 0.73 : 0.47;
        broer.add(S.box(x, 0.53, 0, w, 0.06, 0.6, C.silver));
        fixed.add(S.box(x, yf, -0.22, w + 0.01, 0.06, 0.12, C.silver), S.box(x, yf, 0.22, w + 0.01, 0.06, 0.12, C.silver));
        const yb = p.nc ? 0.76 : 0.44;
        fixed.add(S.box(x, (yb + 1.0) / 2, -0.25, w * 0.8, 1.0 - yb, 0.05, C.copper), S.box(x, yf - 0.02, 0.37, w * 0.8, 0.04, 0.3, C.copper),
          S.box(x, (yf - 0.89) / 2 - 0.02, 0.52, w * 0.8, yf + 0.85, 0.05, C.copper));
        kl.add(S.box(x, 1.07, -0.25, w + 0.1, 0.14, 0.22, C.brass), S.cyl(0.045, 1.14, 1.18, { axis: 'y', seg: 10, at: [x, 0, -0.25], color: C.steel }),
          S.box(x, -0.9, 0.52, w + 0.1, 0.14, 0.22, C.brass), S.cyl(0.045, -0.83, -0.79, { axis: 'y', seg: 10, at: [x, 0, 0.52], color: C.steel }));
      });
      const springs = [-0.6, 0.6].map((x, i) => M.part('fjaer' + i, { name: 'Returfjær', label: i ? [0.66, -0.7, 0] : null, scale: { axis: 'y', c: -0.97, k: 1 },
        info: 'Fjærene skyver ankeret og kontaktene tilbake når spolen mister spenningen. Derfor faller kontaktoren ut ved strømbrudd, og motoren starter ikke av seg selv når strømmen kommer tilbake.' })
        .add(S.helix({ axis: 'y', R: 0.06, r: 0.013, turns: 6, w0: -0.97, w1: -0.31, at: [x, 0, 0], steps: 12, sides: 5, color: C.steel })));
      [anker, baerer, broer].forEach(p => { p.off = mov.off; });

      const st = { mode: 'selvhold', sw: false, start: false, stop: false, selfHold: true, gap: 0.14 };
      const stats = statBox([['coil', 'Spolen', true], ['main', 'Hovedkontaktene'], ['no', 'Hjelpekontakt 13–14'], ['nc', 'Hjelpekontakt 21–22']]);
      const ladderBox = el('div');
      const coilOn = () => st.mode === 'bryter' ? st.sw : (!st.stop && (st.start || (st.selfHold && st.gap < 0.01)));
      let sig = '';
      function refresh() {
        const on = coilOn(), closed = st.gap < 0.01, open = st.gap > 0.13;
        stats.set('coil', on ? 'har spenning' : 'uten spenning'); stats.set('main', closed ? 'lukket – motoren går' : 'åpne – motoren står');
        stats.set('no', closed ? 'lukket' : 'åpen'); stats.set('nc', open ? 'lukket' : 'åpen');
        const s = [st.mode, on, closed, open, st.start, st.stop, st.selfHold, st.sw].join();
        if (s !== sig) { sig = s; EV.clear(ladderBox); if (st.mode === 'selvhold') ladderBox.append(ladder(st, closed)); }
      }
      const swBtn = toggle('Spenning på A1–A2', false, v => { st.sw = v; });
      const startB = pushBtn('Start (S1)', '', v => { st.start = v; });
      const stopB = pushBtn('Stopp (S0)', 'ghost danger', v => { st.stop = v; });
      const selfT = toggle('Selvhold via 13–14', true, v => { st.selfHold = v; });
      const modeRow = el('div', { class: 'row' });
      function setMode(m) {
        st.mode = m; EV.clear(modeRow);
        if (m === 'bryter') modeRow.append(swBtn); else modeRow.append(startB, stopB, selfT);
      }
      setMode('selvhold');
      const controls = el('div', { class: 'controls' }, [
        EV.segmented([{ value: 'selvhold', label: 'Start/stopp med selvhold' }, { value: 'bryter', label: 'Bare en bryter' }], 'selvhold', setMode),
        modeRow, ladderBox, stats.el
      ]);
      function update(dt) {
        const target = coilOn() ? 0 : 0.14, before = st.gap;
        st.gap = approach(st.gap, target, 1.1, dt);
        mov.off[1] = st.gap;
        springs.forEach(p => { p.scale.k = (0.52 + st.gap) / 0.66; });
        spole.tint = coilOn() ? [HOT, 0.35] : null;
        broer.tint = st.gap < 0.01 ? [GLOW, 0.35] : null;
        refresh();
        return before !== st.gap || dt === 0;
      }
      function overlay(ctx, v, dpr) {
        poles.forEach(p => {
          label2d(ctx, v.project([p.x, 1.26, -0.25]), p.top, '#fff', dpr, 12);
          label2d(ctx, v.project([p.x, -0.66, 0.52]), p.bot, '#fff', dpr, 12);
        });
        if (v.explode < 0.1) { label2d(ctx, v.project([-0.22, -0.5, 0.5]), 'A1', '#ffd23f', dpr, 12); label2d(ctx, v.project([0.22, -0.5, 0.5]), 'A2', '#ffd23f', dpr, 12); }
      }
      refresh();
      return { model: M, controls, update, overlay };
    },
    text: [
      ['Slik virker den', `<p>Når spolen (A1–A2) får spenning, blir jernkjernen en elektromagnet. Den trekker ned ankeret, og ankeret tar med seg kontaktbroene. Hovedkontaktene lukkes, og motoren får strøm. Når spolen mister spenningen, skyver fjærene alt tilbake.</p>
        <p>Det smarte er at en <b>liten styrestrøm</b> (spolen trekker noen få watt) styrer en <b>stor hovedstrøm</b> i tre faser. Styrestrømmen kan komme fra trykknapper, en PLS eller en termostat.</p>`],
      ['Selvhold', `<p>En trykknapp gir bare kontakt så lenge du holder den inne. For at motoren skal fortsette å gå når du slipper Start, kobles hjelpekontakten 13–14 i parallell med startknappen. Når kontaktoren har trukket, holder den seg selv inne gjennom sin egen hjelpekontakt.</p>
        <p>Stoppknappen er en brytekontakt (NC) i serie. Trykker du Stopp, mister spolen spenningen, 13–14 åpner, og kontaktoren blir liggende ute selv når du slipper Stopp.</p>
        <p>Prøv: trykk Start, og slå så av «Selvhold via 13–14». Hva skjer neste gang du trykker Start?</p>`],
      ['Viktig å vite', `<ul><li><b>Nullspenningsutløsning:</b> faller spenningen bort, faller kontaktoren ut. Motoren starter ikke igjen av seg selv når spenningen kommer tilbake. Det er et viktig sikkerhetskrav for maskiner.</li>
        <li><b>Motorvern:</b> kontaktoren beskytter ikke motoren mot overlast. Det gjør et termisk motorvern, som har en hjelpekontakt (95–96) i serie med spolen.</li>
        <li><b>Hjelpekontakter:</b> 13–14 og 43–44 er sluttekontakter (NO), 21–22 og 31–32 er brytekontakter (NC). Det siste sifferet sier hvilken type det er.</li></ul>`]
    ],
    questions: [
      ['Hvorfor faller motoren ut og blir stående etter et kort strømbrudd?', 'Spolen mister spenningen, fjærene skyver kontaktene opp, og selvholdet (13–14) åpner. Da må noen trykke Start igjen. Det hindrer at maskinen starter av seg selv.'],
      ['Hva skjer hvis selvholdskontakten mangler?', 'Kontaktoren er bare inne så lenge du holder Start inne. Det kalles «rykkdrift» og brukes med vilje når en maskin skal kjøres litt om gangen.'],
      ['Hvorfor er stoppknappen en NC-kontakt?', 'Brytes ledningen til stoppknappen, mister spolen spenningen og motoren stopper. En feil gjør altså anlegget trygt (feilsikkert). Med en NO-stoppknapp ville et brudd gjort at du ikke fikk stoppet.']
    ],
    links: [['#/virker/spole', 'Spolen og elektromagneten'], ['#/virker/motor', 'Asynkronmotoren'], ['kap10', 'Kapittel 10: trefase']]
  });

  /** Stigediagram for selvholdskretsen. Spenningsførende ledere er røde. */
  function ladder(st, auxClosed) {
    const Y = EV.svg, live = '#e5372b', dead = 'var(--muted)';
    const s0ok = !st.stop, viaS1 = s0ok && st.start, viaK = s0ok && st.selfHold && auxClosed, coil = viaS1 || viaK;
    const line = (pts, on) => Y('polyline', { points: pts.map(p => p.join(',')).join(' '), fill: 'none', stroke: on ? live : dead, 'stroke-width': 3 });
    const t = (x, y, s, a) => Y('text', { x, y, text: s, 'text-anchor': a || 'middle', style: 'font-size:12px;fill:var(--ink-2)' });
    const contact = (x, y, closed, nc, on) => {
      const g = Y('g');
      g.append(line([[x, y], [x + 12, y]], on), line([[x + 28, y], [x + 40, y]], on && closed), Y('line', { x1: x + 12, y1: y - 9, x2: x + 12, y2: y + 9, stroke: 'var(--ink)', 'stroke-width': 2 }),
        Y('line', { x1: x + 28, y1: y - 9, x2: x + 28, y2: y + 9, stroke: 'var(--ink)', 'stroke-width': 2 }));
      if (nc) g.append(Y('line', { x1: x + 8, y1: y + 10, x2: x + 32, y2: y - 10, stroke: 'var(--ink)', 'stroke-width': 1.5 }));
      if (closed) g.append(line([[x + 12, y], [x + 28, y]], on));
      return g;
    };
    const s = Y('svg', { viewBox: '0 0 420 150', class: 'ladder', role: 'img', 'aria-label': 'Stigediagram for start, stopp og selvhold' });
    s.append(line([[20, 15], [20, 135]], true), line([[400, 15], [400, 135]], false), t(20, 12, 'L'), t(400, 12, 'N'),
      line([[20, 50], [70, 50]], true), contact(70, 50, s0ok, true, true), t(90, 32, 'S0 Stopp'),
      line([[110, 50], [150, 50]], s0ok), line([[130, 50], [130, 110], [150, 110]], s0ok),
      contact(150, 50, st.start, false, s0ok), t(170, 32, 'S1 Start'),
      contact(150, 110, st.selfHold && auxClosed, false, s0ok), t(170, 135, st.selfHold ? 'K1 13–14' : 'K1 13–14 (frakoblet)'),
      line([[190, 50], [300, 50]], coil), line([[190, 110], [230, 110], [230, 50]], viaK),
      Y('rect', { x: 300, y: 38, width: 40, height: 24, fill: coil ? 'color-mix(in oklab, #e5372b 30%, var(--surface))' : 'var(--surface)', stroke: 'var(--ink)', 'stroke-width': 2 }),
      t(320, 32, 'K1 spole'), line([[340, 50], [400, 50]], false));
    return s;
  }

  /* =====================================================================
     4. Automatsikringen
     ===================================================================== */
  def({
    id: 'automat', title: 'Automatsikringen', short: 'Automatsikring (kurssikring)',
    lead: 'To vakter i én boks: en bimetall som reagerer sakte på overlast, og en magnet som slår ut på millisekunder ved kortslutning.',
    view: { yaw: 0.5, pitch: 0.15, dist: 4.4, explodeTarget: [0, 0, 0.6] },
    create() {
      const M = new Model();
      const front = housingHalves(M, 1.0, 2.3, 1.3, 'Huset er av varmebestandig, isolerende plast. Forsiden er gjennomsiktig her, så du ser mekanismen.');
      M.part('klemmer', { name: 'Tilkoblingsklemmer', label: [0.21, 0.95, 0], info: 'Tilførselen kobles øverst og kursen nederst. Skruene skal trekkes til med riktig moment. En løs klemme blir varm.' })
        .add(S.box(0, 0.95, 0, 0.42, 0.24, 0.22, C.brass), S.box(0, -0.95, 0, 0.42, 0.24, 0.22, C.brass));
      const leder = M.part('leder', { name: 'Strømbane', info: 'Kobberbanen strømmen går gjennom: klemme, magnetspole, faste kontakt, bevegelig kontakt, fleksibel leder, bimetall og ut på nedre klemme.' });
      leder.add(S.box(0, 0.76, 0, 0.06, 0.2, 0.1, C.copper), S.box(0, 0.255, 0, 0.06, 0.09, 0.1, C.copper), S.box(0.1, 0.21, 0, 0.26, 0.05, 0.1, C.copper),
        S.sweep([[-0.2, 0.05, 0.07], [-0.3, 0.0, 0.07], [-0.33, -0.12, 0.07]], 0.016, { color: C.copper, ref: [0, 0, 1] }),
        S.box(-0.32, -0.81, 0, 0.06, 0.12, 0.1, C.copper), S.box(-0.16, -0.85, 0, 0.38, 0.05, 0.1, C.copper));
      const magnet = M.part('magnet', { name: 'Magnetutløser', label: [0.1, 0.5, 0.05], info: 'En spole som hele strømmen går gjennom. Ved kortslutning blir magnetfeltet så sterkt at slagstiften skytes ned og slår kontakten opp på noen få millisekunder.' });
      magnet.add(S.helix({ axis: 'y', R: 0.1, r: 0.02, turns: 6, w0: 0.3, w1: 0.66, steps: 12, sides: 5, color: C.copper }));
      const stift = M.part('stift', { name: 'Slagstift', label: [0, 0.72, 0], info: 'Jernstiften inne i magnetspolen. Den trekkes ned av magnetfeltet og slår løs låsen og kontakten.' });
      stift.add(S.cyl(0.035, 0.28, 0.75, { axis: 'y', seg: 10, color: C.steel }));
      M.part('fast', { name: 'Fast kontakt', label: [0.25, 0.16, 0.07], info: 'Den faste kontakten er belagt med sølv, som tåler lysbuen og gir liten overgangsmotstand.' })
        .add(S.box(0.2, 0.16, 0, 0.12, 0.05, 0.14, C.silver));
      const arm = M.part('arm', { name: 'Bevegelig kontakt', label: [0.05, 0.08, 0.05], rot: { axis: 'z', a: 0, c: [-0.2, 0.08, 0] }, info: 'Kontaktarmen dreier rundt et lager. En fjær prøver hele tiden å slå den opp, men låsen holder den lukket til en av utløserne slår låsen løs.' });
      arm.add(S.box(0, 0.08, 0, 0.44, 0.05, 0.1, C.copper2), S.box(0.2, 0.12, 0, 0.1, 0.03, 0.14, C.silver));
      const kammer = M.part('kammer', { name: 'Slukkekammer', label: [0.45, 0.0, 0.1], info: 'Lysbuen som oppstår når kontakten åpner, blåses inn mellom stålplatene. Der deles den i mange små buer, kjøles ned og slukner. Uten slukkekammer kunne lysbuen brent videre.' });
      for (let k = 0; k < 9; k++) kammer.add(S.box(0.36, -0.2 + k * 0.05, 0, 0.18, 0.02, 0.2, '#8d949c'));
      const bim = M.part('bimetall', { name: 'Bimetall', label: [-0.32, -0.3, 0.06], rot: { axis: 'z', a: 0, c: [-0.32, -0.75, 0] },
        info: 'To metaller med ulik varmeutvidelse valset sammen. Strømmen varmer dem opp, og den ene utvider seg mer enn den andre, så stripa bøyer seg. Ved langvarig overlast bøyer den seg nok til å slå løs låsen.' });
      bim.add(S.box(-0.335, -0.45, 0, 0.03, 0.6, 0.12, C.brass), S.box(-0.305, -0.45, 0, 0.03, 0.6, 0.12, C.steel));
      M.part('las', { name: 'Utløsermekanisme', label: [-0.1, -0.1, 0.05], info: 'Låsen holder kontakten lukket. Både bimetallen og slagstiften kan slå den løs, og da slår fjæren kontakten opp. Du kan ikke holde sikringen inne med hånda: den løser ut uansett (frikoblingsmekanisme).' })
        .add(S.box(-0.08, -0.1, 0, 0.36, 0.06, 0.1, C.plasticDark));
      const vippe = M.part('vippe', { name: 'Betjeningshendel', label: [0, 0.6, 0.7], rot: { axis: 'x', a: -0.45, c: [0, 0.55, 0.4] }, explode: [0, 0, 1.3], info: 'Opp er på (I), ned er av (O). Når sikringen løser ut, går hendelen ned av seg selv.' });
      vippe.add(S.box(0, 0.55, 0.55, 0.16, 0.12, 0.3, C.plasticDark));

      const st = { In: 16, thr: 4, mult: 1, theta: 0, on: true, trip: null, speed: 10, armA: 0, stift: 0, arc: 0, t: 0, msg: '' };
      const THR = 1.69, TAU = 120;
      const stats = statBox([['I', 'Strøm', true], ['heat', 'Bimetallen'], ['state', 'Status'], ['eta', 'Løser ut om']]);
      const msg = el('p', { class: 'small', 'aria-live': 'polite' });
      function trip(kind) {
        st.on = false; st.trip = kind; st.arc = 0.5;
        if (kind === 'magnetisk') st.stift = 1;
        st.msg = kind === 'magnetisk' ? `Magnetisk utløsning: ${num(st.mult, 3)} × I<sub>n</sub> er over grensen på ${num(st.thr, 3)} × I<sub>n</sub>. Den løste ut på under 10 ms.` : `Termisk utløsning: bimetallen ble varm nok etter ${fmtT(st.t)}.`;
      }
      const fmtT = s => s < 60 ? num(s, 2) + ' s' : Math.floor(s / 60) + ' min ' + Math.round(s % 60) + ' s';
      function refresh() {
        const I = st.on ? st.mult * st.In : 0;
        stats.set('I', num(I, 3) + ' A');
        stats.set('heat', Math.round(100 * Math.min(1, st.theta / THR)) + ' % av utløsning');
        stats.set('state', st.on ? 'på' : st.trip ? 'løst ut (' + st.trip + ')' : 'av');
        const m2 = st.mult * st.mult;
        stats.set('eta', !st.on ? '–' : st.mult >= st.thr ? 'straks' : m2 > THR ? fmtT(Math.max(0, TAU * Math.log((m2 - st.theta) / (m2 - THR)))) : 'aldri');
        msg.innerHTML = st.msg;
      }
      const onBtn = el('button', { type: 'button', class: 'btn', onclick: () => {
        if (st.on) { st.on = false; st.trip = null; st.msg = 'Slått av for hånd.'; return; }
        if (st.theta > THR * 0.9) { st.msg = 'Bimetallen er fortsatt varm. Den må kjøle seg ned før sikringen kan slås på igjen.'; return; }
        st.on = true; st.trip = null; st.t = 0; st.msg = '';
      } }, 'Slå av / på');
      const controls = el('div', { class: 'controls' }, [
        el('div', {}, [el('div', { class: 'small muted', text: 'Belastning (16 A sikring)' }), EV.segmented([0.5, 1, 1.3, 2, 3, 8, 50].map(x => ({ value: x, label: x === 50 ? 'Kortslutning' : num(x, 2) + ' × In' })), 1, v => { st.mult = v; st.t = 0; })]),
        el('div', {}, [el('div', { class: 'small muted', text: 'Utløserkarakteristikk' }), EV.segmented([{ value: 4, label: 'B' }, { value: 7.5, label: 'C' }, { value: 15, label: 'D' }], 4, v => { st.thr = v; })]),
        el('div', {}, [el('div', { class: 'small muted', text: 'Tempo' }), EV.segmented([{ value: 1, label: 'Sanntid' }, { value: 10, label: '10 ×' }, { value: 60, label: '60 ×' }], 10, v => { st.speed = v; })]),
        el('div', { class: 'row' }, [onBtn, toggle('Gjennomsiktig forside', true, v => { front.alpha = v ? 0.16 : null; })]),
        stats.el, msg
      ]);
      function update(dt) {
        const sdt = dt * st.speed, I2 = st.on ? st.mult * st.mult : 0;
        st.theta += (I2 - st.theta) * (1 - Math.exp(-sdt / TAU));
        if (st.on) { st.t += sdt; if (st.mult >= st.thr) trip('magnetisk'); else if (st.theta >= THR) trip('termisk'); }
        st.armA = approach(st.armA, st.on ? 0 : -0.35, 6, dt);
        st.stift = Math.max(0, st.stift - dt * 3); st.arc = Math.max(0, st.arc - dt);
        arm.rot.a = st.armA; vippe.rot.a = approach(vippe.rot.a, st.on ? -0.45 : 0.45, 8, dt);
        stift.off = [0, -0.17 * Math.min(1, st.stift * 2), 0];
        bim.rot.a = -0.12 * Math.min(1.15, st.theta / THR);
        bim.tint = [HOT, Math.min(0.8, st.theta / THR * 0.7)];
        kammer.tint = st.arc > 0 ? [ARC, st.arc * 1.4] : null;
        magnet.tint = st.on && st.mult > 2 ? [HOT, Math.min(0.6, st.mult / 20)] : null;
        refresh();
        return true;
      }
      function overlay(ctx, v, dpr) {
        if (st.arc > 0) {
          ctx.strokeStyle = 'rgba(255,170,60,' + Math.min(1, st.arc * 2) + ')'; ctx.lineWidth = 3 * dpr; ctx.beginPath();
          const pts = [[0.2, 0.14], [0.26, 0.1], [0.3, 0.14], [0.34, 0.06], [0.4, 0.1], [0.44, 0.02]];
          pts.forEach((p, i) => { const s = v.project([p[0], p[1] + (Math.random() - 0.5) * 0.03, 0.05]); if (i) ctx.lineTo(s[0], s[1]); else ctx.moveTo(s[0], s[1]); });
          ctx.stroke();
        }
        if (v.explode < 0.1) {
          label2d(ctx, v.project([0, 0.95, 0.45]), 'Inn', '#fff', dpr, 12); label2d(ctx, v.project([0, -0.95, 0.45]), 'Ut', '#fff', dpr, 12);
          label2d(ctx, v.project([0, 0.85, 0.45]), st.on ? 'I' : 'O', st.on ? '#4cc27d' : '#ff6b60', dpr, 16);
        }
      }
      refresh();
      return { model: M, controls, update, overlay };
    },
    text: [
      ['To utløsere', `<p><b>Termisk utløser (bimetallen)</b> beskytter mot <b>overlast</b>: for mange apparater på samme kurs. Strømmen varmer bimetallen, og jo større overlasten er, jo raskere bøyer den seg. Ved 1,13 · I<sub>n</sub> skal sikringen ikke løse ut innen én time, og ved 1,45 · I<sub>n</sub> skal den løse ut innen én time.</p>
        <p><b>Magnetisk utløser (spolen)</b> beskytter mot <b>kortslutning</b>. Strømmen er da så stor at magnetfeltet straks drar ned slagstiften. Den løser ut på under 10 ms, før lederne rekker å bli varme.</p>`],
      ['B, C og D', `<p>Bokstaven sier hvor stor strøm som skal til før magnetutløseren slår til:</p>
        <ul><li><b>B:</b> 3–5 × I<sub>n</sub>. Vanlig i boliger.</li><li><b>C:</b> 5–10 × I<sub>n</sub>. For motorer og apparater med stor startstrøm.</li><li><b>D:</b> 10–20 × I<sub>n</sub>. For transformatorer og store motorer.</li></ul>
        <p>Modellen bruker én verdi midt i området (4, 7,5 og 15 × I<sub>n</sub>). Med C eller D må kortslutningsstrømmen være større for at sikringen skal løse ut raskt nok. Det henger sammen med sløyfeimpedansen du måler i kapittel 12.</p>`],
      ['Hva sikringen beskytter', `<p>Automatsikringen beskytter <b>kabelen</b> mot å bli for varm, ikke personer. Mot elektrisk støt trengs jordfeilbryter, i tillegg til at sikringen må løse ut raskt nok ved jordfeil.</p>`]
    ],
    questions: [
      ['Hvorfor løser en B16 ikke ut med en gang når du kobler til 20 A?', '20 A er 1,25 · I<sub>n</sub>. Det er overlast, men under grensen for magnetutløseren. Bimetallen bruker lang tid på å bli varm nok, kanskje mange minutter.'],
      ['En motor på en B-sikring løser ut hver gang den starter. Hvorfor kan C hjelpe?', 'Startstrømmen er ofte 6–8 · I<sub>n</sub> for motoren. Det kan være over grensen til B (3–5 · I<sub>n</sub>). En C-sikring tåler 5–10 · I<sub>n</sub> før den løser ut magnetisk. Husk å sjekke at kortslutningsstrømmen fortsatt er stor nok.'],
      ['Hvorfor kan du ikke slå på sikringen igjen rett etter en termisk utløsning?', 'Bimetallen er fortsatt bøyd fordi den er varm. Den må kjøle seg ned før låsen kan holde kontakten inne.']
    ],
    links: [['kap4', 'Kapittel 4: effekt og varme i ledere'], ['kap12', 'Kapittel 12: kortslutningsstrøm og sløyfeimpedans'], ['#/virker/jordfeil', 'Jordfeilbryteren']]
  });

  /* =====================================================================
     5. Transformatoren
     ===================================================================== */
  def({
    id: 'trafo', title: 'Transformatoren', short: 'Enfase transformator',
    lead: 'To spoler på samme jernkjerne. Vekselspenning på den ene gir vekselspenning på den andre, større eller mindre etter forholdet mellom vindingene.',
    view: { yaw: 0.45, pitch: 0.25, dist: 6.0 },
    create() {
      const M = new Model();
      const core = M.part('kjerne', { name: 'Jernkjerne', label: [-0.85, -0.8, 0], info: 'Kjernen er bygd av tynne, isolerte transformatorblikk for å hindre virvelstrømmer. Den leder fluksen fra primærspolen gjennom sekundærspolen.' });
      const aak = M.part('aak', { name: 'Åk', label: [0.3, 0.95, 0], explode: [0, 1.1, 0], info: 'Det øverste stykket av kjernen (åket). Blikkene legges omlagt, så skjøtene ikke kommer over hverandre og luftgapet blir minst mulig.' });
      for (let i = 0; i < 6; i++) {
        const z0 = -0.3 + i * 0.1, cz = z0 + 0.05, col = i % 2 ? C.iron2 : C.iron;
        core.add(S.box(-0.7, -0.15, cz, 0.3, 1.6, 0.1, col), S.box(0.7, -0.15, cz, 0.3, 1.6, 0.1, col), S.box(0, -0.8, cz, 1.1, 0.3, 0.1, col));
        aak.add(S.box(0, 0.8, cz, 1.7, 0.3, 0.1, col));
      }
      const coil = (id, name, x, r1, n, colA, colB, info, lab, ex) => {
        const p = M.part(id, { name, label: lab, explode: ex, info });
        for (let i = 0; i < n; i++) p.add(S.tube(0.24, r1, -0.55 + 1.1 * i / n, -0.55 + 1.1 * (i + 1) / n, { axis: 'y', seg: 24, at: [x, 0, 0], color: i % 2 ? colB : colA }));
        return p;
      };
      const prim = coil('prim', 'Primærvikling', -0.7, 0.38, 12, C.copper, C.copper2, 'Spolen som får spenningen inn. Vekselstrømmen i den lager en vekselfluks i kjernen.', [-1.08, 0.2, 0], [-1.0, 0, 0]);
      const sek = coil('sek', 'Sekundærvikling', 0.7, 0.33, 6, '#b5523a', '#96402c', 'Spolen der spenningen tas ut. Vekselfluksen fra kjernen induserer en spenning i hver vinding.', [1.03, 0.2, 0], [1.0, 0, 0]);
      const st = { N1: 460, N2: 24, R: 4, ac: true, t: 0, play: true };
      const stats = statBox([['U2', 'Sekundærspenning U<sub>2</sub>', true], ['I2', 'Sekundærstrøm I<sub>2</sub>'], ['I1', 'Primærstrøm I<sub>1</sub>'], ['P', 'Effekt']]);
      const warn = el('div');
      function calc() {
        EV.clear(warn);
        if (!st.ac) {
          ['U2', 'I2', 'P'].forEach(k => stats.set(k, k === 'U2' ? '0 V' : '0'));
          stats.set('I1', 'stor!');
          warn.append(EV.callout('trap', 'Likespenning virker ikke', 'Med likespenning blir fluksen konstant, og en konstant fluks induserer ingen spenning. Primærstrømmen begrenses bare av kobberresistansen og blir svært stor. Sikringen løser ut, eller viklingen brenner.'));
          return;
        }
        const U2 = 230 * st.N2 / st.N1, I2 = U2 / st.R, I1 = I2 * st.N2 / st.N1;
        stats.set('U2', num(U2, 3) + ' V'); stats.set('I2', num(I2, 3) + ' A'); stats.set('I1', num(I1, 3) + ' A'); stats.set('P', num(U2 * I2, 3) + ' W');
      }
      const controls = el('div', { class: 'controls' }, [
        el('p', { class: 'small', html: 'Primærspenning U<sub>1</sub> = 230 V, 50 Hz. Ideell transformator (uten tap).' }),
        EV.slider({ label: 'Vindinger primær N<sub>1</sub>', min: 50, max: 1000, step: 10, value: 460, fmt: v => String(v), oninput: v => { st.N1 = v; calc(); } }).el,
        EV.slider({ label: 'Vindinger sekundær N<sub>2</sub>', min: 10, max: 1000, step: 2, value: 24, fmt: v => String(v), oninput: v => { st.N2 = v; calc(); } }).el,
        EV.slider({ label: 'Last R', min: 1, max: 200, value: 4, unit: 'Ω', log: true, oninput: v => { st.R = v; calc(); } }).el,
        EV.segmented([{ value: true, label: 'Vekselspenning' }, { value: false, label: 'Likespenning' }], true, v => { st.ac = v === true || v === 'true'; calc(); }),
        stats.el, warn
      ]);
      calc();
      function update(dt) { st.t += dt; const k = st.ac ? Math.sin(2 * PI * 0.5 * st.t) : 1; prim.tint = [HOT, 0.25 * Math.abs(k)]; sek.tint = st.ac ? [HOT, 0.25 * Math.abs(k)] : null; return true; }
      function overlay(ctx, v, dpr) {
        const phi = st.ac ? Math.sin(2 * PI * 0.5 * st.t) : 1, path = [[-0.7, -0.8], [-0.7, 0.8], [0.7, 0.8], [0.7, -0.8]];
        const perim = [], segs = 4;
        for (let i = 0; i < segs; i++) { const a = path[i], b = path[(i + 1) % segs]; for (let k = 0; k < 4; k++) perim.push([a[0] + (b[0] - a[0]) * (k + 0.5) / 4, a[1] + (b[1] - a[1]) * (k + 0.5) / 4, b[0] - a[0], b[1] - a[1]]); }
        ctx.globalAlpha = 0.25 + 0.75 * Math.abs(phi);
        perim.forEach(([x, y, dx, dy]) => {
          const l = Math.hypot(dx, dy), ux = dx / l * 0.1 * Math.sign(phi || 1), uy = dy / l * 0.1 * Math.sign(phi || 1);
          if (Math.abs(x) < 0.69 && Math.abs(y) < 0.79) return;
          arrow2d(ctx, v.project([x - ux, y - uy, 0.33]), v.project([x + ux, y + uy, 0.33]), '#ffd23f', 3 * dpr, 10 * dpr);
        });
        ctx.globalAlpha = 1;
        label2d(ctx, v.project([0, -0.8, 0.36]), 'Φ', '#ffd23f', dpr, 16);
        if (v.explode < 0.3) {
          label2d(ctx, v.project([-1.25, -0.75, 0]), 'U₁ = 230 V', '#fff', dpr, 13);
          label2d(ctx, v.project([1.2, -0.75, 0]), 'U₂ = ' + (st.ac ? num(230 * st.N2 / st.N1, 3) : '0') + ' V', '#fff', dpr, 13);
        }
      }
      return { model: M, controls, update, overlay };
    },
    text: [
      ['Omsetningsforholdet', `<p>Vekselstrømmen i primærspolen lager en vekselfluks i kjernen. Fluksen går også gjennom sekundærspolen og induserer en spenning i hver vinding. Hver vinding får like stor spenning på begge sider, så spenningen følger antall vindinger:</p>
        <div class="formula-big"><div class="f">U<sub>1</sub> / U<sub>2</sub> = N<sub>1</sub> / N<sub>2</sub> = I<sub>2</sub> / I<sub>1</sub></div><div class="cap">Effekten inn er (nesten) lik effekten ut. Lavere spenning gir derfor større strøm.</div></div>`],
      ['Hvorfor bare vekselspenning?', `<p>Det er <b>endringen</b> i fluks som induserer spenning (induksjonsloven). Likestrøm gir en konstant fluks, og da blir det ingen spenning på sekundærsiden. Prøv å velge likespenning i modellen.</p>`],
      ['Tap og oppbygging', `<ul><li><b>Kobbertap</b> (I² · R i viklingene) øker med lasten.</li><li><b>Jerntap</b> (virvelstrømmer og hysterese i kjernen) er nesten konstant så lenge spenningen er der. Derfor er kjernen laget av tynne, isolerte blikk.</li>
        <li>Store transformatorer har virkningsgrad over 98 %. Små tavletransformatorer har lavere.</li><li>Sikkerhetstransformatorer har forsterket isolasjon mellom viklingene, så sekundærsiden ikke kan få nettspenning ved en feil.</li></ul>`]
    ],
    questions: [
      ['En transformator har N<sub>1</sub> = 460 og N<sub>2</sub> = 24. Hva er U<sub>2</sub> når U<sub>1</sub> = 230 V?', 'U<sub>2</sub> = 230 · 24 / 460 = 12 V.'],
      ['Sekundærstrømmen er 10 A. Hvor stor er primærstrømmen i en ideell transformator med forholdet 230/12 V?', 'I<sub>1</sub> = I<sub>2</sub> · U<sub>2</sub> / U<sub>1</sub> = 10 · 12 / 230 ≈ 0,52 A.'],
      ['Hvorfor er sekundærviklingen på en nedtransformator laget av tykkere tråd?', 'Den har lavere spenning og derfor større strøm. Tykkere tråd gir lavere resistans og mindre varmetap.']
    ],
    links: [['kap5', 'Kapittel 5: induksjon'], ['kap8', 'Kapittel 8: effekt og virkningsgrad'], ['#/virker/spole', 'Spolen og elektromagneten']]
  });

  /* =====================================================================
     6. Jordfeilbryteren
     ===================================================================== */
  def({
    id: 'jordfeil', title: 'Jordfeilbryteren', short: 'Jordfeilbryter 30 mA',
    lead: 'Den sammenligner strømmen som går ut i fasen med strømmen som kommer tilbake i nøytrallederen. Mangler det noen milliampere, har strømmen tatt en annen vei – kanskje gjennom en person.',
    view: { yaw: 0.45, pitch: 0.15, dist: 4.6, explodeTarget: [0, 0, 0.6] },
    create() {
      const M = new Model();
      const front = housingHalves(M, 1.4, 2.3, 1.3, 'Huset er av isolerende plast, to moduler bredt. Forsiden er gjennomsiktig her.');
      M.part('klemmer', { name: 'Tilkoblingsklemmer', label: [-0.35, 0.95, 0.1], info: 'Tilførselen (L og N) kobles øverst og kursene nederst. Både L og N går gjennom jordfeilbryteren. PE skal aldri gå gjennom.' })
        .add(S.box(-0.28, 0.97, 0, 0.3, 0.2, 0.22, C.brass), S.box(0.28, 0.97, 0, 0.3, 0.2, 0.22, C.brass), S.box(-0.28, -0.97, 0, 0.3, 0.2, 0.22, C.brass), S.box(0.28, -0.97, 0, 0.3, 0.2, 0.22, C.brass));
      const lederL = M.part('L', { name: 'Faseleder (L)', label: [-0.1, -0.5, 0.04], info: 'Strømmen går ut til kursen gjennom denne lederen.' });
      const lederN = M.part('N', { name: 'Nøytralleder (N)', label: [0.1, -0.5, 0.04], info: 'Strømmen kommer tilbake fra kursen gjennom denne lederen.' });
      [[lederL, -0.1, -0.28, C.brown], [lederN, 0.1, 0.28, C.blue]].forEach(([p, x, xt, col]) => {
        p.add(S.cyl(0.035, -0.85, 0.6, { axis: 'y', seg: 10, at: [x, 0, 0], color: col }), S.box((x + xt) / 2, -0.88, 0, Math.abs(xt - x) + 0.07, 0.06, 0.07, col),
          S.cyl(0.035, 0.8, 0.9, { axis: 'y', seg: 10, at: [x, 0, 0], color: col }), S.box((x + xt) / 2, 0.88, 0, Math.abs(xt - x) + 0.07, 0.06, 0.07, col),
          S.box(x, 0.6, 0, 0.1, 0.03, 0.12, C.silver), S.box(x, 0.8, 0, 0.1, 0.03, 0.12, C.silver));
      });
      const bro = M.part('bro', { name: 'Hovedkontakter', label: [0.12, 0.7, 0.07], info: 'To kontakter, én i L og én i N. Når jordfeilbryteren løser ut, brytes begge (topolet), så kursen blir helt spenningsløs.' });
      bro.add(S.box(-0.1, 0.7, 0, 0.08, 0.2, 0.08, C.silver), S.box(0.1, 0.7, 0, 0.08, 0.2, 0.08, C.silver));
      const toroid = M.part('toroid', { name: 'Summenstrømtransformator', label: [-0.3, 0.1, 0.05], info: 'En ringkjerne som både L og N går gjennom. Når strømmene er like store og motsatt rettet, opphever magnetfeltene hverandre og fluksen i ringen er null. Mangler det strøm i retur, blir det en fluks.' });
      toroid.add(S.torus(0.3, 0.07, { axis: 'y', at: [0, 0.1, 0], seg: 36, sides: 10, color: '#4b5058' }));
      const maal = M.part('maal', { name: 'Målevikling', label: [0.3, 0.22, 0.1], info: 'En liten spole viklet på ringkjernen. Når det er fluks i ringen (jordfeil), induseres det en spenning her som driver utløserreleet.' });
      maal.add(S.helix({ axis: 'z', R: 0.1, r: 0.015, turns: 5, w0: -0.1, w1: 0.1, at: [0.3, 0.1, 0], steps: 12, sides: 5, color: C.copper }),
        S.sweep([[0.38, 0.05, 0.05], [0.42, -0.1, 0.05], [0.42, -0.3, 0.05]], 0.012, { color: C.copper, ref: [0, 0, 1] }));
      const rele = M.part('rele', { name: 'Utløserrelé', label: [0.45, -0.5, 0.1], info: 'Et følsomt relé som slår løs låsen når det får spenning fra måleviklingen. Hele utløsningen tar typisk 20–40 ms.' });
      rele.add(S.box(0.42, -0.5, 0, 0.24, 0.3, 0.2, C.plasticDark), S.cyl(0.07, -0.42, -0.25, { axis: 'y', seg: 14, at: [0.42, 0, 0], color: C.copper }));
      M.part('las', { name: 'Utløsermekanisme', label: [0.5, 0.3, 0], info: 'Stanga fra releet slår løs låsen, og fjæren åpner hovedkontaktene.' }).add(S.box(0.5, 0.2, 0, 0.04, 0.85, 0.04, C.plasticDark));
      M.part('testR', { name: 'Testmotstand', label: [-0.42, 0.3, 0.05], info: 'Testknappen sender en liten strøm fra L etter ringkjernen og tilbake til N før ringkjernen, gjennom denne motstanden. Da blir strømmene ulike, akkurat som ved en jordfeil.' })
        .add(S.box(-0.42, 0.3, 0, 0.1, 0.26, 0.1, '#d9c7a0'), S.sweep([[-0.1, -0.35, 0.05], [-0.42, -0.2, 0.05], [-0.42, 0.17, 0.05]], 0.012, { color: C.copper, ref: [0, 0, 1] }),
          S.sweep([[-0.42, 0.43, 0.05], [-0.2, 0.5, 0.05], [0.1, 0.48, 0.05]], 0.012, { color: C.copper, ref: [0, 0, 1] }));
      const test = M.part('test', { name: 'Testknapp (T)', label: [-0.45, 0.62, 0.48], explode: [0, 0, 1.3], info: 'Trykk på testknappen et par ganger i året. Løser den ikke ut, er jordfeilbryteren defekt. Testen sjekker mekanikken, ikke utløsestrøm og -tid. Det må måles med instrument.' });
      test.add(S.cyl(0.07, 0.4, 0.5, { axis: 'z', seg: 16, at: [-0.45, 0.62, 0], color: C.yellow }));
      const vippe = M.part('vippe', { name: 'Betjeningshendel', label: [0.25, -0.35, 0.7], rot: { axis: 'x', a: -0.45, c: [0, -0.35, 0.4] }, explode: [0, 0, 1.3], info: 'Opp er på, ned er av. Etter utløsning: finn feilen før du slår på igjen.' });
      vippe.add(S.box(0, -0.35, 0.55, 0.3, 0.12, 0.3, C.plasticDark));

      const SC = {
        ingen: { leak: 0, ln: 0, text: 'Ingen feil. Strømmen ut i L er like stor som strømmen tilbake i N.' },
        iso: { leak: 0.008, ln: 0, text: 'En svak isolasjonsfeil lekker 8 mA til jord. Det er under utløsegrensen. Mange slike små lekkasjer på samme jordfeilbryter kan til sammen gi utløsning.' },
        jord: { leak: 0.2, ln: 0, text: 'Jordfeil i en vaskemaskin: 200 mA går gjennom PE til jord. Den kommer aldri tilbake i N.' },
        person: { leak: 0.09, ln: 0, text: 'En person berører en spenningsførende del og står på et ledende gulv. Omtrent 90 mA går gjennom kroppen til jord. Jordfeilbryteren løser ut før strømmen blir farlig lenge.' },
        ln: { leak: 0, ln: 0.11, text: 'En person tar i både L og N, men står isolert fra jord. Strømmen gjennom kroppen går ut i L og tilbake i N. Jordfeilbryteren merker ingen forskjell og løser IKKE ut!' }
      };
      const st = { I: 6, sc: 'ingen', test: false, on: true, t: 0, msg: '', tripLeak: 0 };
      const LIM = 0.022;
      const stats = statBox([['IL', 'Strøm ut i L', true], ['IN', 'Strøm tilbake i N'], ['dI', 'Forskjell I<sub>Δ</sub>'], ['state', 'Status']]);
      const note = el('div');
      const leakNow = () => SC[st.sc].leak + (st.test ? 0.04 : 0);
      function refresh() {
        const leak = st.on ? leakNow() : 0, ln = st.on ? SC[st.sc].ln : 0, I = st.on ? st.I : 0;
        stats.set('IL', num(I + leak + ln, 5) + ' A'); stats.set('IN', num(I + ln, 5) + ' A');
        stats.set('dI', num(leak * 1000, 3) + ' mA'); stats.set('state', st.on ? 'på' : 'løst ut');
      }
      function showNote() {
        EV.clear(note);
        const s = SC[st.sc];
        note.append(EV.callout(st.sc === 'ln' ? 'trap' : st.sc === 'ingen' ? 'note' : 'safety', null, s.text + (st.msg ? '<br><b>' + st.msg + '</b>' : '')));
      }
      const controls = el('div', { class: 'controls' }, [
        EV.slider({ label: 'Last på kursen', min: 0, max: 16, step: 0.5, value: 6, unit: 'A', oninput: v => { st.I = v; } }).el,
        el('div', {}, [el('div', { class: 'small muted', text: 'Hva skjer på kursen?' }), EV.segmented([
          { value: 'ingen', label: 'Ingen feil' }, { value: 'iso', label: 'Liten lekkasje' }, { value: 'jord', label: 'Jordfeil' }, { value: 'person', label: 'Person mot jord' }, { value: 'ln', label: 'Person mellom L og N' }
        ], 'ingen', v => { st.sc = v; st.msg = ''; showNote(); })]),
        el('div', { class: 'row' }, [pushBtn('Trykk på testknappen', 'ghost', v => { st.test = v; }),
          el('button', { type: 'button', class: 'btn', onclick: () => {
            if (st.on) { st.on = false; st.msg = 'Slått av for hånd.'; } else if (leakNow() >= LIM) st.msg = 'Feilen er der fortsatt. Den løser ut igjen med en gang.'; else { st.on = true; st.msg = ''; }
            showNote();
          } }, 'Slå av / på'),
          toggle('Gjennomsiktig forside', true, v => { front.alpha = v ? 0.16 : null; })]),
        stats.el, note
      ]);
      showNote(); refresh();
      function update(dt) {
        st.t += dt;
        if (st.on && leakNow() >= LIM) { st.on = false; st.tripLeak = leakNow(); st.msg = `Løste ut: forskjellen var ${num(leakNow() * 1000, 3)} mA. Den løser ut på 20–40 ms.`; showNote(); }
        const leak = st.on ? leakNow() : 0, pulse = Math.abs(Math.sin(2 * PI * 0.8 * st.t));
        toroid.tint = leak > 0 ? [rgb('#ff6b60'), Math.min(0.7, leak / LIM * 0.6) * pulse] : null;
        maal.tint = leak > 0 ? [GLOW, Math.min(0.8, leak / LIM) * pulse] : null;
        bro.off = [0, 0, st.on ? 0 : 0.14];
        vippe.rot.a = approach(vippe.rot.a, st.on ? -0.45 : 0.45, 8, dt);
        refresh();
        return true;
      }
      function overlay(ctx, v, dpr) {
        if (!st.on || v.explode > 0.3) return;
        const leak = leakNow(), ln = SC[st.sc].ln, dir = Math.sin(2 * PI * 0.5 * st.t) >= 0 ? 1 : -1;
        const IL = st.I + leak + ln, IN = st.I + ln;
        if (IL > 0) arrow2d(ctx, v.project([-0.1, 0.45 * dir, 0.12]), v.project([-0.1, -0.15 * dir, 0.12]), '#ff9a2e', 4 * dpr, 12 * dpr);
        if (IN > 0) arrow2d(ctx, v.project([0.1, -0.15 * dir, 0.12]), v.project([0.1, 0.45 * dir, 0.12]), '#5aa7ff', 4 * dpr, 12 * dpr);
        label2d(ctx, v.project([-0.35, -0.3, 0.15]), num(IL, 4) + ' A', '#ff9a2e', dpr, 12);
        label2d(ctx, v.project([0.33, -0.3, 0.15]), num(IN, 4) + ' A', '#8fb4ff', dpr, 12);
      }
      return { model: M, controls, update, overlay };
    },
    text: [
      ['Slik virker den', `<p>Både L og N går gjennom en ringkjerne, summenstrømtransformatoren. Strømmen ut i L og strømmen tilbake i N går motsatt vei. Når de er like store, opphever magnetfeltene hverandre, og fluksen i ringen er null.</p>
        <p>Ved en jordfeil går en del av strømmen til jord i stedet for tilbake i N. Da blir strømmene ulike, og forskjellen I<sub>Δ</sub> lager en vekselfluks i ringen. Den induserer spenning i måleviklingen, og releet løser ut.</p>
        <div class="formula-big"><div class="f">I<sub>Δ</sub> = I<sub>L</sub> − I<sub>N</sub></div><div class="cap">En 30 mA jordfeilbryter skal løse ut ved 30 mA og ikke løse ut under 15 mA. Modellen løser ut ved 22 mA.</div></div>`],
      ['Hva den beskytter mot – og ikke', `<ul><li><b>Beskytter:</b> mot strøm fra L til jord, for eksempel gjennom en person som tar i en defekt kapsling, eller gjennom fuktig isolasjon. 30 mA regnes som personbeskyttelse (supplerende beskyttelse).</li>
        <li><b>Beskytter ikke:</b> mot strøm mellom L og N. Tar en person i begge og står isolert, går strømmen ut og inn gjennom ringen, og den merker ingenting. Prøv «Person mellom L og N».</li>
        <li><b>Beskytter ikke</b> mot overlast og kortslutning. Det gjør sikringen. En jordfeilautomat har begge funksjonene i én boks.</li></ul>`],
      ['Test og feilsøking', `<p>Testknappen sender en strøm utenom ringkjernen, så du sjekker at mekanismen virker. Ved periodisk kontroll måles utløsestrøm og utløsetid med et installasjonstestinstrument.</p>
        <p>Løser jordfeilbryteren ut ofte, kobler du fra kursene én og én, og måler isolasjonsmotstanden. Mange små lekkasjer fra mange apparater kan legge seg sammen.</p>`]
    ],
    questions: [
      ['Hvorfor må N gå gjennom jordfeilbryteren?', 'Den sammenligner strømmen i L og N. Går ikke N gjennom ringen, ser den hele laststrømmen som «forskjell» og løser ut med en gang.'],
      ['Kan du koble N og PE sammen etter jordfeilbryteren?', 'Nei. Da deler returstrømmen seg mellom N og PE, strømmene gjennom ringen blir ulike, og jordfeilbryteren løser ut. Det er en vanlig feil ved feilsøking.'],
      ['En person tar i L og N samtidig. Hvorfor løser ikke jordfeilbryteren ut?', 'Strømmen gjennom personen går ut i L og tilbake i N. Ingen strøm går til jord, så I<sub>L</sub> = I<sub>N</sub>. Bare sikringen kan bryte, og den reagerer ikke på 0,1 A.']
    ],
    links: [['kap11', 'Kapittel 11: TN, TT og IT, og hvor feilstrømmen går'], ['kap12', 'Kapittel 12: jordfeil og isolasjonsmåling'], ['#/feilsok', 'Feilsøkingsoppdrag']]
  });
})(window.EV);
