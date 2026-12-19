try{var _o=JSON.parse(localStorage.getItem('prc')||'{}');if(_o.car>=18){_o.car=0;_o.team=0;localStorage.setItem('prc',JSON.stringify(_o))}}catch(_e){}
;
window.mpLoadPeer=function(){var u=['https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js','https://cdnjs.cloudflare.com/ajax/libs/peerjs/1.5.4/peerjs.min.js'],i=window._pi||0;if(window.Peer||i>=u.length)return;window._pi=i+1;var e=document.createElement('script');e.src=u[i];e.onerror=window.mpLoadPeer;document.head.appendChild(e)}
