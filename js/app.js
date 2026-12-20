/* Navigasjon, forside og labbenk-side. Kapitlene registrerer seg selv
   i EV.chapters (se js/kapitler/). */
(function (EV) {
  'use strict';
  const el = EV.el;

  /* Hele pensumet i rekkefølge. Kapitler uten render() vises som «kommer». */
  const PLAN = [
    { nr: 1, id: 'kap1', title: 'Elektriske grunnbegreper og størrelser', blurb: 'Strøm, spenning, resistans og Ohms lov. Slik måler du med A-, V- og Ω-meter.' },
    { nr: 2, id: 'kap2', title: 'Seriekretser og parallellkretser', blurb: 'Spenningsdeling, strømgreining, potensial, belastet spenningsdeler og brukobling.' },
    { nr: 3, id: 'kap3', title: 'Teoremer for likestrømskretser', blurb: 'Ems og indre resistans, kilder i serie og parallell, superposisjon, Thevenin og Norton.' },
    { nr: 4, id: 'kap4', title: 'Effekt og energi i likestrømskretser', blurb: 'Effekt, varme, strømtetthet, effekttilpasning og måling med wattmeter.' },
    { nr: 5, id: 'kap5', title: 'Magnetisme', blurb: 'Felt, fluks, motorprinsippet, generatorprinsippet, induksjon og spolen.' },
    { nr: 6, id: 'kap6', title: 'Elektrostatikk og kondensatorer', blurb: 'Elektriske felt, kapasitans, opplading og utlading, tidskonstant.' },
    { nr: 7, id: 'kap7', title: 'Vekselspenning – grunnbegreper', blurb: 'Sinus, effektivverdi, oscilloskop, faseforskyvning, reaktans og impedans.' },
    { nr: 8, id: 'kap8', title: 'Effekt, effektfaktor og virkningsgrad', blurb: 'Aktiv, reaktiv og tilsynelatende effekt. Effekttrekanten og cos φ.' },
    { nr: 9, id: 'kap9', title: 'Sammensatte kretser', blurb: 'RLC i serie og parallell, filter, fasekompensering og resonans.' },
    { nr: 10, id: 'kap10', title: 'Trefasede vekselstrømskretser', blurb: 'Stjerne og trekant, fase- og linjeverdier, ubalanse og effekt i trefase.' },
    { nr: 11, id: 'kap11', title: 'Energiforsyningssystemer', blurb: 'TN-, TT- og IT-nett. Hvor går feilstrømmen ved jordfeil?' },
    { nr: 12, id: 'kap12', title: 'Måling på trefasesystemer', blurb: 'Isolasjonsmåling, jordfeil, kortslutningsstrøm og harmoniske strømmer.' },
    { nr: '+', id: 'generator', title: 'Generatoren', blurb: 'Polpar, turtall og frekvens. Regulering under last.' },
    { nr: '+', id: 'virker', title: 'Slik virker det', blurb: '3D-modeller av motor, spole, kontaktor, automatsikring, transformator og jordfeilbryter. Se inni og ta dem fra hverandre.', href: '#/virker' },
    { nr: '+', id: 'pls', title: 'PLS', blurb: 'Programmer i stigediagram og se anlegget gå: garasjeport, lys og mer, med automatiske kravtester.', href: '#/pls' },
    { nr: '+', id: 'automasjon', title: 'Automasjon – fagprøve og eksamen', blurb: 'Bygg ditt eget anlegg: oppdrag med PLS, regulering og sikkerhet, alle kompetansemålene for AUT2102 og AUT3103, øvingseksamen og fagprøvesimulator.', href: '#/automasjon' },
    { nr: '+', id: 'fagskole', title: 'Øvingskort – Teknisk fagskole', blurb: 'Repetisjonskort, regneoppgaver og formelvalg i elektroteknikk, automasjon, matematikk og fysikk, med kalkulatorer, tabeller og din egen jukselapp.', href: '#/fagskole' }
  ];

  EV.chapters = PLAN.map(p => Object.assign({}, p));
  /** Kapittelfilene kaller denne for å fylle inn innholdet */
  EV.registerChapter = function (id, def) {
    const ch = EV.chapters.find(c => c.id === id);
    Object.assign(ch, def);
  };


  /* ---------- Topplinje ---------- */
  function header() {
    const theme = EV.store.get('theme', null);
    if (theme) document.documentElement.dataset.theme = theme;
    const themeBtn = el('button', { class: 'icon-btn', type: 'button', title: 'Bytt mellom lyst og mørkt', 'aria-label': 'Bytt tema', onclick: () => {
      const cur = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      const nxt = cur === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = nxt;
      EV.store.set('theme', nxt);
    } }, '◐');
    return el('header', { class: 'topbar' }, [
      el('a', { class: 'brand', href: '#/' }, [el('span', { class: 'brand-mark', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M13 2 4 14h7l-1 8 9-12h-7z" fill="currentColor"/></svg>' }), el('span', { text: 'Elektroverkstedet' })]),
      el('nav', { class: 'topnav' }, [
        el('a', { href: '#/', 'data-nav': 'home', text: 'Kapitler' }),
        el('a', { href: '#/labbenk', 'data-nav': 'labbenk', text: 'Labbenken' }),
        el('a', { href: '#/virker', 'data-nav': 'virker', text: 'Slik virker det' }),
        el('a', { href: '#/pls', 'data-nav': 'pls', text: 'PLS' }),
        el('a', { href: '#/automasjon', 'data-nav': 'automasjon', text: 'Automasjon' }),
        el('a', { href: '#/fagskole', 'data-nav': 'fagskole', text: 'Øvingskort' }),
        el('a', { href: '#/oving', 'data-nav': 'oving', text: 'Øving' }),
        el('a', { href: '#/formler', 'data-nav': 'formler', text: 'Formler' }),
        el('a', { href: '#/fremgang', 'data-nav': 'fremgang', text: 'Fremgang' }),
        el('a', { href: '#/sok', 'data-nav': 'sok', class: 'nav-search', title: 'Søk', 'aria-label': 'Søk', html: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="m15.5 15.5 5 5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>' }),
        themeBtn
      ])
    ]);
  }

  /* ---------- Forside ---------- */
  function home(main) {
    const current = EV.store.get('currentChapter', 10);
    main.appendChild(el('section', { class: 'hero' }, [
      el('p', { class: 'eyebrow', text: 'Elektroteknikk · Teknisk fagskole' }),
      el('h1', { html: 'Se hvordan det virker.<br>Forstå hvorfor.' }),
      el('p', { class: 'lead', text: 'Interaktive forklaringer til hvert kapittel i elektroteknikk. Bygg kretser, mål med ekte instrumenter og regn oppgaver med løsningsforslag.' }),
      el('div', { class: 'hero-actions' }, [
        el('a', { class: 'btn', href: '#/kapittel/kap1' }, 'Start med kapittel 1'),
        el('a', { class: 'btn ghost', href: '#/oving' }, 'Øv til prøven'),
        el('a', { class: 'btn ghost', href: '#/labbenk' }, 'Åpne labbenken')
      ])
    ]));
    const grid = el('div', { class: 'cards' });
    for (const c of EV.chapters) {
      const ready = !!(c.render || c.href);
      const isCurrent = c.nr === current;
      const q = EV.store.get('quiz:' + c.id, null);
      const card = el(ready ? 'a' : 'div', { class: 'card' + (ready ? '' : ' soon') + (isCurrent ? ' current' : ''), href: ready ? (c.href || '#/kapittel/' + c.id) : null }, [
        el('div', { class: 'card-top' }, [
          el('span', { class: 'card-nr', text: c.nr === '+' ? '+' : String(c.nr).padStart(2, '0') }),
          isCurrent ? el('span', { class: 'badge now', text: 'Dere er her' }) : null,
          !ready ? el('span', { class: 'badge', text: 'Kommer' }) : null
        ]),
        c.icon ? el('div', { class: 'card-art', html: c.icon }) : null,
        el('h3', { text: c.title }),
        el('p', { text: c.blurb }),
        q && q.tried ? el('div', { class: 'card-progress' }, [el('span', { style: { width: Math.round(100 * q.right / q.tried) + '%' } }), el('small', { text: `${q.right}/${q.tried} oppgaver riktig` })]) : null
      ]);
      grid.appendChild(card);
    }
    main.appendChild(el('section', { class: 'home-chapters' }, [el('h2', { text: 'Kapitlene' }), grid]));

    const due = EV.progress ? EV.progress.due().length : 0;
    main.appendChild(el('section', { class: 'home-chapters' }, [el('h2', { text: 'Øving' }), el('div', { class: 'cards practice-cards' }, [
      ['#/utfordring', 'Ukas utfordring', 'En større praktisk oppgave som bruker flere kapitler. Ny hver uke.'],
      ['#/prove', 'Prøvemodus', 'Velg kapitler, antall oppgaver og tid. Lag en lenke, så får hele klassen de samme oppgavene.'],
      ['#/repetisjon', 'Repetisjon' + (due ? ' (' + due + ')' : ''), 'Oppgavetyper du har bommet på, kommer tilbake til du får dem til.'],
      ['#/feilsok', 'Feilsøking', 'Finn feilen i en kurs med så få målinger som mulig.'],
      ['#/kobling', 'Koblingsoppgaver', 'Lysbryter, trappekobling, korskobling, stikkontakter og motor i stjerne og trekant.']
    ].map(([h, t, p]) => el('a', { class: 'card', href: h }, [el('h3', { text: t }), el('p', { text: p })])))]));

    main.appendChild(el('section', { class: 'how' }, [
      el('h2', { text: 'Slik er hvert kapittel bygd opp' }),
      el('div', { class: 'how-grid' }, [
        el('div', {}, [el('b', { text: '1. Spørsmålet' }), el('p', { text: 'Hvert kapittel starter med et spørsmål du skal kunne svare på etterpå.' })]),
        el('div', {}, [el('b', { text: '2. Prøv selv' }), el('p', { text: 'Skru på verdiene og se hva som skjer, før formelen kommer.' })]),
        el('div', {}, [el('b', { text: '3. Mål i labben' }), el('p', { text: 'Koble instrumentene riktig, og se hva som skjer når du kobler feil.' })]),
        el('div', {}, [el('b', { text: '4. Regn oppgaver' }), el('p', { text: 'Nye tall hver gang, med løsningsforslag steg for steg.' })])
      ])
    ]));
  }

  /* ---------- Labbenken som egen side ---------- */
  function lab(main) {
    main.appendChild(el('section', { class: 'page-head' }, [
      el('h1', { text: 'Labbenken' }),
      el('p', { class: 'lead', html: 'Et fritt koblingsbrett. Bygg kretser med batteri, motstander, lamper og brytere, og mål med voltmeter, amperemeter og ohmmeter. Kretsen lagres automatisk i nettleseren.' })
    ]));
    const host = el('div', { class: 'bench-host' });
    main.appendChild(host);
    new EV.Bench(host, { cols: 22, rows: 12, storageKey: 'fri', presets: EV.benchPresets || [], circuit: EV.benchPresets && EV.benchPresets[0] ? EV.benchPresets[0].circuit : { elements: [] } });
    main.appendChild(el('section', { class: 'prose narrow' }, [
      el('h2', { text: 'Slik bruker du labbenken' }),
      el('ul', {}, [
        el('li', { html: '<b>Plassere:</b> velg en komponent og dra fra ett punkt til et annet. Et klikk gir en komponent på to ruter.' }),
        el('li', { html: '<b>Koble:</b> ledninger henger sammen der endepunktene møtes. En prikk viser et knutepunkt.' }),
        el('li', { html: '<b>Endre:</b> velg <i>Velg</i> og klikk på en komponent. Verdiene endrer du i panelet til høyre.' }),
        el('li', { html: '<b>Bryter:</b> klikk på den med <i>Velg</i> for å slå av og på.' }),
        el('li', { html: '<b>Strøm og spenning:</b> prikkene viser strømmen (fart = størrelse). Fargen på ledningene viser potensialet: rødt er høyt, grått er 0 V.' }),
        el('li', { html: '<b>Feilkobling:</b> labbenken oppfører seg som virkeligheten. Et amperemeter i parallell over en kilde løser ut sikringen, og et ohmmeter i en krets med spenning viser feil.' })
      ])
    ]));
  }

  /* ---------- Ruter ---------- */
  function route() {
    const main = document.getElementById('main');
    EV.clear(main);
    const parts = (location.hash.replace(/^#\/?/, '') || '').split('/');
    document.querySelectorAll('.topnav a[data-nav]').forEach(a => a.classList.remove('active'));
    let navKey = 'home';
    if (parts[0] === 'kapittel') {
      const ch = EV.chapters.find(c => c.id === parts[1]);
      if (ch && ch.render) {
        document.title = ch.nr + ' ' + ch.title + ' · Elektroverkstedet';
        ch.render(main, ch);
        if (parts[2]) {
          const t = document.getElementById(parts[2]);
          if (t) requestAnimationFrame(() => t.scrollIntoView({ block: 'start' }));
        } else window.scrollTo(0, 0);
        return;
      }
      document.title = 'Elektroverkstedet';
      home(main);
    } else if (parts[0] === 'labbenk') {
      navKey = 'labbenk';
      document.title = 'Labbenken · Elektroverkstedet';
      lab(main);
    } else if (EV.pages && EV.pages[parts[0]]) {
      navKey = (EV.pageNav && EV.pageNav[parts[0]]) || parts[0];
      document.title = 'Elektroverkstedet';
      EV.pages[parts[0]](main, parts);
      const h = main.querySelector('h1');
      if (h) document.title = h.textContent + ' · Elektroverkstedet';
    } else {
      document.title = 'Elektroverkstedet';
      home(main);
    }
    const a = document.querySelector('.topnav a[data-nav="' + navKey + '"]');
    if (a) a.classList.add('active');
    window.scrollTo(0, 0);
  }

  // Lenker inne i et kapittel (#/kapittel/x/seksjon) skal bare rulle, ikke tegne alt på nytt
  let lastChapter = null;
  window.addEventListener('hashchange', () => {
    const parts = location.hash.replace(/^#\/?/, '').split('/');
    if (parts[0] === 'kapittel' && parts[1] === lastChapter && parts[2]) {
      const t = document.getElementById(parts[2]);
      if (t) { t.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    }
    lastChapter = parts[0] === 'kapittel' ? parts[1] : null;
    route();
  });

  document.addEventListener('DOMContentLoaded', () => {
    document.body.prepend(header());
    const p = location.hash.replace(/^#\/?/, '').split('/');
    lastChapter = p[0] === 'kapittel' ? p[1] : null;
    route();
  });
})(window.EV);
