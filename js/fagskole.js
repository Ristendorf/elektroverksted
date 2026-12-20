/* Øvingsappen – Teknisk fagskole (kort, regning, formelvalg, oppslag, kalkulatorer, tabeller og jukselapp).
   Flyttet inn i Elektroverkstedet. Vises i en egen skyggerot under #/fagskole, slik at stilene ikke blandes.
   Nye kort legges ALLTID til nederst i sitt emne (id-ene er emne#nr), slik at lagret fremgang følger riktig kort. */
"use strict";
/* =====================================================================
   INNHOLD
   Nye kort legges ALLTID til nederst i sitt emne (id-ene er emne#nr),
   slik at lagret fremgang følger riktig kort.
   ===================================================================== */
const FAG = [
 {id:'el', navn:'Elektroteknikk', kort:'Elektro', kapitler:[
   {id:'el.k1', navn:'1 Grunnbegreper, ledere og temperatur', emner:[
     {id:'el.grunn', navn:'Strøm, ladning, spenning og måling'},
     {id:'el.ohm', navn:'Ohms lov og effekt'},
     {id:'el.leder', navn:'Lederresistans og temperatur'}]},
   {id:'el.k2', navn:'2 Serie- og parallellkretser', emner:[
     {id:'el.serpar', navn:'Serie- og parallellkobling'},
     {id:'el.deler', navn:'Kirchhoff, spennings- og strømdeler'}]},
   {id:'el.k3', navn:'3 Kombinerte kretser og spenningskilder', emner:[
     {id:'el.kilde', navn:'Spenningskilder og indre resistans'},
     {id:'el.nett', navn:'Kombinerte kretser, Wheatstone og Thevenin'}]},
   {id:'el.k4', navn:'4 Effekt og energi', emner:[
     {id:'el.energi', navn:'Energi, virkningsgrad og varme'}]},
   {id:'el.k5', navn:'5 Magnetisme og induksjon', emner:[
     {id:'el.magnet', navn:'Magnetfelt og fluks'},
     {id:'el.induksjon', navn:'Induksjon'},
     {id:'el.spole', navn:'Spoler og magnetiske kretser'}]},
   {id:'el.k6', navn:'6 Elektrostatikk og kondensatorer', emner:[
     {id:'el.estat', navn:'Elektrisk felt og ladning'},
     {id:'el.kond', navn:'Kondensatorer'}]},
   {id:'el.k7', navn:'7 Vekselspenning', emner:[
     {id:'el.acgrunn', navn:'Sinus, frekvens og effektivverdi'},
     {id:'el.ac7', navn:'Middelverdi, oscilloskop og fase'}]},
   {id:'el.k8', navn:'8 Reaktans, impedans og fasevinkel', emner:[
     {id:'el.imp', navn:'Reaktans og impedans'},
     {id:'el.acp', navn:'Faseforskyvning og effekt'},
     {id:'el.kompleks', navn:'Komplekse tall, delspenninger og resonans'}]},
   {id:'el.k9', navn:'9 Generator', emner:[
     {id:'el.gen', navn:'Generatoren'}]},
   {id:'el.kx', navn:'På tvers av kapitlene', emner:[
     {id:'el.velg', navn:'Når bruker jeg hva?'},
     {id:'el.blande', navn:'Lett å blande'}]},
   {id:'el.till', navn:'Tillegg (ikke i boka ennå)', emner:[
     {id:'el.3f', navn:'Trefase'}]}
 ]},
 {id:'au', navn:'Automasjon', kapitler:[
   {id:'au.sig', navn:'Signaler og instrumentering', emner:[
     {id:'au.420', navn:'4–20 mA-skalering'},
     {id:'au.giver', navn:'Givere og signaltyper'}]},
   {id:'au.plc', navn:'PLC – grunnlag', emner:[
     {id:'au.logikk', navn:'Logiske porter'},
     {id:'au.tall', navn:'Tallsystemer og råverdier'},
     {id:'au.ladder', navn:'Ladder og styrestrøm'}]}
 ]},
 {id:'ma', navn:'Matematikk', kort:'Matte', kapitler:[
   {id:'ma.alg', navn:'Algebra – regning med tall og bokstaver', emner:[
     {id:'ma.bokstav', navn:'Regning med bokstaver'},
     {id:'ma.brok', navn:'Brøk og regnerekkefølge'},
     {id:'ma.pot', navn:'Potenser, tierpotenser og prefikser'},
     {id:'ma.likn', navn:'Likninger'},
     {id:'ma.snu', navn:'Formelomforming'}]},
   {id:'ma.fun', navn:'Funksjoner', emner:[
     {id:'ma.lin', navn:'Lineære funksjoner'},
     {id:'ma.andre', navn:'Andregradslikninger'}]},
   {id:'ma.geom', navn:'Geometri', emner:[
     {id:'ma.geo', navn:'Areal, omkrets og volum'}]},
   {id:'ma.trig', navn:'Trigonometri', emner:[
     {id:'ma.rett', navn:'Rettvinklede trekanter'},
     {id:'ma.trigx', navn:'Vilkårlige trekanter'},
     {id:'ma.rad', navn:'Grader og radianer'}]},
   {id:'ma.log', navn:'Logaritmer og eksponentialfunksjoner', emner:[
     {id:'ma.lg', navn:'Logaritmer og desibel'},
     {id:'ma.vekst', navn:'Eksponentiell vekst'}]}
 ]},
 {id:'fy', navn:'Fysikk', kapitler:[], tom:'Fysikk starter etter jul. Last opp første kapittel når dere begynner, så fyller jeg på.'}
];

const ITEMS = [];
const _cnt = {};
function _add(emne, o){ _cnt[emne]=(_cnt[emne]||0)+1; o.id=emne+'#'+_cnt[emne]; o.emne=emne; ITEMS.push(o); }
const F=(emne,front,back)=>_add(emne,{type:'flash',front,back});
const C=(emne,gen)=>_add(emne,{type:'calc',gen});
const M=(emne,q,opts,correct,expl)=>_add(emne, typeof q==='function'?{type:'mc',gen:q}:{type:'mc',gen:()=>({q,opts,correct,expl})});

// hjelpere
const rnd=(a,b,s=1)=>{const n=Math.floor((b-a)/s+1e-9)+1;return +(a+s*Math.floor(Math.random()*n)).toFixed(6)};
const pick=a=>a[Math.floor(Math.random()*a.length)];
function fm(x,sig=4){ if(!isFinite(x)) return '–'; const v=Number(Number(x).toPrecision(sig)); return v.toLocaleString('nb-NO',{maximumFractionDigits:8,useGrouping:false}).replace('−','−'); }
const PI=Math.PI, DEG=180/Math.PI;

/* ---------- Elektroteknikk: Ohms lov og effekt ---------- */
F('el.ohm','Ohms lov – de tre variantene','U = R · I\nI = U / R\nR = U / I');
F('el.ohm','Effekt i likestrøm – tre formler','P = U · I\nP = I² · R\nP = U² / R');
C('el.ohm',()=>{const R=rnd(10,470,10),I=rnd(0.1,2,0.1),U=R*I;return{q:`En motstand på <b>${fm(R)} Ω</b> har strømmen <b>${fm(I)} A</b>. Hvor stor er spenningen over den?`,ans:U,unit:'V',steps:['U = R · I',`U = ${fm(R)} Ω · ${fm(I)} A = <b>${fm(U)} V</b>`]}});
C('el.ohm',()=>{const U=pick([12,24,48,230]),R=rnd(10,200,5),P=U*U/R;return{q:`En varmekolbe på <b>${fm(R)} Ω</b> kobles til <b>${U} V</b>. Hvor stor effekt utvikler den?`,ans:P,unit:'W',steps:['P = U² / R',`P = ${U}² / ${fm(R)} = <b>${fm(P)} W</b>`]}});
C('el.ohm',()=>{const P=rnd(200,3000,100),U=230,I=P/U;return{q:`En ovn på <b>${fm(P)} W</b> går på <b>230 V</b>. Hvor stor strøm trekker den?`,ans:I,unit:'A',steps:['I = P / U',`I = ${fm(P)} W / 230 V = <b>${fm(I)} A</b>`]}});
M('el.ohm','Du kjenner strømmen og motstanden, og vil finne effekten. Hvilken formel bruker du?',['P = I² · R','P = U² / R','P = U / I','P = I / R'],0,'Når du har I og R, er P = I²·R den direkte veien – du trenger ikke regne ut U først.');
C('el.ohm',()=>{const I=rnd(0.5,10,0.5),R=rnd(2,50,1),P=I*I*R;return{q:`En leder med motstand <b>${fm(R)} Ω</b> fører <b>${fm(I)} A</b>. Hvor stort er effekttapet?`,ans:P,unit:'W',steps:['P = I² · R',`P = ${fm(I)}² · ${fm(R)} = <b>${fm(P)} W</b>`]}});

/* ---------- Serie og parallell ---------- */
F('el.serpar','Total motstand – seriekobling','Rtot = R1 + R2 + R3 + …');
F('el.serpar','Total motstand – parallellkobling','1/Rtot = 1/R1 + 1/R2 + …\nTo motstander: Rtot = R1·R2 / (R1 + R2)');
F('el.serpar','Strøm og spenning i serie vs. parallell','Serie: samme strøm, spenningen deles.\nParallell: samme spenning, strømmen deles.');
F('el.serpar','Hva skjer med Rtot når du kobler flere motstander i parallell?','Den blir mindre – alltid lavere enn den minste enkeltmotstanden.');
C('el.serpar',()=>{const a=rnd(10,220,10),b=rnd(10,220,10),c=rnd(10,220,10),t=a+b+c;return{q:`Tre motstander på <b>${a} Ω</b>, <b>${b} Ω</b> og <b>${c} Ω</b> er koblet i serie. Hva er total motstand?`,ans:t,unit:'Ω',steps:['Rtot = R1 + R2 + R3',`Rtot = ${a} + ${b} + ${c} = <b>${fm(t)} Ω</b>`]}});
C('el.serpar',()=>{const a=rnd(10,470,10),b=rnd(10,470,10),t=a*b/(a+b);return{q:`To motstander på <b>${a} Ω</b> og <b>${b} Ω</b> er koblet i parallell. Hva er total motstand?`,ans:t,unit:'Ω',steps:['Rtot = R1·R2 / (R1 + R2)',`Rtot = ${a}·${b} / (${a} + ${b}) = <b>${fm(t)} Ω</b>`]}});
C('el.serpar',()=>{const U=pick([12,24,230]),a=rnd(20,200,10),b=rnd(20,200,10),I=U/a+U/b;return{q:`<b>${a} Ω</b> og <b>${b} Ω</b> står i parallell over <b>${U} V</b>. Hvor stor er totalstrømmen?`,ans:I,unit:'A',steps:['Samme spenning over begge: I1 = U/R1, I2 = U/R2',`I1 = ${U}/${a} = ${fm(U/a)} A,  I2 = ${U}/${b} = ${fm(U/b)} A`,`Itot = <b>${fm(I)} A</b>`]}});

/* ---------- Magnetfelt og fluks ---------- */
F('el.magnet','Magnetisk fluks Φ – formel og enhet','Φ = B · A\nEnhet: weber (Wb) = T · m²');
F('el.magnet','Flukstetthet B – enhet','tesla (T) = Wb / m²');
F('el.magnet','Magnetisk feltstyrke H i en spole','H = N · I / l   [A/m]\nN = vindinger, l = middellengde for feltlinjene');
F('el.magnet','Kraft på strømførende leder i magnetfelt','F = B · I · l   [N]');
F('el.magnet','Høyrehåndsregelen (rett leder)','Tommelen i strømretningen – fingrene viser retningen på feltlinjene rundt lederen.');
C('el.magnet',()=>{const P=rnd(0.5,5,0.5),A=rnd(4,50,2),B=P*1e-3/(A*1e-4);return{q:`En jernkjerne har tverrsnitt <b>${A} cm²</b> og fluks <b>${fm(P)} mWb</b>. Hva er flukstettheten?`,ans:B,unit:'T',steps:['B = Φ / A  (husk SI-enheter!)',`Φ = ${fm(P)}·10⁻³ Wb,  A = ${A}·10⁻⁴ m²`,`B = <b>${fm(B)} T</b>`]}});
C('el.magnet',()=>{const N=rnd(100,1000,50),I=rnd(0.5,5,0.5),l=rnd(10,50,5),H=N*I/(l/100);return{q:`En spole har <b>${N} vindinger</b>, strøm <b>${fm(I)} A</b> og middellengde <b>${l} cm</b>. Hva er feltstyrken H?`,ans:H,unit:'A/m',steps:['H = N · I / l',`H = ${N} · ${fm(I)} / ${fm(l/100)} m = <b>${fm(H)} A/m</b>`]}});
C('el.magnet',()=>{const B=rnd(0.2,1.5,0.1),I=rnd(1,20,1),l=rnd(10,50,5),Fk=B*I*l/100;return{q:`En leder på <b>${l} cm</b> med <b>${I} A</b> står vinkelrett på et felt med <b>${fm(B)} T</b>. Hvor stor kraft virker på den?`,ans:Fk,unit:'N',steps:['F = B · I · l',`F = ${fm(B)} · ${I} · ${fm(l/100)} = <b>${fm(Fk)} N</b>`]}});

/* ---------- Induksjon ---------- */
F('el.induksjon','Faradays induksjonslov','e = N · ΔΦ / Δt   [V]\nIndusert spenning ∝ hvor raskt fluksen endrer seg.');
F('el.induksjon',"Lenz' lov",'Den induserte strømmen motvirker endringen som skapte den.\n(Derav minustegnet: e = −N · ΔΦ/Δt)');
F('el.induksjon','Indusert spenning i leder som beveger seg i et magnetfelt','e = B · l · v');
F('el.induksjon','Selvinduksjon','e = L · ΔI / Δt\nL i henry (H)');
C('el.induksjon',()=>{const N=rnd(50,500,50),dP=rnd(1,10,1),dt=rnd(5,50,5),e=N*dP*1e-3/(dt*1e-3);return{q:`Fluksen gjennom en spole med <b>${N} vindinger</b> endres med <b>${dP} mWb</b> på <b>${dt} ms</b>. Hvor stor spenning induseres?`,ans:e,unit:'V',steps:['e = N · ΔΦ / Δt',`e = ${N} · ${dP}·10⁻³ / ${dt}·10⁻³ = <b>${fm(e)} V</b>`]}});
C('el.induksjon',()=>{const B=rnd(0.2,1.5,0.1),l=rnd(10,50,5),v=rnd(2,20,1),e=B*l/100*v;return{q:`En leder på <b>${l} cm</b> beveger seg med <b>${v} m/s</b> vinkelrett på et felt på <b>${fm(B)} T</b>. Hvor stor spenning induseres?`,ans:e,unit:'V',steps:['e = B · l · v',`e = ${fm(B)} · ${fm(l/100)} · ${v} = <b>${fm(e)} V</b>`]}});
C('el.induksjon',()=>{const L=rnd(10,500,10),dI=rnd(1,10,1),dt=rnd(1,20,1),e=L*1e-3*dI/(dt*1e-3);return{q:`Strømmen i en spole på <b>${L} mH</b> endres med <b>${dI} A</b> på <b>${dt} ms</b>. Hvor stor er selvinduksjonsspenningen?`,ans:e,unit:'V',steps:['e = L · ΔI / Δt',`e = ${fm(L/1000)} H · ${dI} A / ${fm(dt/1000)} s = <b>${fm(e)} V</b>`]}});
M('el.induksjon','En leder beveger seg med farten v gjennom et magnetfelt. Hvilken formel gir indusert spenning?',['e = B · l · v','e = N · ΔΦ / Δt','F = B · I · l','e = L · ΔI / Δt'],0,'Bevegelse gjennom et felt → B·l·v. N·ΔΦ/Δt brukes når fluksen gjennom en spole endres.');
M('el.induksjon','Strømmen i en spole skrus raskt av. Hvilken formel gir spenningen spolen selv induserer?',['e = L · ΔI / Δt','e = B · l · v','U = R · I','Φ = B · A'],0,'Endring i spolens egen strøm → selvinduksjon, e = L·ΔI/Δt.');

/* ---------- Vekselstrøm: grunnbegreper ---------- */
F('el.acgrunn','Maksverdi og effektivverdi (sinus)','Umaks = √2 · Ueff ≈ 1,414 · Ueff\nUeff = Umaks / √2');
F('el.acgrunn','Frekvens og periodetid','f = 1 / T\nT = 1 / f');
F('el.acgrunn','Vinkelfrekvens','ω = 2π · f   [rad/s]');
F('el.acgrunn','Momentanverdi av sinusspenning','u = Umaks · sin(ωt)  eller  u = Umaks · sin α');
C('el.acgrunn',()=>{const U=pick([24,120,230,400,690]),m=U*Math.SQRT2;return{q:`Effektivverdien er <b>${U} V</b>. Hva er maksverdien (toppverdien)?`,ans:m,unit:'V',steps:['Umaks = √2 · Ueff',`Umaks = 1,414 · ${U} = <b>${fm(m)} V</b>`]}});
C('el.acgrunn',()=>{const f=pick([16.7,50,60,400,1000]),T=1000/f;return{q:`Hva er periodetiden ved <b>${fm(f)} Hz</b>? Svar i millisekunder.`,ans:T,unit:'ms',steps:['T = 1 / f',`T = 1 / ${fm(f)} = ${fm(1/f)} s = <b>${fm(T)} ms</b>`]}});
C('el.acgrunn',()=>{const f=pick([50,60,400]),w=2*PI*f;return{q:`Hva er vinkelfrekvensen ω ved <b>${f} Hz</b>?`,ans:w,unit:'rad/s',steps:['ω = 2π · f',`ω = 2 · 3,1416 · ${f} = <b>${fm(w)} rad/s</b>`]}});
C('el.acgrunn',()=>{const a=pick([15,30,45,60,75,120,135,150]),m=325,u=m*Math.sin(a/DEG);return{q:`En sinusspenning har maksverdi <b>325 V</b>. Hva er momentanverdien ved <b>${a}°</b>?`,ans:u,unit:'V',steps:['u = Umaks · sin α',`u = 325 · sin ${a}° = 325 · ${fm(Math.sin(a/DEG))} = <b>${fm(u)} V</b>`]}});

/* ---------- Reaktans og impedans ---------- */
F('el.imp','Induktiv reaktans','XL = 2π · f · L   [Ω]\nØker når frekvensen øker.');
F('el.imp','Kapasitiv reaktans','XC = 1 / (2π · f · C)   [Ω]\nMinker når frekvensen øker.');
F('el.imp','Impedans i RLC-seriekrets','Z = √(R² + (XL − XC)²)');
F('el.imp','Ohms lov for vekselstrøm','U = Z · I');
C('el.imp',()=>{const L=rnd(20,500,10),X=2*PI*50*L/1000;return{q:`En spole på <b>${L} mH</b> kobles til 50 Hz. Hva er den induktive reaktansen?`,ans:X,unit:'Ω',steps:['XL = 2π · f · L',`XL = 2π · 50 · ${fm(L/1000)} H = <b>${fm(X)} Ω</b>`]}});
C('el.imp',()=>{const Cu=rnd(5,200,5),X=1/(2*PI*50*Cu*1e-6);return{q:`En kondensator på <b>${Cu} µF</b> kobles til 50 Hz. Hva er den kapasitive reaktansen?`,ans:X,unit:'Ω',steps:['XC = 1 / (2π · f · C)',`XC = 1 / (2π · 50 · ${Cu}·10⁻⁶) = <b>${fm(X)} Ω</b>`]}});
C('el.imp',()=>{const R=rnd(10,100,5),X=rnd(10,100,5),Z=Math.hypot(R,X);return{q:`En RL-seriekrets har <b>R = ${R} Ω</b> og <b>XL = ${X} Ω</b>. Hva er impedansen?`,ans:Z,unit:'Ω',steps:['Z = √(R² + XL²)',`Z = √(${R}² + ${X}²) = <b>${fm(Z)} Ω</b>`]}});
C('el.imp',()=>{const R=rnd(10,80,5),XL=rnd(40,150,5),XC=rnd(10,40,5),Z=Math.hypot(R,XL-XC);return{q:`RLC i serie: <b>R = ${R} Ω</b>, <b>XL = ${XL} Ω</b>, <b>XC = ${XC} Ω</b>. Hva er impedansen?`,ans:Z,unit:'Ω',steps:['Z = √(R² + (XL − XC)²)',`Z = √(${R}² + (${XL} − ${XC})²) = √(${R}² + ${XL-XC}²) = <b>${fm(Z)} Ω</b>`]}});
C('el.imp',()=>{const R=rnd(20,100,5),X=rnd(20,100,5),Z=Math.hypot(R,X),I=230/Z;return{q:`En RL-krets med <b>R = ${R} Ω</b> og <b>XL = ${X} Ω</b> kobles til <b>230 V</b>. Hvor stor strøm går det?`,ans:I,unit:'A',steps:['Finn Z først: Z = √(R² + XL²)',`Z = √(${R}² + ${X}²) = ${fm(Z)} Ω`,`I = U / Z = 230 / ${fm(Z)} = <b>${fm(I)} A</b>`]}});
M('el.imp','Du har R, L og C i serie og vil finne den totale «motstanden» mot vekselstrøm. Hvilken formel?',['Z = √(R² + (XL − XC)²)','Z = R + XL + XC','Z = √(R² + XL² + XC²)','Z = R · X / (R + X)'],0,'XL og XC virker mot hverandre, derfor (XL − XC). R står 90° på reaktansene, derfor Pythagoras.');
M('el.imp','Hva skjer med XL hvis frekvensen dobles?',['XL dobles','XL halveres','XL er uendret','XL firedobles'],0,'XL = 2π·f·L er proporsjonal med f.');
M('el.imp','Hva skjer med XC hvis frekvensen dobles?',['XC halveres','XC dobles','XC er uendret','XC firedobles'],0,'XC = 1/(2π·f·C) – f står under brøkstreken, så XC minker.');

/* ---------- Faseforskyvning og effekt ---------- */
F('el.acp','«ELI the ICE man»','ELI: i en spole (L) kommer spenningen (E) før strømmen (I).\nICE: i en kondensator (C) kommer strømmen (I) før spenningen (E).');
F('el.acp','Effekttrekanten','S = U · I   [VA]\nP = U · I · cos φ   [W]\nQ = U · I · sin φ   [VAr]\nS² = P² + Q²');
F('el.acp','cos φ i en seriekrets','cos φ = R / Z = P / S');
F('el.acp','Faseforskyvning i ren R, ren L og ren C','R: 0° (i fase)\nL: strømmen 90° etter spenningen\nC: strømmen 90° foran spenningen');
C('el.acp',()=>{const I=rnd(2,16,1),c=rnd(0.7,0.95,0.05),P=230*I*c;return{q:`En motor på <b>230 V</b> trekker <b>${I} A</b> med <b>cos φ = ${fm(c)}</b>. Hva er den aktive effekten?`,ans:P,unit:'W',steps:['P = U · I · cos φ',`P = 230 · ${I} · ${fm(c)} = <b>${fm(P)} W</b>`]}});
C('el.acp',()=>{const R=rnd(10,100,5),X=rnd(10,100,5),Z=Math.hypot(R,X),ph=Math.acos(R/Z)*DEG;return{q:`En RL-krets har <b>R = ${R} Ω</b> og <b>XL = ${X} Ω</b>. Hva er faseforskyvningen φ i grader?`,ans:ph,unit:'°',steps:[`Z = √(${R}² + ${X}²) = ${fm(Z)} Ω`,`cos φ = R / Z = ${fm(R/Z)}`,`φ = cos⁻¹(${fm(R/Z)}) = <b>${fm(ph)}°</b>`]}});
C('el.acp',()=>{const S=rnd(1000,5000,500),c=rnd(0.6,0.9,0.1),P=S*c,Q=Math.sqrt(S*S-P*P);return{q:`Tilsynelatende effekt er <b>${S} VA</b> og aktiv effekt er <b>${fm(P)} W</b>. Hva er den reaktive effekten?`,ans:Q,unit:'VAr',steps:['Q = √(S² − P²)',`Q = √(${S}² − ${fm(P)}²) = <b>${fm(Q)} VAr</b>`]}});
C('el.acp',()=>{const P=rnd(500,3000,100),U=230,I=rnd(4,16,1),S=U*I,c=P/S;return c>1?{q:`En last på <b>230 V</b> trekker <b>16 A</b> og bruker <b>2000 W</b>. Hva er cos φ?`,ans:2000/3680,unit:'',steps:['S = U · I = 230 · 16 = 3680 VA','cos φ = P / S = 2000 / 3680 = <b>'+fm(2000/3680)+'</b>']}:{q:`En last på <b>230 V</b> trekker <b>${I} A</b> og bruker <b>${P} W</b>. Hva er cos φ?`,ans:c,unit:'',steps:[`S = U · I = 230 · ${I} = ${S} VA`,`cos φ = P / S = ${P} / ${S} = <b>${fm(c)}</b>`]}});
M('el.acp','Du kjenner tilsynelatende effekt S og aktiv effekt P. Hvordan finner du reaktiv effekt Q?',['Q = √(S² − P²)','Q = S − P','Q = S · cos φ','Q = P / S'],0,'S, P og Q danner en rettvinklet trekant (effekttrekanten) – bruk Pythagoras.');
M('el.acp','I en ren spole – hvordan ligger strømmen i forhold til spenningen?',['90° etter','90° foran','I fase','180° forskjøvet'],0,'ELI: spenningen (E) kommer før strømmen (I) i en spole (L).');

