/* 僵尸：行尸、爬尸、飘尸、巨尸，以及首领“站长”。模型与动作见 zombie.js */
const Parts = {}; // 几何体缓存
const cache = (k, f) => Parts[k] || (Parts[k] = f());
function canopyGeo(R = 1, H = .62, ribs = 8) { // 八骨伞面，边缘内凹
  const U = 64, V = 12, p = [], uv = [], id = [];
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
    const v = j / V, a = i / U * Math.PI * 2, sc = Math.abs(Math.cos(a * ribs / 2));
    const r = R * Math.sin(v * 1.36) / Math.sin(1.36) * (1 - (1 - sc) * .1 * v * v), y = H * Math.cos(v * 1.45) + (1 - sc) * .07 * v;
    p.push(Math.cos(a) * r, y, Math.sin(a) * r); uv.push(i / U + .5 / ribs, v);
    if (i < U && j < V) { const k = j * (U + 1) + i; id.push(k, k + 1, k + U + 1, k + 1, k + U + 2, k + U + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals(); return g;
}

const PAN = p => clamp(p.x / (Math.hypot(p.x, p.z) + 1.5) * 1.15, -1, 1), FAR = p => Math.hypot(p.x, p.z), TURN = a => Math.atan2(Math.sin(a), Math.cos(a));
const DARK = ['#1c1a18', '#2a2320', '#3a1210', '#14181a'], CW = new THREE.Color('#8fa6a4'), CD = new THREE.Color('#4c5a58'), CB = new THREE.Color('#3a0a08');

class Foe {
  constructor(game, type, x, z, hard = 1) {
    Object.assign(this, { game, type, t: rnd(20), hp: 1, r: .8, c: V3(), dead: false, born: 0, st: 'come', stT: 0, kb: 0, seed: rnd(100), boss: false, fear: 0, ouch: 0, hitK: 0, yaw: 0, pal: DARK, s: 1 });
    this.u = { uHit: { value: 0 }, uVio: { value: 0 }, uKeep: { value: .92 } };
    this.g = new THREE.Group(); this.g.position.set(x, 0, z); this.x0 = x; game.scene.add(this.g); this.build(hard); this.max = this.hp; this.face(1); this.tick0();
  }
  body(name, s) { this.s = s; this.z = new Corpse(this, name, s); }
  tick0() { this.move(.016); this.g.updateMatrixWorld(true); }
  center(v = V3()) { return v.copy(this.g.position).add(this.c); }
  // 打得到的地方：头（伤害 1.5 倍）与躯干
  hitPoints() { return [{ p: this.z.at('head').add(V3(0, .10 * this.s, 0)), r: .24 * this.s, foe: this, k: 1.5 }, { p: this.z.at('chest'), r: .42 * this.s, foe: this, k: 1 }]; }
  hurt(n, p, vio) {
    if (this.dead) return; this.hp -= n; this.u.uHit.value = 1; this.ouch = .3; this.hitK = 1; if (vio) this.u.uVio.value = 1;
    if (this.hp <= 0) this.die(vio); else { this.kb = Math.max(this.kb, .45); this.game.fx.shards(p || this.center(), this.pal, 5, 3, vio); this.splat(p || this.center(), 5); }
  }
  splat(p, n) { for (let i = 0; i < n; i++) this.game.fx.spark(p, V3(rnd(-2.4, 2.4), rnd(.2, 2.8), rnd(-1, 1.6)), CB, rnd(.03, .08), rnd(.3, .7), 1, 9); }
  die(vio) { // 倒下，身体从伤口处烧成灰
    if (this.dead) return; this.dead = true; const c = this.center(), G0 = this.game; G0.fx.shards(c, this.pal, this.big ? 34 : 12, this.big ? 6 : 4.2, vio, this.r * .6); if (!vio) { G0.fx.burst(c, '#c22a10', this.big ? 40 : 14, 6); this.splat(c, this.big ? 26 : 12); }
    this.gone = true; this.burn(vio ? 'v' : 'r'); G0.killed(this, c);
  }
  burn(k) {
    const dis = { value: 0 }, edge = { value: k === 'v' ? V3(.55, .22, 1.3) : V3(1.5, .30, .06) }, hot = { value: 0 }, cut = { value: new THREE.Vector4(0, 1, 0, 1e4) }; this.g.traverse(o => { if (!o.isMesh) return; const a = o.material; o.material = new THREE.ShaderMaterial({ vertexShader: a.vertexShader, fragmentShader: a.fragmentShader, defines: { CUT: 1 }, uniforms: { ...a.uniforms, uCut: cut, uDis: dis, uHot: hot, uEdge: edge }, side: THREE.DoubleSide }); o.layers.set(1); }); this.u.uHit.value = k === 'r' ? .5 : 0; this.bt = 0; this.bk = k; this.dis = dis; this.fd = Math.random() < .75 ? 1 : -.7; this.game.bodies.push(this);
  }
  ash(dt) { // 返回 true 表示烧完了
    this.bt += dt; const T = this.big ? 1.7 : 1.15, k = this.bt / T; this.u.uHit.value = Math.max(0, this.u.uHit.value - dt * 1.6); if (this.fv) { this.g.position.addScaledVector(this.fv, dt); this.fv.multiplyScalar(Math.exp(-dt * 1.7)); this.fv.y -= 7 * dt; if (this.g.position.y < 0) { this.g.position.y = 0; this.fv.y *= -.3; } this.g.rotation.z += this.fs * dt; } else if (this.bk === 'v') this.g.position.y += dt * .9; else { { const q = this.g.position, d = FAR(q) || 1, s = dt * 1.4 * (1 - k) * this.fd; q.x += q.x / d * s; q.z += q.z / d * s; } if (this.g.position.y > 0) { this.vy = (this.vy || 0) - 11 * dt; this.g.position.y = Math.max(0, this.g.position.y + this.vy * dt); } } this.z.fall(dt, clamp(this.bt / (this.big ? .95 : .6)), this.bk === 'v' ? .35 : this.fd); this.dis.value = smooth(this.bk === 'v' ? .05 : .28, 1, k) * 1.02;
    if (Math.random() < dt * 40) { const p = this.center(), C = this.bk === 'v' ? (Foe.V || (Foe.V = new THREE.Color('#7a3cff'))) : (Foe.E || (Foe.E = new THREE.Color('#ff5a1c'))); this.game.fx.spark(p.add(V3(rnd(-.5, .5) * this.s, rnd(-.9, .5) * this.s, rnd(-.3, .3) * this.s)), V3(rnd(-.4, .4), rnd(.6, 2), rnd(-.3, .3)), C, rnd(.012, .03), rnd(.5, 1.2), .6, -1.2); } if (k >= 1) this.game.scene.remove(this.g); return k >= 1;
  }
  remove() { this.game.scene.remove(this.g); this.gone = true; }
  wipe(c) { this.hurt(9999, c, true); } // 紫曜：不论血量，直接清掉
  face(k) { const p = this.g.position, D = this.dir, T = (D && this.los === false && this.st === 'come' ? Math.atan2(D.x, D.z) : Math.atan2(-p.x, -p.z + .01)) + clamp((this.vx || 0) * .10, -.4, .4); this.yaw += TURN(T - this.yaw) * k; this.g.rotation.y = this.yaw; }
  // 朝玩家走 L 米每秒：看得见就直扑，看不见就绕过墙和车；彼此不会叠在一起
  advance(dt, sp, wave = 1, wall = .36) {
    const p = this.g.position, G0 = this.game, W = G0.world, d = FAR(p) || .01, t = this.wp || (this.wp = V3(0, 0, 1)); if ((this.nv = (this.nv || 0) - dt) < 0) { this.nv = rnd(.16, .30); this.los = W.steer(p, t); this.dr = Math.abs(t.x * p.x + t.z * p.z) / d > .995; } const D = this.dir || (this.dir = t.clone()); if (this.dr) t.set(-p.x / d, 0, -p.z / d); D.lerp(t, Math.min(1, dt * 6)); const L = Math.hypot(D.x, D.z) || 1; D.x /= L; D.z /= L;
    const w = Math.cos(this.t * .7 + this.seed) * 1.1 * wave * smooth(5, 16, d), back = p.z > -.35 * d ? .74 : 1; let x = D.x * sp * back - D.z * w, z = D.z * sp * back + D.x * w; for (const o of G0.foes) { if (o === this || o.dead || o.gone || o.lie !== undefined) continue; const a = p.x - o.g.position.x, b = p.z - o.g.position.z, q = a * a + b * b, R = this.big || o.big ? 2.1 : 1.05; if (q < R * R && q > 1e-5) { const e = Math.sqrt(q), k = (R - e) * 2.6 / e; x += a * k; z += b * k; } } p.x += x * dt; p.z += z * dt; W.push(p, wall, wall > 0); return d;
  }
  back(k) { const p = this.g.position, d = FAR(p) || 1; p.x += p.x / d * k; p.z += p.z / d * k; this.game.world.push(p, .36, !this.fly); }
  // 靠近 → 蓄力 → 扑上来。蓄力时退开，它就会扑空
  approach(dt, sp, reach) {
    const p = this.g.position, G0 = this.game; this.stT += dt; if (this.kb > 0) { this.back(this.kb * dt * 7); this.kb = Math.max(0, this.kb - dt * 3); }
    if (this.st === 'come') { const d = this.advance(dt, sp * clamp(1.25 - FAR(p) / 60, .5, 1), 1, this.fly ? .1 : .36); if (d < reach && this.los !== false) { let busy = 0; for (const o of G0.foes) if (o !== this && !o.dead && (o.st === 'wind' || o.st === 'leap')) busy++; if (busy >= 2) { this.back(Math.max(0, reach - d) * dt * 2.5); return; } /* 同时最多两只扑上来，其余在旁边等空子 */ this.st = 'wind'; this.stT = 0; G0.sfx.warn(PAN(p)); if (this.z) this.z.gape = .9; } }
    else if (this.st === 'wind') { this.wind = clamp(this.stT / .8); if (this.stT > .8) { if (FAR(p) > reach + 3) { this.st = 'come'; this.wind = 0; return; } this.st = 'leap'; this.stT = 0; this.from = p.clone(); G0.sfx.lunge(PAN(p)); } }
    else if (this.st === 'leap') { const k = this.stT / .30, F0 = this.from, d = FAR(F0) || 1; p.lerpVectors(F0, V3(F0.x / d * .98, F0.y + (this.low || 0), F0.z / d * .98), clamp(k)); if (k >= 1) { G0.struck(1, p); this.st = 'come'; this.stT = 0; this.wind = 0; this.kb = 3; } }
  }
  tick(dt) {
    this.born += dt; this.t += dt; this.u.uHit.value = Math.max(0, this.u.uHit.value - dt * 5); this.fear = Math.max(0, this.fear - dt); this.ouch = Math.max(0, this.ouch - dt); this.hitK = Math.max(0, this.hitK - dt * 4.2);
    const p = this.g.position, ox = p.x, oz = p.z; this.move(dt); this.vx = lerp(this.vx || 0, clamp(((p.x - ox) * Math.cos(this.yaw) - (p.z - oz) * Math.sin(this.yaw)) / Math.max(dt, .001), -9, 9), Math.min(1, dt * 6)); if ((this.lie === undefined || this.lie < -.3) && !this.nap) this.face(Math.min(1, dt * 5));
  }
  idle(dt) { this.t += dt; this.u.uHit.value = Math.max(0, this.u.uHit.value - dt * 5); this.hitK = Math.max(0, this.hitK - dt * 4); this.yaw += TURN(Math.atan2(-this.g.position.x, -this.g.position.z) - this.yaw) * .05; this.g.rotation.y = this.yaw; this.stand(dt); } // 标题画面：站在原地，微微晃动
  stand(dt) { this.look(dt); }
  look(dt) { if (!this.z) return; const T = this.z.T, q = Corpse.E; T[ZB.head].setFromEuler(q.set(-.55 + Math.sin(this.t * 9) * .02, Math.sin(this.t * 1.1) * .15, .2)); T[ZB.neck].setFromEuler(q.set(-.25, 0, 0)); T[ZB.jaw].setFromEuler(q.set(.35, 0, 0)); this.z.pose(dt, 5, this.gm === undefined ? 1 : this.gm); } // 被定住时，慢慢抬头看天
}

class Walker extends Foe { // 行尸：拖着一条腿，歪着头，离近了才把手伸过来
  build() { this.hp = 2; this.r = .85; this.score = 100; this.body(['a', 'b', 'c'][Walker.n = ((Walker.n || 0) + 1) % 3], rnd(1.08, 1.2)); this.o = { lean: rnd(.12, .42), limp: Math.random() < .7 ? rnd(.35, 1) : 0, roll: rnd(-.55, .55), jaw: rnd(.2, .9), side: rnd(-.22, .22), one: ['L', 'R', ''][Math.floor(rnd(3))], tw: rnd(.4, 1.4) }; this.ph = rnd(6); this.pace = rnd(.85, 1.2); if (Math.random() < .45) this.z.stut = rnd(.7, 1.3); this.rn = 0; }
  move(dt) {
    if (this.lie !== undefined && this.down(dt)) return; const G1 = this.game, dz = FAR(this.g.position); if (this.nap && this.sleep(dt, dz)) return; if (this.rn > 0) this.rn -= dt; else if (this.st === 'come' && G1.night > 0 && this.born > 1 && dz > 9 && dz < 24 && Math.random() < dt * .085 && G1.foes.filter(q => q.rn > 0).length < 2) { this.rn = rnd(1.1, 1.7); G1.sfx.shriek(PAN(this.g.position), .6); } const run = this.rn > 0 ? 1 : 0; /* 突然狂奔 */ const S = Math.sin(this.ph), sp = 3.3 * (1 + 1.5 * run) * this.game.hard * this.pace * (.62 + .55 * Math.abs(S)) * (1 - .35 * (this.fear > 0)); this.approach(dt, sp, 4.4); const p = this.g.position, w = this.wind || 0, d = FAR(p), st = this.st === 'come' ? 1 : .25; this.ph += dt * 3.3 * (1 + 1.3 * run) * this.pace * this.game.hard * 1.55 * st; this.z.gape = lerp(this.z.gape || 0, run ? .8 : w > 0 ? .9 : 0, Math.min(1, dt * 8)); p.y = -1.7 * this.s * Math.pow(1 - smooth(0, 1.3, this.born), 2);
    if (this.st === 'leap') this.z.lunge(dt, this.stT); else this.z.shamble(dt, this.ph, .52 * st + .06, { ...this.o, reach: Math.max(run, smooth(17, 9, d)), limp: this.o.limp * (1 - run), wind: w, hit: this.hitK, lean: this.o.lean + run * .35 + this.hitK * -.3, jaw: Math.max(this.o.jaw, w, run) }); this.c.set(0, 1.12 * this.s, 0);
  }
}
/* 装死：躺在路上一动不动，抽两下，再倒放似的爬起来 */
Walker.prototype.down = function (dt) {
  const G0 = this.game, p = this.g.position; if (this.lz) { if (FAR(p) < 5.2) { this.lz = 0; this.lie = 1.1; } else if (G0.night === this.nn && G0.nt > 0 && !G0.go) this.lz = 0; } else this.lie -= dt; const L = this.lie; p.y = 0; this.c.set(0, .35, 0); const tw = L < 1.1 && L > 0 ? (Math.sin(L * 60) > .55 ? .10 : 0) : 0; if (L < 1.1 && !this.cr) { this.cr = 1; G0.sfx.crackle(PAN(p)); }
  if (L > 0) { this.z.stut = 0; this.z.fall(L < 1.1 ? dt : 1, 1 - tw, this.fdr); return true; } if (!this.up) { this.up = 1; this.z.stut = 1.1; G0.sfx.crackle(PAN(p), 1); } const e = clamp(-L / 1.15); this.z.fall(dt, 1 - e, this.fdr); this.c.set(0, lerp(.35, 1.12 * this.s, e), 0); if (e >= 1) { this.lie = undefined; this.rn = 1.2; G0.sfx.shriek(PAN(p), .9); return false; } return true;
};
// 面壁的人：背对着你站着不动。走近了、照到了，才慢慢转过来
Walker.prototype.sleep = function (dt, d) { const G0 = this.game, A = G0.aim; let see = 0; if (d < 15) { const v = this.center().project(G0.cam); if (v.z < 1 && this.g.position.z < -1) for (const s of ['L', 'R']) if (A[s].show && Math.hypot((v.x * .5 + .5 - A[s].x) * 1.6, .5 - v.y * .5 - A[s].y) < .16) see = 1; } this.wk = see ? (this.wk || 0) + dt : Math.max(0, (this.wk || 0) - dt); this.born = 2; if (d < 7.5 || this.wk > .7 || this.hp < 2 || !G0.go) { this.nap = 0; this.rn = d < 9 ? 1.5 : 0; this.z.stut = 1.1; G0.sfx.crackle(PAN(this.g.position), 1); G0.sfx.shriek(PAN(this.g.position), .8); return false; } this.stand(dt); return true; };
const LIE = q => q.lie !== undefined && q.lie > -.25;
Walker.prototype.stand = function (dt) { this.ph += dt * .8; this.g.position.y = 0; this.z.shamble(dt, this.ph, .035, { ...this.o, reach: 0, wind: 0, hit: this.hitK, lean: this.o.lean * .7, jaw: this.o.jaw * .6 }); this.c.set(0, 1.12 * this.s, 0); };
Walker.prototype.hitPoints = function () { return LIE(this) ? [] : Foe.prototype.hitPoints.call(this); };
class Crawler extends Foe { // 爬尸：四肢着地，忽快忽慢，头一直抬着盯住你
  build() { this.hp = 1; this.r = .7; this.score = 120; this.gm = 2; this.body('d', rnd(1.1, 1.2)); this.ph = rnd(6); this.roll = rnd(-.6, .6); this.gate = rnd(9); this.br = Math.random() < .45; this.z.stut = this.br ? .85 : .5; }
  hitPoints() { return [{ p: this.z.at('head'), r: .30 * this.s, foe: this, k: 1 }, { p: this.z.at('spine'), r: .46 * this.s, foe: this, k: 1 }]; }
  move(dt) {
    this.gate += dt; const stop = noise1(this.gate * .9 + this.seed) > .72 && FAR(this.g.position) > 9 && this.st === 'come' ? .08 : 1; this.gs = lerp(this.gs === undefined ? 1 : this.gs, stop, Math.min(1, dt * 10)); this.approach(dt, 8.2 * this.game.hard * this.gs, 4); const w = this.wind || 0; this.ph += dt * 17 * this.gs * (this.st === 'come' ? 1 : .2); this.g.position.y = this.st === 'leap' ? Math.sin(clamp(this.stT / .3) * 3) * .7 : -1.2 * Math.pow(1 - smooth(0, .6, this.born), 2);
    if (this.st === 'leap') this.z.lunge(dt, this.stT); else this.z[this.br ? 'bridge' : 'crawl'](dt, this.ph * (this.br ? .8 : 1), w, this.hitK, { roll: this.roll }); this.c.set(0, .62 * this.s, .2); if (this.st === 'come' && (this.sk = (this.sk || 0) - dt) < 0 && FAR(this.g.position) < 24) { this.sk = rnd(.5, .8); this.game.sfx.skitter(PAN(this.g.position), smooth(26, 6, FAR(this.g.position))); } if (Math.random() < dt * 14 * this.gs) this.game.fx.spark(V3(this.g.position.x + rnd(-.4, .4), .05, this.g.position.z + rnd(-.5, .6)), V3(rnd(-1.4, 1.4), rnd(.8, 2.2), rnd(-1, 1)), CW, rnd(.015, .03), .32, 0, 9);
  }
}
const noise1 = x => { const i = Math.floor(x), f = x - i, h = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }, u = f * f * (3 - 2 * f); return h(i) + (h(i + 1) - h(i)) * u; };
class Wraith extends Foe { // 飘尸：脚尖垂着浮在半空，长发遮脸；会突然闪到旁边，再抬起头
  build() { this.hp = 1; this.r = .8; this.score = 150; this.gm = 0; this.body('e', 1.16); this.base = rnd(2.2, 5.2); this.g.position.y = this.base; this.dive = rnd(13, 19); this.bl = rnd(1, 3); this.low = -.4; this.fly = 1; }
  move(dt) {
    const p = this.g.position; this.pu = noise1(this.t * 1.3 + this.seed); this.approach(dt, 6.4 * this.game.hard * (.35 + 1.35 * this.pu * this.pu), 4.4); const d = FAR(p), c = this.game.world.city2(p, this.cv || (this.cv = V3())), h = lerp(.55, Math.min(this.base, c.z > 93.5 ? 1.9 : 9), smooth(5, this.dive + 6, d)); if (this.st !== 'leap') p.y += (h + Math.sin(this.t * 1.3) * .22 - p.y) * Math.min(1, dt * 2); this.bl -= dt; this.blk = Math.max(0, (this.blk || 0) - dt);
    if (this.bl < 0 && this.st === 'come' && d > 7) { this.bl = rnd(1.2, 3.6); this.blk = .11; { const s = (Math.random() < .5 ? -1 : 1) * rnd(1, 2) / d; const x = p.x; p.x += -p.z * s; p.z += x * s; this.game.world.push(p, .1, false); } this.gp = 1; if (d < 26) this.game.sfx.whisper(PAN(p)); } this.z.m.visible = !(this.blk > .03 && Math.sin(this.blk * 160) > -.2); this.gp = Math.max(0, (this.gp || 0) - dt * .8); const w = this.wind || 0;
    if (this.st === 'leap') this.z.lunge(dt, this.stT); else this.z.hang(dt, w, this.hitK, { gape: Math.max(this.gp, w, smooth(12, 7, d) * .9), reach: smooth(14, 8, d), fly: this.pu }); this.c.set(0, 1.0 * this.s, 0); if (Math.random() < dt * 9) this.game.fx.spark(V3(p.x + rnd(-.25, .25), p.y + .1, p.z), V3(0, -.4, 0), CD, .02, .8, 0, 9);
  }
}
Wraith.prototype.stand = function (dt) { this.g.position.y = 3.4 + Math.sin(this.t * .8) * .25; this.z.hang(dt, 0, this.hitK, { gape: .25, reach: 0, fly: 0 }); this.c.set(0, 1.0 * this.s, 0); };
const rubble = () => cache('rub', () => { const l = []; for (let i = 0; i < 5; i++) { const g = new THREE.IcosahedronGeometry(rnd(.18, .34), 3), p = g.attributes.position; const s = rnd(9); for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), n = .66 + .34 * noise1((x * 9 + y * 5 + z * 7) * 1.4 + s) + .22 * noise1((x * 17 - y * 23 + z * 11) * 1.6 + s) + .10 * noise1((x - y + z) * 60 + s); p.setXYZ(k, x * n, y * n * .8, z * n); } g.computeVertexNormals(); l.push(paint(at(g, rnd(-.2, .2), rnd(-.14, .14), rnd(-.2, .2), rnd(3), rnd(3), 0), ['#5d605c', '#4a4c49', '#6a6761'][i % 3])); } for (let i = 0; i < 4; i++) l.push(paint(at(cyl(.014, .014, rnd(.6, 1), 5), rnd(-.12, .12), rnd(-.1, .1), 0, rnd(3), rnd(3), rnd(3)), '#4a2a1c')); return merge(l); });
class Brute extends Foe { // 巨尸：三米多高，每一步整条街都震，从地上掰下水泥块砸过来
  build() { this.hp = 9; this.r = 1.5; this.big = true; this.score = 500; this.body('f', 1.95); this.thr = 2.6; this.hold = rnd(12, 15); this.ph = 0; this.rk = new THREE.Mesh(rubble(), solid(.95)); this.rk.scale.setScalar(.42); this.z.g.add(this.rk); }
  hitPoints() { return [{ p: this.z.at('head').add(V3(0, .1 * this.s, 0)), r: .26 * this.s, foe: this, k: 1.6 }, { p: this.z.at('chest'), r: .50 * this.s, foe: this, k: 1 }, { p: this.z.at('hips'), r: .46 * this.s, foe: this, k: .9 }]; }
  move(dt) {
    const p = this.g.position, G0 = this.game, D0 = FAR(p), go = D0 > this.hold || this.los === false; this.W = lerp(this.W || 0, go ? 1 : 0, Math.min(1, dt * 3)); if (this.kb > 0) { this.back(this.kb * dt * 1.6); this.kb = Math.max(0, this.kb - dt * 3); } const S0 = Math.sin(this.ph); this.ph += dt * 3.5 * (.15 + .85 * this.W); const S = Math.sin(this.ph); this.advance(dt, go ? 3.2 * G0.hard * (.4 + 1.1 * Math.abs(S)) : 0, 0, .9); p.y = -3.4 * Math.pow(1 - smooth(0, 1.5, this.born), 2);
    if (this.W > .5 && Math.sign(S) !== Math.sign(S0)) { G0.shake = Math.max(G0.shake, .22 * smooth(50, 14, D0)); G0.sfx.stomp(PAN(p), smooth(50, 12, D0)); for (let i = 0; i < 8; i++) G0.fx.spark(V3(p.x + rnd(-1, 1), .05, p.z + .5), V3(rnd(-3, 3), rnd(1, 3.2), rnd(-1, 2)), CW, .03, .4, 0, 10); }
    this.thr -= dt; if ((this.los === false || D0 > 30) && this.thr < 1.1) this.thr = 1.1; const w = clamp(1 - this.thr / 1.05); this.sp = Math.max(0, (this.sp || 0) - dt * 2.4); if (this.thr < 0) { this.thr = rnd(2.3, 3.3) / G0.hard; this.sp = 1; G0.shootAt(this.z.at('handR').lerp(this.z.at('handL'), .5).add(V3(0, .3, .6)), 'can', 11.5 * G0.hard); } this.rk.visible = w > .25;
    this.z.shamble(dt, this.ph, .40 * this.W + .03, { lean: .22 + this.sp * .75 - w * .25, limp: .25, roll: .12, jaw: .35 + w * .6 + this.hitK * .4, side: 0, reach: this.sp > .1 ? 1 : .12, wind: this.sp > .25 ? 0 : w, hit: this.hitK * .4, tw: .3, k: this.sp > .1 ? 26 : 9 });
    if (this.rk.visible) { const a = this.z.W[ZB.handL].p, b = this.z.W[ZB.handR].p; this.rk.position.copy(a).lerp(b, .5).add(V3(0, .16, .05)); this.rk.rotation.set(1, this.t, 0); } this.c.set(0, 1.15 * this.s, .1);
  }
  look(dt) { this.rk.visible = false; super.look(dt); }
}
class Master extends Foe { // 首领：站长。最后一班车开走后还守在站台上的人，如今有三层楼高
  build() {
    this.boss = true; this.big = true; this.hp = 130; this.r = 2.6; this.score = 5000; this.body('s', 4.3); this.mode = 'intro'; this.mt = 0; this.spit = 3; this.ph = 0; this.game.world.local(3, 69.5, this.g.position); this.g.position.y = -7.5; const K = '#15181c', e = this.z.G.e[0], h = this.z.J[4]; this.capO = V3(0, e.y - h.y + .062, e.z - h.z - .088); // 大檐帽
    this.sm = solid(.92, 1); Object.assign(this.sm.uniforms, this.u); this.cap = new THREE.Group(); this.cap.matrixAutoUpdate = false; const cg = new THREE.Mesh(cache('cap', () => merge([paint(at(cyl(.098, .094, .042, 28), 0, .012, 0, 0, 0, 0, 1, 1, 1.18), '#5a1512'), paint(at(cyl(.135, .10, .040, 28), 0, .052, .004, -.10, 0, 0, 1, 1, 1.12), K), paint(at(new THREE.SphereGeometry(.134, 28, 10, 0, 7, 0, 1.57), 0, .070, .004, -.10, 0, 0, 1, .26, 1.12), K), paint(at(new THREE.SphereGeometry(.112, 24, 8, 0, 3.1416, 1.25, .5), 0, .018, .052, .18, 0, 0, 1, .8, 1), '#07080a'), paint(at(cyl(.016, .016, .008, 12), 0, .034, .118, 1.45), '#a8842c')])), this.sm); this.cap.add(cg); this.z.g.add(this.cap);
  }
  hitPoints() { return [{ p: this.z.at('head').add(V3(0, .1 * this.s, 0)), r: .30 * this.s, foe: this, k: 1.5 }, { p: this.z.at('chest'), r: .44 * this.s, foe: this, k: .9 }, { p: this.z.at('hips'), r: .36 * this.s, foe: this, k: .7 }]; }
  hurt(n, p, vio) {
    if (this.dead || n < 999 && this.mode === 'intro' && this.mt < 1.5) return; this.hp -= n; this.u.uHit.value = .7; this.hitK = Math.max(this.hitK, .55); const G0 = this.game;
    if (this.mode === 'aim' || this.mode === 'charge') { this.stagger = (this.stagger || 0) + n; if (this.stagger >= 9) { const c = this.z.at('head'); this.mode = 'pass'; this.mt = 0; this.stagger = 0; this.hp -= 4; this.hitK = 1; G0.say('打断了！'); G0.sfx.roar(1.2, 0); G0.sfx.block(); G0.shake = .7; G0.shock(c, .07); G0.fx.puff(c, '#7a1a0c', 4, 1.1); G0.fx.burst(c, '#c23a16', 50, 12); this.splat(c, 40); } }
    if (vio) this.u.uVio.value = 1; G0.fx.shards(p || this.center(), this.pal, 5, 5, vio); this.splat(p || this.center(), 4); if (this.hp <= 0) { this.dead = false; this.die(vio); G0.fx.ring(this.center(), '#c23a16', 14); }
  }
  move(dt) {
    const p = this.g.position, G0 = this.game, H = G0.hard, W0 = G0.world; this.mt += dt; if (this.u.uVio.value) this.u.uVio.value = Math.max(0, this.u.uVio.value - dt); const m = this.mode, d0 = FAR(p) || 1, ux = p.x / d0, uz = p.z / d0, ring = (R, a = 0) => { const c = Math.cos(a), s = Math.sin(a); return V3((ux * c - uz * s) * R, 0, (ux * s + uz * c) * R); }; let T = V3(), sp = 5, w = 0, reach = .1, lean = .18, k = 8, jaw = .3; this.los = true; this.or = this.or || 1;
    if (m === 'intro') { T.copy(ring(17)); p.y = -7.5 * Math.pow(1 - smooth(.2, 2.6, this.mt), 1.6); sp = this.mt > 2 ? 5 : 0; w = smooth(2.6, 3.2, this.mt) * (1 - smooth(4, 4.6, this.mt)); jaw = w; if (this.mt > 2.7 && !this.rr) { this.rr = 1; G0.sfx.roar(1.6, 0); G0.shake = .6; } if (this.mt > 4.8) { this.mode = 'roam'; this.mt = 0; } }
    else if (m === 'roam') { T.copy(ring(16 + Math.sin(this.t * .6) * 2.5, this.or * .42)); sp = 5; this.spit -= dt; const q = clamp(1 - this.spit / .8); w = q; this.sp = Math.max(0, (this.sp || 0) - dt * 2.4); if (this.sp > .1) { reach = 1; lean += this.sp * .5; w = 0; k = 22; } if (this.spit < 0) { this.spit = 2.0 / H; this.sp = 1; G0.shootAt(this.z.at('handR').lerp(this.z.at('handL'), .5).add(V3(0, .2, 0)), 'can', 13 * H); }
      if (this.mt > 4 && !this.sum) { this.sum = 1; if (G0.foes.length < 7) { G0.sfx.roar(1.2, 0); for (let i = 0; i < 2; i++) G0.spawn('hound'); } } if (this.mt > 9) { this.mode = 'aim'; this.mt = 0; this.stagger = 0; this.sum = 0; G0.say('站长要冲过来了：打它的头，或者躲开！'); G0.sfx.horn(); } }
    else if (m === 'aim') { T.copy(ring(15)); sp = 5; w = smooth(.2, 1, this.mt); jaw = 1; if (this.mt > 2) { this.mode = 'charge'; this.mt = 0; this.hitd = 0; this.E = ring(-9); G0.sfx.roar(1.6, PAN(p)); } }
    else if (m === 'charge') { T.copy(this.E); sp = 15 * H; reach = 1; lean = .75; k = 18; jaw = 1; if (d0 < 3.5 && !this.hitd) { this.hitd = 1; G0.struck(1, p); this.mode = 'pass'; this.mt = 0; } else if (this.mt > 2.6 || Math.hypot(this.E.x - p.x, this.E.z - p.z) < 2.6 || this.mt > .5 && this.stuck) { if (!this.hitd) G0.say('躲开了！'); this.mode = 'pass'; this.mt = 0; } }
    else { T.copy(ring(17)); sp = 9; lean = -.05; if (this.mt > 2.2) { this.mode = 'roam'; this.mt = 0; } }
    { const c = W0.city2(T, V3()), x = clamp(c.x, -13.5, 13.5), z = clamp(c.z, 65.5, 89.5); this.stuck = m === 'charge' && Math.hypot(c.x - x, c.z - z) > .5 && Math.hypot(T.x - p.x, T.z - p.z) < 14 && W0.local(x, z, V3()).distanceTo(V3(p.x, 0, p.z)) < 2.4; if (m === 'roam' && Math.hypot(c.x - x, c.z - z) > 3 && (this.oc = (this.oc || 0) - dt) < 0) { this.or *= -1; this.oc = 2.5; } W0.local(x, z, T); }
    if (m !== 'intro') p.y = 0; const to = T.sub(p); to.y = 0; const L = to.length(), v = Math.min(sp, L * 2.2); this.v = lerp(this.v || 0, v, Math.min(1, dt * 3)); if (L > .05) p.addScaledVector(to.divideScalar(L), this.v * dt * (.55 + .7 * Math.abs(Math.sin(this.ph)))); const S0 = Math.sin(this.ph); this.ph += dt * (this.v * .42 + .25) * (m === 'charge' ? 1.35 : 1.25); const A = clamp(this.v / 9, 0, .62);
    if (this.v > 1.5 && Math.sign(Math.sin(this.ph)) !== Math.sign(S0)) { G0.shake = Math.max(G0.shake, .30); G0.sfx.stomp(PAN(p), 1.2); for (let i = 0; i < 16; i++) G0.fx.spark(V3(p.x + rnd(-1.6, 1.6), .05, p.z + 1), V3(rnd(-5, 5), rnd(1, 5), rnd(-1, 3)), CW, .05, .5, 0, 10); }
    this.z.shamble(dt, this.ph, A, { lean, limp: .5, roll: .22, jaw: Math.max(jaw, this.hitK * .6), side: .05, reach, wind: w, hit: this.hitK * .35, tw: .5, k }); this.cap.matrix.compose(this.z.W[ZB.head].p, this.z.W[ZB.head].q, Corpse.O).multiply(Corpse.X.makeTranslation(this.capO.x, this.capO.y, this.capO.z)); this.cap.matrixWorldNeedsUpdate = true; this.c.set(0, 1.18 * this.s, .3);
  }
  ash(dt) { const r = super.ash(dt); this.cap.matrix.compose(this.z.W[ZB.head].p, this.z.W[ZB.head].q, Corpse.O).multiply(Corpse.X.makeTranslation(this.capO.x, this.capO.y, this.capO.z)); this.cap.matrixWorldNeedsUpdate = true; return r; }
}
class Lurker extends Foe { // 突脸：从画面左右边缘猛地扑到眼前。指住它 0.3 秒就能烧退，来不及就被咬
  constructor(game, side) { super(game, 'lurk', side * 3, -2); this.side = side; this.born = 1; this.HT = V3(); this.tick(.001); }
  build() { this.hp = 1; this.r = .55; this.score = 200; this.lurk = 1; this.body(['e', 'a', 'b', 'e', 'c'][Lurker.n = ((Lurker.n || 0) + 1) % 5], 1.12); this.k = 0; }
  tick0() { }
  hitPoints() { const p = this.z.at('head'); return [{ p, r: .20, foe: this, k: 1 }, { p: p.clone().add(V3(0, -.32, -.05)), r: .26, foe: this, k: 1 }]; }
  tick(dt) {
    const G0 = this.game, t = this.t = (this.t || 0) + dt, c = G0.cam, s = this.side, L = Lurker.LIFE / Math.sqrt(G0.hard), ex = Math.tan(c.fov * Math.PI / 360) * c.aspect; this.age = (this.age || 0) + dt; this.u.uHit.value = Math.max(0, this.u.uHit.value - dt * 5); const a = this.age, inn = 1 - Math.pow(1 - clamp(a / .20), 3), press = smooth(.25, L, a), over = Math.exp(-Math.max(0, a - .16) * 9) * Math.sin(Math.max(0, a - .16) * 30) * .10;
    const D = lerp(.92, .50, press), X = Math.min(.46 * ex, .52); this.HT.set(lerp(ex * 1.25 + .5, X * D - over, inn) * s, 1.845 + D * .05 + Math.sin(a * 21) * .012 + (1 - inn) * -.25, -lerp(1.5, D, inn)); this.HT.x += Math.sin(a * 37) * .010; this.yaw = Math.atan2(-this.HT.x, -this.HT.z) - s * .10; this.g.rotation.set(0, this.yaw, 0); this.z.claw(dt, a, press, s); this.g.updateMatrixWorld(true); const h = this.z.at('head').add(V3(0, .08, 0)); this.g.position.add(this.HT.clone().sub(h)); this.c.set(0, 1.45, 0); if (Math.random() < dt * 30) G0.fx.spark(this.HT.clone().add(V3(rnd(-.05, .05), -.12, .06)), V3(rnd(-.3, .3), rnd(-.2, .3), rnd(.2, .8)), CB, rnd(.004, .012), .5, 0, 6);
    if (a > L && !this.bit) { this.bit = 1; G0.bitten(this); } if (this.bit) { this.age += dt * 2; }
  }
  look(dt) { this.t += dt; this.z.claw(dt, this.t, 1, this.side); }
}
Lurker.LIFE = 1.75;
/* 一直在看你的人：又高又瘦，长发，站在灯下。你一看她，灯就闪，人就没了 */
class Watcher {
  constructor(game) { this.game = game; this.u = { uHit: { value: 0 }, uVio: { value: 0 }, uKeep: { value: .92 } }; this.g = new THREE.Group(); game.scene.add(this.g); this.z = new Corpse(this, 'e', 1); this.z.u.uSh.value = .93; this.z.u.uEy.value = 1; this.g.visible = false; this.g.scale.set(.92, 1.44, .92); this.on = 0; this.wait = 14; this.n = 0; }
  hide() { this.on = 0; this.g.visible = false; this.wait = rnd(13, 22); }
  show(near) {
    const G0 = this.game, v = V3(), A = G0.aim.R.show ? G0.aim.R : G0.aim.L.show ? G0.aim.L : { x: .5, y: .5 }; let s = null; for (let i = 0; i < 14 && !s; i++) { const q = G0.world.spot(near ? 8 : 14, near ? 14 : 27, 'see'); if (!q) return false; v.set(q.x, 2, q.z).project(G0.cam); const x = v.x * .5 + .5, y = .5 - v.y * .5; if (x > .06 && x < .94 && Math.hypot(x - A.x, (y - A.y) * .6) > .16 && Math.abs(x - (this.lx || -1)) > .05) s = q; } if (!s) return false;
    this.n++; this.g.position.copy(s); this.sd = Math.random() < .5 ? -1 : 1; this.on = rnd(8, 12); this.see = 0; this.g.visible = true; this.g.rotation.y = Math.atan2(-s.x, -s.z); this.z.first = 1; this.z.stare(1, 0, this.sd); this.lx = v.x * .5 + .5; return true; }
  tick(raw, quiet) {
    if (!this.on) { if (!quiet) this.wait -= raw; if (this.wait < 0 && !quiet && !this.show()) this.wait = 2; return; } const G0 = this.game; this.on -= raw; this.z.stare(raw, this.on, this.sd); const v = this.z.at('head').project(G0.cam), x = v.x * .5 + .5, y = .5 - v.y * .5; for (const s of ['L', 'R']) { const A = G0.aim[s]; if (A.show && Math.hypot((x - A.x) * G0.W / G0.H, y - A.y) < .13) this.see += raw * 1.6; } this.see = Math.max(0, this.see - raw * .6);
    if (this.see > .42) { this.hide(); G0.dim = 1; G0.sfx.gone(clamp((x - .5) * 2, -1, 1)); G0.city.omen('見ている'); } else if (this.on <= 0 || FAR(this.g.position) < 6) { this.hide(); G0.dim = .8; } this.g.rotation.y = Math.atan2(-this.g.position.x, -this.g.position.z);
  }
}
const FOES = { jelly: Walker, hound: Crawler, crow: Wraith, vendor: Brute, train: Master };
