/* 吓人的节奏：
   全黑一章最多一两次。其余的尸潮灯都亮着，换成各处自己的来法；有些地方从头到尾就是暗的，只剩手电。
   第一章多了几通电话和雨里的红伞 */
const DUSK = { flat: .66, tube: .46, ward: .60, apt: .72, off: .72, wood: .72, srv: .66, vil: .80, hut: .85, grave: .80, tori: .80, kor: .90, old: .72, lib: .66, hok: .85, shw: .80 }; // 这些地方的灯和天光打几折
/* ---- 每一处的尸潮怎么来：h 说一句什么；q 先响什么；k 冒出来的东西；bo 留给全黑 ---- */
const TIDE = {
  1: [{ h: '广播响了：请还没上车的人，排好队', q: [['bell2', .9, 0, 1], ['pvoice', .9, .5, .8]] }, { h: '卷帘门一扇接一扇，从里面被抬起来了', q: [['pound0', .9, 0, 1], ['pound1', 1, .4, 1], ['pound2', 1.1, .8, 1], ['burst', 1, 1.2, .9]] }, { h: '大钟倒着走了一圈，它们都回来了', q: [['bell', 1.0, 0, .8], ['bell', 1.0, .9, .74]] }, { bo: 1 }, { h: '两头的车门同时开了', q: [['ldoor', 1.1, 0, .9], ['train', .7, .3, .8]] }, { h: '隧道两头都有脚步声', q: [['gtrain', .5, 0, .8]] }, { h: '探视铃响了，病房的门全都开了', q: [['ring', .5, 0, .9], ['creak', 1, .5, .8], ['creak', 1, .9, 1]] }, { h: '站长吹响哨子：末班车，发车', q: [['train', 1.1, 0, 1]] }],
  2: [{ h: '站台的广播自己响了：末班车马上就到', q: [['bell2', .9, 0, .9], ['pvoice', .9, .5, .75]] }, { h: '田埂底下，有东西在往上拱', q: [['straw0', 1.1, 0, .7], ['straw2', 1.1, .35, .8], ['straw1', 1.1, .7, .7]], k: ['#3a3222', '#5a4c2a'] }, { bo: 1 }, { h: '更衣室的柜子全都开了', q: [['slam', .8, 0, 1.2], ['slam', .8, .3, 1.1], ['slam', .9, .55, 1.3]] }, { h: '钟声停了。土里伸出来好多只手', q: [['bonsho', 1.0, 0, .8]], k: ['#2a241c', '#3a3226'] }, { h: '家家户户的木板，从里面被推开了', q: [['burst', 1.1, 0, .9], ['slam', 1, .4, .9], ['burst', 1.1, .8, 1.05]], k: ['#5a4c3e', '#3a3028'] }, { h: '老板娘笑了：客满了，一个也别想走', q: [['oklaugh0', 1.1, 0, .9]] }],
  3: [{ h: '上课铃响了。走廊上的人都进来了', q: [['zchime', 1.0, 0, .92]] }, { h: '柜子里的鞋，自己走了出来', q: [['zlock0', 1, 0, 1], ['zlock1', 1, .2, 1], ['zlock2', 1, .4, 1], ['zlock1', 1, .6, .9]] }, { h: '教学楼的门开了，全校的人都下来了', q: [['zchime', .9, 0, .8], ['zgust', .9, .3, 1]] }, { bo: 1 }, { h: '架子上的玻璃罐碎了一地', q: [['glass0', 1, 0, .8], ['glass1', 1, .25, .9], ['glass2', 1, .5, .8]], k: ['#5a7a72', '#8fa8a0'] }, { h: '整片冰面都在响', q: [['zcrk1', 1.1, 0, .8], ['zcrk0', 1, .5, .7]], k: ['#9fb4c2', '#c4d2da'] }, { h: '书架上的书，同时掉了下来', q: [['zdesk0', 1.1, 0, .9], ['zdesk1', 1.1, .3, 1]], k: ['#8d8468', '#4a1512', '#1d2a3a', '#6a6250'] }, { h: '班主任敲了敲黑板：缺席的人，到齐了', q: [['zscreech', .8, 0, 1], ['zchime', .9, .5, .8]] }]
};
{
  const P0 = Game.prototype, sb = P0.stepBlack, sv = P0.stepVoid, nx = P0.next, dp = P0.depart, rs = P0.reset, bg = P0.begin;
  P0.tide = function () { const L = TIDE[CHAP] || []; return L[this.night] || {}; };
  P0.stepBlack = function (raw) {
    const q = this.tide(); if (this.bo || q.bo || !NIGHTS[this.night]) return sb.call(this, raw); const N = NIGHTS[this.night]; if (this.srg) this.stepSurge(raw);
    if (this.out || !N.H || this.bd || this.go || this.lurk || this.pre > 0 || this.inv > 0) return false; const B = this.bossF, T = this.night === LAST ? 1e9 : this.bn, due = this.night === LAST ? B && !B.dead && B.hp < B.max * .60 && B.mode === 'roam' : this.nt > T, late = this.nt > T + 5; if (!due || this.icing() || !late && this.foes.some(f => !f.boss && (f.st === 'wind' || f.st === 'leap' || !LIE(f) && !f.nap && FAR(f.g.position) < 5))) return false;
    this.bd = 1; const L = [], k = (this.phone ? .5 : 1) * (this.dfN || 1) * this.cf('n'); for (const [t, n] of N.H) for (let i = 0; i < Math.round(n * k); i++) L.push(t); L.sort(() => Math.random() - .5); this.q0 = []; this.sq = []; this.watch.hide(); this.srg = { t: 0, L, n1: Math.ceil(L.length * .62), q }; for (const [n, v, at, r] of q.q || []) this.sfx.play(n, { v, at, r, pan: rnd(-.6, .6), rv: .4, j: .03 }); this.sfx.duck(1.6); this.say(q.h || '它们冲过来了！'); this.shake = Math.max(this.shake, .35); return false;
  };
  // 灯没灭：它们从各处涌进来，先是正面，再从侧面和身后
  P0.stepSurge = function (raw) {
    const s = this.srg, o = s.t; s.t += raw; const at = x => o < x && s.t >= x; if (s.q.k && s.t < 2.2 && Math.random() < raw * 9) { const a = rnd(6.283), r = rnd(2.5, 7); this.fx.shards(V3(Math.cos(a) * r, rnd(.4, 2), Math.sin(a) * r), s.q.k, 7, 3.4, false, .4, .15); }
    if (at(1.25)) { this.sfx.stampede(); this.sfx.play('horde', { v: .85, j: 0 }); this.pant = 6; this.shake = Math.max(this.shake, .6); const e = this.hp <= HPM * .4 ? 90 : 62; for (const k of this.eq) this[k] = Math.max(this[k] || 0, e); s.L.slice(0, s.n1).forEach((ty, i) => this.q0.push([ty, this.nt + .1 + i * .17, 1])); s.L.slice(s.n1).forEach((ty, i) => this.q0.push([ty, this.nt + 7.0 + i * .30, 2])); this.q0.sort((a, b) => a[1] - b[1]); for (const f of this.foes) if (!f.dead && !f.boss && !LIE(f) && !f.nap) f.rush = 1; }
    if (at(8.0) && s.L.length > s.n1) { this.sfx.horde(); this.sfx.shriek(-.8, 1); this.say('侧面和身后也来了！'); this.shake = Math.max(this.shake, .5); }
    if (s.t > 9 && !this.q0.length && !this.foes.some(f => !f.dead && !f.boss)) this.srg = null;
  };
  P0.next = function () { this.srg = null; return nx.call(this); }; P0.depart = function () { this.srg = null; return dp.call(this); }; P0.reset = function () { this.srg = null; G.uDm.value = 1; return rs.call(this); };
  /* 全黑两秒：整章只留一次，而且要等走过一半以后 */
  P0.stepVoid = function (raw) { if (!this.vo && (this.vd1 === CHAP || this.night < LAST * .45 || this.go)) return false; const v = this.vo, r = sv.call(this, raw); if (!v && this.vo) this.vd1 = CHAP; return r; };
  P0.begin = function (...a) { this.vd1 = 0; return bg.apply(this, a); };
  /* 一直就暗的地方 */
  P0.stepDusk = function (raw) { const r = this.tale ? LANE.at(this.world.P.x, this.world.P.z) : '', t = this.dom || this.tem || this.sea || this.mode === 'title' ? 1 : (DUSK[r] || 1) * (this.tale && this.tale.dm || 1); G.uDm.value = lerp(G.uDm.value, t, 1 - Math.exp(-raw * 1.3)); };
}
/* ================= 第一章：雨里的红伞，和一通比一通近的电话 ================= */
Object.assign(Tale.prototype, {
  gasa() { if (this.gs1) return this.gs1; const q = PRX('PR1', 'gasa'), g = new THREE.Group(), m = [q.n && new THREE.Mesh(q.n, this.G.city.solidM), q.p && new THREE.Mesh(q.p, this.G.city.solidM)].filter(Boolean); m.forEach(o => { o.userData.noao = 1; g.add(o); }); g.visible = false; this.G.city.root.add(g); return this.gs1 = g; },
  dusk1(raw) { // 每一帧
    const G0 = this.G, go = G0.go, P = G0.world.P; if (!go) return; const D = this.did, i = go.i;
    if (i === 2 && P.z > 62 && P.z < 80 && LANE.at(P.x, P.z) !== 'flat' && this.once('gasa')) this.play(this.umbrella());
    const C = [[1, 6, '我在路口'], [3, 7, '我在检票口。你走得好快'], [5, 6, '我在月台上。你怎么不等我'], [6, 14, '我就在你后面']]; for (const [n, t, s] of C) if (i === n && go.t > t && !G0.foes.some(f => !f.dead && !f.nap && !LIE(f) && !(f.hold > 5) && FAR(f.g.position) < 12) && !this.run.length && this.once('call' + n)) this.play(this.call(s, n === 6));
  },
  *call(s, last) { // 手机自己响了
    const G0 = this.G, S = G0.sfx; S.phone(0, 1.5); S.play('vib', { v: .5, pan: .1 }); yield 1.5; S.phone(0, 1.5); yield 1.4; S.play('tick', { v: .7, r: 1.2 }); yield .5; S.play('pvoice', { v: 1.1, pan: 0, lp: 1900 }); yield .7; G0.say('手机里：“' + s + '。”'); yield 2.0; S.play('tick', { v: .6, r: .8 }); if (last) { yield 1.1; S.play('ngasp', { v: .9, pan: 0 }); this.back = null; const y = G0.world.yaw; for (let t = 0; t < 7; t += .03) { if (Math.abs(TURN(G0.world.yaw - y)) > .85) { Lurker.next = 'e'; G0.boo(Math.sign(TURN(G0.world.yaw - y)), true); return; } yield .03; } }
  },
  *umbrella() { // 雨里站着一个撑红伞的人，背对着你。走近了，地上只剩一把伞
    const G0 = this.G, S = G0.sfx, g = this.gasa(), X = -6.4, Z = 83.5; g.position.set(X + .10, 2.02, Z); g.rotation.set(0, 0, -.12); g.visible = true; this.stand(X, Z, .94, 1.06, Math.PI); S.play('nhum', { v: .5, pan: this.pan(X, Z), rv: .7, lp: 2200 }); let said = 0, t = 0; for (; t < 40; t += .05) { const d = this.d(X, Z); if (d < 19 && !said) { said = 1; G0.say('雨里站着一个撑红伞的人'); } if (d < 8.8) break; if (G0.go === null) break; if (Math.random() < .02) g.rotation.z = -.12 + rnd(-.03, .03); yield .05; }
    this.w && (this.w.fix = undefined); S.play('stab', { v: .4 }); G0.watch.z.first = 1; yield .34; this.free(); S.play('nhair', { v: .6, pan: this.pan(X, Z) }); for (let k = 0; k < 1; k += .03) { g.position.y = lerp(2.02, .50, k * k); g.position.x = X + .10 + .9 * k; g.rotation.z = lerp(-.12, 1.28, smooth(0, 1, k)); yield .02; } S.play('bounce', { v: .3, r: .7, pan: this.pan(X, Z) }); if (said) G0.say('伞还在，人不见了'); for (let k = 0; k < 2.4; k += .03) { g.rotation.y = 1.5 * Math.sin(k * 1.4) * Math.exp(-k * .9); yield .03; }
  }
});
{ const tk = Tale.prototype.tick, rs = Tale.prototype.reset; Tale.prototype.tick = function (raw, off) { tk.call(this, raw, off); if (CHAP === 1 && !off && !this.near && !(this.G.lurk || this.G.vo || this.G.bo || this.G.ult || this.G.dom || this.G.tem || this.G.sea)) this.dusk1(raw); }; Tale.prototype.reset = function () { rs.call(this); if (this.gs1) this.gs1.visible = false; this.dm = 1; }; }

