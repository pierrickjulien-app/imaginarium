"use strict";
// L'original réduit, les calques et les coups de pinceau restent indépendants.
let liveArt=null;
const blankMix=()=>({ev:0,contrast:0,shadows:0,whites:0,temp:0,sat:0,hue:0,grain:0,
 spot:0,spread:55,tint:'#ffcd8d',sx:.25,sy:.3,
 blur:0,radius:23,fx:.5,fy:.48,trail:0,angle:0,
 opacity:0,mode:'screen',zoom:100,ox:.5,oy:.5,mask:[],
 crop:'Libre',turn:0,cx:.5,cy:.5,scale:100});
const freshArt=(id=0)=>({id,source:media(id),layer:null,mix:blankMix(),title:'',note:'',uid:null});
let art=freshArt(),undoArt=[],redoArt=[],tool='Lumière',pen='Déplacer',brush=14,changed=false;
let paintFrame=0,paintTimer=0,images=new Map(),paintStatus=0,compare=false;
const copyArt=a=>({...a,mix:{...a.mix,mask:a.mix.mask.slice()}});
const clip=(x,l=0,h=1)=>Math.min(h,Math.max(l,x));
function commitStep(){
 undoArt.push(copyArt(art));if(undoArt.length>25)undoArt.shift();redoArt=[];changed=true;artButtons()
}
function stepBack(forward=false){
 const from=forward?redoArt:undoArt,to=forward?undoArt:redoArt;
 if(!from.length)return;to.push(copyArt(art));art=from.pop();changed=true;atelier()
}
function artButtons(){
 if(!$('undoArt'))return;
 $('undoArt').disabled=!undoArt.length;$('redoArt').disabled=!redoArt.length
}
function startFrom(id){
 if(changed&&!confirm('Remplacer la création en cours ? Les modifications non enregistrées seront perdues.'))return;
 art=freshArt(id);tool='Lumière';undoArt=[];redoArt=[];changed=false;pen='Déplacer';
 if(sheet.open)sheet.close();go('Atelier')
}
function openArt(r){
 if(changed&&!confirm('Quitter la création sans enregistrer les dernières modifications ?'))return;
 art=copyArt({...r.art,uid:r.uid,title:r.title,note:r.note});undoArt=[];redoArt=[];changed=false;pen='Déplacer';tool='Lumière';go('Atelier')
}
async function loadPlate(src){
 if(!src)return null;
 if(!images.has(src)){
  const img=new Image();img.src=src;images.set(src,img);
  if(images.size>5)images.delete(images.keys().next().value)
 }
 const img=images.get(src);if(!img.complete||!img.naturalWidth)await img.decode();return img
}
function surface(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 return c.getContext('2d',{willReadFrequently:true})
}
function frameSource(img,p,limit){
 const v=p.turn%2,iw=v?img.height:img.width,ih=v?img.width:img.height;
 let ar={'Carré':1,'Portrait':4/5,'Paysage':3/2,'Cinéma':16/9,'Libre':iw/ih}[p.crop];
 const w=Math.min(iw,ih*ar)*100/p.scale,h=w/ar,k=Math.min(1,limit/Math.max(w,h));
 const g=surface(Math.max(1,Math.round(w*k)),Math.max(1,Math.round(h*k)));
 g.save();g.scale(g.canvas.width/w,g.canvas.height/h);g.translate(iw/2-(iw-w)*p.cx,ih/2-(ih-h)*p.cy);
 g.rotate(p.turn*Math.PI/2);g.drawImage(img,-img.width/2,-img.height/2);g.restore();return g
}
// Flou séparable à fenêtre glissante avec prolongement du bord.
function soften(src,w,h,r,channel=0){
 const buf=new Uint8ClampedArray(src.length),out=new Uint8ClampedArray(src.length);
 for(let pass=0;pass<2;pass++){
 const a=pass?buf:src,b=pass?out:buf,n=pass?h:w,m=pass?w:h,step=pass?w*4:4,span=2*r+1;
 for(let j=0;j<m;j++){
 let base=pass?4*j:w*4*j;
 for(let k=channel;k<(channel===3?4:3);k++){
 const row=base+k;let sum=0;
 for(let t=-r;t<=r;t++)sum+=a[row+clip(t,0,n-1)*step];
 for(let i=0;i<n;i++){
 b[row+i*step]=sum/span;
 sum+=a[row+Math.min(i+r+1,n-1)*step]-a[row+Math.max(i-r,0)*step]
 }
 }
 }
 }return out
}
function renderPhoto(a,photo,layer,limit,original=false){
 const p=a.mix,g=frameSource(photo,p,limit),c=g.canvas,w=c.width,h=c.height,size=Math.max(w,h);
 if(original)return c;
 if(p.opacity&&layer){
 const lay=surface(w,h),scale=Math.max(w/layer.width,h/layer.height)*p.zoom/100;
 lay.drawImage(layer,p.ox*w-layer.width*scale/2,p.oy*h-layer.height*scale/2,layer.width*scale,layer.height*scale);
 if(p.mask.length){
 const mask=surface(w,h);mask.fillStyle='white';mask.fillRect(0,0,w,h);mask.lineCap='round';mask.lineJoin='round';
 for(const stroke of p.mask){
 mask.globalCompositeOperation=stroke.erase?'destination-out':'source-over';mask.lineWidth=stroke.d*size/100;
 const ratio=p.zoom/(stroke.zoom||100),tx=(p.ox-(stroke.ox??.5)*ratio)*w,ty=(p.oy-(stroke.oy??.5)*ratio)*h;
 mask.setTransform(ratio,0,0,ratio,tx,ty);
 mask.beginPath();stroke.pts.forEach(([x,y],i)=>i?mask.lineTo(x*w,y*h):mask.moveTo(x*w,y*h));mask.lineTo(stroke.pts.at(-1)[0]*w+.01,stroke.pts.at(-1)[1]*h+.01);mask.stroke()
 }
 mask.resetTransform();
 const data=mask.getImageData(0,0,w,h),rad=Math.max(1,Math.round(size*.014));
 const alpha=soften(soften(data.data,w,h,rad,3),w,h,rad,3);
 for(let i=3;i<alpha.length;i+=4)data.data[i]=alpha[i];
 mask.putImageData(data,0,0);
 lay.globalCompositeOperation='destination-in';lay.drawImage(mask.canvas,0,0)
 }
 g.save();g.globalCompositeOperation=p.mode;g.globalAlpha=p.opacity/100;g.drawImage(lay.canvas,0,0);g.restore()
 }
 if(p.spot){
 const x=w*p.sx,y=h*p.sy,light=g.createRadialGradient(x,y,0,x,y,size*p.spread/100);
 light.addColorStop(0,p.tint);light.addColorStop(1,p.tint+'00');
 g.save();g.globalCompositeOperation=p.spot<0?'multiply':'screen';g.globalAlpha=Math.abs(p.spot)/100;
 g.fillStyle=light;g.fillRect(0,0,w,h);g.restore()
 }
 const frame=g.getImageData(0,0,w,h),v=frame.data;
 let soft=null,drag=null;
 if(p.blur){
 const r=Math.max(1,Math.round(size*p.blur/3600));soft=soften(soften(v,w,h,r),w,h,r)
 }
 if(p.trail){
 const trail=surface(w,h),n=limit>800?42:19,dx=Math.cos(p.angle*D)*size*p.trail/500,dy=Math.sin(p.angle*D)*size*p.trail/500;
 const margin=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/2)+2,pad=surface(w+2*margin,h+2*margin);
 pad.translate(margin,margin);pad.drawImage(c,0,0);
 for(let s of [-1,1]){pad.save();pad.translate(s<0?0:w*2,0);pad.scale(-1,1);pad.drawImage(c,0,0);pad.restore()}
 for(let s of [-1,1]){pad.save();pad.translate(0,s<0?0:h*2);pad.scale(1,-1);pad.drawImage(pad.canvas,-margin,-margin);pad.restore()}
 for(let i=0;i<n;i++){let f=i/(n-1)-.5;trail.globalAlpha=1/(i+1);trail.drawImage(pad.canvas,f*dx-margin,f*dy-margin)}
 drag=trail.getImageData(0,0,w,h).data
 }
 const power=2**(p.ev/22),contrast=2**(p.contrast/85),sat=1+p.sat/100,red=power*(1+p.temp*.0034),blue=power*(1-p.temp*.0034),green=power*(1-p.hue*.003);
 const focus=p.radius/100*Math.min(w,h),fade=1/(.18*size);let seed=412;
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
 let r=v[i],b=v[i+2],z=v[i+1];
 if(soft||drag){
 const dx=x-w*p.fx,dy=y-h*p.fy;let t=p.radius?clip((Math.sqrt(dx*dx+dy*dy)-focus)*fade):1;t=t*t*(3-2*t);
 if(soft){r+=(soft[i]-r)*t;z+=(soft[i+1]-z)*t;b+=(soft[i+2]-b)*t}
 if(drag){r+=(drag[i]-r)*t;z+=(drag[i+1]-z)*t;b+=(drag[i+2]-b)*t}
 }
 let l=.2126*r+.7152*z+.0722*b,k=l/255;
 let lift=(p.shadows*(1-k)**2+p.whites*k*k)*.83;
 if(p.grain){seed=(Math.imul(seed,1664525)+1013904223)>>>0;lift+=(seed/4294967296-.5)*p.grain*.64}
 const floor=127.5*(1-contrast)+lift;
 v[i]=floor+(l+(r-l)*sat)*contrast*red;v[i+1]=floor+(l+(z-l)*sat)*contrast*green;v[i+2]=floor+(l+(b-l)*sat)*contrast*blue
 }
 g.putImageData(frame,0,0);return c
}
async function result(a,limit,original=false){
 const [img,layer]=await Promise.all([loadPlate(a.source),loadPlate(a.layer)]);
 return renderPhoto(a,img,layer,limit,original)
}
function paint(fast=false){
 if(!$('artCanvas'))return;
 const token=++paintStatus;cancelAnimationFrame(paintFrame);clearTimeout(paintTimer);
 paintFrame=requestAnimationFrame(async()=>{
 const c=$('artCanvas');if(!c)return;
 try{
 const output=await result(art,fast?512:960,compare);
 if(token!==paintStatus||c!==$('artCanvas'))return;
 c.width=output.width;c.height=output.height;c.getContext('2d').drawImage(output,0,0);
 }catch{toast('Aperçu indisponible. Essaie une autre image.')}
 });
 if(fast)paintTimer=setTimeout(()=>paint(),160)
}


