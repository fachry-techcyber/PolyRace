/* LAMPU BELAKANG: saat lampu menyala (malam / ON) lampu belakang menyala terang + ada cahaya merah lembut,
   jadi mobil di depan tetap terlihat dari jauh di malam hari. Lebih terang lagi saat mengerem.
   Posisi cahaya diambil dari mesh lampu belakang yang benar-benar terlihat (model 3D maupun cadangan). Dipanggil dari anim() di game.js. */
(function(){
const TX=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
 g.addColorStop(0,'rgba(255,70,45,1)');g.addColorStop(.22,'rgba(255,35,20,.55)');g.addColorStop(.6,'rgba(255,10,0,.12)');g.addColorStop(1,'rgba(255,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const mat=()=>new THREE.SpriteMaterial({map:TX,color:0xff2a1a,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,opacity:0}),SM=mat(),SB=mat();
const inv=new THREE.Matrix4(),bb=new THREE.Box3();
function vis(o,m){for(;o&&o!==m;o=o.parent)if(!o.visible)return false;return !!o}
function build(m,u){
  (u.tg||[]).forEach(s=>m.remove(s));u.tg=[];m.updateMatrixWorld(true);inv.copy(m.matrixWorld).invert();
  const L=[],R=[],M=[];
  m.traverse(o=>{if(!o.isMesh||o.material!==u.tl||!o.geometry||!vis(o,m))return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
    const b=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).applyMatrix4(inv),cx=(b.min.x+b.max.x)/2;(cx<-1.5?L:cx>1.5?R:M).push(b)});
  const un=a=>{const b=new THREE.Box3();a.forEach(x=>b.union(x));return b},pts=[],P=(b,x)=>{const c=b.getCenter(new THREE.Vector3());pts.push([x===undefined?c.x:x,c.y,c.z+(c.z>=0?1:-1)*.8])};
  if(L.length&&R.length){P(un(L));P(un(R))}
  else{const all=L.concat(R,M);if(all.length){const b=un(all),w=b.max.x-b.min.x;if(w>6){P(b,b.min.x+w*.2);P(b,b.max.x-w*.2)}else P(b)}}
  pts.forEach(p=>{const s=new THREE.Sprite(SM);s.position.set(p[0],p[1],p[2]);s.scale.set(9,9,1);s.renderOrder=3;s.visible=false;m.add(s);u.tg.push(s)});
  u.tgK=u.glb?1:0;u.tgT=performance.now()}
window.tailGlow=function(m,u,on,br){
  if(!u.tl)return;
  if(!on){if(u.tg)for(const s of u.tg)s.visible=false;return}
  if(!m.visible)return;
  if(!u.tg||u.tgK!==(u.glb?1:0)||(u.tg.length===0&&performance.now()-u.tgT>1500))build(m,u);
  const n=Math.min(1,(typeof LV==='function'?LV():1)*1.6),op=.2+.8*n;
  SM.opacity=op*.55;SB.opacity=op*.95;
  const k=(typeof pcar!=='undefined'&&m===pcar)?.6:1;   // mobil sendiri (dilihat dari belakang): glow lebih kecil agar tidak silau
  for(const s of u.tg){s.visible=true;if(br>.1){s.material=SB;s.scale.set(13*k,13*k,1)}else{s.material=SM;s.scale.set(9*k,9*k,1)}}
};
})();