/* 一章比一章难：n 数量，h 速度，d 咬一口多疼，b 首领血量，r 到下一处时回多少血 */
const HARDER = [null, { n: .88, h: .94, d: .78, b: 1.5, r: 45 }, { n: 1.25, h: 1.10, d: 1.10, b: 2.1, r: 30 }, { n: 1.20, h: 1.18, d: 1.25, b: 1.35, r: 22 }];
Game.prototype.cf = function (k) { return HARDER[CHAP] ? HARDER[CHAP][k] : 1; };
/* 首领出场和倒下的时候，把故事往前推一步 */
const BOSSL = { 1: ['站长翻开名单：还差一个人', '站长倒下了。名单上最后一个名字，是你'], 2: ['老板娘：那天晚上，我说过客满了', '老板娘倒下了。名册里夹着一张高中的合照，上面有你'], 3: ['班主任翻到最后一页：第四十四号', '你答了一声：到'] };
{ const P0 = Game.prototype, nx = P0.next, kl = P0.killed; P0.next = function () { const r = nx.call(this); if (this.night === LAST && NIGHTS[this.night]) { const c = CHAP; setTimeout(() => this.mode === 'play' && CHAP === c && this.night === LAST && this.say(BOSSL[c][0]), 5200); } return r; }; P0.killed = function (f, p) { const b = f.boss; kl.call(this, f, p); if (b) this.say(BOSSL[CHAP][1]); }; }
