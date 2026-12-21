/* ===== PolyRace v2.00 beta: kelas GT3 · model 3D penuh diimpor sekali (IndexedDB) ===== */
(()=>{
const CX=window.CARX={ready:0,S:7.2,ai:{},car:{},loading:{},mc:{},ns:new Set(),list:[]};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),tick=()=>new Promise(r=>setTimeout(r,0));
/* ---------- gaya ---------- */
const st=document.createElement('style');
st.textContent='[data-cls]:not([data-cls="gt3"]),[data-mode="moto"],[data-mc]:not([data-mc="gt3"]),[data-cc]:not([data-cc="gt3"]){display:none!important}'+
'#vTag{position:fixed;left:10px;bottom:calc(env(safe-area-inset-bottom,0px) + 8px);z-index:3;font:800 11px system-ui,sans-serif;letter-spacing:1px;padding:3px 8px;border-radius:8px;background:var(--panel);color:var(--fg);opacity:.85;pointer-events:none;display:none}body.inmenu #vTag{display:block}'+
'#ldC{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:12px;background:#0b0e12;color:#f2f2f2;font:700 14px system-ui,sans-serif;text-align:center;padding:20px;transition:opacity .4s;overflow:auto}#ldC b{font-size:26px;letter-spacing:2px}#ldC b i{color:#19e3d3;font-style:normal}#ldC small{opacity:.75;font-weight:500;max-width:340px;line-height:1.45}#ldB{width:min(280px,70vw);height:8px;border-radius:6px;background:#2a2f36;overflow:hidden}#ldB u{display:block;height:100%;width:0;background:linear-gradient(90deg,#12a84b,#19e3d3);transition:width .15s}#ldC button,#ldC label.bt{border:0;border-radius:12px;padding:12px 22px;font:800 14px system-ui,sans-serif;background:#19e3d3;color:#001;cursor:pointer;display:inline-block}#ldC .ls{max-width:340px;font-weight:500;font-size:12px;text-align:left;line-height:1.6;opacity:.9}#ldC .ls div.ok{color:#5fe08a}#ldC .ls div.no{opacity:.55}';
document.head.appendChild(st);
const ov=document.createElement('div');ov.id='ldC';document.body.appendChild(ov);
const setP=(p,t)=>{const u=ov.querySelector('u');if(u)u.style.width=Math.round(clamp(p,0,1)*100)+'%';const e=ov.querySelector('#ldT');if(e&&t)e.textContent=t+' '+Math.round(clamp(p,0,1)*100)+'%'};
const hide=()=>{ov.style.opacity=0;setTimeout(()=>{ov.style.display='none'},450)};
const show=(t,sub)=>{ov.style.display='flex';ov.style.opacity=1;ov.innerHTML='<b>POLY<i>RACE</i> <small style="font-size:11px;letter-spacing:1px">v2.00 β</small></b><div id="ldT">'+t+'</div><div id="ldB"><u></u></div><small>'+(sub||'Model 3D penuh (tanpa kompresi poligon)')+'</small>'};
/* ---------- IndexedDB ---------- */
const DB={async all(){const r=await fetch('models/cars.json');if(!r.ok)throw new Error('models/cars.json tidak ada ('+r.status+')');return await r.json()},
 async get(k,part){const r=await fetch('models/'+k+'.'+part+'.bin');if(!r.ok)throw new Error('models/'+k+'.'+part+'.bin tidak ada ('+r.status+')');return await r.arrayBuffer()}};
/* ---------- pak ---------- */
async function inflate(ab){if(typeof DecompressionStream==='undefined')throw new Error('browser tidak mendukung DecompressionStream');return new Uint8Array(await new Response(new Blob([ab]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())}
async function readPak(ab,id,pr0,pr1,label){
  setP(pr0,label);const u8=await inflate(ab);
  const ml=new DataView(u8.buffer).getUint32(0,true),man=JSON.parse(new TextDecoder().decode(u8.subarray(4,4+ml))),pk={u8,base:4+ml,man,tex:[],id};
  man.parts.forEach(p=>{p._pk=pk});const tb=pk.base+man.tb;
  /* tekstur = file gambar terpisah (textures/...), diunduh paralel; paket lama tanpa 'f' tetap dibaca dari blob */
  const pre=man.tex.map((t,i)=>t.f?new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>{(window.PRMISS=window.PRMISS||[]).push(t.f);console.warn('tekstur hilang',t.f);const e=new Image();e.onload=()=>res(e);e.src='data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw=='};im.src=t.f}):null);
  for(let i=0;i<man.tex.length;i++){const t=man.tex[i];let img;
    if(t.f){img=await pre[i]}else{const url=URL.createObjectURL(new Blob([u8.slice(tb+t.o,tb+t.o+t.n)],{type:t.mime}));img=new Image();
      await new Promise((res,rej)=>{img.onload=res;img.onerror=()=>rej(new Error('tekstur '+i));img.src=url});URL.revokeObjectURL(url)}
    const tx=new THREE.Texture(img);tx.flipY=false;tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());tx.needsUpdate=true;pk.tex.push(tx);
    setP(pr0+(pr1-pr0)*(i+1)/man.tex.length,label);if(i%2===1)await tick()}
  return pk}
