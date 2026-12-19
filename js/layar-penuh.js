
/* paksa layar penuh + landscape: dipicu sentuhan/klik pertama (syarat browser) dan dipasang ulang bila keluar */
(function(){var d=document,e=d.documentElement,isFS=function(){return d.fullscreenElement||d.webkitFullscreenElement},
 lock=function(){try{if(screen.orientation&&screen.orientation.lock)screen.orientation.lock('landscape').catch(function(){})}catch(_){}},
 goFS=function(){try{if(!isFS()){var f=e.requestFullscreen||e.webkitRequestFullscreen||e.msRequestFullscreen;if(f){var p=f.call(e,{navigationUI:'hide'});if(p&&p.then)p.then(lock,function(){});else lock()}}else lock()}catch(_){}};
 ['pointerdown','touchend','click','keydown'].forEach(function(t){addEventListener(t,goFS,{passive:true,capture:true})});
 d.addEventListener('fullscreenchange',lock);d.addEventListener('webkitfullscreenchange',lock);d.addEventListener('visibilitychange',function(){if(!d.hidden)lock()});
 var o=d.createElement('div');o.id='rot';o.innerHTML='<div><div style="font-size:56px">📱↻</div><b>Putar HP ke landscape</b><br><small style="opacity:.7">Game ini hanya bisa dimainkan mendatar</small></div>';
 o.style.cssText='position:fixed;left:0;top:0;right:0;bottom:0;z-index:99999;display:none;align-items:center;justify-content:center;text-align:center;background:#0b0f16;color:#fff;font:700 18px system-ui,sans-serif;padding:24px;touch-action:none';
 d.body.appendChild(o);function chk(){o.style.display=innerHeight>innerWidth*1.05?'flex':'none'}
 addEventListener('resize',chk);addEventListener('orientationchange',function(){setTimeout(chk,150)});chk();lock();
})();