/* ---------- Generatoren ---------- */
F('el.gen','Frekvens fra en generator','f = p · n / 60\np = antall polpar, n = turtall [o/min]');
F('el.gen','Synkront turtall','n = 60 · f / p');
F('el.gen','Hva bestemmer størrelsen på spenningen fra en generator?','Magnetiseringen (fluksen), turtallet og antall vindinger: e ∝ N · ΔΦ/Δt');
C('el.gen',()=>{const p=rnd(1,6,1),n=3000/p;return{q:`En synkronmaskin har <b>${p} polpar</b> og er koblet til 50 Hz-nettet. Hva er det synkrone turtallet?`,ans:n,unit:'o/min',steps:['n = 60 · f / p',`n = 60 · 50 / ${p} = <b>${fm(n)} o/min</b>`]}});
C('el.gen',()=>{const p=rnd(1,6,1),n=rnd(300,3600,100),f=p*n/60;return{q:`En generator med <b>${p} polpar</b> går med <b>${n} o/min</b>. Hvilken frekvens gir den?`,ans:f,unit:'Hz',steps:['f = p · n / 60',`f = ${p} · ${n} / 60 = <b>${fm(f)} Hz</b>`]}});
M('el.gen','Du skal finne hvor mange polpar en 50 Hz-generator som går på 750 o/min har. Hvilken formel?',['p = 60 · f / n','p = f · n / 60','p = n / f','p = 60 · n / f'],0,'Snu f = p·n/60 → p = 60·f/n = 60·50/750 = 4 polpar.');

/* ---------- Trefase ---------- */
F('el.3f','Effekt i trefase','P = √3 · U · I · cos φ\n(U = linjespenning, I = linjestrøm)');
F('el.3f','Stjernekobling (Y)','U_linje = √3 · U_fase\nI_linje = I_fase');
F('el.3f','Trekantkobling (Δ)','U_linje = U_fase\nI_linje = √3 · I_fase');
C('el.3f',()=>{const I=rnd(5,63,1),c=rnd(0.8,0.95,0.05),P=Math.sqrt(3)*400*I*c;return{q:`En trefaset last på <b>400 V</b> trekker <b>${I} A</b> med <b>cos φ = ${fm(c)}</b>. Hva er effekten i kW?`,ans:P/1000,unit:'kW',steps:['P = √3 · U · I · cos φ',`P = 1,732 · 400 · ${I} · ${fm(c)} = ${fm(P)} W = <b>${fm(P/1000)} kW</b>`]}});
C('el.3f',()=>{const P=rnd(5,50,1),c=0.85,I=P*1000/(Math.sqrt(3)*400*c);return{q:`En motor på <b>${P} kW</b>, <b>400 V</b> og <b>cos φ = 0,85</b>. Hvor stor er linjestrømmen?`,ans:I,unit:'A',steps:['I = P / (√3 · U · cos φ)',`I = ${P*1000} / (1,732 · 400 · 0,85) = <b>${fm(I)} A</b>`]}});
C('el.3f',()=>{const U=pick([230,400,690]),Uf=U/Math.sqrt(3);return{q:`Et stjernekoblet nett har linjespenning <b>${U} V</b>. Hva er fasespenningen?`,ans:Uf,unit:'V',steps:['U_fase = U_linje / √3',`U_fase = ${U} / 1,732 = <b>${fm(Uf)} V</b>`]}});

/* ---------- Automasjon: 4–20 mA ---------- */
F('au.420','Hvorfor starter strømsignalet på 4 mA og ikke 0?','«Live zero»: 0 mA betyr brudd eller feil, ikke laveste verdi.\n4 mA gir også nok strøm til å drive en 2-trådsgiver.');
F('au.420','Skalering mA → verdi','Verdi = Min + (I − 4) / 16 · (Max − Min)');
F('au.420','Skalering verdi → mA','I = 4 + 16 · (Verdi − Min) / (Max − Min)');
const RANGES=[[0,10,'bar','En trykkgiver'],[0,16,'bar','En trykkgiver'],[0,100,'°C','En temperaturtransmitter'],[-50,150,'°C','En temperaturtransmitter'],[0,6,'m','En nivågiver'],[0,250,'m³/h','En mengdemåler']];
C('au.420',()=>{const [a,b,u,g]=pick(RANGES),I=rnd(4,20,0.5),v=a+(I-4)/16*(b-a);return{q:`${g} er skalert <b>${a}–${b} ${u}</b> = 4–20 mA. Den sender <b>${fm(I)} mA</b>. Hva er verdien?`,ans:v,unit:u,steps:['Verdi = Min + (I − 4)/16 · (Max − Min)',`Verdi = ${a} + (${fm(I)} − 4)/16 · ${b-a}`,`= <b>${fm(v)} ${u}</b>`]}});
C('au.420',()=>{const [a,b,u,g]=pick(RANGES),v=a+(b-a)*rnd(0.05,0.95,0.05),I=4+16*(v-a)/(b-a);return{q:`${g} er skalert <b>${a}–${b} ${u}</b> = 4–20 mA. Hvilken strøm sender den ved <b>${fm(v)} ${u}</b>?`,ans:I,unit:'mA',steps:['I = 4 + 16 · (Verdi − Min)/(Max − Min)',`I = 4 + 16 · (${fm(v)} − ${a})/${b-a}`,`= <b>${fm(I)} mA</b>`]}});
C('au.420',()=>{const p=rnd(5,95,5),I=4+16*p/100;return{q:`En reguleringsventil får <b>${p} %</b> pådrag på et 4–20 mA-signal. Hvilken strøm er det?`,ans:I,unit:'mA',steps:['I = 4 + 16 · p/100',`I = 4 + 16 · ${p/100} = <b>${fm(I)} mA</b>`]}});
M('au.420','Du måler 0 mA på et 4–20 mA-signal. Hva betyr det mest sannsynlig?',['Brudd i sløyfen eller feil på giveren','Måleverdien er på minimum','Måleverdien er på maksimum','Giveren er i kalibreringsmodus'],0,'Laveste gyldige verdi er 4 mA (live zero). 0 mA tyder på brudd.');

/* ---------- Givere og signaltyper ---------- */
F('au.giver','2-tråd vs. 4-tråd giver','2-tråd: forsyning og signal i samme sløyfe (sløyfematet).\n4-tråd: egen forsyning, separat signalsløyfe.');
F('au.giver','PT100 – hva betyr navnet?','Platina-motstandsføler med 100 Ω ved 0 °C.\nCa. 0,385 Ω per °C.');
F('au.giver','PNP- vs. NPN-giver','PNP: gir +24 V ut når aktiv (sourcing) – vanligst i Europa.\nNPN: trekker utgangen til 0 V (sinking).');
F('au.giver','Vanlige analoge standardsignaler','4–20 mA (mest robust mot støy og lange kabler)\n0–10 V og 2–10 V');
C('au.giver',()=>{const T=rnd(0,200,5),R=100*(1+0.00385*T);return{q:`Hvilken motstand har en <b>PT100</b> ved <b>${T} °C</b>? (bruk α = 0,00385)`,ans:R,unit:'Ω',steps:['R = R₀ · (1 + α · T)',`R = 100 · (1 + 0,00385 · ${T}) = <b>${fm(R)} Ω</b>`]}});
C('au.giver',()=>{const R=rnd(100,177,1),T=(R/100-1)/0.00385;return{q:`Du måler <b>${R} Ω</b> over en PT100. Omtrent hvilken temperatur er det? (α = 0,00385)`,ans:T,unit:'°C',steps:['T = (R/R₀ − 1) / α',`T = (${R}/100 − 1) / 0,00385 = <b>${fm(T,3)} °C</b>`],tol:0.03}});

/* ---------- Logiske porter ---------- */
F('au.logikk','Sannhetstabell AND og OR','AND: 1 bare når alle innganger er 1.\nOR: 1 når minst én inngang er 1.');
F('au.logikk','Sannhetstabell XOR','1 når inngangene er ulike:\n00→0, 01→1, 10→1, 11→0');
F('au.logikk','NAND og NOR','NAND: invertert AND – 0 bare når alle er 1.\nNOR: invertert OR – 1 bare når alle er 0.');
F('au.logikk',"De Morgans lover",'¬(A · B) = ¬A + ¬B\n¬(A + B) = ¬A · ¬B');
M('au.logikk',()=>{const g=pick(['AND','OR','NAND','NOR','XOR']),A=rnd(0,1),B=rnd(0,1);const out={AND:A&B,OR:A|B,NAND:1-(A&B),NOR:1-(A|B),XOR:A^B}[g];const why={AND:'AND gir 1 bare når begge er 1.',OR:'OR gir 1 når minst én er 1.',NAND:'NAND er invertert AND.',NOR:'NOR er invertert OR.',XOR:'XOR gir 1 når inngangene er ulike.'}[g];return{q:`En <b>${g}</b>-port har <b>A = ${A}</b> og <b>B = ${B}</b>. Hva er utgangen?`,opts:['0','1'],correct:out,expl:why,keep:true}});
M('au.logikk',()=>{const g=pick(['AND','OR','NAND','NOR','XOR']),A=rnd(0,1),B=rnd(0,1);const out={AND:A&B,OR:A|B,NAND:1-(A&B),NOR:1-(A|B),XOR:A^B}[g];return{q:`En <b>${g}</b>-port har <b>A = ${A}</b> og <b>B = ${B}</b>. Hva er utgangen?`,opts:['0','1'],correct:out,expl:`${g}: A=${A}, B=${B} → ${out}`,keep:true}});

/* ---------- Tallsystemer og råverdier ---------- */
F('au.tall','Hvor mange verdier gir 8, 12 og 16 bit?','8 bit: 256 (0–255)\n12 bit: 4096 (0–4095)\n16 bit: 65 536 (0–65 535)');
F('au.tall','Siemens analog råverdi','0–27 648 tilsvarer 0–100 % av måleområdet.');
C('au.tall',()=>{const n=rnd(1,255,1),b=n.toString(2).padStart(8,'0');return{q:`Hva er det binære tallet <b class="f">${b.slice(0,4)} ${b.slice(4)}</b> i desimal?`,ans:n,unit:'',tol:0,steps:['Legg sammen vektene der det står 1: 128 64 32 16 8 4 2 1',`${[...b].map((d,i)=>d==='1'?(128>>i):null).filter(x=>x!==null).join(' + ')} = <b>${n}</b>`]}});
C('au.tall',()=>{const n=rnd(16,255,1),h=n.toString(16).toUpperCase();return{q:`Hva er heksadesimaltallet <b class="f">${h}h</b> i desimal?`,ans:n,unit:'',tol:0,steps:['Første siffer × 16 + andre siffer (A=10 … F=15)',`${h[0]} · 16 + ${h[1]} = ${parseInt(h[0],16)*16} + ${parseInt(h[1],16)} = <b>${n}</b>`]}});
C('au.tall',()=>{const [a,b,u]=pick([[0,10,'bar'],[0,100,'°C'],[0,6,'m']]),raw=rnd(1000,27000,250),v=a+raw/27648*(b-a);return{q:`En analog inngang (Siemens) leser råverdi <b>${raw}</b>. Måleområdet er <b>${a}–${b} ${u}</b>. Hva er verdien?`,ans:v,unit:u,steps:['Verdi = Min + Rå/27 648 · (Max − Min)',`Verdi = ${a} + ${raw}/27 648 · ${b-a} = <b>${fm(v)} ${u}</b>`]}});

/* ---------- Ladder og styrestrøm ---------- */
F('au.ladder','NO- og NC-kontakt','NO (normalt åpen / sluttekontakt): leder når den påvirkes.\nNC (normalt lukket / brytekontakt): bryter når den påvirkes.');
F('au.ladder','Selvhold (latch) i en motorstyring','Start (NO) i parallell med kontaktorens hjelpekontakt (NO), i serie med Stopp (NC).\nNår Start slippes, holder hjelpekontakten kretsen.');
F('au.ladder','Hvorfor er stopp-knapper NC?','Feilsikkert: et kabelbrudd gir stopp, i stedet for en maskin som ikke kan stoppes.');
F('au.ladder','SET/RESET-spole','(S) setter utgangen og holder den på til (R) nullstiller den – selv om betingelsen forsvinner.');
M('au.ladder','Hvilket ladder-symbol er en normalt lukket (NC) kontakt?',['──|/|──','──| |──','──( )──','──(S)──'],0,'Skråstreken betyr «invertert» – kontakten leder når biten er 0.');
M('au.ladder','I en selvholdskrets: hva kobles i parallell med Start-knappen?',['Kontaktorens hjelpekontakt (NO)','Stopp-knappen (NC)','Motorvernet','Kontaktorspolen'],0,'Hjelpekontakten «tar over» etter Start og holder spolen trukket.');

/* =====================================================================
   ELEKTRO kap. 1–9 (fra formelsamlingen, 22.11.2026)
   ===================================================================== */
const SQ2=Math.SQRT2, MU0=4*PI*1e-7, EPS0=8.854e-12;

/* ---------- 1 Strøm, ladning, spenning, måling ---------- */
F('el.grunn','Strøm og ladning','I = Q / t\n1 A = 1 C/s (coulomb per sekund)');
F('el.grunn','Spenning','U = W / Q\n1 V = 1 J/C');
F('el.grunn','Konduktans','G = 1 / R\nEnhet: siemens (S)');
F('el.grunn','Hvordan kobles amperemeter, voltmeter og ohmmeter?','Amperemeter: i serie (bryt kretsen)\nVoltmeter: parallelt\nOhmmeter: på spenningsløs komponent, minst én leder frakoblet');
F('el.grunn','Teknisk strømretning vs. elektronstrøm','Teknisk: fra + til −\nElektronene: fra − til +');
F('el.grunn','Elementærladningen','e = 1,602 · 10⁻¹⁹ C\n1 C ≈ 6,24 · 10¹⁸ elektroner');
C('el.grunn',()=>{const Q=rnd(2,60,2),t=rnd(1,20,1),I=Q/t;return{q:`En ladning på <b>${Q} C</b> passerer et tverrsnitt på <b>${t} s</b>. Hvor stor er strømmen?`,ans:I,unit:'A',steps:['I = Q / t',`I = ${Q} / ${t} = <b>${fm(I)} A</b>`]}});
C('el.grunn',()=>{const I=rnd(0.5,10,0.5),m=rnd(1,30,1),Q=I*m*60;return{q:`Det går <b>${fm(I)} A</b> i <b>${m} min</b>. Hvor stor ladning har passert?`,ans:Q,unit:'C',steps:['Q = I · t  (t i sekunder!)',`Q = ${fm(I)} · ${m*60} s = <b>${fm(Q)} C</b>`]}});
C('el.grunn',()=>{const R=pick([2,4,5,8,10,20,25,40,50,100,200,500]),G=1/R;return{q:`Hva er konduktansen til en motstand på <b>${R} Ω</b>?`,ans:G,unit:'S',steps:['G = 1 / R',`G = 1 / ${R} = <b>${fm(G)} S</b>`]}});
C('el.grunn',()=>{const W=rnd(10,500,10),Q=rnd(2,50,2),U=W/Q;return{q:`Det kreves <b>${W} J</b> for å flytte <b>${Q} C</b> mellom to punkter. Hva er spenningen?`,ans:U,unit:'V',steps:['U = W / Q',`U = ${W} / ${Q} = <b>${fm(U)} V</b>`]}});
M('el.grunn','Hvordan kobles et amperemeter?',['I serie med lasten','Parallelt med lasten','Over spenningskilden','Mot jord'],0,'Strømmen må gå gjennom instrumentet – bryt kretsen og koble i serie.');

/* ---------- 1 Lederresistans og temperatur ---------- */
F('el.leder','Lederresistans','R = ρ · l / A\nρ i Ω·mm²/m, l i m, A i mm²');
F('el.leder','Kabelresistans – hvilken lengde?','Strømmen går tur og retur:\nl = 2 × kabellengden');
F('el.leder','Resistans ved ny temperatur','Rv = Rk · [1 + α · (tv − tk)]\nΔR = Rk · α · (tv − tk)');
F('el.leder','Resistivitet og α for kobber og aluminium','Kobber: ρ ≈ 0,0175 Ω·mm²/m\nAluminium: ρ ≈ 0,028 Ω·mm²/m\nα ≈ 0,0039 1/°C for begge');
F('el.leder','Hva skjer med resistansen i halvledere og kull når de blir varme?','Den synker – negativ temperaturkoeffisient (NTC).\nMetaller: øker (PTC).');
F('el.leder','Kobber uten tabell','R2 / R1 = (234,5 + t2) / (234,5 + t1)');
F('el.leder','Omregning av resistivitet','1 Ω·m = 10⁶ Ω·mm²/m\nKobber: 0,0175 Ω·mm²/m = 1,75 · 10⁻⁸ Ω·m');
C('el.leder',()=>{const L=rnd(10,100,5),A=pick([1.5,2.5,4,6,10,16]),R=0.0175*2*L/A;return{q:`En kobberkabel er <b>${L} m</b> lang med tverrsnitt <b>${fm(A)} mm²</b>. Hva er resistansen tur/retur? (ρ = 0,0175)`,ans:R,unit:'Ω',steps:['R = ρ · l / A, med l = 2 × kabellengden',`R = 0,0175 · ${2*L} / ${fm(A)} = <b>${fm(R)} Ω</b>`]}});
C('el.leder',()=>{const L=rnd(20,200,10),A=pick([16,25,35,50,70]),R=0.028*2*L/A;return{q:`En aluminiumskabel er <b>${L} m</b> lang med tverrsnitt <b>${A} mm²</b>. Hva er resistansen tur/retur? (ρ = 0,028)`,ans:R,unit:'Ω',steps:['R = ρ · l / A, l = 2 × kabellengden',`R = 0,028 · ${2*L} / ${A} = <b>${fm(R)} Ω</b>`]}});
C('el.leder',()=>{const Rk=rnd(5,50,1),tv=rnd(40,120,10),Rv=Rk*(1+0.0039*(tv-20));return{q:`En kobbervikling har <b>${Rk} Ω</b> ved 20 °C. Hva er resistansen ved <b>${tv} °C</b>? (α = 0,0039)`,ans:Rv,unit:'Ω',steps:['Rv = Rk · [1 + α · (tv − tk)]',`Rv = ${Rk} · [1 + 0,0039 · (${tv} − 20)] = <b>${fm(Rv)} Ω</b>`]}});
C('el.leder',()=>{const L=rnd(15,60,5),A=pick([1.5,2.5]),I=pick([10,13,16]),R=0.0175*2*L/A,dU=I*R;return{q:`En kurs med <b>${L} m</b> kobberkabel, <b>${fm(A)} mm²</b>, belastes med <b>${I} A</b>. Hvor stort er spenningsfallet?`,ans:dU,unit:'V',steps:[`R = 0,0175 · ${2*L} / ${fm(A)} = ${fm(R)} Ω`,`ΔU = I · R = ${I} · ${fm(R)} = <b>${fm(dU)} V</b>`,`(${fm(100*dU/230,2)} % av 230 V)`]}});
C('el.leder',()=>{const R1=rnd(10,40,1),t2=rnd(50,100,5),R2=R1*(234.5+t2)/(234.5+20);return{q:`En kobberspole har <b>${R1} Ω</b> ved 20 °C. Hva blir resistansen ved <b>${t2} °C</b>? Bruk 234,5-regelen.`,ans:R2,unit:'Ω',steps:['R2 = R1 · (234,5 + t2) / (234,5 + t1)',`R2 = ${R1} · ${fm(234.5+t2)} / 254,5 = <b>${fm(R2)} Ω</b>`]}});
M('el.leder','En kurs er 25 m lang. Hvilken lengde setter du inn i R = ρ·l/A?',['50 m','25 m','12,5 m','25 m · √3'],0,'Strømmen går både tur og retur, så l = 2 × kabellengden.');

/* ---------- 2 Kirchhoff, spennings- og strømdeler ---------- */
F('el.deler',"Kirchhoffs 1. lov",'Summen av strømmene inn i et knutepunkt = summen ut\nI = I1 + I2 + I3 + …');
F('el.deler',"Kirchhoffs 2. lov",'Summen av delspenningene = kildespenningen\nU = U1 + U2 + U3 + …');
F('el.deler','Spenningsdeler','U1 = U · R1 / (R1 + R2)');
F('el.deler','Strømdeler (to greiner)','I1 = I · R2 / (R1 + R2)\nNB: den ANDRE motstanden står i telleren');
F('el.deler','n like motstander i parallell','R = R1 / n');
F('el.deler','Belastet spenningsdeler','Lasten ligger parallelt med R2 → spenningen synker.\nRp = R2·RL/(R2 + RL), U2 = U · Rp / (R1 + Rp)');
C('el.deler',()=>{const U=pick([12,24,48,100,230]),R1=rnd(1,20,1),R2=rnd(1,20,1),U1=U*R1/(R1+R2);return{q:`<b>${R1} Ω</b> og <b>${R2} Ω</b> står i serie på <b>${U} V</b>. Hva er spenningen over ${R1} Ω-motstanden?`,ans:U1,unit:'V',steps:['U1 = U · R1 / (R1 + R2)',`U1 = ${U} · ${R1} / ${R1+R2} = <b>${fm(U1)} V</b>`]}});
C('el.deler',()=>{const I=rnd(1,10,0.5),R1=rnd(2,30,1),R2=rnd(2,30,1),I1=I*R2/(R1+R2);return{q:`<b>${fm(I)} A</b> deler seg i to greiner: <b>R1 = ${R1} Ω</b> og <b>R2 = ${R2} Ω</b>. Hvor stor strøm går gjennom R1?`,ans:I1,unit:'A',steps:['I1 = I · R2 / (R1 + R2)  – R2 i telleren!',`I1 = ${fm(I)} · ${R2} / ${R1+R2} = <b>${fm(I1)} A</b>`]}});
C('el.deler',()=>{const R=pick([10,20,30,40,60,100,120]),n=rnd(2,6,1),Rt=R/n;return{q:`<b>${n}</b> like motstander på <b>${R} Ω</b> står i parallell. Hva er total resistans?`,ans:Rt,unit:'Ω',steps:['R = R1 / n',`R = ${R} / ${n} = <b>${fm(Rt)} Ω</b>`]}});
C('el.deler',()=>{const U=pick([24,100,230]),R1=rnd(5,50,5),R2=rnd(5,50,5),RL=rnd(5,100,5),Rp=R2*RL/(R2+RL),U2=U*Rp/(R1+Rp);return{q:`Spenningsdeler: <b>R1 = ${R1} Ω</b>, <b>R2 = ${R2} Ω</b> på <b>${U} V</b>. En last på <b>${RL} Ω</b> kobles over R2. Hva blir spenningen over lasten?`,ans:U2,unit:'V',steps:[`Rp = R2 · RL / (R2 + RL) = ${R2}·${RL}/${R2+RL} = ${fm(Rp)} Ω`,`U2 = U · Rp / (R1 + Rp) = ${U} · ${fm(Rp)} / ${fm(R1+Rp)} = <b>${fm(U2)} V</b>`,`(Ubelastet: ${fm(U*R2/(R1+R2))} V)`]}});
C('el.deler',()=>{const I1=rnd(0.5,5,0.5),I2=rnd(0.5,5,0.5),I3=rnd(0.5,5,0.5),I=I1+I2+I3;return{q:`Tre greiner fører <b>${fm(I1)} A</b>, <b>${fm(I2)} A</b> og <b>${fm(I3)} A</b> ut fra et knutepunkt. Hvor stor strøm går inn?`,ans:I,unit:'A',steps:["Kirchhoffs 1. lov: inn = ut",`I = ${fm(I1)} + ${fm(I2)} + ${fm(I3)} = <b>${fm(I)} A</b>`]}});
M('el.deler','Hvilken formel gir strømmen i grein 1 når to greiner står i parallell?',['I1 = I · R2 / (R1 + R2)','I1 = I · R1 / (R1 + R2)','I1 = U · R1 / (R1 + R2)','I1 = I / 2'],0,'Strømmen tar helst den letteste veien – derfor står den ANDRE motstanden i telleren.');