function geoOf(p){if(p._g)return p._g;const pk=p._pk,b=pk.u8.buffer,o=pk.base+p.o,v=p.v,t=p.t,g=new THREE.BufferGeometry();
  const q=new Uint16Array(b,o,v*3),pos=new Float32Array(v*3),sx=(p.pmx[0]-p.pmn[0])/65535,sy=(p.pmx[1]-p.pmn[1])/65535,sz=(p.pmx[2]-p.pmn[2])/65535;
  for(let k=0;k<v;k++){pos[k*3]=p.pmn[0]+q[k*3]*sx;pos[k*3+1]=p.pmn[1]+q[k*3+1]*sy;pos[k*3+2]=p.pmn[2]+q[k*3+2]*sz}
  const nq=new Int16Array(b,o+6*v,v*2),nn=new Float32Array(v*3);
  for(let k=0;k<v;k++){let x=nq[k*2]/32767,y=nq[k*2+1]/32767,z=1-Math.abs(x)-Math.abs(y);if(z<0){const ox=x;x=(1-Math.abs(y))*(ox>=0?1:-1);y=(1-Math.abs(ox))*(y>=0?1:-1)}const l=Math.hypot(x,y,z)||1;nn[k*3]=x/l;nn[k*3+1]=y/l;nn[k*3+2]=z/l}
  const uq=new Uint16Array(b,o+10*v,v*2),uv=new Float32Array(v*2),ux=(p.umx[0]-p.umn[0])/65535,uy=(p.umx[1]-p.umn[1])/65535;
  for(let k=0;k<v;k++){uv[k*2]=p.umn[0]+uq[k*2]*ux;uv[k*2+1]=p.umn[1]+uq[k*2+1]*uy}
  const pa=new THREE.BufferAttribute(pos,3),na=new THREE.BufferAttribute(nn,3),ua=new THREE.BufferAttribute(uv,2),ia=new THREE.BufferAttribute(p.i4?new Uint32Array(b.slice(o+p.ib,o+p.ib+12*t)):new Uint16Array(b.slice(o+p.ib,o+p.ib+6*t)),1);
  g.setAttribute('position',pa);g.setAttribute('normal',na);g.setAttribute('uv',ua);g.setIndex(ia);const at=[pa,na,ua,ia];
  if(p.vc){const ca=new THREE.BufferAttribute(new Uint8Array(b.slice(o+p.co,o+p.co+v*3)),3,true);g.setAttribute('color',ca);at.push(ca)}
  g.computeBoundingSphere();at.forEach(a=>{try{a.onUpload(function(){this.array=null})}catch(e){}});return p._g=g}
/* ---------- LIVERY PolyRace (digambar di dalam game; bukan dari model 3D) ---------- */
const LVS={tex:{},list:[]};
const hex6=n=>'#'+('000000'+(n>>>0).toString(16)).slice(-6);
function numTex(num,team){const key='n'+num+'|'+team.a;if(LVS.tex[key])return LVS.tex[key];
  const cv=document.createElement('canvas');cv.width=cv.height=128;const g=cv.getContext('2d');
  g.fillStyle='#ffffff';g.beginPath();g.arc(64,64,60,0,6.2832);g.fill();g.lineWidth=7;g.strokeStyle=hex6(team.c);g.beginPath();g.arc(64,64,56,0,6.2832);g.stroke();
  const s=String(num==null?'':num);g.fillStyle='#111111';g.font='bold '+(s.length>2?54:s.length>1?72:88)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(s,64,70);
  const t=new THREE.CanvasTexture(cv);t.anisotropy=4;return LVS.tex[key]=t}
function txtTex(team){const key='t'+team.n;if(LVS.tex[key])return LVS.tex[key];
  const cv=document.createElement('canvas');cv.width=256;cv.height=32;const g=cv.getContext('2d');
  g.fillStyle='#ffffff';g.font='italic bold 24px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(String(team.n||'').toUpperCase(),128,18);
  const t=new THREE.CanvasTexture(cv);t.anisotropy=4;return LVS.tex[key]=t}
function lvBox(cid){const pk=CX.ai[cid];if(pk.bb)return pk.bb;const mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];
  pk.man.parts.forEach(p=>{if(p.g==='bm'){for(let k=0;k<3;k++){mn[k]=Math.min(mn[k],p.pmn[k]);mx[k]=Math.max(mx[k],p.pmx[k])}}});return pk.bb=[mn,mx]}
