
// ===== RADAR JARAK MOBIL (dekat mobil): kuning = dekat, merah = hampir bersentuh / ada di samping. Tombol R untuk sembunyikan =====
const PRX={c:null,x:null,on:true};
function prox(){if(!PRX.c){const c=document.createElement('canvas');c.width=150;c.height=190;c.style.cssText='position:fixed;left:50%;top:max(74px,11vh);transform:translateX(-50%);width:96px;height:122px;pointer-events:none;z-index:3;opacity:.95';document.body.appendChild(c);PRX.c=c;PRX.x=c.getContext('2d');addEventListener('keydown',e=>{if(e.key==='g'||e.key==='G')PRX.on=!PRX.on})}
  const c=PRX.c,x=PRX.x,show=PRX.on&&st==='race'&&!PHO.on&&!RPL.on&&!pl.spec&&!pl.auto;c.style.display=show?'block':'none';if(!show)return;
  const W=150,H=190,cx=W/2,cy=H*.62,K=.8,fx=Math.sin(pl.a),fz=-Math.cos(pl.a),rx=Math.cos(pl.a),rz=Math.sin(pl.a),pu=.55+.45*Math.sin(performance.now()/90);
  x.clearRect(0,0,W,H);x.fillStyle='rgba(8,12,18,.38)';x.beginPath();x.roundRect?x.roundRect(2,2,W-4,H-4,14):x.rect(2,2,W-4,H-4);x.fill();
  x.strokeStyle='rgba(255,255,255,.14)';x.setLineDash([5,7]);x.beginPath();x.moveTo(cx,6);x.lineTo(cx,H-6);x.stroke();x.setLineDash([]);
  const wedge=(sd,col)=>{const g=x.createLinearGradient(cx,0,cx+sd*58,0);g.addColorStop(0,col.replace('A','.85'));g.addColorStop(1,col.replace('A','0'));x.fillStyle=g;x.beginPath();x.moveTo(cx+sd*8,cy-34);x.lineTo(cx+sd*60,cy-18);x.lineTo(cx+sd*60,cy+18);x.lineTo(cx+sd*8,cy+34);x.closePath();x.fill()};
  const L=[];for(const a of ai){if(a.gone||a.ret||!(a.x<1e6))continue;const dx=a.x-pl.x,dy=a.y-pl.y,lo=dx*fx+dy*fz,la=dx*rx+dy*rz;if(Math.abs(la)>95||lo>150||lo<-90)continue;L.push([a,lo,la])}
  let sl=0,sr=0;for(const[a,lo,la]of L)if(Math.abs(lo)<36&&Math.abs(la)>5&&Math.abs(la)<46){const lv=Math.abs(lo)<27&&Math.abs(la)<24?2:1;if(la<0)sl=Math.max(sl,lv);else sr=Math.max(sr,lv)}
  if(sl)wedge(-1,sl>1?'rgba(255,40,40,A)':'rgba(255,200,30,A)');if(sr)wedge(1,sr>1?'rgba(255,40,40,A)':'rgba(255,200,30,A)');
  for(const[a,lo,la]of L){const d=Math.abs(lo)<38&&Math.abs(la)<24?2:Math.abs(lo)<64&&Math.abs(la)<34?1:0;x.save();x.translate(cx+la*K,cy-lo*K);x.rotate((a.a||0)-pl.a);
    x.fillStyle=d===2?`rgba(255,50,50,${pu})`:d===1?'rgba(255,205,40,.95)':'rgba(235,240,245,.8)';x.fillRect(-4.6,-13,9.2,26);x.restore()}
  x.save();x.translate(cx,cy);x.fillStyle='#19e3a0';x.fillRect(-4.6,-13,9.2,26);x.fillStyle='#0b1a14';x.fillRect(-2,-8,4,6);x.restore()}