/* ---------- 3 Spenningskilder ---------- */
F('el.kilde','Klemmespenning','Uk = E − I · Ri = I · Ry\nE = ems (uten last), Ri = indre resistans');
F('el.kilde','Kortslutningsstrøm','Ik = E / Ri');
F('el.kilde','Ohms lov for hele kretsen','I = E / (Ri + Ry)');
F('el.kilde','Celler i serie','E = E1 + E2 + …\nRi = Ri1 + Ri2 + …');
F('el.kilde','n like celler i parallell','E = E1 (samme)\nRi = Rk / n\nKrever lik spenning – ellers går det strøm rundt mellom cellene');
C('el.kilde',()=>{const E=pick([6,12,24]),Ri=pick([0.02,0.05,0.1,0.2,0.5]),I=rnd(2,40,2),Uk=E-I*Ri;return Uk<=0?{q:'Et 12 V-batteri med Ri = 0,1 Ω leverer 20 A. Hva er klemmespenningen?',ans:10,unit:'V',steps:['Uk = E − I · Ri','Uk = 12 − 20 · 0,1 = <b>10 V</b>']}:{q:`Et <b>${E} V</b>-batteri med indre resistans <b>${fm(Ri)} Ω</b> leverer <b>${I} A</b>. Hva er klemmespenningen?`,ans:Uk,unit:'V',steps:['Uk = E − I · Ri',`Uk = ${E} − ${I} · ${fm(Ri)} = <b>${fm(Uk)} V</b>`]}});
C('el.kilde',()=>{const E=pick([1.5,6,12,24]),Ri=pick([0.01,0.02,0.05,0.1,0.2]),Ik=E/Ri;return{q:`En kilde har ems <b>${fm(E)} V</b> og indre resistans <b>${fm(Ri)} Ω</b>. Hva er kortslutningsstrømmen?`,ans:Ik,unit:'A',steps:['Ik = E / Ri',`Ik = ${fm(E)} / ${fm(Ri)} = <b>${fm(Ik)} A</b>`]}});
C('el.kilde',()=>{const E=pick([12,24,48]),Ri=pick([0.1,0.2,0.5,1]),Ry=rnd(2,40,1),I=E/(Ri+Ry);return{q:`En kilde på <b>${E} V</b> med <b>Ri = ${fm(Ri)} Ω</b> belastes med <b>${Ry} Ω</b>. Hvor stor strøm går det?`,ans:I,unit:'A',steps:['I = E / (Ri + Ry)',`I = ${E} / (${fm(Ri)} + ${Ry}) = <b>${fm(I)} A</b>`]}});
C('el.kilde',()=>{const n=rnd(2,8,1),Ri=pick([0.1,0.2,0.3]),Ry=rnd(2,20,1),E=1.5*n,R=n*Ri,I=E/(R+Ry);return{q:`<b>${n}</b> celler på 1,5 V med <b>${fm(Ri)} Ω</b> indre resistans hver kobles i serie og belastes med <b>${Ry} Ω</b>. Hvor stor blir strømmen?`,ans:I,unit:'A',steps:[`E = ${n} · 1,5 = ${fm(E)} V,  Ri = ${n} · ${fm(Ri)} = ${fm(R)} Ω`,`I = E / (Ri + Ry) = ${fm(E)} / ${fm(R+Ry)} = <b>${fm(I)} A</b>`]}});
C('el.kilde',()=>{const E=12,Uk=rnd(10,11.8,0.2),I=rnd(5,40,5),Ri=(E-Uk)/I;return{q:`Et 12 V-batteri gir <b>${fm(Uk)} V</b> på klemmene når det leverer <b>${I} A</b>. Hva er den indre resistansen?`,ans:Ri,unit:'Ω',steps:['Ri = (E − Uk) / I',`Ri = (12 − ${fm(Uk)}) / ${I} = <b>${fm(Ri)} Ω</b>`]}});

/* ---------- 3 Kombinerte kretser, Wheatstone, Thevenin/Norton ---------- */
F('el.nett','Kombinert krets – fremgangsmåte','Regn ut parallelldelene først, deretter serie.');
F('el.nett','Wheatstones bru i balanse','Rx / R2 = R3 / R4  →  Rx = R2 · R3 / R4');
F('el.nett','Thevenin – steg for steg','1. Fjern greinen R.\n2. Spenningen over bruddet = E.\n3. Kortslutt kildene, finn r sett inn i bruddet.\n4. I = E / (R + r)');
F('el.nett','Norton','Kortslutt greinen → Ik.\nFinn r som i Thevenin.\nI = Ik · r / (r + RL)\nOmregning: Ik = E/r, E = Ik·r');
F('el.nett','Superposisjon','Regn strømmen fra én kilde om gangen (de andre byttes med sin indre resistans), og legg sammen med fortegn.');
F('el.nett','Potensialforskjell','UAB = VA − VB (målt mot felles nullpunkt)');
C('el.nett',()=>{const R1=rnd(5,50,5),R2=rnd(10,100,10),R3=rnd(10,100,10),Rp=R2*R3/(R2+R3),Rt=R1+Rp;return{q:`<b>R1 = ${R1} Ω</b> står i serie med <b>R2 = ${R2} Ω</b> og <b>R3 = ${R3} Ω</b> i parallell. Hva er total resistans?`,ans:Rt,unit:'Ω',steps:['Parallelldelen først:',`R2 ∥ R3 = ${R2}·${R3}/(${R2}+${R3}) = ${fm(Rp)} Ω`,`Rtot = ${R1} + ${fm(Rp)} = <b>${fm(Rt)} Ω</b>`]}});
C('el.nett',()=>{const R2=rnd(100,1000,50),R3=rnd(100,1000,50),R4=rnd(100,1000,50),Rx=R2*R3/R4;return{q:`En Wheatstones bru er i balanse med <b>R2 = ${R2} Ω</b>, <b>R3 = ${R3} Ω</b> og <b>R4 = ${R4} Ω</b>. Hva er Rx?`,ans:Rx,unit:'Ω',steps:['Rx = R2 · R3 / R4',`Rx = ${R2} · ${R3} / ${R4} = <b>${fm(Rx)} Ω</b>`]}});
C('el.nett',()=>{const E=rnd(5,24,1),r=rnd(10,200,10),R=rnd(10,200,10),I=E/(R+r);return{q:`Thevenin-ekvivalenten har <b>E = ${E} V</b> og <b>r = ${r} Ω</b>. Hvor stor strøm går i en grein med <b>R = ${R} Ω</b>? Svar i mA.`,ans:I*1000,unit:'mA',steps:['I = E / (R + r)',`I = ${E} / (${R} + ${r}) = ${fm(I)} A = <b>${fm(I*1000)} mA</b>`]}});
C('el.nett',()=>{const U=pick([12,24,48]),R1=rnd(10,100,10),R2=rnd(10,100,10),RL=rnd(10,200,10),E=U*R2/(R1+R2),r=R1*R2/(R1+R2),I=E/(r+RL);return{q:`En kilde på <b>${U} V</b> med <b>R1 = ${R1} Ω</b> i serie og <b>R2 = ${R2} Ω</b> til jord. En last <b>RL = ${RL} Ω</b> kobles over R2. Finn strømmen i lasten med Thevenin. Svar i mA.`,ans:I*1000,unit:'mA',steps:[`E = spenning over bruddet = ${U} · ${R2}/(${R1}+${R2}) = ${fm(E)} V`,`r = R1 ∥ R2 = ${R1}·${R2}/(${R1}+${R2}) = ${fm(r)} Ω`,`I = E / (r + RL) = ${fm(E)} / ${fm(r+RL)} = <b>${fm(I*1000)} mA</b>`]}});
C('el.nett',()=>{const Ik=rnd(0.1,2,0.1),r=rnd(10,200,10),RL=rnd(10,200,10),I=Ik*r/(r+RL);return{q:`Norton-ekvivalenten har <b>Ik = ${fm(Ik)} A</b> og <b>r = ${r} Ω</b>. Hvor stor strøm går i <b>RL = ${RL} Ω</b>? Svar i mA.`,ans:I*1000,unit:'mA',steps:['I = Ik · r / (r + RL)  (strømdeler)',`I = ${fm(Ik)} · ${r} / ${r+RL} = <b>${fm(I*1000)} mA</b>`]}});
C('el.nett',()=>{const Ik=rnd(0.1,2,0.1),r=rnd(10,200,10),E=Ik*r;return{q:`En Norton-kilde har <b>Ik = ${fm(Ik)} A</b> og <b>r = ${r} Ω</b>. Hva er E i Thevenin-ekvivalenten?`,ans:E,unit:'V',steps:['E = Ik · r',`E = ${fm(Ik)} · ${r} = <b>${fm(E)} V</b>`]}});

/* ---------- 4 Effekt og energi ---------- */
F('el.energi','Energi','W = P · t = U · I · t\n1 J = 1 Ws, 1 kWh = 3,6 MJ');
F('el.energi','Virkningsgrad','η = Pnytte / Ptilført = W2 / W1');
F('el.energi','Varmemengde','W = c · m · (t2 − t1)\nVann: c ≈ 4,19 kJ/(kg·°C), 1 liter ≈ 1 kg');
F('el.energi','Maks effekt i last (effekttilpasning)','Ry = Ri gir Pmaks = E² / (4 · Ri)\nBare 50 % virkningsgrad – brukes i elektronikk, aldri i kraftnett');
F('el.energi','Strømtetthet','J = I / A   [A/mm²]');
F('el.energi','Effekttap i ledninger','Pt = I² · Rl');
F('el.energi','Wattmeter – kobling','Strømspolen i serie med lasten, spenningsspolen parallelt.');
F('el.energi','Tre måter varme transporteres','Varmeledning (faste stoffer)\nKonveksjon (luft/væske som strømmer)\nStråling (også gjennom vakuum)');
C('el.energi',()=>{const P=rnd(0.5,3,0.5),t=rnd(1,10,1),pr=pick([0.8,1,1.25,1.5,2]),k=P*t*pr;return{q:`En ovn på <b>${fm(P)} kW</b> står på i <b>${t} timer</b>. Strømprisen er <b>${fm(pr)} kr/kWh</b>. Hva koster det?`,ans:k,unit:'kr',steps:[`W = P · t = ${fm(P)} · ${t} = ${fm(P*t)} kWh`,`Kostnad = ${fm(P*t)} · ${fm(pr)} = <b>${fm(k)} kr</b>`]}});
C('el.energi',()=>{const kwh=rnd(1,50,1),MJ=kwh*3.6;return{q:`Hvor mange MJ er <b>${kwh} kWh</b>?`,ans:MJ,unit:'MJ',steps:['1 kWh = 3,6 MJ',`${kwh} · 3,6 = <b>${fm(MJ)} MJ</b>`]}});
C('el.energi',()=>{const Pt=rnd(1000,5000,100),eta=rnd(0.6,0.95,0.05),Pn=Pt*eta;return{q:`En motor tar opp <b>${Pt} W</b> og avgir <b>${fm(Pn)} W</b> på akselen. Hva er virkningsgraden i prosent?`,ans:eta*100,unit:'%',steps:['η = Pnytte / Ptilført',`η = ${fm(Pn)} / ${Pt} = ${fm(eta)} = <b>${fm(eta*100)} %</b>`]}});
C('el.energi',()=>{const l=rnd(1,5,0.5),t1=rnd(5,20,5),t2=pick([60,80,100]),P=rnd(1,3,0.5),eta=0.9,W=4.19*l*(t2-t1),tid=W/(P*eta)/60;return{q:`Hvor lang tid tar det å varme <b>${fm(l)} liter</b> vann fra <b>${t1} °C</b> til <b>${t2} °C</b> med en vannkoker på <b>${fm(P)} kW</b> og η = 0,9? Svar i minutter.`,ans:tid,unit:'min',steps:[`W = c · m · Δt = 4,19 · ${fm(l)} · ${t2-t1} = ${fm(W)} kJ`,`t = W / (P · η) = ${fm(W)} / (${fm(P)} · 0,9) = ${fm(W/(P*eta))} s`,`= <b>${fm(tid)} min</b>`]}});
C('el.energi',()=>{const E=pick([6,12,24]),Ri=pick([0.5,1,2,4,5]),P=E*E/(4*Ri);return{q:`En kilde har <b>E = ${E} V</b> og <b>Ri = ${fm(Ri)} Ω</b>. Hva er maksimal effekt den kan levere til en last?`,ans:P,unit:'W',steps:['Maks effekt når Ry = Ri:  Pmaks = E² / (4 · Ri)',`Pmaks = ${E}² / (4 · ${fm(Ri)}) = <b>${fm(P)} W</b>`]}});
C('el.energi',()=>{const I=pick([10,13,16,20,25,32]),A=pick([1.5,2.5,4,6]),J=I/A;return{q:`En leder på <b>${fm(A)} mm²</b> fører <b>${I} A</b>. Hva er strømtettheten?`,ans:J,unit:'A/mm²',steps:['J = I / A',`J = ${I} / ${fm(A)} = <b>${fm(J)} A/mm²</b>`]}});
C('el.energi',()=>{const L=rnd(10,50,5),A=pick([1.5,2.5]),I=pick([10,13,16]),R=0.0175*2*L/A,P=I*I*R;return{q:`En kurs har <b>${L} m</b> kobberkabel <b>${fm(A)} mm²</b> og belastes med <b>${I} A</b>. Hvor stort er effekttapet i kabelen?`,ans:P,unit:'W',steps:[`Rl = 0,0175 · ${2*L} / ${fm(A)} = ${fm(R)} Ω`,`Pt = I² · Rl = ${I}² · ${fm(R)} = <b>${fm(P)} W</b>`]}});

/* ---------- 5 Spoler og magnetiske kretser ---------- */
F('el.spole','Ohms lov for magnetiske kretser','Fm = Φ · Rm  (også skrevet Θ)\nFm = I · N = H · l');
F('el.spole','Reluktans','Rm = l / (µ · A)   [1/H = A/Wb]');
F('el.spole','Flukstetthet og permeabilitet','B = µ · H,  µ = µ₀ · µr\nµ₀ = 4π · 10⁻⁷ H/m');
F('el.spole','Induktans','L = µ · N² · A / l\nL = N² / Rm');
F('el.spole','Spoler i serie og parallell','Serie: L = L1 + L2 + …\nParallell: 1/L = 1/L1 + 1/L2 + …\n(gjelder når de ikke påvirker hverandre magnetisk)');
F('el.spole','Tidskonstant RL','τ = L / R\n63 % etter 1·τ, 95 % etter 3·τ, ~99 % etter 5·τ');
F('el.spole','Energi i spole','W = ½ · L · I²');
F('el.spole','Kraft på spole i felt','F = 2 · N · B · I · l  (to spolesider per vinding)');
F('el.spole','Kraft mellom parallelle ledere','F = µ · I1 · I2 · l / (2π · a)\nSamme retning: tiltrekning. Motsatt: frastøting.');
F('el.spole','Hva skjer når strømmen i en stor spole brytes raskt?','Høy indusert spenning og gnist over bryteren.\nSlukkes med motstand, kondensator eller frihjulsdiode over spolen.');
F('el.spole','Magnetisk hardt og bløtt materiale','Hardt: beholder magnetismen (permanentmagneter)\nBløtt: mister den (trafokjerner, reléer)\nRemanens = magnetisme som blir igjen');
F('el.spole','Fluks når feltet ikke står vinkelrett','Φ = B · A · cos α\nα = vinkel mellom feltlinjene og normalen til flaten');
F('el.spole','Hva betyr ⊗ og ⊙?','⊗ = strøm inn i papiret (bakenden av pila)\n⊙ = strøm ut av papiret (pilspissen)');
C('el.spole',()=>{const L=rnd(10,500,10),R=rnd(5,100,5),tau=L/R;return{q:`En spole på <b>${L} mH</b> med resistans <b>${R} Ω</b> kobles til likespenning. Hva er tidskonstanten? Svar i ms.`,ans:tau,unit:'ms',steps:['τ = L / R',`τ = ${fm(L/1000)} H / ${R} Ω = <b>${fm(tau)} ms</b>`,`Praktisk talt ferdig etter 5·τ = ${fm(5*tau)} ms`]}});
C('el.spole',()=>{const L=rnd(0.1,5,0.1),I=rnd(1,20,1),W=0.5*L*I*I;return{q:`Hvor mye energi er lagret i en spole på <b>${fm(L)} H</b> med strøm <b>${I} A</b>?`,ans:W,unit:'J',steps:['W = ½ · L · I²',`W = 0,5 · ${fm(L)} · ${I}² = <b>${fm(W)} J</b>`]}});
C('el.spole',()=>{const a=rnd(10,100,10),b=rnd(10,100,10),L=a*b/(a+b);return{q:`To spoler på <b>${a} mH</b> og <b>${b} mH</b> står i parallell (uten magnetisk kobling). Hva er total induktans?`,ans:L,unit:'mH',steps:['Som motstander i parallell: L = L1·L2 / (L1 + L2)',`L = ${a}·${b}/(${a}+${b}) = <b>${fm(L)} mH</b>`]}});
C('el.spole',()=>{const N=rnd(100,2000,100),I=rnd(0.5,5,0.5),Fm=N*I;return{q:`En spole med <b>${N} vindinger</b> fører <b>${fm(I)} A</b>. Hva er den magnetomotoriske kraften (mmk)?`,ans:Fm,unit:'A',steps:['Fm = I · N',`Fm = ${fm(I)} · ${N} = <b>${fm(Fm)} A</b>`]}});
C('el.spole',()=>{const N=rnd(100,1000,50),Rm=pick([1e5,2e5,5e5,1e6,2e6]),L=N*N/Rm;return{q:`En spole har <b>${N} vindinger</b> på en kjerne med reluktans <b>${fm(Rm/1e5)}·10⁵ 1/H</b>. Hva er induktansen?`,ans:L,unit:'H',steps:['L = N² / Rm',`L = ${N}² / ${fm(Rm)} = <b>${fm(L)} H</b>`]}});
C('el.spole',()=>{const ur=rnd(200,2000,100),N=rnd(100,800,50),I=rnd(0.1,2,0.1),l=rnd(10,50,5),B=MU0*ur*N*I/(l/100);return{q:`En spole med jernkjerne (<b>µr = ${ur}</b>) har <b>${N} vindinger</b>, <b>${fm(I)} A</b> og middellengde <b>${l} cm</b>. Hva er flukstettheten B?`,ans:B,unit:'T',steps:['B = µ₀ · µr · N · I / l',`H = ${N} · ${fm(I)} / ${fm(l/100)} = ${fm(N*I/(l/100))} A/m`,`B = 4π·10⁻⁷ · ${ur} · ${fm(N*I/(l/100))} = <b>${fm(B)} T</b>`]}});
C('el.spole',()=>{const N=rnd(10,200,10),B=rnd(0.2,1.2,0.1),I=rnd(1,10,1),l=rnd(5,30,5),Fk=2*N*B*I*l/100;return{q:`En spole med <b>${N} vindinger</b> og aktiv lengde <b>${l} cm</b> per side fører <b>${I} A</b> i et felt på <b>${fm(B)} T</b>. Hva er kraften?`,ans:Fk,unit:'N',steps:['F = 2 · N · B · I · l',`F = 2 · ${N} · ${fm(B)} · ${I} · ${fm(l/100)} = <b>${fm(Fk)} N</b>`]}});
C('el.spole',()=>{const U=pick([12,24,48]),R=rnd(5,50,5),L=rnd(50,500,50),tau=L/1000/R,k=pick([1,2,3]),i=U/R*(1-Math.exp(-k));return{q:`En spole (<b>${L} mH</b>, <b>${R} Ω</b>) kobles til <b>${U} V</b> DC. Hvor stor er strømmen etter <b>${fm(tau*k*1000)} ms</b>?`,ans:i,unit:'A',steps:[`τ = L/R = ${fm(tau*1000)} ms → t = ${k}·τ`,`i = (U/R) · (1 − e^(−t/τ)) = ${fm(U/R)} · (1 − e^(−${k}))`,`= <b>${fm(i)} A</b>  (${[63.2,86.5,95][k-1]} % av sluttverdien)`]}});

/* ---------- 6 Elektrisk felt og ladning ---------- */
F('el.estat','Elektrisk feltstyrke','E = U / l   [V/m]');
F('el.estat','Kraft på ladning i felt','Fri ladning: F = E · Q\nMellom kondensatorplater: F = E · Q / 2');
F('el.estat',"Coulombs lov",'F = k · Q1 · Q2 / r²\nk ≈ 8,99 · 10⁹ Nm²/C²');
F('el.estat','Statisk elektrisitet offshore','Gnister kan antenne gass og støv → jording og potensialutjevning av tanker, rør og utstyr i Ex-områder.');
F('el.estat','Spissvirkning','Ladning samler seg og lekker ut ved spisser – derfor har lynavledere spiss og jordes med grov kobber uten skarpe knekker.');
C('el.estat',()=>{const U=rnd(500,10000,500),l=rnd(1,10,1),E=U/l;return{q:`Det er <b>${U} V</b> mellom to plater med <b>${l} mm</b> avstand. Hva er feltstyrken i V/mm?`,ans:E,unit:'V/mm',steps:['E = U / l',`E = ${U} / ${l} = <b>${fm(E)} V/mm</b>`]}});
C('el.estat',()=>{const E=rnd(100,1000,50),Q=rnd(1,50,1),Fk=E*1000*Q*1e-6;return{q:`En ladning på <b>${Q} µC</b> ligger i et felt på <b>${E} V/mm</b>. Hvor stor kraft virker på den?`,ans:Fk,unit:'N',steps:['F = E · Q  (SI: V/m og C)',`E = ${E}·10³ V/m, Q = ${Q}·10⁻⁶ C`,`F = <b>${fm(Fk)} N</b>`]}});
C('el.estat',()=>{const Q1=rnd(1,10,1),Q2=rnd(1,10,1),r=rnd(5,50,5),Fk=8.99e9*Q1*1e-6*Q2*1e-6/((r/100)**2);return{q:`To ladninger på <b>${Q1} µC</b> og <b>${Q2} µC</b> er <b>${r} cm</b> fra hverandre. Hvor stor er kraften mellom dem?`,ans:Fk,unit:'N',steps:['F = k · Q1 · Q2 / r²',`F = 8,99·10⁹ · ${Q1}·10⁻⁶ · ${Q2}·10⁻⁶ / ${fm(r/100)}²`,`= <b>${fm(Fk)} N</b>`]}});

/* ---------- 6 Kondensatorer ---------- */
F('el.kond','Kapasitans for platekondensator','C = ε · A / l = εr · ε₀ · A / l\nε₀ = 8,85 · 10⁻¹² F/m');
F('el.kond','Ladning','Q = C · U = I · t');
F('el.kond','Kondensatorer i parallell og serie','Parallell: Ctot = C1 + C2 + …\nSerie: 1/Ctot = 1/C1 + 1/C2 + …\n(motsatt av motstander!)');
F('el.kond','Hvilken kondensator får størst spenning i en seriekobling?','Den minste. Q er lik for alle: U1 = Q / C1');
F('el.kond','Tidskonstant RC og opplading','τ = R · C\n1τ: 63,2 %   2τ: 86,5 %   3τ: 95 %   5τ: 99,3 %');
F('el.kond','Spenning ved opp- og utlading','Opplading: uC = U · (1 − e^(−t/τ))\nUtlading: uC = U · e^(−t/τ)\nStrøm: i = (U/R) · e^(−t/τ)');
F('el.kond','Energi i kondensator','W = ½ · C · U²');
F('el.kond','Kode på små kondensatorer','Tre siffer = verdi i pF\n104 = 10·10⁴ pF = 100 nF\n472 = 4,7 nF');
F('el.kond','Kondensator på likespenning over tid','Når den er oppladet: brudd – ingen strøm etter ca. 5·τ.');
F('el.kond','Elektrolyttkondensator','Polarisert – feil polaritet kan få den til å eksplodere. Sjekk arbeidsspenningen.');
F('el.kond','Sikkerhet med store kondensatorer','Utlad dem før arbeid (frekvensomformere, kompenseringsanlegg) – de kan holde farlig spenning lenge.');
C('el.kond',()=>{const C0=rnd(1,100,1),U=pick([12,24,48,100,230]),Q=C0*U;return{q:`En kondensator på <b>${C0} µF</b> lades til <b>${U} V</b>. Hvor stor ladning har den? Svar i µC.`,ans:Q,unit:'µC',steps:['Q = C · U',`Q = ${C0} µF · ${U} V = <b>${fm(Q)} µC</b>`]}});
C('el.kond',()=>{const a=rnd(1,47,1),b=rnd(1,47,1),c=rnd(1,47,1),t=a+b+c;return{q:`<b>${a} µF</b>, <b>${b} µF</b> og <b>${c} µF</b> kobles i <b>parallell</b>. Hva er total kapasitans?`,ans:t,unit:'µF',steps:['Parallell: legg sammen',`Ctot = ${a} + ${b} + ${c} = <b>${t} µF</b>`]}});
C('el.kond',()=>{const a=rnd(2,50,1),b=rnd(2,50,1),c=rnd(2,50,1),t=1/(1/a+1/b+1/c);return{q:`<b>${a} µF</b>, <b>${b} µF</b> og <b>${c} µF</b> kobles i <b>serie</b>. Hva er total kapasitans?`,ans:t,unit:'µF',steps:['1/Ctot = 1/C1 + 1/C2 + 1/C3',`1/Ctot = 1/${a} + 1/${b} + 1/${c} = ${fm(1/t)}`,`Ctot = <b>${fm(t)} µF</b>`]}});
C('el.kond',()=>{const R=pick([1,2.2,4.7,10,22,47,100]),C0=pick([1,2.2,4.7,10,22,47,100]),tau=R*1000*C0*1e-6;return{q:`En kondensator på <b>${fm(C0)} µF</b> lades gjennom <b>${fm(R)} kΩ</b>. Hvor lang tid tar det før den er praktisk talt full (5·τ)? Svar i sekunder.`,ans:5*tau,unit:'s',steps:['τ = R · C',`τ = ${fm(R)}·10³ · ${fm(C0)}·10⁻⁶ = ${fm(tau)} s`,`5·τ = <b>${fm(5*tau)} s</b>`]}});
C('el.kond',()=>{const U=pick([12,24,100,230]),k=pick([1,2,3]),uc=U*(1-Math.exp(-k));return{q:`En kondensator lades opp fra 0 V mot <b>${U} V</b>. Hva er spenningen etter <b>${k}·τ</b>?`,ans:uc,unit:'V',steps:['uC = U · (1 − e^(−t/τ))',`uC = ${U} · (1 − e^(−${k})) = <b>${fm(uc)} V</b>  (${[63.2,86.5,95][k-1]} %)`]}});
C('el.kond',()=>{const U=pick([24,100,230,400]),k=pick([1,2,3]),uc=U*Math.exp(-k);return{q:`En kondensator ladet til <b>${U} V</b> lades ut gjennom en motstand. Hva er spenningen etter <b>${k}·τ</b>?`,ans:uc,unit:'V',steps:['uC = U · e^(−t/τ)',`uC = ${U} · e^(−${k}) = <b>${fm(uc)} V</b>  (${[36.8,13.5,5][k-1]} % igjen)`]}});
C('el.kond',()=>{const C0=pick([10,100,470,1000,2200,4700]),U=pick([25,50,100,400]),W=0.5*C0*1e-6*U*U;return{q:`Hvor mye energi er lagret i en kondensator på <b>${C0} µF</b> ladet til <b>${U} V</b>?`,ans:W,unit:'J',steps:['W = ½ · C · U²',`W = 0,5 · ${C0}·10⁻⁶ · ${U}² = <b>${fm(W)} J</b>`]}});
C('el.kond',()=>{const er=pick([1,2.2,5,6]),A=pick([0.01,0.05,0.1,0.2]),l=pick([0.5,1,2]),Cn=er*EPS0*A/(l/1000)*1e9;return{q:`En platekondensator har <b>εr = ${fm(er)}</b>, plateareal <b>${fm(A)} m²</b> og avstand <b>${fm(l)} mm</b>. Hva er kapasitansen i nF?`,ans:Cn,unit:'nF',steps:['C = εr · ε₀ · A / l',`C = ${fm(er)} · 8,85·10⁻¹² · ${fm(A)} / ${fm(l/1000)} = <b>${fm(Cn)} nF</b>`]}});
C('el.kond',()=>{const d1=rnd(1,9,1),d2=rnd(0,9,1),m=rnd(1,5,1),pF=(d1*10+d2)*Math.pow(10,m);return{q:`En kondensator er merket <b class="f">${d1}${d2}${m}</b>. Hva er verdien i nF?`,ans:pF/1000,unit:'nF',steps:['To første siffer · 10^(tredje siffer) = pF',`${d1}${d2} · 10${SUP(m)} = ${fm(pF)} pF = <b>${fm(pF/1000)} nF</b>`]}});
C('el.kond',()=>{const U=pick([24,100,230]),C1=rnd(1,20,1),C2=rnd(1,20,1),U1=U*C2/(C1+C2);return{q:`<b>C1 = ${C1} µF</b> og <b>C2 = ${C2} µF</b> står i serie på <b>${U} V</b> DC. Hva er spenningen over C1?`,ans:U1,unit:'V',steps:['Q er lik: U1 = U · C2 / (C1 + C2)  (den minste får mest)',`U1 = ${U} · ${C2} / ${C1+C2} = <b>${fm(U1)} V</b>`]}});

