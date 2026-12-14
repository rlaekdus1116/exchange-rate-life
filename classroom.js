// The teacher owns the class state. Each device exchanges encrypted messages with that host.
window.Classroom = (() => {
  const base = 'https://marketgo-80ab5-default-rtdb.firebaseio.com/rooms/exlife_v3_';
  const enc = new TextEncoder(), dec = new TextDecoder();
  const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
  const bytes = s => Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
  const random = n => b64(crypto.getRandomValues(new Uint8Array(n)));
  const ec = {name:'ECDH',namedCurve:'P-256'};
  // 구형 아이패드(iOS 15 이하)에는 AbortSignal.timeout이 없어 모든 통신이 실패했다.
  const timeout = ms => { if (AbortSignal.timeout) return AbortSignal.timeout(ms); const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal; };
  async function identity(key) {
    let saved=JSON.parse(localStorage.getItem(key)||'null');
    if(!saved){
      const pair=await crypto.subtle.generateKey(ec,true,['deriveKey']);
      saved={id:random(16),pub:b64(await crypto.subtle.exportKey('raw',pair.publicKey)),privateKey:await crypto.subtle.exportKey('jwk',pair.privateKey)};
      localStorage.setItem(key,JSON.stringify(saved));
    }
    return {...saved,key:await crypto.subtle.importKey('jwk',saved.privateKey,ec,false,['deriveKey'])};
  }
  async function open(local,onStatus,isHost) {
    const args=new URLSearchParams(location.hash.slice(1));
    if(!isHost&&!args.has('r'))return local('exchangeRateDemo:');
    const classId=new URLSearchParams(location.search).get('class')||'default';
    const C=window.CLASS||{},self=await identity(isHost?'exlife.host.v3:'+(C.ns?C.ns+':':'')+classId:'exlife.device.v3');
    const room=isHost?self.id:args.get('r');
    if(!/^[\w-]{22}$/.test(room))throw Error('잘못된 수업 주소');
    const url=base+room, cache=new Map(), prefix='exlife.v3:'+room+':';
    async function channel(pub){
      if(!/^[\w-]{87}$/.test(pub))throw Error('잘못된 기기');
      if(!cache.has(pub)){
        const other=await crypto.subtle.importKey('raw',bytes(pub),ec,false,[]);
        cache.set(pub,await crypto.subtle.deriveKey({name:'ECDH',public:other},self.key,{name:'AES-GCM',length:256},false,['encrypt','decrypt']));
      }
      return cache.get(pub);
    }
    async function encode(key,label,data){
      const iv=crypto.getRandomValues(new Uint8Array(12));
      return b64(iv)+'.'+b64(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(room+label)},key,enc.encode(JSON.stringify(data))));
    }
    async function decode(key,label,data){
      const [iv,msg]=data.split('.');
      return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(iv),additionalData:enc.encode(room+label)},key,bytes(msg))));
    }
    // Firebase 실시간 스트림(EventSource)으로 바뀌면 바로 깨운다. 스트림이 안 되는 기기는 짧은 주기로 확인한다.
    // 바쁜 동안(전송 중) 들어온 깨우기 신호도 놓치지 않는다: poked가 남아 있으면 쉬지 않고 바로 다시 돈다(예전엔 최대 3초 늦었다)
    // 깨우기 신호 묶음: 보내는 일과 받는 일을 따로 깨운다(받는 중이라도 선생님이 누른 건 바로 보낸다)
    const waker=()=>{let kick=null,poked=false;return {nap:ms=>new Promise(done=>{if(poked){poked=false;return done()}const t=setTimeout(()=>{kick=null;done()},ms);kick=()=>{clearTimeout(t);kick=null;poked=false;done()}}),poke:()=>{poked=true;kick?.()}}};
    const W=waker(),P=waker(),nap=W.nap,poke=W.poke;
    let live=false;
    // onData: 스트림이 새 값을 직접 실어 오면 다시 받으러 가지 않고 바로 쓴다(왕복 한 번 절약)
    function stream(path,onData){
      if(!window.EventSource)return;
      try{const es=new EventSource(url+'/'+path+'.json');
        const wake=e=>{live=true;if(onData)try{const d=JSON.parse(e.data);if(d&&d.path==='/'&&typeof d.data==='string')onData(d.data)}catch{}poke()};
        es.addEventListener('put',wake);es.addEventListener('patch',wake);
        es.onerror=()=>{live=false};
      }catch{}
    }
    async function io(path,method='GET',value){
      const res=await fetch(url+'/'+path+'.json',{method,cache:'no-store',body:value===undefined?undefined:JSON.stringify(value),signal:timeout(7000)});
      if(!res.ok)throw Error('연결 실패');return res.json();
    }
    if(isHost){
      const store=local(prefix),peers=new Set(),ack=new Map(),epoch=random(8);
      let state={},players={},version=0,lastBeat=0,busyLoop=false;
      const sent=new Map();
      store.onState(s=>{state=s;version++;P.poke()});store.onPlayers(a=>{players=a;version++;P.poke()});
      stream('in');
      function snapshot(id){
        const roster={};
        for(const [k,p] of Object.entries(players))roster[k]=k===id?p:{name:p.name,currentChoice:p.r?.[state.round||1]?.c||null,score:C.score?C.score(k,p,state):EX.balance(k,p,state)};
        return {state,players:roster,ack:ack.get(id),epoch,version,at:Date.now()};
      }
      async function receive(ticket,packet){
        if(!/^[\w-]{16}$/.test(ticket))return;
        try{
          const pub=packet.pub,id='p_'+pub,key=await channel(pub);
          const msg=await decode(key,'request/'+ticket,packet.body);
          // 기기 시계는 학교 태블릿마다 다르므로 시각 차이로 거르지 않는다. 같은 요청이 다시 와도 결과가 같다(이름·선택·기부 모두 한 번만 반영).
          if(!Number.isFinite(msg.at))return;
          peers.add(pub);ack.set(id,ticket);sent.delete(pub);
          const p=msg.value,existing=players[id],r=state.round||1;
          if(!existing&&typeof p?.name==='string'&&p.name.trim().length>=2){
            const taken=new Set(Object.values(players).map(x=>x.name));
            const base=p.name.trim().slice(0,28);let name=base,n=2;
            while(taken.has(name))name=base+n++;
            await store.setPlayer(id,{name,t:Date.now()});
          }
          else if(existing&&C.receive)await C.receive({id,p,existing,state,players,store});
          else if(existing&&state.phase==='clue'&&state.clue?.items&&!state.clue.shown&&p?.clue){
            const k=state.clue.i||0,it=state.clue.items[k],v=p.clue[k];
            if(it&&existing.clue?.[k]==null&&it.opts.includes(v))await store.setPlayer(id,{clue:{[k]:v}});
          }
          else if(existing&&p?.gift&&!['news','compare','clue'].includes(state.phase)){
            const g=p.gift;
            if(/^[\w-]{16,60}$/.test(g.key||'')&&!state.gifts?.[g.key]&&players[g.to]&&g.to!==id&&Number.isSafeInteger(g.amount)&&g.amount>0&&g.amount<=EX.balance(id,existing,state))
              await store.setState({gifts:{[g.key]:{from:id,to:g.to,amount:g.amount,round:r,at:Date.now()}}});
          }
          else if(existing&&state.phase==='news'&&state.hist?.[r]?.revealed===false&&!existing.r?.[r]?.g&&['up','down'].includes(p?.r?.[r]?.g))
            await store.setPlayer(id,{r:{[r]:{g:p.r[r].g}}});
          else if(existing&&state.phase==='news'&&state.hist?.[r]?.revealed===true&&!state.lives&&!state.hist?.[r]?.moneyShown&&r<=EX.MAX_ROUNDS&&(r===1||existing.r?.[r]?.c)&&existing.r?.[r]?.ad==null&&['good','bad'].includes(p?.r?.[r]?.ad))
            await store.setPlayer(id,{r:{[r]:{ad:p.r[r].ad}}});
          else if(existing&&state.phase==='news'&&state.hist?.[r]?.revealed===true&&!state.lives&&r<=EX.MAX_ROUNDS&&(r===1||existing.r?.[r]?.c)&&existing.r?.[r]?.money==null&&Number.isSafeInteger(p?.r?.[r]?.money)&&p.r[r].money>=0)
            {const task=EX.moneyTask(EX.cById(existing.r?.[r]?.c),r),dir=state.hist?.[r]?.dir;
             await store.setPlayer(id,{r:{[r]:{money:p.r[r].money,mok:!!task&&!!dir&&p.r[r].money===EX.moneyAnswer(task,dir,r)}}});}
          else if(existing&&state.phase==='news'&&state.hist?.[r]?.sort==='open'&&!existing.r?.[r]?.s&&p?.r?.[r]?.s&&typeof p.r[r].s==='object'){
            const pick={};for(const c of EX.CHARS){const v=p.r[r].s[c.id];if(v==='good'||v==='bad')pick[c.id]=v}
            if(Object.keys(pick).length)await store.setPlayer(id,{r:{[r]:{s:pick}}});
          }
          else if(existing&&state.phase==='play'&&!state.pick?.done&&!existing.r?.[r]?.c&&Number.isInteger(p?.r?.[r]?.c)&&EX.cById(p.r[r].c))
            {const m=p.r[r].m,ok=m&&Array.isArray(m.a)&&m.a.length===3&&m.a.every(x=>EX.cById(x))&&m.a.includes(p.r[r].c)&&m.a.includes(m.f)&&m.a.includes(m.o)&&typeof m.sw==='boolean';
             await store.setPlayer(id,{r:{[r]:ok&&r>EX.MAX_ROUNDS?{c:p.r[r].c,m:{a:m.a,f:m.f,o:m.o,sw:m.sw}}:{c:p.r[r].c}}});}
        }catch{/* Ignore malformed or stale messages. */}
      }
      // 바뀐 화면을 학생마다 보내고, 다 보냈으면 작은 표시(out/_tick)를 바꾼다 → 학생 기기는 이 표시만 자주 확인
      async function pushAll(){
        if(Date.now()-lastBeat>18000){sent.clear();lastBeat=Date.now()}
        // 학생 수만큼 따로 보내면(브라우저는 한 번에 6개쯤만 보냄) 25명이면 몇 바퀴를 돌아 3초 넘게 걸렸다 → 한 번에 묶어 보낸다
        const rev=version,batch={};
        await Promise.all([...peers].filter(pub=>sent.get(pub)!==rev).map(async pub=>{batch[pub]=await encode(await channel(pub),'response',snapshot('p_'+pub))}));
        const pubs=Object.keys(batch);if(!pubs.length)return;
        batch._tick=epoch+'.'+rev;
        await io('out','PATCH',batch);pubs.forEach(pub=>sent.set(pub,rev));
      }
      // 보내기 줄: 화면이 바뀌면 받기 줄을 기다리지 않고 바로 보낸다
      (async()=>{for(;;){try{await pushAll()}catch{onStatus?.(false)}await P.nap(400)}})();
      (async()=>{for(;;){
        try{
          const inbox=await io('in');onStatus?.(true);
          const tickets=Object.entries(inbox||{});
          for(const [ticket,packet] of tickets)await receive(ticket,packet);
          // 받은 요청은 한 번에 지운다(하나씩 지우면 학생이 많을 때 입장이 몇 초씩 늦어졌다).
          if(tickets.length)await io('in','PATCH',Object.fromEntries(tickets.map(([t])=>[t,null]))).catch(()=>{});
          busyLoop=tickets.length>0;if(busyLoop)P.poke();   // 받은 답의 결과도 바로
        }catch{onStatus?.(false)}await nap(busyLoop?100:300);   // 스트림이 막힌 학교망에서도 0.3초마다 확인
      }})();
      const join=new URL(C.join||'index.html',location.href);join.hash=new URLSearchParams({r:room,v:self.pub});
      return {...store,mode:'host',url:join.href,clock:()=>Date.now()};
    }
    const key=await channel(args.get('v')),id='p_'+self.pub,ss=[],ps=[],pending=new Map();
    let state={},players={},stamp='',nextHello=0,seen=0,heard=0,epoch='',skew=0;
    async function send(value){
      const ticket=random(12),body=await encode(key,'request/'+ticket,{value,at:Date.now()});
      await io('in/'+ticket,'PUT',{pub:self.pub,body});return ticket;
    }
    let taking='';
    async function take(raw){
      if(!raw||raw===stamp||raw===taking)return;taking=raw;
      try{
        const m=await decode(key,'response',raw);
        // 교사 시계 기준으로 새 소식만 받는다(학생 기기 시계와 비교하지 않음). 교사 화면을 새로 열면 epoch가 바뀐다.
        if(m.epoch!==epoch||m.at>=seen){
          state=m.state;players=m.players;seen=m.at;epoch=m.epoch;stamp=raw;heard=Date.now();skew=m.at-Date.now();
          if(m.ack&&pending.has(m.ack)){pending.get(m.ack)();pending.delete(m.ack)}
          ss.forEach(f=>f(state));ps.forEach(f=>f(players));
        }
      }finally{if(taking===raw)taking=''}
    }
    stream('out/'+self.pub,raw=>take(raw).catch(()=>{}));
    // 큰 화면 데이터는 바뀌었을 때만 받는다: 작은 표시(out/_tick)를 0.3초마다 보고, 바뀌면 그때 받는다
    let tick,lastFull=0;
    (async()=>{for(;;){
      try{
        if(Date.now()>nextHello&&!pending.size){await send(null);nextHello=Date.now()+25000}
        let t=null;try{t=await io('out/_tick')}catch{}
        const due=t==null?Date.now()-lastFull>700:(t!==tick||Date.now()-lastFull>5000);   // 표시가 없으면(옛 교사 화면) 0.7초마다 통째로
        if(due||pending.size||!heard){tick=t;lastFull=Date.now();await take(await io('out/'+self.pub))}
        onStatus?.(Date.now()-heard<42000);
      }catch{onStatus?.(false)}await nap(pending.size||!heard?150:220);
    }})();
    return {mode:'guest',id,clock:()=>Date.now()+skew,onState(cb){ss.push(cb);cb(state)},onPlayers(cb){ps.push(cb);cb(players)},async setPlayer(_,value){
      try{const t=await send(value);await new Promise(done=>{pending.set(t,done);setTimeout(()=>{if(pending.delete(t))done()},9000)})}catch{onStatus?.(false)}
    }};
  }
  return {open};
})();
