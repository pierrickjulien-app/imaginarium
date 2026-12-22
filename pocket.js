"use strict";
const compact=matchMedia('(max-width:729px), (max-width:1040px) and (max-height:560px) and (orientation:landscape)');
const narrow=matchMedia('(max-width:729px)');
Object.assign(icons,{
 tones:'M12 2 A10 10 0 1 0 12 22 A10 10 0 1 0 12 2 M12 2V22 M15 5V19 M18 7V17',
 tint:'M12 2c-2 4-7 8-7 13a7 7 0 0 0 14 0c0-5-5-9-7-13zm-3 13q0 3 3 3',
 soft:'M3 9A7 7 0 1 0 17 9A7 7 0 1 0 3 9M9 15A6 6 0 1 0 21 15A6 6 0 1 0 9 15',
 layers:'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
 crop:'M6 2v14q0 2 2 2h14M2 6h14q2 0 2 2v14M18 6l4-4',
 gallery:'M3 5h18v14H3zM3 16l5-5 5 5 3-3 5 5M16 9a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
 undo:'M9 5l-6 6 6 6M3 11h11a6 6 0 0 1 6 6v2',
 redo:'M15 5l6 6-6 6M21 11H10a6 6 0 0 0-6 6v2',
 compare:'M9 5H3v14h6M15 5h6v14h-6M12 2v20',
 more:'M5 12a.8.8 0 1 0 .01 0M12 12a.8.8 0 1 0 .01 0M19 12a.8.8 0 1 0 .01 0',
 back:'M15 5l-7 7 7 7',forward:'M9 5l7 7-7 7',download:'M12 2v14m-6-6 6 6 6-6M3 16v5h18v-5',
 focus:'M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0',
 pin:'M12 22s8-8 8-13a8 8 0 0 0-16 0c0 5 8 13 8 13M9 9a3 3 0 1 0 6 0 3 3 0 1 0-6 0'
});
const kit=[['tones','Tons'],['tint','Couleur'],['sun','Halo'],['soft','Flou'],['layers','Calque'],['crop','Cadre']];
const onPhone=()=>!!$('artCanvas')&&compact.matches;
const trackFill=el=>el.style.setProperty('--pos',((+el.value-Number(el.min))/(+el.max-Number(el.min))*100)+'%');
const iconBtn=(label,icon,action)=>`<button aria-label="${label}" onclick="${action}">${ic(icon)}</button>`;
let chosenKey='',placeMode='Lumière';
function moreArt(){
 modal('Ma création',`<button class="btn" onclick="exportArt()">${ic('download')}Exporter en JPEG</button><button class="soft" onclick="sheet.close();resetMix()">Remettre à zéro</button><button class="soft" onclick="startFrom(0)">Nouvelle création</button><button class="txt" onclick="about()">À propos d’Imaginarium</button>`)
}
function pocketStudio(){
 const head=document.querySelector('header');
 if(!head.dataset.normal)head.dataset.normal=head.innerHTML;
 head.innerHTML=`${iconBtn('Accueil','home',"go('')")}<h1>Atelier</h1><button class="keepTop" onclick="saveArt()">Garder</button>`;
 $('view').innerHTML=`<section class="maker phoneStudio">
 <div class="artLinks"><button onclick="gallery()">Inspirations</button><button onclick="artList()">Mes idées</button><button onclick="showRecipe()">${ic('Live')}En Live</button></div>
 <div class="stage"><div class="paper"><canvas width="502" height="406" id="artCanvas" aria-label="Rendu de ma création"></canvas></div>
 <div class="tools"><button onclick="pickArtPhoto(false)">${ic('gallery')}Photo</button>
 <button id="undoArt" aria-label="Annuler la dernière modification" onclick="stepBack()">${ic('undo')}</button><button id="redoArt" aria-label="Rétablir la modification" onclick="stepBack(true)">${ic('redo')}</button>
 <button id="before" aria-label="Avant / après" aria-pressed="false">${ic('compare')}</button>
 ${iconBtn('Exporter et autres actions','more','moreArt()')}</div></div>
 <div class="mixer"><div class="toolTabs">${Object.keys(controls).map((t,i)=>`<button data-tool="${t}">${ic(kit[i][0])}<span>${kit[i][1]}</span></button>`).join('')}</div>
 <div id="knobs"></div></div></section>`
}
function phoneKnobs(items,extra,p){
 const panel=$('knobs');panel.dataset.toolPanel=tool;
 const names={ev:'Exposition',contrast:'Contraste',shadows:'Ombres',whites:'Clairs',blur:'Flou',angle:'Angle',radius:'Zone nette',brush:'Pinceau',sat:'Saturation'};
 if(!items.some(i=>i[0]===chosenKey))chosenKey=items[0]?.[0]||'';
 const active=items.find(i=>i[0]===chosenKey);
 let hint=({'Éclairage':'Touche la photo pour placer le halo.','Flou':'Touche la zone à garder nette.',Cadrage:'Glisse la photo pour la recadrer.',Calque:'Ajoute une image à superposer.'})[tool];
 let row='';
 if(tool==='Calque'&&art.layer){
 row=`<div class="layerRow"><button aria-label="Changer le calque" onclick="pickArtPhoto(true)"><img src="${art.layer}" alt=""></button>
 <select aria-label="Fusion" id="blend">${opts(['screen','source-over','lighten','multiply','overlay','difference'],p.mode,x=>({screen:'Superposition','source-over':'Normale',lighten:'Éclaircir',multiply:'Produit',overlay:'Incrustation',difference:'Différence'})[x])}</select>
 <select aria-label="Outil du calque" onchange="pen=this.value;chosenKey='';showTools()">${opts(['Déplacer','Gommer','Restaurer'],pen)}</select>
 <button aria-label="Retirer le calque" id="unlayer">${ic('close')}</button></div>`
 }else if(tool==='Cadrage')row=extra.split('<small>')[0];
 else row=extra;
 let buttons=items.length>1?`<div class="params">${items.map(([k,label])=>`<button data-param="${k}" aria-pressed="${chosenKey===k}">${names[k]||label}</button>`).join('')}</div>`:'';
 let slider='';
 if(active){
 const [k,label,min=-100,max=100]=active,v=k==='brush'?brush:p[k];
 slider=`<div class="tuner"><button id="lower" aria-label="Diminuer">${ic('minus')}</button><input data-knob="${k}" aria-label="${label}" type="range" min="${min}" max="${max}" value="${v}"><button id="higher" aria-label="Augmenter">${ic('add')}</button><output id="num-${k}">${meter(k,v)}</output></div>`
 }
 const caption=tool==='Lumière'?'Ajuste les tons de la photo.':tool==='Couleur'?'Saturation à −100 pour le noir et blanc.':hint;
 const note=tool==='Calque'&&art.layer||tool==='Éclairage'?'':`<small class="pocketGuide">${caption}</small>`;
 panel.innerHTML=row+buttons+slider+note;
 panel.querySelectorAll('[data-param]').forEach(b=>b.onclick=()=>{chosenKey=b.dataset.param;showTools()});
 if(active){
 const bar=panel.querySelector('input[type=range]');trackFill(bar);
 bar.addEventListener('input',()=>trackFill(bar));
 for(const id of ['lower','higher'])$(id).onclick=()=>{id==='lower'?bar.stepDown():bar.stepUp();bar.dispatchEvent(new Event('input'));bar.dispatchEvent(new Event('change'))}
 }
}
function normalHead(){
 let h=document.querySelector('header');if(h?.dataset.normal){h.innerHTML=h.dataset.normal;delete h.dataset.normal}
}
function rebuildStudio(){
 if(!$('artCanvas'))return;
 const y=sheet.open;
 if(y){sheet.addEventListener('close',rebuildStudio,{once:true});return}
 atelier()
}
compact.addEventListener('change',rebuildStudio);


