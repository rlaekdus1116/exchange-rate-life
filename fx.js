/* 외환의 수요·공급 구별하기
   속보 하나마다 학생이 ① 외화 수요냐 공급이냐 ② 환율 상승이냐 하락이냐를 고른다. 맞히면 돈이 는다.
   원래 게임(index.html·teacher.html)과 방·기록을 따로 쓴다. */
(function () {
  'use strict';
  const START = 1000, GAIN = 50;   // 돈 차이가 너무 벌어지지 않게 // 만원
  // 사례 20개(수요 증가·수요 감소·공급 증가·공급 감소 각 5개). 한 판에 유형별 3개씩 12개를 뽑는다 → 반마다 다르게
  // kind: d=외화 수요, s=외화 공급 / move: r=늘어남(곡선 오른쪽), l=줄어듦(곡선 왼쪽) / dir: 환율 up·down
  const RAW = [
    ['d', 'r', '여름방학 해외여행 가는 사람 증가', '여행 가려고 달러를 사려는 사람이 늘어'],
    ['d', 'r', '해외 직구로 외국 물건 수입 증가', '외국 물건값을 달러로 내야 해서 달러를 사려는 사람이 늘어'],
    ['d', 'r', '미국으로 유학 가는 학생 증가', '학비·생활비로 달러를 사려는 사람이 늘어'],
    ['d', 'r', '한국인의 미국 주식 투자 증가', '미국 주식을 사려고 달러를 사려는 사람이 늘어'],
    ['d', 'r', '한국 기업이 외국에서 빌린 돈(외채)을 갚음', '빚을 갚으려고 달러를 사야 해'],
    ['d', 'l', '겨울방학 해외여행 가는 사람 감소', '여행 갈 사람이 줄어서 달러를 사려는 사람이 줄어'],
    ['d', 'l', '해외 직구 줄어서 수입 감소', '외국 물건값으로 낼 달러가 덜 필요해'],
    ['d', 'l', '미국으로 유학 가는 학생 감소', '학비·생활비로 쓸 달러가 덜 필요해'],
    ['d', 'l', '한국인의 미국 주식 투자 감소', '미국 주식을 사려고 달러를 사는 사람이 줄어'],
    ['d', 'l', '해외 공연·축제 보러 가는 사람 감소', '해외에서 쓸 달러가 덜 필요해'],
    ['s', 'r', '반도체·자동차 수출 증가', '물건을 팔고 받은 달러가 우리나라로 많이 들어와'],
    ['s', 'r', '케이팝 공연 보러 오는 외국인 관광객 증가', '관광객이 가져온 달러가 많이 들어와'],
    ['s', 'r', '외국인이 한국 주식을 많이 삼', '한국 주식을 사려고 달러를 원화로 바꿔서 달러가 들어와'],
    ['s', 'r', '한국 드라마·게임 해외 판매 증가', '해외에서 벌어 오는 달러가 많이 들어와'],
    ['s', 'r', '한국 기업이 외국에서 달러를 빌려 옴', '빌려 온 달러가 우리나라로 들어와'],
    ['s', 'l', '반도체·자동차 수출 감소', '물건을 덜 팔아서 들어오는 달러가 줄어'],
    ['s', 'l', '한국에 오는 외국인 관광객 감소', '관광객이 가져오는 달러가 줄어'],
    ['s', 'l', '한국 드라마·게임 해외 판매 감소', '해외에서 벌어 오는 달러가 줄어'],
    ['s', 'l', '외국인이 한국 주식을 덜 삼', '한국 주식을 사려고 들어오는 달러가 줄어'],
    ['s', 'l', '한국 화장품 수출 감소', '화장품을 덜 팔아서 들어오는 달러가 줄어']
  ];
  const PER = 3; // 한 판에 유형별 개수 → 12문제
  const QS = RAW.map(([kind, move, t, why], i) => {
    const dir = (kind === 'd') === (move === 'r') ? 'up' : 'down';
    return { id: 'q' + i, kind, move, dir, t, why: why + ' → 외화 ' + (kind === 'd' ? '수요' : '공급') + (move === 'r' ? ' ↑' : ' ↓') + ' → 환율 ' + (dir === 'up' ? '상승' : '하락') };
  });
  // 'q3' = 첫 판, 'h3'·'k3'·'m3'… = 이어서 하기에서 다시 나온 q3 (판마다 답을 따로 저장하려고 id만 바꿈)
  const H = {}, byId = id => { id = String(id); const b = QS.find(x => x.id === id.replace(/^[a-z]/, 'q')); if (!b || id[0] === 'q') return b; return H[id] || (H[id] = { ...b, id }); };
  const qOf = s => byId((s.order || [])[s.q || 0] || '');
  // ① 정답: 늘어나는 곡선(수요/공급)을 골라 오른쪽으로 옮겼는가
  const ok1 = (a, q) => !!a && a.kind === q.kind && a.move === q.move;
  function money(p, s) {
    let m = p?.base ?? START;
    for (const [k, a] of Object.entries((p && p.a) || {})) {
      const q = byId(k); if (!q || !s?.shown?.[k] || !a) continue;
      const x2 = s.dbl?.[k] ? 2 : 1;
      if (s.ko?.[k]) { if (a.kind === q.kind) m += GAIN * x2; }
      else { if (s.mode !== 'rate' && (s.mode === 'dir' ? a.kind === q.kind : ok1(a, q))) m += GAIN * x2; if (a.dir === q.dir) m += GAIN * x2; }
      if (a.r) m += (FAST[a.r - 1] || 0) * x2;
    }
    for (const [k, l] of Object.entries((p && p.lk) || {})) if ((s?.order || []).includes(k) && l && typeof l.v === 'number') m += l.v;
    return m;
  }
  const LIMIT = 30000; // 한 문제 30초
  // 행운 상자 상품표 — 순위가 낮을수록(아래쪽) 큰 상품 확률이 올라간다
  const LUCK = {
    top: [['zero', 0, 20], ['cash', 10, 40], ['cash', 20, 22], ['cash', 50, 8]],
    mid: [['cash', 20, 30], ['cash', 30, 30], ['cash', 50, 28], ['cash', 100, 8], ['jump', 0, 4]],
    low: [['cash', 30, 20], ['cash', 50, 30], ['cash', 100, 30], ['jump', 0, 20]]
  };
  function luckDraw(id, b, state, players) {
    const all = Object.entries(players || {}).map(([pid, pp]) => ({ pid, m: money(pp, state) })).sort((x, y) => y.m - x.m);
    const i = Math.max(0, all.findIndex(x => x.pid === id)), pos = all.length > 1 ? i / (all.length - 1) : .5;
    // 꽝 보호: 바로 전에 꽝이었거나 꽝을 이미 2번 받았으면 이번엔 꽝 없음
    const past = Object.values(players?.[id]?.lk || {}).filter(l => l && typeof l === 'object'), last = past.reduce((a, l) => (l.at || 0) > (a?.at || 0) ? l : a, null);
    const noZero = last?.k === 'zero' || past.filter(l => l.k === 'zero').length >= 2;
    const t = LUCK[pos < .34 ? 'top' : pos > .66 ? 'low' : 'mid'].filter(r => !(noZero && r[0] === 'zero')), sum = t.reduce((n, r) => n + r[2], 0);
    let x = Math.random() * sum, pick = t[0]; for (const r of t) { if ((x -= r[2]) < 0) { pick = r; break; } }
    let [k, v] = pick;
    if (k === 'jump') { const gap = (all[0]?.m || 0) - (all[i]?.m || 0); v = Math.max(100, Math.round(gap / 2 / 10) * 10); }   // 인생역전: 1등과 차이의 절반
    return { b, k, v, at: Date.now() };
  }
  const FAST = [30, 20, 10], seen = {};
  window.FX = { FAST, QS, qOf, money, ok1, START, GAIN, LIMIT, PER, byId };
  // 교사 컴퓨터가 학생 답을 받을 때의 규칙: 문제가 열려 있고, 아직 안 냈고, 값이 올바를 때만
  window.CLASS = {
    ns: 'fxsd', join: 'fx.html',
    score: (id, p, s) => money(p, s),
    async receive({ id, p, existing, state, players, store }) {
      const q = qOf(state);
      if (p?.lk && q && state.mode !== 'dir' && state.phase === 'q' && state.shown?.[q.id] && existing.lk?.[q.id] == null && [0, 1, 2].includes(p.lk[q.id])) {
        await store.setPlayer(id, { lk: { [q.id]: luckDraw(id, p.lk[q.id], state, players) } }); return;
      } if (state.phase !== 'q' || !q || state.shown?.[q.id] || existing.a?.[q.id]) return;
      if (state.end?.[q.id] && Date.now() > state.end[q.id] + 1000) return;
      const a = p?.a?.[q.id]; if (!a) return;
      if (state.ko?.[q.id]) {   // 기초 앞 4문제: 수요·공급만
        if (!['d', 's'].includes(a.kind)) return; const r = a.kind === q.kind ? (seen[q.id] = (seen[q.id] || 0) + 1) : 0;
        await store.setPlayer(id, { a: { [q.id]: { kind: a.kind, t: Date.now(), ...(r && r <= FAST.length ? { r } : {}) } } }); return;
      }
      if (!['up', 'down'].includes(a.dir)) return;
      const dirMode = state.mode === 'dir', rateMode = state.mode === 'rate';
      if (!rateMode && (!['d', 's'].includes(a.kind) || (!dirMode && !['r', 'l'].includes(a.move)))) return;
      // 다 맞힌 학생은 맞힌 순서(r)를 기록 → 1·2·3등 보너스
      const right = a.dir === q.dir && (rateMode || (dirMode ? a.kind === q.kind : ok1(a, q))), r = right ? (seen[q.id] = (seen[q.id] || 0) + 1) : 0;
      const keep = rateMode ? { dir: a.dir } : dirMode ? { kind: a.kind, dir: a.dir } : { kind: a.kind, move: a.move, dir: a.dir };
      await store.setPlayer(id, { a: { [q.id]: { ...keep, t: Date.now(), ...(r && r <= FAST.length ? { r } : {}) } } });
    }
  };
})();

