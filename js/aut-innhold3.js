/* Automasjon – innhold del 3: områdene 10–13 (robotcella, kontrollrommet og nettverket,
   feilsøking, støy og Ex, og fagarbeideren). Se aut-innhold1.js for stegtypene. */
(function (EV) {
  'use strict';
  const A = EV.AUT, L = A.lag, { r, f, mc, mcGen, flere, tall, rekke, par } = L;

  /* =====================================================================
     10 Robotcella
     ===================================================================== */
  const PL = ['a', 'b', 'b', 'c', 'c', 'd', 'd', 'e'];
  L.omr({
    id: 'robot', nr: 10, navn: 'Robotcella', tagg: 'TCP · PLr · ISO 13855', bygg: 'robot',
    kort: 'Koordinatsystemer, pick-and-place, PL og SIL, nødstopp, sikkerhetsrelé og lysgardin.',
    oppdrag: [
      {
        id: 'robot-koord', tittel: 'Koordinatsystemer og bevegelser', maal: ['KM5090', 'KM12926'],
        ordre: 'Cobot-cella har fått en ny griper. Sett opp verktøyet og forklar bevegelsestypene for operatørene.',
        fag: [
          'Basekoordinater (verden) har nullpunktet i robotfoten. Verktøykoordinater (TCP, Tool Center Point) har nullpunktet i spissen av verktøyet.',
          'Brukerkoordinater (arbeidsobjekt) legges på bordet eller paletten. Flyttes paletten, flyttes bare brukerkoordinatene.',
          'Ledd-bevegelse (MoveJ) er raskest, men banen er ikke en rett linje. Lineær bevegelse (MoveL) går rett, og brukes nær emnet.',
          'Singularitet: to akser står på linje, og roboten kan ikke bestemme leddvinklene. Unngå det i programmet.',
          'Ny griper betyr ny TCP. Kalibrer den, ellers går roboten feil med verktøyspissen.'
        ],
        steg: [
          par('Koble koordinatsystemet med beskrivelsen.', [['Base (verden)', 'Nullpunkt i robotfoten'], ['Verktøy (TCP)', 'Nullpunkt i spissen av verktøyet'], ['Bruker (arbeidsobjekt)', 'Nullpunkt på bordet eller paletten'], ['Ledd (akser)', 'Hver akse styres for seg, i grader']], 'Programmerer du punktene i brukerkoordinater, trenger du bare å lære inn bordet på nytt når det flyttes.'),
          mc('Roboten skal senke griperen rett ned over en pakke. Hvilken bevegelse bruker du?', ['MoveL (lineær)', 'MoveJ (ledd)', 'MoveC (sirkel)', 'Det spiller ingen rolle'], 'MoveL gir en rett linje. MoveJ kan svinge ut på siden og treffe pakken eller kanten.'),
          mc('Hva må du gjøre når griperen er byttet med en som er 40 mm lengre?', ['Lære inn eller kalibrere ny TCP', 'Ingenting', 'Bytte basekoordinatene', 'Senke hastigheten'], 'Roboten regner posisjonen til verktøyspissen ut fra TCP. Feil TCP gir feil posisjon og feil orientering.'),
          mc('Hva er en singularitet?', ['En stilling der to akser står på linje, så roboten ikke kan bestemme leddvinklene', 'En feil i programmet', 'Robotens hjemposisjon', 'Når roboten står helt stille'], 'Nær en singularitet kan noen akser få svært høy fart. Mange robotstyringer stopper med en feilmelding.')
        ]
      },
      {
        id: 'robot-prog', tittel: 'Pick-and-place', maal: ['KM5090', 'KM12926'],
        ordre: 'Programmer cobot-en til å plukke pakker fra båndet og legge dem på pallen. Regn ut syklustida og kapasiteten.',
        fag: [
          'Et pick-and-place-program har tilnærmingspunkter over plukk- og plassepunktet. Den siste biten går lineært ned og opp.',
          'Simuler programmet før du kjører det, med lav hastighet første gang.',
          'Kapasitet: deler per time = 3600 / syklustid (s).',
          'Cobot: arbeider sammen med mennesker. Kraft- og effektbegrensning er beskrevet i ISO/TS 15066, og risikovurderingen må likevel gjøres (ISO 10218).'
        ],
        steg: [
          rekke('Sett programmet i riktig rekkefølge.', ['Hjemposisjon', 'Flytt over plukkpunktet (MoveJ)', 'Senk rett ned (MoveL) og lukk griperen', 'Løft rett opp (MoveL)', 'Flytt over plassepunktet (MoveJ)', 'Senk, åpne griperen og løft (MoveL)', 'Tilbake til hjemposisjon'], 'Tilnærmingspunktene gjør at griperen kommer rett ovenfra og ikke treffer nabopakkene.'),
          tall(() => { const t = r.pick([3, 3.6, 4, 4.5, 5, 6]), n = 3600 / t; return { q: `En syklus tar <b>${f(t)} s</b>. Hvor mange pakker klarer roboten i timen?`, svar: n, enhet: 'pakker/h', tol: 0.01, steg: ['Kapasitet = 3600 / syklustid', `3600 / ${f(t)} = <b>${f(n, 4)} pakker/h</b>`] }; }),
          mc('Hvorfor kjører du et nytt robotprogram med lav hastighet første gang?', ['Så du rekker å stoppe hvis banen er feil og roboten er på vei mot en kollisjon', 'For å spare strøm', 'Fordi roboten må varmes opp', 'Det er bare for cobots'], 'Simulering og lav hastighet avslører feil i punkter, TCP og rekkefølge før noen eller noe kommer til skade.'),
          mc('En cobot skal arbeide uten gjerde ved siden av en operatør. Hva gjelder?', ['Det må gjøres en risikovurdering, og kraft og effekt må begrenses (ISO 10218 og ISO/TS 15066)', 'En cobot er alltid trygg, så det trengs ingen vurdering', 'Operatøren må bruke hjelm', 'Cobots må alltid stå bak gjerde'], 'Det er bruken (verktøy, emne, fart, hvor kroppen kan treffes) som avgjør om cellen er trygg, ikke robotmerket.')
        ]
      },
      {
        id: 'robot-pl', tittel: 'PL og SIL', maal: ['KM12930', 'KM12923'],
        ordre: 'Bestem påkrevd sikkerhetsnivå (PLr) for sikkerhetsfunksjonene i robotcella med risikografen i ISO 13849-1.',
        fag: [
          'NS-EN ISO 13849-1: sikkerhetsfunksjoner får et påkrevd ytelsesnivå PLr fra a (lavest) til e (høyest).',
          'Risikografen: S alvorlighet (S1 lett, reversibel skade, S2 alvorlig eller dødelig), F hyppighet (F1 sjelden, F2 ofte), P mulighet for å unngå (P1 mulig, P2 nesten umulig).',
          'Kategori B, 1, 2, 3 og 4 sier noe om arkitekturen. Kategori 3 og 4 har to kanaler, så én feil ikke fjerner sikkerhetsfunksjonen.',
          'NEK EN 62061 bruker SIL 1–3 for maskiner. Omtrent: PL b og c ≈ SIL 1, PL d ≈ SIL 2, PL e ≈ SIL 3.'
        ],
        steg: [
          mcGen(() => { const s = r.int(0, 1), fr = r.int(0, 1), p = r.int(0, 1), pl = PL[s * 4 + fr * 2 + p]; const all = ['a', 'b', 'c', 'd', 'e']; const others = all.filter(x => x !== pl); const opts = ['PL ' + pl].concat(others.sort(() => Math.random() - 0.5).slice(0, 3).map(x => 'PL ' + x)); return { q: `Risikovurderingen gir <b>S${s + 1}</b> (${s ? 'alvorlig skade' : 'lett skade'}), <b>F${fr + 1}</b> (${fr ? 'ofte eller lenge utsatt' : 'sjelden utsatt'}) og <b>P${p + 1}</b> (${p ? 'nesten umulig å unngå' : 'mulig å unngå'}). Hva er påkrevd PL etter risikografen?`, opts, fasit: 0, forkl: `Følg grafen: S${s + 1} → F${fr + 1} → P${p + 1} gir PLr ${pl}.` }; }),
          par('Koble kategorien med arkitekturen (ISO 13849-1).', [['Kategori B', 'Grunnleggende sikkerhetsprinsipper, én feil kan fjerne funksjonen'], ['Kategori 1', 'Som B, men med velprøvde komponenter'], ['Kategori 2', 'Én kanal med jevnlig testing'], ['Kategori 3', 'To kanaler: én feil fjerner ikke funksjonen'], ['Kategori 4', 'To kanaler, og feil oppdages før de hoper seg opp']], 'Høyere kategori betyr mer feiltoleranse og bedre diagnose.'),
          mc('Omtrent hvilken SIL tilsvarer PL d?', ['SIL 2', 'SIL 1', 'SIL 3', 'SIL 4'], 'Omtrent: PL b–c ≈ SIL 1, PL d ≈ SIL 2 og PL e ≈ SIL 3. SIL 4 brukes ikke på maskiner.')
        ]
      },
      {
        id: 'robot-nodstopp', tittel: 'Nødstopp, sikkerhetsrelé og lysgardin', maal: ['KM12930', 'KM12923', 'KM12921'],
        ordre: 'Monter og test en tokanals nødstoppkrets med sikkerhetsrelé, og plasser lysgardinen foran palleplassen.',
        fag: [
          'Tokanals nødstopp: to kontakter i knappen går til hver sin kanal i sikkerhetsreleet. Releet overvåker at begge åpner, og oppdager kryssfeil.',
          'Overvåket reset: releet starter ikke igjen før noen trykker og slipper reset. Maskinen skal ikke starte av seg selv.',
          'Tilbakemeldingssløyfe (EDM): releet sjekker at kontaktorene har falt ut før det tillater ny start.',
          'Sikkerhetsavstand (ISO 13855): S = K · T + C. K = 2000 mm/s, T = total stopptid (s), C = 8 · (d − 14) mm for oppløsning d ≤ 40 mm. Minst 100 mm. Blir S over 500 mm, regnes den på nytt med K = 1600, men minst 500 mm.'
        ],
        steg: [
          mc('Hvorfor er nødstoppkretsen tokanals?', ['Én feil, som en sveiset kontakt eller en kortslutning, fjerner ikke sikkerhetsfunksjonen, og feilen oppdages', 'For å stoppe raskere', 'Fordi det er billigere', 'For å kunne starte fra to steder'], 'Kategori 3 og 4 krever at én feil ikke fører til tap av sikkerhetsfunksjonen.'),
          mc('Nødstoppen er trukket ut igjen. Hva skal skje?', ['Ingenting før noen trykker og slipper reset, og maskinen starter fortsatt ikke av seg selv', 'Maskinen starter der den slapp', 'Releet resetter automatisk etter 5 sekunder', 'Roboten går til hjemposisjon av seg selv'], 'Overvåket manuell reset: en bevisst handling. Etter reset må maskinen startes med en egen startkommando.'),
          tall(() => { const T = r.step(0.06, 0.18, 0.01), d = r.pick([14, 20, 30]), C = 8 * (d - 14), S = Math.max(100, 2000 * T + C); return { q: `Lysgardinen har oppløsning <b>d = ${d} mm</b>, og total stopptid (lysgardin + sikkerhetsrelé + robot) er <b>T = ${f(T)} s</b>. Hva er minste sikkerhetsavstand (ISO 13855)?`, svar: S, enhet: 'mm', tol: 0.01, steg: ['S = K · T + C, K = 2000 mm/s, C = 8 · (d − 14)', `C = 8 · (${d} − 14) = ${C} mm`, `S = 2000 · ${f(T)} + ${C} = <b>${f(S, 4)} mm</b>`, 'Mellom 100 og 500 mm, så K = 2000 gjelder.'] }; }),
          rekke('Sett funksjonstesten av nødstoppkretsen i riktig rekkefølge.', ['Kontroller koblingen mot skjemaet', 'Spenningssett og reset. Kontroller at maskinen kan startes', 'Trykk nødstopp: maskinen skal stoppe etter riktig stoppkategori', 'Prøv å starte med nødstoppen inne: det skal ikke gå', 'Trekk ut nødstoppen: maskinen skal ikke starte før reset og ny start', 'Dokumenter testen'], 'Testen skal vise både at funksjonen stopper maskinen, og at den ikke kan startes uten bevisst reset.')
        ]
      }
    ]
  });

  /* =====================================================================
     11 Kontrollrommet og nettverket
     ===================================================================== */
  L.omr({
    id: 'nett', nr: 11, navn: 'Kontrollrommet og nettverket', tagg: 'HMI · Profinet · IEC 62443', bygg: 'kontroll',
    kort: 'HMI og alarmer, feltbusser og protokoller, IP-adresser og sikkert nett, kabel og fiber.',
    oppdrag: [
      {
        id: 'nett-hmi', tittel: 'HMI og alarmer', maal: ['KM5092', 'KM12925'],
        ordre: 'Lag HMI-bildet for tankanlegget med nivå, trender og alarmer, og sett opp brukernivåer.',
        fag: [
          'Et godt HMI viser normal drift i nøytrale farger (grått). Farge brukes bare på avvik, så alarmer synes.',
          'Alarmer skal ha prioritet. Hver alarm skal kreve en handling fra operatøren, ellers er den ikke en alarm.',
          'Alarmflom: mange alarmer på en gang skjuler den viktige. Grupper og undertrykk følgealarmer.',
          'Trender viser utviklingen over tid og hjelper ved tuning og feilsøking.',
          'Brukernivåer (for eksempel operatør, tekniker, administrator) gir tilgang til bare det brukeren trenger.'
        ],
        steg: [
          mc('Hvorfor er et moderne HMI-bilde stort sett grått?', ['Så farge bare brukes på avvik og alarmer, og operatøren ser dem med en gang', 'For å spare strøm', 'Fordi skjermen er gammel', 'Det er bare en stil'], 'Når alt er fargerikt, forsvinner alarmene. Prinsippene er beskrevet i ISA-101 (high performance HMI).'),
          flere('Hva kjennetegner en god alarm?', ['Den krever en handling fra operatøren', 'Den har riktig prioritet', 'Den forteller hva som er galt og hvor', 'Den kommer hver gang en pumpe starter normalt'], [0, 1, 2], 'En alarm som kommer ved normal drift, lærer operatøren å ignorere alarmer.'),
          par('Hvilket brukernivå får tilgangen?', [['Starte og stoppe pumper, kvittere alarmer', 'Operatør'], ['Endre PID-parametre og alarmgrenser', 'Tekniker'], ['Legge til brukere og endre passordregler', 'Administrator']], 'Minst mulig tilgang for hver bruker reduserer både feil og sikkerhetsrisiko.'),
          mc('Hva er en alarmflom?', ['Så mange alarmer på kort tid at operatøren ikke klarer å se hva som er viktig', 'En alarm for høyt nivå i en tank', 'En alarm som blinker', 'En feil i alarmsystemet'], 'Etter en enkelt feil kan hundrevis av følgealarmer komme. God alarmhåndtering grupperer og undertrykker dem.')
        ]
      },
      {
        id: 'nett-buss', tittel: 'Feltbuss og protokoller', maal: ['KM5088', 'KM12936'],
        ordre: 'Koble PLS-en til frekvensomformere, I/O og HMI. Velg protokoll, og rett feilen på den gamle Profibus-linja.',
        fag: [
          'Profinet: Ethernet i sanntid, vanlig mellom PLS, I/O, omformere og HMI.',
          'Profibus DP og Modbus RTU går på RS-485. Bussen skal termineres (avsluttes med motstand) i første og siste node.',
          'Modbus TCP bruker port 502. IO-Link er punkt-til-punkt fra en master til smarte givere.',
          'OPC UA brukes for å sende data fra automasjonen opp til SCADA og IT-systemer på en sikker og produsentnøytral måte.',
          'Analog kommunikasjon (4–20 mA) og HART kan brukes sammen: HART legger et digitalt signal oppå strømsignalet.'
        ],
        steg: [
          par('Koble protokollen med beskrivelsen.', [['Profinet', 'Industrielt Ethernet i sanntid'], ['Profibus DP', 'Feltbuss på RS-485'], ['Modbus TCP', 'Enkel protokoll over Ethernet, port 502'], ['IO-Link', 'Punkt-til-punkt til smarte givere'], ['OPC UA', 'Data fra automasjon til SCADA og IT'], ['HART', 'Digitalt signal oppå 4–20 mA']], 'Protokollen velges etter hva utstyret støtter, hastigheten og hvor dataene skal.'),
          mc('Profibus-linja gir kommunikasjonsfeil på de siste nodene. Termineringen er slått på i alle pluggene. Hva er feil?', ['Terminering skal bare være på i første og siste node', 'Kabelen er for kort', 'Det må være Profinet', 'Termineringen må være av overalt'], 'Terminering midt på bussen belaster linja og demper signalet. Bare endene skal termineres.'),
          mc('Hvorfor brukes OPC UA mellom automasjon og IT-systemer?', ['Det er produsentnøytralt og har innebygd sikkerhet (kryptering og autentisering)', 'Det er raskere enn Profinet i styringen', 'Det erstatter 4–20 mA', 'Det trenger ikke nettverk'], 'OPC UA brukes til data og modeller oppover. Styring i sanntid går fortsatt på feltbussen.')
        ]
      },
      {
        id: 'nett-ip', tittel: 'IP-adresser og sikkert nett', maal: ['KM5088', 'KM12936'],
        ordre: 'Sett opp IP-adressene på den nye linja, og foreslå tiltak for et sikkert automasjonsnett.',
        fag: [
          'En IP-adresse med /24 (maske 255.255.255.0): de tre første tallene er nettet, det siste er enheten. Enheter i samme nett kan snakke direkte.',
          'To enheter kan ikke ha samme IP-adresse i samme nett.',
          'IEC 62443: del nettet i soner med kontrollerte overganger (brannmur). Automasjonsnettet skal ikke ligge åpent på kontornettet eller internett.',
          'Grunntiltak: bytt standardpassord, slå av ubrukte porter og tjenester, oppdater programvaren, og ta sikkerhetskopi.'
        ],
        steg: [
          mcGen(() => { const a = r.int(0, 20), b = r.pick([a, a, a + 1]), x = r.int(2, 120), y = r.int(121, 250); const same = a === b; return { q: `PLS-en har <b>192.168.${a}.${x}/24</b>, og HMI-et har <b>192.168.${b}.${y}/24</b>. Kan de kommunisere direkte, uten ruter?`, opts: same ? ['Ja, de er i samme nett (192.168.' + a + '.0/24)', 'Nei, de er i forskjellige nett', 'Bare hvis de har samme siste tall', 'Bare med Profibus'] : ['Nei, de er i forskjellige nett', 'Ja, de er i samme nett', 'Bare hvis de har samme siste tall', 'Bare med Profibus'], fasit: 0, forkl: same ? 'Med /24 må de tre første tallene være like. Det er de.' : `Det tredje tallet er ulikt (${a} og ${b}), så de er i forskjellige /24-nett.` }; }),
          tall(() => { const p = r.pick([24, 25, 26, 27, 28]), n = Math.pow(2, 32 - p) - 2; return { q: `Et nett har maske <b>/${p}</b>. Hvor mange enheter kan få adresse i nettet?`, svar: n, enhet: 'enheter', tol: 0, steg: [`Adresser: 2^(32 − ${p}) = ${Math.pow(2, 32 - p)}`, 'Minus nettadressen og kringkastingsadressen', `= <b>${n}</b>`] }; }),
          flere('Hvilke tiltak gir et sikrere automasjonsnett?', ['Dele nettet i soner med brannmur mellom (IEC 62443)', 'Bytte alle standardpassord', 'Slå av ubrukte porter og tjenester', 'Ta sikkerhetskopi av programmer og konfigurasjon', 'Koble PLS-en rett på internett så leverandøren kan hjelpe'], [0, 1, 2, 3], 'Fjernhjelp skal gå gjennom en kontrollert og logget forbindelse, aldri rett mot PLS-en.')
        ]
      },
      {
        id: 'nett-fiber', tittel: 'Kabel og fiber', maal: ['KM12924', 'KM12955', 'KM12950'],
        ordre: 'Det skal legges nettverk mellom kontrollrommet og pumpestasjonen, 600 m unna. Velg kabel, terminer og mål kvaliteten.',
        fag: [
          'Kobber (Cat6) for Ethernet: høyst 100 m kanallengde.',
          'Fiber: singelmodus for lange avstander, multimodus for korte. Fiber gir galvanisk skille og påvirkes ikke av elektromagnetisk støy.',
          'Demping måles i dB. Typiske verdier: multimodus 3 dB/km (850 nm), singelmodus 0,35 dB/km (1310 nm), kontakt 0,5 dB, skjøt (fusjon) 0,1 dB.',
          'Fiber testes med lyskilde og effektmåler (demping) eller OTDR (viser hvor tapene er). Kobber testes med en kabeltester.'
        ],
        steg: [
          mc('Hvorfor velger du fiber mellom kontrollrommet og pumpestasjonen?', ['Avstanden er over 100 m, og fiber gir galvanisk skille og er immun mot støy', 'Fiber er alltid billigst', 'Kobber kan ikke brukes utendørs', 'Fiber trenger ikke kontakter'], 'Mellom bygninger kan det være potensialforskjell i jordingen. Kobber vil da lage jordsløyfer. Fiber har ikke det problemet.'),
          tall(() => { const L0 = r.pick([0.4, 0.6, 0.8, 1.2]), att = r.pick([0.35, 3]), nc = r.pick([2, 4]), ns = r.pick([0, 1, 2]), loss = L0 * att + nc * 0.5 + ns * 0.1; return { q: `En fiberlink er <b>${f(L0)} km</b> med demping <b>${f(att)} dB/km</b>. Den har <b>${nc} kontakter</b> (0,5 dB hver) og <b>${ns} skjøter</b> (0,1 dB hver). Hva er forventet total demping?`, svar: loss, enhet: 'dB', tol: 0.01, steg: [`Fiber: ${f(L0)} · ${f(att)} = ${f(L0 * att, 3)} dB`, `Kontakter: ${nc} · 0,5 = ${f(nc * 0.5)} dB, skjøter: ${ns} · 0,1 = ${f(ns * 0.1)} dB`, `Totalt: <b>${f(loss, 3)} dB</b>`] }; }),
          par('Hvilket instrument bruker du?', [['Finne hvor på fiberen et brudd er', 'OTDR'], ['Måle total demping på en fiberlink', 'Lyskilde og effektmåler'], ['Teste parring og lengde på en Cat6-kabel', 'Kabeltester'], ['Måle isolasjonen i en 400 V-kabel', 'Isolasjonstester']], 'OTDR sender lyspulser og måler refleksjonene, så du ser avstanden til hver skjøt, kontakt og hvert brudd.'),
          mc('Hva påvirker kvaliteten på en fiberskjøt mest?', ['At fiberendene er rene og kuttet rett, og at kjernene ligger nøyaktig på linje', 'Fargen på fiberen', 'Hvor lang kabelen er', 'Hvilken protokoll som brukes'], 'Smuss, et skrått kutt eller en forskyvning av noen få µm gir stor demping.')
        ]
      }
    ]
  });

  /* =====================================================================
     12 Feilsøking, støy og Ex
     ===================================================================== */
  const TK = [[90, 'T6'], [120, 'T5'], [160, 'T4'], [220, 'T3'], [320, 'T2'], [500, 'T1']];
  L.omr({
    id: 'feil', nr: 12, navn: 'Feilsøking, støy og Ex', tagg: 'mA · EMC · Sone 1', bygg: 'feil',
    kort: 'Systematisk feilsøking, feil i 4–20 mA-sløyfa, elektrisk støy og arbeid i eksplosjonsfarlige områder.',
    oppdrag: [
      {
        id: 'feil-metode', tittel: 'Systematisk feilsøking', maal: ['KM5091', 'KM5074', 'KM12935', 'KM12959'],
        ordre: 'Pumpa P-501 starter ikke fra PLS-en. Finn feilen systematisk, og dokumenter den.',
        fag: [
          'Samle informasjon: hva skjedde, når, hvilke alarmer kom, og hva ble endret sist.',
          'Bruk dokumentasjonen: kretsskjema, I/O-liste og P&ID. Vit hva du forventer å måle før du måler.',
          'Halveringsmetoden: mål midt i kjeden. Da vet du hvilken halvdel feilen er i.',
          'Måleinstrumentet har en nøyaktighet, for eksempel ±(1 % av avlesningen + 2 siffer). Ta hensyn til den når du vurderer resultatet.'
        ],
        steg: [
          rekke('Sett feilsøkingen i riktig rekkefølge.', ['Samle informasjon (hva skjedde, når, hvilke alarmer)', 'Les dokumentasjonen (skjema og I/O-liste)', 'Del systemet i to og mål midt i (halveringsmetoden)', 'Sammenlign målingen med forventet eller beregnet verdi', 'Finn og rett årsaken', 'Test funksjonen og dokumenter feil og retting'], 'Uten en forventet verdi vet du ikke om målingen er riktig.'),
          mc('PLS-utgangen Q0.0 til kontaktoren lyser, men kontaktoren trekker ikke. Hvor måler du først?', ['Spenningen på spolen til kontaktoren (A1–A2)', 'Spenningen på motoren', 'Isolasjonen i motorkabelen', 'Programmet i PLS-en'], 'Lyser utgangen, er programmet sannsynligvis i orden. Mål på spolen. Er det 24 V der, er spolen defekt. Er det 0 V, er feilen mellom utgangen og spolen.'),
          tall(() => { const rd = r.step(4, 19.5, 0.01), pct = r.pick([0.5, 1, 2]), dig = r.pick([1, 2, 3]), u = rd * pct / 100 + dig * 0.01; return { q: `Multimeteret har nøyaktighet <b>±(${f(pct)} % + ${dig} siffer)</b> og oppløsning 0,01 mA. Du måler <b>${rd.toFixed(2).replace('.', ',')} mA</b>. Hvor stor er usikkerheten?`, svar: u, enhet: 'mA', tol: 0.02, steg: [`${f(pct)} % av ${rd.toFixed(2).replace('.', ',')} = ${f(rd * pct / 100, 3)} mA`, `${dig} siffer = ${dig} · 0,01 = ${f(dig * 0.01)} mA`, `Usikkerhet = ±<b>${f(u, 3)} mA</b>`] }; }),
          mc('Feilen er rettet. Hva gjenstår?', ['Teste funksjonen, dokumentere feilen og rettingen, og vurdere om feilen kan forebygges', 'Ingenting, pumpa går', 'Bare si fra muntlig', 'Bytte alle komponentene i kursen'], 'Dokumentasjonen gjør at neste person finner feilen raskere, og den viser om feilen gjentar seg.')
        ]
      },
      {
        id: 'feil-sloyfe', tittel: 'Feil i 4–20 mA-sløyfa', maal: ['KM5091', 'KM12935', 'KM5094'],
        ordre: 'Nivået i TK-101 viser feil i HMI-et. Finn ut hva som er galt i sløyfa.',
        fag: [
          'Sløyfa: 24 V forsyning → giver → PLS-inngang (med intern motstand, for eksempel 250 Ω) → tilbake til 0 V.',
          'Giveren trenger en minimumsspenning for å virke (ofte 10–12 V). Største tillatte sløyfemotstand: R = (Uforsyning − Umin) / 0,02 A.',
          '0 mA: brudd. Under 3,6 mA eller over 21 mA: giveren melder feil (NAMUR NE 43).',
          'En verdi som hopper når en motor starter, tyder på støy eller jordsløyfe.'
        ],
        steg: [
          tall(() => { const Us = r.pick([24, 24, 26]), Um = r.pick([10, 11, 12]), R = (Us - Um) / 0.02; return { q: `Forsyningen er <b>${Us} V</b>, og giveren trenger minst <b>${Um} V</b>. Hvor stor sløyfemotstand tåler sløyfa ved 20 mA?`, svar: R, enhet: 'Ω', tol: 0.01, steg: ['R = (Us − Umin) / 0,02 A', `R = (${Us} − ${Um}) / 0,02 = <b>${f(R)} Ω</b>`] }; }),
          par('Hva er den mest sannsynlige årsaken?', [['PLS-en leser 0 mA, og det er 24 V over giverens klemmer', 'Brudd i sløyfa mellom giveren og PLS-en, eller defekt giver'], ['PLS-en leser 3,5 mA', 'Giveren melder intern feil (NAMUR NE 43)'], ['Verdien hopper når pumpemotoren starter', 'Elektrisk støy eller jordsløyfe'], ['Verdien er riktig ved 4 mA, men for lav høyt oppe i området', 'For høy sløyfemotstand, giveren får for lite spenning']], 'Mål spenning over giveren og strøm i sløyfa. Kombinasjonen forteller hvor feilen er.'),
          mc('Du vil måle strømmen i sløyfa uten å bryte den. Hva bruker du?', ['Strømtang for mA (eller testdioden på giveren, hvis den har det)', 'Voltmeter over PLS-inngangen alene', 'Isolasjonstester', 'Ohmmeter'], 'En mA-tang måler magnetfeltet rundt lederen. Med et vanlig multimeter må sløyfa brytes for å måle i serie.')
        ]
      },
      {
        id: 'feil-emc', tittel: 'Elektrisk støy og EMC', maal: ['KM5075', 'KM12958', 'KM12955'],
        ordre: 'Etter at frekvensomformeren kom, hopper flere analoge målinger og Profinet faller ut. Finn støykildene og sett inn tiltak.',
        fag: [
          'Støykilder: frekvensomformere, kontaktorer og spoler (uten slukking), sveiseapparater og radiosendere.',
          'Støyen kommer fram ved ledning (gjennom kabler og jord), kapasitiv eller induktiv kobling (kabler ved siden av hverandre) og stråling.',
          'Tiltak: skjermet motorkabel jordet 360° i begge ender, signal- og effektkabler adskilt, filter på omformeren, slukkeledd på spoler og god potensialutjevning.',
          'Skjermen på analoge signaler jordes vanligvis i én ende, med mindre produsenten sier noe annet, for å unngå jordsløyfer.'
        ],
        steg: [
          par('Velg tiltak for støykilden.', [['Frekvensomformer med lang motorkabel', 'Skjermet motorkabel, 360° jordet i begge ender, og filter'], ['Kontaktorspole som gir spenningstopper', 'Slukkeledd (RC-ledd eller diode) over spolen'], ['Analog kabel i samme bro som motorkabler', 'Flytt den til egen kanal med avstand'], ['Jordsløyfe mellom to bygninger', 'Fiber eller galvanisk skille']], 'Det beste tiltaket er det som tar støyen der den oppstår.'),
          flere('Hvordan kan støy komme fram til en analog måling?', ['Gjennom ledere og jord (ledningsbåren)', 'Kapasitiv eller induktiv kobling mellom kabler', 'Stråling', 'Gjennom fargen på kabelen'], [0, 1, 2], 'Kjenner du veien støyen tar, vet du hvor tiltaket skal settes inn.'),
          mc('Hvorfor setter du et slukkeledd over en DC-kontaktorspole?', ['Når strømmen brytes, induserer spolen en høy spenningstopp som gir støy og brenner kontakter', 'For at kontaktoren skal trekke raskere', 'For å spare strøm', 'For å måle strømmen'], 'e = L · ΔI/Δt: når strømmen brytes brått, blir spenningen høy. En diode eller et RC-ledd gir strømmen en vei.')
        ]
      },
      {
        id: 'feil-ex', tittel: 'Eksplosjonsfarlige områder', maal: ['KM12960', 'KM12952'],
        ordre: 'En giver i tankområdet for løsemidler skal byttes. Området er klassifisert som sone 1. Finn ut hvilke krav som gjelder.',
        fag: [
          'Soner for gass: sone 0 (eksplosiv atmosfære hele tiden eller lenge), sone 1 (kan forekomme i normal drift), sone 2 (forekommer normalt ikke, og i så fall kortvarig). For støv: sone 20, 21 og 22.',
          'Utstyret skal være godkjent for sonen: kategori 1 for sone 0, kategori 2 for sone 1 og kategori 3 for sone 2.',
          'Beskyttelsesmetoder: Ex d (trykkfast kapsling), Ex e (økt sikkerhet), Ex i (egensikker, ia eller ib) og Ex p (overtrykk).',
          'Temperaturklasse: største overflatetemperatur. T1 450 °C, T2 300 °C, T3 200 °C, T4 135 °C, T5 100 °C, T6 85 °C. Den må være lavere enn gassens tenntemperatur.',
          'Krav til arbeidet: arbeidstillatelse, gassmåling, Ex-godkjent verktøy og instrumenter (eller gassfritt område), og Ex-kompetanse (NEK 420).'
        ],
        steg: [
          par('Koble sonen med beskrivelsen.', [['Sone 0', 'Eksplosiv gassatmosfære hele tiden eller i lange perioder'], ['Sone 1', 'Kan forekomme av og til ved normal drift'], ['Sone 2', 'Forekommer normalt ikke, og i så fall bare kortvarig'], ['Sone 21', 'Eksplosiv støvsky kan forekomme av og til ved normal drift']], 'Sonen bestemmer hvilken kategori utstyret må ha.'),
          mcGen(() => { const [ign, tk] = r.pick(TK); const opts = [tk].concat(TK.map(x => x[1]).filter(x => x !== tk).sort(() => Math.random() - 0.5).slice(0, 3)); return { q: `Gassen i området har tenntemperatur <b>${ign} °C</b>. Hvilken er den minst strenge temperaturklassen giveren kan ha?`, opts, fasit: 0, forkl: `Overflatetemperaturen må være lavere enn ${ign} °C. ${tk} tillater høyst ${{ T1: 450, T2: 300, T3: 200, T4: 135, T5: 100, T6: 85 }[tk]} °C. Alle strengere klasser kan også brukes.` }; }),
          mc('Hvilken kategori må utstyret ha i sone 1?', ['Kategori 2 (eller 1)', 'Kategori 3', 'Det trengs ingen kategori', 'Bare kategori 1'], 'Kategori 1-utstyr kan brukes i alle gassoner. Kategori 2 er minimum for sone 1.'),
          flere('Hva kreves før du arbeider på giveren i sone 1?', ['Arbeidstillatelse', 'Gassmåling', 'Ex-godkjent verktøy og instrumenter, eller gassfritt område', 'Ex-kompetanse', 'Bare vanlig verktøy, siden giveren er liten'], [0, 1, 2, 3], 'En gnist fra et vanlig multimeter eller verktøy kan antenne gassen.')
        ]
      }
    ]
  });

  /* =====================================================================
     13 Fagarbeideren
     ===================================================================== */
  L.omr({
    id: 'fagarb', nr: 13, navn: 'Fagarbeideren', tagg: 'Energi · Miljø · Arbeidsliv', bygg: 'kontor',
    kort: 'Energi og bærekraft, avfall og sirkulær økonomi, arbeidslivet og planlegging og dokumentasjon.',
    oppdrag: [
      {
        id: 'fag-energi', tittel: 'Energi og bærekraft', maal: ['KM5085', 'KM5084', 'KM12931'],
        ordre: 'Ledelsen vil kutte energibruken i fabrikken. Foreslå tiltak i styring og regulering, og regn på gevinsten.',
        fag: [
          'Energibærere i industrien: elektrisitet, trykkluft, damp, varmt vann, gass og olje.',
          'Trykkluft er dyr: ofte bare 10–15 % av den elektriske energien til kompressoren blir nyttig arbeid. Lekkasjer koster mye.',
          'Frekvensomformere på pumper og vifter sparer mye fordi P ∝ n³. Riktig regulering og avstenging når anlegget står, sparer også.',
          'Automatisering bidrar til bærekraft gjennom mindre energi, mindre svinn og bedre kvalitet, men utstyret har også et miljøfotavtrykk.'
        ],
        steg: [
          tall(() => { const P = r.pick([5.5, 7.5, 11, 15, 22]), sp = r.pick([70, 75, 80, 85]), h = r.pick([4000, 6000, 8000]), pr = r.pick([0.8, 1, 1.2]), save = P * (1 - Math.pow(sp / 100, 3)) * h * pr; return { q: `En vifte på <b>${f(P)} kW</b> går <b>${h} timer</b> i året. Med frekvensomformer kan den gå på <b>${sp} %</b> turtall. Strømprisen er <b>${f(pr)} kr/kWh</b>. Omtrent hvor mye spares i året?`, svar: save, enhet: 'kr', tol: 0.02, steg: [`Ny effekt: ${f(P)} · ${f(sp / 100)}³ = ${f(P * Math.pow(sp / 100, 3), 3)} kW`, `Spart effekt: ${f(P * (1 - Math.pow(sp / 100, 3)), 3)} kW`, `· ${h} h · ${f(pr)} kr = <b>${f(save, 3)} kr</b>`] }; }),
          mc('Hvorfor kalles trykkluft en dyr energibærer?', ['Bare en liten del (ofte 10–15 %) av den elektriske energien til kompressoren blir nyttig arbeid', 'Fordi lufta må kjøpes', 'Fordi kompressoren er dyr i innkjøp', 'Det er den ikke'], 'Det meste blir varme i kompressoren. Gjenvinn varmen, tett lekkasjer og senk trykket der det går.'),
          par('Koble tiltaket med effekten.', [['Frekvensomformer på pumpe', 'Effekten faller med turtallet i tredje potens'], ['Tette trykkluftlekkasjer', 'Kompressoren går mindre'], ['Stoppe transportbånd når det ikke er produkter', 'Ingen tomgangsdrift'], ['Senke settpunktet i en varmesløyfe til det prosessen trenger', 'Mindre varmetap']], 'KM5085: justering av styre- og reguleringssystemene påvirker energiforbruket.'),
          mc('Operatørene foreslår at båndet skal stoppe når det ikke er pakker på det. Hvordan vurderer du forslaget?', ['Prøv det ut: mål energibruken før og etter, sjekk at produksjonen ikke påvirkes, og dokumenter resultatet', 'Avvis det, fordi programmet virker', 'Gjennomfør det uten å teste', 'Det er ledelsens sak'], 'KM12931: foreslå, vurdere og prøve ut forbedringer. Mål før og etter, så du vet at forbedringen virker.')
        ]
      },
      {
        id: 'fag-miljo', tittel: 'Avfall og sirkulær økonomi', maal: ['KM5083', 'KM5072', 'KM12922'],
        ordre: 'Etter ombyggingen av pakkelinja ligger det gammelt utstyr igjen. Sorter avfallet etter internkontrollsystemet, og sørg for at ingen data kommer på avveie.',
        fag: [
          'EE-avfall (elektrisk og elektronisk avfall): PLS-er, HMI-er, omformere og kabler med elektronikk.',
          'Farlig avfall: batterier, spillolje, rester av kjemikalier og lysrør (kvikksølv). Leveres til godkjent mottak, og skal deklareres.',
          'Kobber, aluminium og stål går til metallgjenvinning.',
          'PC-er, HMI-er og PLS-er kan inneholde passord, IP-oppsett og program. Lagringsmediet skal slettes sikkert eller ødelegges før det kasseres.',
          'Sirkulær økonomi: reparer, gjenbruk og velg produkter med lang levetid før du kaster.'
        ],
        steg: [
          par('Hvor skal avfallet?', [['Batterier fra UPS-en', 'Farlig avfall (returordning for batterier)'], ['Gamle PLS-kort og HMI-paneler', 'EE-avfall'], ['Kobberrester fra kabler', 'Metallgjenvinning'], ['Spillolje fra hydraulikkaggregatet', 'Farlig avfall']], 'Sortering etter internkontrollsystemet gjør at materialene kan gjenvinnes, og at farlige stoffer ikke havner i naturen.'),
          mc('HMI-panelet og service-PC-en skal kasseres. Hva gjør du først?', ['Sletter lagringsmediet sikkert eller ødelegger det, så passord, program og nettverksoppsett ikke kan hentes ut', 'Kaster dem i restavfallet', 'Gir dem bort som de er', 'Tar ut batteriet og kaster resten'], 'KM12922 nevner spesielt sletting av sensitiv informasjon ved avhending.'),
          flere('Hva er sirkulær økonomi i praksis på jobben?', ['Reparere en komponent i stedet for å kaste den', 'Gjenbruke kabelbroer og skap ved ombygging', 'Velge utstyr med lang levetid og tilgang på reservedeler', 'Bestille nytt hver gang fordi det går raskest'], [0, 1, 2], 'Hver komponent som brukes lenger, sparer råvarer, energi og avfall.')
        ]
      },
      {
        id: 'fag-arbeidsliv', tittel: 'Arbeidslivet', maal: ['KM5096', 'KM12934', 'KM12933', 'KM5070', 'KM5082'],
        ordre: 'Du er lærling hos Cobot. Finn ut hvordan arbeidslivet er organisert, og hvordan du håndterer en uenighet på jobben.',
        fag: [
          'Arbeidsmiljøloven: virksomheter med minst 10 arbeidstakere skal ha verneombud, og med minst 50 skal de ha arbeidsmiljøutvalg (AMU).',
          'Tillitsvalgte representerer fagforeningens medlemmer. Verneombudet ivaretar arbeidsmiljøet for alle.',
          'Hovedavtalen mellom LO og NHO regulerer samarbeid, tillitsvalgtes rettigheter og hvordan uenighet løses.',
          'Arbeidslivskriminalitet: svart arbeid, lønn under tariff, falske papirer og manglende HMS-kort. Et regulert arbeidsliv med avtaler og kontroll motvirker det.',
          'Et godt arbeidsmiljø er inkluderende uavhengig av kjønn og kultur. Mestring og stolthet over eget arbeid gir trivsel og læring.'
        ],
        steg: [
          par('Koble rollen med oppgaven.', [['Verneombud', 'Ivaretar arbeidsmiljøet for alle arbeidstakerne'], ['Tillitsvalgt', 'Representerer fagforeningens medlemmer overfor arbeidsgiver'], ['Arbeidsmiljøutvalg (AMU)', 'Arbeidsgiver, arbeidstakere og bedriftshelsetjeneste planlegger arbeidsmiljøarbeidet sammen'], ['Faglig leder', 'Har ansvaret for at lærlingen får opplæring etter læreplanen']], 'Disse rollene er en del av bedriftsdemokratiet: arbeidstakerne har rett til å bli hørt.'),
          mcGen(() => { const n = r.pick([6, 12, 35, 60, 120]); const vo = n >= 10, amu = n >= 50; const right = vo && amu ? 'Både verneombud og AMU' : vo ? 'Verneombud, men ikke AMU' : 'Ingen av delene er påkrevd, men de kan avtale en annen ordning'; const opts = [right].concat(['Både verneombud og AMU', 'Verneombud, men ikke AMU', 'Ingen av delene er påkrevd, men de kan avtale en annen ordning', 'Bare AMU'].filter(x => x !== right)).slice(0, 4); return { q: `En bedrift har <b>${n} ansatte</b>. Hva krever arbeidsmiljøloven?`, opts, fasit: 0, forkl: 'Minst 10 arbeidstakere: verneombud. Minst 50: arbeidsmiljøutvalg.' }; }),
          mc('Du og en erfaren kollega er uenige om hvordan en kabel skal forlegges. Hva er en god måte å håndtere det på?', ['Lytt til begrunnelsen, finn fram regelverk og dokumentasjon sammen, og ta det med arbeidslederen hvis dere ikke blir enige', 'Gjør det på din måte uten å si noe', 'Gi deg med en gang fordi du er lærling', 'Klag på kollegaen til andre'], 'KM5082 og KM12933: saklig uenighet løses med fakta og respekt. Det er også en del av å lære faget.'),
          flere('Hva kan være tegn på arbeidslivskriminalitet?', ['Betaling kontant uten kvittering', 'Arbeidere på byggeplassen uten HMS-kort', 'Ingen skriftlig arbeidsavtale', 'At bedriften har tariffavtale'], [0, 1, 2], 'Tariffavtaler, HMS-kort og skriftlige avtaler er en del av det regulerte arbeidslivet som motvirker kriminalitet.'),
          mc('Hvorfor er det å mestre et fag viktig, ifølge læreplanen?', ['Det gir trygghet, stolthet og mulighet til å påvirke egen arbeidshverdag og livskvalitet', 'Det har ingen betydning', 'Bare for å få høyere lønn', 'Bare for å bestå fagprøven'], 'KM5070 og KM12933 handler om å reflektere over hva mestring betyr for deg selv og arbeidsmiljøet.')
        ]
      },
      {
        id: 'fag-dok', tittel: 'Planlegg og dokumenter', maal: ['KM12939', 'KM12947', 'KM5080', 'KM5093', 'KM12932', 'KM12951', 'KM12953'],
        ordre: 'Du skal planlegge ombyggingen av pakkelinja: lage plan og materialliste, gjøre jobben og dokumentere den digitalt.',
        fag: [
          'Planlegging: arbeidsbeskrivelse, risikovurdering, tegninger, materialliste og tidsplan. Begrunn valgene du tar.',
          'Gjennomføring: følg planen, noter avvik og endringer underveis, og samarbeid med andre fag.',
          'Sluttkontroll og dokumentasjon: målinger, testprotokoller, oppdaterte tegninger («som bygget»), I/O-liste og sikkerhetskopi av programmer.',
          'Egenvurdering: hva gikk bra, hva ville du gjort annerledes, og hvorfor. Vurder kvalitet og estetikk, og foreslå forbedringer.',
          'Velg verktøy og materiell med tanke på kvalitet, økonomi og miljø.'
        ],
        steg: [
          rekke('Sett fasene i riktig rekkefølge.', ['Planlegging (arbeidsbeskrivelse, SJA, tegninger, materialliste og tidsplan)', 'Gjennomføring (montering, kobling og programmering)', 'Sluttkontroll og funksjonstest', 'Dokumentasjon («som bygget»-tegninger, protokoller, sikkerhetskopi)', 'Egenvurdering og forslag til forbedringer'], 'Det er de samme fasene som på fagprøven.'),
          flere('Hva hører med i dokumentasjonen etter jobben?', ['Oppdaterte tegninger («som bygget»)', 'Testprotokoller med måleresultater', 'Sikkerhetskopi av PLS- og HMI-program', 'Oppdatert I/O-liste', 'Skjermbilde av værmeldinga'], [0, 1, 2, 3], 'Dokumentasjonen skal gjøre det mulig for andre å drifte, feilsøke og endre anlegget.'),
          tall(() => { const items = [['Rekkeklemmer', r.int(20, 60), 18], ['Endehylser (pakke)', r.int(1, 4), 89], ['Kabel 3G1,5 (m)', r.step(20, 100, 10), 14], ['Givere', r.int(2, 6), 650]]; const sum = items.reduce((s, x) => s + x[1] * x[2], 0); return { q: 'Regn ut materialkostnaden:<br>' + items.map(x => `${x[0]}: <b>${x[1]}</b> stk à <b>${x[2]} kr</b>`).join('<br>'), svar: sum, enhet: 'kr', tol: 0, steg: items.map(x => `${x[0]}: ${x[1]} · ${x[2]} = ${x[1] * x[2]} kr`).concat([`Sum: <b>${sum} kr</b>`]) }; }),
          mc('Hva er en god egenvurdering?', ['En konkret vurdering av hva som gikk bra og mindre bra, hvorfor, og hva du ville gjort annerledes', 'En setning om at alt gikk fint', 'En liste over verktøyet du brukte', 'Det samme som timelista'], 'KM12939: dokumentere eget arbeid, vurdere arbeidsmetoder, løsninger, kvalitet og estetikk, og foreslå forbedringer.')
        ]
      }
    ]
  });
})(window.EV);
