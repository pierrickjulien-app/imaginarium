"use strict";
const paris={lat:48.8566,lon:2.3522};
const points=['N','NE','E','SE','S','SO','O','NO'],cardinal=x=>points[Math.round(norm(x)/45)%8],cl=t=>hm(new Date(t));
const mapsLink=p=>navigator.onLine===false?`<small>${Number(p.lat).toFixed(5)} · ${Number(p.lon).toFixed(5)}</small>`:`<a href="https://www.google.com/maps/search/?api=1&query=${p.lat}%2C${p.lon}" target="_blank" rel="noopener noreferrer">Google Maps</a>`;
const both=r=>r?cl(r.start.time)+' – '+cl(r.end.time):'—';
let gpsWatch=null,solarCache={},watchSensors=false;
function dayData(p,day=ymd()){
 const k=day+':'+p.lat.toFixed(3)+','+p.lon.toFixed(3);
 if(solarCache.key!==k){
  const list=dayPath(day,p.lat,p.lon),light=list.filter(o=>o.alt>=-.833),gold=windowsFor(list,0,'gold');
  const rise=light[0],set=light.at(-1);
  solarCache={key:k,list,light,gold,rise:rise&&rise!==list[0]?cl(rise.time):'—',set:set&&set!==list.at(-1)?cl(set.time):'—'}
 }
 return solarCache
}
function detect(e){
 const raw=Number.isFinite(e.webkitCompassHeading)?e.webkitCompassHeading:((e.absolute||e.type==='deviceorientationabsolute')&&Number.isFinite(e.alpha)?360-e.alpha:null);
 if(raw==null)return;
 let v=norm(raw+(screen.orientation?.angle||0));
 heading=capNow()==null?v:norm(heading+angle(v-heading)*.24);bearingStamp=Date.now();
 if(!detect.running){detect.running=true;setTimeout(()=>{detect.running=false;miniSun()},230)}
}
async function sensors(){
 try{
  if(typeof DeviceOrientationEvent!=='undefined'&&DeviceOrientationEvent.requestPermission&&await DeviceOrientationEvent.requestPermission()!=='granted')return;
  if(!watchSensors){window.addEventListener('deviceorientationabsolute',detect);window.addEventListener('deviceorientation',detect);watchSensors=true}
 }catch{}
}
function locate(){
 sensors();
 return new Promise(ok=>{
  if(!navigator.geolocation)return ok(null);
  navigator.geolocation.getCurrentPosition(p=>{setLoc(p);ok(geo)},()=>ok(null),{enableHighAccuracy:true,maximumAge:20000,timeout:9500})
 })
}
function setLoc(p){
 const point={lat:p.coords.latitude,lon:p.coords.longitude,stamp:p.timestamp,accuracy:p.coords.accuracy};
 if(geo&&point.stamp<geo.stamp)return;
 geo=point;miniSun();logbook.fix(point)
}
function track(){
 if(gpsWatch===null&&page==='Live'&&navigator.geolocation&&!document.hidden)gpsWatch=navigator.geolocation.watchPosition(p=>{
  if(page==='Live'&&!document.hidden)setLoc(p)
 },err=>{if(err.code===1){geo=null;pauseGPS();miniSun()}logbook.gpsError(err.code)},{enableHighAccuracy:true,maximumAge:5000,timeout:15000})
}
function pauseGPS(){if(gpsWatch!==null){navigator.geolocation.clearWatch(gpsWatch);gpsWatch=null}}