/* ---------- 7 Middelverdi, oscilloskop og fase ---------- */
F('el.ac7','Topp-til-topp','Upp = 2 · Um\nU = Upp / (2 · √2)');
F('el.ac7','Middelverdi (halv periode)','Umid = 2 · Um / π ≈ 0,637 · Um\nOver hel periode: 0 for ren sinus');
F('el.ac7','Formfaktor og toppfaktor (sinus)','Formfaktor = RMS / middel ≈ 1,11\nToppfaktor = topp / RMS ≈ 1,414');
F('el.ac7','Faseforskyvning fra tid','φ = 360° · Δt / T');
F('el.ac7','Bølgelengde','λ = v / f = v · T\nLys/radio: v = 3 · 10⁸ m/s');
F('el.ac7','Periodetid på oscilloskop','T = antall ruter × TIME/DIV\nOscilloskopet viser topp og topp-til-topp, ikke RMS');
F('el.ac7','Når viser et instrument riktig effektivverdi?','Vanlige instrumenter: bare ved ren sinus.\nForvrengt kurve (frekvensomformer, LED-driver): bruk True RMS.');
F('el.ac7','Kalkulator: RAD eller DEG?','u = Um · sin(ωt): ωt i radianer → RAD\nu = Um · sin α med α i grader → DEG');
F('el.ac7','Effekt i ren resistans','P = U · I (effektivverdier)\nToppeffekt Pm = Um · Im = 2 · P');
F('el.ac7','Effektivverdi av vilkårlig kurve','I = √((i1² + i2² + … + in²) / n)');
C('el.ac7',()=>{const Upp=rnd(10,1000,10),U=Upp/(2*SQ2);return{q:`Et oscilloskop viser <b>${Upp} V</b> topp-til-topp på en sinus. Hva er effektivverdien?`,ans:U,unit:'V',steps:['U = Upp / (2 · √2)',`U = ${Upp} / 2,828 = <b>${fm(U)} V</b>`]}});
C('el.ac7',()=>{const U=pick([12,24,110,230,400]),Um=U*SQ2,Umid=2*Um/PI;return{q:`Hva er middelverdien over en halv periode for en sinus med effektivverdi <b>${U} V</b>?`,ans:Umid,unit:'V',steps:[`Um = √2 · ${U} = ${fm(Um)} V`,`Umid = 2 · Um / π = <b>${fm(Umid)} V</b>`]}});
C('el.ac7',()=>{const f=pick([50,60]),T=1000/f,dt=rnd(0.5,T/2,0.5),ph=360*dt/T;return{q:`To kurver på <b>${f} Hz</b> er forskjøvet <b>${fm(dt)} ms</b>. Hva er faseforskyvningen i grader?`,ans:ph,unit:'°',steps:[`T = 1/${f} = ${fm(T)} ms`,`φ = 360° · Δt / T = 360 · ${fm(dt)} / ${fm(T)} = <b>${fm(ph)}°</b>`]}});
C('el.ac7',()=>{const f=pick([1,10,50,88,100,150,433,900]),l=3e8/(f*1e6);return{q:`Hva er bølgelengden for et radiosignal på <b>${f} MHz</b>?`,ans:l,unit:'m',steps:['λ = v / f',`λ = 3·10⁸ / ${f}·10⁶ = <b>${fm(l)} m</b>`]}});
C('el.ac7',()=>{const r=pick([2,4,5,8,10]),d=pick([0.5,1,2,2.5,5,10]),T=r*d,f=1000/T;return{q:`En periode på oscilloskopet er <b>${r} ruter</b> lang, og TIME/DIV står på <b>${fm(d)} ms</b>. Hva er frekvensen?`,ans:f,unit:'Hz',steps:[`T = ${r} · ${fm(d)} ms = ${fm(T)} ms`,`f = 1 / T = <b>${fm(f)} Hz</b>`]}});
C('el.ac7',()=>{const Im=rnd(2,20,1),t=rnd(0.5,4.5,0.5),i=Im*Math.sin(2*PI*50*t/1000);return{q:`En sinusstrøm har toppverdi <b>${Im} A</b> og 50 Hz. Hva er momentanverdien etter <b>${fm(t)} ms</b>?`,ans:i,unit:'A',steps:['i = Im · sin(ωt), kalkulator på RAD',`ωt = 2π · 50 · ${fm(t/1000)} = ${fm(2*PI*50*t/1000)} rad`,`i = ${Im} · sin(${fm(2*PI*50*t/1000)}) = <b>${fm(i)} A</b>`]}});
C('el.ac7',()=>{const v=[rnd(1,10,1),rnd(1,10,1),rnd(1,10,1),rnd(1,10,1)],I=Math.sqrt(v.reduce((s,x)=>s+x*x,0)/4);return{q:`Fire målinger av en strøm gir <b>${v.join(' A, ')} A</b>. Hva er effektivverdien (RMS)?`,ans:I,unit:'A',steps:['I = √((i1² + i2² + … + in²) / n)',`I = √((${v.map(x=>x+'²').join(' + ')}) / 4) = √(${v.reduce((s,x)=>s+x*x,0)}/4)`,`= <b>${fm(I)} A</b>`]}});

/* ---------- 8 Komplekse tall, delspenninger og resonans ---------- */
F('el.kompleks','Kompleks impedans','RL: Z = R + jXL\nRC: Z = R − jXC\nRLC: Z = R + j(XL − XC)');
F('el.kompleks','Absoluttverdi og vinkel','|a + jb| = √(a² + b²)\nφ = arctan(b / a)');
F('el.kompleks','Hva skjer når du ganger med j?','Vektoren dreies 90° mot urviseren.\nj² = −1');
F('el.kompleks','Multiplikasjon av komplekse tall','(a + jb)(c + jd) = (ac − bd) + j(ad + bc)');
F('el.kompleks','Divisjon av komplekse tall','(a + jb)/(c + jd) = [(ac + bd) + j(bc − ad)] / (c² + d²)\nNB: c² + d², ikke c² − d² (feil i boka s. 127)');
F('el.kompleks','Spenningstrekanten','RL: U = √(UR² + UL²)\nRLC: U = √(UR² + (UL − UC)²)\nAldri vanlig pluss!');
F('el.kompleks','Strømtrekant, parallell RL','I = √(IR² + IL²)');
F('el.kompleks','Resonansfrekvens','f₀ = 1 / (2π · √(L · C))');
F('el.kompleks','Delspenninger','UR = I · R, UL = I · XL, UC = I · XC');
F('el.kompleks','RC- og RL-ledd på firkantpuls','RC: over R → spisser (differensierer), over C → avrundet (integrerer)\nRL: omvendt – UL gir spisser, UR avrundet');
C('el.kompleks',()=>{const a=rnd(10,100,5),b=rnd(10,100,5),z=Math.hypot(a,b),ph=Math.atan(b/a)*DEG;return{q:`Hva er absoluttverdien av <b class="f">Z = ${a} + j${b} Ω</b>?`,ans:z,unit:'Ω',steps:['|Z| = √(a² + b²)',`|Z| = √(${a}² + ${b}²) = <b>${fm(z)} Ω</b>`,`(vinkel: arctan(${b}/${a}) = ${fm(ph)}°)`]}});
C('el.kompleks',()=>{const a=rnd(10,100,5),b=rnd(10,100,5),ph=Math.atan(b/a)*DEG;return{q:`Hva er vinkelen til <b class="f">Z = ${a} + j${b} Ω</b>?`,ans:ph,unit:'°',steps:['φ = arctan(b / a)',`φ = arctan(${b}/${a}) = <b>${fm(ph)}°</b>`]}});
C('el.kompleks',()=>{const R1=rnd(50,200,10),R2=rnd(1,20,1),X=rnd(10,60,5),R=R1+R2,z=Math.hypot(R,X);return{q:`En motstand på <b>${R1} Ω</b> står i serie med en spole <b class="f">${R2} + j${X} Ω</b>. Hva er total impedans |Z|?`,ans:z,unit:'Ω',steps:['Legg sammen realdel og imaginærdel hver for seg',`Z = (${R1} + ${R2}) + j${X} = ${R} + j${X}`,`|Z| = √(${R}² + ${X}²) = <b>${fm(z)} Ω</b>`]}});
C('el.kompleks',()=>{const UR=rnd(20,200,10),UL=rnd(20,200,10),U=Math.hypot(UR,UL);return{q:`I en RL-seriekrets måler du <b>UR = ${UR} V</b> og <b>UL = ${UL} V</b>. Hva er klemmespenningen?`,ans:U,unit:'V',steps:['U = √(UR² + UL²)  – ikke vanlig pluss!',`U = √(${UR}² + ${UL}²) = <b>${fm(U)} V</b>`,`(${UR} + ${UL} = ${UR+UL} V ville vært feil)`]}});
C('el.kompleks',()=>{const L=rnd(1,100,1),C0=rnd(1,100,1),f0=1/(2*PI*Math.sqrt(L*1e-3*C0*1e-6));return{q:`En seriekrets har <b>L = ${L} mH</b> og <b>C = ${C0} µF</b>. Hva er resonansfrekvensen?`,ans:f0,unit:'Hz',steps:['f₀ = 1 / (2π · √(L · C))',`f₀ = 1 / (2π · √(${fm(L/1000)} · ${C0}·10⁻⁶)) = <b>${fm(f0)} Hz</b>`]}});
C('el.kompleks',()=>{const R=rnd(5,20,1),XL=rnd(5,30,1),Z=Math.hypot(R,XL),U=pick([10,12,24]),I=U/Z;return{q:`En spole har trådresistans <b>R = ${R} Ω</b>. På <b>${U} V</b>, 50 Hz måler du <b>${fm(I,3)} A</b>. Hva er XL?`,ans:XL,unit:'Ω',steps:[`Z = U / I = ${U} / ${fm(I,3)} = ${fm(Z)} Ω`,`XL = √(Z² − R²) = √(${fm(Z)}² − ${R}²) = <b>${fm(XL)} Ω</b>`],tol:0.03}});
C('el.kompleks',()=>{const R=rnd(20,100,10),XL=rnd(20,100,10),U=230,Z=Math.hypot(R,XL),I=U/Z,UL=I*XL;return{q:`En RL-krets med <b>R = ${R} Ω</b> og <b>XL = ${XL} Ω</b> ligger på <b>230 V</b>. Hva er spenningen over spolen?`,ans:UL,unit:'V',steps:[`Z = √(${R}² + ${XL}²) = ${fm(Z)} Ω`,`I = 230 / ${fm(Z)} = ${fm(I)} A`,`UL = I · XL = ${fm(I)} · ${XL} = <b>${fm(UL)} V</b>`]}});
C('el.kompleks',()=>{const IR=rnd(1,10,0.5),IL=rnd(1,10,0.5),I=Math.hypot(IR,IL);return{q:`I en parallell RL-krets går det <b>${fm(IR)} A</b> i motstanden og <b>${fm(IL)} A</b> i spolen. Hva er totalstrømmen?`,ans:I,unit:'A',steps:['I = √(IR² + IL²)',`I = √(${fm(IR)}² + ${fm(IL)}²) = <b>${fm(I)} A</b>`]}});
C('el.kompleks',()=>{const a=rnd(1,9,1),b=rnd(1,9,1),c=rnd(1,9,1),d=rnd(1,9,1),re=a*c-b*d;return{q:`Regn ut <b class="f">(${a} + j${b})(${c} + j${d})</b>. Hva er <b>realdelen</b>?`,ans:re,unit:'',tol:0,steps:['(a + jb)(c + jd) = (ac − bd) + j(ad + bc)',`Realdel: ${a}·${c} − ${b}·${d} = <b>${re}</b>`,`Imaginærdel: ${a}·${d} + ${b}·${c} = ${a*d+b*c}`]}});
M('el.kompleks','Hva er (c + jd)(c − jd)?',['c² + d²','c² − d²','c² − j·d²','2cd'],0,'j² = −1, så −j²d² = +d². Boka s. 127 har feil her.');

/* ---------- 9 Generator (tillegg) ---------- */
F('el.gen','Generatorformel – to varianter','p = antall POLER: f = p · n / 120\np = antall POLPAR: f = p · n / 60\nSjekk hva boka/oppgaven mener med p!');
F('el.gen','Toppverdi for roterende spole','Em = N · B · A · ω\ne = Em · sin(ωt)');
F('el.gen','Generator under last','Lasten bestemmer strømmen. Økt last bremser drivmaskinen (f faller) og gir spenningsfall.\nGovernor holder frekvensen, AVR holder spenningen.');
F('el.gen','Turtall for 4-polet maskin ved 50 og 60 Hz','50 Hz: 1500 rpm\n60 Hz: 1800 rpm (mye brukt offshore)');
C('el.gen',()=>{const p=pick([2,4,6,8,10,12]),n=rnd(300,3600,100),f=p*n/120;return{q:`En generator med <b>${p} poler</b> går med <b>${n} rpm</b>. Hvilken frekvens gir den?`,ans:f,unit:'Hz',steps:['f = p · n / 120  (p = antall poler)',`f = ${p} · ${n} / 120 = <b>${fm(f)} Hz</b>`]}});
C('el.gen',()=>{const p=pick([2,4,6,8]),f=pick([50,60]),n=120*f/p;return{q:`Hvilket turtall må en <b>${p}-polet</b> generator ha for å gi <b>${f} Hz</b>?`,ans:n,unit:'rpm',steps:['n = 120 · f / p',`n = 120 · ${f} / ${p} = <b>${fm(n)} rpm</b>`]}});
C('el.gen',()=>{const N=rnd(50,500,50),B=rnd(0.2,1,0.1),A=rnd(0.01,0.05,0.01),f=50,Em=N*B*A*2*PI*f;return{q:`En spole med <b>${N} vindinger</b> og areal <b>${fm(A)} m²</b> roterer i et felt på <b>${fm(B)} T</b> med 50 Hz. Hva er toppverdien av indusert spenning?`,ans:Em,unit:'V',steps:['Em = N · B · A · ω,  ω = 2π · 50 = 314 rad/s',`Em = ${N} · ${fm(B)} · ${fm(A)} · 314,16 = <b>${fm(Em)} V</b>`]}});
M('el.gen','En oppgave sier «generator med 4 poler». Hvilken formel bruker du?',['f = p · n / 120','f = p · n / 60','f = n / p','f = 60 · p / n'],0,'p = antall poler → /120. Med polpar (2 polpar = 4 poler) blir det /60. Begge gir samme svar.');

/* ---------- Når bruker jeg hva? (fra formelsamlingen) ---------- */
const VELG=[
 ['Ladning og tid','I = Q / t'],['Bare motstand, AC eller DC','U = I · R'],['Resistans i en kabel','R = ρ · l / A (l = 2 × kabellengden)'],['Lederen blir varm eller kald','Rv = Rk · [1 + α · (tv − tk)]'],['To motstander i parallell','R = R1 · R2 / (R1 + R2)'],['Spenning over én motstand i serie','U1 = U · R1 / (R1 + R2)'],['Strøm i én grein i parallell','I1 = I · R2 / (R1 + R2)'],['Batteri som gir strøm','Uk = E − I · Ri'],['Kortslutning av en kilde','Ik = E / Ri'],['Strøm i én grein i et nettverk med kilder','I = E / (R + r)  (Thevenin)'],
 ['Effekt når du kjenner U og R','P = U² / R'],['Tap i kabel','Pt = I² · R'],['Strømregning','W = P · t, kostnad = W · pris'],['Varme opp vann','W = c · m · Δt'],
 ['Fluksen endrer seg (trafo, spole)','e = −N · ΔΦ / Δt'],['En leder som beveger seg i feltet','e = B · l · v'],['Strøm i leder i et felt (motor)','F = B · I · l'],['Kraft mellom to kabler','F = µ₀ · I1 · I2 · l / (2π · a)'],['Strømmen i en spole brytes','e = −L · ΔI / Δt'],['Spole kobles inn på DC','τ = L / R'],
 ['Feltstyrke mellom plater','E = U / l'],['Kapasitans fra plater og materiale','C = εr · ε₀ · A / l'],['Ladning i kondensator','Q = C · U'],['Kondensatorer i serie','1/Ctot = 1/C1 + 1/C2 + …'],['Hvor lang tid oppladingen tar','τ = R · C'],
 ['Målt verdi → toppverdi','Um = √2 · U'],['Topp-til-topp lest på oscilloskop','U = Upp / (2 · √2)'],['Periodetid fra oscilloskop','T = ruter × TIME/DIV'],['Verdien i et bestemt øyeblikk','i = Im · sin(ωt)'],['Tidsforskyvning mellom to kurver','φ = 360° · Δt / T'],['Bølgelengde for radio','λ = v / f'],
 ['Spole på AC','XL = 2π · f · L'],['Kondensator på AC','XC = 1 / (2π · f · C)'],['R og X i serie','Z = √(R² + X²)'],['Både XL og XC i serie','Z = √(R² + (XL − XC)²)'],['Spole med kjent R, målt U og I','XL = √(Z² − R²), Z = U/I'],['Målte delspenninger','U = √(UR² + UL²)'],['Vinkelen mellom U og I','cos φ = R / Z'],
 ['Generatorens frekvens (p = poler)','f = p · n / 120']
];
VELG.forEach(([sit,frm],idx)=>_add('el.velg',{type:'mc',ref:{k:sit,v:frm},gen:()=>{const others=shuffle(VELG.filter((_,j)=>j!==idx)).slice(0,3).map(r=>r[1]);return{q:`Når du har: <b>${esc(sit)}</b> – hvilken formel bruker du?`,opts:[frm,...others],correct:0,expl:`${esc(sit)} → ${esc(frm)}`};}}));

/* ---------- Lett å blande ---------- */
F('el.blande','Φ vs. B','Φ = fluks, Wb («hvor mye»)\nB = flukstetthet, T («hvor tett», per m²)');
F('el.blande','H vs. B','H = feltstyrke, A/m (årsaken)\nB = flukstetthet, T (virkningen)');
F('el.blande','L vs. XL','L = induktans, H (egenskap ved spolen)\nXL = reaktans, Ω (avhenger også av f)');
F('el.blande','H (henry) vs. H (feltstyrke)','H = henry: enhet for induktans L\nH = magnetisk feltstyrke: størrelse, A/m');
F('el.blande','R vs. Rm','R = resistans, Ω\nRm = reluktans, 1/H (magnetisk «motstand»)');
F('el.blande','U vs. Um vs. u','U = effektivverdi\nUm = toppverdi\nu = momentanverdi');
F('el.blande','W (watt) vs. W (energi)','W som enhet = watt (effekt)\nW som formeltegn = energi i joule\n1 Ws = 1 J');
F('el.blande','S, Q og P','S = VA (tilsynelatende)\nQ = VAr (reaktiv)\nP = W – bare P er «ekte» arbeid');
F('el.blande','ρ vs. R','ρ = resistivitet (materialet)\nR = resistans (hele lederen)');
F('el.blande','α (temperatur) vs. α (vinkel)','α = temperaturkoeffisient, 1/°C\nα = vinkel, f.eks. i Φ = B·A·cos α');
F('el.blande','E (ems) vs. Uk','E = ems, spenning uten last\nUk = klemmespenning, med last');
F('el.blande','E (elektrisk felt) vs. H (magnetisk felt)','E = elektrisk feltstyrke, V/m\nH = magnetisk feltstyrke, A/m');
F('el.blande','C (kapasitans) vs. C (coulomb)','C = kapasitans, farad (F)\nC = coulomb, enhet for ladning Q');
F('el.blande','ε vs. µ','ε = permittivitet (elektrisk felt)\nµ = permeabilitet (magnetisk felt)');
F('el.blande','Kondensatorer vs. motstander i serie/parallell','Kondensatorer i serie: regnes som motstander i parallell\nKondensatorer i parallell: legg sammen');
F('el.blande','Motorprinsipp vs. generatorprinsipp','Motor: strøm gir bevegelse (F = B·I·l)\nGenerator: bevegelse gir spenning (e = B·l·v)');
F('el.blande','+jXL vs. −jXC','+jXL: induktiv, +φ, U før I\n−jXC: kapasitiv, −φ, U etter I');
F('el.blande','Formfaktor vs. toppfaktor','Formfaktor = RMS / middel (1,11)\nToppfaktor = topp / RMS (1,41)');
F('el.blande','J (strømtetthet) vs. J (joule)','J = strømtetthet, A/mm²\nJ = joule, enhet for energi');
F('el.blande','f vs. ω','f = frekvens, Hz\nω = vinkelfrekvens, rad/s (= 2πf)');
M('el.blande','Hva er enheten for magnetisk flukstetthet B?',['tesla (T)','weber (Wb)','henry (H)','A/m'],0,'B = Φ/A → Wb/m² = T. Weber er fluks, henry er induktans, A/m er feltstyrke H.');
M('el.blande','Hva er enheten for reluktans Rm?',['1/H (A/Wb)','Ω','H','Wb'],0,'Rm = l/(µ·A). Den er magnetisk «motstand», men enheten er 1/H.');
M('el.blande','Kondensatorene 10 µF og 10 µF kobles i serie. Hva blir Ctot?',['5 µF','20 µF','10 µF','100 µF'],0,'Kondensatorer i serie regnes som motstander i parallell: 10·10/(10+10) = 5 µF.');

/* =====================================================================
   MATEMATIKK
   ===================================================================== */
const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a);
const sgn=n=>n<0?`− ${-n}`:`+ ${n}`;

/* ---------- Brøk og regnerekkefølge ---------- */
F('ma.brok','Regnerekkefølge','1. Parenteser\n2. Potenser og røtter\n3. Ganging og deling\n4. Pluss og minus');
F('ma.brok','Legge sammen brøker','Finn fellesnevner:\na/b + c/d = (a·d + c·b) / (b·d)');
F('ma.brok','Gange og dele brøker','Gange: teller · teller / nevner · nevner\nDele: gang med den omvendte brøken\n(a/b) : (c/d) = (a/b) · (d/c)');
C('ma.brok',()=>{const a=rnd(1,5),b=rnd(2,9),c=rnd(1,5),d=rnd(2,9),v=a/b+c/d,n=a*d+c*b,m=b*d,g=gcd(n,m);return{q:`Regn ut <b class="f">${a}/${b} + ${c}/${d}</b>. Svar som desimaltall.`,ans:v,unit:'',steps:[`Fellesnevner: ${b} · ${d} = ${m}`,`${a*d}/${m} + ${c*b}/${m} = ${n}/${m}${g>1?` = ${n/g}/${m/g}`:''}`,`= <b>${fm(v)}</b>`]}});
C('ma.brok',()=>{const a=rnd(1,6),b=rnd(2,9),c=rnd(1,6),d=rnd(2,9),v=(a/b)/(c/d);return{q:`Regn ut <b class="f">(${a}/${b}) : (${c}/${d})</b>. Svar som desimaltall.`,ans:v,unit:'',steps:['Gang med den omvendte brøken',`(${a}/${b}) · (${d}/${c}) = ${a*d}/${b*c}`,`= <b>${fm(v)}</b>`]}});
C('ma.brok',()=>{const a=rnd(2,9),b=rnd(2,6),c=rnd(1,9),d=rnd(2,4);const r=a+b*Math.pow(c,d);return{q:`Regn ut <b class="f">${a} + ${b} · ${c}${d===2?'²':d===3?'³':'⁴'}</b>`,ans:r,unit:'',tol:0,steps:[`Potens først: ${c}${d===2?'²':d===3?'³':'⁴'} = ${Math.pow(c,d)}`,`Så ganging: ${b} · ${Math.pow(c,d)} = ${b*Math.pow(c,d)}`,`Til slutt pluss: ${a} + ${b*Math.pow(c,d)} = <b>${r}</b>`]}});

