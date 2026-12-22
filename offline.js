let offlineInfo='Préparation du mode hors ligne…';
function reportCache(message){
 offlineInfo=message;
 const info=document.getElementById('offlineInfo');
 if(info)info.textContent=message;
}
if('serviceWorker' in navigator && location.protocol==='https:'){
 navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(reg=>{
  if(reg.installing)reg.installing.addEventListener('statechange',e=>{
   if(e.target.state==='redundant'&&!reg.active)reportCache('Mode hors ligne indisponible. Recharge la page avec une connexion.');
  });
  return navigator.serviceWorker.ready;
 }).then(()=>reportCache('Mode hors ligne prêt. Le film et les fonds de carte nécessitent une connexion.')).catch(()=>reportCache('Mode hors ligne indisponible dans ce navigateur.'));
}else reportCache('Le mode hors ligne demande un navigateur compatible et une adresse HTTPS.');
