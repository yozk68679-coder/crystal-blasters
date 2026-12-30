// おと（ぜんぶ プログラムで ならす。がいぶファイルなし）
'use strict';
const Snd = {
  ac: null, muted: false, song: null, step: 0, next: 0,
  vol: matchMedia('(pointer:coarse)').matches ? .9 : .5,
  phone() { // iPhone: マナーモードでも ゲームの おとが でるように する
    try { if (navigator.audioSession) { navigator.audioSession.type = 'playback'; return; } } catch { }
    if (!/iP(hone|ad|od)/.test(navigator.userAgent) && !(/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1)) return;
    if (!this.hush) {
      const n = 8000, b = new Uint8Array(44 + n), v = new DataView(b.buffer), w = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); };
      w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
      const a = this.hush = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); a.loop = true; a.setAttribute('playsinline', '');
    }
    if (this.hush.paused) this.hush.play().catch(() => { });
  },
  sleep(h) { if (!this.ac) return; if (h) { this.ac.suspend(); this.hush?.pause(); } else { this.ac.resume().catch(() => { }); this.hush?.play().catch(() => { }); } },
  init() { // ゆびを はなした とき・クリック・キーで よぶ（スマホの きまり）
    this.phone();
    if (this.ac) { if (this.ac.state !== 'running') this.ac.resume().catch(() => { }); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const ac = this.ac = new A(); this.out = ac.createGain(); this.out.gain.value = this.muted ? 0 : this.vol;
    const cp = ac.createDynamicsCompressor(); this.out.connect(cp); cp.connect(ac.destination);
    if (ac.state !== 'running') ac.resume().catch(() => { });
    const n = ac.sampleRate, b = this.nb = ac.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    setInterval(() => this.tick(), 60);
  },
  setMute(m) { this.muted = m; if (this.out) this.out.gain.value = m ? 0 : this.vol; },
  tone(f, f2, dur, type = 'triangle', v = .25, at = 0) {
    if (!this.ac || this.ac.state !== 'running') return; const t = this.ac.currentTime + at, o = this.ac.createOscillator(), g = this.ac.createGain(); o.type = type;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(this.out); o.start(t); o.stop(t + dur + .02);
  },
  noise(dur, f, f2, v = .3, q = 1, at = 0) {
    if (!this.ac || this.ac.state !== 'running') return; const t = this.ac.currentTime + at, s = this.ac.createBufferSource(); s.buffer = this.nb; s.loop = true;
    const b = this.ac.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = this.ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(b); b.connect(g); g.connect(this.out); s.start(t); s.stop(t + dur + .02);
  },
  play(n) {
    const T = (...a) => this.tone(...a), N = (...a) => this.noise(...a);
    ({
      practice: () => { T(520, 260, .1, 'triangle', .22); N(.07, 1800, 700, .15); },
      iron: () => { T(880, 220, .13, 'square', .09); N(.09, 2600, 900, .22); },
      gold: () => { T(1300, 520, .18, 'triangle', .2); T(1960, 980, .2, 'sine', .14, .02); },
      emerald: () => [784, 1175, 1568, 2093].forEach((f, i) => T(f, f * 1.08, .2, 'sine', .13, i * .035)),
      diamond: () => { T(2400, 700, .28, 'sawtooth', .07); T(3200, 1200, .3, 'sine', .14); N(.2, 6000, 2500, .15); },
      amethyst: () => { T(300, 900, .22, 'sine', .22); T(600, 1500, .22, 'triangle', .1, .04); },
      magma: () => { N(.35, 300, 1400, .4, .6); T(120, 260, .3, 'sawtooth', .1); },
      freeze: () => { [2093, 2637, 3136].forEach((f, i) => T(f, f * .8, .25, 'sine', .1, i * .04)); N(.25, 7000, 4000, .14); },
      thunder: () => { N(.4, 5000, 500, .4, .5); T(1500, 80, .3, 'sawtooth', .15); T(70, 40, .5, 'sine', .4, .05); },
      rainbow: () => [523, 587, 659, 784, 880, 1047, 1319].forEach((f, i) => T(f, f * 1.03, .22, 'triangle', .13, i * .035)),
      galaxy: () => { T(180, 1400, .7, 'sine', .22); [1047, 1568, 2093, 2637].forEach((f, i) => T(f, f, .4, 'sine', .08, i * .09)); },
      boom: () => { T(130, 34, .5, 'sine', .55); N(.45, 900, 120, .4, .6); },
      meteor: () => { T(200, 60, .22, 'triangle', .2); N(.18, 700, 200, .2, .7); },
      hit: () => { T(300, 140, .1, 'square', .1); N(.07, 1500, 600, .2); },
      pop: () => { T(420, 1200, .13, 'triangle', .22); N(.2, 900, 3000, .22, .8); [1047, 1319, 1568].forEach((f, i) => T(f, f, .15, 'sine', .1, .08 + i * .05)); },
      pick: () => { [1240, 1870, 2790].forEach((f, i) => T(f, f * .99, .22 - i * .05, 'sine', .16 / (i + 1))); N(.05, 3500, 2000, .3); },
      get: () => [1319, 1760].forEach((f, i) => T(f, f, .18, 'sine', .15, i * .06)),
      heal: () => [523, 659, 784, 1047].forEach((f, i) => T(f, f, .2, 'sine', .13, i * .06)),
      hurt: () => { T(420, 120, .25, 'square', .12); N(.12, 700, 300, .25); },
      click: () => T(660, 880, .08, 'triangle', .2),
      no: () => { T(220, 200, .12, 'square', .08); T(180, 160, .16, 'square', .08, .12); },
      warp: () => { T(260, 1040, .5, 'sine', .2); N(.5, 400, 2600, .15); },
      clang: () => { [1240, 1870, 2790, 3950].forEach((f, i) => T(f, f * .99, .5 - i * .08, 'sine', .2 / (i + 1))); N(.07, 3500, 2000, .4); T(180, 80, .12, 'sine', .4); },
      fanfare: () => { [[523, 0], [523, .13], [523, .26], [784, .4], [659, .62], [784, .78], [1047, .94]].forEach(([f, t]) => { const d = t > .9 ? .9 : .2; T(f, f, d, 'square', .08, t); T(f / 2, f / 2, d, 'triangle', .16, t); }); },
      over: () => [392, 370, 349, 330].forEach((f, i) => T(f, f * .97, .4, 'triangle', .2, i * .24)),
    }[n] || (() => { }))();
  },
  songs: { // 0=ド
    field: { bpm: 116, root: 62, lead: '7 . 9 . 11 . 14 . 11 . 9 . 7 . . . 4 . 7 . 9 . 7 4 2 . . . . . . . 7 . 9 . 11 . 14 . 16 . 14 . 11 . . . 9 . 11 9 7 . 4 . 7 . . . . . . .', bass: '0 7 4 7 0 7 4 7 -3 4 0 4 2 9 2 9 0 7 4 7 5 0 5 0 -5 2 -5 2 0 7 0 7', type: 'triangle', v: .09 },
    mine: { bpm: 84, root: 57, lead: '0 . 7 . 12 . 10 . 7 . . . 3 . . . -2 . 5 . 10 . 7 . 5 . . . . . . . 0 . 7 . 12 . 15 . 14 . 10 . 7 . . . 8 . 7 . 3 . 2 . 0 . . . . . . .', bass: '0 7 3 7 0 7 3 7 -2 5 2 5 -2 5 2 5 0 7 3 7 0 7 3 7 -4 3 0 3 -5 2 -5 0', type: 'sine', v: .12, calm: true },
    deep: { bpm: 92, root: 59, lead: '7 . . 12 . . 14 . 15 . 14 . 10 . . . 8 . . 12 . . 15 . 14 . . . . . . . 7 . . 12 . . 14 . 19 . 17 . 15 . . . 14 . 12 . 10 . 8 . 7 . . . . . . .', bass: '0 7 12 7 0 7 12 7 -4 3 8 3 -4 3 8 3 -2 5 10 5 -2 5 10 5 -5 2 7 2 0 7 12 7', type: 'sine', v: .11, calm: true },
    stars: { bpm: 100, root: 64, lead: '0 . 4 . 7 . 11 . 14 . . . 11 . 7 . 9 . . . 12 . 16 . 14 . . . . . . . 0 . 4 . 7 . 11 . 16 . . . 14 . 11 . 12 . 9 . 7 . 4 . 7 . . . . . . .', bass: '0 7 4 7 0 7 4 7 5 0 9 0 5 0 9 0 -3 4 0 4 -3 4 0 4 -5 2 -1 2 0 7 4 7', type: 'sine', v: .1, calm: true },
    vault: { bpm: 88, root: 60, lead: '4 . . . 7 . . . 11 . . . 9 . 7 . 4 . . . 2 . . . . . . . . . . . 5 . . . 9 . . . 12 . . . 11 . 9 . 7 . . . . . . . . . . . . . . .', bass: '0 7 0 7 -3 4 -3 4 5 0 5 0 -5 2 -5 2', type: 'triangle', v: .08, calm: true },
  },
  music(n) { if (this.song === n) return; this.song = n; this.step = 0; if (this.ac) this.next = this.ac.currentTime + .08; },
  tick() {
    const s = this.songs[this.song]; if (!s || document.hidden || this.ac.state !== 'running') return; const now = this.ac.currentTime; if (this.next < now) this.next = now + .03;
    s.L = s.L || s.lead.split(' '); s.B = s.B || s.bass.split(' '); const q = 30 / s.bpm, hz = n => 440 * 2 ** ((s.root + n - 69) / 12);
    while (this.next < now + .2) {
      const at = this.next - now, l = s.L[this.step % s.L.length];
      if (l !== '.') { const f = hz(+l); this.tone(f, f, q * 2.4, s.type, s.v, at); if (s.calm) this.tone(f * 2, f * 2, q * 3, 'sine', .035, at + q * .5); }
      if (this.step % 2 === 0) { const f = hz(+s.B[(this.step / 2) % s.B.length] - 12); this.tone(f, f, q * 1.8, 'triangle', .08, at); }
      if (!s.calm && this.step % 4 === 2) this.noise(.05, 6000, 4000, .035, 1, at);
      this.next += q; this.step++;
    }
  },
};
