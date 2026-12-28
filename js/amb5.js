/* 场景音效：每样东西待在自己的位置上出声。走近了变响，走远了变轻，左右跟着视线转；隔着屋顶和墙就闷一些。
   s 声音；x z 位置（u 表示减掉了每章的起点）；r 听得见的距离；v 音量；g [最短, 最长] 间隔，不写就是一直响 */
const EM5 = {
  1: [
    ['qcity', 0, -10, 90, .34], ['qwalk', -12.4, -2, 30, .34, 7, 12, 1], ['qwalk', 12.4, -24, 30, .28, 8, 13, 1], ['qneon', 13.4, -7, 14, .30], ['qneon', -13.6, -17, 14, .28], ['qsign', 7.6, 9.5, 22, .34, 8, 19], ['qgutt', -14.6, 8, 12, .34], ['qgutt', 15, -12, 12, .30], ['qcan', -6, 6, 26, .30, 24, 50],
    ['qroof', 0, 20, 15, .62], ['qroof', 0, 34, 15, .62], ['qroof', 0, 48, 15, .62], ['qvend', 4.6, 22.4, 7.5, .50], ['qvend', -4.6, 45.3, 7.5, .50], ['qshut', -5, 28, 24, .34, 12, 26], ['qshut', 5, 52, 24, .30, 14, 30], ['qneon', -4.7, 33, 8, .26], ['qgutt', 4.8, 14.5, 9, .30], ['qcan', 2, 57, 24, .26, 26, 52],
    ['qgutt', -11, 21, 11, .40], ['qdrip', -24.4, 34.6, 16, .60, 1.6, 4.4], ['qpipe', -20, 44, 10, .34], ['qpipe', 9, 44, 11, .34], ['qchair', 21, 50, 18, .24, 14, 30], ['qdrip', 14, 57, 12, .40, 2.6, 6],
    ['qcity', 0, 78, 34, .32], ['qneon', -17.4, 78, 13, .30], ['qsign', 0, 76, 24, .30, 9, 20], ['qgutt', 16, 70, 12, .30], ['qsta', 0, 106, 20, .55], ['qpa', 0, 104, 34, .34, 34, 70], ['qneon', 0, 100, 9, .22],
    ['qsta', -1, 146, 30, .34], ['qfar', -3, 172, 90, .42, 20, 44], ['qdrip', -4, 128, 16, .34, 3, 8], ['qdrip', -3, 158, 16, .34, 3, 8], ['qgale', 5.5, 200, 60, .44], ['qdrip', 4, 206, 18, .55, 1.4, 4], ['qdrip', 7.6, 224, 18, .55, 1.6, 4.4], ['qdrip', 4, 244, 18, .55, 1.6, 4.4], ['qgutt', 5.5, 236, 12, .22],
    ['qbeep', 18.2, 246, 14, .34, 1.02, 1.06], ['qbeep', 30, 252, 10, .20, .92, .96], ['qpipe', 30, 238, 12, .30], ['qdrip', 24, 230, 14, .40, 2.6, 7], ['qchair', 8, 252, 26, .22, 16, 34]
  ],
  2: [
    ['qpine', 0, -4, 60, .40], ['qpine', -8, -48, 40, .52], ['qpine', 0, -92, 50, .34], ['qpine', -8, -232, 44, .46], ['qpine', 11.5, -266, 40, .52], ['qpine', 11.5, -302, 40, .34], ['qneon', 0, 13.4, 7, .26], ['qsign', 1, -6.4, 18, .34, 7, 17], ['qowl', 16, -28, 70, .40, 18, 42], ['qowl', -26, -74, 70, .34, 22, 50], ['qowl', -22, -240, 60, .40, 20, 46], ['qtwig', -16, -44, 34, .40, 12, 28], ['qtwig', 6, -62, 34, .40, 12, 28], ['qtwig', 18, -260, 34, .40, 12, 28],
    ['qsign', -5, -86, 22, .26, 8, 18], ['qsign', 9, -96, 22, .26, 9, 20], ['qbamb', 10, -122, 34, .50, 8, 13], ['qchair', 0, -152, 20, .20, 14, 30], ['qdrip', 5, -140, 12, .26, 4, 9], ['qdrip', 10, -196, 18, .50, 1.2, 3.6], ['qpipe', 19, -176, 10, .30], ['qchain', -8, -231, 20, .24, 9, 22], ['qtwig', -16, -236, 26, .34, 14, 30], ['qshut', 30, -232, 24, .24, 14, 32], ['qtaiko', 26.4, -302.5, 70, .55, 13, 21], ['qsign', 11.5, -288, 20, .24, 9, 20]
  ],
  3: [
    ['qchair', -1, -14, 26, .30, 13, 28], ['qchair', -10, -30, 24, .22, 15, 34], ['qlockr', -11, -54, 20, .38, 9, 20], ['qpipe', -5.7, 6, 9, .22], ['qgale', 0, -88, 60, .50], ['qsnow', -24, -76, 60, .55, 9, 20], ['qsnow', 22, -104, 60, .55, 9, 20], ['qchain', -20, -73, 26, .34, 5, 12], ['qsign', 0, -114, 30, .26, 9, 19], ['qsign', 6, -136, 30, .30, 10, 22], ['qlockr', -10, -140, 30, .22, 16, 36],
    ['qgale', 17, -144, 16, .44], ['qpipe', 24, -152, 10, .30], ['qdrip', 23, -172, 14, .44, 1.8, 5], ['qdrip', 33, -186, 12, .40, 1.6, 4.4], ['qneon', 30, -186, 9, .20], ['qchair', 30, -164, 22, .24, 16, 32], ['qgale', 24, -218, 40, .48], ['qsnow', 40, -224, 50, .50, 10, 22], ['qdrip', 24, -244, 14, .55, .9, 2.6], ['qpipe', 25, -246, 11, .34], ['qchair', 6, -246, 20, .26, 14, 30], ['qsign', 24, -266, 30, .24, 10, 22]
  ],
  4: [
    ['qrope', -3, -2, 14, .34, 6, 15], ['qdrip', -1, -20, 14, .50, 1.6, 4.4], ['qpipe', -12, -38, 10, .34], ['qchain', 0, -74, 28, .40, 7, 16], ['qdrip', 4, -84, 20, .50, 1.4, 4], ['qeng', 0, -112, 26, .40], ['qpipe', 4, -116, 14, .30], ['qchain', -4, -104, 24, .30, 9, 20], ['qrope', 0, -146, 26, .30, 8, 18], ['qsign', 14, -172, 24, .30, 7, 16], ['qrope', 0, -232, 34, .44, 5, 12], ['qchain', 8, -240, 34, .36, 6, 14], ['qhorn', 40, -280, 160, .34, 34, 70]
  ],
  w5r: [['qpine', 0, 0, 0, .52], ['qsnow', 10, -430, 46, .60, 8, 17], ['qsnow', -8, -470, 46, .60, 9, 19], ['qsnow', 12, -500, 46, .55, 9, 19], ['qtwig', -14, -452, 46, .40, 13, 28], ['qowl', 22, -440, 90, .34, 18, 38], ['qneon', 0, -444.6, 7, .28], ['qsign', 5, -468, 18, .36, 6, 14]],
  w5b: [['qbus', 0, 0, 0, .62], ['qsign', 0, -416, 12, .16, 5, 12]],
  w5p: [['qwave', 8, 440, 0, .60], ['qeng', 16, 440, 60, .44], ['qrope', 7, 428, 34, .50, 4, 10], ['qrope', 7, 456, 34, .50, 5, 12], ['qchain', 7, 418, 26, .34, 6, 14], ['qbuoy', 30, 380, 200, .30, 9, 17], ['qhorn', 60, 340, 400, .26, 30, 60], ['qneon', -6, 450, 8, .22], ['qgull', 20, 420, 200, .34, 5, 12, 2]],
  w5t: [['qcity', -400, 0, 0, .50], ['qroof', -400, 12.5, 7, .40], ['qmbox', -404.2, -5.6, 26, .46], ['qwheel', -404.2, -5.6, 20, .60], ['qneon', -400, 10.4, 11, .34], ['qsign', -395, 3, 20, .26, 7, 16], ['qgutt', -397, 11.4, 8, .30], ['qgale', -400, 0, 0, .16], ['qchain', -393, 1, 20, .22, 11, 24]],
  w5f: [['qpine', 0, 0, 0, .30], ['qmatsu', 3.4, -696, 78, .85], ['qsizz', 3.5, -650, 10, .50], ['qsizz', -3.5, -665.2, 10, .50], ['qsizz', 3.5, -684.6, 10, .50], ['qmurm', 0, -676, 46, .44], ['qneon', -3, -658.6, 7, .20], ['qsnow', 14, -660, 46, .40, 12, 26], ['qowl', 24, -680, 90, .26, 22, 44]],
  w5d: [['qproj', 0, -731.5, 15, .34], ['qchair', 5, -727, 16, .22, 9, 20], ['qmurm', 0, -728, 14, .20], ['qpipe', -7, -730, 9, .22]],
  ride: [['qtrain', 0, 0, 0, .80]]
};
const Amb5 = {
  lp: {}, t: {}, U: { 1: 0, 2: 300, 3: 600, 4: 900 },
  async load(S) {
    if (this.ld) return; this.ld = 1; const q = (document.querySelector('script[src*="amb5"]') || { src: '' }).src.replace(/^[^?]*/, ''); await new Promise(r => { const s = document.createElement('script'); s.src = 'js/sounds5.js' + q; s.onload = s.onerror = () => r(); document.head.append(s); });
    await new Promise(r => { const s = document.createElement('script'); s.src = 'js/sounds6.js' + q; s.onload = s.onerror = () => r(); document.head.append(s); }); const O = self.OfflineAudioContext || self.webkitOfflineAudioContext, A = Object.assign({}, self.SND5, self.SND6); self.SNL5 = Object.assign({}, self.SNL5, self.SNL6); if (!O || !self.SND5) return; self.SND5 = self.SND6 = null; const d = new O(1, 1, 44100); for (const k in A) { try { const b = atob(A[k]), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); S.B[k] = await new Promise((y, n) => { const p = d.decodeAudioData(a.buffer, y, n); p && p.catch && p.catch(n); }); } catch (e) { } } this.ok = 1;
  },
  loop(S, n) { if (this.lp[n]) return this.lp[n]; const L = (self.SNL5 || {})[n], c = S.c; if (!L || !c || !S.B[n]) return null; const p = c.createStereoPanner ? c.createStereoPanner() : null, f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 18000; f.connect(p || S.sfx || S.out); if (p) p.connect(S.sfx || S.out); const q = S.lp(n, L, f); return this.lp[n] = q && { ...q, p, f }; },
  tick(G0, raw) {
    const S = G0.sfx; if (!S.c) return; if (!this.ok) return void this.load(S); if ((this.w = (this.w || 0) - raw) > 0) return; const dt = .1 - Math.min(0, this.w); this.w = .1; const W = G0.world, P = W.P, on = G0.mode === 'play' || G0.qz, C = SC5.cur, rd = G0.tale && G0.tale.tr, L = !on && G0.mode !== 'end' ? [] : C ? EM5[C.z] || [] : rd ? EM5.ride : EM5[CHAP] || [], u0 = C ? this.U[C.ch] : this.U[CHAP], T = {}, now = S.c.currentTime, dead = S.hol || G.uFreeze.value > .3 ? 0 : G0.out || G0.bo ? .5 : G0.qz ? .4 : 1, inn = W.covered(P.x, P.z), v = this.v || (this.v = V3());
    for (let i = 0; i < L.length; i++) { const [n, x, z, r, vol, g0, g1, fl] = L[i], X = x + u0; let k, pan = 0, muf = 0; if (!r) k = vol; else { const d = Math.hypot(X - P.x, z - P.z); if (d > r) { if (g0) this.t[n + i] = 0; continue; } k = vol * Math.pow(smooth(r, r * .10, d), 1.25); W.local(X, z, v); pan = clamp(v.x / Math.max(2.5, d), -.9, .9) * smooth(.4, 2.5, d); if (!C && r < 40 && W.covered(X, z) !== inn) { muf = 1; k *= .5; } }
      if (fl === 2 && G.uDawn.value < .4 || fl === 1 && G0.go && G0.go.i === 0) continue; if (/^(qmbox|qmatsu)$/.test(n) && C && !C.mus) continue; if (n === 'qwheel' && C) k *= clamp(Math.abs(C.v || 0) * 6); if (n === 'qproj' && C && !C.on) continue; if (n === 'qmurm' && C && !(C.pp && C.pp[0].visible || C.cr && C.cr[0].visible)) continue; if (n === 'qbus' && C && C.R) k *= .35 + .65 * clamp(C.R.v / 9); if (n === 'qtrain' && rd) k *= clamp(rd.v / 16); k *= dead;
      if (!g0) { if (!T[n] || T[n][0] < k) T[n] = [k, pan, muf]; continue; } const id = n + i; if (!(this.t[id] > 0)) this.t[id] = rnd(g0 * .2, g1); if ((this.t[id] -= dt) <= 0) { this.t[id] = rnd(g0, g1); if (k > .012) S.play(n, { v: k, pan, j: n === 'qbeep' ? 0 : .07, lp: muf ? 900 : undefined, rv: inn ? .22 : .10 }); } }
    for (const n in T) this.loop(S, n); for (const n in this.lp) { const q = this.lp[n], t = T[n] || [0, 0, 0]; if (!q) continue; q.g.setTargetAtTime(t[0], now, dead ? .35 : .05); if (q.p) q.p.pan.setTargetAtTime(t[1], now, .15); q.f.frequency.setTargetAtTime(t[2] ? 1100 : 18000, now, .2); }
  },
  hush(S) { if (!S.c) return; for (const n in this.lp) this.lp[n] && this.lp[n].g.setTargetAtTime(0, S.c.currentTime, .3); }
};
{ const u0 = Sound.prototype.tick; Sound.prototype.tick = function (...a) { const r = u0.apply(this, a); if (self.game && game.world) Amb5.tick(game, clamp(performance.now() / 1000 - (Amb5.lt || 0), 0, .1)); Amb5.lt = performance.now() / 1000; return r; }; }