function polishLive(){
 const grid=document.querySelector('.livegrid'),tip=grid.querySelector('.tip'),choice=grid.querySelector('.choice');
 choice.insertAdjacentHTML('afterbegin',`<img class="effectPhoto" src="${tip.querySelector('img').getAttribute('src')}" alt="">`);
 const control=grid.querySelector('.stack:last-child > .txt');
 const detail=document.createElement('button');detail.className='explainEffect';detail.setAttribute('aria-label','Conseil de prise de vue');detail.innerHTML=ic('info');
 detail.onclick=()=>modal(tip.querySelector('h3').textContent,tip.outerHTML+`<button class="soft" id="moreTip">${control.textContent}</button>`);
 detail.addEventListener('click',()=>{$('moreTip').onclick=()=>control.click()});
 choice.append(detail);
 $('depth').querySelector('summary').insertAdjacentHTML('afterbegin',ic('focus'));
 $('depth').addEventListener('toggle',()=>{if($('depth')?.open&&compact.matches)$('depth').scrollIntoView({block:'start',behavior:'smooth'})})
}
function organizePlace(r,pts){
 const el=document.querySelector('.journal'),top=el.parentElement;
 top.classList.add('outing');
 const photo=el.querySelector('.photoSide'),note=photo.querySelector('p'),info=photo.querySelector('small'),place=el.querySelector('.placeSide');
 const stamp=top.querySelector('.eyebrow');if(stamp)stamp.textContent='Exemple · Paris';
 const head=document.createElement('div');head.className='spotTabs';
 head.innerHTML=['Lumière','Carte','Fiche'].map((l,i)=>`<button data-mode="${l}">${ic(['sun','pin','Carnet'][i])}${l}</button>`).join('');
 photo.after(head);
 const card=document.createElement('div');card.className='stack noteSide';
 const cover=photo.querySelector('img').cloneNode();cover.className='wholePhoto';card.append(cover);
 card.append(info,note);
 for(const b of [...place.children])if(b.tagName==='BUTTON')card.append(b);
 if(!r.loc){
 const hint=el.querySelector('.planSide button');hint.insertAdjacentHTML('beforebegin','<small>Ajoute la position de la photo pour voir la lumière au fil des heures.</small>');
 place.prepend(Object.assign(document.createElement('small'),{textContent:'Position inconnue pour cette photo.'}))
 }
 el.append(card);
 const image=photo.querySelector('.big');image.addEventListener('click',()=>setMode('Fiche'));
 function setMode(name){
 el.dataset.mode=name;head.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===name)));
 if(pts.length&&$('journalMap')?.clientWidth)drawMap('journalMap',pts,r);
 if($('aimDetails')?.open&&$('spot')?.clientWidth)$('aimDetails').dispatchEvent(new Event('toggle'))
 }
 head.querySelectorAll('button').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
 setMode(r.loc?'Lumière':'Fiche');
 const current=photo.querySelector('.thumbs .on');if(current)current.parentElement.scrollLeft=current.offsetLeft-current.parentElement.offsetLeft-30
}
let mobileResize;
window.addEventListener('resize',()=>{
 clearTimeout(mobileResize);mobileResize=setTimeout(()=>{
 if(page!=='Carnet')return;
 if($('allSpots'))journal();
 const r=findShot(selected);if(!r)return;
 if($('journalMap')?.clientWidth){
 const pts=r.demo?sampleShots:records.filter(v=>v.kind==='shot'&&v.loc&&(byPlace&&r.loc?sameSpot(v,r):v.date===r.date)).sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time));
 if(pts.length)drawMap('journalMap',pts,r)
 }
 if($('aimDetails')?.open&&$('spot')?.clientWidth)$('aimDetails').dispatchEvent(new Event('toggle'))
 },180)
});

