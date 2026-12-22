"use strict";
const $=id=>document.getElementById(id),root=$("app"),sheet=$("sheet");
const esc=t=>String(t??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const pad=x=>String(x).padStart(2,'0'),ymd=(d=new Date())=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-'),hm=d=>pad(d.getHours())+':'+pad(d.getMinutes());
const when=date=>new Date(date+'T12:00').toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
const icons={Atelier:'M3 21l2-7L17 2l5 5-12 12zM5 14l5 5M14 5l5 5',Live:'M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5M9 12a3 3 0 1 1 6 0a3 3 0 1 1-6 0',Carnet:'M12 6Q8 2 2 4v15q5-2 10 2q5-4 10-2V4Q16 2 12 6v15',close:'M5 5l14 14M5 19L19 5',home:'M2 11L12 3l10 8M5 10v11h5v-7h4v7h5V10',add:'M12 4v16M4 12h16',minus:'M4 12h16',save:'M6 3H18V22L12 17L6 22Z',gps:'M3 12a9 9 0 1 1 18 0a9 9 0 1 1-18 0M12 1v5M1 12h5m12 0h5M12 18v5M10 12a2 2 0 1 1 4 0a2 2 0 1 1-4 0',sun:'M6 12a6 6 0 1 1 12 0a6 6 0 1 1-12 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',open:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',clock:'M2 12a10 10 0 1 1 20 0a10 10 0 1 1-20 0M12 6v6l4 2',info:'M2 12a10 10 0 1 1 20 0a10 10 0 1 1-20 0M12 11v6M12 7v.5'};
const ic=k=>`<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[k]}"/></svg>`;
const routes=['Atelier','Live','Carnet'],media=k=>exemplesPhoto[k],key='imaginarium-beta1',opts=(arr,v,format=x=>x)=>arr.map(x=>`<option value="${esc(x)}" ${String(v)===String(x)?'selected':''}>${esc(format(x))}</option>`).join('');
let effects=[],cat='Tout',page='',records=[],db=null,timer,selected='',geo=null,heading=null,reference=null,currentIdea='',bearingStamp=0;
const settings={id:18,n:4,iso:400,lux:'',mm:50,d:5,step:0};
const apertures=[1.2,1.4,1.8,2,2.2,2.5,2.8,3.2,3.5,4,4.5,5,5.6,6.3,7.1,8,9,10,11,13,14,16,18,20,22,25,29,32],isos=[100,125,160,200,250,320,400,500,640,800,1000,1250,1600,2000,2500,3200,4000,5000,6400,8000,10000,12800,16000,20000,25600,32000];
const nice=n=>String(n).replace('.',','),fnum=n=>'f/'+nice(n),sec=t=>t<=.25?'1/'+Math.round(1/t)+' s':nice(+t.toFixed(1))+' s';
function toast(msg){$('toast').textContent=msg;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',3500)}
function modal(title,content){
 sheet.innerHTML=`<div class="bar"><h2>${esc(title)}</h2><button aria-label="Fermer" onclick="sheet.close()">${ic('close')}</button></div><div class="inner stack">${content}</div>`;
 if(!sheet.open)sheet.showModal();sheet.scrollTop=0
}
function remember(){if(page==='Live')logbook.changed();try{sessionStorage.setItem(key,JSON.stringify(settings))}catch{}}
function recordsDB(){return new Promise((ok,no)=>{
 let req=indexedDB.open(key,1);req.onupgradeneeded=()=>req.result.createObjectStore('records',{keyPath:'uid'});
 req.onerror=()=>no(req.error);req.onblocked=no;req.onsuccess=()=>{db=req.result;let all=db.transaction('records').objectStore('records').getAll();all.onsuccess=()=>{records=all.result;ok()};all.onerror=no}
})}
function write(item,remove=false){return new Promise((ok,no)=>{
 if(!db)return no(Error('Stockage local inaccessible.'));
 let tx=db.transaction('records','readwrite'),s=tx.objectStore('records');
 if(remove)s.delete(item.uid);else s.put(item);
 tx.oncomplete=()=>{records=records.filter(r=>r.uid!==item.uid);if(!remove)records.unshift(item);ok()};tx.onabort=no
})}
function header(p){return `<header><button aria-label="Accueil" onclick="go('')">${ic('home')}</button><h1>${p}</h1><button aria-label="À propos" onclick="about()"><img src="logo.svg" alt=""></button></header>`}
function about(){modal('Imaginarium',`<p>Canon EOS 6D Mark II · Calculs sur cet appareil</p><p>Tes idées, photos réduites et lieux restent dans ce navigateur. Les effacer dans les paramètres du navigateur supprime aussi le carnet. Garde tes originaux.</p><p id="offlineInfo">${offlineInfo}</p><p>Les lux se saisissent à la main. Les calculs donnent un point de départ en lumière continue. Vérifie le résultat sur le boîtier.</p><p>Live garde automatiquement les réglages et, avec ton autorisation, ta position quand il est visible. Touche « Carnet auto » dans Live pour suspendre la sauvegarde. Le GPS est facultatif. Les fonds de carte utilisent OpenStreetMap et chargent les tuiles des zones affichées. Google Maps s’ouvre uniquement à ta demande.</p><button class="btn" onclick="sheet.close();filmIntro.welcome()">Revoir la bande-annonce</button><button class="soft" onclick="sheet.close();filmIntro.install()">Installation</button><button class="soft" onclick="replay()">Revoir l’ouverture</button>`)}
function replay(){sheet.close();const s=$('splash');s.hidden=false;s.innerHTML='<img src="envol.svg?replay='+Date.now()+'" alt="Imaginarium">';s.style.animation='none';void s.offsetWidth;s.style.animation=''}
$('splash').onclick=()=>$('splash').hidden=true;
function go(p){if(page==='Live'&&p!=='Live')logbook.leave();document.body.dataset.page=p;if(sheet.open)sheet.close();page=p;if(p!=='Live')pauseGPS();scrollTo(0,0);
 if(!p){
 const cover=records.filter(x=>x.kind==='shot'&&x.photo).sort((a,b)=>b.updated-a.updated)[0];
 root.innerHTML=`<section class="home"><div class="brand"><button type="button" class="homeButterfly" aria-label="Bande-annonce et installation" onclick="filmIntro.welcome()"><img src="papillon.webp" alt=""></button><h1>IMAGINARIUM</h1></div><div class="cover"><img src="${cover?.photo||media('paris')}" alt="${cover?'Dernière photo du carnet':'Paris sous la pluie'}"></div><div class="actions">${routes.map((r,i)=>`<button class="${i===1?'btn':'soft'}" onclick="go('${r}')">${ic(r)} ${r}<span class="aux">${['Créer','Régler','Retrouver'][i]}</span></button>`).join('')}</div></section>`;return}
 root.innerHTML=`<main>${header(p)}<div id="view"></div></main><nav aria-label="Espaces"><div>${routes.map(r=>`<button class="${r===p?'current':''}" onclick="if('${r}'==='Carnet')selected='';go('${r}')">${ic(r)}${r}</button>`).join('')}</div></nav>`;
 if(p==='Atelier')atelier();else if(p==='Live'){live();logbook.enter()}else journal()
}
const gear=['Des lumières ponctuelles','Un fond sombre et une lampe','Un voile et un carton blanc','Une lampe et un carton noir','Un réflecteur','Un ciel dégagé','Un objectif macro','Un trépied et une fleur','Un objectif macro','Un carton coloré','Une fleur','Une lumière diffuse','Un logiciel de retouche','Un prisme','Un projecteur','Une vitre','Un miroir','Deux lumières de couleurs différentes','Un sujet en mouvement','Un trépied et un filtre ND si besoin','Un zoom à bague manuelle','Une lampe et un trépied','Des lignes verticales','Une lumière forte'];
function choose(i){liveArt=null;const e=effects[i];Object.assign(settings,{id:i,mm:e.mm,n:e.n,d:e.d,step:0});currentIdea='';remember()}
function tryIt(i,id=''){choose(i);currentIdea=id;go('Live')}
function target(){
 let s=settings,e=effects[s.id],t=exposure(+s.lux,s.n,s.iso),base=t||liveArt?.timeHint||e.t;
 let ix=Math.min(speeds.length-1,Math.max(0,nearest(base)+s.step));
 return {ix,t,v:speeds[ix],base}
}
function displaySpeed(){
 const {ix,t,v,base}=target(),s=settings; $('speed').textContent=sec(v);
 $('faster').disabled=ix===0;$('slower').disabled=ix===speeds.length-1;
 $('speedTitle').textContent=s.step?'Vitesse choisie':t?'Vitesse selon les lux':'Vitesse de départ';
 let ev=Math.log2(v/base);
 $('explain').textContent=s.lux!==''&&!t?'Saisis une mesure positive. La vitesse affichée reste indicative.':t?(t>30||t<speeds[0]?'Hors plage du boîtier. Ajuste les ISO ou l’ouverture.':s.step?'Écart de '+(ev>0?'+':'')+nice(ev.toFixed(1))+' IL par rapport aux lux.':(Math.abs(Math.log2(t/(liveArt?.timeHint||effects[s.id].t)))>1?'Pour cet effet, vise '+(liveArt?sec(liveArt.timeHint):effects[s.id].speed)+' en adaptant les ISO ou l’ouverture.':'Estimation en lumière continue.')):'Les lux ajustent la vitesse proposée.';
 $('reset').hidden=!s.step;remember()
}
function adjust(sign){const q=target();settings.step=q.ix+sign-nearest(q.base);displaySpeed()}
function live(){
 let s=settings,e=effects[s.id];
 $('view').innerHTML=`<div class="livegrid"><div class="stack">
 <div class="between choice"><label class="eyebrow" for="style">Effet</label><select id="style" onchange="tryIt(+this.value)">${effectOptions(s.id)}</select></div>
 <div class="center"><div id="speedTitle" class="sub"></div><div class="speed"><button id="faster" aria-label="Temps plus court" onclick="adjust(-1)">${ic('minus')}</button><strong id="speed"></strong><button id="slower" aria-label="Temps plus long" onclick="adjust(1)">${ic('add')}</button></div><button class="txt small" id="reset" onclick="settings.step=0;displaySpeed()">Revenir au calcul</button></div>
 <div class="fields"><label>Ouverture<select id="ap">${opts(apertures,s.n,fnum)}</select></label><label>Sensibilité<select id="iso">${opts(isos,s.iso,x=>x+' ISO')}</select></label><label>Lux<input id="lux" inputmode="decimal" type="text" maxlength="10" placeholder="Saisir" value="${esc(s.lux)}"></label></div>
 <small id="explain" class="center"></small>
 <button class="card sunrow" id="sunrow" onclick="solarLive()"></button>
 <details id="depth"><summary>Profondeur de champ <span id="focusSum" class="sub"></span></summary>
 <div class="stack"><div class="rangeLabel"><label for="distance">Distance (m)</label><input id="distance" type="number" min=".25" max="200" step=".01" value="${s.d}"></div><input id="dist" aria-label="Distance du sujet" type="range" min="0" max="1000" value="${toSlide(s.d)}">
 <label>Ouverture<input type="range" id="opening" min="0" max="${apertures.length-1}" value="${apertures.indexOf(s.n)}"></label>
 <label>Focale<input id="mm" type="range" min="50" max="100" step="50" value="${s.mm}"></label>
 <div id="lens"></div><div class="scale"><i id="focusbar"></i></div><small id="sharp"></small><small>Estimation plein format, cercle de confusion de 0,03 mm. En macro, contrôle sur le boîtier.</small></div></details>
 </div><div class="stack"><div class="tip"><img class="print" src="${media(e.id)}" alt="${e.name}"><div><h3>Le geste</h3><p>${e.how}</p></div></div>
 <div class="liveLog"><button class="soft" id="logSwitch" onclick="logbook.toggle()"></button><button class="txt" onclick="logbook.note()">+ Photo ou note</button></div>
 <button class="txt small" onclick="detail(${e.id})">${ic('info')}Conseils pour cet effet</button></div></div>`;
 $('ap').onchange=()=>{s.n=+$('ap').value;$('opening').value=apertures.indexOf(s.n);recalc()};
 $('iso').onchange=()=>{s.iso=+$('iso').value;recalc()};
 $('lux').oninput=()=>{let x=$('lux').value.trim().replace(',','.').replaceAll(' ','');s.lux=/^\d*\.?\d*$/.test(x)?x:'0';recalc()};
 $('dist').oninput=()=>{s.d=+(.25*800**(+$('dist').value/1000)).toFixed(2);$('distance').value=s.d;focusView()};
 $('distance').onchange=()=>{s.d=Math.max(.25,Math.min(200,+$('distance').value));$('distance').value=s.d;$('dist').value=toSlide(s.d);focusView()};
 $('opening').oninput=()=>{s.n=apertures[+$('opening').value];$('ap').value=s.n;recalc()};
 $('mm').oninput=()=>{s.mm=+$('mm').value;focusView()};
 if(liveArt){
 $('style').insertAdjacentHTML('afterbegin','<option value="-1" disabled>Ma création</option>');$('style').value='-1';
 const tip=document.querySelector('.tip');tip.querySelector('img').src=liveArt.photo;tip.querySelector('img').alt=liveArt.title;tip.querySelector('h3').textContent=liveArt.title;tip.querySelector('p').textContent=liveArt.advice;
 const back=tip.parentNode.querySelector('.txt');back.textContent='Retour à ma création';back.onclick=()=>go('Atelier');
 }
 polishLive();displaySpeed();focusView();miniSun()
}
function recalc(){settings.step=0;displaySpeed();focusView()}
function toSlide(x){return Math.log(x/.25)/Math.log(800)*1000}
function focusView(){
 let {mm,n,d}=settings,{near,far,width}=dof(mm,n,d),u=x=>x===Infinity?'∞':x<.1?nice(+(x*1000).toFixed(1))+' mm':nice(+x.toFixed(3))+' m';
 $('focusSum').textContent=' · '+u(width);
 $('lens').textContent=mm+' mm   ·   '+fnum(n)+'   ·   '+nice(d)+' m';
 $('sharp').textContent='Netteté estimée de '+u(near)+' à '+u(far);
 let l=50*(1-Math.log2(d/near)/2),r=50*(1+Math.log2(far/d)/2);
 $('focusbar').style.cssText='left:'+Math.max(0,l)+'%;width:'+Math.max(1,Math.min(100,r)-Math.max(0,l))+'%';remember()
}


let draft,photoBusy=false;
const latestPoint=()=>geo&&Date.now()-geo.stamp<90000?geo:null;
const capNow=()=>heading!==null&&Date.now()-bearingStamp<8000?heading:null;
function edit(kind,uid='',id=null){
 let prev=records.find(r=>r.uid===uid),idea=liveArt||records.find(r=>r.uid===currentIdea),shot=kind==='shot';
 let chosen=id??(shot?settings.id:12),stamp=new Date();
 draft=prev?{...prev}:{kind,uid:crypto.randomUUID(),id:chosen,title:shot?(idea?.title||effects[chosen].name):id===null?'':effects[id].name,note:shot?(idea?.note||''):'',date:ymd(stamp),time:hm(stamp),photo:shot&&liveArt?liveArt.photo:null,loc:shot?latestPoint():null,cap:shot?(capNow()??reference):null,setup:shot?{...settings,speed:sec(target().v)}:null};
 let r=draft;
 modal(shot?'Dans le carnet':prev?'Mon idée':'Nouvelle idée',`<form id="form" class="stack">
 ${shot?`<small>${summary(r)}</small>`:`<label>Point de départ<select id="ideaEffect">${effectOptions(r.id)}</select></label>`}
 <label>Titre<input id="name" maxlength="90" value="${esc(r.title)}" placeholder="Mon idée" required></label>
 ${shot?`<div class="row"><label>Date<input id="date" type="date" required value="${r.date}"></label><label>Heure<input id="time" type="time" required value="${r.time}"></label></div>`:''}
 <label>Ma note<textarea id="note" rows="2" maxlength="2000" placeholder="Ce que j’ai envie d’essayer…">${esc(r.note)}</textarea></label>
 <label>Photo facultative<input id="file" type="file" accept="image/*"></label>
 <div id="preview"></div>
 ${shot?`<label>Lieu<input id="place" value="${esc(r.place)}" placeholder="Nom du lieu"></label><div id="location" class="stack"></div><details><summary>Préciser le lieu et la direction</summary>
 <p class="sub">Pour une photo plus ancienne, saisis les coordonnées de la prise de vue. Le cap indique où tu visais.</p>
 <div class="row"><label>Latitude<input id="lat" type="number" step="any" min="-85" max="85"></label><label>Longitude<input id="lon" type="number" step="any" min="-180" max="180"></label></div><label>Cap en degrés<input type="number" min="0" max="360" step="any" id="cap" placeholder="Inconnu"></label></details>`:''}
 <p class="sub">Stocké sur cet appareil dans ce navigateur.</p>
 <p role="alert" class="error" id="warning"></p><button class="btn" id="submit">Enregistrer${shot?' dans le carnet':''}</button>
 ${!shot?'<button type="button" class="soft" id="use">Enregistrer et essayer en Live</button>':''}
 ${prev?'<button type="button" class="txt danger" id="remove">Supprimer</button>':''}
 </form>`);
 photoBusy=false;previewPhoto();
 $('file').onchange=async e=>{
 let file=e.target.files[0];if(!file)return;
 photoBusy=true;$('warning').textContent='Réduction de la photo…';
 try{
 let pic=await createImageBitmap(file),can=document.createElement('canvas'),k=Math.min(1,1440/Math.max(pic.width,pic.height));can.width=Math.max(1,Math.round(pic.width*k));can.height=Math.max(1,Math.round(pic.height*k));
 can.getContext('2d').drawImage(pic,0,0,can.width,can.height);pic.close();r.photo=can.toDataURL('image/jpeg',.82);
 if(draft===r&&$('preview')){previewPhoto();$('warning').textContent=''}
 }catch{if($('warning'))$('warning').textContent='Photo illisible. Essaie un fichier JPEG.'}finally{if(draft===r)photoBusy=false}};
 if(shot)locationForm();
 if(r.auto){
   $('date').disabled=$('time').disabled=true;
   $('date').parentNode.parentNode.hidden=true;
   $('date').parentNode.parentNode.style.display='none';
   $('name').parentNode.insertAdjacentHTML('beforebegin','<small>'+when(r.date)+' · '+intervalLabel(r)+'</small>');
   $('remove').textContent='Supprimer cette séance';
 }
 async function save(launch){
 if(photoBusy||!$('form').reportValidity())return;
 r.note=$('note').value;r.title=$('name').value.trim()||'Sans titre';r.updated=Date.now();
 if(shot){
 r.date=$('date').value;r.time=$('time').value;r.place=$('place').value.trim();
 let la=$('lat').value,lo=$('lon').value;
 if((la==='')!==(lo==='')){$('warning').textContent='Il faut la latitude et la longitude.';return}
 r.loc=la!==''?{lat:+la,lon:+lo}:null;r.cap=$('cap').value===''?null:norm(+$('cap').value);
 if(r.returnPlan&&(prev?.loc?.lat!==r.loc?.lat||prev?.loc?.lon!==r.loc?.lon||Math.round(prev?.cap??-1)!==Math.round(r.cap??-1)))delete r.returnPlan;
 }else r.id=+$('ideaEffect').value;
 try{await write(r)}catch{$('warning').textContent='Enregistrement impossible. Vérifie le stockage du navigateur.';return}
 sheet.close();if(launch)tryIt(r.id,r.uid);else if(shot){selected=r.uid;go('Carnet')}else go('Atelier');toast('Enregistré sur cet appareil')
 }
 $('form').onsubmit=e=>{e.preventDefault();save(false)};
 if(!shot)$('use').onclick=()=>save(true);
 if(prev)$('remove').onclick=async()=>{if(confirm(r.auto?'Supprimer cette séance et tout son historique sur cet appareil ?':'Supprimer cette fiche et sa photo du carnet local ?')){try{await write(prev,true);selected='';go(shot?'Carnet':'Atelier')}catch{$('warning').textContent='Suppression impossible.'}}}
}
function previewPhoto(){$('preview').innerHTML=draft.photo?`<div class="mini"><img src="${draft.photo}" alt="Photo choisie"><button type="button" class="txt" onclick="draft.photo=null;$('file').value='';previewPhoto()">Enlever la photo</button></div>`:''}
function locationForm(){
 const r=draft;
 $('lat').value=r.loc?.lat??'';$('lon').value=r.loc?.lon??'';$('cap').value=r.cap==null?'':Math.round(r.cap);
 $('location').innerHTML=`<small>${r.loc?'Position ajoutée':'Aucune position'} · ${r.cap==null?'Cap à préciser':Math.round(r.cap)+'°'}</small><button type="button" class="soft" id="locate">${ic('gps')}${r.loc?'Actualiser la position':'Utiliser ma position'}</button>${r.loc?'<button type="button" class="txt" id="forget">Retirer la position</button>':''}`;
 $('locate').onclick=async e=>{e.currentTarget.textContent='Recherche GPS…';let point=await locate();if(draft!==r||!$('location'))return;if(point){r.loc=point;r.cap=capNow()??reference;$('warning').textContent=''}else $('warning').textContent='GPS indisponible. Tu peux entrer les coordonnées.';locationForm()};
 if($('forget'))$('forget').onclick=()=>{r.loc=r.cap=null;locationForm()}
}
function summary(r){let s=r.setup;return s?`${s.speed} · ${fnum(s.n)} · ${s.iso} ISO · ${s.mm} mm${+s.lux>0?' · '+nice(s.lux)+' lx':''}`:effects[r.id].name}
const sampleShots=[['Le Marais','cafe',48.8574,2.361,35,'16:42'],['Sous la pluie','paris',48.8556,2.357,250,'16:15'],['Sur les quais','velo',48.854,2.353,110,'15:25']].map(([title,file,lat,lon,cap,time],i)=>({uid:'demo'+i,title,id:[17,15,18][i],date:'2026-12-17',time,loc:{lat,lon},place:'Paris',cap,demo:true,photo:media(file)}));
let byPlace=false;
function sameSpot(a,b){
 return !!a.loc&&!!b.loc&&Math.hypot((a.loc.lat-b.loc.lat)*111200,(a.loc.lon-b.loc.lon)*111200*Math.cos(a.loc.lat*Math.PI/180))<=50
}
function pick(id){selected=id;go('Carnet')}
function shotImage(r){return r.photo||media(r.id)}
function journal(){
 let shots=records.filter(r=>r.kind==='shot').sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)),r=[...shots,...sampleShots].find(s=>s.uid===selected);
 if(!r){
 let dates=[...new Set(shots.map(k=>k.date))],places=groupPlaces(shots).map(g=>g[0]);

 if(!places.length)byPlace=false;
 const returns=shots.filter(a=>a.returnPlan&&new Date(a.returnPlan.value+'T'+a.returnPlan.slot)>new Date()).sort((a,b)=>(a.returnPlan.value+a.returnPlan.slot).localeCompare(b.returnPlan.value+b.returnPlan.slot));
 const next=returns[0];
 $('view').innerHTML=`<div class="stack outingList"><div class="between"><h2>Mes sorties</h2><button class="soft" style="width:auto" onclick="edit('shot')">${ic('add')}Ajouter</button></div>
 ${next?`<button class="soft" onclick="pick('${next.uid}')">${ic('clock')}<span>Retour · ${esc(next.place||next.title)}<br><small>${when(next.returnPlan.value)} à ${next.returnPlan.slot}</small></span></button>`:''}
 ${places.length?`<div class="row"><button class="${byPlace?'soft':'btn'}" onclick="byPlace=false;journal()">Dates</button><button class="${byPlace?'btn':'soft'}" onclick="byPlace=true;journal()">Lieux</button></div>`:''}
 ${byPlace?'<div class="map" id="allSpots"></div>'+places.map((a,i)=>`<button class="mini" onclick="pick('${a.uid}')"><img src="${shotImage(a)}" alt=""><span><strong>${i+1} · ${esc(a.place||a.title)}</strong><small>${when(a.date)} · ${a.time}</small></span>${ic('clock')}</button>`).join(''):dates.map(d=>{let day=shots.filter(s=>s.date===d);return `<button class="mini" onclick="pick('${day[0].uid}')"><img src="${shotImage(day[0])}" alt=""><span><strong>${when(d)}</strong><small>${dayOverview(day)}</small></span>${ic('Carnet')}</button>`}).join('')||'<p class="sub">Ouvre Live pour retrouver ici tes réglages par date. Tu peux aussi ajouter une photo ou une note.</p>'}
 <button class="mini demoCover" onclick="byPlace=false;pick('demo0')"><img src="${media('cafe')}" alt=""><span><strong>Tester une sortie à Paris</strong><small>Exemple · 3 lieux et leur horloge solaire</small></span>${ic('sun')}</button><small>Les fiches sont conservées dans ce navigateur uniquement.</small></div>`;if(byPlace)drawMap('allSpots',places,null);return}
 let days=r.demo?sampleShots:byPlace&&r.loc?groupPlaces(shots).find(g=>g.includes(r))||[r]:shots.filter(x=>x.date===r.date),pts=days.filter(x=>x.loc);
 $('view').innerHTML=`<div class="stack"><div class="between"><button class="txt" onclick="pick('')">${byPlace?'Tous les lieux':'Toutes les dates'}</button><span>${when(r.date)}</span></div>
 ${r.demo?'<span class="eyebrow">Exemple · lieux et caps fictifs</span>':''}
 <div class="journal"><div class="stack photoSide"><img class="print big" src="${shotImage(r)}" alt="${esc(r.title)}"><div class="between"><h2 class="memo">${esc(r.title)}</h2><span style="white-space:nowrap">${intervalLabel(r)}</span></div>
 <div class="thumbs">${days.map((o,i)=>`<button aria-label="${esc(o.title)}" onclick="pick('${o.uid}')" class="${o===r?'on':''}"><img src="${shotImage(o)}" alt=""></button>`).join('')}</div>
 <small>${r.photo?'':'Illustration de l’effet · '}${esc(summary(r))}</small><p class="memo">${esc(r.note)}</p></div>
 <div class="stack planSide">
 ${r.loc?'<section class="card stack" id="horloge"></section>':`<button class="btn" onclick="edit('shot','${r.uid}')">Ajouter un lieu pour revenir</button>`}
 </div><div class="stack placeSide"><div class="between"><strong class="memo">${esc(r.place||'Lieu de prise de vue')}</strong>${r.loc?mapsLink(r.loc):'<small>Sans GPS</small>'}</div>
 ${pts.length?'<div class="map" id="journalMap"></div>':''}
 ${!r.demo?`<button class="soft" onclick="edit('shot','${r.uid}')">${ic('Atelier')}Modifier la fiche</button>`:''}
 <button class="txt" onclick="reuse('${r.uid}')">Reprendre dans Live</button></div></div></div>`;
 if(r.loc)plan(r.uid);organizePlace(r,pts);showLog(r,days)
}
function reuse(id){liveArt=null;const r=findShot(id);if(r.setup){Object.assign(settings,r.setup);currentIdea='';remember();go('Live')}else tryIt(r.id)}
function findShot(id){return [...records,...sampleShots].find(x=>x.uid===id)}
async function boot(){
 logbook.init();
 try{Object.assign(settings,JSON.parse(sessionStorage.getItem(key)||'{}'))}catch{}
 try{effects=await loadCollection();if(!effects[settings.id])settings.id=18}catch{root.innerHTML='<main>Chargement interrompu. <button class="btn" onclick="location.reload()">Réessayer</button></main>';return}
 try{await recordsDB()}catch{toast('Sauvegarde locale indisponible. Vérifie les réglages du navigateur.')}
 go('')
}
window.addEventListener('DOMContentLoaded',boot)


// Les repères géographiques et les séances sont distincts. Un retour à un
// lieu connu conserve sa propre chronologie sans ajouter de point sur la carte.
function groupPlaces(rows){
 const groups=[];
 for(const a of rows){
   if(!a.loc)continue;
   const g=groups.find(g=>sameSpot(g[0],a));
   if(g)g.push(a);else groups.push([a])
 }
 return groups
}
function mapPins(rows,active,xy,x,y,el){
 const pins=[];
 rows.forEach((r,i)=>{
   const [px,py]=xy[i],near=pins.find(pin=>Math.hypot(pin.x-px,pin.y-py)<37);
   if(near)near.items.push({r,i});
   else pins.push({x:px,y:py,items:[{r,i}]})
 });
 const open=el==='allSpots'?'pick':'openMapEntry';
 return pins.map(pin=>{
   const {r,i}=pin.items[0],many=pin.items.length>1;
   const here=pin.items.some(it=>it.r.uid===active?.uid);
   const action=many?'listPins(this)':open+"('"+r.uid+"')";
   const label=many?pin.items.length+' lieux proches':(r.place||r.title)+' · '+r.time;
   return `<button aria-label="${esc(label)}" data-uids="${esc(pin.items.map(it=>it.r.uid).join(','))}" class="mark ${here?'here':''}" style="left:${pin.x-x}px;top:${pin.y-y}px" onclick="${esc(action)}">${many?'+'+pin.items.length:i+1}</button>`
 }).join('')
}
function listPins(button){
 const ids=button.dataset.uids.split(','),all=!!button.closest('#allSpots');
 modal('Lieux proches',ids.map(id=>{
   const r=findShot(id);
   return `<button class="soft" onclick="${all?'pick':'openMapEntry'}('${esc(id)}')">${esc(r.place||r.title)} · ${intervalLabel(r)}</button>`
 }).join(''))
}
function openMapEntry(id){
 pick(id);document.querySelector('.spotTabs [data-mode="Carte"]')?.click();
 $('journalMap')?.scrollIntoView({block:'nearest'})
}
function intervalLabel(r){return r.endTime&&r.time!==r.endTime?r.time+' – '+r.endTime:r.time}
function dayOverview(day){
 const count=groupPlaces(day).length,first=day.at(-1),last=day[0];
 return [first.time+(first.uid!==last.uid?' – '+(last.endTime||last.time):first.endTime&&first.endTime!==first.time?' – '+first.endTime:''),count?count+(count>1?' lieux':' lieu'):'Sans GPS',day.length+(day.length>1?' fiches':' fiche')].join(' · ')
}
const logbook=(()=>{
 const pref=key+'-live-auto';
 let on=true,running=false,entry=null,delay=0,pulse=0,pending=null;
 let lastFix=null,locationState='',lastError=false,version=0,dirty=false;
 const enabled=()=>running&&page==='Live'&&!document.hidden&&on&&db;
 const good=p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&p.accuracy<=50&&Date.now()-p.stamp<90000;
 function label(){
   const b=$('logSwitch');if(!b)return;
   b.setAttribute('aria-pressed',String(on));
   b.textContent=!db?'Stockage indisponible':!on?'Carnet en pause':lastError?'Échec de sauvegarde':'Carnet auto · '+(locationState||(entry?.loc&&good(lastFix)?'GPS actif':'Sans GPS'))
 }
 function persist(r){
   const seq=++version;
   // write() soumet la transaction immédiatement, y compris au masquage de Live.
   const copy={...r,events:r.events.slice()};
   pending=write(copy).then(()=>{
     if(seq!==version)return;
     lastError=false;label();
     if(page==='Carnet'&&!selected&&!sheet.open)journal()
   },()=>{
     if(seq!==version)return;
     lastError=true;label();toast('Carnet indisponible. Vérifie le stockage de cet appareil.')
   });
 }
 function snapshot(){
   const date=new Date(),time=hm(date),stamp=date.getTime();
   const setup={...settings,speed:sec(target().v)};
   const title=liveArt?.title||records.find(a=>a.uid===currentIdea)?.title||effects[setup.id].name;
   return {date:ymd(date),time,stamp,setup,title,cap:capNow()??reference}
 }
 function record(force=false,closing=false){
   clearTimeout(delay);
   if(!running||!on||!db||page!=='Live'||document.hidden&&!closing)return;
   const point=good(lastFix)?lastFix:null,ev=snapshot();
   let prev=entry;
   if(!prev){
     const latest=records.filter(r=>r.auto).sort((a,b)=>b.lastSeen-a.lastSeen)[0];
     if(latest&&latest.date===ev.date&&ev.stamp>=latest.lastSeen&&ev.stamp-latest.lastSeen<90*60000&&
         (point&&sameSpot(latest,{loc:point})||!point&&!latest.loc&&ev.stamp-latest.lastSeen<5*60000))
       prev={...latest,events:[...latest.events]}
   }
   if(prev&&(ev.date!==prev.date||ev.stamp<prev.lastSeen||point&&prev.loc&&!sameSpot(prev,{loc:point})))prev=null;
   if(prev?.loc&&!point&&dirty)prev=null;
   if(prev&&!prev.loc&&point&&ev.stamp-prev.events[0].stamp>60000)prev=null;
   if(!prev){
     entry={kind:'shot',auto:true,uid:crypto.randomUUID(),date:ev.date,time:ev.time,title:ev.title,note:'',place:'',photo:null,loc:null,events:[],cap:ev.cap}
   }else entry=prev;
   const a=entry,wasMissing=!a.loc&&point;
   if(wasMissing)a.loc={lat:point.lat,lon:point.lon};
   const firstCap=a.cap==null&&ev.cap!=null;
   if(firstCap)a.cap=ev.cap;
   const old=a.events.at(-1);
   const changed=!old||old.title!==ev.title||JSON.stringify(old.setup)!==JSON.stringify(ev.setup);
   if(changed||force&&old.time!==ev.time)a.events.push(ev);
   else if(ev.cap!=null&&old.cap==null)a.events[a.events.length-1]={...old,cap:ev.cap};
   dirty=false;
   if(!force&&!changed&&!firstCap&&!wasMissing&&a.endTime===ev.time)return;
   a.lastSeen=ev.stamp;a.endTime=ev.time;a.updated=ev.stamp;a.id=ev.setup.id;a.setup=ev.setup;
   persist(a);label()
 }
 function changed(){
   if(!enabled())return;
   dirty=true;clearTimeout(delay);
   delay=setTimeout(()=>record(),850)
 }
 function gpsError(code){
   if(!enabled())return;
   if(code===1)lastFix=null;
   locationState=code===1?'Sans GPS':'GPS incertain';
   if(!entry)record();label()
 }
 function fix(p){
   if(!enabled())return;
   if(!good(p)){gpsError(2);return}
   const moved=entry?.loc&&!sameSpot(entry,{loc:p});
   if(moved&&p.accuracy>30){locationState='GPS incertain';label();return}
   lastFix=p;locationState='';
   if(!entry||!entry.loc||moved)record(true);
   else if(!dirty&&(entry.endTime!==hm(new Date())||entry.date!==ymd()))record();
   label()
 }
 function enter(){
   if(document.hidden||page!=='Live'||sheet.open&&$('form'))return;
   const fresh=!running;
   running=true;
   if(!enabled()){label();return}
   if(!fresh){changed();label();return}
   entry=null;lastFix=null;
   locationState=navigator.geolocation?'Recherche GPS':'Sans GPS';label();
   clearTimeout(delay);clearInterval(pulse);
   // Une courte attente évite une fiche sans lieu avant le premier point GPS.
   if(navigator.geolocation){track();if(!entry)delay=setTimeout(()=>record(true),4500)}
   else record(true);
   pulse=setInterval(()=>{
     if(!enabled()||dirty)return;
     if(lastFix&&Date.now()-lastFix.stamp>=55000&&navigator.geolocation?.getCurrentPosition){
       const live=lastFix;
       navigator.geolocation.getCurrentPosition(p=>{
         if(enabled()&&lastFix===live)setLoc(p)
       },()=>{},{enableHighAccuracy:true,maximumAge:15000,timeout:12000});
     }
     if(!good(lastFix)){locationState='Sans GPS';label()}
     if(entry?.loc&&!good(lastFix))return;
     record()
   },30000)
 }
 function leave(){
   if(!running)return;
   clearInterval(pulse);clearTimeout(delay);
   if(on&&db&&(!entry||dirty||!entry.loc||good(lastFix)))record(false,true);
   running=false;entry=null;lastFix=null;dirty=false
 }
 function suspend(){leave();pauseGPS()}
 function toggle(){
   if(!db){toast('Le stockage local est indisponible.');return}
   if(on){leave();pauseGPS();on=false;toast('Carnet en pause. Les séances restent sur cet appareil.')}
   else{on=true;running=false;enter();toast('Enregistrement local tant que Live est visible.')}
   try{localStorage.setItem(pref,on?'1':'0')}catch{}
   label()
 }
 async function note(){
   if(!enabled()){edit('shot');return}
   record();const id=entry.uid;await pending;
   if(page==='Live'&&records.some(r=>r.uid===id)){leave();pauseGPS();edit('shot',id);
     sheet.addEventListener('close',()=>{if(page==='Live')enter()},{once:true})
   }else if(page==='Live')edit('shot')
 }
 function init(){
   try{on=localStorage.getItem(pref)!=='0'}catch{}
   document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else if(page==='Live'){enter();miniSun()}});
   window.addEventListener('pagehide',suspend);
   window.addEventListener('pageshow',()=>{if(!document.hidden&&page==='Live'&&!running)enter()})
 }
 return {init,enter,leave,changed,fix,gpsError,toggle,note}
})();

