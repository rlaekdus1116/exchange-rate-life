(async()=>{
  const X=window.EX, teacher=location.pathname.endsWith('/teacher.html'), guest=location.hash.startsWith('#r=');
  const app=document.querySelector('#app'),dialog=document.querySelector('#dialog'),esc=X.esc;
  const expanded=()=>Boolean(document.fullscreenElement||document.webkitFullscreenElement||document.body.classList.contains('expanded'));
  const title=c=>esc(c.label||c.name);
  const t0=Date.now();let joining=false,store,state={},players={},connected=false,busy=false,last='',scheduled=false,qrCanvas;
  const round=()=>state.round||1,phase=()=>state.phase||'lobby',hist=()=>state.hist||{},myId=()=>store?.id||'demo',my=()=>players[myId()],choice=(p,r=round())=>X.cById(p?.r?.[r]?.c);
  const standings=()=>Object.entries(players).map(([id,p])=>({id,p,score:p.score??X.balance(id,p,state)})).sort((a,b)=>b.score-a.score||a.p.name.localeCompare(b.p.name,'ko'));
  const classes=()=>{try{return JSON.parse(localStorage.getItem('exlife.classes')||'null')||{default:'기본 반'}}catch{return {default:'기본 반'}}};
  const fate=r=>r===X.ROUNDS?'<em class="fateBadge">운명의 속보 · 돈 ×2</em>':'';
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
  function card(c,active){
    const tag=active?'button':'article';
    return '<'+tag+' class="case" style="--i:'+(c.id-1)+';--dx:'+((4-c.id)*12)+'vw" '+(active?'data-card="'+c.id+'"':'')+'><i class="cardSeal" aria-hidden="true">'+icon(roleGlyph[c.id-1])+'</i><span class="caseWindow"><img src="'+c.img+'" alt=""></span><span class="storyPlate"><b>'+title(c)+'</b><small class="caseBrief">'+esc(X.storyOf(c,round()).brief)+'</small></span></'+tag+'>';
  }
  const deck=active=>'<div class="spread cases">'+X.CHARS.map(c=>card(c,active)).join('')+'</div>';
  function entry(){
    return '<section class="portal"><div><h1>환율 인생게임</h1><p>하나의 환율, 여덟 가지 인생.</p><form class="controls" id="entry"><input class="name" id="nm" required minlength="2" maxlength="30" placeholder="두 글자 이상 별명" aria-label="별명"><button class="btn" '+(!connected||joining?'disabled':'')+'>'+(joining?'입장 중…':connected?'수업 입장':'교사 화면에 연결 중…')+'</button></form>'+(!connected&&Date.now()-t0>12000?'<p class="connHint">연결이 오래 걸려? 선생님 화면이 켜져 있는지 확인하고, <b>지금 화면에 띄운 QR</b>을 다시 찍어 줘.</p>':'')+'</div>'+lobbyBoard()+'</section>';
  }
  function waiting(text) {
    return '<section class="waiting"><img class="deckBack" src="img/moon-arcana.webp" alt=""><h2>'+text+'</h2><p>선생님 발표를 기다려 줘.</p></section>';
  }
  function playedRounds(s){
    let count=X.ROUNDS;for(let k=X.BONUS_ROUND;k<=X.LAST_ROUND;k++)if(s.round===k||s.hist?.[k])count=k;
    return Array.from({length:count},(_,i)=>i+1);
  }
  const listening=()=>['news','compare'].includes(phase());
  const chosenStudents=id=>Object.values(players).filter(p=>choice(p)?.id===id);
  const opened=id=>Boolean(hist()[round()]?.opened?.[id]);
  const remaining=()=>X.CHARS.filter(c=>chosenStudents(c.id).length&&!opened(c.id)).length;
  function rolePicker(comparing=false){
    const active=comparing?state.compareRole||4:state.focus;
    return '<section class="rolePicker" aria-label="인생 고르기"><h3>'+(comparing?'어떤 인생을 비교할까?':'어떤 인생을 발표할까?')+'</h3><div>'+X.CHARS.map(c=>{
      const count=chosenStudents(c.id).length;
      const status=comparing?'':('<small>'+count+'명 · '+(opened(c.id)?'발표함':count?'발표 전':'건너뛰기 가능')+'</small>');
      return '<button type="button" data-role="'+c.id+'" aria-pressed="'+(active===c.id)+'"><span class="roleMedal">'+icon(roleGlyph[c.id-1])+'</span><span class="roleText">'+title(c)+status+'</span>'+'</button>';
    }).join('')+'</div></section>';
  }
  function roundComparison(){
    const c=X.cById(state.compareRole)||X.cById(4);
    const panels=['up','down'].map(dir=>{
      const rate=X.RATE[dir],amount=c.f(rate),good=c.upGood===(dir==='up');
      const when=[1,2].filter(r=>hist()[r]?.dir===dir);
      const cargo=c.id===4?'<div class="truck" aria-hidden="true"><span class="load">'+('<i></i>'.repeat(Math.round(amount/100)))+'</span><span class="cab"></span></div>':'';
      return '<article class="'+(good?'good':'bad')+'"><h3>달러가 '+(dir==='up'?'비싸지면 ▲':'싸지면 ▼')+'</h3><p>1달러 = '+X.comma(rate)+'원'+(when.length?' <mark>'+when.join('·')+'회차에 실제로 일어남</mark>':'')+'</p>'+cargo+'<strong>'+esc(c.fmt(amount))+'</strong><p>'+esc(c.report[dir])+'</p><p class="verdict">'+(good?'웃는 쪽':'우는 쪽')+'</p></article>';
    }).join('');
    return '<h2>같은 사람, 환율 방향만 바뀌면?</h2>'+rolePicker(true)+'<h2>'+title(c)+'</h2><p>'+esc(c.sit)+'</p><h3>'+esc(c.measure)+' · 처음(1달러 = 1,000원)에는 '+esc(c.fmt(c.f(X.BASE)))+'</h3><div class="roundPair">'+panels+'</div>'+(c.id===4?'<p>트럭의 상자 하나에 휴대폰 100대가 들어 있어.</p>':'')+'<p class="ask">이 사람은 달러를 <b>'+(c.upGood?'받아서 원으로 바꾸는':'원으로 사서 내야 하는')+'</b> 사람이야. 그래서 달러가 '+(c.upGood?'비싸지면 웃어.':'비싸지면 울어.')+'</p>'+button('third','3회차 시작 · 운명의 속보(돈 ×2)');
  }
  function endRoundControls(){
    const left=remaining(),n=hist()[round()];
    if(left)return '<p>선택한 학생이 있는 인생 '+left+'개를 더 발표해 줘.</p>';
    if(!n?.sort)return button('sortOpen','짝짓기 · 누가 웃고 누가 울었을까?');
    if(n.sort==='open'){const all=Object.values(players),done=all.filter(p=>p.r?.[round()]?.s).length;return '<p>'+done+' / '+all.length+'명 제출</p>'+button('sortShow','정답 공개')}
    if(round()<X.ROUNDS)return button('next',round()===2?'두 회차 비교하기':'다음 회차 시작');
    return button('next','최종 순위 발표')+(round()<X.LAST_ROUND?button('bonus','운명의 카드 3장 · '+(round()+1)+'회차'):'');
  }
  const rateText=n=>'1달러 '+X.comma(X.BASE)+'원 → '+X.comma(X.RATE[n.dir])+'원 '+(n.dir==='up'?'▲ 달러 비싸짐':'▼ 달러 싸짐');
  function answerLine(n){
    const all=Object.values(players),right=all.filter(p=>p.r?.[round()]?.g===n.dir).length;
    return all.length?'<p class="answer">맞힌 학생 <b>'+right+' / '+all.length+'명</b></p>':'';
  }
  function newsCard(n){
    const item=newsOf(n);
    return fate(round())+'<section class="news '+n.dir+'"><span class="tag">속보</span><h2>'+esc(item.t)+'</h2><p class="why">'+esc(item.why)+'</p>'+rateBoard(X.RATE[n.dir],n.dir)+'</section>';
  }
  const newsBar=n=>'<div class="newsBar '+n.dir+'"><span class="tag">속보</span><b>'+esc(newsOf(n).t)+'</b><em>'+rateText(n)+'</em></div>';
  function rateBoard(rate, direction){
    const motion=direction==='up'?'▲ 상승':direction==='down'?'▼ 하락':'기준 환율';
    return '<section class="fxBoard" aria-label="수업용 환율 전광판"><header><span>공항 환전소</span><small>수업용 환율</small></header><div class="fxQuote"><div><small>USD · 미국 달러</small><strong>$ 1</strong></div><i aria-hidden="true">=</i><div><small>KRW · 한국 원</small><strong>₩ '+X.comma(rate)+'</strong></div></div><footer>'+motion+(direction?' · 처음 1달러 = '+X.comma(X.BASE)+'원':'')+'</footer></section>';
  }
  const lobbyBoard=()=>'<div class="fxLobby"><div class="gardenDeck" aria-hidden="true"><i></i><i></i><i></i></div>'+rateBoard(X.BASE)+'</div>';
  function moneyNote(currency,amount,caption){
    const won=currency==='KRW';
    return '<div class="fxNote '+(won?'krw':'usd')+'"><small>'+caption+' · '+(won?'한국 원':'미국 달러')+'</small><strong>'+(won?'₩':'$')+' '+X.comma(amount)+'</strong><i aria-hidden="true">'+currency+'</i></div>';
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
  function moneyResult(p,r,n){
    const task=moneyTask(choice(p,r),r);if(!task||!n?.moneyShown)return '';
    const ans=X.moneyAnswer(task,n.dir,r),mine=p.r?.[r]?.money;
    if(mine==null)return '<section class="moneyResult none"><b>계산 문제</b><p>제출 안 함 · 정답 <strong>'+X.comma(ans)+' '+task.unit+'</strong></p></section>';
    const ok=p.r[r].mok;
    return '<section class="moneyResult '+(ok?'ok':'no')+'"><b>계산 문제 '+(ok?'정답! '+X.plusMan(X.PTS.quiz):'아쉽!')+'</b><p>내 답 <strong>'+X.comma(mine)+' '+task.unit+'</strong>'+(ok?'':' · 정답 <strong>'+X.comma(ans)+' '+task.unit+'</strong>')+'</p></section>';
  }
  // 교사 화면: 계산 문제 정답과 맞힌 학생 수
  function moneyKey(n,c){
    const r=round();if(r>X.ROUNDS||!n?.moneyShown)return '';
    const task=moneyTask(c,r);if(!task)return '';
    const ps=Object.values(players).filter(p=>(r===1||choice(p)?.id===c?.id)&&p.r?.[r]?.money!=null),ok=ps.filter(p=>p.r[r].mok).length;
    return '<div class="moneyKey"><span>계산 문제 정답</span><strong>'+X.comma(X.moneyAnswer(task,n.dir,r))+' '+task.unit+'</strong><em>맞힌 학생 '+ok+' / '+ps.length+'명</em></div>';
  }
  function moneyInput(c,n){
    const task=moneyTask(c,round());
    if(!task)return waiting('선생님 발표를 기다려 줘.');
    if(my().r?.[round()]?.money!=null)return waiting('제출 완료');
    const toWon=task.unit==='만 원';
    return newsBar(n)+'<section class="moneyQuestion"><small>'+(round()===1?'함께 환전하기':title(task.role))+'</small><h2>'+task.prompt+'</h2><p>지금 1달러 = '+X.comma(X.RATE[n.dir])+'원</p><p class="calcTip">'+(toWon?'달러 → 원: <b>달러 × '+X.comma(X.RATE[n.dir])+'</b>':'원 → 달러: <b>원 ÷ '+X.comma(X.RATE[n.dir])+'</b>')+'</p>'+calcPad(toWon)+'<form id="moneyForm"><label><input name="estimate" type="text" inputmode="numeric" pattern="[0-9,]+" maxlength="14" autocomplete="off" required aria-label="예상 금액"><b>'+task.unit+'</b></label><button class="control">제출</button></form></section>';
  }
  function moneyTotal(n){
    const r=round();if(r>X.ROUNDS||!n?.moneyShown)return '';
    const ps=Object.values(players).filter(p=>p.r?.[r]?.money!=null);
    return '<div class="moneyKey total"><span>계산 문제</span><em>맞힌 학생 '+ps.filter(p=>p.r[r].mok).length+' / '+ps.length+'명 · 맞힌 친구 '+X.plusMan(X.PTS.quiz)+'</em>'+(r===1?'':'<small>인생마다 정답은 그 인생 카드를 열면 나와</small>')+'</div>';
  }
  // 계산기: 학생 화면 계산 문제용
  let calc={open:false,expr:''};
  const calcValue=()=>{const e=calc.expr.replace(/×/g,'*').replace(/÷/g,'/');if(!/^[\d.+\-*/]+$/.test(e)||/[+\-*/.]$/.test(e))return null;try{const v=Function('return ('+e+')')();return Number.isFinite(v)?Math.round(v*100)/100:null}catch{return null}};
  function calcPad(toWon){
    if(!calc.open)return '<button type="button" class="calcOpen" data-calc="open">🧮 계산기 쓰기</button>';
    const v=calcValue(),keys=['7','8','9','÷','4','5','6','×','1','2','3','−','0','00','=','+'];
    const shown=calc.expr||'0';
    return '<div class="calc"><div class="calcScreen"><span>'+esc(shown.replace(/-/g,'−'))+'</span>'+(v!=null&&/[×÷+\-]/.test(calc.expr)?'<b>= '+X.comma(v)+'</b>':'')+'</div>'+(toWon&&v!=null&&v>=10000?'<p class="calcConv">'+X.comma(v)+'원 = <b>'+X.comma(v/10000)+'만 원</b></p>':'')+'<div class="calcKeys">'+keys.map(k=>'<button type="button" data-calc="'+k+'"'+(/[÷×−+=]/.test(k)?' class="op"':'')+'>'+k+'</button>').join('')+'</div><div class="calcRow"><button type="button" data-calc="C">지우기</button><button type="button" data-calc="back">⌫</button><button type="button" data-calc="put" class="put">답 칸에 넣기</button><button type="button" data-calc="close">닫기</button></div></div>';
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
    if(round()>X.ROUNDS)return '';
    const eligible=Object.values(players).filter(p=>moneyTask(choice(p),round()));
    return '<div class="moneyCount">'+(round()===1?'함께 환전하기 · 1,000달러':'내 역할 환전하기')+'<b>제출 '+eligible.filter(p=>p.r?.[round()]?.money!=null).length+' / '+eligible.length+'명</b></div>';
  }
  function lifePop(c,n,mine,host){
    const story=X.storyOf(c,round()),rate=X.RATE[n.dir],before=story.value(X.BASE),after=story.value(rate);
    const good=c.upGood===(n.dir==='up'),score=X.roundScore({c:c.id},n,round());
    const {won,dollars}=moneyAt(c,rate,round());
    const source=c.upGood?moneyNote('USD',dollars,'내는 돈'):moneyNote('KRW',won,'내는 돈');
    const target=c.upGood?moneyNote('KRW',won,'받는 돈'):moneyNote('USD',dollars,'받는 돈');
    const who=chosenStudents(c.id).map(p=>'<strong>'+esc(p.name)+'</strong>').join(' ');
    const bar=(label,value)=>'<div class="fxBar"><small>'+label+'</small><b>'+esc(c.fmt(value))+'</b><i aria-hidden="true" style="width:'+100*value/Math.max(before,after)+'%"></i></div>';
    return '<div class="lifePop fxPop '+(good?'good':'bad')+'" role="dialog" aria-modal="true" aria-labelledby="fxRole"><div class="fxTicket" data-ticket="'+round()+'-'+c.id+'">'+rateBoard(rate,n.dir)+'<div class="fxBody"><div class="fxProfile"><img src="'+c.img+'" alt=""><div><h2 id="fxRole">'+title(c)+'</h2><p>'+esc(story.brief)+'</p>'+(who?'<small>'+(mine?'내가 고른 인생 · ':'')+'선택한 학생</small><div class="fxNames">'+who+'</div>':'')+'</div></div><div class="fxAccount"><div class="fxNotes">'+source+'<span aria-hidden="true">→</span>'+target+'</div><h3>'+esc(story.what)+'</h3>'+bar('바뀌기 전',before)+bar('바뀐 뒤',after)+'</div></div>'+(host?moneyKey(n,round()===1?null:c):(round()===1||mine)&&my()?moneyResult(my(),round(),n):'')+'<footer class="fxFoot"><b class="fxStamp">'+X.plusMan(score)+'</b>'+(host?button('closeLife','닫기'):'')+'</footer></div></div>';
  }
  const guessing=n=>n?.revealed===false;
  const guessBtns='<div class="guessBtns"><button type="button" class="up" data-guess="up">▲ 환율 상승<small>1달러가 더 비싸져</small></button><button type="button" class="down" data-guess="down">▼ 환율 하락<small>1달러가 더 싸져</small></button></div>';
  function guessHead(n){return fate(round())+'<section class="news guess"><span class="tag">속보</span><h2>'+esc(newsOf(n).t)+'</h2></section><h3 class="guessQ">이 뉴스 뒤에 환율은? <small>맞히면 '+X.plusMan(X.PTS.pred)+'</small></h3>'}
  // 짝짓기: 8개 인생을 이번 속보에 '웃는 쪽 / 우는 쪽'으로 나누기
  // 짝짓기: '대박' 상자와 '망함' 상자에 인생 카드를 끌어다 넣기(카드를 누르고 상자를 눌러도 됨)
  let sortDraft={},sortRound=0,sortSel=0;
  const LABEL={good:'대박',bad:'망함'};
  const chip=(c,extra='',attrs='')=>'<div class="sortCard'+extra+'" data-sortcard="'+c.id+'" '+attrs+'><img src="'+c.img+'" alt="" draggable="false"><b>'+title(c)+'</b></div>';
  const box=(k,inner,note='')=>'<section class="sortBox '+k+'" data-sortbox="'+k+'"><h3>'+LABEL[k]+'</h3>'+note+'<div class="sortCards">'+inner+'</div></section>';
  function sortBoard(n){
    const all=Object.values(players),shown=n.sort==='shown',r=round();
    const right=c=>all.filter(p=>p.r?.[r]?.s?.[c.id]===X.sortAnswer(c,n)).length;
    const votes=c=>'<small class="vote">대박 '+all.filter(p=>p.r?.[r]?.s?.[c.id]==='good').length+' · 망함 '+all.filter(p=>p.r?.[r]?.s?.[c.id]==='bad').length+'</small>';
    if(shown){
      const inBox=k=>X.CHARS.filter(c=>X.sortAnswer(c,n)===k).map(c=>chip(c,'',' title=""').replace('</b></div>','</b><small class="vote">맞힌 친구 '+right(c)+' / '+all.length+'</small></div>')).join('');
      return '<section class="sortStage"><h2>짝짓기 정답</h2><p>'+rateText(n)+'</p><div class="sortBoxes">'+box('good',inBox('good'))+box('bad',inBox('bad'))+'</div></section>';
    }
    return '<section class="sortStage"><h2>짝짓기 · 이번 속보에 대박 난 인생, 망한 인생은?</h2><p>'+rateText(n)+'</p><div class="sortBoxes">'+box('good','')+box('bad','')+'</div><div class="sortPool">'+X.CHARS.map(c=>chip(c).replace('</b></div>','</b>'+votes(c)+'</div>')).join('')+'</div></section>';
  }
  function studentSort(n){
    const mine=my().r?.[round()]?.s,shown=n.sort==='shown';
    if(sortRound!==round()){sortRound=round();sortDraft={};sortSel=0}
    if(shown&&mine){const right=X.CHARS.filter(c=>mine[c.id]===X.sortAnswer(c,n)).length;
      const inBox=k=>X.CHARS.filter(c=>X.sortAnswer(c,n)===k).map(c=>{const ok=mine[c.id]===k;return chip(c,ok?' ok':' no').replace('</b></div>','</b><small class="vote">'+(ok?'맞힘':'내 답: '+(LABEL[mine[c.id]]||'없음'))+'</small></div>')}).join('');
      return '<section class="sortStage mine"><h2>'+right+' / 8 맞힘 <small>'+X.plusMan(right*X.PTS.sort)+'</small></h2><div class="sortBoxes">'+box('good',inBox('good'))+box('bad',inBox('bad'))+'</div></section>'}
    if(shown)return '<section class="panel mirror"><h2>정답이 공개됐어! 앞 화면을 봐 줘.</h2></section>';
    if(mine)return '<section class="panel mirror"><h2>제출 완료!</h2><p>선생님이 정답을 공개할 때까지 기다려.</p></section>';
    const left=X.CHARS.filter(c=>!sortDraft[c.id]);
    const inBox=k=>X.CHARS.filter(c=>sortDraft[c.id]===k).map(c=>chip(c,sortSel===c.id?' sel':'')).join('');
    return '<section class="sortStage mine"><h2>짝짓기</h2><p>'+rateText(n)+'<br>카드를 <b>대박</b>·<b>망함</b> 상자로 끌어다 놓아. (카드를 누르고 상자를 눌러도 돼) 맞힐 때마다 '+X.plusMan(X.PTS.sort)+'</p><div class="sortBoxes">'+box('good',inBox('good'))+box('bad',inBox('bad'))+'</div>'+(left.length?'<div class="sortPool" data-sortbox="pool">'+left.map(c=>chip(c,sortSel===c.id?' sel':'')).join('')+'</div>':'')+'<button class="btn" data-sortsend '+(left.length?'disabled':'')+'>'+(left.length?left.length+'장 더 넣어 줘':'제출하기')+'</button></section>';
  }
  // 빠른 판: 인생을 하나씩 열지 않고 결과를 한 번에. 교사 화면엔 반 전체, 학생 화면엔 내 결과만
  // 4·5회차 '운명의 카드 3장'(몬티홀): 속보는 아직 비밀. 학생마다 카드 3장(대박 1, 망함 2)을 받고 하나를 고르면,
  // 남은 두 장 중 망함 카드 하나가 열린다. 그 카드를 힌트 삼아 '그대로 / 바꾸기'를 정한다.
  const monty=r=>r>X.ROUNDS;
  function seeded(text){let h=2166136261;for(const ch of text){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}return ()=>{h=Math.imul(h^(h>>>15),2246822507);h=Math.imul(h^(h>>>13),3266489909);h^=h>>>16;return (h>>>0)/4294967296}}
  function montyDeal(dir){
    const rand=seeded(myId()+':'+round()+':'+(state.secret?.key||''));const pick=list=>list.splice(Math.floor(rand()*list.length),1)[0];
    const good=X.CHARS.filter(c=>c.upGood===(dir==='up')).map(c=>c.id),bad=X.CHARS.filter(c=>c.upGood!==(dir==='up')).map(c=>c.id);
    const cards=[pick(good),pick(bad),pick(bad)];for(let i=2;i>0;i--){const j=Math.floor(rand()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]]}
    return {cards,rand};
  }
  let mLocal={key:'',first:null};
  function montyView(){
    const dir=state.secret?.dir;if(!dir)return waiting('선생님이 카드를 섞는 중이야.');
    const key=round()+':'+(state.secret?.key||'');if(mLocal.key!==key)mLocal={key,first:null};
    const {cards,rand}=montyDeal(dir),good=id=>X.cById(id).upGood===(dir==='up');
    const back=(i,label)=>'<button type="button" class="mCard back'+(mLocal.first===i?' mine':'')+'" data-mcard="'+i+'"><span>'+label+'</span></button>';
    if(mLocal.first==null)return '<section class="stage monty">'+pickClock()+'<h2>운명의 카드 3장</h2><p>이번 속보는 아직 비밀이야. 세 장 중 <b>단 한 장만 대박</b>! 하나를 골라.</p><div class="mRow">'+cards.map((_,i)=>back(i,'?')).join('')+'</div></section>';
    const others=[0,1,2].filter(i=>i!==mLocal.first),badOthers=others.filter(i=>!good(cards[i]));
    const open=badOthers.length===2?badOthers[rand()<.5?0:1]:badOthers[0],rest=others.find(i=>i!==open),oc=X.cById(cards[open]);
    mLocal.open=open;mLocal.rest=rest;mLocal.cards=cards;
    return '<section class="stage monty">'+pickClock()+'<h2>잠깐! 한 장을 열어 줄게</h2><div class="mRow">'+[0,1,2].map(i=>i===open?'<div class="mCard open"><img src="'+oc.img+'" alt=""><b>'+title(oc)+'</b><small>'+esc(X.storyOf(oc,round()).brief)+'</small><em>망함</em></div>':back(i,i===mLocal.first?'내가 고른 카드':'남은 카드')).join('')+'</div><p class="mHint">이 사람은 이번 속보에 <b>망한대.</b> 그럼 환율은 어느 쪽으로 움직였을까? 힌트를 읽고 정해!</p><div class="mChoice"><button type="button" class="control" data-mstay>그대로 갈래</button><button type="button" class="control" data-mswap>남은 카드로 바꿀래</button></div></section>';
  }
  function montyStats(){
    const n=hist()[round()],ps=Object.values(players).filter(p=>p.r?.[round()]?.m&&choice(p));
    const row=(label,list)=>{const win=list.filter(p=>X.sortAnswer(choice(p),n)==='good').length;return '<div class="mStat"><span>'+label+'</span><b>'+win+' / '+list.length+'명 대박</b><i style="width:'+(list.length?100*win/list.length:0)+'%"></i></div>'};
    return '<section class="mStats"><h3>운명의 카드 결과</h3>'+row('바꾼 친구',ps.filter(p=>p.r[round()].m.sw))+row('그대로 간 친구',ps.filter(p=>!p.r[round()].m.sw))+'<p>열린 망함 카드가 환율 방향을 알려 주는 힌트였어!</p></section>';
  }
  function quickBoard(n){
    const side=k=>X.CHARS.filter(c=>X.sortAnswer(c,n)===k).map(c=>{const who=chosenStudents(c.id).map(p=>esc(p.name));return '<div class="sortCard"><img src="'+c.img+'" alt=""><b>'+title(c)+'</b><small class="vote">'+(who.length?who.join(', '):'고른 친구 없음')+'</small></div>'}).join('');
    return '<section class="sortStage"><h2>'+round()+'회차 결과 한눈에 보기</h2>'+(monty(round())?montyStats():'')+'<div class="sortBoxes">'+box('good',side('good'))+box('bad',side('bad'))+'</div></section>';
  }
  function quickMine(n,c){
    if(!c)return '<section class="panel mirror quickMine"><h2>이번 회차는 구경했어</h2><p>다음 판에 꼭 골라!</p></section>';
    const good=X.sortAnswer(c,n)==='good',pts=X.roundScore({c:c.id},n,round());
    return '<section class="panel mirror quickMine '+(good?'good':'bad')+'"><p class="slimNews">'+rateText(n)+'</p><h2 class="quickVerdict">'+(good?'대박':'망함')+'</h2><div class="sortCard"><img src="'+c.img+'" alt=""><b>'+title(c)+'</b></div><p class="quickPts">'+X.plusMan(pts)+'</p>'+(my().r?.[round()]?.m?'<p class="mMine">'+(my().r[round()].m.sw?'카드를 바꿨어':'처음 카드 그대로 갔어')+' · 처음 고른 카드: '+title(X.cById(my().r[round()].m.f))+'</p>':'')+'</section>';
  }
  function spotlight(n){
    if(n.quick&&state.lives)return newsBar(n)+quickBoard(n)+'<div class="toolbar">'+endRoundControls()+'</div>';
    if(n.sort)return newsBar(n)+sortBoard(n)+'<div class="toolbar">'+endRoundControls()+'</div>';
    if(guessing(n)){
      const all=Object.values(players),up=all.filter(p=>p.r?.[round()]?.g==='up').length,down=all.filter(p=>p.r?.[round()]?.g==='down').length;
      return '<div class="panel">'+guessHead(n)+'<div class="guessCount"><p class="up">▲ 상승<b>'+up+'</b></p><p class="down">▼ 하락<b>'+down+'</b></p><p>아직<b>'+(all.length-up-down)+'</b></p></div><div class="toolbar">'+button('reveal','정답 공개')+'</div></div>';
    }
    const c=X.cById(state.focus||0);
    if(!state.lives)return '<div class="panel">'+newsCard(n)+answerLine(n)+moneyCount()+'<div class="toolbar">'+(round()>X.ROUNDS?button('quickAll','결과 한 번에 보기'):button('lives',round()===1?'1,000달러 결과 공개':'인생 살펴보기'))+'</div></div>';
    const picker=rolePicker(),next=endRoundControls();
    return newsBar(n)+moneyTotal(n)+picker+next+(c?lifePop(c,n,false,true):'');
  }
  function student(){
    if(!guest)return '<section class="portal gardenPreview"><div><h1>환율 인생게임</h1><p>선생님 화면의 QR을 찍고 수업에 들어와.</p></div>'+lobbyBoard()+'</section><section class="gardenGallery" aria-label="인생 카드 미리보기">'+deck(false)+'</section>';
    if(!my())return entry();
    const c=choice(my()),ph=phase(),total=X.balance(myId(),my(),state);
    const header='<header class="barline"><b>'+esc(my().name)+' · '+round()+'회차</b><span>'+(!connected&&guest?'재연결 중 · ':'')+(listening()?'':'내 돈 <b class="myMoney">'+X.man(total)+'</b>')+'</span>'+(guest&&!listening()?button('donate','돈 보내기'):'')+'</header>';
    if(ph==='lobby')return header+'<section class="portal"><div><h1>입장 완료</h1><p>선생님이 시작하면 인생 카드가 펼쳐져.</p></div>'+lobbyBoard()+'</section>';
    if(ph==='final'){const rank=1+standings().filter(x=>x.score>total).length;return header+'<section class="stage"><h2>'+rank+'위 · '+X.man(total)+'</h2><p>내가 살아 본 인생</p><div class="result-list">'+playedRounds(state).map(r=>{const a=choice(my(),r);return a?'<article><img src="'+a.img+'" alt=""><div>'+r+'회차 · '+title(a)+'<small>'+X.plusMan(X.roundScore(my().r?.[r],hist()[r],r))+'</small></div></article>':''}).join('')+'</div>'+rule()+'</section>'}
    if(!c&&ph==='play'&&state.pick?.done)return header+'<section class="stage">'+pickClock()+'<h2>고르는 시간이 끝났어</h2><p>이번 회차는 구경하면서 친구들 인생을 같이 보자. 다음 회차에는 꼭 골라!</p></section>';
    if(!c&&ph==='play'&&monty(round()))return header+montyView();
    if(!c&&ph==='play')return header+'<section class="stage">'+fate(round())+pickClock()+'<h2>당신의 인생을 선택하세요</h2><p>시작 환율 <b>1달러 = 1,000원</b> · 1,000달러는 100만 원</p>'+deck(true)+'</section>';
    const n=hist()[round()];
    if(ph==='news'&&n){
      const g=my().r?.[round()]?.g;
      if(guessing(n))return header+'<section class="panel mirror">'+guessHead(n)+(g?'<p class="answer">내 선택: <b>환율 '+(g==='up'?'상승 ▲':'하락 ▼')+'</b><br>선생님이 정답을 공개할 때까지 기다려!</p>':guessBtns)+'</section>';
      if(n.quick)return header+quickMine(n,c);
      if(n.sort)return header+studentSort(n);
      if(!state.lives&&round()<=X.ROUNDS)return header+moneyInput(c,n);
      if(!state.lives)return header+'<section class="panel mirror">'+newsCard(n)+'<p class="answer '+(g===n.dir?'ok':'no')+'">'+(!g?'이번엔 고르지 않았어':g===n.dir?'정답! '+X.plusMan(X.PTS.pred):'아쉽! 정답은 환율 '+(n.dir==='up'?'상승':'하락'))+'</p></section>';
      const f=X.cById(state.focus);
      return header+'<section class="panel mirror">'+newsBar(n)+moneyResult(my(),round(),n)+'<section class="waiting"><h2>선생님이 인생을 고르는 중…</h2>'+(c?'<p>내 인생: <b>'+title(c)+'</b></p>':'')+'</section></section>'+(f?lifePop(f,n,c?.id===f.id,false):'');
    }
    if(c)return header+'<section class="waiting mine">'+fate(round())+'<img src="'+c.img+'" alt=""><h2>'+(ph==='news'?'곧 내 인생이 열려!':'선택 완료!')+'</h2><p class="myRole"><b>'+title(c)+'</b></p><ul class="myFacts"><li><span>하는 일</span>'+esc(X.storyOf(c,round()).brief)+'</li><li><span>지금 바꾸면</span><b>'+esc(c.fmt(X.storyOf(c,round()).value(X.BASE)))+'</b></li><li class="soft">속보가 뜨면 이 금액이 바뀌어</li></ul></section>';
    return header+waiting('선생님이 발표하고 있어');
  }
  function board(){
    const rows=standings();let rank=0,previous;
    const join=phase()==='lobby'?'<section class="gardenJoin"><h2>수업 입장</h2><button class="gardenCode" data-action="qr" aria-label="학생 입장 QR 확대"></button></section>':'';
    return '<aside class="scores">'+join+'<h2>실시간 순위</h2><div class="scoreCount">참여 학생 <b>'+rows.length+'명</b> · 시작 '+X.man(X.START)+'</div><ol>'+rows.map((x,i)=>{if(x.score!==previous){rank=i+1;previous=x.score}return '<li data-place="'+rank+'" data-rank-id="'+esc(x.id)+'" data-score="'+x.score+'"><span>'+rank+'위</span><span>'+esc(x.p.name)+'</span><b>'+X.man(x.score)+'</b></li>'}).join('')+'</ol>'+(!rows.length?'학생 입장을 기다리는 중':'')+'</aside>';
  }
  function rule(){
    const li=list=>list.map(c=>'<li><img src="'+c.img+'" alt="">'+title(c)+'</li>').join('');
    return '<section class="wrapup"><h2>정리 · 환율이 오르면 (달러가 비싸지면)</h2><div class="sides"><article class="good"><h3>웃는 사람</h3><p>달러를 <b>받아서</b> 원으로 바꾸는 사람</p><ul>'+li(X.CHARS.filter(c=>c.upGood))+'</ul></article><article class="bad"><h3>우는 사람</h3><p>원으로 달러를 <b>사서</b> 내야 하는 사람</p><ul>'+li(X.CHARS.filter(c=>!c.upGood))+'</ul></article></div><p class="term">교과서 말로 하면: 환율 상승 = 원화 가치 하락 → 수출 유리 · 수입 불리 · 해외여행·유학 부담 ↑ · 외국 빚 갚기 부담 ↑</p><p class="term">환율이 내리면? 웃는 쪽과 우는 쪽이 그대로 뒤바뀌어.</p></section>';
  }
  function yenTrip(){
    if(!state.yenTrip)return '<div class="yenInvite">'+button('yenOpen','일본 수학여행 · 엔화 카드 열기')+'</div>';
    const budget=40000,oldRate=1000,newRate=800;
    const yenAt=rate=>X.comma(budget/rate*100)+'엔';
    const result=state.yenTrip==='revealed';
    return '<section class="yenTrip"><h3>일본 수학여행</h3><div class="fxBoard"><header><span>일본 엔 · JPY</span><small>수업용 환율</small></header><div class="fxQuote"><div><small>처음 · 100엔 값</small><strong>₩ '+X.comma(oldRate)+'</strong></div><i>→</i><div><small>지금 · 100엔 값</small><strong>₩ '+X.comma(newRate)+'</strong></div></div></div><p>여행 용돈은 그대로 4만 원이야. 지금 바꾸면 엔화를 더 받을까, 덜 받을까?</p>'+(result?'<div class="yenAnswer"><span>처음 <b>'+yenAt(oldRate)+'</b></span><i>→</i><span>지금 <b>'+yenAt(newRate)+'</b></span></div><p>100엔을 사는 데 드는 한국 돈이 줄었어. 같은 용돈으로 <b>1,000엔 더</b> 받아.</p>':button('yenReveal','비교 결과 공개'))+'</section>';
  }
  function finale(){
    const top=standings().slice(0,3),medal=['1','2','3'];
    return '<h2>최종 순위</h2><div class="podium">'+top.map((x,i)=>'<div class="p'+(i+1)+'"><span>'+medal[i]+'</span><b>'+esc(x.p.name)+'</b><em>'+X.man(x.score)+'</em></div>').join('')+'</div>'+yenTrip()+rule()+'<p class="ask">생각해 보기 · 환율이 오르면 우리 집은 웃을까, 울까? 해외여행, 해외 직구, 수출 회사에 다니는 가족을 떠올려 봐.</p><div class="toolbar">'+button('reset','기록 저장하고 새 수업 시작')+'</div>';
  }
  function teacherView(){
    const ph=phase(),r=round(),n=hist()[r],picked=Object.values(players).filter(p=>choice(p)).length;
    let main='';
    if(ph==='lobby')main='<section class="hosthero"><div><h2>환율 인생게임</h2><p>학생은 QR을 찍고 입장해.</p>'+button('start','1회차 시작')+'</div>'+lobbyBoard()+'</section>';
    else if(ph==='play'){const p=state.pick;main=fate(r)+pickClock()+'<h2>당신의 인생을 선택하세요</h2><p>지금 1달러 = 1,000원 · '+picked+' / '+Object.keys(players).length+'명 선택 완료</p><progress class="pickMeter" aria-label="역할을 선택한 학생 수" max="'+Math.max(1,Object.keys(players).length)+'" value="'+picked+'"></progress><div class="pickControls">'+(p&&!p.done?button('pickPause',p.paused?'시간 다시 가기':'시간 멈추기')+button('pickEnd','지금 마감'):'')+button('announce','속보 발표',busy)+'</div>'+(monty(r)?'<section class="mTeacher"><h3>운명의 카드 3장</h3><p>학생마다 카드 3장 중 하나를 고르면, 남은 카드 중 <b>망함 카드 한 장</b>이 열려. 그걸 힌트로 바꿀지 말지 정해. 속보는 아직 비밀!</p></section>':deck(false))}
    else if(ph==='news'&&n)main=spotlight(n);
    else if(ph==='compare')main=roundComparison();
    else main=finale();
    return '<header class="barline"><h1>환율 인생게임</h1><div class="toolbar">'+button('classes',esc(className())+' · 반 선택')+'<span>'+r+'회차 · '+(connected?'입장 연결됨':'입장 연결 확인 중')+'</span>'+button('export','기록 CSV')+button('bgm',Bgm.on?'음악 끄기':'음악 켜기')+button('fullscreen',expanded()?'전체화면 종료':'전체화면')+'<a class="control" href="fx-teacher.html">수요·공급 구별하기 ▶</a></div></header><div class="hostGrid" data-phase="'+esc(ph)+'"><section class="panel">'+main+'</section>'+board()+'</div>';
  }
  function qr(size){
    if(!qrCanvas){const q=new QRCode(0,1);q.addData(store.url);q.make();const n=q.getModuleCount(),c=document.createElement('canvas');c.width=c.height=(n+8)*5;const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#082727';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))ctx.fillRect((x+4)*5,(y+4)*5,5,5);qrCanvas=c}const c=document.createElement('canvas');c.width=c.height=qrCanvas.width;c.getContext('2d').drawImage(qrCanvas,0,0);c.style.maxWidth=size+'px';return c;
  }
  let newsKey,played='',revealedRound;
  function breaking(){
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const d=document.createElement('div');d.className='breaking';d.innerHTML='<b>속보</b><span>달러 값이 움직였다!</span>';document.body.append(d);X.Snd.alarm();setTimeout(()=>d.remove(),2200);
  }
  function onState(s){
    const k=s.phase==='news'?s.round+'/'+s.hist?.[s.round]?.idx+'/'+s.hist?.[s.round]?.dir:null;
    if(newsKey!==undefined&&k&&k!==newsKey)breaking();
    newsKey=k;state=s;
    const c=guest&&choice(players[myId()]),n=hist()[round()];
    const rv=s.phase==='news'&&s.hist?.[s.round]?.revealed===true?s.round:0,mg=guest&&players[myId()]?.r?.[s.round]?.g;
    if(rv&&rv!==revealedRound&&revealedRound!==undefined&&mg)(mg===s.hist[s.round].dir?X.Snd.win:X.Snd.lose)();
    revealedRound=rv;
    const f=X.cById(s.focus),key=s.phase==='news'&&s.lives&&f?round()+'/'+f.id:'';
    if(key&&key!==played){
      played=key;const good=f.upGood===(n.dir==='up'),loud=teacher||c?.id===f.id;
      if(loud)(good?X.Snd.fanfare:X.Snd.ttiroli)();
    }
    schedule();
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
    for(const {name} of [...o.attributes])if(!n.hasAttribute(name))o.removeAttribute(name);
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
      dialog.innerHTML='<p>'+(state.gifts?.[key]?esc(players[to].name)+'에게 '+X.man(amount)+'을 보냈어.':'전송을 확인하지 못했어. 기부 내역과 남은 돈을 확인해 줘.')+'</p>'+button('close','닫기');return;
    }
    if(e.target.id!=='entry'||!guest)return;e.preventDefault();const name=document.querySelector('#nm').value.trim();if(name.length<2)return;const btn=e.target.querySelector('button');if(btn){btn.disabled=true;btn.textContent='입장 중…'}document.activeElement?.blur?.();joining=true;try{await store.setPlayer(myId(),{name,t:Date.now()})}finally{joining=false;schedule()}});
  document.addEventListener('click',async e=>{
    const ck=e.target.closest('[data-calc]');if(ck&&guest){calcKey(ck.dataset.calc);X.Snd.tap();schedule();return}
    const mc=e.target.closest('[data-mcard]');
    if(guest&&mc&&phase()==='play'&&monty(round())&&!state.pick?.done&&!choice(my())&&mLocal.first==null){mLocal.first=Number(mc.dataset.mcard);X.Snd.flip();schedule();return}
    const ms=e.target.closest('[data-mstay],[data-mswap]');
    if(guest&&ms&&!busy&&phase()==='play'&&monty(round())&&!state.pick?.done&&!choice(my())&&mLocal.first!=null){
      const sw=ms.hasAttribute('data-mswap'),final=mLocal.cards[sw?mLocal.rest:mLocal.first];busy=true;
      try{X.Snd.flip();await store.setPlayer(myId(),{r:{[round()]:{c:final,m:{a:mLocal.cards,f:mLocal.cards[mLocal.first],o:mLocal.cards[mLocal.open],sw}}}})}finally{busy=false;schedule()}return}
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
    if(action==='donate'&&guest&&!listening()){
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
    if(action==='bgm'&&teacher){Bgm.toggle();last='';schedule();return}
    if(!teacher||busy)return;
    if(phase()==='final'&&action==='yenOpen'&&!state.yenTrip){await store.setState({yenTrip:'question'});return}
    if(phase()==='final'&&action==='yenReveal'&&state.yenTrip==='question'){await store.setState({yenTrip:'revealed'});return}
    if(action==='start')await store.setState({...playState(1),plan:X.makePlan()});
    if(action==='announce'&&phase()==='play'&&!hist()[round()]){
      const all=Object.keys(players).length,picked=Object.values(players).filter(p=>choice(p)).length;
      if(picked<all&&!confirm('아직 '+(all-picked)+'명이 인생을 고르지 않았어요. 발표하면 이 학생들은 이번 회차 돈이 그대로예요. 발표할까요?'))return;
      busy=true;try{const dir=monty(round())&&state.secret?.dir?state.secret.dir:X.directionFor(round(),state.plan);const pool=X.NEWS[dir];const used=Object.values(hist()).filter(h=>h?.dir===dir).map(h=>h.idx);const fresh=pool.map((_,i)=>i).filter(i=>!used.includes(i));const idx=(fresh.length?fresh:pool.map((_,i)=>i))[Math.floor(Math.random()*(fresh.length||pool.length))];await store.setState({phase:'news',focus:0,lives:false,hist:{[round()]:{dir,idx,opened:{},revealed:!monty(round())?false:true}}});X.Snd.ding()}finally{busy=false;schedule()}}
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
    if(action==='reveal'&&phase()==='news'&&guessing(hist()[round()])){await store.setState({hist:{[round()]:{revealed:true}}});X.Snd.ding()}
    if(action==='sortOpen'&&phase()==='news'&&!remaining()&&!hist()[round()]?.sort){await store.setState({focus:0,hist:{[round()]:{sort:'open'}}});X.Snd.mystic();return}
    if(action==='sortShow'&&phase()==='news'&&hist()[round()]?.sort==='open'){await store.setState({hist:{[round()]:{sort:'shown'}}});X.Snd.ding();return}
    if(action==='closeLife'&&phase()==='news')await store.setState({focus:0});
    if(action==='lives'&&phase()==='news'&&!state.lives&&!guessing(hist()[round()])){if(round()===1)await store.setState({lives:true,focus:6,hist:{1:{opened:{6:true},moneyShown:true}}});else await store.setState({lives:true,focus:0,hist:{[round()]:{moneyShown:true}}})}
    if(action==='next'&&phase()==='news'&&!remaining()&&hist()[round()]?.sort==='shown'){
      if(round()===2)await store.setState({phase:'compare',compareRole:4});
      else await store.setState(round()<X.ROUNDS?playState(round()+1):{phase:'final'});
    }
    if(action==='third'&&phase()==='compare'&&round()===2)await store.setState(playState(3));
    if(action==='bonus'&&phase()==='news'&&!remaining()&&hist()[round()]?.sort==='shown'&&round()>=X.ROUNDS&&round()<X.LAST_ROUND)await store.setState({...playState(round()+1),secret:{dir:Math.random()<.5?'up':'down',key:Math.random().toString(36).slice(2,8)}});
    if(action==='quickAll'&&phase()==='news'&&round()>X.ROUNDS&&!guessing(hist()[round()])){await store.setState({lives:true,focus:0,hist:{[round()]:{quick:true,sort:'shown',opened:Object.fromEntries(X.CHARS.map(c=>[c.id,true]))}}});X.Snd.fanfare();return}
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
    const sec=Math.ceil(l/1000);if(teacher&&!state.pick.paused&&!state.pick.done&&sec<=5&&sec>0&&sec!==lastSec){lastSec=sec;X.Snd.tick()}
    if(teacher&&l<=0&&!state.pick.done&&!state.pick.paused&&!busy){busy=true;store.setState({pick:{done:true,left:0}}).then(()=>X.Snd.ding()).finally(()=>{busy=false;schedule()})}
  },250);
  // 배경음(교사 화면 = TV에서만): 신비로운 분위기 곡을 끊김 없이 반복. 첫 클릭 때 시작(브라우저 자동재생 제한).
  const Bgm=(()=>{let ac,src,buf,loading,on=localStorage.getItem('exlife.bgm')!=='off';
    const start=async()=>{if(!on||src)return;ac||=new (window.AudioContext||window.webkitAudioContext)();ac.resume().catch(()=>{});
      loading||=fetch('bgm.mp3').then(r=>r.arrayBuffer()).then(b=>ac.decodeAudioData(b)).then(b=>buf=b).catch(()=>{loading=null});
      await loading;if(!buf||src||!on)return;const g=ac.createGain();g.gain.value=.5;src=ac.createBufferSource();src.buffer=buf;src.loop=true;src.connect(g);g.connect(ac.destination);src.start()};
    const stop=()=>{try{src?.stop()}catch{}src=null};
    return {get on(){return on},start,toggle(){on=!on;localStorage.setItem('exlife.bgm',on?'on':'off');on?start():stop();return on},wake(){if(on){if(ac?.state!=='running')ac?.resume().catch(()=>{});start()}}}})();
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
