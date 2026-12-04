// Firebase carries temporary encrypted connection offers. Class records stay on the host.
window.Classroom = (() => {
  const base = 'https://marketgo-80ab5-default-rtdb.firebaseio.com/rooms/exlife_signal_';
  const enc = new TextEncoder(), dec = new TextDecoder();
  const bytes = s => Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')), c=>c.charCodeAt(0));
  const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
  const rnd = n => b64(crypto.getRandomValues(new Uint8Array(n)));
  const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));
  const alg = {name:'ECDSA',namedCurve:'P-256'}, sign = {name:'ECDSA',hash:'SHA-256'};
  async function credentials(){
    const key='exlife.host.v2', prior=localStorage.getItem(key);
    if(prior)return JSON.parse(prior);
    const keys=await crypto.subtle.generateKey(alg,true,['sign','verify']);
    const room={id:rnd(16),secret:rnd(32),pub:b64(await crypto.subtle.exportKey('raw',keys.publicKey)),priv:await crypto.subtle.exportKey('jwk',keys.privateKey)};
    localStorage.setItem(key,JSON.stringify(room));return room;
  }
  async function open(local,onStatus,isHost){
    const args=new URLSearchParams(location.hash.slice(1));
    if(!isHost&&!args.has('r')) return local('exchangeRateDemo:');
    const room=isHost?await credentials():{id:args.get('r'),secret:args.get('k'),pub:args.get('v')};
    if(!/^[\w-]{22}$/.test(room.id)||!room.secret||!room.pub)throw Error('재입장 QR을 다시 찍어 줘.');
    const db=base+room.id;
    const sessionKey=await crypto.subtle.importKey('raw',bytes(room.secret),'AES-GCM',false,['encrypt','decrypt']);
    const sigKey=isHost?await crypto.subtle.importKey('jwk',room.priv,alg,false,['sign']):await crypto.subtle.importKey('raw',bytes(room.pub),alg,false,['verify']);
    async function seal(data){const iv=crypto.getRandomValues(new Uint8Array(12));return b64(iv)+'.'+b64(await crypto.subtle.encrypt({name:'AES-GCM',iv},sessionKey,enc.encode(JSON.stringify(data))));}
    async function unpack(value){const [iv,msg]=value.split('.');return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(iv)},sessionKey,bytes(msg))));}
    async function io(path,method='GET',body){const res=await fetch(db+'/'+path+'.json',{method,cache:'no-store',body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(8500)});if(!res.ok)throw Error('수업 연결 실패');return res.json();}
    function peer(){return new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});}
    async function description(pc,desc){await pc.setLocalDescription(desc);if(pc.iceGatheringState!=='complete')await Promise.race([new Promise(ok=>pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete')ok()})),wait(2800)]);return pc.localDescription.toJSON();}
    const prefix='exchangeRate:'+room.id+':', host=local(prefix),links=new Map(),handling=new Set();
    let state={},players={};
    if(isHost){
      const send=(dc,obj)=>{if(dc.readyState==='open')dc.send(JSON.stringify(obj));};
      function snapshot(dc,id){const roster={};for(const [key,p] of Object.entries(players))roster[key]=key===id?p:{name:p.name,score:EX.total(p,state.hist||{})};send(dc,{state,players:roster});}
      const broadcast=()=>links.forEach((dc,id)=>snapshot(dc,id));
      host.onState(s=>{state=s;broadcast()});host.onPlayers(a=>{players=a;broadcast()});
      async function offer(ticket,value){
        if(handling.has(ticket)||!/^[\w-]{16}$/.test(ticket))return;
        handling.add(ticket);let pc;
        try{
          const req=await unpack(value);
          if(Math.abs(Date.now()-req.at)>65000)return;
          pc=peer();const timer=setTimeout(()=>{if(pc.connectionState!=='connected')pc.close()},30000);
          pc.ondatachannel=({channel:dc})=>{
            let id;
            dc.onclose=()=>{if(links.get(id)===dc)links.delete(id);pc.close()};
            dc.onmessage=async e=>{
              if(typeof e.data!=='string'||e.data.length>5000)return;
              let msg;try{msg=JSON.parse(e.data)}catch{return}
              if(!id){
                if(!/^[\w-]{43}$/.test(msg.token||''))return;
                id='p_'+b64(await crypto.subtle.digest('SHA-256',enc.encode(msg.token)));links.get(id)?.close();links.set(id,dc);send(dc,{id});snapshot(dc,id);return;
              }
              if(!Number.isSafeInteger(msg.seq))return;
              let patch=null;const player=players[id],r=state.round||1,phase=state.phase||'lobby',old=player?.r?.[r]||{},p=msg.value;
              if(!player&&typeof p?.name==='string'&&p.name.trim().length>=2)patch={name:p.name.trim().slice(0,30),t:Date.now()};
              else if(player&&p?.r?.[r]){
                const v=p.r[r];let change;
                if(phase==='play'){
                  if(!old.c&&Number.isInteger(v.c)&&EX.cById(v.c))change={c:v.c};
                }
                if(change)patch={r:{[r]:change}};
              }
              if(patch)await host.setPlayer(id,patch);
              send(dc,{ack:msg.seq});
            };
          };
          await pc.setRemoteDescription(req.sdp);
          const sdp=await description(pc,await pc.createAnswer());
          const payload=JSON.stringify([ticket,sdp]);
          await io('a/'+ticket,'PUT',await seal({payload,sig:b64(await crypto.subtle.sign(sign,sigKey,enc.encode(payload)))}));
          setTimeout(()=>io('a/'+ticket,'DELETE').catch(()=>{}),45000);
        }catch{pc?.close()}finally{await io('q/'+ticket,'DELETE').catch(()=>{});handling.delete(ticket)}
      }
      (async()=>{for(;;){try{const q=await io('q');onStatus?.(true);for(const [id,v] of Object.entries(q||{}))void offer(id,v)}catch{onStatus?.(false)}await wait(1800)}})();
      const url=new URL('index.html',location.href);url.hash=new URLSearchParams({r:room.id,k:room.secret,v:room.pub});
      return {...host,mode:'host',url:url.href};
    }
    const key=prefix+'device',token=localStorage.getItem(key)||rnd(32);localStorage.setItem(key,token);
    const id='p_'+b64(await crypto.subtle.digest('SHA-256',enc.encode(token)));
    let dc,seq=0,ready=false;const pending=new Map(),ss=[],ps=[];
    (async()=>{for(;;){let pc;try{
      const ticket=rnd(12);pc=peer();dc=pc.createDataChannel('classroom');const ch=dc;
      ch.onopen=()=>ch.send(JSON.stringify({token}));
      ch.onmessage=e=>{const m=JSON.parse(e.data);if(m.ack){pending.get(m.ack)?.();pending.delete(m.ack)}if(m.state&&m.players){state=m.state;players=m.players;ready=true;onStatus?.(true);ss.forEach(f=>f(state));ps.forEach(f=>f(players))}};
      const sdp=await description(pc,await pc.createOffer());await io('q/'+ticket,'PUT',await seal({sdp,at:Date.now()}));
      const deadline=Date.now()+22000;
      while(Date.now()<deadline){await wait(900);const raw=await io('a/'+ticket);if(!raw)continue;
        const a=await unpack(raw);if(!await crypto.subtle.verify(sign,sigKey,bytes(a.sig),enc.encode(a.payload)))throw Error();
        const [reply,answer]=JSON.parse(a.payload);if(reply!==ticket)throw Error();await pc.setRemoteDescription(answer);break}
      while(!ready&&Date.now()<deadline)await wait(250);
      while(ready&&ch.readyState==='open'&&!['failed','disconnected','closed'].includes(pc.connectionState))await wait(600);
    }catch{}finally{ready=false;pc?.close();pending.forEach(f=>f());pending.clear();onStatus?.(false)}await wait(1500)}})();
    return {mode:'guest',id,onState(cb){ss.push(cb);cb(state)},onPlayers(cb){ps.push(cb);cb(players)},async getPlayer(){return players[id]},async setPlayer(_,value){if(!ready)return;const n=++seq;await new Promise(done=>{pending.set(n,done);dc.send(JSON.stringify({seq:n,value}));setTimeout(()=>{if(pending.delete(n))done()},5000)})}};
  }
  return {open};
})();
