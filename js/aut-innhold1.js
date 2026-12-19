/* Automasjon – innhold del 1: hjelpere og områdene 1–5.
   Hvert område har fire oppdrag (arbeidsordrer). Hvert oppdrag har fagstoff og steg.
   Stegtyper: mc (ett riktig svar, fasit er alltid første alternativ – rekkefølgen stokkes i visningen),
   flere (velg alle riktige), tall (regneoppgave med nye tall), rekke (sett i riktig rekkefølge),
   par (koble sammen), koble (tegn signalveiene i en P&ID), sloyfe (sett i drift og tune en sløyfe
   i simulatoren), pls (løs et PLS-anlegg i PLS-delen).
   Nye oppdrag legges til bakerst i sitt område, slik at lagret fremgang følger riktig oppdrag. */
window.EV = window.EV || {};
(function (EV) {
  'use strict';
  const A = EV.AUT = EV.AUT || {};
  A.omrader = A.omrader || [];

  /* ---------- Hjelpere ---------- */
  const r = {
    int(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); },
    step(a, b, s) { const n = Math.round((b - a) / s); return +(a + s * Math.floor(Math.random() * (n + 1))).toFixed(6); },
    pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  };
  /** Tall med norsk komma og høyst `sig` gjeldende siffer */
  function f(v, sig) {
    if (!isFinite(v)) return '–';
    const x = Number(Number(v).toPrecision(sig || 4));
    return String(x).replace('.', ',');
  }
  const L = A.lag = {
    r, f,
    mc: (q, opts, forkl) => ({ type: 'mc', q, opts, forkl }),
    mcGen: gen => ({ type: 'mc', gen }),
    flere: (q, opts, fasit, forkl) => ({ type: 'flere', q, opts, fasit, forkl }),
    tall: gen => ({ type: 'tall', gen }),
    rekke: (q, items, forkl) => ({ type: 'rekke', q, items, forkl }),
    par: (q, par, forkl) => ({ type: 'par', q, par, forkl }),
    omr: def => { A.omrader.push(def); return def; }
  };
  const { mc, mcGen, flere, tall, rekke, par } = L;

  /* =====================================================================
     1 Sikkerhet først
     ===================================================================== */
  L.omr({
    id: 'sikkerhet', nr: 1, navn: 'Sikkerhet først', tagg: 'SJA · FSE · LOTO', bygg: 'verksted',
    kort: 'Sikker jobbanalyse, de fem sikkerhetsreglene, førstehjelp og risikovurdering av maskiner.',
    oppdrag: [
      {
        id: 'sik-sja', tittel: 'Sikker jobbanalyse før jobben', maal: ['KM5086', 'KM5077', 'KM12953'],
        ordre: 'I morgen tidlig skal du bytte nivågiveren LT-101 på kjemikalietanken TK-101. Tanken står i drift, og giveren sitter på tanktaket. Lag en sikker jobbanalyse (SJA) før du begynner.',
        fag: [
          'En SJA går gjennom jobben trinn for trinn: hva kan gå galt, hvor alvorlig er det, og hvilke tiltak trengs før dere starter.',
          'Risiko = sannsynlighet × konsekvens. Høy risiko krever tiltak før jobben kan starte.',
          'Tiltakshierarkiet: fjern faren først, så tekniske tiltak, så organisatoriske tiltak. Verneutstyr er siste skanse.',
          'Alle som deltar i jobben, er med på SJA-en. Den som leder arbeidet, sørger for at den blir gjennomført og fulgt.'
        ],
        steg: [
          rekke('Sett tiltakene i riktig prioritet. Det beste tiltaket skal stå øverst.', ['Fjerne faren (f.eks. tømme og rengjøre tanken)', 'Tekniske tiltak (skjerming, sperring, avlåsing)', 'Organisatoriske tiltak (prosedyre, arbeidstillatelse, opplæring)', 'Personlig verneutstyr (briller, hansker, fallsele)'], 'Tiltakshierarkiet: et tiltak som fjerner faren, virker alltid. Verneutstyr virker bare hvis det brukes riktig hver gang.'),
          flere('Hvilke farer hører hjemme i SJA-en for denne jobben?', ['Søl og sprut av kjemikalier', 'Trykk i tanken når giveren løsnes', 'Spenning i giverens krets', 'Fall fra tanktaket', 'Radioen i kontrollrommet står for høyt'], [0, 1, 2, 3], 'Kjemikalier, trykk, spenning og arbeid i høyden er reelle farer ved jobben. Radioen har ingenting med jobben å gjøre.'),
          tall(() => { const s = r.int(1, 5), k = r.int(1, 5); return { q: `En fare har sannsynlighet <b>${s}</b> og konsekvens <b>${k}</b> på en skala fra 1 til 5. Hva blir risikotallet?`, svar: s * k, enhet: '', tol: 0, steg: ['Risiko = sannsynlighet × konsekvens', `${s} × ${k} = <b>${s * k}</b>`, s * k >= 12 ? 'Høy risiko: tiltak må på plass før jobben starter.' : s * k >= 6 ? 'Middels risiko: vurder tiltak.' : 'Lav risiko.'] }; }),
          mc('Hvem har ansvaret for at SJA-en blir gjennomført og fulgt?', ['Den som leder arbeidet, og alle som deltar, er med på den', 'Bare verneombudet', 'Bare HMS-avdelingen', 'Ingen, SJA er frivillig'], 'Den som leder jobben, sørger for at SJA-en gjennomføres. Alle som deltar, skal være med, fordi de kjenner jobben best.')
        ]
      },
      {
        id: 'sik-fse', tittel: 'De fem sikkerhetsreglene', maal: ['KM5076', 'KM12952', 'KM5077'],
        ordre: 'Pumpemotoren P-101 skal kobles fra for å bytte lager. Du skal gjøre motorkursen spenningsløs og sikker etter FSE før mekanikerne begynner.',
        fag: [
          'FSE er forskrift om sikkerhet ved arbeid i og drift av elektriske anlegg.',
          'Arbeid på frakoblet anlegg: 1) frakoble, 2) sikre mot innkobling, 3) kontrollere at anlegget er spenningsløst, 4) jorde og kortslutte, 5) skjerme mot andre spenningssatte deler.',
          'Jording og kortslutning skal alltid gjøres på høyspenning. På lavspenning gjøres det når det er fare for tilbakemating eller induserte spenninger.',
          'Avlåsing (LOTO): egen hengelås og merkeskilt på bryteren. Prøv å starte for å kontrollere at ingenting går.'
        ],
        steg: [
          rekke('Sett de fem sikkerhetsreglene i riktig rekkefølge.', ['Frakoble', 'Sikre mot innkobling', 'Kontrollere at anlegget er spenningsløst', 'Jorde og kortslutte', 'Skjerme mot andre spenningssatte deler'], 'Rekkefølgen er viktig: du kan ikke kontrollere spenningsløshet før du har frakoblet og sikret, og du jorder ikke før du har kontrollert.'),
          mc('Du har slått av bryteren og satt på hengelås og skilt. Hva er neste steg?', ['Kontrollere spenningsløshet med en godkjent spenningsprøver', 'Begynne å koble fra motoren', 'Ringe kontrollrommet og si at jobben er ferdig', 'Jorde og kortslutte uten å måle'], 'Regel 3: kontroller at anlegget er spenningsløst før noen tar i det.'),
          mc('Hvorfor tester du spenningsprøveren mot en kjent spenning før og etter målingen?', ['For å vite at prøveren virker, så «ingen spenning» virkelig betyr ingen spenning', 'Fordi forskriften krever to målinger av samme punkt', 'For å lade opp batteriet i prøveren', 'For å kalibrere prøveren'], 'Et defekt instrument viser 0 V. Testen før og etter beviser at instrumentet virket da du målte.'),
          flere('Hva hører med i en god avlåsing (LOTO) av motoren?', ['Personlig hengelås på hovedbryteren eller sikkerhetsbryteren', 'Merkeskilt med navn, dato og telefonnummer', 'Prøvestart for å kontrollere at motoren ikke går', 'En kollega som holder fingeren på bryteren', 'Bare trykke nødstopp'], [0, 1, 2], 'Nødstopp og en kollega er ikke en avlåsing. Lås, skilt og en kontroll av at maskinen ikke kan startes, er det.')
        ]
      },
      {
        id: 'sik-forste', tittel: 'Førstehjelp ved strømulykke', maal: ['KM5076', 'KM12952'],
        ordre: 'Øvelse: en kollega ligger ved et åpent koblingsskap og reagerer ikke. Gjør de riktige tingene i riktig rekkefølge.',
        fag: [
          'Bryt strømmen før du tar i personen. Hvis det ikke går (bare på lavspenning), flytt personen med noe som isolerer.',
          'Reagerer ikke og puster ikke normalt: ring 113 og start hjerte-lunge-redning (HLR) 30:2. Hent hjertestarter.',
          'Kompresjoner: 5–6 cm dypt, 100–120 i minuttet, midt på brystet.',
          'Alle som har fått strømgjennomgang, skal til lege. Personskade fra strøm skal meldes til DSB.'
        ],
        steg: [
          rekke('Sett tiltakene i riktig rekkefølge.', ['Bryt strømmen og sikre deg selv', 'Sjekk om personen reagerer', 'Åpne luftveiene og sjekk pusten (høyst 10 sekunder)', 'Ring 113 og få noen til å hente hjertestarter', 'Start HLR: 30 kompresjoner og 2 innblåsninger'], 'Din egen sikkerhet først. Deretter vurderer du bevissthet og pust før du ringer og starter HLR.'),
          mc('En kollega fikk støt fra 230 V, men sier at han føler seg fin. Hva gjør dere?', ['Kollegaen skal til lege, og hendelsen meldes (til DSB ved personskade)', 'Ingenting, når han føler seg fin', 'Han tar resten av dagen fri', 'Dere skriver det i loggboka neste uke'], 'Strøm gjennom kroppen kan gi hjerterytmeforstyrrelser timer etterpå. Lege samme dag, og hendelsen skal meldes.'),
          mc('Hva er riktig dybde og tempo på brystkompresjonene til en voksen?', ['5–6 cm, 100–120 i minuttet', '2–3 cm, 60 i minuttet', '8–10 cm, 150 i minuttet', '1 cm, så fort du klarer'], 'Gjeldende retningslinjer: 5–6 cm dypt og 100–120 kompresjoner i minuttet.'),
          tall(() => { const U = r.pick([50, 120, 230, 400]), R = r.step(1000, 2000, 100), I = U / R * 1000; return { q: `Kroppsmotstanden fra hånd til fot er omtrent <b>${R} Ω</b>, og berøringsspenningen er <b>${U} V</b>. Hvor stor strøm går gjennom kroppen?`, svar: I, enhet: 'mA', tol: 0.02, steg: ['I = U / R', `I = ${U} / ${R} = ${f(I / 1000)} A = <b>${f(I, 3)} mA</b>`, I > 30 ? 'Over 30 mA kan gi hjerteflimmer. Derfor løser en jordfeilbryter ut på 30 mA.' : 'Merkbart og farlig nok til at du kan miste kontrollen over musklene.'] }; })
        ]
      },
      {
        id: 'sik-maskin', tittel: 'Risikovurdering av en maskin', maal: ['KM12923', 'KM12921', 'KM12940', 'KM5086'],
        ordre: 'Cobot har bygget om en pakkemaskin. Før den tas i bruk, må det gjøres en risikovurdering, og den må CE-merkes på nytt.',
        fag: [
          'Maskinforskriften bygger på EUs maskindirektiv. Fra 20. januar 2027 gjelder maskinforordningen (EU) 2023/1230.',
          'NS-EN ISO 12100: bestem grensene for maskinen, finn farene, vurder risikoen og reduser den.',
          'Risikoen reduseres i tre trinn: iboende sikker konstruksjon, deretter vern og sikkerhetsinnretninger, til slutt informasjon og opplæring.',
          'NEK EN 60204-1 (elektrisk utstyr på maskiner): stoppkategori 0, 1 og 2. Nødstopp skal være kategori 0 eller 1.',
          'En vesentlig ombygging kan gjøre deg til produsent. Da må maskinen ha ny risikovurdering, samsvarserklæring og CE-merking.'
        ],
        steg: [
          rekke('Sett trinnene for å redusere risiko (ISO 12100) i riktig rekkefølge.', ['Iboende sikker konstruksjon (fjern eller reduser faren i selve maskinen)', 'Vern og sikkerhetsinnretninger (gjerder, lysgardiner, forriglinger)', 'Informasjon for bruk (skilt, varsler, opplæring, bruksanvisning)'], 'Det som er bygget bort, kan ikke svikte. Advarsler og opplæring kommer sist.'),
          par('Koble stoppkategoriene i NEK EN 60204-1 med riktig beskrivelse.', [['Stoppkategori 0', 'Ukontrollert stopp: energien til motorene kobles bort med en gang'], ['Stoppkategori 1', 'Kontrollert stopp: motorene bremses ned, så kobles energien bort'], ['Stoppkategori 2', 'Kontrollert stopp der energien blir stående på']], 'Kategori 2 er ikke tillatt som nødstopp, fordi motorene fortsatt har energi.'),
          mc('Hvilket dokument viser at maskinen oppfyller kravene, slik at den kan CE-merkes?', ['EU-samsvarserklæringen', 'Fakturaen', 'Kretsskjemaet', 'Vedlikeholdsplanen'], 'Produsenten skriver under på samsvarserklæringen og setter så på CE-merket. Den tekniske dokumentasjonen, også risikovurderingen, skal ligge bak.'),
          mc('Nødstoppen på pakkemaskinen skal fungere som …', ['stoppkategori 0 eller 1', 'stoppkategori 2', 'en vanlig stoppknapp i PLS-programmet', 'en knapp som bare stopper båndet'], 'NEK EN 60204-1: nødstopp skal være stoppkategori 0 eller 1, og den skal virke uavhengig av den vanlige styringen.')
        ]
      }
    ]
  });

  /* =====================================================================
     2 Råvaretanken
     ===================================================================== */
  L.omr({
    id: 'tank', nr: 2, navn: 'Råvaretanken', tagg: 'P&ID · LT · 4–20 mA', bygg: 'tank',
    kort: 'Les P&ID-en, skaler 4–20 mA, velg nivåmåler og lukk den første reguleringssløyfa.',
    oppdrag: [
      {
        id: 'tank-pid', tittel: 'Fra tegning til anlegg', maal: ['KM12938', 'KM5094'],
        ordre: 'Du får P&ID-en for TK-101. Finn ut hva instrumentene heter, og koble signalveien for nivåsløyfa LIC-101.',
        fag: [
          'P&ID (rør- og instrumentskjema) viser prosessen, instrumentene og hvordan de er koblet sammen. Bokstavkodene følger ISA-5.1.',
          'Første bokstav er det som måles: L nivå, P trykk, F strømning, T temperatur, A analyse, S hastighet, W vekt.',
          'Bokstavene etter er funksjonen: T transmitter, I indikator, C regulator, V ventil, E føler, S bryter, A alarm. H og L betyr høy og lav.',
          'Linjer: heltrukket er prosessrør, stiplet er elektrisk signal, og skråstreker (//) betyr pneumatisk signal.'
        ],
        steg: [
          par('Hva betyr taggene?', [['LT', 'Nivåtransmitter'], ['PI', 'Trykkindikator (manometer)'], ['TE', 'Temperaturføler'], ['FIC', 'Strømningsregulator med visning'], ['LSHH', 'Nivåbryter, høy-høy'], ['PSV', 'Sikkerhetsventil (trykkavlastning)']], 'Første bokstav er det som måles, og resten er funksjonen. LSHH = Level Switch High High.'),
          { type: 'koble', q: 'Koble signalveien for nivåsløyfa LIC-101: giveren måler nivået, regulatoren bestemmer, og ventilen gjør jobben. Trykk på to instrumenter for å koble dem.', noder: [{ id: 'LT', navn: 'LT-101', x: 18, y: 30 }, { id: 'LIC', navn: 'LIC-101', x: 50, y: 12 }, { id: 'LV', navn: 'LV-101', x: 82, y: 30 }, { id: 'PI', navn: 'PI-102', x: 30, y: 78 }, { id: 'TT', navn: 'TT-103', x: 70, y: 78 }], fasit: [['LT', 'LIC'], ['LIC', 'LV']], forkl: 'LT-101 sender 4–20 mA til LIC-101. LIC-101 sender pådraget til LV-101. PI-102 og TT-103 er ikke med i sløyfa.' },
          mc('Hva betyr en stiplet linje mellom LT-101 og LIC-101 på P&ID-en?', ['Elektrisk signal, for eksempel 4–20 mA', 'Prosessrør', 'Pneumatisk signal', 'Kapillarrør'], 'ISA-5.1: stiplet linje er elektrisk signal. Pneumatisk signal tegnes med skråstreker.'),
          mc('Hva er forskjellen på en P&ID og et kretsskjema?', ['P&ID viser prosessen og instrumentene, mens kretsskjemaet viser den elektriske koblingen ledning for ledning', 'De viser det samme med forskjellige symboler', 'P&ID brukes bare av elektrikere', 'Kretsskjemaet viser rørdimensjonene'], 'Du trenger begge: P&ID for å forstå prosessen og sløyfene, og kretsskjema og sløyfeskjema for å koble og feilsøke.')
        ]
      },
      {
        id: 'tank-420', tittel: '4–20 mA og skalering', maal: ['KM5094', 'KM5069'],
        ordre: 'LT-101 er montert. Kontroller at signalet kommer riktig fram til PLS-en, og at verdien er skalert riktig.',
        fag: [
          '4–20 mA har «levende null»: 4 mA er laveste verdi, så 0 mA betyr brudd.',
          'NAMUR NE 43: 3,8–20,5 mA er normalt metningsområde. Under 3,6 mA eller over 21 mA betyr feil.',
          'En 2-trådsgiver får strømforsyningen gjennom den samme sløyfa (sløyfematet).',
          'Verdi = Min + (I − 4) / 16 · (Max − Min). Siemens analoginngang: 0–27 648 = 0–100 %.'
        ],
        steg: [
          tall(() => { const lo = 0, hi = r.pick([4, 5, 6, 8]), I = r.step(4.5, 19.5, 0.5), v = lo + (I - 4) / 16 * (hi - lo); return { q: `LT-101 er skalert <b>${lo}–${hi} m</b> = 4–20 mA. Du måler <b>${f(I)} mA</b>. Hvor høyt er nivået?`, svar: v, enhet: 'm', tol: 0.01, steg: ['Nivå = Min + (I − 4)/16 · (Max − Min)', `= ${lo} + (${f(I)} − 4)/16 · ${hi - lo}`, `= <b>${f(v)} m</b>`] }; }),
          tall(() => { const hi = r.pick([4, 5, 6]), v = r.step(0.5, hi - 0.5, 0.25), I = 4 + 16 * v / hi; return { q: `Måleområdet er <b>0–${hi} m</b>. Hvilken strøm skal giveren sende når nivået er <b>${f(v)} m</b>?`, svar: I, enhet: 'mA', tol: 0.01, steg: ['I = 4 + 16 · (Verdi − Min)/(Max − Min)', `I = 4 + 16 · ${f(v)}/${hi}`, `= <b>${f(I)} mA</b>`] }; }),
          tall(() => { const hi = r.pick([4, 6, 8]), raw = r.step(2000, 27000, 500), v = raw / 27648 * hi; return { q: `Analoginngangen (Siemens) leser råverdien <b>${raw}</b>. Måleområdet er <b>0–${hi} m</b>. Hva er nivået?`, svar: v, enhet: 'm', tol: 0.01, steg: ['Nivå = Rå / 27 648 · (Max − Min)', `= ${raw} / 27 648 · ${hi}`, `= <b>${f(v)} m</b>`] }; }),
          mc('PLS-en leser 2,1 mA fra LT-101. Hva betyr det?', ['Feil: under 3,6 mA er brudd eller giverfeil (NAMUR NE 43)', 'Tanken er tom', 'Tanken er halvfull', 'Giveren er i kalibreringsmodus, alt er i orden'], 'Laveste gyldige verdi er 4 mA (tom tank). 2,1 mA er under feilgrensen, så PLS-en skal gi alarm for givefeil og ikke vise «tom tank».')
        ]
      },
      {
        id: 'tank-niva', tittel: 'Velg nivåmåler', maal: ['KM5094', 'KM5069'],
        ordre: 'Cobot skal ha nivåmåling på tre nye tanker. Velg måleprinsipp, og kontroller den hydrostatiske målingen.',
        fag: [
          'Hydrostatisk måling: trykket i bunnen er p = ρ · g · h, så h = p / (ρ · g). Avhenger av tettheten.',
          'Radar måler uten kontakt og påvirkes lite av damp og temperatur. Ultralyd er billigere, men forstyrres av skum, damp og støv.',
          'Styrt radar har en probe ned i tanken og takler skum og lav dielektrisitet.',
          'En egen nivåbryter (LSHH) er en uavhengig sikring mot overfylling.'
        ],
        steg: [
          tall(() => { const h = r.step(0.5, 4, 0.1), p = 1000 * 9.81 * h / 1000; return { q: `En trykkgiver i bunnen av en åpen vanntank (ρ = 1000 kg/m³) viser <b>${f(p, 4)} kPa</b>. Hvor høyt er nivået?`, svar: h, enhet: 'm', tol: 0.01, steg: ['h = p / (ρ · g)', `h = ${f(p * 1000, 5)} Pa / (1000 · 9,81)`, `= <b>${f(h, 3)} m</b>`] }; }),
          tall(() => { const rho = r.pick([840, 870, 1100, 1200]), h = r.step(1, 4, 0.5), p = rho * 9.81 * h / 1000; return { q: `Tanken inneholder en væske med tetthet <b>${rho} kg/m³</b>, og nivået er <b>${f(h)} m</b>. Hvilket trykk måler giveren i bunnen?`, svar: p, enhet: 'kPa', tol: 0.01, steg: ['p = ρ · g · h', `p = ${rho} · 9,81 · ${f(h)} = ${f(p * 1000, 5)} Pa`, `= <b>${f(p, 4)} kPa</b>`] }; }),
          par('Hvilket måleprinsipp passer best?', [['Tank med mye skum og damp, uten kontakt', 'Radar'], ['Åpen vanntank, rimelig og enkelt', 'Hydrostatisk trykkgiver'], ['Tank med skum og væske med lav dielektrisitet', 'Styrt radar'], ['Sikring mot overfylling', 'Vibrasjonsgaffel (nivåbryter)']], 'Radar tåler damp og skum best uten kontakt. Vibrasjonsgaffelen er en enkel og robust bryter, og passer som uavhengig LSHH.'),
          mc('Hvorfor har tanken en egen nivåbryter LSHH i tillegg til nivåtransmitteren?', ['Den er en uavhengig sikring mot overfylling hvis transmitteren eller reguleringen svikter', 'For å gjøre målingen mer nøyaktig', 'Fordi transmitteren ikke kan måle høyt nivå', 'For å spare strøm'], 'Sikkerhetsfunksjoner skal ikke være avhengige av det samme utstyret som reguleringen.')
        ]
      },
      {
        id: 'tank-sloyfe', tittel: 'Lukk sløyfa på TK-101', maal: ['KM5069', 'KM12937'],
        ordre: 'LIC-101 skal holde nivået i TK-101 når forbruket endrer seg. Ventilen LV-101 sitter på utløpet. Tanken har ikke overløp, og overfylling gir kjemikaliesøl. Pumpa nedstrøms har tørrkjøringsvern. Konfigurer sløyfa, start opp og gjør lufttesten.',
        fag: [
          'Regulatoren må virke riktig vei. Gir mer pådrag høyere måling, trenger du omvendt virkning (reverse). Gir mer pådrag lavere måling, trenger du direkte virkning (direct).',
          'Ventilen sitter på utløpet. Åpner den mer, synker nivået. Altså: nivået stiger → regulatoren må åpne mer → direkte virkning.',
          'Sikker stilling: tenk på hva som skjer når lufta forsvinner. Her er overfylling farligst, så ventilen skal åpne (FO).',
          'Måleområdet i regulatoren må være det samme som i giveren, ellers regulerer den mot feil nivå.'
        ],
        steg: [
          { type: 'sloyfe', q: 'Velg måleområde, virkning og sikker stilling. Trykk «Start opp». Settpunktet endres fra 2,0 til 2,8 m, og etter 10 minutter tester vi bortfall av instrumentluft.', model: 'nivaaUt', sp: 2, til: 2.8, stegVed: 60, luftVed: 600, dur: 900,
            omrValg: [[0, 4, '0–4 m (giveren er skalert 0–4 m)'], [0, 2, '0–2 m'], [0, 40, '0–40 m']], omrFasit: 0, virkning: true, fail: 'FO', pid: { kp: 4, ti: 120 },
            krit: { settle: 300, overshoot: 20, sse: 2 },
            forkl: 'Ventilen på utløpet senker nivået når den åpner. Altså direkte virkning. Overfylling er det farligste, så ventilen skal åpne ved luftbortfall (FO). Da tømmes tanken, og tørrkjøringsvernet tar vare på pumpa.' },
          mc('Under lufttesten åpnet LV-101 seg, og nivået sank. Hvorfor valgte vi FO her?', ['Overfylling gir kjemikaliesøl og er farligere enn at tanken tømmes, og pumpa har tørrkjøringsvern', 'FO er alltid riktig', 'FO-ventiler er billigere', 'Fordi regulatoren har direkte virkning'], 'Sikker stilling velges ut fra prosessen, ikke ut fra regulatoren. Her er en tom tank tryggere enn en full.')
        ]
      }
    ]
  });

  /* =====================================================================
     3 Pumpestasjonen
     ===================================================================== */
  L.omr({
    id: 'pumpe', nr: 3, navn: 'Pumpestasjonen', tagg: 'Motor · Y/Δ · VFD', bygg: 'pumpe',
    kort: 'Asynkronmotoren, startmetoder, frekvensomformeren og turtallsregulering.',
    oppdrag: [
      {
        id: 'pumpe-motor', tittel: 'Asynkronmotoren', maal: ['KM5073', 'KM12956'],
        ordre: 'Pumpa P-501 har fått ny motor. Les merkeskiltet, koble motoren riktig og kontroller dataene.',
        fag: [
          'Synkront turtall: ns = 60 · f / p, der p er antall polpar. 4-polet motor på 50 Hz: 1500 o/min.',
          'Slipp: s = (ns − n) / ns. Rotoren går litt saktere enn feltet, ellers induseres det ikke strøm i rotoren.',
          'Akselmoment: M = 9550 · P / n (P i kW, n i o/min, M i Nm).',
          'Tilført effekt: P1 = √3 · U · I · cos φ. Virkningsgrad: η = P2 / P1.',
          'Merkeskilt 230/400 V Δ/Y: på 400 V-nett kobles motoren i stjerne. 400/690 V Δ/Y: trekant på 400 V.'
        ],
        steg: [
          tall(() => { const p = r.int(1, 4), fr = r.pick([50, 60]), ns = 60 * fr / p; return { q: `En motor har <b>${2 * p} poler</b> og går på <b>${fr} Hz</b>. Hva er det synkrone turtallet?`, svar: ns, enhet: 'o/min', tol: 0, steg: [`${2 * p} poler = ${p} polpar`, 'ns = 60 · f / p', `ns = 60 · ${fr} / ${p} = <b>${ns} o/min</b>`] }; }),
          tall(() => { const ns = r.pick([3000, 1500, 1000]), n = ns - r.int(20, 70), s = (ns - n) / ns * 100; return { q: `Merkeskiltet viser <b>${n} o/min</b>, og det synkrone turtallet er <b>${ns} o/min</b>. Hva er slippet?`, svar: s, enhet: '%', tol: 0.02, steg: ['s = (ns − n) / ns', `s = (${ns} − ${n}) / ${ns} = <b>${f(s, 3)} %</b>`] }; }),
          tall(() => { const P = r.pick([2.2, 4, 5.5, 7.5, 11, 15]), n = r.pick([1450, 1460, 2900, 2940, 960]), M = 9550 * P / n; return { q: `Motoren gir <b>${f(P)} kW</b> på akselen ved <b>${n} o/min</b>. Hvor stort er momentet?`, svar: M, enhet: 'Nm', tol: 0.01, steg: ['M = 9550 · P / n', `M = 9550 · ${f(P)} / ${n} = <b>${f(M, 3)} Nm</b>`] }; }),
          tall(() => { const P = r.pick([4, 5.5, 7.5, 11]), c = r.pick([0.8, 0.82, 0.85, 0.86]), eta = r.pick([0.86, 0.88, 0.9]), I = P * 1000 / (Math.sqrt(3) * 400 * c * eta); return { q: `Motor på <b>${f(P)} kW</b>, 400 V, cos φ = <b>${f(c)}</b>, η = <b>${f(eta)}</b>. Hvor stor er merkestrømmen?`, svar: I, enhet: 'A', tol: 0.02, steg: ['P1 = P2 / η og I = P1 / (√3 · U · cos φ)', `P1 = ${f(P * 1000)} / ${f(eta)} = ${f(P * 1000 / eta, 4)} W`, `I = ${f(P * 1000 / eta, 4)} / (1,732 · 400 · ${f(c)}) = <b>${f(I, 3)} A</b>`] }; }),
          mc('Merkeskiltet sier 230/400 V Δ/Y. Nettet er 400 V TN. Hvordan kobler du motoren?', ['Stjerne (Y)', 'Trekant (Δ)', 'Stjerne–trekant-start', 'Det går ikke'], 'Viklingene tåler 230 V. I stjerne får hver vikling 400/√3 = 230 V.')
        ]
      },
      {
        id: 'pumpe-start', tittel: 'Startmetoder', maal: ['KM5079', 'KM12956'],
        ordre: 'Startstrømmen på P-501 gir lysflimmer i hallen. Vurder andre startmetoder og velg en som passer.',
        fag: [
          'Direktestart (DOL): fullt moment, men startstrømmen blir 6–8 ganger merkestrømmen.',
          'Stjerne–trekant: startstrøm og moment blir omtrent 1/3 av direktestart. Motoren må tåle nettspenningen i trekant (400 V Δ).',
          'Mykstarter: senker spenningen under start. Momentet faller med kvadratet av spenningen.',
          'Frekvensomformer: lav startstrøm, fullt moment og trinnløst turtall. Sparer mest energi på pumper og vifter.',
          'Effektivitet: de fleste trefasemotorer fra 0,75 til 1000 kW skal være minst IE3 (EU-forordning 2019/1781).'
        ],
        steg: [
          par('Koble startmetoden med riktig egenskap.', [['Direktestart', 'Fullt moment, startstrøm 6–8 × In'], ['Stjerne–trekant', 'Startstrøm og moment ca. 1/3 av direktestart'], ['Mykstarter', 'Senker spenningen under start, mindre moment'], ['Frekvensomformer', 'Trinnløst turtall og fullt moment fra stillstand']], 'Velg etter last og nett: tung last som trenger moment ved start, passer dårlig med stjerne–trekant og mykstarter.'),
          tall(() => { const In = r.pick([8, 11, 15, 22, 30]), k = r.pick([6, 7, 8]), Id = In * k, Iy = Id / 3; return { q: `Motoren har merkestrøm <b>${In} A</b> og startstrøm <b>${k} × In</b> ved direktestart. Omtrent hvor stor blir startstrømmen med stjerne–trekant?`, svar: Iy, enhet: 'A', tol: 0.02, steg: [`Direktestart: ${k} · ${In} = ${Id} A`, 'Stjerne–trekant gir ca. 1/3', `${Id} / 3 = <b>${f(Iy, 3)} A</b>`] }; }),
          mc('Pumpa har et behov som varierer gjennom døgnet. Hvilken løsning sparer mest energi?', ['Frekvensomformer som regulerer turtallet', 'Direktestart og struping med ventil', 'Stjerne–trekant-start', 'Mykstarter'], 'Med struping går motoren for fullt, og energien brennes av i ventilen. Med frekvensomformer faller effekten med turtallet i tredje potens.'),
          mc('Hvilket krav gjelder for virkningsgraden når dere kjøper en ny 7,5 kW motor?', ['Minst IE3', 'Minst IE1', 'Det finnes ingen krav', 'IE5 er påbudt for alle motorer'], 'EU-forordning 2019/1781 krever minst IE3 for de fleste trefasemotorer fra 0,75 til 1000 kW, og IE4 for 75–200 kW.')
        ]
      },
      {
        id: 'pumpe-vfd', tittel: 'Frekvensomformeren', maal: ['KM12956', 'KM5079', 'KM5073'],
        ordre: 'P-501 skal ha frekvensomformer. Parametrer omformeren og regn ut hvor mye energi Cobot sparer.',
        fag: [
          'Frekvensomformeren har en likeretter, en DC-mellomkrets og en vekselretter (IGBT) som lager ny spenning og frekvens med PWM.',
          'Lineær U/f: 400 V ved 50 Hz gir 8 V/Hz. Spenningen følger frekvensen, så fluksen holder seg konstant.',
          'Affinitetslovene for pumper og vifter: Q ∝ n, H ∝ n², P ∝ n³.',
          'Motorkabelen skal være skjermet, med skjermen jordet 360° i begge ender (EMC).'
        ],
        steg: [
          rekke('Sett parametreringen i en fornuftig rekkefølge.', ['Legg inn motordata fra merkeskiltet', 'Kjør motoridentifisering (autotuning)', 'Sett minimums- og maksimumsfrekvens', 'Sett rampetidene (akselerasjon og retardasjon)', 'Velg styrekilde og referanse (f.eks. DI for start og AI 4–20 mA for turtall)', 'Prøvekjør og kontroller rotasjonsretningen'], 'Motordata må inn før autotuning, og grensene må være satt før motoren kjøres med last.'),
          tall(() => { const fr = r.pick([15, 20, 25, 30, 35, 40, 45]), U = 400 * fr / 50; return { q: `Omformeren har lineær U/f med 400 V ved 50 Hz. Hvilken spenning gir den ved <b>${fr} Hz</b>?`, svar: U, enhet: 'V', tol: 0.01, steg: ['U/f = 400 / 50 = 8 V/Hz', `U = 8 · ${fr} = <b>${f(U)} V</b>`] }; }),
          tall(() => { const p = r.pick([60, 70, 75, 80, 85, 90]), P = Math.pow(p / 100, 3) * 100; return { q: `Pumpa går på <b>${p} %</b> turtall. Hvor stor andel av fullfarteffekten bruker den, etter affinitetslovene?`, svar: P, enhet: '%', tol: 0.01, steg: ['P ∝ n³', `P = ${f(p / 100)}³ · 100 % = <b>${f(P, 3)} %</b>`, `Det er en besparelse på ${f(100 - P, 3)} %.`] }; }),
          mc('Hvorfor skal motorkabelen fra frekvensomformeren være skjermet og jordet 360° i begge ender?', ['For å holde den høyfrekvente støyen fra PWM-pulsene inne i kabelen (EMC)', 'For at kabelen skal tåle mer strøm', 'For å beskytte mot mekanisk skade', 'For å senke spenningsfallet'], 'De raske spenningsflankene gir høyfrekvent støy. En skjerm som er jordet hele veien rundt i begge ender, fører støystrømmen tilbake til omformeren.')
        ]
      },
      {
        id: 'pumpe-sloyfe', tittel: 'Turtallsregulering av P-501', maal: ['KM12956', 'KM12937', 'KM5069'],
        ordre: 'SIC-501 skal holde pumpeturtallet via frekvensomformeren. Turtallet skal endres raskt og uten oversving når produksjonen øker. Konfigurer og tune regulatoren.',
        fag: [
          'Mer pådrag (frekvens) gir høyere turtall, altså positiv prosessforsterkning. Det betyr omvendt virkning.',
          'En frekvensomformer har ingen instrumentluft, så sikker stilling er ikke et valg her. Ved signalbrudd går den til stopp eller fast frekvens, slik den er parametrert.',
          'Start med lav Kp og lang Ti. Øk Kp til responsen blir rask, og kort ned Ti til avviket forsvinner uten svingninger.'
        ],
        steg: [
          { type: 'sloyfe', q: 'Velg måleområde og virkning, og still inn Kp og Ti. Settpunktet endres fra 735 til 1200 o/min etter 2 sekunder. Kravet er under 10 % oversving og innsvingt innen 8 sekunder.', model: 'turtall', sp: 735, til: 1200, stegVed: 2, dur: 20,
            omrValg: [[0, 1500, '0–1500 o/min'], [0, 3000, '0–3000 o/min'], [0, 150, '0–150 o/min']], omrFasit: 0, virkning: true, tune: { kp: 0.2, ti: 3 }, losning: { kp: 0.5, ti: 1.2 },
            krit: { overshoot: 10, settle: 8, sse: 1 },
            forkl: 'Positiv forsterkning gir omvendt virkning. For eksempel gir Kp = 0,5 og Ti = 1,2 s rask respons nesten uten oversving.' }
        ]
      }
    ]
  });

  /* =====================================================================
     4 Ventiler og strømning
     ===================================================================== */
  L.omr({
    id: 'ventil', nr: 4, navn: 'Ventiler og strømning', tagg: 'FC · FO · Kv', bygg: 'ventil',
    kort: 'Pådragsorganer, sikker stilling, Kv-verdi, strømningsmålere og vedlikehold av reguleringsventiler.',
    oppdrag: [
      {
        id: 'ventil-fcfo', tittel: 'Sikker stilling', maal: ['KM12927', 'KM5069'],
        ordre: 'Fire nye reguleringsventiler skal bestilles. Velg sikker stilling for hver av dem, og kontroller signalet til posisjoneren.',
        fag: [
          'Et pådragsorgan påvirker prosessen, for eksempel en ventil med aktuator, et spjeld eller en frekvensomformer.',
          'En pneumatisk membranaktuator med fjær går til sikker stilling når lufta forsvinner. FC (fail closed): lufta åpner. FO (fail open): lufta lukker.',
          'Posisjoneren styrer aktuatoren etter 4–20 mA. Med vanlig oppsett er 4 mA = 0 % og 20 mA = 100 % åpning.',
          'Velg sikker stilling ut fra hva prosessen tåler når luft eller signal forsvinner.'
        ],
        steg: [
          par('Velg sikker stilling for ventilene.', [['Damp til varmeveksler', 'FC'], ['Kjølevann til reaktor', 'FO'], ['Brenselsgass til brenner', 'FC'], ['Trykkavlastning til fakkel', 'FO']], 'Energitilførsel (damp, brensel) skal stenge. Kjøling og trykkavlastning skal åpne.'),
          tall(() => { const I = r.step(4, 20, 0.4), p = (I - 4) / 16 * 100; return { q: `Posisjoneren får <b>${f(I)} mA</b>. Hvor mye skal ventilen åpne (4 mA = 0 %, 20 mA = 100 %)?`, svar: p, enhet: '%', tol: 0.01, steg: ['Åpning = (I − 4) / 16 · 100 %', `= (${f(I)} − 4) / 16 · 100 = <b>${f(p, 3)} %</b>`] }; }),
          mc('En FC-ventil får 4 mA. Hvilken stilling har den?', ['Lukket', 'Helt åpen', 'Halvt åpen', 'Den låser seg i siste stilling'], '4 mA = 0 % pådrag. En FC-ventil lukker når det ikke er luft på membranen.'),
          mc('Hva gjør en smart posisjoner (for eksempel med HART)?', ['Den styrer lufta til aktuatoren, så ventilen står der signalet sier, og den sender diagnose', 'Den måler strømningen i røret', 'Den erstatter fjæra i aktuatoren', 'Den gjør ventilen eksplosjonssikker'], 'Posisjoneren lukker en egen sløyfe rundt ventilstillingen og kompenserer for friksjon og trykk. Over HART kan den sende stilling og diagnose.')
        ]
      },
      {
        id: 'ventil-kv', tittel: 'Kv og strømningsmåling', maal: ['KM12927', 'KM5094'],
        ordre: 'Kontroller at ventilen på vannlinja til blandetanken er stor nok, og velg strømningsmåler.',
        fag: [
          'Kv er strømningen av vann i m³/h når trykkfallet over ventilen er 1 bar.',
          'Q = Kv · √(Δp / ρrel), med Δp i bar og ρrel = tettheten i forhold til vann.',
          'Over en blende er Q proporsjonal med √Δp. Firedobbelt trykkfall gir dobbel strømning.',
          'Magnetisk måler: bare ledende væsker, men ingen trykktap. Coriolis: massestrøm og tetthet. Vortex: damp og gass.'
        ],
        steg: [
          tall(() => { const Kv = r.pick([4, 6.3, 10, 16, 25]), dp = r.pick([0.5, 1, 2, 4]), Q = Kv * Math.sqrt(dp); return { q: `En ventil har <b>Kv = ${f(Kv)}</b>. Trykkfallet over den er <b>${f(dp)} bar</b> med vann. Hvor stor er strømningen?`, svar: Q, enhet: 'm³/h', tol: 0.01, steg: ['Q = Kv · √(Δp / ρrel), med ρrel = 1 for vann', `Q = ${f(Kv)} · √${f(dp)} = <b>${f(Q, 3)} m³/h</b>`] }; }),
          tall(() => { const Q1 = r.pick([10, 12, 20, 25, 40]), k = r.pick([2, 4, 9]), Q2 = Q1 * Math.sqrt(k); return { q: `En blende gir <b>${Q1} m³/h</b> ved et visst trykkfall. Trykkfallet blir <b>${k} ganger</b> så stort. Hva er strømningen nå?`, svar: Q2, enhet: 'm³/h', tol: 0.01, steg: ['Q ∝ √Δp', `Q2 = ${Q1} · √${k} = <b>${f(Q2, 3)} m³/h</b>`] }; }),
          par('Hvilken strømningsmåler passer?', [['Ledende væske, ingen trykktap', 'Magnetisk måler'], ['Massestrøm og tetthet direkte', 'Coriolismåler'], ['Damp, ingen bevegelige deler', 'Vortexmåler'], ['Rimelig, men gir trykktap', 'Blende med DP-giver']], 'En magnetisk måler virker ikke på olje eller rent destillert vann, fordi væsken må lede strøm.'),
          mc('Hvorfor virker ikke en magnetisk strømningsmåler på diesel?', ['Diesel leder ikke strøm, og måleren trenger en ledende væske for å indusere spenning', 'Diesel er for tung', 'Diesel er brennbart', 'Måleren tåler ikke temperaturen'], 'Måleren bygger på Faradays lov: ledende væske gjennom et magnetfelt induserer en spenning som er proporsjonal med hastigheten.')
        ]
      },
      {
        id: 'ventil-vedl', tittel: 'Vedlikehold av reguleringsventil', maal: ['KM12945', 'KM12927'],
        ordre: 'FV-401 lekker ved pakkboksen og går rykkvis. Overhal ventilen etter leverandørens dokumentasjon og dokumenter jobben.',
        fag: [
          'Typiske feil: lekkasje i pakkboksen, slitte seter, ventilen henger (stick-slip), og fuktig eller skitten instrumentluft.',
          'Etter overhaling skal posisjoneren kalibreres på 0 % og 100 %, og ventilen slagtestes.',
          'En ventilsignatur fra en smart posisjoner viser aktuatortrykk mot stilling. Der ser du friksjon, fjærområde og når ventilen treffer setet.',
          'All vedlikehold dokumenteres i vedlikeholdssystemet: hva som ble gjort, deler som ble byttet, og målingene.'
        ],
        steg: [
          rekke('Sett jobben i riktig rekkefølge.', ['Hent arbeidsordre og leverandørens dokumentasjon', 'Avtal med kontrollrommet og sett sløyfa i manuell', 'Isoler, avlast trykket, tøm og avlås', 'Bytt pakning og seter etter spesifikasjonen', 'Kalibrer posisjoneren (0 % og 100 %) og slagtest', 'Gi tilbake til drift og dokumenter i vedlikeholdssystemet'], 'Prosessen må gjøres trygg før ventilen åpnes, og jobben er ikke ferdig før den er testet og dokumentert.'),
          flere('Ventilen går rykkvis (stick-slip). Hva kan være årsaken?', ['For hardt trukket pakkboks', 'Skitten eller fuktig instrumentluft', 'Feilkalibrert eller defekt posisjoner', 'Feil farge på symbolet i HMI-et'], [0, 1, 2], 'Friksjon i pakkboksen, dårlig luft og posisjonerfeil gir rykkvis gange. HMI-et har ingenting med det mekaniske å gjøre.'),
          mc('Hva viser en ventilsignatur?', ['Aktuatortrykket mot ventilstillingen, så du ser friksjon, fjærområde og setekontakt', 'Hvor mye ventilen har kostet', 'Strømningen gjennom ventilen', 'Temperaturen i pakkboksen'], 'Signaturen sammenlignes med signaturen fra nytt. Større friksjon eller endret fjærområde avslører slitasje.')
        ]
      },
      {
        id: 'ventil-sloyfe', tittel: 'Strømningssløyfe FIC-401', maal: ['KM5069', 'KM12937', 'KM12927'],
        ordre: 'FIC-401 regulerer syretilførselen til blandetanken. Uten instrumentluft skal tilførselen stoppe. Sløyfa svinger i dag. Konfigurer og tune den til den er stabil.',
        fag: [
          'Strømningssløyfer er raske, med tidskonstant på noen sekunder. Derfor brukes PI med lav Kp og kort Ti, og sjelden D (målingen er støyete).',
          'Mer åpning gir mer strømning, altså omvendt virkning.',
          'Syretilførselen skal stoppe ved luftbortfall, så ventilen skal være FC.'
        ],
        steg: [
          { type: 'sloyfe', q: 'Velg måleområde, virkning og sikker stilling, og tune Kp og Ti. Settpunktet endres fra 25 til 35 m³/h. Kravet er under 10 % oversving og innsvingt innen 10 sekunder.', model: 'stromning', sp: 25, til: 35, stegVed: 3, luftVed: 26, dur: 32,
            omrValg: [[0, 60, '0–60 m³/h'], [0, 6, '0–6 m³/h'], [0, 600, '0–600 m³/h']], omrFasit: 0, virkning: true, fail: 'FC', tune: { kp: 2, ti: 0.5 }, losning: { kp: 1, ti: 1.5 },
            krit: { overshoot: 10, settle: 10, sse: 1 },
            forkl: 'Omvendt virkning, FC, og for eksempel Kp = 1 og Ti = 1,5 s. Med Kp = 2 og Ti = 0,5 s blir integralvirkningen for sterk, og sløyfa svinger.' }
        ]
      }
    ]
  });

  /* =====================================================================
     5 Varmeveksleren
     ===================================================================== */
  L.omr({
    id: 'varme', nr: 5, navn: 'Varmeveksleren', tagg: 'PT100 · PID · TIC', bygg: 'varme',
    kort: 'Temperaturmåling, P, I og D, tuning av en temperatursløyfe og kjøling med FO-ventil.',
    oppdrag: [
      {
        id: 'varme-temp', tittel: 'Temperaturmåling', maal: ['KM5094', 'KM12937'],
        ordre: 'TT-201 viser for høy temperatur. Kontroller føleren og koblingen.',
        fag: [
          'PT100: 100 Ω ved 0 °C, R = 100 · (1 + 0,00385 · T). Det er ca. 0,385 Ω per °C.',
          'Med 2-lederkobling måles ledningsmotstanden med. 3-leder kompenserer for den, og 4-leder er mest nøyaktig.',
          'Termoelement type K: ca. 41 µV/°C. Det trenger kaldloddkompensasjon og riktig kompensasjonskabel.',
          'Føleren står i en termolomme, så den kan byttes uten å åpne prosessen.'
        ],
        steg: [
          tall(() => { const T = r.step(0, 200, 5), R = 100 * (1 + 0.00385 * T); return { q: `Hvilken resistans har en PT100 ved <b>${T} °C</b>? (α = 0,00385)`, svar: R, enhet: 'Ω', tol: 0.005, steg: ['R = 100 · (1 + α · T)', `R = 100 · (1 + 0,00385 · ${T}) = <b>${f(R, 5)} Ω</b>`] }; }),
          tall(() => { const Rl = r.pick([0.3, 0.5, 0.8, 1, 1.5]), e = 2 * Rl / 0.385; return { q: `En PT100 er koblet med 2 ledere. Hver leder har <b>${f(Rl)} Ω</b>. Hvor mange grader for høyt viser transmitteren?`, svar: e, enhet: '°C', tol: 0.02, steg: ['Begge lederne måles med: 2 · ' + f(Rl) + ' = ' + f(2 * Rl) + ' Ω', 'PT100 endrer seg ca. 0,385 Ω per °C', `Feil = ${f(2 * Rl)} / 0,385 = <b>${f(e, 3)} °C</b>`, 'Med 3-lederkobling kompenseres dette bort.'] }; }),
          mc('Hvorfor står temperaturføleren i en termolomme?', ['Føleren kan byttes uten å åpne prosessen, og den er beskyttet mot trykk og strømning', 'Det gjør målingen raskere', 'Den isolerer mot elektrisk støy', 'Den gjør føleren eksplosjonssikker'], 'Ulempen er at målingen blir litt tregere, fordi varmen må gjennom lommen.'),
          par('Koble koblingsmåten med egenskapen.', [['2-leder', 'Ledningsmotstanden gir målefeil'], ['3-leder', 'Kompenserer for ledningsmotstanden (vanligst i industrien)'], ['4-leder', 'Mest nøyaktig, ledningsmotstanden påvirker ikke'], ['Termoelement', 'Trenger kaldloddkompensasjon']], '3-leder er standard på PT100 i industrien. 4-leder brukes der nøyaktigheten er kritisk.')
        ]
      },
      {
        id: 'varme-pid', tittel: 'P, I og D', maal: ['KM5069', 'KM12937'],
        ordre: 'Forklar for en ny lærling hvordan PID-regulatoren i TIC-201 virker, og regn på P-delen.',
        fag: [
          'P: pådraget er proporsjonalt med avviket. P alene gir et stasjonært avvik.',
          'I: summerer avviket over tid og fjerner det stasjonære avviket. For kort Ti gir svingninger.',
          'D: reagerer på hvor fort målingen endrer seg og demper. D forsterker målestøy, og brukes derfor sjelden på strømning.',
          'Kp = 100 / P-bånd (%). Et P-bånd på 50 % er det samme som Kp = 2.'
        ],
        steg: [
          par('Hva skjer?', [['Øke Kp', 'Raskere, men mer oversving og til slutt svingninger'], ['Kortere Ti', 'Avviket forsvinner raskere, men sløyfa blir mindre stabil'], ['Øke Td', 'Demper oversving, men forsterker målestøy'], ['Bare P-regulator', 'Stasjonært avvik']], 'Tuning er et kompromiss mellom fart og stabilitet.'),
          tall(() => { const Pb = r.pick([25, 40, 50, 80, 100, 200]), K = 100 / Pb; return { q: `En regulator har P-bånd <b>${Pb} %</b>. Hva er Kp?`, svar: K, enhet: '', tol: 0.01, steg: ['Kp = 100 / P-bånd', `Kp = 100 / ${Pb} = <b>${f(K, 3)}</b>`] }; }),
          tall(() => { const b = 50, K = r.pick([1, 1.5, 2, 3]), sp = r.int(55, 70), pv = sp - r.int(2, 8), op = b + K * (sp - pv); return { q: `En P-regulator med omvendt virkning har bias <b>${b} %</b> og Kp = <b>${f(K)}</b>. Settpunktet er <b>${sp} %</b>, og målingen er <b>${pv} %</b>. Hva blir pådraget?`, svar: op, enhet: '%', tol: 0.01, steg: ['Omvendt virkning: e = SP − PV', `e = ${sp} − ${pv} = ${sp - pv} %`, `OP = bias + Kp · e = ${b} + ${f(K)} · ${sp - pv} = <b>${f(op)} %</b>`] }; }),
          mc('Hvorfor gir en ren P-regulator et stasjonært avvik i en temperatursløyfe?', ['Det trengs et avvik for å lage pådraget som holder temperaturen, når lasten er en annen enn ved bias', 'Fordi temperaturføleren er treg', 'Fordi P-delen er feil kalibrert', 'Det gjør den ikke'], 'Uten avvik gir P-delen bare bias. Trenger prosessen et annet pådrag, blir det liggende igjen et avvik. I-delen fjerner det.')
        ]
      },
      {
        id: 'varme-tuning', tittel: 'Tune TIC-201', maal: ['KM12937', 'KM5069'],
        ordre: 'TIC-201 styrer dampventilen TV-201 til varmeveksleren E-201. Ved luftbortfall skal dampen stoppe. Den gamle innstillingen er treg. Tune sløyfa så temperaturen når 80 °C uten oversving.',
        fag: [
          'Temperaturprosesser er trege og har dødtid. Derfor tåler de mindre Kp enn du tror, og Ti må være omtrent like lang som tidskonstanten.',
          'Mer damp gir høyere temperatur, altså omvendt virkning.',
          'Dampen skal stoppe ved luftbortfall, altså FC.'
        ],
        steg: [
          { type: 'sloyfe', q: 'Velg måleområde, virkning og sikker stilling, og tune Kp og Ti. Settpunktet endres fra 65 til 80 °C etter ett minutt. Kravet er under 5 % oversving, innsvingt innen 120 s og ikke noe avvik.', model: 'temp', sp: 65, til: 80, stegVed: 60, luftVed: 480, dur: 600,
            omrValg: [[0, 150, '0–150 °C'], [0, 100, '0–100 °C'], [-50, 50, '−50–50 °C']], omrFasit: 0, virkning: true, fail: 'FC', tune: { kp: 0.5, ti: 80 }, losning: { kp: 2, ti: 40 },
            krit: { overshoot: 5, settle: 120, sse: 1 },
            forkl: 'Omvendt virkning og FC. For eksempel gir Kp = 2 og Ti = 40 s innsving på under halvannet minutt uten oversving.' }
        ]
      },
      {
        id: 'varme-kjol', tittel: 'Kjøling med FO-ventil', maal: ['KM12937', 'KM12927'],
        ordre: 'Kjøleren E-202 holder temperaturen i en reaktor med TIC-202, som styrer kjølevannsventilen. Uten kjøling kan reaktoren løpe løpsk. Konfigurer sløyfa og bruk Ziegler–Nichols til å finne en startverdi.',
        fag: [
          'Mer kjølevann gir lavere temperatur, altså negativ forsterkning og direkte virkning.',
          'Kjølevannet skal åpne ved luftbortfall (FO), så reaktoren alltid kjøles.',
          'Ziegler–Nichols, svingemetoden: bare P-regulator, øk Kp til sløyfa svinger jevnt. Det gir Ku og periodetiden Tu.',
          'PI: Kp = 0,45 · Ku og Ti = Tu / 1,2. PID: Kp = 0,6 · Ku, Ti = Tu / 2 og Td = Tu / 8.'
        ],
        steg: [
          { type: 'sloyfe', q: 'Velg måleområde, virkning og sikker stilling, og start opp. Settpunktet senkes fra 45 til 35 °C, og etter fem minutter tester vi luftbortfall.', model: 'kjoling', sp: 45, til: 35, stegVed: 30, luftVed: 300, dur: 400,
            omrValg: [[0, 100, '0–100 °C'], [0, 50, '0–50 °C'], [0, 1000, '0–1000 °C']], omrFasit: 0, virkning: true, fail: 'FO', pid: { kp: 2, ti: 30 },
            krit: { overshoot: 10, settle: 150, sse: 1 },
            forkl: 'Negativ forsterkning gir direkte virkning. Kjølevannet skal åpne ved luftbortfall (FO), så temperaturen faller mot trygg side.' },
          tall(() => { const Ku = r.pick([4, 5, 6, 8, 10]), Tu = r.pick([20, 30, 40, 60]), K = 0.45 * Ku; return { q: `Med bare P-regulator svinger sløyfa jevnt ved <b>Ku = ${Ku}</b>, og periodetiden er <b>Tu = ${Tu} s</b>. Hva blir Kp for en PI-regulator etter Ziegler–Nichols?`, svar: K, enhet: '', tol: 0.01, steg: ['PI: Kp = 0,45 · Ku', `Kp = 0,45 · ${Ku} = <b>${f(K, 3)}</b>`, `Og Ti = Tu / 1,2 = ${f(Tu / 1.2, 3)} s`] }; }),
          mc('Hvorfor er Ziegler–Nichols-verdiene bare et utgangspunkt?', ['De gir ofte for aggressiv regulering med ca. 25 % oversving, så du må finjustere', 'De er bare for strømning', 'De krever D-del', 'De gjelder bare for 4–20 mA'], 'Metoden sikter mot en kvart amplitudedemping, som er for mye svingning i mange prosesser. Juster etterpå.')
        ]
      }
    ]
  });
})(window.EV);