const LV_DECL='uniform vec3 uA;uniform vec3 uB;uniform vec3 uC;uniform vec3 uBmin;uniform vec3 uBmax;uniform float uPat;uniform float uVc;uniform sampler2D uNum;uniform sampler2D uTxt;varying vec3 vLvP;varying vec3 vLvN;\n'+
'float lvH(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}\n'+
'vec3 lvCol(vec3 q,vec3 n){float sd=abs(n.x);float tp=n.y;float cx=abs(q.x-.5);vec3 col=uA;\n'+
' if(uPat<.5){if(tp>.2){if(cx<.05)col=uB;else if(cx>.062&&cx<.082)col=uC;}if(sd>.4&&q.y<.2)col=uB;}\n'+
' else if(uPat<1.5){float d=q.y-(.22+.5*q.z);if(sd>.35){if(abs(d)<.07)col=uB;else if(abs(d-.11)<.018)col=uC;}float hd=abs((q.x-.5)-(q.z-.2)*.6);if(tp>.3&&q.z<.45&&hd<.06)col=uB;}\n'+
' else if(uPat<2.5){if(q.y<.40&&sd>.3)col=uB;if(sd>.3&&abs(q.y-.40)<.015)col=uC;if(tp>.6&&q.y>.85)col=uC;}\n'+
' else if(uPat<3.5){col=mix(uA,uB,smoothstep(.2,.9,q.z));if(sd>.35&&abs(q.y-.36)<.012)col=uC;if(abs(q.z-.82)<.012)col=uC;}\n'+
' else if(uPat<4.5){float f=fract(q.z*3.2+cx*2.6);if(f>.5&&tp>.25)col=uB;if(sd>.35&&abs(q.y-.33)<.016)col=uC;if(sd>.35&&q.y<.18)col=uB;}\n'+
' else if(uPat<5.5){if(q.x>.5)col=uB;if(abs(q.x-.5)<.012)col=uC;if(sd>.35&&q.y<.16)col=vec3(.1);}\n'+
' else if(uPat<6.5){vec2 g=floor(vec2(q.z*16.,q.x*10.+q.y*6.));float h=lvH(g);if(h>.62)col=uB;if(h>.86)col=uC;}\n'+
' else if(uPat<7.5){float w=q.y-(.36+.06*sin(q.z*13.));if(sd>.3){if(abs(w)<.07)col=uB;else if(abs(w-.11)<.014)col=uC;}if(tp>.3&&abs((q.x-.5)-.1*sin(q.z*9.))<.06)col=uB;}\n'+
' else if(uPat<8.5){float ck=mod(floor(q.z*22.)+floor(q.y*22.),2.);if(sd>.3&&q.y<.2){if(ck<.5)col=uB;else col=uC;}if(tp>.3&&abs(q.x-.5)<.05)col=uB;if(sd>.3&&abs(q.y-.21)<.012)col=uC;}\n'+
' else{float fd=1.-smoothstep(.0,.5,q.y);col=mix(uA,uB,fd*.9);if(tp>.3){if(cx<.025)col=uC;else if(cx>.045&&cx<.062)col=uC;else if(cx>.082&&cx<.092)col=uC;}}\n'+
' return col;}\n';
const LV_MAIN='{vec3 q=(vLvP-uBmin)/max(uBmax-uBmin,vec3(.001));vec3 n=normalize(vLvN);float mk=1.0;\n'+
'#ifdef USE_COLOR\nif(uVc>.5)mk=smoothstep(.8,.92,min(vColor.r,min(vColor.g,vColor.b)));\n#endif\n'+
'if(mk>.01){vec3 col=lvCol(q,n);vec3 ext=uBmax-uBmin;float yc=uBmin.y+ext.y*.46;float zc=uBmin.z+ext.z*.50;\n'+
' if(abs(n.x)>.65&&abs(vLvP.z-zc)<.28&&abs(vLvP.y-yc)<.28){vec2 uv=vec2((vLvP.z-zc)/.56+.5,(vLvP.y-yc)/.56+.5);if(vLvP.x>0.)uv.x=1.-uv.x;vec4 t=texture2D(uNum,uv);col=mix(col,t.rgb,t.a);}\n'+
' if(n.y>.8&&vLvP.y>uBmin.y+ext.y*.78&&abs(vLvP.z-zc)<.26&&abs(vLvP.x)<.26){vec2 uv=vec2(vLvP.x/.52+.5,1.-((vLvP.z-zc)/.52+.5));vec4 t=texture2D(uNum,uv);col=mix(col,t.rgb,t.a);}\n'+
' float zh=uBmin.z+ext.z*.2;if(n.y>.6&&vLvP.y<uBmin.y+ext.y*.75&&abs(vLvP.z-zh)<.26&&abs(vLvP.x)<.26){vec2 uv=vec2(vLvP.x/.52+.5,1.-((vLvP.z-zh)/.52+.5));vec4 t=texture2D(uNum,uv);col=mix(col,t.rgb,t.a);}\n'+
' float ys=uBmin.y+ext.y*.27;float zs=uBmin.z+ext.z*.27;if(abs(n.x)>.65&&abs(vLvP.z-zs)<.55&&abs(vLvP.y-ys)<.07){vec2 uv=vec2((vLvP.z-zs)/1.1+.5,(vLvP.y-ys)/.14+.5);if(vLvP.x>0.)uv.x=1.-uv.x;vec4 t=texture2D(uTxt,uv);col=mix(col,uC,t.a);}\n'+
' diffuseColor.rgb=mix(diffuseColor.rgb,col,mk);}}\n';
function lvMat(u,d,vc){const key=vc?'lvv':'lvm';if(u[key])return u[key];
  const t=u.team||{c:0xf2f2f2,a:0x222222,t:0xffffff,st:0,n:''},bb=lvBox(u.cid);
  const o=vc?{vertexColors:true,shininess:55,specular:new THREE.Color(.25,.25,.25),side:THREE.DoubleSide}:{color:new THREE.Color(.95,.95,.95),shininess:clamp((1-(d?d.r:.3))*95+6,6,100),specular:new THREE.Color().setScalar(.26),side:THREE.DoubleSide};
  const m=new THREE.MeshPhongMaterial(o);
  const U={uA:{value:new THREE.Color(t.c)},uB:{value:new THREE.Color(t.a)},uC:{value:new THREE.Color(t.t)},uPat:{value:t.st|0},uNum:{value:numTex(u.num,t)},uTxt:{value:txtTex(t)},uBmin:{value:new THREE.Vector3(bb[0][0],bb[0][1],bb[0][2])},uBmax:{value:new THREE.Vector3(bb[1][0],bb[1][1],bb[1][2])},uVc:{value:vc?1:0}};
  if(!CX.lvBad){m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vLvP;varying vec3 vLvN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLvP=position;vLvN=normal;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+LV_DECL).replace('#include <color_fragment>','#include <color_fragment>\n'+LV_MAIN)};
    m.customProgramCacheKey=()=>'prlv'}
  LVS.list.push(m);return u[key]=m}
{const _ce=console.error;console.error=function(){const all=Array.prototype.join.call(arguments,' ');
  if(!CX.lvBad&&/WebGLProgram|shader/i.test(all)&&/vLvP|lvCol|uPat|uBmin/.test(all)){CX.lvBad=1;LVS.list.forEach(m=>{m.onBeforeCompile=function(){};m.customProgramCacheKey=()=>'prlv-off';m.needsUpdate=true})}   // cadangan: bila shader livery gagal, kembali ke cat putih
  return _ce.apply(console,arguments)}}
