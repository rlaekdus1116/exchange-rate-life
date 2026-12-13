// 수업 게임 공통 연출: 정답 공개 전 두구두구, 학생 화면 결과 팝업, 꽃가루
window.Fun = (() => {
  const S = () => window.EX?.Snd;
  function layer(cls, html, ms) {
    const el = document.createElement('div'); el.className = cls; el.innerHTML = html; document.body.append(el);
    setTimeout(() => el.classList.add('out'), ms - 350); setTimeout(() => el.remove(), ms); return el;
  }
  // 정답 공개 직전 1.6초 두구두구 → done()
  function drumroll(done, text = '정답은…') {
    const snd = S(); for (let k = 0; k < 12; k++) setTimeout(() => snd?.drum(), k * 120);
    layer('funDrum', '<b>' + text + '</b><span>두구두구두구</span>', 1600);
    setTimeout(done, 1500);
  }
  // 돈비: 지폐·동전·돈주머니가 쏟아진다
  function confetti(n = 46) {
    const box = document.createElement('div'); box.className = 'funConfetti';
    for (let i = 0; i < n; i++) {
      const k = i % 6, p = document.createElement('i');
      if (k < 3) { p.className = 'bill ' + (k === 1 ? 'won' : 'usd'); p.textContent = k === 1 ? '₩' : '$'; } else p.textContent = ['💰', '🪙', '💵'][k - 3];
      p.style.left = (Math.random() * 96).toFixed(1) + '%';
      p.style.setProperty('--d', (1.8 + Math.random() * 1.6).toFixed(2) + 's'); p.style.setProperty('--x', (Math.random() * 160 - 80).toFixed(0) + 'px');
      p.style.setProperty('--r', (Math.random() * 720 - 360).toFixed(0) + 'deg'); p.style.animationDelay = (Math.random() * .8).toFixed(2) + 's'; box.append(p);
    }
    document.body.append(box); setTimeout(() => box.remove(), 4600);
  }
  // 학생 화면: 맞았는지 크게. 매번 문구·움직임·쏟아지는 것이 바뀐다
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const OK = ['정답!', '천재인데?', '완벽해!', '환율 고수!', '바로 그거야!', '찍은 거 아니지?', '대박!'];
  const NO = ['아깝다!', '괜찮아!', '다음엔 맞혀!', '앗, 반대야!', '거의 다 왔어!'];
  const RAIN = { money: ['💰', '🪙', '💵'], star: ['⭐', '✨', '🌟'], party: ['🎉', '🎊', '🥳'], fire: ['🔥', '💥', '⚡'], heart: ['💜', '💗', '💙'] };
  function splash(ok, big, extra = []) {
    const motion = pick(ok ? ['pop', 'spin', 'drop', 'zoom'] : ['shake', 'wobble', 'sink']);
    const set = ok ? RAIN[pick(Object.keys(RAIN))] : [];
    const drops = set.map ? Array.from({ length: ok ? 16 : 0 }, (_, i) => '<i style="left:' + (3 + i * 6) + '%;animation-delay:' + (i % 6) * .08 + 's">' + set[i % set.length] + '</i>').join('') : '';
    layer('funSplash ' + (ok ? 'ok' : 'no') + ' m-' + motion + ' bg' + Math.floor(Math.random() * 4), '<div class="funCard"><b>' + pick(ok ? OK : NO) + '</b><strong>' + big + '</strong>' + extra.filter(Boolean).map(t => '<em>' + t + '</em>').join('')  + '</div>' + drops, 1800);
    navigator.vibrate?.(ok ? [40, 40, 80] : [160]);
  }
  // 행운 상자: 누르는 순간 흔들기 시작(결과가 오는 동안 기다리는 느낌 없게)
  let waitEl = null;
  function luckWait() {
    waitEl?.remove(); waitEl = document.createElement('div'); waitEl.className = 'funLuck wait'; waitEl.innerHTML = '<div class="gift">🎁</div>'; document.body.append(waitEl);
    const S2 = S(); [0, 150, 300, 450, 600].forEach(t => setTimeout(() => S2?.tap?.(), t)); setTimeout(() => { waitEl?.remove(); waitEl = null; }, 6000);
  }
  // 행운 상자 열기: (흔들흔들) → 펑
  function luck(kind, text) {
    const S2 = S(), quick = !!waitEl; waitEl?.remove(); waitEl = null;
    if (!quick) [0, 120, 240].forEach(t => setTimeout(() => S2?.tap?.(), t)); setTimeout(() => (kind === 'zero' ? S2?.lose : S2?.win)?.(), quick ? 80 : 350);
    layer('funLuck ' + kind + (quick ? ' quick' : ''), '<div class="gift">🎁</div><div class="prize"><b>' + (kind === 'jump' ? '🎰 인생역전!' : kind === 'zero' ? '💨' : '💰') + '</b><strong>' + text + '</strong></div>', 1700);
    if (kind !== 'zero') setTimeout(() => confetti(kind === 'jump' ? 60 : 24), quick ? 120 : 350);
    navigator.vibrate?.([30, 30, 30, 30, 120]);
  }
  return { drumroll, confetti, splash, luck, luckWait };
})();

// 위 메뉴줄(이름·버튼 줄): 평소엔 접어 두고, 맨 위 가운데 '▼ 메뉴'를 눌렀을 때만 보이게 (모든 화면 공통)
(function () {
  const KEY = 'exlife.head', b = document.createElement('button');
  b.type = 'button'; b.className = 'headToggle';
  const set = open => { document.body.classList.toggle('headOpen', open); b.textContent = open ? '▲ 메뉴 접기' : '▼ 메뉴'; try { localStorage.setItem(KEY, open ? '1' : '0') } catch { } };
  b.addEventListener('click', () => set(!document.body.classList.contains('headOpen')));
  const start = () => { document.body.append(b); let open = false; try { open = localStorage.getItem(KEY) === '1' } catch { } set(open) };
  document.body ? start() : addEventListener('DOMContentLoaded', start);
  // 전체화면으로 바꾸면 메뉴는 바로 접는다
  for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => { if (document.fullscreenElement || document.webkitFullscreenElement) set(false) });
  new MutationObserver(() => { if (document.body.classList.contains('expanded') && document.body.classList.contains('headOpen') && !b.dataset.ex) { b.dataset.ex = 1; set(false) } else if (!document.body.classList.contains('expanded')) delete b.dataset.ex }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
})();
