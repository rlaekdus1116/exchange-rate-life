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
  function confetti(n = 70) {
    const box = document.createElement('div'); box.className = 'funConfetti'; const colors = ['#ff8fb1', '#ffd36e', '#8fd9c5', '#a6c8ff', '#c9a8ff', '#ffa77a'];
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i'); p.style.left = Math.random() * 100 + '%'; p.style.background = colors[i % colors.length];
      p.style.setProperty('--d', (1.6 + Math.random() * 1.6).toFixed(2) + 's'); p.style.setProperty('--x', (Math.random() * 200 - 100).toFixed(0) + 'px');
      p.style.setProperty('--r', (Math.random() * 900 - 450).toFixed(0) + 'deg'); p.style.animationDelay = (Math.random() * .4).toFixed(2) + 's'; box.append(p);
    }
    document.body.append(box); setTimeout(() => box.remove(), 3800);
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
