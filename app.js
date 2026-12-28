import {ARCH_LABELS,FAULT_LABELS,PLANS,NOMINAL,FLOOR,budget,select,fullRequest,routes,proof,pvPower,hourRadiance,worstTrace} from './engine.js';
const $=id=>document.getElementById(id),$$=q=>[...document.querySelectorAll(q)],val=id=>+$(id).value,write=(id,t)=>$(id).textContent=t;
const fmt=(n,d=0)=>n===null||!Number.isFinite(n)?'—':n.toLocaleString('id-ID',{minimumFractionDigits:d,maximumFractionDigits:d});
const wh=n=>n===null||n===undefined?'—':fmt(n,1)+' Wh';
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
let state={mosque:{},pv:{explode:false},device:{explode:true,part:0},path:{ac:true,dc:true,bat:true},lab:{},reserve:{},crisis:{}},manager=null,playTimer=null,tourTimer=null,tourIndex=0,comparison=null;
function setStatus(id,message,type=''){let e=$(id);e.textContent=message;e.classList.toggle('bad',type==='bad');e.classList.toggle('warn',type==='warn')}
function setActive(q,fn){$$(q).forEach(e=>{const on=!!fn(e);e.classList.toggle('active',on);e.setAttribute('aria-pressed',String(on))})}
function input(ids,fn){ids.forEach(id=>$(id).addEventListener($(id).tagName==='SELECT'||$(id).type==='checkbox'?'change':'input',fn))}
function timeLabel(hour){let n=Math.round(hour*60);return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
function updateHero(){let hour=val('hour'),G=hourRadiance(hour),power=pvPower(G,0,25);state.mosque={hour,power};write('hourVal',timeLabel(hour));write('heroPV',fmt(power)+' W');let day=G>0.01;write('heroMode',day?'PLTS / baterai':'Baterai');write('hourDesc',hour<6?'Dini hari':hour<11?'Pagi':hour<15?'Siang':hour<18?'Sore':'Malam');$('scene-mosque').classList.toggle('night',!day);$('scene-mosque').querySelector('.fallback-mosque').classList.toggle('off',day)}
function updatePV(){let irr=val('irr'),angle=val('angle'),temp=val('temp'),power=pvPower(irr,angle,temp);Object.assign(state.pv,{irr,angle,temp,power});write('irrVal',fmt(irr)+' W/m²');write('angleVal',fmt(angle)+'°');write('tempVal',fmt(temp)+' °C');write('pvPower',fmt(power,1)+' W');$('scene-pv').style.setProperty('--pv-light',String(power/500));}
const partInfo=[
 ['Akses baterai terproteksi','Sumber bersama bagi kedua jalur. Kegagalan baterai atau sumber bersama menghilangkan kedua pilihan suplai.'],
 ['Jalur AC + adaptor','Inverter yang telah terpasang diikuti adaptor AC/DC yang kompatibel untuk beban penerangan dan audio DC. Pompa tetap mengikuti jalur AC.'],
 ['Jalur DC/DC','Konverter DC/DC menyediakan jalur alternatif untuk beban DC yang kompatibel tanpa ketergantungan pada inverter AC.'],
 ['Instrumentasi uji beban','Pengukuran tegangan dan arus pada kondisi beban representatif, dengan margin kesalahan pengukuran untuk konfirmasi kelayakan.'],
 ['Pengendali SERM dan seleksi jalur','Memeriksa cadangan energi dan daya untuk paket layanan; memilih satu jalur yang memenuhi batas model sebelum kegiatan dimulai.']
];
function setPart(i){if(i<0||i>=partInfo.length)return;state.device.part=i;write('partTitle',partInfo[i][0]);write('partText',partInfo[i][1]);setActive('[data-part]',e=>+e.dataset.part===i)}
function setExplode(v){state.device.explode=v;setActive('#explodeBtn,#assembleBtn',e=>v?e.id==='explodeBtn':e.id==='assembleBtn')}
function updatePath(){let {ac,dc,bat}=state.path,arch=$('pathArch').value;let fault=!bat?'COMMON_SOURCE_LOST':!ac&&!dc?'BOTH_PATHS_LOST':!ac?'AC_PATH_LOST':!dc?'DC_PATH_LOST':'HEALTHY';let route=routes(arch,fault)[0]??null,pump=bat&&ac;
 Object.assign(state.path,{arch,fault,route,pump});
 for(const [id,v] of [['acBtn',ac],['dcBtn',dc],['batBtn',bat]]){let e=$(id);e.classList.toggle('active',v);e.setAttribute('aria-pressed',v);e.querySelector('b').textContent=v?'Tersedia':'Gagal'}
 write('routeOut',route==='A'?'AC + adaptor':route==='D'?'DC/DC':'Tidak ada');write('pumpOut',pump?'AC tersedia':'Tidak tersedia');
 let msg=!bat?'Sumber bersama gagal. Kedua jalur kehilangan suplai.':route==='D'?'Jalur DC menyediakan alternatif untuk penerangan/audio kompatibel.':route==='A'?'Penerangan/audio dapat menggunakan jalur AC.':'Tidak ada jalur kompatibel yang tersedia.';
 setStatus('pathStatus',msg,route?'':'bad');$('scene-path').dataset.route=route||'NONE';
}
function updateLab(){let v=val('vopen'),r=val('res'),watts=val('watts'),err=val('sensor'),p=proof(v,r,watts,err);state.lab={...p,res:r,watts,v};
 write('vopenVal',fmt(v,1)+' V');write('resVal',fmt(r,3)+' Ω');write('wattsVal',fmt(watts,1)+' W');write('sensorVal',(err>0?'+':'')+fmt(err,1)+' V');write('idleVolt',fmt(v,2)+' V');write('volts',p.actual===null?'Tidak riil':fmt(p.actual,2)+' V');write('lowerVolt',p.lower===null?'—':fmt(p.lower,2)+' V');$('volts').classList.toggle('alert',!p.accept);
 let message=p.actual===null?'Tidak ada titik operasi riil pada model daya konstan.':p.accept?'Diterima: batas bawah mencapai ambang ilustratif 21,6 V.':'Ditolak: batas bawah belum mencapai ambang 21,6 V.';if(watts===0)message+=' Uji kosong belum membuktikan kemampuan berbeban.';setStatus('labStatus',message,!p.accept?'bad':watts===0?'warn':'');setActive('[data-load]',e=>Math.abs(+e.dataset.load-watts)<1e-8);
 $('scene-lab').dataset.accept=p.accept?'yes':'no';
}
function request(){return {events:+$('eventA').checked+ +$('eventB').checked,pumps:val('pumps'),allowA:$('eventA').checked,allowB:$('eventB').checked}}
for(const [k,l] of Object.entries(FAULT_LABELS))$('fault').append(new Option(l,k));
function updateReserve(){const soc=val('soc')/100,soh=val('soh')/100,P=val('cap'),fault=$('fault').value,req=request(),cap=budget(soc,soh),x=select('DUAL',fault,soc,soh,P,req),full=fullRequest('DUAL',fault,P,req);
 state.reserve={available:cap,needed:full?.e??null,events:req.events,pumps:req.pumps};
 write('socVal',fmt(soc*100)+'%');write('sohVal',fmt(soh*100)+'%');write('budgetOut',wh(cap));write('neededOut',full?wh(full.e):'Tidak layak');write('selectedOut',x?wh(x.e):'—');write('selectedRoute',x?(x.r==='A'?'AC + adaptor':'DC/DC'):'Tidak ada');write('selectedTasks',x?x.p.events+' / '+x.p.pumps:'0 / 0');write('marginOut',x?wh(x.margin):'—');
 let msg,type;if(!x){msg='Tidak ada rencana yang lolos batas model, termasuk beban dasar.';type='bad'}else if(x.p.events===req.events&&x.p.pumps===req.pumps){msg='Semua paket yang diminta memenuhi batas energi dan daya.';type=''}else{msg='SERM memilih subset layak: '+x.p.events+' paket dan '+x.p.pumps+' tugas pompa.';type='warn'}
 setStatus('reserveStatus',msg,type);
 let a=select('AC',fault,soc,soh,P,req),d=x;
 comparison={soc,soh,P,fault,req,a,d,ta:worstTrace(a,soc,soh,P),td:worstTrace(d,soc,soh,P)};
 write('compAC',a?('Rute '+a.r+' · '+a.p.events+' paket'):'Tidak ada rencana');write('compDual',d?('Rute '+d.r+' · '+d.p.events+' paket'):'Tidak ada rencana');
 write('eventsAC',a?(a.p.events+' / '+req.events):'0 / '+req.events);write('eventsDual',d?(d.p.events+' / '+req.events):'0 / '+req.events);
 write('contextStrip','Konteks: SOC '+fmt(soc*100)+'% · SOH '+fmt(soh*100)+'% · batas AC '+fmt(P)+' W · '+FAULT_LABELS[fault]+' · '+req.events+' paket dan '+req.pumps+' tugas pompa diminta');
 updateTime();updateScenarios();
}
function loadState(x,tr,k){if(!x)return {light:false,boost:false,audio:false,pump:false,fraction:0,remain:null};let S=x.p.S[k],M=x.p.M[k];let r=tr.remaining[k];return {light:S>=12,boost:S>=57,audio:S>=107,pump:M>0,remain:r,fraction:Math.max(0,Math.min(1,r/tr.remaining[0]))}}
function updateTime(){if(!comparison)return;const k=val('timeStep'),{a,d,ta,td}=comparison,A=loadState(a,ta,k),B=loadState(d,td,k);state.crisis={A,B};
 write('stepVal',timeLabel(k/4));write('remainAC',wh(A.remain));write('remainDual',wh(B.remain));for(const [id,s] of [['loadsAC',A],['loadsDual',B]])$(id).innerHTML=[['light','Lampu dasar'],['boost','Penerangan paket'],['audio','Audio'],['pump','Pompa']].map(([key,name])=>'<span class="'+(s[key]?'on':'')+'">'+name+(s[key]?' · aktif':' · nonaktif')+'</span>').join('');
 const fallback=$('scene-crisis').querySelectorAll('.fallback-mosque');fallback[0].classList.toggle('off',!A.light);fallback[1].classList.toggle('off',!B.light)
}
function stopPlay(){clearInterval(playTimer);playTimer=null;write('playTime','▷ Jalankan')}
function startPlay(){if(playTimer){stopPlay();return}if(val('timeStep')===15)$('timeStep').value=0;write('playTime','Ⅱ Jeda');playTimer=setInterval(()=>{if(val('timeStep')>=15){stopPlay();return}$('timeStep').value=val('timeStep')+1;updateTime()},850)}
const scenarios=[{label:'Normal',fault:'HEALTHY',soc:64,soh:85,P:1200},{label:'Inverter AC gagal',fault:'AC_PATH_LOST',soc:72,soh:85,P:1200},{label:'Jalur DC gagal',fault:'DC_PATH_LOST',soc:72,soh:85,P:1200},{label:'Baterai terdegradasi',fault:'HEALTHY',soc:64,soh:75,P:1200},{label:'Cadangan rendah',fault:'HEALTHY',soc:48,soh:85,P:1200},{label:'Kapasitas AC rendah',fault:'HEALTHY',soc:72,soh:85,P:180},{label:'Kedua jalur gagal',fault:'BOTH_PATHS_LOST',soc:72,soh:85,P:1200},{label:'Sumber bersama gagal',fault:'COMMON_SOURCE_LOST',soc:72,soh:85,P:1200}];
$('scenarios').innerHTML=scenarios.map((s,i)=>'<button data-scenario="'+i+'">'+s.label+'</button>').join('');
function applyScenario(i){let s=scenarios[i];$('soc').value=s.soc;$('soh').value=s.soh;$('cap').value=s.P;$('fault').value=s.fault;$('eventA').checked=$('eventB').checked=true;$('pumps').value=2;$('timeStep').value=4;stopPlay();updateReserve()}
function updateScenarios(){setActive('[data-scenario]',e=>{let s=scenarios[+e.dataset.scenario];return $('fault').value===s.fault&&val('soc')===s.soc&&val('soh')===s.soh&&val('cap')===s.P&&$('eventA').checked&&$('eventB').checked&&val('pumps')===2})}
const tour=[['home','Masjid dan PLTS','Geser siklus waktu untuk melihat kondisi malam.'],['pv','Dari cahaya ke listrik','Ubah radiasi dan periksa perubahan daya.'],['device','Anatomi DSRC','Modul fisik konseptual dan lima fungsi utama.'],['path','Dua jalur konversi','AC gagal; jalur DC tersedia bagi beban kompatibel.'],['lab','Bukti berbeban','24 V saat kosong belum menjamin 21,6 V saat berbeban.'],['reserve','Cadangan spesifik layanan','SERM memilih jumlah paket yang memenuhi batas.'],['crisis','Perbandingan satu malam','Perhatikan penerangan, audio, dan pompa.'],['evidence','Bukti penelitian','Simulasi dan sensitivitas, bukan hasil uji fisik.']];
let tourStart=0;
function tourShow(index){tourIndex=Math.max(0,Math.min(tour.length-1,index));let [id,title,hint]=tour[tourIndex];write('tourCount',(tourIndex+1)+' / '+tour.length);write('tourTitle',title);write('tourHint',hint);$('tourProgress').style.width=(100*tourIndex/tour.length)+'%';if(id==='home'){$('hour').value=20;updateHero()}if(id==='pv'){$('irr').value=650;updatePV()}if(id==='path'){state.path.ac=false;state.path.dc=state.path.bat=true;$('pathArch').value='DUAL';updatePath()}if(id==='lab'){$('res').value=.6;$('watts').value=117.7;updateLab()}if(id==='reserve'||id==='crisis')applyScenario(1);$(id).scrollIntoView({behavior:reduced?'instant':'smooth',block:'start'});tourStart=performance.now()}
function stopTour(){clearInterval(tourTimer);tourTimer=null;$('tourbar').hidden=true}
function startTour(){stopTour();$('tourbar').hidden=false;tourShow(0);tourTimer=setInterval(()=>{let elapsed=performance.now()-tourStart;$('tourProgress').style.width=(100*(tourIndex+Math.min(1,elapsed/7500))/tour.length)+'%';if(elapsed>=7500){if(tourIndex>=tour.length-1)stopTour();else tourShow(tourIndex+1)}},100)}
input(['hour'],updateHero);input(['irr','angle','temp'],updatePV);$$('[data-pv]').forEach(e=>e.addEventListener('click',()=>{state.pv.explode=e.dataset.pv==='layer';setActive('[data-pv]',b=>b===e)}));
$$('[data-part]').forEach(e=>e.addEventListener('click',()=>setPart(+e.dataset.part)));$('explodeBtn').addEventListener('click',()=>setExplode(true));$('assembleBtn').addEventListener('click',()=>setExplode(false));
input(['pathArch'],updatePath);[['acBtn','ac'],['dcBtn','dc'],['batBtn','bat']].forEach(([id,key])=>$(id).addEventListener('click',()=>{state.path[key]=!state.path[key];updatePath()}));$('resetPath').addEventListener('click',()=>{state.path.ac=state.path.dc=state.path.bat=true;updatePath()});
input(['vopen','res','watts','sensor'],updateLab);$$('[data-load]').forEach(e=>e.addEventListener('click',()=>{$('watts').value=e.dataset.load;updateLab()}));
input(['soc','soh','cap','fault','eventA','eventB','pumps'],()=>{stopPlay();updateReserve()});$$('[data-scenario]').forEach(e=>e.addEventListener('click',()=>{applyScenario(+e.dataset.scenario)}));input(['timeStep'],updateTime);$('playTime').addEventListener('click',startPlay);$('resetTime').addEventListener('click',()=>{stopPlay();$('timeStep').value=0;updateTime()});
$$('[data-tour]').forEach(e=>e.addEventListener('click',startTour));$('tourStop').addEventListener('click',stopTour);$('tourPrev').addEventListener('click',()=>tourShow(tourIndex-1));$('tourNext').addEventListener('click',()=>tourIndex===tour.length-1?stopTour():tourShow(tourIndex+1));
$('menuBtn').addEventListener('click',()=>{let on=$('nav').classList.toggle('open');$('menuBtn').setAttribute('aria-expanded',on)});$$('#nav a').forEach(e=>e.addEventListener('click',()=>{$('nav').classList.remove('open');$('menuBtn').setAttribute('aria-expanded','false')}));
let navObs=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){$$('#nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+e.target.id))}},{rootMargin:'-18% 0px -70% 0px'});document.querySelectorAll('main>section').forEach(e=>navObs.observe(e));
updateHero();updatePV();setPart(0);setExplode(true);updatePath();updateLab();updateReserve();
function fallback(){const n=$('errorNotice');n.hidden=false;clearTimeout(fallback.timer);fallback.timer=setTimeout(()=>n.hidden=true,7000)}
if(new URLSearchParams(location.search).has('light')){$('qualityLink').href=location.pathname;$('qualityLink').textContent='Kembali ke mode 3D';document.querySelectorAll('[data-scene]').forEach(e=>{e.dataset.render='fallback';e.dataset.fail='true'});fallback()}
else import('./scenes.js').then(({createSceneManager})=>{manager=createSceneManager(name=>state[name],setPart,fallback)}).catch(e=>{console.warn('3D unavailable:',e.message);document.querySelectorAll('[data-scene]').forEach(e=>{e.dataset.render='fallback';e.dataset.fail='true'});fallback()});
// Provide intentional, read-only test observability; no personal or telemetry data.
Object.defineProperty(window,'amanahState',{get:()=>({state:JSON.parse(JSON.stringify(state)),comparison:comparison?{soc:comparison.soc,soh:comparison.soh,fault:comparison.fault,a:comparison.a?.p.id??-1,d:comparison.d?.p.id??-1}:null,rendered:manager?.count??0})});
