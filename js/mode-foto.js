
(()=>{const ui=$('phUI'),pad=$('phPad'),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lbl=()=>{$('phN').textContent=PHO.idx?'AI '+PHO.idx:'KAMU'};
function openPh(){if(MP.on||!paused)return;PHO.on=1;PHO.idx=0;PHO.drone=0;PHO.hide=0;PHO.jx=PHO.jy=PHO.kx=PHO.kz=PHO.ud=0;PHO.vel.set(0,0,0);phReset();PHO.t0=performance.now();ui.classList.remove('phHide');$('phM').classList.remove('on');$('phM').textContent='DRONE';$('phCar').hidden=false;$('phDr').hidden=true;lbl();$('pz').style.display='none';document.body.classList.add('ph');ui.hidden=false}
function closePh(){PHO.on=0;PHO.jx=PHO.jy=PHO.kx=PHO.kz=PHO.ud=0;document.body.classList.remove('ph');ui.hidden=true;$('pz').style.display='flex';showP('p0')}
$('pPH').onclick=openPh;$('phX').onclick=closePh;
$('phH').onclick=()=>{PHO.hide=!PHO.hide;ui.classList.toggle('phHide',!!PHO.hide)};
$('phS').onclick=()=>{PHO.snap=1};
$('phC').onclick=e=>{PHO.cine=!PHO.cine;e.currentTarget.classList.toggle('on',!!PHO.cine)};
$('phO').oninput=e=>{ui.style.setProperty('--pho',(+e.target.value/100).toFixed(2))};
$('phV').oninput=e=>{PHO.ds=+e.target.value};
function step(n){const l=phCars();let k=l.indexOf(PHO.idx);if(k<0)k=0;PHO.idx=l[(k+n+l.length*4)%l.length];phReset();lbl()}
$('phL').onclick=()=>step(-1);$('phR').onclick=()=>step(1);
$('phM').onclick=e=>{PHO.drone=!PHO.drone;const b=e.currentTarget;b.classList.toggle('on',!!PHO.drone);b.textContent=PHO.drone?'MOBIL':'DRONE';$('phCar').hidden=!!PHO.drone;$('phDr').hidden=!PHO.drone;
 if(PHO.drone){const d=new THREE.Vector3();cam.getWorldDirection(d);PHO.dp.copy(cam.position);PHO.dy=PHO.sdy=Math.atan2(d.x,-d.z);PHO.dpt=PHO.sdpt=Math.asin(clamp(d.y,-1,1));PHO.fov=PHO.sfov=cam.fov;PHO.vel.set(0,0,0)}else{phReset()}};
// geser = putar kamera, dua jari/roda = zoom
const ptr=new Map();let pinch=0;const pd=()=>{const a=[...ptr.values()];return Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)||1};
const zoom=r=>{if(PHO.drone)PHO.fov=clamp(PHO.fov/r,15,100);else PHO.od=clamp(PHO.od/r,10,260)};
pad.onpointerdown=e=>{try{pad.setPointerCapture(e.pointerId)}catch(_){}ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});if(ptr.size===2)pinch=pd()};
pad.onpointermove=e=>{const p=ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
 if(ptr.size>=2){const d=pd();zoom(d/pinch);pinch=d;return}
 if(PHO.drone){PHO.dy+=dx*.005;PHO.dpt=clamp(PHO.dpt-dy*.005,-1.5,1.5)}else{PHO.oy+=dx*.006;PHO.op=clamp(PHO.op+dy*.004,-.15,1.4)}};
pad.onpointerup=pad.onpointercancel=e=>{ptr.delete(e.pointerId);pinch=0};
pad.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?1.1:1/1.1)};
// joystick drone
const J=$('phJ'),K=$('phK');let jp=null;const jmove=e=>{const r=J.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=(e.clientX-cx)/50,dy=(e.clientY-cy)/50;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}PHO.jx=dx;PHO.jy=-dy;K.style.left=35+dx*35+'px';K.style.top=35+dy*35+'px'};
J.onpointerdown=e=>{jp=e.pointerId;try{J.setPointerCapture(e.pointerId)}catch(_){}jmove(e)};J.onpointermove=e=>{if(e.pointerId===jp)jmove(e)};
J.onpointerup=J.onpointercancel=e=>{if(e.pointerId!==jp)return;jp=null;PHO.jx=PHO.jy=0;K.style.left=K.style.top='35px'};
const hold=(id,v)=>{const b=$(id);b.onpointerdown=e=>{e.preventDefault();PHO.ud=v;try{b.setPointerCapture(e.pointerId)}catch(_){}};b.onpointerup=b.onpointercancel=()=>{PHO.ud=0}};hold('phU',1);hold('phD',-1);
// keyboard (desktop)
const KM={w:['kz',1],s:['kz',-1],a:['kx',-1],d:['kx',1],arrowup:['kz',1],arrowdown:['kz',-1],arrowleft:['kx',-1],arrowright:['kx',1]};
addEventListener('keydown',e=>{if(!PHO.on)return;const k=e.key.toLowerCase();if(k==='escape'||k==='p'){e.stopImmediatePropagation();e.preventDefault();closePh();return}
 if(PHO.drone){if(KM[k]){PHO[KM[k][0]]=KM[k][1];e.preventDefault()}else if(k==='e'||k===' ')PHO.ud=1;else if(k==='q')PHO.ud=-1;else if(k==='shift')PHO.boost=1}
 else if(k==='arrowleft'||k==='a')step(-1);else if(k==='arrowright'||k==='d')step(1)},true);
addEventListener('keyup',e=>{if(!PHO.on)return;const k=e.key.toLowerCase();if(KM[k]&&PHO[KM[k][0]]===KM[k][1])PHO[KM[k][0]]=0;if(k==='e'||k==='q'||k===' ')PHO.ud=0;if(k==='shift')PHO.boost=0},true);
})();