function mkM(p,u,full){const pk=p._pk,d=pk.man.mats[p.m],ck=pk.id+':'+p.m;if(d.tail&&u&&u.tl)return u.tl;if(d.pt&&u&&u.team)return lvMat(u,d,false);
  if(!full&&CX.mc[ck])return CX.mc[ck];let o;
  if(d.gl)o={color:0x0c1417,transparent:true,opacity:.42,shininess:140,specular:0xcccccc,depthWrite:false};
  else{o={color:new THREE.Color(d.c[0],d.c[1],d.c[2]),shininess:clamp((1-d.r)*95+6,6,100),specular:new THREE.Color().setScalar(.07+.24*(1-d.r)*(.4+d.mt))};
    if(d.map!==undefined)o.map=pk.tex[d.map];if(d.em)o.emissive=new THREE.Color(d.em[0],d.em[1],d.em[2]);
    if(d.am==='MASK'){o.alphaTest=d.ac}else if(d.am==='BLEND'){o.transparent=true;o.opacity=d.a;o.depthWrite=false}
    if(/tire|tyre|rubber/i.test(d.nm)){o.shininess=8;o.specular=new THREE.Color(.05,.05,.05)}}
  o.side=THREE.DoubleSide;const m=new THREE.MeshPhongMaterial(o);return full?m:(CX.mc[ck]=m)}
/* ---------- pasang model ke mobil buatan game ---------- */
const hid=m=>{if(m)Object.defineProperty(m,'visible',{get:()=>false,set(){},configurable:true})};
function aiMat(){if(!CX.amt){CX.amt=new THREE.MeshPhongMaterial({vertexColors:true,shininess:55,specular:new THREE.Color(.25,.25,.25),side:THREE.DoubleSide});
  CX.ag=new THREE.MeshPhongMaterial({color:0x0c1417,transparent:true,opacity:.45,shininess:140,specular:0xcccccc,depthWrite:false,side:THREE.DoubleSide})}return CX.amt}
function addP(par,p,u,full,cm){const d=p._pk.man.mats[p.m];if(d.am==='BLEND'&&d.a<.05&&!d.gl)return;const mt=mkM(p,u,full);if(full&&cm&&mt!==u.tl)cm.push(mt);const me=new THREE.Mesh(geoOf(p),mt);me.scale.setScalar(CX.S);if(mt.transparent)me.renderOrder=1;par.add(me)}
function warm(){clearTimeout(CX.wt);CX.wt=setTimeout(()=>{try{renderer.compile(scene,cam)}catch(e){}},80)}
function nearBuild(g){const u=g.userData,pk=CX.car[u.cid],B0=new THREE.Group();
  pk.man.parts.forEach(p=>{if(p.g==='body'&&p.l===0)addP(B0,p,u,false)});B0.position.y=u.glbB.position.y;B0.visible=false;g.add(B0);u.glbN=B0;
  u.glbW.forEach(o=>{const gN=new THREE.Group(),gS=new THREE.Group();pk.man.parts.forEach(p=>{if(p.g===o.best&&p.l===0)addP(p.sp?gN:gS,p,u,false)});gN.visible=gS.visible=false;o.sp.add(gN);o.w.add(gS);o.gN=gN;o.gS=gS});warm()}
