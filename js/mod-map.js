
(()=>{const K='prcMods',ld=()=>{try{return JSON.parse(localStorage.getItem(K)||'[]')}catch(_){return[]}},sx=a=>{try{localStorage.setItem(K,JSON.stringify(a));return 1}catch(_){return 0}},msg=s=>{const e=$('modMsg');if(e)e.textContent=s};
async function unzip(buf){const dv=new DataView(buf),u8=new Uint8Array(buf);let e=-1;for(let i=buf.byteLength-22;i>=Math.max(0,buf.byteLength-70000);i--)if(dv.getUint32(i,true)===0x06054b50){e=i;break}
 if(e<0)throw new Error('Bukan file ZIP yang valid');const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);const o=[];
 for(let k=0;k<n;k++){if(dv.getUint32(p,true)!==0x02014b50)break;const m=dv.getUint16(p+10,true),cs=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),lo=dv.getUint32(p+42,true);o.push({name:new TextDecoder().decode(u8.subarray(p+46,p+46+nl)),m,cs,lo});p+=46+nl+xl+cl}
 return o.map(f=>({name:f.name,read:async()=>{const s=f.lo+30+dv.getUint16(f.lo+26,true)+dv.getUint16(f.lo+28,true),d=u8.subarray(s,s+f.cs);if(f.m===0)return d;if(f.m!==8)throw new Error('Kompresi zip tidak didukung');return new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())}}))}
function dec(u){return new TextDecoder(u[0]===255&&u[1]===254?'utf-16le':'utf-8').decode(u)}
function aiw(t){const W=[];let c=null,m;for(const l of t.split(/\r?\n|\r/)){const s=l.trim();if(m=s.match(/^wp_pos\s*=\s*\(([^)]*)\)/i)){c={p:m[1].split(',').map(Number)};W.push(c)}else if(c){if(m=s.match(/^wp_branchID\s*=\s*\(?\s*(-?\d+)/i))c.b=+m[1];else if(m=s.match(/^wp_(width|dwidth|perp)\s*=\s*\(([^)]*)\)/i))c[m[1].toLowerCase()]=m[2].split(',').map(Number)}}
 return W.filter(w=>w.p.length>=3&&w.p.every(isFinite))}
