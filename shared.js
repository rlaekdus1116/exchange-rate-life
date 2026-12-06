window.EX = (function () {
  'use strict';

  /* ───────── 환율 ───────── */
  const BASE = 1000;                 // 시작 환율: 1달러 = 1,000원
  const RATE = { up: 2000, down: 500 };
  const ROUNDS = 3;                  // 3회차는 '운명의 속보' (점수 2배)
  const BONUS_ROUND = ROUNDS + 1;
  // 모든 회차 무작위. (예전: 1회차 무조건 상승·2회차 무조건 하락 → 먼저 한 반이 소문내면 다음 반은 정답을 알고 고름)
  // 두 방향 비교는 2회차 뒤 비교 화면이 실제 결과와 상관없이 '오르면/내리면'을 나란히 보여 준다.
  const directionFor = () => Math.random() < .5 ? 'up' : 'down';
  const MULT = r => (r === ROUNDS ? 2 : 1);

  /* ───────── 점수 ───────── */
  const PTS = { win: 300, same: 150, lose: 0, pred: 100, quiz: 100, hint: -30 };

  /* ───────── 돈 표시 ───────── */
  const comma = n => Math.round(n).toLocaleString('ko-KR');
  const usd = n => comma(n) + '달러';
  const won = n => n >= 1e8 ? comma(n / 1e8) + '억원' : n >= 1e4 ? comma(n / 1e4) + '만원' : comma(n) + '원';

  /* ───────── 인생 카드 8종 ─────────
     f(환율) = 이 사람에게 돌아오는 결과 / fmt = 표시 방법
     upGood: 환율이 오르면 좋은 사람(true) / 나쁜 사람(false)
     img: 그림 파일을 넣으면 이모지 대신 그림이 나와요 (예: 'img/char_1.png') */
  const CHARS = [
    { id: 1, label: '🎓 미국 유학생', name: "미국에서 공부하는 학생", e: '🎓', img: 'img/scene_1.webp', color: '#ffb3c7', upGood: false,
      sit: "가족이 한국 돈 300만 원을 보내 줬어. 미국에서 쓰려면 달러로 바꿔야 해.",
      task: '300만원을 달러로 바꾸기', now: '지금 바로 바꿀래', later: '속보 보고 바꿀래',
      role: "미국 학교에 다녀. 한국에서 가족이 보내 준 돈으로 밥을 사 먹고 책도 사.", measure: "미국에서 쓸 생활비", report: {"up": "같은 300만 원을 바꿔도 달러를 덜 받아. 밥과 책을 살 돈이 줄었어.", "down": "같은 300만 원을 바꿨는데 달러를 더 받아. 밥과 책을 살 돈이 늘었어."},
      f: r => 3000000 / r, fmt: usd, what: '가족이 보낸 300만원',
      q: '가족이 보낸 300만원은 몇 달러가 될까?', hint: '원 ÷ 환율 = 달러',
      win: '달러가 두 배?! 한 학기 버틸 수 있어 🍔', same: '아껴 쓰면 되겠지…', lose: '햄버거 대신 식빵이다,, 배고파 😭' },
    { id: 2, label: '🏭 코리안드림 공장 청년', name: "한국 공장에서 일하는 사람", e: '👷', img: 'img/scene_2.webp', color: '#ffd59e', upGood: false,
      sit: "외국에서 와서 한국 공장에서 일해. 월급 200만 원을 고향 가족에게 보내. 가족은 달러로 받아.",
      task: '월급 200만원을 달러로 송금', now: '지금 바로 보낼래', later: '속보 보고 보낼래',
      role: "한국 공장에서 일하고 월급을 원으로 받아. 그 돈을 달러로 바꿔 고향 가족에게 보내.", measure: "가족에게 보낼 돈", report: {"up": "달러가 비싸져서 같은 월급으로 살 수 있는 달러가 줄었어. 가족에게 덜 보내게 돼.", "down": "달러가 싸져서 같은 월급으로 달러를 더 많이 살 수 있어. 가족에게 더 보내게 돼."},
      f: r => 2000000 / r, fmt: usd, what: '월급 200만원',
      q: '월급 200만원은 몇 달러가 될까?', hint: '원 ÷ 환율 = 달러',
      win: '이번 달은 가족한테 넉넉히 보낸다! 💌', same: '이번 달도 고생했다', lose: '똑같이 일했는데 보낼 돈이 반토막.. 💔' },
    { id: 3, label: '📈 미국 주식 사는 개미', name: "미국 회사 주식을 사는 사람", e: '🚗', img: 'img/scene_3.webp', color: '#c9b8ff', upGood: false,
      sit: "모아 둔 500만 원으로 미국 전기차 회사의 주식을 살 거야. 미국 주식은 달러로 사.",
      task: '500만원을 달러로 환전해서 주식 사기', now: '지금 바로 환전할래', later: '속보 보고 환전할래',
      role: "한국에 살면서 미국 회사의 주식을 사. 주식을 사면 그 회사의 작은 주인이 돼.", measure: "주식을 사는 데 쓸 수 있는 돈", report: {"up": "달러가 비싸져서 바꿔 받는 달러가 줄었어. 주식값이 그대로라면 살 수 있는 주식도 줄어.", "down": "달러가 싸져서 바꿔 받는 달러가 늘었어. 주식값이 그대로라면 주식을 더 살 수 있어."},
      f: r => 5000000 / r, fmt: n => usd(n) + '어치', what: '500만원으로 살 수 있는 주식',
      q: '500만원으로 몇 달러어치 주식을 살 수 있을까?', hint: '원 ÷ 환율 = 달러',
      win: '두 배로 산다!! 가즈아 🚀', same: '계획대로 샀다. 존버 간다', lose: '살.. 살.. 살 게 반토막.. 😵' },
    { id: 4, label: '📦 수입 사장님', name: "미국 휴대폰을 사 오는 사장님", e: '📦', img: 'img/scene_4.webp', color: '#b8e2ff', upGood: false,
      sit: "가게에 쓸 돈은 2억 원이야. 미국에서 휴대폰 한 대를 살 때마다 1,000달러를 내.",
      task: '2억원으로 미국 휴대폰 수입하기', now: '지금 바로 수입할래', later: '속보 보고 수입할래',
      role: "미국에서 휴대폰을 사 와서 한국 가게에서 팔아. 미국에 휴대폰값을 달러로 내.", measure: "가게에 들여올 휴대폰", report: {"up": "한 대를 사는 데 100만 원이 들었는데 이제 200만 원이 들어. 같은 돈으로 절반만 사 올 수 있어.", "down": "한 대를 사는 데 100만 원이 들었는데 이제 50만 원이면 돼. 같은 돈으로 두 배를 사 올 수 있어."},
      f: r => 2e8 / (r * 1000), fmt: n => comma(n) + '대', what: '2억원으로 들여올 수 있는 휴대폰',
      q: '2억원으로 휴대폰(1대 1,000달러)을 몇 대 들여올 수 있을까?', hint: '1대 값(원) = 1,000달러 × 환율',
      win: '창고가 꽉 찼다! 사장님 부자 되세요 📱', same: '평소만큼 들여왔다', lose: '반밖에 못 들여와… 손님한테 뭐 팔지? 😤' },
    { id: 5, label: '🏦 달러 빚진 사장님', name: "미국 은행에 빚을 갚는 사장님", e: '💸', img: 'img/scene_5.webp', color: '#ffc2a8', upGood: false,
      sit: "은행에 갚을 돈은 1만 달러야. 빌린 달러 수는 그대로야.",
      task: '빚 10,000달러를 원화로 갚기', now: '지금 바로 갚을래', later: '속보 보고 갚을래',
      role: "가게를 열 때 미국 은행에서 달러를 빌렸어. 한국에서 번 돈을 달러로 바꿔서 갚아.", measure: "빚을 갚으려면 필요한 한국 돈", report: {"up": "1만 달러를 사려면 한국 돈을 두 배로 내야 해. 같은 빚을 갚기가 더 힘들어졌어.", "down": "1만 달러를 사는 데 한국 돈이 절반만 들어. 같은 빚을 갚기가 더 쉬워졌어."},
      f: r => 10000 * r, fmt: won, what: '갚아야 할 돈(원화)',
      q: '빚 10,000달러를 갚으려면 원화로 얼마가 필요할까?', hint: '달러 × 환율 = 원',
      win: '빚이 줄었다!! 이게 되네 🙌', same: '천만원 갚고 깔끔하게 끝', lose: '갚을 돈이 왜 이렇게 늘었어?! 😱' },
    { id: 6, label: '🚢 수출 사장님', name: "한국 휴대폰을 미국에 파는 사장님", e: '🚢', img: 'img/scene_6.webp', color: '#a8f0d4', upGood: true,
      sit: "미국 가게에 휴대폰을 한 대 팔고 1,000달러를 받았어. 이제 한국 돈으로 바꿀 거야.",
      task: '판매 대금 1,000달러를 원화로 바꾸기', now: '지금 바로 바꿀래', later: '속보 보고 바꿀래',
      role: "한국에서 만든 휴대폰을 미국 가게에 팔아. 미국 가게가 휴대폰값을 달러로 줘.", measure: "휴대폰 한 대를 팔고 받는 한국 돈", report: {"up": "똑같이 한 대를 팔았어. 받은 달러를 한국 돈으로 바꾸니 전보다 더 많이 받아.", "down": "똑같이 한 대를 팔았어. 받은 달러를 한국 돈으로 바꾸니 전보다 적게 받아."},
      f: r => 1000 * r, fmt: won, what: '1대 팔고 받는 원화',
      q: '1,000달러를 원화로 바꾸면 얼마일까?', hint: '달러 × 환율 = 원',
      win: '같은 폰 팔았는데 돈이 두 배?! 💰', same: '1대 팔아서 100만원, 평소대로', lose: '팔아도 남는 게 없네… 😓' },
    { id: 7, label: '💻 구글 개발자', name: "미국에서 일하는 개발자", e: '💼', img: 'img/scene_7.webp', color: '#fff0a0', upGood: true,
      sit: "미국 구글에서 일해. 월급에서 2,000달러를 한국에 계신 엄마에게 보내. 엄마는 원으로 바꿔서 써.",
      task: '엄마께 2,000달러 보내기', now: '지금 바로 보낼래', later: '속보 보고 보낼래',
      role: "미국 회사에서 컴퓨터 프로그램을 만들어. 월급을 달러로 받아 한국에 계신 엄마에게 보내.", measure: "엄마가 받는 한국 돈", report: {"up": "보낸 달러는 똑같아도 달러 한 장을 더 많은 원으로 바꿀 수 있어. 엄마가 쓸 돈이 늘었어.", "down": "보낸 달러는 똑같아도 달러 한 장을 더 적은 원으로 바꿔. 엄마가 쓸 돈이 줄었어."},
      f: r => 2000 * r, fmt: won, what: '엄마가 받는 원화',
      q: '엄마가 받는 2,000달러는 원화로 얼마일까?', hint: '달러 × 환율 = 원',
      win: '엄마: 같은 2,000달러인데 두 배네? 내 자식 최고 💕', same: '엄마: 고마워~', lose: '엄마: 이번 달은 좀 적네..? ^^' },
    { id: 8, label: '🇺🇸 한국 주식 사는 미국인', name: "한국 회사 주식을 사는 미국인", e: '📈', img: 'img/scene_8.webp', color: '#d7f5a3', upGood: true,
      sit: "5만 달러를 한국 돈으로 바꿔 주식을 살 거야. 주식 한 주의 값은 계속 10만 원이야.",
      task: '5만 달러를 원화로 바꿔 주식 사기', now: '지금 바로 살래', later: '속보 보고 살래',
      role: "미국에 살면서 한국 회사의 주식을 사. 한국 주식은 한국 돈으로 사야 해.", measure: "살 수 있는 한국 주식", report: {"up": "같은 달러를 원으로 바꾸니 한국 돈이 늘었어. 한 주 값이 그대로여서 주식을 더 살 수 있어.", "down": "같은 달러를 원으로 바꾸니 한국 돈이 줄었어. 한 주 값이 그대로여서 주식을 덜 사게 돼."},
      f: r => 50000 * r / 100000, fmt: n => comma(n) + '주', what: '살 수 있는 주식 수',
      q: '5만 달러로 한국 회사 주식(1주 10만원)을 몇 주 살 수 있을까?', hint: '달러 × 환율 = 원, 그다음 ÷ 10만원',
      win: 'Wow! 두 배로 샀어! 🇰🇷👍', same: 'Okay, 계획대로 샀어', lose: 'Oh no… 반밖에 못 샀어 😢' }
  ];
  const cById = id => CHARS.find(c => c.id === id);

  /* ───────── 랜덤 속보 ───────── */
  const NEWS = {
    up: [
      { t: '전 세계 사람들이 "미국 회사에 돈 맡기자!" 줄 섰다', why: '미국에 돈을 맡기려면 달러가 필요해 → 달러를 사려는 사람 ↑' },
      { t: '미국 은행 이자가 올랐다! "미국 은행에 저금하자"', why: '이자를 더 주는 미국 은행에 맡기려고 달러를 사려는 사람 ↑' },
      { t: '세계 곳곳이 불안! "제일 믿을 만한 돈은 달러"', why: '불안하면 사람들이 달러를 사 모아 → 달러 값 ↑' },
      { t: '외국 사람들이 한국에 넣어 둔 돈을 빼서 떠난다', why: '원화를 달러로 바꿔서 나가 → 달러를 사려는 사람 ↑' }
    ],
    down: [
      { t: '한국 반도체, 외국에 엄청 팔렸다!', why: '물건값으로 받은 달러가 한국에 많이 들어와 → 달러가 흔해짐' },
      { t: '케이팝 콘서트 보러 외국인 관광객 폭주!', why: '관광객이 가져온 달러를 원화로 바꿔 → 달러가 흔해짐' },
      { t: '미국 은행 이자가 내렸다! "미국 은행에 맡길 이유가 없네"', why: '미국에 맡겨 둔 달러를 빼서 팔아 → 달러 값 ↓' },
      { t: '외국 사람들이 "한국 회사에 돈 맡기자!" 몰려온다', why: '달러를 원화로 바꿔서 들어와 → 달러가 흔해짐' }
    ]
  };

  /* ───────── 계산 ───────── */
  // 이번 회차 결과: 'win' | 'same' | 'lose' | null(카드 없음)
  function outcome(rr,news) {
    if (!cById(rr?.c) || !news) return null;
    return cById(rr.c).upGood === (news.dir === 'up') ? 'win' : 'lose';
  }
  const rateOf = (_,news) => RATE[news.dir];
  // 속보 보고 상승·하락 맞히기: 정답 공개 뒤 +100점
  const guessScore = (rr,news) => news?.revealed === true && rr?.g && rr.g === news.dir ? PTS.pred : 0;
  function roundScore(rr,news,round) {
    const g = guessScore(rr,news);
    if (news && 'opened' in news && !(news.opened || {})[rr?.c]) return g;
    return g + (outcome(rr,news)==='win' ? PTS.win*MULT(round) : 0);
  }
  function total(p, hist) {
    let s = 0; for (let r = 1; r <= BONUS_ROUND; r++) s += roundScore(((p && p.r) || {})[r], (hist || {})[r], r);
    return s;
  }
  function balance(id,p,state){
    return total(p,state.hist||{})+Object.values(state.gifts||{}).reduce((sum,g)=>sum+(g.to===id?g.amount:0)-(g.from===id?g.amount:0),0);
  }
  const wins = (p, hist) => { let n = 0; for (let r = 1; r <= BONUS_ROUND; r++) if (outcome(((p && p.r) || {})[r], (hist || {})[r]) === 'win') n++; return n; };

  /* 계산 문제 보기 4개 (학생마다 순서는 다르지만 다시 열어도 같은 순서) */
  function seeded(str) { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
  function quiz(c, dir, seed) {
    const r = RATE[dir], other = dir === 'up' ? RATE.down : RATE.up, extreme = dir === 'up' ? 4000 : 250;
    const ans = c.fmt(c.f(r));
    const opts = [ans, c.fmt(c.f(BASE)), c.fmt(c.f(other)), c.fmt(c.f(extreme))];
    const rnd = seeded(seed || 'x');
    for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
    return { q: `환율이 1달러 = ${comma(r)}원이 됐어. ${c.q}`, opts, ans, hint: c.hint, rate: r };
  }

  /* 빈 카드가 가장 적은 캐릭터 중에서, 지난 회차에 안 했던 걸로 */
  function pickChar(players, round, myId) {
    const me = players[myId] || {}, used = new Set(Object.values(me.r || {}).map(x => x && x.c).filter(Boolean));
    const cnt = {}; CHARS.forEach(c => cnt[c.id] = 0);
    Object.keys(players).forEach(k => { const x = ((players[k] || {}).r || {})[round]; if (x && x.c && k !== myId) cnt[x.c]++; });
    let pool = CHARS.filter(c => !used.has(c.id)); if (!pool.length) pool = CHARS.slice();
    const min = Math.min(...pool.map(c => cnt[c.id]));
    pool = pool.filter(c => cnt[c.id] === min);
    return pool[Math.floor(Math.random() * pool.length)].id;
  }

  /* ───────── 저장소 (Firebase / 체험 모드) ───────── */
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  function deep(a, b) { const o = { ...(a || {}) }; Object.keys(b || {}).forEach(k => { o[k] = isObj(b[k]) && isObj(o[k]) ? deep(o[k], b[k]) : b[k]; }); return o; }
  function makeLocalStore(K = 'exRoom:') {
    const subs = { state: [], players: [] };
    const read = k => { try { return JSON.parse(localStorage.getItem(K + k) || 'null'); } catch (e) { return null; } };
    const fire = k => { const v = read(k) || {}; (subs[k] || []).forEach(f => f(v)); };
    const write = (k, v) => { try { localStorage.setItem(K + k, JSON.stringify(v)); } catch (e) { } fire(k); };
    addEventListener('storage', e => { if (e.key === K + 'state') fire('state'); if (e.key === K + 'players') fire('players'); });
    return {
      mode: 'local',
      onState(cb) { subs.state.push(cb); cb(read('state') || {}); },
      async setState(p) { write('state', deep(read('state') || {}, p)); },
      async putState(s) { write('state', s); },
      onPlayers(cb) { subs.players.push(cb); cb(read('players') || {}); },
      async getPlayer(id) { return (read('players') || {})[id] || null; },
      async setPlayer(id, p) { const a = read('players') || {}; a[id] = deep(a[id] || {}, p); write('players', a); },
      async clearPlayers() { write('players', {}); }
    };
  }
  async function makeStore(onStatus,teacher=false) { return Classroom.open(makeLocalStore,onStatus,teacher); }
  /* ───────── 소리 (코드로 만든 효과음) ───────── */
  const Snd = (() => {
    let ac = null, on = true;
    const ctx = () => { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } if (ac && ac.state === 'suspended') ac.resume(); return ac; };
    function tone(f, t0, len, type, v) { const a = ctx(); if (!a || !on) return; const o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.value = f; const t = a.currentTime + t0; g.gain.setValueAtTime(v || .18, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + len + .02); }
    return {
      get on() { return on; }, toggle() { on = !on; return on; },
      tap() { tone(520, 0, .06, 'square', .06); },
      flip() { tone(660, 0, .08, 'triangle', .14); tone(990, .07, .14, 'triangle', .14); },
      tick() { tone(1400, 0, .03, 'square', .05); },
      alarm() { [0, .22, .44].forEach(t => { tone(880, t, .16, 'square', .12); tone(660, t + .11, .1, 'square', .1); }); },
      win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .1, .35, 'triangle', .18)); },
      lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * .14, .35, 'sawtooth', .1)); },
      ding() { tone(880, 0, .16, 'sine', .2); tone(1320, .11, .3, 'sine', .2); },
      bad() { tone(170, 0, .22, 'sawtooth', .13); },
      drum() { for (let i = 0; i < 10; i++) tone(90 + i * 6, i * .09, .08, 'square', .08); },
      // 축포 '펑' + 팡파레
      fanfare() {
        const a = ctx(); if (!a || !on) return;
        const pop = t0 => { const n = a.sampleRate * .4, buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4); const src = a.createBufferSource(), g = a.createGain(); src.buffer = buf; g.gain.value = .5; src.connect(g); g.connect(a.destination); src.start(a.currentTime + t0); };
        pop(0); pop(.12);
        const horn = (f, t0, len) => { const o = a.createOscillator(), f2 = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime + t0; o.type = 'sawtooth'; o.frequency.value = f; f2.type = 'lowpass'; f2.frequency.value = 2400; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + .03); g.gain.setValueAtTime(.16, t + len * .7); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(f2); f2.connect(g); g.connect(a.destination); o.start(t); o.stop(t + len + .05); };
        [[392, .25, .14], [392, .4, .14], [392, .55, .14], [523, .7, .5], [659, 1.15, .18], [784, 1.35, .9]].forEach(([f, t, l]) => { horn(f, t, l); horn(f * 2, t, l); });
      },
      // 띠로리~ (빰 빰 빰 빠아암)
      ttiroli() {
        const a = ctx(); if (!a || !on) return;
        [[311, 0, .42], [294, .45, .42], [277, .9, .42], [262, 1.35, 1.5]].forEach(([f, t0, len], i) => {
          const o = a.createOscillator(), lp = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime + t0;
          o.type = 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(1500, t + .12); lp.frequency.linearRampToValueAtTime(600, t + len);
          if (i === 3) { const lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = 6; lg.gain.value = 9; lfo.connect(lg); lg.connect(o.frequency); lfo.start(t + .25); lfo.stop(t + len); }
          g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.2, t + .05); g.gain.setValueAtTime(.2, t + len * .75); g.gain.exponentialRampToValueAtTime(.0001, t + len);
          o.connect(lp); lp.connect(g); g.connect(a.destination); o.start(t); o.stop(t + len + .05);
        });
      }
    };
  })();

  /* ───────── 도우미 ───────── */
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = s => String(s ?? '').toLowerCase().replace(/[\s·.,\-()~]/g, '');
  const pid = name => 'p_' + norm(name).replace(/[\/#\[\]$]/g, '');
  const face = c => c && c.img ? `<img class="cimg" src="${esc(c.img)}" alt="">` : `<span class="cemo">${c ? c.e : '❔'}</span>`;
  const OUT = { win: { e: '😄', t: '대박', col: '#2fbf71' }, same: { e: '😐', t: '본전', col: '#8a94a6' }, lose: { e: '😭', t: '망함', col: '#ff5a6e' } };

  return { balance, BASE, RATE, ROUNDS, BONUS_ROUND, directionFor, MULT, PTS, CHARS, cById, NEWS, OUT,
           outcome, rateOf, roundScore, total, wins, quiz, pickChar,
           makeStore, Snd, esc, norm, pid, face, comma, won, usd, hasKey: false };
})();
