/* 手感和细节：命中反馈、受击方向、弹孔和曳光、枪口余烟、受伤后的耳鸣、最后一只的慢镜头、
   打不过时多给一点补给、从倒下的那一处继续 */
class Drops { // 僵尸身上掉下来的东西：绷带、子弹。上面立着一缕光，远远就看得见
  constructor(city) {
    const S = city.south, gm = (s, c) => { const g = new THREE.Group(), m = new THREE.Mesh(s, city.solidM); m.scale.setScalar(.66); g.add(m); const p = new THREE.PlaneGeometry(.34, 2.1); p.translate(0, 1.12, 0); const q = p.clone(); q.rotateY(Math.PI / 2); const u = { uK: { value: 1 }, uC: { value: new THREE.Color(c) } }; for (const G0 of [p, q]) { const l = new THREE.Mesh(G0, mat({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: `varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`, fragmentShader: `/*KEEPCOLOR*/uniform float uK;uniform vec3 uC;varying vec2 vU;void main(){float x=abs(vU.x-.5)*2.,a=exp(-x*x*9.)*pow(1.-vU.y,1.6)*(.72+.28*sin(uTime*2.6-vU.y*7.));gl_FragColor=vec4(uC*a*uK*.40,1.);}` })); l.layers.set(1); l.renderOrder = 8; g.add(l); } g.visible = false; city.root.add(g); return { g, m, u, t: 99 }; };
    this.L = []; for (let i = 0; i < 3; i++) { this.L.push({ k: 'hp', ...gm(S.kit[0].geometry, '#3fd07a') }); this.L.push({ k: 'am', ...gm(S.am[0].geometry, '#ffb648') }); }
    // 地上的弹孔
    const N = this.N = 40, h = new THREE.PlaneGeometry(1, 1); h.rotateX(-Math.PI / 2); this.hl = new THREE.InstancedMesh(h, mat({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, vertexShader: `varying vec2 vU;varying float vS;void main(){vU=uv*2.-1.;vS=instanceMatrix[3].x*7.3;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}`, fragmentShader: `/*KEEPCOLOR*/varying vec2 vU;varying float vS;void main(){float r=length(vU),a=atan(vU.y,vU.x),n=noise(vec2(a*2.6+vS,vS)),c=smoothstep(.30,.20,r+.08*n),k=smoothstep(.9,.25,r)*step(.62,noise(vec2(a*5.+vS*2.,vS+3.)))*.55,d=smoothstep(.62,.28,r)*.38;float A=max(c*.94,max(k,d));if(A<.02)discard;gl_FragColor=vec4(mix(vec3(.030,.031,.030),vec3(.002),c),A);}` }), N); this.hl.frustumCulled = false; this.hl.layers.set(1); this.hl.renderOrder = 2; this.hl.count = 0; this.hi = 0; this.hn = 0; city.root.add(this.hl);
  }
  hole(x, z) { const s = rnd(.10, .17), m = this.m4 || (this.m4 = new THREE.Matrix4()); m.makeRotationY(rnd(6.283)).scale(V3(s, 1, s)).setPosition(x, .014 + .0004 * (this.hi % 8), z); this.hl.setMatrixAt(this.hi, m); this.hi = (this.hi + 1) % this.N; this.hl.count = this.hn = Math.min(this.N, this.hn + 1); this.hl.instanceMatrix.needsUpdate = true; }
  reset() { this.L.forEach(d => { d.t = 99; d.g.visible = false; }); this.hl.count = this.hi = this.hn = 0; }
  put(k, x, z) { const d = this.L.filter(d => d.k === k).sort((a, b) => b.t - a.t)[0]; d.t = 0; d.g.position.set(x, 0, z); d.g.rotation.y = rnd(6.283); d.g.visible = true; }
  get live() { return this.L.filter(d => d.t < 45).length; }
}
const PolishMix = {
  polishReset() { if (!this.drops) this.drops = new Drops(this.city); this.drops.reset(); this.st = { n: 0, hit: 0, head: 0, t: 0 }; this.slo = this.smk = this.ring = this.rol = 0; this.dcd = 0; this.sfx.muffle && this.sfx.muffle(0); $('dd').className = ''; $('hm').className = ''; },
  // 命中标记：白 = 打中，橙 = 爆头，红而大 = 倒下
  hitMark(kill, head) { const e = $('hm'); e.className = ''; void e.offsetWidth; e.className = kill ? 'k' : head ? 'h' : 'n'; if (head) this.sfx.play('ghead', { v: .72, j: .08 }); if (kill) this.sfx.play('gkill', { v: .80, at: .02, j: .05 }); },
  // 被咬：红弧指着咬你的那一只
  hurtFrom(from) { const e = $('dd'); this.ring = 1; if (!from) return; e.style.setProperty('--a', (Math.atan2(from.x, -from.z) * 57.3).toFixed(0) + 'deg'); e.className = ''; void e.offsetWidth; e.className = 'on'; },
  // 清完这一处的最后一只：慢半拍
  lastOne() { if (this.reduced || this.mode !== 'play' || this.go || this.q0.length || this.bo || !this.bd && this.night < LAST || this.ult || this.dom || this.tem || this.sea || this.lurk || this.foes.some(f => !f.dead && !f.gone && !f.nap)) return; this.slo = .62; this.kf = Math.max(this.kf || 0, 5); },
  // 越缺什么越容易掉什么
  drop(f) {
    if (this.mode !== 'play' || this.t < (this.dcd || 0) || this.drops.live >= 3) return; const h = this.hp / HPM, A = this.ammo, tot = A ? A.m + A.r : 999, ph = h < .6 ? .06 + .34 * (1 - h / .6) : 0, pa = tot < 80 ? .06 + .26 * (1 - tot / 80) : 0, big = f.big ? 2.4 : 1, k = Math.random() < ph * big ? 'hp' : Math.random() < pa * big ? 'am' : ''; if (!k) return;
    const c = this.world.city2(f.g.position); if (!this.world.inside(c.x, c.z, .5)) return; this.dcd = this.t + 6; this.drops.put(k, c.x, c.z);
  },
  stepPolish(raw) {
    const P = this.world.P, play = this.mode === 'play'; if (play) this.st.t += raw;
    for (const d of this.drops.L) { if (d.t > 90) continue; d.t += raw; if (d.t > 45) { d.t = 99; d.g.visible = false; continue; } d.u.uK.value = Math.min(1, d.t * 3) * (d.t > 38 ? .45 + .45 * Math.sin(d.t * 9) : 1); d.m.position.y = .42 * Math.max(0, 1 - d.t * 2.6) * Math.sin(Math.min(1, d.t * 2.6) * 3.14) * 2; if (play && d.t > .35 && Math.hypot(d.g.position.x - P.x, d.g.position.z - P.z) < 1.35) { if (d.k === 'hp' && this.hp >= HPM) continue; d.t = 99; d.g.visible = false; this.sfx.pick(); if (d.k === 'hp') { const h = Math.min(25, HPM - this.hp); this.hp += h; this.say('捡到绷带：血量 +' + h); } else { this.addAmmo(20); this.say('捡到子弹 20 发'); } this.hud(true); } }
    this.ring = Math.max(0, (this.ring || 0) - raw * .42); const low = play ? smooth(HPM * .22, HPM * .05, this.hp) : 0; this.sfx.muffle(Math.max(this.ring * this.ring, low * .55), this.ring);
    // 打完一梭子，枪口还冒着烟
    if (this.smk > 0) { this.smk -= raw; this.smt = (this.smt || 0) - raw; if (this.smt < 0 && this.gun.on > .5) { this.smt = .085; const m = this.cam.localToWorld(this.gun.pt(0, .06, -.66)); this.fx.puff(m, '#202224', rnd(.05, .10), rnd(.9, 1.3)); } }
  },
  /* 从倒下的那一处继续 */
  save(n) { if (this.rty || n < 1 || !NIGHTS[n]) return; const S = this.city.south, T = this.tale, P = this.world.P, vis = L => (L || []).map(m => m.visible); this.ck = { n, x: P.x, z: P.z, yaw: this.world.yaw, hp: this.hp, am: this.ammo ? { m: this.ammo.m, r: this.ammo.r } : null, eq: [...this.eq], score: this.score, kills: this.kills, maxCombo: this.maxCombo, st: { ...this.st }, did: { ...T.did }, got: T.got, nm: vis(T.nm), kit: vis(S.kit), ams: vis(S.am), tries: 0 }; },
  retry() {
    const s = this.ck; if (!s) return this.begin(this.input); s.tries++; this.dm = null; this.size(); this.reset(); this.sfx.init(); this.mode = 'play'; G.uDawn.value = 0; this.pitch = 0; this.aimMode(!this.touchy && !matchMedia('(pointer:coarse)').matches); this.grab();
    Object.assign(this, { night: s.n - 1, hp: Math.max(s.hp, Math.round(HPM * .7)), eq: [...s.eq], swd: 1, score: s.score, kills: s.kills, maxCombo: s.maxCombo, st: { ...s.st }, hard: Math.max(.76, 1 - .08 * s.tries) }); const S = this.city.south, T = this.tale, put = (L, v) => (L || []).forEach((m, i) => { m.visible = v[i]; });
    this.world.set(s.x, s.z, s.yaw); T.did = { ...s.did }; T.got = s.got; put(T.nm, s.nm); put(S.kit, s.kit); if (s.am) { this.ammo = { m: 30, r: Math.max(30, s.am.m + s.am.r - 30) }; document.body.classList.add('hasgun'); put(S.am, s.ams); }
    this.layout(s.n); this.rty = 1; this.next(); this.rty = 0; this.hud(true); this.sfx.blade('draw');
  }
};