function dress(g,full,cid,lv,num){
  const u=g.userData,S=CX.S,pkA=CX.ai[cid],pkC=CX.car[cid],cw=pkA.man.cw,dy=cw.dy||0,B=new THREE.Group(),B2=new THREE.Group(),B3=new THREE.Group(),keep=new Set([B]),cm=[],st=!!cw.static;
  const addA=(par,p,mt)=>{const me=new THREE.Mesh(geoOf(p),mt);me.scale.setScalar(S);if(mt===CX.ag)me.renderOrder=1;par.add(me)};
  let AM=null;u.cid=cid;u.full=full;u.glbW=[];u.team=lv;u.num=num;
  if(full)pkC.man.parts.forEach(p=>{if(p.g==='body'&&p.l===0)addP(B,p,u,true,cm)});
  else{aiMat();AM=lvMat(u,null,true);pkA.man.parts.forEach(p=>{if(p.g==='am')addA(B,p,AM);else if(p.g==='ag')addA(B,p,CX.ag);else if(p.g==='at')addA(B,p,u.tl);else if(p.g==='ax')addA(B,p,mkM(p,u,false));else if(p.g==='bm')addA(B2,p,AM);else if(p.g==='am2')addA(B3,p,AM)})}
  B.position.y=dy*S;g.add(B);u.glbB=B;B2.visible=false;B2.position.y=dy*S;g.add(B2);u.glbB2=B2;keep.add(B2);B3.visible=false;B3.position.y=dy*S;g.add(B3);u.glbB3=B3;keep.add(B3);u.lv=1;
  if(!st){const names=Object.keys(cw.wc),used={};
    /* BAN & PELEK = buatan game (bukan dari model 3D): ukuran diambil dari roda model, desain sama untuk semua mobil + cincin warna kompon ban */
    const wdim=()=>{let R=0,Wd=0;pkA.man.parts.forEach(p=>{if(/^a?w[LR][FR]$/.test(p.g)&&p.pmn&&p.pmx){const r=Math.max(p.pmx[1]-p.pmn[1],p.pmx[2]-p.pmn[2])/2;if(r>R){R=r;Wd=p.pmx[0]-p.pmn[0]}}});return[R||cw.r||.36,Wd||(cw.r||.36)]},wd=wdim(),sr=wd[0]*S/3,sx=Math.max(.8,Math.min(1.15,wd[1]*S/2.8));
    u.wSr=sr;u.wSx=sx;
    u.wh.forEach(([w,sp])=>{keep.add(w);let best=null,bd=1e12;names.forEach(n=>{if(used[n])return;const c=cw.wc[n],dx=c[0]*S-w.position.x,dz=c[2]*S-w.position.z,dd=dx*dx+dz*dz;if(dd<bd){bd=dd;best=n}});used[best]=1;
      const c=cw.wc[best];w.position.set(c[0]*S,(c[1]+dy)*S,c[2]*S);while(sp.children.length)sp.remove(sp.children[0]);
      sp.add(new THREE.Mesh(u.G.W,MD));w.scale.set(sx,sr,sr)})}
  (u.lt||[]).slice(1).forEach(o=>keep.add(o));
  g.children.slice().forEach(c=>{if(keep.has(c)||c.geometry===SDG)return;hid(c)});
  ['bP','bA','bT','dm','bG','dw','int'].forEach(k=>hid(u[k]));hid(u.dw);(u.lt||[]).slice(0,1).forEach(hid);
  u.glb=1;if(full)warm()}
async function ensureCar(cid,quiet){if(CX.car[cid])return CX.car[cid];if(CX.loading[cid])return CX.loading[cid];
  const nm=(CX.list.find(r=>r.key===cid)||{}).name||'mobil';if(!quiet)show('Memuat '+nm);
  return CX.loading[cid]=DB.get(cid,'car').then(ab=>readPak(ab,cid+'c',0,1,'Memuat '+nm)).then(pk=>{CX.car[cid]=pk;delete CX.loading[cid];if(!quiet)hide();return pk}).catch(e=>{console.error('car',cid,e);try{const d=document.createElement('div');d.style.cssText='position:fixed;left:8px;right:8px;bottom:8px;z-index:100000;background:#400;color:#fff;font:12px system-ui;padding:8px;border-radius:8px';d.textContent='Model 3D '+cid+' gagal dimuat: '+String(e&&e.message||e).slice(0,140);document.body.appendChild(d);setTimeout(()=>d.remove(),8000)}catch(_){}delete CX.loading[cid];CX.car[cid]=null;if(!quiet)hide();throw e})}
