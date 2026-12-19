
(()=>{let askT=0,rsT=0,armed=0;
$('kQ').onpointerdown=e=>{e.preventDefault();e.stopPropagation();const m=$('askM');m.hidden=!m.hidden;clearTimeout(askT);if(!m.hidden)askT=setTimeout(()=>{m.hidden=true},9000)};
$('askM').onpointerdown=e=>{e.preventDefault();e.stopPropagation();const b=e.target.closest('[data-q]');if(!b)return;$('askM').hidden=true;clearTimeout(askT);radAnswer(b.dataset.q)};
$('pRS').onclick=e=>{const b=e.currentTarget;if(!armed){armed=1;b.textContent='YAKIN? TEKAN LAGI';clearTimeout(rsT);rsT=setTimeout(()=>{armed=0;b.textContent='🔁 RESTART RACE'},3000);return}
 armed=0;clearTimeout(rsT);b.textContent='🔁 RESTART RACE';$('pz').style.display='none';paused=0;MPP=0;begin()};
})();
