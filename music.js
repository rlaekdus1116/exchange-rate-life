// 배경음악: 파일 없이 브라우저에서 바로 연주한다(칩튠).
//  quiz  — 외환의 수요·공급: 퀴즈쇼처럼 빠르고 쿵쿵. 남은 시간이 적으면 더 빨라지고 긴장감이 올라간다.
//  life  — 환율 인생게임: 통통 튀는 모험 느낌. 고르기 마감·속보 직전엔 북소리가 붙는다.
// Music.play(name) · stop() · toggle(name) · tension(0|1|2) · wake()
window.Music = (() => {
  let ac = null, master = null, bassF = null, timer = null, song = null, step = 0, nextT = 0, lvl = 0, noise = null;
  let on = localStorage.getItem('exlife.bgm') !== 'off';
  const N = n => 440 * Math.pow(2, (n - 69) / 12);
  function ctx() {
    if (!ac) {
      try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4; comp.connect(ac.destination);
      master = ac.createGain(); master.gain.value = 0; master.connect(comp);
      bassF = ac.createBiquadFilter(); bassF.type = 'lowpass'; bassF.frequency.value = 900; bassF.Q.value = 6; bassF.connect(master);
      const len = ac.sampleRate; noise = ac.createBuffer(1, len, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  }
  const env = (g, t, v, d, a = .004) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  function tone(type, f, t, v, d, dest = master, glide) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + d);
    env(g, t, v, d); o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + .05);
  }
  function hiss(t, v, d, type, freq, q = .8) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
    env(g, t, v, d, .002); s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * .5); s.stop(t + d + .05);
  }
  const kick = (t, v = .85) => tone('sine', 160, t, v, .22, master, 42);
  const snare = (t, v = .32) => { hiss(t, v, .14, 'bandpass', 1900, .7); tone('triangle', 200, t, v * .5, .08); };
  const clap = (t, v = .28) => { [0, .012, .024].forEach(o => hiss(t + o, v, .06, 'bandpass', 1400, 1.4)); };
  const hat = (t, v = .07, open) => hiss(t, v, open ? .14 : .035, 'highpass', 8000);
  const tom = (t, f, v = .35) => tone('sine', f, t, v, .18, master, f * .6);
  const pluck = (f, t, v, d = .22) => { tone('sine', f, t, v, d); tone('sine', f * 4, t, v * .25, d * .35); };   // 마림바
  const chip = (f, t, v, d = .09) => tone('square', f, t, v, d);

  const SONGS = {
    // A단조 i–VI–III–VII, 퀴즈쇼
    quiz: {
      bpm: [148, 166, 182], swing: 0,
      roots: [45, 41, 48, 43], chords: [[69, 72, 76], [65, 69, 72], [67, 72, 76], [67, 71, 74]],
      hook: [[81, 0, 79, 76, 0, 79, 81, 84], [81, 0, 77, 76, 72, 0, 74, 76], [79, 0, 76, 72, 0, 76, 79, 84], [83, 0, 79, 74, 0, 79, 83, 86]],
      play(t, i, bar, loop, L, len) {
        const r = this.roots[bar], ch = this.chords[bar];
        if (i % 4 === 0 || (L && i === 14)) kick(t);
        if (i === 4 || i === 12) clap(t);
        if (L ? true : i % 4 === 2) hat(t, L ? (i % 2 ? .05 : .08) : .07, !L && i % 4 === 2);
        if (L === 2 && i % 4 === 3) tom(t, 220 - (i % 16) * 6);
        if (L === 2 || i % 2 === 0) tone('sawtooth', N(r + (i % 4 === 2 ? 12 : 0)), t, .16, len * 1.6, bassF);
        chip(N(ch[[0, 1, 2, 1][i % 4]] + (i >= 8 ? 12 : 0)), t, .028, len * .9);
        if (loop % 2 === 1 && i % 2 === 0) { const n = this.hook[bar][i / 2]; if (n) tone('triangle', N(n), t, .1, len * 1.8); }
        if (L && i === 0) tone('sine', N(93), t, .04, len * 4);                                 // 긴장: 높은 경고음
        if (bar === 3 && i === 15 && loop % 2 === 0) hiss(t - len * 3, .12, len * 4, 'bandpass', 3000, 2); // 다음 마디로 쉭
      }
    },
    // D장조 I–vi–IV–V, 통통 튀는 모험
    life: {
      bpm: [116, 126, 138], swing: .22,
      roots: [38, 47, 43, 45], chords: [[62, 66, 69], [59, 62, 66], [59, 62, 67], [61, 64, 69]],
      bass: { 0: 0, 3: 12, 6: 7, 8: 0, 10: 12, 13: 7, 14: 10 },
      hook: [[74, 76, 78, 0, 81, 0, 78, 76], [74, 0, 71, 74, 78, 0, 76, 74], [71, 74, 79, 0, 78, 76, 74, 0], [73, 76, 81, 0, 79, 0, 78, 76]],
      play(t, i, bar, loop, L, len) {
        const r = this.roots[bar], ch = this.chords[bar];
        if (i === 0 || i === 7 || i === 10) kick(t, .75);
        if (i === 4 || i === 12) snare(t);
        if (i % 2 === 0 || L) hat(t, i % 4 === 2 ? .07 : .04);
        if (L && i >= 12) tom(t, [196, 165, 147, 131][i - 12]);                                   // 긴장: 북 굴리기
        const b = this.bass[i]; if (b != null) tone('sawtooth', N(r + b), t, .2, len * 1.3, bassF);
        if (i % 4 === 2) ch.forEach(n => tone('triangle', N(n), t, .022, len * .7));              // 엇박 기타
        if (i % 2 === 0) { const n = this.hook[bar][i / 2]; if (n && (loop % 2 || i < 8)) pluck(N(n), t, .1); }
        if (loop % 2 === 1 && i % 4 === 0) pluck(N(ch[2] + 12), t, .035, .12);
      }
    }
  };
  function tick() {
    const S = SONGS[song]; if (!S || !ac) return;
    while (nextT < ac.currentTime + .12) {
      const len = 60 / S.bpm[lvl] / 4, i = step % 16, bar = Math.floor(step / 16) % 4, loop = Math.floor(step / 64);
      S.play(nextT + (S.swing && i % 2 ? S.swing * len : 0), i, bar, loop, lvl, len);
      nextT += len; step++;
    }
  }
  function play(name) {
    if (!on || !ctx()) return;
    if (song === name && timer) return;
    song = name; step = 0; nextT = ac.currentTime + .08; clearInterval(timer); timer = setInterval(tick, 25);
    master.gain.cancelScheduledValues(ac.currentTime); master.gain.setTargetAtTime(.2, ac.currentTime, .3);
  }
  function stop() { clearInterval(timer); timer = null; if (ac) master.gain.setTargetAtTime(0, ac.currentTime, .15); }
  return {
    get on() { return on; }, play, stop,
    toggle(name) { on = !on; localStorage.setItem('exlife.bgm', on ? 'on' : 'off'); on ? play(name) : stop(); return on; },
    tension(n) { lvl = n; if (bassF && ac) bassF.frequency.setTargetAtTime(n ? 1600 : 900, ac.currentTime, .2); },
    wake(name) { if (on) { ctx(); play(name); } }
  };
})();
