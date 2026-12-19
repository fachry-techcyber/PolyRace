
// ===== v27: custom tombol keyboard =====
const KB_ACT=[['L','Kiri'],['R','Kanan'],['G','Gas'],['B','Rem'],['U','Gigi naik'],['D','Gigi turun'],['V','Reset'],['F','Flash']],KB_DEF=Object.assign({},KM);
function kbName(k){return k===' '?'Space':({ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→'})[k]||k.toUpperCase()}
function kbSave(){try{localStorage.setItem('kb27',JSON.stringify(KM))}catch(_){}}
function kbSet(act,key){for(const k of Object.keys(KM))if(KM[k]===act||k===key||k===key.toLowerCase()||k===key.toUpperCase())delete KM[k];KM[key]=act;if(key.length===1){KM[key.toLowerCase()]=act;KM[key.toUpperCase()]=act}kbSave()}
try{const sv=JSON.parse(localStorage.getItem('kb27')||'null');if(sv){for(const k of Object.keys(KM))delete KM[k];Object.assign(KM,sv)}}catch(_){}
{const ct=document.getElementById('ctS');if(ct){const box=document.createElement('div');box.style.cssText='width:100%;display:grid;grid-template-columns:1fr 1fr;gap:6px';
 const lab=document.createElement('label');lab.textContent='TOMBOL KEYBOARD (ketuk lalu tekan tombol baru)';lab.style.gridColumn='1/3';box.appendChild(lab);
 const draw=()=>{[...box.querySelectorAll('button')].forEach(b=>b.remove());
  for(const[a,n]of KB_ACT){const ks=Object.keys(KM).filter(k=>KM[k]===a&&!(k.length===1&&k!==k.toLowerCase())),b=document.createElement('button');b.className='mb sm';b.style.cssText='width:auto;margin:0;padding:8px';b.textContent=n+': '+(ks.map(kbName).join(' / ')||'-');
   b.onclick=()=>{b.textContent=n+': tekan tombol…';const h=e=>{e.preventDefault();e.stopPropagation();removeEventListener('keydown',h,true);if(e.key==='Escape'){draw();return}kbSet(a,e.key);draw()};addEventListener('keydown',h,true)};box.appendChild(b)}
  const r=document.createElement('button');r.className='mb sm';r.style.cssText='width:auto;margin:0;padding:8px;grid-column:1/3';r.textContent='Kembalikan tombol standar';r.onclick=()=>{for(const k of Object.keys(KM))delete KM[k];Object.assign(KM,KB_DEF);kbSave();draw()};box.appendChild(r)};
 draw();const bk=ct.querySelector('button[data-go]');bk?ct.insertBefore(box,bk):ct.appendChild(box)}}