const controls={
 'Lumière':[['ev','Exposition',-30,30],['contrast','Contraste'],['shadows','Ombres'],['whites','Hautes lumières']],
 'Couleur':[['temp','Chaleur'],['hue','Teinte'],['sat','Saturation'],['grain','Grain',0]],
 'Éclairage':[['spot','Intensité',0],['spread','Largeur',8,130]],
 'Flou':[['blur','Flou autour du sujet',0],['trail','Filé',0],['angle','Direction du filé',-90,90],['radius','Zone nette',0,65]],
 'Calque':[['opacity','Opacité',0],['zoom','Taille',25,240]],
 'Cadrage':[['scale','Zoom',100,230]]
};
const instructions={
 'Lumière':'Ajuste les tons de ta photo.',
 'Couleur':'Pour un noir et blanc, baisse la saturation à −100.',
 'Éclairage':'Touche la photo pour y poser la lumière, puis déplace-la.',
 'Flou':'Touche le sujet à garder net. Mets la zone nette à zéro pour un filé sur toute l’image.',
 'Calque':'Superpose une deuxième image et déplace-la au doigt.',
 'Cadrage':'Choisis un format puis fais glisser la photo pour la recadrer.'
};
function atelier(){
 if(sheet.open)sheet.close();
 const saved=records.filter(o=>o.kind==='idea');compare=false;
 normalHead();if(compact.matches)pocketStudio();else $('view').innerHTML=`<section class="maker"><div class="between artBar"><button class="txt" onclick="gallery()">Inspirations</button><button class="txt" onclick="artList()">${ic('Carnet')}Mes idées${saved.length?' · '+saved.length:''}</button></div>
 <div class="workbench"><div class="stage">
 <div class="paper"><canvas width="502" height="406" id="artCanvas" aria-label="Rendu de ma création"></canvas></div>
 <div class="between tools"><button class="txt" onclick="pickArtPhoto(false)">${ic('add')}Photo</button><button class="txt" id="before" aria-pressed="false">Avant / après</button>
 <div class="row"><button id="undoArt" aria-label="Annuler la dernière modification" onclick="stepBack()"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M10 4 4 10l6 6M5 10h10a6 6 0 0 1 0 12"/></svg></button><button id="redoArt" aria-label="Rétablir la modification" onclick="stepBack(true)"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M14 4l6 6-6 6M19 10H9a6 6 0 0 0 0 12"/></svg></button></div></div>
 </div>
 <div class="mixer"><div class="toolTabs">${Object.keys(controls).map(t=>`<button data-tool="${t}">${t}</button>`).join('')}</div>
 <div id="knobs"></div>
 <div class="row artSave"><button class="btn" onclick="saveArt()">${ic('save')}Garder</button><button class="soft" onclick="showRecipe()">${ic('Live')}En Live</button></div>
 <div class="between artExtra"><button class="txt" onclick="exportArt()">Exporter en JPEG</button><button class="txt" onclick="resetMix()">Remettre à zéro</button></div></div></div></section>`;
 document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{tool=b.dataset.tool;chosenKey='';showTools()});
 $('before').onclick=()=>{compare=!compare;showCompare();paint()};
 artButtons();showTools();setupDrag();paint()
}
function showCompare(){
 if(onPhone()){
 $('before').setAttribute('aria-pressed',String(compare));document.querySelector('.paper').classList.toggle('original',compare);return
 }
 $('before').textContent=compare?'Voir ma création':'Avant / après';$('before').setAttribute('aria-pressed',String(compare))
}
function resetMix(){commitStep();art.mix=blankMix();pen='Déplacer';atelier()}
function meter(key,n){return key==='ev'?nice((n/10).toFixed(1))+' IL':key==='angle'?n+'°':n+(key==='zoom'||key==='scale'||key==='opacity'?' %':'')}
function showTools(){
 document.querySelectorAll('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tool===tool)));
 compare=false;showCompare();const p=art.mix,c=$('artCanvas');
 c.classList.toggle('movable',['Éclairage','Flou','Calque','Cadrage'].includes(tool));
 let items=controls[tool],extra='',hint=instructions[tool];
 if(tool==='Calque'){
 extra=`<button class="soft layerBtn" onclick="pickArtPhoto(true)">${art.layer?`<img src="${art.layer}" alt="">Changer la deuxième photo`:'Ajouter une deuxième photo'}</button>`;
 if(!art.layer)items=[];
 else{
 extra+=`<label class="blendselect">Fusion<select id="blend">${opts(['screen','source-over','lighten','multiply','overlay','difference'],p.mode,x=>({'screen':'Superposition','source-over':'Normale',lighten:'Éclaircir',multiply:'Produit',overlay:'Incrustation',difference:'Différence'})[x])}</select></label>
 <div class="row modes">${['Déplacer','Gommer','Restaurer'].map(s=>`<button aria-pressed="${pen===s}" onclick="pen='${s}';showTools()">${s}</button>`).join('')}</div>`;
 if(pen!=='Déplacer'){
 hint=pen==='Gommer'?'Passe le doigt sur la photo pour effacer le calque par endroits.':'Repasse sur les parties effacées pour les faire réapparaître.';
 items=[['brush','Taille du pinceau',2,45],items[0]]
 }
 }
 }
 if(tool==='Éclairage')extra=`<div class="swatches">${['#fff2dc','#ffcd8d','#ff773e','#ff699e','#ad8aff','#69acff','#5de4cd'].map((color,i)=>`<button aria-label="${['Crème','Pêche','Orange','Rose','Violet','Bleu','Menthe'][i]}" style="background:${color}" data-tint="${color}" aria-pressed="${p.tint===color}"></button>`).join('')}<input type="color" id="tint" aria-label="Couleur libre" value="${p.tint}"></div>`;
 if(tool==='Cadrage')extra=`<div class="row"><select id="ratio" aria-label="Format">${opts(['Libre','Carré','Portrait','Paysage','Cinéma'],p.crop,x=>x==='Libre'?'Original':x)}</select><button class="soft" id="rotate">Tourner 90°</button></div><small>Le cadrage modifie aussi la position du sujet sous les effets.</small>`;
 if(onPhone())phoneKnobs(items,extra,p);else $('knobs').innerHTML=`<small class="guide">${hint}</small>${extra}${items.map(([k,label,min=-100,max=100])=>{let v=k==='brush'?brush:p[k];return `<label class="knob"><span class="between">${label}<b id="num-${k}">${meter(k,v)}</b></span><input aria-label="${label}" data-knob="${k}" type="range" min="${min}" max="${max}" value="${v}"></label>`}).join('')}${tool==='Calque'&&art.layer?'<button class="txt" id="unlayer">Retirer le calque</button>':''}`;
 $('knobs').querySelectorAll('[data-knob]').forEach(el=>{
 const k=el.dataset.knob;let rolling=false;
 el.oninput=()=>{
 if(!rolling&&k!=='brush'){commitStep();rolling=true}
 if(k==='brush')brush=+el.value;else p[k]=+el.value;
 $('num-'+k).textContent=meter(k,+el.value);compare=false;showCompare();paint(true)
 };
 el.onchange=el.onblur=()=>{rolling=false;paint()}
 });
 if($('ratio')){
 $('ratio').onchange=e=>{commitStep();p.crop=e.target.value;p.cx=p.cy=.5;paint()};
 $('rotate').onclick=()=>{commitStep();p.turn=(p.turn+1)%4;paint()}
 }
 if($('blend')){
 $('blend').onchange=e=>{commitStep();p.mode=e.target.value;paint()};
 $('unlayer').onclick=()=>{commitStep();art.layer=null;p.opacity=0;p.mask=[];showTools()}
 }
 if($('tint')){
 const color=x=>{p.tint=x;if(p.spot===0)p.spot=65;paint(true)};
 $('tint').oninput=e=>{if(!e.target.dataset.begun){commitStep();e.target.dataset.begun='1'}color(e.target.value)};
 $('tint').onchange=showTools;
 document.querySelectorAll('[data-tint]').forEach(b=>b.onclick=()=>{commitStep();color(b.dataset.tint);showTools()})
 }
 paint()
}
function setupDrag(){
 const c=$('artCanvas');let begin,stroke;
 function xy(e){let b=c.getBoundingClientRect();return [clip((e.clientX-b.left)/b.width),clip((e.clientY-b.top)/b.height)]}
 function draw(e){
 if(!begin||e.pointerId!==begin.id)return;
 let [x,y]=xy(e),p=art.mix,dx=x-begin.x,dy=y-begin.y;
 if(tool==='Flou'){p.fx=x;p.fy=y;if(!p.blur&&!p.trail)p.blur=40}
 if(tool==='Éclairage'){p.sx=x;p.sy=y;if(!p.spot)p.spot=65}
 if(tool==='Calque'&&pen==='Déplacer'){p.ox=clip(begin.ox+dx,-.5,1.5);p.oy=clip(begin.oy+dy,-.5,1.5)}
 if(tool==='Calque'&&stroke)stroke.pts.push([x,y]);
 if(tool==='Cadrage'){
 const im=images.get(art.source);if(!im?.naturalWidth)return;
 const aspect=p.turn%2?im.height/im.width:im.width/im.height,ratio=c.width/c.height;
 let wx=100/p.scale*Math.min(1,ratio/aspect),hy=100/p.scale*Math.min(1,aspect/ratio);
 p.cx=wx>.999?.5:clip(begin.cx-dx*wx/(1-wx));p.cy=hy>.999?.5:clip(begin.cy-dy*hy/(1-hy))
 }
 paint(true)
 }
 c.onpointerdown=e=>{
 if(begin||!c.classList.contains('movable')||tool==='Calque'&&!art.layer)return;
 c.setPointerCapture(e.pointerId);commitStep();compare=false;showCompare();
 const [x,y]=xy(e);begin={...art.mix,x,y,id:e.pointerId};
 if(tool==='Calque'&&pen!=='Déplacer'){stroke={erase:pen==='Gommer',d:brush,zoom:art.mix.zoom,ox:art.mix.ox,oy:art.mix.oy,pts:[]};art.mix.mask.push(stroke)}
 draw(e)
 };
 c.onpointermove=draw;
 c.onlostpointercapture=()=>{begin=stroke=null;showTools()}
}


function pickArtPhoto(layer){
 const all=records.filter(r=>r.photo).sort((a,b)=>b.updated-a.updated);
 const grid=rows=>'<div class="plateGrid">'+rows.map(r=>`<button data-from="${r.uid}"><img loading="lazy" src="${r.photo}" alt="${esc(r.title)}"></button>`).join('')+'</div>';
 const samples=collectionOrder.map(i=>({uid:i,title:effects[i].name,photo:media(i)}));
 modal(layer?'Deuxième photo':'Choisir la photo',`<button class="btn" id="browseFile">${ic('add')}Importer une photo</button><input id="chooseFile" type="file" hidden accept="image/jpeg,image/png,image/webp"><small>JPEG, PNG ou WebP · Copie limitée à 1 800 px sur le grand côté. Le fichier d’origine reste intact.</small><small id="fileStatus" role="status"></small>
 ${all.length?'<h3>Mes photos</h3>'+grid(all):''}
 <h3>Images pour essayer</h3>${grid(samples)}`);
 const status=$('fileStatus');
 function use(src){
 if(!sheet.open||$('fileStatus')!==status)return;
 commitStep();pen='Déplacer';
 if(layer){art.layer=src;Object.assign(art.mix,{opacity:60,mode:'screen',zoom:100,ox:.5,oy:.5,mask:[]})}
 else{art.source=src;
 const example=effects.find(e=>media(e.id)===src);
 if(example){art.id=example.id;art.personal=false}else art.personal=true;
 Object.assign(art.mix,{cx:.5,cy:.5,scale:100,turn:0})}
 sheet.close();showTools()
 }
 sheet.querySelectorAll('[data-from]').forEach(b=>b.onclick=()=>{let k=b.dataset.from;use(all.find(r=>r.uid===k)?.photo||media(+k))});
 $('browseFile').onclick=()=>$('chooseFile').click();
 $('chooseFile').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 status.textContent='Préparation de la photo…';
 try{
 const im=await createImageBitmap(file),scale=Math.min(1,1800/Math.max(im.width,im.height));
 const g=surface(Math.max(1,Math.round(im.width*scale)),Math.max(1,Math.round(im.height*scale)));
 g.drawImage(im,0,0,g.canvas.width,g.canvas.height);im.close();
 use(g.canvas.toDataURL(file.type==='image/png'&&layer?'image/png':'image/jpeg',.92))
 }catch{status.textContent='Format illisible. Essaie une photo JPEG compatible.'}
 }
}
function artList(){
 let rows=records.filter(r=>r.kind==='idea').sort((a,b)=>b.updated-a.updated);
 let content=rows.map(r=>`<button class="mini" data-item="${r.uid}"><img src="${r.photo||media(r.id)}" alt=""><span><strong>${esc(r.title)}</strong><small>${r.art?'Reprendre la retouche':effects[r.id].name}</small></span>${ic('Atelier')}</button>`).join('');
 modal('Mes idées',`<button class="btn" onclick="startFrom(0)">${ic('add')}Nouvelle création</button><button class="soft" onclick="edit('idea')">Écrire une idée</button>
 ${content||'<p>Utilise « Garder » dans l’Atelier pour retrouver ici tes créations.</p>'}`);
 sheet.querySelectorAll('[data-item]').forEach(b=>b.onclick=()=>{let r=rows.find(o=>o.uid===b.dataset.item);if(r.art)openArt(r);else edit('idea',r.uid)})
}
function recipe(a){
 const m=a.mix,e=a.personal?{n:4,t:1/250,how:'Commence par le cadrage et la lumière du sujet. Vérifie la vitesse avec la mesure sur place.'}:effects[a.id],isMoving=m.trail>0;
 let n=m.blur?(m.blur>30?2.8:4):e.n;
 let time=isMoving?(m.trail>70?1/8:m.trail>35?1/15:1/30):e.t;
 let text=[];
 if(isMoving)text.push('Suis le sujet pendant la prise de vue. Essaie un filé '+(Math.abs(m.angle)<20?'horizontal':Math.abs(m.angle)>70?'vertical':'en diagonale')+'.');
 if(m.blur)text.push('Fais le point sur le sujet. Éloigne-le du fond et ouvre le diaphragme selon ton objectif.');
 if(m.spot)text.push('Place une source '+(m.sx<.4?'à gauche':m.sx>.6?'à droite':'face au sujet')+(m.sy<.4?', en hauteur':'')+'.');
 if(!text.length)text.push(e.how);
 let post=[];
 if(a.layer&&m.opacity)post.push('superposition de deux photos');
 if(m.spot)post.push('halo coloré');
 if(m.sat||m.hue||m.temp)post.push('couleurs');
 if(m.grain)post.push('grain');
 if(m.blur||m.trail)post.push('flou local');
 if(m.contrast||m.ev||m.shadows||m.whites)post.push('ajustements de lumière');
 return {n,time,advice:text.join(' '),post:post.join(', ')}
}
async function makeIdea(a,title,note,uid){
 const hints=recipe(a),preview=await result(a,760);
 return {kind:'idea',id:a.id,uid,title,note,updated:Date.now(),photo:preview.toDataURL('image/jpeg',.88),art:copyArt(a),advice:hints.advice,timeHint:hints.time}
}


