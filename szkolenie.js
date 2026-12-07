'use strict';
// Generator prezentacji na miesięczne spotkanie szkoleniowe z lektorem.
// Slajdy są dla lektora (bez dokładnych minut, ton koleżeński); ściąga menedżera
// (z minutami i dowodami) jest w notatkach prelegenta każdego slajdu.
const fs=require('fs'),path=require('path');
const PptxGenJS=require('pptxgenjs');
const J=s=>{try{return JSON.parse(s)}catch(e){return null}};
const EL=[['rozgrzewka','Rozgrzewka'],['powtorka_poczatek','Powtórka na początku'],['powtorka_koniec','Powtórka na końcu'],['pytania_do_ucznia','Pytania do ucznia'],['poprawianie_bledow','Poprawianie błędów'],['uczen_zadaje_pytania','Uczeń zadaje pytania']];
const C={tl:'0F766E',tx:'1A2B2B',sub:'5B6B6B',bg:'FFFFFF',jas:'E6F2F1',ok:'0A6B3D',zle:'B3261E',zol:'B7791F'};
function jpgSize(f){try{const b=fs.readFileSync(f);let i=2;while(i<b.length){if(b[i]!=0xFF){i++;continue}const m=b[i+1];if(m>=0xC0&&m<=0xCF&&m!=0xC4&&m!=0xC8&&m!=0xCC)return{h:b.readUInt16BE(i+5),w:b.readUInt16BE(i+7)};i+=2+b.readUInt16BE(i+2)}}catch(e){}return{w:16,h:9}}
const pct=(a,b)=>b?Math.round(100*a/b):null;
const mm=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(Math.floor(s%60)).padStart(2,'0');
function top(list,n){const m=new Map();list.forEach(x=>{const k=String(x||'').trim();if(!k)return;const key=k.toLowerCase().replace(/[^\p{L}\p{N} ]/gu,'').slice(0,60);const e=m.get(key)||{t:k,n:0};e.n++;m.set(key,e)});return[...m.values()].sort((a,b)=>b.n-a.n).slice(0,n)}
const dPl=d=>{const[y,m,x]=String(d||'').split('-');return x?`${x}.${m}.${y}`:d||''};

