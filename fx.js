/* 외환의 수요·공급 구별하기
   속보 하나마다 학생이 ① 외화 수요냐 공급이냐 ② 환율 상승이냐 하락이냐를 고른다. 맞히면 돈이 는다.
   원래 게임(index.html·teacher.html)과 방·기록을 따로 쓴다. */
(function () {
  'use strict';
  const START = 1000, GAIN = 100; // 만원
  // 속보 목록은 shared.js의 NEWS를 그대로 쓴다: 상승 = 외화 수요 증가, 하락 = 외화 공급 증가
  const QS = [];
  for (const dir of ['up', 'down']) (window.EX ? EX.NEWS[dir] : []).forEach((n, i) => QS.push({ id: dir + i, t: n.t, why: n.why, kind: dir === 'up' ? 'd' : 's', dir }));
  const qOf = s => QS.find(q => q.id === (s.order || [])[s.q || 0]);
  function money(p, s) {
    let m = START;
    for (const [k, a] of Object.entries((p && p.a) || {})) {
      const q = QS.find(x => x.id === k); if (!q || !s?.shown?.[k] || !a) continue;
      if (a.kind === q.kind) m += GAIN; if (a.dir === q.dir) m += GAIN;
    }
    return m;
  }
  window.FX = { QS, qOf, money, START, GAIN };
  // 교사 컴퓨터가 학생 답을 받을 때의 규칙: 문제가 열려 있고, 아직 안 냈고, 값이 올바를 때만
  window.CLASS = {
    ns: 'fxsd', join: 'fx.html',
    score: (id, p, s) => money(p, s),
    async receive({ id, p, existing, state, store }) {
      const q = qOf(state); if (state.phase !== 'q' || !q || state.shown?.[q.id] || existing.a?.[q.id]) return;
      const a = p?.a?.[q.id]; if (!a || !['d', 's'].includes(a.kind) || !['up', 'down'].includes(a.dir)) return;
      await store.setPlayer(id, { a: { [q.id]: { kind: a.kind, dir: a.dir } } });
    }
  };
})();

