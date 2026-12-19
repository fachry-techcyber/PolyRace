
// ===== v2.00 beta: pemuat GLB sendiri (tanpa CDN). Data murni dulu (bisa diuji), THREE dibuat belakangan =====
const PXC=(()=>{
 const TL=32.5;
 const mmul=(a,b)=>{const o=new Float64Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o};
 const trs=n=>{if(n.matrix)return Float64Array.from(n.matrix);const t=n.translation||[0,0,0],q=n.rotation||[0,0,0,1],s=n.scale||[1,1,1],x=q[0],y=q[1],z=q[2],w=q[3],m=new Float64Array(16);
  m[0]=(1-2*(y*y+z*z))*s[0];m[1]=2*(x*y+z*w)*s[0];m[2]=2*(x*z-y*w)*s[0];m[4]=2*(x*y-z*w)*s[1];m[5]=(1-2*(x*x+z*z))*s[1];m[6]=2*(y*z+x*w)*s[1];
  m[8]=2*(x*z+y*w)*s[2];m[9]=2*(y*z-x*w)*s[2];m[10]=(1-2*(x*x+y*y))*s[2];m[12]=t[0];m[13]=t[1];m[14]=t[2];m[15]=1;return m};
 const CT={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},NC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
 const pct=(a,p)=>{const s=Float32Array.from(a).sort();return s[Math.min(s.length-1,Math.max(0,Math.floor(p*(s.length-1))))]};
 function parseData(buf){
  const dv=new DataView(buf);if(buf.byteLength<20||dv.getUint32(0,true)!==0x46546C67)throw Error('bukan file GLB');
  let o=12,J=null,B=0;while(o+8<=buf.byteLength){const L=dv.getUint32(o,true),t=dv.getUint32(o+4,true);if(t===0x4E4F534A)J=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,o+8,L)));else if(t===0x004E4942)B=o+8;o+=8+L}
  if(!J)throw Error('GLB rusak');
  const rd=i=>{const a=J.accessors[i],v=J.bufferViews[a.bufferView],C=CT[a.componentType],n=NC[a.type],bs=C.BYTES_PER_ELEMENT,off=B+(v.byteOffset||0)+(a.byteOffset||0),st=v.byteStride||0,out=new C(a.count*n);
   if(!st||st===bs*n){if(off%bs===0)out.set(new C(buf,off,a.count*n));else out.set(new C(buf.slice(off,off+a.count*n*bs)))}
   else{for(let q=0;q<a.count;q++)for(let c=0;c<n;c++){const p=off+q*st+c*bs;out[q*n+c]=new C(buf.slice(p,p+bs))[0]}}
   if(a.normalized&&C!==Float32Array){const d=C===Uint8Array?255:C===Uint16Array?65535:C===Int8Array?127:32767,f=new Float32Array(out.length);for(let q=0;q<out.length;q++)f[q]=Math.max(-1,out[q]/d);return f}
   return out};
  const D=[],walk=(i,M)=>{const n=J.nodes[i],W=mmul(M,trs(n));if(n.mesh!=null)for(const p of J.meshes[n.mesh].primitives){if((p.mode==null?4:p.mode)!==4||!p.attributes.POSITION)continue;
    const P0=rd(p.attributes.POSITION),N0=p.attributes.NORMAL!=null?rd(p.attributes.NORMAL):null,U=p.attributes.TEXCOORD_0!=null?rd(p.attributes.TEXCOORD_0):null,nv=P0.length/3;
    let I;if(p.indices!=null){const r=rd(p.indices);I=r.length>0&&nv>65535?Uint32Array.from(r):r}else{I=new Uint32Array(nv);for(let q=0;q<nv;q++)I[q]=q}
    const P=new Float32Array(nv*3),N=new Float32Array(nv*3);
    for(let q=0;q<nv;q++){const x=P0[q*3],y=P0[q*3+1],z=P0[q*3+2];P[q*3]=W[0]*x+W[4]*y+W[8]*z+W[12];P[q*3+1]=W[1]*x+W[5]*y+W[9]*z+W[13];P[q*3+2]=W[2]*x+W[6]*y+W[10]*z+W[14];
     if(N0){const a=N0[q*3],b=N0[q*3+1],c=N0[q*3+2],nx=W[0]*a+W[4]*b+W[8]*c,ny=W[1]*a+W[5]*b+W[9]*c,nz=W[2]*a+W[6]*b+W[10]*c,l=Math.hypot(nx,ny,nz)||1;N[q*3]=nx/l;N[q*3+1]=ny/l;N[q*3+2]=nz/l}}
    const det=W[0]*(W[5]*W[10]-W[9]*W[6])-W[4]*(W[1]*W[10]-W[9]*W[2])+W[8]*(W[1]*W[6]-W[5]*W[2]);if(det<0)for(let t=0;t<I.length;t+=3){const s=I[t+1];I[t+1]=I[t+2];I[t+2]=s}
    D.push({P,N:N0?N:null,U,I,m:p.material==null?-1:p.material})}
   (n.children||[]).forEach(c=>walk(c,W))};
  const I4=new Float64Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);J.scenes[J.scene||0].nodes.forEach(r=>walk(r,I4));
  if(!D.length)throw Error('tidak ada mesh');
  // batas robust (abaikan benda nyasar) + arah depan (ujung dengan sayap lebih tinggi = belakang)
  const X=[],Y=[],Z=[];for(const d of D){const n=d.P.length/3,st=Math.max(1,Math.floor(n/300));for(let q=0;q<n;q+=st){X.push(d.P[q*3]);Y.push(d.P[q*3+1]);Z.push(d.P[q*3+2])}}
  {let mX=0,mZ=0;for(let q=0;q<X.length;q++){mX+=X[q];mZ+=Z[q]}mX/=X.length;mZ/=X.length;let a=0,b=0,c=0;for(let q=0;q<X.length;q++){const u=X[q]-mX,v=Z[q]-mZ;a+=u*u;b+=v*v;c+=u*v}
   const ph=.5*Math.atan2(2*c,a-b),cs=Math.cos(ph),sn=Math.sin(ph);   // sumbu utama mobil (model bisa miring/yaw sembarang) -> luruskan ke sumbu x
   if(Math.abs(ph)>.01){for(const d of D){const n=d.P.length/3;for(let q=0;q<n;q++){const x=d.P[q*3],z=d.P[q*3+2];d.P[q*3]=x*cs+z*sn;d.P[q*3+2]=-x*sn+z*cs;if(d.N){const p=d.N[q*3],e=d.N[q*3+2];d.N[q*3]=p*cs+e*sn;d.N[q*3+2]=-p*sn+e*cs}}}
    for(let q=0;q<X.length;q++){const x=X[q],z=Z[q];X[q]=x*cs+z*sn;Z[q]=-x*sn+z*cs}}}
  const bx=[pct(X,.005),pct(X,.995)],by=[pct(Y,.005),pct(Y,.995)],bz=[pct(Z,.005),pct(Z,.995)],ax=(bx[1]-bx[0])>(bz[1]-bz[0])?0:2,AR=ax?Z:X,bb=ax?bz:bx,Ln=bb[1]-bb[0];
  const lo=[],hi=[];for(let q=0;q<AR.length;q++){const u=(AR[q]-bb[0])/Ln;if(u<.18)lo.push(Y[q]);else if(u>.82)hi.push(Y[q])}
  const frontPos=pct(lo.length?lo:[0],.9)>pct(hi.length?hi:[0],.9);   // ujung bawah lebih tinggi (sayap) = belakang -> depan di +sumbu
  const th=ax===0?(frontPos?Math.PI/2:-Math.PI/2):(frontPos?Math.PI:0);   // hasil: depan = -z
  const cx=(bx[0]+bx[1])/2,cz=(bz[0]+bz[1])/2,sc=TL/Ln,c=Math.cos(th),s=Math.sin(th);
  for(const d of D){const n=d.P.length/3;for(let q=0;q<n;q++){const x=d.P[q*3]-cx,y=d.P[q*3+1]-by[0],z=d.P[q*3+2]-cz;d.P[q*3]=(x*c+z*s)*sc;d.P[q*3+1]=y*sc;d.P[q*3+2]=(-x*s+z*c)*sc;
    if(d.N){const a=d.N[q*3],e=d.N[q*3+2];d.N[q*3]=a*c+e*s;d.N[q*3+2]=-a*s+e*c}}}
  const keep=D.filter(d=>{let a=1e9,b=-1e9,c1=1e9,e=-1e9,f=1e9,g=-1e9;const n=d.P.length/3,st=Math.max(1,Math.floor(n/60));for(let q=0;q<n;q+=st){const x=d.P[q*3],y=d.P[q*3+1],z=d.P[q*3+2];if(x<a)a=x;if(x>b)b=x;if(y<c1)c1=y;if(y>e)e=y;if(z<f)f=z;if(z>g)g=z}
   const mx=(a+b)/2,my=(c1+e)/2,mz=(f+g)/2;return !(Math.abs(mx)>8.6||Math.abs(mz)>19.5||my>12||my<-1.5)});
  if(keep.length&&keep.length<D.length){D.length=0;keep.forEach(d=>D.push(d))}
  {const X2=[],Y2=[],Z2=[];for(const d of D){const n=d.P.length/3,st=Math.max(1,Math.floor(n/300));for(let q=0;q<n;q+=st){X2.push(d.P[q*3]);Y2.push(d.P[q*3+1]);Z2.push(d.P[q*3+2])}}
   const x0=pct(X2,.005),x1=pct(X2,.995),y0=pct(Y2,.005),z0=pct(Z2,.005),z1=pct(Z2,.995),k=TL/(z1-z0),ox=(x0+x1)/2,oz=(z0+z1)/2;
   for(const d of D){const n=d.P.length/3;for(let q=0;q<n;q++){d.P[q*3]=(d.P[q*3]-ox)*k;d.P[q*3+1]=(d.P[q*3+1]-y0)*k;d.P[q*3+2]=(d.P[q*3+2]-oz)*k}}}
  let chk=0;{const fr=[],rr=[];for(const d of D){const n=d.P.length/3,st=Math.max(1,Math.floor(n/300));for(let q=0;q<n;q+=st){const z=d.P[q*3+2];if(z<-TL*.32)fr.push(d.P[q*3+1]);else if(z>TL*.32)rr.push(d.P[q*3+1])}}chk=pct(rr.length?rr:[0],.9)-pct(fr.length?fr:[0],.9)}
  return {J,B,D,info:{chk:+chk.toFixed(2),axis:ax?'z':'x',frontPos,len:Ln,tris:D.reduce((a,d)=>a+d.I.length/3,0),th}};
 }
 // versi ringan untuk AI: pengelompokan titik per sel (dikelompokkan per material, 1 mesh per material)
 function decimate(D,target){
  let c=TL/85,res;for(let tr=0;tr<5;tr++){const G=new Map();let tri=0;
   for(const d of D){const n=d.P.length/3,rep=new Int32Array(n),cell=new Map();let g=G.get(d.m);if(!g){g={P:[],N:[],U:[],I:[]};G.set(d.m,g)}
    for(let q=0;q<n;q++){const k=((Math.floor(d.P[q*3]/c)+2048)*4096+(Math.floor(d.P[q*3+1]/c)+2048))*4096+(Math.floor(d.P[q*3+2]/c)+2048);let r=cell.get(k);
     if(r===undefined){r=g.P.length/3;cell.set(k,r);g.P.push(d.P[q*3],d.P[q*3+1],d.P[q*3+2]);if(d.N)g.N.push(d.N[q*3],d.N[q*3+1],d.N[q*3+2]);else g.N.push(0,1,0);if(d.U)g.U.push(d.U[q*2],d.U[q*2+1]);else g.U.push(0,0)}rep[q]=r}
    for(let t=0;t<d.I.length;t+=3){const a=rep[d.I[t]],b=rep[d.I[t+1]],e=rep[d.I[t+2]];if(a!==b&&b!==e&&a!==e){g.I.push(a,b,e);tri++}}}
   res={G,tri,c};if(tri<=target)break;c*=1.4}
  return res}
 return {parseData,decimate,TL};
})();

