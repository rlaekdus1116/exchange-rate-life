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
  // 학생 화면: 맞았는지 크게. extra = ['🔥 3연속', '지금 2위 ▲1'] 같은 짧은 줄
  function splash(ok, big, extra = []) {
    const coins = ok ? Array.from({ length: 14 }, (_, i) => '<i style="left:' + (5 + i * 6.7) + '%;animation-delay:' + (i % 5) * .09 + 's">' + (i % 3 ? '💰' : '🪙') + '</i>').join('') : '';
    layer('funSplash ' + (ok ? 'ok' : 'no'), '<div class="funCard"><b>' + (ok ? '정답!' : '아깝다!') + '</b><strong>' + big + '</strong>' + extra.filter(Boolean).map(t => '<em>' + t + '</em>').join('') + '</div>' + coins, 2600);
    if (ok) confetti(40);
    navigator.vibrate?.(ok ? [40, 40, 80] : [160]);
  }
  return { drumroll, confetti, splash };
})();
