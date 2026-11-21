// POLY RACE multiplayer server: daftar room + relay data. Jalankan: npm install && npm start
const http=require('http'),{WebSocketServer}=require('ws');
const fs=require('fs'),path=require('path');
// Buka http://IP:3000 untuk memainkan game (taruh file game bernama index.html di folder yang sama)
const srv=http.createServer((q,r)=>{if(q.url==='/health'){r.writeHead(200,{'content-type':'text/plain'});return r.end('POLY RACE server OK')}
  fs.readFile(path.join(__dirname,'index.html'),(e,d)=>{if(e){r.writeHead(200,{'content-type':'text/plain'});return r.end('POLY RACE server OK (index.html belum ada di folder server)')}
    r.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store'});r.end(d)})});
const wss=new WebSocketServer({server:srv,maxPayload:4096});
const rooms=new Map();let rid=1;
const tx=(w,o)=>{if(w&&w.readyState===1)w.send(JSON.stringify(o))};
wss.on('connection',ws=>{
  ws.alive=true;ws.on('pong',()=>{ws.alive=true});
  ws.on('message',d=>{let m;try{m=JSON.parse(d)}catch(_){return}
    if(m.t==='list')return tx(ws,{t:'rooms',l:[...rooms].filter(([,r])=>!r.started).map(([id,r])=>({rid:id,n:r.name,c:r.members.size,cls:r.cls,map:r.map,mode:r.mode}))});
    if(m.t==='host'){if(ws.room)return;const code=String(m.code||'').replace(/\D/g,'');
      if(code.length<3||code.length>6||rooms.size>=300)return tx(ws,{t:'err',e:'code'});
      const r={id:rid++,code,name:String(m.n||'Host').slice(0,12),cls:String(m.cls||''),map:String(m.map||''),mode:String(m.mode||''),started:false,members:new Map([[0,ws]]),nid:1};
      rooms.set(r.id,r);ws.room=r;ws.id=0;return tx(ws,{t:'hosted',code})}
    if(m.t==='join'){if(ws.room)return;const r=rooms.get(+m.rid);
      if(!r||r.started)return tx(ws,{t:'err',e:'gone'});if(String(m.code)!==r.code)return tx(ws,{t:'err',e:'wrong'});if(r.members.size>=6)return tx(ws,{t:'err',e:'full'});
      const id=r.nid++;r.members.set(id,ws);ws.room=r;ws.id=id;tx(ws,{t:'joined',id});return tx(r.members.get(0),{t:'join',id,n:String(m.n||'').slice(0,12)})}
    if(m.t==='start'&&ws.room&&ws.id===0){ws.room.started=true;return}
    if(m.t==='r'&&ws.room&&typeof m.m==='string'){const t=ws.room.members.get(m.to);if(t)tx(t,{t:'r',from:ws.id,m:m.m})}
  });
  ws.on('close',()=>{const r=ws.room;if(!r)return;r.members.delete(ws.id);
    if(ws.id===0){for(const w of r.members.values())tx(w,{t:'closed'});rooms.delete(r.id)}else tx(r.members.get(0),{t:'left',id:ws.id})});
});
setInterval(()=>{for(const w of wss.clients){if(!w.alive){w.terminate();continue}w.alive=false;w.ping()}},25000);
srv.listen(process.env.PORT||3000,()=>console.log('POLY RACE server siap'));
