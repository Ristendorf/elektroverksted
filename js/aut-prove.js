/* Automasjon – øvingseksamen (AUT2102 og AUT3103) og fagprøvesimulator.
   Oppgavene er laget for øving og er ikke tidligere eksamenssett. */
(function (EV) {
  'use strict';
  const A = EV.AUT, el = EV.el, M = A.motor;
  const { pill, maalPill, meter, stjerneEl } = M;
  const AUTO = ['mc', 'flere', 'tall', 'rekke', 'par'];
  const st = { get: (k, d) => EV.store.get(k, d), set: (k, v) => EV.store.set(k, v) };

  function tekstFelt(nokkel, rows, label) {
    const ta = el('textarea', { class: 'aut-textarea', rows: rows || 6, 'aria-label': label || 'Ditt svar' });
    ta.value = st.get('autTekst', {})[nokkel] || '';
    ta.addEventListener('input', () => { const t = st.get('autTekst', {}); t[nokkel] = ta.value; st.set('autTekst', t); });
    return ta;
  }
  const kortMaal = kode => { const t = A.MAAL[kode] ? A.MAAL[kode].tekst : kode; return t.length > 110 ? t.slice(0, 107).replace(/\s+\S*$/, '') + ' …' : t; };

  /* =====================================================================
     Eksamen
     ===================================================================== */
  function pool(kode) {
    const out = [];
    for (const { omr, op } of M.alleOppdrag()) {
      const mm = op.maal.filter(k => A.MAAL[k] && A.MAAL[k].eksamen === kode);
      if (!mm.length) continue;
      op.steg.forEach(s => { if (AUTO.includes(s.type)) out.push({ omr, op, s, maal: mm }); });
    }
    return out;
  }
  function velg(kode, n) {
    const p = M.stokk(pool(kode)), valgt = [], brukt = new Set();
    for (const x of p) if (valgt.length < n && !brukt.has(x.op.id)) { valgt.push(x); brukt.add(x.op.id); }
    for (const x of p) if (valgt.length < n && !valgt.includes(x)) valgt.push(x);
    return M.stokk(valgt);
  }

  function eksamenOversikt(root) {
    root.appendChild(el('header', { class: 'aut-pagehead' }, [
      el('p', { class: 'aut-eyebrow', text: 'SLUTTVURDERING' }),
      el('h1', { text: 'Øvingseksamen' }),
      el('p', { class: 'aut-lead', text: 'Begge eksamenene er tverrfaglige og skriftlige. De utarbeides sentralt og sensureres lokalt, og består av en forberedelsesdel og en eksamensdag. Her kan du øve på begge delene.' })
    ]));
    root.appendChild(el('div', { class: 'aut-big3 two' }, Object.values(A.EKSAMEN).map(e => {
      const best = st.get('autEksamenBest', {})[e.kode];
      const koder = Object.keys(A.MAAL).filter(k => A.MAAL[k].eksamen === e.kode);
      return el('a', { class: 'aut-big3-card', href: '#/automasjon/eksamen/' + e.kode }, [
        pill(e.kode, 'mono'), el('h3', { text: e.navn }), el('p', { text: e.om }),
        el('p', { class: 'aut-small', text: e.trinn + ' · læreplan ' + e.plan + ' · ' + koder.length + ' kompetansemål · ' + pool(e.kode).length + ' oppgaver i banken' + (best != null ? ' · beste resultat ' + Math.round(best) + ' %' : '') }),
        el('span', { class: 'aut-arrow', text: 'Åpne →' })
      ]);
    })));
    root.appendChild(el('p', { class: 'aut-note', html: 'Oppgavene her er laget for øving. Tidligere eksamenssett og vurderingsveiledninger finner du hos <a href="https://www.udir.no/eksamen-og-prover/" target="_blank" rel="noopener">Utdanningsdirektoratet ↗</a>.' }));
  }

  function eksamenSide(root, kode) {
    const e = A.EKSAMEN[kode];
    const caser = (A.eksamenCaser || []).filter(c => c.eksamen === kode);
    const best = st.get('autEksamenBest', {})[kode];
    root.appendChild(el('a', { class: 'aut-back', href: '#/automasjon/eksamen', text: '← Øvingseksamen' }));
    root.appendChild(el('header', { class: 'aut-pagehead' }, [pill(kode, 'mono dark'), el('h1', { text: e.navn }), el('p', { class: 'aut-lead', text: e.om })]));
    let antall = 20;
    const valg = el('div', { class: 'aut-seg inline', role: 'group', 'aria-label': 'Antall oppgaver' }, [10, 20, 30].map(n => el('button', { type: 'button', class: 'aut-tog', 'aria-pressed': String(n === antall), onclick: ev => { antall = n; valg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === ev.currentTarget))); } }, n + ' oppgaver')));
    root.appendChild(el('section', { class: 'aut-card' }, [
      el('h2', { text: 'Del 1: Oppgaver på tid' }),
      el('p', { text: 'Blandede oppgaver fra alle kompetansemålene i ' + e.plan + '. Du har to minutter per oppgave og ett forsøk på hver. Til slutt ser du resultatet for hvert kompetansemål, og hvilke oppdrag du bør øve mer på.' }),
      valg,
      el('div', { class: 'aut-ctl' }, [el('button', { class: 'btn aut-btn', type: 'button', onclick: () => { location.hash = '#/automasjon/eksamen/' + kode + '/prove/' + antall; } }, 'Start øvingsprøven'), best != null ? el('span', { class: 'aut-small', text: 'Beste resultat: ' + Math.round(best) + ' %' }) : null])
    ]));
    root.appendChild(el('section', { class: 'aut-card' }, [
      el('h2', { text: 'Del 2: Caseoppgaver' }),
      el('p', { text: 'Som på eksamen får du en forberedelsesdel som beskriver et anlegg, og oppgaver som bygger på den. Skriv svarene, og sammenlign med sensorveiledningen etterpå.' }),
      el('div', { class: 'aut-caselist' }, caser.map(c => {
        const sj = st.get('autEksSjekk', {})[c.id] || {}, tot = c.oppgaver.reduce((a, o) => a + o.sjekk.length, 0), har = Object.values(sj).filter(Boolean).length;
        return el('a', { class: 'aut-caseitem', href: '#/automasjon/eksamen/' + kode + '/' + c.id }, [el('b', { text: c.tittel }), el('small', { text: c.oppgaver.length + ' oppgaver · ' + har + ' av ' + tot + ' sensorpunkter dekket' }), meter(har / tot)]);
      }))
    ]));
  }

  function eksamenProve(root, kode, n) {
    const e = A.EKSAMEN[kode];
    const items = velg(kode, n);
    const tid = items.length * 120;
    let igjen = tid, i = 0, ferdig = false;
    const scores = [];
    root.appendChild(el('a', { class: 'aut-back', href: '#/automasjon/eksamen/' + kode, text: '← Avbryt' }));
    const klokke = el('b', { class: 'aut-clock' });
    const teller = el('span');
    const bar = el('div', { class: 'aut-exambar' }, [pill(kode, 'mono dark'), teller, klokke]);
    const stage = el('div', { class: 'aut-stage' });
    root.append(el('h1', { class: 'sr-only', text: 'Øvingsprøve ' + kode }), bar, stage);
    const tik = setInterval(() => {
      if (!document.body.contains(root)) { clearInterval(tik); return; }
      igjen--; vis();
      if (igjen <= 0) slutt(true);
    }, 1000);
    function vis() {
      const mm = Math.max(0, Math.floor(igjen / 60)), ss = Math.max(0, igjen % 60);
      klokke.textContent = mm + ':' + String(ss).padStart(2, '0');
      klokke.classList.toggle('lite', igjen < 60);
      teller.textContent = 'Oppgave ' + Math.min(i + 1, items.length) + ' av ' + items.length;
    }
    function neste() {
      vis();
      EV.clear(stage);
      if (i >= items.length) return slutt(false);
      const x = items[i], box = el('div');
      stage.append(el('div', { class: 'aut-examsrc' }, [el('small', { text: x.omr.navn + ' · ' }), ...x.maal.map(maalPill)]), box);
      M.visSteg(box, x.s, score => {
        scores[i] = score;
        box.appendChild(el('div', { class: 'aut-ctl' }, el('button', { class: 'btn aut-next', type: 'button', onclick: () => { i++; neste(); } }, i + 1 < items.length ? 'Neste oppgave →' : 'Lever')));
      }, { enForsok: true });
    }
    function slutt(tidUte) {
      if (ferdig) return; ferdig = true; clearInterval(tik);
      const riktig = scores.filter(s => s >= 1).length, prosent = 100 * riktig / items.length;
      const logg = st.get('autEksamenLogg', []); logg.push({ dato: M.iDag(), eksamen: kode, riktig, antall: items.length, prosent }); st.set('autEksamenLogg', logg.slice(-100));
      const best = st.get('autEksamenBest', {}); if (items.length >= 10) best[kode] = Math.max(best[kode] || 0, prosent); st.set('autEksamenBest', best);
      M.loggDag();
      const nye = M.sjekkPrestasjoner();
      // per kompetansemål
      const per = {};
      items.forEach((x, k) => x.maal.forEach(m => { per[m] = per[m] || { r: 0, n: 0 }; per[m].n++; if (scores[k] >= 1) per[m].r++; }));
      const rader = Object.keys(per).sort((a, b) => per[a].r / per[a].n - per[b].r / per[b].n);
      const svake = rader.filter(m => per[m].r / per[m].n < 0.67).slice(0, 5);
      EV.clear(stage);
      bar.remove();
      stage.appendChild(el('div', { class: 'aut-result' }, [
        pill(tidUte ? 'TIDEN ER UTE' : 'LEVERT', 'violet'),
        el('h2', { text: 'Resultat: ' + Math.round(prosent) + ' %' }),
        el('p', { class: 'aut-big', html: '<b>' + riktig + '</b> av ' + items.length + ' riktige · brukte ' + Math.ceil((tid - Math.max(0, igjen)) / 60) + ' av ' + Math.round(tid / 60) + ' minutter' }),
        el('p', { text: prosent >= 85 ? 'Svært godt. Gå videre til caseoppgavene og fagprøven.' : prosent >= 70 ? 'Godt. Øv litt mer på målene nederst i lista.' : prosent >= 50 ? 'Du er på vei. Øv på oppdragene for de svakeste målene og prøv igjen.' : 'Ta oppdragene for målene under, og prøv igjen etterpå.' }),
        el('p', { class: 'aut-small', text: 'Prosenten er ikke en karakter. Den skriftlige eksamenen vurderes med karakter 1–6 ut fra hele besvarelsen.' }),
        nye.length ? el('div', { class: 'aut-newach' }, [el('b', { text: 'Ny prestasjon: ' }), nye.map(p => p.navn).join(', ')]) : null
      ]));
      stage.appendChild(el('h2', { text: 'Resultat per kompetansemål' }));
      stage.appendChild(el('div', { class: 'aut-tabwrap' }, el('table', { class: 'aut-tab' }, [
        el('thead', {}, el('tr', {}, ['Mål', 'Kompetansemål', 'Riktige'].map(h => el('th', { text: h })))),
        el('tbody', {}, rader.map(m => el('tr', { class: per[m].r === per[m].n ? 'ok' : per[m].r === 0 ? 'bad' : '' }, [el('td', {}, maalPill(m)), el('td', { text: kortMaal(m) }), el('td', { class: 'mono', text: per[m].r + '/' + per[m].n })])))
      ])));
      if (svake.length) {
        stage.appendChild(el('h2', { text: 'Øv mer på dette' }));
        stage.appendChild(el('div', { class: 'aut-caselist' }, svake.flatMap(m => M.dekker(m).slice(0, 2).map(({ omr, op }) => el('a', { class: 'aut-caseitem', href: '#/automasjon/oppdrag/' + op.id }, [el('b', { text: op.tittel }), el('small', { text: omr.navn + ' · ' + m })])))));
      }
      stage.appendChild(el('div', { class: 'aut-ctl' }, [el('button', { class: 'btn', type: 'button', onclick: () => { EV.clear(root); eksamenProve(root, kode, n); } }, 'Ny prøve'), el('a', { class: 'btn ghost', href: '#/automasjon/eksamen/' + kode }, 'Til ' + e.kode)]));
    }
    neste();
  }

  function eksamenCase(root, kode, id) {
    const c = (A.eksamenCaser || []).find(x => x.id === id && x.eksamen === kode);
    if (!c) return A.sider.ikkeFunnet(root);
    const alleSjekk = st.get('autEksSjekk', {}), sj = alleSjekk[c.id] = alleSjekk[c.id] || {};
    root.appendChild(el('a', { class: 'aut-back', href: '#/automasjon/eksamen/' + kode, text: '← ' + kode }));
    root.appendChild(el('header', { class: 'aut-pagehead' }, [pill(kode + ' · ØVINGSCASE', 'mono dark'), el('h1', { text: c.tittel }), el('p', { class: 'aut-small', text: 'Laget for øving. Dette er ikke et tidligere eksamenssett.' })]));
    root.appendChild(el('section', { class: 'aut-card aut-prep' }, [el('h2', { text: 'Forberedelsesdel' }), ...c.forberedelse.map(t => el('p', { text: t })), el('p', { class: 'aut-small', text: 'På eksamen får du forberedelsesdelen før eksamensdagen. Bruk tiden på å sette deg inn i anlegget, finne fagstoff og lage notater.' })]));
    const sum = el('p', { class: 'aut-sum' });
    const oppdaterSum = () => { const tot = c.oppgaver.reduce((a, o) => a + o.sjekk.length, 0), har = Object.values(sj).filter(Boolean).length; sum.innerHTML = 'Du har dekket <b>' + har + '</b> av ' + tot + ' punkter i sensorveiledningen.'; };
    c.oppgaver.forEach(o => {
      const vei = el('div', { class: 'aut-sensor', hidden: true }, [el('h4', { text: 'Sensorveiledning – dette bør være med' }), el('ul', { class: 'aut-sjekk' }, o.sjekk.map((t, k) => {
        const key = o.nr + ':' + k;
        const cb = el('input', { type: 'checkbox', checked: sj[key] ? true : null, onchange: ev => { sj[key] = ev.target.checked; st.set('autEksSjekk', alleSjekk); oppdaterSum(); } });
        return el('li', {}, el('label', {}, [cb, el('span', { text: t })]));
      })), el('small', { text: 'Kryss av for punktene som er med i svaret ditt.' })]);
      const knapp = el('button', { class: 'btn ghost', type: 'button', onclick: () => { vei.hidden = !vei.hidden; knapp.textContent = vei.hidden ? 'Vis sensorveiledning' : 'Skjul sensorveiledning'; } }, 'Vis sensorveiledning');
      root.appendChild(el('section', { class: 'aut-card aut-oppg' }, [
        el('div', { class: 'aut-oppg-top' }, [el('h3', { text: 'Oppgave ' + o.nr }), el('div', { class: 'aut-maalrow' }, o.maal.map(maalPill))]),
        el('p', { text: o.tekst }),
        tekstFelt('eks:' + c.id + ':' + o.nr, 6, 'Svar på oppgave ' + o.nr),
        el('div', { class: 'aut-ctl' }, knapp), vei
      ]));
    });
    oppdaterSum();
    root.appendChild(sum);
  }

  A.sider.eksamen = function (root, p) {
    if (!p[0]) return eksamenOversikt(root);
    if (!A.EKSAMEN[p[0]]) return A.sider.ikkeFunnet(root);
    if (p[1] === 'prove') return eksamenProve(root, p[0], Math.max(5, Math.min(40, parseInt(p[2], 10) || 20)));
    if (p[1]) return eksamenCase(root, p[0], p[1]);
    eksamenSide(root, p[0]);
  };

  /* =====================================================================
     Fagprøve
     ===================================================================== */
  const NEMND = [
    ['Planlegging', ['Arbeidsbeskrivelsen er realistisk, og valgene er begrunnet', 'SJA-en dekker de reelle farene og har tiltak', 'Materialliste, I/O-liste og tidsplan er komplette']],
    ['Gjennomføring', ['Arbeidet er fagmessig og følger forskrifter, normer og produsentens dokumentasjon', 'Sikkerheten ble ivaretatt hele tiden (FSE, avlåsing, sikkerhetsfunksjoner testet)', 'Problemer og feil ble løst systematisk', 'Kvalitet og estetikk i arbeidet er god']],
    ['Dokumentasjon', ['Dokumentasjonen er komplett, lesbar og «som bygget»', 'Testprotokollene viser at anlegget er kontrollert, og at avvik er rettet']],
    ['Egenvurdering', ['Egenvurderingen er ærlig og konkret', 'Avvik fra planen er forklart, og det er forslag til forbedringer']]
  ];

  function fpData(c) { const all = st.get('autFagprove', {}); return all[c.id] || { steg: {}, nemnd: {} }; }
  function fpLagre(c, d) { const all = st.get('autFagprove', {}); all[c.id] = d; st.set('autFagprove', all); }

  function fagproveOversikt(root) {
    root.appendChild(el('header', { class: 'aut-pagehead' }, [
      el('p', { class: 'aut-eyebrow', text: 'FAGPRØVESIMULATOR' }),
      el('h1', { text: 'Fagprøven' }),
      el('p', { class: 'aut-lead', text: 'Øv på hele løpet. Du planlegger jobben, gjennomfører den i simulatoren og PLS-delen, dokumenterer og vurderer ditt eget arbeid. Til slutt går du gjennom prøvenemndas sjekkliste og de muntlige spørsmålene.' })
    ]));
    root.appendChild(el('div', { class: 'aut-facts' }, [
      ['Minst 10 virkedager', 'Fagprøven i automatiseringsfaget varer i minst ti virkedager.'],
      ['Fire deler', 'Planlegging, gjennomføring, dokumentasjon og egenvurdering. Alle delene vurderes.'],
      ['Eksamen først', 'Den tverrfaglige eksamenen (AUT3103) må være bestått før du kan gå opp.'],
      ['Tre utfall', 'Prøvenemnda setter bestått meget godt, bestått eller ikke bestått.']
    ].map(([t, p]) => el('div', {}, [el('b', { text: t }), el('p', { text: p })]))));
    root.appendChild(el('div', { class: 'aut-fpcases' }, (A.fagproveCaser || []).map(c => {
      const n = M.fagproveFaserFerdig(c);
      return el('a', { class: 'aut-fpcase', href: '#/automasjon/fagprove/' + c.id }, [
        el('div', { class: 'aut-area-art' }, A.iso.bygning(c.bygg, n / 4)),
        el('div', { class: 'aut-area-body' }, [pill('FAGPRØVE · ' + c.dager + ' DAGER', 'dark'), el('h3', { text: c.tittel }), el('p', { text: c.oppdrag }), meter(n / 4), el('small', { text: n + ' av 4 faser gjennomført' })])
      ]);
    })));
    root.appendChild(el('p', { class: 'aut-note', text: 'Casene er laget for øving. På den ekte fagprøven lager prøvenemnda oppgaven ut fra læreplanen og bedriften du er lærling i.' }));
  }

  function fagproveCase(root, id, faseId) {
    const c = (A.fagproveCaser || []).find(x => x.id === id);
    if (!c) return A.sider.ikkeFunnet(root);
    const d = fpData(c);
    const fase = c.faser.find(f => f.id === faseId) || null;
    root.appendChild(el('a', { class: 'aut-back', href: fase ? '#/automasjon/fagprove/' + c.id : '#/automasjon/fagprove', text: fase ? '← ' + c.tittel : '← Fagprøven' }));
    root.appendChild(el('header', { class: 'aut-order' }, [
      el('div', { class: 'aut-order-head' }, [pill('FAGPRØVE · ' + c.dager + ' VIRKEDAGER', 'mono violet')]),
      el('h1', { text: c.tittel }),
      el('p', { class: 'aut-order-text', text: c.oppdrag }),
      el('div', { class: 'aut-maalrow' }, [el('small', { text: 'Kompetansemål: ' }), ...c.maal.map(maalPill)])
    ]));
    const ferdigFase = f => f.steg.every((_, i) => d.steg[f.id + ':' + i] != null);
    root.appendChild(el('ol', { class: 'aut-phases' }, c.faser.map((f, k) => el('li', { class: (ferdigFase(f) ? 'done' : '') + (fase === f ? ' now' : '') }, el('a', { href: '#/automasjon/fagprove/' + c.id + '/' + f.id }, [el('span', { class: 'n', text: ferdigFase(f) ? '✓' : String(k + 1) }), el('span', { text: f.navn })])))));

    if (!fase) {
      // Oversikt over casen, prøvenemnda og muntlig
      const alle = c.faser.every(ferdigFase);
      const forste = c.faser.find(f => !ferdigFase(f)) || c.faser[0];
      root.appendChild(el('div', { class: 'aut-ctl' }, [el('a', { class: 'btn aut-btn', href: '#/automasjon/fagprove/' + c.id + '/' + forste.id }, alle ? 'Gå gjennom fasene igjen' : 'Fortsett: ' + forste.navn), el('button', { class: 'btn ghost', type: 'button', onclick: () => lastNed(c) }, 'Last ned tekstene dine')]));
      const nemnd = el('section', { class: 'aut-card' }, [el('h2', { text: 'Prøvenemndas sjekkliste' }), el('p', { text: 'Prøvenemnda vurderer alle fire delene. Gå gjennom lista og vær ærlig med deg selv. Det er dette nemnda ser etter.' })]);
      NEMND.forEach(([del, pkt], di) => {
        nemnd.appendChild(el('h3', { text: del }));
        nemnd.appendChild(el('ul', { class: 'aut-sjekk' }, pkt.map((t, k) => {
          const key = di + ':' + k;
          return el('li', {}, el('label', {}, [el('input', { type: 'checkbox', checked: d.nemnd[key] ? true : null, onchange: ev => { d.nemnd[key] = ev.target.checked; fpLagre(c, d); } }), el('span', { text: t })]));
        })));
      });
      root.appendChild(nemnd);
      root.appendChild(el('section', { class: 'aut-card' }, [
        el('h2', { text: 'Muntlige spørsmål fra nemnda' }),
        el('p', { text: 'Nemnda spør ofte om valgene dine underveis og i samtalen etterpå. Svar høyt for deg selv før du ser forslaget.' }),
        ...c.muntlig.map(([sp, sv]) => el('details', { class: 'aut-oral' }, [el('summary', { text: sp }), el('p', { text: sv })]))
      ]));
      return;
    }

    root.appendChild(el('section', { class: 'aut-card aut-phase-intro' }, [el('h2', { text: fase.navn }), el('p', { text: fase.om })]));
    fase.steg.forEach((s, i) => {
      const key = fase.id + ':' + i;
      const wrap = el('section', { class: 'aut-card aut-fpstep' });
      root.appendChild(wrap);
      const tegn = () => {
        EV.clear(wrap);
        wrap.appendChild(el('div', { class: 'aut-oppg-top' }, [el('h3', { text: 'Oppgave ' + (i + 1) }), el('span', { class: 'aut-small', text: M.poengFor(s) + ' poeng' })]));
        if (d.steg[key] != null) {
          wrap.appendChild(el('p', { class: 'aut-donebox', html: '✓ Gjennomført · ' + Math.round(M.poengFor(s) * d.steg[key]) + ' av ' + M.poengFor(s) + ' poeng' }));
          wrap.appendChild(el('button', { class: 'btn ghost', type: 'button', onclick: () => { delete d.steg[key]; fpLagre(c, d); tegn(); } }, 'Gjør på nytt'));
          return;
        }
        const box = el('div');
        wrap.appendChild(box);
        M.visSteg(box, s, score => {
          d.steg[key] = score; fpLagre(c, d); M.loggDag();
          const nye = M.sjekkPrestasjoner();
          if (nye.length) box.appendChild(el('div', { class: 'aut-newach' }, [el('b', { text: 'Ny prestasjon: ' }), nye.map(p => p.navn).join(', ')]));
          if (fase.steg.every((_, k) => d.steg[fase.id + ':' + k] != null)) {
            const idx = c.faser.indexOf(fase), nf = c.faser[idx + 1];
            root.appendChild(el('div', { class: 'aut-result' }, [pill('FASEN ER FERDIG', 'violet'), el('h2', { text: fase.navn + ' er gjennomført' }), el('div', { class: 'aut-ctl' }, [nf ? el('a', { class: 'btn', href: '#/automasjon/fagprove/' + c.id + '/' + nf.id }, 'Neste fase: ' + nf.navn + ' →') : el('a', { class: 'btn', href: '#/automasjon/fagprove/' + c.id }, 'Til prøvenemndas vurdering →')])]));
          }
        }, { tekstNokkel: 'fp:' + c.id + ':' + key, fokus: false });
      };
      tegn();
    });
  }

  function lastNed(c) {
    const t = st.get('autTekst', {});
    const linjer = ['FAGPRØVE (øving): ' + c.tittel, '', c.oppdrag, ''];
    c.faser.forEach(f => f.steg.forEach((s, i) => { if (s.type === 'tekst') { linjer.push('== ' + f.navn + ' ==', s.q, '', t['fp:' + c.id + ':' + f.id + ':' + i] || '(ikke skrevet)', ''); } }));
    const blob = new Blob([linjer.join('\n')], { type: 'text/plain;charset=utf-8' });
    const a = el('a', { href: URL.createObjectURL(blob), download: 'fagprove-' + c.id + '.txt' });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  A.sider.fagprove = function (root, p) {
    if (!p[0]) return fagproveOversikt(root);
    fagproveCase(root, p[0], p[1]);
  };
})(window.EV);