(async () => {
  const X = window.EX, F = window.FX, esc = X.esc;
  const teacher = location.pathname.endsWith('/fx-teacher.html'), guest = location.hash.startsWith('#r=');
  const app = document.querySelector('#app');
  let store, state = {}, players = {}, connected = false, busy = false, last = '', draft = {}, qrCanvas;
  const myId = () => store?.id || 'demo', my = () => players[myId()];
  const phase = () => state.phase || 'lobby', q = () => F.qOf(state), shown = () => !!(q() && state.shown?.[q().id]);
  const total = () => (state.order || []).length;
  const rows = () => Object.entries(players).map(([id, p]) => ({ id, p, m: p.score ?? F.money(p, state) })).sort((a, b) => b.m - a.m || a.p.name.localeCompare(b.p.name, 'ko'));
  const KIND = { d: '외화 수요', s: '외화 공급' }, DIR = { up: '환율 상승 ▲', down: '환율 하락 ▼' };

  const concept = small => '<section class="fxConcept' + (small ? ' small' : '') + '">' +
    '<div class="d"><b>🛒 외화 수요</b><span>달러가 <u>필요해서</u> 사려는 것</span><small>해외여행 · 유학 · 수입 · 외국 주식 사기 · 빚 갚기</small></div>' +
    '<div class="s"><b>💵 외화 공급</b><span>달러가 <u>우리나라로 들어오는</u> 것</span><small>수출 · 외국인 관광객 · 외국인 투자 · 달러 빌려 오기</small></div></section>';

  function newsBox(it, big) {
    return '<section class="fxNews' + (big ? ' big' : '') + '"><span class="tag">속보 ' + ((state.q || 0) + 1) + ' / ' + total() + '</span><h2>' + esc(it.t) + '</h2></section>';
  }
  function answerBox(it) {
    return '<section class="fxAnswer ' + it.dir + '"><p>정답</p><h2>' + KIND[it.kind] + ' ↑ → ' + DIR[it.dir] + '</h2><p class="why">' + esc(it.why) + '</p></section>';
  }

  /* ───── 학생 화면 ───── */
  function student() {
    if (!guest) return '<section class="fxCard center"><h2>선생님 화면의 QR을 찍어 줘</h2></section>';
    if (!my()) return '<section class="fxCard center fxEntry"><h1>외환의 수요·공급<br>구별하기</h1><form id="entry"><input id="nm" required minlength="2" maxlength="20" placeholder="두 글자 이상 별명" autocomplete="off"><button class="fxBtn" ' + (connected ? '' : 'disabled') + '>' + (connected ? '수업 입장' : '선생님 화면에 연결 중…') + '</button></form></section>';
    const m = F.money(my(), state);
    const head = '<header class="fxHead"><b>' + esc(my().name) + '</b><span>내 돈 <strong>' + X.man(m) + '</strong></span></header>';
    if (phase() === 'lobby') return head + '<section class="fxCard center"><h2>입장 완료!</h2><p>선생님이 시작하면 속보가 떠.</p></section>' + concept();
    if (phase() === 'final') {
      const r = rows(), rank = 1 + r.filter(x => x.m > m).length, mine = my().a || {};
      const right = F.QS.filter(x => state.shown?.[x.id]).reduce((n, x) => n + (mine[x.id]?.kind === x.kind) + (mine[x.id]?.dir === x.dir), 0);
      return head + '<section class="fxCard center"><h2>' + rank + '위 · ' + X.man(m) + '</h2><p>맞힌 개수 <b>' + right + '</b> / ' + total() * 2 + '</p></section>' + summary();
    }
    const it = q(); if (!it) return head + '<section class="fxCard center"><p>잠깐만 기다려 줘…</p></section>';
    const mine = my().a?.[it.id];
    if (shown()) {
      const ok1 = mine?.kind === it.kind, ok2 = mine?.dir === it.dir, gain = (ok1 + ok2) * F.GAIN;
      return head + newsBox(it) + (mine ? '<section class="fxResult"><div class="' + (ok1 ? 'ok' : 'no') + '"><small>① 수요? 공급?</small><b>' + (ok1 ? '⭕ 정답' : '❌ 오답') + '</b><span>내 답: ' + KIND[mine.kind] + '</span></div><div class="' + (ok2 ? 'ok' : 'no') + '"><small>② 환율은?</small><b>' + (ok2 ? '⭕ 정답' : '❌ 오답') + '</b><span>내 답: ' + DIR[mine.dir] + '</span></div></section><p class="fxGain">' + (gain ? '+' + X.man(gain) : '이번엔 0원') + '</p>' : '<section class="fxCard center"><p>이번 속보는 답을 안 냈어</p></section>') + answerBox(it);
    }
    if (mine) return head + newsBox(it) + '<section class="fxCard center"><h2>제출 완료!</h2><p>① ' + KIND[mine.kind] + '<br>② ' + DIR[mine.dir] + '</p><p class="dim">선생님이 정답을 공개할 때까지 기다려</p></section>';
    const d = draft[it.id] || {};
    const opt = (k, v, label, sub) => '<button type="button" class="fxOpt ' + v + (d[k] === v ? ' on' : '') + '" data-pick="' + k + ':' + v + '"><b>' + label + '</b><small>' + sub + '</small></button>';
    return head + newsBox(it) + concept(true) +
      '<section class="fxQ"><h3>① 이 뉴스는 뭘까?</h3><div class="fxOpts">' + opt('kind', 'd', '🛒 외화 수요', '달러가 필요해서 사려는 사람 ↑') + opt('kind', 's', '💵 외화 공급', '달러가 우리나라로 들어옴 ↑') + '</div></section>' +
      '<section class="fxQ"><h3>② 그럼 환율은?</h3><div class="fxOpts">' + opt('dir', 'up', '▲ 환율 상승', '1달러가 더 비싸져') + opt('dir', 'down', '▼ 환율 하락', '1달러가 더 싸져') + '</div></section>' +
      '<button class="fxBtn" data-send ' + (d.kind && d.dir && !busy ? '' : 'disabled') + '>' + (d.kind && d.dir ? '제출하기' : '두 개 다 골라 줘') + '</button>';
  }

  function summary() {
    const li = k => F.QS.filter(x => x.kind === k).map(x => '<li>' + esc(x.t) + '</li>').join('');
    return '<section class="fxSum"><h2>📝 오늘의 정리</h2><div class="cols"><article class="d"><h3>🛒 외화 수요 ↑ → 환율 상승 ▲</h3><p>달러가 필요해서 사려는 사람이 늘면 달러 값이 올라</p><ul>' + li('d') + '</ul></article><article class="s"><h3>💵 외화 공급 ↑ → 환율 하락 ▼</h3><p>달러가 우리나라로 많이 들어오면 달러 값이 내려</p><ul>' + li('s') + '</ul></article></div></section>';
  }

  /* ───── 교사 화면 ───── */
  function board() {
    const r = rows(); let rank = 0, prev;
    return '<aside class="fxBoard"><h2>실시간 순위</h2><p class="dim">참여 ' + r.length + '명 · 시작 ' + X.man(F.START) + '</p><ol>' + r.map((x, i) => { if (x.m !== prev) { rank = i + 1; prev = x.m } return '<li><span>' + rank + '위</span><b>' + esc(x.p.name) + '</b><em>' + X.man(x.m) + '</em></li>' }).join('') + '</ol></aside>';
  }
  function bar(label, n, all, cls) { return '<div class="fxBar ' + cls + '"><span>' + label + '</span><i style="width:' + (all ? 100 * n / all : 0) + '%"></i><b>' + n + '명</b></div>'; }
  function teacherView() {
    const ph = phase(), all = Object.values(players);
    let main;
    if (ph === 'lobby') main = '<section class="fxHero"><div><h1>외환의 수요·공급 구별하기</h1><p>속보를 보고 ① 수요인지 공급인지 ② 환율이 오를지 내릴지 맞혀 봐. 맞힐 때마다 +' + X.man(F.GAIN) + '!</p><div class="fxQR" id="qrBig"></div><p class="dim">QR을 찍고 별명을 써서 들어와 · 입장 ' + all.length + '명</p><button class="fxBtn go" data-act="start" ' + (all.length ? '' : 'disabled') + '>▶ 시작하기 (속보 ' + F.QS.length + '개)</button></div>' + concept() + '</section>';
    else if (ph === 'q' && q()) {
      const it = q(), ans = all.map(p => p.a?.[it.id]).filter(Boolean), n = all.length;
      if (!shown()) main = newsBox(it, true) + '<section class="fxStats"><h3>제출 ' + ans.length + ' / ' + n + '명</h3>' + '<div class="row"><div>' + bar('🛒 수요', ans.filter(a => a.kind === 'd').length, n, 'd') + bar('💵 공급', ans.filter(a => a.kind === 's').length, n, 's') + '</div><div>' + bar('▲ 상승', ans.filter(a => a.dir === 'up').length, n, 'up') + bar('▼ 하락', ans.filter(a => a.dir === 'down').length, n, 'down') + '</div></div></section><div class="fxTools"><button class="fxBtn go" data-act="reveal">정답 공개</button></div>' + concept(true);
      else {
        const k1 = ans.filter(a => a.kind === it.kind).length, k2 = ans.filter(a => a.dir === it.dir).length, lastQ = (state.q || 0) + 1 >= total();
        main = newsBox(it, true) + answerBox(it) + '<section class="fxStats"><div class="row"><div><h3>① 맞힌 학생 ' + k1 + ' / ' + n + '명</h3></div><div><h3>② 맞힌 학생 ' + k2 + ' / ' + n + '명</h3></div></div></section><div class="fxTools"><button class="fxBtn go" data-act="next">' + (lastQ ? '🏆 최종 결과' : '다음 속보 ▶') + '</button></div>';
      }
    } else main = '<h2 class="fxTitle">🏆 최종 순위</h2><div class="fxPodium">' + rows().slice(0, 3).map((x, i) => '<div class="p' + (i + 1) + '"><span>' + (i + 1) + '위</span><b>' + esc(x.p.name) + '</b><em>' + X.man(x.m) + '</em></div>').join('') + '</div>' + summary() + '<div class="fxTools"><button class="fxBtn" data-act="csv">기록 CSV</button><button class="fxBtn" data-act="reset">기록 지우고 새로 시작</button></div>';
    return '<header class="fxTop"><h1>외환의 수요·공급 구별하기</h1><span class="dim">' + (connected ? '입장 연결됨' : '연결 확인 중') + '</span><a class="fxLink" href="teacher.html">환율 인생게임으로 ▶</a></header><div class="fxGrid"><section class="fxMain">' + main + '</section>' + board() + '</div>';
  }

  function qr(size) {
    if (!qrCanvas) { const qq = new QRCode(0, 1); qq.addData(store.url); qq.make(); const n = qq.getModuleCount(), c = document.createElement('canvas'); c.width = c.height = (n + 8) * 5; const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.fillStyle = '#082727'; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qq.isDark(y, x)) ctx.fillRect((x + 4) * 5, (y + 4) * 5, 5, 5); qrCanvas = c }
    const c = document.createElement('canvas'); c.width = c.height = qrCanvas.width; c.getContext('2d').drawImage(qrCanvas, 0, 0); c.style.width = c.style.height = size + 'px'; return c;
  }
  function csv() {
    const quote = s => '"' + String(s ?? '').replace(/^[=+@-]/, "'$&").replace(/"/g, '""') + '"', used = (state.order || []).map(id => F.QS.find(x => x.id === id)).filter(Boolean);
    const out = [['별명', ...used.flatMap(x => [x.t + ' ①', x.t + ' ②']), '최종 돈(만원)']];
    for (const { p, m } of rows()) out.push([p.name, ...used.flatMap(x => { const a = p.a?.[x.id]; return a ? [(a.kind === x.kind ? 'O ' : 'X ') + KIND[a.kind], (a.dir === x.dir ? 'O ' : 'X ') + DIR[a.dir]] : ['', ''] }), m]);
    const url = URL.createObjectURL(new Blob(['﻿' + out.map(r => r.map(quote).join(',')).join('\r\n')], { type: 'text/csv' })); const a = document.createElement('a'); a.href = url; a.download = '외환수요공급_기록.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function render() {
    const h = teacher ? teacherView() : student();
    if (h !== last) {
      const nm = document.querySelector('#nm'), typed = nm?.value || '', focused = nm && document.activeElement === nm;
      app.innerHTML = h; last = h;
      const nm2 = document.querySelector('#nm'); if (nm2 && typed) nm2.value = typed; if (nm2 && focused) nm2.focus();
      const big = document.querySelector('#qrBig'); if (big && store?.url) big.append(qr(260));
    }
    if (teacher && store?.url && !document.querySelector('.fxQRsmall')) { const b = document.createElement('button'); b.className = 'fxQRsmall'; b.dataset.act = 'qr'; b.append(qr(100), '재입장 QR'); document.body.append(b); }
    const qs = document.querySelector('.fxQRsmall'); if (qs) qs.hidden = phase() === 'lobby';
  }
  let pend = false; const schedule = () => { if (!pend) { pend = true; requestAnimationFrame(() => { pend = false; if (store) render() }) } };

  document.addEventListener('submit', async e => {
    if (e.target.id !== 'entry' || !guest) return; e.preventDefault();
    const name = document.querySelector('#nm').value.trim(); if (name.length < 2) return;
    e.target.querySelector('button').disabled = true; await store.setPlayer(myId(), { name, t: Date.now() }); schedule();
  });
  document.addEventListener('click', async e => {
    const pk = e.target.closest('[data-pick]');
    if (pk && guest && q() && !shown()) { const [k, v] = pk.dataset.pick.split(':'); draft[q().id] = { ...(draft[q().id] || {}), [k]: v }; X.Snd.tap(); last = ''; schedule(); return; }
    if (e.target.closest('[data-send]') && guest && !busy && q() && !shown()) {
      const it = q(), d = draft[it.id]; if (!d?.kind || !d?.dir) return; busy = true; schedule();
      try { X.Snd.flip(); await store.setPlayer(myId(), { a: { [it.id]: { kind: d.kind, dir: d.dir } } }); } finally { busy = false; schedule(); } return;
    }
    const act = e.target.closest('[data-act]')?.dataset.act; if (!teacher || !act || busy) return;
    if (act === 'qr') { const d = document.createElement('dialog'); d.className = 'fxDialog'; d.append(qr(Math.min(440, innerHeight * .6))); const p = document.createElement('p'); p.textContent = '누르면 닫혀요'; d.append(p); document.body.append(d); d.showModal(); d.onclick = () => d.remove(); return; }
    if (act === 'csv') { csv(); return; }
    busy = true;
    try {
      if (act === 'start') { const order = F.QS.map(x => x.id); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } await store.setState({ phase: 'q', q: 0, order, shown: {} }); X.Snd.alarm(); }
      if (act === 'reveal' && q()) { await store.setState({ shown: { [q().id]: true } }); X.Snd.ding(); }
      if (act === 'next') { if ((state.q || 0) + 1 >= total()) { await store.setState({ phase: 'final' }); X.Snd.fanfare(); } else { await store.setState({ q: (state.q || 0) + 1 }); X.Snd.alarm(); } }
      if (act === 'reset' && confirm('기록을 지우고 처음부터 할까요? (먼저 CSV를 받아 두세요)')) { await store.clearPlayers(); await store.putState({ phase: 'lobby' }); }
    } finally { busy = false; schedule(); }
  });

  try { store = await X.makeStore(ok => { connected = ok; schedule(); }, teacher); store.onState(s => { state = s || {}; schedule(); }); store.onPlayers(a => { players = a || {}; schedule(); }); render(); }
  catch { app.textContent = '수업을 열지 못했어. 선생님 화면의 QR을 다시 찍어 줘.'; }
})();
