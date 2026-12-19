
(()=>{$('eh').oninput=e=>{opt.eh=+e.target.value;sv();$('ehv').textContent=hh24(opt.eh)};
document.querySelectorAll('[data-opt="sc"]').forEach(b=>b.addEventListener('click',()=>setTimeout(()=>{const eff=+opt.sc>0?+opt.sc:(/^mod_/.test(MID)?1.6:2);if(eff!==MSC){opt.resume='carS';sv();location.reload()}},0)));
const upE=()=>{const on=+opt.e24>0;$('mpE1').classList.toggle('on',on);$('mpE0').classList.toggle('on',!on);$('mpEh').hidden=!on;$('mpEs').value=opt.eh===undefined?15:opt.eh;$('mpEv').textContent=hh24(opt.eh);$('mpBs').value=MP.bots|0;$('mpBv').textContent=MP.bots|0};
window.mpOptUp=upE;const sendCfg=()=>{if(MP.host)mpTx(mpCfgMsg());try{mpInfo()}catch(_){}};
$('mpE1').onclick=()=>{opt.e24='1';sv();upE();sendCfg()};$('mpE0').onclick=()=>{opt.e24='0';sv();upE();sendCfg()};
$('mpEs').oninput=e=>{opt.eh=+e.target.value;sv();upE();sendCfg()};$('mpBs').oninput=e=>{MP.bots=+e.target.value;upE();sendCfg()};
upE()})();
