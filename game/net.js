/* Playing together. A "room" only needs: my presence object, and everyone's presence.
   Two carriers give the same calls: the claude.ai room (people signed in there), or our own small server (server.js, no accounts). */
window.Net=(()=>{let mode=null,cap=null,ws=null,look=null;
const own=/^https?:$/.test(location.protocol)&&!/claude|anthropic/.test(location.hostname)&&!/claudeusercontent/.test(location.hostname);
/* find out which carrier works here, once */
const probe=()=>look||(look=(async()=>{if(own){try{const r=await fetch('lazy-server',{cache:'no-store'});if(r.ok&&(await r.text()).trim()==='lazy-olympics'){mode='server';return mode;}}catch(e){}}
 if(window.claude?.use){try{cap=await Promise.race([claude.use('room'),new Promise(r=>setTimeout(()=>r(null),12000))]);if(cap){const ok=await new Promise(r=>{if(cap.connected())return r(true);let done=false;const f=v=>{if(!done){done=true;r(v);}};cap.onConnection(c=>c&&f(true),()=>f(false));setTimeout(()=>f(cap.connected()),7000);});if(ok){mode='claude';return mode;}}}catch(e){}}
 return null;})().then(m=>{if(!m)look=null;return m;}));
const clean=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
/* cb.peers(list of {id,p,me}) · cb.link(bool) · cb.lost(why) */
const join=async(code,cb)=>{const m=await probe();if(!m)throw Error('none');code=code.toLowerCase();
 if(m==='claude'){const r=await cap.join('lazyoly-'+code);const push=()=>cb.peers(r.peers().filter(p=>p.kind==='viewer').map(p=>({id:p.peer,p:clean(p.presence),me:p.sameTab})));const o1=r.onPeers(push,()=>cb.lost('gone')),o2=r.onConnection(c=>cb.link(c),()=>{});
  return{set:p=>r.presence(p).catch(()=>{}),leave:()=>{o1();o2();r.leave().catch(()=>{});}};}
 return new Promise((ok,no)=>{let closed=false,id=null,all=new Map(),mine={},tries=0,first=true,beat=0;/* a small sign of life, so the server can tell a lost phone from a quiet one */const url=(location.protocol==='https:'?'wss://':'ws://')+location.host+location.pathname.replace(/[^/]*$/,'')+'ws?r='+encodeURIComponent(code);
  const show=()=>cb.peers([...all].map(([k,p])=>({id:k,p:clean(p),me:k===id})));
  const open=()=>{ws=new WebSocket(url);ws.onopen=()=>{tries=0;clearInterval(beat);beat=setInterval(()=>{if(ws?.readyState===1)ws.send('{"_":1}');},10000);if(!first)ws.send(JSON.stringify(mine));};ws.onmessage=e=>{let d;try{d=JSON.parse(e.data);}catch(x){return;}if(d.full){id=d.id;all=new Map(d.full);all.set(id,mine);if(first){first=false;ok({set,leave});}cb.link(true);show();}else if(d.err){closed=true;ws.close();no(Error(d.err));}else{if(d.l)all.delete(d.l);if(d.i)all.set(d.i,Object.assign({},all.get(d.i),d.p));show();}};
   ws.onclose=()=>{if(closed)return;if(first){no(Error('none'));closed=true;return;}cb.link(false);if(++tries>12){cb.lost('gone');return;}setTimeout(open,Math.min(4000,400*tries));};};
  const set=p=>{Object.assign(mine,p);if(id)all.set(id,mine);if(ws?.readyState===1)ws.send(JSON.stringify(p));},leave=()=>{closed=true;clearInterval(beat);try{ws.close();}catch(e){}};open();});};
return{probe,join,get mode(){return mode;},own};})();
