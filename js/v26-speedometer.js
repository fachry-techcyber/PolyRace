
// ===== v26: speedometer per kelas (mobil sebenarnya lebih cepat dari angka yang tampil) =====
const SPDT=[269,297,280,310,260];
function SPK(v){const k=pl.k||0;return pl.lp?Math.round(v*296/(VCAP[k]*.955)):Math.round(v*SPDT[k]/VCAP[k])}
// ===== v26: ENGINEER lebih faktual =====
function radPA(){const sp=Math.max(25,Math.hypot(pl.vx,pl.vy)),pk=pfOf(pl.k),loss=20+pk.tt+pk.ft;let n=0;for(const c of ai){if(c.gone||c.pm||c.ret)continue;const dp=(c.p-pl.pp)*ds;if(dp<0&&-dp/sp<loss)n++}return{loss,pos:Math.min(radTot(),rank+n)}}
const RADX={g:null};
function radAnswer(k){let m;const T=TR[pl.tire],wp=wearK(pl.tire,WX.wt)/T.l,tl=(1-pl.tw)/wp,fl=pl.fuel/(FUEL/FLAPS),rem=radRem(),cur=Math.max(0,Math.min(tl,fl-.5)),fresh=Math.min(T.l/wearK(pl.tire,WX.wt),FLAPS-.5);
 if(k==='pos'){m='P'+rank+' dari '+radTot()+', lap '+Math.min(LAPS,Math.max(0,pl.lap)+1)+(LAPS<999?' dari '+LAPS:'')+'. Lap terbaikmu '+(best?fmt(best):'belum ada')+'.'}
 else if(k==='gap'){const g=radGaps(),now=performance.now()/1000,pv=RADX.g;let ta='',tb='';if(pv&&now-pv.t>8&&now-pv.t<150){const dt=Math.round(now-pv.t);if(g.a!=null&&pv.a!=null){const d=pv.a-g.a;ta=Math.abs(d)>.05?' ('+(d>0?'menutup ':'menjauh ')+Math.abs(d).toFixed(1)+' dtk dalam '+dt+' dtk)':' (stabil)'}if(g.b!=null&&pv.b!=null){const d=g.b-pv.b;tb=Math.abs(d)>.05?' ('+(d>0?'kamu menjauh ':'dia menutup ')+Math.abs(d).toFixed(1)+' dtk)':' (stabil)'}}RADX.g={a:g.a,b:g.b,t:now};
  m='P'+rank+' dari '+radTot()+'. '+(g.a!=null?'Depan '+g.a.toFixed(1)+' dtk'+ta:'Kamu memimpin')+'. '+(g.b!=null?'Belakang '+g.b.toFixed(1)+' dtk'+tb+'.':'Tidak ada mobil di belakang.')}
 else if(k==='pit'){const p=radPit(),a=radPA();m=p.t+' Kalau pit sekarang: rugi ±'+Math.round(a.loss)+' dtk, keluar sekitar P'+a.pos+'.'+(a.pos>rank&&p.u===0?' Belum menguntungkan.':'')}
 else if(k==='tyre'){m='Ban '+T.n+' sisa '+Math.round((1-pl.tw)*100)+'%, aus ±'+(wp*100).toFixed(1)+'% per lap, cukup ±'+tl.toFixed(1)+' lap lagi. Bensin '+pl.fuel.toFixed(1)+' L = ±'+fl.toFixed(1)+' lap ('+(FUEL/FLAPS).toFixed(2)+' L/lap).'+(wxWrong(pl.tire)?' Ban tidak cocok dengan cuaca!':'')}
 else if(k==='wx'){let w='';try{w=wxLbl().replace(/^[^A-Za-z]+/,'').toLowerCase()}catch(_){}const wc=wxCat(wxL());m='Cuaca: '+(w||'cerah')+', grip trek '+Math.round(surf(0,wxL())[0]*100)+'%.'+(wxWrong(pl.tire)?' Ban kamu tidak cocok, pasang '+(wc?TR[wc].n:'slick')+' di pit.':' Ban '+T.n+' masih cocok.')}
 else if(k==='flag')m=FLG.red?'Red flag, balapan dihentikan.':FLG.y?'Yellow flag aktif di sektor depan. Maks 120 km/j di area itu, jangan menyalip.':'Jalur bersih, tidak ada bendera.';
 else if(k==='plan'){const a=radPA();if(rem<=1)m='Tinggal '+rem.toFixed(1)+' lap. Habiskan, jangan pit.';else if(cur>=rem)m='Sisa '+rem.toFixed(1)+' lap, ban dan bensin cukup ('+cur.toFixed(1)+' lap). Tanpa pit sampai finish, fokus jaga ban.';
  else{const n=Math.ceil((rem-cur)/Math.max(3,fresh)),lp=Math.min(LAPS<999?LAPS:999,Math.floor(pl.pp/N)+1+Math.max(1,Math.floor(cur-.6)));m='Sisa '+rem.toFixed(1)+' lap, setelan sekarang cukup '+cur.toFixed(1)+' lap. Butuh '+n+' pit stop, yang pertama sekitar lap '+lp+' (rugi ±'+Math.round(a.loss)+' dtk, keluar ±P'+a.pos+').'}}
 else m=radAdvice();
 radio(m,'i',null,0,1)}
