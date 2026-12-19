
// ===== v37: kit aero (belakang saja): LMP model 6, 6 desain hypercar model 7-9 =====
try{SP[6].n='Phantom LMP'}catch(_){}
{const _mk=mkCar,CF=new THREE.MeshPhongMaterial({color:0x14161a,shininess:70}),WH=new THREE.MeshPhongMaterial({color:0xe8ecf2,shininess:80});
 mkCar=function(k,col,ac,num,full,lv){const g=_mk.apply(this,arguments);try{if(k>=6&&k<=9&&!g.userData.kit){g.userData.kit=1;const I=kinfo(k),AC=new THREE.MeshPhongMaterial({color:ac,shininess:80}),B=(m,w,h,d,x,y,z,rx)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);q.position.set(x,y,z);if(rx)q.rotation.x=rx;g.add(q);return q},S=(f)=>[-1,1].forEach(f),hw=I.hw,zr=I.zr,yw=I.yS+2.4,key=lv?((lv.c|0)*31+(lv.a|0)):(col|0),d=Math.abs(key+(k-7)*2)%6;
  if(k===6){B(CF,hw*1.9,.28,2.2,0,yw-.8,zr-.3);S(m=>{B(CF,.3,3.8,4.6,m*hw*.5,yw+.4,zr-2.4);B(AC,.28,.3,4.6,m*hw*.5,yw+2.4,zr-2.4)});B(AC,.3,2.6,7,0,yw+.2,zr-4.5)}   // LMP: sirip kembar tinggi + sirip hiu
  else if(d===0){B(CF,hw*1.8,.3,2.2,0,yw+.3,zr-.4);B(CF,hw*1.8,.25,1.4,0,yw-.55,zr-.2,.2);S(m=>{B(CF,.35,1.6,.5,m*hw*.3,yw-1.2,zr-1);B(AC,.25,2.2,3.4,m*hw*.9,yw-.3,zr-.4)})}
  else if(d===1){B(CF,hw*1.7,.35,2.6,0,yw,zr-1,.08);S(m=>{B(AC,.3,2.4,3.2,m*hw*.86,yw-.5,zr-1);B(CF,.5,1.6,.4,m*hw*.5,yw-1.2,zr-1.4)})}
  else if(d===2){B(CF,hw*1.4,.3,2,0,yw-.4,zr-.6,.05);B(AC,.3,3.4,5,0,yw+.5,zr-2.4);S(m=>B(CF,.3,1.4,2.4,m*hw*.8,yw-.8,zr-.6))}
  else if(d===3){B(CF,hw*1.9,.34,2.9,0,yw+.5,zr-.8);B(WH,hw*1.9,.12,.5,0,yw+.72,zr-2.2);S(m=>{B(AC,.3,3,3.4,m*hw*.95,yw-.3,zr-.8);B(CF,.4,2.2,.5,m*hw*.4,yw-1.1,zr-1.2)})}
  else if(d===4){B(CF,hw*1.3,.2,1.2,0,yw-1.6,zr-.4);B(AC,hw*.9,.5,.5,0,yw-2.2,zr-.1);S(m=>B(CF,.3,.9,2,m*hw*.9,yw-1.6,zr-2.4))}
  else{B(CF,hw*1.6,.3,2.4,0,yw+1.4,zr-.2);S(m=>B(AC,.4,2.8,.6,m*hw*.4,yw,zr-.4))}}}catch(_){}return g}}
