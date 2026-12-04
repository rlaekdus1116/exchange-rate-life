(async()=>{
  const X=window.EX, teacher=location.pathname.endsWith('/teacher.html'), guest=location.hash.startsWith('#r=');
  const app=document.querySelector('#app'),dialog=document.querySelector('#dialog'),esc=X.esc;
  const names=['미국 유학생','가족에게 송금하는 노동자','미국 주식 투자자','스마트폰 수입업자','달러 대출을 갚는 사람','스마트폰 수출업자','미국에서 일하는 개발자','한국 주식 투자자'];
  const expanded=()=>Boolean(document.fullscreenElement||document.webkitFullscreenElement||document.body.classList.contains('expanded'));
  const title=c=>names[c.id-1],fan=()=>'<div class="fan" aria-hidden="true">'+Array.from({length:17},(_,i)=>'<i style="--i:'+i+';--angle:'+((i-8)*4.7)+'deg"></i>').join('')+'</div>';
  let store,state={},players={},connected=false,busy=false,last='',scheduled=false,qrCanvas;
  const round=()=>state.round||1,phase=()=>state.phase||'lobby',hist=()=>state.hist||{},myId=()=>store?.id||'demo',my=()=>players[myId()],choice=(p,r=round())=>X.cById(p?.r?.[r]?.c);
  const standings=()=>Object.entries(players).map(([id,p])=>({id,p,score:p.score??X.balance(id,p,state)})).sort((a,b)=>b.score-a.score||a.p.name.localeCompare(b.p.name,'ko'));
  const classes=()=>JSON.parse(localStorage.getItem('exlife.classes')||'{"default":"기본 반"}');
  const classId=new URLSearchParams(location.search).get('class')||'default';
  const className=()=>classes()[classId]||'기본 반';
  const button=(action,label,off=false)=>'<button class="control" data-action="'+action+'" '+(off?'disabled':'')+'>'+label+'</button>';
  function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(()=>{scheduled=false;if(store)render()})}}
  function card(c,active){
    const tag=active?'button':'article';
    return '<'+tag+' class="case" style="--i:'+(c.id-1)+';--dx:'+((4-c.id)*12)+'vw" '+(active?'data-card="'+c.id+'"':'')+'><img src="'+c.img+'" alt=""><span><b>'+title(c)+'</b><small>'+esc(c.task)+'</small></span></'+tag+'>';
  }
  const deck=active=>'<div class="spread cases">'+X.CHARS.map(c=>card(c,active)).join('')+'</div>';
  function entry(){
    return '<section class="portal"><div><h1>환율<br>인생게임</h1><p>하나의 환율, 여덟 가지 인생.</p><form class="controls" id="entry"><input class="name" id="nm" required minlength="2" maxlength="30" placeholder="두 글자 이상 별명" aria-label="별명"><button class="btn" '+(guest&&!connected?'disabled':'')+'>'+(guest?(connected?'수업 입장':'교사 화면에 연결 중…'):'카드 체험하기')+'</button></form></div>'+fan()+'</section>';
  }
  function result(c,n){
    if(!c)return '<section class="stage"><h2>이번 회차에 선택한 사례가 없어</h2></section>';
    const after=n&&X.RATE[n.dir],success=n&&X.outcome({c:c.id},n)==='win';
    return '<section class="resultScene"><img src="'+c.img+'" alt="'+title(c)+'"><div><small>'+round()+'회차 · '+(n?'결과 발표':'선택한 인생')+'</small><h2>'+title(c)+'</h2><p>'+esc(c.sit)+'</p>'+(n?'<p>1달러 = '+X.comma(after)+'원 · 환율 '+(n.dir==='up'?'상승':'하락')+'</p><b class="delta">'+esc(c.what)+'<br>'+esc(c.fmt(c.f(X.BASE)))+' → '+esc(c.fmt(c.f(after)))+'</b><p>'+(success?'유리해졌어 · 성공 +'+X.roundScore({c:c.id},n,round())+'점':'불리해졌어 · 이번 회차 0점')+'</p>':'<p>발표 전 기준 · 1달러 = 1,000원</p><b class="delta">'+esc(c.what)+'<br>'+esc(c.fmt(c.f(X.BASE)))+'</b><p>'+(guest?'선생님의 환율 발표를 기다려.':button('announce','환율 결과 발표'))+'</p>')+'</div></section>';
  }
  function spotlight(n,controls){
    const i=state.focus||0, c=X.cById(i),rate=X.RATE[n.dir];
    const waiting='<p>발표 전 기준 1달러 = 1,000원</p><h2>1달러 = '+X.comma(rate)+'원</h2><p>'+esc(X.NEWS[n.dir][n.idx].why)+'</p>';
    const next=controls?(i<8?button('reveal',i?'다음 인생 공개':'첫 번째 인생 공개'):button('next',round()<3?'다음 회차 시작':'최종 순위 발표')):'';
    if(!c)return '<div class="panel"><section class="news '+n.dir+'"><small>환율 속보 · '+(n.dir==='up'?'상승':'하락')+'</small><h2>'+esc(X.NEWS[n.dir][n.idx].t)+'</h2>'+waiting+'</section><p>선생님이 첫 번째 인생을 공개할 차례야.</p>'+next+'</div>';
    const selected=Object.values(players).filter(p=>(p.r?.[round()]?.c??p.currentChoice)===c.id);
    const tags=selected.map(p=>'<strong>'+esc(p.name)+'</strong>').join('');
    const favorable=c.upGood===(n.dir==='up');
    return '<section class="selectionBanner"><b>이 인생을 선택한 학생 · '+selected.length+'명</b><div>'+ (tags||'선택한 학생 없음')+'</div></section><section class="resultScene review"><img src="'+c.img+'" alt="'+title(c)+'"><div><small>'+i+' / 8 · '+round()+'회차</small><h2>'+title(c)+'</h2><p>'+esc(c.sit)+'</p><p>환율 '+(n.dir==='up'?'상승':'하락')+' · 1달러 = '+X.comma(rate)+'원</p><b class="delta">'+esc(c.what)+'<br>'+esc(c.fmt(c.f(X.BASE)))+' → '+esc(c.fmt(c.f(rate)))+'</b><p>'+(favorable?'유리해졌어 · +'+X.roundScore({c:i},n,round())+'점':'불리해졌어 · 0점')+'</p><div class="toolbar">'+(controls&&i>1?button('previous','이전 인생'):'')+next+'</div></div></section>';
  }
  function student(){
    if(!my())return entry();
    const c=choice(my()),n=hist()[round()],ph=phase(),total=X.balance(myId(),my(),state);
    const header='<header class="barline"><b>'+esc(my().name)+' · '+round()+'회차</b><span>'+(!connected&&guest?'재연결 중 · ':'')+'누적 '+total+'점</span>'+(guest?button('donate','기부하기'):'')+'</header>';
    if(ph==='lobby')return header+'<section class="portal"><div><h1>입장 완료</h1><p>선생님이 시작하면 인생 카드가 펼쳐져.</p></div>'+fan()+'</section>';
    if(ph==='final'){const rank=1+standings().filter(x=>x.score>total).length;return header+'<section class="stage"><h2>'+rank+'위 · '+total+'점</h2><p>내가 살아 본 인생</p><div class="result-list">'+[1,2,3].map(r=>{const a=choice(my(),r);return a?'<article><img src="'+a.img+'" alt=""><div>'+r+'회차 · '+title(a)+'<small>+'+X.roundScore({c:a.id},hist()[r],r)+'점</small></div></article>':''}).join('')+'</div>'+(!guest?button('reset','다시 체험하기'):'')+'</section>'}
    if(!c&&ph==='play')return header+'<section class="stage"><h2>당신의 인생을 선택하세요</h2><p>이번 회차에 살아 볼 사례 한 장을 골라.</p>'+deck(true)+'</section>';
    if(n&&ph==='news')return header+spotlight(n,!guest);
    return header+result(c,null);
  }
  function board(){
    const rows=standings();let rank=0,previous;
    return '<aside class="scores"><h2>실시간 순위</h2><ol>'+rows.map((x,i)=>{if(x.score!==previous){rank=i+1;previous=x.score}return '<li><span>'+rank+'위</span><span>'+esc(x.p.name)+'</span><b>'+x.score+'점</b></li>'}).join('')+'</ol>'+(!rows.length?'학생 입장을 기다리는 중':'')+'</aside>';
  }
  function teacherView(){
    const ph=phase(),r=round(),n=hist()[r],picked=Object.values(players).filter(p=>choice(p)).length;
    let main='';
    if(ph==='lobby')main='<section class="hosthero"><div><h2>환율 인생게임</h2><p>재입장 QR을 눌러 크게 보여 주세요.</p>'+button('start','1회차 시작')+'</div>'+fan()+'</section>';
    else if(ph==='play')main='<h2>당신의 인생을 선택하세요</h2><p>'+picked+' / '+Object.keys(players).length+'명 선택 완료</p>'+button('announce','환율 결과 발표',busy)+deck(false);
    else if(ph==='news'&&n)main=spotlight(n,true);
    else main='<div class="hosthero"><div><h2>최종 순위</h2><p>세 번의 인생 선택이 끝났습니다.</p>'+button('reset','새 수업 시작')+'</div>'+fan()+'</div>';
    return '<header class="barline"><h1>환율 인생게임</h1><div class="toolbar">'+button('classes',esc(className())+' · 반 선택')+'<span>'+r+'회차 · '+(connected?'입장 연결됨':'입장 연결 확인 중')+'</span>'+button('export','기록 CSV')+button('fullscreen',expanded()?'전체화면 종료':'전체화면')+'</div></header><div class="hostGrid"><section class="panel">'+main+'</section>'+board()+'</div>';
  }
  function qr(size){
    if(!qrCanvas){const q=new QRCode(0,1);q.addData(store.url);q.make();const n=q.getModuleCount(),c=document.createElement('canvas');c.width=c.height=(n+8)*5;const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#082727';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))ctx.fillRect((x+4)*5,(y+4)*5,5,5);qrCanvas=c}const c=document.createElement('canvas');c.width=c.height=qrCanvas.width;c.getContext('2d').drawImage(qrCanvas,0,0);c.style.maxWidth=size+'px';return c;
  }
  function render(){
    const h=teacher?teacherView():'<nav class="studentFull">'+button('fullscreen',expanded()?'전체화면 종료':'전체화면')+'</nav>'+student();
    if(h!==last){const name=document.querySelector('#nm')?.value||'';app.innerHTML=h;last=h;if(name&&document.querySelector('#nm'))document.querySelector('#nm').value=name;}
    if(teacher&&!document.querySelector('.qrsmall')){const b=document.createElement('button');b.className='qrsmall';b.dataset.action='qr';b.append(qr(100),'재입장 QR · 확대');document.body.append(b)}
  }
  const archives=()=>JSON.parse(localStorage.getItem('exlife.archive:'+classId)||'[]');
  function csv(archive){const quote=s=>'"'+String(s).replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"';const savedState=archive?.state||state,savedPlayers=archive?.players||players;const rankedRows=Object.entries(savedPlayers).map(([id,p])=>({p,score:X.balance(id,p,savedState)})).sort((a,b)=>b.score-a.score);const rows=[['반','별명','1회차 사례','점수','2회차 사례','점수','3회차 사례','점수','총점'],...rankedRows.map(({p,score})=>[className(),p.name,...[1,2,3].flatMap(r=>[choice(p,r)?title(choice(p,r)):'',X.roundScore(p.r?.[r],savedState.hist?.[r],r)]),score])];rows.push([],['기부 회차','보낸 학생','받은 학생','점수']);
    for(const g of Object.values(savedState.gifts||{}))rows.push([g.round,savedPlayers[g.from]?.name||'',savedPlayers[g.to]?.name||'',g.amount]);
    const url=URL.createObjectURL(new Blob(['\uFEFF'+rows.map(row=>row.map(quote).join(',')).join('\r\n')],{type:'text/csv'}));const a=document.createElement('a');a.href=url;a.download=className()+'_환율인생게임.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
  document.addEventListener('submit',async e=>{if(e.target.id==='newClass'&&teacher){
      e.preventDefault();const label=e.target.elements.label.value.trim();if(!label)return;
      const list=classes();let key=Object.keys(list).find(k=>list[k]===label);
      if(!key){key=crypto.randomUUID();list[key]=label;localStorage.setItem('exlife.classes',JSON.stringify(list))}
      location.search='?class='+encodeURIComponent(key);return;
    }
    if(e.target.id==='giftForm'&&guest){
      e.preventDefault();const form=e.target,to=form.elements.who.value,amount=Number(form.elements.amount.value);
      if(!players[to]||to===myId()||!Number.isSafeInteger(amount)||amount<1||amount>X.balance(myId(),my(),state))return;
      form.querySelector('button').disabled=true;
      const key=form.dataset.key||crypto.randomUUID();form.dataset.key=key;
      await store.setPlayer(myId(),{gift:{key,to,amount}});
      dialog.innerHTML='<p>'+(state.gifts?.[key]?esc(players[to].name)+'에게 '+amount+'점을 보냈어.':'전송을 확인하지 못했어. 기부 내역과 남은 점수를 확인해 줘.')+'</p>'+button('close','닫기');return;
    }
    if(e.target.id!=='entry')return;e.preventDefault();const name=document.querySelector('#nm').value.trim();if(name.length<2)return;if(!guest&&phase()==='lobby')await store.putState({phase:'play',round:1});await store.setPlayer(myId(),{name,t:Date.now()});schedule()});
  document.addEventListener('click',async e=>{
    const c=e.target.closest('[data-card]'),action=e.target.closest('[data-action]')?.dataset.action;
    if(c&&!busy&&phase()==='play'&&!choice(my())){busy=true;try{X.Snd.flip();await store.setPlayer(myId(),{r:{[round()]:{c:Number(c.dataset.card)}}})}finally{busy=false;schedule()}return}
    if(action==='classes'&&teacher){
      dialog.innerHTML='<h2>반별 수업 기록</h2><div class="classList">'+Object.entries(classes()).map(([key,label])=>'<a class="control" href="?class='+encodeURIComponent(key)+'">'+esc(label)+'</a>').join('')+'</div><form id="newClass"><label>새 반 이름 <input name="label" required maxlength="28" placeholder="예: 3학년 1반"></label><button class="control">반 만들기</button></form>'+'<h3>'+esc(className())+' · 이전 수업</h3>'+archives().map((a,i)=>'<button class="control" data-history="'+i+'">'+esc(new Date(a.at).toLocaleString('ko-KR'))+' CSV</button>').join(' ')+button('close','닫기');dialog.showModal();return;
    }
    const past=e.target.closest('[data-history]');if(teacher&&past){const a=archives()[Number(past.dataset.history)];if(a)csv(a);return}
    if(action==='donate'&&guest){
      const targets=standings().filter(x=>x.id!==myId()),balance=X.balance(myId(),my(),state);
      dialog.innerHTML='<h2>친구에게 점수 기부</h2><p>보유 '+balance+'점</p>'+(targets.length&&balance>0?'<form id="giftForm"><label>받는 친구 <select name="who">'+targets.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.p.name)+'</option>').join('')+'</select></label><label>기부 점수 <input type="number" name="amount" min="1" max="'+balance+'" step="1" required value="'+Math.min(100,balance)+'"></label><button class="control">선택한 친구에게 보내기</button></form>':'<p>같은 반 친구와 기부할 점수가 있으면 보낼 수 있어.</p>')+button('close','닫기');dialog.showModal();return;
    }
    if(action==='close'){dialog.close();return}
    if(action==='qr'){dialog.innerHTML='<h2>학생 입장 · 재접속</h2><div id="code"></div><p><a class="control" target="_blank" rel="noopener" href="'+esc(store.url)+'">학생 화면 열기</a> '+button('close','닫기')+'</p>';dialog.querySelector('#code').append(qr(440));dialog.showModal();return}
    if(action==='fullscreen'){
      const root=document.documentElement;
      if(document.body.classList.contains('expanded'))document.body.classList.remove('expanded');
      else if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
      else try{await (root.requestFullscreen||root.webkitRequestFullscreen).call(root)}catch{document.body.classList.add('expanded')}
      schedule();return;
    }
    if(action==='export'){csv();return}
    if(guest||busy)return;
    if(action==='start')await store.setState({phase:'play',round:1});
    if(action==='announce'&&phase()==='play'&&!hist()[round()]){busy=true;try{const dir=Math.random()<.5?'up':'down';const pool=X.NEWS[dir];await store.setState({phase:'news',focus:0,hist:{[round()]:{dir,idx:Math.floor(Math.random()*pool.length),opened:{}}}});X.Snd.ding()}finally{busy=false;schedule()}}
    if(action==='reveal'&&phase()==='news'&&(state.focus||0)<8){
      const i=(state.focus||0)+1;await store.setState({focus:i,hist:{[round()]:{opened:{[i]:true}}}});X.Snd.flip();
    }
    if(action==='previous'&&phase()==='news'&&state.focus>1)await store.setState({focus:state.focus-1});
    if(action==='next'&&phase()==='news'&&state.focus===8)await store.setState(round()<3?{phase:'play',round:round()+1}:{phase:'final'});
    if(action==='reset'&&(!teacher||confirm('이 수업을 반별 기록에 저장하고 새 수업을 시작할까요?'))){if(teacher&&Object.keys(players).length)localStorage.setItem('exlife.archive:'+classId,JSON.stringify([{at:Date.now(),state,players},...archives()]));await store.clearPlayers();await store.putState({phase:'lobby',round:1})}
  });
  document.addEventListener('fullscreenchange',schedule);
  try{store=await X.makeStore(ok=>{connected=ok;schedule()},teacher);store.onState(s=>{state=s;schedule()});store.onPlayers(a=>{players=a;schedule()});render()}catch{app.textContent='수업을 열지 못했어. 같은 브라우저에서 재입장 QR을 다시 열어 줘.'}
})();
