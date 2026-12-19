/* Automasjon – eksamenscaser (AUT2102 og AUT3103) og fagprøvecaser.
   Casene er laget for øving i samme form som de tverrfaglige skriftlige eksamenene
   (forberedelsesdel + oppgaver). De er ikke tidligere eksamenssett. */
(function (EV) {
  'use strict';
  const A = EV.AUT, L = A.lag, { r, f, mc, flere, tall, rekke, par } = L;

  /* =====================================================================
     Eksamenscaser
     ===================================================================== */
  A.eksamenCaser = [
    {
      id: 'e2-pumpe', eksamen: 'AUT2102', tittel: 'Pumpestasjon for overvann',
      forberedelse: [
        'En kommune bygger en ny pumpestasjon for overvann. Stasjonen har en sumpkum på 5 m dybde og to like pumper, P1 og P2, på 7,5 kW / 400 V / cos φ 0,85 / η 0,9. Pumpene går vekselvis, og den andre starter i tillegg ved høyt nivå.',
        'Nivået måles med en hydrostatisk nivågiver LT-01 (0–5 m = 4–20 mA). I tillegg er det en flottørbryter LSHH-01 for høy-høy-alarm som skal starte begge pumpene uavhengig av PLS-en.',
        'P1 skal ha frekvensomformer og regulere nivået mot et settpunkt. P2 starter direkte. Stasjonen styres av en PLS med et lokalt HMI og fjernovervåking til kommunens driftssentral over mobilnett.',
        'Tavla mates fra et TN-S-nett 400/230 V. Kabelen til hver pumpe er 25 m. Stasjonen skal ha UPS for PLS, HMI og ruter.'
      ],
      oppgaver: [
        { nr: 1, tekst: 'Lag en risikovurdering (SJA) for montering og igangkjøring av pumpene i kummen. Nevn minst fire farer og tiltak.', maal: ['KM5086', 'KM5077', 'KM5076'], sjekk: ['Arbeid i kum: fallfare, oksygenmangel og gass (H₂S). Gassmåling, sikring, vakt ved kumåpningen', 'Elektrisk fare: frakobling og avlåsing etter FSE, kontroller spenningsløshet', 'Tunge løft: løfteutstyr og sertifisert stropp', 'Vann og drukning: tøm kummen, sikre mot innstrømning', 'Tiltakshierarkiet og hvem som har ansvaret'] },
        { nr: 2, tekst: 'Lag I/O-liste for stasjonen. Angi signaltype for hvert signal.', maal: ['KM5095', 'KM5094'], sjekk: ['AI: LT-01 nivå 4–20 mA', 'DI: LSHH-01, motorvern/termistor P1 og P2, drift-tilbakemeldinger, nødstopp', 'DO: start P2 (kontaktor), start/stopp P1 til omformer, alarmlampe', 'AO: turtallsreferanse til frekvensomformeren', 'Fornuftig reserve og tagger'] },
        { nr: 3, tekst: 'Regn ut nivået når LT-01 sender 13,6 mA. Hva skal PLS-en gjøre hvis signalet blir 2 mA?', maal: ['KM5094', 'KM5069'], sjekk: ['Nivå = (13,6 − 4)/16 · 5 = 3,0 m', 'Under 3,6 mA er giverfeil (NAMUR NE 43)', 'PLS-en gir alarm for giverfeil og går over til en sikker reservestrategi, for eksempel styring på LSHH og tidsstyring'] },
        { nr: 4, tekst: 'Beregn merkestrømmen til pumpene, og velg vern og kabel. Vis kravene til overbelastningsvern.', maal: ['KM5071', 'KM5081'], sjekk: ['I = 7500 / (0,9 · √3 · 400 · 0,85) ≈ 14,2 A', 'IB ≤ In ≤ Iz, for eksempel motorvern innstilt på 14,2 A og kabel med Iz over vernet etter korreksjon', 'Kortslutningsvern og kontroll av minste kortslutningsstrøm', 'Spenningsfall over 25 m kontrollert'] },
        { nr: 5, tekst: 'Forklar hvordan nivåreguleringen med frekvensomformeren virker. Hvilken virkning skal regulatoren ha, og hvorfor?', maal: ['KM5069', 'KM5079'], sjekk: ['Settpunkt, måling, avvik og pådrag (turtall)', 'Mer turtall gir lavere nivå: negativ forsterkning, altså direkte virkning', 'PI-regulator, med begrunnelse', 'Min- og maksfrekvens og rampetider'] },
        { nr: 6, tekst: 'Beskriv startmetodene for P1 og P2, og fordelene med frekvensomformer på P1.', maal: ['KM5079', 'KM5073'], sjekk: ['P2 direktestart: 6–8 × In ved start', 'P1 med omformer: lav startstrøm, trinnløst turtall, energisparing (P ∝ n³)', 'Krav om IE3-motor', 'EMC-tiltak: skjermet motorkabel'] },
        { nr: 7, tekst: 'Hvilken UPS-type vil du velge, og hvordan sikrer du fjernforbindelsen til driftssentralen?', maal: ['KM5078', 'KM5088'], sjekk: ['Online-UPS for uavbrutt drift, med regnet batteritid', 'Ruter med brannmur og VPN, ingen åpne porter mot PLS-en', 'Bytte standardpassord, logging og sikkerhetskopi'] },
        { nr: 8, tekst: 'Beskriv sluttkontrollen før anlegget settes i drift, og hvordan dere dokumenterer den.', maal: ['KM5097', 'KM5080', 'KM5093'], sjekk: ['Visuell kontroll, kontinuitet PE, isolasjonsmåling (500 V DC, minst 1 MΩ), jordfeilbryter, fasefølge og rotasjon', 'Funksjonstest av LSHH uavhengig av PLS', 'Protokoll, «som bygget»-tegninger, I/O-liste og sikkerhetskopi'] }
      ]
    },
    {
      id: 'e2-sortering', eksamen: 'AUT2102', tittel: 'Sorteringsanlegg for pakker',
      forberedelse: [
        'En nettbutikk skal ha et sorteringsanlegg. Pakker kommer på et transportbånd (0,5 m/s) og skal sorteres i tre renner etter størrelse og om de er av metall eller papp.',
        'Båndet drives av en asynkronmotor med frekvensomformer. Det er en enkoder på drivvalsen (500 pulser/omdreining, valse Ø 0,2 m).',
        'Pakkene registreres med en optisk giver, en induktiv giver og en lysgardin som måler høyden. Pneumatiske sylindre med 5/2-ventiler skyver pakkene ut i rennene.',
        'En industrirobot pakker de største pakkene på pall. Anlegget har HMI og er koblet til lagersystemet over Profinet og OPC UA.'
      ],
      oppgaver: [
        { nr: 1, tekst: 'Velg givere for å skille metall fra papp og for å oppdage pakkene. Begrunn valget, og forklar PNP og NPN.', maal: ['KM5094'], sjekk: ['Induktiv giver ser metall. Kortere rekkevidde på aluminium', 'Optisk giver (refleks eller gjennomgående) oppdager alle pakker', 'PNP gir +24 V når den er aktiv, NPN trekker til 0 V. PLS-innganger i Europa er vanligvis for PNP'] },
        { nr: 2, tekst: 'Regn ut turtallet på drivvalsen og pulsfrekvensen fra enkoderen ved 0,5 m/s.', maal: ['KM5094', 'KM5095'], sjekk: ['n = v · 60 / (π · D) = 0,5 · 60 / (π · 0,2) ≈ 47,7 o/min', 'f = n / 60 · ppr ≈ 398 Hz', 'Bruk rask tellerinngang (HSC)'] },
        { nr: 3, tekst: 'Tegn det pneumatiske skjemaet for én utskyver med dobbeltvirkende sylinder og 5/2-ventil, og beskriv hva som skjer ved strømbrudd.', maal: ['KM5095'], sjekk: ['Riktige symboler og portnummer (1, 2, 4, 3, 5)', 'Monostabil ventil går tilbake ved strømbrudd. Bistabil blir stående', 'Strupeventiler (utløpsstruping) og endegivere'] },
        { nr: 4, tekst: 'Beskriv et PLS-program som følger pakken fra giveren til riktig renne.', maal: ['KM5095', 'KM5093'], sjekk: ['Registrering ved giverne, avstand med enkoderpulser (skiftregister eller kø)', 'Aktiver sylinderen når pakken er foran riktig renne', 'Endegivere og overvåkingstid for feil'] },
        { nr: 5, tekst: 'Forklar hvordan roboten plukker pakker, og hvilke koordinatsystemer og bevegelser som brukes.', maal: ['KM5090'], sjekk: ['Base, verktøy (TCP) og brukerkoordinater', 'MoveJ i fri luft, MoveL ved plukk og plass', 'Tilnærmingspunkter og simulering'] },
        { nr: 6, tekst: 'Lag en skisse av HMI-bildet for anlegget, og forklar hva som gjør det godt.', maal: ['KM5092'], sjekk: ['Oversikt over båndet og rennene, tellere og alarmer', 'Farge bare på avvik', 'Brukernivåer'] },
        { nr: 7, tekst: 'Hvordan kommuniserer PLS-en med omformeren, I/O og lagersystemet? Foreslå tiltak for et sikkert nett.', maal: ['KM5088'], sjekk: ['Profinet til omformer og I/O, OPC UA mot lagersystemet', 'Soner og brannmur (IEC 62443)', 'Bytt standardpassord, slå av ubrukte tjenester, sikkerhetskopi'] },
        { nr: 8, tekst: 'Hvordan påvirker styringen energibruken, og hvordan håndterer dere avfallet etter montasjen?', maal: ['KM5085', 'KM5083', 'KM5084'], sjekk: ['Stopp båndet når det er tomt, riktig trykk på trykklufta, tette lekkasjer', 'Kildesortering: EE-avfall, metall, papp og plast', 'Bærekraft: mindre svinn og feilsortering'] }
      ]
    },
    {
      id: 'e3-robot', eksamen: 'AUT3103', tittel: 'Ny robotcelle i produksjonen',
      forberedelse: [
        'En produksjonsbedrift skal bygge en robotcelle som tar deler fra en CNC-maskin, kontrollveier dem og legger dem på pall. Cellen har en industrirobot, et transportbånd og en veiecelle.',
        'Cellen skal sikres med gjerde, en forriglet dør og en lysgardin ved palleplassen. Nødstoppene går til et sikkerhetsrelé.',
        'Det skal være kamerakontroll av delene, og vibrasjonsovervåking på motoren til båndet. Cellen styres av en PLS med HMI og er koblet til bedriftens nettverk.',
        'Tavla bygges hos dere. Dere må også lage festebrakett for kameraet og montere pneumatisk griper.'
      ],
      oppgaver: [
        { nr: 1, tekst: 'Gjør en risikovurdering av cellen og bestem påkrevd PL for døra og lysgardinen med risikografen.', maal: ['KM12923', 'KM12930', 'KM12921'], sjekk: ['ISO 12100: grenser, farer, risiko og tiltak i tre trinn', 'Risikograf: for eksempel S2, F2, P2 gir PLr e, eller S2, F1, P2 gir PLr d (begrunnet)', 'Maskinforskriften, CE-merking og samsvarserklæring'] },
        { nr: 2, tekst: 'Tegn og forklar nødstoppkretsen med sikkerhetsrelé, og beregn sikkerhetsavstanden til lysgardinen (d = 30 mm, T = 0,12 s).', maal: ['KM12930'], sjekk: ['Tokanals, overvåket reset, tilbakemelding fra kontaktorene (EDM)', 'S = 2000 · 0,12 + 8 · (30 − 14) = 240 + 128 = 368 mm', 'Funksjonstest og dokumentasjon'] },
        { nr: 3, tekst: 'Beskriv hvordan dere simulerer, programmerer og optimaliserer robotprogrammet.', maal: ['KM12926'], sjekk: ['Simulering i programvare før idriftsetting', 'TCP og brukerkoordinater, MoveJ og MoveL', 'Optimalisering av syklustid og soner'] },
        { nr: 4, tekst: 'Gjør rede for måleprinsippene for veiing, kamerakontroll og vibrasjon, og beskriv idriftsetting av veiecella.', maal: ['KM12928'], sjekk: ['Lastcelle med strekklapper i Wheatstone-bro (mV/V)', 'Maskinsyn: belysning, kalibrering og toleranser', 'Akselerometer, mm/s RMS', 'Veiecelle: nullstilling og kalibrering med kjente lodd'] },
        { nr: 5, tekst: 'Velg kabel og vern for båndmotoren (2,2 kW, 400 V, servo- eller frekvensdrift), og beskriv bygging av tavla.', maal: ['KM12954', 'KM12957', 'KM12956'], sjekk: ['Strømberegning og IB ≤ In ≤ Iz', 'NEK EN 61439, adskilte 400 V og 24 V, merking og moment', 'Skjermet motorkabel og EMC-tiltak'] },
        { nr: 6, tekst: 'Lag en tegning av festebraketten til kameraet, og beskriv tilvirkingen og monteringen av griperen.', maal: ['KM12948', 'KM12942', 'KM12943', 'KM12946'], sjekk: ['2D/3D-tegning med mål og toleranser', 'Kapping, boring, gjenging og låsing av skrueforbindelser', 'Griperen: kraft F = p · A, ventilvalg og sikker funksjon ved trykkfall'] },
        { nr: 7, tekst: 'Hvordan kobles cellen til bedriftens nettverk på en sikker måte? Beskriv HMI-et.', maal: ['KM12936', 'KM12925', 'KM12924'], sjekk: ['Egen sone med brannmur, OPC UA oppover', 'HMI med alarmer, trender og brukernivåer', 'Kabling og terminering, kvalitetsmåling'] },
        { nr: 8, tekst: 'Beskriv dokumentasjonen og egenvurderingen etter jobben, og foreslå én forbedring av prosessen.', maal: ['KM12932', 'KM12939', 'KM12931'], sjekk: ['Digital dokumentasjon: «som bygget», protokoller, sikkerhetskopi', 'Konkret egenvurdering med begrunnelse', 'Forbedringsforslag som er målbart'] }
      ]
    },
    {
      id: 'e3-prosess', eksamen: 'AUT3103', tittel: 'Varmevekslerskid i et prosessanlegg',
      forberedelse: [
        'Et næringsmiddelanlegg skal ha en ny skid som varmer opp en væske med damp i en platevarmeveksler. Temperaturen ut skal holdes på 72 °C med TIC-101, som styrer dampventilen TV-101.',
        'Det er strømningsmåling FT-102 på produktet, trykkmåling PT-103 på damp, og pH-måling og konduktivitetsmåling i returen fra vasken (CIP).',
        'Skiden har en pumpe med frekvensomformer. Rundt dampinntaket er det et område som er klassifisert som sone 2 på grunn av rengjøringsmiddel.',
        'Dere skal tegne P&ID, montere og sette i drift sløyfene, og lage en vedlikeholdsplan for reguleringsventilen.'
      ],
      oppgaver: [
        { nr: 1, tekst: 'Tegn en P&ID for skiden med alle instrumentene og taggene.', maal: ['KM12938'], sjekk: ['Riktige symboler (ISA-5.1) og tagger: TT/TIC/TV-101, FT-102, PT-103, AT (pH og konduktivitet)', 'Signallinjer (elektrisk stiplet, pneumatisk med skråstreker)', 'Pumpe, varmeveksler og ventiler'] },
        { nr: 2, tekst: 'Velg sikker stilling for TV-101 og virkning for TIC-101. Begrunn valgene.', maal: ['KM12937', 'KM12927'], sjekk: ['Damp skal stenge ved luftbortfall: FC', 'Mer damp gir høyere temperatur: omvendt virkning', 'Kobling til prosessens sikre tilstand'] },
        { nr: 3, tekst: 'Beskriv idriftsetting og tuning av temperatursløyfa.', maal: ['KM12937'], sjekk: ['Kontroller sløyfa (signal, kalibrering, ventilslag) i manuell', 'Sprangtest: dødtid og tidskonstant', 'PI-innstilling, settpunktsprang og forstyrrelse, dokumenter trend'] },
        { nr: 4, tekst: 'Gjør rede for måleprinsippene for pH og konduktivitet, og hvordan de kalibreres.', maal: ['KM12928'], sjekk: ['pH: glasselektrode, ca. 59 mV per pH ved 25 °C, topunkts kalibrering med buffer', 'Konduktivitet: µS/cm, temperaturkompensert, kalibrering med standardløsning', 'Rengjøring og vedlikehold av elektroder'] },
        { nr: 5, tekst: 'Lag en plan for vedlikehold av reguleringsventilen TV-101.', maal: ['KM12945', 'KM12944'], sjekk: ['Intervall og punkter: pakkboks, seter, aktuator, posisjoner', 'Isolering, avlasting og avlåsing før arbeid', 'Kalibrering, slagtest og ventilsignatur, dokumentasjon'] },
        { nr: 6, tekst: 'Hvilke krav gjelder for utstyr og arbeid i sone 2 ved dampinntaket?', maal: ['KM12960'], sjekk: ['Utstyr i minst kategori 3, riktig temperaturklasse og gassgruppe', 'Arbeidstillatelse, gassmåling og Ex-kompetanse (NEK 420)', 'Riktig verktøy og instrumenter'] },
        { nr: 7, tekst: 'Frekvensomformeren til pumpa forstyrrer flere analoge målinger. Hvordan finner og retter du feilen?', maal: ['KM12958', 'KM12959', 'KM12935'], sjekk: ['Systematisk feilsøking og måling, sammenlign med forventede verdier', 'Skjermet motorkabel 360° jordet, avstand mellom kabler, filter', 'Skjerm på analoge kabler, potensialutjevning'] },
        { nr: 8, tekst: 'Drøft miljø og bærekraft ved skiden, og hvordan avfallet håndteres.', maal: ['KM12922', 'KM12931', 'KM12934'], sjekk: ['Energi: varmegjenvinning, riktig settpunkt og god regulering', 'Avfall: farlig avfall (kjemikalier), EE-avfall og sletting av data', 'Sirkulær økonomi og produktkvalitet'] }
      ]
    }
  ];

  /* =====================================================================
     Fagprøvecaser – fire faser som på den ekte fagprøven:
     planlegging, gjennomføring, dokumentasjon og egenvurdering.
     ===================================================================== */
  const ISO = ['Isolasjonsresistans', 'Kontinuitet PE'];
  A.fagproveCaser = [
    {
      id: 'fp-pall', tittel: 'Palleteringscelle med cobot', bygg: 'robot', pls: 'transportband', dager: 10,
      maal: ['KM12923', 'KM12930', 'KM12926', 'KM12929', 'KM12932', 'KM12939', 'KM12957', 'KM12953'],
      oppdrag: 'Cobot skal levere en palleteringscelle til en kunde. Pakker kommer på et transportbånd, telles, og en cobot legger dem på pall. Palleplassen sikres med lysgardin, og det er nødstopp ved båndet og ved pallen. Du skal planlegge, bygge styretavla, programmere telling og stopp av båndet, sette i drift sikkerhetsfunksjonene og dokumentere anlegget.',
      faser: [
        { id: 'plan', navn: 'Planlegging', om: 'Planlegg arbeidet og begrunn valgene dine. Prøvenemnda ser etter at planen er realistisk, at risikoen er vurdert, og at du vet hva du trenger.', steg: [
          flere('SJA: hvilke farer må med i planen?', ['Klemfare mellom robot og pall', 'Elektrisk fare ved arbeid i tavla', 'Uventet start av båndet under arbeid', 'Fall fra stige ved montering av lysgardin', 'At kunden synes fargen på gjerdet er stygg'], [0, 1, 2, 3], 'Alle reelle farer for personer skal vurderes og ha tiltak.'),
          par('Lag I/O-lista: velg signaltype.', [['Pakkegiver ved kassa (B1)', 'DI'], ['Lysgardin OSSD via sikkerhetsrelé, status', 'DI'], ['Kontaktor for båndmotor (K1)', 'DO'], ['Klar-signal til roboten', 'DO'], ['Turtallsreferanse til båndomformer', 'AO']], 'Sikkerhetsfunksjonen går gjennom sikkerhetsreleet. PLS-en leser bare statusen.'),
          flere('Materialliste: hva trenger du til tavla?', ['Hovedbryter og vern', '24 V DC-forsyning', 'Sikkerhetsrelé med overvåket reset', 'Rekkeklemmer, endehylser og merking', 'En ekstra robot'], [0, 1, 2, 3], 'Materiallista skal dekke det arbeidsbeskrivelsen krever, med reserve der det er fornuftig.'),
          rekke('Tidsplan for de ti dagene: sett hovedaktivitetene i rekkefølge.', ['Planlegging, SJA og materialbestilling', 'Bygging av tavla', 'Montering og kabling i felten', 'Programmering av PLS og robot', 'Idriftsetting og test av sikkerhetsfunksjoner', 'Dokumentasjon og egenvurdering'], 'Planen skal ha luft til uforutsette ting, og dokumentasjonen skrives fortløpende.'),
          { type: 'tekst', q: 'Skriv en kort arbeidsbeskrivelse: hva skal gjøres, i hvilken rekkefølge, og hvorfor velger du disse løsningene?', min: 200, hjelp: ['Hva er målet med anlegget?', 'Hvilke deler består jobben av?', 'Hvilke valg tar du (komponenter, metode), og hvorfor?', 'Hvilke regler og normer gjelder (FSE, NEK 400, NEK EN 60204-1, maskinforskriften)?'] }
        ] },
        { id: 'gjen', navn: 'Gjennomføring', om: 'Gjør jobben. Prøvenemnda ser på fagmessig utførelse, sikkerhet og at du løser problemer som dukker opp.', steg: [
          { type: 'pls', anlegg: 'transportband', q: 'Programmer tellingen og stopp av båndet: løs «Transportbånd med teller» i PLS-delen.' },
          tall(() => { const T = r.step(0.08, 0.16, 0.01), d = 30, S = 2000 * T + 8 * (d - 14); return { q: `Lysgardinen har oppløsning <b>30 mm</b>. Total stopptid er målt til <b>${f(T)} s</b>. Hvor langt fra fareområdet må den stå?`, svar: S, enhet: 'mm', tol: 0.01, steg: ['S = 2000 · T + 8 · (d − 14)', `S = 2000 · ${f(T)} + 128 = <b>${f(S, 4)} mm</b>`] }; }),
          mc('Under testen starter båndet igjen med én gang du trekker ut nødstoppen. Hva gjør du?', ['Stopper testen, retter koblingen eller programmet så det kreves reset og ny start, og tester på nytt', 'Godkjenner det, siden båndet stoppet', 'Skriver det i egenvurderingen og går videre', 'Tar ut nødstoppen'], 'En maskin skal ikke starte av seg selv etter nødstopp. Feil som oppdages, rettes og testes på nytt før anlegget overleveres.'),
          mc('Roboten legger pakkene 15 mm skjevt på pallen etter at griperen ble justert. Hva er mest sannsynlig årsaken?', ['TCP stemmer ikke lenger med griperen og må læres inn på nytt', 'Lysgardinen er feil plassert', 'Båndet går for fort', 'PLS-en teller feil'], 'Endret griper betyr endret TCP.')
        ] },
        { id: 'dok', navn: 'Dokumentasjon', om: 'Dokumenter det du har gjort, slik at andre kan drifte og feilsøke anlegget.', steg: [
          { type: 'protokoll', q: 'Sluttkontroll av tavla og cella: vurder hver måling og test mot kravet.', rader: [
            { test: ISO[0] + ' motorkurs, L–PE (500 V DC)', verdi: '>500 MΩ', krav: '≥ 1 MΩ', ok: true },
            { test: ISO[1] + ' motorkurs', verdi: '0,18 Ω', krav: 'Lav og kontinuerlig', ok: true },
            { test: ISO[0] + ' kurs til lysgardin, L–PE', verdi: '0,6 MΩ', krav: '≥ 1 MΩ', ok: false },
            { test: 'Nødstopp ved båndet: stopper og krever reset', verdi: 'Stopper, krever reset', krav: 'Stopp kat. 0/1, manuell reset', ok: true },
            { test: 'Lysgardin: robot stopper ved brudd', verdi: 'Stopper etter 0,14 s', krav: 'Innenfor beregnet T', ok: true }
          ], forkl: 'Isolasjonsresistansen på 0,6 MΩ er under kravet på 1 MΩ. Feilen må finnes og rettes, og målingen gjøres på nytt før anlegget overleveres.' },
          flere('Hvilke dokumenter leverer du til kunden og prøvenemnda?', ['Kretsskjema og rekkeklemmeplan («som bygget»)', 'I/O-liste', 'Testprotokoll for sluttkontroll og sikkerhetsfunksjoner', 'Sikkerhetskopi av PLS- og robotprogram', 'Risikovurdering og samsvarserklæring for tavla', 'Bilder av lunsjen'], [0, 1, 2, 3, 4], 'Dokumentasjonen skal vise at anlegget er trygt og fungerer, og gjøre det mulig å drifte det.')
        ] },
        { id: 'egen', navn: 'Egenvurdering', om: 'Vurder ditt eget arbeid ærlig og konkret. Prøvenemnda ser etter at du forstår hva som gikk bra og mindre bra, og hvorfor.', steg: [
          { type: 'tekst', q: 'Skriv egenvurderingen din.', min: 300, hjelp: ['Holdt du planen? Hva måtte endres, og hvorfor?', 'Hva er du mest fornøyd med i utførelsen (kvalitet og estetikk)?', 'Hva gikk ikke som planlagt, og hvordan løste du det?', 'Hva ville du gjort annerledes neste gang?', 'Hvordan vurderer du sikkerheten i anlegget du leverer?'] }
        ] }
      ],
      muntlig: [
        ['Hvorfor valgte du sikkerhetsrelé med overvåket reset?', 'Fordi maskinen ikke skal starte av seg selv etter nødstopp eller brudd i lysgardinen. Reset krever en bevisst handling, og releet sjekker at kontaktorene har falt ut (EDM).'],
        ['Hvordan kom du fram til sikkerhetsavstanden?', 'ISO 13855: S = K · T + C. Jeg målte total stopptid og brukte K = 2000 mm/s og C = 8 · (d − 14).'],
        ['Hva ville skjedd ved en sveiset kontakt i én kanal?', 'Den andre kanalen stopper fortsatt maskinen, og releet oppdager feilen og tillater ikke ny reset (kategori 3/4).'],
        ['Hvordan har du sikret at PLS-programmet kan vedlikeholdes av andre?', 'Med I/O-liste, kommentarer på nettverkene, symbolske navn og en datert sikkerhetskopi.']
      ]
    },
    {
      id: 'fp-tank', tittel: 'Blandetank med nivå- og temperaturregulering', bygg: 'varme', pls: 'blandetank', dager: 10,
      maal: ['KM12937', 'KM12927', 'KM12938', 'KM12929', 'KM12928', 'KM12932', 'KM12939', 'KM12953'],
      oppdrag: 'En blandetank skal fylles med to væsker, varmes opp til 60 °C med en dampkappe og tømmes. Du skal tegne P&ID, programmere sekvensen, sette i drift og tune temperatursløyfa, og dokumentere anlegget.',
      faser: [
        { id: 'plan', navn: 'Planlegging', om: 'Planlegg arbeidet og begrunn valgene dine.', steg: [
          par('Hva betyr taggene i P&ID-en?', [['TIC-201', 'Temperaturregulator med visning'], ['TV-201', 'Temperaturreguleringsventil (damp)'], ['LSH-202', 'Nivåbryter høy'], ['LT-203', 'Nivåtransmitter']], 'ISA-5.1: første bokstav er det som måles, og resten er funksjonen.'),
          flere('SJA: hvilke farer må med?', ['Brannskade fra damp og varme rør', 'Kjemikaliesprut ved prøvetaking', 'Uventet start av omrører', 'Trykk i dampledningen ved arbeid på ventilen', 'Lav belysning i kantina'], [0, 1, 2, 3], 'Damp, kjemikalier og bevegelige deler er de viktigste farene.'),
          mc('Hvilken sikker stilling skal dampventilen TV-201 ha?', ['FC: dampen stopper ved luftbortfall', 'FO: dampen åpner ved luftbortfall', 'Den skal bli stående', 'Det spiller ingen rolle'], 'Energitilførsel skal stoppe når styringen svikter.'),
          { type: 'tekst', q: 'Skriv en kort arbeidsbeskrivelse med begrunnelse for valgene.', min: 200, hjelp: ['Hvilke steg har sekvensen?', 'Hvordan skal temperatursløyfa settes i drift og tunes?', 'Hvilke måleprinsipper velger du for nivå og temperatur, og hvorfor?'] }
        ] },
        { id: 'gjen', navn: 'Gjennomføring', om: 'Gjør jobben: programmer, sett i drift og tune.', steg: [
          { type: 'pls', anlegg: 'blandetank', q: 'Programmer sekvensen: løs «Blandetank» i PLS-delen.' },
          { type: 'sloyfe', q: 'Sett i drift og tune temperatursløyfa. Kravet er under 5 % oversving og innsvingt innen 120 s.', model: 'temp', sp: 65, til: 80, stegVed: 60, luftVed: 480, dur: 600,
            omrValg: [[0, 150, '0–150 °C'], [0, 100, '0–100 °C'], [-50, 50, '−50–50 °C']], omrFasit: 0, virkning: true, fail: 'FC', tune: { kp: 0.5, ti: 80 }, losning: { kp: 2, ti: 40 },
            krit: { overshoot: 5, settle: 120, sse: 1 },
            forkl: 'Omvendt virkning og FC. For eksempel Kp = 2 og Ti = 40 s.' },
          tall(() => { const R = r.step(107.7, 123.1, 0.1), T = (R / 100 - 1) / 0.00385; return { q: `Du kontrollerer TT-201 med en referansemåling: PT100-en har <b>${f(R, 4)} Ω</b>. Hvilken temperatur er det? (α = 0,00385)`, svar: T, enhet: '°C', tol: 0.01, steg: ['T = (R/100 − 1) / 0,00385', `T = (${f(R, 4)}/100 − 1) / 0,00385 = <b>${f(T, 3)} °C</b>`] }; })
        ] },
        { id: 'dok', navn: 'Dokumentasjon', om: 'Dokumenter idriftsettingen.', steg: [
          { type: 'protokoll', q: 'Sløyfesjekk (loop check) av TIC-201: vurder hver test.', rader: [
            { test: 'TT-201 ved 0 % (simulert 0 °C)', verdi: '4,01 mA', krav: '4,00 mA ± 0,05', ok: true },
            { test: 'TT-201 ved 50 % (75 °C)', verdi: '12,30 mA', krav: '12,00 mA ± 0,05', ok: false },
            { test: 'TV-201 slag 0–100 %', verdi: 'Glatt, 0–100 %', krav: 'Glatt fullt slag', ok: true },
            { test: 'Lufttest TV-201', verdi: 'Lukker', krav: 'FC: lukker', ok: true }
          ], forkl: '12,30 mA ved 50 % er utenfor toleransen. Transmitteren må kalibreres (eller måleområdet kontrolleres) før sløyfa godkjennes.' },
          flere('Hva dokumenterer du etter idriftsettingen?', ['Sløyfesjekk med måleverdier', 'Trend fra tuningen med endelige PID-parametre', 'Oppdatert P&ID og I/O-liste', 'Sikkerhetskopi av PLS-programmet', 'Antall kaffekopper'], [0, 1, 2, 3], 'Med parametrene og trenden kan andre se hvordan sløyfa ble satt i drift.')
        ] },
        { id: 'egen', navn: 'Egenvurdering', om: 'Vurder ditt eget arbeid ærlig og konkret.', steg: [
          { type: 'tekst', q: 'Skriv egenvurderingen din.', min: 300, hjelp: ['Holdt du tidsplanen?', 'Hvordan gikk tuningen, og hva lærte du av trenden?', 'Hvilke feil fant du i sløyfesjekken, og hvordan rettet du dem?', 'Hva ville du gjort annerledes?'] }
        ] }
      ],
      muntlig: [
        ['Hvorfor har temperaturregulatoren omvendt virkning?', 'Mer damp gir høyere temperatur. Når temperaturen er under settpunktet, må pådraget øke. Det er omvendt virkning.'],
        ['Hvordan tunet du sløyfa?', 'Jeg startet med lav Kp og lang Ti, gjorde settpunktsprang, økte Kp til responsen ble rask, og kortet ned Ti til avviket forsvant uten oversving.'],
        ['Hva gjør du hvis transmitteren viser feil ved 50 %?', 'Kontrollerer måleområdet og kalibrerer transmitteren mot en referanse, og gjør sløyfesjekken på nytt.']
      ]
    },
    {
      id: 'fp-pumpe', tittel: 'Pumpe med frekvensomformer og motorstart', bygg: 'pumpe', pls: 'motorstart', dager: 10,
      maal: ['KM12956', 'KM12954', 'KM12957', 'KM12949', 'KM12959', 'KM12958', 'KM12929', 'KM12932', 'KM12939', 'KM12953'],
      oppdrag: 'En pumpe skal få ny motor med frekvensomformer, ny tavle og PLS-styring med start, stopp og turtallsregulering. Du skal dimensjonere kabel og vern, bygge tavla, parametrere omformeren, programmere styringen og gjøre sluttkontroll.',
      faser: [
        { id: 'plan', navn: 'Planlegging', om: 'Planlegg og dimensjoner.', steg: [
          tall(() => { const P = r.pick([5.5, 7.5, 11]), I = P * 1000 / (Math.sqrt(3) * 400 * 0.85 * 0.9); return { q: `Motoren er <b>${f(P)} kW</b>, 400 V, cos φ 0,85 og η 0,9. Hva er merkestrømmen?`, svar: I, enhet: 'A', tol: 0.02, steg: ['I = P / (η · √3 · U · cos φ)', `I = ${f(P * 1000)} / (0,9 · 1,732 · 400 · 0,85) = <b>${f(I, 3)} A</b>`] }; }),
          flere('Hva må kabeldimensjoneringen dokumentere?', ['Overbelastning: IB ≤ In ≤ Iz', 'Kortslutning: vernet kobler ut raskt nok', 'Spenningsfall', 'Korreksjonsfaktorer for forlegning og temperatur', 'Kabelens vekt'], [0, 1, 2, 3], 'Beskyttelse mot overbelastning, elektrisk sjokk og kortslutning skal dokumenteres med beregning.'),
          { type: 'tekst', q: 'Skriv arbeidsbeskrivelse og begrunn valget av startmetode og kabel.', min: 200, hjelp: ['Hvorfor frekvensomformer?', 'Hvilken kabel (skjermet?) og hvorfor?', 'Hvilke normer gjelder?'] }
        ] },
        { id: 'gjen', navn: 'Gjennomføring', om: 'Bygg, parametrer og programmer.', steg: [
          { type: 'pls', anlegg: 'motorstart', q: 'Programmer start og stopp med motorvern: løs «Motorstart med selvhold».' },
          { type: 'sloyfe', q: 'Sett i drift turtallsreguleringen. Kravet er under 10 % oversving og innsvingt innen 8 s.', model: 'turtall', sp: 735, til: 1200, stegVed: 2, dur: 20,
            omrValg: [[0, 1500, '0–1500 o/min'], [0, 3000, '0–3000 o/min'], [0, 150, '0–150 o/min']], omrFasit: 0, virkning: true, tune: { kp: 0.2, ti: 3 }, losning: { kp: 0.5, ti: 1.2 },
            krit: { overshoot: 10, settle: 8, sse: 1 },
            forkl: 'Omvendt virkning. For eksempel Kp = 0,5 og Ti = 1,2 s.' },
          mc('Etter oppstart hopper nivåmålingen i en tank i nærheten når pumpa går. Hva sjekker du først?', ['Skjerming og jording av motorkabelen (360° i begge ender) og avstanden mellom motorkabel og signalkabel', 'Om pumpa er for stor', 'Om PLS-en har riktig klokke', 'Fargen på kablene'], 'Frekvensomformere er en vanlig støykilde. Kabelføring og skjerming er de første tingene å sjekke.')
        ] },
        { id: 'dok', navn: 'Dokumentasjon', om: 'Gjør sluttkontroll og dokumenter.', steg: [
          { type: 'protokoll', q: 'Sluttkontroll: vurder hver måling.', rader: [
            { test: 'Isolasjonsresistans motorkabel L–PE (500 V DC, omformer frakoblet)', verdi: '>200 MΩ', krav: '≥ 1 MΩ', ok: true },
            { test: 'Kontinuitet PE til motor', verdi: '0,25 Ω', krav: 'Lav og kontinuerlig', ok: true },
            { test: 'Rotasjonsretning', verdi: 'Feil vei', krav: 'Som pilen på pumpa', ok: false },
            { test: 'Start/stopp og motorvern fra PLS', verdi: 'OK, starter ikke etter reset av vern', krav: 'Selvhold, ingen autostart', ok: true }
          ], forkl: 'Feil rotasjonsretning må rettes (bytt to faser på motoren eller endre parameteren i omformeren) og testes på nytt.' },
          rekke('Sett sluttkontrollen i rekkefølge.', ['Visuell kontroll', 'Kontinuitet i beskyttelseslederen', 'Isolasjonsresistans', 'Spenningssetting og kontroll av rotasjonsretning', 'Funksjonstest fra PLS', 'Protokoll og «som bygget»-dokumentasjon'], 'Målinger uten spenning kommer først, så spenningssetting og funksjonstest.')
        ] },
        { id: 'egen', navn: 'Egenvurdering', om: 'Vurder ditt eget arbeid.', steg: [
          { type: 'tekst', q: 'Skriv egenvurderingen din.', min: 300, hjelp: ['Hvordan gikk dimensjoneringen og byggingen?', 'Hvilke feil fant du i sluttkontrollen?', 'Hvordan vurderer du kvaliteten og estetikken i tavla?', 'Hva ville du gjort annerledes?'] }
        ] }
      ],
      muntlig: [
        ['Hvorfor skal isolasjonsmålingen gjøres med omformeren frakoblet?', 'Fordi testspenningen kan skade elektronikken i omformeren, og omformeren kan gi feil måleresultat.'],
        ['Hvordan dokumenterte du kabelvalget?', 'Med beregning av IB, valg av In og korrigert Iz, kontroll av kortslutningsvern og spenningsfall.'],
        ['Hvordan rettet du feil rotasjonsretning?', 'Byttet to faser på motoren (eller endret parameter i omformeren) og testet på nytt.']
      ]
    }
  ];
})(window.EV);
