/* 1) Menu PAUSE > OPTION = semua opsi menu utama (Control, Audio, Display, ...), tanpa harus retire.
   2) Sudah RETIRE (mobil jalan sendiri ke pit): di menu pause tombolnya jadi "LANGSUNG KE MENU" dan langsung ke menu tanpa menunggu mobil sampai pit.
   3) SOFTBODY dihapus permanen (tidak ada setelan lagi; nilai selalu "off"). */
(function(){
try{Object.defineProperty(opt,'sb',{get(){return 'off'},set(v){},enumerable:false,configurable:true})}catch(e){}
const PO={on:0},pz=$('pz'),mn=$('mn');
function openOpt(){PO.on=1;pz.style.display='none';mn.style.zIndex=7;mn.style.display='flex';show('opS')}
function closeOpt(){PO.on=0;mn.style.display='none';mn.style.zIndex='';pz.style.display='flex';showP('p0')}
// tombol OPTION di pause -> buka layar Option utama
pz.addEventListener('click',e=>{
  const o=e.target.closest&&e.target.closest('[data-pg="p1"]');
  if(o){e.stopPropagation();e.preventDefault();openOpt();return}
  if(e.target.id==='pQ'&&pl.ret&&!MP.on){e.stopPropagation();e.preventDefault();pq=0;MPP=0;PO.on=0;toMenu()}   // sudah retire: langsung ke menu
},true);
// "‹ Kembali" dari layar Option utama -> kembali ke menu pause (bukan menu utama)
mn.addEventListener('click',e=>{
  if(!PO.on)return;
  const b=e.target.closest&&e.target.closest('[data-go="m0"]');
  if(b){e.stopPropagation();e.preventDefault();closeOpt()}
},true);
// setelah editor tombol (Atur posisi tombol) selesai, kembali ke layar Option, bukan ke pause
{const d=$('edD');if(d){const o=d.onclick;d.onclick=function(ev){if(o)o.call(this,ev);if(PO.on){pz.style.display='none';mn.style.display='flex'}}}}
// P / Esc saat di Option pause: kembali ke menu pause
const _sp=setPause;
setPause=function(v){if(PO.on){closeOpt();return}
  const r=_sp.apply(this,arguments);
  try{if(v&&pl.ret&&!MP.on){$('pQ').textContent='LANGSUNG KE MENU';$('pRS').style.display='none'}}catch(_){}
  return r};
// keluar ke menu utama: pastikan state Option pause bersih
const _tm=toMenu;toMenu=function(){PO.on=0;mn.style.zIndex='';return _tm.apply(this,arguments)};
})();