/* ---------- Potenser og prefikser ---------- */
F('ma.pot','Potensregler','aᵐ · aⁿ = aᵐ⁺ⁿ\naᵐ / aⁿ = aᵐ⁻ⁿ\n(aᵐ)ⁿ = aᵐ·ⁿ\na⁻ⁿ = 1 / aⁿ\na⁰ = 1');
F('ma.pot','SI-prefikser (store)','k (kilo) = 10³\nM (mega) = 10⁶\nG (giga) = 10⁹');
F('ma.pot','SI-prefikser (små)','m (milli) = 10⁻³\nµ (mikro) = 10⁻⁶\nn (nano) = 10⁻⁹\np (piko) = 10⁻¹²');
F('ma.pot','Standardform','Tall skrives som a · 10ⁿ der 1 ≤ a < 10\nEks: 0,00470 = 4,7 · 10⁻³');
const SUP=n=>String(n).replace(/-/g,'⁻').replace(/\d/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
C('ma.pot',()=>{const [v,p,e,unit]=pick([[rnd(10,990,10),'µF',-6,'F'],[rnd(1,99,1),'mH',-3,'H'],[rnd(1,47,1),'kΩ',3,'Ω'],[rnd(10,900,10),'nF',-9,'F'],[rnd(1,9,0.5),'MW',6,'W'],[rnd(5,500,5),'mA',-3,'A']]);const ans=v*Math.pow(10,e);return{q:`Gjør om <b>${fm(v)} ${p}</b> til <b>${unit}</b>.`,ans,unit,steps:[`${p[0]} = 10${SUP(e)}`,`${fm(v)} · 10${SUP(e)} = <b>${fm(ans)} ${unit}</b>`]}});
C('ma.pot',()=>{const a=rnd(1,9,1),b=rnd(1,9,1),m=rnd(-4,6,1),n=rnd(-6,4,1),ans=a*b*Math.pow(10,m+n);return{q:`Regn ut <b class="f">${a} · 10${SUP(m)} · ${b} · 10${SUP(n)}</b>. Svar som vanlig tall.`,ans,unit:'',steps:['Gang tallene for seg og tierpotensene for seg (legg sammen eksponentene)',`${a} · ${b} = ${a*b},  10${SUP(m)} · 10${SUP(n)} = 10${SUP(m+n)}`,`${a*b} · 10${SUP(m+n)} = <b>${fm(ans)}</b>`]}});
C('ma.pot',()=>{const e=rnd(-6,6,1),a=rnd(1.1,9.9,0.1),v=a*Math.pow(10,e);return{q:`Skriv <b class="f">${fm(v,6)}</b> på standardform a · 10ⁿ. Hva er <b>n</b>?`,ans:e,unit:'',tol:0,steps:[`Flytt kommaet til det står ett siffer foran: ${fm(a)}`,`${fm(v,6)} = ${fm(a)} · 10${SUP(e)} → n = <b>${e}</b>`]}});
M('ma.pot','Hva er 10³ · 10⁻⁵ ?',['10⁻²','10⁻¹⁵','10⁸','10²'],0,'Like grunntall: legg sammen eksponentene. 3 + (−5) = −2.');

/* ---------- Likninger ---------- */
F('ma.likn','Grunnregel for likninger','Det du gjør på den ene siden, må du gjøre på den andre.\nSamle x-ene på én side og tallene på den andre.');
C('ma.likn',()=>{const x=rnd(-9,12,1),a=pick([2,3,4,5,6,7,8]),b=rnd(-20,20,1),c=a*x+b;return{q:`Løs likningen <b class="f">${a}x ${sgn(b)} = ${c}</b>`,ans:x,unit:'',tol:0,steps:[`Flytt ${b}: ${a}x = ${c} ${b<0?'+ '+(-b):'− '+b} = ${c-b}`,`Del på ${a}: x = ${c-b}/${a} = <b>${x}</b>`]}});
C('ma.likn',()=>{const x=rnd(-8,10,1);let a=rnd(3,9,1),c=rnd(1,a-1,1);const b=rnd(-15,15,1),d=(a-c)*x+b;return{q:`Løs likningen <b class="f">${a}x ${sgn(b)} = ${c}x ${sgn(d)}</b>`,ans:x,unit:'',tol:0,steps:[`Samle x på venstre side: ${a}x − ${c}x = ${d} − (${b})`,`${a-c}x = ${d-b}`,`x = ${d-b}/${a-c} = <b>${x}</b>`]}});
C('ma.likn',()=>{const a=pick([2,3,4,5]),b=rnd(1,8,1),c=rnd(2,6,1),x=c*a-b;return{q:`Løs likningen <b class="f">(x + ${b}) / ${a} = ${fm(c)}</b>`,ans:x,unit:'',tol:0,steps:[`Gang begge sider med ${a}: x + ${b} = ${fm(c*a)}`,`x = ${fm(c*a)} − ${b} = <b>${x}</b>`]}});

/* ---------- Formelomforming ---------- */
F('ma.snu','Slik snur du en formel','1. Finn bokstaven du skal ha alene.\n2. Fjern det som står sammen med den – i motsatt rekkefølge av hvordan den ble regnet.\n3. Ganging ↔ deling, pluss ↔ minus, kvadrat ↔ kvadratrot.');
M('ma.snu','Snu U = R · I slik at du får I alene.',['I = U / R','I = U · R','I = R / U','I = U − R'],0,'Del begge sider på R.');
M('ma.snu','Snu P = I² · R slik at du får I alene.',['I = √(P / R)','I = P / R²','I = √P · R','I = P / (2R)'],0,'Del på R → I² = P/R, så ta kvadratroten.');
M('ma.snu','Snu XL = 2π · f · L slik at du får L alene.',['L = XL / (2π · f)','L = 2π · f / XL','L = XL · 2π · f','L = XL − 2π · f'],0,'Del begge sider på 2π·f.');
M('ma.snu','Snu f = p · n / 60 slik at du får n alene.',['n = 60 · f / p','n = f · p / 60','n = 60 / (f · p)','n = p / (60 · f)'],0,'Gang med 60 og del på p.');
M('ma.snu','Snu Z = √(R² + X²) slik at du får X alene.',['X = √(Z² − R²)','X = Z − R','X = √(Z − R)','X = Z² − R²'],0,'Kvadrer begge sider: Z² = R² + X² → X² = Z² − R² → ta roten.');
M('ma.snu','Snu XC = 1 / (2π · f · C) slik at du får C alene.',['C = 1 / (2π · f · XC)','C = 2π · f · XC','C = XC / (2π · f)','C = 2π · f / XC'],0,'Bytt plass på XC og C – begge står i hver sin «nevner».');
M('ma.snu','Snu P = U² / R slik at du får U alene.',['U = √(P · R)','U = P · R','U = √(P / R)','U = P / R²'],0,'Gang med R → U² = P·R, så ta kvadratroten.');

/* ---------- Lineære funksjoner ---------- */
F('ma.lin','Lineær funksjon','y = a·x + b\na = stigningstall, b = konstantledd (der grafen krysser y-aksen)');
F('ma.lin','Stigningstall mellom to punkter','a = (y₂ − y₁) / (x₂ − x₁) = Δy / Δx');
F('ma.lin','Nullpunkt for y = ax + b','Sett y = 0: x = −b / a');
C('ma.lin',()=>{const a=pick([-3,-2,-1,1,2,3,4,0.5]),x1=rnd(-4,3,1),dx=rnd(1,5,1),x2=x1+dx,b=rnd(-5,5,1),y1=a*x1+b,y2=a*x2+b;return{q:`En rett linje går gjennom <b class="f">(${x1}, ${fm(y1)})</b> og <b class="f">(${x2}, ${fm(y2)})</b>. Hva er stigningstallet?`,ans:a,unit:'',steps:['a = (y₂ − y₁) / (x₂ − x₁)',`a = (${fm(y2)} − ${fm(y1)}) / (${x2} − ${x1}) = ${fm(y2-y1)} / ${dx} = <b>${fm(a)}</b>`]}});
C('ma.lin',()=>{const a=rnd(-4,5,0.5)||2,b=rnd(-10,10,1),x=rnd(-5,8,1),y=a*x+b;return{q:`Gitt <b class="f">y = ${fm(a)}x ${sgn(b)}</b>. Hva er y når x = ${x}?`,ans:y,unit:'',steps:[`y = ${fm(a)} · ${x} ${sgn(b)} = <b>${fm(y)}</b>`]}});
C('ma.lin',()=>{const a=pick([-4,-2,-1,1,2,3,4,5]),x0=rnd(-6,6,1),b=-a*x0;return{q:`Hvor krysser <b class="f">y = ${a}x ${sgn(b)}</b> x-aksen? Oppgi x.`,ans:x0,unit:'',tol:0,steps:['Sett y = 0 → x = −b / a',`x = −(${b}) / ${a} = <b>${x0}</b>`]}});
C('ma.lin',()=>{const f=rnd(200,800,50),v=rnd(10,40,5),t=rnd(2,10,1),k=f+v*t;return{q:`En elektriker tar <b>${f} kr</b> i oppmøte og <b>${v*10} kr</b> per time. Hva koster en jobb på <b>${t} timer</b>?`,ans:f+v*10*t,unit:'kr',tol:0,steps:[`y = ${v*10}x + ${f}`,`y = ${v*10} · ${t} + ${f} = <b>${f+v*10*t} kr</b>`]}});

/* ---------- Andregradslikninger ---------- */
F('ma.andre','abc-formelen','ax² + bx + c = 0\nx = (−b ± √(b² − 4ac)) / (2a)');
F('ma.andre','Diskriminanten D = b² − 4ac','D > 0: to løsninger\nD = 0: én løsning\nD < 0: ingen (reelle) løsninger');
C('ma.andre',()=>{let r1=rnd(-7,6,1),r2=rnd(-6,8,1);if(r1===r2)r2++;const b=-(r1+r2),c=r1*r2,big=Math.max(r1,r2),D=b*b-4*c;return{q:`Løs <b class="f">x² ${sgn(b)}x ${sgn(c)} = 0</b>. Oppgi den <b>største</b> løsningen.`,ans:big,unit:'',tol:0,steps:[`a = 1, b = ${b}, c = ${c}`,`D = b² − 4ac = ${b*b} − ${4*c} = ${D}`,`x = (${-b} ± √${D}) / 2 = (${-b} ± ${Math.sqrt(D)}) / 2`,`x = ${Math.min(r1,r2)} eller x = <b>${big}</b>`]}});
C('ma.andre',()=>{const a=pick([1,2,3]),b=rnd(-8,8,1),c=rnd(-10,10,1),D=b*b-4*a*c;return{q:`Hva er diskriminanten til <b class="f">${a===1?'':a}x² ${sgn(b)}x ${sgn(c)} = 0</b>?`,ans:D,unit:'',tol:0,steps:['D = b² − 4ac',`D = (${b})² − 4 · ${a} · (${c}) = <b>${D}</b>`,D>0?'D > 0 → to løsninger':D===0?'D = 0 → én løsning':'D < 0 → ingen reelle løsninger']}});

/* ---------- Rettvinklede trekanter ---------- */
F('ma.rett','Pythagoras','c² = a² + b²\n(c er hypotenusen – siden motsatt den rette vinkelen)');
F('ma.rett','SOH CAH TOA','sin v = motstående / hypotenus\ncos v = hosliggende / hypotenus\ntan v = motstående / hosliggende');
F('ma.rett','Finne vinkelen når du kjenner sidene','v = sin⁻¹(mot/hyp) = cos⁻¹(hos/hyp) = tan⁻¹(mot/hos)\nKalkulatoren må stå i grader (DEG)!');
F('ma.rett','Koblingen til elektro','Impedanstrekanten: Z = hypotenus, R = hosliggende, X = motstående\ncos φ = R/Z, tan φ = X/R');
C('ma.rett',()=>{const a=rnd(3,30,1),b=rnd(3,30,1),c=Math.hypot(a,b);return{q:`En rettvinklet trekant har kateter <b>${a} cm</b> og <b>${b} cm</b>. Hvor lang er hypotenusen?`,ans:c,unit:'cm',steps:['c = √(a² + b²)',`c = √(${a*a} + ${b*b}) = <b>${fm(c)} cm</b>`]}});
C('ma.rett',()=>{const c=rnd(10,40,1),a=rnd(3,c-2,1),b=Math.sqrt(c*c-a*a);return{q:`Hypotenusen er <b>${c} m</b> og den ene kateten er <b>${a} m</b>. Hvor lang er den andre kateten?`,ans:b,unit:'m',steps:['b = √(c² − a²)',`b = √(${c*c} − ${a*a}) = <b>${fm(b)} m</b>`]}});
C('ma.rett',()=>{const m=rnd(2,20,1),h=rnd(2,20,1),v=Math.atan(m/h)*DEG;return{q:`I en rettvinklet trekant er motstående katet <b>${m}</b> og hosliggende katet <b>${h}</b>. Hva er vinkelen v?`,ans:v,unit:'°',steps:['tan v = mot / hos',`v = tan⁻¹(${m}/${h}) = tan⁻¹(${fm(m/h)}) = <b>${fm(v)}°</b>`]}});
C('ma.rett',()=>{const c=rnd(5,30,1),v=pick([20,25,30,35,40,45,50,55,60,65,70]),m=c*Math.sin(v/DEG);return{q:`Hypotenusen er <b>${c} m</b> og vinkelen er <b>${v}°</b>. Hvor lang er den motstående kateten?`,ans:m,unit:'m',steps:['sin v = mot / hyp → mot = hyp · sin v',`mot = ${c} · sin ${v}° = <b>${fm(m)} m</b>`]}});
C('ma.rett',()=>{const l=rnd(3,8,0.5),v=pick([65,70,75]),h=l*Math.sin(v/DEG);return{q:`En stige på <b>${fm(l)} m</b> står mot en vegg med vinkel <b>${v}°</b> mot bakken. Hvor høyt opp på veggen når den?`,ans:h,unit:'m',steps:['Stigen = hypotenus, høyden = motstående katet','h = l · sin v',`h = ${fm(l)} · sin ${v}° = <b>${fm(h)} m</b>`]}});

/* ---------- Grader og radianer ---------- */
F('ma.rad','Grader ↔ radianer','180° = π rad\nrad = grader · π / 180\ngrader = rad · 180 / π');
F('ma.rad','Viktige verdier','90° = π/2   180° = π   360° = 2π\nsin 30° = 0,5   cos 60° = 0,5   tan 45° = 1');
C('ma.rad',()=>{const g=pick([15,30,45,60,90,120,135,150,180,270,360]),r=g*PI/180;return{q:`Gjør om <b>${g}°</b> til radianer.`,ans:r,unit:'rad',steps:['rad = grader · π / 180',`${g} · π / 180 = <b>${fm(r)} rad</b>`]}});
C('ma.rad',()=>{const r=rnd(0.5,6,0.25),g=r*180/PI;return{q:`Gjør om <b>${fm(r)} rad</b> til grader.`,ans:g,unit:'°',steps:['grader = rad · 180 / π',`${fm(r)} · 180 / π = <b>${fm(g)}°</b>`]}});
M('ma.rad','Hva er sin 30°?',['0,5','0,866','1','0,707'],0,'Verdt å huske: sin 30° = 0,5 og cos 60° = 0,5.');

/* ---------- Logaritmer og desibel ---------- */
F('ma.lg','Hva er lg (tierlogaritmen)?','lg a = x  ⇔  10ˣ = a\nEks: lg 1000 = 3');
F('ma.lg','Logaritmeregler','lg(a · b) = lg a + lg b\nlg(a / b) = lg a − lg b\nlg(aⁿ) = n · lg a');
F('ma.lg','Desibel (effekt)','dB = 10 · lg(P₂ / P₁)\n+3 dB ≈ dobbel effekt, +10 dB = 10 ganger effekt');
F('ma.lg','Desibel (spenning)','dB = 20 · lg(U₂ / U₁)');
C('ma.lg',()=>{const n=rnd(-4,6,1),v=Math.pow(10,n);return{q:`Hva er <b class="f">lg ${fm(v,6)}</b>?`,ans:n,unit:'',tol:0,steps:[`${fm(v,6)} = 10${SUP(n)}`,`lg 10${SUP(n)} = <b>${n}</b>`]}});
C('ma.lg',()=>{const a=rnd(2,900,1),x=Math.log10(a);return{q:`Løs likningen <b class="f">10ˣ = ${a}</b>.`,ans:x,unit:'',tol:0.005,steps:['Ta lg på begge sider: x = lg a',`x = lg ${a} = <b>${fm(x)}</b>`]}});
C('ma.lg',()=>{const r=pick([2,4,10,20,50,100,0.5,0.1]),d=10*Math.log10(r);return{q:`En forsterker gjør effekten <b>${fm(r)} ganger</b> så stor. Hvor mange dB er det?`,ans:d,unit:'dB',steps:['dB = 10 · lg(P₂/P₁)',`dB = 10 · lg ${fm(r)} = <b>${fm(d,3)} dB</b>`]}});

/* ---------- Eksponentiell vekst ---------- */
F('ma.vekst','Eksponentiell vekst','K = K₀ · (1 + p/100)ⁿ\nK₀ = startverdi, p = prosent per periode, n = antall perioder');
F('ma.vekst','Vekstfaktor','+5 % → 1,05\n−20 % → 0,80\nVekstfaktor = 1 + p/100');
C('ma.vekst',()=>{const K0=rnd(10000,100000,5000),p=rnd(3,10,1),n=rnd(3,20,1),K=K0*Math.pow(1+p/100,n);return{q:`Du sparer <b>${K0} kr</b> i et fond med <b>${p} %</b> årlig avkastning. Hva er det verdt etter <b>${n} år</b>?`,ans:K,unit:'kr',tol:0.01,steps:['K = K₀ · (1 + p/100)ⁿ',`K = ${K0} · ${fm(1+p/100)}${SUP(n)} = <b>${fm(K,6)} kr</b>`]}});
C('ma.vekst',()=>{const K0=rnd(100000,600000,50000),p=rnd(10,25,5),n=rnd(2,6,1),K=K0*Math.pow(1-p/100,n);return{q:`En bil til <b>${K0} kr</b> taper <b>${p} %</b> av verdien hvert år. Hva er den verdt etter <b>${n} år</b>?`,ans:K,unit:'kr',tol:0.01,steps:[`Vekstfaktor: 1 − ${p}/100 = ${fm(1-p/100)}`,`K = ${K0} · ${fm(1-p/100)}${SUP(n)} = <b>${fm(K,6)} kr</b>`]}});
C('ma.vekst',()=>{const p=pick([-30,-20,-15,-10,-5,3,5,7,12,25]),f=1+p/100;return{q:`Hva er vekstfaktoren for en endring på <b>${p>0?'+':''}${p} %</b>?`,ans:f,unit:'',tol:0.001,steps:['Vekstfaktor = 1 + p/100',`1 ${p<0?'−':'+'} ${Math.abs(p)}/100 = <b>${fm(f)}</b>`]}});

/* ---------- Regning med bokstaver ---------- */
F('ma.bokstav','Gange ut parenteser','a(b + c) = ab + ac\nMinus foran parentes skifter fortegn på alt inni:\n−(b − c) = −b + c');
F('ma.bokstav','Trekke sammen ledd','Bare like ledd kan legges sammen:\n3ab + 2ab = 5ab, men 3ab + 2a kan ikke trekkes sammen');
F('ma.bokstav','Kvadratsetningene','(a + b)² = a² + 2ab + b²\n(a − b)² = a² − 2ab + b²\n(a + b)(a − b) = a² − b²');
F('ma.bokstav','Faktorisere','Sett felles faktor utenfor parentesen:\n6x + 9 = 3(2x + 3)\n4ab − 2a = 2a(2b − 1)');
F('ma.bokstav','Sette inn tall i et uttrykk','Sett tallene i parentes når de er negative, og følg regnerekkefølgen.\n2a² med a = −3: 2 · (−3)² = 18');
C('ma.bokstav',()=>{const p=rnd(2,5,1),q=rnd(1,4,1),r=rnd(1,6,1),s=rnd(1,4,1),t=rnd(1,4,1),u=rnd(1,5,1),A=p*q-s*t,B=-p*r+s*u,a=rnd(1,4,1),b=rnd(1,4,1),v=A*a*b+B*a;
 const fx=(c,x)=>c===0?'':(c<0?' − ':' + ')+(Math.abs(c)===1?'':Math.abs(c))+x;let simp=(fx(A,'ab')+fx(B,'a')).replace(/^ \+ /,'').replace(/^ − /,'−')||'0';
 return{q:`Forenkle <b class="f">${p}a(${q===1?'':q}b − ${r}) − ${s}(${t===1?'':t}ab − ${u===1?'':u}a)</b> og regn ut for <b>a = ${a}</b>, <b>b = ${b}</b>.`,ans:v,unit:'',tol:0,steps:[`Gang ut: ${p*q}ab − ${p*r}a − ${s*t}ab + ${s*u}a`,`Trekk sammen: <b>${simp}</b>`,`Sett inn: = <b>${v}</b>`]}});
C('ma.bokstav',()=>{const n=rnd(2,9,1),neg=Math.random()<0.5;return{q:`Gang ut <b class="f">(x ${neg?'−':'+'} ${n})²</b>. Hva er tallet foran <b>x</b>?`,ans:neg?-2*n:2*n,unit:'',tol:0,steps:[neg?'(a − b)² = a² − 2ab + b²':'(a + b)² = a² + 2ab + b²',`= x² ${neg?'−':'+'} ${2*n}x + ${n*n} → <b>${neg?-2*n:2*n}</b>`]}});
C('ma.bokstav',()=>{const k=pick([2,3,4,5,6]),[a,b]=pick([[2,3],[3,4],[2,5],[3,5],[4,5],[5,7],[2,7]]);return{q:`Faktoriser <b class="f">${k*a}x + ${k*b}</b> = k(${a}x + ${b}). Hva er k?`,ans:k,unit:'',tol:0,steps:[`Største felles faktor i ${k*a} og ${k*b} er ${k}`,`${k*a}x + ${k*b} = <b>${k}</b>(${a}x + ${b})`]}});
C('ma.bokstav',()=>{const a=rnd(-4,5,1)||2,b=rnd(-3,4,1)||1,v=2*a*a-3*a*b;return{q:`Regn ut <b class="f">2a² − 3ab</b> når <b>a = ${a}</b> og <b>b = ${b}</b>.`,ans:v,unit:'',tol:0,steps:[`2 · (${a})² − 3 · (${a}) · (${b})`,`= ${2*a*a} − (${3*a*b}) = <b>${v}</b>`]}});
C('ma.bokstav',()=>{const x=rnd(2,6,1),y=rnd(2,6,1),v=(x+y)*(x-y);return{q:`Regn ut <b class="f">(x + y)(x − y)</b> for <b>x = ${x}</b>, <b>y = ${y}</b> – bruk konjugatsetningen.`,ans:v,unit:'',tol:0,steps:['(x + y)(x − y) = x² − y²',`= ${x*x} − ${y*y} = <b>${v}</b>`]}});
M('ma.bokstav','Hva er −(3x − 5)?',['−3x + 5','−3x − 5','3x − 5','3x + 5'],0,'Minus foran parentesen skifter fortegn på begge leddene.');
M('ma.bokstav','Hva er (a + b)²?',['a² + 2ab + b²','a² + b²','2a + 2b','a² + ab + b²'],0,'Første kvadratsetning. a² + b² er en klassisk feil.');
M('ma.bokstav','Forenkle 4ab − 2a + ab + 5a',['5ab + 3a','8ab','5ab + 7a','4ab + 3a'],0,'Like ledd: 4ab + ab = 5ab og −2a + 5a = 3a.');

/* ---------- Geometri ---------- */
F('ma.geo','Areal av rektangel, trekant og parallellogram','Rektangel: A = l · b\nTrekant: A = g · h / 2\nParallellogram: A = g · h');
F('ma.geo','Sirkel','Areal: A = π · r²\nOmkrets: O = 2 · π · r = π · d\nr = d / 2');
F('ma.geo','Trapes','A = (a + b) · h / 2\na og b = de to parallelle sidene');
F('ma.geo','Volum av prisme og sylinder','Prisme/boks: V = G · h = l · b · h\nSylinder: V = π · r² · h');
F('ma.geo','Volum av kjegle og kule','Kjegle: V = π · r² · h / 3\nKule: V = 4/3 · π · r³');
F('ma.geo','Overflate','Boks: O = 2(lb + lh + bh)\nSylinder (lukket): O = 2πr² + 2πrh');
F('ma.geo','Enheter for areal og volum','1 m² = 100 dm² = 10 000 cm²\n1 m³ = 1000 dm³ = 1000 liter\n1 dm³ = 1 liter, 1 cm³ = 1 mL');
F('ma.geo','Volumstrøm i rør','Q = A · v\nA = tverrsnitt (m²), v = hastighet (m/s)\nm³/s · 3600 = m³/h');
C('ma.geo',()=>{const d=rnd(0.8,3,0.2),h=rnd(1,5,0.5),V=PI*(d/2)**2*h;return{q:`En sylindrisk tank har diameter <b>${fm(d)} m</b> og høyde <b>${fm(h)} m</b>. Hvor mange liter rommer den?`,ans:V*1000,unit:'L',tol:0.01,steps:[`r = ${fm(d)}/2 = ${fm(d/2)} m`,`V = π · r² · h = π · ${fm(d/2)}² · ${fm(h)} = ${fm(V)} m³`,`= <b>${fm(V*1000,5)} liter</b>`]}});
C('ma.geo',()=>{const d=pick([15,20,25,32,40,50,63,80,100]),A=PI*(d/20)**2;return{q:`Et rør har innvendig diameter <b>${d} mm</b>. Hva er tverrsnittsarealet i cm²?`,ans:A,unit:'cm²',steps:[`r = ${d}/2 mm = ${fm(d/20)} cm`,`A = π · r² = π · ${fm(d/20)}² = <b>${fm(A)} cm²</b>`]}});
C('ma.geo',()=>{const d=pick([25,32,40,50,80,100]),v=rnd(0.5,3,0.5),A=PI*(d/2000)**2,Q=A*v*3600;return{q:`Vann strømmer med <b>${fm(v)} m/s</b> i et rør med innvendig diameter <b>${d} mm</b>. Hva er volumstrømmen i m³/h?`,ans:Q,unit:'m³/h',steps:[`A = π · (${fm(d/2000)} m)² = ${fm(A)} m²`,`Q = A · v = ${fm(A)} · ${fm(v)} = ${fm(A*v)} m³/s`,`· 3600 = <b>${fm(Q)} m³/h</b>`]}});
C('ma.geo',()=>{const l=rnd(30,120,10),b=rnd(20,80,10),h=rnd(15,40,5),V=l*b*h/1000;return{q:`Et koblingsskap er <b>${l} × ${b} × ${h} cm</b>. Hva er volumet i liter?`,ans:V,unit:'L',steps:['V = l · b · h  (cm³ → liter: del på 1000)',`V = ${l} · ${b} · ${h} = ${l*b*h} cm³ = <b>${fm(V)} liter</b>`]}});
C('ma.geo',()=>{const l=rnd(30,120,10),b=rnd(20,80,10),h=rnd(15,40,5),O=2*(l*b+l*h+b*h)/10000;return{q:`Hvor stor er overflaten til et skap på <b>${l} × ${b} × ${h} cm</b>? Svar i m².`,ans:O,unit:'m²',steps:['O = 2(lb + lh + bh)',`O = 2(${l*b} + ${l*h} + ${b*h}) = ${2*(l*b+l*h+b*h)} cm²`,`÷ 10 000 = <b>${fm(O)} m²</b>`]}});
C('ma.geo',()=>{const d=rnd(0.2,2,0.1),O=PI*d;return{q:`Hvor lang omkrets har en kabeltrommel med diameter <b>${fm(d)} m</b>?`,ans:O,unit:'m',steps:['O = π · d',`O = π · ${fm(d)} = <b>${fm(O)} m</b>`]}});
C('ma.geo',()=>{const a=rnd(30,80,10),b=rnd(a+10,a+60,10),h=rnd(30,100,10),A=(a+b)*h/2/10000;return{q:`En kabelgrøft har trapesformet tverrsnitt: <b>${a} cm</b> i bunnen, <b>${b} cm</b> i toppen og <b>${h} cm</b> dyp. Hva er tverrsnittsarealet i m²?`,ans:A,unit:'m²',steps:['A = (a + b) · h / 2',`A = (${a} + ${b}) · ${h} / 2 = ${(a+b)*h/2} cm²`,`= <b>${fm(A)} m²</b>`]}});
C('ma.geo',()=>{const g=rnd(2,12,0.5),h=rnd(2,10,0.5),A=g*h/2;return{q:`En trekantet plate har grunnlinje <b>${fm(g)} dm</b> og høyde <b>${fm(h)} dm</b>. Hva er arealet?`,ans:A,unit:'dm²',steps:['A = g · h / 2',`A = ${fm(g)} · ${fm(h)} / 2 = <b>${fm(A)} dm²</b>`]}});
C('ma.geo',()=>{const m=rnd(0.05,3,0.05),c=m*10000;return{q:`Gjør om <b>${fm(m)} m²</b> til cm².`,ans:c,unit:'cm²',steps:['1 m² = 10 000 cm²',`${fm(m)} · 10 000 = <b>${fm(c,6)} cm²</b>`]}});
M('ma.geo','En tank er 2 m i diameter. Hvilken verdi setter du inn for r i V = π·r²·h?',['1 m','2 m','4 m','π m'],0,'r = d/2. En klassisk feil er å bruke diameteren.');
M('ma.geo','Hvor mange liter er 1 m³?',['1000 L','100 L','10 L','10 000 L'],0,'1 m³ = 1000 dm³, og 1 dm³ = 1 liter.');

/* ---------- Vilkårlige trekanter ---------- */
F('ma.trigx','Sinussetningen','a / sin A = b / sin B = c / sin C\nBrukes når du kjenner en side og vinkelen rett overfor');
F('ma.trigx','Cosinussetningen','c² = a² + b² − 2ab · cos C\nBrukes med to sider og vinkelen mellom dem, eller tre sider');
F('ma.trigx','Arealsetningen','A = ½ · a · b · sin C\nC = vinkelen mellom sidene a og b');
F('ma.trigx','Vinkelsum i trekant','A + B + C = 180°');
C('ma.trigx',()=>{const a=rnd(0.3,2,0.1),b=rnd(0.3,2,0.1),C0=pick([40,60,75,90,110,120,135]),c=Math.sqrt(a*a+b*b-2*a*b*Math.cos(C0/DEG));return{q:`En robotarm har to ledd på <b>${fm(a)} m</b> og <b>${fm(b)} m</b> med <b>${C0}°</b> mellom dem. Hvor langt er det mellom endepunktene?`,ans:c,unit:'m',steps:['c² = a² + b² − 2ab · cos C',`c² = ${fm(a)}² + ${fm(b)}² − 2 · ${fm(a)} · ${fm(b)} · cos ${C0}° = ${fm(c*c)}`,`c = <b>${fm(c)} m</b>`]}});
C('ma.trigx',()=>{const a=rnd(2,10,0.5),b=rnd(2,10,0.5),C0=pick([30,45,60,75,100,120]),A=0.5*a*b*Math.sin(C0/DEG);return{q:`En trekantet plate har sidene <b>${fm(a)} dm</b> og <b>${fm(b)} dm</b> med <b>${C0}°</b> mellom dem. Hva er arealet?`,ans:A,unit:'dm²',steps:['A = ½ · a · b · sin C',`A = 0,5 · ${fm(a)} · ${fm(b)} · sin ${C0}° = <b>${fm(A)} dm²</b>`]}});
C('ma.trigx',()=>{const A0=rnd(30,80,5),B0=rnd(30,80,5),a=rnd(3,15,1),b=a*Math.sin(B0/DEG)/Math.sin(A0/DEG);return{q:`I en trekant er <b>A = ${A0}°</b>, <b>B = ${B0}°</b> og siden <b>a = ${a} m</b>. Hvor lang er siden b?`,ans:b,unit:'m',steps:['Sinussetningen: b / sin B = a / sin A',`b = ${a} · sin ${B0}° / sin ${A0}° = <b>${fm(b)} m</b>`]}});
C('ma.trigx',()=>{let a=rnd(3,10,1),b=rnd(3,10,1),c=rnd(Math.abs(a-b)+1,a+b-1,1),C0=Math.acos((a*a+b*b-c*c)/(2*a*b))*DEG;return{q:`En trekant har sidene <b>a = ${a}</b>, <b>b = ${b}</b> og <b>c = ${c}</b>. Hva er vinkelen C (motsatt c)?`,ans:C0,unit:'°',steps:['cos C = (a² + b² − c²) / (2ab)',`cos C = (${a*a} + ${b*b} − ${c*c}) / ${2*a*b} = ${fm((a*a+b*b-c*c)/(2*a*b))}`,`C = <b>${fm(C0)}°</b>`]}});
C('ma.trigx',()=>{const A0=rnd(30,80,5),B0=rnd(30,80,5),C0=180-A0-B0;return{q:`To vinkler i en trekant er <b>${A0}°</b> og <b>${B0}°</b>. Hva er den tredje?`,ans:C0,unit:'°',tol:0,steps:['A + B + C = 180°',`C = 180 − ${A0} − ${B0} = <b>${C0}°</b>`]}});
M('ma.trigx','Du kjenner to sider og vinkelen mellom dem, og vil finne den tredje siden. Hva bruker du?',['Cosinussetningen','Sinussetningen','Pythagoras','Arealsetningen'],0,'To sider + vinkelen mellom = cosinussetningen. Pythagoras gjelder bare når vinkelen er 90°.');
M('ma.trigx','Du kjenner én side, vinkelen rett overfor den, og en annen vinkel. Hva bruker du?',['Sinussetningen','Cosinussetningen','Pythagoras','tan v = mot/hos'],0,'Side + motstående vinkel kjent → sinussetningen.');
/* =====================================================================
   FREMGANG – Leitner-bokser. Boks 0 = ny/feil, boks 4+ = mestret.
   ===================================================================== */
const DAY=86400000, INTERVAL=[0,1,2,4,8,16,32];
const LS='ovingsapp.v1';
let prog={items:{},streak:{last:'',count:0},updated:0};
try{const s=JSON.parse(localStorage.getItem(LS)||'null'); if(s&&s.items) prog=s;}catch(e){}
let ui={tab:'ov',fag:'el',mode:'blandet',count:'10',sel:[]};
try{const s=JSON.parse(localStorage.getItem(LS+'.ui')||'null'); if(s) ui=Object.assign(ui,s);}catch(e){}
const saveUi=()=>{try{localStorage.setItem(LS+'.ui',JSON.stringify(ui))}catch(e){}};

const EMNE={}, KAP_OF={}, FAG_OF={};
FAG.forEach(f=>f.kapitler.forEach(k=>k.emner.forEach(e=>{EMNE[e.id]=e;KAP_OF[e.id]=k;FAG_OF[e.id]=f;})));
const itemsIn=id=>ITEMS.filter(i=>i.emne===id);
const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();};
const yesterday=()=>{const d=new Date(Date.now()-DAY);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();};