function compass(p,h,small=false){
 const a=norm(p.az-(h??0)),pos=(v,r)=>[100+r*Math.sin(v*D),100-r*Math.cos(v*D)];
 let ticks='';
 for(let i=0;i<36;i++){let [x,y]=pos(i*10,93),[u,v]=pos(i*10,i%3?89:84);ticks+=`<path d="M${x} ${y}L${u} ${v}" stroke="#8098bd" stroke-width="${small?2:1.2}"/>`}
 let labels=points.map((l,i)=>{if(i%2||small&&i)return '';let [x,y]=pos(i*45-(h??0),73);return `<text x="${x}" y="${y+5}" font-size="${small?21:13}" text-anchor="middle" fill="#ecf1ff">${l}</text>`}).join('');
 let [x,y]=pos(a,57);
 return `<svg aria-hidden="true" class="dial" viewBox="0 0 200 200"><circle cx="100" cy="100" r="98" stroke="#51678a" fill="#091932"/>${ticks}${labels}<g opacity="${p.alt<-.83?.48:1}"><path d="M100 100L${x} ${y}" stroke="#ffd398" stroke-width="2"/><circle cx="${x}" cy="${y}" r="${small?13:9}" fill="#ffd398" stroke="#a36a2f" stroke-width="2"/></g><path d="M100 79L112 117L100 111L88 117Z" fill="#adc4ff"/></svg>`
}
function relation(p,h){
 if(p.alt<-.833)return 'Soleil sous l’horizon';
 if(h==null)return 'Soleil · '+cardinal(p.az)+' '+Math.round(p.az)+'°';
 return ['Contre-jour','Devant à droite','Lumière à droite','Derrière à droite','Soleil dans le dos','Derrière à gauche','Lumière à gauche','Devant à gauche'][Math.round(norm(p.az-h)/45)%8]
}
function miniSun(){
 if(page!=='Live'||!$('sunrow'))return;
 const loc=latestPoint(),p=loc||paris,h=loc?capNow():null,s=sun(Date.now(),p.lat,p.lon),day=dayData(p),evening=day.gold.at(-1);
 $('sunrow').innerHTML=compass(s,h,true)+`<span><strong>${loc?relation(s,h):'Activer la boussole'}</strong><small>${loc?(h==null?'Nord en haut':'Cap '+Math.round(h)+'°'):'Paris · aperçu'} · coucher ${day.set}</small><small>Heure dorée ${both(evening)}</small></span>${ic('open')}`;
 if(sheet.open&&$('bigDial')){
 let cap=h??(+$('handCap').value);
 $('bigDial').innerHTML=compass(s,cap);
 $('position').textContent=loc?'GPS · '+p.lat.toFixed(4)+'°, '+p.lon.toFixed(4)+'°':'Aperçu de Paris';
 $('sunState').innerHTML=`<h3 class="gold">${relation(s,cap)}</h3><div>Cap ${Math.round(cap)}° · Soleil ${Math.round(s.az)}° ${cardinal(s.az)}</div><small>Hauteur ${Math.round(s.alt)}° · Lever ${day.rise} · Coucher ${day.set}</small>`;
 $('manualBox').hidden=h!==null;
 $('handRead').textContent=Math.round(cap)+'°';
 $('liveAdvice').textContent=s.alt<-.83?'Pour anticiper la lumière, consulte l’horloge du lieu dans le Carnet.':Math.abs(angle(s.az-cap))<45?'En contre-jour, mesure sur le visage et essaie un réflecteur ou un flash d’appoint.':'Pour un relief marqué, place le soleil sur un côté du sujet.';
 }
}
setInterval(miniSun,15000);
function solarLive(){
 modal('Boussole solaire',`<div class="center sub" id="position"></div><div id="bigDial"></div><div class="center" id="sunState"></div><button class="soft" id="positionBtn">${ic('gps')}Activer GPS et orientation</button><small id="gpsHint">Tiens le téléphone à plat, le haut pointé vers ton sujet.</small>
 <div id="manualBox"><label>Cap manuel si le capteur est indisponible <b id="handRead"></b><input type="range" min="0" max="359" id="handCap" value="${reference??0}"></label></div>
 <p id="liveAdvice"></p><button class="btn" onclick="sheet.close()">Retour aux réglages</button>`);
 $('handCap').oninput=e=>{reference=+e.target.value;miniSun()};
 $('positionBtn').onclick=async()=>{let b=$('positionBtn');b.disabled=true;b.textContent='Recherche GPS…';let point=await locate();if(point)track();if(!$('gpsHint'))return;b.disabled=false;b.textContent='Actualiser la position';$('gpsHint').textContent=point?'Position reçue. Pointe le haut du téléphone à plat vers ton sujet.':'Accès indisponible. Autorise la localisation ou consulte l’aperçu de Paris.';miniSun()};
 miniSun()
}
function drawMap(el,rows,active,overlay=null){
 if(!overlay){
   const groups=groupPlaces(rows);
   rows=groups.map(g=>g.find(a=>a.uid===active?.uid)||g[0]);
   if(!rows.length)return
 }
 let box=$(el);if(!box)return;const w=box.clientWidth||340,h=box.clientHeight||230,world=(p,z)=>{let lat=Math.max(-85,Math.min(85,p.lat));return [256*2**z*(p.lon+180)/360,256*2**z*(1-Math.asinh(Math.tan(lat*D))/Math.PI)/2]};
 let z=16,x,y,xy;
 do{xy=rows.map(r=>world(r.loc,z));let xs=xy.map(a=>a[0]),ys=xy.map(a=>a[1]);x=(Math.max(...xs)+Math.min(...xs))/2-w/2;y=(Math.max(...ys)+Math.min(...ys))/2-h/2;
 if(Math.max(...xs)-Math.min(...xs)<w-50&&Math.max(...ys)-Math.min(...ys)<h-60||z===0)break;z--}while(true);
 const reachable=navigator.onLine!==false;
 let html='<span class="maperr" '+(reachable?'hidden':'')+'>Fond indisponible · repères GPS conservés</span>';
 if(reachable)for(let a=Math.floor(x/256);a<Math.ceil((x+w)/256);a++)for(let b=Math.floor(y/256);b<Math.ceil((y+h)/256);b++)if(b>=0&&b<2**z)html+=`<img alt="" style="left:${a*256-x}px;top:${b*256-y}px" src="https://tile.openstreetmap.org/${z}/${(a+2**z)%2**z}/${b}.png" onerror="this.hidden=true;if(this.parentNode)this.parentNode.querySelector('.maperr').hidden=false">`;
 if(!overlay)html+=mapPins(rows,active,xy,x,y,el);
 
 else html+=`<svg id="route" width="100%" height="100%" class="path"></svg>`;
 box.innerHTML=html+'<a class="attr" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>';
 if(overlay)box.onclick=e=>{if(e.target.closest('a'))return;let b=box.getBoundingClientRect();overlay(Math.round(norm(Math.atan2(e.clientX-b.left-w/2,h/2-e.clientY+b.top)/D))%360)}
}