function saveArt(){
 const a=copyArt(art),existing=a.uid&&records.some(o=>o.uid===a.uid);
 modal('Garder ma création',`<form id="artForm" class="stack"><label>Nom de la création<input required maxlength="90" id="artTitle" placeholder="Ma création" value="${esc(a.title||'Essai du '+when(ymd()))}"></label>
 <label>Mon idée<textarea id="artNote" rows="2" placeholder="Lieu, ambiance ou matériel…">${esc(a.note)}</textarea></label>
 <small>La photo de travail, les réglages et le calque restent modifiables dans ce navigateur.</small>
 <button class="btn" id="storeArt">${existing?'Mettre à jour':'Enregistrer dans Mes idées'}</button>
 ${existing?'<button class="soft" id="copyArtBtn">Enregistrer une variante</button><button class="txt danger" type="button" id="removeArt">Supprimer cette création</button>':''}<small id="saveMessage" role="status"></small></form>`);
 if(existing)$('removeArt').onclick=async()=>{
 if(!confirm('Supprimer la création enregistrée et ses réglages ?'))return;
 try{await write({uid:a.uid},true);if(liveArt?.uid===a.uid)liveArt=null;art.uid=null;changed=true;sheet.close();atelier();toast('Création retirée de Mes idées')}catch{toast('Suppression impossible')}
 };
 $('artForm').onsubmit=async e=>{
 e.preventDefault();const title=$('artTitle').value.trim(),note=$('artNote').value,uid=existing&&e.submitter!==$('copyArtBtn')?a.uid:crypto.randomUUID();
 if(!title)return;
 const msg=$('saveMessage');msg.textContent='Enregistrement…';$('storeArt').disabled=true;if(existing)$('copyArtBtn').disabled=true;
 try{
 const idea=await makeIdea(a,title,note,uid);await write(idea);
 if(msg!==$('saveMessage')||!sheet.open)return;
 Object.assign(art,{uid,title,note});undoArt.forEach(s=>Object.assign(s,{uid,title,note}));redoArt.forEach(s=>Object.assign(s,{uid,title,note}));
 changed=false;sheet.close();atelier();toast('Création enregistrée dans Mes idées')
 }catch{msg.textContent='Espace local indisponible. Exporte ton JPEG pour garder le rendu.';$('storeArt').disabled=false;if(existing)$('copyArtBtn').disabled=false}
 }
}
function showRecipe(){
 const a=copyArt(art),r=recipe(a),e=effects[a.id];
 modal('À essayer sur le Canon',`<h3 class="gold">${a.personal?50:e.mm} mm · ${fnum(r.n)} · ${sec(r.time)}</h3><p>${r.advice}</p>
 ${r.post?'<small>Pour la retouche · '+r.post+'.</small>':''}
 <small>${a.personal?'Réglages indicatifs.':'Base de départ inspirée de « '+e.name+' ».'} La photo retouchée sert de référence visuelle. Adapte les réglages à l’objectif et à la lumière du lieu.</small><button class="btn" id="useArt">Essayer en Live</button>`);
 $('useArt').onclick=async()=>{
 const o=await makeIdea(a,a.title||'Ma création',a.note,a.uid);
 choose(a.id);liveArt=o;currentIdea=a.uid||'';settings.n=r.n;if(a.personal)settings.mm=50;settings.lux='';remember();go('Live')
 }
}
async function exportArt(){
 try{
 const out=await result(copyArt(art),1800);
 modal('Exporter en JPEG',`<img id="jpegPreview" alt="Aperçu du JPEG" style="max-width:100%;max-height:48dvh;margin:auto"><small>${out.width} × ${out.height} px · Image aplatie</small><a class="btn" id="jpegLink" style="text-align:center;text-decoration:none">Télécharger le JPEG</a><small>Sur téléphone, tu peux aussi maintenir le doigt sur l’image pour l’enregistrer. Pour retrouver les calques, utilise « Garder ».</small>`);
 const a=$('jpegLink');
 a.download=(art.title||'Imaginarium').replace(/[^\p{L}\d _-]/gu,'_')+'.jpg';a.href=out.toDataURL('image/jpeg',.94);$('jpegPreview').src=a.href
 }catch{toast('Export impossible. Essaie une autre image.')}
}