// Zbiera fakty z analiz (jedno źródło prawdy: zapisane pola analizy)
function collect(db,{lektor_id,od,do:dd,owner}){
  const L=db.prepare('select * from lektorzy where id=?').get(lektor_id);if(!L)throw Error('Nie znaleziono lektora');
  let rows=db.prepare('select id,date,kursant_id,analysis,ratio,klatki,status,test,sent from nagrania where lektor_id=? and analysis is not null and date>=? and date<=? and coalesce(test,0)=0 and status!=\'Odrzucona\' and status!=\'Odrzucony\' order by date,id').all(lektor_id,od||'0000-01-01',dd||'9999-12-31');
  const kn=id=>(db.prepare('select name from kursanci where id=?').get(id)||{}).name||'(brak kursanta)';
  const les=rows.map(r=>({id:r.id,date:r.date,kursant_id:r.kursant_id,kursant:kn(r.kursant_id),a:J(r.analysis)||{},ratio:J(r.ratio),klatki:J(r.klatki)||[],status:r.status})).filter(x=>x.a&&Object.keys(x.a).length);
  return{L,les,nz:les.filter(x=>x.status!='Zatwierdzony').length};
}
function facts(D){
  const les=D.les,n=les.length,F={n,kurs:[...new Set(les.map(l=>l.kursant))]};
  F.uczen=les.map(l=>l.ratio&&l.ratio.kursant_pct).filter(v=>v!=null);F.uczenSr=F.uczen.length?Math.round(F.uczen.reduce((a,b)=>a+b,0)/F.uczen.length):null;
  F.spelniaMowienie=F.uczen.filter(v=>v>=57).length;
  F.el={};EL.forEach(([k,lab])=>{const ev=les.map(l=>(l.a.elementy||{})[k]).filter(e=>e&&(e.status=='tak'||e.status=='nie'));F.el[k]={lab,tak:ev.filter(e=>e.status=='tak').length,oc:ev.length}});
  const tem=les.map(l=>l.a.elementy&&l.a.elementy.tempo&&l.a.elementy.tempo.ocena).filter(t=>t&&t!='nie da się ocenić');F.tempo={szybkie:tem.filter(t=>t=='zbyt szybkie').length,wolne:tem.filter(t=>t=='zbyt wolne').length,oc:tem.length};
  const pol=les.filter(l=>Array.isArray(l.a.checklist)&&l.a.checklist[1]);F.polski={zle:pol.filter(l=>l.a.checklist[1].v=='!').length,oc:pol.length};
  F.druk=les.filter(l=>l.a.zakazane&&l.a.zakazane.druk&&l.a.zakazane.druk.status=='tak');F.zakup=les.filter(l=>l.a.zakazane&&l.a.zakazane.zakup&&l.a.zakazane.zakup.status=='tak');
  const mat=les.map(l=>l.a.materialy).filter(m=>m&&m.zrodlo=='klatki z wideo');F.mat={oc:mat.length,fiszki:mat.filter(m=>m.fiszki=='tak').length,inter:mat.filter(m=>m.interaktywne=='tak').length,narz:top(mat.flatMap(m=>m.narzedzia||[]),6).map(x=>x.t)};
  F.mocne=top(les.flatMap(l=>[...(l.a.lektor&&l.a.lektor.dobre||[]),...(l.a.werdykt&&l.a.werdykt.mocne_strony||[])]),6);
  F.popraw=top(les.flatMap(l=>[...(l.a.lektor&&l.a.lektor.popraw||[]),...(l.a.werdykt&&l.a.werdykt.co_zmienic||[])]),6);
  F.powt=top(les.flatMap(l=>l.a.lektor&&l.a.lektor.powtarzajace||[]),5);
  F.dzial=top(les.flatMap(l=>l.a.lektor&&l.a.lektor.dzialania||[]),5);
  F.hw={tak:les.filter(l=>(l.a.podsumowanie_lekcji||{}).praca_domowa&&l.a.podsumowanie_lekcji.praca_domowa.zadana=='tak').length};
  F.perK=F.kurs.map(k=>{const ls=les.filter(l=>l.kursant==k),u=ls.map(l=>l.ratio&&l.ratio.kursant_pct).filter(v=>v!=null),c=key=>{const e=ls.map(l=>(l.a.elementy||{})[key]).filter(e=>e&&(e.status=='tak'||e.status=='nie'));return e.length?pct(e.filter(x=>x.status=='tak').length,e.length):null};return{k,n:ls.length,uczen:u.length?Math.round(u.reduce((a,b)=>a+b,0)/u.length):null,roz:c('rozgrzewka'),pow:c('powtorka_poczatek'),pyt:c('pytania_do_ucznia')}});
  // postęp: pierwsza vs druga połowa okresu
  if(n>=4){const h=Math.floor(n/2),A=les.slice(0,h),B=les.slice(h);const rate=(arr,k)=>{const e=arr.map(l=>(l.a.elementy||{})[k]).filter(e=>e&&(e.status=='tak'||e.status=='nie'));return e.length?pct(e.filter(x=>x.status=='tak').length,e.length):null};F.postep=EL.map(([k,lab])=>({lab,a:rate(A,k),b:rate(B,k)})).filter(x=>x.a!=null&&x.b!=null)}
  return F}
// Dowody z minutami – tylko do ściągi menedżera
function dowody(D,key,status,max=4){const o=[];D.les.forEach(l=>{const e=(l.a.elementy||{})[key];if(e&&e.status==status&&e.dowod)o.push(`${dPl(l.date)}, ${l.kursant}: ${e.dowod}`)});return o.slice(0,max)}