function mkMod(name,W){const S=1.5,M=W.filter(w=>!(w.b>0)),PW=W.filter(w=>w.b===1),n0=M.length;if(n0<20)throw new Error('Jalur AIW terlalu pendek ('+n0+' titik dari '+W.length+' waypoint terbaca)');
 const P=M.map(w=>[w.p[0]*S,-w.p[2]*S,w.p[1]*S]),cum=[0];for(let i=0;i<n0;i++)cum.push(cum[i]+Math.hypot(P[(i+1)%n0][0]-P[i][0],P[(i+1)%n0][1]-P[i][1]));const L=cum[n0];
 const pts=[];let la=null;for(let i=0;i<n0;i++){const q=P[i];if(!la||Math.hypot(q[0]-la[0],q[1]-la[1])>=22){pts.push([+q[0].toFixed(1),+q[1].toFixed(1),0]);la=q}}
 if(pts.length>2&&Math.hypot(pts[0][0]-la[0],pts[0][1]-la[1])<12)pts.pop();
 const K=2400,h=[];for(let j=0,i=0;j<K;j++){const s=j/K*L;while(i<n0-1&&cum[i+1]<s)i++;h.push(P[i][2]+(P[(i+1)%n0][2]-P[i][2])*(s-cum[i])/(cum[i+1]-cum[i]||1))}
 for(let p=0;p<3;p++){const c=h.slice();for(let j=0;j<K;j++)h[j]=(c[(j+K-1)%K]+2*c[j]+c[(j+1)%K])/4}
 const mn=Math.min(...h),sp=L/K;let md=0;for(let j=0;j<K;j++)md=Math.max(md,Math.abs(h[(j+1)%K]-h[j]));const cp=.24*sp,sc=md>cp?cp/md:1;
 let fa=null,fb=null;
 if(M.every(w=>w.dwidth&&w.width&&w.perp&&w.dwidth.length>1)){const K2=1500,ra=new Float32Array(n0),rb=new Float32Array(n0);
  for(let i=0;i<n0;i++){const w=M[i],a=P[(i+n0-1)%n0],b=P[(i+1)%n0],tx=b[0]-a[0],ty=b[1]-a[1],l=Math.hypot(tx,ty)||1,al=(w.perp[0]*(-ty/l)+(-w.perp[2])*(tx/l))>0,f=k=>Math.max(16,Math.min(75,Math.max(0,w.dwidth[k]-w.width[k])*2));ra[i]=f(al?1:0);rb[i]=f(al?0:1)}
  const sm=r=>{const o=[];for(let j=0,i=0;j<K2;j++){const s=j/K2*L;while(i<n0-1&&cum[i+1]<s)i++;o.push(r[i])}const mf=o.map((v,j)=>Math.min(o[(j+K2-2)%K2],o[(j+K2-1)%K2],v,o[(j+1)%K2],o[(j+2)%K2]));for(let p=0;p<2;p++){const c=mf.slice();for(let j=0;j<K2;j++)mf[j]=(c[(j+K2-1)%K2]+2*c[j]+c[(j+1)%K2])/4}return mf.map(v=>+v.toFixed(1))};fa=sm(ra);fb=sm(rb)}
 let pi=null,po=null,ps=0;
 if(PW.length>=20){const T=PW.map(w=>[w.p[0]*S,-w.p[2]*S]),nr=q=>{let b=0,bd=1e18;for(let i=0;i<n0;i++){const d=(P[i][0]-q[0])**2+(P[i][1]-q[1])**2;if(d<bd){bd=d;b=i}}return[b,Math.sqrt(bd)]};
  const[a1,d1]=nr(T[0]),[b1,d2]=nr(T[T.length-1]);if(d1<90&&d2<90){pi=+(cum[a1]/L).toFixed(5);po=+(cum[b1]/L).toFixed(5);const mq=T[T.length>>1],[m]=nr(mq),tx=P[(m+1)%n0][0]-P[(m+n0-1)%n0][0],ty=P[(m+1)%n0][1]-P[(m+n0-1)%n0][1];ps=(-ty*(mq[0]-P[m][0])+tx*(mq[1]-P[m][1]))>0?1:-1}}
 return{v:2,id:'mod_'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),name,pts,h:h.map(v=>+((v-mn)*sc).toFixed(2)),km:+(L/1.5/1000).toFixed(2),pi,po,ps,fa,fb}}
const inp=document.createElement('input');inp.type='file';inp.accept='';inp.style.display='none';document.body.appendChild(inp);
$('modImp').onclick=()=>{msg('');inp.value='';inp.click()};
async function rarList(buf,f){const M=await import('https://cdn.jsdelivr.net/npm/libarchive.js@1.3.0/dist/libarchive.js');const A=M.Archive||M.default.Archive;let w=null;try{const r=await fetch('https://cdn.jsdelivr.net/npm/libarchive.js@1.3.0/dist/worker-bundle.js');w=URL.createObjectURL(new Blob([await r.text()],{type:'text/javascript'}))}catch(_){}
 A.init({workerUrl:w||'https://cdn.jsdelivr.net/npm/libarchive.js@1.3.0/dist/worker-bundle.js'});const ar=await A.open(new File([buf],f.name)),fl=await ar.getFilesArray();return fl.map(x=>({name:(x.path||'')+(x.file.name||''),read:async()=>new Uint8Array(await(await x.file.extract()).arrayBuffer())}))}