// ===== REPLAY: DRONE BEBAS (seperti drone di menu foto). Tombol ▲▼◀▶ ⬆⬇ atau W A S D Q E, geser layar untuk menoleh, Shift = cepat =====
const FD2={on:0,p:new THREE.Vector3(),y:0,pt:-.5,k:{},t:0,sp:140,ui:null};
function fdCam(c,h){const now=performance.now(),dt=Math.min(.1,(now-FD2.t)/1000||0);FD2.t=now;
  if(!FD2.on){FD2.on=1;FD2.p.set(c.x+60,h+60,c.y+60);FD2.y=Math.atan2(60,60);FD2.pt=-.5;fdUi(1)}
  const k=FD2.k,s=FD2.sp*(k.b?3:1),cy=Math.cos(FD2.y),sy=Math.sin(FD2.y),cp=Math.cos(FD2.pt),sp=Math.sin(FD2.pt),f=(k.w?1:0)-(k.s?1:0),r=(k.d?1:0)-(k.a?1:0),u=(k.e?1:0)-(k.q?1:0);
  FD2.p.x+=(-sy*cp*f+cy*r)*s*dt;FD2.p.y+=(sp*f+u)*s*dt;FD2.p.z+=(-cy*cp*f-sy*r)*s*dt;if(FD2.p.y<2)FD2.p.y=2;
  cam.fov=62;cam.near=1;cam.position.copy(FD2.p);cam.rotation.set(FD2.pt,FD2.y,0,'YXZ')}
function fdUi(on){if(!on){if(FD2.ui){FD2.ui.remove();FD2.ui=null}FD2.k={};return}
  const d=document.createElement('div');d.style.cssText='position:fixed;left:10px;bottom:calc(86px + env(safe-area-inset-bottom,0px));z-index:6;display:grid;grid-template-columns:repeat(4,46px);gap:6px;touch-action:none';
  [['⬆','e'],['▲','w'],['⬇','q'],['»','b'],['◀','a'],['▼','s'],['▶','d']].forEach(([t,k])=>{const b=document.createElement('button');b.textContent=t;b.style.cssText='height:46px;border-radius:12px;border:0;font:700 18px system-ui;background:rgba(24,27,32,.82);color:#fff;touch-action:none';
    const dn=e=>{e.preventDefault();FD2.k[k]=k==='b'?!FD2.k.b:1;if(k==='b')b.style.background=FD2.k.b?'#19e3d3':'rgba(24,27,32,.82)'},up=()=>{if(k!=='b')FD2.k[k]=0};b.onpointerdown=dn;b.onpointerup=b.onpointerleave=b.onpointercancel=up;d.appendChild(b)});
  document.body.appendChild(d);FD2.ui=d}
{let dr=null;const cv2=document.getElementById('c');
  cv2.addEventListener('pointerdown',e=>{if(FD2.on)dr=[e.clientX,e.clientY]});addEventListener('pointerup',()=>{dr=null});
  addEventListener('pointermove',e=>{if(!FD2.on||!dr)return;FD2.y-=(e.clientX-dr[0])*.005;FD2.pt=Math.max(-1.5,Math.min(1.5,FD2.pt-(e.clientY-dr[1])*.005));dr=[e.clientX,e.clientY]});
  const kk={w:'w',s:'s',a:'a',d:'d',q:'q',e:'e',ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'};
  addEventListener('keydown',e=>{if(!FD2.on)return;const k=kk[e.key]||kk[(e.key||'').toLowerCase()];if(k)FD2.k[k]=1;if(e.key==='Shift')FD2.k.b=1});
  addEventListener('keyup',e=>{if(!FD2.on)return;const k=kk[e.key]||kk[(e.key||'').toLowerCase()];if(k)FD2.k[k]=0;if(e.key==='Shift')FD2.k.b=0})}
setInterval(()=>{if(FD2.on&&!(RPL.on&&RPL.cam==='FREE')){FD2.on=0;fdUi(0)}},200);
