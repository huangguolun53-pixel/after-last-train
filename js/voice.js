/* 每种僵尸有自己的嗓子，和你自己的心跳。
   声音名：z + 种类 + 时机。种类 j 行尸 g 瘦长 b 肿胀 h 佝偻 l 半截 d 爬尸 c 飘尸 n 巨尸 t 站长；时机 I 平时 X 扑上来 D 倒下 */
const VOX = { '': 'j', gaunt: 'g', bloat: 'b', hunch: 'h', half: 'l', hound: 'd', crow: 'c', vendor: 'n', train: 't' }, VOXV = { j: .62, g: .60, b: .80, h: .72, l: .58, d: .52, c: .50, n: .95, t: .85 };
Foe.prototype.vk = function () { return this.type === 'jelly' ? VOX[this.vr || ''] || 'j' : VOX[this.type] || 'j'; };
Foe.prototype.cry = function (w, v = 1) { const p = this.g.position; this.game.sfx.vox(this.vk(), w, PAN(p), FAR(p), v * (p.z > 0 ? 1.12 : 1), this.los === false); };
// 平时：隔一阵哼一声。离得越近哼得越勤，同一时刻最多两三只在出声
Foe.prototype.mutter = function (dt) {
  if (this.mute || this.nap || this.hold > 5 && this.type === 'jelly' || this.lurk || this.iceT > 0 || this.st !== 'come' || this.born < .4 || typeof LIE === 'function' && LIE(this)) return; const G0 = this.game, d = FAR(this.g.position); if (this.cq === undefined) this.cq = rnd(.2, 3.2); this.cq -= dt * (d < 9 ? 1.5 : 1); if (this.cq > 0) return;
  if (d > 34 || G0.t - (G0.cryT || 0) < (d < 8 ? .28 : .62)) { this.cq = rnd(.2, .7); return; } G0.cryT = G0.t; this.cq = this.big ? rnd(4.2, 7) : rnd(3.2, 6.8); this.cry('I');
};
Object.assign(Sound.prototype, {
  /* 近处是贴着耳朵的干声；远处和隔着墙的发闷、拖长混响，只听得出“有东西” */
  vox(k, w, pan, d, v = 1, wall) { const n = 'z' + k + w, near = smooth(26, 2.5, d); return this.play(n, { v: VOXV[k] * v * (w === 'I' ? .75 : 1) * (.16 + .84 * near * near) * (wall ? .7 : 1), pan, j: k === 'n' || k === 't' ? .05 : .11, rv: lerp(.75, .10, near), lp: wall ? 900 : lerp(1700, 11000, near * near) }); },
  beat(k, v, at) { this.play(k, { v, at, j: .03 }); },
  full(i) { this.duck(3.2); this.play('fface' + i, { v: 1.75, j: .03 }); },
  shot(near = 1) { this.play('gshot', { v: 1.0, j: .06 }); if (this.c && this.c.currentTime - (this.gt0 || -1) > .24) { this.gt0 = this.c.currentTime; this.play('gtail', { v: .62 * near, j: .06, at: .02 }); } }
});
const PulseMix = {
  /* 心跳：路越暗、灯越灭、东西越近、伤越重，跳得越快越响。黑屏的时候只剩它 */
  stepPulse(raw) {
    this.btB = Math.max(0, (this.btB || 0) - raw); if (this.btB === 0 && this.btQ) { this.btQ = 0; this.bt = Math.max(this.bt || 0, .7); } this.bt = (this.bt || 0) * Math.exp(-raw * 6.5); this.fu.uBt.value = this.bt; // 心跳那一下，血雾跟着一鼓
    const S = this.sfx, W = this.world, T = this.tale; let k = 0, blk = 0; if (this.mode === 'play' && !this.dom && !this.tem && !this.ult && !(this.sea && this.pyre.storm.blk < .02)) {
      const r = LANE.at(W.P.x, W.P.z), base = { lane: .40, flat: .42, car: .34, tube: .58, ward: .52, lift: .45, arcade: .16, apt: .52, off: .50, wood: .34, field: .20, yard: .16, gen: .30, cor: .48, srv: .46, bath: .34, hill: .34, grave: .38, tori: .50 }[CHAP === 1 && r === 'hall' ? '' : r]; k = base !== undefined ? base : W.P.z > 93 && W.P.z < 119 ? .24 : 0; if (T) { if (T.room) k = Math.max(k, .56); k = Math.max(k, (1 - clamp(T.k === undefined ? 1 : T.k)) * .92); }
      blk = Math.max(this.out ? .85 : 0, this.vo ? 1 : 0, G.uDark.value * .9, this.pyre.storm.blk || 0, T && T.k < .2 ? .85 : 0); k = Math.max(k, blk); let n = 0; for (const f of this.foes) if (!f.dead && !f.gone && !f.nap && !(f.hold > 5)) n = Math.max(n, smooth(11, 2, FAR(f.g.position))); k += n * (k > .1 ? .26 : .08); if (this.hp < HPM * .3) k = Math.max(k, .55 + .45 * (1 - this.hp / (HPM * .3))); if (this.pant > 0) k = Math.max(k, clamp(this.pant / 8) * .75); if (this.lurk) k = 0;
    } const c = this.hbk = lerp(this.hbk || 0, clamp(k), 1 - Math.exp(-raw * (k > (this.hbk || 0) ? 1.5 : .32))); if (this.mode !== 'play' || c < .13) { this.hbn = 0; return; }
    if ((this.hbn = (this.hbn || 0) - raw) > 0) return; const P = lerp(1.12, .43, Math.pow(c, 1.15)), v = lerp(.34, 1.25, c) * (blk > .5 ? 1.2 : 1); this.hbn = P * rnd(.97, 1.03); this.bt = 1; this.btB = Math.min(.30, P * .36); this.btQ = 1; S.beat('hlub', v); S.beat('hdub', v * .72, Math.min(.30, P * .36)); this.hbf = c;
  }
};