function phase(p){
 return p.alt < -6?['Nuit','#243552']:p.alt<0?['Crépuscule','#788ef1']:p.alt<=6?['Heure dorée','#ffb35a']:p.alt<=18?['Lumière rasante','#ffda99']:p.alt<=40?['Soleil oblique','#ffefcb']:['Soleil haut','#fff9ec']
}
function circlePoint(m,r){const v=m*Math.PI/720;return [132-r*Math.sin(v),132+r*Math.cos(v)]}
function clockFace(byMinute){
 let arc='',ticks='';
 for(let i=0;i<1440;){
  const color=byMinute[i]?phase(byMinute[i])[1]:'#0d1a31';let end=i+1;
  while(end<1440&&end-i<720&&(byMinute[end]?phase(byMinute[end])[1]:'#0d1a31')===color)end++;
  arc+=`<path d="M${circlePoint(i,98)} A98 98 0 0 1 ${circlePoint(end,98)}" stroke="${color}" fill="none" stroke-width="14"/>`;i=end
 }
 for(let i=0;i<96;i++){
  const t=i*15,[x,y]=circlePoint(t,119);
  ticks+=`<path d="M${circlePoint(t,89)} L${circlePoint(t,i%4?86:81)}" stroke="${i%4?'#5c7195':'#dae5ff'}" stroke-width="1.2"/>`;
  if(i%12===0)ticks+=`<text x="${x}" y="${y+4}" font-size="12" text-anchor="middle" fill="#d2e0fc">${i/4}h</text>`
 }
 return `<circle cx="132" cy="132" r="90" fill="#0c1a34"/>${arc}${ticks}<g id="needle"></g><text text-anchor="middle" x="132" y="130" id="reading" class="clockTime"></text><text text-anchor="middle" x="132" y="155" font-size="14" id="quality"></text>`
}
function scene(p,h){
 const v=angle(p.az-(h??0)),on=p.alt>=0,ink=phase(p)[1];
 return `<svg aria-hidden="true" viewBox="0 0 100 100" width="85" height="85"><circle cx="50" cy="50" r="39" fill="#081933" stroke="#516889" stroke-dasharray="2 3"/>
 ${h==null?'<text x="50" y="20" text-anchor="middle" fill="#fff">N</text>':'<path d="M50 80V29M44 35L50 28L56 35" fill="none" stroke="#a9c5ff" stroke-width="2"/>'}
 ${on?`<g transform="rotate(${v} 50 50)"><path d="M50 17V50" stroke="${ink}" stroke-width="2" stroke-dasharray="3 3"/><path d="M50 50v${Math.max(3,Math.min(34,9/Math.tan(p.alt*D)))}" stroke="#607191" stroke-width="7" stroke-linecap="round"/><circle cx="50" cy="11" r="8" fill="${ink}"/></g>`:''}
 <circle cx="50" cy="50" r="7" fill="#b3caff" stroke="#0a1c3b" stroke-width="2"/>${h==null?'':'<g transform="translate(40 73)"><rect width="20" height="13" rx="3" fill="#aac7ff"/><circle cx="10" cy="6.5" r="4" fill="#172b47"/></g>'}</svg>`
}
function plan(id){
 const r=findShot(id),loc=r.loc,day=new Date();day.setDate(day.getDate()+1);
 const saved=r.returnPlan,valid=saved&&saved.value>=ymd(),orig=new Date(r.date+'T'+r.time);
 const original=sun(+orig,loc.lat,loc.lon);
 let h=r.cap==null?null:Math.round(r.cap)%360,minute=valid?saved.minute:orig.getHours()*60+orig.getMinutes(),info,byMinute,sequence;
 $('horloge').innerHTML=`<div class="between"><h3>Quand revenir ?</h3><span class="eyebrow">${esc(r.place||r.title)}</span></div>
 <div class="between"><button class="txt" id="tom">Demain</button><input id="returnDay" aria-label="Jour du retour" type="date" min="${ymd()}" value="${valid?saved.value:ymd(day)}"></div>
 <div class="center"><svg id="cadran" viewBox="0 0 264 264" role="slider" aria-label="Heure de retour" aria-valuemin="0" aria-valuemax="1439" tabindex="0"></svg>
 <small>Fais tourner l’aiguille ou touche une heure.</small></div>
 <div class="row"><button id="earlier" class="soft">− 15 min</button><button id="later" class="soft">+ 15 min</button></div>
 <div id="lightReport" class="row"></div><div class="between" id="riseSet"></div>
 <div id="golden"></div><small id="comparison"></small>
 <details id="aimDetails" ${h==null?'open':''}><summary>${h==null?'Où était ton sujet ?':'Ajuster la direction du sujet'}</summary>
 <small>Sur la carte, touche le sujet depuis le point central. Le trait bleu indique la visée, le point jaune le soleil.</small>
 <div class="map" id="spot" style="cursor:crosshair"></div>
 <label>Direction <b id="bearing"></b><input id="aim" type="range" min="0" max="359" value="${h??0}"></label></details>
 <details><summary>Trouver une lumière précise</summary>
 <label>Lumière souhaitée<select id="side"><option value="gold">Heure dorée</option><option value="-90">De la gauche</option><option value="90">De la droite</option><option value="0">Contre-jour</option><option value="180">Soleil dans mon dos</option></select></label>
 <div id="times"></div></details>
 ${r.demo?'<small>Exemple · Les horaires choisis ne sont pas enregistrés.</small>':'<button id="keep" class="btn">Garder cette heure</button><small id="kept"></small>'}
 <small>Heure de l’appareil · Ciel dégagé, sans les ombres des bâtiments. Les couleurs indiquent la hauteur du soleil. L’exposition réelle se mesure sur place.</small>`;
 const dial=$('cadran'),date=$('returnDay');
 const prevDate=date.parentNode;prevDate.classList.add('dayPicker');
 const holder=document.createElement('label');holder.className='dayLabel';
 holder.innerHTML='<span id="dayStamp"></span>';prevDate.append(holder);holder.append(date);
 $('earlier').parentNode.classList.add('quarter');
 function route(){
 const target=$('route');if(!target||!$('aimDetails').open)return;
 const cx=target.clientWidth/2,cy=target.clientHeight/2,R=Math.min(cx,cy)*.73;
 const xy=(v,m=1)=>[cx+m*R*Math.sin(v*D),cy-m*R*Math.cos(v*D)];
 const aim=xy(h,1.22),pathPts=info.light.filter((p,i)=>!(i%5)),p=byMinute[minute],dot=p.alt>=0?xy(p.az):null;
 target.innerHTML=`<circle cx="${cx}" cy="${cy}" r="${R}" stroke="#7289aa" stroke-dasharray="3 5" fill="#10234011"/>
 <polyline points="${pathPts.map(p=>xy(p.az).join(',')).join(' ')}" fill="none" stroke="#d85a0d" stroke-width="4" stroke-linecap="round"/>
 ${h!=null?`<path d="M${cx} ${cy}L${aim.join(' ')}" stroke="white" stroke-width="7"/><path d="M${cx} ${cy}L${aim.join(' ')}" stroke="#183eb0" stroke-width="4"/>`:''}
 <circle cx="${cx}" cy="${cy}" r="7" stroke="white" stroke-width="2" fill="#183eb0"/>
 ${dot?`<circle cx="${dot[0]}" cy="${dot[1]}" r="9" stroke="#a84304" stroke-width="2" fill="#ffdb6f"/>`:''}`
 }
 function move(m){
 minute=Math.min(1439,Math.max(0,Math.round(m)));
 while(!byMinute[minute]&&minute<1439)minute++;
 const p=byMinute[minute],[label,color]=phase(p),[x,y]=circlePoint(minute,98);
 $('needle').innerHTML=`<path d="M${circlePoint(minute,60)}L${x} ${y}" stroke="#fff" stroke-width="2"/><circle cx="${x}" cy="${y}" r="9" fill="#163567" stroke="white" stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="4" fill="#ffce80"/>`;
 $('reading').textContent=cl(p.time);$('quality').textContent=label;$('quality').setAttribute('fill',p.alt<0?'#adc4ff':color);
 dial.setAttribute('aria-valuenow',minute);dial.setAttribute('aria-valuetext',cl(p.time)+' · '+label);
 $('lightReport').innerHTML=scene(p,h)+`<div><strong>${p.alt<0?'Soleil sous l’horizon':relation(p,h)}</strong><small>${p.alt<0?'Pas de lumière directe':h==null?'Visée inconnue · nord en haut':cardinal(p.az)+' · '+Math.round(p.alt)+'° de hauteur'}</small><small>${p.alt>=0?(h==null?'Indique ton sujet ci-dessous.':p.alt<18?'Ombres longues':'Ombres plus courtes'):''}</small></div>`;
 if($('keep')){$('keep').disabled=p.time<Date.now();$('keep').textContent=p.time<Date.now()?'Heure passée':'Garder '+cl(p.time)+' · '+when(date.value)}
 route()
 }
 function ranges(){
 const side=$('side').value,slots=windowsFor(info.list,h,side,Date.now());
 $('times').innerHTML=h==null&&side!=='gold'?'Indique la direction du sujet ci-dessus.':slots.length?slots.map((o,i)=>`<button class="txt" data-slot="${i}">${both(o)}</button>`).join(' '):'Aucun créneau restant ce jour-là.';
 $('times').querySelectorAll('button').forEach(b=>b.onclick=()=>jump(slots[+b.dataset.slot]));
 $('bearing').textContent=h==null?'Inconnue':h+'° · '+cardinal(h);
 $('comparison').textContent=(r.auto?'Début de séance à ':'Sur la photo à ')+r.time+' · '+phase(original)[0]+(original.alt>=0?' · '+relation(original,h):'')
 }
 function jump(o){
 const t=new Date((o.start.time+o.end.time)/2);move(t.getHours()*60+t.getMinutes());dial.scrollIntoView({block:'center',behavior:'smooth'})
 }
 function update(){
 if(!date.value||date.value<ymd()||date.value.length!==10){date.value=ymd(day)}
 $('dayStamp').textContent=new Date(date.value+'T12:00').toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short',year:'numeric'});
 info=dayData(loc,date.value);byMinute=[];
 for(const p of info.list){let d=new Date(p.time);byMinute[d.getHours()*60+d.getMinutes()]=p}
 dial.innerHTML=clockFace(byMinute);
 $('riseSet').innerHTML=`<small>Lever ${info.rise}</small><small>Coucher ${info.set}</small>`;
 $('golden').innerHTML=info.gold.length?'Heure dorée'+info.gold.map((o,i)=>`<button class="txt gold" data-gold="${i}">${both(o)}</button>`).join(''):'';
 $('golden').querySelectorAll('button').forEach(b=>b.onclick=()=>jump(info.gold[+b.dataset.gold]));
 ranges();move(minute)
 }
 function aim(n){h=n;$('aim').value=h;ranges();move(minute)}
 function plot(){if($('aimDetails')?.open){drawMap('spot',[r],r,aim);route()}}
 function drag(e){
 const b=dial.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;
 if(Math.hypot(x,y)>b.width*.14)move((Math.round(norm(Math.atan2(-x,y)/D)*4/5)*5)%1440)
 }
 dial.onpointerdown=e=>{dial.setPointerCapture(e.pointerId);drag(e)};
 dial.onpointermove=e=>{if(dial.hasPointerCapture(e.pointerId))drag(e)};
 dial.onkeydown=e=>{const step={ArrowLeft:-5,ArrowDown:-5,ArrowUp:5,ArrowRight:5,PageDown:-60,PageUp:60}[e.key];if(step){e.preventDefault();move(minute+step)}};
 $('tom').onclick=()=>{date.value=ymd(day);update()};date.onchange=update;
 $('earlier').onclick=()=>move(minute-15);$('later').onclick=()=>move(minute+15);
 $('aim').oninput=e=>aim(+e.target.value);$('aimDetails').ontoggle=plot;
 $('side').onchange=ranges;
 if($('keep')){
 const kept=s=>$('kept').textContent='Retour prévu le '+when(s.value)+' à '+s.slot;
 if(saved)kept(saved);
 $('keep').onclick=async()=>{
 const p=byMinute[minute],returnPlan={value:date.value,minute,slot:cl(p.time)};
 try{await write({...r,cap:h,returnPlan});kept(returnPlan);toast('Heure de retour enregistrée')}catch{toast('Stockage local indisponible')}
 }}
 update();if($('aimDetails').open)plot()
}

