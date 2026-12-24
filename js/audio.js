/* 全部声音用 WebAudio 实时合成，没有采样文件 */
class Sound {
  constructor() { this.on = true; }
  init(ctx) {
    if (this.c) { this.c.resume && this.c.resume(); return; }
    const C = self.AudioContext || self.webkitAudioContext; if (!ctx && !C) return; const c = this.c = ctx || new C();
    if (!ctx) for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => c.state === 'suspended' && c.resume()); // 浏览器中途挂起声音时，点一下就恢复
    this.out = c.createGain(); this.out.gain.value = this.on ? .95 : 0; const cp = c.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 9; cp.attack.value = .002; cp.release.value = .16; const mk = c.createGain(); mk.gain.value = .9; this.out.connect(cp).connect(mk).connect(c.destination);
    // 失真总线：激光与爆炸的“烧灼感”
    const ws = c.createWaveShaper(), cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; cv[i] = Math.tanh(x * 5) * .8; } ws.curve = cv; ws.oversample = '2x'; const dl = c.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 7200; this.dist = c.createGain(); this.dist.connect(ws).connect(dl).connect(this.out);
    this.mus = c.createGain(); this.mus.gain.value = 1; this.mus.connect(this.out); this.pans = {};
    const n = c.sampleRate * 2; this.nb = c.createBuffer(1, n, c.sampleRate); const d = this.nb.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, c.sampleRate * 2.6, c.sampleRate); for (let k = 0; k < 2; k++) { const a = ir.getChannelData(k); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / a.length, 3.2); }
    this.rv = c.createConvolver(); this.rv.buffer = ir; const rg = c.createGain(); rg.gain.value = .34; this.rv.connect(rg).connect(this.out);
    // 雨声
    const s = c.createBufferSource(); s.buffer = this.nb; s.loop = true; const f = this.rf = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = .35; this.rg = c.createGain(); this.rg.gain.value = .085; s.connect(f).connect(this.rg).connect(this.out); s.start();
    this.next = c.currentTime + .2; this.step = 0; this.heat = 0;
  }
  bus(o) { // 目的地：失真、音乐，或按怪物位置左右分布
    if (o.dist) return this.dist; if (o.mus) return this.mus; const p = o.pan; if (!p || !this.c.createStereoPanner) return this.out;
    const k = Math.round(clamp(p, -1, 1) * 5); if (!k) return this.out; if (!this.pans[k]) { const n = this.c.createStereoPanner(); n.pan.value = k / 6; n.connect(this.out); this.pans[k] = n; } return this.pans[k];
  }
  tone(f, o = {}) { const c = this.c; if (!c) return; const t = c.currentTime + (o.at || 0), g = c.createGain(), s = c.createOscillator(); s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + (o.d || .2)); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v || .2, t + (o.a || .004)); g.gain.exponentialRampToValueAtTime(.0004, t + (o.d || .2)); let n = s; if (o.lp) { const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(o.lp, t); if (o.lpTo) l.frequency.exponentialRampToValueAtTime(o.lpTo, t + (o.d || .2)); n.connect(l); n = l; } n.connect(g); g.connect(this.bus(o)); if (o.rv) g.connect(this.rv); if (o.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.vib; lg.gain.value = f * (o.vd || .05); l.connect(lg).connect(s.frequency); l.start(t); l.stop(t + (o.d || .2)); } s.start(t); s.stop(t + (o.d || .2) + .05); }
  noise(o = {}) { const c = this.c; if (!c) return; const t = c.currentTime + (o.at || 0), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; s.loop = true; f.type = o.type || 'bandpass'; f.Q.value = o.q || 1; f.frequency.setValueAtTime(o.f || 2000, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + o.d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v || .2, t + (o.a || .003)); g.gain.exponentialRampToValueAtTime(.0004, t + o.d); s.connect(f).connect(g).connect(this.bus(o)); if (o.rv) g.connect(this.rv); s.start(t, rnd(1.5)); s.stop(t + o.d + .05); }
  /* ---- 招式 ---- */
  /* 赤霓聚能：越聚越高的嗡鸣；p<0 熄灭 */
  gather(k, p, pan) {
    const c = this.c; if (!c) return; let b = (this.gm || (this.gm = {}))[k]; if (!b) { if (p < 0) return; const lp = c.createBiquadFilter(), g = c.createGain(), w = c.createOscillator(), wg = c.createGain(), n = c.createBufferSource(), nf = c.createBiquadFilter(), ng = c.createGain(); b = this.gm[k] = { g, lp, w, wg, nf, ng, o: [0, 1].map(() => { const o = c.createOscillator(); o.type = 'sawtooth'; o.connect(lp); o.start(); return o; }) }; g.gain.value = 0; lp.type = 'lowpass'; lp.Q.value = 5; lp.connect(g); w.type = 'triangle'; wg.gain.value = .1; w.connect(wg).connect(g); w.start(); n.buffer = this.nb; n.loop = true; nf.type = 'bandpass'; nf.Q.value = 1.6; n.connect(nf).connect(ng).connect(g); ng.gain.value = .5; n.start(); g.connect(this.out); g.connect(this.rv); }
    const t = c.currentTime; if (p < 0) { b.g.gain.setTargetAtTime(0, t, .035); return; } const q = p * p; b.g.gain.setTargetAtTime(p > .94 ? .03 : .07 + .26 * p, t, .03); b.lp.frequency.setTargetAtTime(220 + 3400 * q, t, .05); b.nf.frequency.setTargetAtTime(500 + 5200 * q, t, .05); b.ng.gain.setTargetAtTime(.25 + .9 * q, t, .05); b.o.forEach((o, i) => o.frequency.setTargetAtTime((52 + 150 * q) * (1 + i * .012), t, .04)); b.w.frequency.setTargetAtTime(310 + 1500 * q, t, .04); b.wg.gain.setTargetAtTime(.05 + .22 * p, t, .04);
  }
  mega(pan) { // 巨炮出膛：先是一记重低音，再是撕开空气的长啸
    this.duck(1.4); this.tone(150, { to: 24, d: 1.5, v: 1 }); this.tone(74, { to: 30, d: 1.1, type: 'triangle', v: .8 }); this.tone(3400, { to: 60, d: .75, type: 'sawtooth', v: .6, lp: 10000, lpTo: 300, dist: 1 }); this.tone(3310, { to: 48, d: .9, type: 'sawtooth', v: .45, lp: 8000, lpTo: 260, dist: 1 }); this.noise({ type: 'highpass', f: 2600, d: .12, v: .7 }); this.noise({ f: 5200, to: 160, d: 1.3, q: .5, v: .95, pan, rv: 1 }); this.thunder(.12, .7, .8);
  }
  zap(pan) { this.tone(1900, { to: 160, d: .12, type: 'sawtooth', v: .3, lp: 7000, lpTo: 700, dist: 1 }); this.noise({ f: 3600, to: 500, d: .16, q: 1.1, v: .4, pan }); }
  fade(pan) { this.noise({ f: 1800, to: 140, d: .8, q: .7, v: .4, pan, rv: 1 }); this.tone(190, { to: 38, d: .6, type: 'sawtooth', v: .22, lp: 1400, lpTo: 120, dist: 1 }); }
  beam(k, p, pan) { // 光炮持续的轰鸣；p<0 熄灭
    const c = this.c; if (!c) return; let b = (this.bm || (this.bm = {}))[k]; if (!b) { if (p < 0) return; b = this.bm[k] = { g: c.createGain(), o: [55, 55.6, 110.7].map(f => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; return o; }), f: c.createBiquadFilter(), n: c.createBufferSource(), ng: c.createGain() }; b.g.gain.value = 0; b.f.type = 'lowpass'; b.f.Q.value = 3; b.o.forEach(o => { o.connect(b.f); o.start(); }); b.f.connect(b.g).connect(this.dist); b.n.buffer = this.nb; b.n.loop = true; const h = c.createBiquadFilter(); h.type = 'bandpass'; h.frequency.value = 2400; b.n.connect(h).connect(b.ng).connect(b.g); b.ng.gain.value = .5; b.n.start(); }
    const t = c.currentTime; b.g.gain.setTargetAtTime(p < 0 ? 0 : .10 + .09 * p, t, p < 0 ? .05 : .02); if (p >= 0) { b.f.frequency.setTargetAtTime(500 + 1900 * p, t, .08); b.o.forEach((o, i) => o.frequency.setTargetAtTime([55, 55.6, 110.7][i] * (1 + p * .5), t, .1)); }
  }
  hole() { this.tone(38, { to: 29, d: 7, a: 1.6, v: .75 }); this.tone(57, { to: 41, d: 7, a: 2, type: 'sawtooth', v: .16, lp: 220, vib: .7, vd: .04 }); this.noise({ f: 180, to: 900, d: 6.5, a: 2.5, q: 2, v: .3, rv: 1 }); }
  devour() { this.noise({ f: 260, to: 5200, d: 1.7, a: 1.4, q: 1.2, v: .6, rv: 1 }); this.tone(70, { to: 420, d: 1.7, a: 1.3, type: 'sawtooth', v: .3, lp: 500, lpTo: 4000, dist: 1 }); this.tone(46, { to: 26, d: 1.8, v: .7 }); }
  hit(pan) { this.tone(240, { to: 62, d: .13, v: .75, pan }); this.noise({ f: 1500, to: 500, d: .1, q: .7, v: .8, pan }); this.tone(rnd(2100, 2900), { d: .1, type: 'triangle', v: .13, pan, rv: 1 }); }
  charge() { // 雨被卷成一颗球：越来越尖的旋风，爆炸前一瞬全部抽空
    this.duck(1.7); this.tone(38, { to: 150, d: 1.44, type: 'sawtooth', v: .30, a: 1.0, lp: 260, lpTo: 4200, dist: 1 }); this.tone(57, { to: 231, d: 1.44, type: 'sawtooth', v: .15, a: 1.1, lp: 260, lpTo: 5200, rv: 1 }); this.noise({ f: 200, to: 6800, d: 1.44, a: 1.25, q: 1.1, v: .55, rv: 1 }); this.noise({ type: 'highpass', f: 2600, to: 9000, d: 1.42, a: 1.2, v: .16 }); this.tone(620, { to: 2480, d: 1.42, a: 1.2, v: .07, vib: 9, vd: .03, rv: 1 });
    for (let i = 0; i < 26; i++) { const k = i / 26; this.noise({ at: .1 + 1.28 * Math.pow(k, .6) + rnd(.03), f: rnd(2500, 8500), q: 8, d: .035, v: .06 + .12 * k, pan: rnd(-1, 1) }); } this.tone(30, { d: 1.45, a: .9, v: .7 });
  }
  boom(pan) { this.tone(96, { to: 24, d: .8, v: .8, pan }); this.noise({ f: 2400, to: 130, d: .6, q: .5, v: .6, pan, rv: 1 }); this.tone(900, { to: 40, d: .4, type: 'sawtooth', v: .25, lp: 4000, lpTo: 200, dist: 1 }); }
  nova() { // 炸开：重低音 → 撕裂 → 冲击波 0.3 秒后从身边刮过去 → 余雨
    this.duck(2.4); this.tone(128, { to: 19, d: 2.3, v: 1 }); this.tone(64, { to: 24, d: 1.7, type: 'triangle', v: .9 }); this.tone(2600, { to: 42, d: 1.0, type: 'sawtooth', v: .65, lp: 9500, lpTo: 200, dist: 1 }); this.tone(1910, { to: 33, d: 1.3, type: 'sawtooth', v: .5, lp: 7000, lpTo: 160, dist: 1 }); this.noise({ type: 'highpass', f: 1800, d: .16, v: .9 }); this.noise({ f: 4200, to: 120, d: 1.7, q: .45, v: 1, rv: 1 }); this.thunder(.05, 1, -.6); this.thunder(.16, .9, .6);
    this.noise({ at: .24, f: 900, to: 5200, d: .16, a: .1, q: .7, v: .7 }); this.noise({ at: .32, f: 5200, to: 200, d: 1.0, q: .6, v: .8, rv: 1 }); this.tone(70, { at: .30, to: 26, d: .9, v: .9 });
    for (let i = 0; i < 34; i++) this.tone([1318, 1568, 1976, 2349, 2637, 3136][i % 6] * rnd(.995, 1.005), { at: .7 + rnd(1.4), d: rnd(.25, .6), type: 'triangle', v: .022, pan: rnd(-1, 1), rv: 1 });
  }
  thunder(at = 0, v = 1, pan = 0) { this.noise({ at, type: 'highpass', f: 2400, d: .09, v: .5 * v, pan }); this.noise({ at: at + .015, f: 900, to: 140, d: .5, q: .5, v: .55 * v, pan, rv: 1 }); this.noise({ at: at + .08, type: 'lowpass', f: 420, to: 60, d: 1.5, a: .05, v: .6 * v, rv: 1 }); }
  storm() { // 一声极低的落，之后是玻璃般的雨
    this.duck(2.4); this.tone(68, { to: 26, d: 2.4, v: .95 }); this.tone(136, { to: 41, d: 1.1, v: .28, rv: 1 }); this.noise({ f: 700, to: 120, d: .5, q: .5, v: .34, rv: 1 }); this.noise({ type: 'highpass', f: 3800, d: 1.9, a: .12, v: .20, rv: 1 }); this.noise({ type: 'highpass', f: 7000, d: 1.5, a: .3, v: .14 });
    const S = [587, 698, 880, 1047, 1175, 1397, 1760, 2093]; for (let i = 0; i < 30; i++) this.tone(S[Math.floor(rnd(8))] * (Math.random() < .3 ? 2 : 1), { at: .04 + i * .045 + rnd(.03), d: rnd(.4, 1.1), type: 'sine', v: .055 * (1 - i / 40), rv: 1, pan: rnd(-.9, .9) }); [146.8, 220, 293.7, 440].forEach((f, i) => this.tone(f, { at: .1, d: 2.6, a: .5, type: 'triangle', v: .07 - i * .01, rv: 1, pan: i % 2 ? .4 : -.4 }));
  }
  temple() { // 低沉的木头声、火苗、一声钟，然后全部熄灭
    this.duck(4); this.tone(49, { to: 37, d: 2.2, a: .5, v: .7 }); this.tone(73.4, { to: 55, d: 2.1, a: .6, type: 'triangle', v: .16, rv: 1 }); this.noise({ type: 'lowpass', f: 260, to: 90, d: 1.7, a: .35, v: .7, rv: 1 });
    for (let i = 0; i < 7; i++) this.tone(rnd(150, 260), { to: rnd(90, 140), at: .22 + i * .16 + rnd(.06), d: rnd(.14, .32), type: 'sawtooth', v: .07, lp: 700, rv: 1, pan: rnd(-.8, .8) }); for (let i = 0; i < 6; i++) this.noise({ at: .42 + i * .1, f: 1400, to: 500, d: .16, q: .8, v: .12, pan: i % 2 ? .7 : -.7 });
    [[1, .62, 3.4], [2.01, .30, 2.6], [2.42, .24, 2.1], [3.02, .16, 1.6], [4.17, .11, 1.1], [5.43, .08, .8], [6.8, .05, .5]].forEach(([k, v, d]) => this.tone(98 * k, { at: 1.62, d, v, rv: 1 })); this.noise({ at: 1.62, f: 900, to: 200, d: .12, v: .4, rv: 1 }); this.noise({ at: 1.78, type: 'highpass', f: 2600, to: 900, d: .26, a: .05, v: .16, rv: 1 });
  }
  cut(pan) { const k = rnd(.92, 1.1); this.noise({ type: 'highpass', f: 5600 * k, d: .10, v: .34, pan }); this.noise({ f: 2600 * k, to: 7800, d: .16, q: 3, v: .22, pan, rv: 1 }); this.tone(3400 * k, { to: 5200 * k, d: .22, type: 'triangle', v: .07, rv: 1, pan }); }
  cutAll() { this.noise({ f: 1500, to: 9000, d: .22, q: 1.2, v: .6, rv: 1 }); this.noise({ type: 'highpass', f: 6000, d: .5, v: .16, rv: 1 }); this.tone(2100, { to: 6400, d: .5, type: 'triangle', v: .12, rv: 1 }); this.tone(74, { at: .07, to: 27, d: 1.3, v: .95 }); this.noise({ at: .30, type: 'lowpass', f: 700, to: 110, d: .5, v: .5, rv: 1 }); }
  domain() { this.duck(9); this.tone(660, { to: 41, d: 1, v: .4, rv: 1 }); this.noise({ f: 5200, to: 160, d: .85, a: .02, v: .3, rv: 1 }); this.tone(1318, { at: .35, d: .5, v: .08, rv: 1 }); }
  drop() { // 水滴落地 → 世界静音 → 星空长音
    this.tone(1650, { to: 480, d: .13, v: .42, rv: 1 }); this.tone(900, { at: .07, to: 1500, d: .09, v: .18, rv: 1 }); this.tone(52, { to: 23, d: 3, v: 1, rv: 1 }); this.noise({ type: 'lowpass', f: 2600, to: 70, d: 2.2, v: .5, rv: 1 });
    [110, 164.8, 220, 329.6, 493.9].forEach((f, i) => { this.tone(f, { at: .25 + i * .16, d: 7, a: 1.3, type: i < 2 ? 'triangle' : 'sine', v: .085 - i * .008, vib: .3 + i * .1, vd: .003, rv: 1 }); this.tone(f * 1.004, { at: .3 + i * .16, d: 7, a: 1.6, v: .05, rv: 1, pan: i % 2 ? .8 : -.8 }); });
    for (let i = 0; i < 15; i++) this.tone([988, 1319, 1480, 1976, 2637][i * 3 % 5], { at: .7 + i * .43 + rnd(.12), d: 1.1, v: .045, rv: 1, pan: rnd(-1, 1) });
    for (let i = 0; i < 14; i++) this.noise({ at: 1.3 + i * .42 + (i % 2 ? -.27 : 0), type: 'lowpass', f: 300, d: .09, v: .10, pan: lerp(-1, 1, i / 14) }); // 星空列车的轮声
  }
  undomain() { this.noise({ f: 700, to: 9000, d: .3, a: .24, v: .4 }); for (let i = 0; i < 30; i++) this.noise({ at: .05 + i * .012, f: rnd(3500, 9500), q: 8, d: .05, v: .2, pan: rnd(-1, 1) }); this.tone(95, { at: .28, to: 34, d: .7, v: .8 }); this.noise({ at: .28, f: 2200, to: 200, d: .6, v: .5, rv: 1 }); for (let i = 0; i < 12; i++) this.tone(rnd(1500, 5200), { at: .3 + i * .025, d: .3, v: .045, rv: 1 }); }
  /* ---- 僵尸：锯齿波经过三个共振峰，像从漏气的喉咙里挤出来的声音 ---- */
  voice(f0, f1, d, o = {}) {
    const c = this.c; if (!c) return; const t = c.currentTime + (o.at || 0), g = c.createGain(), v = o.v || .3; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * (o.a || .18)); g.gain.setValueAtTime(v, t + d * .55); g.gain.exponentialRampToValueAtTime(.0005, t + d); const s = c.createOscillator(), s2 = c.createOscillator(), n = c.createBufferSource(), ng = c.createGain(); s.type = s2.type = 'sawtooth'; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(f1, t + d); s2.frequency.setValueAtTime(f0 * 1.013, t); s2.frequency.exponentialRampToValueAtTime(f1 * .985, t + d); n.buffer = this.nb; n.loop = true; ng.gain.value = o.breath === undefined ? .5 : o.breath;
    const lf = c.createOscillator(), lg = c.createGain(); lf.frequency.value = o.rasp || 27; lg.gain.value = v * .7; lf.connect(lg).connect(g.gain); const F = o.f || [480, 980, 2300], F2 = o.f2 || F; F.forEach((f, i) => { const b = c.createBiquadFilter(), bg = c.createGain(); b.type = 'bandpass'; b.Q.value = 5 + i * 2; b.frequency.setValueAtTime(f, t); b.frequency.linearRampToValueAtTime(F2[i], t + d); bg.gain.value = [1.5, 1, .5][i]; s.connect(b); s2.connect(b); n.connect(ng).connect(b); b.connect(bg).connect(g); });
    g.connect(this.bus(o)); if (this.rv) { const r = c.createGain(); r.gain.value = o.rv === undefined ? .8 : o.rv; g.connect(r).connect(this.rv); } for (const x of [s, s2, n, lf]) { x.start(t); x.stop(t + d + .05); }
  }
  call(t, pan) {
    const k = rnd(.9, 1.12); if (t === 'jelly') this.voice(92 * k, 68 * k, rnd(1.1, 1.7), { v: .26, pan, f: [430, 860, 2300], f2: [330, 1040, 2200], rasp: rnd(18, 30) });
    else if (t === 'hound') { this.voice(150 * k, 95 * k, .5, { v: .28, pan, f: [620, 1500, 2700], f2: [420, 1100, 2400], rasp: 44, breath: .9 }); this.noise({ at: .05, f: 1800, d: .3, q: .6, v: .08, pan }); }
    else if (t === 'crow') { this.voice(420 * k, 250 * k, 1.3, { v: .10, pan, f: [900, 1700, 3300], f2: [600, 1300, 3000], rasp: 7, breath: 1.3, a: .4 }); }
    else if (t === 'vendor') { this.voice(52, 38, 1.9, { v: .55, pan, f: [230, 560, 1500], f2: [300, 480, 1300], rasp: 16 }); }
  }
  smash(k = 1, type, pan) { // 骨头、湿布和一声闷哼
    this.tone(118, { to: 34, d: .30, v: .55 * k, pan }); this.noise({ type: 'lowpass', f: 1300, to: 160, d: .28, v: .55 * k, pan, rv: 1 }); for (let i = 0; i < 5; i++) this.noise({ at: i * .028 + rnd(.02), f: rnd(700, 2100), q: 3.5, d: .035, v: .34 * k, pan });
    if (type === 'jelly') this.voice(125, 58, .55, { v: .24, pan, f: [560, 1100, 2400], f2: [300, 700, 2000] }); else if (type === 'hound') this.voice(210, 90, .34, { v: .24, pan, f: [700, 1600, 2800], rasp: 50 }); else if (type === 'crow') this.voice(640, 180, .8, { v: .15, pan, f: [1100, 2100, 3600], f2: [500, 1200, 3000], rasp: 9, breath: 1.4 });
    else if (type === 'vendor') { this.voice(70, 30, 1.5, { v: .6, pan, f: [320, 640, 1500], rasp: 14 }); this.tone(60, { at: .55, to: 24, d: .8, v: .9 }); this.noise({ at: .55, type: 'lowpass', f: 600, to: 80, d: .6, v: .7, rv: 1 }); } else if (type === 'train') { this.roar(2.6, 0); this.thunder(.4, .9); this.thunder(1.1, .8, .5); }
  }
  roar(d, pan) { this.duck(d); this.voice(66, 34, d, { v: .75, pan, f: [420, 820, 1900], f2: [260, 560, 1500], rasp: 21, breath: .8, rv: 1.4 }); this.voice(99, 48, d * .9, { v: .35, pan, f: [700, 1300, 2600], f2: [380, 900, 2100], rasp: 33, at: .05 }); this.tone(41, { to: 26, d, a: .2, v: .8 }); }
  lunge(pan) { this.voice(190, 300, .42, { v: .34, pan, f: [800, 1500, 2900], f2: [1000, 1900, 3200], rasp: 38, breath: 1.1, a: .5 }); }
  whisper(pan) { for (let i = 0; i < 3; i++) this.noise({ at: i * .13 + rnd(.05), f: rnd(1900, 3600), q: 2.2, d: .16, a: .05, v: .10, pan, rv: 1 }); this.tone(1480, { to: 1560, d: .9, a: .3, v: .018, rv: 1, pan }); }
  stomp(pan, k = 1) { this.tone(62, { to: 27, d: .34, v: .75 * k, pan }); this.noise({ type: 'lowpass', f: 420, to: 70, d: .26, v: .6 * k, pan, rv: 1 }); }
  combo(n) { if (n % 5) return; const p = [0, 3, 5, 7, 10], k = Math.min(n - 1, 14), f = 523 * Math.pow(2, (p[k % 5] + 12 * Math.floor(k / 5)) / 12); this.tone(f, { d: .32, type: 'triangle', v: .26, rv: 1 }); this.tone(f * 2, { at: .03, d: .24, v: .11, rv: 1 }); } // 连击越高音越高
  toss(pan) { this.noise({ f: 500, to: 2200, d: .3, a: .08, v: .5, pan }); this.tone(700, { d: .1, type: 'triangle', v: .3, pan }); }
  warn(pan) { this.voice(105, 140, .6, { v: .30, pan, f: [520, 1200, 2600], f2: [700, 1500, 2900], rasp: 30, a: .3 }); }
  block() { this.tone(180, { to: 60, d: .4, v: .6 }); for (const f of [523, 659, 988]) this.tone(f, { d: .7, type: 'triangle', v: .12, rv: 1 }); this.noise({ f: 1200, d: .3, v: .45, rv: 1 }); }
  hurt() { this.tone(170, { to: 40, d: .55, type: 'sawtooth', v: .5, lp: 1000, dist: 1 }); this.noise({ type: 'lowpass', f: 900, to: 120, d: .5, v: .6 }); this.tone(1046, { to: 740, d: .3, type: 'square', v: .05, lp: 2000 }); }
  heart() { this.tone(62, { to: 40, d: .14, v: .55 }); this.tone(56, { at: .2, to: 36, d: .16, v: .42 }); }
  deny() { this.tone(196, { d: .1, type: 'square', v: .18, lp: 900 }); this.tone(147, { at: .1, d: .14, type: 'square', v: .18, lp: 900 }); }
  ready(k) { [0, 4, 7, 12].forEach((s, i) => this.tone((k ? 523 : 392) * Math.pow(2, s / 12), { at: i * .06, d: .6, type: 'triangle', v: .15, rv: 1 })); this.noise({ f: 6000, d: .4, a: .1, v: .05, rv: 1 }); }
  train() { this.noise({ type: 'lowpass', f: 180, to: 900, d: 1.5, a: .5, v: .7, rv: 1 }); this.tone(58, { to: 190, d: 1.4, a: .5, type: 'sawtooth', v: .12, lp: 500, lpTo: 1400 }); for (let i = 0; i < 7; i++) for (const k of [0, .075]) this.noise({ at: .12 + 1.15 * Math.pow(i / 7, .62) + k, f: 700, to: 180, d: .07, q: 1.4, v: .55, pan: .6 - i * .2 }); } // 末班车开走
  horn() { this.roar(1.9, 0); for (const f of [146.8, 155.6, 207.7]) this.tone(f, { d: 2.4, a: .3, type: 'sawtooth', v: .10, lp: 900, rv: 1, vib: .8, vd: .01 }); }
  chime() { [330, 262, 294, 196].forEach((f, i) => { this.tone(f, { at: i * .42, to: f * .985, d: 1.7, type: 'triangle', v: .13, rv: 1, vib: 1.1, vd: .008 }); this.tone(f * 2.01, { at: i * .42, d: 1, v: .02, rv: 1 }); }); this.noise({ f: 1600, d: 2, a: .2, q: .4, v: .03, rv: 1 }); } // 走音的车站提示音
  click() { this.tone(880, { to: 1320, d: .09, type: 'triangle', v: .34 }); this.noise({ type: 'highpass', f: 5000, d: .03, v: .3 }); }
  duck(s) { if (!this.c) return; const g = this.mus.gain, t = this.c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(.18, t, .05); g.setTargetAtTime(1, t + s, .35); } // 放大招时压低音乐
  // 没有旋律：低频嗡鸣、远处的铁轨声、偶尔一声说不清来源的响动。越危急，心跳越近
  tick(playing, frozen, dt) {
    if (!this.c) return; const c = this.c; this.rg.gain.setTargetAtTime(frozen ? .002 : .105, c.currentTime, .12); if (c.currentTime - this.next > .8) this.next = c.currentTime; const B = .5;
    while (this.next < c.currentTime + .15) { const s = this.step, at = Math.max(0, this.next - c.currentTime), h = this.heat; if (!frozen) { if (s % 12 === 0) { const f = [36.7, 34.6, 38.9, 32.7][(s / 12 | 0) % 4]; this.tone(f, { mus: 1, at, d: 8.5, a: 2.6, type: 'sawtooth', v: .20, lp: 120 + h * 60, vib: .13, vd: .012 }); this.tone(f * 2.996, { mus: 1, at, d: 8.5, a: 3.2, type: 'triangle', v: .045, vib: .21, vd: .010, rv: 1 }); this.tone(f * 5.66, { mus: 1, at, d: 7, a: 3.6, v: .014 + h * .012, vib: .4, vd: .02, rv: 1 }); }
      if (playing && s % (h > .6 ? 2 : h > .3 ? 3 : 4) === 0) { this.tone(54, { mus: 1, at, to: 36, d: .16, v: .34 }); this.tone(50, { mus: 1, at: at + .2, to: 33, d: .18, v: .24 }); }
      if (Math.random() < .035) { const p = rnd(-1, 1), k = Math.random(); if (k < .3) this.voice(rnd(75, 110), rnd(55, 80), rnd(1.4, 2.4), { at, v: .035, pan: p, rv: 1.6 }); else if (k < .55) this.tone(rnd(1700, 2600), { mus: 1, at, to: rnd(1500, 2400), d: 2.2, a: .9, v: .012, rv: 1, pan: p, vib: 5, vd: .01 }); else if (k < .8) { this.noise({ mus: 1, at, type: 'lowpass', f: 260, to: 90, d: 1.1, v: .22, pan: p, rv: 1 }); } else for (let i = 0; i < 4; i++) this.noise({ mus: 1, at: at + i * .17, f: 900, q: 6, d: .05, v: .10, pan: p, rv: 1 }); } } this.next += B; this.step++; }
  }
  toggle() { this.on = !this.on; if (this.out) this.out.gain.setTargetAtTime(this.on ? .95 : 0, this.c.currentTime, .05); return this.on; }
}
