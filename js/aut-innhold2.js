/* Automasjon – innhold del 2: områdene 6–9 (styreskapet, PLS-rommet, pneumatikk og mekanikk,
   transportbånd og sensorer). Se aut-innhold1.js for stegtypene. */
(function (EV) {
  'use strict';
  const A = EV.AUT, L = A.lag, { r, f, mc, mcGen, flere, tall, rekke, par } = L;

  /* =====================================================================
     6 Styreskapet
     ===================================================================== */
  L.omr({
    id: 'tavle', nr: 6, navn: 'Styreskapet', tagg: 'TN · Iz · NEK 400', bygg: 'tavle',
    kort: 'Spenningssystemer og jording, kabel og vern, bygging av tavla, UPS og sluttkontroll.',
    oppdrag: [
      {
        id: 'tavle-nett', tittel: 'Spenningssystemer og jording', maal: ['KM5081', 'KM12949', 'KM12957'],
        ordre: 'Den nye styretavla skal kobles til fabrikkens 400 V-fordeling. Finn ut hvilket nettsystem det er, og hva det betyr for jording og vern.',
        fag: [
          'TN-S: egen N- og PE-leder hele veien fra transformatoren. Vanlig i nye industrianlegg på 400/230 V.',
          'TN-C-S: PEN-lederen deles i N og PE ved inntaket. Etter delingspunktet må de aldri kobles sammen igjen.',
          'TT: anlegget har egen jordelektrode og trenger jordfeilbryter, fordi jordfeilstrømmen blir for liten for vanlige vern.',
          'IT: ingen direkte jordforbindelse i nettet. Første jordfeil gir ikke utkobling, men skal varsles av en isolasjonsovervåker.',
          'Potensialutjevning: ledende deler som rør, stativer og kabelbroer kobles til samme jordpotensial.'
        ],
        steg: [
          par('Koble nettsystemet med riktig beskrivelse.', [['TN-S', 'Egen N og PE hele veien fra transformatoren'], ['TN-C-S', 'PEN deles i N og PE ved inntaket'], ['TT', 'Egen jordelektrode, krever jordfeilbryter'], ['IT', 'Første jordfeil gir ikke utkobling, bare varsel']], 'Norge har mye IT 230 V i eldre bygg, men nye anlegg og industri bruker for det meste TN 400/230 V.'),
          mc('Hva skjer ved første jordfeil i et IT-nett?', ['Ingenting kobles ut. Isolasjonsovervåkeren varsler, og feilen må rettes raskt', 'Vernet kobler ut med en gang', 'Jordfeilbryteren løser ut', 'Transformatoren kobles ut'], 'Andre jordfeil på en annen fase blir en kortslutning. Derfor skal første feil rettes så raskt som mulig.'),
          mc('Hva er hensikten med potensialutjevning?', ['At ledende deler har samme potensial, så det ikke oppstår farlig berøringsspenning mellom dem', 'Å spare kobber', 'Å gjøre anlegget raskere', 'Å redusere effekttapet'], 'Står du med én hånd på et rør og én på en maskin, skal det ikke være spenning mellom dem, heller ikke ved en feil.'),
          mc('I en TN-C-S-installasjon er PEN delt i N og PE i hovedtavla. Kan du koble N og PE sammen i styretavla?', ['Nei, etter delingspunktet skal N og PE alltid være adskilt', 'Ja, det gir bedre jording', 'Ja, hvis kabelen er kort', 'Bare hvis det er IT-nett'], 'Kobles de sammen igjen, går en del av driftsstrømmen i PE, i skjermer og i bygningsdeler. Det gir støy og fare.')
        ]
      },
      {
        id: 'tavle-kabel', tittel: 'Kabel og vern', maal: ['KM5071', 'KM12954'],
        ordre: 'Motorkursen til P-501 skal dimensjoneres. Velg kabel og vern og dokumenter beregningen.',
        fag: [
          'Overbelastning (NEK 400): IB ≤ In ≤ Iz. Belastningsstrømmen må være mindre enn vernet, og vernet mindre enn kabelens strømføringsevne.',
          'Korrigert strømføringsevne: Iz = Iz0 · k1 · k2, med faktorer for temperatur (k1) og samlet forlegning (k2).',
          'Kortslutning: vernet må koble ut raskt nok også ved den minste kortslutningsstrømmen, helt ute i enden av kursen.',
          'Spenningsfall: en vanlig grense er 4 %. Enfase: ΔU = 2 · l · I · ρ / A.',
          'Utkoblingstid ved jordfeil i TN 230 V: 0,4 s for sluttkurser (inntil 32 A).'
        ],
        steg: [
          tall(() => { const Iz0 = r.pick([24, 32, 41, 57, 76]), k1 = r.pick([0.87, 0.91, 0.94, 1]), k2 = r.pick([0.7, 0.75, 0.8, 1]), Iz = Iz0 * k1 * k2; return { q: `En kabel har strømføringsevne <b>${Iz0} A</b> etter tabellen. Korreksjonsfaktoren for temperatur er <b>${f(k1)}</b>, og for samlet forlegning <b>${f(k2)}</b>. Hva er korrigert Iz?`, svar: Iz, enhet: 'A', tol: 0.01, steg: ['Iz = Iz0 · k1 · k2', `Iz = ${Iz0} · ${f(k1)} · ${f(k2)} = <b>${f(Iz, 3)} A</b>`] }; }),
          tall(() => { const L0 = r.step(15, 60, 5), A0 = r.pick([1.5, 2.5, 4]), I = r.pick([10, 13, 16]), dU = 2 * L0 * I * 0.0175 / A0, p = dU / 230 * 100; return { q: `En enfaset kurs på 230 V har <b>${L0} m</b> kobberkabel med tverrsnitt <b>${f(A0)} mm²</b> og belastes med <b>${I} A</b>. Hvor mange prosent er spenningsfallet? (ρ = 0,0175 Ω·mm²/m)`, svar: p, enhet: '%', tol: 0.02, steg: ['ΔU = 2 · l · I · ρ / A', `ΔU = 2 · ${L0} · ${I} · 0,0175 / ${f(A0)} = ${f(dU, 3)} V`, `ΔU % = ${f(dU, 3)} / 230 · 100 = <b>${f(p, 3)} %</b>`, p > 4 ? 'Over 4 %: velg større tverrsnitt.' : 'Innenfor 4 %.'] }; }),
          mcGen(() => { const IB = r.pick([9, 12, 14, 18, 22]), opts = [[10, 13.5], [13, 16], [16, 19.5], [20, 24], [25, 30], [32, 36]]; const ok = opts.filter(([In, Iz]) => IB <= In && In <= Iz); if (!ok.length) return { q: 'IB = 9 A. Hvilket vern og hvilken kabel oppfyller IB ≤ In ≤ Iz?', opts: ['In = 10 A, Iz = 16 A', 'In = 16 A, Iz = 13 A', 'In = 6 A, Iz = 16 A', 'In = 20 A, Iz = 17 A'], fasit: 0, forkl: '9 ≤ 10 ≤ 16.' }; const right = ok[0]; const std = [6, 10, 13, 16, 20, 25, 32, 40, 50]; const below = std.filter(x => x < IB).pop() || 6, above = std.find(x => x > right[1]) || 50; const wrong = [[below, right[1]], [right[0], right[0] - 3], [above, right[1]]]; const fmt = ([a, b]) => 'In = ' + a + ' A, Iz = ' + f(b) + ' A'; const all = [fmt(right)].concat(wrong.map(fmt)).filter((v, i, s) => s.indexOf(v) === i); return { q: `Belastningsstrømmen er IB = <b>${IB} A</b>. Hvilken kombinasjon av vern (In) og kabel (Iz) oppfyller kravet til overbelastningsvern?`, opts: all, fasit: 0, forkl: `Kravet er IB ≤ In ≤ Iz: ${IB} ≤ ${right[0]} ≤ ${f(right[1])}.` }; }),
          flere('Hva må stemme for at kursen er riktig dimensjonert?', ['IB ≤ In ≤ Iz', 'Vernet kobler ut raskt nok også ved den minste kortslutningsstrømmen', 'Spenningsfallet er innenfor kravet', 'Kabelen har samme farge som de andre kablene i broen'], [0, 1, 2], 'Overbelastning, kortslutning og spenningsfall skal dokumenteres med beregning.')
        ]
      },
      {
        id: 'tavle-bygg', tittel: 'Bygg tavla', maal: ['KM12957', 'KM12950', 'KM12955', 'KM5081'],
        ordre: 'Bygg styretavla til pakkelinja etter tegningene: hovedbryter, vern, 24 V DC-forsyning, PLS, rekkeklemmer og kontaktorer.',
        fag: [
          'Lavspenningstavler bygges etter NEK EN 61439. Tavlebyggeren dokumenterer med tegninger, rekkeklemmeplan og samsvarserklæring.',
          'Hold 400 V og 24 V signaler adskilt. Analoge signaler går i skjermet kabel i egen kanal.',
          'Flertrådet leder skal ha endehylse som presses med riktig verktøy. Kontroller hver pressing med en trekktest.',
          'Skruer i klemmer trekkes til med det momentet produsenten oppgir (momentskrutrekker).',
          'Gul/grønn leder skal bare brukes som beskyttelsesleder (PE), aldri som fase.'
        ],
        steg: [
          rekke('Sett byggingen i riktig rekkefølge.', ['Les tegningene og lag materialliste', 'Monter DIN-skinner og kabelkanaler', 'Monter komponentene (vern, strømforsyning, PLS, rekkeklemmer)', 'Trekk og koble ledningene med merking, endehylser og riktig moment', 'Visuell kontroll og kontinuitetsmåling før spenning', 'Spenningssett og funksjonstest'], 'Kontroller og mål før du setter på spenning. En feilkobling er mye billigere å finne med ohmmeteret enn med en kortslutning.'),
          flere('Hva er god praksis i tavla?', ['Endehylser på flertrådet leder', 'Ledermerking i begge ender', 'Analoge signaler i skjermet kabel, adskilt fra 400 V', 'Tiltrekking med produsentens moment', 'Gul/grønn leder brukt som fase når det er tomt for svart'], [0, 1, 2, 3], 'Gul/grønn er reservert for beskyttelsesleder. Alt annet på lista hører med i et ryddig og trygt arbeid.'),
          mc('Hvilken standard gjelder for bygging av lavspenningstavler?', ['NEK EN 61439', 'NEK EN 60204-1', 'NS-EN ISO 13849-1', 'NEK 420'], 'NEK EN 61439 gjelder tavler. NEK EN 60204-1 gjelder elektrisk utstyr på maskiner, ISO 13849 sikkerhetsfunksjoner og NEK 420 Ex.'),
          mc('Hvorfor skal en pressing på en endehylse trekktestes?', ['For å avsløre en dårlig pressing som kan gi varmgang eller brudd', 'Fordi standarden krever at alle ledere er like lange', 'For å måle isolasjonsresistansen', 'For å strekke lederen rett'], 'En løs forbindelse gir overgangsmotstand, varme og i verste fall brann. Riktig hylse, riktig verktøy og en trekktest er det som sikrer forbindelsen.')
        ]
      },
      {
        id: 'tavle-ups', tittel: 'UPS og sluttkontroll', maal: ['KM5078', 'KM5097', 'KM12953'],
        ordre: 'PLS-en og HMI-et skal gå på UPS i minst 15 minutter. Velg UPS, regn på batteritiden og gjør sluttkontrollen av tavla.',
        fag: [
          'Offline/standby-UPS kobler om ved nettfeil, med en kort omkoblingstid. Line-interactive regulerer spenningen litt.',
          'Online-UPS (dobbelkonvertering) mater lasten via vekselretteren hele tiden, uten omkobling. Det er det vanlige i industrien.',
          'Batteritid ≈ U · Ah · η / P. Batteriene eldes og mister kapasitet. Test dem jevnlig.',
          'Sluttkontroll (NEK 400-6): visuell kontroll, kontinuitet i beskyttelseslederen, isolasjonsresistans (500 V DC, minst 1 MΩ), test av jordfeilbryter, polaritet og fasefølge, og funksjonsprøving.'
        ],
        steg: [
          par('Koble UPS-typen med egenskapen.', [['Offline (standby)', 'Kobler om til batteri ved nettfeil, med kort avbrudd'], ['Line-interactive', 'Regulerer spenningen og kobler om ved større feil'], ['Online (dobbelkonvertering)', 'Alltid via vekselretteren, ingen omkobling']], 'PLS og instrumenter tåler ofte ikke engang et kort avbrudd. Derfor brukes online-UPS i prosessanlegg.'),
          tall(() => { const U = r.pick([24, 48]), Ah = r.pick([7, 12, 17, 26]), P = r.pick([60, 80, 120, 150, 200]), eta = 0.85, t = U * Ah * eta / P * 60; return { q: `UPS-en har batteri på <b>${U} V</b> og <b>${Ah} Ah</b>. Lasten er <b>${P} W</b>, og virkningsgraden er 0,85. Omtrent hvor mange minutter holder den?`, svar: t, enhet: 'min', tol: 0.02, steg: ['t = U · Ah · η / P (timer)', `t = ${U} · ${Ah} · 0,85 / ${P} = ${f(t / 60, 3)} h`, `= <b>${f(t, 3)} min</b>`] }; }),
          mc('Hvilken testspenning og hvilken grenseverdi gjelder for isolasjonsmåling av en 400 V-kurs (NEK 400-6)?', ['500 V DC og minst 1 MΩ', '250 V DC og minst 0,25 MΩ', '1000 V DC og minst 100 MΩ', '230 V AC og minst 1 kΩ'], 'For kurser opp til 500 V måles det med 500 V DC, og isolasjonsresistansen skal være minst 1 MΩ. Koble fra elektronikk som kan ta skade først.'),
          rekke('Sett sluttkontrollen i fornuftig rekkefølge.', ['Visuell kontroll (riktig utstyr, merking, tiltrekking)', 'Kontinuitet i beskyttelseslederen', 'Isolasjonsresistans', 'Spenningssett, og kontroller polaritet og fasefølge', 'Test jordfeilbryteren', 'Funksjonsprøving og dokumentasjon'], 'Målinger som gjøres uten spenning, kommer før spenningssetting. Funksjonsprøven kommer til slutt.')
        ]
      }
    ]
  });

  /* =====================================================================
     7 PLS-rommet
     ===================================================================== */
  L.omr({
    id: 'pls', nr: 7, navn: 'PLS-rommet', tagg: 'I/O · LAD · GRAFCET', bygg: 'pls',
    kort: 'I/O-liste, stigediagram og selvhold, sekvenser med GRAFCET og transportbånd med teller.',
    oppdrag: [
      {
        id: 'pls-io', tittel: 'I/O-liste og signaltyper', maal: ['KM5095', 'KM12929', 'KM5093'],
        ordre: 'Lag I/O-lista til pakkelinja, og bestem hvor mange inngangskort som trengs.',
        fag: [
          'DI: brytere, endebrytere og givere (PNP, 24 V). DO: kontaktorer, magnetventiler og lamper.',
          'AI: 4–20 mA, 0–10 V og PT100. AO: pådrag til ventiler og turtallsreferanse til frekvensomformere.',
          'I/O-lista har tagg, beskrivelse, signaltype, adresse, måleområde og kabel. Den er grunnlaget for programmet og for koblingen.',
          'Siemens-adresser: I0.0, Q0.0 og IW64. IEC 61131-3: %IX0.0 og %QX0.0.',
          'Planlegg med reserve. 10–20 % ledige I/O er vanlig.'
        ],
        steg: [
          par('Hvilken signaltype har utstyret?', [['Nivåtransmitter 4–20 mA', 'AI'], ['Magnetventil 24 V DC', 'DO'], ['Endebryter på sylinder', 'DI'], ['Turtallsreferanse til frekvensomformer', 'AO'], ['Tilbakemelding fra nødstoppreleet', 'DI'], ['Varsellampe', 'DO']], 'Inn i PLS-en: I. Ut fra PLS-en: Q. Av/på: digital. Verdi: analog.'),
          mc('En PNP-giver med tre ledere. Hvilke farger brukes vanligvis?', ['Brun +24 V, blå 0 V, svart signal', 'Rød +24 V, svart 0 V, hvit signal', 'Blå +24 V, brun 0 V, svart signal', 'Gul/grønn +24 V, blå 0 V, brun signal'], 'Fargene på givere følger IEC 60947-5-2: brun (BN) +, blå (BU) −, svart (BK) signal.'),
          tall(() => { const N = r.int(20, 90), k = r.pick([8, 16, 32]), n = Math.ceil(N * 1.2 / k); return { q: `Linja har <b>${N}</b> digitale innganger. Du vil ha 20 % reserve, og inngangskortene har <b>${k}</b> kanaler. Hvor mange kort trenger du?`, svar: n, enhet: 'kort', tol: 0, steg: [`Med reserve: ${N} · 1,2 = ${f(N * 1.2)} innganger`, `${f(N * 1.2)} / ${k} = ${f(N * 1.2 / k, 3)}, rundet opp: <b>${n}</b>`] }; }),
          flere('Hva bør stå i I/O-lista for hvert signal?', ['Tagg og beskrivelse', 'Signaltype og adresse', 'Måleområde og enhet for analoge signaler', 'Kabel- og rekkeklemmenummer', 'Prisen på giveren'], [0, 1, 2, 3], 'I/O-lista binder sammen P&ID, kretsskjema og program. Prisen hører hjemme i materiallista.')
        ]
      },
      {
        id: 'pls-ladder', tittel: 'Stigediagram og selvhold', maal: ['KM5095', 'KM12929'],
        ordre: 'Pumpa P-101 skal startes og stoppes fra PLS-en, med motorvern og signallamper. Programmer det i stigediagram og test i simulatoren.',
        fag: [
          'NO-kontakt (─| |─) leder når biten er 1. NC-kontakt (─|/|─) leder når biten er 0.',
          'Selvhold: Start i parallell med en kontakt fra utgangen, i serie med Stopp.',
          'Stoppknapper og motorvernets hjelpekontakt er NC i felten. Et kabelbrudd gir stopp (feilsikkert).',
          'Et NC-signal i felten er 1 i vanlig drift, så det brukes med NO-symbol i programmet.'
        ],
        steg: [
          mc('Stoppknappen S0 er NC i felten og koblet til I0.1. Hvilket symbol bruker du for den i selvholdet?', ['NO-kontakt (─| |─), fordi I0.1 er 1 når knappen ikke er trykket', 'NC-kontakt (─|/|─), fordi knappen er NC', 'En spole', 'Det spiller ingen rolle'], 'Knappen gir 1 i vanlig drift. Kontakten i programmet skal lede da, altså NO-symbol. Trykkes knappen, blir I0.1 = 0, og kretsen brytes.'),
          mc('Hvorfor er stoppknappen NC og ikke NO?', ['Et kabelbrudd gir stopp i stedet for en maskin som ikke kan stoppes', 'NC-knapper er billigere', 'PLS-en kan bare lese NC', 'For at lampen skal lyse'], 'Feilsikker konstruksjon: feil i kabel eller kontakt skal gi den sikre tilstanden.'),
          { type: 'pls', anlegg: 'motorstart', q: 'Løs anlegget «Motorstart med selvhold» i PLS-delen. Alle kravtestene må bestå. Kom tilbake hit og trykk «Sjekk».' }
        ]
      },
      {
        id: 'pls-sekvens', tittel: 'Sekvens og GRAFCET', maal: ['KM12929', 'KM5095', 'KM12932'],
        ordre: 'Blandetanken skal fylles, røres og tømmes i en fast rekkefølge. Lag sekvensen som GRAFCET og programmer den.',
        fag: [
          'GRAFCET (IEC 60848) består av steg (firkanter), overganger (streker med betingelse) og aksjoner (det som skjer i steget).',
          'Bare ett steg er aktivt om gangen i en enkel sekvens. Når overgangsbetingelsen blir sann, går sekvensen videre.',
          'Sekvensen kan programmeres med Sett/Tilbakestill: hvert steg er en bit som settes av forrige steg og betingelsen, og nullstiller forrige steg.',
          'Dokumenter sekvensen med GRAFCET, I/O-liste og kommentarer i programmet.'
        ],
        steg: [
          rekke('Sett stegene i blandesekvensen i riktig rekkefølge.', ['Hvile: vent på Start', 'Fyll væske A til nivågiveren for halv tank', 'Fyll væske B til nivågiveren for full tank', 'Rør i en fast tid', 'Tøm til tanken er tom', 'Tilbake til hvile'], 'Hver overgang har en betingelse: Start, nivå halv, nivå full, tiden er ute, nivå tomt.'),
          mc('Hva er en overgang i GRAFCET?', ['En betingelse som må være sann for å gå fra ett steg til det neste', 'Et steg der det ikke skjer noe', 'En utgang', 'En timer'], 'Overgangen står mellom to steg. Når forrige steg er aktivt og betingelsen er sann, aktiveres neste steg.'),
          { type: 'pls', anlegg: 'blandetank', q: 'Løs anlegget «Blandetank» i PLS-delen, gjerne med GRAFCET-editoren. Alle kravtestene må bestå. Trykk «Sjekk» når du er ferdig.' }
        ]
      },
      {
        id: 'pls-band', tittel: 'Transportbånd med teller', maal: ['KM5095', 'KM12929', 'KM5093'],
        ordre: 'Pakker skal telles inn i en kasse, og båndet skal stoppe når kassa er full. Programmer og dokumenter løsningen.',
        fag: [
          'En opptellende teller (CTU) teller én opp på hver stigende flanke på inngangen. Q blir 1 når verdien når PV (forhåndsverdien).',
          'Reset nullstiller telleren. Den brukes når en tom kasse er satt på plass.',
          'Flanker: P (positiv) gir én skanning med 1 når signalet går fra 0 til 1.',
          'Dokumentasjonen av programmet: I/O-liste, kommentarer på nettverkene og en kort funksjonsbeskrivelse.'
        ],
        steg: [
          tall(() => { const v = r.pick([0.2, 0.25, 0.4, 0.5, 0.6]), d = r.pick([0.2, 0.25, 0.3, 0.4, 0.5]), n = v / d * 60; return { q: `Båndet går med <b>${f(v)} m/s</b>, og pakkene ligger <b>${f(d)} m</b> fra hverandre. Hvor mange pakker kommer det i minuttet?`, svar: n, enhet: 'pakker/min', tol: 0.01, steg: ['Pakker per sekund = v / avstand', `${f(v)} / ${f(d)} = ${f(v / d, 3)} per s`, `· 60 = <b>${f(n, 3)} pakker/min</b>`] }; }),
          mc('Hvorfor teller CTU på flanken og ikke på nivået til giveren?', ['Ellers ville den telle opp i hver skanning så lenge pakka står foran giveren', 'Fordi giveren er analog', 'For å spare minne', 'Fordi CTU bare tåler korte signaler'], 'En skanning tar noen få millisekunder. Uten flanke ville én pakke gi hundrevis av tellinger.'),
          { type: 'pls', anlegg: 'transportband', q: 'Løs anlegget «Transportbånd med teller» i PLS-delen. Trykk «Sjekk» når alle kravene består.' },
          flere('Hva bør dokumentasjonen av PLS-programmet inneholde?', ['I/O-liste', 'Kommentarer på nettverkene', 'Kort funksjonsbeskrivelse', 'Sikkerhetskopi av programmet med dato og versjon', 'Passordet til administratorkontoen på en lapp i tavla'], [0, 1, 2, 3], 'Passord skal aldri ligge i tavla. Resten gjør at andre kan feilsøke og endre programmet.')
        ]
      }
    ]
  });

  /* =====================================================================
     8 Pneumatikk og mekanikk
     ===================================================================== */
  L.omr({
    id: 'pneu', nr: 8, navn: 'Pneumatikk og mekanikk', tagg: '5/2 · F = p·A · Nm', bygg: 'pneu',
    kort: 'Ventiler og symboler, kraft og trykk, mekanisk arbeid og en pneumatisk sekvens.',
    oppdrag: [
      {
        id: 'pneu-ventil', tittel: 'Ventiler og symboler', maal: ['KM12946', 'KM5095'],
        ordre: 'Les det pneumatiske skjemaet for pakkestasjonen, og finn ut hvilke ventiler som trengs.',
        fag: [
          'En ventil beskrives med porter/stillinger: 5/2 har fem porter og to stillinger, og styrer en dobbeltvirkende sylinder. 3/2 styrer en enkeltvirkende sylinder.',
          'Portnummer (ISO 5599): 1 = forsyning, 2 og 4 = arbeidsutganger, 3 og 5 = avlufting, 12 og 14 = styresignal.',
          'Monostabil ventil (med fjær) går tilbake når signalet forsvinner. Bistabil (impulsventil) blir stående i siste stilling.',
          'Luftbehandling (FRL): filter, regulator og eventuelt smører. Ren og tørr luft gir lang levetid.'
        ],
        steg: [
          par('Hva er portene på en 5/2-ventil (ISO 5599)?', [['1', 'Forsyning (trykkluft inn)'], ['2 og 4', 'Arbeidsutganger til sylinderen'], ['3 og 5', 'Avlufting'], ['12 og 14', 'Styresignal (pilot)']], 'Nummereringen er lik på alle produsenter. Da kan du lese skjemaet uansett merke.'),
          mc('Hvilken ventil styrer en enkeltvirkende sylinder med fjærretur?', ['3/2-ventil', '5/2-ventil', '5/3-ventil med lukket midtstilling', '2/2-ventil'], 'En enkeltvirkende sylinder har bare én luftport. Ventilen må kunne gi luft og avlufte, altså 3/2.'),
          mc('Det blir strømbrudd. Hva skjer med en dobbeltvirkende sylinder som styres av en bistabil 5/2-impulsventil?', ['Ventilen blir stående i siste stilling, og sylinderen holder posisjonen', 'Sylinderen går alltid inn', 'Sylinderen går alltid ut', 'Sylinderen blir trykkløs og faller'], 'En bistabil ventil har ingen fjær. Den bytter bare stilling når den får et nytt signal. Vurder i risikovurderingen om det er den sikre tilstanden.'),
          flere('Hva gjør luftbehandlingsenheten (FRL)?', ['Filtrerer bort partikler og vann', 'Holder et stabilt arbeidstrykk', 'Tilsetter olje hvis komponentene krever det', 'Øker kompressorens effekt'], [0, 1, 2], 'F = filter, R = regulator, L = lubricator (smører). Mange moderne komponenter skal ikke ha olje.')
        ]
      },
      {
        id: 'pneu-kraft', tittel: 'Kraft og trykk', maal: ['KM12946', 'KM12944'],
        ordre: 'Pakkestasjonen trenger en sylinder som kan presse med nok kraft. Regn ut kraften, og kontroller hydraulikken på pressa.',
        fag: [
          'F = p · A. Husk SI-enheter: 1 bar = 100 000 Pa = 0,1 N/mm².',
          'Ut-slag: A = π · D² / 4. Inn-slag: A = π · (D² − d²) / 4, fordi stempelstanga tar en del av arealet.',
          'Hydraulikk følger samme lov, men med mye høyere trykk (100–300 bar).',
          'Volumstrøm: Q = A · v. Sylinderhastigheten avhenger av hvor mye olje eller luft som kommer inn.',
          'Før arbeid på hydraulikk: avlast trykket (også akkumulatorer) og sikre lasten mekanisk.'
        ],
        steg: [
          tall(() => { const D = r.pick([32, 40, 50, 63, 80, 100]), p = r.pick([4, 5, 6, 7]), F = p * 0.1 * Math.PI * D * D / 4; return { q: `En sylinder har stempeldiameter <b>${D} mm</b> og får <b>${p} bar</b>. Hvor stor kraft gir den ut, uten friksjon?`, svar: F, enhet: 'N', tol: 0.01, steg: [`A = π · D² / 4 = π · ${D}² / 4 = ${f(Math.PI * D * D / 4, 4)} mm²`, `p = ${p} bar = ${f(p * 0.1)} N/mm²`, `F = p · A = <b>${f(F, 4)} N</b>`] }; }),
          tall(() => { const D = r.pick([40, 50, 63, 80]), d = { 40: 16, 50: 20, 63: 20, 80: 25 }[D], p = 6, F = p * 0.1 * Math.PI * (D * D - d * d) / 4; return { q: `Samme type sylinder: <b>D = ${D} mm</b> og stempelstang <b>d = ${d} mm</b>, ved <b>6 bar</b>. Hvor stor kraft gir den på vei inn?`, svar: F, enhet: 'N', tol: 0.01, steg: [`A = π · (D² − d²) / 4 = π · (${D}² − ${d}²) / 4 = ${f(Math.PI * (D * D - d * d) / 4, 4)} mm²`, 'p = 6 bar = 0,6 N/mm²', `F = <b>${f(F, 4)} N</b>`] }; }),
          tall(() => { const D = r.pick([50, 63, 80, 100]), p = r.pick([100, 150, 200]), F = p * 0.1 * Math.PI * D * D / 4 / 1000; return { q: `En hydraulisk sylinder har <b>D = ${D} mm</b> og arbeider med <b>${p} bar</b>. Hvor stor kraft gir den, i kN?`, svar: F, enhet: 'kN', tol: 0.01, steg: [`A = π · ${D}² / 4 = ${f(Math.PI * D * D / 4, 4)} mm²`, `F = ${f(p * 0.1)} N/mm² · ${f(Math.PI * D * D / 4, 4)} mm² = ${f(F * 1000, 4)} N`, `= <b>${f(F, 3)} kN</b>`] }; }),
          mc('Hva gjør du før du løsner en hydraulikkslange på pressa?', ['Stopper pumpa, avlaster trykket, også i akkumulatoren, og sikrer lasten mekanisk', 'Løsner slangen forsiktig med pumpa i gang', 'Trykker nødstopp og begynner', 'Ingenting, hydraulikk er ufarlig når pumpa står'], 'En akkumulator kan holde trykket lenge etter at pumpa har stoppet. En olje-stråle under høyt trykk kan trenge inn gjennom huden.')
        ]
      },
      {
        id: 'pneu-mek', tittel: 'Mekanisk arbeid', maal: ['KM12941', 'KM12942', 'KM12943', 'KM12948', 'KM5087', 'KM12944', 'KM12940'],
        ordre: 'Lag et monteringsbeslag til en ny giver etter arbeidstegningen, og monter det på rammen med riktig moment.',
        fag: [
          'Arbeidstegningen (2D, eller fra en 3D-modell) viser mål, toleranser og materiale. Ø20 h7 er en aksel på 20 mm med toleranse h7.',
          'Tilvirking: merke opp, kappe, file, bore, gjenge og bøye. Kontroller målene underveis.',
          'Sammenføying: skrueforbindelse (med gjengelås, låseskive eller låsemutter), liming, popnagling, lodding og sveising.',
          'Tiltrekkingsmoment: M = F · r. Bruk momentnøkkel når produsenten oppgir et moment.',
          'Velg materiale etter miljøet: rustfritt stål der det vaskes, aluminium der vekten betyr noe.'
        ],
        steg: [
          rekke('Sett arbeidet i riktig rekkefølge.', ['Les tegningen og toleransene', 'Merk opp og kontroller målene', 'Kapp eller sag, og fil bort grader', 'Bor og gjeng hullene', 'Mål og kontroller mot tegningen', 'Monter med riktig moment og låsing'], 'Mål to ganger, skjær én gang. Kontrollen mot tegningen kommer før montering.'),
          tall(() => { const F = r.pick([80, 100, 120, 150, 200]), l = r.pick([0.15, 0.2, 0.25, 0.3]), M = F * l; return { q: `Du trekker med <b>${F} N</b> i enden av en nøkkel som er <b>${f(l)} m</b> lang. Hvor stort er tiltrekkingsmomentet?`, svar: M, enhet: 'Nm', tol: 0.01, steg: ['M = F · r', `M = ${F} · ${f(l)} = <b>${f(M)} Nm</b>`] }; }),
          par('Hvilken sammenføyingsmetode passer?', [['Skrue som kan rystes løs på en vibrerende maskin', 'Gjengelås eller låsemutter'], ['Tynnplate der du bare kommer til fra én side', 'Popnagling'], ['Ledning til en kontakt på et kretskort', 'Lodding'], ['Bærende stålramme', 'Sveising']], 'Metoden velges etter last, vibrasjon, materiale og om delen skal kunne demonteres.'),
          mc('Hva er fordelen med å tegne beslaget i 3D før det lages?', ['Du ser om det kolliderer med andre deler, og kan lage arbeidstegning og materialliste rett fra modellen', 'Det blir sterkere', 'Du slipper toleranser', '3D-tegninger er påbudt'], 'En 3D-modell avslører kollisjoner og feil før materialet kappes, og den gir nøyaktige arbeidstegninger.')
        ]
      },
      {
        id: 'pneu-sekvens', tittel: 'Pneumatisk sekvens', maal: ['KM12946', 'KM5095', 'KM12929'],
        ordre: 'To sylindre på pakkestasjonen: A skyver pakka fram, B stempler den. Sekvensen er A+ B+ B− A−. Planlegg givere og rekkefølge.',
        fag: [
          'Sekvensen skrives som A+ (A går ut) og A− (A går inn).',
          'Hver sylinder har endegivere: a0 (inne) og a1 (ute). Neste bevegelse starter når forrige endegiver er nådd.',
          'Med PLS styres ventilene fra utgangene, og endegiverne leses på inngangene.',
          'Strupeventiler regulerer hastigheten. Vanligvis strupes avluften (utløpsstruping), som gir jevnere bevegelse.'
        ],
        steg: [
          rekke('Sett bevegelsene og betingelsene i riktig rekkefølge for A+ B+ B− A−.', ['Start og a0 (A inne): A går ut (A+)', 'a1 (A ute): B går ut (B+)', 'b1 (B ute): B går inn (B−)', 'b0 (B inne): A går inn (A−)', 'a0 (A inne): sekvensen er ferdig'], 'Hver bevegelse starter når endegiveren for forrige bevegelse melder at den er ferdig.'),
          mc('Hvorfor strupes vanligvis avluften (utløpsstruping) og ikke tilluften?', ['Det gir jevnere og mer stabil bevegelse, fordi sylinderen arbeider mot et luftpute-trykk', 'Det bruker mer luft', 'Det er påbudt', 'Tilluft kan ikke strupes'], 'Med tilluftsstruping kan sylinderen gå rykkvis (stick-slip), særlig ved lav fart.'),
          tall(() => { const D = r.pick([32, 40, 50]), s = r.pick([100, 160, 200, 250]), n = r.pick([10, 15, 20, 30]), p = 6, V = Math.PI * D * D / 4 * s * 2 / 1e6, Vn = V * (p + 1) * n; return { q: `En dobbeltvirkende sylinder (D = <b>${D} mm</b>, slag <b>${s} mm</b>) går <b>${n} dobbeltslag</b> i minuttet ved <b>6 bar</b>. Omtrent hvor mye fri luft bruker den, i liter per minutt? (Se bort fra stempelstanga)`, svar: Vn, enhet: 'l/min', tol: 0.02, steg: [`Volum per dobbeltslag: 2 · π · ${D}²/4 · ${s} mm³ = ${f(V, 3)} l`, 'Fri luft: ganger med (p + 1) = 7 (absolutt trykk i bar)', `${f(V, 3)} · 7 · ${n} = <b>${f(Vn, 3)} l/min</b>`] }; })
        ]
      }
    ]
  });

  /* =====================================================================
     9 Transportbånd og sensorer
     ===================================================================== */
  L.omr({
    id: 'band', nr: 9, navn: 'Transportbånd og sensorer', tagg: 'PNP · Enkoder · Lastcelle', bygg: 'band',
    kort: 'Velg riktig giver, enkoder og hastighet, måleprinsipper fra veiing til pH, og et eget produkt.',
    oppdrag: [
      {
        id: 'band-sensor', tittel: 'Velg riktig giver', maal: ['KM5094', 'KM12928'],
        ordre: 'Pakkelinja skal få nye givere. Velg type for hvert sted, og finn ut hvorfor en av dem ikke virker.',
        fag: [
          'Induktiv: ser metall uten berøring. Kortere rekkevidde på aluminium og kobber enn på stål.',
          'Kapasitiv: ser de fleste materialer, også væske gjennom en plastvegg.',
          'Optisk: gjennomgående (sender og mottaker), refleks (med reflektor) eller diffus (reflektert fra objektet).',
          'Enkoder: inkrementell gir pulser per omdreining, absolutt gir posisjonen direkte og husker den etter strømbrudd.',
          'PNP (sourcing) gir +24 V ut når den er aktiv. De fleste PLS-innganger i Europa forventer PNP.'
        ],
        steg: [
          par('Hvilken giver passer?', [['Oppdage metallbokser på båndet', 'Induktiv giver'], ['Nivå i en plastbeholder, gjennom veggen', 'Kapasitiv giver'], ['Lang avstand, sender og mottaker hver for seg', 'Optisk gjennomgående giver'], ['Hastighet og posisjon på båndet', 'Inkrementell enkoder'], ['Posisjon som ikke må gå tapt ved strømbrudd', 'Absolutt enkoder']], 'Velg giver etter materialet, avstanden og om posisjonen må huskes.'),
          mc('En induktiv giver ser stålboksene, men ikke aluminiumsboksene. Hvorfor?', ['Induktive givere har kortere rekkevidde på ikke-jernholdige metaller (ofte 0,3–0,5 av rekkevidden på stål)', 'Aluminium er ikke metall', 'Giveren er NPN', 'Aluminium er for lett'], 'Flytt giveren nærmere, eller velg en giver uten reduksjonsfaktor (faktor 1).'),
          mc('PLS-inngangen må få +24 V for å bli 1. Hvilken giver passer?', ['PNP (sourcing)', 'NPN (sinking)', 'Begge', 'Ingen av dem'], 'En PNP-giver kobler +24 V til signalet når den er aktiv. En NPN-giver kobler signalet til 0 V.'),
          flere('Hva er fordelene med en IO-Link-giver?', ['Den sender måleverdi og diagnose, ikke bare av/på', 'Parametre kan settes og lagres fra PLS-en ved bytte', 'Den bruker vanlig 3-leder kabel', 'Den trenger ikke strømforsyning'], [0, 1, 2], 'IO-Link er en punkt-til-punkt-forbindelse på vanlig givekabel. Ved bytte laster masteren ned parametrene automatisk.')
        ]
      },
      {
        id: 'band-enkoder', tittel: 'Enkoder og hastighet', maal: ['KM5094', 'KM5095'],
        ordre: 'Båndet skal holde riktig hastighet. Regn ut turtall og hastighet fra enkoderen på drivvalsen.',
        fag: [
          'Turtall fra pulsfrekvens: n = f / ppr · 60 (o/min), der ppr er pulser per omdreining.',
          'Båndhastighet: v = π · D · n / 60 (m/s), der D er valsediameteren i meter.',
          'Strekning fra antall pulser: s = pulser / ppr · π · D.',
          'Høy pulsfrekvens krever en rask tellerinngang (HSC) på PLS-en.'
        ],
        steg: [
          tall(() => { const ppr = r.pick([100, 360, 500, 1000, 1024]), fr = r.pick([2000, 5000, 8000, 10000, 12000]), n = fr / ppr * 60; return { q: `Enkoderen har <b>${ppr} pulser/omdreining</b> og gir <b>${fr} Hz</b>. Hva er turtallet?`, svar: n, enhet: 'o/min', tol: 0.01, steg: ['n = f / ppr · 60', `n = ${fr} / ${ppr} · 60 = <b>${f(n, 4)} o/min</b>`] }; }),
          tall(() => { const D = r.pick([0.1, 0.15, 0.2, 0.25]), n = r.pick([60, 90, 120, 150]), v = Math.PI * D * n / 60; return { q: `Drivvalsen har diameter <b>${f(D)} m</b> og går med <b>${n} o/min</b>. Hva er båndhastigheten?`, svar: v, enhet: 'm/s', tol: 0.01, steg: ['v = π · D · n / 60', `v = π · ${f(D)} · ${n} / 60 = <b>${f(v, 3)} m/s</b>`] }; }),
          tall(() => { const ppr = r.pick([500, 1000]), D = r.pick([0.1, 0.2]), p = r.pick([2500, 4000, 7500, 10000]), s = p / ppr * Math.PI * D; return { q: `Enkoderen (<b>${ppr} ppr</b>) sitter på en valse med <b>D = ${f(D)} m</b>. Telleren har talt <b>${p}</b> pulser. Hvor langt har båndet gått?`, svar: s, enhet: 'm', tol: 0.01, steg: [`Omdreininger: ${p} / ${ppr} = ${f(p / ppr)}`, `s = omdreininger · π · D = ${f(p / ppr)} · π · ${f(D)} = <b>${f(s, 3)} m</b>`] }; }),
          mc('Telleren i PLS-en mister pulser når båndet går fort. Hva er mest sannsynlig årsaken?', ['Pulsfrekvensen er høyere enn en vanlig digital inngang klarer. Bruk en rask tellerinngang (HSC)', 'Enkoderen er absolutt', 'Båndet er for langt', 'PLS-en har for mye minne'], 'Vanlige innganger har filter og leses én gang per skanning. En HSC teller i maskinvaren, uavhengig av skanningen.')
        ]
      },
      {
        id: 'band-maal', tittel: 'Veiing, kamera, vibrasjon, gass, pH og konduktivitet', maal: ['KM12928'],
        ordre: 'Linja skal få kontrollveiing, kamerakontroll, vibrasjonsovervåking på motoren, gassdetektor og pH- og konduktivitetsmåling i vaskevannet. Gjør rede for måleprinsippene, og sett i drift veiecella.',
        fag: [
          'Veiing: lastcelle med strekklapper i en Wheatstone-bro. Følsomheten oppgis i mV/V, for eksempel 2 mV/V ved full last.',
          'Kamera (maskinsyn): bildebehandling som kontrollerer om noe er til stede, måler, finner posisjon og leser kode eller tekst.',
          'Vibrasjon: akselerometer (piezo) på lagerhuset. Vurderes som vibrasjonshastighet i mm/s RMS.',
          'Gass: brennbar gass med katalytisk eller IR-sensor i % LEL (nedre eksplosjonsgrense). Giftig gass med elektrokjemisk sensor i ppm.',
          'pH: glasselektrode, ca. 59 mV per pH-enhet ved 25 °C (pH 7 = 0 mV). Kalibreres med bufferløsninger.',
          'Konduktivitet: ledningsevne i µS/cm eller mS/cm, temperaturkompensert til 25 °C.'
        ],
        steg: [
          par('Koble målingen med måleprinsippet.', [['Veiing', 'Lastcelle med strekklapper i Wheatstone-bro'], ['Maskinsyn', 'Kamera og bildebehandling'], ['Vibrasjon', 'Akselerometer, vurdert i mm/s RMS'], ['Brennbar gass', 'Katalytisk eller IR-sensor, vist i % LEL'], ['pH', 'Glasselektrode, ca. 59 mV per pH-enhet'], ['Konduktivitet', 'Ledningsevne i µS/cm, temperaturkompensert']], 'KM12928 krever at du kan gjøre rede for alle disse, og sette i drift minst ett av dem.'),
          tall(() => { const s = r.pick([1, 2, 3]), Ue = r.pick([5, 10]), cap = r.pick([50, 100, 200, 500]), m = r.step(cap * 0.1, cap * 0.9, cap / 20), U = s * Ue * m / cap; return { q: `En lastcelle på <b>${cap} kg</b> har følsomhet <b>${s} mV/V</b> og eksiteres med <b>${Ue} V</b>. Hvilket signal gir den ved <b>${f(m)} kg</b>?`, svar: U, enhet: 'mV', tol: 0.01, steg: [`Full last: ${s} mV/V · ${Ue} V = ${s * Ue} mV`, `U = ${s * Ue} · ${f(m)} / ${cap} = <b>${f(U, 3)} mV</b>`] }; }),
          tall(() => { const U = r.step(-240, 240, 10), pH = 7 - U / 59.16; return { q: `En pH-elektrode gir <b>${U} mV</b> ved 25 °C. Hva er pH-verdien? (59,16 mV per pH, pH 7 = 0 mV)`, svar: pH, enhet: '', tol: 0.01, steg: ['pH = 7 − U / 59,16', `pH = 7 − ${U} / 59,16 = <b>${f(pH, 3)}</b>`, U > 0 ? 'Positiv spenning betyr surt (pH under 7).' : U < 0 ? 'Negativ spenning betyr basisk (pH over 7).' : ''] }; }),
          mc('Hvordan kalibrerer du en pH-måler?', ['Topunktskalibrering med bufferløsninger (f.eks. pH 7 og pH 4), og skyll elektroden mellom', 'Med destillert vann alene', 'Ved å justere til pH 7 i prosessen', 'pH-målere trenger ikke kalibrering'], 'Punkt 1 (pH 7) justerer nullpunktet, og punkt 2 justerer stigningen (mV per pH).'),
          mc('Hva er en «bump test» av en gassdetektor?', ['En rask funksjonstest med kjent testgass for å se at detektoren reagerer og gir alarm', 'En test av hvor hardt detektoren tåler å bli slått', 'En full kalibrering på laboratoriet', 'En test av batteriet'], 'En bump test viser at sensoren reagerer. En kalibrering justerer verdien. Begge gjøres etter en fast plan.')
        ]
      },
      {
        id: 'band-produkt', tittel: 'Lag et eget produkt', maal: ['KM5089', 'KM5094', 'KM5093'],
        ordre: 'Lag et eget produkt med sensorer og programmerbar elektronikk, for eksempel en teller for pakkelinja med mikrokontroller og display.',
        fag: [
          'Produktutvikling: behov, krav, valg av komponenter, skjema, prototype, test og forbedring.',
          'Mikrokontrollere (for eksempel Arduino eller ESP32) har ofte 3,3 V eller 5 V innganger. Et 24 V- eller 0–10 V-signal må tilpasses først.',
          'Spenningsdeler: Uut = Uinn · R2 / (R1 + R2).',
          'En ADC med n bit deler måleområdet i 2ⁿ trinn.'
        ],
        steg: [
          rekke('Sett arbeidet i riktig rekkefølge.', ['Beskriv behovet og kravene', 'Velg sensorer og mikrokontroller', 'Tegn koblingsskjema og flytskjema for programmet', 'Bygg prototypen og programmer den', 'Test mot kravene og forbedre', 'Dokumenter og presenter løsningen'], 'Kravene først. Uten krav vet du ikke hva du skal teste mot.'),
          tall(() => { const R1 = r.pick([10, 15, 20, 22]), R2 = r.pick([4.7, 6.8, 10]), Uinn = 10, U = Uinn * R2 / (R1 + R2); return { q: `En giver gir 0–10 V. Du lager en spenningsdeler med <b>R1 = ${R1} kΩ</b> og <b>R2 = ${f(R2)} kΩ</b>. Hvor stor blir spenningen inn på mikrokontrolleren ved 10 V?`, svar: U, enhet: 'V', tol: 0.01, steg: ['Uut = Uinn · R2 / (R1 + R2)', `Uut = 10 · ${f(R2)} / (${R1} + ${f(R2)}) = <b>${f(U, 3)} V</b>`, U > 3.3 ? 'For høyt for en 3,3 V-inngang.' : 'Innenfor 3,3 V.'] }; }),
          tall(() => { const bits = r.pick([8, 10, 12]), Uref = r.pick([3.3, 5]), q = Uref / Math.pow(2, bits) * 1000; return { q: `En ADC på <b>${bits} bit</b> har referansespenning <b>${f(Uref)} V</b>. Hvor stor spenning tilsvarer ett trinn?`, svar: q, enhet: 'mV', tol: 0.01, steg: [`Antall trinn: 2^${bits} = ${Math.pow(2, bits)}`, `${f(Uref)} V / ${Math.pow(2, bits)} = <b>${f(q, 3)} mV</b>`] }; }),
          mc('Mikrokontrolleren tåler 3,3 V på inngangen, og en induktiv giver gir 24 V. Hva gjør du?', ['Bruk en optokobler, en spenningsdeler eller et signalrelé som tilpasser 24 V til 3,3 V', 'Kobler giveren rett på inngangen', 'Bruker en tykkere ledning', 'Setter en diode i serie'], 'Rett på inngangen ødelegger mikrokontrolleren. En optokobler gir også galvanisk skille.')
        ]
      }
    ]
  });
})(window.EV);
