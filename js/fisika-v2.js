/* ===== FISIKA v2: suspensi 4 roda (gaya iRacing) + gravitasi/aero (gaya Gran Turismo) + guling saat tabrakan keras · berlaku utk pemain & AI ===== */
(()=>{
try{
const _pose=pose,clampv=(v,a,b)=>Math.max(a,Math.min(b,v));
const HC4=[[12,-7],[12,7],[-12,-7],[-12,7]];   // [maju, kanan] tiap roda: DK, DKa, BK, BKa
pose=function(m,x,y,a,i,k,c){
  if(k===2)return _pose.apply(this,arguments);
  try{
  const u=m.userData,dt=Math.min(.033,Math.max(.004,FD||.016)),fx=Math.sin(a),fy=-Math.cos(a),rx=Math.cos(a),ry=Math.sin(a),tn=performance.now(),
    jump=u.lx==null?0:Math.hypot(x-u.lx,y-u.ly),hs=jump/dt,dm=c&&c.dm;u.lx=x;u.ly=y;if(c){u.lm=c.lm||0;u.fo=c.fOn?1:0}
  const th=[0,0,0,0];for(let q=0;q<4;q++)th[q]=hq(x+fx*HC4[q][0]+rx*HC4[q][1],y+fy*HC4[q][0]+ry*HC4[q][1],i);
  {const of=(x-X[i])*NX[i]+(y-Y[i])*NY[i],ro=Math.abs(of)>TW/2?Math.min(1,hs/60)*.5:0;if(ro){const w=(Math.sin(tn*.071+x*.9)+Math.sin(tn*.113+y*.7))*.22*ro;th[0]+=w;th[1]-=w*.6;th[2]-=w*.4;th[3]+=w*.8}}   // rumput/kerikil: ban memantul
  th[0]+=u.lf||0;th[1]+=u.lf||0;th[2]+=u.lr||0;th[3]+=u.lr||0;
  if(!u.ths||jump>25||u.sv2!==1)u.ths=th.slice();else for(let q=0;q<4;q++){u.ths[q]+=(th[q]-u.ths[q])*Math.min(1,dt*20);th[q]=u.ths[q]}   // saring lonjakan tinggi tanah (tepi jalan/kerb) agar mobil tidak terlontar
  const g0=(th[0]+th[1]+th[2]+th[3])/4;
  if(u.zy==null||jump>25||!isFinite(u.zy)||u.sv2!==1){u.sv2=1;u.zy=g0+.75;u.zv=0;u.p=0;u.pv=0;u.r=0;u.rv=0;u.pth=th.slice();u.tum=null;u.zo=0;u.wc=[1,1,1,1];u.at=0;u.sal=u.sat=0;u.svx=null}
  const tv=[0,0,0,0];for(let q=0;q<4;q++){tv[q]=clampv((th[q]-u.pth[q])/dt,-45,45);u.pth[q]=th[q]}
  // percepatan memanjang/menyamping (dari gerak) -> perpindahan beban
  {const px=u.sx,py=u.sy,pt=u.st;u.sx=x;u.sy=y;u.st=tn;
    if(px!=null&&tn-pt<120&&jump<25){const dd=Math.max(.004,(tn-pt)/1000),vx=(x-px)/dd,vy=(y-py)/dd;
      if(u.svx!=null){const aw=(vx-u.svx)/dd,ay=(vy-u.svy)/dd,al=aw*fx+ay*fy,at=aw*rx+ay*ry,f=Math.min(1,dd*7);u.sal=(u.sal||0)+(al-(u.sal||0))*f;u.sat=(u.sat||0)+(at-(u.sat||0))*f}
      u.svx=vx;u.svy=vy}else{u.svx=null;u.sal=u.sat=0}}
  const sc=(k===3?.5:k===1?.9:1)*((c===pl||!c)?PSU.rl:(c.rlv||1)),dfx=(c&&c.dm&&c.dm.fb)?0:Math.min(300,40+DF[k]*hs*hs*4);
  let imp=0;
  if(u.tum){   // ===== terlempar / guling =====
    const T=u.tum;T.t+=dt;T.vy-=GV*dt;u.zy+=T.vy*dt;
    const gnd=g0+.4+Math.abs(Math.sin(u.r))*1.4+Math.abs(Math.sin(u.p))*1.6;
    if(u.zy<gnd){u.zy=gnd;if(T.vy<-6){imp=Math.max(imp,-T.vy*1.6);T.vy=-T.vy*.3;T.wr*=.72;T.wp*=.76}else T.vy=0;T.gr=true}else T.gr=false;
    const dp=T.gr?Math.exp(-1.7*dt):Math.exp(-.12*dt);T.wr*=dp;T.wp*=dp;u.r+=T.wr*dt;u.p+=T.wp*dt;u.rv=T.wr;u.pv=T.wp;u.zv=T.vy;
    if(T.t>.8&&T.gr&&Math.abs(T.wr)<.7&&Math.abs(T.wp)<.7&&Math.abs(T.vy)<1.2){T.end=(T.end||0)+dt;
      const tr=Math.round(u.r/6.2832)*6.2832,tp=Math.round(u.p/6.2832)*6.2832;u.r+=(tr-u.r)*Math.min(1,dt*5);u.p+=(tp-u.p)*Math.min(1,dt*5);
      if(T.end>.7&&Math.abs(u.r-tr)<.06&&Math.abs(u.p-tp)<.06){u.r-=tr;u.p-=tp;u.zv=u.pv=u.rv=0;u.zy=g0+.75;u.tum=null}}
    if(u.tum&&T.t>7){const tr=Math.round(u.r/6.2832)*6.2832,tp=Math.round(u.p/6.2832)*6.2832;u.r-=tr;u.p-=tp;u.zv=u.pv=u.rv=0;u.zy=g0+.75;u.tum=null}
    u.zo=u.tum?Math.min(12,Math.max(1,u.zy-gnd+1)):0;
  }else{
    // ===== suspensi 4 roda: pegas+peredam+bump stop, gravitasi, downforce =====
    const GE=GV*2.2,K=GE/1.4,Cd=6.4,DR=1.8,TRV=1.3,KB=500,Ip=113,Ir=28,H0=.75-Math.min(.35,dfx*.004),n=3,h=dt/n,KP=4*K*144,KR=4*K*49,
      Mp0=-0+clampv((u.sal||0)*1.4e-4*sc,-.05,.05)*KP,Mr0=-clampv((u.sat||0)*1.5e-4*sc,-.07,.07)*KR;   // sama seperti besar miring asli game (tidak berlebihan)
    let avgci=0;
    for(let s=0;s<n;s++){
      let F=0,Mp=Mp0,Mr=Mr0,cont=0;avgci=0;
      for(let w=0;w<4;w++){const zf=HC4[w][0],xf=HC4[w][1],b=u.zy+u.p*zf+u.r*xf,bd=u.zv+u.pv*zf+u.rv*xf,ci=th[w]+H0-b;avgci+=ci;
        if(ci>-DR){let f=K*ci+Cd*(tv[w]-bd);if(ci>TRV)f+=KB*(ci-TRV)*(ci-TRV);if(f<0)f=0;if(f>420)f=420;F+=f;Mp+=f*zf;Mr+=f*xf;cont++;
          if(!u.wc[w]){imp=Math.max(imp,tv[w]-bd);u.wc[w]=1}}
        else u.wc[w]=0}
      avgci/=4;
      u.zv+=(F-GE-(cont?0:dfx*.5)-(cont<=1?1.8*GV:0))*h;u.zv=clampv(u.zv,-80,60);u.pv+=Mp/Ip*h;u.rv+=Mr/Ir*h;
      const ad=cont?2.2:.35;u.pv-=u.pv*ad*h;u.rv-=u.rv*ad*h;
      u.zy+=u.zv*h;u.p+=u.pv*h;u.r+=u.rv*h;
      // batas keras: bodi tidak boleh tenggelam ke tanah
      let pen=0;for(let w=0;w<4;w++){const b=u.zy+u.p*HC4[w][0]+u.r*HC4[w][1],ci=th[w]+H0-b;if(ci>1.9)pen=Math.max(pen,ci-1.9)}
      if(pen>0){u.zy+=pen;const tvm=(tv[0]+tv[1]+tv[2]+tv[3])/4;if(u.zv<tvm)u.zv=tvm}
    }
    u.p=clampv(u.p,-.2,.2);u.r=clampv(u.r,-.26,.26);
    u.zo=Math.max(0,-avgci-DR);   // >0 hanya bila hampir semua roda lepas dari tanah
  }
  u.at=u.zo>.7?(u.at||0)+dt:0;
  const air=u.zo>.7;
  m.rotation.order='YXZ';m.rotation.x=u.p;m.rotation.z=u.r+(dm?(dm.pull||0)*.03:0);
  u.lsh=(u.lsh||0)*Math.exp(-5*dt);m.position.y=u.zy+((u.shk||0)+u.lsh)*Math.sin(tn*.06)-(dm?dm.h*.7:0);
  if(imp>55&&c&&st==='race'&&!MP.on&&!RPL.on&&!c.gone&&!(c===pl&&pl.auto)){const sv=Math.min(1.4,(imp-55)/65);
    try{if(!u.bk){const lz=u.p<0?-13:13;if(sbDent(m,0,lz,0,lz<0?1:-1,sv*.8)){const d2=c.dm||(c.dm=dmNew());d2.h=Math.min(1,d2.h+sv*.1)}}}catch(e){}
    if(c===pl)sh=Math.max(sh,Math.min(.5,imp*.007));u.lsh=Math.min(1.5,(u.lsh||0)+sv*.6)}
  }catch(e){console.error('pose2',e);return _pose.apply(this,arguments)}
};
/* ===== terlempar / guling saat tabrakan keras (mobil lawan atau pagar) ===== */
function tumble(c,v,nx,ny){
  try{if(!c||c.k===2||c.gone||c.pm||MP.on||RPL.on||st!=='race'||(c===pl&&pl.auto))return;const m=meshOf(c);if(!m)return;const u=m.userData;if(u.tum||!u.wc)return;
    if(Math.hypot(c.vx||0,c.vy||0)<45)return;const pr=Math.min(1,(v-52)/36);if(pr<=0||Math.random()>pr)return;
    const rx=Math.cos(c.a),ry=Math.sin(c.a),fx=Math.sin(c.a),fy=-Math.cos(c.a),lat=nx*rx+ny*ry,lon=nx*fx+ny*fy,sg=Math.abs(lat)>.25?(lat>0?-1:1):(Math.random()<.5?-1:1);
    u.tum={t:0,vy:6+v*.32,wr:sg*(2.4+v*.06+Math.random()*2.2),wp:(Math.abs(lon)>.55?-Math.sign(lon)*(1.5+v*.04):(Math.random()-.5)*2.4),gr:false}
  }catch(e){console.error('tumble',e)}}
const _hit=hit;hit=function(A,B,px,py,nx,ny,v,soft){_hit.apply(this,arguments);if(v>58&&!soft){tumble(A,v,nx,ny);tumble(B,v,-nx,-ny)}};
const _wh=wallHit;wallHit=function(c,v,nx,ny){_wh.apply(this,arguments);if(v>52)tumble(c,v,nx,ny)};
}catch(e){console.error('phys v2',e)}
})();
