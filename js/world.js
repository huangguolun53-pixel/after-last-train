/* 能走的世界。玩家始终在画面坐标的原点、面朝 -z；走动和转身其实是整座城市反过来动，
   所以招式、领域、手的位置都不用管你走到了哪里。城市坐标：x 向东，z 向南；北边是高架桥，南边一路到站台 */
const W8 = { // 能走的地方（矩形的并集），中线 x≈0 从头通到尾
  walk: [[-15.2, 15.6, -16.2, 11.6], [-38, 40, -22.4, -13.6], [-17.2, 18.2, -48.2, -13.6], [-5.2, 6.2, -81, -46], [-26, 28, -81.2, -76.6], [-4.2, 4.2, 9.6, 64], [-18.2, 18.2, 62, 93.6], [-4.5, 4.5, 91.8, 96.6], [-8.3, 8.3, 94.9, 117.2], [-3.4, 3.4, 115.4, 120.4], [-5.7, 3.7, 118.8, 173.5]],
  block: [[-8.8, -14.2, 1.7], [8.9, -18.5, 1.8], [-10.4, -27, 1.7], [6.4, -33, 1.8], [-4.55, -38, 1.7], [11.2, -41, 1.7], [2.6, -56, 1.7], [11, -43, 1.7], [-6.3, -29.8, 1.3], [5.6, -29.4, 1.3], [-12.6, -2, .4], [12.6, -2, .4], [-12.6, -24, .4], [12.6, -24, .4], [-10.6, -9.6, .4], [10.6, -9.6, .4], [-10.6, -27.6, .4], [10.6, -27.6, .4],
    [-9, 78, .5], [9, 78, .5], [-11.5, 70, .9], [11.1, 86.5, 1.15], [12.5, 86.4, 1.15], [13.9, 86.3, 1.15], [16.6, 74.8, 1.1], [16.6, 76, 1.1], [16.6, 77.2, 1.1], [-6, 66.5, .7], [6.5, 66, .7], [-5.5, 89.5, .7], [5.8, 89.2, .7], [-7.4, 63.4, 1.1], [7.6, 63.3, 1.1], [-3.7, 20.5, .35], [3.8, 36.5, .4], [-3.8, 53, .35], [2.6, 111.2, .8], [0, 76, 1.3], [-14, 84, .7], [13.5, 69, .7], [-5, 99.5, .75], [5, 99.5, .75], [-5, 112.5, .75], [5, 112.5, .75], [-7.0, 105.6, .5], [-5.5, 105.6, .5], [-4.0, 105.6, .5], [-2.5, 105.6, .5], [2.5, 105.6, .5], [4.0, 105.6, .5], [5.5, 105.6, .5], [7.0, 105.6, .5]],
  roof: [[-5.2, 5.2, 12, 62], [-9.5, 9.5, 94, 118.4], [-70, 70, -46.4, -39.6], [-6.6, -.9, 118.4, 174]],
  zones: [{ n: '十字路口', x: 0, z: -4, r: 14 }, { n: '商店街', x: 0, z: 33, r: 7 }, { n: '站前广场', x: 0, z: 70, r: 6 }, { n: '一号站台', x: -.6, z: 134, r: 7 }, { n: '站前广场', x: 0, z: 87, r: 6 }],
  kits: [[-14.5, -40.6], [.5, -76], [-33, -18], [35, -18.4], [1.9, 21.5], [-3.5, 50], [-1.6, 57.5], [-16, 86.8], [1.7, 97.5], [7.6, 113.6], [-4.9, 160]]
};
class World {
  constructor(city) { this.city = city; this.P = V3(); this.yaw = 0; this.M = new THREE.Matrix4(); this.I = new THREE.Matrix4(); this.D = new THREE.Matrix4(); this.root = city.root; this.vx = this.vz = this.vr = 0; this.walked = 0; this.set(0, 0, 0); }
  set(x, z, yaw) { this.P.set(x, 0, z); this.yaw = yaw; this.vx = this.vz = this.vr = 0; this.apply(); }
  apply() { const o = this.I; o.makeRotationY(this.yaw); o.setPosition(this.P.x, 0, this.P.z); this.M.copy(o).invert(); this.root.matrixAutoUpdate = false; this.root.matrix.copy(this.M); this.root.matrixWorldNeedsUpdate = true; G.uPl.value.set(this.P.x, this.P.z, Math.cos(this.yaw), Math.sin(this.yaw)); }
  local(x, z, v = V3(), y = 0) { return v.set(x, y, z).applyMatrix4(this.M); }
  city2(p, v = V3()) { return v.set(p.x, 0, p.z).applyMatrix4(this.I); }
  inside(x, z, m = 0) { for (const r of W8.walk) if (x > r[0] + m && x < r[1] - m && z > r[2] + m && z < r[3] - m) return true; return false; }
  // 推回能走的地方：先看并集内部，再绕开车和柱子
  fix(q, ox, oz, m, blocks = true) { if (this.lock) { const L = this.lock; q.x = clamp(q.x, L[0] + m, L[1] - m); q.z = clamp(q.z, L[2] + m, L[3] - m); } if (!this.inside(q.x, q.z, m)) { if (this.inside(q.x, oz, m)) q.z = oz; else if (this.inside(ox, q.z, m)) q.x = ox; else { let b = null, bd = 1e9; for (const r of W8.walk) { const x = clamp(q.x, r[0] + m + .01, r[1] - m - .01), z = clamp(q.z, r[2] + m + .01, r[3] - m - .01), d = Math.hypot(x - q.x, z - q.z); if (d < bd) { bd = d; b = [x, z]; } } q.x = b[0]; q.z = b[1]; } }
    if (blocks) for (const o of W8.block) { const dx = q.x - o[0], dz = q.z - o[1], R = o[2] + m, d = Math.hypot(dx, dz); if (d < R && d > 1e-4) { const nx = dx / d, nz = dz / d, vx = q.x - ox, vz = q.z - oz, L = Math.max(0, -(vx * nx + vz * nz)), t = (-vx * nz + vz * nx) >= 0 ? 1 : -1; q.x = o[0] + nx * R - nz * t * L * .85; q.z = o[1] + nz * R + nx * t * L * .85; } /* 撞上柱子就顺着边滑过去 */ } return q; }
  clear(ax, az, bx, bz) { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 1.2); for (let i = 1; i < n; i++) if (!this.inside(lerp(ax, bx, i / n), lerp(az, bz, i / n), .15)) return false; return true; }
  covered(x, z) { for (const r of W8.roof) if (x > r[0] && x < r[1] && z > r[2] && z < r[3]) return true; return false; }
  /* 一次只点最近的七盏灯；换灯时慢慢暗下去、慢慢亮起来，不会突然跳 */
  lights(raw) {
    const L = this.city.lights, P = this.P, S = this.sl || (this.sl = Array(7).fill(null)), F = G.uLf.value, t = G.uTime.value, v = this.lv || (this.lv = V3()); for (const l of L) { this.local(l.p[0], l.p[2], v); l.d = Math.hypot(v.x, v.z) + (v.z > 1 ? Math.min(9, v.z * .8) : 0) - (S.includes(l) ? 1.2 : 0); l.on = 0; } const T = [...L].sort((a, b) => a.d - b.d).slice(0, 7); T.forEach(l => { l.on = 1; }); S.forEach((l, i) => { if (l && !l.on && !(l.w > 0)) S[i] = null; }); for (const l of T) if (!S.includes(l)) { const i = S.indexOf(null); if (i >= 0) { S[i] = l; l.w = 0; } }
    S.forEach((l, i) => { const A = G.uLP.value[i], C = G.uLC.value[i]; if (!l) return void C.set(0, 0, 0, 0); l.w = clamp((l.w || 0) + (l.on ? 1 : -1) * raw * 2.2); this.local(l.p[0], l.p[2], v); const n = q => { const s = Math.sin(Math.floor(t * q) * 12.9898 + l.p[2]) * 43758.5453; return s - Math.floor(s); }, f = l.f === 1 ? F.y : l.f === 3 ? F.w : l.f === 5 ? F.x * ((t * .7 + l.p[2]) % 6 < 3.4 ? 1 : n(15) > .42 ? .95 : .08) : F.x, k = l.w * l.w * (3 - 2 * l.w) * f; A.set(v.x, l.p[1], v.z, l.k); C.set(l.c[0] * k, l.c[1] * k, l.c[2] * k, l.cone); });
    const h = P.z < 40 ? World.HEAD[0] : World.HEAD[1]; this.local(h[0], h[2], v); G.uHP.value.set(v.x, h[1], v.z); const c = Math.cos(this.yaw), s = Math.sin(this.yaw); G.uHD.value.set(c * h[3] - s * h[5], h[4], s * h[3] + c * h[5]); this.city.south && this.city.south.see(P, this.yaw);
  }
  /* 怪物寻路：从玩家脚下往外铺一张“还要走几步”的表，人走到新格子时重算 */
  grid() { const S = this.CS = 1.5, X = this.X0 = -39, Z = this.Z0 = -82, W = this.NX = 54, H = this.NZ = 172, ok = this.ok = new Uint8Array(W * H); this.cells = []; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = X + (i + .5) * S, z = Z + (j + .5) * S; if (!this.inside(x, z, .4)) continue; let b = 0; for (const o of W8.block) if (Math.hypot(x - o[0], z - o[1]) < o[2] + .35) { b = 1; break; } if (!b) { ok[j * W + i] = 1; this.cells.push(j * W + i); } } this.dist = new Int16Array(W * H); this.queue = new Int32Array(W * H); this.root0 = -1; }
  cell(x, z) { const W = this.NX, i = clamp(Math.floor((x - this.X0) / this.CS), 0, W - 1), j = clamp(Math.floor((z - this.Z0) / this.CS), 0, this.NZ - 1); if (this.ok[j * W + i]) return j * W + i; let b = -1, bd = 1e9; for (let r = 1; r < 5 && b < 0; r++) for (let b1 = -r; b1 <= r; b1++) for (let a = -r; a <= r; a++) { const I = i + a, J = j + b1; if (I < 0 || J < 0 || I >= W || J >= this.NZ || !this.ok[J * W + I]) continue; const d = a * a + b1 * b1; if (d < bd) { bd = d; b = J * W + I; } } return b; }
  flow() {
    if (!this.ok) this.grid(); const c = this.cell(this.P.x, this.P.z); if (c < 0 || c === this.root0) return; this.root0 = c; this.bfs(c, this.dist); }
  bfs(c, D) {
    D.fill(-1); const Q = this.queue, W = this.NX, H = this.NZ, ok = this.ok; let a = 0, b = 0; Q[b++] = c; D[c] = 0;
    while (a < b) { const q = Q[a++], i = q % W, j = (q / W) | 0, d = D[q] + 1; for (let k = 0; k < 8; k++) { const I = i + [1, -1, 0, 0, 1, 1, -1, -1][k], J = j + [0, 0, 1, -1, 1, -1, 1, -1][k]; if (I < 0 || J < 0 || I >= W || J >= H) continue; const n = J * W + I; if (!ok[n] || D[n] >= 0) continue; if (k > 3 && !(ok[j * W + I] && ok[J * W + i])) continue; D[n] = d; Q[b++] = n; } }
  }
  // 去目的地该往哪走（箭头用）：沿着能走的路往前看一段，不会指着墙
  route(tx, tz, out) {
    if (!this.ok) this.grid(); if (this.rk !== tx + ',' + tz) { this.rk = tx + ',' + tz; this.bfs(this.cell(tx, tz), this.dist2 || (this.dist2 = new Int16Array(this.dist.length))); } const P = this.P, W = this.NX, D = this.dist2; if (this.free(P.x, P.z, tx, tz)) return this.local(tx, tz, out); let q = this.cell(P.x, P.z), x = tx, z = tz; if (q < 0 || D[q] < 0) return this.local(tx, tz, out);
    for (let s = 0; s < 14; s++) { let b = q, bd = D[q]; const i = q % W, j = (q / W) | 0; for (let k = 0; k < 8; k++) { const I = i + [1, -1, 0, 0, 1, 1, -1, -1][k], J = j + [0, 0, 1, -1, 1, -1, 1, -1][k]; if (I < 0 || J < 0 || I >= W || J >= this.NZ) continue; const n = J * W + I; if (D[n] < 0 || D[n] >= bd || k > 3 && !(this.ok[j * W + I] && this.ok[J * W + i])) continue; bd = D[n]; b = n; } if (b === q) break; q = b; const X = this.X0 + (q % W + .5) * this.CS, Z = this.Z0 + (((q / W) | 0) + .5) * this.CS; if (s > 1 && !this.free(P.x, P.z, X, Z)) break; x = X; z = Z; } return this.local(x, z, out);
  }
  free(ax, az, bx, bz) { if (!this.clear(ax, az, bx, bz)) return false; const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1; for (const o of W8.block) { if (o[2] < .6) continue; const t = clamp(((o[0] - ax) * dx + (o[1] - az) * dz) / L), x = ax + dx * t - o[0], z = az + dz * t - o[1]; if (x * x + z * z < o[2] * o[2]) return false; } return true; }
  // 往玩家走该朝哪个方向（画面坐标的单位向量）；返回能不能直接看见玩家
  steer(p, out) {
    this.flow(); const c = this.city2(p, this.sv || (this.sv = V3())), P = this.P, see = this.clear(c.x, c.z, P.x, P.z), d = Math.hypot(p.x, p.z) || 1; if (d < 3 || see && this.free(c.x, c.z, P.x, P.z)) { out.set(-p.x / d, 0, -p.z / d); return see || d < 3; }
    let q = this.cell(c.x, c.z); if (q < 0) { out.set(-p.x / d, 0, -p.z / d); return see; } const W = this.NX; for (let s = 0; s < 2; s++) { let b = q, bd = this.dist[q] < 0 ? 9999 : this.dist[q]; const i = q % W, j = (q / W) | 0; for (let k = 0; k < 8; k++) { const I = i + [1, -1, 0, 0, 1, 1, -1, -1][k], J = j + [0, 0, 1, -1, 1, -1, 1, -1][k]; if (I < 0 || J < 0 || I >= W || J >= this.NZ) continue; const n = J * W + I, e = this.dist[n]; if (e < 0 || e >= bd) continue; if (k > 3 && !(this.ok[j * W + I] && this.ok[J * W + i])) continue; bd = e; b = n; } q = b; }
    const x = this.X0 + (q % W + .5) * this.CS, z = this.Z0 + (((q / W) | 0) + .5) * this.CS; this.local(x, z, out); out.sub(p).setY(0); const L = out.length(); L > .01 ? out.divideScalar(L) : out.set(-p.x / d, 0, -p.z / d); return see;
  }
  push(p, m = .35, blocks = true) { const c = this.city2(p, this.pv || (this.pv = V3())), x = c.x, z = c.z; if (this.lock) { c.x = clamp(c.x, this.lock[0], this.lock[1]); c.z = clamp(c.z, this.lock[2], this.lock[3]); } this.fix(c, x, z, m, blocks); if (c.x === x && c.z === z) return; const y = p.y; this.local(c.x, c.z, p); p.y = y; }
  stride(p, L) { const v = V3(); for (; L > 0 && Math.hypot(p.x, p.z) > 6.4; L -= .7) { this.steer(p, v); p.x += v.x * .7; p.z += v.z * .7; this.push(p); } return p; }
  /* 找一个落脚点：路程在 min..max 米之间；want：front 前方 / side 侧面和身后 / see 看得见的地方；hide：尽量别当着人面冒出来 */
  spot(min, max, want, hide) {
    this.flow(); const W = this.NX, A = [], B = [], v = V3(), tn = 1.05; for (const q of this.cells) { const d = this.dist[q] * this.CS * 1.08; if (d < min || d > max) continue; const x = this.X0 + (q % W + rnd(.2, .8)) * this.CS, z = this.Z0 + (((q / W) | 0) + rnd(.2, .8)) * this.CS, L = this.lock; if (L && (x < L[0] || x > L[1] || z < L[2] || z > L[3])) continue; this.local(x, z, v); const fr = v.z < -4 && Math.abs(v.x) < -v.z * tn; if (want === 'front' && !fr || want === 'side' && fr) continue; if (want === 'see' && (!(v.z < -4 && Math.abs(v.x) < -v.z * .62) || !this.clear(x, z, this.P.x, this.P.z))) continue; (hide && fr && Math.hypot(v.x, v.z) < 24 && this.clear(x, z, this.P.x, this.P.z) ? B : A).push([v.x, v.z]); }
    const S = A.length ? A : B; if (!S.length) return null; const s = S[Math.floor(Math.random() * S.length)]; return V3(s[0], 0, s[1]);
  }
  gap(z) { return Math.hypot(this.P.x - z.x, this.P.z - z.z); }
  // 前方开不开阔：室内和窄巷里放大招，墙和屋顶要让开
  ahead(D = 30, step = 1) { const c = -Math.sin(this.yaw), d = -Math.cos(this.yaw); let i = step; for (; i < D; i += step) if (!this.inside(this.P.x + c * i, this.P.z + d * i, .3)) break; return Math.min(i, D); }
  /* f：前进 -1..1，s：横移 -1..1，t：转身 -1..1。返回“旧画面坐标 → 新画面坐标”的变换，没动就返回 null */
  walk(f, s, t, dt) {
    const k = 1 - Math.exp(-dt * 9), kr = 1 - Math.exp(-dt * 12); this.vz += (f * (f > 0 ? 4.3 : 2.6) - this.vz) * k; this.vx += (s * 3.2 - this.vx) * k; this.vr += (t * 1.95 - this.vr) * kr; if (Math.abs(this.vz) + Math.abs(this.vx) < .02 && Math.abs(this.vr) < .004) { this.vz = this.vx = this.vr = 0; return null; }
    const ox = this.P.x, oz = this.P.z, c = Math.cos(this.yaw), n = Math.sin(this.yaw), dx = (-n * this.vz + c * this.vx) * dt, dz = (-c * this.vz - n * this.vx) * dt; this.D.copy(this.I); this.P.x += dx; this.P.z += dz; this.fix(this.P, ox, oz, .45); this.yaw += this.vr * -dt; this.dy = this.vr * -dt; this.step = Math.hypot(this.P.x - ox, this.P.z - oz); if (this.step < .3 * Math.hypot(dx, dz)) { this.vx *= .5; this.vz *= .5; } this.walked += this.step; this.apply(); this.D.premultiply(this.M); return this.D;
  }
}
World.HEAD = [[-4.05, .70, -35.7, .1980, -.045, .9792], [10.2, .70, 86.55, -.9966, -.045, -.0699]];