const KM={};
const _mk=mkCar;mkCar=function(k,col,ac,num,full,lv){
  const cid=KM[k];if(!CX.ready||cid===undefined)return _mk.apply(this,arguments);
  if(full&&!CX.car[cid]){if(CX.car[cid]!==null){ensureCar(cid).then(()=>{try{applyCar()}catch(e){}}).catch(()=>{})}
    /* tidak pernah tampilkan mobil low-poly: pakai model 3D ringan (ai) sampai model penuh siap */
    const g0=_mk.call(this,k,col,ac,num,full,null);try{dress(g0,false,cid,lv||TEAMS[k][0],num)}catch(e){console.error('dress',e)}return g0}
  if(full){try{localStorage.setItem('prcCarKey',cid)}catch(e){}}
  const g=_mk.call(this,k,col,ac,num,full,null);try{dress(g,full,cid,lv||TEAMS[k][0],num)}catch(e){console.error('dress',e)}return g};
const QP={nc:12,nr:240,r1:460,r2:900,pr:1.5};const QL=[{nc:6,nr:120,r1:230,r2:380,pr:1.5},{nc:4,nr:100,r1:180,r2:300,pr:1.25},{nc:2,nr:75,r1:140,r2:230,pr:1},{nc:0,nr:0,r1:100,r2:170,pr:.85}];CX.Q=QL[0];window.PRQ=QL[0].pr;
function vis(u,lv){u.glbB.visible=lv===1;u.glbB2.visible=lv===2;u.glbB3.visible=lv===3;if(u.glbN)u.glbN.visible=lv===0;
  u.glbW.forEach(o=>{o.spA.visible=lv===1||lv===2;if(o.gN){o.gN.visible=o.gS.visible=lv===0}})}
function setLv(m,u,lv){u.lv=lv;if(lv===0&&!u.glbN)nearBuild(m);vis(u,lv);CX.ns[lv===0?'add':'delete'](m)}
const _an=anim;anim=function(m){_an.apply(this,arguments);const u=m.userData;if(!(u&&u.glb&&u.wh))return;
  if(u.full){u.wh.forEach((w,i)=>{w[0].visible=!(u.lw&&u.lw[i])&&!(u.cw&&u.cw[i])});return}
  if(!u.glbB||!pcar)return;
  const ph=(typeof PHO!=='undefined'&&PHO.on),ref=ph?cam.position:pcar.position,dx=m.position.x-ref.x,dz=m.position.z-ref.z,d2=dx*dx+dz*dz,Q=ph?QP:CX.Q,lv0=u.lv===undefined?1:u.lv;
  const nr=Q.nr*(lv0===0?1.15:1),r1=Q.r1*(lv0<=1?1.12:1),r2=Q.r2*(lv0<=2?1.12:1);let want=d2<nr*nr?0:d2<r1*r1?1:d2<r2*r2?2:3;
  if(want===0){if(Q.nc<=0)want=1;else if(!CX.car[u.cid]){if(CX.car[u.cid]===undefined&&!Object.keys(CX.loading).length)ensureCar(u.cid,true).catch(()=>{});want=1}
    else if(lv0!==0){const S=CX.ns;for(const x of S)if(!x.parent)S.delete(x);if(S.size>=Q.nc)want=1}}
  if(want!==lv0)setLv(m,u,want);
  if(u.lv===3){u.wh.forEach(w=>{w[0].visible=false})}
  else u.wh.forEach((w,i)=>{w[0].visible=!(u.lw&&u.lw[i])&&!(u.cw&&u.cw[i])})};
/* kualitas adaptif: turunkan detail/resolusi otomatis kalau FPS jatuh (banyak bot) */
(()=>{let qi=0,ema=16.7,last=performance.now(),slow=0,fast=0;
  const set=n=>{qi=n;CX.Q=QL[n];if(window.PRQ!==QL[n].pr){window.PRQ=QL[n].pr;try{rs()}catch(e){}}};
  const tick=t=>{const d=Math.min(100,t-last);last=t;ema+=(d-ema)*.06;
    if(typeof st!=='undefined'&&st==='race'){if(ema>25){slow++;fast=0}else if(ema<18.8){fast++;slow=0}else{slow=0;fast=0}
      if(slow>50&&qi<3){set(qi+1);slow=0;ema=16.7}else if(fast>900&&qi>0){set(qi-1);fast=0}}
    requestAnimationFrame(tick)};
  requestAnimationFrame(tick)})();