inp.onchange=async()=>{const f=inp.files[0];if(!f)return;msg('Membaca '+f.name+'…');try{const buf=await f.arrayBuffer(),h=new Uint8Array(buf,0,4);let ents=[];
 if(/\.aiw$/i.test(f.name)||(h[0]!==0x50&&h[0]!==0x52&&/^\s*(\[|\/\/|Version|Waypoint|WPCount)/i.test(new TextDecoder().decode(new Uint8Array(buf,0,60))))){ents=[{name:f.name,read:async()=>new Uint8Array(buf)}]}
 else if(h[0]===0x50&&h[1]===0x4b){ents=await unzip(buf)}
 else if(h[0]===0x52&&h[1]===0x61&&h[2]===0x72){msg('Membaca RAR (butuh internet)…');try{ents=await rarList(buf,f)}catch(er){throw new Error('RAR gagal dibaca di HP ini. Ekstrak dulu rar-nya, lalu pilih file .AIW langsung (atau zip-kan).')}}
 else throw new Error('Format tidak dikenal. Pilih .zip, .rar, atau file .AIW.');
 const aiws=ents.filter(e=>/\.aiw$/i.test(e.name));
 if(!aiws.length)throw new Error('Tidak ada file .AIW di dalamnya (jalur jalanan diambil dari file ini). Kalau isinya cuma .mas/.rfcmp, ekstrak dulu.');
 const dir=n=>n.replace(/\\/g,'/').split('/').slice(0,-1).join('/'),out=[];
 for(const[ix,e]of aiws.entries()){msg('Mengimpor '+(ix+1)+'/'+aiws.length+': '+e.name.split(/[\\/]/).pop()+'…');await new Promise(r=>setTimeout(r,20));let W;try{W=aiw(dec(await e.read()))}catch(_){continue}if(W.length<20)continue;let nm=e.name.replace(/\\/g,'/').split('/').pop().replace(/\.aiw$/i,'').replace(/_/g,' ');
  const g=ents.find(x=>/\.gdb$/i.test(x.name)&&dir(x.name)===dir(e.name));if(g){try{const r=dec(await g.read()).match(/^\s*TrackName\s*=\s*"?([^"\r\n\/]{3,40})/im);if(r)nm=r[1].trim()}catch(_){}}
  out.push(mkMod(nm.slice(0,28),W))}
 if(!out.length)throw new Error('Waypoint di file AIW tidak terbaca.');
 const a=ld().filter(q=>!out.some(o=>o.name===q.name));out.slice().reverse().forEach(m=>a.unshift(m));if(!sx(a))throw new Error('Penyimpanan penuh, hapus mod lama dulu.');
 msg('✓ '+out.map(m=>m.name+' ('+m.km+' km)').join(', ')+' berhasil diimpor. Ada di paling atas Pilih Map.');draw()}catch(er){msg('Gagal: '+er.message)}};
function draw(){const a=ld(),L=$('modL');L.innerHTML='';a.forEach(m=>{const r=document.createElement('div');r.className='cd';r.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 12px';const s=document.createElement('span');s.innerHTML='<b></b><br><small></small>';s.firstChild.textContent=m.name;s.lastChild.textContent=m.km+' km · '+m.pts.length+' titik';const x=document.createElement('button');x.className='mb sm';x.style.width='auto';x.textContent='Hapus';x.onclick=()=>{sx(ld().filter(q=>q.id!==m.id));if(opt.map===m.id){opt.map='monza';sv()}draw()};r.append(s,x);L.appendChild(r)});
 const MM=$('mpMaps');MM.querySelectorAll('[data-modmm]').forEach(e=>e.remove());a.forEach(m=>{const b=document.createElement('button');b.className='mb sm';b.dataset.mm=m.id;b.dataset.modmm='1';b.textContent='MOD · '+m.name;MM.appendChild(b)});
 const S=$('mapS');S.querySelectorAll('[data-modcard]').forEach(e=>e.remove());a.slice().reverse().forEach(m=>{const d=document.createElement('div');d.className='cd';d.dataset.map=m.id;d.dataset.modcard=1;d.innerHTML='<b></b><small></small>';d.firstChild.textContent='MOD · '+m.name;d.lastChild.textContent='Map mod GTR2/rFactor · '+m.km+' km · jalur jalanan saja';S.insertBefore(d,S.children[1])})}
draw()})();
