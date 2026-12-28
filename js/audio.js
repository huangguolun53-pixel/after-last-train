/* 音色在 sounds.js 里（build/foley.py 离线合成的原创音色）；这里负责触发、变化、空间和混音。音色还没载入时，用振荡器顶上 */
class Sound {
  constructor() { this.on = true; this.vol = 1; this.B = {}; this.last = {}; if (self.SND) this.load(); else self.onSND = () => this.load(); if (self.MUS) this.loadMus(); else self.onMUS = () => this.loadMus(); }
  // 提前解码，不用等点击
  async load() { const O = self.OfflineAudioContext || self.webkitOfflineAudioContext; if (!O) return; const d = new O(1, 1, 44100), S = self.SND; self.SND = null; await Promise.all(Object.keys(S).map(async k => { try { const b = atob(S[k]), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); this.B[k] = await new Promise((y, n) => { const p = d.decodeAudioData(a.buffer, y, n); p && p.catch && p.catch(n); }); } catch (e) { } })); this.loaded = Object.keys(this.B).length; this.ambient(); }
  /* 配乐：五条同步的循环，按局势推拉。bed 底色、theme 走音的钢琴和女声、chase 追逐、boss 站长、onna 女鬼的哼唱（她越近越响） */
  async loadMus() { const O = self.OfflineAudioContext || self.webkitOfflineAudioContext; if (!O) return; const d = new O(1, 1, 32000), S = self.MUS, M = {}; self.MUS = null; for (const k in S) try { const b = atob(S[k]), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); M[k] = await new Promise((y, n) => { const p = d.decodeAudioData(a.buffer, y, n); p && p.catch && p.catch(n); }); } catch (e) { return; } this.M = M; this.startMus(); }
  startMus() { const c = this.c; if (!c || !this.M || this.ml) return; const t = c.currentTime + .08; this.ml = {}; for (const [k, L] of [['bed', 48], ['theme', 48], ['chase', 24], ['boss', 24], ['onna', 48]]) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = this.M[k]; s.loop = true; s.loopStart = .1; s.loopEnd = .1 + L; g.gain.value = 0; s.connect(g).connect(this.mus); s.start(t, .1); this.ml[k] = g.gain; } }
  score(frozen) {
    const m = this.ml; if (!m) return; const t = this.c.currentTime, k = this.ten || 0, s = this.scene, on = (a, b) => smooth(a, b, k), w = this.onna || 0, V = frozen ? [0, 0, 0, 0] : { title: [.20, .23, 0, 0], pause: [.10, .10, 0, 0], go: [.17, .19 * (1 - .8 * on(.45, .8)), .30 * on(.45, .85), 0], fight: [.17, .075 * (1 - on(.15, .5)), .62 * on(.22, .75), 0], dark: [0, 0, 0, 0], rush: [.10, 0, .82, .22], boss: [.12, 0, .20 * on(.5, .9), .78], lose: [.20, .15, 0, 0], win: [.05, .23, 0, 0] }[s] || [.17, .08, 0, 0];
    ['bed', 'theme', 'chase', 'boss'].forEach((n, i) => m[n].setTargetAtTime(V[i] * (i === 1 ? 1 - .75 * w : i === 2 ? 1 - .3 * w : 1), t, frozen || s === 'dark' ? .12 : i > 1 ? .8 : 1.6)); if (m.onna) m.onna.setTargetAtTime(frozen ? 0 : ({ title: .12, go: .15, lose: .30, dark: .10, fight: .05, rush: .03 }[s] || 0) + .46 * w, t, w > .1 ? .9 : 2.2);
  }
  // 放一个音色：同名的有几种变体，不连着重复，每次音高略有不同。没有就返回 false
  play(n, o = {}) {
    const c = this.c; if (!c) return true; let k = n; if (!this.B[k]) { let m = 0; while (this.B[n + m]) m++; if (!m) return false; let i = Math.floor(Math.random() * m); if (m > 1 && i === this.last[n]) i = (i + 1) % m; this.last[n] = i; k = n + i; }
    const t = c.currentTime + (o.at || 0), s = c.createBufferSource(), g = c.createGain(), Q = this.rec || (this.rec = {}), near = Math.abs(t - (Q[n] || -9)) < .05 ? .6 : 1; Q[n] = t; s.buffer = this.B[k]; const r = (o.r || 1) * (1 + (o.j === undefined ? .05 : o.j) * rnd(-1, 1)); s.playbackRate.setValueAtTime(r, t); if (o.rTo) s.playbackRate.linearRampToValueAtTime(o.rTo, t + (o.rd || 1)); g.gain.value = (o.v === undefined ? 1 : o.v) * near; let q = s; if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; q.connect(f); q = f; } q.connect(g); let e = g; if (o.pan && c.createStereoPanner) { e = c.createStereoPanner(); e.pan.value = clamp(o.pan, -1, 1) * .85; g.connect(e); }
    e.connect(o.mus ? this.mus : this.sfx || this.out); if (o.rv) { const w = c.createGain(); w.gain.value = o.rv; e.connect(w).connect(this.rv); } s.start(t, o.off || 0); if (o.d) { g.gain.setValueAtTime(g.gain.value, t + o.d); g.gain.linearRampToValueAtTime(0, t + o.d + (o.f || .15)); s.stop(t + o.d + (o.f || .15) + .02); } return s;
  }
  // 无缝循环：素材首尾各留了 0.1 秒，避开 mp3 的补零
  lp(n, L, dst) { const c = this.c; if (!this.B[n]) return null; const s = c.createBufferSource(), g = c.createGain(); s.buffer = this.B[n]; s.loop = true; s.loopStart = .1; s.loopEnd = .1 + L; g.gain.value = 0; s.connect(g).connect(dst || this.sfx); s.start(0, .1 + rnd(L * .8)); return { s, g: g.gain, r: s.playbackRate }; }
  ambient() { if (!this.c || this.rain || !this.B.rain) return; this.rain = this.lp('rain', 7, this.out); this.rg.disconnect(); }
  init(ctx) {
    if (this.c) { this.c.resume && this.c.resume(); return; }
    const C = self.AudioContext || self.webkitAudioContext; if (!ctx && !C) return; const c = this.c = ctx || new C();
    if (!ctx) for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => c.state === 'suspended' && c.resume()); // 浏览器中途挂起声音时，点一下就恢复
    this.mix = c.createGain(); this.mix.gain.value = this.on ? .95 * this.vol : 0; this.out = c.createGain(); this.um = c.createGain(); for (const k of ['out', 'um']) { this[k].gain.value = this.lv && this.lv[k] !== undefined ? this.lv[k] : 1; this[k].connect(this.mix); } // 母带：低频托底、高频一点空气感 → 轻压缩粘合 → 限幅，既响又不糊
    const ls = c.createBiquadFilter(), md = c.createBiquadFilter(), hs = c.createBiquadFilter(), cp = c.createDynamicsCompressor(), mk = c.createGain(), li = c.createDynamicsCompressor(), tr = c.createGain(); ls.type = 'lowshelf'; ls.frequency.value = 95; ls.gain.value = .8; md.type = 'peaking'; md.frequency.value = 340; md.Q.value = .8; md.gain.value = -2; hs.type = 'highshelf'; hs.frequency.value = 7200; hs.gain.value = 2.2; cp.threshold.value = -15; cp.knee.value = 12; cp.ratio.value = 2.2; cp.attack.value = .012; cp.release.value = .24; mk.gain.value = 1.12; li.threshold.value = -2.5; li.knee.value = 0; li.ratio.value = 20; li.attack.value = .001; li.release.value = .09; tr.gain.value = .93;
    const mf = this.mf = c.createBiquadFilter(); mf.type = 'lowpass'; mf.frequency.value = 20000; mf.Q.value = .3; this.mix.connect(mf).connect(ls).connect(md).connect(hs).connect(cp).connect(mk).connect(li).connect(tr).connect(c.destination); this.sfx = c.createGain(); this.sfx.gain.value = .62; this.sfx.connect(this.out);
    // 失真总线：激光与爆炸的“烧灼感”
    const ws = c.createWaveShaper(), cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; cv[i] = Math.tanh(x * 5) * .8; } ws.curve = cv; ws.oversample = '2x'; const dl = c.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 7200; this.dist = c.createGain(); this.dist.connect(ws).connect(dl).connect(this.out);
    this.mus = c.createGain(); this.mus.gain.value = 1; this.mus.connect(this.um); this.pans = {};
    const n = c.sampleRate * 2; this.nb = c.createBuffer(1, n, c.sampleRate); const d = this.nb.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const IL = Math.floor(c.sampleRate * 2.4), ir = c.createBuffer(2, IL, c.sampleRate); for (let k = 0; k < 2; k++) { const a = ir.getChannelData(k); let l = 0, h = 0; for (let i = 0; i < IL; i++) { const t = i / c.sampleRate, w = Math.random() * 2 - 1; l += (w - l) * .06; h += (w - h) * .45; a[i] = Math.min(1, t / .012) * (l * 3.2 * Math.exp(-t * 2.9) + (h - l) * .9 * Math.exp(-t * 5.2) + (w - h) * .55 * Math.exp(-t * 10)); } for (let i = 0; i < 12; i++) a[Math.floor(rnd(.008, .08) * c.sampleRate)] += rnd(-1, 1) * 2.4; }
    this.rv = c.createConvolver(); this.rv.buffer = ir; const rg = c.createGain(); rg.gain.value = .30; this.rv.connect(rg).connect(this.out);
    // 雨声
    const s = c.createBufferSource(); s.buffer = this.nb; s.loop = true; const f = this.rf = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = .35; this.rg = c.createGain(); this.rg.gain.value = .085; s.connect(f).connect(this.rg).connect(this.out); s.start();
    this.next = c.currentTime + .2; this.step = 0; this.heat = 0; this.ambient(); this.startMus();
  }
  bus(o) { // 目的地：失真、音乐，或按怪物位置左右分布
    if (o.dist) return this.dist; if (o.mus) return this.mus; const p = o.pan; if (!p || !this.c.createStereoPanner) return this.out;
    const k = Math.round(clamp(p, -1, 1) * 5); if (!k) return this.out; if (!this.pans[k]) { const n = this.c.createStereoPanner(); n.pan.value = k / 6; n.connect(this.out); this.pans[k] = n; } return this.pans[k];
  }
  tone(f, o = {}) { const c = this.c; if (!c) return; const t = c.currentTime + (o.at || 0), g = c.createGain(), s = c.createOscillator(); s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + (o.d || .2)); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v || .2, t + (o.a || .004)); g.gain.exponentialRampToValueAtTime(.0004, t + (o.d || .2)); let n = s; if (o.lp) { const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(o.lp, t); if (o.lpTo) l.frequency.exponentialRampToValueAtTime(o.lpTo, t + (o.d || .2)); n.connect(l); n = l; } n.connect(g); g.connect(this.bus(o)); if (o.rv) g.connect(this.rv); if (o.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.vib; lg.gain.value = f * (o.vd || .05); l.connect(lg).connect(s.frequency); l.start(t); l.stop(t + (o.d || .2)); } s.start(t); s.stop(t + (o.d || .2) + .05); }
  noise(o = {}) { const c = this.c; if (!c) return; const t = c.currentTime + (o.at || 0), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; s.loop = true; f.type = o.type || 'bandpass'; f.Q.value = o.q || 1; f.frequency.setValueAtTime(o.f || 2000, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + o.d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v || .2, t + (o.a || .003)); g.gain.exponentialRampToValueAtTime(.0004, t + o.d); s.connect(f).connect(g).connect(this.bus(o)); if (o.rv) g.connect(this.rv); s.start(t, rnd(1.5)); s.stop(t + o.d + .05); }
  /* ---- 招式 ---- */
  /* 霜壁：rise 冰从地里顶出来；tick 冰面吱嘎；zap 人被冻住；hit 有东西撞在冰上；crack 冰雕裂开；break 整面墙炸碎 */
  frost(k, pan = 0, v = 1) {
    if (k === 'rise') { this.duck(1.1); this.play('icrise', { v: 1.25, j: .03 }); } else if (k === 'tick') this.play('ictick', { v: .42 * v, pan, j: .18, rv: .1 }); else if (k === 'zap') this.play('iczap', { v: .72 * v, pan, j: .12, rv: .12 }); else if (k === 'hit') { this.play('ichit', { v: 1.0 * v, pan, j: .08 }); this.play('ictick', { v: .5, at: .06, pan }); } else if (k === 'crack') this.play('iccrack', { v: .85 * v, pan, j: .12, rv: .12 }); else { if (v > .7) this.duck(1.2); this.play('icbreak', { v: 1.15 * v, j: .06 }); }
  }
  /* 刀：draw 抽出来；swing 破风；hit 入肉；clang 砍在硬东西上；fall 人倒在湿地上 */
  blade(k, i = 0, v = 1) {
    if (k === 'draw') this.play('kdraw', { v: .8, j: .02 }); else if (k === 'swing') this.play('kswing', { v: .62 + .12 * (i === 2), pan: [-.15, .15, 0][i] || 0, j: .08, r: i === 2 ? .86 : 1 }); else if (k === 'hit') { this.play('khit', { v: .95 * v, pan: i, j: .10 }); this.play('flesh', { v: .30 * v, at: .02, pan: i, j: .1 }); } else if (k === 'clang') this.play('kclang', { v: .7 * v, pan: i, j: .10, rv: .15 }); else if (k === 'fall') this.play('kfall', { v: .7 * v, pan: i, j: .12, rv: .1 });
  }
  /* 归墟：合唱从开口一直唱到坍缩前一瞬，戛然而止 */
  hole(D = 6.8) { const s = this.play('gzchoir', { v: 1.25, j: 0, d: D - .02, f: .03 }); if (s) { this.keep(s); return; } this.tone(38, { to: 29, d: 7, a: 1.6, v: .75 }); this.tone(57, { to: 41, d: 7, a: 2, type: 'sawtooth', v: .16, lp: 220, vib: .7, vd: .04 }); this.noise({ f: 180, to: 900, d: 6.5, a: 2.5, q: 2, v: .3, rv: 1 }); }
  dial(i) { this.play('gzdial' + i, { v: .62, j: 0, pan: [-.6, .5, -.3, .35][i], rv: .3 }); } // 星图环一圈圈咬合
  ignite() { if (this.play('gzignite', { v: 1.35, j: 0 })) return; this.tone(70, { to: 26, d: 1.6, v: .9 }); }
  devour() { const s = this.play('gzdevour', { v: .92, j: 0 }); if (s) return void this.keep(s); this.noise({ f: 260, to: 5200, d: 1.4, a: 1.2, q: 1.2, v: .6, rv: 1 }); this.tone(70, { to: 420, d: 1.4, a: 1.1, type: 'sawtooth', v: .3, lp: 500, lpTo: 4000, dist: 1 }); }
  swallow(pan) { this.play('gzzip', { v: .55, pan, j: .14 }); }
  collapse() { this.hush(.03); this.play('gzclose', { v: .8, j: 0 }); }
  keep(s) { (this.kp || (this.kp = [])).push(s); }
  hush(f = .08) { for (const s of this.kp || []) try { s.stop(this.c.currentTime + f); } catch (e) { } this.kp = []; }
  hit(pan) { if (this.play('hit', { v: .40, pan, j: .12 })) return; this.tone(240, { to: 62, d: .13, v: .75, pan }); this.noise({ f: 1500, to: 500, d: .1, q: .7, v: .8, pan }); this.tone(rnd(2100, 2900), { d: .1, type: 'triangle', v: .13, pan, rv: 1 }); }
  charge() { // 雨被卷成一颗球：越来越尖的旋风，爆炸前一瞬全部抽空
    this.duck(1.7); if (this.play('suck', { v: .9, j: 0 })) return; this.tone(38, { to: 150, d: 1.44, type: 'sawtooth', v: .30, a: 1.0, lp: 260, lpTo: 4200, dist: 1 }); this.tone(57, { to: 231, d: 1.44, type: 'sawtooth', v: .15, a: 1.1, lp: 260, lpTo: 5200, rv: 1 }); this.noise({ f: 200, to: 6800, d: 1.44, a: 1.25, q: 1.1, v: .55, rv: 1 }); this.noise({ type: 'highpass', f: 2600, to: 9000, d: 1.42, a: 1.2, v: .16 }); this.tone(620, { to: 2480, d: 1.42, a: 1.2, v: .07, vib: 9, vd: .03, rv: 1 });
    for (let i = 0; i < 26; i++) { const k = i / 26; this.noise({ at: .1 + 1.28 * Math.pow(k, .6) + rnd(.03), f: rnd(2500, 8500), q: 8, d: .035, v: .06 + .12 * k, pan: rnd(-1, 1) }); } this.tone(30, { d: 1.45, a: .9, v: .7 });
  }
  boom(pan) { if (this.play('boom', { v: .72, pan, j: .12 })) return; this.tone(96, { to: 24, d: .8, v: .8, pan }); this.noise({ f: 2400, to: 130, d: .6, q: .5, v: .6, pan, rv: 1 }); this.tone(900, { to: 40, d: .4, type: 'sawtooth', v: .25, lp: 4000, lpTo: 200, dist: 1 }); }
  nova() { // 炸开：重低音 → 撕裂 → 冲击波 0.3 秒后从身边刮过去 → 余雨
    this.duck(3); if (this.play('nova', { v: 1.75, j: 0 })) { this.play('wave', { v: .9, at: .16 }); for (let i = 0; i < 4; i++) this.play('glass', { v: .34, at: .3 + i * .13, pan: i % 2 ? .8 : -.8, j: .15 }); this.play('thunder', { v: .5, at: .5, r: .8 }); return; } this.tone(128, { to: 19, d: 2.3, v: 1 }); this.tone(64, { to: 24, d: 1.7, type: 'triangle', v: .9 }); this.tone(2600, { to: 42, d: 1.0, type: 'sawtooth', v: .65, lp: 9500, lpTo: 200, dist: 1 }); this.tone(1910, { to: 33, d: 1.3, type: 'sawtooth', v: .5, lp: 7000, lpTo: 160, dist: 1 }); this.noise({ type: 'highpass', f: 1800, d: .16, v: .9 }); this.noise({ f: 4200, to: 120, d: 1.7, q: .45, v: 1, rv: 1 }); this.thunder(.05, 1, -.6); this.thunder(.16, .9, .6);
    this.noise({ at: .24, f: 900, to: 5200, d: .16, a: .1, q: .7, v: .7 }); this.noise({ at: .32, f: 5200, to: 200, d: 1.0, q: .6, v: .8, rv: 1 }); this.tone(70, { at: .30, to: 26, d: .9, v: .9 });
    for (let i = 0; i < 34; i++) this.tone([1318, 1568, 1976, 2349, 2637, 3136][i % 6] * rnd(.995, 1.005), { at: .7 + rnd(1.4), d: rnd(.25, .6), type: 'triangle', v: .022, pan: rnd(-1, 1), rv: 1 });
  }
  thunder(at = 0, v = 1, pan = 0) { if (this.play('thunder', { at, v: .6 * v, pan })) return; this.noise({ at, type: 'highpass', f: 2400, d: .09, v: .5 * v, pan }); this.noise({ at: at + .015, f: 900, to: 140, d: .5, q: .5, v: .55 * v, pan, rv: 1 }); this.noise({ at: at + .08, type: 'lowpass', f: 420, to: 60, d: 1.5, a: .05, v: .6 * v, rv: 1 }); }
  temple() { // 低沉的木头声、火苗、一声钟，然后全部熄灭
    this.duck(5); if (this.play('rise', { v: .75, j: 0 })) { for (let i = 0; i < 6; i++) this.play('lit', { v: .42, at: .36 + i * .12, pan: i % 2 ? .7 : -.7, j: .15 }); this.play('bell', { v: 1.0, at: 1.62, j: 0 }); for (let i = 0; i < 9; i++) this.play('out', { v: .34, at: 1.76 + i * .026, pan: i % 2 ? .75 : -.75, j: .2 }); return; }
    this.tone(49, { to: 37, d: 2.2, a: .5, v: .7 }); [[1, .62, 3.4], [2.01, .30, 2.6], [3.02, .16, 1.6]].forEach(([k, v, d]) => this.tone(98 * k, { at: 1.62, d, v, rv: 1 }));
  }
  // 一刀：k 是轻重。风声 + 刃鸣，砍中再叠一层入肉
  cut(pan, k = 1, flesh) { if (this.play('slash', { v: .70 * k, pan, j: .16, r: k > 1.2 ? .72 : 1, rv: .12 })) { if (flesh) this.play('flesh', { v: .5 * k, at: .035, pan, j: .12 }); return; } k = rnd(.92, 1.1); this.noise({ type: 'highpass', f: 5600 * k, d: .10, v: .34, pan }); this.noise({ f: 2600 * k, to: 7800, d: .16, q: 3, v: .22, pan, rv: 1 }); this.tone(3400 * k, { to: 5200 * k, d: .22, type: 'triangle', v: .07, rv: 1, pan }); }
  sheath() { this.play('sheath', { v: .95, j: 0 }); }
  cutAll() { this.duck(2.5); if (this.play('finale', { v: 1.6, j: 0 })) { this.play('collapse', { v: .85, at: .22, j: 0 }); for (let i = 0; i < 5; i++) this.play('flesh', { v: .5, at: .06 + i * .045, pan: rnd(-.7, .7), j: .15 }); return; } this.noise({ f: 1500, to: 9000, d: .22, q: 1.2, v: .6, rv: 1 }); this.noise({ type: 'highpass', f: 6000, d: .5, v: .16, rv: 1 }); this.tone(2100, { to: 6400, d: .5, type: 'triangle', v: .12, rv: 1 }); this.tone(74, { at: .07, to: 27, d: 1.3, v: .95 }); this.noise({ at: .30, type: 'lowpass', f: 700, to: 110, d: .5, v: .5, rv: 1 }); }
  domain() { this.duck(9); if (this.play('gzin', { v: .85, j: 0 })) return; this.tone(660, { to: 41, d: 1, v: .4, rv: 1 }); this.noise({ f: 5200, to: 160, d: .85, a: .02, v: .3, rv: 1 }); }
  drop() { // 水滴落地 → 世界静音 → 星空长音
    if (this.play('gzdrop', { v: 1.25, j: 0 })) return; this.tone(1650, { to: 480, d: .13, v: .42, rv: 1 }); this.tone(900, { at: .07, to: 1500, d: .09, v: .18, rv: 1 }); this.tone(52, { to: 23, d: 3, v: 1, rv: 1 }); this.noise({ type: 'lowpass', f: 2600, to: 70, d: 2.2, v: .5, rv: 1 });
    [110, 164.8, 220, 329.6, 493.9].forEach((f, i) => { this.tone(f, { at: .25 + i * .16, d: 7, a: 1.3, type: i < 2 ? 'triangle' : 'sine', v: .085 - i * .008, vib: .3 + i * .1, vd: .003, rv: 1 }); this.tone(f * 1.004, { at: .3 + i * .16, d: 7, a: 1.6, v: .05, rv: 1, pan: i % 2 ? .8 : -.8 }); });
    for (let i = 0; i < 15; i++) this.tone([988, 1319, 1480, 1976, 2637][i * 3 % 5], { at: .7 + i * .43 + rnd(.12), d: 1.1, v: .045, rv: 1, pan: rnd(-1, 1) });
    for (let i = 0; i < 14; i++) this.noise({ at: 1.3 + i * .42 + (i % 2 ? -.27 : 0), type: 'lowpass', f: 300, d: .09, v: .10, pan: lerp(-1, 1, i / 14) }); // 星空列车的轮声
  }
  undomain() { this.duck(2); if (this.play('gzend', { v: 2.3, j: 0 })) { this.play('wave', { v: .8, at: .10 }); for (let i = 0; i < 3; i++) this.play('glass', { v: .32, at: .12 + i * .11, pan: (i - 1) * .8, j: .15 }); return; } this.noise({ f: 700, to: 9000, d: .3, a: .24, v: .4 }); for (let i = 0; i < 30; i++) this.noise({ at: .05 + i * .012, f: rnd(3500, 9500), q: 8, d: .05, v: .2, pan: rnd(-1, 1) }); this.tone(95, { at: .28, to: 34, d: .7, v: .8 }); this.noise({ at: .28, f: 2200, to: 200, d: .6, v: .5, rv: 1 }); for (let i = 0; i < 12; i++) this.tone(rnd(1500, 5200), { at: .3 + i * .025, d: .3, v: .045, rv: 1 }); }
  /* ---- 僵尸：锯齿波经过三个共振峰，像从漏气的喉咙里挤出来的声音 ---- */
  voice(f0, f1, d, o = {}) {
    const c = this.c; if (!c) return; const t = c.currentTime + (o.at || 0), g = c.createGain(), v = o.v || .3; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * (o.a || .18)); g.gain.setValueAtTime(v, t + d * .55); g.gain.exponentialRampToValueAtTime(.0005, t + d); const s = c.createOscillator(), s2 = c.createOscillator(), n = c.createBufferSource(), ng = c.createGain(); s.type = s2.type = 'sawtooth'; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(f1, t + d); s2.frequency.setValueAtTime(f0 * 1.013, t); s2.frequency.exponentialRampToValueAtTime(f1 * .985, t + d); n.buffer = this.nb; n.loop = true; ng.gain.value = o.breath === undefined ? .5 : o.breath;
    const lf = c.createOscillator(), lg = c.createGain(); lf.frequency.value = o.rasp || 27; lg.gain.value = v * .7; lf.connect(lg).connect(g.gain); const F = o.f || [480, 980, 2300], F2 = o.f2 || F; F.forEach((f, i) => { const b = c.createBiquadFilter(), bg = c.createGain(); b.type = 'bandpass'; b.Q.value = 5 + i * 2; b.frequency.setValueAtTime(f, t); b.frequency.linearRampToValueAtTime(F2[i], t + d); bg.gain.value = [1.5, 1, .5][i]; s.connect(b); s2.connect(b); n.connect(ng).connect(b); b.connect(bg).connect(g); });
    g.connect(this.bus(o)); if (this.rv) { const r = c.createGain(); r.gain.value = o.rv === undefined ? .8 : o.rv; g.connect(r).connect(this.rv); } for (const x of [s, s2, n, lf]) { x.start(t); x.stop(t + d + .05); }
  }
  call(t, pan) {
    if (t !== 'vendor' && t !== 'train' && this.c && this.c.currentTime - (this.fs || -9) > 4.2 && Math.random() < .62) { this.fs = this.c.currentTime; this.play('far', { v: .34, pan, j: .10 }); return; }
    const D = { jelly: ['groan', .24, .10], hound: ['snarl', .24, .12], crow: ['wail', .13, .10], vendor: ['giant', .50, .08] }[t]; if (D && this.play(D[0], { v: D[1], pan, j: D[2], rv: .55, lp: 5200 })) return;
    const k = rnd(.9, 1.12); if (t === 'jelly') this.voice(92 * k, 68 * k, rnd(1.1, 1.7), { v: .26, pan }); else this.voice(130 * k, 80 * k, .8, { v: .25, pan });
  }
  smash(k = 1, type, pan) { // 骨头、湿布和一声闷哼
    if (this.play('bone', { v: .62 * k, pan, j: .12 })) { this.play('flesh', { v: .42 * k, pan, j: .12 }); if (type === 'vendor') this.play('stomp', { v: 1, at: .55, pan, r: .8 }); if (type === 'train') { this.play('roar0', { v: 1, r: .85 }); this.play('collapse', { v: .8, at: .5 }); this.thunder(.4, .9); this.thunder(1.2, .8, .5); } return; }
    this.tone(118, { to: 34, d: .30, v: .55 * k, pan }); this.noise({ type: 'lowpass', f: 1300, to: 160, d: .28, v: .55 * k, pan, rv: 1 });
  }
  roar(d, pan) { if (this.B.roar0) { this.duck(d); this.play(d > 1.5 ? 'roar0' : 'roar1', { v: 1, pan, j: .06 }); return; } this.duck(d); this.voice(66, 34, d, { v: .75, pan, f: [420, 820, 1900], f2: [260, 560, 1500], rasp: 21, breath: .8, rv: 1.4 }); this.voice(99, 48, d * .9, { v: .35, pan, f: [700, 1300, 2600], f2: [380, 900, 2100], rasp: 33, at: .05 }); this.tone(41, { to: 26, d, a: .2, v: .8 }); }
  lunge(pan) { this.shriek(pan, .95); if (this.play('snarl', { v: .72, pan, r: 1.1, rv: .15 })) return void this.play('toss', { v: .4, pan, r: 1.3 }); this.voice(190, 300, .42, { v: .34, pan, f: [800, 1500, 2900], f2: [1000, 1900, 3200], rasp: 38, breath: 1.1, a: .5 }); }
  /* 尖叫：近的刺耳，远的带长混响 */
  shriek(pan, v = 1) { this.play('scream', { v: .62 * v, pan, j: .07, rv: .25 }); }
  scare(pan) { this.duck(2.2); if (this.play('jump', { v: 1.75, pan: pan * .5, j: .03 })) return; this.voice(520, 240, 1.2, { v: .8, pan, f: [950, 1700, 3100], rasp: 60, breath: 1.2, a: .06 }); }
  crackle(pan, k = .7) { this.play('crack', { v: .75 * k, pan, j: .08 }); }
  skitter(pan, k) { this.play('skit', { v: .30 * k, pan, j: .14 }); }
  slap(pan) { this.play('slap', { v: 1.1, pan, j: .05 }); }
  gone(pan) { this.play('sting', { v: .55, pan: pan * .6, j: .04 }); this.play('whisper', { v: .7, pan }); }
  power(on) { this.play(on ? 'pwon' : 'pwoff', { v: on ? 1.05 : .75, j: 0, ...(on ? {} : { d: 1.0, f: .35 }) }); }
  bolt(i) { this.play('bolt', { v: .8 + .2 * i, j: .08, pan: [-.5, .5, 0][i] }); }
  bones(pan, k) { this.play('bone', { v: .34 * k, pan, j: .14, r: 1.18 }); this.play('crack', { v: .26 * k, pan, at: .05, j: .1, r: 1.25 }); } // 一副骨头倒在地上
  hollow(on) { if (!this.c) return; const t = this.c.currentTime, set = (g, v, k) => { if (!g) return; g.cancelScheduledValues(t); g.setTargetAtTime(v, t, k); }; if (on) { this.play('breaker', { v: .9, r: .8, d: .22, f: .12 }); set(this.mus.gain, 0, .03); this.hol = 1; } else if (this.hol) { this.hol = 0; set(this.mus.gain, 1, 1.2); } }
  /* 燎原 */
  pyre(k) {
    if (k === 'in') { this.duck(7); this.play('suck', { v: .34, r: 1.75, j: 0 }); } else if (k === 'clap') { if (!this.play('pyclap', { v: 1.25, j: 0 })) { this.noise({ f: 900, to: 200, d: 1.2, v: .8, rv: 1 }); return; } this.play('pywave', { v: 1.15, at: .05, j: 0 }); const s = this.play('pysea', { v: .95, at: .22, j: 0 }); if (s && s.stop) this.keep(s); }
    else if (k === 'pull') this.play('suck', { v: .45, r: 2.6, j: 0 }); else if (k === 'pillar') { this.duck(2.6); this.play('pypillar', { v: 1.7, j: 0 }); this.play('nova', { v: .55, at: .02, r: .82 }); } else this.play('pyember', { v: .9, j: 0 });
  }
  /* 雷：dark 火被抽干、电流声爬上来；far 云里闷响；bolt 落雷；pull 最后一下之前的吸气；final 最大的一道 */
  storm(k, pan = 0, v = 1) {
    if (k === 'dark') { this.duck(8.5); this.hush(.35); this.play('stdark', { v: 1.0, j: 0 }); } else if (k === 'far') this.play('stroll', { v: 1.05, pan, at: .10, r: 1.05 }); else if (k === 'pull') this.play('suck', { v: .5, r: 3.4, j: 0 }); else if (k === 'final') { this.duck(6); this.play('stfinal', { v: 2.3, j: 0 }); this.play('nova', { v: .40, at: .01, r: .72 }); this.play('stroll', { v: 1.0, at: 1.1, j: .04 }); } else if (!this.play('stbolt', { v: 1.75 * v, pan: pan * .75, j: .10 })) this.play('bolt', { v, pan });
  }
  // 平时天边的雷：先看见闪，过一两秒才听见；离得越远越晚、越闷。在屋里隔着墙听
  sky(d, pan, inn) { const v = lerp(.95, .45, clamp((d - .8) / 1.8)); this.play('stroll', { v: v * (inn ? .75 : 1), at: d, pan, lp: inn ? 420 : lerp(1500, 700, clamp((d - .8) / 1.8)), j: .10 }); }
  // 挨咬之后耳朵嗡的一下，外面的声音发闷；快没血的时候也会闷一点
  muffle(k, ring = 0) {
    if (!this.mf) return; if (Math.abs(k - (this.mk0 || 0)) < .01 && k > 0 || k === this.mk0) return; this.mk0 = k; const t = this.c.currentTime; this.mf.frequency.setTargetAtTime(20000 * Math.pow(.030, k), t, .06); if (!this.tn) { const o = this.c.createOscillator(), g = this.tn = this.c.createGain(); o.frequency.value = 3650; g.gain.value = 0; o.connect(g).connect(this.out); o.start(); } this.tn.gain.setTargetAtTime(.020 * ring * ring, t, .08);
  }
  face(pan) { this.duck(2.4); this.play('jump', { v: 1.7, pan: pan * .4, j: .04 }); this.play('scream', { v: 1.15, at: .02, j: .06, r: 1.08 }); this.play('scream', { v: .7, at: .16, pan: -pan, j: .1, r: .86 }); }
  nscream(pan, v = 1) { this.duck(2); this.play('nscream', { v: 1.25 * v, pan: pan * .7, j: .04 }); }
  nface(pan) { this.duck(2.6); this.play('jump', { v: 1.55, pan: pan * .4, j: .04 }); this.play('nscream', { v: 1.6, at: .01, j: .05, r: 1.04 }); this.play('nscream', { v: .8, at: .07, j: .05, r: .82, pan: -pan * .5 }); this.play('stab', { v: .7, j: .02 }); }
  flick() { this.play('flick', { v: .60, j: .04 }); }
  breaker(i, pan) { this.play('breaker' + (i % 3), { v: .72 + .13 * i, r: 1.12 - .07 * i, j: .02, pan }); } // 越灭越近，越来越重
  stampede() { this.play('stampede', { v: 1.15, j: .02 }); }
  rush() { this.duck(1.2); this.play('stab', { v: 1.6, j: 0 }); this.play('horde', { v: .8, at: .12, j: 0 }); this.play('stampede', { v: 1.0, off: 2.4, at: .3, j: .03 }); }
  odd(pan) { const L = ['knock', 'nhum', 'scrape', 'nsob', 'ncount', 'giggle', 'music', 'nsob'], n = L[this.od = ((this.od || 0) + 1 + Math.floor(Math.random() * 3)) % 8]; this.play(n, { v: { knock: .42, music: .30, scrape: .34, sob: .36, giggle: .30 }[n], pan, j: .04, rv: .4 }); }
  // 压迫感：怪物越近越多，弦乐越紧；受惊之后的喘气声
  tense(k) { this.ten = k; if (!this.c || !this.B.tense) return; const l = this.tl || (this.tl = this.lp('tense', 6, this.mus)); if (l) { l.g.setTargetAtTime((this.ml ? .15 : .34) * k * k, this.c.currentTime, .5); l.r.setTargetAtTime(.92 + .16 * k, this.c.currentTime, .8); } }
  breathe(k) { if (!this.c || !this.B.pant) return; const l = this.pl || (this.pl = this.lp('pant', 3.2)); if (l) { l.g.setTargetAtTime(.40 * k, this.c.currentTime, .35); l.r.setTargetAtTime(.88 + .22 * k, this.c.currentTime, .5); } }
  creep(pan) { this.play('creep', { v: 1.1, pan, j: .04 }); }
  bite(pan) { this.play('flesh', { v: 1, pan, r: .8 }); this.play('bone', { v: .9, pan, at: .05 }); this.play('snarl', { v: .7, pan, at: .1, r: .8 }); }
  horde() { this.duck(3); this.play('horde', { v: .95, j: 0 }); }
  whisper(pan) { if (this.play('whisper', { v: .55, pan })) return; for (let i = 0; i < 3; i++) this.noise({ at: i * .13 + rnd(.05), f: rnd(1900, 3600), q: 2.2, d: .16, a: .05, v: .10, pan, rv: 1 }); this.tone(1480, { to: 1560, d: .9, a: .3, v: .018, rv: 1, pan }); }
  stomp(pan, k = 1) { if (this.play('stomp', { v: .60 * k, pan, j: .1 })) return; this.tone(62, { to: 27, d: .34, v: .75 * k, pan }); this.noise({ type: 'lowpass', f: 420, to: 70, d: .26, v: .6 * k, pan, rv: 1 }); }
  combo(n) { if (n % 5) return; const p = [0, 3, 5, 7, 10], k = Math.min(n - 1, 14), f = 523 * Math.pow(2, (p[k % 5] + 12 * Math.floor(k / 5)) / 12); if (this.play('bell2', { v: .17, r: f / 880, j: 0 })) return; this.tone(f, { d: .32, type: 'triangle', v: .26, rv: 1 }); this.tone(f * 2, { at: .03, d: .24, v: .11, rv: 1 }); } // 连击越高音越高
  toss(pan) { if (this.play('toss', { v: .8, pan })) return; this.noise({ f: 500, to: 2200, d: .3, a: .08, v: .5, pan }); this.tone(700, { d: .1, type: 'triangle', v: .3, pan }); }
  warn(pan) { if (Math.random() < .55) this.shriek(pan, .5); if (this.play('snarl', { v: .55, pan, r: .82, rv: .2 })) return; this.voice(105, 140, .6, { v: .30, pan, f: [520, 1200, 2600], f2: [700, 1500, 2900], rasp: 30, a: .3 }); }
  block() { if (this.play('hit', { v: 1, r: .7 })) return void this.play('bell2', { v: .5, r: .6 }); this.tone(180, { to: 60, d: .4, v: .6 }); for (const f of [523, 659, 988]) this.tone(f, { d: .7, type: 'triangle', v: .12, rv: 1 }); this.noise({ f: 1200, d: .3, v: .45, rv: 1 }); }
  hurt() { if (this.play('hurt', { v: .95 })) return; this.tone(170, { to: 40, d: .55, type: 'sawtooth', v: .5, lp: 1000, dist: 1 }); this.noise({ type: 'lowpass', f: 900, to: 120, d: .5, v: .6 }); this.tone(1046, { to: 740, d: .3, type: 'square', v: .05, lp: 2000 }); }
  heart() { if (this.play('heart', { v: .85, j: .02 })) return; this.tone(62, { to: 40, d: .14, v: .55 }); this.tone(56, { at: .2, to: 36, d: .16, v: .42 }); }
  deny() { if (this.play('deny', { v: .5, j: 0 })) return; this.tone(196, { d: .1, type: 'square', v: .18, lp: 900 }); this.tone(147, { at: .1, d: .14, type: 'square', v: .18, lp: 900 }); }
  ready(k) { if (this.B.bell2) { [0, 7, 12].forEach((s, i) => this.play('bell2', { at: i * .075, v: .15 - i * .02, r: (k ? 1 : .75) * Math.pow(2, s / 12) * .75, j: 0, pan: (i - 1) * .4 })); return; } [0, 4, 7, 12].forEach((s, i) => this.tone((k ? 523 : 392) * Math.pow(2, s / 12), { at: i * .06, d: .6, type: 'triangle', v: .15, rv: 1 })); this.noise({ f: 6000, d: .4, a: .1, v: .05, rv: 1 }); }
  train() { if (this.play('train', { v: .50, j: 0 })) return; this.noise({ type: 'lowpass', f: 180, to: 900, d: 1.5, a: .5, v: .7, rv: 1 }); this.tone(58, { to: 190, d: 1.4, a: .5, type: 'sawtooth', v: .12, lp: 500, lpTo: 1400 }); for (let i = 0; i < 7; i++) for (const k of [0, .075]) this.noise({ at: .12 + 1.15 * Math.pow(i / 7, .62) + k, f: 700, to: 180, d: .07, q: 1.4, v: .55, pan: .6 - i * .2 }); } // 末班车开走
  horn() { this.roar(1.9, 0); if (this.B.vib) { for (const [r, p] of [[.445, -.4], [.471, .4], [.63, 0]]) this.play('vib', { r, v: .26, pan: p, rTo: r * .95, rd: 2.4, j: 0 }); return; } for (const f of [146.8, 155.6, 207.7]) this.tone(f, { d: 2.4, a: .3, type: 'sawtooth', v: .10, lp: 900, rv: 1, vib: .8, vd: .01 }); }
  foot(hard, pan) { if (this.play(hard ? 'stt' : 'stw', { v: hard ? .15 : .17, pan, j: .09 })) return; this.tone(100, { to: 55, d: .06, v: .12, pan }); this.noise({ f: 1800, to: 700, d: .07, q: .6, v: .08, pan }); }
  pick() { if (this.play('pick', { v: .55, j: 0 })) return; this.tone(523, { to: 784, d: .3, type: 'triangle', v: .2, rv: 1 }); }
  slam() { this.duck(1.2); if (this.play('slam', { v: 1.0, j: .02, rv: .3 })) return; this.tone(70, { to: 28, d: .6, v: .8 }); this.noise({ type: 'lowpass', f: 1200, to: 120, d: .4, v: .7, rv: 1 }); }
  phone(pan, k = 1) { this.play('ring', { v: .30 * k, pan, j: 0, rv: .4 }); }
  chime() { if (this.B.vib) { [330, 262, 294, 196].forEach((f, i) => this.play('vib', { at: i * .42, r: f / 330, rTo: f / 330 * .982, rd: 2, v: .17, j: 0, pan: (i % 2 - .5) * .4 })); return; } [330, 262, 294, 196].forEach((f, i) => { this.tone(f, { at: i * .42, to: f * .985, d: 1.7, type: 'triangle', v: .13, rv: 1, vib: 1.1, vd: .008 }); this.tone(f * 2.01, { at: i * .42, d: 1, v: .02, rv: 1 }); }); this.noise({ f: 1600, d: 2, a: .2, q: .4, v: .03, rv: 1 }); } // 走音的车站提示音
  click() { if (this.play('tick', { v: .55, j: .03 })) return; this.tone(880, { to: 1320, d: .09, type: 'triangle', v: .34 }); this.noise({ type: 'highpass', f: 5000, d: .03, v: .3 }); }
  duck(s) { if (!this.c) return; const g = this.mus.gain, t = this.c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(.18, t, .05); g.setTargetAtTime(1, t + s, .35); } // 放大招时压低音乐
  // 配乐之外：远处的铁轨声、偶尔一声说不清来源的响动。越危急，心跳越近（配乐没载入时用振荡器垫底）
  tick(playing, frozen, dt) {
    if (!this.c) return; const c = this.c; this.rg.gain.setTargetAtTime(frozen ? .002 : .105, c.currentTime, .12); if (this.rain) this.rain.g.setTargetAtTime((frozen ? .008 : this.dim ? .018 : .105) * (1 - .62 * (this.roof || 0)), c.currentTime, .16); if (c.currentTime - this.next > .8) this.next = c.currentTime; const B = .5; this.score(frozen);
    while (this.next < c.currentTime + .15) { const s = this.step, at = Math.max(0, this.next - c.currentTime), h = this.heat; if (!frozen) { if (s % 12 === 0 && !this.ml) { const f = [36.7, 34.6, 38.9, 32.7][(s / 12 | 0) % 4]; this.tone(f, { mus: 1, at, d: 8.5, a: 2.6, type: 'sawtooth', v: .20, lp: 120 + h * 60, vib: .13, vd: .012 }); this.tone(f * 2.996, { mus: 1, at, d: 8.5, a: 3.2, type: 'triangle', v: .045, vib: .21, vd: .010, rv: 1 }); this.tone(f * 5.66, { mus: 1, at, d: 7, a: 3.6, v: .014 + h * .012, vib: .4, vd: .02, rv: 1 }); }
      if (playing && s % (h > .6 ? 2 : h > .3 ? 3 : 4) === 0) { if (!this.play('heart', { mus: 1, at, v: .13 + .13 * h, j: .02 })) { this.tone(54, { mus: 1, at, to: 36, d: .16, v: .34 }); this.tone(50, { mus: 1, at: at + .2, to: 33, d: .18, v: .24 }); } }
      if (Math.random() < .035) { const p = rnd(-1, 1), k = Math.random(); if (k < .3 && this.play('groan', { at, v: .06, pan: p, rv: 1.1, lp: 900, r: .85 })) ; else if (k < .42 && this.play('thunder', { at, v: .10, pan: p, lp: 420, r: .8 })) ; else if (k < .3) this.voice(rnd(75, 110), rnd(55, 80), rnd(1.4, 2.4), { at, v: .035, pan: p, rv: 1.6 }); else if (k < .55) this.tone(rnd(1700, 2600), { mus: 1, at, to: rnd(1500, 2400), d: 2.2, a: .9, v: .012, rv: 1, pan: p, vib: 5, vd: .01 }); else if (k < .8) { this.noise({ mus: 1, at, type: 'lowpass', f: 260, to: 90, d: 1.1, v: .22, pan: p, rv: 1 }); } else for (let i = 0; i < 4; i++) this.noise({ mus: 1, at: at + i * .17, f: 900, q: 6, d: .05, v: .10, pan: p, rv: 1 }); } } this.next += B; this.step++; }
  }
  toggle() { this.on = !this.on; if (this.mix) this.mix.gain.setTargetAtTime(this.on ? .95 * this.vol : 0, this.c.currentTime, .05); return this.on; }
  loud(v) { this.vol = v; if (this.mix && this.on) this.mix.gain.setTargetAtTime(.95 * v, this.c.currentTime, .05); }
  // 音乐（um）和音效（out）各自的大小
  level(k, v) { (this.lv = this.lv || {})[k] = v; if (this[k]) this[k].gain.setTargetAtTime(v, this.c.currentTime, .05); }
}