async function build(db,P,UP,claude){
  const D=collect(db,P);if(!D.les.length)throw Error('Brak przeanalizowanych lekcji tego lektora w wybranym okresie (lekcje testowe i odrzucone są pomijane).');
  const F=facts(D),L=D.L,imie=L.name;let ai=null,aiBlad=null;
  if(P.ai&&claude){try{const dane={lektor:imie,okres:[P.od,P.do],lekcji:F.n,kursantow:F.kurs.length,uczen_mowi_srednio_proc:F.uczenSr,elementy:Object.fromEntries(Object.values(F.el).map(e=>[e.lab,e.oc?`${e.tak}/${e.oc}`:'brak oceny'])),tempo:F.tempo,polski_bez_potrzeby:F.polski,druk_zakup:{druk:F.druk.length,zakup:F.zakup.length},mocne:F.mocne.map(x=>x.t),do_poprawy:F.popraw.map(x=>x.t),powtarzajace:F.powt.map(x=>x.t)};
    const t=await claude(`Jesteś metodykiem szkoły językowej. Przygotuj treść miesięcznego spotkania szkoleniowego z lektorem (${imie}). Mów do lektora na „Ty”, luźno i życzliwie, ale konkretnie, po polsku. Opieraj się WYŁĄCZNIE na danych poniżej, niczego nie wymyślaj; jeśli ocen jest mało (1–2 lekcje), zaznacz to. Nie podawaj minut.\nDANE:\n${JSON.stringify(dane)}\n\nZwróć WYŁĄCZNIE JSON: {"wstep":"2-3 zdania na rozpoczęcie rozmowy, od tego co dobre","cele":["3 konkretne cele na kolejny miesiąc"],"pytania":["4 pytania do lektora, żeby rozmowa była dwustronna"],"sciaga":"5-8 zdań wskazówek dla prowadzącej spotkanie: o czym uważać, jak zacząć, jak zakończyć"}`,1800);
    const m=t.match(/\{[\s\S]*\}/);ai=m?JSON.parse(m[0]):null}catch(e){aiBlad=e.message}}
  const pp=new PptxGenJS();pp.layout='LAYOUT_WIDE';pp.title='Spotkanie szkoleniowe – '+imie;
  const W=13.33;
  const base=(tytul,notes)=>{const s=pp.addSlide();s.background={color:C.bg};s.addShape('rect',{x:0,y:0,w:W,h:0.18,fill:{color:C.tl}});s.addText(tytul,{x:0.6,y:0.35,w:W-1.2,h:0.8,fontSize:28,bold:true,color:C.tl,fontFace:'Calibri'});if(notes)s.addNotes(notes);return s};
  const bullets=(s,arr,o={})=>s.addText(arr.map(t=>({text:t,options:{bullet:true,breakLine:true}})),{x:0.7,y:1.4,w:o.w||W-1.4,h:o.h||5.2,fontSize:o.fs||20,color:C.tx,fontFace:'Calibri',valign:'top',paraSpaceAfter:10});
  const okP=(a,b)=>b?Math.round(100*a/b)+'%':'brak oceny';
  const okC=(a,b)=>!b?C.sub:a/b>=0.7?C.ok:a/b>=0.4?C.zol:C.zle;
  const okres=`${dPl(P.od)||'początek'} – ${dPl(P.do)||'dziś'}`;
  const stopka=D.nz?`\n\nUWAGA: ${D.nz} z ${F.n} analiz nie jest jeszcze zatwierdzonych. Przed spotkaniem zatwierdź je w „Analiza AI”.`:'';

  // 1. Tytuł
  let s=pp.addSlide();s.background={color:C.tl};
  s.addText('Spotkanie szkoleniowe',{x:0.8,y:2.0,w:W-1.6,h:0.9,fontSize:40,bold:true,color:'FFFFFF',fontFace:'Calibri'});
  s.addText(imie,{x:0.8,y:2.9,w:W-1.6,h:0.8,fontSize:32,color:'FFFFFF',fontFace:'Calibri'});
  s.addText(`Okres: ${okres}  ·  przeanalizowanych lekcji: ${F.n}`,{x:0.8,y:3.9,w:W-1.6,h:0.5,fontSize:18,color:'D5EDEA',fontFace:'Calibri'});
  s.addNotes(`ŚCIĄGA – START\n${ai&&ai.sciaga?ai.sciaga+'\n\n':''}Przypomnij, że to rozmowa o rozwoju, a nie o karaniu. Zacznij od tego, jak się lektorowi pracuje i czego potrzebuje.\n\nPodstawa: ${F.n} przeanalizowanych lekcji, ${F.kurs.length} kursant(ów). Wnioski z małej liczby lekcji traktuj orientacyjnie.${F.n<4?'\nTo mało lekcji – nie wyciągaj mocnych wniosków.':''}${stopka}${aiBlad?'\n\n(Opracowanie AI nie powstało: '+aiBlad+'. Cele i pytania poniżej są standardowe.)':''}`);

  // 2. Plan
  s=base('Plan spotkania','Zaproponuj plan i zapytaj, czy lektor chce coś dodać.');
  bullets(s,['Jak Ci się pracuje? Co jest trudne?','Co robisz dobrze','Elementy lekcji – gdzie jest jeszcze miejsce na rozwój','Materiały z Twoich lekcji','Cele na kolejny miesiąc','Twoje pytania i ustalenia']);

  // 3. Liczby
  s=base('Twój okres w liczbach',`ŚCIĄGA\nLekcji: ${F.n}. Kursanci: ${F.kurs.join(', ')}.\nUczeń mówi średnio ${F.uczenSr==null?'– (brak danych o proporcjach)':F.uczenSr+'%'}; wymóg to min. 57% czasu ucznia. Wymóg spełniło ${F.spelniaMowienie} z ${F.uczen.length} lekcji z pomiarem.\nProporcje są szacunkiem z transkrypcji.`);
  const kaf=[['Lekcji',String(F.n)],['Kursantów',String(F.kurs.length)],['Uczeń mówi średnio',F.uczenSr==null?'brak danych':F.uczenSr+'%'],['Lekcji z min. 57% ucznia',F.uczen.length?`${F.spelniaMowienie} z ${F.uczen.length}`:'brak danych']];
  kaf.forEach((k,i)=>{const x=0.7+i*3.05;s.addShape('roundRect',{x,y:1.8,w:2.8,h:2.2,fill:{color:C.jas},line:{color:C.jas},rectRadius:0.12});s.addText(k[1],{x,y:2.0,w:2.8,h:1.1,fontSize:36,bold:true,color:C.tl,align:'center',fontFace:'Calibri'});s.addText(k[0],{x,y:3.1,w:2.8,h:0.7,fontSize:16,color:C.sub,align:'center',fontFace:'Calibri'})});
  s.addText('To, żeby uczeń mówił więcej niż lektor, to jeden z najważniejszych wymogów naszej szkoły.',{x:0.7,y:4.6,w:W-1.4,h:0.8,fontSize:18,color:C.tx,fontFace:'Calibri'});

  // 4. Dobre
  const mocne=F.mocne.length?F.mocne.map(x=>x.t):['W tym okresie analizy nie wskazały wyraźnych mocnych stron do wypunktowania.'];
  s=base('Co robisz dobrze',`ŚCIĄGA\nZacznij od pochwały – to ustawia ton rozmowy.\n${F.mocne.map(x=>`• ${x.t}${x.n>1?` (pojawiało się w ${x.n} lekcjach)`:''}`).join('\n')||'Brak wyraźnych mocnych stron w analizach – poszukaj ich razem z lektorem.'}${ai&&ai.wstep?'\n\nPropozycja otwarcia: '+ai.wstep:''}`);
  bullets(s,mocne);

  // 5. Elementy lekcji
  const rows=[[{text:'Element lekcji',options:{bold:true,color:'FFFFFF',fill:{color:C.tl}}},{text:'W ilu lekcjach było',options:{bold:true,color:'FFFFFF',fill:{color:C.tl}}}]];
  Object.values(F.el).forEach(e=>rows.push([e.lab,{text:e.oc?`${e.tak} z ${e.oc}  (${okP(e.tak,e.oc)})`:'brak oceny',options:{bold:true,color:okC(e.tak,e.oc)}}]));
  if(F.tempo.oc)rows.push(['Tempo zajęć',{text:F.tempo.szybkie||F.tempo.wolne?`za szybkie: ${F.tempo.szybkie}, za wolne: ${F.tempo.wolne} z ${F.tempo.oc}`:`odpowiednie w ${F.tempo.oc} z ${F.tempo.oc}`,options:{bold:true,color:F.tempo.szybkie||F.tempo.wolne?C.zol:C.ok}}]);
  if(F.polski.oc)rows.push(['Polski bez potrzeby',{text:F.polski.zle?`pojawił się w ${F.polski.zle} z ${F.polski.oc} lekcji`:`nie zauważono (${F.polski.oc} lekcji)`,options:{bold:true,color:F.polski.zle?C.zol:C.ok}}]);
  const dn=EL.flatMap(([k,l])=>dowody(D,k,'nie',3).map(d=>`${l}: ${d}`));
  s=base('Elementy lekcji',`ŚCIĄGA (z minutami – nie pokazuj na slajdzie)\nCo było, a czego brakowało, z dowodami z nagrań:\n${dn.join('\n')||'Brak zapisanych dowodów braków.'}\n\nElementy „nie da się ocenić” nie są liczone jako brak.`);
  s.addTable(rows,{x:0.7,y:1.4,w:W-1.4,colW:[5.5,W-1.4-5.5],fontSize:16,fontFace:'Calibri',border:{type:'solid',color:'CCCCCC',pt:0.75},rowH:0.5,color:C.tx});

  // 6. Brakowało
  const brak=[];Object.values(F.el).forEach(e=>{if(e.oc&&e.tak/e.oc<0.7)brak.push(`${e.lab}: było w ${e.tak} z ${e.oc} lekcji`)});if(F.tempo.szybkie)brak.push(`Tempo bywało za szybkie (${F.tempo.szybkie} z ${F.tempo.oc} lekcji)`);if(F.polski.zle)brak.push(`Polski bez potrzeby: ${F.polski.zle} z ${F.polski.oc} lekcji`);
  F.popraw.slice(0,4).forEach(x=>brak.push(x.t));
  s=base('Czego brakowało / nad czym warto popracować',`ŚCIĄGA\nPoproś lektora, żeby sam ocenił te punkty, zanim je omówisz.\n${brak.map(b=>'• '+b).join('\n')}\n\nDowody z minutami:\n${[...dowody(D,'rozgrzewka','nie',2),...dowody(D,'powtorka_poczatek','nie',2),...dowody(D,'pytania_do_ucznia','nie',2),...dowody(D,'poprawianie_bledow','nie',2)].join('\n')||'–'}\n\nJeśli AI nic tu nie wskazało, powiedz to wprost – nie szukamy błędów na siłę.`);
  bullets(s,brak.length?brak.slice(0,8):['Analizy nie wskazały w tym okresie istotnych braków. Świetnie!'],{fs:19});

  // 7. Powtarzające się + zakazane
  const pow=F.powt.map(x=>x.t);if(F.druk.length)pow.push(`W ${F.druk.length} lekcji pojawiła się prośba o drukowanie materiałów – prosimy tego nie robić`);if(F.zakup.length)pow.push(`W ${F.zakup.length} lekcji pojawiła się prośba o kupno czegoś – prosimy tego nie robić`);
  if(pow.length){s=base('Co się powtarza',`ŚCIĄGA\nTe punkty wracały w kilku lekcjach.\n${F.druk.map(l=>`Druk – ${dPl(l.date)}, ${l.kursant}: ${(l.a.zakazane.druk||{}).dowod||''}`).join('\n')}\n${F.zakup.map(l=>`Zakup – ${dPl(l.date)}, ${l.kursant}: ${(l.a.zakazane.zakup||{}).dowod||''}`).join('\n')}\nZapytaj, skąd się to bierze (np. brak materiałów, nawyk).`);bullets(s,pow.slice(0,7),{fs:19})}

  // 8+. Materiały – klatki
  const kl=[];D.les.forEach(l=>{const d=path.join(UP,'klatki',String(l.id));const ok=l.klatki.filter(f=>fs.existsSync(path.join(d,f.f)));if(ok.length){const pick=ok.length<=2?ok:[ok[Math.floor(ok.length/3)],ok[Math.floor(2*ok.length/3)]];pick.forEach(f=>kl.push({l,f,p:path.join(d,f.f)}))}});
  const maxK=Math.min(kl.length,12),wyb=kl.length>maxK?kl.filter((_,i)=>i%Math.ceil(kl.length/maxK)==0).slice(0,maxK):kl;
  for(let i=0;i<wyb.length;i+=3){const gr=wyb.slice(i,i+3);const nr=Math.floor(i/3)+1,razem=Math.ceil(wyb.length/3);
    s=base(`Materiały z Twoich lekcji${razem>1?` (${nr}/${razem})`:''}`,`ŚCIĄGA\nKlatki z nagrań (z minutami):\n${gr.map(g=>`• ${dPl(g.l.date)}, ${g.l.kursant}, ${mm(g.f.t)}: ${((g.l.a.materialy||{}).opis||[]).slice(0,2).join('; ')||'brak opisu materiałów'}`).join('\n')}\n\nZapytaj: co tu zadziałało, a co nie? Czy to materiał własny, czy z podręcznika? Czy są tu gry interaktywne i fiszki (ich brak w tej klatce nie znaczy, że nie było ich na lekcji).`);
    const cw=(W-1.4-0.4*(gr.length-1))/gr.length;gr.forEach((g,j)=>{const sz=jpgSize(g.p),maxW=cw,maxH=4.4,sc=Math.min(maxW/sz.w,maxH/sz.h),w=sz.w*sc,h=sz.h*sc,x=0.7+j*(cw+0.4)+(cw-w)/2;s.addImage({path:g.p,x,y:1.5,w,h});s.addText(`${dPl(g.l.date)} · ${g.l.kursant}`,{x:0.7+j*(cw+0.4),y:1.5+h+0.1,w:cw,h:0.4,fontSize:13,color:C.sub,align:'center',fontFace:'Calibri'})});
    const mt=F.mat;s.addText(i==0&&mt.oc?`Fiszki widoczne w ${mt.fiszki} z ${mt.oc} ocenionych z obrazu lekcji · gry/ćwiczenia interaktywne w ${mt.inter}${mt.narz.length?' · narzędzia: '+mt.narz.join(', '):''}`:'Na co patrzymy: czy materiał jest ciekawy, czytelny i angażuje ucznia do mówienia?',{x:0.7,y:6.4,w:W-1.4,h:0.6,fontSize:14,color:C.tx,fontFace:'Calibri'})}
  if(!wyb.length){s=base('Materiały z Twoich lekcji',`ŚCIĄGA\nBrak klatek z obrazu (nagrania audio albo klatki nie zostały zapisane), więc materiały nie były oceniane z obrazu. Poproś lektora, żeby opowiedział, z czego korzysta.`);bullets(s,['W tym okresie nie mamy obrazu z Twoich lekcji, więc opowiedz nam:','Z jakich materiałów korzystasz najczęściej?','Czy używasz fiszek, Wordwall, Genially, Quizlet itp.?','Co dobrze działa z Twoimi kursantami?'],{fs:20})}

  // Różnice między kursantami
  if(F.perK.length>=2){s=base('Różnice między Twoimi kursantami',`ŚCIĄGA\nSprawdź, czy z każdym kursantem pracuje podobnie. Różnice mogą wynikać z poziomu kursanta – zapytaj lektora o powody, nie zakładaj błędu. Kursant z jedną lekcją to za mało na wnioski.`);
    const hr=['Kursant','Lekcji','Uczeń mówi','Rozgrzewka','Powtórka (start)','Pytania'].map(t=>({text:t,options:{bold:true,color:'FFFFFF',fill:{color:C.tl}}}));
    s.addTable([hr,...F.perK.map(p=>[p.k,String(p.n),p.uczen==null?'–':p.uczen+'%',p.roz==null?'–':p.roz+'%',p.pow==null?'–':p.pow+'%',p.pyt==null?'–':p.pyt+'%'])],{x:0.7,y:1.4,w:W-1.4,colW:[3.8,1.2,1.7,1.8,2.1,1.6],fontSize:15,fontFace:'Calibri',border:{type:'solid',color:'CCCCCC',pt:0.75},color:C.tx,rowH:0.45});
    s.addText('Procenty: w ilu ocenionych lekcjach dany element był.',{x:0.7,y:6.5,w:W-1.4,h:0.4,fontSize:13,color:C.sub,fontFace:'Calibri'})}

  // Postęp
  if(F.postep&&F.postep.length){s=base('Postęp w tym okresie',`ŚCIĄGA\nPorównanie pierwszej i drugiej połowy okresu (${F.n} lekcji podzielone na dwie części). Przy małej liczbie lekcji różnice mogą być przypadkowe.`);
    bullets(s,F.postep.map(p=>`${p.lab}: ${p.a}% → ${p.b}% ${p.b>p.a+10?'⬆':p.b<p.a-10?'⬇':'≈'}`),{fs:20})}

  // Cele
  const cele=ai&&Array.isArray(ai.cele)&&ai.cele.length?ai.cele:[...(F.dzial.map(x=>x.t)),...brak.slice(0,3)].slice(0,4);
  s=base('Cele na kolejny miesiąc',`ŚCIĄGA\nUstalcie razem 2–3 cele i konkretny sposób, jak sprawdzimy je przy następnym spotkaniu (np. na kolejnych nagraniach).\n${ai?'Cele zaproponowała AI na podstawie analiz – zmień je według własnego uznania.':'Cele z działań zapisanych w analizach.'}`);
  bullets(s,cele.length?cele:['Wspólnie ustalimy 2–3 cele na kolejny miesiąc.']);
  // Pytania
  const pyt=ai&&Array.isArray(ai.pytania)&&ai.pytania.length?ai.pytania:['Co sprawia Ci największą trudność na lekcjach?','Czego potrzebujesz ode mnie / od szkoły?','Który kursant jest dla Ciebie najtrudniejszy i dlaczego?','Z czego jesteś najbardziej zadowolony/a w tym miesiącu?'];
  s=base('Porozmawiajmy: Twoje pytania i uwagi','ŚCIĄGA\nTu zostaw lektorowi głos. Zapisuj ustalenia na następnym slajdzie.');bullets(s,pyt);
  // Ustalenia
  s=base('Ustalenia ze spotkania','ŚCIĄGA\nWpisz tu ustalenia podczas rozmowy (w PowerPoint możesz edytować ten slajd) i wyślij lektorowi po spotkaniu. Pamiętaj o terminie następnego spotkania.');
  s.addText('1. \n2. \n3. \n\nTermin następnego spotkania: ',{x:0.7,y:1.5,w:W-1.4,h:4,fontSize:22,color:C.sub,fontFace:'Calibri',valign:'top'});
  return{buf:await pp.write({outputType:'nodebuffer'}),n:F.n,klatek:wyb.length,ai:!!ai,aiBlad,nz:D.nz,lektor:imie};
}
function podglad(db,P,UP){const D=collect(db,P);const F=facts(D);let kl=0;D.les.forEach(l=>{const d=path.join(UP,'klatki',String(l.id));kl+=l.klatki.filter(f=>fs.existsSync(path.join(d,f.f))).length});return{lekcji:F.n,kursantow:F.kurs.length,klatek:kl,niezatwierdzone:D.nz}}
module.exports={build,podglad};