// ===== v26: opsi tampilan (ukuran UI) + kontrol (tilt, gamepad) =====
const V26={ui:1,tilt:0,inv:0};try{Object.assign(V26,JSON.parse(localStorage.getItem('v26')||'{}'))}catch(_){}
function v26save(){try{localStorage.setItem('v26',JSON.stringify(V26))}catch(_){}}
const UIIDS=['top','mm','spd','kL','kR','kB','kG','gS','bS','kU','kV','kC','kP','kH','kF','kQ','wh'];
function uiApply(){for(const id of UIIDS){const e=document.getElementById(id);if(!e)continue;if(V26.ui===1){e.style.transform=e.dataset.t0||'';continue}if(e.dataset.t0===undefined)e.dataset.t0=e.style.transform||'';const r=e.getBoundingClientRect();e.style.transformOrigin=((r.left+r.width/2>innerWidth/2)?'right ':'left ')+((r.top+r.height/2>innerHeight/2)?'bottom':'top');e.style.transform=(e.dataset.t0+' scale('+V26.ui+')').trim()}}
{const mk=(h)=>{const d=document.createElement('div');d.style.cssText='width:100%';d.innerHTML=h;return d};
 const dp=document.getElementById('dpS'),back=dp&&dp.querySelector('button[data-go]');
 if(dp){const row=mk('<label>UKURAN UI: <b id="uiV">'+Math.round(V26.ui*100)+'%</b></label><input type="range" id="uiR" min="20" max="100" step="5" value="'+Math.round(V26.ui*100)+'" style="width:100%">');dp.insertBefore(row,back);
  row.querySelector('#uiR').oninput=e=>{V26.ui=e.target.value/100;row.querySelector('#uiV').textContent=e.target.value+'%';v26save();uiApply()}}
 const ct=document.getElementById('ctS');
 if(ct){const row=mk('<div style="display:flex;align-items:center;justify-content:space-between;width:100%"><label>TILT (miringkan HP untuk belok)</label><span class="sw" id="tiltSw"><i></i></span></div><div style="display:flex;align-items:center;justify-content:space-between;width:100%"><label>BALIK ARAH TILT</label><span class="sw" id="invSw"><i></i></span></div><p class="sub">Gamepad / setir USB-Bluetooth: otomatis aktif saat tombol ditekan. Stick kiri = belok, RT = gas, LT = rem, RB/LB = gigi, Y = reset.</p>');
  const bk=ct.querySelector('button[data-go]');bk?ct.insertBefore(row,bk):ct.appendChild(row);
  const sw=(id,key,fn)=>{const e=row.querySelector(id);e.classList.toggle('on',!!V26[key]);e.onclick=()=>{V26[key]=V26[key]?0:1;e.classList.toggle('on',!!V26[key]);v26save();if(fn)fn()}};
  sw('#tiltSw','tilt',()=>{if(V26.tilt&&window.DeviceMotionEvent&&DeviceMotionEvent.requestPermission)DeviceMotionEvent.requestPermission().catch(()=>{})});sw('#invSw','inv')}}