function mastery(emneId){const its=itemsIn(emneId);if(!its.length)return 0;let s=0;its.forEach(i=>{const r=prog.items[i.id];if(r)s+=Math.min(r.b,4)/4;});return Math.round(100*s/its.length);}
function isDue(i,now){const r=prog.items[i.id];return r&&r.due<=now;}
function dueList(){const now=Date.now();return ITEMS.filter(i=>isDue(i,now));}

function record(item,ok){
  const now=Date.now();
  const r=Object.assign({b:0,n:0,c:0},prog.items[item.id]||{});
  r.n++; if(ok){r.c++;r.b=Math.min(r.b+1,INTERVAL.length-1);} else r.b=0;
  r.due=r.b===0? now+10*60000 : now+INTERVAL[r.b]*DAY - 3*3600000;
  r.t=now; prog.items[item.id]=r;
  const t=today();
  prog.streak=Object.assign({last:'',count:0},prog.streak);
  if(prog.streak.last!==t){prog.streak.count=prog.streak.last===yesterday()?prog.streak.count+1:1;prog.streak.last=t;}
  prog.updated=now; persist();
}

/* ---------- Synk mellom enheter ---------- */
let progRef=null, sync='local', saving=false, dirty=false, saveTimer=null;
function setSync(s){sync=s;const el=$id('sync');if(el)el.textContent=syncLabel();}
function syncLabel(){return {ok:'☁ Synket',local:'Kun på denne enheten',slow:'Kobler til…',err:'⚠ Ikke synket',saving:'☁ Lagrer…'}[sync]||'';}
function persist(){
  try{localStorage.setItem(LS,JSON.stringify(prog))}catch(e){}
  if(!progRef)return; dirty=true; clearTimeout(saveTimer); saveTimer=setTimeout(flush,1500);
}
async function flush(){
  if(saving||!dirty||!progRef)return; saving=true; dirty=false; setSync('saving');
  try{await progRef.set(JSON.parse(JSON.stringify(prog))); setSync('ok');}
  catch(e){ if(e&&e.code==='unavailable'){dirty=true;setTimeout(flush,2000+Math.random()*1500);} else setSync('err'); }
  saving=false; if(dirty) flush();
}
function merge(remote){
  if(!remote||!remote.items)return false; let changed=false, localNewer=false;
  for(const [id,r] of Object.entries(remote.items)){const l=prog.items[id]; if(!l||(r.t||0)>(l.t||0)){prog.items[id]=r;changed=true;}}
  for(const [id,l] of Object.entries(prog.items)){const r=remote.items[id]; if(!r||(l.t||0)>(r.t||0)) localNewer=true;}
  const rs=remote.streak||{};
  if(rs.last&&(rs.last===today()||rs.last===yesterday())&&(rs.count||0)>(prog.streak.count||0)){prog.streak=rs;changed=true;}
  if(changed){try{localStorage.setItem(LS,JSON.stringify(prog))}catch(e){}}
  return localNewer;
}
async function pull(){
  if(!progRef)return;
  const timer=setTimeout(()=>setSync('slow'),10000);
  try{const snap=await progRef.get(); clearTimeout(timer);
    const localNewer=snap.exists?merge(JSON.parse(JSON.stringify(snap.data()))):Object.keys(prog.items).length>0;
    setSync('ok'); if(view==='home')render(); if(localNewer){dirty=true;flush();}
  }catch(e){clearTimeout(timer);setSync('err');}
}
async function initCloud(){
  if(!window.claude||!window.claude.use){setSync('local');return;}
  try{
    const [db,user]=await Promise.all([window.claude.use('db'),window.claude.use('user')]);
    if(!db||!user){setSync('local');return;}
    const id=await user.id(); if(!id){setSync('local');return;}
    progRef=db.doc('data/users/'+id+'/progress');
    oppRef=db.doc('data/users/'+id+'/oppslag');
    await pull();
    try{const s=await oppRef.get(); if(s.exists) mergeOpp(JSON.parse(JSON.stringify(s.data()))); else if(opp.pins.length||opp.egne.length) saveOpp(); if(view==='home'&&ui.tab==='formler') render();}catch(e){}
  }catch(e){setSync('local');}
}
document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='hidden'){clearTimeout(saveTimer);flush();} else if(progRef&&!saving&&view==='home') pull(); });

/* =====================================================================
   VISNING
   ===================================================================== */
let $app=null, $dock=null, $root=null;
const $id=i=>$root?$root.getElementById(i):null;
const $mounted=()=>!!($app&&$app.isConnected);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let view='home', S=null;
function toast(msg){const t=document.createElement('div');t.className='toast';t.textContent=msg;($root||document.body).appendChild(t);setTimeout(()=>t.remove(),2600);}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}

function render(){ if(!$mounted())return; if(view==='home')renderHome(); else if(view==='session')renderSession(); else if(view==='result')renderResult(); }

function header(){
  return `<header><h1>Øvings<span>appen</span></h1><div class="badges">${prog.streak.count&&(prog.streak.last===today()||prog.streak.last===yesterday())?`<span class="pill">🔥 ${prog.streak.count} ${prog.streak.count===1?'dag':'dager'}</span>`:''}<span class="pill" id="sync">${syncLabel()}</span></div></header>
  <div class="tabs"><button class="${ui.tab==='ov'?'on':''}" onclick="setTab('ov')">Øv</button><button class="${ui.tab==='formler'?'on':''}" onclick="setTab('formler')">Oppslag</button></div>`;
}
function setTab(t){ui.tab=t;saveUi();render();window.scrollTo(0,0);}
function curFag(){return FAG.find(f=>f.id===ui.fag)||FAG[0];}
function fagMastery(f){const em=f.kapitler.flatMap(k=>k.emner);if(!em.length)return null;return Math.round(em.reduce((s,e)=>s+mastery(e.id),0)/em.length);}
function chips(){return `<div class="chips">${FAG.map(f=>{const m=fagMastery(f);return `<button class="chip ${f.id===curFag().id?'on':''}" onclick="setFag('${f.id}')">${esc(f.kort||f.navn)}${m===null?'':`<small>${m} %</small>`}</button>`;}).join('')}</div>`;}
function setFag(id){ui.fag=id;saveUi();render();}

function renderHome(){
  if(ui.tab==='formler') return renderFormler();
  const due=dueList().length;
  let h=header();
  h+=`<div class="card hero"><div><h2>Dagens repetisjon</h2><p>${due?`${due} kort er klare til repetisjon`:Object.keys(prog.items).length?'Ingenting forfalt – bra jobba! Ta noen nye kort.':'Start med noen kort for å komme i gang.'}</p></div><button class="btn" onclick="startDaily()">Start</button></div>`;
  h+=chips();
  [curFag()].forEach(f=>{
    h+=`<div class="card fag"><div style="padding:14px 16px;font-weight:700;font-size:17px">${esc(f.navn)}</div>`;
    if(!f.kapitler.length) h+=`<div class="kap"><p class="hint" style="margin:4px 0 10px">${esc(f.tom||'Ingen kapitler ennå.')}</p></div>`;
    f.kapitler.forEach(k=>{
      const all=k.emner.every(e=>ui.sel.includes(e.id));
      h+=`<div class="kap"><div class="kaphead"><span>${esc(k.navn)}</span><button onclick="toggleKap('${k.id}')">${all?'Fjern alle':'Velg alle'}</button></div>`;
      k.emner.forEach(e=>{const m=mastery(e.id),n=itemsIn(e.id).length;
        h+=`<label class="emne"><input type="checkbox" ${ui.sel.includes(e.id)?'checked':''} onchange="toggleEmne('${e.id}')"><span class="nm">${esc(e.navn)}<small>${n} kort</small></span><span class="bar"><div class="t"><div class="f" style="width:${m}%"></div></div><div class="p">${m} %</div></span></label>`;});
      h+=`</div>`;
    });
    h+=`</div>`;
  });
  h+=`<p class="hint" style="text-align:center">Prosenten viser hvor godt du kan emnet. Kort du bommer på kommer oftere tilbake.</p>`;
  $app.innerHTML=h;
  const modes=[['blandet','Blandet'],['flash','Kort'],['calc','Regning'],['mc','Formelvalg']];
  $dock.innerHTML=`<div class="dock"><div class="in"><div class="seg">${modes.map(([k,v])=>`<button class="${ui.mode===k?'on':''}" onclick="setMode('${k}')">${v}</button>`).join('')}</div>
  <div class="row"><select onchange="ui.count=this.value;saveUi()" aria-label="Antall">${['10','20','40','alle'].map(c=>`<option value="${c}" ${ui.count===c?'selected':''}>${c==='alle'?'Alle':c+' spm.'}</option>`).join('')}</select>
  <button class="btn wide" ${ui.sel.length?'':'disabled'} onclick="startSelected()">${ui.sel.length?`Øv på ${ui.sel.length} ${ui.sel.length===1?'emne':'emner'}`:'Velg emner over'}</button></div></div></div>`;
}
function toggleEmne(id){const i=ui.sel.indexOf(id);if(i>=0)ui.sel.splice(i,1);else ui.sel.push(id);saveUi();render();}
function toggleKap(kid){let k;FAG.forEach(f=>f.kapitler.forEach(x=>{if(x.id===kid)k=x;}));const ids=k.emner.map(e=>e.id);const all=ids.every(id=>ui.sel.includes(id));ui.sel=ui.sel.filter(id=>!ids.includes(id));if(!all)ui.sel.push(...ids);saveUi();render();}
function setMode(m){ui.mode=m;saveUi();render();}

/* =====================================================================
   OPPSLAG – formler, kalkulatorer, tabeller og jukselapp
   ===================================================================== */
const KP_URL='https://claude.ai/artifact/7y7nzS3RpC3j9tuox1nx3H';
const OP={sub:'formler',q:'',calc:null,vals:{}};
let opp={pins:[],egne:[],t:0};
try{const s=JSON.parse(localStorage.getItem(LS+'.opp')||'null'); if(s&&Array.isArray(s.pins)) opp=Object.assign(opp,s);}catch(e){}
let oppRef=null;
function saveOpp(){opp.t=Date.now();try{localStorage.setItem(LS+'.opp',JSON.stringify(opp))}catch(e){} if(oppRef) oppRef.set(JSON.parse(JSON.stringify(opp))).catch(()=>setSync('err'));}
function mergeOpp(r){ if(!r||!Array.isArray(r.pins))return; if((r.t||0)>(opp.t||0)){opp={pins:r.pins.slice(),egne:Array.isArray(r.egne)?r.egne.slice():[],t:r.t}; try{localStorage.setItem(LS+'.opp',JSON.stringify(opp))}catch(e){}} else if((opp.t||0)>(r.t||0)&&oppRef){oppRef.set(JSON.parse(JSON.stringify(opp))).catch(()=>{});} }

// alle formelrader (fra kortene) + egne
function refRows(){
  const rows=[];
  FAG.forEach(f=>f.kapitler.forEach(k=>k.emner.forEach(e=>itemsIn(e.id).forEach(i=>{
    const r=i.type==='flash'?{k:i.front,v:i.back}:i.ref; if(r) rows.push({id:i.id,k:r.k,v:r.v,emne:e.id,fag:f.id});}))));
  opp.egne.forEach(x=>rows.push({id:'egen:'+x.id,k:x.k,v:x.v,emne:null,fag:'egne'}));
  return rows;
}
function lvl(id){const r=prog.items[id]; if(!r)return ''; if(r.b===0)return '<span class="lvl l0">Øv mer</span>'; if(r.b<4)return '<span class="lvl l1">På vei</span>'; return '<span class="lvl l2">Kan</span>';}
const isPin=id=>opp.pins.includes(id);
function togglePin(id){const i=opp.pins.indexOf(id); if(i>=0)opp.pins.splice(i,1); else opp.pins.push(id); saveOpp(); const b=($root||document).querySelector(`[data-pin="${CSS.escape(id)}"]`); if(b){b.classList.toggle('on',isPin(id));b.setAttribute('aria-pressed',String(isPin(id)));b.textContent=isPin(id)?'★':'☆';} if(OP.sub==='jukse')renderFormler();}
function rowHtml(r,showFag){
  const f=FAG.find(x=>x.id===r.fag);
  return `<div class="fi"><div style="min-width:0">${showFag?`<div class="fagtag">${esc(f?(f.kort||f.navn):'Egne')}${r.emne?' · '+esc(EMNE[r.emne].navn):''}</div>`:''}<div class="k">${esc(r.k)}</div><div class="v">${esc(r.v)}</div></div><div class="side">${lvl(r.id)}<button class="star ${isPin(r.id)?'on':''}" data-pin="${esc(r.id)}" aria-pressed="${isPin(r.id)}" aria-label="Legg på jukselappen: ${esc(r.k)}" onclick="togglePin(this.dataset.pin)">${isPin(r.id)?'★':'☆'}</button></div></div>`;
}
function emneActs(eid){const c=CALC.find(x=>x.emne===eid); return `<div class="acts">${c?`<button class="mini" onclick="openCalc('${c.id}')">Regn ut</button>`:''}<button class="mini" onclick="practiceEmne('${eid}')">Øv</button></div>`;}
function practiceEmne(eid){const its=shuffle(itemsIn(eid)); if(!its.length){toast('Ingen kort i dette emnet ennå');return;} startSession(its.slice(0,10));}

function renderFormler(){
  let h=header();
  const subs=[['formler','Formler'],['regn','Regn ut'],['tabeller','Tabeller'],['jukse','Jukselapp'+(opp.pins.length+opp.egne.length?` (${opp.pins.length+opp.egne.length})`:'')]];
  h+=`<div class="sub" role="group" aria-label="Oppslag">${subs.map(([k,v])=>`<button class="${OP.sub===k?'on':''}" aria-pressed="${OP.sub===k}" onclick="setSub('${k}')">${v}</button>`).join('')}</div>`;
  if(OP.sub==='formler'){
    h+=chips();
    h+=`<input class="search" id="fs" type="search" placeholder="Søk i alle fag, f.eks. «effekt», «XL» eller «kabel»" value="${esc(OP.q)}" oninput="filterFormler(this.value)" aria-label="Søk i formler">`;
    h+=`<div class="fl" id="fl">${formlerHtml(OP.q)}</div>`;
  } else if(OP.sub==='regn') h+=calcHtml();
  else if(OP.sub==='tabeller') h+=tablesHtml();
  else h+=jukseHtml();
  $app.innerHTML=h; $dock.innerHTML='';
  if(OP.sub==='regn'&&OP.calc) bindCalc();
}
function setSub(s){OP.sub=s; if(s!=='regn')OP.calc=null; renderFormler(); window.scrollTo(0,0);}
function formlerHtml(q){
  q=q.trim().toLowerCase(); const all=refRows();
  if(q){
    const words=q.split(/\s+/).filter(Boolean);
    const hits=all.filter(r=>{const t=(r.k+' '+r.v+' '+(r.emne?EMNE[r.emne].navn:'')).toLowerCase();return words.every(w=>t.includes(w));});
    const cs=CALC.filter(c=>words.every(w=>(c.navn+' '+c.info).toLowerCase().includes(w)));
    let h='';
    if(cs.length) h+=`<div class="card"><h2 style="margin:0 0 8px;font-size:16px">Kalkulatorer</h2><div class="calcs">${cs.map(c=>`<button class="calcbtn" onclick="openCalc('${c.id}')"><b>${esc(c.navn)}</b><span>${esc(c.info)}</span></button>`).join('')}</div></div>`;
    if(hits.length) h+=`<div class="card"><h2 style="margin:0 0 4px;font-size:16px">${hits.length} ${hits.length===1?'treff':'treff'} i alle fag</h2>${hits.slice(0,80).map(r=>rowHtml(r,true)).join('')}</div>`;
    return h||`<div class="empty">Fant ingenting på «${esc(q)}». Prøv et annet ord, eller legg den inn som egen formel under Jukselapp.</div>`;
  }
  let h=''; const f=curFag(); let fh='';
  f.kapitler.forEach(k=>k.emner.forEach(e=>{
    const its=all.filter(r=>r.emne===e.id);
    if(its.length) fh+=`<div class="ehead"><h3>${esc(e.navn)}</h3>${emneActs(e.id)}</div>`+its.map(r=>rowHtml(r,false)).join('');
  }));
  if(fh) h+=`<div class="card"><h2>${esc(f.navn)}</h2>${fh}</div>`;
  if(f.id==='el') h+=`<p class="hint" style="text-align:center">Hele formelsamlingen for kapittel 1–9 finner du i <a href="https://claude.ai/artifact/F2oY6LisHsUaowCw9sYk1e" target="_blank" rel="noopener" style="color:var(--accent)">Formelsamlingen</a>.</p>`;
  return h||`<div class="empty">${esc(f.tom||'Ingen formler ennå.')}</div>`;
}
function filterFormler(v){OP.q=v;$id('fl').innerHTML=formlerHtml(v);}