(async () => {
  const X = window.EX, F = window.FX, esc = X.esc;
  const teacher = location.pathname.endsWith('/fx-teacher.html'), guest = location.hash.startsWith('#r=');
  const app = document.querySelector('#app');
  app.classList.add(teacher ? 'teacher' : 'student');
  let showConcept = false, showStats = false, statsQ = null, prevRank = { q: null, m: {} }, revealing = false, autoQ = null, splashed, subCount = 0;
  // 순위(돈 많은 순, 같은 돈은 같은 등수)
  // 학생 기기에는 다른 친구의 답이 안 오고 점수(score)만 온다. 그래서 친구는 score로, 나는 내 답으로 계산한다.
  // (예전엔 친구 답이 없어서 친구 돈이 전부 시작 금액으로 계산돼 '1위'가 계속 떴다)
  let othersBefore = { q: null, m: {} };
  const moneyOf = (id, p, s, pre) => (!teacher && id !== myId() && p.score != null) ? (pre && pre[id] != null ? pre[id] : p.score) : F.money(p, s);
  const rankMap = (s = state, pre) => { const r = Object.entries(players).map(([id, p]) => ({ id, m: moneyOf(id, p, s, pre) })).sort((a, b) => b.m - a.m), out = {}; let k = 0, pv; r.forEach((x, i) => { if (x.m !== pv) { k = i + 1; pv = x.m } out[x.id] = k }); return out; };
  // 정답 공개: 두구두구 → 공개 → 꽃가루
  function doReveal() {
    const it = q(); if (revealing || !it || shown()) return; revealing = true; prevRank = { q: it.id, m: rankMap() };
    (async () => { try { await store.setState({ shown: { [it.id]: true }, rv: { [it.id]: Date.now() } }); X.Snd.ding(); } finally { revealing = false; } })();
  }
  // 모두 제출하면 자동 공개
  function autoCheck() {
    const it = q(), all = Object.values(players); if (!teacher || phase() !== 'q' || !it || shown()) return;
    const n = all.filter(p => p.a?.[it.id]).length; if (n > subCount) X.Snd.tap(); subCount = n;
    if (all.length && n === all.length && autoQ !== it.id) { autoQ = it.id; setTimeout(() => { if (q()?.id === it.id && !shown()) doReveal(); }, 900); }
  }
  // 학생: 공개되는 순간 결과 팝업
  let luckSeen = {}, booted = false, lastGift = -1;
  function studentLuck() {
    const it = q(); if (teacher || !it) return; const l = my()?.lk?.[it.id];
    if (!l || typeof l !== 'object' || luckSeen[it.id]) return; luckSeen[it.id] = true;
    if (!booted) return; window.Fun.luck(l.k, l.k === 'zero' ? '꽝!' : '+' + X.man(l.v));
  }
  function rememberOthers() {
    const it = q(); if (teacher || !it || shown()) return;
    othersBefore = { q: it.id, m: Object.fromEntries(Object.entries(players).filter(([id, p]) => id !== myId() && p.score != null).map(([id, p]) => [id, p.score])) };
  }
  function studentSplash() {
    const it = q(); if (teacher || !it || phase() !== 'q' || !shown()) { if (!teacher && splashed === undefined && it && phase() === 'q') splashed = null; return; }
    if (splashed === undefined) { splashed = it.id; return; } if (splashed === it.id) return; splashed = it.id;
    const mine = my()?.a?.[it.id]; if (!mine) { window.Fun.splash(false, '답을 못 냈어', [dirOnly() ? '' : '🎁 행운 상자는 받을 수 있어!']); return; }
    const ok = !isWrong(mine, it), x = dbl(it) ? 2 : 1, gain = (koQ(it) ? (mine.kind === it.kind) : (!rateOnly() && ok1Of(mine, it)) + (mine.dir === it.dir)) * F.GAIN * x + (F.FAST[(mine.r || 0) - 1] || 0) * x;
    let streak = 0; const done = used().filter(v => state.shown?.[v.id]); for (let i = done.length - 1; i >= 0 && !isWrong(my().a?.[done[i].id], done[i]); i--) streak++;
    const before = rankMap({ ...state, shown: { ...state.shown, [it.id]: false } }, othersBefore.q === it.id ? othersBefore.m : null)[myId()], now = rankMap()[myId()], up = before - now;
    window.Fun.splash(ok, gain ? '+' + X.man(gain) : '+0원', [ok && streak >= 2 ? '🔥 ' + streak + '연속 정답' : '', mine.r && ok ? '⚡ ' + mine.r + '등으로 맞힘' : '', '지금 ' + now + '위' + (up > 0 ? ' ▲' + up : ''), ok || dirOnly() ? '' : '🎁 행운 상자가 기다려!']);
  }
  let store, state = {}, players = {}, connected = false, busy = false, last = '', draft = {}, qrCanvas, showRank = localStorage.getItem('fx.rank') !== 'off';
  const myId = () => store?.id || 'demo', my = () => players[myId()];
  const phase = () => state.phase || 'lobby', q = () => F.qOf(state), shown = () => !!(q() && state.shown?.[q().id]);
  const total = () => (state.order || []).length;
  const dirOnly = () => state.mode === 'dir', rateOnly = () => state.mode === 'rate', dbl = it => !!(it && state.dbl?.[it.id]);
  const used = () => (state.order || []).map(F.byId).filter(Boolean);
  const fsOn = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const fsBtn = () => !(document.fullscreenEnabled || document.webkitFullscreenEnabled) ? '' : '<button type="button" class="fxMini" data-fs>' + (fsOn() ? '전체화면 끄기' : '⛶ 전체화면') + '</button>';
  const ok1Of = (a, x) => !!a && (dirOnly() ? a.kind === x.kind : F.ok1(a, x));   // ① 맞혔나: 버튼 버전은 수요·공급, 곡선 버전은 곡선+방향
  const isWrong = (a, x) => !a || (koQ(x) ? a.kind !== x.kind : a.dir !== x.dir || (!rateOnly() && !ok1Of(a, x)));
  const koQ = it => !!(it && state.ko?.[it.id]);   // 기초 앞 4문제: 수요·공급만 묻는다
  const parts = it => rateOnly() || koQ(it) ? 1 : 2;
  const leftMs = () => { const it = q(), e = it && state.end?.[it.id]; return e ? e - (store?.clock || Date.now)() : null; };
  const timeUp = () => { const l = leftMs(); return l != null && l <= 0; };
  const timer = () => { const l = leftMs(); if (l == null || shown()) return ''; return '<div class="fxTimer' + (l <= 10000 ? ' hurry' : '') + '"><span data-left>' + (l > 0 ? Math.ceil(l / 1000) : 0) + '</span>초</div>'; };
  const rows = () => Object.entries(players).map(([id, p]) => ({ id, p, m: p.score ?? F.money(p, state) })).sort((a, b) => b.m - a.m || a.p.name.localeCompare(b.p.name, 'ko'));
  const KIND = { d: '외화 수요', s: '외화 공급' }, DIR = { up: '환율 상승 ▲', down: '환율 하락 ▼' };
  const DIRH = v => '<span class="dirTxt ' + v + '">' + (DIR[v] || '') + '</span>';
  const MOVE = a => '외화 ' + (a.kind === 'd' ? '수요' : '공급') + (a.move === 'r' ? ' 증가 →' : ' 감소 ←');
  /* 학생이 직접 끄는 그래프: 수요 y=60+.75(x-90-sD), 공급 y=240-.75(x-90-sS) → 만나는 점 */
  const SH = 60;
  const eq = (sD, sS) => { const x = 210 + (sD + sS) / 2; return [x, 60 + .75 * (x - 90 - sD)]; };
  function dragGraph(d) {
    const sD = d.kind === 'd' ? (d.move === 'r' ? SH : -SH) : 0, sS = d.kind === 's' ? (d.move === 'r' ? SH : -SH) : 0, [x, y] = eq(sD, sS);
    const curve = (k, path, col, name, s, lx, ly) => '<g class="crv' + (d.kind === k ? ' moved' : '') + '" data-curve="' + k + '" transform="translate(' + s + ' 0)"><path d="' + path + '" stroke="transparent" stroke-width="44" fill="none"/><path d="' + path + '" stroke="' + col + '" stroke-width="6" fill="none" stroke-linecap="round"/><text x="' + lx + '" y="' + ly + '" fill="' + col + '">' + name + '</text></g>';
    return '<figure class="fxGraph fxDrag"><svg viewBox="0 0 420 300" role="img" aria-label="수요와 공급 곡선. 곡선을 잡고 좌우로 끌 수 있어">' +
      '<path d="M50 20V262H400" fill="none" stroke="#73647b" stroke-width="2"/><text x="56" y="28" fill="#51465c">환율</text><text x="318" y="288" fill="#51465c">외화의 양</text>' +
      '<path d="M50 150H210V262" stroke="#73647b" stroke-dasharray="5 5" fill="none"/><circle cx="210" cy="150" r="6" fill="#73647b"/><text x="10" y="147" fill="#73647b" class="small"><tspan x="10">처음</tspan><tspan x="10" dy="1.1em">환율</tspan></text>' +
      curve('s', 'M90 240L330 60', '#146451', '공급', sS, 308, 53) + curve('d', 'M90 60L330 240', '#64439a', '수요', sD, 308, 263) +
      '<g class="eqNow"' + (d.kind ? '' : ' style="display:none"') + '><path d="M50 ' + y + 'H' + x + 'V262" stroke="#954520" stroke-dasharray="5 5" fill="none" stroke-width="2"/><circle cx="' + x + '" cy="' + y + '" r="9" fill="#954520"/></g>' +
      '</svg><figcaption>' + (d.kind ? '<b>' + MOVE(d) + '</b> · <button type="button" class="fxMini" data-undo>다시</button>' : '') + '</figcaption></figure>';
  }

  const sprite = (name, cls = '') => '<img class="sprite ' + cls + '" src="img/fx-pal-' + name + '.webp" alt="" draggable="false">';
  const bill = unit => sprite(unit, 'bill ' + unit);
  const chrome = '<span class="chromeDots" aria-hidden="true"><i></i><i></i><i></i></span>';
  function flight() {
    return '<div class="flight" aria-hidden="true"><i class="puff"></i><i class="flightPath"></i>' + sprite('plane', 'plane') + '<i class="spark"></i></div>';
  }
  function welcome(title, subtitle) {
    return '<div class="welcome"><div class="winBar" aria-hidden="true"><i class="winLine"></i>' + chrome + '</div><div class="welcomeBody"><div><h1>' + title + '</h1><p>' + subtitle + '</p></div>' + flight() + '</div></div>';
  }
  function exchangeCard(k) {
    const buy = k === 'd', give = buy ? '원화' : '달러', get = buy ? '달러' : '원화';
    return '<article class="exchange ' + k + '"><header><h3>' + KIND[k] + '</h3>' + chrome + '</header><p>달러를 <strong>' +
      (buy ? '사려는' : '팔려는') + '</strong> 사람</p><div class="cashRoute"><div>' + bill(buy ? 'won' : 'dollar') +
      '<b>' + give + ' 내고</b></div><span class="transfer" aria-hidden="true">→</span><div>' + bill(buy ? 'dollar' : 'won') +
      '<b>' + get + ' 받기</b></div></div></article>';
  }
  const concept = small => '<section class="fxConcept' + (small ? ' small' : '') + '" aria-label="외환을 사고파는 두 가지 방법">' +
    exchangeCard('d') + exchangeCard('s') + '<p class="arrowNote">곡선 이동 <b>← 감소</b><b>증가 →</b></p></section>';

  function newsBox(it, big) {
    const headline = esc(it.t).replace(/(증가|감소|많이 삼)$/, '<mark>$1</mark>');
    return '<section class="fxNews' + (big ? ' big' : '') + (dbl(it) ? ' double' : '') + '"><div class="newsMeta"><b>속보</b><span>' + ((state.q || 0) + 1) + ' / ' + total() + '</span>' + (dbl(it) ? '<em class="x2">🔥 점수 2배!</em>' : '') + '</div><h2>' + headline + '</h2>' + flight() + '</section>';
  }
  function answerBox(it) {
    const demand = it.kind === 'd';
    if (dirOnly() && koQ(it)) return '<section class="fxAnswer ' + it.kind + ' dirOnly"><div><p class="answerLabel">정답</p><h2><strong>' + KIND[it.kind] + ' 요인</strong></h2><p class="why">' + (demand ? '달러가 나가는 일' : '달러가 들어오는 일') + '</p></div></section>';
    return '<section class="fxAnswer ' + it.kind + '"><div><p class="answerLabel">정답</p><h2><strong>' + KIND[it.kind] + (it.move === 'r' ? ' 증가' : ' 감소') + '</strong><br>' + DIRH(it.dir) +
      '</h2><p class="why">' + esc(it.why.split(' → ')[0]) + '.</p><div class="revealFlow">' +
      bill(demand ? 'won' : 'dollar') + '<b>' + (demand ? '원화 → 달러' : '달러 → 원화') + '</b>' + bill(demand ? 'dollar' : 'won') + '</div></div>' + graph(it) + '</section>';
  }
  // 외환 시장 그래프: 수요(또는 공급) 곡선이 오른쪽으로 움직이고, 만나는 점(환율)이 올라가거나 내려간다
  function graph(it) {
    const d = it.kind === 'd', sh = it.move === 'r' ? 60 : -60, p1 = eq(d ? sh : 0, d ? 0 : sh), up = it.dir === 'up';
    const D = 'M90 60L330 240', S = 'M90 240L330 60', mover = d ? D : S, still = d ? S : D, col = d ? '#64439a' : '#146451', other = d ? '#146451' : '#64439a';
    const lab = (x, y, t, c, cls) => '<text x="' + x + '" y="' + y + '" fill="' + c + '"' + (cls ? ' class="' + cls + '"' : '') + '>' + t + '</text>';
    const name = (d ? '수요' : '공급') + (it.move === 'r' ? ' 증가' : ' 감소');
    return '<figure class="fxGraph"><svg viewBox="0 0 420 300" role="img" aria-label="' + name + ' 곡선이 ' + (sh > 0 ? '오른쪽' : '왼쪽') + '으로 이동해 환율 ' + (up ? '상승' : '하락') + '">' +
            '<path d="M50 20V262H400" fill="none" stroke="#73647b" stroke-width="2"/>' + lab(56, 28, '환율', '#51465c') + lab(318, 288, '외화의 양', '#51465c') +
      '<path d="' + still + '" stroke="' + other + '" stroke-width="4" fill="none"/>' + lab(336, d ? 64 : 244, d ? '공급' : '수요', other) +
      '<path d="' + mover + '" stroke="' + col + '" stroke-width="4" fill="none" opacity=".35"/>' +
      '<g class="shift ' + (sh > 0 ? 'r' : 'l') + '"><path d="' + mover + '" stroke="' + col + '" stroke-width="5" fill="none"/>' + lab(244, d ? 236 : 57, name, col) + '</g>' +
      '<path d="M50 150H210V262" stroke="#73647b" stroke-dasharray="5 5" fill="none"/><circle cx="210" cy="150" r="7" fill="#73647b"/>' + '<text x="6" y="148" fill="#73647b" class="small"><tspan x="6">처음</tspan><tspan x="6" dy="1.1em">환율</tspan></text>' +
      '<g class="after"><path d="M50 ' + p1[1] + 'H' + p1[0] + 'V262" stroke="#954520" stroke-dasharray="5 5" fill="none" stroke-width="2"/><circle cx="' + p1[0] + '" cy="' + p1[1] + '" r="9" fill="#954520"/>' +
      '<text x="6" y="' + (up ? Math.min(p1[1] - 2, 112) : Math.max(p1[1] - 2, 188)) + '" fill="#954520" class="small"><tspan x="6">나중</tspan><tspan x="6" dy="1.1em">환율</tspan></text>' + lab(60, up ? p1[1] - 14 : p1[1] + 30, up ? '환율 ▲' : '환율 ▼', '#954520', 'big') + '</g>' +
      '</svg><figcaption><b>' + name + '</b> → ' + (d ? '수요' : '공급') + ' 곡선 ' + (sh > 0 ? '오른쪽' : '왼쪽') + ' → 환율 ' + (up ? '▲' : '▼') + '</figcaption></figure>';
  }

  /* ───── 학생 화면 ───── */
  let conceptQ = null;
  function student() {
    if (q()?.id !== conceptQ) { conceptQ = q()?.id; showConcept = false; }
    if (!guest) return welcome('외환 수요·공급', '선생님 화면의 QR을 찍고 들어와.') + concept();
    if (!my()) return welcome('외환 수요·공급', '수업에서 사용할 별명을 적어 줘.') + '<section class="fxCard center fxEntry"><form id="entry"><input id="nm" required minlength="2" maxlength="20" placeholder="두 글자 이상 별명" autocomplete="off"><button class="fxBtn" ' + (connected ? '' : 'disabled') + '>' + (connected ? '수업 입장' : '선생님 화면에 연결 중…') + '</button></form></section>' + concept();
    const m = F.money(my(), state);
    const head = '<header class="fxHead"><b>' + esc(my().name) + '</b>' + fsBtn() + '<span>내 돈 <strong>' + X.man(m) + '</strong></span></header>';
    if (phase() === 'lobby') return head + welcome('입장 완료!', '선생님이 시작하면 속보가 도착해.') + concept();
    if (phase() === 'final') {
      const r = rows(), rank = 1 + r.filter(x => x.m > m).length, mine = my().a || {};
      const done = used().filter(x => state.shown?.[x.id]), right = done.reduce((n, x) => n + (koQ(x) ? mine[x.id]?.kind === x.kind : (!rateOnly() && ok1Of(mine[x.id], x)) + (mine[x.id]?.dir === x.dir)), 0);
      const wrong = wrongList();
      return head + '<section class="fxCard center statusCard">' + bill('dollar') + '<h2>' + rank + '위 · ' + X.man(m) + '</h2><p>맞힌 개수 <b>' + right + '</b> / ' + done.reduce((n, x) => n + parts(x), 0) + '</p>' + (wrong.length ? '<button class="fxBtn" data-wrong>📥 틀린 문제 ' + wrong.length + '개 이미지로 받기</button><p class="dim">집에서 다시 볼 수 있어</p>' : '<p class="fxGain">🎉 전부 맞혔어!</p>') + '</section>' + summary();
    }
    const it = q(); if (!it) return head + '<section class="fxCard center"><p>잠깐만 기다려 줘…</p></section>';
    const mine = my().a?.[it.id];
    if (shown()) {
      const ok1 = !rateOnly() && ok1Of(mine, it), ko = koQ(it), ok2 = mine?.dir === it.dir, fast = (F.FAST[(mine?.r || 0) - 1] || 0) * (dbl(it) ? 2 : 1), gain = (ok1 + ok2) * F.GAIN * (dbl(it) ? 2 : 1) + fast;
      return head + newsBox(it) + (mine ? '<section class="fxResult' + (rateOnly() || ko ? ' one' : '') + '">' + (rateOnly() ? '' : '<div class="' + (ok1 ? 'ok' : 'no') + '"><small>' + (dirOnly() ? '① 수요? 공급?' : '① 움직인 곡선') + '</small><b>' + (ok1 ? '✓ 정답' : '× 오답') + '</b><span>내 답: ' + (dirOnly() ? KIND[mine.kind] + ' 요인' : MOVE(mine)) + '</span></div>') + (ko ? '' : '<div class="' + (ok2 ? 'ok' : 'no') + '"><small>' + (rateOnly() ? '환율은?' : '② 환율은?') + '</small><b>' + (ok2 ? '✓ 정답' : '× 오답') + '</b><span>내 답: ' + DIRH(mine.dir) + '</span></div>') + '</section><p class="fxGain">' + (gain ? '+' + X.man(gain) : '이번엔 0원') + (fast ? '<br><small>⚡ ' + mine.r + '등으로 맞혀서 보너스 +' + X.man(fast) + '</small>' : '') + '</p>' : '<section class="fxCard center"><p>이번 속보는 답을 안 냈어</p></section>') + luckBox(it) + answerBox(it);
    }
    if (!mine && timeUp()) return head + newsBox(it) + '<section class="fxCard center"><h2>⏰ 시간 끝!</h2><p>이번 속보는 답을 못 냈어. 정답을 기다려 봐.</p></section>';
    if (mine) return head + newsBox(it) + timer() + '<section class="fxCard center statusCard">' + bill('won') + '<h2>제출 완료!</h2><p>' + (koQ(it) ? KIND[mine.kind] + ' 요인' : rateOnly() ? DIRH(mine.dir) : '① ' + (dirOnly() ? KIND[mine.kind] + ' 요인' : MOVE(mine)) + '<br>② ' + DIRH(mine.dir)) + '</p><p class="dim">선생님이 정답을 공개할 때까지 기다려</p></section>';
    const d = draft[it.id] || {};
    const opt = (k, v, label, sub) => '<button type="button" aria-pressed="' + (d[k] === v) + '" class="fxOpt ' + v + (d[k] === v ? ' on' : '') + '" data-pick="' + k + ':' + v + '"><b>' + label + '</b><small>' + sub + '</small></button>';
    if (rateOnly()) return head + newsBox(it) + timer() + '<div class="decision solo"><section class="fxQ"><h3>이 뉴스 뒤에 환율은?</h3><div class="fxOpts">' + opt('dir', 'up', '▲ 상승', '') + opt('dir', 'down', '▼ 하락', '') + '</div></section><button class="fxBtn" data-send ' + (d.dir && !busy ? '' : 'disabled') + '>제출하기</button></div>';
    if (dirOnly()) return head + newsBox(it) + timer() + '<div class="decision solo"><section class="fxQ"><h3>① 이 뉴스는?</h3><div class="fxOpts">' + opt('kind', 'd', '외화 수요 요인', '') + opt('kind', 's', '외화 공급 요인', '') + '</div></section>' +
      (d.kind && !koQ(it) ? '<section class="fxQ step2"><h3>② 그럼 환율은?</h3><div class="fxOpts">' + opt('dir', 'up', '▲ 상승', '') + opt('dir', 'down', '▼ 하락', '') + '</div></section>' : '') +
      '<button class="fxBtn" data-send ' + (d.kind && (d.dir || koQ(it)) && !busy ? '' : 'disabled') + '>제출하기</button></div>';
    return head + newsBox(it) + timer() + (showConcept ? concept(true) + '<button type="button" class="fxMini wide" data-concept>개념 카드 닫기</button>' : '<button type="button" class="fxMini wide" data-concept>수요·공급 뜻 보기</button>') +
      '<div class="workbench"><section class="fxQ"><h3>① 바뀌는 곡선을 왼쪽이나 오른쪽으로 끌어 봐</h3>' + dragGraph(d) + '</section>' +
      '<div class="decision"><section class="fxQ"><h3>② 환율은 어떻게 될까?</h3><div class="fxOpts">' + opt('dir', 'up', '▲ 상승', '') + opt('dir', 'down', '▼ 하락', '') + '</div></section>' +
      '<button class="fxBtn" data-send ' + (d.kind && d.dir && !busy ? '' : 'disabled') + '>제출하기</button>' + meBox() + '</div></div>';
  }

  // 제출 버튼 아래 빈자리: 지금 내 상황(돈·순위·연속 정답·남은 속보)
  function meBox() {
    const r = rows(), m = F.money(my() || {}, state), rank = 1 + r.filter(x => x.m > m).length;
    let streak = 0; const done = used().filter(v => state.shown?.[v.id]); for (let i = done.length - 1; i >= 0 && !isWrong(my()?.a?.[done[i].id], done[i]); i--) streak++;
    const left = Math.max(0, total() - (state.q || 0) - 1);
    return '<section class="fxMe"><div><small>내 돈</small><b>' + X.man(m) + '</b></div><div><small>지금 순위</small><b>' + rank + '위 <span class="dim">/ ' + r.length + '명</span></b></div><div><small>연속 정답</small><b>' + streak + '번</b></div><div><small>남은 속보</small><b>' + left + '개</b></div></section>';
  }
  // 내가 틀린 속보 (답을 안 낸 것도 포함)
  function wrongList() {
    const mine = my()?.a || {};
    return used().filter(x => state.shown?.[x.id]).map(x => ({ x, a: mine[x.id] })).filter(({ x, a }) => isWrong(a, x));
  }
  // 오답 노트 그림 만들기 (폰·태블릿 사진첩에 저장되게 PNG)
  function saveWrong() {
    const list = wrongList(); if (!list.length) return;
    const W = 1080, pad = 60, c = document.createElement('canvas'), g = c.getContext('2d'), font = (w, px) => w + ' ' + px + 'px "Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    const wrap = (t, px, w, max) => { g.font = font(w, px); const out = []; let line = ''; for (const ch of t) { if (g.measureText(line + ch).width > max && line) { out.push(line); line = ch.trim() ? ch : ''; } else line += ch; } if (line) out.push(line); return out; };
    const blocks = list.map(({ x, a }) => ({ x, a, t: wrap(x.t, 40, '800', W - pad * 2), why: wrap(x.why, 30, '600', W - pad * 2 - 20) }));
    const H = 220 + blocks.reduce((h, b) => h + 70 + b.t.length * 52 + 140 + b.why.length * 42 + 40, 0);
    c.width = W; c.height = H; g.fillStyle = '#f4d9e9'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#553883'; g.font = font('900', 54); g.fillText('📝 나의 오답 노트', pad, 100);
    g.fillStyle = '#594b61'; g.font = font('600', 30); g.fillText('외환의 수요·공급 구별하기 · ' + (my()?.name || '') + ' · ' + new Date().toLocaleDateString('ko-KR'), pad, 150);
    let y = 210;
    blocks.forEach(({ x, a, t, why }, i) => {
      const h = 70 + t.length * 52 + 140 + why.length * 42; g.fillStyle = '#fff9ed'; g.fillRect(pad - 20, y, W - (pad - 20) * 2, h);
      g.fillStyle = '#80450a'; g.font = font('800', 28); g.fillText('틀린 문제 ' + (i + 1), pad, y + 46);
      g.fillStyle = '#352b43'; g.font = font('800', 40); t.forEach((l, k) => g.fillText(l, pad, y + 100 + k * 52));
      const yy = y + 100 + t.length * 52;
      g.font = font('700', 32); g.fillStyle = '#9a392e'; g.fillText('내 답: ' + (a ? (a.move ? MOVE(a) + ' / ' : a.kind ? KIND[a.kind] + ' 요인' + (a.dir ? ' / ' : '') : '') + (DIR[a.dir] || '') : '답을 안 냈어'), pad, yy + 10);
      g.fillStyle = '#146451'; g.fillText('정답: ' + MOVE(x) + ' / ' + DIR[x.dir], pad, yy + 60);
      g.fillStyle = '#352b43'; g.font = font('600', 30); why.forEach((l, k) => g.fillText(l, pad + 20, yy + 110 + k * 42));
      y += h + 40;
    });
    c.toBlob(b => { const url = URL.createObjectURL(b), link = document.createElement('a'); link.href = url; link.download = '틀린문제_' + (my()?.name || '나') + '.png'; document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); }, 'image/png');
  }
  function summary() {
    const pool = used().length ? used() : F.QS, li = (k, m) => pool.filter(x => x.kind === k && x.move === m).map(x => '<li>' + esc(x.t) + '</li>').join('');
    const box = (k, m, head, note) => '<article class="' + k + '"><h3>' + head + '</h3><p>' + note + '</p><ul>' + li(k, m) + '</ul></article>';
    return '<section class="fxSum"><h2>오늘의 정리</h2><div class="cols">' +
      box('d', 'r', '외화 수요 증가 → 환율 상승 ▲', '달러를 사려는 사람이 늘면 달러 값이 올라') + box('s', 'r', '외화 공급 증가 → 환율 하락 ▼', '달러가 많이 들어오면 달러 값이 내려') +
      box('d', 'l', '외화 수요 감소 → 환율 하락 ▼', '달러를 사려는 사람이 줄면 달러 값이 내려') + box('s', 'l', '외화 공급 감소 → 환율 상승 ▲', '들어오는 달러가 줄면 달러 값이 올라') + '</div></section>';
  }

  /* ───── 교사 화면 ───── */
  // 속보: 방금 문제를 가장 빨리 맞힌 학생, 3문제 이상 연속으로 맞힌 학생
  function hotNews() {
    const done = used().filter(x => state.shown?.[x.id]); if (!done.length) return '';
    const right = (a, x) => !!a && !isWrong(a, x), last = done[done.length - 1], out = [];
    const fast = Object.values(players).filter(p => right(p.a?.[last.id], last) && p.a[last.id].t).sort((a, b) => a.a[last.id].t - b.a[last.id].t)[0];
    if (fast) out.push('⚡ <b>' + esc(fast.name) + '</b> 가장 빨리 맞힘!');
    Object.values(players).map(p => { let n = 0; for (let i = done.length - 1; i >= 0 && right(p.a?.[done[i].id], done[i]); i--) n++; return { p, n }; })
      .filter(x => x.n >= 3).sort((a, b) => b.n - a.n).slice(0, 3).forEach(x => out.push('🔥 <b>' + esc(x.p.name) + '</b> ' + x.n + '연속 정답!'));
    return out.length ? '<div class="hotNews"><h3>📢 속보</h3>' + out.map(t => '<p>' + t + '</p>').join('') + '</div>' : '';
  }
  function board() {
    const r = rows(); let rank = 0, prev;
    return '<aside class="fxBoard"><div class="boardBar"><h2>실시간 순위</h2>' + chrome + '</div><p class="dim">참여 ' + r.length + '명 · 시작 ' + X.man(F.START) + '</p><ol>' + r.map((x, i) => { if (x.m !== prev) { rank = i + 1; prev = x.m } const was = shown() && prevRank.q === q()?.id ? prevRank.m[x.id] : null, mv = was ? was - rank : 0;
      return rank > 5 ? '' : '<li><span>' + rank + '위</span><b>' + esc(x.p.name) + (mv > 0 ? '<i class="funUp">▲' + mv + '</i>' : mv < 0 ? '<i class="funDown">▼' + -mv + '</i>' : '') + '</b><em>' + X.man(x.m) + '</em></li>' }).join('') + '</ol>' + hotNews() + '</aside>';
  }
  function bar(label, n, all, cls) { return '<div class="fxBar ' + cls + '"><span>' + label + '</span><i style="width:' + (all ? 100 * n / all : 0) + '%"></i><b>' + n + '명</b></div>'; }
  // 행운 상자: 정답 공개 뒤 모두(틀려도, 안 내도) 하나씩 연다
  const LUCKTXT = { zero: '꽝! 다음 기회에', cash: '', jump: '🎰 인생역전!' };
  function luckBox(it) {
    if (dirOnly()) return '';   // 기초 단계엔 행운 상자 없음
    const l = my()?.lk?.[it.id];
    if (l && typeof l === 'object') return '<section class="luck open ' + l.k + '"><h3>🎁 행운 상자</h3><div class="luckRow">' + [0, 1, 2].map(i => '<span class="gift' + (i === l.b ? ' mine' : '') + '">' + (i === l.b ? (l.k === 'zero' ? '💨' : l.k === 'jump' ? '🎰' : '💰') : '🎁') + '</span>').join('') + '</div><p class="luckWin">' + (l.k === 'zero' ? LUCKTXT.zero : (LUCKTXT[l.k] || '') + ' +' + X.man(l.v)) + '</p></section>';
    if (l != null) return '<section class="luck"><h3>🎁 상자 여는 중…</h3></section>';
    return '<section class="luck"><h3>🎁 행운 상자! 하나 골라</h3><div class="luckRow">' + [0, 1, 2].map(i => '<button type="button" class="gift" data-luck="' + i + '">🎁</button>').join('') + '</div><p class="dim">틀려도 받을 수 있어 · 다음 속보 전에 열어!</p></section>';
  }
  // 행운 상자: 모두 열었거나 공개 뒤 10초가 지나면 다음으로 넘어갈 수 있다(교사가 너무 빨리 넘기지 않게)
  function giftWait(it) {
    if (dirOnly() || !it || !shown()) return 0; const all = Object.values(players);
    if (!all.length || all.every(p => p.lk?.[it.id] != null)) return 0;
    const left = Math.ceil(((state.rv?.[it.id] || 0) + 5000 - Date.now()) / 1000); return left > 0 ? left : 0;
  }
  function teacherView() {
    const ph = phase(), all = Object.values(players);
    let main;
    if (ph === 'lobby') main = '<section class="fxHero">' + welcome('달러를<br><em>살까, 팔까?</em>', '속보를 보고 달러 거래와 환율의 변화를 골라 봐.') + concept() + '<div class="joinPanel"><div class="fxQR" id="qrBig"></div><div><h2>QR로 수업 입장</h2><p>입장 ' + all.length + '명 · 속보 ' + F.PER * 4 + '개 · 한 문제 30초</p><div class="startRow three"><button class="fxBtn go" data-act="startDir" ' + (all.length ? '' : 'disabled') + '>기초<small>수요·공급 → 환율</small></button><button class="fxBtn go mid" data-act="start" ' + (all.length ? '' : 'disabled') + '>기본<small>곡선 끌기 + 환율</small></button><button class="fxBtn go hard" data-act="startRate" ' + (all.length ? '' : 'disabled') + '>심화<small>환율만</small></button></div></div></div></section>';
    else if (ph === 'q' && q()) {
      const it = q(), ans = all.map(p => p.a?.[it.id]).filter(Boolean), n = all.length;
      const spread = '<div class="row"><div>' + [['d', 'r', '수요 증가 →'], ['d', 'l', '수요 감소 ←'], ['s', 'r', '공급 증가 →'], ['s', 'l', '공급 감소 ←']].map(([k, m, t]) => bar(t, ans.filter(a => a.kind === k && a.move === m).length, n, k)).join('') + '</div><div>' + bar('▲ 상승', ans.filter(a => a.dir === 'up').length, n, 'up') + bar('▼ 하락', ans.filter(a => a.dir === 'down').length, n, 'down') + '</div></div>';
      // 정답 공개 전에는 누가 무엇을 골랐는지 TV에 보이지 않게: 제출 수와 제출한 친구만
      if (!shown()) main = newsBox(it, true) + timer() + '<section class="fxStats"><h3>제출 ' + ans.length + ' / ' + n + '명</h3><div class="fxDone">' + all.map(p => '<span class="' + (p.a?.[it.id] ? 'on' + (Date.now() - (p.a[it.id].t || 0) < 1500 ? ' funNew' : '') : '') + '">' + esc(p.name) + '</span>').join('') + '</div></section><div class="fxTools"><button class="fxBtn go" data-act="reveal">정답 공개</button><button class="fxMini" data-act="x2">' + (dbl(it) ? '🔥 2배 취소' : '🔥 이 문제 점수 2배') + '</button><button class="fxMini end" data-act="end">⏹ 여기서 끝내기</button></div>';
      else {
        const k1 = ans.filter(a => ok1Of(a, it)).length, k2 = ans.filter(a => a.dir === it.dir).length, lastQ = (state.q || 0) + 1 >= total();
        const good = all.filter(p => !isWrong(p.a?.[it.id], it));
        const stats = '<section class="fxStats">' + (koQ(it) ? '<h3>맞힌 학생 ' + k1 + ' / ' + n + '명</h3><div class="row"><div>' + bar('수요 요인', ans.filter(a => a.kind === 'd').length, n, 'up') + bar('공급 요인', ans.filter(a => a.kind === 's').length, n, 'down') + '</div></div>' : rateOnly() ? '<h3>맞힌 학생 ' + k2 + ' / ' + n + '명</h3><div class="row"><div>' + bar('▲ 상승', ans.filter(a => a.dir === 'up').length, n, 'up') + bar('▼ 하락', ans.filter(a => a.dir === 'down').length, n, 'down') + '</div></div>' : dirOnly() ? '<div class="row"><div><h3>① 맞힌 학생 ' + k1 + ' / ' + n + '명</h3>' + bar('수요 요인', ans.filter(a => a.kind === 'd').length, n, 'up') + bar('공급 요인', ans.filter(a => a.kind === 's').length, n, 'down') + '</div><div><h3>② 맞힌 학생 ' + k2 + ' / ' + n + '명</h3>' + bar('▲ 상승', ans.filter(a => a.dir === 'up').length, n, 'up') + bar('▼ 하락', ans.filter(a => a.dir === 'down').length, n, 'down') + '</div></div>' : '<div class="row"><div><h3>① 맞힌 학생 ' + k1 + ' / ' + n + '명</h3></div><div><h3>② 맞힌 학생 ' + k2 + ' / ' + n + '명</h3></div></div><h3 class="sub">친구들이 고른 답</h3>' + spread) + '<h3 class="sub">다 맞힌 친구 ' + good.length + '명</h3><div class="fxDone">' + (good.length ? good.map(p => '<span>' + esc(p.name) + '</span>').join('') : '<span>아직 없어</span>') + '</div>' + '</section>';
        // 정답 화면은 스크롤 없이 한 화면에. 맞힌 학생 수는 버튼을 눌러야 창으로 뜬다
        if (statsQ !== it.id) { statsQ = it.id; showStats = false; }
        main = '<div class="revealView">' + newsBox(it) + (showRank ? '' : hotNews()) + answerBox(it) + '<div class="fxTools"><button class="fxBtn go" data-act="next"' + (giftWait(it) ? ' disabled' : '') + '>' + (giftWait(it) ? '🎁 상자 여는 중… ' + giftWait(it) : lastQ ? '최종 결과' : '다음 속보 ▶') + '</button>' + (dirOnly() ? '' : '<span class="luckCount">🎁 ' + all.filter(p => p.lk?.[it.id] != null).length + ' / ' + all.length + '</span>') + '<button class="fxMini" data-act="stats">📊 맞힌 학생 보기</button>' + (lastQ ? '' : '<button class="fxMini end" data-act="end">⏹ 여기서 끝내기</button>') + '</div></div>' +
          (showStats ? '<div class="fxPop" data-act="stats"><div class="fxPopBox">' + stats + '<button class="fxBtn" data-act="stats">닫기</button></div></div>' : '');
      }
    } else main = '<h2 class="fxTitle">최종 순위</h2><div class="fxPodium">' + rows().slice(0, 3).map((x, i) => '<div class="p' + (i + 1) + '"><span>' + (i + 1) + '위</span><b>' + esc(x.p.name) + '</b><em>' + X.man(x.m) + '</em></div>').join('') + '</div><div class="fxTools">' + (rateOnly() ? '' : '<button class="fxBtn go" data-act="contDir">' + (dirOnly() ? '기본으로 이어서 하기 ▶<small>곡선 끌기 + 환율 · 돈 그대로</small>' : '심화로 이어서 하기 ▶<small>환율만 · 돈 그대로</small>') + '</button>') + '<button class="fxBtn" data-act="csv">기록 CSV</button><button class="fxBtn" data-act="zero">점수만 초기화<small>학생은 그대로</small></button><button class="fxBtn" data-act="reset">기록 지우고 새로 시작</button></div>' + summary();
    return '<header class="fxTop"><h1>외환의 수요·공급 구별하기</h1><span class="dim">' + (connected ? '연결됨' : '연결 중') + '</span><button class="fxMini" data-act="rank">' + (showRank ? '순위 끄기' : '순위 켜기') + '</button><button class="fxMini" data-act="bgm">' + (Bgm.on ? '음악 끄기' : '음악 켜기') + '</button>' + fsBtn() + (ph === 'q' ? '<span class="modeTag">' + (rateOnly() ? '심화' : dirOnly() ? '기초' : '기본') + '</span>' : '') + '<a class="fxLink" href="teacher.html">인생게임 ▶</a></header><div class="fxGrid' + (showRank ? '' : ' wide') + '"><section class="fxMain">' + main + '</section>' + (showRank ? board() : '') + '</div>';
  }

  // 섞기: 상승·하락이 3번 연속 나오지 않고, 같은 종류(예: 수요 증가)가 바로 이어지지 않게
  // 기초: 유형별(수요↑·수요↓·공급↑·공급↓) 하나씩을 앞으로
  function kindsFirst(order) { const head = [], seenT = {}; for (const id of order) { const x = F.byId(id), t = x.kind + x.move; if (!seenT[t]) { seenT[t] = 1; head.push(id); } } return head.concat(order.filter(id => !head.includes(id))); }
  const koFirst = order => Object.fromEntries(order.slice(0, 4).map(id => [id, true]));
  function mixOrder() {
    let best = null;
    for (let t = 0; t < 2000; t++) {
      const pick = []; for (const k of ['dr', 'dl', 'sr', 'sl']) { const g = F.QS.filter(x => x.kind + x.move === k); for (let i = g.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [g[i], g[j]] = [g[j], g[i]]; } pick.push(...g.slice(0, F.PER)); }
      const o = pick; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
      const ok = o.every((x, i) => i === 0 || (x.kind + x.move !== o[i - 1].kind + o[i - 1].move && !(i >= 2 && x.dir === o[i - 1].dir && x.dir === o[i - 2].dir)));
      if (ok) { best = o; break; } best = best || o;
    }
    return best.map(x => x.id);
  }
  function qr(size) {
    if (!qrCanvas) { const qq = new QRCode(0, 1); qq.addData(store.url); qq.make(); const n = qq.getModuleCount(), c = document.createElement('canvas'); c.width = c.height = (n + 8) * 5; const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.fillStyle = '#082727'; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qq.isDark(y, x)) ctx.fillRect((x + 4) * 5, (y + 4) * 5, 5, 5); qrCanvas = c }
    const c = document.createElement('canvas'); c.width = c.height = qrCanvas.width; c.getContext('2d').drawImage(qrCanvas, 0, 0); c.style.width = c.style.height = size + 'px'; return c;
  }
  function csv() {
    const quote = s => '"' + String(s ?? '').replace(/^[=+@-]/, "'$&").replace(/"/g, '""') + '"', used = (state.order || []).map(F.byId).filter(Boolean);
    const out = [['별명', ...used.flatMap(x => [x.t + ' ①', x.t + ' ②']), '최종 돈(만원)']];
    for (const { p, m } of rows()) out.push([p.name, ...used.flatMap(x => { const a = p.a?.[x.id]; return a ? [(F.ok1(a, x) ? 'O ' : 'X ') + MOVE(a), (a.dir === x.dir ? 'O ' : 'X ') + DIR[a.dir]] : ['', ''] }), m]);
    const url = URL.createObjectURL(new Blob(['﻿' + out.map(r => r.map(quote).join(',')).join('\r\n')], { type: 'text/csv' })); const a = document.createElement('a'); a.href = url; a.download = '외환수요공급_기록.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  let scene = '';
  function render() {
    if (q()?.id !== autoQ && !shown()) subCount = Object.values(players).filter(p => p.a?.[q()?.id]).length;
    const h = teacher ? teacherView() : student();
    if (h !== last) {
      const nm = document.querySelector('#nm'), typed = nm?.value || '', focused = nm && document.activeElement === nm;
      const nextScene = [phase(), q()?.id, shown(), !!my(), !!my()?.a?.[q()?.id], showConcept].join('/');
      app.classList.toggle('sceneIn', nextScene !== scene);
      scene = nextScene;
      app.innerHTML = h; last = h;
      const nm2 = document.querySelector('#nm'); if (nm2 && typed) nm2.value = typed; if (nm2 && focused) nm2.focus();
      document.documentElement.classList.toggle('noScroll', !!document.querySelector('.revealView'));
      const big = document.querySelector('#qrBig'); if (big && store?.url) big.append(qr(260));
    }
    if (teacher && store?.url && !document.querySelector('.fxQRsmall')) { const b = document.createElement('button'); b.className = 'fxQRsmall'; b.dataset.act = 'qr'; b.append(qr(100), '재입장 QR'); document.body.append(b); }
    const qs = document.querySelector('.fxQRsmall'); if (qs) qs.hidden = phase() === 'lobby';
  }
  let pend = false; const schedule = () => { if (!pend) { pend = true; requestAnimationFrame(() => { pend = false; if (store) render() }) } };

  // 곡선 끌기 (손가락·마우스)
  let drag = null;
  document.addEventListener('pointerdown', e => {
    const g = e.target.closest('.fxDrag [data-curve]'); if (!g || !guest || !q() || shown() || my()?.a?.[q().id]) return;
    e.preventDefault(); const svg = g.ownerSVGElement, k = g.dataset.curve, d = draft[q().id] || {};
    const other = svg.querySelector('[data-curve="' + (k === 'd' ? 's' : 'd') + '"]'); other.setAttribute('transform', 'translate(0 0)'); other.classList.remove('moved');
    const start = d.kind === k ? (d.move === 'r' ? SH : -SH) : 0;
    drag = { g, svg, k, x0: e.clientX, start, s: start, scale: svg.getScreenCTM().a }; g.classList.add('grab'); g.setPointerCapture?.(e.pointerId);
  });
  document.addEventListener('pointermove', e => {
    if (!drag) return; e.preventDefault();
    drag.s = Math.max(-SH, Math.min(SH, drag.start + (e.clientX - drag.x0) / drag.scale));
    drag.g.setAttribute('transform', 'translate(' + drag.s + ' 0)');
    const [x, y] = eq(drag.k === 'd' ? drag.s : 0, drag.k === 's' ? drag.s : 0), now = drag.svg.querySelector('.eqNow');
    now.style.display = ''; now.querySelector('path').setAttribute('d', 'M50 ' + y + 'H' + x + 'V262'); now.querySelector('circle').setAttribute('cx', x); now.querySelector('circle').setAttribute('cy', y);
  }, { passive: false });
  const dropCurve = () => {
    if (!drag) return; const d = drag; drag = null; d.g.classList.remove('grab');
    if (Math.abs(d.s) < 15) { const cur = draft[q().id] || {}; if (cur.kind === d.k) delete cur.kind, delete cur.move; draft[q().id] = cur; }
    else { draft[q().id] = { ...(draft[q().id] || {}), kind: d.k, move: d.s > 0 ? 'r' : 'l' }; X.Snd.flip(); }
    last = ''; schedule();
  };
  document.addEventListener('pointerup', dropCurve); document.addEventListener('pointercancel', dropCurve);

  document.addEventListener('submit', async e => {
    if (e.target.id !== 'entry' || !guest) return; e.preventDefault();
    const name = document.querySelector('#nm').value.trim(); if (name.length < 2) return;
    e.target.querySelector('button').disabled = true; await store.setPlayer(myId(), { name, t: Date.now() }); schedule();
  });
  document.addEventListener('click', async e => {
    if (e.target.closest('[data-fs]')) { const r = document.documentElement; try { if (fsOn()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document); else await (r.requestFullscreen || r.webkitRequestFullscreen).call(r); } catch {} last = ''; schedule(); return; }
    const pk = e.target.closest('[data-pick]');
    if (pk && guest && q() && !shown()) { const [k, v] = pk.dataset.pick.split(':'); draft[q().id] = { ...(draft[q().id] || {}), [k]: v }; X.Snd.tap(); last = ''; schedule(); return; }
    if (e.target.closest('[data-wrong]') && guest) { saveWrong(); return; }
    if (e.target.closest('[data-concept]') && guest) { showConcept = !showConcept; last = ''; schedule(); return; }
    if (e.target.closest('[data-undo]') && guest && q()) { const cur = draft[q().id] || {}; delete cur.kind; delete cur.move; draft[q().id] = cur; last = ''; schedule(); return; }
    const lb = e.target.closest('[data-luck]');
    if (lb && guest && !busy && q() && shown() && my()?.lk?.[q().id] == null) { busy = true; window.Fun.luckWait(); try { X.Snd.flip(); await store.setPlayer(myId(), { lk: { [q().id]: Number(lb.dataset.luck) } }); } finally { busy = false; schedule(); } return; }
    if (e.target.closest('[data-send]') && guest && !busy && q() && !shown()) {
      const it = q(), d = draft[it.id]; if (koQ(it) ? !d?.kind : (!d?.dir || (!rateOnly() && (!d?.kind || (!dirOnly() && !d?.move))))) return; if (timeUp()) return; busy = true; schedule();
      try { X.Snd.flip(); await store.setPlayer(myId(), { a: { [it.id]: koQ(it) ? { kind: d.kind } : rateOnly() ? { dir: d.dir } : dirOnly() ? { kind: d.kind, dir: d.dir } : { kind: d.kind, move: d.move, dir: d.dir } } }); } finally { busy = false; schedule(); } return;
    }
    const act = e.target.closest('[data-act]')?.dataset.act; if (!teacher || !act || busy) return;
    if (act === 'qr') { const d = document.createElement('dialog'); d.className = 'fxDialog'; d.append(qr(Math.min(440, innerHeight * .6))); const p = document.createElement('p'); p.textContent = '누르면 닫혀요'; d.append(p); document.body.append(d); d.showModal(); d.onclick = () => d.remove(); return; }
    if (act === 'csv') { csv(); return; }
    if (act === 'bgm') { Bgm.toggle(); last = ''; schedule(); return; }
    if (act === 'rank') { showRank = !showRank; localStorage.setItem('fx.rank', showRank ? 'on' : 'off'); last = ''; schedule(); return; }
    busy = true;
    try {
      if (act === 'start' || act === 'startDir' || act === 'startRate') {
        const order = (act === 'startDir' ? kindsFirst(mixOrder()) : mixOrder()).map(id => (state.pre || 'q') + id.slice(1)), slots = order.slice(2).sort(() => Math.random() - .5).slice(0, 3), dblMap = Object.fromEntries(slots.map(id => [id, true]));
        await store.putState({ phase: 'q', q: 0, order, shown: {}, mode: act === 'startDir' ? 'dir' : act === 'startRate' ? 'rate' : 'full', ko: act === 'startDir' ? koFirst(order) : {}, dbl: dblMap, end: { [order[0]]: Date.now() + F.LIMIT } }); X.Snd.alarm();
      }
      if (act === 'stats') { showStats = !showStats; last = ''; return; }
      if (act === 'contDir' && !rateOnly() && confirm('지금 돈 그대로 ' + (dirOnly() ? '기본(곡선 끌기)' : '심화(환율만)') + '으로 이어서 할까요?')) {
        for (const [id, p] of Object.entries(players)) await store.setPlayer(id, { base: F.money(p, state) });
        const L = 'hkmnpstuvwxyz', was = String((state.order || [])[0] || 'q')[0], pre = L[L.indexOf(was) + 1] || 'h', nextMode = dirOnly() ? 'full' : 'rate';
        const order = mixOrder().map(id => pre + id.slice(1)), slots = order.slice(2).sort(() => Math.random() - .5).slice(0, 3);
        await store.putState({ phase: 'q', q: 0, order, shown: {}, mode: nextMode, ko: {}, dbl: Object.fromEntries(slots.map(id => [id, true])), end: { [order[0]]: Date.now() + F.LIMIT } }); X.Snd.alarm();
      }
      if (act === 'x2' && q() && !shown()) { await store.setState({ dbl: { [q().id]: !dbl(q()) } }); X.Snd.ding(); }
      if (act === 'end' && confirm('여기서 끝내고 최종 순위를 보여 줄까요?')) { await store.setState({ phase: 'final' }); X.Snd.fanfare(); }
      if (act === 'reveal' && q()) doReveal();
      if (act === 'next') { if ((state.q || 0) + 1 >= total()) { await store.setState({ phase: 'final' }); X.Snd.fanfare(); } else { const nq = (state.q || 0) + 1; await store.setState({ q: nq, end: { [state.order[nq]]: Date.now() + F.LIMIT } }); X.Snd.alarm(); } }
      if (act === 'zero' && confirm('학생은 그대로 두고 모두 ' + X.man(F.START) + '으로 되돌릴까요?')) {
        for (const id of Object.keys(players)) await store.setPlayer(id, { base: F.START });
        const L = 'hkmnpstuvwxyz', was = String((state.order || [])[0] || state.pre || 'q')[0];
        await store.putState({ phase: 'lobby', pre: L[L.indexOf(was) + 1] || 'h' });   // 새 판은 새 이름표 문제로 → 예전 답은 안 셈
      }
      if (act === 'reset' && confirm('기록을 지우고 처음부터 할까요? (먼저 CSV를 받아 두세요)')) { await store.clearPlayers(); await store.putState({ phase: 'lobby' }); }
    } finally { busy = false; schedule(); }
  });

  // 배경음(교사 화면 = TV에서만). 브라우저 규칙 때문에 첫 클릭 때 시작
  const Bgm = { get on() { return window.Music.on }, start() { window.Music.wake('quiz') }, toggle() { window.Music.toggle('quiz') } };
  if (teacher) document.addEventListener('pointerdown', () => Bgm.start(), { capture: true, passive: true });

  document.addEventListener('fullscreenchange', () => { last = ''; schedule(); });
  // 10초 남으면 화면 가운데 큰 숫자. 0이 되면 '시간 끝!'
  const big = document.createElement('div'); big.className = 'fxCount'; big.hidden = true; document.body.append(big);
  let lastSec = null, endShown = '';
  setInterval(() => {
    const l = leftMs(), it = q(), el = document.querySelector('[data-left]');
    if (el && l != null) { el.textContent = Math.max(0, Math.ceil(l / 1000)); el.parentNode.classList.toggle('hurry', l <= 10000); }
    if (teacher && phase() === 'q' && shown() && giftWait(q()) !== lastGift) { lastGift = giftWait(q()); schedule(); }
    const hurry = l != null && !shown() && phase() === 'q' && l > 0 && l <= 10000;
    document.body.classList.toggle('funHurry', hurry); if (teacher) window.Music.tension(hurry ? (l <= 5000 ? 2 : 1) : 0);
    if (l == null || shown() || phase() !== 'q') { big.hidden = true; lastSec = null; return; }
    const sec = Math.ceil(l / 1000);
    if (sec <= 10 && sec >= 1) {
      if (sec !== lastSec) { big.hidden = false; big.className = 'fxCount' + (sec <= 5 ? ' red' : ''); big.innerHTML = '<span>' + sec + '</span>'; void big.offsetWidth; big.querySelector('span').classList.add('go'); if (teacher) (sec <= 5 ? X.Snd.drum : X.Snd.tick)(); lastSec = sec; }
    } else if (l <= 0 && endShown !== it.id) {
      endShown = it.id; lastSec = 0; big.hidden = false; big.className = 'fxCount end'; big.innerHTML = '<span class="go">시간 끝!</span>'; if (teacher) X.Snd.bad(); last = ''; schedule();
      setTimeout(() => { if (lastSec === 0) big.hidden = true; }, 1800);
    } else if (sec > 10) big.hidden = true;
  }, 150);

  try { store = await X.makeStore(ok => { connected = ok; schedule(); }, teacher); store.onState(s => { state = s || {}; rememberOthers(); schedule(); autoCheck(); setTimeout(studentSplash, 0); studentLuck(); }); store.onPlayers(a => { players = a || {}; rememberOthers(); schedule(); autoCheck(); setTimeout(studentSplash, 0); studentLuck(); booted = true; }); render(); }
  catch { app.textContent = '수업을 열지 못했어. 선생님 화면의 QR을 다시 찍어 줘.'; }
})();