/* ---------- setup kelas GT3 + mulai ---------- */
const TEAMDB={
porsche:[['Weissach Works',0xf5f5f5,0xc8102e,0x111111,9,'Weissach|Tri'],['Stuttgart Speed',0x111827,0xfacc15,0xf5f5f5,0,'Stuttgart|Sport'],['Rhein Motorsport',0x0ea5e9,0xf5f5f5,0xf97316,6,'Rhein|Cup'],['Black Forest Racing',0x14532d,0x111827,0xfacc15,3,'Forest|Edge'],['Alpen GT',0xdc2626,0xf5f5f5,0x111111,2,'Alpen|GT']],
ferrari:[['Scuderia Rosso',0xdc2626,0xfacc15,0xf5f5f5,1,'Rosso|Corsa'],['Maranello Corse',0x111111,0xdc2626,0xfacc15,5,'Maranello|Racing'],['Cavallo Racing',0xfacc15,0x111111,0xdc2626,4,'Cavallo|GT'],['Emilia Motorsport',0xf5f5f5,0x16a34a,0xdc2626,8,'Emilia|Cup'],['Tricolore GT',0x16a34a,0xf5f5f5,0xdc2626,7,'Tricolore|GT']],
mustang:[['Stampede Racing',0x1e3a8a,0xf5f5f5,0xdc2626,0,'Stampede|Muscle'],['Route 66 Motorsport',0xf97316,0x111827,0xf5f5f5,5,'Route|66'],['Bronco Speed',0x713f12,0xfacc15,0xf5f5f5,6,'Bronco|Fuel'],['Lone Star GT',0xf5f5f5,0x1e3a8a,0xdc2626,8,'Lone Star|GT'],['Thunder Mile',0x111111,0x38bdf8,0xf5f5f5,9,'Thunder|Mile']],
aston:[['Britannia Racing',0x14532d,0xf5f5f5,0xfacc15,2,'Britannia|GT'],['Albion Motorsport',0x1e3a8a,0xdc2626,0xf5f5f5,1,'Albion|Cup'],['Thames GT',0x0ea5e9,0x111827,0xf5f5f5,7,'Thames|GT'],['Highland Speed',0x7f1d1d,0xf5f5f5,0xfacc15,4,'Highland|Speed'],['Union Works',0xf5f5f5,0x1e3a8a,0xdc2626,3,'Union|Works']],
corvette:[['Stingray Racing',0xfacc15,0x111111,0xf5f5f5,0,'Stingray|Cup'],['Bayou Motorsport',0x0f766e,0xfacc15,0xf5f5f5,7,'Bayou|Moto'],['Liberty GT',0xf5f5f5,0xdc2626,0x1e3a8a,8,'Liberty|GT'],['Bowtie Speed',0xdc2626,0x111111,0xfacc15,5,'Bowtie|Speed'],['Coastline Racing',0x38bdf8,0xf5f5f5,0x111827,9,'Coast|Racing']],
bmw:[['Bavaria Motorsport',0xf5f5f5,0x0ea5e9,0x1e3a8a,1,'Bavaria|M'],['Ring Masters',0x111111,0xdc2626,0x0ea5e9,8,'Ring|Masters'],['Munchen Works',0x1e3a8a,0xf5f5f5,0xdc2626,0,'Munchen|Works'],['Tri-Color Racing',0x0ea5e9,0x1e3a8a,0xdc2626,9,'Tri|Color'],['Isar Speed',0x16a34a,0x111111,0xf5f5f5,6,'Isar|Speed']],
huracan:[['Toro Corse',0xfacc15,0x111111,0xf5f5f5,4,'Toro|Corse'],['Santagata Racing',0x16a34a,0xf5f5f5,0x111111,3,'Agata|Racing'],['Giallo Motorsport',0xf5f5f5,0xfacc15,0x111111,5,'Giallo|Moto'],['Raging Bull GT',0xdc2626,0x111111,0xf5f5f5,1,'Raging|Bull'],['Arancio Speed',0xf97316,0x111111,0xfacc15,7,'Arancio|Speed']],
audi:[['Four Rings Racing',0xdc2626,0x111111,0xf5f5f5,1,'Rings|Racing'],['Quattro Motorsport',0x111111,0xf5f5f5,0xdc2626,0,'Quattro|Sport'],['Neckar Works',0x94a3b8,0x111827,0xdc2626,9,'Neckar|Works'],['Ingolstadt GT',0xf5f5f5,0x111827,0xdc2626,2,'Ingol|GT'],['Vorsprung Racing',0x0ea5e9,0xf5f5f5,0x111111,6,'Vorsprung|Cup']],
mercedes:[['Silver Arrow Racing',0x94a3b8,0x111111,0x14b8a6,0,'Silver|Arrow'],['Affalterbach Works',0x111111,0x14b8a6,0xf5f5f5,5,'Affal|Works'],['Stern Motorsport',0xf5f5f5,0x94a3b8,0x111111,3,'Stern|Moto'],['Schwaben GT',0x1e3a8a,0x94a3b8,0xf5f5f5,8,'Schwaben|GT'],['Gullwing Speed',0x7c3aed,0xf5f5f5,0x111111,7,'Gullwing|Speed']],
mclaren:[['Papaya Racing',0xf97316,0x0ea5e9,0xf5f5f5,1,'Papaya|Racing'],['Woking Motorsport',0x111111,0xf97316,0xf5f5f5,9,'Woking|Moto'],['Speedmark GT',0xf5f5f5,0xf97316,0x111111,0,'Speed|Mark'],['Kiwi Corse',0x16a34a,0x111111,0xf5f5f5,6,'Kiwi|Corse'],['Orange Arrow Works',0xfacc15,0xf97316,0x111111,4,'Arrow|Works']]};
const TSET=[['PolyRace Works',0x1d4ed8,0xf5f5f5,0xfacc15,0,'PolyRace|Turbo'],['Apex Racing',0xdc2626,0x111827,0xffffff,1,'Apex|Boost'],['Nova Motorsport',0x16a34a,0xf5f5f5,0x111827,2,'Nova|Volt'],['Orchid Speed',0xf97316,0x1f2937,0xfde047,3,'Orchid|Nitro'],['Phantom GT',0x7c3aed,0x06b6d4,0xf5f5f5,4,'Phantom|Edge']];
function setup(metas){
  const base=SP.length;
  metas.forEach((m,i)=>{const k=base+i;m.k=k;KM[k]=m.key;SP[k]=Object.assign({},SP[4],{n:m.name,c:m.c,a:m.a});TEAMS[k]=(TEAMDB[m.key]||TSET).map(t=>LT_(t[0],t[1],t[2],t[3],t[4],t[5]))});
  const CARL=metas.map(m=>m.k);CX.CARL=CARL;
  Object.keys(CLK).forEach(c=>{CLK[c]=CARL.slice()});
  Object.assign(opt,{cls:'gt3',mode:'car',team:0,endu:0});{let kk=null;try{kk=localStorage.getItem('prcCarKey')}catch(e){}const mm=metas.find(x=>x.key===kk);opt.car=mm?mm.k:CARL[0]}
  aiLook=function(e,j){j=Math.abs(j|0);const k=CARL[j%CARL.length],T=TEAMS[k];return{k,t:T[(j*3+Math.floor(j/CARL.length)*2)%T.length]}};
  try{for(const q in LVALL)delete LVALL[q]}catch(e){}
  try{document.querySelectorAll('[data-cls="gt3"] small').forEach(s=>s.textContent=metas.length+' mobil GT3 · 1 tim');
    document.querySelectorAll('[data-mode="car"] small').forEach(s=>s.textContent='GT3 · '+metas.length+' mobil');
    const sb=document.querySelector('#m0 .sub');if(sb)sb.textContent='v2.00 beta · GT3';
    const pr=$('pr');if(pr){pr.style.display='none';const l=pr.previousElementSibling;if(l&&l.tagName==='LABEL')l.style.display='none'}
    const vt=document.createElement('div');vt.id='vTag';vt.textContent='POLYRACE v2.00 BETA';document.body.appendChild(vt);
        document.title='POLYRACE v2.00 beta';buildCars();applyCar();mark()}catch(e){console.error('v2 ui',e)}
}
async function boot(){
  show('Memeriksa mobil');
  let metas=[];try{metas=await DB.all()}catch(e){console.error(e)}
  if(!metas.length)throw new Error('data mobil tidak ditemukan di file ini');
  metas.sort((x,y)=>x.name.localeCompare(y.name));CX.list=metas;
  for(let i=0;i<metas.length;i++){const m=metas[i];const ab=await DB.get(m.key,'ai');CX.ai[m.key]=await readPak(ab,m.key+'a',i/metas.length*.5,(i+1)/metas.length*.5,'Memuat '+m.name)}
  setup(metas);CX.ready=1;
  const cid=KM[+opt.car];if(cid!==undefined){const nm=(metas.find(x=>x.key===cid)||{}).name;CX.loading[cid]=DB.get(cid,'car').then(ab=>readPak(ab,cid+'c',.5,1,'Memuat '+nm)).then(pk=>{CX.car[cid]=pk;delete CX.loading[cid]});await CX.loading[cid]}
  try{applyCar()}catch(e){console.error(e)}setTimeout(hide,250)}
/* --- kurangi lag: cermin spion digambar tiap 3 frame (semua fitur kamera tetap ada) --- */
try{const _mi=mirrors;let mf=0;mirrors=function(){if(st==='menu'||(++mf%3)===0){const sv_=[];try{if(typeof acars!=='undefined')acars.forEach(m=>{const u=m&&m.userData;if(u&&u.glb&&!u.full&&u.glbB3){sv_.push([m,u]);vis(u,3);u.wh.forEach(w=>{w[0].visible=false})}})}catch(e){}try{_mi.apply(this,arguments)}finally{sv_.forEach(([m,u])=>vis(u,u.lv===undefined?1:u.lv))}}}}catch(e){console.error('v2 mir',e)}   // cermin: mobil AI pakai desain kasar (hemat GPU)
/* --- mulai --- */
boot().catch(e=>{console.error('v2 boot',e);ov.innerHTML='<b>POLY<i>RACE</i> v2.00 β</b><div>Gagal memuat mobil</div><small>'+String(e&&e.message||e).slice(0,160)+'</small><button id="ldK">MUAT ULANG</button>';$('ldK').onclick=()=>location.reload()});
})();