/* ---------- Kalkulatorer ---------- */
const N=(k,l,u,o)=>Object.assign({k,l,u,type:'num'},o||{});
const Sel=(k,l,opts,def)=>({k,l,type:'sel',opts,def});
const T=(k,l,o)=>Object.assign({k,l,type:'text'},o||{});
const giv=(v,ks)=>ks.filter(k=>v[k]!=null).length;
const R1=x=>fm(x,4);
const CALC=[
 {id:'ohm',emne:'el.ohm',navn:'Ohms lov og effekt',info:'Fyll inn to av U, I, R og P (likestrøm eller ren resistans).',f:[N('U','Spenning U','V'),N('I','Strøm I','A'),N('R','Resistans R','Ω'),N('P','Effekt P','W')],
  solve(v){if(giv(v,['U','I','R','P'])<2)return 'Fyll inn minst to av verdiene.';let {U,I,R,P}=v;const s=[];
   if(U!=null&&I!=null){}else if(U!=null&&R!=null){I=U/R;s.push(`I = U / R = ${R1(U)} / ${R1(R)} = ${R1(I)} A`);}
   else if(U!=null&&P!=null){I=P/U;s.push(`I = P / U = ${R1(P)} / ${R1(U)} = ${R1(I)} A`);}
   else if(I!=null&&R!=null){U=I*R;s.push(`U = R · I = ${R1(R)} · ${R1(I)} = ${R1(U)} V`);}
   else if(I!=null&&P!=null){U=P/I;s.push(`U = P / I = ${R1(P)} / ${R1(I)} = ${R1(U)} V`);}
   else {I=Math.sqrt(P/R);s.push(`I = √(P / R) = √(${R1(P)} / ${R1(R)}) = ${R1(I)} A`);U=I*R;s.push(`U = R · I = ${R1(U)} V`);}
   if(U==null){U=I*R;s.push(`U = R · I = ${R1(U)} V`);} if(I==null){I=U/R;s.push(`I = U / R = ${R1(I)} A`);}
   if(R==null){R=U/I;s.push(`R = U / I = ${R1(U)} / ${R1(I)} = ${R1(R)} Ω`);}
   if(P==null){P=U*I;s.push(`P = U · I = ${R1(U)} · ${R1(I)} = ${R1(P)} W`);}
   return {r:[['U',U,'V'],['I',I,'A'],['R',R,'Ω'],['P',P,'W']],s};}},
 {id:'serpar',emne:'el.serpar',navn:'Motstander i serie og parallell',info:'Skriv inn motstandene, så får du total resistans begge veier.',f:[T('list','Motstander i Ω (skill med mellomrom)',{wide:true,ph:'100 220 470'}),N('U','Spenning U (valgfri)','V')],
  solve(v){const rs=String(v.list||'').split(/[\s;]+/).map(x=>Number(x.replace(',','.'))).filter(x=>isFinite(x)&&x>0);if(rs.length<2)return 'Skriv inn minst to motstander.';
   const s=rs.reduce((a,b)=>a+b,0),p=1/rs.reduce((a,b)=>a+1/b,0);const r=[['Serie',s,'Ω'],['Parallell',p,'Ω']];
   const st=[`Serie: Rtot = ${rs.map(R1).join(' + ')} = ${R1(s)} Ω`,`Parallell: 1/Rtot = ${rs.map(x=>'1/'+R1(x)).join(' + ')} → Rtot = ${R1(p)} Ω`];
   if(v.U!=null){r.push(['I serie',v.U/s,'A'],['I parallell',v.U/p,'A']);st.push(`I = U / Rtot → serie ${R1(v.U/s)} A, parallell ${R1(v.U/p)} A`);}
   return {r,s:st};}},
 {id:'kabel',emne:'el.leder',navn:'Kabel: resistans og spenningsfall',info:'Lengde, tverrsnitt og strøm → R, ΔU i volt og prosent, og effekttap.',f:[N('L','Kabellengde (én vei)','m'),N('A','Tverrsnitt','mm²'),N('I','Strøm','A'),Sel('mat','Materiale',[['0.0175','Kobber (ρ = 0,0175)'],['0.028','Aluminium (ρ = 0,028)']],'0.0175'),Sel('sys','System',[['1','Enfase 230 V'],['3','Trefase 400 V']],'1')],
  solve(v){if(v.L==null||v.A==null||v.I==null)return 'Fyll inn lengde, tverrsnitt og strøm.';const rho=+v.mat,U=v.sys==='3'?400:230;
   if(v.sys==='3'){const R=rho*v.L/v.A,dU=Math.sqrt(3)*v.I*R,P=3*v.I*v.I*R;return {r:[['R per leder',R,'Ω'],['ΔU',dU,'V'],['ΔU',100*dU/U,'%'],['Effekttap',P,'W']],s:[`R = ρ · l / A = ${fm(rho)} · ${R1(v.L)} / ${R1(v.A)} = ${R1(R)} Ω`,`ΔU = √3 · I · R = 1,732 · ${R1(v.I)} · ${R1(R)} = ${R1(dU)} V`,`ΔU % = ${R1(dU)} / 400 · 100 = ${fm(100*dU/U,3)} %`,`Ptap = 3 · I² · R = ${R1(P)} W`,'Forenklet: resistiv last, uten kabelens reaktans.']};}
   const R=rho*2*v.L/v.A,dU=v.I*R,P=v.I*v.I*R;return {r:[['R tur/retur',R,'Ω'],['ΔU',dU,'V'],['ΔU',100*dU/U,'%'],['Effekttap',P,'W']],s:[`R = ρ · 2l / A = ${fm(rho)} · ${R1(2*v.L)} / ${R1(v.A)} = ${R1(R)} Ω`,`ΔU = I · R = ${R1(v.I)} · ${R1(R)} = ${R1(dU)} V`,`ΔU % = ${R1(dU)} / 230 · 100 = ${fm(100*dU/U,3)} %`,`Ptap = I² · R = ${R1(P)} W`]};}},
 {id:'temp',emne:'el.leder',navn:'Resistans ved ny temperatur',info:'Rv = Rk · [1 + α · (tv − tk)]',f:[N('Rk','Resistans ved kjent temp. Rk','Ω'),N('tk','Kjent temperatur tk','°C',{def:'20'}),N('tv','Ny temperatur tv','°C'),N('a','α','1/°C',{def:'0,0039'})],
  solve(v){if(v.Rk==null||v.tv==null)return 'Fyll inn Rk og tv.';const tk=v.tk??20,a=v.a??0.0039,Rv=v.Rk*(1+a*(v.tv-tk));return {r:[['Rv',Rv,'Ω'],['ΔR',Rv-v.Rk,'Ω']],s:['Rv = Rk · [1 + α · (tv − tk)]',`Rv = ${R1(v.Rk)} · [1 + ${fm(a)} · (${R1(v.tv)} − ${R1(tk)})] = ${R1(Rv)} Ω`]};}},
 {id:'deler',emne:'el.deler',navn:'Spenningsdeler',info:'Spenning over R1 og R2, også med last over R2.',f:[N('U','Spenning U','V'),N('R1','R1','Ω'),N('R2','R2','Ω'),N('RL','Last over R2 (valgfri)','Ω')],
  solve(v){if(v.U==null||v.R1==null||v.R2==null)return 'Fyll inn U, R1 og R2.';const s=[];let R2=v.R2;
   if(v.RL!=null){R2=v.R2*v.RL/(v.R2+v.RL);s.push(`Rp = R2 · RL / (R2 + RL) = ${R1(R2)} Ω`);}
   const U2=v.U*R2/(v.R1+R2),U1=v.U-U2;s.push(`U2 = U · R2 / (R1 + R2) = ${R1(v.U)} · ${R1(R2)} / ${R1(v.R1+R2)} = ${R1(U2)} V`,`U1 = U − U2 = ${R1(U1)} V`);
   return {r:[['U1 (over R1)',U1,'V'],['U2 (over R2)',U2,'V'],['I',v.U/(v.R1+R2),'A']],s};}},
 {id:'reakt',emne:'el.imp',navn:'Reaktans og resonans',info:'XL = 2π·f·L og XC = 1/(2π·f·C). Med både L og C får du resonansfrekvensen.',f:[N('f','Frekvens f','Hz',{def:'50'}),N('L','Induktans L','mH'),N('C','Kapasitans C','µF')],
  solve(v){const f=v.f??50;if(v.L==null&&v.C==null)return 'Fyll inn L, C eller begge.';const r=[],s=[];
   if(v.L!=null){const X=2*PI*f*v.L/1000;r.push(['XL',X,'Ω']);s.push(`XL = 2π · ${R1(f)} · ${fm(v.L/1000)} H = ${R1(X)} Ω`);}
   if(v.C!=null){const X=1/(2*PI*f*v.C*1e-6);r.push(['XC',X,'Ω']);s.push(`XC = 1 / (2π · ${R1(f)} · ${fm(v.C)}·10⁻⁶ F) = ${R1(X)} Ω`);}
   if(v.L!=null&&v.C!=null){const f0=1/(2*PI*Math.sqrt(v.L/1000*v.C*1e-6));r.push(['f₀ (resonans)',f0,'Hz']);s.push(`f₀ = 1 / (2π · √(L · C)) = ${R1(f0)} Hz`);}
   return {r,s};}},
 {id:'rlc',emne:'el.kompleks',navn:'Impedans i seriekrets (RLC)',info:'Z, fasevinkel, cos φ og delspenninger.',f:[N('R','R','Ω'),N('XL','XL','Ω'),N('XC','XC (valgfri)','Ω'),N('U','Spenning U (valgfri)','V')],
  solve(v){if(v.R==null||(v.XL==null&&v.XC==null))return 'Fyll inn R og minst én av XL og XC.';const XL=v.XL||0,XC=v.XC||0,X=XL-XC,Z=Math.hypot(v.R,X),ph=Math.atan2(X,v.R)*DEG;
   const r=[['Z',Z,'Ω'],['φ',ph,'°'],['cos φ',v.R/Z,'']],s=[`Z = √(R² + (XL − XC)²) = √(${R1(v.R)}² + ${R1(X)}²) = ${R1(Z)} Ω`,`cos φ = R / Z = ${fm(v.R/Z)},  φ = ${fm(ph)}° (${X>0?'induktiv':X<0?'kapasitiv':'resistiv'})`];
   if(v.U!=null){const I=v.U/Z;r.push(['I',I,'A'],['UR',I*v.R,'V']);if(XL)r.push(['UL',I*XL,'V']);if(XC)r.push(['UC',I*XC,'V']);s.push(`I = U / Z = ${R1(v.U)} / ${R1(Z)} = ${R1(I)} A`,'Delspenninger: UR = I·R, UL = I·XL, UC = I·XC');}
   return {r,s};}},
 {id:'acp',emne:'el.acp',navn:'Effekt i enfase AC',info:'S, P og Q fra U, I og cos φ.',f:[N('U','Spenning U','V',{def:'230'}),N('I','Strøm I','A'),N('c','cos φ','',{def:'1'})],
  solve(v){if(v.I==null)return 'Fyll inn strømmen.';const U=v.U??230,c=v.c??1;if(c<0||c>1)return 'cos φ må være mellom 0 og 1.';const S=U*v.I,P=S*c,Q=S*Math.sin(Math.acos(c));
   return {r:[['S',S,'VA'],['P',P,'W'],['Q',Q,'VAr'],['φ',Math.acos(c)*DEG,'°']],s:[`S = U · I = ${R1(U)} · ${R1(v.I)} = ${R1(S)} VA`,`P = S · cos φ = ${R1(P)} W`,`Q = S · sin φ = ${R1(Q)} VAr`]};}},
 {id:'tref',emne:'el.3f',navn:'Trefase effekt og strøm',info:'P = √3 · U · I · cos φ. Fyll inn I eller P.',f:[N('U','Linjespenning U','V',{def:'400'}),N('I','Linjestrøm I','A'),N('P','Effekt P','kW'),N('c','cos φ','',{def:'0,85'})],
  solve(v){const U=v.U??400,c=v.c??0.85;if(v.I==null&&v.P==null)return 'Fyll inn strøm eller effekt.';let I=v.I,P=v.P;const s=[];
   if(I!=null){P=Math.sqrt(3)*U*I*c/1000;s.push(`P = √3 · U · I · cos φ = 1,732 · ${R1(U)} · ${R1(I)} · ${fm(c)} = ${R1(P)} kW`);}
   else {I=P*1000/(Math.sqrt(3)*U*c);s.push(`I = P / (√3 · U · cos φ) = ${R1(P*1000)} / (1,732 · ${R1(U)} · ${fm(c)}) = ${R1(I)} A`);}
   const S=Math.sqrt(3)*U*I/1000;s.push(`S = √3 · U · I = ${R1(S)} kVA`);return {r:[['I',I,'A'],['P',P,'kW'],['S',S,'kVA']],s};}},
 {id:'yd',emne:'el.3f',navn:'Stjerne og trekant',info:'Fasespenning og fasestrøm fra linjeverdiene.',f:[N('U','Linjespenning','V',{def:'400'}),N('I','Linjestrøm (valgfri)','A')],
  solve(v){const U=v.U??400,r=[['U fase, stjerne (Y)',U/Math.sqrt(3),'V'],['U fase, trekant (Δ)',U,'V']],s=[`Y: U_fase = U_linje / √3 = ${R1(U)} / 1,732 = ${R1(U/Math.sqrt(3))} V`,'Δ: U_fase = U_linje'];
   if(v.I!=null){r.push(['I fase, stjerne',v.I,'A'],['I fase, trekant',v.I/Math.sqrt(3),'A']);s.push(`Δ: I_fase = I_linje / √3 = ${R1(v.I/Math.sqrt(3))} A`);}return {r,s};}},
 {id:'gen',emne:'el.gen',navn:'Generator: frekvens og turtall',info:'f = p · n / 120 (p = antall poler). Fyll inn to av tre.',f:[N('p','Antall poler p',''),N('n','Turtall n','o/min'),N('f','Frekvens f','Hz')],
  solve(v){if(giv(v,['p','n','f'])<2)return 'Fyll inn to av verdiene.';let {p,n,f}=v;const s=[];
   if(f==null){f=p*n/120;s.push(`f = p · n / 120 = ${R1(p)} · ${R1(n)} / 120 = ${R1(f)} Hz`);}
   else if(n==null){n=120*f/p;s.push(`n = 120 · f / p = 120 · ${R1(f)} / ${R1(p)} = ${R1(n)} o/min`);}
   else {p=120*f/n;s.push(`p = 120 · f / n = ${R1(p)} poler (${R1(p/2)} polpar)`);}
   return {r:[['Poler',p,''],['Polpar',p/2,''],['n',n,'o/min'],['f',f,'Hz']],s};}},
 {id:'tau',emne:'el.kond',navn:'Tidskonstant RC og RL',info:'τ = R · C eller τ = L / R, med prosent etter 1–5 τ.',f:[N('R','R','Ω'),N('C','C','µF'),N('L','L','mH'),N('U','Spenning U (valgfri)','V')],
  solve(v){if(v.R==null||(v.C==null&&v.L==null))return 'Fyll inn R og enten C eller L.';const rc=v.C!=null,tau=rc?v.R*v.C*1e-6:v.L/1000/v.R;
   const r=[['τ',tau*1000,'ms'],['5 · τ',tau*5000,'ms']],s=[rc?`τ = R · C = ${R1(v.R)} · ${fm(v.C)}·10⁻⁶ = ${fm(tau)} s`:`τ = L / R = ${fm(v.L/1000)} / ${R1(v.R)} = ${fm(tau)} s`];
   [1,2,3,5].forEach(k=>{const p=1-Math.exp(-k);r.push([`Etter ${k}τ`,v.U!=null?v.U*p:p*100,v.U!=null?'V':'%']);});
   s.push(v.U!=null?'Opplading: u = U · (1 − e^(−t/τ))':'63,2 % etter 1τ, 86,5 % etter 2τ, 95 % etter 3τ, 99,3 % etter 5τ');return {r,s};}},
 {id:'energi',emne:'el.energi',navn:'Energi og strømkostnad',info:'kWh og kroner fra effekt og tid.',f:[N('P','Effekt P','W'),N('t','Tid','timer'),N('pris','Pris','kr/kWh'),N('eta','Virkningsgrad (valgfri)','%')],
  solve(v){if(v.P==null||v.t==null)return 'Fyll inn effekt og tid.';const W=v.P*v.t/1000,r=[['Energi',W,'kWh'],['Energi',W*3.6,'MJ']],s=[`W = P · t = ${R1(v.P/1000)} kW · ${R1(v.t)} h = ${R1(W)} kWh`];
   if(v.eta!=null){const Wt=W/(v.eta/100);r.push(['Tilført',Wt,'kWh']);s.push(`Tilført = W / η = ${R1(W)} / ${fm(v.eta/100)} = ${R1(Wt)} kWh`);}
   if(v.pris!=null){const k=(v.eta!=null?W/(v.eta/100):W)*v.pris;r.push(['Kostnad',k,'kr']);s.push(`Kostnad = ${R1(v.eta!=null?W/(v.eta/100):W)} kWh · ${fm(v.pris)} kr = ${R1(k)} kr`);}
   return {r,s};}},
 {id:'varme',emne:'el.energi',navn:'Varme opp vann',info:'Energi og tid for å varme vann (c = 4,19 kJ/kg°C).',f:[N('l','Vann','liter'),N('t1','Fra','°C'),N('t2','Til','°C'),N('P','Effekt','kW'),N('eta','Virkningsgrad','%',{def:'90'})],
  solve(v){if(v.l==null||v.t1==null||v.t2==null)return 'Fyll inn liter og temperaturer.';const kJ=4.19*v.l*(v.t2-v.t1),r=[['Energi',kJ/3600,'kWh'],['Energi',kJ,'kJ']],s=[`W = c · m · Δt = 4,19 · ${R1(v.l)} · ${R1(v.t2-v.t1)} = ${R1(kJ)} kJ = ${R1(kJ/3600)} kWh`];
   if(v.P!=null){const eta=(v.eta??90)/100,t=kJ/(v.P*eta)/60;r.push(['Tid',t,'min']);s.push(`t = W / (P · η) = ${R1(kJ)} / (${R1(v.P)} · ${fm(eta)}) s = ${R1(t)} min`);}return {r,s};}},
 {id:'ma420',emne:'au.420',navn:'4–20 mA-skalering',info:'Fra mA til måleverdi, eller motsatt.',f:[N('min','Måleområde min',''),N('max','Måleområde max',''),N('mA','Strøm','mA'),N('val','Måleverdi','')],
  solve(v){if(v.min==null||v.max==null)return 'Fyll inn måleområdet.';if(v.mA==null&&v.val==null)return 'Fyll inn mA eller måleverdi.';const sp=v.max-v.min;
   if(v.mA!=null){const x=v.min+(v.mA-4)/16*sp;return {r:[['Måleverdi',x,''],['Andel',(v.mA-4)/16*100,'%']],s:['Verdi = Min + (I − 4) / 16 · (Max − Min)',`= ${R1(v.min)} + (${R1(v.mA)} − 4) / 16 · ${R1(sp)} = ${R1(x)}`,v.mA<3.8?'Under 4 mA: sjekk for brudd eller feil.':'']};}
   const I=4+16*(v.val-v.min)/sp;return {r:[['Strøm',I,'mA'],['Andel',(v.val-v.min)/sp*100,'%']],s:['I = 4 + 16 · (Verdi − Min) / (Max − Min)',`= 4 + 16 · (${R1(v.val)} − ${R1(v.min)}) / ${R1(sp)} = ${R1(I)} mA`]};}},
 {id:'pt100',emne:'au.giver',navn:'PT100',info:'Motstand fra temperatur eller omvendt (α = 0,00385).',f:[N('T','Temperatur','°C'),N('R','Motstand','Ω')],
  solve(v){if(v.T!=null){const R=100*(1+0.00385*v.T);return {r:[['R',R,'Ω']],s:[`R = 100 · (1 + 0,00385 · ${R1(v.T)}) = ${R1(R)} Ω`]};}
   if(v.R!=null){const T=(v.R/100-1)/0.00385;return {r:[['T',T,'°C']],s:[`T = (R / 100 − 1) / 0,00385 = ${R1(T)} °C`]};}return 'Fyll inn temperatur eller motstand.';}},
 {id:'raa',emne:'au.tall',navn:'Siemens analog råverdi',info:'0–27 648 tilsvarer 0–100 % av måleområdet.',f:[N('min','Måleområde min',''),N('max','Måleområde max',''),N('raw','Råverdi',''),N('val','Måleverdi','')],
  solve(v){if(v.min==null||v.max==null)return 'Fyll inn måleområdet.';const sp=v.max-v.min;
   if(v.raw!=null){const x=v.min+v.raw/27648*sp;return {r:[['Måleverdi',x,'']],s:[`Verdi = Min + Rå / 27 648 · (Max − Min) = ${R1(x)}`]};}
   if(v.val!=null){const raw=(v.val-v.min)/sp*27648;return {r:[['Råverdi',Math.round(raw),'']],s:[`Rå = (Verdi − Min) / (Max − Min) · 27 648 = ${R1(raw)}`]};}return 'Fyll inn råverdi eller måleverdi.';}},
 {id:'tall',emne:'au.tall',navn:'Tallsystemer',info:'Desimal, binær og heksadesimal. Fyll inn én av dem.',f:[T('dec','Desimal'),T('bin','Binær'),T('hex','Heksadesimal')],
  solve(v){let n=null;const d=String(v.dec||'').trim(),b=String(v.bin||'').replace(/\s/g,''),h=String(v.hex||'').trim().replace(/h$/i,'').replace(/^0x/i,'');
   if(d){if(!/^\d+$/.test(d))return 'Desimal må være et heltall.';n=+d;}else if(b){if(!/^[01]+$/.test(b))return 'Binær kan bare inneholde 0 og 1.';n=parseInt(b,2);}else if(h){if(!/^[0-9a-f]+$/i.test(h))return 'Heksadesimal kan bare inneholde 0–9 og A–F.';n=parseInt(h,16);}else return 'Fyll inn ett av tallene.';
   const bs=n.toString(2),pad=bs.padStart(Math.ceil(bs.length/4)*4,'0').replace(/(.{4})(?=.)/g,'$1 ');return {r:[['Desimal',String(n),''],['Binær',pad,''],['Hex',n.toString(16).toUpperCase()+'h','']],s:['Binær: vektene 1, 2, 4, 8, 16 … der det står 1','Hex: hvert siffer er 4 bit (A = 10 … F = 15)']};}},
 {id:'trekant',emne:'ma.rett',navn:'Rettvinklet trekant',info:'Fyll inn to av sidene, eller én side og vinkelen v.',f:[N('a','Hosliggende katet a',''),N('b','Motstående katet b',''),N('c','Hypotenus c',''),N('v','Vinkel v','°')],
  solve(v){let {a,b,c}=v,V=v.v;if(giv(v,['a','b','c','v'])<2)return 'Fyll inn to verdier.';const s=[];const r=x=>x*PI/180;
   if(V!=null&&(V<=0||V>=90))return 'Vinkelen må være mellom 0 og 90°.';
   if(V==null){if(c==null){c=Math.hypot(a,b);s.push(`c = √(a² + b²) = ${R1(c)}`);}else if(a==null){if(b>=c)return 'Hypotenusen må være lengst.';a=Math.sqrt(c*c-b*b);s.push(`a = √(c² − b²) = ${R1(a)}`);}else if(b==null){if(a>=c)return 'Hypotenusen må være lengst.';b=Math.sqrt(c*c-a*a);s.push(`b = √(c² − a²) = ${R1(b)}`);}V=Math.atan2(b,a)*DEG;s.push(`v = tan⁻¹(b / a) = ${R1(V)}°`);}
   else{if(c!=null){a=c*Math.cos(r(V));b=c*Math.sin(r(V));s.push('a = c · cos v, b = c · sin v');}else if(a!=null){b=a*Math.tan(r(V));c=a/Math.cos(r(V));s.push('b = a · tan v, c = a / cos v');}else{a=b/Math.tan(r(V));c=b/Math.sin(r(V));s.push('a = b / tan v, c = b / sin v');}}
   return {r:[['a',a,''],['b',b,''],['c',c,''],['v',V,'°']],s};}}
];
function calcHtml(){
  if(!OP.calc){
    const grp={};CALC.forEach(c=>{const f=FAG_OF[c.emne];(grp[f.id]=grp[f.id]||[]).push(c);});
    return FAG.filter(f=>grp[f.id]).map(f=>`<div class="card"><h2 style="margin:0 0 10px;font-size:16px">${esc(f.navn)}</h2><div class="calcs">${grp[f.id].map(c=>`<button class="calcbtn" onclick="openCalc('${c.id}')"><b>${esc(c.navn)}</b><span>${esc(c.info)}</span></button>`).join('')}</div></div>`).join('');
  }
  const c=CALC.find(x=>x.id===OP.calc), vals=OP.vals[c.id]||{};
  const fields=c.f.map(f=>{const id='cf-'+f.k, val=vals[f.k]!=null?vals[f.k]:(f.def&&f.type!=='sel'?'':'');
    if(f.type==='sel') return `<label class="${f.wide?'wide':''}">${esc(f.l)}<select id="${id}" data-k="${f.k}">${f.opts.map(([v,l])=>`<option value="${v}" ${String(vals[f.k]??f.def)===v?'selected':''}>${esc(l)}</option>`).join('')}</select></label>`;
    return `<label class="${f.wide?'wide':''}">${esc(f.l)}${f.u?` (${esc(f.u)})`:''}<input id="${id}" data-k="${f.k}" ${f.type==='num'?'inputmode="decimal"':''} autocomplete="off" placeholder="${esc(f.ph||f.def||'')}" value="${esc(val)}"></label>`;}).join('');
  return `<div class="card"><div class="top" style="margin-bottom:6px"><button onclick="OP.calc=null;renderFormler()">← Alle kalkulatorer</button></div><h2 style="margin:0 0 4px;font-size:18px">${esc(c.navn)}</h2><p class="hint" style="margin:0">${esc(c.info)}</p>
  <div class="cform">${fields}</div><div id="cres" aria-live="polite"></div>
  <div class="actions"><button class="btn ghost" onclick="clearCalc()">Tøm</button><button class="btn ghost" onclick="practiceEmne('${c.emne}')">Øv på ${esc(EMNE[c.emne].navn)}</button></div></div>`;
}
function openCalc(id){OP.sub='regn';OP.calc=id;ui.tab='formler';view='home';renderFormler();window.scrollTo(0,0);}
function clearCalc(){OP.vals[OP.calc]={};renderFormler();}
function bindCalc(){($root||document).querySelectorAll('.cform input,.cform select').forEach(el=>el.addEventListener(el.tagName==='SELECT'?'change':'input',runCalc));runCalc();}
function runCalc(){
  const c=CALC.find(x=>x.id===OP.calc); if(!c)return; const raw={},v={};
  c.f.forEach(f=>{const el=$id('cf-'+f.k); raw[f.k]=el.value;
    if(f.type==='num'){const t=el.value.trim().replace(/\s/g,'').replace(',','.').replace('−','-'); const src=t===''&&f.def?String(f.def).replace(',','.'):t; v[f.k]=src===''?null:(isFinite(+src)?+src:NaN);} else v[f.k]=el.value;});
  OP.vals[c.id]=raw;
  const out=$id('cres'); const bad=c.f.find(f=>f.type==='num'&&Number.isNaN(v[f.k]));
  if(bad){out.innerHTML=`<div class="res"><div class="err">${esc(bad.l)} må være et tall.</div></div>`;return;}
  if(!c.f.some(f=>f.type!=='sel'&&raw[f.k].trim()!=='')){out.innerHTML='';return;}
  let res; try{res=c.solve(v);}catch(e){res='Kunne ikke regne ut med disse verdiene.';}
  if(typeof res==='string'){out.innerHTML=`<div class="res"><div class="err">${esc(res)}</div></div>`;return;}
  if(res.r.some(x=>typeof x[1]==='number'&&!isFinite(x[1]))){out.innerHTML=`<div class="res"><div class="err">Verdiene gir ikke et gyldig svar (deling på null?).</div></div>`;return;}
  out.innerHTML=`<div class="res">${res.r.map(([l,x,u])=>`<div class="r"><span>${esc(l)}</span><b>${esc(typeof x==='number'?fm(x,4):x)}${u?' '+esc(u):''}</b></div>`).join('')}</div><ul class="steps">${res.s.filter(Boolean).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;
}

/* ---------- Tabeller ---------- */
const TABS=[
 {fag:'el',navn:'Størrelser og enheter',h:['Størrelse','Symbol','Enhet'],r:[['Spenning','U','V'],['Strøm','I','A'],['Resistans','R','Ω'],['Konduktans','G','S'],['Effekt','P','W'],['Tilsynelatende effekt','S','VA'],['Reaktiv effekt','Q','VAr'],['Energi','W','J = Ws (1 kWh = 3,6 MJ)'],['Ladning','Q','C'],['Kapasitans','C','F'],['Induktans','L','H'],['Frekvens','f','Hz'],['Vinkelfrekvens','ω','rad/s'],['Impedans / reaktans','Z / X','Ω'],['Magnetisk fluks','Φ','Wb'],['Flukstetthet','B','T'],['Magnetisk feltstyrke','H','A/m'],['Elektrisk feltstyrke','E','V/m'],['Resistivitet','ρ','Ω·mm²/m']]},
 {fag:'ma',navn:'SI-prefikser',h:['Prefiks','Symbol','Faktor'],r:[['tera','T','10¹²'],['giga','G','10⁹'],['mega','M','10⁶'],['kilo','k','10³'],['–','–','1'],['milli','m','10⁻³'],['mikro','µ','10⁻⁶'],['nano','n','10⁻⁹'],['piko','p','10⁻¹²']]},
 {fag:'el',navn:'Materialer',h:['Materiale','ρ (Ω·mm²/m)','α (1/°C)'],r:[['Kobber','0,0175','0,0039'],['Aluminium','0,028','0,0039'],['Platina (PT100)','–','0,00385']],n:'Samme verdier som i oppgavene i appen. Sjekk tabellen i boka hvis oppgaven oppgir andre.'},
 {fag:'el',navn:'Standard tverrsnitt',h:['mm²'],r:[['0,75 · 1 · 1,5 · 2,5 · 4 · 6 · 10 · 16 · 25 · 35 · 50 · 70 · 95 · 120 · 150 · 185 · 240']],n:'Strømføringsevnen avhenger av forlegningen. Slå opp i NEK 400.'},
 {fag:'el',navn:'E12-rekken',h:['Standardverdier'],r:[['10 · 12 · 15 · 18 · 22 · 27 · 33 · 39 · 47 · 56 · 68 · 82']],n:'Ganges med 1, 10, 100, 1 k … (f.eks. 4,7 kΩ og 470 Ω).'},
 {fag:'el',navn:'Fargekode for motstander',h:['Farge','Siffer','Multiplikator','Toleranse'],r:[['Svart','0','× 1',''],['Brun','1','× 10','1 %'],['Rød','2','× 100','2 %'],['Oransje','3','× 1 k',''],['Gul','4','× 10 k',''],['Grønn','5','× 100 k','0,5 %'],['Blå','6','× 1 M','0,25 %'],['Fiolett','7','× 10 M','0,1 %'],['Grå','8','',''],['Hvit','9','',''],['Gull','','× 0,1','5 %'],['Sølv','','× 0,01','10 %']]},
 {fag:'el',navn:'Opp- og utlading (RC og RL)',h:['Tid','Opplading','Utlading'],r:[['1 τ','63,2 %','36,8 %'],['2 τ','86,5 %','13,5 %'],['3 τ','95,0 %','5,0 %'],['4 τ','98,2 %','1,8 %'],['5 τ','99,3 %','0,7 %']]},
 {fag:'el',navn:'Synkront turtall',h:['Poler','Polpar','50 Hz','60 Hz'],r:[['2','1','3000','3600'],['4','2','1500','1800'],['6','3','1000','1200'],['8','4','750','900'],['10','5','600','720'],['12','6','500','600']]},
 {fag:'ma',navn:'Sinus, cosinus og tangens',h:['v','sin','cos','tan'],r:[['0°','0','1','0'],['30°','0,5','0,866','0,577'],['45°','0,707','0,707','1'],['60°','0,866','0,5','1,732'],['90°','1','0','–']]},
 {fag:'au',navn:'4–20 mA og Siemens råverdi',h:['Andel','mA','Råverdi'],r:[['0 %','4','0'],['25 %','8','6 912'],['50 %','12','13 824'],['75 %','16','20 736'],['100 %','20','27 648']]},
 {fag:'au',navn:'Binær og heksadesimal',h:['Desimal','Binær','Hex'],r:Array.from({length:16},(_,i)=>[String(i),i.toString(2).padStart(4,'0'),i.toString(16).toUpperCase()])},
 {fag:'ma',navn:'Greske bokstaver',h:['Tegn','Navn','Brukes til'],r:[['α','alfa','vinkel, temperaturkoeffisient'],['Δ δ','delta','endring'],['ε','epsilon','permittivitet'],['η','eta','virkningsgrad'],['λ','lambda','bølgelengde'],['µ','my','permeabilitet, mikro'],['π','pi','3,1416'],['ρ','rho','resistivitet'],['τ','tau','tidskonstant'],['φ','fi','fasevinkel'],['Φ','Fi','magnetisk fluks'],['ω','omega','vinkelfrekvens'],['Ω','Omega','ohm']]}
];
function tablesHtml(){
  return `<p class="hint" style="margin:0 0 10px">Søk i Formler-fanen finner også kalkulatorer.</p>`+TABS.map(t=>{const f=FAG.find(x=>x.id===t.fag);
    return `<div class="card"><div class="fagtag">${esc(f.kort||f.navn)}</div><h2 style="margin:2px 0 8px;font-size:16px">${esc(t.navn)}</h2><div class="tblwrap"><table class="tbl"><thead><tr>${t.h.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${t.r.map(r=>`<tr>${r.map((x,i)=>`<td class="${i?'m':''}">${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${t.n?`<p class="hint">${esc(t.n)}</p>`:''}</div>`;}).join('');
}

/* ---------- Jukselapp ---------- */
function jukseRows(){const all=refRows();return opp.pins.map(id=>all.find(r=>r.id===id)).filter(Boolean).concat(opp.egne.filter(e=>!opp.pins.includes('egen:'+e.id)).map(e=>({id:'egen:'+e.id,k:e.k,v:e.v,emne:null,fag:'egne'})));}
function jukseHtml(){
  const rows=jukseRows(); let h=`<div class="card"><h2 style="margin:0 0 4px;font-size:18px">Jukselappen din</h2><p class="hint" style="margin:0 0 6px">Trykk ☆ ved en formel for å legge den her. Egne formler og notater kan du skrive inn under.</p>`;
  if(!rows.length) h+=`<div class="empty">Tom ennå. Gå til Formler og stjernemerk det du vil ha med.</div>`;
  else {const byFag={};rows.forEach(r=>(byFag[r.fag]=byFag[r.fag]||[]).push(r));
    Object.entries(byFag).forEach(([fid,rs])=>{const f=FAG.find(x=>x.id===fid);h+=`<div class="ehead"><h3>${esc(f?f.navn:'Egne formler og notater')}</h3></div>`+rs.map(r=>r.fag==='egne'?`<div class="fi"><div style="min-width:0"><div class="k">${esc(r.k)}</div><div class="v">${esc(r.v)}</div></div><div class="side"><button class="mini" onclick="delEgen('${esc(r.id.slice(5))}')" aria-label="Slett ${esc(r.k)}">Slett</button></div></div>`:rowHtml(r,false)).join('');});}
  h+=`<div class="own"><input id="ek" maxlength="80" placeholder="Tittel, f.eks. Spenningsfall trefase"><textarea id="ev" maxlength="400" placeholder="Formel eller notat"></textarea><button class="btn ghost" onclick="addEgen()">Legg til egen formel</button></div></div>`;
  if(rows.length) h+=`<div class="actions"><button class="btn" onclick="downloadJukse()">Last ned som utskrift</button></div><p class="hint" style="text-align:center">Lagres som en HTML-fil du kan skrive ut på ett ark. Sjekk hvilke hjelpemidler som er lov på eksamen.</p>`;
  return h;
}
function addEgen(){const k=$id('ek').value.trim(),v=$id('ev').value.trim();if(!k||!v){toast('Skriv både tittel og formel');return;}opp.egne.push({id:Date.now().toString(36),k,v});saveOpp();renderFormler();}
function delEgen(id){opp.egne=opp.egne.filter(e=>e.id!==id);opp.pins=opp.pins.filter(p=>p!=='egen:'+id);saveOpp();renderFormler();}
async function downloadJukse(){
  const rows=jukseRows();const byFag={};rows.forEach(r=>(byFag[r.fag]=byFag[r.fag]||[]).push(r));
  const body=Object.entries(byFag).map(([fid,rs])=>{const f=FAG.find(x=>x.id===fid);return `<h2>${esc(f?f.navn:'Egne')}</h2>`+rs.map(r=>`<div class="i"><b>${esc(r.k)}</b><pre>${esc(r.v)}</pre></div>`).join('');}).join('');
  const html=`<!DOCTYPE html><html lang="no"><head><meta charset="utf-8"><title>Jukselapp</title><style>@page{size:A4;margin:10mm}body{font:10pt/1.3 Arial,sans-serif;columns:2;column-gap:8mm;margin:0}h1{column-span:all;font-size:13pt;margin:0 0 4mm}h2{font-size:10.5pt;margin:3mm 0 1mm;border-bottom:1px solid #999}.i{break-inside:avoid;margin:0 0 2mm}pre{font:9.5pt/1.25 Consolas,monospace;margin:0;white-space:pre-wrap}</style></head><body><h1>Jukselapp · ${new Date().toLocaleDateString('nb-NO')}</h1>${body}</body></html>`;
  EV.lastNed('jukselapp.html',html,'text/html');
}

/* ---------- Lenker inn fra kontrollpanelet (#oppslag=…, #regn=…, #dagens) ---------- */
function applyHash(parts){
  parts=parts||[]; const key=parts[0]||''; const arg=decodeURIComponent(parts.slice(1).join('/'));
  if(key==='dagens'){view='home';ui.tab='ov';render();startDaily();return true;}
  if(key==='ov'){view='home';ui.tab='ov';render();return true;}
  if(!['oppslag','regn','tabeller','jukselapp'].includes(key))return false;
  view='home';ui.tab='formler';OP.sub=key==='oppslag'?'formler':key==='jukselapp'?'jukse':key;
  if(key==='oppslag')OP.q=arg||''; if(key==='regn')OP.calc=CALC.some(c=>c.id===arg)?arg:null;
  render(); return true;
}

/* ---------- Økter ---------- */
function modeOk(i,m){return m==='blandet'||i.type===m;}
function startSelected(){
  const now=Date.now();
  let pool=ITEMS.filter(i=>ui.sel.includes(i.emne)&&modeOk(i,ui.mode));
  if(!pool.length){toast('Ingen kort av denne typen i valgte emner');return;}
  const prio=i=>{const r=prog.items[i.id];if(!r)return 1;if(r.due<=now)return 0;return 2+(r.due-now)/DAY;};
  pool=shuffle(pool).sort((a,b)=>prio(a)-prio(b));
  const n=ui.count==='alle'?pool.length:+ui.count;
  let list=pool.slice(0,n);
  // regneoppgaver får nye tall – fyll opp med flere hvis utvalget er lite
  const calcs=pool.filter(i=>i.type==='calc');
  while(list.length<n&&calcs.length&&ui.count!=='alle') list.push(pick(calcs));
  startSession(shuffle(list));
}
function startDaily(){
  const now=Date.now(); let list=shuffle(dueList());
  if(list.length<12){
    const started=new Set(Object.keys(prog.items).map(id=>id.split('#')[0]));
    const fresh=shuffle(ITEMS.filter(i=>!prog.items[i.id])).sort((a,b)=>(started.has(b.emne)-started.has(a.emne)));
    list=list.concat(fresh.slice(0,12-list.length));
  }
  if(!list.length){toast('Du har vært gjennom alt – velg emner for å øve mer');return;}
  startSession(list.slice(0,25));
}
function startSession(list){
  S={q:list.map(item=>({item})),i:0,log:[],requeued:new Set(),state:null,t0:Date.now()};
  view='session'; $dock.innerHTML=''; prepare(); render(); window.scrollTo(0,0);
}
function prepare(){
  const cur=S.q[S.i]; S.state={answered:false,shown:false};
  if(cur.item.type==='calc') cur.inst=cur.item.gen();
  if(cur.item.type==='mc'){const g=cur.item.gen();const idx=g.keep?g.opts.map((_,k)=>k):shuffle(g.opts.map((_,k)=>k));cur.inst={q:g.q,opts:idx.map(k=>g.opts[k]),correct:idx.indexOf(g.correct),expl:g.expl};}
}
function renderSession(){
  const cur=S.q[S.i], it=cur.item, st=S.state, e=EMNE[it.emne];
  const typeName={flash:'Kort',calc:'Regning',mc:'Formelvalg'}[it.type];
  let h=`<div class="top"><button onclick="endSession()">✕ Avslutt</button><div class="prog"><div style="width:${100*S.i/S.q.length}%"></div></div><span class="cnt">${S.i+1}/${S.q.length}</span></div>`;
  h+=`<div class="card"><div class="tag"><b>${typeName}</b> · ${esc(e.navn)}</div>`;
  if(it.type==='flash'){
    h+=`<p class="q">${esc(it.front)}</p>`;
    if(!st.shown) h+=`<p class="hint">Si eller skriv svaret for deg selv først – så sjekker du.</p><div class="actions"><button class="btn" onclick="showFlash()">Vis svar</button></div>`;
    else h+=`<div class="ans">${esc(it.back)}</div><div class="actions"><button class="btn bad" onclick="gradeFlash(false)">Kunne det ikke</button><button class="btn ok" onclick="gradeFlash(true)">Kunne det</button></div>`;
  } else if(it.type==='calc'){
    const g=cur.inst;
    h+=`<p class="q">${g.q}</p>`;
    h+=`<form class="inrow" onsubmit="event.preventDefault();checkCalc()"><input id="cin" inputmode="decimal" autocomplete="off" placeholder="Svar" ${st.answered?'disabled':''} value="${st.answered?esc(st.raw):''}">${g.unit?`<span class="unit">${esc(g.unit)}</span>`:''}${st.answered?'':'<button class="btn">Sjekk</button>'}</form>`;
    if(!st.answered) h+=`<p class="hint">Bruk komma eller punktum. Svaret godtas innenfor ±${g.tol===0?'0':Math.round(100*(g.tol??0.02))} %.</p><div class="actions"><button class="btn ghost" onclick="giveUp()">Vis løsning</button></div>`;
    else h+=`<div class="fb ${st.ok?'ok':'bad'}"><h3>${st.ok?'Riktig! ✓':st.gaveUp?'Løsning':'Ikke helt'}</h3>${st.ok?'':`<div>Riktig svar: <b class="f">${fm(g.ans)} ${esc(g.unit)}</b></div>`}<ul class="steps">${g.steps.map(s=>`<li>${s}</li>`).join('')}</ul></div><div class="actions"><button class="btn" onclick="next()">Neste →</button></div>`;
  } else {
    const g=cur.inst;
    h+=`<p class="q">${g.q}</p><div class="opts">${g.opts.map((o,k)=>{let c='';if(st.answered){if(k===g.correct)c='right';else if(k===st.pick)c='wrong';}return `<button class="opt ${c}" ${st.answered?'disabled':''} onclick="pickOpt(${k})">${esc(o)}</button>`;}).join('')}</div>`;
    if(st.answered) h+=`<div class="fb ${st.ok?'ok':'bad'}"><h3>${st.ok?'Riktig! ✓':'Ikke helt'}</h3><div>${g.expl||''}</div></div><div class="actions"><button class="btn" onclick="next()">Neste →</button></div>`;
  }
  h+=`</div>`;
  $app.innerHTML=h;
  if(it.type==='calc'&&!st.answered){const el=$id('cin');if(el&&matchMedia('(pointer:fine)').matches)el.focus();}
  else { const b=$app.querySelector('.actions .btn:last-child'); if(b&&matchMedia('(pointer:fine)').matches) b.focus(); }
}
function showFlash(){S.state.shown=true;render();}
function gradeFlash(ok){try{done(ok);}catch(e){console.error(e);}next();}
function checkCalc(){
  const raw=$id('cin').value.trim(); if(!raw)return;
  const x=Number(raw.replace(/\s/g,'').replace(',','.').replace('−','-'));
  if(!isFinite(x)){toast('Skriv et tall');return;}
  const g=S.q[S.i].inst, tol=g.tol??0.02;
  const ok=tol===0?Math.abs(x-g.ans)<1e-9:Math.abs(x-g.ans)<=Math.max(tol*Math.abs(g.ans),1e-9);
  Object.assign(S.state,{answered:true,ok,raw}); done(ok); render();
}
function giveUp(){Object.assign(S.state,{answered:true,ok:false,gaveUp:true,raw:''});done(false);render();}
function pickOpt(k){const g=S.q[S.i].inst;const ok=k===g.correct;Object.assign(S.state,{answered:true,ok,pick:k});done(ok);render();}
function done(ok){
  const cur=S.q[S.i]; try{record(cur.item,ok);}catch(e){console.error(e);} S.log.push({cur,ok});
  // feil → ta kortet igjen litt senere i samme økt (én gang)
  if(!ok&&!S.requeued.has(cur.item.id)){S.requeued.add(cur.item.id);S.q.splice(Math.min(S.i+4,S.q.length),0,{item:cur.item,again:true});}
}
function next(){S.i++; if(S.i>=S.q.length){view='result';render();window.scrollTo(0,0);return;} prepare(); render(); window.scrollTo(0,0);}
function endSession(){ if(S.log.length){view='result';} else view='home'; render(); }

function renderResult(){
  const first=S.log.filter(l=>!l.cur.again), right=first.filter(l=>l.ok).length;
  const missed=[]; const seen=new Set();
  first.forEach(l=>{if(!l.ok&&!seen.has(l.cur.item.id)){seen.add(l.cur.item.id);missed.push(l.cur);}});
  const pct=first.length?Math.round(100*right/first.length):0;
  let h=header().replace(/<div class="tabs">[\s\S]*<\/div>$/,'');
  h+=`<div class="card" style="text-align:center"><div class="tag">Økt ferdig</div><div class="score">${right}/${first.length}</div><p style="margin:0;color:var(--muted)">${pct>=90?'Sterkt! 💪':pct>=70?'Godt jobbet – nesten der.':pct>=40?'Bra start. Feilene kommer tilbake snart.':'Tøft emne – repetisjon gjør susen.'}</p></div>`;
  if(missed.length){
    h+=`<div class="card"><h3 style="margin:0 0 4px">Dette bør du se på igjen</h3>`;
    missed.forEach(c=>{const it=c.item;let q,a;
      if(it.type==='flash'){q=esc(it.front);a=esc(it.back).replace(/\n/g,'<br>');}
      else if(it.type==='calc'){q=c.inst.q;a=`${fm(c.inst.ans)} ${esc(c.inst.unit)} — ${c.inst.steps[0]}`;}
      else {q=c.inst.q;a=esc(c.inst.opts[c.inst.correct]);}
      h+=`<div class="miss"><div>${q}</div><div class="a">${a}</div></div>`;});
    h+=`</div>`;
  }
  h+=`<div class="actions">${missed.length?`<button class="btn" onclick="retryMissed()">Øv på feilene</button>`:''}<button class="btn ghost" onclick="home()">Tilbake</button></div>`;
  const mins=Math.max(1,Math.round((Date.now()-(S.t0||Date.now()))/60000));
  h+=`<p class="fs-note">Økten tok ca. ${mins} min. Studietiden føres automatisk i fremgangen din.</p>`;
  S.missed=missed.map(c=>c.item);
  $app.innerHTML=h; $dock.innerHTML='';
}
function retryMissed(){startSession(shuffle(S.missed));}
function home(){view='home';S=null;render();window.scrollTo(0,0);}

document.addEventListener('keydown',ev=>{
  if(view!=='session'||!S||!$mounted())return; const it=S.q[S.i].item, st=S.state;
  if(it.type==='flash'){ if(!st.shown&&(ev.key===' '||ev.key==='Enter')){ev.preventDefault();showFlash();} else if(st.shown&&ev.key==='1')gradeFlash(false); else if(st.shown&&ev.key==='2')gradeFlash(true); }
  else if(it.type==='mc'&&!st.answered&&/^[1-4]$/.test(ev.key)){const k=+ev.key-1;if(k<S.q[S.i].inst.opts.length)pickOpt(k);}
});

/* ---------- Montering i Elektroverkstedet (#/fagskole) ---------- */
function syncTheme(host){const t=document.documentElement.dataset.theme; if(t) host.setAttribute('data-theme',t); else host.removeAttribute('data-theme');}
window.EV=window.EV||{};
EV.fagskole={
  mount(main,parts){
    const host=document.createElement('div'); host.className='fs-host';
    main.appendChild(host);
    $root=host.attachShadow({mode:'open'});
    $root.innerHTML='<link rel="stylesheet" href="css/fagskole.css"><div class="wrap" id="app"></div><div id="dock"></div>';
    $app=$root.getElementById('app'); $dock=$root.getElementById('dock');
    syncTheme(host);
    new MutationObserver(()=>syncTheme(host)).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
    document.title='Øvingsappen · Elektroverkstedet';
    if(view==='session'&&S&&!(parts&&parts[1])){render();return;}
    if(!applyHash((parts||[]).slice(1))){ if(view==='result'&&!S) view='home'; render(); }
  },
  stats(){
    const now=Date.now();
    return {due:dueList().length,kort:ITEMS.length,startet:Object.keys(prog.items).length,
      mestret:Object.values(prog.items).filter(r=>r.b>=4).length,streak:prog.streak,
      fag:FAG.map(f=>({id:f.id,navn:f.navn,mestring:fagMastery(f)})),
      svake:Object.keys(EMNE).map(id=>({id,navn:EMNE[id].navn,m:mastery(id),n:itemsIn(id).length})).filter(e=>e.n&&e.m>0&&e.m<50).sort((a,b)=>a.m-b.m).slice(0,5)};
  },
  // Til «Dagens økt»: et utvalg forfalte og nye kort
  utvalg(n){const due=shuffle(dueList()); if(due.length>=n) return due.slice(0,n);
    const fresh=shuffle(ITEMS.filter(i=>!prog.items[i.id])); return due.concat(fresh.slice(0,n-due.length));},
  start(list){location.hash='#/fagskole'; setTimeout(()=>startSession(list),0);},
  ITEMS, FAG, record
};
EV.pages=EV.pages||{}; EV.pages.fagskole=(main,parts)=>EV.fagskole.mount(main,parts);
initCloud();
