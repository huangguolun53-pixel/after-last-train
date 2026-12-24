/* 僵尸：真人基础模型（MakeHuman，CC0）变形而来。22 根骨头，全部动作由程序驱动：拖步、抽搐、扑咬、四肢着地爬行、悬吊飘浮 */
const ZB = Object.fromEntries(['hips', 'spine', 'chest', 'neck', 'head', 'jaw', 'clavL', 'armL', 'foreL', 'handL', 'fingL', 'clavR', 'armR', 'foreR', 'handR', 'fingR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'].map((n, i) => [n, i])), ZP = [-1, 0, 1, 2, 3, 4, 2, 6, 7, 8, 9, 2, 11, 12, 13, 14, 0, 16, 17, 0, 19, 20];
const Corpses = {
  tex: {}, geo: {},
  img(u) { return new Promise((ok, no) => { const i = new Image(); i.onload = () => { const t = new THREE.Texture(i); t.flipY = false; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; ok(t); }; i.onerror = () => no(new Error('tex ' + u)); i.src = u; }); },
  async load() { await Promise.all(Object.keys(self.ZM).map(async n => { const [m, k] = await Promise.all([this.img(`tex/${n}.webp`), this.img(`tex/${n}n.webp`)]); this.tex[n] = { m, k }; })); },
  get(n) { // 解包几何
    if (this.geo[n]) return this.geo[n]; const Z = self.ZM[n], b = Uint8Array.from(atob(Z.d), c => c.charCodeAt(0)), D = new DataView(b.buffer), v = Z.v, P = new Float32Array(v * 3), N = new Float32Array(v * 3), U = new Float32Array(v * 2), J = new Float32Array(v * 4), W = new Float32Array(v * 4), K = new Float32Array(v), I = new Uint16Array(Z.i);
    for (let i = 0; i < v; i++) { const q = i * 24; for (let k = 0; k < 3; k++) { P[i * 3 + k] = D.getInt16(q + k * 2, true) / 12000; N[i * 3 + k] = D.getInt8(q + 6 + k) / 127; } K[i] = b[q + 9]; U[i * 2] = D.getUint16(q + 10, true) / 65535; U[i * 2 + 1] = D.getUint16(q + 12, true) / 65535; let s = 0; for (let k = 0; k < 4; k++) { J[i * 4 + k] = b[q + 14 + k]; s += W[i * 4 + k] = b[q + 18 + k]; } for (let k = 0; k < 4; k++) W[i * 4 + k] /= s || 1; } for (let i = 0; i < Z.i; i++) I[i] = D.getUint16(v * 24 + i * 2, true);
    const g = new THREE.BufferGeometry(), A = (k, a, n) => g.setAttribute(k, new THREE.BufferAttribute(a, n)); A('position', P, 3); A('normal', N, 3); A('uv', U, 2); A('aJ', J, 4); A('aW', W, 4); A('aK', K, 1); g.setIndex(new THREE.BufferAttribute(I, 1)); return this.geo[n] = { g, j: Z.j.map(p => V3(...p)), e: Z.e.map(p => V3(...p)) };
  }
};
const ZVS = /* glsl */`attribute vec4 aJ,aW;attribute float aK;uniform mat4 uB[22];varying vec2 vU;varying vec3 vN,vW,vP;varying float vK;
void main(){vU=uv;vK=aK;vP=position;mat4 M=uB[int(aJ.x+.5)]*aW.x+uB[int(aJ.y+.5)]*aW.y+uB[int(aJ.z+.5)]*aW.z+uB[int(aJ.w+.5)]*aW.w;vec4 p=M*vec4(position,1.);vN=normalize(mat3(modelMatrix)*(mat3(M)*normal));vec4 w=modelMatrix*vec4(p.xyz,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const ZFS = /* glsl */`uniform sampler2D uMap,uNor;uniform float uHit,uVio,uKeep,uWet,uEy,uSh;varying vec2 vU;varying vec3 vN,vW,vP;varying float vK;
void main(){
  vec4 t=texture2D(uMap,vU);if(t.a<.42)discard;float skin=step(vK,.5),cloth=step(.5,vK)*step(vK,1.5),hair=step(2.5,vK)*step(vK,3.5),eye=step(3.5,vK)*step(vK,4.5),teeth=step(4.5,vK);
  vec3 a=pow(t.rgb,vec3(2.2))*mix(.80,.66,skin),n=normalize(vN),v=normalize(cameraPosition-vW);if(!gl_FrontFacing)n=-n;float dist=length(cameraPosition-vW),pin=0.;
  if(eye>.5){vec2 q=vU*vec2(2048.,1024.);float d=min(length(q-vec2(1434.3,806.1)),length(q-vec2(1381.1,858.8)));pin=smoothstep(mix(6.,4.6,uEy),2.6,d);vec3 bl=mix(vec3(.012,.002,.002),vec3(.16,.012,.008),smoothstep(17.,30.,d)*.35),mk=mix(vec3(.50,.47,.40)*(.55+.45*noise(q*.5)),vec3(.34,.030,.022),smoothstep(12.,26.,d)*.75);a=mix(mix(mk,vec3(.010),smoothstep(15.5,13.5,d)*.55),bl,uEy);a=mix(a,vec3(.9,.86,.72),pin*(1.-.5*(1.-uEy)));} // 黑眼珠里只有针尖大的一点光
  {vec3 m=texture2D(uNor,vU).xyz*2.-1.;vec3 q0=dFdx(vW),q1=dFdy(vW);vec2 s0=dFdx(vU),s1=dFdy(vU);vec3 a1=cross(q1,n),a0=cross(n,q0),T=a1*s0.x+a0*s1.x,B=a1*s0.y+a0*s1.y;float d=max(dot(T,T),dot(B,B)),k=d<=0.?0.:inversesqrt(d);
    float pore=(noise(vP.xy*420.+vP.z*300.)-.5)*.5*skin*smoothstep(9.,3.,dist);n=normalize(T*(m.x+pore)*k*1.2+B*(m.y+pore*.7)*k*1.2+n*max(m.z,.35));} // 毛孔、布纹、伤口的凹凸
  a*=1.-.25*skin*fbm(vP.xy*22.+vP.z*17.);
  float nv=max(dot(n,v),0.),fr=pow(1.-nv,4.);vec3 r=reflect(-v,n);
  // 环境：头顶冷雨夜光；背后钠灯的脏橙；两侧残存的霓虹
  float up=.5+.5*n.y;vec3 lit=mix(vec3(.022,.028,.030),vec3(.100,.128,.134),up);vec3 LB=normalize(vec3(.35,.75,-.62));float bk=max((dot(n,LB)+.25)/1.25,0.);lit=lit*.62+street(vW,n)*.95+SOD*.085*bk*(1.-uDrain)*(1.-uGloom);lit+=uGloom*(vec3(.40,.54,.58)*max((dot(n,normalize(vec3(-.45,.55,-.70)))+.3)/1.3,0.)+vec3(.10,.13,.14)*up+vec3(.55,.25,.08)*max(dot(n,normalize(vec3(0.,-.1,1.))),0.)*(1.-uFreeze)*.55);
  vec3 c=a*lit;float sp=skin*.55+cloth*.16+hair*.5+eye*1.1+teeth*1.1,gl=skin*26.+cloth*12.+hair*34.+eye*180.+teeth*60.+3.;sp*=uWet;
  c+=vec3(.50,.30,.14)*pow(max(dot(r,LB),0.),gl*.6)*sp*.5*(1.-uDrain)+(vec3(.20,.235,.235)+uGloom*vec3(.45,.60,.64))*pow(1.-nv,2.6)*(.35+.65*up)*(skin+cloth*.7+hair*.7)*.62;
  // 手电
  {vec3 l;float k=torchK(vW,l);if(k>.001){float nd=dot(n,l),w=mix(max(nd,0.),max((nd+.32)/1.32,0.),skin);vec3 C=TORCH*k;c+=a*C*w;c+=a*C*skin*vec3(.55,.06,.03)*smoothstep(.0,.35,w)*smoothstep(.55,.12,w)*.8;c+=C*pow(max(dot(n,normalize(l+v)),0.),gl)*sp*.16;c+=eye*vec3(.62,.70,.58)*min(k,1.6)*mix(.10,pin*.9,uEy);}} // 眼底反光
  c+=eye*(vec3(1.,.95,.80)*pin*uEy*(1.5+.6*sin(uTime*13.+vW.x*9.))+vec3(.62,.66,.56)*smoothstep(4.,13.,dist)*(.35+.65*uEy)*(1.+1.2*uDark))*(1.-.75*uGloom);c+=(a*1.9+fr*.25)*uBolt*vec3(.80,.94,1.2)*(.04+max(dot(n,vec3(-.60,.50,.62)),0.));c+=a*flash(vW,n)*1.4+fr*flash(vW,n)*.3;
  {float kd=domIn(vW)*uKeep;c=mix(c,a*(vec3(.16)+vec3(.55)*max(dot(n,normalize(vec3(-.3,.6,.7))),0.))*.75+vec3(1.25)*pow(1.-nv,2.2)*(.35+.65*up)+vec3(1.1)*pow(max(dot(n,normalize(vec3(0.,.45,-.9))),0.),1.5)*.5,kd*.9);}c*=1.-uSh*(1.-eye);c=mix(c,vec3(.40,.10,1.)*(.10+fr*1.6),uVio);c+=uHit*(vec3(.55,.030,.012)*(.25+fr*1.4)+a*vec3(1.2,.12,.05));gl_FragColor=vec4(world(c,vW,uKeep),1.);}`;

class Corpse {
  constructor(foe, name, scale = 1) {
    const G0 = Corpses.get(name), T = Corpses.tex[name] || {}; this.G = G0; this.J = G0.j; this.s = scale; this.M = ZP.map(() => new THREE.Matrix4()); this.R = ZP.map(() => new THREE.Quaternion()); this.T = ZP.map(() => new THREE.Quaternion()); this.W = ZP.map(() => ({ q: new THREE.Quaternion(), p: V3() })); this.off = V3(); this.g = new THREE.Group(); this.g.scale.setScalar(scale); foe.g.add(this.g);
    this.u = { uB: { value: this.M }, uMap: { value: T.m || null }, uNor: { value: T.k || null }, uWet: { value: 1 }, uEy: { value: 'cdes'.includes(name) || Math.random() < .5 ? 1 : 0 }, uSh: { value: 0 }, uHit: foe.u.uHit, uVio: foe.u.uVio, uKeep: foe.u.uKeep };
    this.m = new THREE.Mesh(G0.g, mat({ side: THREE.DoubleSide, uniforms: this.u, vertexShader: ZVS, fragmentShader: ZFS })); this.m.frustumCulled = false; this.g.add(this.m); this.seed = rnd(100); this.tw = [0, 0, 0]; this.d0 = i => this.J[i + 1].clone().sub(this.J[i]).normalize(); this.dA = { L: this.J[8].clone().sub(this.J[7]).normalize(), R: this.J[13].clone().sub(this.J[12]).normalize() }; this.dF = { L: this.J[9].clone().sub(this.J[8]).normalize(), R: this.J[14].clone().sub(this.J[13]).normalize() }; this.dH = { L: this.J[10].clone().sub(this.J[9]).normalize(), R: this.J[15].clone().sub(this.J[14]).normalize() }; this.rest = Math.min(this.J[18].y, this.J[21].y); this.first = 1;
  }
  e(b, x = 0, y = 0, z = 0) { this.T[ZB[b]].setFromEuler(Corpse.E.set(x, y, z, 'YXZ')); }
  /* 手臂：直接给出上臂、前臂、手掌的朝向（胸腔坐标系，x 向自己的左手边，z 朝前） */
  arm(s, A, F, H, curl = .5) { const k = s === 'L' ? 1 : -1, a = V3(A[0] * k, A[1], A[2]).normalize(), f = V3(F[0] * k, F[1], F[2]).normalize(), h = V3(H[0] * k, H[1], H[2]).normalize(), q1 = this.T[ZB['arm' + s]].setFromUnitVectors(this.dA[s], a), i1 = q1.clone().invert(), q2 = this.T[ZB['fore' + s]].setFromUnitVectors(this.dF[s], f.applyQuaternion(i1)), i2 = q2.clone().invert(); this.T[ZB['hand' + s]].setFromUnitVectors(this.dH[s], h.applyQuaternion(i1).applyQuaternion(i2)); const pn = V3(-this.dH[s].y * k, this.dH[s].x * k, 0).multiplyScalar(-1); this.T[ZB['fing' + s]].setFromUnitVectors(this.dH[s], this.dH[s].clone().addScaledVector(pn, curl * 1.4).normalize()); }
  /* k：跟随速度。越大动作越脆，抽搐感越强 */
  pose(dt, k = 12, ground = 1) {
    if (this.stut > 0 && !this.first) { this.sa = (this.sa || 0) + dt; if (this.sa < (this.sn || 0)) return; dt = this.sa; this.sa = 0; k *= 1.7; this.sn = Math.random() < .16 ? rnd(.10, .24) * this.stut : rnd(.035, .085) * this.stut; } // 像掉帧的录像，一顿一顿地动
    const a = this.first ? 1 : 1 - Math.exp(-dt * k); this.first = 0; for (let i = 0; i < 22; i++) { this.R[i].slerp(this.T[i], a); const w = this.W[i], j = ZP[i]; if (j < 0) { w.q.copy(this.R[i]); w.p.copy(this.J[0]).add(this.off); } else { const P = this.W[j]; w.q.copy(P.q).multiply(this.R[i]); w.p.copy(this.J[i]).sub(this.J[j]).applyQuaternion(P.q).add(P.p); } }
    if (this.gape > 0) this.W[5].p.add(V3(0, -.040 * this.gape, .006 * this.gape).applyQuaternion(this.W[4].q)); // 下巴脱臼
    let dy = 0; if (ground) { dy = this.rest - Math.min(this.W[18].p.y, this.W[21].p.y, ...(ground > 1 ? [this.W[10].p.y + .02, this.W[15].p.y + .02, this.W[17].p.y - .02, this.W[20].p.y - .02] : [])); this.dy = this.dy === undefined ? dy : this.dy + (dy - this.dy) * Math.min(1, dt * 22); dy = this.dy; }
    for (let i = 0; i < 22; i++) { const w = this.W[i]; w.p.y += dy; this.M[i].compose(w.p, w.q, Corpse.O).multiply(Corpse.X.makeTranslation(-this.J[i].x, -this.J[i].y, -this.J[i].z)); }
  }
  // 两只眼睛的世界坐标
  eyes() { const e = this.G.e, h = this.J[4]; return e.map(p => this.g.localToWorld(p.clone().sub(h).applyQuaternion(this.W[4].q).add(this.W[4].p))); }
  at(b, v = V3()) { return this.g.localToWorld(v.copy(this.W[ZB[b]].p)); }
  // 抽搐：平时几乎不动，偶尔猛地一抖
  twitch(dt, rate = 1) { for (let i = 0; i < 3; i++) { this.tw[i] *= Math.exp(-dt * 9); if (Math.random() < dt * rate) this.tw[i] = rnd(-1, 1); } return this.tw; }
  /* 拖步行走。f 相位，A 步幅，o：{lean 前倾, limp 拖腿程度, reach 伸手程度, roll 头歪, jaw 张嘴, wind 蓄力, hit 受击} */
  shamble(dt, f, A, o) {
    const t = this.t = (this.t || this.seed) + dt, tw = this.twitch(dt, o.tw || .7), S = Math.sin(f), C = Math.cos(f), L = o.limp, w = o.wind || 0, H = o.hit || 0, W2 = Math.sin(t * .9 + this.seed);
    const kL = Math.max(0, Math.sin(f + 1.15)), kR = Math.max(0, -Math.sin(f + 1.15)); this.e('thighL', -A * S - .10 + w * .25, 0, .06); this.e('shinL', .16 + kL * A * 1.9 + w * .35, 0, 0); this.e('footL', -.05 - A * S * .35 + kL * .35, .12, 0);
    this.e('thighR', A * S * (1 - L * .55) - .06 + w * .1, -.35 * L, -.08); this.e('shinR', .12 + kR * A * 1.9 * (1 - L * .8) + w * .3, 0, 0); this.e('footR', .10 * L + A * S * .3 + kR * .3, -.5 * L, -.18 * L);
    this.off.set(-C * .035 * (1 + L), 0, 0); this.e('hips', .05 + o.lean * .35, -S * .16 * A * 2, C * .07 + L * .05 * S); this.e('spine', o.lean * .5 - H * .4, S * .10 * A, -C * .06 + W2 * .05 + (o.side || 0) * .5); this.e('chest', o.lean * .45 + Math.sin(t * 1.7) * .03 - H * .5 - w * .45, S * .22 * A + tw[1] * .18 + H * .5 * (this.seed > 50 ? 1 : -1), -C * .05 + (o.side || 0) * .6);
    this.e('neck', -o.lean * .45 + .10 - H * .3, tw[0] * .25, o.roll * .45); this.e('head', -o.lean * .55 + Math.sin(f * 2 + .6) * .07 * A * 2 - w * .1 - H * .5 + (o.look || 0), tw[0] * .5 + W2 * .10 - S * .1 * A, o.roll + tw[2] * .30); this.e('jaw', .05 + o.jaw * .42 + Math.max(0, Math.sin(t * 2.3 + this.seed)) * .10 + H * .3, 0, tw[1] * .08); this.e('clavL', 0, 0, .06 + w * .25); this.e('clavR', 0, 0, -.06 - w * .25);
    const sw = S * A * .8, R = o.reach, q = Math.sin(t * 2.1 + this.seed) * .07; const mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
    const down = (s, z) => [[.20, -1, .10 + s * z], [.10, -1, .24 + s * z], [.02, -1, .10]], fwd = (dy2, x) => [[.16 + x, -.30 + dy2, .95], [-.05 + x * .5, -.02 + dy2 + q, 1], [-.05, -.45 + q * 2, .9]], up = [[.45, .55, .75], [.15, 1, .55], [0, .5, 1]];
    const aL = down(-sw, 1), aR = down(sw * (1 - L), 1), rL = R * (o.one === 'R' ? .15 : 1), rR = R * (o.one === 'L' ? .15 : 1), fL = fwd(.05, .04), fR = fwd(-.14, .02); const go = (s, a, f2, r) => this.arm(s, mix(mix(a[0], f2[0], r), up[0], w), mix(mix(a[1], f2[1], r), up[1], w), mix(mix(a[2], f2[2], r), up[2], w), .35 + .35 * r - (w > .5 ? .2 : 0)); go('L', aL, fL, rL); go('R', aR, fR, rR); this.pose(dt, o.k || 14);
  }
  /* 扑过来：整个人前冲，双手抓向镜头，嘴张到最大 */
  lunge(dt, k) { this.e('hips', .35, 0, 0); this.e('spine', .3, 0, 0); this.e('chest', .25, 0, 0); this.e('neck', -.35, 0, .1); this.e('head', -.55, 0, .25); this.e('jaw', .75); this.e('thighL', -.9, 0, .1); this.e('shinL', .9); this.e('thighR', .5, 0, -.1); this.e('shinR', .6); this.e('footL', .1); this.e('footR', .5); this.arm('L', [.25, .05, 1], [-.05, .1, 1], [-.05, .1, 1], .15); this.arm('R', [.25, .15, 1], [-.02, .0, 1], [0, .3, 1], .15); this.pose(dt, 26, 0); }
  /* 突脸：整张脸凑到镜头前，头疯狂抖动，两只手轮流抓 */
  claw(dt, t, k, s) { this.gape = .35 + .75 * smooth(0, .25, t); const S = Math.sin, w = 1 - k * .35; this.e('hips', .20, 0, s * .10); this.e('spine', .22 + S(t * 11) * .05, 0, s * .10); this.e('chest', .20, S(t * 9) * .10, 0); this.e('neck', -.42, S(t * 17) * .10 * w, s * .10); this.e('head', -.46 - k * .16 + S(t * 33) * .07 * w, S(t * 26 + 1) * .13 * w, s * .26 + S(t * 29) * .13 * w); this.e('jaw', 1.05 + S(t * 47) * .12); this.e('clavL', 0, 0, .25); this.e('clavR', 0, 0, -.25); this.e('thighL', -.3); this.e('thighR', .2); this.e('shinL', .3); this.e('shinR', .4); const a = S(t * 10), b = S(t * 10 + 2.4); this.arm('L', [.55, .15 + a * .30, .85], [-.12, .30 + a * .35, 1], [-.35, .15 - a * .5, .8], .55); this.arm('R', [.55, .15 + b * .30, .85], [-.12, .30 + b * .35, 1], [-.35, .15 - b * .5, .8], .55); this.pose(dt, 30, 0); }
  /* 折腰倒爬：肚皮朝天，脑袋倒挂着盯住你 */
  bridge(dt, f, w, H, o = {}) {
    const t = this.t = (this.t || this.seed) + dt, tw = this.twitch(dt, 3), S = Math.sin(f), C = Math.cos(f), S2 = Math.sin(f + 1.6); this.gape = .6 + .5 * w; this.off.set(S * .04, -.24 + .03 * Math.abs(C) + w * .05, 0); this.e('hips', -1.60 + C * .05, Math.PI + S * .14, S * .10); this.e('spine', -.16 + H * .3, S * .12, 0); this.e('chest', -.20 - C * .05, -S * .20, S * .08); this.e('neck', -.46, tw[0] * .25, S * .10); this.e('head', -.60 + H * .4, tw[0] * .5 + S * .08, (o.roll || .2) * .7 + tw[2] * .7); this.e('jaw', .60 + w * .5 + Math.abs(tw[1]) * .3); this.e('clavL', 0, 0, .3); this.e('clavR', 0, 0, -.3);
    this.e('thighL', .42 - S * .46, .10, .30); this.e('shinL', 1.02 + S2 * .30); this.e('footL', -.55); this.e('thighR', .42 + S * .46, -.10, -.30); this.e('shinR', 1.02 - S2 * .30); this.e('footR', -.55); const a = (s, k) => this.arm(s, [.60, .30 + k * .40, -.62], [.10, .12 + k * .46, -1], [.10, .80, -.45], .1); a('L', -S); a('R', S); this.pose(dt, 26, 2);
  }
  /* 站着不动，歪着头看你 */
  stare(dt, t, s = 1) { this.gape = 0; const S = Math.sin; for (const b of ['hips', 'spine', 'chest', 'thighL', 'thighR', 'shinL', 'shinR', 'clavL', 'clavR']) this.e(b); this.e('spine', .06); this.e('neck', .10, 0, .30 * s); this.e('head', .12, 0, .62 * s + (S(t * 1.7) > .97 ? .25 : 0)); this.e('jaw', .10); this.e('footL', 0); this.e('footR', 0); this.arm('L', [.10, -1, .05], [.03, -1, .06], [0, -1, .02], .1); this.arm('R', [.10, -1, .05], [.03, -1, .06], [0, -1, .02], .1); this.pose(dt, 9, 1); }
  /* 四肢着地狂爬 */
  crawl(dt, f, w, H, o = {}) {
    const t = this.t = (this.t || this.seed) + dt, tw = this.twitch(dt, 2.2), S = Math.sin(f), S2 = Math.sin(f + 3.3), C = Math.cos(f); this.off.set(S * .03, -.46 - .05 * Math.abs(C) - w * .10, -.10); this.e('hips', 1.12 + C * .06 - w * .22, S * .20, S * .10); this.e('spine', .20 + S * .06 + H * .3, S * .22, 0); this.e('chest', .12 - C * .10 - w * .15, -S * .30, S * .08); this.e('neck', -.62, S * .10 + tw[0] * .3, .1); this.e('head', -.80 + w * .1 - H * .4 + tw[1] * .12, tw[0] * .6 + S * .08, (o.roll || .3) + tw[2] * .5); this.e('jaw', .35 + w * .4 + Math.abs(tw[1]) * .3);
    this.e('thighL', -1.55 - S * .55, .1, .42); this.e('shinL', 1.75 + S2 * .42); this.e('footL', -.45 + S * .3); this.e('thighR', -1.55 + S * .55, -.1, -.42); this.e('shinR', 1.75 - S2 * .42); this.e('footR', -.45 - S * .3); this.e('clavL', 0, 0, .15); this.e('clavR', 0, 0, -.15);
    // 胸腔已经前倾近 90 度：对它来说“前方”就是地面
    const a = (s, k) => this.arm(s, [.55, .35 + k * .75, .85], [.10, .10 + k * .7, 1], [.05, .65, .75], .1); a('L', -S); a('R', S); this.pose(dt, 24, 2);
  }
  /* 悬吊飘浮：脚尖朝下，长发垂在脸前，忽然抬头 */
  hang(dt, w, H, o) {
    const t = this.t = (this.t || this.seed) + dt, tw = this.twitch(dt, 1.1), q = Math.sin(t * 1.1), g = o.gape || 0; this.off.set(0, 0, 0); this.e('hips', .10 + q * .05 - o.fly * .1, 0, Math.sin(t * .8) * .06); this.e('spine', .10 + q * .04, 0, .06); this.e('chest', .12 - H * .6 - w * .3, tw[1] * .15, .05 + tw[2] * .1); this.e('neck', .35 - g * .55 - H * .3, 0, .22); this.e('head', .42 - g * .85 - H * .4, tw[0] * .5, .30 + tw[2] * .35 - g * .2); this.e('jaw', .10 + g * .85);
    this.e('thighL', .12 + q * .07, 0, .03); this.e('shinL', .30 + q * .1); this.e('footL', 1.0); this.e('thighR', -.10 - q * .06, 0, -.02); this.e('shinR', .55 - q * .1); this.e('footR', 1.05); const r = Math.max(o.reach || 0, w), m = (a, b) => a.map((x, i) => x + (b[i] - x) * r); this.arm('L', m([.22, -1, .05 + q * .05], [.30, .10, 1]), m([.08, -1, .16], [-.02, .0, 1]), m([0, -1, .1], [0, -.35, 1]), .3); this.arm('R', m([.20, -1, .10 - q * .05], [.26, -.05, 1]), m([.06, -1, .22], [-.05, .15, 1]), m([0, -1, .15], [0, -.2, 1]), .3); this.pose(dt, 9, 0);
  }
  /* 倒下 */
  fall(dt, k, dir) { const e = k * k * (3 - 2 * k); this.e('hips', -1.25 * e * dir, .2 * e, .15 * e); this.off.y = -.62 * e; this.off.z = -.35 * e * dir; this.e('spine', -.25 * e * dir, 0, .15 * e); this.e('chest', -.3 * e, .2 * e, 0); this.e('neck', -.4 * e); this.e('head', -.6 * e, .4 * e, .4 * e); this.e('jaw', .5); this.e('thighL', -.7 * e, 0, .25 * e); this.e('shinL', 1.3 * e); this.e('thighR', -.35 * e, 0, -.2 * e); this.e('shinR', .8 * e); this.arm('L', [.9, .1, .35], [.7, .5, .3], [.6, .2, .3], .3); this.arm('R', [1, -.1, .1], [.8, .3, .4], [.5, .3, .2], .3); this.pose(dt, 13, 0); }
}
Corpse.E = new THREE.Euler(); Corpse.O = V3(1, 1, 1); Corpse.X = new THREE.Matrix4();
