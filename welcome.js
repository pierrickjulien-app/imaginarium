"use strict";
const filmIntro=(()=>{
 const node=document.getElementById('welcome'),app=document.getElementById('app'),splash=document.getElementById('splash');
 const q=new URLSearchParams(location.search);
 let promptEvent=null,installed=false,state='',last=null;
 const standalone=()=>installed||navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
 const card=`<div class="wing"><img src="papillon.webp" width="800" height="544" alt=""></div><h1>Imaginarium</h1>`;
 const play=`<svg viewBox="0 0 24 24" fill="currentColor" width="21" height="21" aria-hidden="true"><path d="M5 3.8Q5 2 7 3L21 11Q23 12 21 13L7 21Q5 22 5 20Z"/></svg>`;
 function show(view,content){
  if(node.hidden)last=document.activeElement;
  const film=node.querySelector('video');if(film)film.pause();
  state=view;node.dataset.view=view;node.hidden=false;splash.hidden=true;app.inert=true;
  document.body.classList.add('watching');node.innerHTML=content;node.scrollTop=0;
  node.querySelector('[data-focus]')?.focus({preventScroll:true})
 }
 function welcome(){
  show('intro',`<div class="invitation">${card}
   <p>Ton carnet photo</p>
   <div class="prologueButtons">
   <button class="goldPlay" data-play>${play}Voir le film <em>1 min 04</em></button>
   <button class="filmLink" data-next>Passer le film</button>
   </div></div>`)
 }
 function screen(){
  if(navigator.onLine===false){install();return}
  show('film',`<div class="cinema">
   <canvas width="36" height="64" aria-hidden="true"></canvas>
   <video playsinline webkit-playsinline preload="auto" poster="affiche.webp"
     tabindex="0" role="button" aria-label="Film Imaginarium, toucher pour activer le son et le plein écran"></video>
   <button class="filmStart" type="button" hidden aria-label="Lancer le film avec le son">
    <span class="filmMark"><img src="papillon.webp" width="800" height="544" alt=""><span>Imaginarium</span></span>
    <span class="filmTap">${play}Lancer le film avec le son</span>
   </button>
  </div>`);
  const v=node.querySelector('video'),stage=v.parentElement;
  const current=()=>v===node.querySelector('video')&&!v.error;
  const full=()=>document.fullscreenElement===stage||document.webkitFullscreenElement===stage;
  function leaveFull(){
   if(!full())return;
   const exit=document.exitFullscreen||document.webkitExitFullscreen;
   if(exit)Promise.resolve(exit.call(document)).catch(()=>{});
  }
  v.onended=()=>{if(current()){leaveFull();install()}};
  v.onerror=()=>{leaveFull();if(v===node.querySelector('video'))show('error',`<div class="invitation">${card}<p>Le film n’a pas pu se charger.</p><div class="prologueButtons"><button class="goldPlay" data-play>Réessayer</button><button class="filmLink" data-next>Continuer sans le film</button></div></div>`)};
  // Extend only the edges in the background. Keep every frame uncropped.
  const canvas=stage.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false});
  let lastFrame=-1;
  function paint(){
   if(!ctx||!current()||v.readyState<2||Math.abs(v.currentTime-lastFrame)<.10)return;
   lastFrame=v.currentTime;
   ctx.drawImage(v,0,0,canvas.width,canvas.height);
  }
  v.addEventListener('timeupdate',paint);
  v.addEventListener('playing',paint);
  const start=stage.querySelector('.filmStart');
  let interacted=false,started=false;
  function waitForSound(){
   if(!current()||started)return;
   v.pause();
   if(v.currentTime>0)v.currentTime=0;
   v.tabIndex=-1;
   v.setAttribute('aria-hidden','true');
   start.hidden=false;
  }
  function showMovie(){
   if(!current())return;
   if(!started&&v.muted){waitForSound();return}
   started=true;
   const focused=document.activeElement===start;
   start.hidden=true;v.tabIndex=0;v.removeAttribute('aria-hidden');
   if(focused)v.focus({preventScroll:true});
   v.setAttribute('aria-label','Film Imaginarium, plein écran ou pause');
  }
  function playFailed(){
   if(!current())return;
   if(!started)waitForSound();
   else if(v.paused){leaveFull();welcome()}
  }
  start.onclick=activate;
  function activate(){
   if(!current())return;
   const pause=started&&interacted&&!v.paused&&!v.muted;
   interacted=true;
   v.muted=false;
   if(pause){v.pause();return}
   if(!started&&v.currentTime>0)v.currentTime=0;
   if(v.paused)v.play().catch(playFailed);
   if(!full()){
    const request=stage.requestFullscreen||stage.webkitRequestFullscreen;
    if(request){
     try{Promise.resolve(request.call(stage,{navigationUI:'hide'})).catch(()=>{})}catch{}
    }
   }
  }
  v.onclick=activate;
  v.onkeydown=e=>{
   if(e.key===' '||e.key==='Enter'){e.preventDefault();activate()}
   if(e.key==='End'){e.preventDefault();leaveFull();install()}
  };
  v.onpause=()=>v.setAttribute('aria-label','Reprendre le film');
  v.onplaying=showMovie;
  v.src='histoire.mp4?v=5';
  // If audio is blocked, keep the first word for the first tap.
  v.muted=false;
  v.play().catch(()=>{
   if(!interacted&&current()&&v.paused)waitForSound();
  });
 }
 function install(){
  const ready=standalone();
  show('install',`<div class="invitation">${card}<p>À toi de créer.</p><div class="prologueButtons">
   ${ready?'':'<button class="goldPlay" data-install>Installer Imaginarium</button>'}
   <div id="howInstall" role="status" hidden></div>
   <button class="${ready?'goldPlay':'filmLink'}" data-open>${ready?'Ouvrir Imaginarium':'Continuer dans le navigateur'}</button>
   ${navigator.onLine===false?'<small>Le film est disponible en ligne.</small>':'<button class="filmLink minor" data-play>Revoir le film</button>'}
   </div></div>`)
 }
 function explain(){
  const box=node.querySelector('#howInstall');if(!box)return;
  const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  box.hidden=false;
  box.innerHTML=ios?'Dans Safari, touche <b>Partager</b>, puis <b>Sur l’écran d’accueil</b>. Active « Ouvrir comme app web » si proposé, puis touche <b>Ajouter</b>.':/Android/i.test(navigator.userAgent)?'Ouvre cette page dans <b>Chrome</b>. Dans le menu <b>⋮</b>, choisis <b>Ajouter à l’écran d’accueil</b>, puis <b>Installer</b> ou <b>Créer un raccourci</b>.':'Dans Chrome ou Edge, cherche <b>Installer</b> dans la barre d’adresse ou le menu du navigateur. Sur Mac, dans Safari, choisis <b>Fichier → Ajouter au Dock</b>.';
  box.scrollIntoView({block:'nearest'})
 }
 async function request(){
  const event=promptEvent;if(!event){explain();return}
  promptEvent=null;
  try{
   await event.prompt();const choice=await event.userChoice;
   if(choice.outcome==='accepted'){installed=true;if(state==='install')install()}
   else if(state==='install')explain()
  }catch{if(state==='install')explain()}
 }
 function enter(){
  node.querySelector('video')?.pause();node.replaceChildren();node.hidden=true;state='';
  document.body.classList.remove('watching');app.inert=false;
  if(last&&last.isConnected)last.focus({preventScroll:true});
  q.delete('film');q.set('accueil','1');
  try{history.replaceState(null,'',location.pathname+'?'+q+location.hash)}catch{}
 }
 node.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-play'))screen();
  if(b.hasAttribute('data-next'))install();
  if(b.hasAttribute('data-install'))request();
  if(b.hasAttribute('data-open'))enter()
 });
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;const box=node.querySelector('#howInstall');if(box&&!box.hidden)box.textContent='Installation disponible. Touche « Installer Imaginarium ».'});
 window.addEventListener('appinstalled',()=>{installed=true;promptEvent=null;if(state==='install')install()});
 // The printed QR points to the root. The installed app starts at ?accueil=1.
 if(navigator.onLine!==false&&(q.has('film')||(!standalone()&&!q.has('accueil'))))screen();
 return {welcome,install}
})();