const PXG=(()=>{
 const reg=[],byId={},NAMES=[[/audi/i,'Audi R8 LMS GT3'],[/mercedes|amg/i,'Mercedes-AMG GT3'],[/aston/i,'Aston Martin Vantage GT3'],[/corvette|c8/i,'Chevrolet Corvette C8.R GT3'],[/ferrari/i,'Ferrari 296 GT3'],[/mustang|ford/i,'Ford Mustang GT3'],[/lambo|huracan/i,'Lamborghini Huracan GT3'],[/mclaren|720/i,'McLaren 720S GT3'],[/porsche|992/i,'Porsche 992 GT3 R'],[/bmw|m4/i,'BMW M4 GT3']];
 const nice=f=>{const b=f.replace(/^.*[\\/]/,'').replace(/\.(glb|zip)$/i,'');for(const[r,n]of NAMES)if(r.test(b))return n;return b.replace(/[_-]+/g,' ')};
 const say=t=>{const e=document.getElementById('glbMsg');if(e)e.textContent=t};
 // ---- penyimpanan (IndexedDB): meta kecil terpisah dari isi file besar
 const db=()=>new Promise((ok,no)=>{const r=indexedDB.open('pxv2',1);r.onupgradeneeded=()=>{r.result.createObjectStore('meta',{keyPath:'id',autoIncrement:true});r.result.createObjectStore('buf',{keyPath:'id'})};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
 const rq=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
 async function dbAdd(meta,buf){const d=await db(),t=d.transaction(['meta','buf'],'readwrite'),id=await rq(t.objectStore('meta').add(meta));await rq(t.objectStore('buf').put({id,buf}));return id}
 async function dbMetas(){const d=await db();return rq(d.transaction('meta').objectStore('meta').getAll())}
 async function dbBuf(id){const d=await db();const r=await rq(d.transaction('buf').objectStore('buf').get(id));return r&&r.buf}
 async function dbDel(id){const d=await db(),t=d.transaction(['meta','buf'],'readwrite');t.objectStore('meta').delete(id);t.objectStore('buf').delete(id);return new Promise(ok=>t.oncomplete=ok)}
 // ---- bahan & tekstur dari GLB (livery asli model)
 const tx=async(res,buf,ti,tc)=>{if(tc[ti]!==undefined)return tc[ti];const t=res.J.textures&&res.J.textures[ti];if(!t||t.source==null)return tc[ti]=null;const im=res.J.images[t.source];if(im.bufferView==null)return tc[ti]=null;
  const v=res.J.bufferViews[im.bufferView],bl=new Blob([new Uint8Array(buf,res.B+(v.byteOffset||0),v.byteLength)],{type:im.mimeType||'image/png'});let bm;try{bm=await createImageBitmap(bl)}catch(e){return tc[ti]=null}
  const T=new THREE.Texture(bm);T.flipY=false;T.wrapS=T.wrapT=THREE.RepeatWrapping;T.anisotropy=4;T.needsUpdate=true;return tc[ti]=T};
 const mt=async(res,buf,mi,mc,tc)=>{if(mc[mi])return mc[mi];if(mi<0)return mc[mi]=new THREE.MeshPhongMaterial({color:0x888888});
  const m=res.J.materials[mi],pb=m.pbrMetallicRoughness||{},bc=pb.baseColorFactor||[1,1,1,1],o={color:new THREE.Color(bc[0],bc[1],bc[2]),shininess:Math.max(8,(1-(pb.roughnessFactor==null?.5:pb.roughnessFactor))*90),specular:new THREE.Color(.18,.18,.18),side:m.doubleSided?THREE.DoubleSide:THREE.FrontSide};
  if(pb.baseColorTexture){const T=await tx(res,buf,pb.baseColorTexture.index,tc);if(T)o.map=T}
  if(m.emissiveFactor&&m.emissiveFactor[0]+m.emissiveFactor[1]+m.emissiveFactor[2]>0){o.emissive=new THREE.Color(m.emissiveFactor[0],m.emissiveFactor[1],m.emissiveFactor[2]);if(m.emissiveTexture){const T=await tx(res,buf,m.emissiveTexture.index,tc);if(T)o.emissiveMap=T}}
  if(m.alphaMode==='BLEND'){o.transparent=true;o.opacity=bc[3];o.depthWrite=false}else if(m.alphaMode==='MASK')o.alphaTest=m.alphaCutoff==null?.5:m.alphaCutoff;
  return mc[mi]=new THREE.MeshPhongMaterial(o)};
 const IX=a=>{if(a instanceof Uint16Array||a instanceof Uint32Array)return a;return Uint32Array.from(a)};
 const geo=(P,N,U,I)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));if(N)g.setAttribute('normal',new THREE.BufferAttribute(N,3));if(U)g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setIndex(new THREE.BufferAttribute(IX(I),1));if(!N)g.computeVertexNormals();return g};
 async function build(res,buf,rec,prog){const mc={},tc={},full=new THREE.Group(),low=new THREE.Group(),used=[...new Set(res.D.map(d=>d.m))];let n=0;
  for(const mi of used){await mt(res,buf,mi,mc,tc);prog&&prog(++n,used.length)}
  for(const d of res.D)full.add(new THREE.Mesh(geo(d.P,d.N,d.U,d.I),mc[d.m]));
  const L=PXC.decimate(res.D,60000);for(const[mi,g]of L.G){const I=g.P.length/3>65535?Uint32Array.from(g.I):Uint16Array.from(g.I);low.add(new THREE.Mesh(geo(Float32Array.from(g.P),Float32Array.from(g.N),Float32Array.from(g.U),I),mc[mi]))}
  rec.full=full;rec.low=low;rec.info=res.info;rec.ready=true}
 function ensure(rec,prog){if(rec.ready)return Promise.resolve();if(rec.busy)return rec.busy;
  return rec.busy=(async()=>{try{const buf=await dbBuf(rec.id);if(!buf)throw Error('file hilang');const res=PXC.parseData(buf);await build(res,buf,rec,prog)}catch(e){rec.bad=String(e.message||e)}rec.busy=null})()}
 // ---- daftarkan sebagai mobil GT3 (fisika & roda dari template GT3 game; tampilan dari model)
 function addRec(m){const k=SP.length;SP.push(Object.assign({},SP[1],{n:m.name,num:10+reg.length,glb:m.id,c:0xd0d3d8,a:0x2a2d33}));GC[k]=geos(1);IC[k]=intGeo(1);ISTY[k]=ISTY[1];
  TEAMS[k]=[{n:'Livery Asli',c:0xd0d3d8,a:0x2a2d33,t:0xffffff,st:0,sp:[]}];const r=Object.assign({k},m);reg.push(r);byId[m.id]=r;CLK.gt3=reg.map(x=>x.k);for(const q in LVALL)delete LVALL[q];return r}
 async function addBuf(name,buf){if(new DataView(buf).getUint32(0,true)!==0x46546C67)throw Error('bukan GLB');const meta={name:nice(name),file:name,size:buf.byteLength},id=await dbAdd(meta,buf);addRec(Object.assign({id},meta));return meta.name}
 async function addFile(name,buf,depth){const low=name.toLowerCase();
  if(low.endsWith('.glb'))return[await addBuf(name,buf)];
  if(low.endsWith('.zip')&&depth<3){const out=[];for(const e of await unzip(buf)){const n=e.name.toLowerCase();if(n.endsWith('.glb')||n.endsWith('.zip')){say('Membaca '+e.name.split('/').pop()+'…');const u=await e.read();out.push(...await addFile(e.name,u.buffer.slice(u.byteOffset,u.byteOffset+u.byteLength),depth+1))}}return out}
  return[]}
 function list(){const L=document.getElementById('glbL');if(!L)return;L.innerHTML='';reg.forEach(r=>{const d=document.createElement('div');d.style.cssText='display:flex;align-items:center;gap:8px;background:#1b1e24;border-radius:12px;padding:10px 12px';d.innerHTML='<b style="flex:1">'+r.name+'</b><span style="opacity:.6">'+(r.size/1048576).toFixed(0)+' MB</span>';
   const x=document.createElement('button');x.textContent='✕';x.style.cssText='border:0;border-radius:8px;padding:6px 10px;background:#c0392b;color:#fff';x.onclick=async()=>{await dbDel(r.id);location.reload()};d.appendChild(x);L.appendChild(d)});
  if(!reg.length)L.innerHTML='<p class="sub">Belum ada model. Impor .glb atau .zip berisi .glb.</p>'}
 async function loadAll(need){const o=document.createElement('div');o.style.cssText='position:fixed;inset:0;z-index:99;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.88);color:#fff;font:600 17px system-ui;text-align:center;padding:24px;white-space:pre-line';document.body.appendChild(o);
  for(let i=0;i<need.length;i++){const r=need[i];o.textContent='Memuat model 3D '+(i+1)+'/'+need.length+'\n'+r.name;await ensure(r,(a,b)=>{o.textContent='Memuat model 3D '+(i+1)+'/'+need.length+'\n'+r.name+'\nBahan '+a+'/'+b});if(r.bad){o.textContent=r.name+': gagal ('+r.bad+')\nmemakai mobil bawaan';await new Promise(ok=>setTimeout(ok,1500))}}o.remove()}
 async function init(){try{(await dbMetas()).forEach(addRec)}catch(e){}list();try{buildCars()}catch(_){}}
 return {reg,byId,ensure,addFile,list,loadAll,init,say,dbMetas}
})();
// ===== v2.00 beta: hanya GT3, mobil dari model 3D =====
{const _mk=mkCar;mkCar=function(k,col,ac,num,full,lv){const g=_mk.apply(this,arguments),s=SP[k],r=s&&s.glb!=null?PXG.byId[s.glb]:null;
  if(r&&r.ready){const u=g.userData,z=o=>{if(o)o.scale.setScalar(1e-4)};[u.bP,u.bA,u.bT,u.bG,u.dm,u.dw,u.int].forEach(z);u.wh.forEach(w=>z(w[0]));g.children.forEach(c=>{if(c.geometry===NPG)z(c)});g.add((full?r.full:r.low).clone())}
  else if(r&&!r.busy&&!r.bad&&full)PXG.ensure(r).then(()=>setTimeout(()=>{try{buildCars()}catch(_){}},50));
  return g}}
{const _b=begin;begin=function(){const need=PXG.reg.filter(r=>!r.ready&&!r.bad);if(!need.length)return _b.apply(this,arguments);const a=arguments,me=this;PXG.loadAll(need).then(()=>_b.apply(me,a))}}
try{opt.cls='gt3'}catch(_){}
try{document.querySelectorAll('[data-cls]').forEach(e=>{if(e.dataset.cls!=='gt3')e.style.display='none'})}catch(_){}
try{if(+opt.cam===4){opt.cam=0;sv();document.getElementById('kC').textContent='CHASE'}}catch(_){}
{const f=document.getElementById('glbF'),b=document.getElementById('glbImp');
 if(b)b.onclick=()=>f.click();
 if(f)f.onchange=async e=>{for(const file of e.target.files){try{PXG.say('Membaca '+file.name+'…');const r=await PXG.addFile(file.name,await file.arrayBuffer(),0);PXG.say(r.length?'Ditambahkan: '+r.join(', '):'Tidak ada .glb di '+file.name+' (FBX/RAR belum didukung)')}catch(x){PXG.say('Gagal: '+file.name+' — '+(x.message||x))}}e.target.value='';PXG.list();try{buildCars()}catch(_){}}}
PXG.init();

