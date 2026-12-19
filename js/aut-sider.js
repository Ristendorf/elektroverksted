/* Automasjon – sidene: oversikt (landingsside), områder, oppdrag, kompetansemål og fremgang.
   Eksamen og fagprøve ligger i aut-prove.js. Alle ruter starter med #/automasjon. */
(function (EV) {
  'use strict';
  const A = EV.AUT, el = EV.el, M = A.motor;
  const { pill, maalPill, meter, stjerneEl } = M;
  A.sider = A.sider || {};

  /* ---------- Felles ---------- */
  function subnav(aktiv) {
    const lenker = [['', 'Oversikt'], ['anlegg', 'Anlegget'], ['maal', 'Kompetansemål'], ['eksamen', 'Eksamen'], ['fagprove', 'Fagprøve'], ['fremgang', 'Fremgang']];
    const p = M.totalPoeng(), g = M.grad(p);
    return el('nav', { class: 'aut-subnav', 'aria-label': 'Automasjon' }, [
      el('div', { class: 'aut-subnav-links' }, lenker.map(([h, t]) => el('a', { href: '#/automasjon' + (h ? '/' + h : ''), class: aktiv === h ? 'active' : null, 'aria-current': aktiv === h ? 'page' : null, text: t }))),
      el('a', { class: 'aut-subnav-rank', href: '#/automasjon/fremgang', title: 'Din grad og poeng' }, [el('span', { class: 'aut-rank-dot', text: String(g.nr + 1) }), el('span', {}, [el('b', { text: g.navn }), el('small', { text: p + ' poeng' })])])
    ]);
  }
  function seksjon(eyebrow, tittel, lead, barn, cls) {
    return el('section', { class: 'aut-sec' + (cls ? ' ' + cls : '') }, [
      eyebrow ? el('p', { class: 'aut-eyebrow', text: eyebrow }) : null,
      tittel ? el('h2', { html: tittel }) : null,
      lead ? el('p', { class: 'aut-lead', html: lead }) : null,
      ...(Array.isArray(barn) ? barn : [barn])
    ]);
  }
  function nesteOppdrag() { return M.alleOppdrag().find(x => !M.resultat(x.op.id)) || null; }
  function omradeKort(o) {
    const f = M.omradeFremgang(o);
    return el('a', { class: 'aut-area' + (f.andel >= 1 ? ' done' : f.andel > 0 ? ' wip' : ''), href: '#/automasjon/omrade/' + o.id }, [
      el('div', { class: 'aut-area-art' }, A.iso.bygning(o.bygg, f.andel)),
      el('div', { class: 'aut-area-body' }, [
        el('div', { class: 'aut-area-tags' }, [pill('OMRÅDE ' + String(o.nr).padStart(2, '0'), 'dark'), pill(o.tagg)]),
        el('h3', { text: o.navn }),
        el('p', { text: o.kort }),
        el('div', { class: 'aut-area-foot' }, [meter(f.andel), el('small', { text: f.ferdig + '/' + f.total + ' oppdrag' }), stjerneEl(Math.round(f.stjerner / f.total), 3)])
      ])
    ]);
  }

  /* =====================================================================
     Oversikt (landingsside)
     ===================================================================== */
  function oversikt(root) {
    const alle = M.alleOppdrag(), neste = nesteOppdrag();
    const sloyfer = alle.reduce((a, x) => a + x.op.steg.filter(s => s.type === 'sloyfe').length, 0) + (A.fagproveCaser || []).reduce((a, c) => a + c.faser.reduce((b, f) => b + f.steg.filter(s => s.type === 'sloyfe').length, 0), 0);
    const plsN = alle.reduce((a, x) => a + x.op.steg.filter(s => s.type === 'pls').length, 0);
    const kart = M.fremgangKart();

    // 1 Hero
    root.appendChild(el('section', { class: 'aut-hero' }, [
      el('div', { class: 'aut-hero-text' }, [
        el('p', { class: 'aut-eyebrow', text: 'ANLEGGSSIMULATOR · ' + A.omrader.length + ' OMRÅDER · ' + alle.length + ' OPPDRAG' }),
        el('h1', { html: 'Lær automasjon ved å <em>bygge ditt eget anlegg</em>' }),
        el('p', { class: 'aut-lead', text: 'Hvert oppdrag er en jobb i anlegget: planlegg sikkert, koble og beregn, programmer PLS-en og still inn sløyfene. Alt er knyttet til kompetansemålene for eksamen AUT2102 og AUT3103, og du kan øve på hele fagprøven.' }),
        el('div', { class: 'aut-hero-cta' }, [
          el('a', { class: 'btn aut-btn', href: neste ? '#/automasjon/oppdrag/' + neste.op.id : '#/automasjon/anlegg' }, neste ? (Object.keys(EV.store.get('autOppdrag', {})).length ? 'Fortsett: ' + neste.op.tittel : 'Start første oppdrag') : 'Se anlegget'),
          el('a', { class: 'btn ghost', href: '#/automasjon/maal' }, 'Se kompetansemålene')
        ]),
        el('p', { class: 'aut-small', text: 'Gratis, uten innlogging. Fremgangen lagres i nettleseren din.' })
      ]),
      (() => {
        const startet = Object.values(kart).some(v => v > 0);
        const full = {}; A.omrader.forEach(o => { full[o.id] = 1; });
        return el('figure', { class: 'aut-hero-art' }, [A.iso.anlegg(startet ? kart : full, { lenke: true }), el('figcaption', { text: startet ? 'Ditt anlegg nå. Trykk på en bygning.' : 'Slik blir anlegget når du er ferdig. Du starter med byggeplassene.' })]);
      })()
    ]));

    // 2 Tall
    root.appendChild(el('div', { class: 'aut-stats' }, [
      [alle.length, 'oppdrag'], [Object.keys(A.MAAL).length, 'kompetansemål'], [sloyfer, 'sløyfer å tune'], [plsN, 'PLS-programmer'], [(A.eksamenCaser || []).length, 'eksamenscaser'], [(A.fagproveCaser || []).length, 'fagprøver']
    ].map(([n, t]) => el('div', {}, [el('b', { text: String(n) }), el('span', { text: t })]))));

    // 3 Slik spiller du
    root.appendChild(seksjon('SLIK ØVER DU', 'Hvert oppdrag er en jobb i anlegget', 'Du får en arbeidsordre, slik du gjør i bedriften. Oppdraget går gjennom de samme stegene som en ekte jobb.', el('div', { class: 'aut-how' }, [
      ['01', 'Planlegg og vurder risiko', 'Les arbeidsordren og fagstoffet. Lag SJA, velg komponenter og finn ut hva som må på plass før du starter.'],
      ['02', 'Koble, beregn og programmer', 'Skaler 4–20 mA, dimensjoner kabel og vern, koble P&ID-en og skriv PLS-programmet i stigediagram.'],
      ['03', 'Start opp og test', 'Velg virkning og sikker stilling, still inn PID-en og se trenden. Simulatoren tester luftbortfall og settpunktsprang.']
    ].map(([n, t, p]) => el('div', { class: 'aut-how-card' }, [el('span', { class: 'aut-how-nr', text: n }), el('h3', { text: t }), el('p', { text: p })])))));

    // 4 Anlegget
    root.appendChild(seksjon('DITT ANLEGG', 'Start i verkstedet. Avslutt med et helt anlegg.', 'Anlegget har ' + A.omrader.length + ' områder. Hver bygning starter som en byggeplass og blir ferdig, med lys og bevegelse, når du løser oppdragene.', el('div', { class: 'aut-areas' }, A.omrader.map(omradeKort))));

    // 5 Dette øver du på
    const tema = [
      ['PLS og programmering', 'I/O-liste, stigediagram, GRAFCET og sekvenser i IEC 61131-3 med Siemens som eksempel.', ['pls', 'band']],
      ['Regulering og instrumentering', 'P&ID, 4–20 mA, givere, PID-tuning, ventiler og sikker stilling.', ['tank', 'ventil', 'varme']],
      ['Sikkerhet og elkraft', 'SJA, FSE, maskinsikkerhet, kabel og vern, tavlebygging og sluttkontroll.', ['sikkerhet', 'tavle', 'pumpe']],
      ['Pneumatikk, buss og robot', 'Ventiler og sylindre, Profinet og OPC UA, nettverkssikkerhet, robotprogrammering og PL.', ['pneu', 'nett', 'robot']]
    ];
    root.appendChild(seksjon('DETTE ØVER DU PÅ', 'Hele faget, ikke bare én del', null, [
      el('div', { class: 'aut-topics' }, tema.map(([t, p, ids]) => el('div', { class: 'aut-topic' }, [el('h3', { text: t }), el('p', { text: p }), el('div', { class: 'aut-topic-links' }, ids.map(id => { const o = A.omrader.find(x => x.id === id); return o ? el('a', { href: '#/automasjon/omrade/' + id, text: o.navn }) : null; }))]))),
      el('div', { class: 'aut-examcards' }, Object.values(A.EKSAMEN).map(e => {
        const koder = Object.keys(A.MAAL).filter(k => A.MAAL[k].eksamen === e.kode);
        const ferdig = koder.filter(k => M.maalStatus(k).ferdig > 0).length;
        return el('a', { class: 'aut-examcard', href: '#/automasjon/maal/' + e.kode }, [
          pill(e.kode, 'mono dark'), el('h3', { text: e.navn }), el('p', { text: e.trinn + ' · ' + koder.length + ' kompetansemål fra læreplan ' + e.plan }),
          meter(ferdig / koder.length), el('small', { text: ferdig + ' av ' + koder.length + ' mål har du øvd på' })
        ]);
      }))
    ]));

    // 6 Feil lærer deg også
    const demo = el('div', { class: 'aut-mistake' });
    const scen = { dur: 30, events: [{ t: 3, sp: 35 }] };
    const base = { model: 'stromning', lo: 0, hi: 60, fail: 'FC', kp: 1, ti: 1.5, sp: 25, pv0: 25 };
    const godt = A.sim.run(Object.assign({ action: 'omvendt' }, base), scen), feil = A.sim.run(Object.assign({ action: 'direkte' }, base), scen);
    demo.append(
      el('figure', {}, [M.trend(godt, { liten: true }), el('figcaption', { html: '<b class="ok">Omvendt virkning:</b> strømningen følger settpunktet.' })]),
      el('figure', {}, [M.trend(feil, { liten: true }), el('figcaption', { html: '<b class="bad">Direkte virkning:</b> ventilen går feil vei, og sløyfa løper løpsk.' })])
    );
    root.appendChild(seksjon('FEIL LÆRER DEG OGSÅ', 'Se hva som skjer når du gjør feil', 'I simulatoren er det trygt å bomme. Velg feil virkning, og sløyfa løper løpsk. Velg feil sikker stilling, og du ser det på lufttesten. Hvert svar har en forklaring, så du skjønner <i>hvorfor</i>.', demo, 'dark'));

    // 7 Fremgang
    const p = M.totalPoeng(), g = M.grad(p), grader = M.grader(), har = EV.store.get('autPrest', {});
    root.appendChild(seksjon('FREMGANG', 'Poeng, grader og prestasjoner', 'Du får poeng for hvert steg. Første forsøk gir full uttelling, og tre stjerner krever minst 90 %. Fremgangen er din egen og lagres bare på denne enheten.', [
      el('ol', { class: 'aut-ranks' }, grader.map((gr, i) => el('li', { class: i < g.nr ? 'past' : i === g.nr ? 'now' : '' }, [el('b', { text: gr.navn }), el('small', { text: gr.min + ' p' })]))),
      el('div', { class: 'aut-achs' }, M.PREST.slice(0, 8).map(pr => el('div', { class: 'aut-ach' + (har[pr.id] ? ' on' : '') }, [el('span', { class: 'aut-ach-ik', text: har[pr.id] ? '★' : '☆' }), el('b', { text: pr.navn }), el('small', { text: pr.om })]))),
      el('a', { class: 'btn ghost', href: '#/automasjon/fremgang' }, 'Se all fremgang')
    ]));

    // 8 Eksamen og fagprøve
    root.appendChild(seksjon('EKSAMEN OG FAGPRØVE', 'Øv på det som avgjør', 'Begge de tverrfaglige skriftlige eksamenene må være bestått før fagprøven. Her kan du øve på flervalg med tid, casebaserte oppgaver og hele fagprøveløpet.', el('div', { class: 'aut-big3' }, [
      ['#/automasjon/eksamen/AUT2102', 'AUT2102', 'Automatisering', 'Øvingseksamen fra Vg2-målene: oppgaver på tid og caseoppgaver med sensorveiledning.'],
      ['#/automasjon/eksamen/AUT3103', 'AUT3103', 'Automatiseringsfaget, skriftlig', 'Øvingseksamen fra Vg3-målene: automatisering, mekanisk arbeid og elenergi.'],
      ['#/automasjon/fagprove', 'FAGPRØVE', 'Fagprøvesimulator', 'Planlegging, gjennomføring, dokumentasjon og egenvurdering. Med prøvenemndas sjekkliste og muntlige spørsmål.']
    ].map(([h, k, t, p2]) => el('a', { class: 'aut-big3-card', href: h }, [pill(k, 'mono'), el('h3', { text: t }), el('p', { text: p2 }), el('span', { class: 'aut-arrow', text: 'Start →' })])))));

    // 9 For deg hvis
    root.appendChild(seksjon(null, 'Dette er for deg hvis', null, el('ul', { class: 'aut-checks' }, [
      'du er lærling i automatiseringsfaget og skal opp til fagprøven',
      'du skal ta AUT2102 eller AUT3103 og vil vite hvilke mål du må øve mer på',
      'du vil forstå reguleringssløyfer, ikke bare pugge dem',
      'du tar fagbrev som praksiskandidat og trenger en strukturert vei gjennom læreplanen',
      'du er instruktør eller lærer og vil ha oppgaver til lærlingene'
    ].map(t => el('li', { text: t })))));

    // 10 Tre steg
    root.appendChild(seksjon('KOM I GANG', 'Start i dag, i tre steg', null, el('div', { class: 'aut-how' }, [
      ['1', 'Ta det første oppdraget', 'Start med «Sikkerhet først». Det tar ti minutter.'],
      ['2', 'Sjekk kompetansemålene', 'Se hvilke mål du har øvd på, og merk av hva du kan.'],
      ['3', 'Ta en øvingseksamen', 'Finn de svake målene, og øv på oppdragene som dekker dem.']
    ].map(([n, t, p2]) => el('div', { class: 'aut-how-card' }, [el('span', { class: 'aut-how-nr', text: n }), el('h3', { text: t }), el('p', { text: p2 })])))));

    // 11 Spørsmål og svar
    const faq = [
      ['Er dette de ekte eksamensoppgavene?', 'Nei. Alle oppgaver og caser er laget for øving. De følger formen på de tverrfaglige eksamenene (forberedelsesdel og oppgaver) og er knyttet til de samme kompetansemålene. Tidligere eksamenssett finner du hos Utdanningsdirektoratet.'],
      ['Hvor kommer kompetansemålene fra?', 'De er hentet ordrett fra Utdanningsdirektoratets læreplaner: AUT02-03 (Vg2 automatisering, eksamen AUT2102) og AUT03-05 (Vg3 automatiseringsfaget, eksamen AUT3103), som gjelder fra 1. januar 2026.'],
      ['Hvilken PLS bruker dere?', 'Programmeringen følger IEC 61131-3 (stigediagram og GRAFCET), og Siemens brukes som eksempel. Det du lærer, kan du bruke på de fleste PLS-merker.'],
      ['Hvordan blir fagprøven?', 'Fagprøven varer i minst ti virkedager og består av planlegging, gjennomføring, dokumentasjon og egenvurdering. Prøvenemnda vurderer til bestått meget godt, bestått eller ikke bestått. Både AUT2102 (for dem som ikke har vanlig opplæringsløp) og AUT3103 må være bestått først.'],
      ['Er simulatoren lik et ekte anlegg?', 'Prosessmodellene er forenklet, men oppfører seg riktig: dødtid, tidskonstanter, metning i ventilen og sikker stilling ved luftbortfall. Innstillingene du finner, er et godt utgangspunkt, men et ekte anlegg må alltid tunes på stedet.'],
      ['Hvor lagres fremgangen?', 'Bare i nettleseren på denne enheten. Under Fremgang i hovedmenyen kan du eksportere og importere fremgangen hvis du bytter enhet.']
    ];
    root.appendChild(seksjon('SPØRSMÅL OG SVAR', 'Lurer du på noe?', null, el('div', { class: 'aut-faq' }, faq.map(([qq, a]) => el('details', {}, [el('summary', { text: qq }), el('p', { text: a })])))));

    // 12 Avslutning
    root.appendChild(el('section', { class: 'aut-final' }, [
      el('h2', { text: 'Klar for første jobb?' }),
      el('p', { text: 'Arbeidsordren ligger klar i verkstedet.' }),
      el('a', { class: 'btn aut-btn', href: neste ? '#/automasjon/oppdrag/' + neste.op.id : '#/automasjon/anlegg' }, neste ? 'Start: ' + neste.op.tittel : 'Se anlegget')
    ]));
  }

  /* =====================================================================
     Anlegget: alle områdene
     ===================================================================== */
  function anlegg(root) {
    const kart = M.fremgangKart();
    const ferdig = A.omrader.filter(o => kart[o.id] >= 1).length;
    root.appendChild(el('header', { class: 'aut-pagehead' }, [
      el('p', { class: 'aut-eyebrow', text: 'DITT ANLEGG' }),
      el('h1', { text: 'Anlegget' }),
      el('p', { class: 'aut-lead', text: ferdig + ' av ' + A.omrader.length + ' områder er ferdige. Trykk på en bygning eller et område for å se oppdragene.' })
    ]));
    root.appendChild(el('div', { class: 'aut-plant-big' }, A.iso.anlegg(kart, { lenke: true })));
    root.appendChild(el('div', { class: 'aut-areas' }, A.omrader.map(omradeKort)));
  }

  /* =====================================================================
     Ett område
     ===================================================================== */
  function omrade(root, id) {
    const o = A.omrader.find(x => x.id === id);
    if (!o) return ikkeFunnet(root);
    const f = M.omradeFremgang(o);
    const i = A.omrader.indexOf(o), forrige = A.omrader[i - 1], neste = A.omrader[i + 1];
    root.appendChild(el('header', { class: 'aut-areahead' }, [
      el('div', { class: 'aut-areahead-art' }, A.iso.bygning(o.bygg, f.andel)),
      el('div', {}, [
        el('a', { class: 'aut-back', href: '#/automasjon/anlegg', text: '← Anlegget' }),
        el('div', { class: 'aut-area-tags' }, [pill('OMRÅDE ' + String(o.nr).padStart(2, '0'), 'dark'), pill(o.tagg)]),
        el('h1', { text: o.navn }),
        el('p', { class: 'aut-lead', text: o.kort }),
        el('div', { class: 'aut-area-foot' }, [meter(f.andel), el('small', { text: f.ferdig + ' av ' + f.total + ' oppdrag · ' + f.stjerner + ' av ' + f.maksStjerner + ' stjerner' })])
      ])
    ]));
    root.appendChild(el('div', { class: 'aut-missions' }, o.oppdrag.map((op, k) => {
      const r = M.resultat(op.id);
      return el('article', { class: 'aut-mission' + (r ? ' done' : '') }, [
        el('div', { class: 'aut-mission-top' }, [pill('OPPDRAG ' + o.nr + '.' + (k + 1), 'mono'), r ? stjerneEl(r.stjerner) : el('span', { class: 'aut-small', text: M.maksOppdrag(op) + ' poeng' })]),
        el('h3', { text: op.tittel }),
        el('p', { text: op.ordre }),
        el('div', { class: 'aut-maalrow' }, op.maal.map(maalPill)),
        el('div', { class: 'aut-mission-foot' }, [
          el('small', { text: op.steg.length + ' steg · ' + [...new Set(op.steg.map(s => TYPENAVN[s.type] || s.type))].join(', ') }),
          el('a', { class: 'btn' + (r ? ' ghost' : ''), href: '#/automasjon/oppdrag/' + op.id }, r ? 'Prøv igjen' : 'Start')
        ])
      ]);
    })));
    root.appendChild(el('nav', { class: 'aut-prevnext' }, [
      forrige ? el('a', { class: 'btn ghost', href: '#/automasjon/omrade/' + forrige.id }, '← ' + forrige.navn) : el('span'),
      neste ? el('a', { class: 'btn ghost', href: '#/automasjon/omrade/' + neste.id }, neste.navn + ' →') : el('span')
    ]));
  }
  const TYPENAVN = { mc: 'flervalg', flere: 'flervalg', tall: 'regning', rekke: 'rekkefølge', par: 'koble sammen', koble: 'P&ID', sloyfe: 'sløyfesimulator', pls: 'PLS', tekst: 'skriving', protokoll: 'protokoll' };

  /* =====================================================================
     Ett oppdrag
     ===================================================================== */
  function oppdrag(root, id) {
    const x = M.finnOppdrag(id);
    if (!x) return ikkeFunnet(root);
    const { omr, op } = x, k = omr.oppdrag.indexOf(op), r = M.resultat(op.id);
    root.appendChild(el('a', { class: 'aut-back', href: '#/automasjon/omrade/' + omr.id, text: '← ' + omr.navn }));
    root.appendChild(el('div', { class: 'aut-order' }, [
      el('div', { class: 'aut-order-head' }, [pill('ARBEIDSORDRE ' + omr.nr + '.' + (k + 1), 'mono violet'), r ? el('span', { class: 'aut-small' }, ['Beste: ', stjerneEl(r.stjerner), ' ' + r.poeng + '/' + r.maks + ' p']) : null]),
      el('h1', { text: op.tittel }),
      el('p', { class: 'aut-order-text', text: op.ordre }),
      el('div', { class: 'aut-maalrow' }, [el('small', { text: 'Kompetansemål: ' }), ...op.maal.map(maalPill)])
    ]));
    root.appendChild(el('details', { class: 'aut-fag', open: !r }, [
      el('summary', { text: 'Fagstoff før du begynner' }),
      el('ul', {}, op.fag.map(t => el('li', { html: t })))
    ]));
    const host = el('div', { class: 'aut-run' });
    root.appendChild(host);
    M.kjorOppdrag(host, omr, op);
  }

  /* =====================================================================
     Kompetansemål
     ===================================================================== */
  function maal(root, fokus) {
    const egen = EV.store.get('autMaal', {});
    let bareIkke = EV.store.get('autMaalFilter', false);
    root.appendChild(el('header', { class: 'aut-pagehead' }, [
      el('p', { class: 'aut-eyebrow', text: 'LÆREPLANENE' }),
      el('h1', { text: 'Kompetansemål' }),
      el('p', { class: 'aut-lead', html: 'Alle de ' + Object.keys(A.MAAL).length + ' kompetansemålene som eksamenene bygger på, ordrett fra Utdanningsdirektoratet. Under hvert mål ser du oppdragene som øver på det. Merk selv av hvor godt du kan målet.' })
    ]));
    const filt = el('label', { class: 'aut-filter' }, [el('input', { type: 'checkbox', checked: bareIkke ? true : null, onchange: e => { bareIkke = e.target.checked; EV.store.set('autMaalFilter', bareIkke); tegn(); } }), el('span', { text: 'Skjul mål jeg har merket som «Kan»' })]);
    root.appendChild(filt);
    const liste = el('div');
    root.appendChild(liste);
    const NIV = ['Ikke startet', 'Øver', 'Kan'];
    function tegn() {
      EV.clear(liste);
      for (const e of Object.values(A.EKSAMEN)) {
        const sett = A.MAALSETT.filter(s => s.eksamen === e.kode);
        const koder = sett.flatMap(s => s.maal.map(m => m[0]));
        const ovd = koder.filter(k => M.maalStatus(k).ferdig > 0).length, kan = koder.filter(k => egen[k] === 2).length;
        const sec = el('section', { class: 'aut-maalsec', id: e.kode }, [
          el('div', { class: 'aut-maalsec-head' }, [
            el('div', {}, [pill(e.kode, 'mono dark'), el('h2', { text: e.navn }), el('p', { html: e.om + ' <a href="' + e.url + '" target="_blank" rel="noopener">Læreplanen ' + e.plan + ' hos Udir ↗</a>' })]),
            el('div', { class: 'aut-maalsum' }, [
              el('div', {}, [el('b', { text: ovd + '/' + koder.length }), el('small', { text: 'øvd på i oppdrag' }), meter(ovd / koder.length)]),
              el('div', {}, [el('b', { text: kan + '/' + koder.length }), el('small', { text: 'merket som «Kan»' }), meter(kan / koder.length, 'good')])
            ])
          ])
        ]);
        for (const s of sett) {
          sec.appendChild(el('h3', { class: 'aut-maalfag', text: s.fag + ' · ' + s.plan }));
          const ol = el('ol', { class: 'aut-maalliste' });
          s.maal.forEach(([kode, tekst]) => {
            const ms = M.maalStatus(kode), niv = egen[kode] || 0;
            if (bareIkke && niv === 2) return;
            const tog = el('div', { class: 'aut-niv', role: 'group', 'aria-label': 'Hvor godt kan du målet?' }, NIV.map((t, v) => el('button', { type: 'button', class: 'n' + v, 'aria-pressed': String(niv === v), onclick: () => { egen[kode] = v; EV.store.set('autMaal', egen); M.loggDag(); M.sjekkPrestasjoner(); tegn(); } }, t)));
            ol.appendChild(el('li', { id: kode, class: 'aut-maal' + (fokus === kode ? ' fokus' : '') }, [
              el('div', { class: 'aut-maal-top' }, [pill(kode, 'mono'), el('span', { class: 'aut-small', text: ms.ferdig + ' av ' + ms.total + ' oppdrag fullført' }), tog]),
              el('p', { class: 'aut-maal-tekst', text: tekst.charAt(0).toUpperCase() + tekst.slice(1) }),
              meter(ms.andel),
              el('div', { class: 'aut-maal-opp' }, ms.oppdrag.map(({ omr, op }) => { const r = M.resultat(op.id); return el('a', { href: '#/automasjon/oppdrag/' + op.id, class: r ? 'done' : '' }, [el('span', { text: omr.nr + '.' + (omr.oppdrag.indexOf(op) + 1) + ' ' + op.tittel }), r ? stjerneEl(r.stjerner) : null]); }))
            ]));
          });
          sec.appendChild(ol);
        }
        liste.appendChild(sec);
      }
    }
    tegn();
    if (fokus) requestAnimationFrame(() => { const t = document.getElementById(fokus); if (t) t.scrollIntoView({ block: 'center' }); });
  }

  /* =====================================================================
     Fremgang
     ===================================================================== */
  function fremgang(root) {
    const p = M.totalPoeng(), g = M.grad(p), har = EV.store.get('autPrest', {});
    const res = EV.store.get('autOppdrag', {}), alle = M.alleOppdrag();
    const ferdig = alle.filter(x => res[x.op.id]).length;
    const tre = Object.values(res).filter(r => r.stjerner >= 3).length;
    root.appendChild(el('header', { class: 'aut-pagehead' }, [el('p', { class: 'aut-eyebrow', text: 'FREMGANG' }), el('h1', { text: 'Din fremgang' })]));
    const tilNeste = g.neste ? (p - g.min) / (g.neste.min - g.min) : 1;
    root.appendChild(el('div', { class: 'aut-rankcard' }, [
      el('div', { class: 'aut-rankcard-l' }, [el('small', { text: 'Grad' }), el('h2', { text: g.navn }), el('p', { html: '<b>' + p + '</b> poeng' + (g.neste ? ' · ' + (g.neste.min - p) + ' poeng til <b>' + g.neste.navn + '</b>' : ' · høyeste grad!') }), meter(tilNeste, 'light')]),
      el('div', { class: 'aut-rankcard-stats' }, [[ferdig + '/' + alle.length, 'oppdrag'], [tre, 'med tre stjerner'], [M.rekke(), 'dager på rad'], [Object.keys(har).length + '/' + M.PREST.length, 'prestasjoner']].map(([n, t]) => el('div', {}, [el('b', { text: String(n) }), el('span', { text: t })])))
    ]));
    root.appendChild(el('ol', { class: 'aut-ranks' }, M.grader().map((gr, i) => el('li', { class: i < g.nr ? 'past' : i === g.nr ? 'now' : '' }, [el('b', { text: gr.navn }), el('small', { text: gr.min + ' p' })]))));
    root.appendChild(el('h2', { text: 'Prestasjoner' }));
    root.appendChild(el('div', { class: 'aut-achs' }, M.PREST.map(pr => el('div', { class: 'aut-ach' + (har[pr.id] ? ' on' : '') }, [el('span', { class: 'aut-ach-ik', text: har[pr.id] ? '★' : '☆' }), el('b', { text: pr.navn }), el('small', { text: pr.om + (har[pr.id] ? ' (' + har[pr.id].split('-').reverse().join('.') + ')' : '') })]))));
    root.appendChild(el('h2', { text: 'Områdene' }));
    root.appendChild(el('div', { class: 'aut-arealist' }, A.omrader.map(o => { const f = M.omradeFremgang(o); return el('a', { href: '#/automasjon/omrade/' + o.id, class: 'aut-arealine' }, [el('span', { class: 'mono', text: String(o.nr).padStart(2, '0') }), el('b', { text: o.navn }), meter(f.andel), el('small', { text: f.ferdig + '/' + f.total }), stjerneEl(Math.round(f.stjerner / f.total))]); })));
    const logg = EV.store.get('autEksamenLogg', []);
    if (logg.length) {
      root.appendChild(el('h2', { text: 'Øvingseksamener' }));
      root.appendChild(el('div', { class: 'aut-tabwrap' }, el('table', { class: 'aut-tab' }, [el('thead', {}, el('tr', {}, ['Dato', 'Eksamen', 'Riktige', 'Resultat'].map(h => el('th', { text: h })))),
        el('tbody', {}, logg.slice().reverse().slice(0, 15).map(l => el('tr', {}, [el('td', { text: l.dato.split('-').reverse().join('.') }), el('td', { class: 'mono', text: l.eksamen }), el('td', { text: l.riktig + ' av ' + l.antall }), el('td', { text: Math.round(l.prosent) + ' %' })])))])));
    }
    root.appendChild(el('div', { class: 'aut-danger' }, [
      el('p', { text: 'Fremgangen i automasjonsdelen lagres bare i denne nettleseren. Du kan ta sikkerhetskopi under Fremgang i hovedmenyen.' }),
      el('a', { class: 'btn ghost', href: '#/fremgang' }, 'Eksporter eller importer'),
      el('button', { class: 'btn ghost danger', type: 'button', onclick: () => {
        if (!confirm('Vil du slette all fremgang i automasjonsdelen? Dette kan ikke angres.')) return;
        const ks = [];
        for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^ev:aut/.test(k)) ks.push(k); }
        ks.forEach(k => localStorage.removeItem(k));
        location.hash = '#/automasjon';
      } }, 'Nullstill automasjon')
    ]));
  }

  function ikkeFunnet(root) {
    root.appendChild(el('header', { class: 'aut-pagehead' }, [el('h1', { text: 'Fant ikke siden' }), el('p', { text: 'Lenken er kanskje gammel.' }), el('a', { class: 'btn', href: '#/automasjon' }, 'Til oversikten')]));
  }

  /* =====================================================================
     Ruter
     ===================================================================== */
  EV.pages = EV.pages || {};
  EV.pageNav = EV.pageNav || {};
  EV.pageNav.automasjon = 'automasjon';
  // Egen bakgrunnsfarge når automasjonsdelen vises
  const modus = () => document.body.classList.toggle('aut-mode', /^#\/?automasjon/.test(location.hash));
  window.addEventListener('hashchange', modus);
  EV.pages.automasjon = function (main, parts) {
    modus();
    const del = parts[1] || '';
    const root = el('div', { class: 'aut' });
    const aktiv = { omrade: 'anlegg', oppdrag: 'anlegg' }[del] || del;
    root.appendChild(subnav(aktiv));
    const body = el('div', { class: 'aut-body' });
    root.appendChild(body);
    main.appendChild(root);
    if (!del) oversikt(body);
    else if (del === 'anlegg') anlegg(body);
    else if (del === 'omrade') omrade(body, parts[2]);
    else if (del === 'oppdrag') oppdrag(body, parts[2]);
    else if (del === 'maal') maal(body, parts[2]);
    else if (del === 'fremgang') fremgang(body);
    else if (del === 'eksamen' && A.sider.eksamen) A.sider.eksamen(body, parts.slice(2));
    else if (del === 'fagprove' && A.sider.fagprove) A.sider.fagprove(body, parts.slice(2));
    else ikkeFunnet(body);
  };
  Object.assign(A.sider, { subnav, seksjon, ikkeFunnet, TYPENAVN });
})(window.EV);