function showLog(r,days){
 if(r.demo||!days.some(x=>x.auto))return;
 const view=document.querySelector('.outing'),top=view.querySelector('.between');
 const entries=days.flatMap(row=>(row.events||[row]).map(e=>({row,e})))
   .sort((a,b)=>(a.e.date+a.e.time).localeCompare(b.e.date+b.e.time)||(a.e.stamp||0)-(b.e.stamp||0));
 const control=document.createElement('section');control.className='logFind';
 control.innerHTML=`<label>Heure de la photo<input type="time" aria-label="Heure de la photo" id="photoTime"></label><div id="matchTime" aria-live="polite"></div>`;
 top.after(control);
 const describe=(row,e)=>{
   let lighting='';
   if(row.loc){
     const solar=sun(e.stamp||+new Date(e.date+'T'+e.time),row.loc.lat,row.loc.lon);
     lighting=`<small>${phase(solar)[0]} · Soleil ${Math.round(solar.az)}° ${cardinal(solar.az)} · hauteur ${Math.round(solar.alt)}°</small>`
   }
   return `<strong>${esc(row.place||e.title)}</strong><small>${esc(summary(e))}${e.setup?.d?' · '+nice(e.setup.d)+' m':''}</small>${lighting}`
 };
 const input=$('photoTime'),out=$('matchTime');
 view.querySelectorAll('.thumbs button').forEach((b,i)=>{
   const row=days[i];
   b.classList.add('sessionThumb');
   b.insertAdjacentHTML('beforeend','<time>'+row.time+'</time>');
   b.setAttribute('aria-label',row.time+' · '+(row.place||row.title))
 });
 if(r.auto&&!r.photo)view.querySelector('.photoSide').insertAdjacentHTML('beforeend','<span class="exampleCaption">Illustration de l’effet</span>');
 function lookup(){
   out.innerHTML='';
   if(!input.value)return;
   const today=entries.filter(a=>a.row.date===r.date);
   const item=today.filter(a=>a.e.time<=input.value).at(-1);
   const next=today.find(a=>a.e.time>input.value);
   if(!item){out.textContent='Premier repère à '+today[0].e.time+'. Aucun relevé avant.';return}
   const {row,e}=item;
   out.innerHTML=`<button class="logResult" type="button"><small>Dernier repère à ${e.time} · ${row.loc?'Voir sur la carte':'Sans GPS'}</small>${describe(row,e)}</button><small>${next?'Repère suivant à '+next.e.time+'. ':''}Heure de consultation de Live. Vérifie l’heure du Canon.</small>`;
   out.querySelector('button').onclick=()=>row.loc?openMapEntry(row.uid):pick(row.uid)
 }
 input.oninput=lookup;
 if(!r.auto)return;
 const list=document.createElement('section');list.className='logEvents';
 list.innerHTML=`<h3>Réglages de Live</h3><small>${when(r.date)} · ${intervalLabel(r)}<br>Réglages consultés sur le téléphone. Les déclenchements du Canon ne sont pas détectés.</small>
 ${r.events.map(e=>`<div class="logRow"><time>${e.time}</time><div>${describe(r,e)}</div></div>`).join('')}`;
 const card=view.querySelector('.noteSide');
 card.prepend(list);
 if(!r.photo){card.querySelector('.wholePhoto').remove();card.querySelector(':scope > small')?.remove()}
 const tab=view.querySelector('[data-mode="Fiche"]');
 if(tab){tab.lastChild.textContent='Séance';tab.click()}
}
const logStyle=document.createElement('style');
logStyle.textContent=`
.journal .photoSide{position:relative}
.exampleCaption{position:absolute;top:8px;left:8px;color:#e1ebff;background:#06152cbd;font-size:.73rem;border-radius:6px;padding:4px 8px;pointer-events:none}
.sessionThumb{position:relative}.sessionThumb time{position:absolute;bottom:2px;inset-inline:0;color:white;background:#071731ce;font-size:.8rem;border-radius:0 0 5px 5px;padding:1px}
.liveLog{display:flex;align-items:center;gap:8px;justify-content:space-between;flex-wrap:wrap}
.liveLog button{min-height:44px;font-size:.88rem;width:auto;padding:6px 9px}
.liveLog .soft{flex:1;background:#132d4c;color:var(--ice);font-weight:400;border-color:#acc7ff42}
.liveLog .soft[aria-pressed=true]:before{content:'';flex:none;width:7px;height:7px;border-radius:100%;background:#90e3c9}
.logFind label{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:.94rem}
.logFind input{width:7.8em;padding:5px 9px;min-height:42px}
.logFind{padding:3px 0 6px}
.logFind #matchTime:not(:empty){display:grid;gap:6px;margin-top:8px;font-size:.9rem}
.logResult,.logRow>div,.logEvents{display:grid;gap:4px;text-align:left;justify-content:stretch;overflow-wrap:anywhere}
.logResult{padding:11px 14px;background:#1a3354;border:1px solid #49648b;border-radius:12px}
.logResult small:first-child,.logRow time{color:var(--gold);font-variant-numeric:tabular-nums}
.logRow{display:grid;grid-template-columns:46px minmax(0,1fr);gap:8px;padding:12px 0;border-top:1px solid #abcbff33}
.logEvents>small{margin:2px 0 10px}
.logEvents{max-height:47dvh;overflow:auto}
.logEvents h3{color:var(--gold)}
@media(max-width:360px){.liveLog button{font-size:.8rem;padding:6px}}
@media(max-width:1040px) and (max-height:560px) and (orientation:landscape){.liveLog{grid-column:2;grid-row:4}}
`;
document.head.append(logStyle);
