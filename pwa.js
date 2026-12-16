/* iPhone / browser install support: registers the offline service worker and
   shows a small "Saving for offline" pill while the scriptures download once. */
(function(){
  if(!('serviceWorker' in navigator)||location.protocol!=='https:'&&location.hostname!=='localhost')return;
  var DONE_KEY='liahona.offlineReady';
  var pill=null,hideT=null;
  function show(text,autoHide){
    if(!pill){
      pill=document.createElement('div');
      pill.setAttribute('role','status');
      pill.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top) + 68px);z-index:9999;'+
        'background:#1B417B;color:#fff;font:600 13px/1.2 Inter,system-ui,sans-serif;padding:8px 14px;border-radius:999px;'+
        'box-shadow:0 4px 14px rgba(0,0,0,.18);pointer-events:none;transition:opacity .4s;white-space:nowrap';
      document.body.appendChild(pill);
    }
    pill.textContent=text;pill.style.opacity='1';
    clearTimeout(hideT);
    if(autoHide)hideT=setTimeout(function(){pill.style.opacity='0'},autoHide);
  }
  navigator.serviceWorker.addEventListener('message',function(e){
    var m=e.data||{};
    if(m.type==='progress'){
      if(m.done>=m.total){
        if(!localStorage.getItem(DONE_KEY)){localStorage.setItem(DONE_KEY,'1');show('Ready to use offline ✓',3500)}
        else if(pill)pill.style.opacity='0';
      }else{
        show('Saving for offline… '+Math.floor(m.done*100/m.total)+'%');
      }
    }else if(m.type==='error'){
      show('Offline download paused. It will continue next time you open the app.',5000);
    }
  });
  window.addEventListener('load',function(){
    navigator.serviceWorker.register('sw.js').then(function(){return navigator.serviceWorker.ready}).then(function(reg){
      if(reg.active)reg.active.postMessage({type:'fill'});
    }).catch(function(){});
    if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(function(){});
  });
})();
