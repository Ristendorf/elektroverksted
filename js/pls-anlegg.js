/* PLS-scenarioene: anlegg (fysikk og tegning), I/O-liste, krav med automatiske tester og løsningsforslag. */
(function (EV) {
  'use strict';
  const P = EV.PLS, W = P.W;

  /* Hjelper for løsningsforslag: rows = [{c: ['no:S1', 'nc:K2'], o: 'coil:K1'}], links = [[rad, kolonne], …] */
  function N(title, rows, links) {
    const net = P.emptyNet(rows.length);
    net.title = title;
    rows.forEach((row, r) => {
      (row.c || []).forEach((s, c) => { const [t, op] = s.split(':'); net.cells[r][c] = t === 'wire' ? { t } : { t, op }; });
      if (row.o) { const [t, op, x] = row.o.split(':'); net.cells[r][W] = { t, op }; if (t === 'ton' || t === 'tof') net.cells[r][W].pt = +x; if (t === 'ctu') net.cells[r][W].pv = +x; }
    });
    (links || []).forEach(([r, c]) => { net.links[r][c] = true; });
    return net;
  }
  const S = (tag, attrs, kids) => EV.svg(tag, attrs, kids);
  const B = c => w => w.concat(c || 'mbla');
  /* Forsyning til PLS-en: CPU, felles for inngangene og forsyning til utgangene */
  const SUPPLY = [['G1.+', 'A1.L+'], ['G1.-', 'A1.M'], ['A1.M', 'A1.1M'], ['G1.+', 'A1.3L+'], ['G1.-', 'A1.3M']].map(B());
  const PLC_DEVS = [{ id: 'G1', type: 'psu', x: 110, y: 230, name: 'G1' }, { id: 'A1', type: 'plc', x: 560, y: 300, name: 'A1 PLS' }];
  const SKAP_HELP = '<p>Klikk på en klemme og så på en annen for å trekke en ledning. Klikk på en ledning for å fjerne den. Når du velger <b>Min kobling</b> ved PLS-en over, går anlegget gjennom ledningene dine. Da blir klemmene røde på +24 V og blå på 0 V.</p>';
  const T = (x, y, t, style, anchor) => S('text', { x, y, text: t, style: style || 'font-size:12px', 'text-anchor': anchor || null });

  /** Trykknapp i tegningen. Holdes inne så lenge pekeren er nede (minst 0,25 s). */
  function button(g, x, y, label, color, name, plant, sub) {
    const b = S('g', { class: 'pls-btn', tabindex: 0, role: 'button', 'aria-label': label });
    const cap = S('circle', { cx: x, cy: y, r: 17, fill: color, stroke: 'var(--ink)', 'stroke-width': 2 });
    b.append(S('circle', { cx: x, cy: y, r: 21, fill: 'var(--surface-2)', stroke: 'var(--ink)', 'stroke-width': 1.5 }), cap, T(x, y + 36, label, 'font-size:11px;font-weight:700', 'middle'));
    if (sub) b.append(T(x, y + 49, sub, 'font-size:10px;fill:var(--muted)', 'middle'));
    let t0 = 0, timer = null;
    const down = e => { e.preventDefault(); clearTimeout(timer); t0 = performance.now(); plant.set(name, true); };
    const up = () => { const held = performance.now() - t0; clearTimeout(timer); timer = setTimeout(() => plant.set(name, false), Math.max(0, 250 - held)); };
    b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up); b.addEventListener('pointerleave', () => { if (plant.btn[name]) up(); });
    b.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) down(e); });
    b.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') up(); });
    g.append(b);
    return () => { cap.setAttribute('transform', plant.btn[name] ? `translate(0,2)` : ''); cap.setAttribute('opacity', plant.btn[name] ? 0.7 : 1); };
  }

  /* =====================================================================
     1. Lampe med på- og av-knapp (oppvarming)
     ===================================================================== */
  P.scenarios.push({
    id: 'lampe', title: 'Lampe med på og av', level: 'Oppvarming',
    blurb: 'Én knapp tenner, én slukker. Lær å bruke Sett og Tilbakestill, og hvordan en NC-knapp ser ut i programmet.',
    task: `<p>En lampe skal tennes med et kort trykk på <b>S1 På</b> og slukkes med <b>S2 Av</b>. Lampa skal bli stående på når du slipper S1.</p>
      <p>S2 er en <b>NC-knapp</b> (brytekontakt). Den gir 1 på inngangen når den <i>ikke</i> er trykket, og 0 når du trykker. Det er vanlig for stoppknapper: blir ledningen kuttet, oppfører det seg som om du trykket stopp.</p>`,
    io: [
      { addr: 'I0.0', name: 'S1_Paa', comment: 'Trykknapp På, NO (1 når trykket)' },
      { addr: 'I0.1', name: 'S2_Av', comment: 'Trykknapp Av, NC (0 når trykket)' },
      { addr: 'Q0.0', name: 'H1_Lampe', comment: 'Lampe' }
    ],
    plant() {
      return {
        btn: { S1: false, S2: false }, fault: null, lamp: false,
        set(k, v) { this.btn[k] = v; },
        inputs() { return { 'I0.0': this.btn.S1, 'I0.1': !this.btn.S2 }; },
        step(dt, out) { this.lamp = !!out['Q0.0']; }
      };
    },
    draw(svg, plant) {
      svg.setAttribute('viewBox', '90 40 440 200');
      const g = S('g'); svg.append(g);
      const glow = S('circle', { cx: 170, cy: 120, r: 70, fill: '#ffd23f', opacity: 0 });
      const bulb = S('circle', { cx: 170, cy: 120, r: 40, stroke: 'var(--ink)', 'stroke-width': 3 });
      g.append(glow, bulb, S('path', { d: 'M142,92 L198,148 M198,92 L142,148', stroke: 'var(--ink)', 'stroke-width': 3 }), T(170, 196, 'H1 Lampe', 'font-weight:700', 'middle'), T(170, 212, 'Q0.0', 'font-size:11px;fill:var(--muted)', 'middle'));
      g.append(S('rect', { x: 340, y: 60, width: 170, height: 170, rx: 12, fill: 'var(--surface-2)', stroke: 'var(--ink)', 'stroke-width': 2 }), T(425, 84, 'Betjeningspanel', 'font-size:12px;font-weight:700', 'middle'));
      const u1 = button(g, 385, 140, 'S1 På', '#2fa35a', 'S1', plant, 'NO · I0.0'), u2 = button(g, 465, 140, 'S2 Av', '#d4372c', 'S2', plant, 'NC · I0.1');
      return () => { u1(); u2(); bulb.setAttribute('fill', plant.lamp ? '#ffe680' : 'var(--surface)'); glow.setAttribute('opacity', plant.lamp ? 0.35 : 0); };
    },
    skap: {
      view: '0 0 900 560',
      intro: '<p>Koble opp styrestrømmen: likeretteren G1 gir 24 V DC. PLS-en trenger forsyning til CPU-en (L+ og M), felles 0 V for inngangene (1M) og forsyning til utgangene (3L+ og 3M).</p><p>Knappene har både en NC-kontakt (11–12) og en NO-kontakt (13–14). Velg riktig kontakt for hver knapp.</p>' + SKAP_HELP,
      devices: PLC_DEVS.concat([
        { id: 'S1', type: 'btn', x: 380, y: 110, name: 'S1 På', color: '#2fa35a', press: 'S1', act: p => p.btn.S1 },
        { id: 'S2', type: 'btn', x: 480, y: 110, name: 'S2 Av', color: '#d4372c', press: 'S2', act: p => p.btn.S2 },
        { id: 'H1', type: 'lamp24', x: 470, y: 480, name: 'H1 Lampe' }]),
      inputs: [{ addr: 'I0.0', dev: 'S1' }, { addr: 'I0.1', dev: 'S2', nc: true, why: 'Med NC slukker lampa også hvis ledningen til av-knappen ryker.' }],
      outputs: [{ addr: 'Q0.0', dev: 'H1' }],
      drive: ev => ({ 'Q0.0': !!ev.lamps.H1 }),
      fasit: SUPPLY.concat([['G1.+', 'S1.13'], ['S1.14', 'A1.I0.0'], ['S1.13', 'S2.11'], ['S2.12', 'A1.I0.1'], ['A1.Q0.0', 'H1.X1'], ['H1.X2', 'A1.3M']].map(B())),
      why: 'Utgangen gir +24 V til lampa, og lampa går tilbake til 0 V. Av-knappen er koblet med NC-kontakten, så I0.1 er 1 helt til noen trykker.'
    },
    tests: [
      { title: 'Et kort trykk på S1 tenner lampa, og den blir stående på', run(s) {
        s.run(0.5); if (s.q('Q0.0')) return 'Lampa lyser før noen har trykket. Tips: S2 er NC og gir 1 på I0.1 når den ikke er trykket.';
        s.press('S1', 0.3); s.run(2);
        if (!s.q('Q0.0')) return 'Lampa lyste ikke 2 s etter trykket. Den må holde seg på når du slipper knappen (Sett, eller selvhold).';
      } },
      { title: 'S2 slukker lampa', run(s) {
        s.press('S1', 0.3); s.run(0.5);
        if (!s.q('Q0.0')) return 'Lampa tente ikke på S1 (se første krav).';
        s.press('S2', 0.3); s.run(1);
        if (s.q('Q0.0')) return 'Lampa lyser fortsatt etter trykk på S2. Husk: når S2 trykkes, blir I0.1 = 0.';
      } },
      { title: 'Trykker du begge samtidig, skal lampa være av (av har prioritet)', run(s) {
        s.press('S1', 0.3); s.run(0.3);
        if (!s.q('Q0.0')) return 'Lampa tente ikke på S1 (se første krav).';
        s.plant.set('S2', true); s.run(0.3); s.plant.set('S1', true); s.run(0.5);
        if (s.q('Q0.0')) return 'Lampa lyser mens begge knappene er inne. Nettverket som slukker må komme etter nettverket som tenner (siste nettverk vinner).';
        s.plant.set('S1', false); s.plant.set('S2', false); s.run(0.3);
      } }
    ],
    solution() {
      return { symbols: [], networks: [N('Tenn lampa', [{ c: ['no:S1_Paa'], o: 'set:H1_Lampe' }]), N('Slukk lampa – S2 er NC, så den gir 0 når den trykkes', [{ c: ['nc:S2_Av'], o: 'reset:H1_Lampe' }])] };
    }
  });

  /* =====================================================================
     2. Garasjeport
     ===================================================================== */
  const TRAVEL = 8; // sekunder fra helt nede til helt oppe
  P.scenarios.push({
    id: 'garasje', title: 'Garasjeport', level: 'Middels',
    blurb: 'Opp, ned og stopp med endebrytere, fotocelle som snur porten, og lys med etterlys.',
    task: `<p>Programmer en garasjeport. Motoren styres av to kontaktorer: <b>K1</b> kjører porten opp og <b>K2</b> kjører den ned.</p>
      <ul><li>Et kort trykk på <b>S1 Opp</b> eller <b>S2 Ned</b> starter porten. Den skal fortsette til endebryteren.</li>
      <li><b>S0 Stopp</b> stopper porten med en gang.</li><li>K1 og K2 må aldri være på samtidig.</li>
      <li>Bryter noen <b>fotocella</b> mens porten går ned, skal den stoppe og kjøre helt opp igjen. Porten skal heller ikke starte nedover når fotocella er brutt.</li>
      <li><b>Lyset</b> skal tennes når porten går, og slukke 30 s etter at den har stoppet.</li></ul>
      <p>Stoppknappen og endebryterne er <b>NC</b>: de gir 1 i normalstilling og 0 når de påvirkes. Fotocella gir 1 når strålen er fri.</p>`,
    io: [
      { addr: 'I0.0', name: 'S1_Opp', comment: 'Trykknapp Opp, NO' },
      { addr: 'I0.1', name: 'S2_Ned', comment: 'Trykknapp Ned, NO' },
      { addr: 'I0.2', name: 'S0_Stopp', comment: 'Trykknapp Stopp, NC (0 når trykket)' },
      { addr: 'I0.3', name: 'B1_Oppe', comment: 'Endebryter oppe, NC (0 når porten er helt oppe)' },
      { addr: 'I0.4', name: 'B2_Nede', comment: 'Endebryter nede, NC (0 når porten er helt nede)' },
      { addr: 'I0.5', name: 'B3_Fotocelle', comment: 'Fotocelle, 1 når strålen er fri' },
      { addr: 'Q0.0', name: 'K1_Opp', comment: 'Kontaktor motor opp' },
      { addr: 'Q0.1', name: 'K2_Ned', comment: 'Kontaktor motor ned' },
      { addr: 'Q0.2', name: 'H1_Lys', comment: 'Lys i garasjen' }
    ],
    plant(o) {
      o = o || {};
      return {
        pos: o.pos != null ? o.pos : 0, person: !!o.person, car: false, btn: { S1: false, S2: false, S0: false }, fault: null, stall: 0, up: false, dn: false, lamp: false,
        set(k, v) { if (k in this.btn) this.btn[k] = v; else this[k] = v; },
        inputs() {
          return { 'I0.0': this.btn.S1, 'I0.1': this.btn.S2, 'I0.2': !this.btn.S0, 'I0.3': this.pos < 0.97, 'I0.4': this.pos > 0.03, 'I0.5': !(this.person || this.car) };
        },
        step(dt, out) {
          this.up = !!out['Q0.0']; this.dn = !!out['Q0.1']; this.lamp = !!out['Q0.2'];
          if (this.fault) return;
          if (this.up && this.dn) { this.fault = 'K1 og K2 var på samtidig. Det gir kortslutning mellom to faser i hovedstrømmen, og sikringen løste ut.'; return; }
          let p = this.pos + ((this.up ? 1 : 0) - (this.dn ? 1 : 0)) * dt / TRAVEL;
          if (this.car && this.dn && p < 0.42) { p = 0.42; this.fault = 'Porten kjørte ned i bilen!'; }
          if (p > 1) { p = 1; this.stall += dt; } else if (p < 0) { p = 0; this.stall += dt; } else this.stall = 0;
          if (this.stall > 0.4) this.fault = 'Motoren kjørte porten mot endestoppet, og motorvernet løste ut. Endebryteren skal stoppe motoren.';
          this.pos = p;
        }
      };
    },
    draw(svg, plant) {
      svg.setAttribute('viewBox', '0 0 560 340');
      const g = S('g'); svg.append(g);
      const X0 = 110, X1 = 370, Y0 = 90, Y1 = 300, H = Y1 - Y0;
      g.append(S('rect', { x: 40, y: 40, width: 400, height: 260, fill: 'var(--surface-2)', stroke: 'var(--ink)', 'stroke-width': 2 }),
        S('path', { d: 'M30,44 L240,8 L450,44', fill: 'none', stroke: 'var(--ink)', 'stroke-width': 3 }),
        S('rect', { x: X0, y: Y0, width: X1 - X0, height: H, fill: '#1b1e24' }), S('line', { x1: 10, y1: Y1, x2: 450, y2: Y1, stroke: 'var(--ink)', 'stroke-width': 3 }));
      const cone = S('path', { d: `M${(X0 + X1) / 2 - 10},${Y0 + 14} L${X0 + 20},${Y1} L${X1 - 20},${Y1} L${(X0 + X1) / 2 + 10},${Y0 + 14} Z`, fill: '#ffd23f', opacity: 0 });
      const lampC = S('circle', { cx: (X0 + X1) / 2, cy: Y0 + 10, r: 8, stroke: '#888', 'stroke-width': 1.5 });
      g.append(cone, lampC);
      const car = S('g', { opacity: 0 }, [S('path', { d: `M${X0 + 40},${Y1 - 12} L${X0 + 40},${Y1 - 40} L${X0 + 80},${Y1 - 44} L${X0 + 105},${Y1 - 78} L${X1 - 95},${Y1 - 78} L${X1 - 60},${Y1 - 44} L${X1 - 30},${Y1 - 40} L${X1 - 30},${Y1 - 12} Z`, fill: '#c0392b', stroke: 'var(--ink)', 'stroke-width': 2 }),
        S('circle', { cx: X0 + 75, cy: Y1 - 12, r: 13, fill: '#222' }), S('circle', { cx: X1 - 65, cy: Y1 - 12, r: 13, fill: '#222' })]);
      const person = S('g', { opacity: 0, stroke: '#ffcf99', 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round' }, [
        S('circle', { cx: 240, cy: Y1 - 98, r: 11, fill: '#ffcf99' }), S('path', { d: `M240,${Y1 - 86} L240,${Y1 - 40} M240,${Y1 - 40} L226,${Y1 - 2} M240,${Y1 - 40} L254,${Y1 - 2} M240,${Y1 - 72} L222,${Y1 - 50} M240,${Y1 - 72} L258,${Y1 - 50}` })]);
      g.append(car, person);
      const door = S('g');
      g.append(door);
      // Fotocelle
      const beam = S('line', { x1: X0 - 4, y1: Y1 - 22, x2: X1 + 4, y2: Y1 - 22, stroke: '#ff4d4d', 'stroke-width': 1.5, 'stroke-dasharray': '6 5' });
      g.append(beam, S('rect', { x: X0 - 18, y: Y1 - 30, width: 14, height: 16, fill: 'var(--surface)', stroke: 'var(--ink)' }), S('rect', { x: X1 + 4, y: Y1 - 30, width: 14, height: 16, fill: 'var(--surface)', stroke: 'var(--ink)' }), T(X1 + 22, Y1 - 18, 'B3', 'font-size:11px;font-weight:700'));
      // Endebrytere
      const lim = (y, name) => { const led = S('circle', { cx: X1 + 20, cy: y, r: 5, stroke: 'var(--ink)' }); g.append(S('rect', { x: X1 + 4, y: y - 8, width: 28, height: 16, rx: 3, fill: 'var(--surface)', stroke: 'var(--ink)' }), led, T(X1 + 36, y + 4, name, 'font-size:11px;font-weight:700')); return led; };
      const ledB1 = lim(Y0 + 8, 'B1 oppe'), ledB2 = lim(Y1 - 50, 'B2 nede');
      // Motor og kontaktorer
      const mot = S('rect', { x: (X0 + X1) / 2 - 40, y: 52, width: 80, height: 26, rx: 5, stroke: 'var(--ink)', 'stroke-width': 2 });
      const arrow = T((X0 + X1) / 2, 70, '', 'font-size:15px;font-weight:800', 'middle');
      g.append(mot, arrow, T((X0 + X1) / 2 - 46, 70, 'M', 'font-size:12px;font-weight:700', 'end'));
      // Betjeningspanel
      g.append(S('rect', { x: 462, y: 60, width: 86, height: 250, rx: 12, fill: 'var(--surface-2)', stroke: 'var(--ink)', 'stroke-width': 2 }));
      const u = [button(g, 505, 110, 'S1 Opp', '#2fa35a', 'S1', plant, 'I0.0'), button(g, 505, 185, 'S2 Ned', '#3b4250', 'S2', plant, 'I0.1'), button(g, 505, 260, 'S0 Stopp', '#d4372c', 'S0', plant, 'NC · I0.2')];
      const faultBox = S('g');
      g.append(faultBox);
      return () => {
        u.forEach(f => f());
        EV.clear(door);
        const hb = Y0 + H * (1 - plant.pos);
        door.append(S('rect', { x: X0, y: Y0, width: X1 - X0, height: hb - Y0, fill: '#c9ced6', stroke: 'var(--ink)', 'stroke-width': 2 }));
        for (let y = hb - 30; y > Y0; y -= 30) door.append(S('line', { x1: X0, y1: y, x2: X1, y2: y, stroke: '#8d949c', 'stroke-width': 1.5 }));
        door.append(S('rect', { x: (X0 + X1) / 2 - 18, y: hb - 16, width: 36, height: 6, rx: 3, fill: '#555' }));
        const blocked = plant.person || plant.car;
        beam.setAttribute('stroke-dasharray', blocked ? '2 10' : '6 5'); beam.setAttribute('opacity', blocked ? 0.5 : 1);
        car.setAttribute('opacity', plant.car ? 1 : 0); person.setAttribute('opacity', plant.person ? 1 : 0);
        ledB1.setAttribute('fill', plant.pos >= 0.97 ? '#4cc27d' : 'var(--surface)'); ledB2.setAttribute('fill', plant.pos <= 0.03 ? '#4cc27d' : 'var(--surface)');
        lampC.setAttribute('fill', plant.lamp ? '#ffe680' : '#444'); cone.setAttribute('opacity', plant.lamp ? 0.18 : 0);
        mot.setAttribute('fill', plant.up || plant.dn ? 'color-mix(in oklab, #4cc27d 40%, var(--surface))' : 'var(--surface)');
        arrow.textContent = plant.up && plant.dn ? '⚡' : plant.up ? '▲ K1' : plant.dn ? '▼ K2' : '';
        EV.clear(faultBox);
        if (plant.fault) faultBox.append(S('rect', { x: 20, y: 306, width: 520, height: 30, rx: 8, fill: 'var(--bad)' }), T(280, 326, plant.fault.length > 80 ? plant.fault.slice(0, plant.fault.indexOf('.') + 1) : plant.fault, 'font-size:12px;font-weight:700;fill:#fff', 'middle'));
      };
    },
    extras(plant) {
      return [
        { label: 'Person i porten', get: () => plant.person, set: v => { plant.person = v; } },
        { label: 'Bil i porten', get: () => plant.car, set: v => { if (v && plant.pos < 0.5) return 'Porten må være mer enn halvveis oppe før bilen kan kjøre inn.'; plant.car = v; } }
      ];
    },
    skap: {
      view: '0 0 900 790',
      intro: '<p>Koble opp skapet til garasjeporten. Du kan ta én del om gangen: velg <b>Styrestrøm 24 V</b> (hovedstrømmen er da ferdig koblet) eller <b>Hovedstrøm 400 V</b> (styrestrømmen er da ferdig koblet), eller koble <b>hele skapet</b>.</p><ul><li>Knappene og endebryterne har både NC (11–12) og NO (13–14). Stopp og endebrytere skal være NC.</li><li>Fotocella B3 er en PNP-giver med tre ledere: BN til +24 V, BU til 0 V og signalet på BK.</li><li>Kontaktorene har spole (A1–A2), hovedkontakter (1–2, 3–4, 5–6) og hjelpekontakter (13–14 NO, 21–22 NC). Forrigle K1 og K2 mot hverandre med hjelpekontaktene.</li><li>Hovedstrømmen skal gå gjennom motorvernet Q1. K2 skal bytte om to faser, så motoren går motsatt vei.</li></ul>' + SKAP_HELP,
      devices: PLC_DEVS.concat([
        { id: 'S1', type: 'btn', x: 330, y: 110, name: 'S1 Opp', color: '#2fa35a', press: 'S1', act: p => p.btn.S1 },
        { id: 'S2', type: 'btn', x: 420, y: 110, name: 'S2 Ned', color: '#3b4250', press: 'S2', act: p => p.btn.S2 },
        { id: 'S0', type: 'btn', x: 510, y: 110, name: 'S0 Stopp', color: '#d4372c', press: 'S0', act: p => p.btn.S0 },
        { id: 'B1', type: 'lim', x: 620, y: 110, name: 'B1 Oppe', act: p => p.pos >= 0.97 },
        { id: 'B2', type: 'lim', x: 710, y: 110, name: 'B2 Nede', act: p => p.pos <= 0.03 },
        { id: 'B3', type: 'photo', x: 810, y: 110, name: 'B3 Fotocelle', act: p => p.person || p.car },
        { id: 'L', type: 'net3', x: 90, y: 330, name: '400 V TN-S' },
        { id: 'Q1', type: 'mv', x: 240, y: 420, name: 'Q1' },
        { id: 'K1', type: 'cont', x: 430, y: 520, name: 'K1 Opp' },
        { id: 'K2', type: 'cont', x: 620, y: 520, name: 'K2 Ned' },
        { id: 'H1', type: 'lamp24', x: 800, y: 520, name: 'H1 Lys' },
        { id: 'M1', type: 'motor', x: 530, y: 720, name: 'M1 Portmotor' }]),
      inputs: [{ addr: 'I0.0', dev: 'S1' }, { addr: 'I0.1', dev: 'S2' }, { addr: 'I0.2', dev: 'S0', nc: true, why: 'Med NC stopper porten også hvis ledningen til stoppknappen ryker.' },
        { addr: 'I0.3', dev: 'B1', nc: true, why: 'Med NC stopper motoren også hvis ledningen til endebryteren ryker, i stedet for å kjøre porten i endestoppet.' }, { addr: 'I0.4', dev: 'B2', nc: true, why: 'Med NC stopper motoren også hvis ledningen til endebryteren ryker.' }, { addr: 'I0.5', dev: 'B3', nc: true }],
      outputs: [{ addr: 'Q0.0', dev: 'K1' }, { addr: 'Q0.1', dev: 'K2' }, { addr: 'Q0.2', dev: 'H1' }],
      interlock: [['K1', 'K2']],
      motorDir: { K1: 1, K2: -1 },
      drive: ev => ({ 'Q0.0': ev.motor > 0, 'Q0.1': ev.motor < 0, 'Q0.2': !!ev.lamps.H1 }),
      fasit: SUPPLY.concat([
        ['G1.+', 'S1.13'], ['S1.14', 'A1.I0.0'], ['S1.13', 'S2.13'], ['S2.14', 'A1.I0.1'], ['S2.13', 'S0.11'], ['S0.12', 'A1.I0.2'],
        ['S0.11', 'B1.11'], ['B1.12', 'A1.I0.3'], ['B1.11', 'B2.11'], ['B2.12', 'A1.I0.4'], ['B2.11', 'B3.BN'], ['B3.BU', 'G1.-'], ['B3.BK', 'A1.I0.5'],
        ['A1.Q0.0', 'K2.21'], ['K2.22', 'K1.A1'], ['K1.A2', 'A1.3M'], ['A1.Q0.1', 'K1.21'], ['K1.22', 'K2.A1'], ['K2.A2', 'K1.A2'], ['A1.Q0.2', 'H1.X1'], ['H1.X2', 'K2.A2']].map(B()),
        [['L.L1', 'Q1.1'], ['Q1.2', 'K1.1'], ['K1.1', 'K2.1'], ['K1.2', 'M1.U'], ['K2.6', 'M1.U']].map(B('brun')),
        [['L.L2', 'Q1.3'], ['Q1.4', 'K1.3'], ['K1.3', 'K2.3'], ['K1.4', 'M1.V'], ['K2.4', 'M1.V']].map(B('svart')),
        [['L.L3', 'Q1.5'], ['Q1.6', 'K1.5'], ['K1.5', 'K2.5'], ['K1.6', 'M1.W'], ['K2.2', 'M1.W']].map(B('gra')),
        [['L.PE', 'M1.PE', 'gg']]),
      why: 'Forriglingen sitter nå to steder: i programmet og i hardware med NC-hjelpekontaktene. Henger K1 seg opp (sveiset kontakt), kan K2 likevel ikke trekke. K2 bytter L1 og L3, så motoren går motsatt vei.'
    },
    tests: [
      { title: 'Kort trykk på S1: porten går helt opp og stopper ved endebryteren B1', start: { pos: 0 }, run(s) {
        s.press('S1', 0.3); s.run(1);
        if (!s.q('Q0.0')) return s.plant.pos > 0.005 ? 'Porten stoppet da S1 ble sluppet. K1 trenger selvhold.' : 'K1 slo ikke inn da S1 ble trykket. Husk at S0 og endebryterne er NC.';
        s.run(TRAVEL + 1);
        if (s.plant.pos < 0.97) return 'Porten kom ikke helt opp.';
        if (s.q('Q0.0')) return 'K1 er fortsatt på når porten er oppe. Endebryteren B1 (I0.3) skal stoppe den.';
      } },
      { title: 'Kort trykk på S2: porten går helt ned og stopper ved endebryteren B2', start: { pos: 1 }, run(s) {
        s.press('S2', 0.3); s.run(1);
        if (!s.q('Q0.1')) return s.plant.pos < 0.995 ? 'Porten stoppet da S2 ble sluppet. K2 trenger selvhold.' : 'K2 slo ikke inn da S2 ble trykket.';
        s.run(TRAVEL + 1);
        if (s.plant.pos > 0.03) return 'Porten kom ikke helt ned.';
        if (s.q('Q0.1')) return 'K2 er fortsatt på når porten er nede. Endebryteren B2 (I0.4) skal stoppe den.';
      } },
      { title: 'S0 Stopp stopper porten med en gang, både opp og ned', start: { pos: 0 }, run(s) {
        s.press('S1', 0.3); s.run(2);
        if (s.plant.pos < 0.1) return 'Porten gikk ikke opp (sjekk kravet om S1 først).';
        s.press('S0', 0.3);
        let p = s.plant.pos; s.run(2);
        if (s.q('Q0.0') || Math.abs(s.plant.pos - p) > 0.01) return 'Porten stoppet ikke på vei opp da S0 ble trykket.';
        s.press('S2', 0.3); s.run(1);
        if (!s.q('Q0.1')) return 'Porten gikk ikke ned igjen etter stopp.';
        s.press('S0', 0.3);
        p = s.plant.pos; s.run(2);
        if (s.q('Q0.1') || Math.abs(s.plant.pos - p) > 0.01) return 'Porten stoppet ikke på vei ned da S0 ble trykket.';
      } },
      { title: 'K1 og K2 er aldri på samtidig, selv om du trykker begge knappene', start: { pos: 0.5 }, run(s) {
        const seen = {}, watch = o => { if (o['Q0.0']) seen.up = 1; if (o['Q0.1']) seen.dn = 1; return o['Q0.0'] && o['Q0.1'] ? 'K1 og K2 var på samtidig. Bruk en NC-kontakt for den andre kontaktoren i hvert nettverk (forrigling).' : null; };
        s.plant.set('S1', true); s.plant.set('S2', true); s.run(0.4, watch); s.plant.set('S1', false); s.plant.set('S2', false); s.run(1, watch);
        s.press('S0', 0.3, watch); s.press('S1', 0.3, watch); s.run(0.5, watch); s.press('S2', 0.3, watch); s.run(0.5, watch);
        s.press('S0', 0.3, watch); s.press('S2', 0.3, watch); s.run(0.5, watch); s.press('S1', 0.3, watch); s.run(0.5, watch);
        if (!seen.up || !seen.dn) return 'Porten må kunne kjøre både opp og ned for at forriglingen kan prøves.';
      } },
      { title: 'Brytes fotocella på vei ned, stopper porten og kjører helt opp igjen', start: { pos: 1 }, run(s) {
        s.press('S2', 0.3); s.run(2);
        if (!s.q('Q0.1')) return 'Porten gikk ikke ned (sjekk kravet om S2 først).';
        s.plant.set('person', true); s.run(0.05);
        if (s.q('Q0.1')) return 'Porten fortsatte nedover da fotocella ble brutt.';
        s.run(0.5); s.plant.set('person', false); s.run(TRAVEL);
        if (s.plant.pos < 0.97) return 'Porten stoppet, men kjørte ikke opp igjen etter at fotocella ble brutt.';
      } },
      { title: 'Porten starter ikke nedover når noen står i fotocella', start: { pos: 1, person: true }, run(s) {
        s.press('S2', 0.3); s.run(1);
        if (s.plant.pos < 0.995) return 'Porten gikk ned selv om noen står i porten.';
        s.plant.set('person', false); s.press('S2', 0.3); s.run(1);
        if (!s.q('Q0.1')) return 'Porten gikk ikke ned etter at personen gikk ut av fotocella.';
      } },
      { title: 'Lyset tennes når porten går, og slukker 30 s etter at den har stoppet', start: { pos: 0 }, run(s) {
        s.press('S1', 0.3); s.run(0.3);
        if (!s.q('Q0.2')) return 'Lyset tente ikke da porten startet.';
        let t = 0; while (s.q('Q0.0') && t < TRAVEL + 2) { s.run(0.1); t += 0.1; }
        s.run(27);
        if (!s.q('Q0.2')) return 'Lyset slukket for tidlig, før det hadde gått 30 s.';
        s.run(5);
        if (s.q('Q0.2')) return 'Lyset sto fortsatt på mer enn 30 s etter at porten stoppet.';
      } }
    ],
    solution() {
      return {
        symbols: [{ addr: 'M0.0', name: 'Snu_porten', comment: 'Fotocella brutt mens porten gikk ned' }, { addr: 'T1', name: 'T_Etterlys', comment: 'Etterlys 30 s' }],
        networks: [
          N('Fotocella brutt på vei ned: husk at porten skal snu', [{ c: ['no:K2_Ned', 'nc:B3_Fotocelle'], o: 'coil:Snu_porten' }]),
          N('Porten ned: start, selvhold, stopp, endebryter, fotocelle og forrigling mot K1', [{ c: ['no:S2_Ned', 'no:S0_Stopp', 'no:B2_Nede', 'no:B3_Fotocelle', 'nc:K1_Opp'], o: 'coil:K2_Ned' }, { c: ['no:K2_Ned'] }], [[0, 1]]),
          N('Porten opp: start, selvhold eller snu, stopp, endebryter og forrigling mot K2', [{ c: ['no:S1_Opp', 'no:S0_Stopp', 'no:B1_Oppe', 'nc:K2_Ned'], o: 'coil:K1_Opp' }, { c: ['no:K1_Opp'] }, { c: ['no:Snu_porten'] }], [[0, 1], [1, 1]]),
          N('Etterlys: TOF holder utgangen på i 30 s etter at porten stopper', [{ c: ['no:K1_Opp'], o: 'tof:T_Etterlys:30' }, { c: ['no:K2_Ned'] }], [[0, 1]]),
          N('Lys', [{ c: ['no:T_Etterlys'], o: 'coil:H1_Lys' }])
        ]
      };
    }
  });

  /* ---------- Løsningsforslag i GRAFCET ---------- */
  const scn = id => P.scenarios.find(x => x.id === id);
  scn('lampe').grafcet = () => ({
    steps: [{ n: 0, init: true, act: [], c: 0, r: 0 }, { n: 1, act: ['H1_Lampe'], c: 0, r: 1 }],
    trans: [{ id: 1, from: 0, to: 1, cond: 'S1_Paa · S2_Av' }, { id: 2, from: 1, to: 0, cond: '/S2_Av' }]
  });
  scn('garasje').grafcet = () => ({
    steps: [
      { n: 0, init: true, act: [], c: 0, r: 0 }, { n: 1, act: ['K1_Opp'], c: 0, r: 1 }, { n: 2, act: ['K2_Ned'], c: 1, r: 1 },
      { n: 10, init: true, act: [], c: 3, r: 0 }, { n: 11, act: ['H1_Lys'], c: 3, r: 1 }, { n: 12, act: ['H1_Lys'], c: 3, r: 2 }],
    trans: [
      { id: 1, from: 0, to: 1, cond: 'S1_Opp · S0_Stopp · B1_Oppe' },
      { id: 2, from: 0, to: 2, cond: 'S2_Ned · /S1_Opp · S0_Stopp · B2_Nede · B3_Fotocelle' },
      { id: 3, from: 1, to: 0, cond: '/S0_Stopp + /B1_Oppe' },
      { id: 4, from: 2, to: 0, cond: '/S0_Stopp + /B2_Nede' },
      { id: 5, from: 2, to: 1, cond: '/B3_Fotocelle · S0_Stopp · B2_Nede' },
      { id: 6, from: 10, to: 11, cond: 'X1 + X2' },
      { id: 7, from: 11, to: 12, cond: '/X1 · /X2' },
      { id: 8, from: 12, to: 11, cond: 'X1 + X2' },
      { id: 9, from: 12, to: 10, cond: 't/X12/30s · /X1 · /X2' }]
  });

  P.N = N;
  P.ui = { button, SUPPLY, PLC_DEVS, SKAP_HELP, T };
})(window.EV);
