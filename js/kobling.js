/* Koblingsoppgaver: koble ledninger mellom klemmer på et brett.
   Koblingen sjekkes i alle bryterstillinger med union-find (hvilke klemmer henger sammen). */
(function (EV) {
  'use strict';
  const el = EV.el, svg = EV.svg, T = EV.sym.text;

  const COLORS = [
    { id: 'brun', name: 'Brun', c: '#8b5a2b' },
    { id: 'svart', name: 'Svart', c: '#2b2b2b' },
    { id: 'gra', name: 'Grå', c: '#8a8f98' },
    { id: 'bla', name: 'Blå', c: '#2f6fdb' },
    { id: 'gg', name: 'Gulgrønn', c: '#3fa34d' }
  ];
  const colorOf = id => COLORS.find(c => c.id === id) || COLORS[0];

  /* ---------- Komponenttyper ---------- */
  const box = (x, y, w, h) => svg('rect', { x: x - w / 2, y: y - h / 2, width: w, height: h, rx: 8, fill: 'var(--surface)', stroke: 'var(--ink)', 'stroke-width': 2 });
  const TYPES = {
    lamp: {
      terms: [['L', -28, 46], ['N', 0, 46], ['PE', 28, 46]],
      draw(g, x, y, st, info) {
        const glow = info.lit;
        g.append(svg('circle', { cx: x, cy: y, r: 24, fill: glow ? '#ffd23f' : 'var(--surface)', stroke: 'var(--ink)', 'stroke-width': 2, style: glow ? 'filter:drop-shadow(0 0 10px #ffd23f)' : null }),
          svg('path', { d: `M${x - 17},${y - 17} L${x + 17},${y + 17} M${x + 17},${y - 17} L${x - 17},${y + 17}`, stroke: 'var(--ink)', 'stroke-width': 2 }),
          T(x + 32, y - 14, 'Lampe', 'font-size:12px;fill:var(--muted)'));
      }
    },
    bryter: {
      terms: [['L', -18, 46], ['1', 18, 46]], states: 2,
      links: s => s ? [['L', '1']] : [],
      draw(g, x, y, st) {
        g.append(box(x, y, 70, 56), svg('circle', { cx: x - 18, cy: y + 12, r: 3, fill: 'var(--ink)' }), svg('circle', { cx: x + 18, cy: y + 12, r: 3, fill: 'var(--ink)' }),
          svg('line', { x1: x - 18, y1: y + 12, x2: st ? x + 18 : x + 12, y2: st ? y + 9 : y - 12, stroke: 'var(--ink)', 'stroke-width': 3, 'stroke-linecap': 'round' }),
          T(x, y - 14, st ? 'PÅ' : 'AV', 'font-size:11px;font-weight:700;fill:' + (st ? 'var(--good)' : 'var(--muted)'), 'middle'));
      }
    },
    veksel: {
      terms: [['1', -24, 46], ['L', 0, 46], ['2', 24, 46]], states: 2,
      links: s => [['L', s ? '2' : '1']],
      draw(g, x, y, st) {
        g.append(box(x, y, 76, 56), svg('circle', { cx: x, cy: y + 16, r: 3, fill: 'var(--ink)' }),
          svg('circle', { cx: x - 22, cy: y - 8, r: 3, fill: 'var(--ink)' }), svg('circle', { cx: x + 22, cy: y - 8, r: 3, fill: 'var(--ink)' }),
          T(x - 22, y - 14, '1', 'font-size:10px;fill:var(--muted)', 'middle'), T(x + 22, y - 14, '2', 'font-size:10px;fill:var(--muted)', 'middle'),
          svg('line', { x1: x, y1: y + 16, x2: st ? x + 22 : x - 22, y2: y - 8, stroke: 'var(--ink)', 'stroke-width': 3, 'stroke-linecap': 'round' }));
      }
    },
    kors: {
      terms: [['1', -33, 46], ['2', -11, 46], ['3', 11, 46], ['4', 33, 46]], states: 2,
      links: s => s ? [['1', '4'], ['2', '3']] : [['1', '3'], ['2', '4']],
      draw(g, x, y, st) {
        g.append(box(x, y, 96, 56));
        const px = { 1: x - 33, 2: x - 11, 3: x + 11, 4: x + 33 };
        (st ? [['1', '4'], ['2', '3']] : [['1', '3'], ['2', '4']]).forEach(([a, b], i) =>
          g.append(svg('path', { d: `M${px[a]},${y + 24} Q${(px[a] + px[b]) / 2},${y - 22 - i * 8} ${px[b]},${y + 24}`, fill: 'none', stroke: i ? 'var(--accent)' : 'var(--ink)', 'stroke-width': 2.5 })));
        g.append(T(x, y - 18, st ? 'krysset' : 'rett', 'font-size:10px;fill:var(--muted)', 'middle'));
      }
    },
    stikk: {
      terms: [['L', -24, 50], ['PE', 0, 50], ['N', 24, 50]],
      draw(g, x, y) {
        g.append(svg('rect', { x: x - 34, y: y - 34, width: 68, height: 68, rx: 14, fill: 'var(--surface)', stroke: 'var(--ink)', 'stroke-width': 2 }),
          svg('circle', { cx: x, cy: y, r: 24, fill: 'var(--surface-2)', stroke: 'var(--ink)', 'stroke-width': 1.5 }),
          svg('circle', { cx: x - 10, cy: y, r: 4, fill: 'var(--ink)' }), svg('circle', { cx: x + 10, cy: y, r: 4, fill: 'var(--ink)' }),
          svg('rect', { x: x - 3, y: y - 24, width: 6, height: 7, fill: '#3fa34d' }), svg('rect', { x: x - 3, y: y + 17, width: 6, height: 7, fill: '#3fa34d' }));
      }
    },
    motor: {
      terms: [['U1', -60, -50], ['V1', 0, -50], ['W1', 60, -50], ['W2', -60, 50], ['U2', 0, 50], ['V2', 60, 50], ['PE', 120, 0]],
      draw(g, x, y, st, info) {
        g.append(svg('rect', { x: x - 90, y: y - 76, width: 180, height: 152, rx: 10, fill: 'var(--surface-2)', stroke: 'var(--ink)', 'stroke-width': 2 }));
        [[-60, -50, 0, 50, 'U'], [0, -50, 60, 50, 'V'], [60, -50, -60, 50, 'W']].forEach(([a, b, c, d]) =>
          g.append(svg('line', { x1: x + a, y1: y + b, x2: x + c, y2: y + d, stroke: 'var(--muted)', 'stroke-width': 1.5, 'stroke-dasharray': '4 4' })));
        g.append(T(x, y + 4, info.motor || 'Klemmebrett', 'font-size:11px;font-weight:700;fill:var(--ink-2)', 'middle'));
      }
    }
  };

  /* ---------- Oppgavene ---------- */
  const SUP1 = ['L', 'N', 'PE'], SUP3 = ['L1', 'L2', 'L3', 'PE'];
  const TASKS = [
    { id: 'lys', title: 'Lysbryter', supply: SUP1, kind: 'lys',
      text: 'Koble en lampe med en enpolet bryter. Bryteren skal bryte fasen (L), og lampa skal jordes.',
      comps: [{ id: 'S1', type: 'bryter', x: 330, y: 300, name: 'Bryter' }, { id: 'LA', type: 'lamp', x: 600, y: 110 }],
      fasit: [['T.L', 'S1.L', 'brun'], ['S1.1', 'LA.L', 'svart'], ['T.N', 'LA.N', 'bla'], ['T.PE', 'LA.PE', 'gg']],
      why: 'Bryteren skal alltid bryte L. Bryter den N, står lampeholderen spenningsførende selv når lyset er av, og det er farlig å skifte pære.' },
    { id: 'trapp', title: 'Trappekobling', supply: SUP1, kind: 'lys',
      text: 'Lyset i en trapp skal kunne slås av og på fra både topp og bunn. Bruk to vekselbrytere.',
      comps: [{ id: 'A', type: 'veksel', x: 290, y: 310, name: 'Veksel A' }, { id: 'B', type: 'veksel', x: 520, y: 310, name: 'Veksel B' }, { id: 'LA', type: 'lamp', x: 620, y: 100 }],
      fasit: [['T.L', 'A.L', 'brun'], ['A.1', 'B.1', 'svart'], ['A.2', 'B.2', 'gra'], ['B.L', 'LA.L', 'brun'], ['T.N', 'LA.N', 'bla'], ['T.PE', 'LA.PE', 'gg']],
      why: 'De to ledningene mellom vekselbryterne heter korrespondenter. Felleskontakten (L) i den ene bryteren får fasen, og felleskontakten i den andre går til lampa.' },
    { id: 'kors', title: 'Korskobling', supply: SUP1, kind: 'lys',
      text: 'En gang med tre dører. Lyset skal kunne betjenes fra alle tre stedene. Bruk to vekselbrytere og en korsbryter.',
      comps: [{ id: 'A', type: 'veksel', x: 250, y: 320, name: 'Veksel A' }, { id: 'K', type: 'kors', x: 420, y: 320, name: 'Korsbryter' }, { id: 'B', type: 'veksel', x: 590, y: 320, name: 'Veksel B' }, { id: 'LA', type: 'lamp', x: 450, y: 100 }],
      fasit: [['T.L', 'A.L', 'brun'], ['A.1', 'K.1', 'svart'], ['A.2', 'K.2', 'gra'], ['K.3', 'B.1', 'svart'], ['K.4', 'B.2', 'gra'], ['B.L', 'LA.L', 'brun'], ['T.N', 'LA.N', 'bla'], ['T.PE', 'LA.PE', 'gg']],
      why: 'Korsbryteren står mellom korrespondentene og bytter om på dem. Med flere korsbrytere i serie kan du styre lyset fra så mange steder du vil.' },
    { id: 'stikk', title: 'Stikkontakter', supply: SUP1, kind: 'stikk',
      text: 'Koble to jordede stikkontakter på samme kurs. Kontakt B skal føres videre fra kontakt A.',
      comps: [{ id: 'A', type: 'stikk', x: 380, y: 180, name: 'Kontakt A' }, { id: 'B', type: 'stikk', x: 620, y: 180, name: 'Kontakt B' }],
      fasit: [['T.L', 'A.L', 'brun'], ['T.N', 'A.N', 'bla'], ['T.PE', 'A.PE', 'gg'], ['A.L', 'B.L', 'brun'], ['A.N', 'B.N', 'bla'], ['A.PE', 'B.PE', 'gg']],
      why: 'PE må være sammenhengende til hver kontakt. Ryker PE ved A, mister også B jordingen. Derfor skal PE aldri brytes, og den skal alltid være gulgrønn.' },
    { id: 'stjerne', title: 'Motor i stjerne', supply: SUP3, kind: 'motor', want: 'stjerne',
      text: 'Motoren har merkeskiltet 230/400 V. Nettet er 400 V mellom fasene. Koble motoren riktig på klemmebrettet, og husk PE.',
      comps: [{ id: 'M', type: 'motor', x: 470, y: 200, name: 'Motor' }],
      fasit: [['T.L1', 'M.U1', 'brun'], ['T.L2', 'M.V1', 'svart'], ['T.L3', 'M.W1', 'gra'], ['M.W2', 'M.U2', 'gra'], ['M.U2', 'M.V2', 'gra'], ['T.PE', 'M.PE', 'gg']],
      why: '230/400 V betyr at hver vikling tåler 230 V. I stjerne får viklingen faseverdien 400 V / √3 = 230 V. Lasken på W2–U2–V2 er stjernepunktet.' },
    { id: 'trekant', title: 'Motor i trekant', supply: SUP3, kind: 'motor', want: 'trekant',
      text: 'Nå har motoren merkeskiltet 400/690 V. Nettet er fortsatt 400 V. Koble den riktig.',
      comps: [{ id: 'M', type: 'motor', x: 470, y: 200, name: 'Motor' }],
      fasit: [['T.L1', 'M.U1', 'brun'], ['T.L2', 'M.V1', 'svart'], ['T.L3', 'M.W1', 'gra'], ['M.U1', 'M.W2', 'gra'], ['M.V1', 'M.U2', 'gra'], ['M.W1', 'M.V2', 'gra'], ['T.PE', 'M.PE', 'gg']],
      why: '400/690 V betyr at hver vikling tåler 400 V. I trekant ligger hver vikling rett mellom to faser og får 400 V. De tre loddrette laskene på klemmebrettet gir trekant.' }
  ];

  /* ---------- Analyse ---------- */
  function allTerms(task) {
    const out = task.supply.map(k => 'T.' + k);
    task.comps.forEach(c => TYPES[c.type].terms.forEach(t => out.push(c.id + '.' + t[0])));
    return out;
  }
  function switches(task) { return task.comps.filter(c => TYPES[c.type].states); }
  function netsFor(task, wires, state) {
    const parent = {};
    allTerms(task).forEach(t => { parent[t] = t; });
    const find = a => { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; };
    const union = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) parent[ra] = rb; };
    wires.forEach(w => union(w[0], w[1]));
    task.comps.forEach(c => { const ty = TYPES[c.type]; if (ty.links) ty.links(state[c.id] || 0).forEach(([a, b]) => union(c.id + '.' + a, c.id + '.' + b)); });
    return find;
  }
  function shortOf(task, find) {
    const s = task.supply;
    for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) {
      if (find('T.' + s[i]) !== find('T.' + s[j])) continue;
      const pair = s[i] + '–' + s[j];
      if (s[j] === 'PE' && s[i] === 'N') return 'N og PE er koblet sammen etter jordfeilbryteren. Den løser ut.';
      if (s[j] === 'PE') return 'Jordslutning ' + pair + '. Sikringen løser ut.';
      return 'Kortslutning ' + pair + '. Sikringen løser ut.';
    }
    return null;
  }
  function lampInfo(find) {
    const l = find('LA.L'), n = find('LA.N'), L = find('T.L'), N = find('T.N');
    return { lit: (l === L && n === N) || (l === N && n === L), swapped: l === N && n === L };
  }
  function motorInfo(find) {
    const ph = ['L1', 'L2', 'L3'];
    const phaseOf = t => { const r = find(t); const p = ph.find(k => find('T.' + k) === r); return p || null; };
    const W = [['U1', 'U2'], ['V1', 'V2'], ['W1', 'W2']].map(([a, b]) => [phaseOf('M.' + a), phaseOf('M.' + b), find('M.' + a), find('M.' + b)]);
    // Trekant: hver vikling mellom to ulike faser, og alle tre fasepar brukt
    if (W.every(w => w[0] && w[1] && w[0] !== w[1])) {
      const pairs = new Set(W.map(w => [w[0], w[1]].sort().join()));
      if (pairs.size === 3) return 'trekant';
    }
    // Stjerne: én ende på hver sin fase, de andre endene i et felles punkt uten fase
    const ends = W.map(w => (w[0] && !w[1]) ? { p: w[0], star: w[3] } : (!w[0] && w[1]) ? { p: w[1], star: w[2] } : null);
    if (ends.every(Boolean) && new Set(ends.map(e => e.p)).size === 3 && new Set(ends.map(e => e.star)).size === 1) return 'stjerne';
    return null;
  }
  function combos(sw) {
    const out = [];
    for (let m = 0; m < 1 << sw.length; m++) { const st = {}; sw.forEach((c, i) => { st[c.id] = (m >> i) & 1; }); out.push(st); }
    return out;
  }
  const stName = (sw, st) => sw.map(c => c.name + ' ' + (c.type === 'kors' ? (st[c.id] ? 'krysset' : 'rett') : c.type === 'veksel' ? 'stilling ' + (st[c.id] + 1) : (st[c.id] ? 'på' : 'av'))).join(', ');

  /** Sjekker hele koblingen. Gir en liste med punkter {ok, text} og en sannhetstabell for lysoppgaver. */
  function check(task, wires) {
    const items = [], sw = switches(task), all = combos(sw);
    const runs = all.map(st => { const f = netsFor(task, wires, st); return { st, f, short: shortOf(task, f) }; });
    const sh = runs.find(r => r.short);
    items.push(sh ? { ok: false, text: sh.short + (sw.length ? ' (når ' + stName(sw, sh.st) + ')' : '') } : { ok: true, text: 'Ingen kortslutning eller jordslutning.' });
    const f0 = runs[0].f;
    let table = null;
    if (task.kind === 'lys') {
      runs.forEach(r => { r.lamp = r.short ? { lit: false } : lampInfo(r.f); });
      const key = st => sw.map(c => st[c.id]).join('');
      const byKey = {}; runs.forEach(r => { byKey[key(r.st)] = r; });
      let toggleOk = true, bad = null;
      runs.forEach(r => sw.forEach(c => {
        const st2 = Object.assign({}, r.st, { [c.id]: 1 - r.st[c.id] });
        if (byKey[key(st2)].lamp.lit === r.lamp.lit) { toggleOk = false; bad = bad || c.name; }
      }));
      items.push(toggleOk ? { ok: true, text: sw.length > 1 ? 'Hver bryter slår lyset av og på, uansett hvordan de andre står.' : 'Bryteren slår lyset av og på.' }
        : { ok: false, text: runs.some(r => r.lamp.lit) ? bad + ' slår ikke alltid lyset av og på.' : 'Lampa lyser ikke i noen bryterstilling.' });
      const nOk = runs.every(r => r.f('LA.N') === r.f('T.N'));
      items.push(nOk ? { ok: true, text: 'Lampas N går rett til N. Bryterne bryter fasen.' }
        : { ok: false, text: runs.some(r => r.lamp.swapped || r.f('LA.N') === r.f('T.L')) ? 'Fasen går til lampas N-klemme. Bryterne skal bryte L, og lampas N skal gå rett til N.' : 'Lampas N-klemme er ikke koblet rett til N.' });
      items.push(f0('LA.PE') === f0('T.PE') ? { ok: true, text: 'Lampa er jordet.' } : { ok: false, text: 'Lampas PE-klemme er ikke koblet til PE.' });
      table = { head: sw.map(c => c.name).concat('Lampe'), rows: runs.map(r => sw.map(c => c.type === 'kors' ? (r.st[c.id] ? 'krysset' : 'rett') : c.type === 'veksel' ? String(r.st[c.id] + 1) : (r.st[c.id] ? 'på' : 'av')).concat(r.short ? 'kortslutning' : r.lamp.lit ? 'lyser' : 'av')) };
    } else if (task.kind === 'stikk') {
      task.comps.forEach(c => {
        const okL = f0(c.id + '.L') === f0('T.L'), okN = f0(c.id + '.N') === f0('T.N'), okPE = f0(c.id + '.PE') === f0('T.PE');
        const swapped = f0(c.id + '.L') === f0('T.N') && f0(c.id + '.N') === f0('T.L');
        items.push(okL && okN ? { ok: true, text: c.name + ': L og N er riktig.' } : { ok: false, text: c.name + (swapped ? ': L og N er byttet om.' : ': L og N er ikke koblet riktig.') });
        items.push(okPE ? { ok: true, text: c.name + ': jordet.' } : { ok: false, text: c.name + ': PE mangler. Kontakten er ikke jordet.' });
      });
      const viaA = wires.some(w => w.includes('B.L')) && !wires.some(w => w.includes('B.L') && w.includes('T.L'));
      if (!viaA && f0('B.L') === f0('T.L')) items.push({ ok: true, note: true, text: 'Tips: oppgaven ber deg føre B videre fra klemmene i A. Det gir én kabel fra tavla.' });
    } else if (task.kind === 'motor') {
      const kind = runs[0].short ? null : motorInfo(f0);
      if (kind === task.want) items.push({ ok: true, text: 'Motoren er koblet i ' + kind + '.' });
      else if (kind) items.push({ ok: false, text: 'Motoren er koblet i ' + kind + ', men den skal kobles i ' + task.want + '. ' + (kind === 'trekant' ? 'Viklingene får 400 V, men tåler bare 230 V. Motoren brenner.' : 'Viklingene får bare 230 V. Motoren gir for lite moment og trekker for mye strøm under last.') });
      else items.push({ ok: false, text: 'Motoren er ikke koblet ferdig i stjerne eller trekant.' });
      items.push(f0('M.PE') === f0('T.PE') ? { ok: true, text: 'Motoren er jordet.' } : { ok: false, text: 'Motorens PE-klemme er ikke koblet til PE.' });
    }
    // Fargekoder: gulgrønn bare for PE, og PE bare med gulgrønn
    const peNet = f0('T.PE');
    const ggWrong = wires.filter(w => w[2] === 'gg' && f0(w[0]) !== peNet).length;
    const peWrong = wires.filter(w => w[2] !== 'gg' && f0(w[0]) === peNet).length;
    items.push(!ggWrong && !peWrong ? { ok: true, text: 'Fargene er riktige: PE er gulgrønn, og gulgrønn brukes bare til PE.' }
      : { ok: false, text: ggWrong ? 'Gulgrønn leder er brukt til noe annet enn PE. Det er ikke lov.' : 'PE skal alltid være gulgrønn.' });
    if (task.supply.includes('N') && wires.some(w => f0(w[0]) === f0('T.N') && w[2] !== 'bla')) items.push({ ok: true, note: true, text: 'Tips: N skal normalt være blå.' });
    return { ok: items.every(i => i.ok), items, table };
  }

  /* ---------- Siden ---------- */
  function page(main) {
    main.appendChild(el('section', { class: 'page-head' }, [el('h1', { text: 'Koblingsoppgaver' }),
      el('p', { class: 'lead', html: 'Klikk på en klemme og så på en annen for å trekke en ledning. Klikk på en ledning for å fjerne den. Klikk på en bryter for å slå den om. Trykk <b>Sjekk koblingen</b> når du er ferdig.' })]));
    const w = el('div', { class: 'page-body' }); main.appendChild(w);
    const saved = EV.store.get('koblingWires', {});
    let task = TASKS[0], wires = [], sel = null, color = 'brun', state = {}, shown = false;
    const tabs = el('div', { class: 'chips' });
    const desc = el('div', { class: 'callout note' });
    const s = svg('svg', { viewBox: '0 0 760 420', class: 'fig kobling-board', role: 'img', 'aria-label': 'Koblingsbrett' });
    const g = svg('g'); s.appendChild(g);
    const status = el('p', { class: 'small muted' });
    const colorSeg = el('div', { class: 'seg' });
    const result = el('div');
    w.append(tabs, desc, el('div', { class: 'row' }, [el('b', { text: 'Ledningsfarge:' }), colorSeg]), s, status,
      el('div', { class: 'row no-print' }, [
        el('button', { type: 'button', class: 'btn', onclick: doCheck }, 'Sjekk koblingen'),
        el('button', { type: 'button', class: 'btn ghost', onclick: () => { wires = []; sel = null; shown = false; save(); draw(); EV.clear(result); } }, 'Fjern alle ledninger'),
        el('button', { type: 'button', class: 'btn ghost', onclick: () => { wires = task.fasit.map(x => x.slice()); sel = null; shown = true; save(); draw(); EV.clear(result); result.append(el('p', { class: 'small muted', text: 'Dette er ett løsningsforslag. Prøv bryterne, og prøv å forklare hvorfor det virker.' })); } }, 'Vis løsningsforslag')
      ]), result);

    function save() { saved[task.id] = wires; EV.store.set('koblingWires', saved); }
    function drawTabs() {
      const done = EV.store.get('kobling', { done: {} }).done;
      EV.clear(tabs);
      TASKS.forEach(t => tabs.append(el('button', { type: 'button', class: 'chip' + (t === task ? ' on' : ''), 'aria-pressed': t === task ? 'true' : 'false', onclick: () => setTask(t) }, (done[t.id] ? '✓ ' : '') + t.title)));
    }
    function drawColors() {
      EV.clear(colorSeg);
      COLORS.forEach(c => colorSeg.append(el('button', { type: 'button', 'aria-pressed': c.id === color ? 'true' : 'false', onclick: () => { color = c.id; drawColors(); } },
        [el('span', { class: 'swatch' + (c.id === 'gg' ? ' gg' : ''), style: { background: c.c } }), c.name])));
    }
    function setTask(t) {
      task = t; wires = (saved[t.id] || []).map(x => x.slice()); sel = null; state = {}; shown = false;
      desc.innerHTML = '<b>' + t.title + '</b><p>' + t.text + '</p>';
      EV.clear(result); drawTabs(); draw();
      if (location.hash !== '#/kobling/' + t.id) history.replaceState(null, '', '#/kobling/' + t.id);
    }
    function pos(term) {
      const [cid, k] = term.split('.');
      if (cid === 'T') { const i = task.supply.indexOf(k), n = task.supply.length; return [150, 210 + (i - (n - 1) / 2) * 60]; }
      const c = task.comps.find(x => x.id === cid), t = TYPES[c.type].terms.find(x => x[0] === k);
      return [c.x + t[1], c.y + t[2]];
    }
    function wirePath(a, b) {
      const [x1, y1] = pos(a), [x2, y2] = pos(b);
      if (!a.startsWith('T.') && a.split('.')[0] === b.split('.')[0] && Math.abs(y1 - y2) < 2) return `M${x1},${y1} Q${(x1 + x2) / 2},${y1 - 26} ${x2},${y2}`; // lask
      const sag = 30 + Math.hypot(x2 - x1, y2 - y1) * 0.12;
      return `M${x1},${y1} C${x1 + (a.startsWith('T.') ? sag : 0)},${y1 + (a.startsWith('T.') ? 0 : sag)} ${x2 + (b.startsWith('T.') ? sag : 0)},${y2 + (b.startsWith('T.') ? 0 : sag)} ${x2},${y2}`;
    }
    function draw() {
      EV.clear(g);
      const find = netsFor(task, wires, state), short = shortOf(task, find);
      const info = {};
      if (task.kind === 'lys') info.lit = !short && lampInfo(find).lit;
      if (task.kind === 'motor') { const k = short ? null : motorInfo(find); info.motor = k ? (k === 'stjerne' ? 'Stjerne (Y)' : 'Trekant (Δ)') : 'Klemmebrett'; }
      // Tavla
      const n = task.supply.length;
      g.append(svg('rect', { x: 20, y: 210 - n * 30 - 20, width: 130, height: n * 60 + 40, rx: 10, fill: 'var(--surface-2)', stroke: 'var(--ink)', 'stroke-width': 2 }),
        T(32, 210 - n * 30 - 2, task.supply.length > 3 ? 'Tavle 400 V TN' : 'Tavle 230 V', 'font-size:12px;font-weight:700'));
      task.supply.forEach(k => { const [x, y] = pos('T.' + k); g.append(T(x - 22, y + 5, k, 'font-weight:700;fill:' + (k === 'N' ? '#2f6fdb' : k === 'PE' ? '#3fa34d' : '#8b5a2b'), 'end')); });
      // Komponenter
      task.comps.forEach(c => {
        const ty = TYPES[c.type], cg = svg('g', ty.states ? { class: 'clickable', tabindex: 0, role: 'button', 'aria-label': 'Slå om ' + c.name } : {});
        ty.draw(cg, c.x, c.y, state[c.id] || 0, info);
        if (c.name && c.type !== 'motor') cg.append(T(c.x, c.y - (c.type === 'stikk' ? 42 : 36), c.name, 'font-size:12px;font-weight:700', 'middle'));
        if (ty.states) {
          const flip = () => { state[c.id] = 1 - (state[c.id] || 0); draw(); };
          cg.addEventListener('click', flip);
          cg.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
        }
        g.append(cg);
        ty.terms.forEach(t => { const [x, y] = pos(c.id + '.' + t[0]); g.append(T(x, (c.type === 'motor' && (t[2] < 0 || t[0] === 'PE')) || c.type === 'lamp' ? y - 13 : y + 24, t[0], 'font-size:11px;font-weight:700', 'middle')); });
      });
      // Ledninger
      wires.forEach((wr, i) => {
        const d = wirePath(wr[0], wr[1]), col = colorOf(wr[2]);
        const wg = svg('g', { class: 'wire-g' });
        wg.append(svg('path', { d, fill: 'none', stroke: 'var(--ink)', 'stroke-opacity': 0.4, 'stroke-width': 7 }),
          svg('path', { d, fill: 'none', stroke: col.c, 'stroke-width': 4, 'stroke-linecap': 'round' }));
        if (wr[2] === 'gg') wg.append(svg('path', { d, fill: 'none', stroke: '#f2d43d', 'stroke-width': 4, 'stroke-dasharray': '7 7' }));
        const hit = svg('path', { d, fill: 'none', stroke: 'transparent', 'stroke-width': 16, style: 'cursor:pointer' });
        hit.append(svg('title', { text: col.name + ' ledning – klikk for å fjerne' }));
        hit.addEventListener('click', () => { wires.splice(i, 1); shown = false; save(); draw(); });
        wg.append(hit); g.append(wg);
      });
      // Klemmer
      allTerms(task).forEach(term => {
        const [x, y] = pos(term);
        const c = svg('circle', { cx: x, cy: y, r: 8, class: 'klemme' + (sel === term ? ' sel' : ''), tabindex: 0, role: 'button', 'aria-label': 'Klemme ' + term.replace('T.', 'tavle ').replace('.', ' ') });
        const pick = () => {
          if (!sel) sel = term;
          else if (sel === term) sel = null;
          else {
            if (!wires.some(x => (x[0] === sel && x[1] === term) || (x[1] === sel && x[0] === term))) { wires.push([sel, term, color]); shown = false; }
            sel = null; save();
          }
          draw();
        };
        c.addEventListener('click', pick);
        c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
        g.append(c);
      });
      if (short) g.append(svg('rect', { x: 180, y: 8, width: 400, height: 30, rx: 8, fill: 'var(--bad)' }), T(380, 28, short, 'font-size:12px;font-weight:700;fill:#fff', 'middle'));
      status.textContent = sel ? 'Valgt klemme: ' + sel.replace('T.', 'tavle ').replace('.', ' ') + '. Klikk på klemmen du vil koble til.' : wires.length + ' ledning' + (wires.length === 1 ? '' : 'er') + '.';
    }
    function doCheck() {
      const r = check(task, wires);
      EV.clear(result);
      result.append(el('ul', { class: 'checklist' }, r.items.map(it => el('li', { class: it.note ? 'note' : it.ok ? 'ok' : 'bad', text: it.text }))));
      if (r.table) result.append(el('div', { class: 'table-wrap' }, el('table', {}, [el('thead', {}, el('tr', {}, r.table.head.map(h => el('th', { text: h })))),
        el('tbody', {}, r.table.rows.map(row => el('tr', {}, row.map(v => el('td', { text: v })))))])));
      if (r.ok) {
        if (!shown) { const st = EV.store.get('kobling', { done: {} }); st.done[task.id] = true; EV.store.set('kobling', st); }
        result.append(el('div', { class: 'callout tip' }, [el('b', { text: shown ? 'Løsningsforslaget er riktig koblet. Det teller ikke som løst før du kobler selv.' : 'Riktig koblet!' }), el('p', { text: task.why })]));
        drawTabs();
      }
    }
    document.addEventListener('keydown', function esc(e) { if (!document.body.contains(s)) { document.removeEventListener('keydown', esc); return; } if (e.key === 'Escape' && sel) { sel = null; draw(); } });
    drawColors();
    const want = (location.hash.split('/')[2] || '');
    setTask(TASKS.find(t => t.id === want) || TASKS[0]);
  }

  EV.pages = EV.pages || {};
  EV.pages.kobling = page;
  EV.koblingTasks = TASKS; // for tester
  EV.koblingCheck = check;
})(window.EV);
