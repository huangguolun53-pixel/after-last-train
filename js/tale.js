/* 剧情：小巷和旧公寓里发生的事，还有散落在路上的纸条。
   每件事都是一小段脚本（生成器），yield 多少就等多少秒；放大招、熄灯、贴脸的时候整段停住，完了再接着演 */
const NOTES = [
  { n: '巷口', p: [-9.26, 1.45, 16.2], r: -Math.PI / 2, t: '末班车开走以后，广播又响了。它说：请还没上车的人排好队。队伍里，一直少一个人。' },
  { n: '天井', p: [-23.36, 1.10, 34.6], r: Math.PI / 2, t: '井是十年前封上的。昨晚我听见里面有人在数数，数到你的名字就停了。' },
  { n: '商店街', p: [4.52, 1.45, 39.6], r: -Math.PI / 2, t: '它们不是死了。那年冬天，它们在站台上等一班不会来的车，等到忘了自己是谁。' },
  { n: '公寓信箱', p: [12.2, 1.45, 45.56], r: Math.PI, t: '一〇四室没有住人，可里面有个孩子在玩球。红皮球滚到你脚边的话，就跟着它走。它不会害你。' },
  { n: '公寓尽头', p: [12.85, 1.45, 60.6], r: Math.PI / 2, t: '不要回应脚步声，也不要数走廊的灯。少的那一盏，是它站的地方。' },
  { n: '检票口', p: [-4.18, 1.45, 99.5], r: Math.PI / 2, t: '站长没有走。他手里有一张名单，四十四个名字，划掉了四十三个。' }
];
class Tale {
  constructor(game) {
    this.G = game; const S = game.city.south; this.T = S.tale; this.lid = S.wlid; this.lid0 = this.lid.position.clone(); this.nm = this.paper(NOTES);
    this.crowdInit(); this.reset();
  }
  paper(notes) { const game = this.G, S = game.city.south; return notes.map((q, i) => { // 贴在墙上的一张纸
      const c = document.createElement('canvas'); c.width = 128; c.height = 168; const x = c.getContext('2d'); x.fillStyle = '#d8cfb4'; x.fillRect(0, 0, 128, 168); for (let k = 0; k < 40; k++) { x.fillStyle = `rgba(${90 + rnd(40)},${70 + rnd(30)},40,${rnd(.03, .12)})`; x.beginPath(); x.arc(rnd(128), rnd(168), rnd(4, 30), 0, 7); x.fill(); } x.strokeStyle = '#1b1713'; x.lineWidth = 2.2; for (let l = 0; l < 6; l++) { const y = 34 + l * 19; x.beginPath(); x.moveTo(16, y); for (let a = 16; a < (l === 5 ? 60 : 110); a += 4) x.lineTo(a, y + rnd(-5, 5)); x.stroke(); } x.fillStyle = 'rgba(92,8,4,.8)'; x.beginPath(); x.arc(104, 146, 13, 0, 7); x.fill();
      const U = { tN: { value: new THREE.CanvasTexture(c) } }, m = new THREE.Mesh(new THREE.PlaneGeometry(.25, .33), mat({ side: THREE.DoubleSide, uniforms: U, vertexShader: `varying vec2 vU;varying vec3 vW,vN;void main(){vU=uv;vec3 p=position;p.z+=.018*sin(uv.y*3.1+uTime*1.3)*(1.-uv.y);vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `uniform sampler2D tN;varying vec2 vU;varying vec3 vW,vN;void main(){vec3 a=texture2D(tN,vU).rgb;a*=a;vec3 n=normalize(vN),l;if(dot(n,cameraPosition-vW)<0.)n=-n;float k=torchK(vW,l);vec3 c=a*(AMB(n)*1.5+street(vW,n)+TORCH*k*max(dot(n,l),0.)*.9);c+=a*vec3(.62,.50,.30)*(.20+.16*sin(uTime*2.6));gl_FragColor=vec4(world(c,vW,0.),1.);}` })); /* 自己微微发亮，远远就能看见 */ m.position.set(...q.p); if (q.p[0] > 200) { const K = q.p[0] > 800 ? game.k4 : q.p[0] > 500 ? game.k3 : game.k2; m.position.x -= K.U; m.rotation.y = q.r; m.rotation.z = rnd(-.10, .10); K.root2.add(m); return m; } m.rotation.y = q.r; m.rotation.z = rnd(-.10, .10); (S.zones[q.g || ['lane', 'lane', '', 'flat', 'flat', ''][i]] || game.city.root).add(m); return m; }); }
  reset() {
    const T = this.T, W = this.G.watch; this.run = []; this.did = {}; this.got = 0; this.k = 1; this.slow = 1; this.ghost = null; this.back = null; this.e = { n: 0, on: 0, idle: 0, s: 0 }; this.wall = []; this.nm.forEach(m => { m.visible = true; }); for (const d of [...T.doors, ...T.fd]) { d.a = d.to = d.sh = 0; d.v = 9; d.leaf.rotation.y = 0; } this.lid.position.copy(this.lid0); this.lid.rotation.set(0, 0, 0); T.ball.m.visible = false; T.win.forEach(w => { w.m.visible = false; w.U.uOn.value = w.U.uF.value = 0; }); T.tv.U.uOn.value = T.tv.U.uMsg.value = 0; this.tv = 0; if (T.tvL) T.tvL.off = true; T.tubes.forEach((_, i) => this.lamp(i, 1)); if (W) this.free(); this.crowdOff(); for (const l of this.G.city.lights) if (l.o0 !== undefined) { l.off = l.o0; delete l.o0; } this.blind = this.near = this.ride = this.train = 0; this.creep = 0; this.seat = null; this.rl = undefined; if (T.beds) for (const b of T.beds) { b.m.scale.y = 1; b.m.position.y = 0; } if (T.chair) { const C = T.chair; C.m.position.set(C.x, 0, C.z); C.m.rotation.y = C.r; } for (const e of [T.e1, T.e2]) if (e) { e.set(1); e.on(1); } if (T.e1) { T.e1.show('B4'); T.e2.show('1'); } { const S = this.G.city.south; if (S.ghost) { S.ghost.visible = false; S.ghostL.off = true; } } if (this.hum) this.hum.g.setTargetAtTime(0, this.G.sfx.c.currentTime, .05); if (this.st) this.st.g.setTargetAtTime(0, this.G.sfx.c.currentTime, .05); $('note').classList.remove('go');
  }
  /* ---- 小工具 ---- */
  once(k) { return this.did[k] ? false : this.did[k] = 1; }
  play(g) { this.run.push({ g, w: 0 }); }
  at(x, z) { return this.G.world.local(x, z, V3()); }
  pan(x, z) { return PAN(this.at(x, z)); }
  d(x, z) { const P = this.G.world.P; return Math.hypot(P.x - x, P.z - z); }
  vol(x, z, r = 16) { return smooth(r, 1.5, this.d(x, z)); }
  lamp(i, on) { const q = this.T.tubes[i]; q.on = on; q.l.off = !on; this.G.city.lampE(q.m, on ? 7 : 0); }
  all(on) { this.T.tubes.forEach((_, i) => this.lamp(i, on)); }
  // 借那个“一直在看你的人”用一下：站在城市坐标 (x,z)，看着玩家
  stand(x, z, sx = 1, sy = 1.14, fix) { const W = this.G.watch; W.mode = ''; W.g.rotation.set(0, 0, 0); W.veil.u.uPt.value = 0; W.hold = 1; W.on = 0; W.g.visible = true; W.g.scale.set(sx, sy, sx); this.w = { x, z, fix }; W.z.first = 1; this.pose(.001); }
  pose(raw) { const W = this.G.watch, q = this.w; if (!W.hold || !q) return; this.G.world.local(q.x, q.z, W.g.position); W.g.rotation.y = q.fix !== undefined ? q.fix - this.G.world.yaw : Math.atan2(-W.g.position.x, -W.g.position.z); W.z.stare(raw, this.G.t, W.sd || 1); W.sway(raw); }
  free() { const W = this.G.watch; W.hold = 0; W.g.scale.set(.92, 1.44, .92); W.hide(); this.w = null; }
  slam(d, vol = 1) { d.to = 0; d.v = 34; this.G.sfx.play('slam', { v: 1.0 * vol, pan: this.pan(d.x, d.z), r: 1.15, rv: .3 }); this.G.shake = Math.max(this.G.shake, .5); }
  foe(type, x, z, vf = '', opt = {}) { const G0 = this.G; G0.vf = vf; const f = new FOES[type](G0, type, 0, -20, G0.hard); G0.vf = undefined; G0.world.local(x, z, f.g.position); f.born = 2; f.g.rotation.y = f.yaw = Math.atan2(-f.g.position.x, -f.g.position.z); Object.assign(f, opt); G0.foes.push(f); return f; }
  face(f, dx, dz) { f.g.rotation.y = f.yaw = Math.atan2(dx, dz) - this.G.world.yaw; }
  /* ---- 每帧 ---- */
  tick(raw, off) {
    const G0 = this.G, W = G0.world, P = W.P, x = P.x, z = P.z, r = LANE.at(x, z), go = !!G0.go; if (off) return this.tvs(raw, ''); const busy = !this.near && !!(G0.bo || G0.lurk || G0.pre > 0 || G0.ult || G0.dom || G0.tem || G0.sea || G0.vo || G0.out), awake = G0.foes.some(f => !f.dead && !f.nap && !LIE(f) && !(f.hold > 5) && FAR(f.g.position) < 13);
    // 空无一人的地方，人会不自觉放慢脚步；一旦有东西追上来就跑
    const s = this.ride ? .30 : go && this.creep ? this.creep : go && !awake && (r === 'lane' || r === 'flat') ? .74 : go && !awake && (DEEP.is(r) || r === 'apt' || r === 'off') ? .84 : 1; this.slow = lerp(this.slow, s, 1 - Math.exp(-raw * (s > this.slow ? 6 : s < .3 ? 9 : 2)));
    if (go && (r === 'lane' || r === 'flat' || r === 'apt' || r === 'off' || DEEP.is(r)) || this.ride) { G0.vc = Math.max(G0.vc || 0, 8); G0.tc = Math.max(G0.tc || 0, 6); G0.sq = []; } // 这里的惊吓由剧情安排，别的先等等
    this.doors(raw); this.notes(raw); this.tvs(raw, r); if (this.w) this.pose(raw); if (busy) return;
    if (go) { if (r === 'lane') this.lane(x, z, raw); else if (r === 'flat') this.flat(x, z); else if (r === 'car' && G0.go.i === 4) this.car(x, z); else if (r === 'tube' && G0.go.i === 5) this.tubeGo(x, z); else if (r === 'ward' || r === 'lift' && z > 200) { if (r === 'lift' && G0.go.i === LAST && z < 219.3 && this.once('lift')) this.play(this.lift()); else if (r === 'ward') this.wardGo(x, z); } }
    if (!go && r !== 'flat' && G0.night === 4 && this.seat) { for (const f of this.seat) if (!f.dead) { f.hold = f.sit = 0; f.rn = 1; } this.seat = null; } if (!go && G0.night === 6 && this.wall.length && G0.nt > .2) { for (const f of this.wall) { f.hold = 0; f.rn = rnd(.5, 1.4); } this.wall = []; } if (!go && G0.night === 5 && r === 'tube' && !this.train) { this.rl = this.rl === undefined ? 11 : this.rl - raw; if (this.rl < 0) { this.rl = rnd(24, 32); this.play(this.rail(this.once('r1'))); } }
    for (const q of [...this.run]) { q.w -= raw; for (let i = 0; q.w <= 0 && i < 20; i++) { const v = q.g.next(); if (v.done) { this.run.splice(this.run.indexOf(q), 1); break; } q.w += v.value; if (!v.value) { q.w = .0001; break; } } if (G0.lurk) break; }
    this.wall = this.wall.filter(f => !f.dead && !f.gone);
  }
  doors(raw) { for (const d of [...this.T.doors, ...this.T.fd]) { if (d.a === d.to && !d.sh) continue; d.a = Math.abs(d.to - d.a) < .004 ? d.to : lerp(d.a, d.to, 1 - Math.exp(-raw * d.v)); d.sh = Math.max(0, d.sh - raw * 3.2); d.leaf.rotation.y = -d.a - Math.abs(Math.sin(d.sh * 34)) * d.sh * d.sh * .055; } }
  notes(raw) { const P = this.G.world.P; NOTES.forEach((q, i) => { const m = this.nm[i]; if (!m.visible || Math.hypot(P.x - q.p[0], P.z - q.p[2]) > 2.5) return; m.visible = false; this.got++; this.G.sfx.play('page', { v: .8 }); $('ntH').textContent = q.n + '的纸条'; $('ntN').textContent = this.got + ' / ' + NOTES.length; $('ntP').textContent = q.t; const e = $('note'); e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); if (i === 1) this.did.n2 = 1; }); }
  tvs(raw, r) { const T = this.T.tv, S = this.G.sfx; if (!this.tv && !this.st) return; if (!this.st && S.c && S.B.tvs) this.st = S.lp('tvs', 2.4); if (this.st) this.st.g.setTargetAtTime(this.tv && r === 'lane' ? .34 * smooth(17, 1.2, this.d(T.x, T.z)) * (S.scene === 'pause' ? 0 : 1) : 0, S.c.currentTime, .08); }
  /* ================= 雨宿小巷 ================= */
  lane(x, z, raw) {
    const G0 = this.G, T = this.T, first = G0.go.i <= 1; if (!first) return;
    if (this.once('in')) { G0.say('这条巷子里一个人也没有'); G0.sfx.play('scrape', { v: .30, pan: .3, lp: 900, rv: .5 }); this.e.on = 1; if (T.tvL) T.tvL.off = true; }
    if (this.e.on) this.echo(x, z, raw);
    if (z > 13.2 && x > -13 && this.once('w0')) this.play(this.window(0)); if (z > 14.5 && x > -13 && this.once('cn')) this.play(this.corner());
    if (x < -14.2 && this.once('tv')) this.play(this.telly()); if (x < -17.8 && z < 37 && this.d(T.tv.x, T.tv.z) < 3.3 && this.once('msg')) this.play(this.message());
    if (x < -17.8 && z > 30 && (this.did.n2 || z > 31.6) && z < 40 && this.once('well')) this.play(this.well()); if (z > 32.5 && x < -17.8 && this.once('w1')) this.play(this.window(1));
    if (x < -18 && z > 38.8 && this.once('d0')) this.play(this.pound(0)); if (x < -18 && z > 42.4 && this.once('d1')) this.play(this.pound(1)); if (x < -18 && z > 45.2 && this.once('d2')) this.play(this.burst()); if (z > 46.8 && x > -17.4 && this.did.d2 && this.once('swarm')) this.play(this.swarm());
    if (this.back) { const b = this.back; b.t += raw; if (Math.abs(TURN(G0.world.yaw - b.y)) > .85) { const q = Math.sign(TURN(G0.world.yaw - b.y)); this.back = null; G0.boo(q, Math.random() < .5); } else if (b.t > 6) { this.back = null; G0.sfx.whisper(0); G0.dim = 1; } }
  }
  // 身后有另一个人的脚步：你走它走，你停下，它多走了两步
  echo(x, z, raw) {
    const G0 = this.G, e = this.e, W = G0.world; if (G0.bn2 !== e.s) { e.s = G0.bn2; if (G0.pace > .15) { e.n++; if (e.n > 3) G0.sfx.play('stw', { v: Math.min(.30, .09 + e.n * .018), pan: rnd(-.2, .2), at: .30, r: .84, lp: 1700, rv: .45, j: .05 }); } } e.idle = G0.pace < .08 ? e.idle + raw : 0; const c = Math.sin(W.yaw), n = Math.cos(W.yaw); this.ghost = e.n > 3 ? { x: W.P.x + c * 4.5, z: W.P.z + n * 4.5 } : null; /* 小地图上，你身后多出一个点 */
    if (e.n > 6 && e.idle > .30 || x < -16.5) { e.on = 0; this.play(this.steps(x < -16.5)); }
  }
  *steps(run) { const S = this.G.sfx; for (let i = 0; i < (run ? 5 : 2); i++) { yield run ? .17 : .42; S.play('stw', { v: .34, r: .84, lp: 2200, rv: .4, pan: rnd(-.15, .15), j: .05 }); } yield .9; S.play('whisper', { v: .8, pan: 0, r: .85 }); this.ghost = null; this.G.dim = .9; }
  *window(i) { const w = this.T.win[i], S = this.G.sfx, p = () => this.pan(w.x, w.z); w.m.visible = true; w.U.uOn.value = 1; S.play('flick', { v: .4, pan: p() }); yield i ? .5 : .75; w.U.uF.value = 1; S.play('creep', { v: .5, pan: p(), r: .9 }); yield i ? 2.6 : 1.5; w.U.uOn.value = 0; S.play('tick', { v: .5, pan: p(), r: .6 }); w.m.visible = false; }
  *corner() { // 巷子尽头站着一个人，走近了就横着滑进拐角
    if (this.d(-11.5, 28.9) < 7) return; this.stand(-11.5, 28.9, .9, 1.28); for (let t = 0; t < 9 && this.d(-11.5, 28.9) > 8.2; t += .05) yield .05; this.G.sfx.play('creep', { v: .9, pan: this.pan(-12, 29) }); for (let i = 0; i <= 16; i++) { this.w.x = lerp(-11.5, -14.6, Math.pow(i / 16, 1.6)); yield .034; } this.free(); this.G.dim = .7;
  }
  *telly() { const U = this.T.tv.U, S = this.G.sfx; yield .6; for (let i = 0; i < 5; i++) { U.uOn.value = i % 2 ? 0 : 1; if (this.T.tvL) this.T.tvL.off = !!(i % 2); yield .07 + i * .02; } U.uOn.value = 1; if (this.T.tvL) this.T.tvL.off = false; this.tv = 1; S.play('tick', { v: .7, r: .7, pan: this.pan(this.T.tv.x, this.T.tv.z) }); }
  *message() { const U = this.T.tv.U, G0 = this.G; yield .35; U.uMsg.value = 1; G0.sfx.whisper(0); yield .9; this.play(this.redback()); yield 2.4; U.uMsg.value = 0; yield 1.2; U.uOn.value = 0; if (this.T.tvL) this.T.tvL.off = true; this.tv = 0; G0.sfx.play('tick', { v: .7, r: .5 }); }
  *well() { // 井盖自己挪开，有东西爬出来
    const L = this.lid, o = this.lid0, G0 = this.G, X = -24.4, Z = 34.6; yield .5; G0.sfx.play('lidd', { v: 1.25, pan: this.pan(X, Z), j: 0 }); for (let t = 0; t < 2.4; t += .02) { L.position.x = o.x - .62 * smooth(0, .9, t) - .62 * smooth(1.25, 2.2, t); L.rotation.y = .10 * Math.sin(t * 19) * (t < .9 || t > 1.25 && t < 2.2 ? .25 : 0); yield .02; }
    for (let t = 0; t <= 1; t += .1) { L.position.y = lerp(o.y, .10, t * t); L.position.x = o.x - 1.24 - .28 * t; L.rotation.z = 1.15 * t; yield .02; } G0.shake = Math.max(G0.shake, .4); yield .45; G0.sfx.shriek(this.pan(X, Z), 1); const f = this.foe('jelly', X + .2, Z, 'hunch', { born: 0 }); f.z.stut = 1; G0.sfx.crackle(this.pan(X, Z), 1); if (G0.go) G0.say('井里有东西爬出来了');
  }
  *pound(i) { const d = this.T.doors[i], G0 = this.G; for (let k = 0; k < 2 + i; k++) { d.sh = 1; G0.sfx.play('pound' + Math.min(2, i + (k > 1)), { v: .95, pan: this.pan(d.x, d.z), j: .05 }); G0.shake = Math.max(G0.shake, .30 + .1 * k); this.dust(d); yield i ? .52 : .85; } }
  dust(d) { const p = this.at(d.x - .1, d.z); for (let k = 0; k < 7; k++) this.G.fx.spark(p.clone().setY(rnd(.3, 2.1)), V3(rnd(-.5, .5), rnd(-.4, .2), rnd(-.5, .5)), CW, rnd(.006, .016), rnd(.4, .9), .3, 3); }
  *burst() { // 第三扇门被撞开，后面的东西也追上来了
    const d = this.T.doors[2], G0 = this.G, q = () => this.pan(d.x, d.z); d.sh = 1; G0.sfx.play('pound2', { v: 1, pan: q() }); G0.shake = Math.max(G0.shake, .4); yield .75; d.to = 1.95; d.v = 20; G0.sfx.play('burst', { v: 1.5, pan: q(), j: .02 }); G0.sfx.duck(1.5); G0.shake = Math.max(G0.shake, 1); G0.dim = 1; G0.kf = G0.reduced ? 0 : 9; this.dust(d); this.dust(d); G0.pant = 9; this.foe('jelly', d.x - .35, d.z, '', { rn: 1.3 }).z.stut = 1.1; yield .7; G0.say('快跑！它们从后面追上来了'); G0.sfx.horde();
    for (const [t, x, z, v] of G0.phone ? [['jelly', -20.2, 36, '']] : [['jelly', -20.2, 36, ''], ['jelly', -21.0, 33.4, 'gaunt']]) { const f = this.foe(t, x, z, v); if (t === 'jelly') f.rush = 1; yield .35; }
  }
  /* ================= 旧公寓 ================= */
  flat(x, z) {
    const T = this.T; if (this.once('fin')) { this.G.say('楼里还亮着灯，可是没有人应声'); this.play(this.hall()); }
    if (x > 7.2 && z < 46 && this.once('ball')) this.play(this.ball()); const D = T.fd[0]; if (D.to > 0 && this.d(D.x, D.z) < 3.4) this.slam(D);
    if (x > 18.8 && this.once('crack')) { const d = T.fd[2]; d.to = .80; d.v = 1.4; this.stand(d.x + .10, d.z + .02, .84, .98, Math.PI / 2); } const C = T.fd[2]; if (C.to > 0 && this.d(C.x, C.z) < 3.7) { this.slam(C, 1.2); this.free(); this.G.sfx.gone(this.pan(C.x, C.z)); this.did.shut = 1; }
    if (x > 19 && z > 48.4 && this.did.shut && this.once('dark')) this.play(this.lights()); if (z > 52.6 && x > 19 && this.once('wall')) [[17.7, 58.42], [16.2, 58.46], [14.5, 58.40]].slice(0, this.G.phone ? 2 : 3).forEach(([a, b], i) => { const f = this.foe('jelly', a, b, ['', 'gaunt', ''][i], { hold: 1e9 }); if (i === 1) f.g.scale.multiplyScalar(.84); this.face(f, 0, 1); f.tl = i % 2 ? 1 : -1; this.wall.push(f); });
    if (z > 55.9 && x < 21.6 && this.once('turn')) this.play(this.turned());
  }
  *hall() { for (const w of [.10, .06, .22, .05]) { this.lamp(1, 0); yield w; this.lamp(1, 1); yield w * 1.3; } this.G.sfx.play('flick', { v: .5, pan: this.pan(11.4, 44) }); }
  *ball() { // 门开了一条缝，滚出来一个红皮球
    const B = this.T.ball.m, d = this.T.fd[0], G0 = this.G, S = G0.sfx; d.to = .55; d.v = 2.2; S.play('scrape', { v: .45, r: 1.3, pan: this.pan(d.x, d.z), rv: .4 }); yield .9; S.play('giggle', { v: .75, pan: this.pan(d.x, d.z), rv: .5 }); yield .7; S.play('bounce', { v: 1.0, pan: this.pan(d.x, d.z), j: 0 }); B.visible = true; let n = 0, a = 0, g = .46, h = .52; for (let t = 0; t < 4.2; t += .025) { while (t - a > g && g > .03) { a += g; g *= .8; h *= .62; n++; } const u = clamp((t - a) / g), k = 1 - Math.exp(-t * .85); B.position.set(lerp(15.2, 10.9, k), .125 + (g > .035 ? 4 * h * u * (1 - u) : 0), lerp(45.25, 43.5, smooth(0, 1, k * 1.05))); B.rotation.z = k * 24; B.rotation.x = k * 6; yield .025; }
  }
  *lights() { // 灯一盏盏灭，每亮一次，她就近了一截
    const G0 = this.G, S = G0.sfx, W = G0.world, br = (i, v) => { this.lamp(i, 0); S.breaker(v, 0); G0.shake = Math.max(G0.shake, .25); }; this.creep = .16; br(7, 0); br(6, 0); yield .75; br(5, 1); yield .65; this.all(0); this.k = .42; S.breaker(2, 0); S.hollow(1); yield .8; S.heart();
    const spot = D => { for (; D > 1.6; D -= .4) { const x = W.P.x - Math.sin(W.yaw) * D, z = W.P.z - Math.cos(W.yaw) * D; if (W.inside(x, z, .35)) return [x, z]; } return null; };
    for (const [D, on, off] of [[8.6, .50, .55], [5.0, .36, .62], [2.7, .26, 1.0]]) { const p = spot(D) || [20.8, Math.min(58, W.P.z + D)]; this.stand(p[0], p[1], .92, 1.30); S.flick(); for (let i = 0; i < 3; i++) this.lamp(3 + i, 1); this.k = 1; yield on; this.all(0); this.k = .42; if (G0.watch.hold) this.free(); S.heart(); yield off; }
    S.hollow(0); this.red(1.4); { const p = spot(1.7) || [20.8, W.P.z + 1.4]; this.stand(p[0], p[1], .95, 1.24); G0.watch.veil.u.uPt.value = .9; } this.all(1); this.k = 1; S.nface(0); G0.shake = Math.max(G0.shake, .9); G0.kf = G0.reduced ? 0 : 12; yield .42; this.all(0); this.k = .30; this.free(); this.red(0); yield .5; this.all(1); this.k = 1; this.creep = 0;
  }
  *turned() { // 三个人对着墙站着。灯闪一下，他们都转过来了
    const G0 = this.G, S = G0.sfx, L = this.wall.filter(f => !f.dead); if (!L.length) return; this.creep = .16; S.play('sob', { v: .6, pan: this.pan(17, 58) }); yield 1.0; this.all(0); this.k = .45; S.flick(); yield .30; for (const f of L) f.g.rotation.y = f.yaw = Math.atan2(-f.g.position.x, -f.g.position.z); this.all(1); this.k = 1; S.play('stab', { v: .55, j: 0 }); yield 1.05; this.all(0); this.k = .45; S.flick(); yield .22; this.all(1); this.k = 1; for (const f of L) { if (f.dead) continue; f.hold = 0; f.rn = 1.2; f.z.stut = 1; } this.creep = 0; S.shriek(this.pan(17, 58), 1.1); G0.shake = Math.max(G0.shake, .5); G0.pant = 6;
  }
}