let TL2=0,TLs=null,TLt=0;addEventListener('devicemotion',e=>{const g=e.accelerationIncludingGravity;if(!g||!V26.tilt)return;const a=((screen.orientation&&screen.orientation.angle)||window.orientation||0)*Math.PI/180,sx=g.x*Math.cos(a)+g.y*Math.sin(a),sy=-g.x*Math.sin(a)+g.y*Math.cos(a),ang=Math.atan2(sx,sy)*(V26.inv?-1:1);
 /* tilt halus: low-pass berbasis waktu (buang getar sensor) + zona mati ±3° + kurva lembut (dekat tengah halus, tikungan tajam tetap bisa penuh) */
 const t=performance.now(),dt=Math.min(.1,Math.max(.004,(t-TLt)/1000||.016));TLt=t;TLs=TLs===null?ang:TLs+(ang-TLs)*(1-Math.exp(-dt/.07));
 const dz=.05,mx=.62,o=Math.min(1,Math.max(0,Math.abs(TLs)-dz)/(mx-dz));TL2=Math.sign(TLs)*Math.pow(o,1.55)});
// gamepad + tilt -> ip (input game). Hanya menimpa saat perangkat itu aktif, keyboard/layar sentuh tetap jalan.
let PADON=0,PF=0,PBT={};
const dzr=(v,d)=>{const a=Math.abs(v);return a<d?0:Math.sign(v)*(a-d)/(1-d)};   // zona mati dengan penskalaan ulang (tanpa lompatan)
const pEdge=(gp,i)=>{const p=!!(gp.buttons[i]&&gp.buttons[i].pressed),w=PBT[i];PBT[i]=p;return p&&!w};
setInterval(()=>{try{const gp=(navigator.getGamepads?[...navigator.getGamepads()]:[]).find(g=>g&&g.connected),tl=V26.tilt&&Math.abs(TL2)>.02;let ax=0,act=0,src=0;
 if(gp){const wheel=!!(V26.pm&&V26.pm.st);let x=padRead(gp,'st');
  x=wheel?dzr(x,.012):Math.sign(x)*Math.pow(Math.abs(dzr(x,.1)),1.4);   // setir fisik: linear; stick analog: zona mati 10% + kurva halus
  if(!x&&!wheel){const dl=gp.buttons[14]&&gp.buttons[14].pressed,dr=gp.buttons[15]&&gp.buttons[15].pressed;if(dl||dr)x=(dr?1:0)-(dl?1:0);else if(gp.mapping==='standard'){const rx=dzr(gp.axes[2]||0,.15);if(rx)x=rx*.8}}
  const rt=padRead(gp,'gas'),lt=padRead(gp,'brk'),eB=pEdge(gp,1),eX=pEdge(gp,2),eS=pEdge(gp,9),fa=!!(gp.buttons[0]&&gp.buttons[0].pressed);
  if(eS&&typeof setPause==='function')setPause(!(paused||MPP));   // Start = pause
  if(eB&&typeof setCam==='function')setCam(((+opt.cam||0)+1)%4);   // B = ganti kamera
  if(eX&&typeof setLM==='function')setLM((PLM+1)%3);   // X = lampu AUTO/ON/OFF
  if(fa&&!pit.on){ip.F=1;PF=1}else if(PF){ip.F=0;PF=0}   // A = flash lampu
  if(x||rt>.03||lt>.03||gp.buttons.some(b=>b.pressed)){act=1;ax=x;ip.gsT=1;ip.GA=rt;ip.bsT=1;ip.BA=lt;ip.U=gp.buttons[5]&&gp.buttons[5].pressed?1:0;ip.D=gp.buttons[4]&&gp.buttons[4].pressed?1:0;ip.V=gp.buttons[3]&&gp.buttons[3].pressed?1:0}}
 if(!act&&tl){act=1;ax=TL2;src=1}
 if(act){ip.pad=1;ip.A=ax;ip.tl=src;PADON=1}else if(PADON){PADON=0;ip.pad=0;ip.tl=0;ip.A=0;ip.gsT=0;ip.bsT=0;ip.GA=ip.BA=0}}catch(_){}},16);
addEventListener('resize',uiApply);setInterval(uiApply,1500);
{const st=document.createElement('style');st.textContent='body.rp #mr{display:none!important}';document.head.appendChild(st)}
