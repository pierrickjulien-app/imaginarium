"use strict";
const firstIdeas=[
 ['Intimité','Quelles lumières laisser autour du visage pour évoquer un souvenir ?'],
 ['Mystère','Quel détail du visage mérite de sortir du noir ?'],
 ['Silence','Jusqu’où peut-on éclaircir un portrait avant qu’il ne disparaisse ?'],
 ['Intimité','Laisse la lumière choisir la moitié de son histoire.'],
 ['Couleur','Garde un peu du soleil dans les cheveux.'],
 ['Graphisme','Peut-on reconnaître quelqu’un à sa seule posture ?'],
 ['Mystère','À quoi ressemble une forêt quand on mesure cinq millimètres ?'],
 ['Illusion','Loge tout un jardin dans une goutte.'],
 ['Silence','Quelle trace de la nuit reste-t-il au matin ?'],
 ['Couleur','Change le décor sans déranger le sujet.'],
 ['Illusion','À quel moment une fleur devient-elle une tache de peinture ?'],
 ['Graphisme','Cherche un motif si près que son origine se perd.'],
 ['Intimité','Quel paysage habite cette personne ?'],
 ['Illusion','Fais entrer le hors-champ dans l’image.'],
 ['Graphisme','Habille le sujet avec de la lumière.'],
 ['Mystère','La pluie efface-t-elle la ville ou la révèle-t-elle ?'],
 ['Illusion','Fais hésiter le regard entre deux réalités.'],
 ['Couleur','Donne deux humeurs au même personnage.'],
 ['Mouvement','Laisse le décor courir à la place du sujet.'],
 ['Temps','Qu’est-ce qui tient encore en place au bout d’une seconde ?'],
 ['Mouvement','Fais basculer le décor vers un seul point.'],
 ['Temps','Dessine en une seule respiration.'],
 ['Mouvement','Transforme une ligne du paysage en coup de pinceau.'],
 ['Temps','Quel instant serait impossible à voir à l’œil nu ?']
];
let collectionOrder=[],inspiCat='',inspiMood='',inspiOnly=false,lastInspi=-1;
const collectionStars=new Set();
try{for(const n of JSON.parse(localStorage.getItem(key+'-favoris')||'[]'))if(Number.isInteger(n))collectionStars.add(n)}catch{}
async function loadCollection(){
 const rows=ideesPhoto;
 const all=rows.map((row,id)=>{
 const [name,mm,n,speed,d,how,tip,equipment,category,mood,prompt]=row.split('|'),q=speed.split(' ')[0].split('/');
 return {id,name,mm:+mm,n:+n,d:+d,speed,how,tip,t:+q[0]/(q[1]||1),gear:equipment||gear[id],cat:category||['Portrait','Macro','Création','Mouvement'][Math.floor(id/6)],mood:mood||firstIdeas[id][0],prompt:prompt||firstIdeas[id][1]}
 });
 collectionOrder=[...new Set([32,52,36,24,54,27,39,53,28,40,30,8,47,31,34,6,49,26,12,51,43,59,3,41,38,57,20,45,11,48,29,17,50,42,55,7,33,58,14,56,35,46,16,44,37,25,...all.map(e=>e.id)])].filter(i=>all[i]);
 return all
}
function inspiKeys(k){return [...new Set(effects.map(e=>e[k]))].sort((a,b)=>a.localeCompare(b,'fr'))}
function effectOptions(n){return inspiKeys('cat').map(c=>`<optgroup label="${esc(c)}">${opts(effects.filter(e=>e.cat===c).map(e=>e.id),n,x=>effects[x].name)}</optgroup>`).join('')}
function inspiList(){return collectionOrder.filter(i=>(!inspiCat||effects[i].cat===inspiCat)&&(!inspiMood||effects[i].mood===inspiMood)&&(!inspiOnly||collectionStars.has(i)))}
function gallery(){
 normalHead();scrollTo(0,0);
 $('view').innerHTML=`<section class="inspi">
 <div class="inspiTop"><button onclick="go('Atelier')">‹ Atelier</button><button onclick="seriesIdeas()">${ic('Carnet')} Séries de 3</button></div>
 <div class="inspiTitle"><h2>Inspirations</h2><button aria-label="Mes favoris" id="showStarred" onclick="inspiOnly=!inspiOnly;drawInspi()">${ic('save')} Favoris</button></div>
 <div class="inspiFilter"><select aria-label="Sujet" id="inspiCat" onchange="inspiCat=this.value;drawInspi()"><option value="">Tous les sujets</option>${opts(inspiKeys('cat'),inspiCat)}</select>
 <select aria-label="Intention artistique" id="inspiMood" onchange="inspiMood=this.value;drawInspi()"><option value="">Toute intention</option>${opts(inspiKeys('mood'),inspiMood)}</select></div>
 <div class="inspiTop"><span id="inspiCount" aria-live="polite"></span><button id="inspiMix" onclick="randomInspi()">${ic('sun')}Surprends-moi</button></div>
 <div id="inspiWall"></div><small>Visuels d’inspiration générés par IA.</small></section>`;
 drawInspi()
}
function drawInspi(){
 const list=inspiList();
 $('showStarred').setAttribute('aria-pressed',String(inspiOnly));
 $('inspiCount').innerHTML=list.length+' idée'+(list.length===1?'':'s')+((inspiOnly||inspiMood||inspiCat)?' <button onclick="clearInspi()">Tout voir</button>':'');
 $('inspiMix').disabled=!list.length;
 $('inspiWall').innerHTML=list.length?list.map((i,j)=>{
 let e=effects[i];return `<article class="inspiItem"><button class="inspiOpen" onclick="detail(${i})"><img src="${media(i)}" alt="" loading="${j<6?'eager':'lazy'}"><span>${esc(e.mood)}</span><strong>${esc(e.name)}</strong></button>${starInspi(i)}</article>`
 }).join(''):`<p>${inspiOnly?'Touche le marque-page sur une image pour la retrouver ici.':'Aucune idée pour cette combinaison.'}<button class="soft" onclick="clearInspi()">Voir toutes les idées</button></p>`
}
function clearInspi(){inspiCat=inspiMood='';inspiOnly=false;gallery()}
function starInspi(i){return `<button class="inspiStar" data-star="${i}" aria-label="Favori · ${esc(effects[i].name)}" aria-pressed="${collectionStars.has(i)}" onclick="toggleInspi(${i})">${ic('save')}</button>`}
function toggleInspi(i){
 if(collectionStars.has(i))collectionStars.delete(i);else collectionStars.add(i);
 try{localStorage.setItem(key+'-favoris',JSON.stringify([...collectionStars]))}catch{toast('Favoris disponibles pour cette session seulement.')}
 document.querySelectorAll('[data-star="'+i+'"]').forEach(b=>b.setAttribute('aria-pressed',String(collectionStars.has(i))));
 if(inspiOnly&&$('inspiWall'))drawInspi()
}
function randomInspi(){let ids=inspiList();if(ids.length>1)ids=ids.filter(i=>i!==lastInspi);if(ids.length)detail(ids[Math.floor(Math.random()*ids.length)])}
function detail(i,series=false){
 const e=effects[i];lastInspi=i;
 modal(e.name,`${series?'<button class="inspiBack" onclick="seriesIdeas()">‹ Retour aux séries</button>':''}<div class="inspiPhoto"><img src="${media(i)}" alt="Illustration générée par IA · ${esc(e.name)}">${starInspi(i)}<span>${esc(e.cat)} · ${esc(e.mood)}</span></div>
 <p class="inspiPrompt">${esc(e.prompt)}</p><p>${esc(e.how)}</p>
 <small>${esc(e.gear)}<br>Pour commencer · ${i===20?'Zoom':e.mm+' mm'} · ${fnum(e.n)} · ${esc(e.speed)}</small>
 <div class="inspiActions"><button class="btn" onclick="tryIt(${i})">${ic('Live')}En Live</button><button class="soft" onclick="startFrom(${i})">${ic('Atelier')}Créer avec</button></div>
 <details><summary>Une variante à tester</summary>${esc(e.tip)}</details>`)
}
const inspiSeries=[
 ['Après le départ','Un siège, une empreinte, une étoffe. Imagine la personne qui relie ces trois images.',[24,25,26]],
 ['Portrait sans visage','Raconte la même personne par un objet, ses mains et un geste flou.',[32,31,27]],
 ['Paris en trois lignes','Suis une ligne droite, une courbe et une diagonale dans la rue. Essaie le noir et blanc.',[36,40,46]],
 ['À hauteur de fourmi','Un chemin, un refuge et un ciel de dentelle. Compose une promenade à l’échelle d’un insecte.',[53,52,56]],
 ['Changer d’échelle','Compose trois paysages imaginaires avec du tissu, de la mousse de savon et une aile.',[28,54,51]],
 ['De gare en gare','Un départ, une attente et une lumière allumée. Raconte un trajet en commençant par la fin.',[42,43,38]]
];
function seriesIdeas(){
 modal('Séries de 3',inspiSeries.map(([name,brief,ids])=>`<section class="inspiSeries"><h3>${esc(name)}</h3><div>${ids.map(i=>`<button onclick="detail(${i},true)"><img src="${media(i)}" alt="${esc(effects[i].name)}"></button>`).join('')}</div><p>${esc(brief)}</p></section>`).join(''))
}
