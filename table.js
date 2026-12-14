(async()=>{
  const X=window.EX, teacher=location.pathname.endsWith('/teacher.html'), guest=location.hash.startsWith('#r=');
  const app=document.querySelector('#app'),dialog=document.querySelector('#dialog'),esc=X.esc;
  const expanded=()=>Boolean(document.fullscreenElement||document.webkitFullscreenElement||document.body.classList.contains('expanded'));
  const title=c=>esc(c.label||c.name);
  const t0=Date.now();let joining=false,store,state={},players={},connected=false,busy=false,last='',scheduled=false,qrCanvas;
  const round=()=>state.round||1,phase=()=>state.phase||'lobby',hist=()=>state.hist||{},myId=()=>store?.id||'demo',my=()=>players[myId()],choice=(p,r=round())=>X.cById(p?.r?.[r]?.c);
  const standings=()=>Object.entries(players).map(([id,p])=>({id,p,score:p.score??X.balance(id,p,state)})).sort((a,b)=>b.score-a.score||a.p.name.localeCompare(b.p.name,'ko'));
  const classes=()=>{try{return JSON.parse(localStorage.getItem('exlife.classes')||'null')||{default:'기본 반'}}catch{return {default:'기본 반'}}};
  const fate=r=>r===X.MAX_ROUNDS?'<em class="fateBadge">마지막 속보!</em>':r>X.ROUNDS?'<em class="fateBadge">보너스 '+r+'회차!</em>':'';
  const newsOf=n=>(X.NEWS[n?.dir]||[])[n?.idx]||{t:'달러 값이 움직였다!',why:''};
  const classId=new URLSearchParams(location.search).get('class')||'default';
  const className=()=>classes()[classId]||'기본 반';
  const glyphs={
    start:'M6 3l12 7-12 7z',fullscreen:'M3 8V3h5m4 0h5v5m0 4v5h-5m-4 0H3v-5',
    classes:'M2 4h6l2 2h8v10H2z',export:'M10 2v10m-4-4 4 4 4-4M3 14v3h14v-3',
    bgm:'M8 14V5l8-2v10m-8 1c0 3-5 4-5 1s5-4 5-1m8-1c0 3-5 4-5 1s5-4 5-1',
    donate:'M2 11l5-2 4 1h3q2 0 1 2l-4 1m-8 0 5 3h5l5-5',
    close:'M4 4l12 12M16 4 4 16',next:'M3 10h13m-6-6 6 6-6 6',
    book:'M2 4q4-2 8 1 4-3 8-1v12q-4-2-8 0-4-2-8 0zM10 5v11',
    factory:'M2 17V8l5 2V7l5 3V4h3l2 13z',
    travel:'M2 7h16v10H2zM7 7V4h6v3M6 8v8m8-8v8',phone:'M6 2h8q1 0 1 2v12q0 2-1 2H6q-1 0-1-2V4q0-2 1-2zM9 15h2',
    bank:'M2 7l8-5 8 5zM3 17h14M5 9v6m5-6v6m5-6v6',
    ship:'M2 12l8 2 8-2-3 5H6zM5 12V7h10v5M10 7V3',code:'M6 6l-4 4 4 4m8-8 4 4-4 4m-3-11-2 14',
    globe:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0zM2 10h16M10 2q-7 8 0 16 7-8 0-16'
  };
  const roleGlyph=['book','factory','travel','phone','bank','ship','code','globe'];
  const icon=k=>'<svg class="engraving" aria-hidden="true" viewBox="0 0 20 20"><path d="'+glyphs[k]+'"/></svg>';
  const button=(action,label,off=false)=>'<button class="control" data-action="'+action+'" '+(off?'disabled':'')+'>'+(glyphs[action]?icon(action):'')+label+'</button>';
  // 인생 고르기 제한 시간: 교사가 언제든 멈추거나 바로 마감할 수 있다.
  const PICK_MS=90000;
  const now=()=>(store?.clock||Date.now)();
  const playState=n=>({phase:'play',round:n,focus:0,pick:{end:Date.now()+PICK_MS,left:PICK_MS,paused:false,done:false}});
  const pickLeft=()=>{const p=state.pick;if(!p||phase()!=='play')return null;if(p.done)return 0;return Math.max(0,p.paused?p.left:p.end-now())};
  const clockText=ms=>{const t=Math.ceil(ms/1000);return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
  const pickClock=()=>{const l=pickLeft();if(l==null)return '';const p=state.pick;return '<div class="pickClock'+(l<=10000&&!p.done?' hurry':'')+(p.paused&&!p.done?' paused':'')+'"><span data-pickleft>'+(p.done?'시간 끝':clockText(l))+'</span>'+(p.paused&&!p.done?'<small>잠깐 멈춤</small>':'')+'</div>'};
  function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(()=>{scheduled=false;if(store)render()})}}
  // 회차마다 카드 순서를 새로 섞는다(같은 반·같은 회차면 교사·학생 화면 모두 같은 순서)
  function cards(){
    let a=(state.seed||7)+round()*7919;const rnd=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
    const o=X.CHARS.slice();for(let i=o.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[o[i],o[j]]=[o[j],o[i]]}return o;
  }
  function card(c,active,i){
    const tag=active?'button':'article';
    // 교사가 '카드 뒤집기'를 켜면 뒷면만(누가 누군지 화면에 아예 안 실음)
    if(state.blind)return '<'+tag+' class="case back'+(Date.now()-(state.shuf||0)<4000?' shuffling':'')+'" style="--i:'+i+'" '+(active?'aria-label="'+(i+1)+'번 카드 고르기" data-card="'+c.id+'"':'')+'><em class="cardNo" aria-hidden="true">?</em><b class="backNo">'+(i+1)+'</b></'+tag+'>';
    const brave='';   // 보너스는 미리 안 알려 준다(발표 때 깜짝 공개)
    return '<'+tag+' class="case'+(brave?' brave':'')+'" style="--i:'+i+'" '+(active?'aria-label="'+title(c)+' 고르기" data-card="'+c.id+'"':'')+'>'+brave+'<em class="cardNo" aria-hidden="true">?</em><span class="caseWindow"><img src="'+c.img+'" alt=""></span><span class="storyPlate"><b>'+title(c)+'</b><small class="caseBrief">'+esc(X.storyOf(c,round()).brief)+'</small></span></'+tag+'>';
  }
  const deck=active=>'<div class="spread cases">'+cards().map((c,i)=>card(c,active,i)).join('')+'</div>';
  function entry(){
    return '<section class="portal"><div><h1>환율 인생게임</h1><p>하나의 환율, 여덟 가지 인생.</p><form class="controls" id="entry"><input class="name" id="nm" required minlength="2" maxlength="30" placeholder="두 글자 이상 별명" aria-label="별명"><button class="btn" '+(!connected||joining?'disabled':'')+'>'+(joining?'입장 중…':connected?'수업 입장':'교사 화면에 연결 중…')+'</button></form>'+(!connected&&Date.now()-t0>12000?'<p class="connHint">연결이 오래 걸려? 선생님 화면이 켜져 있는지 확인하고, <b>지금 화면에 띄운 QR</b>을 다시 찍어 줘.</p>':'')+'</div>'+lobbyBoard()+'</section>';
  }
  function waiting(text) {
    return '<section class="waiting full"><img class="deckBack" src="img/poster-3.webp" alt=""><div class="waitText"><h2>'+text+'</h2>'+(text.includes('기다려')?'':'<p>선생님 발표를 기다려 줘.</p>')+'</div></section>';
  }
  function playedRounds(s){
    let count=X.ROUNDS;for(let k=X.BONUS_ROUND;k<=X.LAST_ROUND;k++)if(s.round===k||s.hist?.[k])count=k;
    return Array.from({length:count},(_,i)=>i+1);
  }
  const listening=()=>['news','compare'].includes(phase());
  /* ───── 추리판: 망한 사람 1명을 보고, 두 사람 중 대박 난 사람 고르기 ───── */
  const clue=()=>state.clue||{},clueItem=()=>clue().items?.[clue().i||0];
  const dirWord=d=>d==='up'?'환율 상승 ▲':'환율 하락 ▼';
  const clueWhy=it=>{const s=X.cById(it.show),g=X.cById(it.good);return '<b>'+title(s)+'</b>은(는) 달러를 '+(s.upGood?'받아서 원으로 바꾸는':'원으로 사서 내는')+' 사람 → 이 사람이 망했으니 <b>'+dirWord(it.dir)+'</b> → 달러를 '+(g.upGood?'받아서 바꾸는':'사서 내는')+' <b>'+title(g)+'</b> 대박!'};
  const clueFace=(c,extra,attr)=>'<'+(attr?'button type="button"':'div')+' class="clueCard'+extra+'" '+(attr||'')+'><img src="'+c.img+'" alt=""><b>'+title(c)+'</b><small>'+esc(c.role)+'</small></'+(attr?'button':'div')+'>';
  function clueView(host){
    const c=clue(),it=clueItem();if(!it)return waiting('선생님이 추리판을 준비하는 중이야.');
    const k=c.i||0,shown=!!c.shown,all=Object.values(players),mine=host?null:my()?.clue?.[k];
    const cnt=id=>all.filter(p=>p.clue?.[k]===id).length,done=all.filter(p=>p.clue?.[k]!=null).length;
    const head='<div class="clueHead"><span class="tag">추리 '+(k+1)+' / '+c.items.length+'</span><h2>이번 속보는 비밀! 그런데…</h2></div>';
    const lost='<div class="clueLost"><p class="zoneTag">속보 힌트</p><div class="lostWrap">'+clueFace(X.cById(it.show),' lost','')+'<p class="stamp bad">망했대!</p></div><p class="zoneNote">이번 속보에 이 사람은 망했대</p></div>';
    const opt=id=>{const ch=X.cById(id),ok=id===it.good;
      if(shown)return clueFace(ch,ok?' win':' fade','').replace('</div>','<em>'+(ok?'대박':'망함')+(host?' · '+cnt(id)+'명':mine===id?' · 내 선택':'')+'</em></div>');
      if(host)return clueFace(ch,'','');
      return clueFace(ch,mine===id?' on':'',mine==null?'data-clue="'+id+'"':'');};
    const q='<p class="zoneTag pick">'+(shown?'정답 공개':'둘 중에 골라!')+'</p><h3 class="clueQ">'+(shown?'대박 난 사람은?':'그럼 <b>대박 난 사람</b>은 누구?')+'</h3>';
    let tail='';
    if(shown){
      const ok=mine===it.good;
      tail='<p class="clueWhy">'+clueWhy(it)+'</p>'+(host?'':'<p class="clueMine '+(mine==null?'none':ok?'ok':'no')+'">'+(mine==null?'이번엔 못 골랐어':ok?'정답 · '+X.plusMan(X.PTS.clue):'오답 · 정답은 '+title(X.cById(it.good)))+'</p>');
    }else tail=host?'<p class="clueCount">제출 <b>'+done+' / '+all.length+'</b>명</p>':mine!=null?'<p class="clueMine wait">선택 완료</p>':'<p class="clueTip">힌트: 망한 사람은 달러를 받는 사람일까, 내는 사람일까? 맞히면 '+X.plusMan(X.PTS.clue)+'</p>';
    const last=k+1>=c.items.length;
    const tools=host?'<div class="toolbar">'+(shown?(last?button('next','최종 순위 발표'):button('clueNext','다음 추리 ▶')+button('next','여기서 끝내기')):button('clueShow','정답 공개'))+'</div>':'';
    return '<section class="clueStage'+(shown?' shown':'')+'">'+head+'<div class="clueBoard">'+lost+'<i class="clueArrow" aria-hidden="true">➜</i><div class="clueRight">'+q+'<div class="clueOpts">'+it.opts.map(opt).join('<i class="vs">vs</i>')+'</div></div></div>'+tail+tools+'</section>';
  }
  const chosenStudents=id=>Object.values(players).filter(p=>choice(p)?.id===id);
  const opened=id=>Boolean(hist()[round()]?.opened?.[id]);
  const remaining=()=>X.CHARS.filter(c=>chosenStudents(c.id).length&&!opened(c.id)).length;
  function rolePicker(comparing=false){
    const active=comparing?state.compareRole:state.focus;
    return '<section class="rolePicker" aria-label="인생 고르기"><h3>'+(comparing?'어떤 인생을 비교할까?':'어떤 인생을 발표할까?')+'</h3><div>'+cards().map(c=>{
      const count=chosenStudents(c.id).length;
      const status=comparing?'':('<small>'+(opened(c.id)?'발표 끝 ✓':count?'고른 학생 '+count+'명':'아무도 안 고름')+'</small>');
      return '<button type="button" data-role="'+c.id+'" aria-pressed="'+(active===c.id)+'"><img class="rolePortrait" src="'+c.img+'" alt=""><span class="roleText">'+title(c)+status+'</span>'+'</button>';
    }).join('')+'</div></section>';
  }
  function roundComparison(){
    const c = X.cById(state.compareRole);
    const picker = '<h2>환율이 바뀌면 어떻게 될까?</h2>' + rolePicker(true);
    const next = button('third','3회차 시작 · 운명의 속보');
    if(!c) return picker + next;

    const start = c.f(X.BASE);
    const directions = ['up','down'];
    const largest = Math.max(start, ...directions.map(dir => c.f(X.RATE[dir])));
    const bar = (label,value) => `<div class="cmpBar">
      <span>${label}</span>
      <div aria-hidden="true"><i style="width:${100 * value / largest}%"></i></div>
      <b>${esc(c.fmt(value))}</b>
    </div>`;
    const panels = directions.map(dir => {
      const rate = X.RATE[dir];
      const amount = c.f(rate);
      const good = c.upGood === (dir === 'up');
      const difference = c.fmt(Math.abs(amount - start));
      return `<article class="${good ? 'good' : 'bad'}">
        <header><h3>환율이 ${dir === 'up' ? '오르면' : '내리면'}</h3>
          <b>${good ? '유리' : '불리'}</b>
        </header>
        <p class="cmpRate">1달러 = ${X.comma(rate)}원</p>
        <div class="cmpBars">
          ${bar('처음',start)}
          ${bar('지금',amount)}
        </div>
        <strong>${esc(difference)} ${amount > start ? '늘어' : '줄어'}</strong>
        <p>${esc(c.report[dir])}</p>
      </article>`;
    }).join('');
    return picker + `<div class="cmpPop"><div class="cmpCard" role="dialog" aria-labelledby="cmpName">
      <button type="button" class="control cmpClose" data-action="cmpClose">닫기</button>
      <div class="cmpHead">
        <img src="${esc(c.img)}" alt="">
        <div><h2 id="cmpName">${title(c)}</h2><p>${esc(c.sit)}</p></div>
      </div>
      <div class="cmpBase"><b>${esc(c.measure)}</b><span>처음엔 1달러 = ${X.comma(X.BASE)}원</span></div>
      <div class="roundPair">${panels}</div>
    </div></div>` + next;
  }
  function endRoundControls(){
    const left=remaining(),n=hist()[round()];
    if(!n?.sort)return (left?'<p>아직 발표 안 한 인생 '+left+'개 · 넘어가면 결과만 바로 반영돼.</p>':'')+button('sortOpen',left?'발표 건너뛰고 짝짓기로 ▶':'짝짓기 · 누가 웃고 누가 울었을까?');
    if(n.sort==='open'){const all=Object.values(players),done=all.filter(p=>p.r?.[round()]?.s).length;return '<p>'+done+' / '+all.length+'명 제출</p>'+button('sortShow','정답 공개')}
    if(round()<X.ROUNDS)return button('next',round()===2?'두 회차 비교하기':'다음 회차 시작');
    // 3회차부터는 선생님이 시간·반응 보고 고른다: 한 판 더(5회차까지) / 추리판 / 최종 순위
    return (round()<X.MAX_ROUNDS?button('more','한 판 더 · '+(round()+1)+'회차'):'')+button('clue','추리판 시작 · '+X.CLUES+'문제')+button('next','최종 순위 발표');
  }
  const rateText=n=>'1달러 '+X.comma(X.BASE)+'원 → '+X.comma(X.RATE[n.dir])+'원 '+(n.dir==='up'?'▲ 환율 상승':'▼ 환율 하락');
  function answerLine(n){
    const all=Object.values(players),right=all.filter(p=>p.r?.[round()]?.g===n.dir).length;
    return all.length?'<p class="answer">맞힌 학생 <b>'+right+' / '+all.length+'명</b></p>':'';
  }
  function newsCard(n){
    const item=newsOf(n);
    return fate(round())+'<section class="news tv '+n.dir+'"><div class="tvLogo"><b>JBS</b> 뉴스<i>LIVE</i></div><div class="lower"><span class="tag">속보</span><h2>'+esc(item.t)+'</h2></div><p class="why">'+esc(item.why)+'</p>'+rateBoard(X.RATE[n.dir],n.dir)+'</section>';
  }
  const sortDir=n=>'<b class="sortDir '+n.dir+'">'+(n.dir==='up'?'환율 상승 ▲':'환율 하락 ▼')+'</b>';
  const newsBar=n=>'<div class="newsBar '+n.dir+'"><span class="tag">속보</span><b>'+esc(newsOf(n).t)+'</b><em>'+rateText(n)+'</em></div>';
  function rateBoard(rate, direction){
    const motion=direction==='up'?'▲ 상승':direction==='down'?'▼ 하락':'기준 환율';
    return '<section class="fxBoard" aria-label="환율 전광판"><header><span>공항 환전소</span></header><div class="fxQuote"><div><small>USD · 미국 달러</small><strong>$ 1</strong></div><i aria-hidden="true">=</i><div><small>KRW · 한국 원</small><strong>₩ '+X.comma(rate)+'</strong></div></div><footer>'+motion+(direction?' · 처음 1달러 = '+X.comma(X.BASE)+'원':'')+'</footer></section>';
  }
  const lobbyBoard=()=>'<div class="coverCast" aria-hidden="true"><i></i><i></i><i></i></div><div class="fxLobby">'+rateBoard(X.BASE)+'</div>';
  // 큰 금액을 한국어 단위로: 250000000 → 2억 5,000만, 20000 → 2만
  function readKo(n){n=Math.round(n);if(n<10000)return X.comma(n);const eok=Math.floor(n/1e8),man=Math.floor(n%1e8/1e4),rest=n%1e4;
    return [eok?X.comma(eok)+'억':'',man?X.comma(man)+'만':'',rest?X.comma(rest):''].filter(Boolean).join(' ');}
  function moneyNote(currency,amount,caption){
    const won = currency === 'KRW';
    const unit = won ? 10000 : 100;
    const unitName = won ? '원' : '달러';
    const count = Math.floor(amount / unit);
    const remainder = amount % unit;
    const groups = [1, 10, 100, 1000, 10000];
    const group = groups.find(size => count <= size * 10) || Math.ceil(count / 10);
    const layers = Math.ceil(count / group);
    const image = won ? 'img/krw-10000.webp' : 'img/usd-100.webp';
    const notes = Array.from({length: layers}, (_, index) =>
      `<img src="${image}" alt="" style="--i:${index}">`).join('');
    const denomination = won ? '만원권' : '100달러권';
    return `<div class="cashItem">
      <small>${caption} · ${won ? '한국 원' : '미국 달러'}</small>
      <strong class="cashTotal">${readKo(amount)}${unitName}</strong>
      ${layers ? `<div class="cashStack" aria-hidden="true" style="--layers:${layers}">${notes}</div>` : ''}
      <b>${denomination} ${X.comma(count)}장${remainder ? ' + ' + X.comma(remainder) + unitName : ''}</b>
      ${group > 1 ? `<small>한 묶음 ${X.comma(group)}장${count % group ? ' · 마지막 묶음 ' + X.comma(count % group) + '장' : ''}</small>` : ''}
    </div>`;
  }
  function moneyAt(c,rate,r){
    const after=X.storyOf(c,r).value(rate);
    // Importers buy phones at $1,000 each. Investors buy shares at ₩100,000 each.
    let dollars;
    if(c.id===4)dollars=after*1000;
    else if(c.id===8)dollars=after*100000/rate;
    else dollars=c.id<=2?after:after/rate;
    const won=dollars*rate;
    return {won,dollars};
  }
  const moneyTask=(c,r)=>X.moneyTask(c,r);
  // 계산 문제 채점 결과 (선생님이 결과를 공개한 뒤에만 보임)
  function moneyResult(p,r,n){ return ''; }   // 계산 문제는 뺐다
  function moneyKey(n,c){ return ''; }   // 계산 문제는 뺐다
  function advInput(role,n,submitted){
    const first = round() === 1;
    const name = first ? '1,000달러를 가진 나' : title(role);
    const brief = first ? '가진 달러를 한국 돈으로 바꾸려고 해.' : esc(X.storyOf(role,round()).brief);
    const controls = submitted
      ? `<div class="decisionSent" role="status">선택 완료</div>`
      : `<h2 id="decisionTitle">나한테 유리할까, 불리할까?</h2>
         <div class="decisionButtons" role="group" aria-labelledby="decisionTitle">
           <button type="button" data-adv="good">유리해졌다</button>
           <button type="button" data-adv="bad">불리해졌다</button>
         </div>`;
    return `<section class="decision" data-ticket="decision-${round()}-${role.id}">
      <header class="decisionNews">
        <div><strong>속보</strong><b>${esc(newsOf(n).t)}</b></div>
        <p>1달러 <span>${X.comma(X.BASE)}원</span> → <b>${X.comma(X.RATE[n.dir])}원</b>
          <em class="${n.dir === 'up' ? 'rise' : 'fall'}">환율 ${n.dir === 'up' ? '상승' : '하락'}</em>
        </p>
      </header>
      <div class="decisionArt" data-role-id="${role.id}"><img src="${esc(role.img)}" alt=""></div>
      <div class="decisionStory"><h3>${name}</h3><p>${brief}</p></div>
      <footer>${controls}
        <p>맞히면 <b>${X.plusMan(X.PTS.adv)}</b></p>
      </footer>
    </section>`;
  }
  function advResult(p,r,n){
    const rr=p?.r?.[r];if(!rr||!n||!X.advShown(rr,n,r))return '';
    if(!rr.ad)return '<section class="moneyResult none"><b>유리·불리</b><p>답을 안 냈어 · 정답 <strong>'+(X.advAnswer(rr,n,r)==='good'?'유리':'불리')+'</strong></p></section>';
    const ok=rr.ad===X.advAnswer(rr,n,r);
    return '<section class="moneyResult '+(ok?'ok':'no')+'"><b>유리·불리 '+(ok?'정답 · '+X.plusMan(X.PTS.adv):'오답')+'</b><p>내 답 <strong>'+(rr.ad==='good'?'유리해졌다':'불리해졌다')+'</strong></p></section>';
  }
  function moneyInput(c,n){
    const task=moneyTask(c,round());
    if(!task)return waiting('선생님 발표를 기다려 줘.');
    if(round()===1&&n.moneyShown)return '<section class="panel advStudent">'+(advResult(my(),1,n)||'')+'<h2 class="advBig">1,000달러를 가진 나: '+(n.dir==='up'?'유리 😄':'불리 😭')+'</h2><p>선생님 발표를 기다려 줘.</p></section>';
    return advInput(task.role,n,my().r?.[round()]?.ad != null);
  }
  function calcKey(k){
    if(k==='open'){calc.open=true;return}
    if(k==='close'){calc.open=false;return}
    if(k==='C'){calc.expr='';return}
    if(k==='back'){calc.expr=calc.expr.slice(0,-1);return}
    if(k==='='){const v=calcValue();if(v!=null)calc.expr=String(v);return}
    if(k==='put'){const v=calcValue();if(v==null)return;const task=moneyTask(choice(my()),round());const ans=task?.unit==='만 원'&&v>=10000?v/10000:v;const box=document.querySelector('#moneyForm [name=estimate]');if(box)box.value=String(Math.round(ans));return}
    const op={'÷':'÷','×':'×','−':'-','+':'+'}[k];
    if(op){if(!calc.expr||/[×÷+\-]$/.test(calc.expr))return;calc.expr+=op;return}
    if(calc.expr.length<16)calc.expr+=k;
  }
  function moneyCount(){
    if(round()>X.MAX_ROUNDS)return '';
    const eligible=Object.values(players).filter(p=>moneyTask(choice(p),round()));
    return '<div class="moneyCount">'+(round()===1?'1,000달러를 가진 나':'내 인생')+' · 유리했을까 불리했을까?<b>제출 '+eligible.filter(p=>p.r?.[round()]?.ad!=null).length+' / '+eligible.length+'명</b></div>';
  }
  function lifePop(c,n,mine,host){
    const story=X.storyOf(c,round()),rate=X.RATE[n.dir],before=story.value(X.BASE),after=story.value(rate);
    const good=c.upGood===(n.dir==='up'),score=X.roundScore({c:c.id},n,round());
    const {won,dollars}=moneyAt(c,rate,round());
    const source=c.upGood?moneyNote('USD',dollars,'내는 돈'):moneyNote('KRW',won,'내는 돈');
    const target=c.upGood?moneyNote('KRW',won,'받는 돈'):moneyNote('USD',dollars,'받는 돈');
    const who=chosenStudents(c.id).map(p=>'<strong>'+esc(p.name)+'</strong>').join(' ');
    const details = host ? moneyKey(n, round()===1 ? null : c) : mine && my() ? advResult(my(),round(),n)+moneyResult(my(),round(),n) : '';
    return `<div class="lifePop cityPop" role="dialog" aria-modal="true" aria-labelledby="fxRole">
      <article class="cityScene" data-ticket="${round()}-${c.id}">
        <img class="scenePhoto" src="${c.img}" alt="">
        <header class="sceneHead"><div><h2 id="fxRole">${title(c)}</h2>${who ? '<div class="sceneNames">선택한 학생 '+who+'</div>' : ''}</div>${host ? sceneNav(c)+button('closeLife','닫기') : ''}</header>
        <div class="sceneCaption"><p class="sceneRate">1달러 · ${X.BASE.toLocaleString('ko-KR')}원 → ${rate.toLocaleString('ko-KR')}원</p>
          <h3>${esc(story.what)}</h3><p class="sceneChange"><span>${esc(c.fmt(before))}</span><i aria-hidden="true">→</i><strong>${esc(c.fmt(after))}</strong></p>
          <p class="sceneQuote">“${esc(good ? story.win : story.lose)}”</p>
          <div class="sceneFoot"><b>${good?'유리':'불리'} · ${X.plusMan(score)}</b>${c.id===X.BRAVE.id&&round()>1?'<b class="braveWin">🎉 깜짝 보너스 '+X.plusMan(X.BRAVE.pts)+' 포함!</b>':''}<details><summary>💱 환전 내역 보기</summary><div class="sceneLedger" data-ledger-close><div class="ledgerCard"><header><h3>💱 환전 내역</h3><button type="button" class="control" data-ledger-close>닫기</button></header><p>${esc(story.brief)}</p><div class="fxNotes">${source}<span>→</span>${target}</div><p class="ledgerIssuer">종암은행 발행</p>${details}</div></div></details></div>
        </div>
      </article></div>`;

  }
  // 인생 발표 창에서 ◀ ▶ (화살표 키·밀기도 됨)로 옆 인생 보기
  function sceneNav(c){
    const ids=cards().map(x=>x.id),i=ids.indexOf(c.id);if(i<0)return '';
    const prev=ids[(i+ids.length-1)%ids.length],next=ids[(i+1)%ids.length];
    return '<div class="sceneNav"><button type="button" class="control" data-role="'+prev+'" data-nav="prev" aria-label="이전 인생">◀</button><span>'+(i+1)+' / '+ids.length+'</span><button type="button" class="control" data-role="'+next+'" data-nav="next" aria-label="다음 인생">▶</button></div>';
  }
  if(teacher){
    document.addEventListener('keydown',e=>{if(!document.querySelector('.cityPop'))return;if(e.key==='ArrowRight')document.querySelector('[data-nav=next]')?.click();if(e.key==='ArrowLeft')document.querySelector('[data-nav=prev]')?.click();if(e.key==='Escape')document.querySelector('[data-action=closeLife]')?.click()});
    let sx=null;document.addEventListener('pointerdown',e=>{sx=e.target.closest('.cityScene')&&!e.target.closest('button,summary,.sceneLedger')?e.clientX:null},{passive:true});
    document.addEventListener('pointerup',e=>{if(sx==null)return;const dx=e.clientX-sx;sx=null;if(Math.abs(dx)>70)document.querySelector(dx<0?'[data-nav=next]':'[data-nav=prev]')?.click()},{passive:true});
  }
  const guessing=n=>n?.revealed===false;
  const guessBtns='<div class="guessBtns"><button type="button" class="up" data-guess="up">▲ 환율 상승<small>1달러가 더 비싸져</small></button><button type="button" class="down" data-guess="down">▼ 환율 하락<small>1달러가 더 싸져</small></button></div>';
  // 속보 화면 아래로 흘러가는 웃긴 자막(여기만 고치면 바뀜)
  const TICKER=['다연샘과 장원영을 착각한 학생 대거 출몰..','기말 시험 종암냥이 적발, 시험 0점 처리..','사회 기말시험 문제 유출, 전부 재시험','유출범은 이정원… AI 안경으로 밝혀져','세계 최고 부자 일론 이정원, 주식 폭락','2-1 단체 식중독, 범인은 신율','다연샘 주식 투자 대성공, 교사 퇴직'];   // 속보 화면 아래 자막
  function tickerHtml(){const r=round()||1,names=Object.values(players).map(p=>p?.name).filter(Boolean).sort(),who=names.length?names[((state.seed||7)+r*31)%names.length]:'종암냥이',list=TICKER.map(t=>t.replace('{학생}',who)),a=list.slice(r%list.length).concat(list.slice(0,r%list.length)).join('   ·   ');return '<div class="ticker"><span style="animation-duration:'+Math.max(14,Math.round(a.length*0.22))+'s">'+esc(a)+'</span></div>'}
  function guessHead(n){return fate(round())+'<section class="news tv guess"><div class="tvLogo"><b>JBS</b> 뉴스<i>LIVE</i></div><div class="lower"><span class="tag">속보</span><h2>'+esc(newsOf(n).t)+'</h2></div>'+tickerHtml()+'</section><h3 class="guessQ">이 뉴스 뒤에 환율은? <small>맞히면 '+X.plusMan(X.PTS.pred)+'</small></h3>'}
  // 짝짓기: 8개 인생을 이번 속보에 '웃는 쪽 / 우는 쪽'으로 나누기
  // 짝짓기: '대박' 상자와 '망함' 상자에 인생 카드를 끌어다 넣기(카드를 누르고 상자를 눌러도 됨)
  let sortDraft={},sortRound=0,sortSel=0;
  const LABEL={good:'대박',bad:'망함'};
  const chip=(c,extra='',attrs='')=>'<div class="sortCard'+extra+'" data-sortcard="'+c.id+'" '+attrs+'><img src="'+c.img+'" alt="" draggable="false"><b>'+title(c)+'</b></div>';
  const box=(k,inner,note='')=>'<section class="sortBox '+k+'" data-sortbox="'+k+'"><h3>'+LABEL[k]+'</h3>'+note+'<div class="sortCards">'+inner+'</div></section>';
  function sortBoard(n){
    const all=Object.values(players),shown=n.sort==='shown',r=round();
    const right=c=>all.filter(p=>p.r?.[r]?.s?.[c.id]===X.sortAnswer(c,n)).length;
    if(shown){
      // 학생 화면과 같은 모양(큰 사진 카드)으로 보여 준다
      const team=k=>'<section class="matchTeam '+k+'"><h3>'+LABEL[k]+'</h3><div class="matchGallery">'+X.CHARS.filter(c=>X.sortAnswer(c,n)===k).map(c=>'<article class="matchPortrait"><img src="'+c.img+'" alt=""><div><b>'+title(c)+'</b><small class="hit">맞힌 친구 '+right(c)+' / '+all.length+'</small></div></article>').join('')+'</div></section>';
      return '<section class="matchBoard revealed hostMatch"><header><h2>짝짓기 정답</h2><p>'+sortDir(n)+'</p></header><div class="matchTeams">'+team('good')+team('bad')+'</div></section>';
    }
    return '<section class="sortStage"><h2>짝짓기 · 이번 속보에 대박 난 인생, 망한 인생은?</h2><div class="sortBoxes">'+box('good','')+box('bad','')+'</div><div class="sortPool">'+cards().map(c=>chip(c)).join('')+'</div></section>';
  }
  function studentSort(n){
    const mine=my().r?.[round()]?.s,shown=n.sort==='shown';
    if(sortRound!==round()){sortRound=round();sortDraft={};sortSel=0}
    if(shown || mine){
      const photo=(c,label,matched,ox)=>`<article class="matchPortrait"><img src="${c.img}" alt="">${ox?'<i class="ox '+(ox==='O'?'o':'x')+'">'+ox+'</i>':''}<div><b>${title(c)}</b>${label ? '<small class="'+(matched?'hit':'pick')+'">'+label+'</small>' : ''}</div></article>`;
      if(!shown){
        const portraits=cards().map(c=>photo(c,'내 선택 · '+(LABEL[mine[c.id]]||'없음'),false)).join('');
        return '<section class="matchBoard awaiting"><header><h2>제출 완료!</h2></header><div class="matchGallery">'+portraits+'</div></section>';
      }
      const right=X.CHARS.filter(c=>mine?.[c.id]===X.sortAnswer(c,n)).length;
      const groups=['good','bad'].map(k=>{
        const portraits=X.CHARS.filter(c=>X.sortAnswer(c,n)===k).map(c=>{
          const hit=mine?.[c.id]===k;
          return photo(c,mine&&!hit?'내 답 · '+(LABEL[mine[c.id]]||'없음'):'',hit,mine?(hit?'O':'X'):'');
        }).join('');
        return '<section class="matchTeam '+k+'"><h3>'+LABEL[k]+'</h3><div class="matchGallery">'+portraits+'</div></section>';
      }).join('');
      return '<section class="matchBoard revealed"><header><h2>짝짓기 결과</h2>'+(mine?'<p><b>'+right+' / '+X.CHARS.length+' 맞힘</b> <strong>'+X.plusMan(right*X.PTS.sort)+'</strong></p>':'<p>제출 안 함</p>')+'</header><div class="matchTeams">'+groups+'</div></section>';
    }
    const left=cards().filter(c=>!sortDraft[c.id]);
    const inBox=k=>X.CHARS.filter(c=>sortDraft[c.id]===k).map(c=>chip(c,sortSel===c.id?' sel':'')).join('');
    return '<section class="sortStage mine"><h2>짝짓기</h2><p>'+sortDir(n)+'<br>카드를 <b>대박</b>·<b>망함</b> 상자로 끌어다 놓아. (카드를 누르고 상자를 눌러도 돼) 맞힐 때마다 '+X.plusMan(X.PTS.sort)+'</p><div class="sortBoxes">'+box('good',inBox('good'))+box('bad',inBox('bad'))+'</div>'+(left.length?'<div class="sortPool" data-sortbox="pool">'+left.map(c=>chip(c,sortSel===c.id?' sel':'')).join('')+'</div>':'')+'<button class="btn" data-sortsend '+(left.length?'disabled':'')+'>'+(left.length?left.length+'장 더 넣어 줘':'제출하기')+'</button></section>';
  }
  function spotlight(n){
    if(n.sort)return newsBar(n)+sortBoard(n)+'<div class="toolbar">'+endRoundControls()+'</div>';
    if(guessing(n)){
      const all=Object.values(players),up=all.filter(p=>p.r?.[round()]?.g==='up').length,down=all.filter(p=>p.r?.[round()]?.g==='down').length;
      return '<div class="panel">'+guessHead(n)+'<div class="guessCount"><p class="done">제출<b>'+(up+down)+' / '+all.length+'명</b></p></div><div class="toolbar">'+button('reveal','정답 공개')+'</div></div>';
    }
    const c=X.cById(state.focus||0);
    if(!state.lives&&round()===1&&n.moneyShown){const up=n.dir==='up';return '<div class="panel">'+newsCard(n)+'<section class="advReveal '+(up?'good':'bad')+'"><p>1,000달러를 가진 나는?</p><h2>'+(up?'유리 😄':'불리 😭')+'</h2><p class="advWhy">1,000달러 = 100만 원 → <b>'+X.comma(X.RATE[n.dir]/10)+'만 원</b>'+(up?' (달러가 비싸졌어)':' (달러가 싸졌어)')+'</p><p class="advRight">맞힌 학생 <b>'+Object.values(players).filter(p=>p.r?.[1]?.ad===(up?'good':'bad')).length+' / '+Object.values(players).length+'명</b></p></section><div class="toolbar">'+button('lives','인생 발표 시작')+'</div></div>'}
    if(!state.lives)return '<div class="panel">'+newsCard(n)+answerLine(n)+moneyCount()+'<div class="toolbar">'+button('lives',round()===1?'정답 공개 · 유리? 불리?':'인생 살펴보기')+'</div></div>';
    const picker=rolePicker(),next=endRoundControls();
    return newsBar(n)+picker+next+(c?lifePop(c,n,false,true):'');
  }
  function student(){
    if(!guest)return '<section class="portal gardenPreview"><div><h1>환율 인생게임</h1><p>선생님 화면의 QR을 찍고 수업에 들어와.</p></div>'+lobbyBoard()+'</section><section class="gardenGallery" aria-label="인생 카드 미리보기">'+deck(false)+'</section>';
    if(!my())return entry();
    const c=choice(my()),ph=phase(),total=X.balance(myId(),my(),state);
    const header='<header class="barline"><b>'+esc(my().name)+' · '+(ph==='clue'?'추리판':round()+'회차')+'</b><span>'+(!connected&&guest?'재연결 중 · ':'')+(listening()?'':'내 돈 <b class="myMoney">'+X.man(total)+'</b>')+'</span>'+'</header>'+(guest&&ph!=='final'?'<button type="button" class="donateFab" data-action="donate">💸 돈 보내기</button>':'');
    if(ph==='lobby')return header+'<section class="portal"><div><h1>입장 완료</h1><p>선생님이 시작하면 인생 카드가 펼쳐져.</p></div>'+lobbyBoard()+'</section>';
    if(ph==='clue')return header+clueView(false);
    if(ph==='final'){const rank=1+standings().filter(x=>x.score>total).length;return header+'<section class="stage"><h2>'+rank+'위 · '+X.man(total)+'</h2><p>내가 살아 본 인생</p><div class="result-list">'+playedRounds(state).map(r=>{const a=choice(my(),r);return a?'<article><img src="'+a.img+'" alt=""><div>'+r+'회차 · '+title(a)+'<small>'+X.plusMan(X.roundScore(my().r?.[r],hist()[r],r))+'</small></div></article>':''}).join('')+'</div>'+rule()+'</section>'}
    if(!c&&ph==='play'&&state.pick?.done)return header+'<section class="stage">'+pickClock()+'<h2>고르는 시간이 끝났어</h2><p>이번 회차는 구경하면서 친구들 인생을 같이 보자. 다음 회차에는 꼭 골라!</p></section>';
    if(!c&&ph==='play')return header+'<section class="stage">'+fate(round())+pickClock()+'<h2>당신의 인생을 선택하세요</h2><p>시작 환율 <b>1달러 = 1,000원</b> · 1,000달러는 100만 원</p>'+deck(true)+'</section>';
    const n=hist()[round()];
    if(ph==='news'&&n){
      const g=my().r?.[round()]?.g;
      if(guessing(n))return header+'<section class="panel mirror">'+guessHead(n)+(g?'<p class="answer">내 선택: <b>환율 '+(g==='up'?'상승 ▲':'하락 ▼')+'</b></p>':guessBtns)+'</section>';
      if(n.sort)return header+studentSort(n);
      if(!state.lives&&round()<=X.MAX_ROUNDS)return header+moneyInput(c,n);
      if(!state.lives)return header+'<section class="panel mirror">'+newsCard(n)+'<p class="answer '+(g===n.dir?'ok':'no')+'">'+(!g?'이번엔 고르지 않았어':g===n.dir?'정답 · '+X.plusMan(X.PTS.pred):'오답 정답은 환율 '+(n.dir==='up'?'상승':'하락'))+'</p></section>';
      const f=X.cById(state.focus);
      return header+'<section class="panel mirror tvWait"><section class="news tv '+n.dir+'"><div class="tvLogo"><b>JBS</b> 뉴스<i>LIVE</i></div><div class="lower"><span class="tag">속보</span><h2>'+esc(newsOf(n).t)+'</h2></div><div class="tvRate '+n.dir+'"><b>'+(n.dir==='up'?'▲ 환율 상승':'▼ 환율 하락')+'</b><span>1달러 '+X.comma(X.BASE)+'원 → '+X.comma(X.RATE[n.dir])+'원</span></div>'+tickerHtml()+'</section>'+moneyResult(my(),round(),n)+'<section class="waiting"><h2>선생님이 인생을 고르는 중…</h2>'+(c?'<p>내 인생: <b>'+title(c)+'</b></p>':'')+'</section></section>'+(f?lifePop(f,n,c?c.id===f.id:round()===1&&f.id===6,false):'');
    }
    if(c)return header+'<section class="waiting mine">'+fate(round())+'<img src="'+c.img+'" alt=""><h2>'+(ph==='news'?'곧 내 인생이 열려!':'선택 완료!')+'</h2><p class="myRole"><b>'+title(c)+'</b></p><ul class="myFacts"><li><span>하는 일</span>'+esc(X.storyOf(c,round()).brief)+'</li><li><span>지금 바꾸면</span><b>'+esc(c.fmt(X.storyOf(c,round()).value(X.BASE)))+'</b></li><li class="soft">속보가 뜨면 이 금액이 바뀌어</li></ul></section>';
    return header+waiting('선생님이 발표하고 있어');
  }
  let boardOpen=(()=>{try{return localStorage.getItem('exlife.board')!=='0'}catch{return true}})();
  function board(){
    const rows=standings();let rank=0,previous;
    const join=phase()==='lobby'?'<section class="gardenJoin"><h2>수업 입장</h2><button class="gardenCode" data-action="qr" aria-label="학생 입장 QR 확대"></button></section>':'';
    return '<aside class="scores">'+join+'<div class="boardBar"><h2>실시간 순위</h2><span class="chromeDots"><i></i><i></i><i></i></span></div><div class="scoreCount">참여 학생 <b>'+rows.length+'명</b> · 시작 '+X.man(X.START)+'</div><ol>'+rows.map((x,i)=>{if(x.score!==previous){rank=i+1;previous=x.score}return '<li data-place="'+rank+'" data-rank-id="'+esc(x.id)+'" data-score="'+x.score+'"><span>'+rank+'위</span><span>'+esc(x.p.name)+'</span><b>'+X.man(x.score)+'</b></li>'}).join('')+'</ol>'+(!rows.length?'학생 입장을 기다리는 중':'')+'</aside>';
  }
  function rule(){
    const li=list=>list.map(c=>'<li><img src="'+c.img+'" alt="">'+title(c)+'</li>').join('');
    return '<section class="wrapup"><h2>정리 · 환율이 오르면 (달러가 비싸지면)</h2><div class="sides"><article class="good"><h3>웃는 사람</h3><p>달러를 <b>받아서</b> 원으로 바꾸는 사람</p><ul>'+li(X.CHARS.filter(c=>c.upGood))+'</ul></article><article class="bad"><h3>우는 사람</h3><p>원으로 달러를 <b>사서</b> 내야 하는 사람</p><ul>'+li(X.CHARS.filter(c=>!c.upGood))+'</ul></article></div><p class="term">교과서 말로 하면: 환율 상승 = 원화 가치 하락 → 수출 유리 · 수입 불리 · 해외여행·유학 부담 ↑ · 외국 빚 갚기 부담 ↑</p><p class="term">환율이 내리면? 웃는 쪽과 우는 쪽이 그대로 뒤바뀌어.</p></section>';
  }
  function finale(){
    const top=standings().slice(0,3),medal=['1','2','3'];
    return '<h2>최종 순위</h2><div class="podium">'+top.map((x,i)=>'<div class="p'+(i+1)+'"><span>'+medal[i]+'</span><b>'+esc(x.p.name)+'</b><em>'+X.man(x.score)+'</em></div>').join('')+'</div>'+rule()+'<p class="ask">생각해 보기 · 환율이 오르면 우리 집은 웃을까, 울까? 해외여행, 해외 직구, 수출 회사에 다니는 가족을 떠올려 봐.</p><div class="toolbar">'+button('reset','기록 저장하고 새 수업 시작')+'</div>';
  }
  function teacherView(){
    const ph=phase(),r=round(),n=hist()[r],picked=Object.values(players).filter(p=>choice(p)).length;
    let main='';
    if(ph==='lobby')main='<section class="hosthero"><div><h2>환율 인생게임</h2><p>학생은 QR을 찍고 입장해.</p>'+button('start','1회차 시작')+'</div>'+lobbyBoard()+'</section>';
    else if(ph==='play'){const p=state.pick;main=fate(r)+pickClock()+'<h2>당신의 인생을 선택하세요</h2><p>지금 1달러 = 1,000원 · '+picked+' / '+Object.keys(players).length+'명 선택 완료</p><progress class="pickMeter" aria-label="역할을 선택한 학생 수" max="'+Math.max(1,Object.keys(players).length)+'" value="'+picked+'"></progress><div class="pickControls">'+(p&&!p.done?button('pickPause',p.paused?'시간 다시 가기':'시간 멈추기')+button('pickEnd','지금 마감'):'')+button('blind',state.blind?'🂠 카드 보이기':'🂠 카드 뒤집기')+button('announce','속보 발표',busy)+'</div>'+deck(false)}
    else if(ph==='news'&&n)main=spotlight(n);
    else if(ph==='compare')main=roundComparison();
    else if(ph==='clue')main=clueView(true);
    else main=finale();
    return '<header class="barline"><h1>환율 인생게임</h1><div class="toolbar">'+button('classes',esc(className())+' · 반 선택')+'<span>'+(ph==='clue'?'추리판':r+'회차')+' · '+(connected?'입장 연결됨':'입장 연결 확인 중')+'</span>'+button('export','기록 CSV')+button('bgm',Bgm.on?'음악 끄기':'음악 켜기')+button('fullscreen',expanded()?'전체화면 종료':'전체화면')+'<a class="control" href="fx-teacher.html">수요·공급 구별하기 ▶</a>'+(ph!=='final'&&ph!=='lobby'?button('endGame','🏁 게임 종료'):'')+'</div></header><div class="hostGrid'+(boardOpen?'':' noBoard')+(ph==='news'&&n&&!state.lives?' tvBg':'')+'" data-phase="'+esc(ph)+'"><section class="panel">'+main+'</section>'+(boardOpen?board():'')+'</div><button type="button" class="boardToggle" data-action="board" aria-label="'+(boardOpen?'순위 접기':'순위 펼치기')+'">'+(boardOpen?'▶':'◀ 순위')+'</button>';
  }
  function qr(size){
    if(!qrCanvas){const q=new QRCode(0,1);q.addData(store.url);q.make();const n=q.getModuleCount(),c=document.createElement('canvas');c.width=c.height=(n+8)*5;const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#082727';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))ctx.fillRect((x+4)*5,(y+4)*5,5,5);qrCanvas=c}const c=document.createElement('canvas');c.width=c.height=qrCanvas.width;c.getContext('2d').drawImage(qrCanvas,0,0);c.style.maxWidth=size+'px';return c;
  }
  let newsKey,played='',revealedRound,clueSeen;
  // 속보 들어올 때: 지지직(화면 잡음) → JBS 뉴스 스튜디오 화면에 속보 자막
  function breaking(n){
    const t=n?esc(newsOf(n).t):'달러 값이 움직였다!';
    const d=document.createElement('div');d.className='breaking tvBreak';
    d.innerHTML='<canvas class="tvStatic" width="320" height="180"></canvas><div class="tvLogo"><b>JBS</b> 뉴스<i>LIVE</i></div><div class="lower"><span class="tag">속보</span><h2>'+t+'</h2></div>'+tickerHtml()+'';
    document.body.append(d);
    const cv=d.querySelector('canvas'),g=cv.getContext('2d'),img=g.createImageData(320,180),t0=Date.now();
    (function snow(){if(Date.now()-t0>800||!cv.isConnected)return;const a=img.data;for(let i=0;i<a.length;i+=4){const v=Math.random()*255|0;a[i]=a[i+1]=a[i+2]=v;a[i+3]=255}g.putImageData(img,0,0);setTimeout(snow,50)})();
    X.Snd.staticBurst();setTimeout(()=>X.Snd.alarm(),650);setTimeout(()=>d.remove(),3400);
  }
  // 정답 공개 연출 + 모두 제출하면 자동 공개
  let revealing=false,autoKey='',subN=0;
  function revealGuess(){if(revealing)return;revealing=true;(async()=>{try{if(phase()==='news'&&guessing(hist()[round()])){await store.setState({hist:{[round()]:{revealed:true}}});X.Snd.ding()}}finally{revealing=false}})()}
  function revealClue(){if(revealing)return;revealing=true;(async()=>{try{if(phase()==='clue'&&!clue().shown){await store.setState({clue:{shown:true}});X.Snd.ding()}}finally{revealing=false}})()}
  function autoCheck(){
    if(!teacher)return;const all=Object.values(players);if(!all.length)return;
    let key='',n=0,go=null;
    if(phase()==='news'&&guessing(hist()[round()])){key='g'+round();n=all.filter(p=>p.r?.[round()]?.g).length;go=revealGuess}
    else if(phase()==='clue'&&!clue().shown){key='c'+(clue().i||0);n=all.filter(p=>p.clue?.[clue().i||0]!=null).length;go=revealClue}
    if(!go){subN=0;return}
    if(n>subN)X.Snd.tap();subN=n;
    if(n===all.length&&autoKey!==key){autoKey=key;setTimeout(()=>{autoKey===key&&go()},900)}
  }
  function showResult(ok,points,dir,role){
    document.querySelector('.roundFeedback')?.remove();
    const overlay = document.createElement('div');
    overlay.className = 'roundFeedback';
    overlay.setAttribute('role','status');
    const direction = dir === 'up' ? '환율 상승' : '환율 하락';
    overlay.innerHTML = `<div class="resultSlip ${ok ? 'correct' : 'incorrect'}">
      <b>${ok ? '정답' : '오답'}</b>
      <strong>${ok ? X.plusMan(points) : '0원'}</strong>
      <p>${direction}${role ? ' · ' + title(role) + ' 대박' : ''}</p>
    </div>`;
    document.body.append(overlay);
    setTimeout(() => overlay.remove(), 1900);
    navigator.vibrate?.(ok ? [40,40,80] : [160]);
  }
  function onState(s){
    const k=s.phase==='news'?s.round+'/'+s.hist?.[s.round]?.idx+'/'+s.hist?.[s.round]?.dir:null;
    if(newsKey!==undefined&&k&&k!==newsKey)breaking(s.hist?.[s.round]);
    newsKey=k;state=s;
    const c=guest&&choice(players[myId()]),n=hist()[round()];
    const rv=s.phase==='news'&&s.hist?.[s.round]?.revealed===true?s.round:0,mg=guest&&!teacher&&players[myId()]?.r?.[s.round]?.g;
    if(rv&&rv!==revealedRound&&revealedRound!==undefined&&mg){const ok=mg===s.hist[s.round].dir;(ok?X.Snd.win:X.Snd.lose)();showResult(ok,X.PTS.pred,s.hist[s.round].dir)}
    revealedRound=rv;
    const ck=s.phase==='clue'&&s.clue?.shown?(s.clue.i||0)+1:0,cm=guest&&!teacher?players[myId()]?.clue?.[s.clue?.i||0]:null;
    if(ck&&ck!==clueSeen&&clueSeen!==undefined&&cm!=null){const it=s.clue.items[s.clue.i||0],ok=cm===it.good;(ok?X.Snd.win:X.Snd.lose)();showResult(ok,X.PTS.clue,it.dir,X.cById(it.good))}
    clueSeen=ck;
    const f=X.cById(s.focus),key=s.phase==='news'&&s.lives&&f?round()+'/'+f.id:'';
    if(key&&key!==played){
      played=key;const good=f.upGood===(n.dir==='up'),loud=teacher||c?.id===f.id;
      if(loud)(good?X.Snd.fanfare:X.Snd.ttiroli)();
    }
    if(s.phase!=='play')document.body.classList.remove('funHurry');
    schedule();autoCheck();
    if(teacher){const l=pickLeft(),hot=(s.phase==='play'&&l!=null&&!s.pick?.done&&!s.pick?.paused&&l<=10000)||(s.phase==='news'&&guessing(hist()[round()]))||(s.phase==='clue'&&!s.clue?.shown);window.Music.tension(hot?1:0)}
  }
  // 화면을 통째로 갈아 끼우지 않고 바뀐 부분만 고친다. 통째로 바꾸면 학생이 입력할 때마다 교사 화면의 카드 그림과
  // 등장 애니메이션이 다시 그려져서 깜빡였다(입장 화면의 카드 부채도 같은 이유로 나타났다 사라졌다 함).
  function morph(root,html){
    const t=document.createElement('template');t.innerHTML=html;patchKids(root,t.content);
  }
  function patchKids(a,b){
    const an=[...a.childNodes],bn=[...b.childNodes];
    bn.forEach((n,i)=>{const o=an[i];if(!o)a.appendChild(n);else if(!patch(o,n))a.replaceChild(n,o)});
    for(let i=bn.length;i<an.length;i++)an[i].remove();
  }
  function patch(o,n){
    if(o.nodeType!==n.nodeType)return false;
    if(o.nodeType===3||o.nodeType===8){if(o.nodeValue!==n.nodeValue)o.nodeValue=n.nodeValue;return true}
    if(o.nodeName!==n.nodeName||o.getAttribute('data-ticket')!==n.getAttribute('data-ticket'))return false;
    for(const {name} of [...o.attributes])if(!n.hasAttribute(name)&&!(o.tagName==="DETAILS"&&name==="open"))o.removeAttribute(name);
    for(const {name,value} of [...n.attributes])if(o.getAttribute(name)!==value&&!(name==='value'&&o===document.activeElement))o.setAttribute(name,value);
    if(o.nodeName==='INPUT'||o.nodeName==='TEXTAREA'){if(o!==document.activeElement&&n.hasAttribute('value'))o.value=n.getAttribute('value');return true}
    patchKids(o,n);return true;
  }
  function render(){
    if(!teacher&&listening()&&dialog.open)dialog.close();
    const h=teacher?teacherView():'<nav class="studentFull">'+button('fullscreen',expanded()?'전체화면 종료':'전체화면')+'</nav>'+student();
    if(h!==last){
      const nmEl=document.querySelector('#nm'),name=nmEl?.value||'',focusName=nmEl&&document.activeElement===nmEl,caret=nmEl?.selectionStart;
      const before=new Map();
      if(teacher&&phase()==='news'){
        for(const row of app.querySelectorAll('[data-rank-id]'))before.set(row.dataset.rankId,{top:row.getBoundingClientRect().top,score:Number(row.dataset.score)});
      }
      morph(app,h);last=h;
      const nm2=document.querySelector('#nm');if(nm2&&name)nm2.value=name;if(nm2&&focusName){nm2.focus({preventScroll:true});try{nm2.setSelectionRange(caret,caret)}catch{}}
      for(const row of before.size?app.querySelectorAll('[data-rank-id]'):[]){
        const old=before.get(row.dataset.rankId);
        if(!old)continue;
        const gain=Number(row.dataset.score)-old.score;
        if(gain>0){
          const badge=document.createElement('small');badge.className='rankGain';badge.textContent=X.plusMan(gain);
          row.lastElementChild.prepend(badge);setTimeout(()=>badge.remove(),2200);
        }
        const dy=old.top-row.getBoundingClientRect().top;
        if(dy&&!matchMedia('(prefers-reduced-motion: reduce)').matches)row.animate?.([{transform:'translateY('+dy+'px)'},{transform:'translateY(0)'}],{duration:550,easing:'ease-out'});
      }
    }
    const lobbyQR=teacher&&app.querySelector('.gardenCode');
    if(lobbyQR&&store?.url&&!lobbyQR.firstChild)lobbyQR.append(qr(165));
    if(teacher&&!document.querySelector('.qrsmall')){const b=document.createElement('button');b.className='qrsmall';b.dataset.action='qr';b.append(qr(100),'재입장 QR · 확대');document.body.append(b)}
  }
  const archives=()=>JSON.parse(localStorage.getItem('exlife.archive:'+classId)||'[]');
  function csv(archive){const quote=s=>'"'+String(s).replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"';const savedState=archive?.state||state,savedPlayers=archive?.players||players;const rankedRows=Object.entries(savedPlayers).map(([id,p])=>({p,score:X.balance(id,p,savedState)})).sort((a,b)=>b.score-a.score);const rows=[['반','별명',...playedRounds(savedState).flatMap(r=>[r+'회차 사례',r+'회차 돈 변화(만원)']),'최종 돈(만원)'],...rankedRows.map(({p,score})=>[className(),p.name,...playedRounds(savedState).flatMap(r=>[choice(p,r)?title(choice(p,r)):'',X.roundScore(p.r?.[r],savedState.hist?.[r],r)]),score])];rows.push([],['보낸 회차','보낸 학생','받은 학생','금액(만원)']);
    for(const g of Object.values(savedState.gifts||{}))rows.push([g.round,savedPlayers[g.from]?.name||'',savedPlayers[g.to]?.name||'',g.amount]);
    rows.push([],['회차','학생','환전 사례','제출 금액','단위','정답']);
    for(const {p} of rankedRows)for(const r of playedRounds(savedState)){const amount=p.r?.[r]?.money,task=moneyTask(choice(p,r),r);if(task&&amount!=null)rows.push([r,p.name,task.role.label,amount,task.unit,p.r[r].mok?'O':'X'])}
    const url=URL.createObjectURL(new Blob(['\uFEFF'+rows.map(row=>row.map(quote).join(',')).join('\r\n')],{type:'text/csv'}));const a=document.createElement('a');a.href=url;a.download=className()+'_환율인생게임.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
  document.addEventListener('submit',async e=>{if(e.target.id==='moneyForm'&&guest){
      e.preventDefault();const form=e.target,r=round(),entry=form.elements.estimate,raw=entry.value.trim();
      if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(raw)){entry.setCustomValidity('숫자로 적어 줘.');entry.reportValidity();entry.oninput=()=>entry.setCustomValidity('');return}
      const value=Number(raw.replaceAll(',',''));
      if(phase()!=='news'||state.lives||!moneyTask(choice(my()),r)||!Number.isSafeInteger(value)||my()?.r?.[r]?.money!=null)return;
      const submit=form.querySelector('button');submit.disabled=true;
      try{await store.setPlayer(myId(),{r:{[r]:{money:value}}});calc={open:false,expr:''}}finally{submit.disabled=false;schedule()}return;
    }
    if(e.target.id==='newClass'&&teacher){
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
      for(let t=0;t<25&&!state.gifts?.[key];t++)await new Promise(r=>setTimeout(r,200));   // 선생님 화면이 반영할 때까지 잠깐 기다림
      dialog.innerHTML='<p>'+(state.gifts?.[key]?esc(players[to].name)+'에게 '+X.man(amount)+'을 보냈어.':'전송을 확인하지 못했어. 기부 내역과 남은 돈을 확인해 줘.')+'</p>'+button('close','닫기');return;
    }
    if(e.target.id!=='entry'||!guest)return;e.preventDefault();const name=document.querySelector('#nm').value.trim();if(name.length<2)return;const btn=e.target.querySelector('button');if(btn){btn.disabled=true;btn.textContent='입장 중…'}document.activeElement?.blur?.();joining=true;try{await store.setPlayer(myId(),{name,t:Date.now()})}finally{joining=false;schedule()}});
  document.addEventListener('click',async e=>{
    const ck=e.target.closest('[data-calc]');if(ck&&guest){calcKey(ck.dataset.calc);X.Snd.tap();schedule();return}
    const ad=e.target.closest('[data-adv]');
    if(guest&&ad&&!busy&&phase()==='news'&&hist()[round()]?.revealed===true&&!state.lives&&my()?.r?.[round()]?.ad==null){busy=true;try{X.Snd.flip();await store.setPlayer(myId(),{r:{[round()]:{ad:ad.dataset.adv}}})}finally{busy=false;schedule()}return}
    // 환전 내역 창: 닫기 버튼이나 바깥(흐린 배경)을 누르면 닫힘
    if(e.target.matches('[data-ledger-close]')){e.target.closest('details')?.removeAttribute('open');return}
    const cl=e.target.closest('[data-clue]');
    if(guest&&cl&&!busy&&phase()==='clue'&&!clue().shown&&my()?.clue?.[clue().i||0]==null){busy=true;try{X.Snd.flip();await store.setPlayer(myId(),{clue:{[clue().i||0]:Number(cl.dataset.clue)}})}finally{busy=false;schedule()}return}
    const c=e.target.closest('[data-card]'),action=e.target.closest('[data-action]')?.dataset.action;
    const gb=e.target.closest('[data-guess]');
    if(guest&&gb&&!busy&&phase()==='news'&&guessing(hist()[round()])&&!my()?.r?.[round()]?.g){busy=true;try{X.Snd.flip();await store.setPlayer(myId(),{r:{[round()]:{g:gb.dataset.guess}}})}finally{busy=false;schedule()}return}
    const sc=e.target.closest('[data-sortcard]'),sb=e.target.closest('[data-sortbox]');
    if(guest&&hist()[round()]?.sort==='open'&&!my()?.r?.[round()]?.s&&(sc||sb)){
      if(sc&&!dragMoved){const id=Number(sc.dataset.sortcard);sortSel=sortSel===id?0:id;X.Snd.tap();schedule();return}
      if(sb&&sortSel){const k=sb.dataset.sortbox;if(k==='pool')delete sortDraft[sortSel];else sortDraft[sortSel]=k;sortSel=0;X.Snd.flip();schedule();return}
    }
    if(guest&&e.target.closest('[data-sortsend]')&&!busy&&hist()[round()]?.sort==='open'&&Object.keys(sortDraft).length===X.CHARS.length){busy=true;const b=e.target.closest('[data-sortsend]');b.disabled=true;b.textContent='보내는 중…';try{X.Snd.flip();await store.setPlayer(myId(),{r:{[round()]:{s:{...sortDraft}}}})}finally{busy=false;schedule()}return}
    if(guest&&c&&!busy&&phase()==='play'&&!state.pick?.done&&!choice(my())){busy=true;try{X.Snd.flip();await store.setPlayer(myId(),{r:{[round()]:{c:Number(c.dataset.card)}}})}finally{busy=false;schedule()}return}
    if(action==='classes'&&teacher){
      dialog.innerHTML='<h2>반별 수업 기록</h2><div class="classList">'+Object.entries(classes()).map(([key,label])=>'<a class="control" href="?class='+encodeURIComponent(key)+'">'+esc(label)+'</a>').join('')+'</div><form id="newClass"><label>새 반 이름 <input name="label" required maxlength="28" placeholder="예: 3학년 1반"></label><button class="control">반 만들기</button></form>'+'<h3>'+esc(className())+' · 이전 수업</h3>'+archives().map((a,i)=>'<button class="control" data-history="'+i+'">'+esc(new Date(a.at).toLocaleString('ko-KR'))+' CSV</button>').join(' ')+button('close','닫기');dialog.showModal();return;
    }
    const past=e.target.closest('[data-history]');if(teacher&&past){const a=archives()[Number(past.dataset.history)];if(a)csv(a);return}
    if(action==='donate'&&guest){
      const targets=standings().filter(x=>x.id!==myId()),balance=X.balance(myId(),my(),state);
      dialog.innerHTML='<h2>친구에게 돈 보내기</h2><p>내 돈 '+X.man(balance)+'</p>'+(targets.length&&balance>0?'<form id="giftForm"><label>받는 친구 <select name="who">'+targets.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.p.name)+'</option>').join('')+'</select></label><label>보낼 돈(만원) <input type="number" name="amount" min="1" max="'+balance+'" step="1" required value="'+Math.min(100,balance)+'"></label><button class="control">선택한 친구에게 보내기</button></form>':'<p>같은 반 친구와 보낼 돈이 있으면 보낼 수 있어.</p>')+button('close','닫기');dialog.showModal();return;
    }
    if(action==='close'){dialog.close();return}
    if(action==='qr'&&teacher){dialog.innerHTML='<h2>학생 입장 · 재접속</h2><div id="code"></div><p><a class="control" target="_blank" rel="noopener" href="'+esc(store.url)+'">학생 화면 열기</a> '+button('close','닫기')+'</p>';dialog.querySelector('#code').append(qr(440));dialog.showModal();return}
    if(action==='fullscreen'){
      const root=document.documentElement;
      if(document.body.classList.contains('expanded'))document.body.classList.remove('expanded');
      else if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
      else try{await (root.requestFullscreen||root.webkitRequestFullscreen).call(root)}catch{document.body.classList.add('expanded')}
      schedule();return;
    }
    if(action==='export'&&teacher){csv();return}
    if(action==='cmpClose'&&teacher){await store.setState({compareRole:null});return}
    if(action==='endGame'&&teacher){if(confirm('게임을 끝내고 최종 순위를 볼까?')){document.body.classList.remove('headOpen');await store.setState({phase:'final'})}return}
    if(action==='board'&&teacher){boardOpen=!boardOpen;try{localStorage.setItem('exlife.board',boardOpen?'1':'0')}catch{}last='';schedule();return}
    if(action==='bgm'&&teacher){Bgm.toggle();last='';schedule();return}
    if(action==='blind'&&teacher){const on=!state.blind;await store.setState(on?{blind:true,seed:1+Math.floor(Math.random()*1e9),shuf:Date.now()}:{blind:false});X.Snd.flip();return}   // 뒤집을 때 순서도 새로 섞는다
    if(!teacher||busy)return;
    if(action==='start')await store.setState({...playState(1),plan:X.makePlan(),seed:Math.floor(Math.random()*1e9)});
    if(action==='announce'&&phase()==='play'&&!hist()[round()]){
      const all=Object.keys(players).length,picked=Object.values(players).filter(p=>choice(p)).length;
      if(picked<all&&!confirm('아직 '+(all-picked)+'명이 인생을 고르지 않았어요. 발표하면 이 학생들은 이번 회차 돈이 그대로예요. 발표할까요?'))return;
      busy=true;try{const dir=X.directionFor(round(),state.plan);const pool=X.NEWS[dir];const used=Object.values(hist()).filter(h=>h?.dir===dir).map(h=>h.idx);const fresh=pool.map((_,i)=>i).filter(i=>!used.includes(i));const idx=(fresh.length?fresh:pool.map((_,i)=>i))[Math.floor(Math.random()*(fresh.length||pool.length))];await store.setState({phase:'news',focus:0,lives:false,hist:{[round()]:{dir,idx,opened:{},revealed:false}}});X.Snd.ding()}finally{busy=false;schedule()}}
    if(action==='pickPause'&&phase()==='play'&&state.pick&&!state.pick.done){const p=state.pick;await store.setState({pick:p.paused?{paused:false,end:Date.now()+p.left}:{paused:true,left:Math.max(0,p.end-Date.now())}});return}
    if(action==='pickEnd'&&phase()==='play'&&state.pick&&!state.pick.done){await store.setState({pick:{done:true,paused:false,left:0}});X.Snd.ding();return}
    const roleId=Number(e.target.closest('[data-role]')?.dataset.role);
    if(X.cById(roleId)){
      if(phase()==='compare')await store.setState({compareRole:roleId});
      if(phase()==='news'&&state.lives&&state.focus!==roleId){
        await store.setState({focus:roleId,hist:{[round()]:{opened:{[roleId]:true}}}});
        X.Snd.flip();
      }
      return;
    }
    if(action==='reveal'&&phase()==='news'&&guessing(hist()[round()])){revealGuess();return}
    if(action==='sortOpen'&&phase()==='news'&&state.lives&&!hist()[round()]?.sort){const op={};for(const c of X.CHARS)if(chosenStudents(c.id).length)op[c.id]=true;await store.setState({focus:0,hist:{[round()]:{sort:'open',opened:op}}});X.Snd.mystic();return}
    if(action==='sortShow'&&phase()==='news'&&hist()[round()]?.sort==='open'){await store.setState({hist:{[round()]:{sort:'shown'}}});X.Snd.ding();return}
    if(action==='closeLife'&&phase()==='news')await store.setState({focus:0});
    if(action==='lives'&&phase()==='news'&&!state.lives&&!guessing(hist()[round()])){if(round()===1&&!hist()[1]?.moneyShown){await store.setState({hist:{1:{moneyShown:true}}});X.Snd.ding();return}   // 1회차: 먼저 '1,000달러 유리·불리' 정답 공개
      if(round()===1)await store.setState({lives:true,focus:6,hist:{1:{opened:{6:true},moneyShown:true}}});else await store.setState({lives:true,focus:0,hist:{[round()]:{moneyShown:true}}})}
    if(action==='next'&&phase()==='news'&&hist()[round()]?.sort==='shown'){
      if(round()===2)await store.setState({phase:'compare',compareRole:null});
      else await store.setState(round()<X.ROUNDS?playState(round()+1):{phase:'final'});
    }
    if(action==='third'&&phase()==='compare'&&round()===2)await store.setState(playState(3));
    if(action==='more'&&phase()==='news'&&round()>=X.ROUNDS&&round()<X.MAX_ROUNDS&&hist()[round()]?.sort==='shown')await store.setState(playState(round()+1));
    if(action==='clue'&&phase()==='news'&&round()>=X.ROUNDS&&hist()[round()]?.sort==='shown'){await store.setState({phase:'clue',focus:0,lives:false,clue:{i:0,shown:false,items:X.makeClues()}});X.Snd.mystic();return}
    if(action==='clueShow'&&phase()==='clue'&&!clue().shown){revealClue();return}
    if(action==='clueNext'&&phase()==='clue'&&clue().shown&&(clue().i||0)+1<clue().items.length){await store.setState({clue:{i:(clue().i||0)+1,shown:false}});X.Snd.ding();return}
    if(action==='next'&&phase()==='clue'&&clue().shown){await store.setState({phase:'final'});return}
    if(action==='reset'&&(!teacher||confirm('이 수업을 반별 기록에 저장하고 새 수업을 시작할까요?'))){if(teacher&&Object.keys(players).length)localStorage.setItem('exlife.archive:'+classId,JSON.stringify([{at:Date.now(),state,players},...archives()]));await store.clearPlayers();await store.putState({phase:'lobby',round:1})}
  });
  // 짝짓기 카드 끌기(손가락·마우스)
  let drag=null,dragMoved=false;
  document.addEventListener('pointerdown',e=>{const c=e.target.closest('.sortStage.mine [data-sortcard]');if(!c||!guest||hist()[round()]?.sort!=='open')return;dragMoved=false;drag={id:Number(c.dataset.sortcard),x:e.clientX,y:e.clientY,el:null,src:c}});
  document.addEventListener('pointermove',e=>{if(!drag)return;if(!drag.el){if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8)return;dragMoved=true;drag.el=drag.src.cloneNode(true);drag.el.classList.add('ghost');document.body.append(drag.el);drag.src.classList.add('lifted')}
    e.preventDefault();drag.el.style.left=e.clientX+'px';drag.el.style.top=e.clientY+'px';
    document.querySelectorAll('[data-sortbox]').forEach(b=>b.classList.remove('over'));const over=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-sortbox]');over?.classList.add('over')},{passive:false});
  const dropEnd=e=>{if(!drag)return;const d=drag;drag=null;document.querySelectorAll('[data-sortbox]').forEach(b=>b.classList.remove('over'));if(!d.el)return;d.el.remove();d.src.classList.remove('lifted');
    const over=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-sortbox]');if(over){const k=over.dataset.sortbox;if(k==='pool')delete sortDraft[d.id];else sortDraft[d.id]=k;sortSel=0;X.Snd.flip()}schedule();setTimeout(()=>{dragMoved=false},0)};
  document.addEventListener('pointerup',dropEnd);document.addEventListener('pointercancel',dropEnd);
  document.addEventListener('fullscreenchange',schedule);
  let lastSec=-1;
  setInterval(()=>{
    const l=pickLeft();if(l==null)return;
    const el=document.querySelector('[data-pickleft]');if(el&&!state.pick.done)el.textContent=clockText(l);
    const box=document.querySelector('.pickClock');if(box)box.classList.toggle('hurry',l<=10000&&!state.pick.done);
    const hurry=phase()==='play'&&l>0&&l<=10000&&!state.pick.done&&!state.pick.paused;document.body.classList.toggle('funHurry',hurry);if(teacher&&hurry)window.Music.tension(l<=5000?2:1);
    const sec=Math.ceil(l/1000);if(teacher&&!state.pick.paused&&!state.pick.done&&sec<=5&&sec>0&&sec!==lastSec){lastSec=sec;X.Snd.tick()}
    if(teacher&&l<=0&&!state.pick.done&&!state.pick.paused&&!busy){busy=true;store.setState({pick:{done:true,left:0}}).then(()=>X.Snd.ding()).finally(()=>{busy=false;schedule()})}
  },250);
  // 배경음(교사 화면 = TV에서만): 신비로운 분위기 곡을 끊김 없이 반복. 첫 클릭 때 시작(브라우저 자동재생 제한).
  // 배경음(교사 화면 = TV에서만): 통통 튀는 칩튠. 첫 클릭 때 시작(브라우저 자동재생 제한).
  const Bgm={get on(){return window.Music.on},toggle(){return window.Music.toggle('life')},wake(){window.Music.wake('life')}};
  if(teacher){document.addEventListener('pointerdown',()=>Bgm.wake(),{capture:true,passive:true});document.addEventListener('visibilitychange',()=>{if(!document.hidden)Bgm.wake()})}
  // 태블릿은 별명 입력 키보드가 뜨면 전체화면을 풀어 버린다. 그때는 다음 터치(입장 버튼 등)에서 다시 전체화면으로 돌아간다.
  let wantFull=false;
  const typing=()=>{const a=document.activeElement;return !!a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)};
  const fsNow=()=>document.fullscreenElement||document.webkitFullscreenElement;
  const goFull=()=>{const root=document.documentElement;(root.requestFullscreen||root.webkitRequestFullscreen)?.call(root)?.catch?.(()=>{})};
  for(const ev of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(ev,()=>{if(fsNow())wantFull=true;else if(!typing())wantFull=false});
  document.addEventListener('click',e=>{if(wantFull&&!fsNow()&&!e.target.closest?.('input,textarea,select'))goFull()},true);
  document.addEventListener('keydown',e=>{if(e.key==='Enter'&&wantFull&&!fsNow())goFull()},true);
  try{store=await X.makeStore(ok=>{connected=ok;schedule()},teacher);store.onState(onState);store.onPlayers(a=>{players=a;onState(state)});render()}catch{app.textContent='수업을 열지 못했어. 같은 브라우저에서 재입장 QR을 다시 열어 줘.'}
})();
