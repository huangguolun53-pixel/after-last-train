/* 存档：每守完一处、每到新的一处都自动存一次，关掉网页也还在。每章各存一份，互不覆盖。
   存在这台设备的浏览器里；浏览器不让存的时候，就只在这次打开期间有效 */
const Save = {
  K: 'last-train-save', mem: null,
  all() { if (this.mem) return this.mem; let o = null; try { o = JSON.parse(localStorage.getItem(this.K)); } catch (e) { } const r = { v: 1 }; if (o && o.v === 1) for (const c of [1, 2, 3, 4]) if (this.ok(c, o[c])) r[c] = o[c]; return this.mem = r; },
  // 读回来先核对一遍：数字得是数字，关卡得存在
  ok(c, s) { if (!s || typeof s !== 'object' || !Number.isFinite(s.t)) return false; if (s.start) return true; const N = CHS[c].N, F = Number.isFinite; return Number.isInteger(s.n) && s.n >= (s.go ? -1 : 1) && !!N[s.n + (s.go ? 1 : 0)] && F(s.x) && F(s.z) && F(s.yaw) && F(s.hp) && F(s.score) && Array.isArray(s.eq) && s.eq.length === 2 && s.eq.every(k => ULTS[k]) && s.eq[0] !== s.eq[1] && (!s.am || F(s.am.m) && F(s.am.r)) && !!s.did && !!s.st; },
  write() { try { localStorage.setItem(this.K, JSON.stringify(this.mem)); } catch (e) { } },
  put(c, s) { this.all()[c] = { ...s, t: Date.now() }; this.write(); }, del(c) { delete this.all()[c]; this.write(); },
  get(c) { const s = this.all()[c]; return s ? { ...s, did: { ...s.did }, st: { ...s.st } } : null; },
  last() { const a = this.all(), L = [1, 2, 3, 4].filter(c => a[c]).sort((p, q) => a[q].t - a[p].t); return L[0] || 0; },
  zone(c, i) { return CHS[c].W.zones[i].n; },
  // 停在哪儿：“宴会厅”，或者“去宴会厅的路上”
  at(c, s) { return s.start ? this.zone(c, 0) : s.go ? '去' + this.zone(c, s.n + 1) + '的路上' : this.zone(c, s.n); },
  btn(c, s) { return s.go ? '继续前往' + this.zone(c, s.n + 1) : '从' + this.zone(c, s.n) + '继续'; }
};
const SaveMix = {
  // n：第几处。go：这一处已经守完，正要去下一处
  save(n, go) {
    if (this.rty || !go && n < 1 || !NIGHTS[n + (go ? 1 : 0)]) return; const S = this.city.south, T = this.tale, P = this.world.P, vis = L => (L || []).map(m => m.visible ? 1 : 0), did = {}; for (const k in T.did) if (typeof T.did[k] !== 'object') did[k] = T.did[k];
    this.ck = { n, go: go ? 1 : 0, x: P.x, z: P.z, yaw: this.world.yaw, hp: this.hp, am: this.ammo ? { m: this.ammo.m, r: this.ammo.r } : null, eq: [...this.eq], score: this.score, kills: this.kills, maxCombo: this.maxCombo, st: { ...this.st }, did, got: T.got, nm: vis(T.nm), kit: vis(S.kit), ams: vis(S.am), tries: 0, input: this.input }; Save.put(CHAP, this.ck); const e = $('svd'); e.classList.remove('go'); void e.offsetWidth; e.classList.add('go');
  },
  // 从存档接着玩。load：是从首页读回来的，不算倒下一次
  retry(load) {
    const s = this.ck; if (!s) return this.begin(this.input); if (!load) { s.tries++; Save.put(CHAP, s); } this.dm = null; this.size(); this.reset(); this.sfx.init(); this.mode = 'play'; G.uDawn.value = 0; this.pitch = 0; this.aimMode(!this.touchy && !matchMedia('(pointer:coarse)').matches); this.grab();
    Object.assign(this, { night: s.go ? s.n : s.n - 1, hp: Math.min(HPM, Math.max(s.hp, Math.round(HPM * .7))), eq: [...s.eq], swd: s.n < 0 ? 0 : 1, score: s.score, kills: s.kills, maxCombo: s.maxCombo, st: { ...s.st }, hard: Math.max(.76, 1 - .08 * s.tries) * (this.dfH || 1) * this.cf('h') }); const S = this.city.south, T = this.tale, W = this.world, Z = W8.zones[Math.max(0, s.n)], put = (L, v) => (L || []).forEach((m, i) => { m.visible = v && v[i] !== undefined ? !!v[i] : true; });
    if (W.inside(s.x, s.z, .1)) W.set(s.x, s.z, s.yaw); else W.set(Z.x, Z.z, s.yaw); T.did = { ...s.did }; T.got = s.got || 0; put(T.nm, s.nm); put(S.kit, s.kit); if (s.am) { this.ammo = { m: Gun.MAG, r: Math.max(90, s.am.m + s.am.r - Gun.MAG) }; document.body.classList.add('hasgun'); put(S.am, s.ams); }
    this.rty = 1; if (s.go) { const N = NIGHTS[Math.max(0, s.n)]; this.city.setBoard(N.t, N.l); this.depart(); } else { this.layout(s.n); this.next(); } this.rty = 0; this.hud(true); this.sfx.blade('draw');
  },
  resume(input, c) { const s = Save.get(c); if (!s || s.start) return this.begin(input, c); this.setChapter(c); this.useInput(input); this.ck = s; this.retry(1); }
};
Object.assign(Game.prototype, SaveMix);
