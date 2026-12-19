
// ===== v28: pemetaan setir/pedal (sumbu apa saja) =====
function padRead(gp,key){const m=V26.pm&&V26.pm[key];
 if(!m){return key==='st'?(gp.axes[0]||0):key==='gas'?(gp.buttons[7]?gp.buttons[7].value:0):(gp.buttons[6]?gp.buttons[6].value:0)}
 const v=gp.axes[m.i]||0;if(key==='st')return Math.max(-1,Math.min(1,v*(m.inv?-1:1)));
 let o=m.r<-.5?(v+1)/2:m.r>.5?(1-v)/2:Math.abs(v-m.r);o=Math.max(0,Math.min(1,o));return o<.04?0:o}
{const ct=document.getElementById('ctS');if(ct){const box=document.createElement('div');box.style.cssText='width:100%;display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px';
 const lab=document.createElement('label');lab.textContent='SETIR / PEDAL USB-BT (ketuk, lalu gerakkan 3 detik)';lab.style.gridColumn='1/4';box.appendChild(lab);
 const N={st:'Setir',gas:'Gas',brk:'Rem'},H={st:'putar KANAN penuh',gas:'injak gas penuh',brk:'injak rem penuh'},btn={};
 const lbl=k=>N[k]+': '+(V26.pm&&V26.pm[k]?'sumbu '+V26.pm[k].i:'standar');
 for(const k of['st','gas','brk']){const b=btn[k]=document.createElement('button');b.className='mb sm';b.style.cssText='width:auto;margin:0;padding:8px';b.textContent=lbl(k);
  b.onclick=()=>{const gp=(navigator.getGamepads?[...navigator.getGamepads()]:[]).find(g=>g&&g.connected);if(!gp){b.textContent='Tidak ada perangkat';setTimeout(()=>b.textContent=lbl(k),1500);return}
   const a0=[...gp.axes],pk=a0.map(()=>0);b.textContent=H[k]+'…';const t0=performance.now(),iv=setInterval(()=>{const g=[...navigator.getGamepads()].find(x=>x&&x.connected);if(g)g.axes.forEach((v,i)=>{const d=v-a0[i];if(Math.abs(d)>Math.abs(pk[i]))pk[i]=d});
    if(performance.now()-t0>3000){clearInterval(iv);let bi=0;pk.forEach((d,i)=>{if(Math.abs(d)>Math.abs(pk[bi]))bi=i});if(Math.abs(pk[bi])<.4){b.textContent='Tidak terdeteksi';setTimeout(()=>b.textContent=lbl(k),1500);return}
     V26.pm=V26.pm||{};V26.pm[k]={i:bi,r:a0[bi],inv:k==='st'&&pk[bi]<0?1:0};v26save();b.textContent=lbl(k)}},30)};box.appendChild(b)}
 const r=document.createElement('button');r.className='mb sm';r.style.cssText='width:auto;margin:0;padding:8px;grid-column:1/4';r.textContent='Reset pemetaan setir/pedal';r.onclick=()=>{V26.pm=null;v26save();for(const k in btn)btn[k].textContent=lbl(k)};box.appendChild(r);
 const bk=ct.querySelector('button[data-go]');bk?ct.insertBefore(box,bk):ct.appendChild(box)}}
