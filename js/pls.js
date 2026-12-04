/* PLS-siden: oversikt (#/pls) og oppgaveside (#/pls/<id>) med anlegg, PLS-front, ladder-editor,
   symboltabell, tidsdiagram og automatiske kravtester. Kjernen ligger i pls-kjerne.js. */
(function (EV) {
  'use strict';
  const el = EV.el, S = EV.svg, P = EV.PLS, W = P.W;
  const CW = 78, OW = 112, RH = 70, X0 = 14, TOP = 6;
  const cx = c => X0 + c * CW;
  const BW = cx(W) + OW + 8;
  const yc = r => TOP + r * RH + RH / 2 + 4;
  const tr = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
  const clone = o => JSON.parse(JSON.stringify(o));
  const family = t => (t === 'ton' || t === 'tof' ? 'T' : t === 'ctu' ? 'C' : P.OUTPUTS.includes(t) ? 'O' : 'K');

  const TOOLS = [
    { t: 'sel', label: 'Velg', title: 'Velg et element for å endre adresse eller tid' },
    { t: 'no', label: '┤ ├', title: 'NO-kontakt: leder når signalet er 1' },
    { t: 'nc', label: '┤/├', title: 'NC-kontakt: leder når signalet er 0' },
    { t: 'p', label: '┤P├', title: 'Positiv flanke: leder i én scan når signalet går fra 0 til 1' },
    { t: 'n', label: '┤N├', title: 'Negativ flanke: leder i én scan når signalet går fra 1 til 0' },
    { t: 'wire', label: '───', title: 'Leder: kobler videre uten betingelse' },
    { t: 'gren', label: '┬ Gren', title: 'Gren (parallellkobling): klikk på en rute for å koble raden sammen med raden under, på venstre side av ruta' },
    { t: 'coil', label: '( )', title: 'Spole: 1 så lenge det kommer strøm fram' },
    { t: 'set', label: '(S)', title: 'Sett: blir 1 og blir stående' },
    { t: 'reset', label: '(R)', title: 'Tilbakestill: blir 0. Nullstiller også timere og tellere' },
    { t: 'ton', label: 'TON', title: 'Timer med tilkoblingsforsinkelse' },
    { t: 'tof', label: 'TOF', title: 'Timer med frakoblingsforsinkelse' },
    { t: 'ctu', label: 'CTU', title: 'Teller som teller opp på hver positiv flanke' },
    { t: 'del', label: '✕ Slett', title: 'Slett et element eller en gren' }
  ];
  const COMING = [
    ['Motorstart med selvhold', 'Start, stopp, motorvern og driftslampe – det klassiske selvholdet i PLS.'],
    ['Trafikklys', 'Rødt, gult og grønt i riktig rekkefølge med timere, og fotgjengerknapp.'],
    ['Transportbånd med teller', 'Tell pakker med en fotocelle og stopp båndet når kassa er full.'],
    ['Blandetank', 'Fyll, bland og tøm med nivåvakter, ventiler og omrører.'],
    ['Stjerne–trekant-start', 'Tre kontaktorer, omkoblingstid og forrigling.']
  ];

  function validProg(p) {
    return p && Array.isArray(p.networks) && Array.isArray(p.symbols) && p.networks.length > 0 && p.networks.every(n =>
      Array.isArray(n.cells) && n.cells.length > 0 && n.cells.every(r => Array.isArray(r) && r.length === W + 1) &&
      Array.isArray(n.links) && n.links.length === n.cells.length && n.links.every(r => Array.isArray(r) && r.length === W + 1));
  }

  /* ======================= Oversikt ======================= */
  function hub(main) {
    const done = EV.store.get('plsDone', {});
    main.append(el('section', { class: 'page-head' }, [el('h1', { text: 'PLS' }),
      el('p', { class: 'lead', text: 'Programmer en PLS i stigediagram (LAD) og se anlegget gå. Hver oppgave har krav som testes automatisk, så du ser med en gang om programmet gjør det det skal.' })]));
    const grid = el('div', { class: 'cards' });
    P.scenarios.forEach(s => grid.append(el('a', { class: 'card', href: '#/pls/' + s.id }, [
      el('div', { class: 'card-top' }, [el('span', { class: 'badge', text: s.level }), done[s.id] ? el('span', { class: 'success', text: '✓ Løst' }) : null]),
      el('h3', { text: s.title }), el('p', { text: s.blurb })])));
    COMING.forEach(([t, b]) => grid.append(el('div', { class: 'card soon' }, [el('div', { class: 'card-top' }, [el('span', { class: 'badge', text: 'Kommer' })]), el('h3', { text: t }), el('p', { text: b })])));
    main.append(grid);
    if (P.faults) {
      const fd = EV.store.get('plsFeil', {});
      const fg = el('div', { class: 'cards' });
      P.scenarios.filter(s => P.faults[s.id]).forEach(s => {
        const n = P.faults[s.id].filter(x => fd[s.id + ':' + x.id] != null).length;
        fg.append(el('a', { class: 'card', href: '#/pls/' + s.id + '/feil' }, [
          el('div', { class: 'card-top' }, [el('span', { class: 'badge', text: 'Feilsøking' }), n ? el('span', { class: 'success', text: n + ' av ' + P.faults[s.id].length + ' funnet' }) : null]),
          el('h3', { text: 'Feilsøk: ' + s.title }), el('p', { text: 'En skjult feil i skapet: brudd, defekt komponent eller manglende forsyning. Finn den med multimeteret.' })]));
      });
      main.append(el('h2', { text: 'Feilsøking i skapet' }), fg);
    }
    if (P.egen) {
      const lg = el('div', { class: 'cards' }, [
        el('a', { class: 'card', href: '#/pls/fri' }, [el('div', { class: 'card-top' }, [el('span', { class: 'badge', text: 'Fritt' })]), el('h3', { text: 'Fri programmering' }), el('p', { text: 'Velg dine egne knapper, brytere, lamper, motorer og summere. Programmer og koble opp uten krav.' })]),
        el('a', { class: 'card', href: '#/pls/lag' }, [el('div', { class: 'card-top' }, [el('span', { class: 'badge', text: 'Lærermodus' })]), el('h3', { text: 'Lag egen oppgave' }), el('p', { text: 'Lag anlegg, oppgavetekst og krav som testes automatisk, og del oppgaven med en lenke.' })])]);
      main.append(el('h2', { text: 'Lag selv' }), lg, P.egen.openBox());
    }

    const prose = el('section', { class: 'prose pls-basics' });
    prose.append(el('h2', { text: 'Slik jobber en PLS' }),
      el('p', { html: 'En PLS kjører programmet sitt i en evig løkke som kalles <b>scan-syklusen</b>. Hver runde gjør den tre ting:' }),
      scanFigure(),
      el('ol', {}, [
        el('li', { html: '<b>Les inngangene.</b> Alle innganger kopieres til et prosessbilde. Under resten av runden bruker programmet denne kopien, også om knappen slippes midt i.' }),
        el('li', { html: '<b>Kjør programmet.</b> Nettverkene kjøres ovenfra og ned. Skriver to nettverk til samme utgang, er det det siste som gjelder.' }),
        el('li', { html: '<b>Skriv utgangene.</b> Først når hele programmet er kjørt, sendes resultatet ut til kontaktorer og lamper.' })
      ]),
      el('p', { html: 'I simulatoren tar én runde 10 ms. En ekte PLS bruker ofte 1–20 ms, avhengig av hvor stort programmet er.' }),
      EV.callout('aha', 'NC-knapp, NO-kontakt', 'En stoppknapp er nesten alltid <b>NC</b> (brytekontakt). Den gir 1 på inngangen når alt er i orden. I programmet bruker du derfor en vanlig <b>NO-kontakt</b> for stoppknappen: den leder så lenge inngangen er 1, og bryter når noen trykker. Fordelen er at et kuttet ledning eller en løs klemme stopper anlegget, i stedet for å gjøre stoppknappen virkningsløs.'),
      el('h3', { text: 'Adresser (Siemens-stil)' }),
      EV.formulaTable([
        ['Inngang', 'I0.0 – I1.7', 'Knapper, endebrytere, givere'],
        ['Utgang', 'Q0.0 – Q1.7', 'Kontaktorer, lamper, ventiler'],
        ['Merke (minne)', 'M0.0 – M9.7', 'Hjelpebiter inne i programmet'],
        ['Timer', 'T1 – T16', 'TON og TOF. Bruk T1 som kontakt for å lese utgangen.'],
        ['Teller', 'C1 – C16', 'CTU. Bruk C1 som kontakt, og R C1 for å nullstille.']
      ]),
      el('p', { class: 'small muted', html: 'Tabellen bruker kolonnene «Størrelse», «Formel» og «Enhet» fra formelsidene. Her betyr de område, adresser og bruk. Ekte Siemens-PLS-er (S7-1200/1500) bruker IEC-timere som egne blokker, men tanken er den samme.' }),
      el('h3', { text: 'Elementene i stigediagrammet' }),
      el('ul', {}, [
        el('li', { html: '<b>NO-kontakt ┤ ├</b> leder når signalet er 1. <b>NC-kontakt ┤/├</b> leder når signalet er 0.' }),
        el('li', { html: '<b>Flanke ┤P├ / ┤N├</b> leder i bare én scan når signalet går fra 0 til 1 (P) eller 1 til 0 (N).' }),
        el('li', { html: '<b>Spole ( )</b> er 1 så lenge det kommer strøm fram, ellers 0. <b>(S)</b> setter og <b>(R)</b> tilbakestiller, og verdien blir stående.' }),
        el('li', { html: '<b>TON</b> slår på utgangen når inngangen har vært på i PT sekunder. <b>TOF</b> slår på med en gang og holder på i PT sekunder etter at inngangen går av.' }),
        el('li', { html: '<b>CTU</b> teller opp på hver positiv flanke og blir 1 når tellerverdien når PV.' }),
        el('li', { html: 'Kontakter i serie er OG. En <b>gren</b> (parallellkobling) er ELLER.' })
      ]));
    main.append(prose);
  }

  function scanFigure() {
    const svg = S('svg', { viewBox: '0 0 520 120', class: 'pls-scan', role: 'img', 'aria-label': 'Scan-syklusen: les innganger, kjør program, skriv utganger, og så på nytt' });
    const box = (x, t) => [S('rect', { x, y: 30, width: 140, height: 50, rx: 10, fill: 'var(--surface-2)', stroke: 'var(--ink)', 'stroke-width': 1.5 }), S('text', { x: x + 70, y: 60, 'text-anchor': 'middle', style: 'font-size:13px;font-weight:700', text: t })];
    [[10, '1 Les innganger'], [190, '2 Kjør programmet'], [370, '3 Skriv utganger']].forEach(([x, t]) => box(x, t).forEach(e => svg.append(e)));
    svg.append(S('path', { d: 'M150,55 L186,55 M330,55 L366,55', stroke: 'var(--ink)', 'stroke-width': 2, 'marker-end': 'url(#plsArr)' }),
      S('path', { d: 'M440,82 L440,104 L80,104 L80,84', fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2, 'marker-end': 'url(#plsArr)' }),
      S('text', { x: 260, y: 118, 'text-anchor': 'middle', style: 'font-size:11px;fill:var(--muted)', text: 'om igjen, hvert 10. ms' }),
      S('defs', {}, [S('marker', { id: 'plsArr', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }, [S('path', { d: 'M0,0 L10,5 L0,10 z', fill: 'context-stroke' })])]));
    return el('div', { class: 'figure' }, svg);
  }

  /* ======================= Oppgaveside ======================= */
  function taskPage(main, sc, opts) {
    opts = opts || {};
    const key = 'pls:' + sc.id;
    let prog = EV.store.get(key, null);
    if (!validProg(prog)) prog = P.emptyProgram();
    const hist = [];
    let errors = [], loadedOk = false, tool = 'sel', tempo = 1, simT = 0, lastSample = -1;
    const plc = new P.PLC(P.emptyProgram(), sc.io);
    const gplc = new P.GPLC({ steps: [], trans: [] }, sc.io, []);
    let cpuMode = 'lad', gView = null;
    const cpuNow = () => (cpuMode === 'graf' ? gplc : plc);
    let plant, base, updPlant = () => {}, wiredMode = false, skapView = null;

    const root = el('div', { class: 'pls-page' });
    main.append(el('section', { class: 'page-head' }, [
      el('p', { class: 'eyebrow' }, [el('a', { href: '#/pls', text: 'PLS' }), ' · ' + sc.level]),
      el('h1', { text: sc.title }), el('p', { class: 'lead', text: sc.blurb }),
      P.faults && P.faults[sc.id] ? el('p', { class: 'small' }, [el('a', { href: '#/pls/' + sc.id + '/feil', text: 'Feilsøk dette anlegget →' })]) : null]), root);
    root.append(el('details', { class: 'pls-task figure', open: true }, [el('summary', { text: 'Oppgaven' }), el('div', { class: 'prose', html: sc.task }),
      sc.testDefs && sc.testDefs.length ? el('div', { class: 'prose' }, [el('p', {}, el('b', { text: 'Kravene' })), el('ol', {}, sc.testDefs.map(t => el('li', { text: t.title })))]) : null]));
    if (opts.extra) root.append(opts.extra);

    /* ---------- Anlegg og PLS-front ---------- */
    const plantSvg = S('svg', { class: 'pls-plant', role: 'img', 'aria-label': 'Anlegget. Trykk og hold knappene for å bruke dem.' });
    const extrasRow = el('div', { class: 'row pls-extras' });
    const faultMsg = el('div', { class: 'pls-fault', role: 'status' });
    const plantFig = el('div', { class: 'figure pls-plant-fig' }, [el('h3', { text: 'Anlegget' }), el('div', { class: 'cap', text: 'Trykk og hold på knappene. Kontaktorer, lys og motor følger utgangene fra PLS-en.' }), plantSvg, extrasRow, faultMsg]);
    const leds = {};
    const ledList = (pre, title) => {
      const list = el('div', { class: 'pls-io' }, [el('div', { class: 'pls-io-h', text: title })]);
      for (let b = 0; b < 8; b++) {
        const a = pre + '0.' + b, led = el('span', { class: 'led ' + (pre === 'I' ? 'in' : 'out') }), nm = el('span', { class: 'pls-io-n' });
        leds[a] = { led, nm };
        list.append(el('div', { class: 'pls-io-row' }, [led, el('span', { class: 'pls-io-a', text: a }), nm]));
      }
      return list;
    };
    const runLed = el('span', { class: 'led run' }), clock = el('span', { class: 'pls-clock' });
    const cpu = el('div', { class: 'pls-cpu' }, [
      el('div', { class: 'pls-cpu-top' }, [el('b', { text: 'PLS · CPU' }), el('span', { class: 'pls-run' }, [runLed, ' RUN'])]),
      el('div', { class: 'pls-io-grid' }, [ledList('I', 'Innganger'), ledList('Q', 'Utganger')])]);
    const loadMsg = el('div', { class: 'pls-load small' }), wiredMsg = el('div', { class: 'pls-load small' });
    const ctrl = el('div', { class: 'pls-ctrl' }, [
      el('div', { class: 'row' }, [EV.segmented([{ value: 'run', label: 'RUN' }, { value: 'stop', label: 'STOP' }], 'run', v => { plc.running = gplc.running = v === 'run'; }),
        EV.segmented([{ value: 1, label: '1×' }, { value: 2, label: '2×' }, { value: 5, label: '5×' }], 1, v => { tempo = +v; })]),
      el('div', { class: 'row' }, [el('button', { type: 'button', class: 'btn ghost', onclick: () => resetPlant() }, 'Nullstill anlegg'), clock]),
      sc.grafcet ? el('div', { class: 'row' }, [el('span', { class: 'small muted', text: 'PLS-en kjører:' }), EV.segmented([{ value: 'lad', label: 'Stigediagram' }, { value: 'graf', label: 'GRAFCET' }], 'lad', v => { cpuMode = v; resetPlant(); renderProgram(); })]) : null,
      sc.skap ? el('div', { class: 'row' }, [EV.segmented([{ value: 'ferdig', label: 'Ferdig koblet' }, { value: 'min', label: 'Min kobling' }], 'ferdig', v => { wiredMode = v === 'min'; resetPlant(); })]) : null,
      loadMsg, wiredMsg]);
    root.append(el('div', { class: 'pls-rig' }, [plantFig, el('div', { class: 'figure pls-cpu-fig' }, [cpu, ctrl])]));

    function resetPlant() {
      base = sc.plant({});
      plant = wiredMode && skapView ? P.wire(sc, skapView.wires(), base) : base;
      EV.clear(plantSvg);
      updPlant = sc.draw(plantSvg, plant);
      EV.clear(extrasRow);
      (sc.extras ? sc.extras(base) : []).forEach(x => {
        const b = el('button', { type: 'button', class: 'chip', 'aria-pressed': 'false' }, x.label);
        b.onclick = () => {
          const err = x.set(!x.get());
          if (err) { faultMsg.textContent = err; faultMsg.className = 'pls-fault note'; setTimeout(() => { if (faultMsg.className === 'pls-fault note') faultMsg.textContent = ''; }, 3500); }
          b.classList.toggle('on', x.get()); b.setAttribute('aria-pressed', String(x.get()));
        };
        extrasRow.append(b);
      });
      plc.reset(); gplc.reset(); simT = 0; lastSample = -1; resetTrace();
    }

    /* ---------- Faner ---------- */
    const panes = {};
    const tabs = [['prog', 'Program']].concat(sc.grafcet ? [['graf', 'GRAFCET']] : [], [['sym', 'Symboler'], ['diag', 'Tidsdiagram']]).concat(sc.skap ? [['skap', 'Oppkobling']] : [], sc.tests && sc.tests.length ? [['test', 'Krav og test']] : []);
    let tab = 'prog';
    const tabBar = EV.segmented(tabs.map(([value, label]) => ({ value, label })), 'prog', v => { tab = v; Object.keys(panes).forEach(k => { panes[k].hidden = k !== v; }); if (v === 'sym') renderSymbols(); if (v === 'test') renderTests(null); });
    tabBar.classList.add('pls-tabs');
    root.append(tabBar);
    tabs.forEach(([k]) => { panes[k] = el('div', { class: 'pls-pane', hidden: k !== 'prog' }); root.append(panes[k]); });
    if (sc.grafcet) {
      gView = P.grafcetView(sc, {
        symbols: () => prog.symbols,
        onChange: g => { gplc.load(g, prog.symbols); resetTrace(); },
        toLadder: r => { if (JSON.stringify(gView.get()) === JSON.stringify(sc.grafcet())) shownSolution = true; EV.store.set(key + ':backup', clone(prog)); commit(() => { prog = { networks: r.networks, symbols: r.symbols }; }); flash('GRAFCET-en er oversatt. Ditt forrige program kan hentes tilbake.'); }
      });
      panes.graf.append(gView.el);
      gplc.load(gView.get(), prog.symbols);
    }
    if (sc.skap) {
      skapView = P.skapView(sc, { press: (k, v) => base.set(k, v), onChange: () => { if (wiredMode) plant = P.wire(sc, skapView.wires(), base); } });
      panes.skap.append(skapView.el);
    }

    /* ---------- Program ---------- */
    const status = el('span', { class: 'small muted pls-status', role: 'status' });
    const flash = (msg) => { status.textContent = msg; clearTimeout(flash.t); flash.t = setTimeout(() => { status.textContent = ''; }, 3500); };
    const palette = el('div', { class: 'pls-tools', role: 'toolbar', 'aria-label': 'Elementer' });
    TOOLS.forEach(x => palette.append(el('button', { type: 'button', class: 'pls-tool' + (x.t === tool ? ' on' : ''), 'data-t': x.t, title: x.title, 'aria-label': x.title, onclick: () => setTool(x.t) }, x.label)));
    function setTool(t) { tool = t; palette.querySelectorAll('.pls-tool').forEach(b => b.classList.toggle('on', b.dataset.t === t)); closePop(); progHost.classList.toggle('gren-mode', t === 'gren'); renderProgram(); }
    const undoBtn = el('button', { type: 'button', class: 'btn ghost small', onclick: () => { if (!hist.length) return; prog = JSON.parse(hist.pop()); afterChange(); } }, '↶ Angre');
    const restoreBtn = el('button', { type: 'button', class: 'btn ghost small', onclick: () => {
      const b = EV.store.get(key + ':backup', null); if (!validProg(b)) return;
      commit(() => { prog = b; }); EV.store.set(key + ':backup', null); flash('Ditt eget program er hentet tilbake.');
    } }, 'Hent tilbake mitt program');
    const toolbar = el('div', { class: 'row pls-bar' }, [undoBtn,
      el('button', { type: 'button', class: 'btn ghost small', onclick: () => { if (confirm('Slette hele programmet og starte på nytt?')) commit(() => { prog = P.emptyProgram(); }); } }, 'Tøm program'),
      sc.solution ? el('button', { type: 'button', class: 'btn ghost small', onclick: showSolution }, 'Løsningsforslag') : null, restoreBtn,
      el('button', { type: 'button', class: 'btn ghost small', onclick: shareProg }, 'Del programmet'), status]);
    const shareHost = el('div');
    const progHost = el('div', { class: 'pls-prog' });
    const errBox = el('div', { class: 'pls-errors' });
    const dl = el('datalist', { id: 'pls-ops-' + sc.id });
    const editor = el('div', { class: 'pls-editor' }, [palette, toolbar, shareHost, progHost, errBox, dl]);
    async function shareProg() {
      const code = await P.egen.encode(Object.assign({ v: 1, p: { networks: prog.networks, symbols: prog.symbols } }, sc.custom ? { s: sc.def } : { id: sc.id }));
      EV.clear(shareHost);
      shareHost.append(P.egen.shareBox(code, 'programmet'), el('button', { type: 'button', class: 'btn ghost small', onclick: () => EV.clear(shareHost) }, 'Lukk'));
    }
    panes.prog.append(editor, el('p', { class: 'small muted', html: 'Velg et element i verktøylinja og klikk i en rute. Utganger havner alltid i kolonnen til høyre. Tomme ruter foran en utgang kobles automatisk. Grønt betyr at det går strøm (signal 1) akkurat nå.' }));
    let refs = [];

    function showSolution() {
      if (!confirm('Vil du se løsningsforslaget? Programmet ditt tas vare på, og du kan hente det tilbake.')) return;
      const s = sc.solution();
      EV.store.set(key + ':backup', clone(prog));
      commit(() => { prog = { networks: s.networks, symbols: s.symbols }; });
      shownSolution = true;
      flash('Løsningsforslaget er lastet. Testene teller ikke som løst før du har laget ditt eget.');
    }
    let shownSolution = false;

    function commit(fn) {
      hist.push(JSON.stringify(prog)); if (hist.length > 80) hist.shift();
      fn(prog);
      afterChange();
    }
    function afterChange() {
      EV.store.set(key, prog);
      const c = P.compile(prog, sc.io);
      errors = c.errors;
      if (!errors.length) { plc.load(clone(prog)); loadedOk = true; }
      else loadedOk = false;
      loadMsg.textContent = errors.length ? '⚠ Programmet har feil. PLS-en kjører forrige feilfrie versjon.' : '';
      undoBtn.disabled = !hist.length;
      restoreBtn.hidden = !validProg(EV.store.get(key + ':backup', null));
      buildDatalist(); updNames(); renderProgram(); resetTrace();
      if (gView) { gplc.load(gView.get(), prog.symbols); gView.redraw(); }
    }
    function syms() { return P.symbolMap(sc.io, prog.symbols); }
    function buildDatalist() {
      EV.clear(dl);
      Object.values(syms()).forEach(s => dl.append(el('option', { value: s.name, label: s.addr })));
    }
    function updNames() { Object.keys(leds).forEach(a => { leds[a].nm.textContent = P.nameOf(a, sc.io, prog.symbols) || ''; }); }

    function opText(cell, sm) {
      const a = P.resolve(cell.op, sm);
      if (!a) return { name: cell.op || '???', addr: cell.op ? 'ukjent' : '', bad: true };
      return { name: P.nameOf(a, sc.io, prog.symbols) || a, addr: '%' + a, a };
    }

    function renderProgram() {
      closePop();
      EV.clear(progHost); refs = [];
      const sm = syms();
      prog.networks.forEach((net, n) => progHost.append(netBlock(net, n, sm)));
      progHost.append(el('button', { type: 'button', class: 'btn ghost', onclick: () => commit(p => p.networks.push(P.emptyNet(2))) }, '+ Nytt nettverk'));
      EV.clear(errBox);
      if (errors.length) errBox.append(el('ul', {}, errors.map(e => el('li', { text: 'Nettverk ' + (e.n + 1) + ', rad ' + (e.r + 1) + ': ' + e.msg }))));
    }

    function netBlock(net, n, sm) {
      const R = net.cells.length, H = TOP * 2 + R * RH;
      const titleIn = el('input', { type: 'text', class: 'pls-net-title', value: net.title || '', placeholder: 'Kommentar til nettverket', 'aria-label': 'Kommentar til nettverk ' + (n + 1) });
      titleIn.addEventListener('change', () => commit(p => { p.networks[n].title = titleIn.value; }));
      const nb = (label, title, fn, dis) => el('button', { type: 'button', class: 'chip', title, 'aria-label': title, disabled: !!dis, onclick: fn }, label);
      const head = el('div', { class: 'pls-net-head' }, [el('b', { text: 'Nettverk ' + (n + 1) }), titleIn,
        nb('↑', 'Flytt opp', () => commit(p => { const x = p.networks.splice(n, 1)[0]; p.networks.splice(n - 1, 0, x); }), n === 0),
        nb('↓', 'Flytt ned', () => commit(p => { const x = p.networks.splice(n, 1)[0]; p.networks.splice(n + 1, 0, x); }), n === prog.networks.length - 1),
        nb('+ rad', 'Legg til en rad (gren)', () => commit(p => { const x = p.networks[n]; x.cells.push(Array(W + 1).fill(null)); x.links.push(Array(W + 1).fill(false)); }), R >= 5),
        nb('− rad', 'Fjern nederste rad', () => commit(p => { const x = p.networks[n]; x.cells.pop(); x.links.pop(); x.links[x.links.length - 1] = Array(W + 1).fill(false); }), R <= 1),
        nb('✕', 'Slett nettverket', () => { if (prog.networks.length === 1) return commit(p => { p.networks[0] = P.emptyNet(2); }); commit(p => p.networks.splice(n, 1)); })]);
      const svg = S('svg', { class: 'ladder-svg', viewBox: `0 0 ${BW} ${H}`, width: BW, height: H, role: 'img', 'aria-label': 'Nettverk ' + (n + 1) });
      svg.append(S('line', { x1: X0, y1: 2, x2: X0, y2: H - 2, class: 'rail' }));
      const auto = P.compile({ networks: [net], symbols: prog.symbols }, sc.io).nets[0].auto;
      const ref = { n, cells: [], links: [] };
      const errAt = new Set(errors.filter(e => e.n === n).map(e => e.r + ':' + e.c));
      const hits = S('g'), linkHits = S('g');
      for (let r = 0; r < R; r++) {
        const y = yc(r);
        for (let c = 0; c <= W; c++) {
          const cell = net.cells[r][c], x = cx(c), w = c === W ? OW : CW;
          const cr = { r, c, inn: [], out: [], sym: [] };
          const line = (x1, x2, arr) => { const l = S('line', { x1, y1: y, x2, y2: y, class: 'lw' }); svg.append(l); arr.push(l); };
          if (errAt.has(r + ':' + c)) svg.append(S('rect', { x: x + 2, y: y - RH / 2 + 2, width: w - 4, height: RH - 6, rx: 6, class: 'cell-err' }));
          if (c < W) {
            if (!cell) { if (auto[r][c]) { line(x, x + CW, cr.inn); cr.auto = true; } }
            else if (cell.t === 'wire') { line(x, x + CW, cr.inn); cr.auto = true; }
            else {
              const m = x + CW / 2, o = opText(cell, sm);
              line(x, m - 9, cr.inn); line(m + 9, x + CW, cr.out);
              const g = S('g', { class: 'sym' });
              g.append(S('line', { x1: m - 9, y1: y - 11, x2: m - 9, y2: y + 11 }), S('line', { x1: m + 9, y1: y - 11, x2: m + 9, y2: y + 11 }));
              if (cell.t === 'nc') g.append(S('line', { x1: m - 7, y1: y + 9, x2: m + 7, y2: y - 9 }));
              if (cell.t === 'p' || cell.t === 'n') g.append(S('text', { x: m, y: y + 4, 'text-anchor': 'middle', class: 'pn', text: cell.t.toUpperCase() }));
              svg.append(g); cr.sym.push(g);
              svg.append(S('text', { x: m, y: y - 17, 'text-anchor': 'middle', class: 'op' + (o.bad ? ' bad' : '') }, [S('title', { text: o.name })]));
              svg.lastChild.append(document.createTextNode(tr(o.name, 12)));
              svg.append(S('text', { x: m, y: y + 25, 'text-anchor': 'middle', class: 'addr' + (o.bad ? ' bad' : ''), text: o.addr }));
            }
          } else if (cell) {
            const o = opText(cell, sm), box = cell.t === 'ton' || cell.t === 'tof' || cell.t === 'ctu';
            const m = x + OW / 2;
            if (box) {
              line(x, x + 14, cr.inn);
              const g = S('g', { class: 'sym box' });
              g.append(S('rect', { x: x + 14, y: y - 24, width: OW - 28, height: 40, rx: 4 }));
              svg.append(g); cr.sym.push(g);
              svg.append(S('text', { x: m, y: y - 10, 'text-anchor': 'middle', class: 'boxt', text: cell.t.toUpperCase() }));
              svg.append(S('text', { x: m, y: y + 6, 'text-anchor': 'middle', class: 'op' + (o.bad ? ' bad' : '') }, [S('title', { text: o.name + ' ' + o.addr })]));
              svg.lastChild.append(document.createTextNode(tr(o.name, 11)));
              const val = S('text', { x: m, y: y + 29, 'text-anchor': 'middle', class: 'addr' });
              svg.append(val);
              cr.val = { el: val, kind: cell.t, a: o.a, base: cell.t === 'ctu' ? 'PV ' + (cell.pv ?? 0) : 'PT ' + EV.num(+cell.pt || 0, 3) + ' s' };
              val.textContent = cr.val.base;
            } else {
              line(x, m - 13, cr.inn);
              const g = S('g', { class: 'sym coil' });
              g.append(S('path', { d: `M${m - 6},${y - 12} Q${m - 15},${y} ${m - 6},${y + 12} M${m + 6},${y - 12} Q${m + 15},${y} ${m + 6},${y + 12}` }));
              if (cell.t !== 'coil') g.append(S('text', { x: m, y: y + 4, 'text-anchor': 'middle', class: 'pn', text: cell.t === 'set' ? 'S' : 'R' }));
              svg.append(g); cr.sym.push(g);
              svg.append(S('text', { x: m, y: y - 18, 'text-anchor': 'middle', class: 'op' + (o.bad ? ' bad' : '') }, [S('title', { text: o.name })]));
              svg.lastChild.append(document.createTextNode(tr(o.name, 14)));
              svg.append(S('text', { x: m, y: y + 27, 'text-anchor': 'middle', class: 'addr' + (o.bad ? ' bad' : ''), text: o.addr }));
            }
          }
          ref.cells.push(cr);
          const hit = S('rect', { x, y: y - RH / 2 + 1, width: w, height: RH - 4, class: 'hit', 'data-cell': n + ':' + r + ':' + c, tabindex: 0, role: 'button', 'aria-label': 'Nettverk ' + (n + 1) + ', rad ' + (r + 1) + ', ' + (c === W ? 'utgang' : 'kolonne ' + (c + 1)) + (cell ? ': ' + P.TYPE_NAME[cell.t] + (cell.op ? ' ' + cell.op : '') : ': tom') });
          hit.addEventListener('click', () => cellClick(n, r, c));
          hit.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cellClick(n, r, c); } });
          hits.append(hit);
        }
      }
      for (let r = 0; r < R - 1; r++) for (let c = 1; c <= W; c++) {
        if (net.links[r][c]) { const l = S('line', { x1: cx(c), y1: yc(r), x2: cx(c), y2: yc(r + 1), class: 'lw' }); svg.append(l); ref.links.push({ r, c, el: l }); }
        else if (tool === 'gren') svg.append(S('line', { x1: cx(c), y1: yc(r), x2: cx(c), y2: yc(r + 1), class: 'link-ghost' }));
        if (tool === 'gren' || tool === 'del') {
          const h = S('rect', { x: cx(c) - 9, y: yc(r) + 6, width: 18, height: RH - 12, class: 'hit link-hit' });
          h.addEventListener('click', e => { e.stopPropagation(); if (tool === 'del' && !net.links[r][c]) return; commit(p => { p.networks[n].links[r][c] = !p.networks[n].links[r][c]; }); });
          linkHits.append(h);
        }
      }
      svg.append(hits, linkHits);
      refs.push(ref);
      return el('div', { class: 'pls-net' }, [head, el('div', { class: 'pls-net-scroll' }, svg)]);
    }

    function cellClick(n, r, c) {
      const net = prog.networks[n], cell = net.cells[r][c], R = net.cells.length;
      if (tool === 'del') { if (cell) commit(p => { p.networks[n].cells[r][c] = null; }); return; }
      if (tool === 'gren') {
        if (r >= R - 1) return flash('Grenen kobler raden sammen med raden under. Legg til en rad med «+ rad» først.');
        if (c === 0) return flash('Første kolonne henger allerede på strømskinna. Klikk i ruta der grenen skal møtes igjen.');
        return commit(p => { p.networks[n].links[r][c] = !p.networks[n].links[r][c]; });
      }
      if (tool === 'sel') { if (cell && cell.t !== 'wire') openPop(n, r, c); return; }
      const isOut = P.OUTPUTS.includes(tool), cc = isOut ? W : c;
      if (!isOut && c === W) return flash('Kontakter kan ikke stå i utgangskolonnen. Velg en spole, S, R eller en timer.');
      const old = net.cells[r][cc];
      const keep = old && old.op && family(old.t) === family(tool) ? old.op : '';
      commit(p => {
        const nc = { t: tool };
        if (tool !== 'wire') nc.op = keep;
        if (tool === 'ton' || tool === 'tof') nc.pt = old && old.pt != null ? old.pt : 5;
        if (tool === 'ctu') nc.pv = old && old.pv != null ? old.pv : 3;
        p.networks[n].cells[r][cc] = nc;
      });
      if (tool !== 'wire') openPop(n, r, cc);
    }

    /* ---------- Popup for adresse og tid ---------- */
    let pop = null;
    function closePop() { if (pop) { pop.remove(); pop = null; } }
    function openPop(n, r, c) {
      closePop();
      const cell = prog.networks[n].cells[r][c]; if (!cell) return;
      const anchor = progHost.querySelector(`[data-cell="${n}:${r}:${c}"]`); if (!anchor) return;
      const inp = el('input', { type: 'text', value: cell.op || '', list: dl.id, placeholder: 'Symbol eller adresse', 'aria-label': 'Symbol eller adresse', spellcheck: 'false', autocomplete: 'off' });
      const info = el('div', { class: 'small pls-pop-info' });
      const check = () => {
        const a = P.resolve(inp.value, syms());
        info.textContent = !inp.value.trim() ? 'Skriv et symbol (f.eks. ' + sc.io[0].name + ') eller en adresse (f.eks. M0.0, T1).' : a ? '= %' + a + (P.nameOf(a, sc.io, prog.symbols) ? ' · ' + P.nameOf(a, sc.io, prog.symbols) : '') : 'Ukjent. Bruk et symbol fra lista eller en adresse.';
        info.classList.toggle('bad', !!inp.value.trim() && !a);
      };
      inp.addEventListener('input', check); check();
      let num = null;
      if (cell.t === 'ton' || cell.t === 'tof') num = el('input', { type: 'text', inputmode: 'decimal', value: String(cell.pt ?? 5).replace('.', ','), 'aria-label': 'Tid PT i sekunder', class: 'pls-num' });
      if (cell.t === 'ctu') num = el('input', { type: 'number', min: 0, step: 1, value: cell.pv ?? 3, 'aria-label': 'Grenseverdi PV', class: 'pls-num' });
      const apply = () => {
        const v = inp.value.trim(); let x = null;
        if (num) { x = parseFloat(String(num.value).replace(',', '.')); if (!isFinite(x) || x < 0) { info.textContent = 'Tallet må være 0 eller større.'; info.classList.add('bad'); return; } }
        closePop();
        commit(p => { const t = p.networks[n].cells[r][c]; t.op = v; if (num) { if (t.t === 'ctu') t.pv = Math.round(x); else t.pt = Math.round(x * 100) / 100; } });
      };
      const keys = e => { if (e.key === 'Enter') { e.preventDefault(); apply(); } if (e.key === 'Escape') closePop(); };
      inp.addEventListener('keydown', keys); if (num) num.addEventListener('keydown', keys);
      pop = el('div', { class: 'pls-pop', role: 'dialog', 'aria-label': P.TYPE_NAME[cell.t] }, [
        el('b', { text: P.TYPE_NAME[cell.t] }), inp, info,
        num ? el('label', { class: 'pls-pop-num' }, [cell.t === 'ctu' ? 'PV (antall) ' : 'PT (sekunder) ', num]) : null,
        el('div', { class: 'row' }, [el('button', { type: 'button', class: 'btn small', onclick: apply }, 'OK'),
          el('button', { type: 'button', class: 'btn ghost small', onclick: () => { closePop(); commit(p => { p.networks[n].cells[r][c] = null; }); } }, 'Slett'),
          el('button', { type: 'button', class: 'btn ghost small', onclick: closePop }, 'Avbryt')])]);
      editor.append(pop);
      const er = editor.getBoundingClientRect(), ar = anchor.getBoundingClientRect();
      pop.style.left = Math.max(0, Math.min(er.width - 280, ar.left - er.left)) + 'px';
      pop.style.top = (ar.bottom - er.top + 4) + 'px';
      inp.focus(); inp.select();
    }

    /* ---------- Symboler ---------- */
    function renderSymbols() {
      const p = panes.sym; EV.clear(p);
      const tb = el('tbody');
      sc.io.forEach(s => tb.append(el('tr', { class: 'fixed' }, [el('td', { class: 'mono', text: '%' + s.addr }), el('td', { class: 'mono', text: s.name }), el('td', { text: s.comment }), el('td', { class: 'muted small', text: 'fast' })])));
      prog.symbols.forEach((s, i) => {
        const msg = el('div', { class: 'small bad' });
        const validate = () => {
          const a = P.parseAddr(a_.value), nm = n_.value.trim();
          const clash = nm && (sc.io.concat(prog.symbols.filter((_, j) => j !== i))).some(x => x.name.toLowerCase() === nm.toLowerCase());
          msg.textContent = !a ? 'Ugyldig adresse.' : /^[IQ]/.test(a) ? 'Inn- og utgangene er faste. Bruk M, T eller C.' : !/^[A-Za-zÆØÅæøå_][\wÆØÅæøå]*$/.test(nm) ? 'Navnet kan ha bokstaver, tall og _, og må starte med en bokstav.' : clash ? 'Navnet er allerede i bruk.' : '';
          return !msg.textContent;
        };
        const a_ = el('input', { type: 'text', value: s.addr, class: 'mono', 'aria-label': 'Adresse', size: 6 });
        const n_ = el('input', { type: 'text', value: s.name, class: 'mono', 'aria-label': 'Symbolnavn', size: 14 });
        const c_ = el('input', { type: 'text', value: s.comment || '', 'aria-label': 'Kommentar' });
        const save = () => { validate(); commit(pr => { pr.symbols[i] = { addr: (P.parseAddr(a_.value) || a_.value.trim()), name: n_.value.trim(), comment: c_.value }; }); };
        [a_, n_, c_].forEach(x => x.addEventListener('change', save));
        validate();
        tb.append(el('tr', {}, [el('td', {}, a_), el('td', {}, [n_, msg]), el('td', {}, c_), el('td', {}, el('button', { type: 'button', class: 'chip', 'aria-label': 'Slett symbolet', onclick: () => { commit(pr => pr.symbols.splice(i, 1)); renderSymbols(); } }, '✕'))]));
      });
      const add = () => {
        const used = new Set(Object.values(syms()).map(s => s.addr));
        let a = null; for (let b = 0; b < 80 && !a; b++) { const x = 'M' + Math.floor(b / 8) + '.' + (b % 8); if (!used.has(x)) a = x; }
        let k = 1; while (Object.values(syms()).some(s => s.name.toLowerCase() === 'hjelp' + k)) k++;
        commit(pr => pr.symbols.push({ addr: a || 'M0.0', name: 'Hjelp' + k, comment: '' }));
        renderSymbols();
      };
      p.append(el('div', { class: 'table-wrap' }, el('table', { class: 'pls-sym' }, [el('thead', {}, el('tr', {}, ['Adresse', 'Symbol', 'Kommentar', ''].map(t => el('th', { text: t })))), tb])),
        el('div', { class: 'row' }, [el('button', { type: 'button', class: 'btn ghost', onclick: add }, '+ Nytt symbol')]),
        el('p', { class: 'small muted', html: 'Gi merker (M), timere (T) og tellere (C) egne navn, så blir programmet lettere å lese. I programmet kan du skrive enten navnet eller adressen.' }));
    }

    /* ---------- Tidsdiagram ---------- */
    const SPAN = 30, DT = 0.05;
    let sigs = [], trace = { t: [], v: {} };
    function resetTrace() {
      const list = sc.io.map(s => s.addr).concat(cpuMode === 'graf' && gView ? gView.get().steps.map(s => 'X' + s.n) : prog.symbols.map(s => P.parseAddr(s.addr)).filter(a => a && /^[MTC]/.test(a)));
      sigs = [...new Set(list)];
      trace = { t: [], v: {} }; sigs.forEach(a => { trace.v[a] = []; });
      lastSample = -1;
    }
    function sample() {
      trace.t.push(simT); sigs.forEach(a => trace.v[a].push(cpuNow().get(a) ? 1 : 0));
      if (trace.t.length > SPAN / DT + 60) { trace.t.splice(0, 60); sigs.forEach(a => trace.v[a].splice(0, 60)); }
      lastSample = simT;
    }
    const diag = el('canvas', { class: 'pls-diag', role: 'img', 'aria-label': 'Tidsdiagram for inn- og utgangene de siste 30 sekundene' });
    panes.diag.append(el('div', { class: 'figure' }, [el('h3', { text: 'Tidsdiagram' }), el('div', { class: 'cap', text: 'De siste 30 sekundene. Hver linje er ett signal: høy = 1, lav = 0. Prøv å trykke på knappene og se hvordan utgangene svarer.' }), diag]));
    function drawDiag() {
      const w = diag.clientWidth; if (!w) return;
      const dpr = window.devicePixelRatio || 1, RHd = 24, LW = Math.min(150, w * 0.34), H = sigs.length * RHd + 26;
      if (diag.width !== Math.round(w * dpr) || diag.height !== Math.round(H * dpr)) { diag.width = Math.round(w * dpr); diag.height = Math.round(H * dpr); diag.style.height = H + 'px'; }
      const ctx = diag.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, H);
      const cs = getComputedStyle(diag), col = v => cs.getPropertyValue(v).trim();
      const t1 = simT, t0 = t1 - SPAN, X = t => LW + (t - t0) / SPAN * (w - LW - 6);
      ctx.font = '11px ' + col('--mono'); ctx.textBaseline = 'middle';
      ctx.strokeStyle = col('--line'); ctx.lineWidth = 1; ctx.fillStyle = col('--muted'); ctx.textAlign = 'center';
      for (let s = 0; s >= -SPAN; s -= 5) { const x = X(t1 + s); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H - 18); ctx.stroke(); ctx.fillText(s ? EV.num(s, 2) + ' s' : 'nå', x, H - 8); }
      const colors = { I: col('--accent'), Q: col('--good'), M: '#d08a00', T: '#9b59b6', C: '#9b59b6' };
      sigs.forEach((a, i) => {
        const y0 = i * RHd + 4, hi = y0 + 4, lo = y0 + RHd - 5, v = trace.v[a] || [];
        if (i) { ctx.strokeStyle = col('--line'); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, y0 - 0.5); ctx.lineTo(w, y0 - 0.5); ctx.stroke(); }
        ctx.fillStyle = col('--ink-2'); ctx.textAlign = 'left'; ctx.globalAlpha = 1;
        const nm = P.nameOf(a, sc.io, prog.symbols) || a;
        ctx.fillText(tr(nm, Math.max(6, Math.floor((LW - 8) / 6.8))), 4, (hi + lo) / 2);
        ctx.strokeStyle = colors[a[0]]; ctx.fillStyle = colors[a[0]]; ctx.lineWidth = 2;
        ctx.beginPath(); let started = false;
        for (let k = 0; k < trace.t.length; k++) {
          if (trace.t[k] < t0) continue;
          const x = X(trace.t[k]), y = v[k] ? hi : lo;
          if (!started) { ctx.moveTo(x, y); started = true; } else { ctx.lineTo(x, v[k - 1] ? hi : lo); ctx.lineTo(x, y); }
        }
        if (started) ctx.lineTo(X(simT), v.length && v[v.length - 1] ? hi : lo);
        ctx.stroke();
        ctx.globalAlpha = 0.22;
        for (let k = 0; k < trace.t.length; k++) if (v[k] && trace.t[k] >= t0) { const x = X(trace.t[k]), x2 = k + 1 < trace.t.length ? X(trace.t[k + 1]) : X(simT); ctx.fillRect(x, hi, x2 - x + 0.5, lo - hi); }
        ctx.globalAlpha = 1;
      });
    }

    /* ---------- Krav og test ---------- */
    function renderTests(results) {
      const p = panes.test; EV.clear(p);
      const done = EV.store.get('plsDone', {});
      p.append(el('p', { html: 'Testene kjører programmet ditt mot et eget, usynlig anlegg og prøver hvert krav, også det som kan gå galt. Anlegget du ser over påvirkes ikke. Det som testes, er ' + (cpuMode === 'graf' ? '<b>GRAFCET-en</b>' : '<b>stigediagrammet</b>') + ' (velg ved PLS-en).' + (wiredMode ? ' <b>Min kobling er valgt</b>, så testene går også gjennom ledningene dine i skapet.' : '') }));
      const list = el('ol', { class: 'pls-tests' });
      sc.tests.forEach((t, i) => {
        const r = results && results[i];
        list.append(el('li', { class: r ? (r.ok ? 'ok' : 'bad') : '' }, [el('span', { class: 'mark', 'aria-hidden': 'true', text: r ? (r.ok ? '✓' : '✗') : '•' }), el('div', {}, [el('span', { text: t.title }), r && !r.ok ? el('div', { class: 'small detail', text: r.detail }) : null])]));
      });
      const run = () => {
        if (cpuMode === 'lad' && errors.length) { renderTests(null); p.prepend(EV.callout('trap', 'Programmet har feil', 'Rett feilene under programmet først.')); return; }
        if (cpuMode === 'graf' && gplc.errors.length) { renderTests(null); p.prepend(EV.callout('trap', 'GRAFCET-en har feil', 'Rett feilene under GRAFCET-diagrammet først.')); return; }
        const res = P.runTests(sc, cpuMode === 'graf' ? Object.assign({ kind: 'grafcet', symbols: prog.symbols }, gView.get()) : clone(prog), wiredMode ? { wires: skapView.wires() } : undefined);
        renderTests(res);
        const all = res.every(x => x.ok), n = res.filter(x => x.ok).length;
        const sameSol = cpuMode === 'graf' ? JSON.stringify(gView.get()) === JSON.stringify(sc.grafcet()) : JSON.stringify(prog.networks) === JSON.stringify(sc.solution().networks);
        const solShown = shownSolution && cpuMode === 'lad' || sameSol;
        if (all && !solShown) { const d = EV.store.get('plsDone', {}); d[sc.id] = true; EV.store.set('plsDone', d); }
        p.prepend(all ? EV.callout('aha', solShown ? 'Løsningsforslaget består alle kravene' : 'Alle kravene er oppfylt!', solShown ? 'Prøv nå å lage ditt eget program. Trykk «Tøm program», eller endre forslaget og se hvilke krav som faller.' : 'Programmet ditt gjør det oppgaven ber om. Lagret som løst.') : EV.callout('note', n + ' av ' + res.length + ' krav er oppfylt', 'Les feilmeldingen under hvert krav som ikke er oppfylt, og prøv anlegget selv for å se hva som skjer.'));
      };
      p.append(list, el('div', { class: 'row' }, [el('button', { type: 'button', class: 'btn', onclick: run }, 'Kjør kravtestene'),
        done[sc.id] ? el('span', { class: 'success', text: '✓ Du har løst denne før' }) : null]));
    }

    /* ---------- Simuleringsløkka ---------- */
    let last = performance.now(), acc = 0;
    function frame(now) {
      if (!root.isConnected) return;
      acc += Math.min(0.25, (now - last) / 1000) * tempo; last = now;
      let k = 0;
      while (acc >= P.SCAN && k < 150) {
        const C = cpuNow(); C.scan(P.SCAN, plant.inputs());
        const out = {}; for (let b = 0; b < 8; b++) { out['Q0.' + b] = C.get('Q0.' + b); out['Q1.' + b] = C.get('Q1.' + b); }
        plant.step(P.SCAN, out); simT += P.SCAN; acc -= P.SCAN; k++;
        if (simT - lastSample >= DT - 1e-9) sample();
      }
      if (k >= 150) acc = 0;
      updPlant();
      Object.keys(leds).forEach(a => leds[a].led.classList.toggle('on', cpuNow().get(a)));
      runLed.classList.toggle('on', plc.running); runLed.classList.toggle('stop', !plc.running);
      clock.textContent = 'Tid ' + EV.num(simT, 3) + ' s';
      faultMsg.classList.toggle('show', !!plant.fault || faultMsg.classList.contains('note'));
      if (plant.fault) { faultMsg.textContent = '⚠ ' + plant.fault + ' Trykk «Nullstill anlegg».'; faultMsg.className = 'pls-fault show'; }
      else if (!faultMsg.classList.contains('note')) faultMsg.textContent = '';
      if (tab === 'prog') updLadder();
      if (tab === 'diag') drawDiag();
      const ev = wiredMode && plant.skapEv ? plant.skapEv() : null;
      const wm = wiredMode && ev && !ev.plcOn && !plant.fault ? '⚠ PLS-en får ikke spenning i koblingen din (L+ og M).' : '';
      if (wiredMsg.textContent !== wm) wiredMsg.textContent = wm;
      if (tab === 'graf' && gView) gView.update(cpuMode === 'graf' ? gplc : null);
      if (tab === 'skap' && skapView) skapView.update({ ev, phys: P.skap.physOf(sc.skap, base), q: wiredMode && plant.skapQ ? plant.skapQ() : {} });
      requestAnimationFrame(frame);
    }
    function updLadder() {
      const on = loadedOk && plc.running && cpuMode === 'lad';
      refs.forEach(ref => {
        const V = plc.view[ref.n];
        ref.cells.forEach(cr => {
          const pin = on && V && V.pin[cr.r] ? !!V.pin[cr.r][cr.c] : false;
          const pout = on && V && V.pout[cr.r] ? !!V.pout[cr.r][cr.c] : false;
          cr.inn.forEach(e => e.classList.toggle('on', pin));
          cr.out.forEach(e => e.classList.toggle('on', pout));
          cr.sym.forEach(e => e.classList.toggle('on', cr.c === W ? pout : pout));
          if (cr.val && cr.val.a) {
            let t = cr.val.base;
            if (on && cr.val.kind === 'ctu') { const K = plc.counters[cr.val.a]; t += ' · CV ' + (K ? K.cv : 0); }
            else if (on) { const T = plc.timers[cr.val.a]; if (T && T.et > 0) t += ' · ' + EV.num(T.et, 3); }
            if (cr.val.el.textContent !== t) cr.val.el.textContent = t;
          }
        });
        ref.links.forEach(l => l.el.classList.toggle('on', on && V && V.pin[l.r] ? !!V.pin[l.r][l.c] : false));
      });
    }

    resetPlant();
    if (opts.prog && validProg(opts.prog)) {
      if (prog.networks.some(n => n.cells.some(r => r.some(c => c)))) EV.store.set(key + ':backup', clone(prog));
      prog = clone(opts.prog);
    }
    afterChange(); hist.length = 0; undoBtn.disabled = true;
    if (opts.prog) flash('Programmet fra lenken er lastet.' + (restoreBtn.hidden ? '' : ' Ditt eget kan hentes tilbake.'));
    requestAnimationFrame(frame);
  }

  /* ======================= Feilsøking i skapet ======================= */
  const lastFault = {};
  function faultPage(main, sc) {
    const list = P.faults[sc.id];
    let f; do { f = EV.rnd.pick(list); } while (f.id === lastFault[sc.id] && list.length > 1);
    lastFault[sc.id] = f.id;
    const fx = P.feil.applyFault(sc.skap, sc.skap.fasit, f), scF = Object.assign({}, sc, { skap: fx.sk });
    const sol = sc.solution(), plc = new P.PLC(clone({ networks: sol.networks, symbols: sol.symbols }), sc.io);
    let base, plant, updPlant = () => {}, simT = 0;
    main.append(el('section', { class: 'page-head' }, [
      el('p', { class: 'eyebrow' }, [el('a', { href: '#/pls', text: 'PLS' }), ' · ', el('a', { href: '#/pls/' + sc.id, text: sc.title }), ' · Feilsøking']),
      el('h1', { text: 'Feilsøk: ' + sc.title }),
      el('p', { class: 'lead', text: 'Anlegget er koblet som i fasiten, og PLS-programmet er riktig. Likevel er det en feil i skapet. Prøv anlegget, les lysdiodene på PLS-en, og mål deg fram til feilen med så få målinger som mulig.' })]));
    const root = el('div', { class: 'pls-page' });
    main.append(root);
    const plantSvg = S('svg', { class: 'pls-plant', role: 'img', 'aria-label': 'Anlegget. Trykk og hold knappene for å bruke dem.' });
    const extrasRow = el('div', { class: 'row pls-extras' }), faultMsg = el('div', { class: 'pls-fault', role: 'status' });
    const leds = {};
    const ledList = (pre, title) => el('div', { class: 'pls-io' }, [el('div', { class: 'pls-io-h', text: title })].concat(Array.from({ length: 8 }, (_, b) => {
      const a = pre + '0.' + b, led = el('span', { class: 'led ' + (pre === 'I' ? 'in' : 'out') });
      leds[a] = led;
      return el('div', { class: 'pls-io-row' }, [led, el('span', { class: 'pls-io-a', text: a }), el('span', { class: 'pls-io-n', text: P.nameOf(a, sc.io, sol.symbols) || '' })]);
    })));
    const clock = el('span', { class: 'pls-clock' });
    root.append(el('div', { class: 'pls-rig' }, [
      el('div', { class: 'figure pls-plant-fig' }, [el('h3', { text: 'Anlegget' }), el('div', { class: 'cap', text: 'Trykk og hold på knappene, her eller i skapet.' }), plantSvg, extrasRow, faultMsg]),
      el('div', { class: 'figure pls-cpu-fig' }, [el('div', { class: 'pls-cpu' }, [
        el('div', { class: 'pls-cpu-top' }, [el('b', { text: 'PLS · CPU' }), el('span', { class: 'pls-run' }, [el('span', { class: 'led run on' }), ' RUN'])]),
        el('div', { class: 'pls-io-grid' }, [ledList('I', 'Innganger'), ledList('Q', 'Utganger')])]),
        el('div', { class: 'pls-ctrl' }, [el('div', { class: 'row' }, [el('button', { type: 'button', class: 'btn ghost', onclick: () => resetPlant() }, 'Nullstill anlegg'), clock]),
          el('p', { class: 'small muted', text: 'Lysdiodene på inngangene viser hva PLS-en ser. Lysdiodene på utgangene viser hva programmet vil, ikke om det faktisk kommer spenning ut.' })])])]));
    function resetPlant() {
      base = sc.plant({ pos: 0.5 });
      plant = P.wire(scF, fx.wires, base);
      EV.clear(plantSvg); updPlant = sc.draw(plantSvg, plant);
      EV.clear(extrasRow);
      (sc.extras ? sc.extras(base) : []).forEach(x => {
        const b = el('button', { type: 'button', class: 'chip', 'aria-pressed': 'false' }, x.label);
        b.onclick = () => { x.set(!x.get()); b.classList.toggle('on', x.get()); b.setAttribute('aria-pressed', String(x.get())); };
        extrasRow.append(b);
      });
      plc.reset(); simT = 0;
    }
    resetPlant();
    const live = () => ({ ev: plant.skapEv(), phys: P.skap.physOf(fx.sk, base), trip: plant.skapSt().trip, q: plant.skapQ() });
    const fv = P.feilView({
      sc: scF, sk: fx.sk, wires: fx.wires, faults: list, fault: f, press: (k, v) => base.set(k, v), live,
      newJob: () => { EV.clear(main); faultPage(main, sc); window.scrollTo(0, 0); },
      note: 'Spenningsmåling gjøres mens anlegget går. Kontinuitetsmåling gjøres spenningsløst, med kontaktorene falt ut. Velg diagnosen når du er sikker.',
      situation: () => {
        const held = Object.keys(base.btn).filter(k => base.btn[k]).map(k => k + ' inne');
        const on = Object.keys(leds).filter(a => a[0] === 'Q' && plc.get(a)).map(a => a + ' på');
        return held.concat(on).join(', ') || 'i ro';
      },
      onSolved: n => { const d = EV.store.get('plsFeil', {}); const k = sc.id + ':' + f.id; d[k] = Math.min(d[k] || 99, n); EV.store.set('plsFeil', d); }
    });
    root.append(el('h2', { text: 'Skapet' }), fv.el);
    let last = performance.now(), acc = 0;
    (function frame(now) {
      if (!root.isConnected) return;
      acc += Math.min(0.25, (now - last) / 1000); last = now;
      let k = 0;
      while (acc >= P.SCAN && k < 150) {
        plc.scan(P.SCAN, plant.inputs());
        const out = {}; for (let b = 0; b < 8; b++) out['Q0.' + b] = plc.get('Q0.' + b);
        plant.step(P.SCAN, out); simT += P.SCAN; acc -= P.SCAN; k++;
      }
      if (k >= 150) acc = 0;
      updPlant();
      Object.keys(leds).forEach(a => leds[a].classList.toggle('on', plc.get(a)));
      clock.textContent = 'Tid ' + EV.num(simT, 3) + ' s';
      const fm = plant.fault ? '⚠ ' + plant.fault + ' Trykk «Nullstill anlegg».' : '';
      if (faultMsg.textContent !== fm) { faultMsg.textContent = fm; faultMsg.className = 'pls-fault' + (fm ? ' show' : ''); }
      fv.update(live());
      requestAnimationFrame(frame);
    })(last);
  }

  EV.pages = EV.pages || {};
  EV.pages.pls = function (main, parts) {
    const sc = parts[1] && P.scenarios.find(s => s.id === parts[1]);
    if (parts[1] === 'fri') return P.egen.freePage(main);
    if (parts[1] === 'lag') return P.egen.teacherPage(main);
    if (parts[1] === 'utkast') return taskPage(main, P.egen.utkast(), { extra: el('div', { class: 'callout note' }, [el('b', { text: 'Prøve av oppgaven din' }), el('p', {}, ['Slik ser eleven oppgaven. Lag gjerne løsningsforslaget her, og ', el('a', { href: '#/pls/lag', text: 'gå tilbake til lærermodus' }), ' for å hente det.'])]) });
    if (parts[1] === 'delt' && parts[2]) return P.egen.sharedPage(main, parts[2]);
    if (sc && parts[2] === 'feil' && P.faults && P.faults[sc.id]) faultPage(main, sc);
    else if (sc) taskPage(main, sc); else hub(main);
  };
  if (EV.pageNav) EV.pageNav.pls = 'pls';
  P.taskPage = taskPage;
  P.validProg = validProg;
})(window.EV);
