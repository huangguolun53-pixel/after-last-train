/* 讲故事的部分：每一章里要做的事（QST）、打完首领以后走到下一章去的那段路（EPI）、路边可看可不看的东西（XTR）、藏起来的彩蛋。
   没有僵尸的时候谁也不催你：走过去、看、听、想，做完一件才指下一件 */
const QST = { 1: {}, 2: {}, 3: {} }, EPI = {}, XTR = { 1: [], 2: [], 3: [], 4: [] };
/* 彩蛋：找到过的一直记在这台设备上，不跟着存档走 */
const Egg = {
  K: 'last-train-eggs', m: null, all() { if (this.m) return this.m; let o = []; try { o = JSON.parse(localStorage.getItem(this.K)) || []; } catch (e) { } return this.m = Array.isArray(o) ? o.filter(k => typeof k === 'string') : []; },
  tot() { return Object.values(XTR).flat().filter(q => q.egg).length; }, has(k) { return this.all().includes(k); }, n() { const L = Object.values(XTR).flat().filter(q => q.egg).map(q => q.k); return this.all().filter(k => L.includes(k)).length; },
  find(k, n) { if (this.has(k)) return 0; this.m.push(k); try { localStorage.setItem(this.K, JSON.stringify(this.m)); } catch (e) { } const e = $('egg'); if (e) { $('eggN').textContent = n; $('eggC').textContent = this.n() + ' / ' + this.tot(); e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); } game.sfx.play('lding', { v: .5, r: 1.5 }); return 1; }
};
{ const s = document.createElement('style'); s.textContent = `#egg{position:absolute;left:50%;top:15%;transform:translateX(-50%);padding:10px 20px 11px;background:linear-gradient(90deg,#0000,#0c1212d9 18%,#0c1212d9 82%,#0000);text-align:center;opacity:0;pointer-events:none;color:#d9d2bd;font-size:15px;line-height:1.5;white-space:nowrap}#egg b{display:block;font-weight:700;font-size:18px;color:#f0e6c8}#egg.go{animation:egg 5.2s ease-out}@keyframes egg{0%{opacity:0;transform:translate(-50%,8px)}9%,80%{opacity:1;transform:translate(-50%,0)}100%{opacity:0;transform:translate(-50%,-4px)}}#cap5{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .9s}#cap5::before,#cap5::after{content:"";position:absolute;left:0;right:0;height:9vh;background:#000}#cap5::before{top:0}#cap5::after{bottom:0}body.cine #cap5{opacity:1}body.cine :is(#way,#map,#ulb,#wpn,#hp,#banner,.ulb){opacity:0!important}#eye5{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none}`; document.head.append(s); const a = () => { if ($('egg')) return; const e = document.createElement('div'); e.id = 'egg'; e.setAttribute('role', 'status'); e.innerHTML = '<b id="eggN"></b><span>彩蛋 <span id="eggC"></span></span>'; const c = document.createElement('div'); c.id = 'cap5'; const y = document.createElement('div'); y.id = 'eye5'; $('hud').append(c, e); $('hud').parentNode.append(y); }; document.readyState === 'loading' ? addEventListener('DOMContentLoaded', a) : a(); }
const Story = {
  qL() { const go = this.G.go; return go ? go.pr ? PRO4 : go.ep ? EPI[CHAP] : (QST[CHAP] || {})[go.i] || null : null; },
  qNow() { const L = this.qL(); return L ? L.find(q => !this.did['q' + q.k]) || null : null; },
  aimQ() { if (this.qb) return this.qa || null; const q = this.qNow(); if (!q) return this.qa = null; const p = typeof q.p === 'function' ? q.p(this) : q; const o = this.qa && this.qa.k === q.k ? this.qa : { k: q.k, n: q.n, r: 0, lift: 1 }; o.x = p.x; o.z = p.z; return this.qa = o; },
  quiet(r = 5) { return !this.G.foes.some(f => !f.dead && !f.calm && !f.nap && !LIE(f) && !(f.hold > 5) && FAR(f.g.position) < r && f.los !== false); },
  doQ(q) { this.did['q' + q.k] = 1; const T = this; if (!q.f) return; this.qb = 1; this.play((function* () { yield* q.f(T, T.G, T.G.sfx) || []; T.qb = 0; })()); },
  tickQ(raw, off) {
    const G0 = this.G; G0.sitK = lerp(G0.sitK || 0, this.sit5 ? 1 : 0, 1 - Math.exp(-raw * 2.2)); G0.tickAct(); if (G0.calm) G0.wp = 'none'; if (off || !G0.go) return; const q = this.qb ? null : this.qNow(); if (q) { if (q.pre && !this.did['r' + q.k]) { this.did['r' + q.k] = 1; q.pre(this, G0, G0.sfx); } G0.go.t5 = (G0.go.t5 || 0) + raw; if (q.say && !this.did['s' + q.k] && (G0.go.ep || G0.go.pr || G0.go.t5 > 3.6)) { this.did['s' + q.k] = 1; G0.say(q.say); } if (!q.act && this.d(this.aimQ().x, this.qa.z) < (q.r || 2) && this.quiet(9)) this.doQ(q); }
    if (G0.go.ep || (QST[CHAP] || {})[G0.go.i]) { G0.vc = 9; G0.tc = Math.max(G0.tc || 0, 6); G0.sq = []; } if (this.ride5) this.ride5(raw);
  },
  // 现在能动手的东西（城市坐标）
  spots5() { const L = [], G0 = this.G, P = G0.world.P; if (this.qb && !this.ride5 || !this.quiet()) return L; const q = !this.qb && this.qNow(); if (q && q.act) { const a = this.aimQ(); L.push({ x: a.x, z: a.z, r: q.r || 1.9, t: q.act, f: () => q.q5 ? G0.qzOpen(q.q5) : this.doQ(q), y: q.y }); } for (const e of XTR[CHAP] || []) { if (Math.abs(e.x - P.x) > 4 || Math.abs(e.z - P.z) > 4 || e.on && !e.on(this)) continue; if (this.did['x' + e.k] && !e.re) continue; L.push({ x: e.x, z: e.z, r: e.r || 1.7, t: e.t, f: () => { this.did['x' + e.k] = 1; if (e.egg) Egg.find(e.k, e.egg); const g = e.f && e.f(this, G0, G0.sfx); if (g && g.next) this.play(g); } }); } return L; },
  *lines(L, g = 3.4) { for (const s of L) { if (typeof s === 'number') { yield s; continue; } this.G.say(s); yield Math.max(g, 1.1 + s.length * .13); } },
  // 平静地站着或坐着的人：不会动手，也打不到
  npc(x, z, yaw = 0, o = {}) { self.NB5 = o.uni === undefined ? null : o.uni === 1 ? 'c' : 'a'; const f = this.foe('jelly', x, z, o.vf || '', { hold: 1e9, mute: 1, calm: 1, tl: o.tl || (Math.random() < .5 ? .25 : -.25) }); self.NB5 = null; if (o.uni !== undefined && self.UM) { const n = f.z.name0, k = Uni.has(n, o.uni) ? o.uni : Uni.has(n, 0) ? 0 : Uni.has(n, 1) ? 1 : -1; if (k >= 0) { if (f.rb) { f.z.g.remove(f.rb.m); f.rb = null; } f.rb = new Uni(f.z, k); f.rb.u.uCln.value = 1; f.rb.u.uTo.value = 0; } } f.z.u.uPale.value = o.uni === 1 ? .5 : 0; f.z.u.uRot.value.set(0, 0, 0, 0); f.z.u.uWet && (f.z.u.uWet.value = 0); f.z.u.uEy.value = 0; f.sit = o.sit || 0; f.s0 = o.s0 || 1; f.los = false; f.z.first = 1; f.z.stut = 0; f.yaw0 = yaw; f.cx5 = x; f.cz5 = z; f.g.rotation.y = f.yaw = yaw - this.G.world.yaw; f.move(.02); (this.np5 = this.np5 || []).push(f); return f; },
  npcs() { for (const f of this.np5 || []) if (!f.gone && !f.dead) { f.g.rotation.y = f.yaw = f.yaw0 - this.G.world.yaw; this.G.world.local(f.cx5, f.cz5, f.g.position); } },
  unpc(L = this.np5 || []) { for (const f of L) { f.remove(); } this.G.foes = this.G.foes.filter(f => !L.includes(f)); this.np5 = (this.np5 || []).filter(f => !L.includes(f)); },
  *shut5(a, b, d, c) { const e = $('eye5'); if (!e) return; e.style.background = c || '#000'; for (let t = 0; t < 1; t += .04 / d) { e.style.opacity = lerp(a, b, smooth(0, 1, t)); yield .04; } e.style.opacity = b; },
  // 慢慢把视线转过去；x、z 是城市坐标，pi 是抬头低头
  *look5(x, z, pi = 0, px, pz) { const G0 = this.G, W = G0.world, P = W.P, x0 = P.x, z0 = P.z, X = px === undefined ? x0 : px, Z = pz === undefined ? z0 : pz, y0 = W.yaw, y1 = y0 + TURN(Math.atan2(-(x - X), -(z - Z)) - y0), p0 = G0.pitch || 0; for (let t = 0; t < 1; t += .035) { const k = smooth(0, 1, t); W.set(lerp(x0, X, k), lerp(z0, Z, k), lerp(y0, y1, k)); G0.pitch = lerp(p0, pi, k); yield .03; } },
  cine(on) { document.body.classList.toggle('cine', !!on); },
  dip(v) { const e = $('eye5'); if (e) e.style.opacity = v; }
};
Object.assign(Tale.prototype, Story);
{
  const T = Tale.prototype, tk = T.tick, rs = T.reset, P0 = Game.prototype;
  T.tick = function (raw, off) { SC5.cur ? this.tick5(raw, off) : tk.call(this, raw, off); if (this.np5 && this.np5.length) this.npcs(); if (CHAP !== 4 || this.G.go && (this.G.go.ep || this.G.go.pr)) this.tickQ(raw, off); };
  // 在章节之间的小场景里：只留眼睛、箭头、脚步快慢和正在演的那段戏
  T.tick5 = function (raw, off) { const G0 = this.G, s = SC5.cur, S = G0.sfx; this.eyes(raw); this.guide(raw, off); S['amb' + CHAP + 'v'] = s.amb || {}; if (off) return; const k = this.creep || 1; this.slow = lerp(this.slow, k, 1 - Math.exp(-raw * (k > this.slow ? 6 : k < .3 ? 9 : 2))); if (this.w) this.pose(raw); for (const q of [...this.run]) { q.w -= raw; for (let i = 0; q.w <= 0 && i < 20; i++) { const v = q.g.next(); if (v.done) { this.run.splice(this.run.indexOf(q), 1); break; } q.w += v.value; if (!v.value) { q.w = .0001; break; } } } };
  T.reset = function () { this.qa = null; this.qb = 0; this.sit5 = 0; this.ride5 = null; this.np5 = []; this.G.calm = 0; this.G.ep5 = 0; this.G.sitK = 0; this.dip(0); this.cine(0); rs.call(this); };
  const n4 = P0.near4; P0.near4 = function () {
    const T1 = this.tale; if (CHAP === 4 && !(this.go && (this.go.ep || this.go.pr))) { const a = n4.call(this); if (a) return a; } if (!T1 || this.mode !== 'play' || this.lurk || this.bo || this.vo || this.ult || this.dom || this.tem || this.sea && this.sea.t < Pyre.TS || this.mug && this.mug.on) return null;
    const W = this.world, P = W.P, fx = -Math.sin(W.yaw), fz = -Math.cos(W.yaw); let b = null, bd = 9; for (const s of T1.spots5()) { const dx = s.x - P.x, dz = s.z - P.z, d = Math.hypot(dx, dz); if (d > s.r) continue; const c = d < .95 ? 1 : (dx * fx + dz * fz) / d; if (c < .3) continue; const k = d * (1.6 - c); if (k < bd) { bd = k; b = s; } } return b;
  };
  const ta = P0.tickAct; P0.tickAct = function () { if (!this.qzE && this.qzInit) this.qzInit(); return ta.call(this); };
  const ds = P0.dest; P0.dest = function () { if (this.go && (CHAP !== 4 || this.go.ep || this.go.pr)) { const a = this.tale.aimQ(); if (a) return a; if (this.go.ep || this.go.pr) return this.tale.ql5 || W8.zones[this.go.pr ? 0 : LAST]; } return ds.call(this); };
  const sg = P0.stepGo; P0.stepGo = function (dt) { if (this.go && (this.go.ep || this.go.pr || CHAP !== 4 && this.tale.aimQ())) { this.go.z = 1e9; this.go.idle = 0; this.go.told = 1; if (this.go.ep || this.go.pr) return; } return sg.call(this, dt); };
  const er = P0.eerie; P0.eerie = function (raw) { if (this.calm) { this.watch.hide && !this.watch.hold && this.watch.hide(); return; } return er.call(this, raw); };
  for (const k of ['castViolet', 'castDomain', 'castPyre', 'castTemple']) { const c = P0[k]; P0[k] = function (...a) { if (this.calm) return; return c.apply(this, a); }; }
  const ic = P0.icing; if (ic) P0.icing = function (...a) { return this.calm ? false : ic.apply(this, a); };
  /* 打倒首领以后不马上结算：路还没走完 */
  const wn = P0.win; P0.win = function () { if (EPI[CHAP] && !this.ep5 && !SC5.skip) return this.epi(); return wn.call(this); };
  P0.epi = function () {
    const T1 = this.tale; this.ep5 = 1; this.calm = 1; this.night = LAST; this.q0 = []; this.sq = []; this.bn = 1e9; this.bd = 1; this.nt = 0; this.lights(); this.world.lock = null; this.world.gates = {}; this.gate(0); this.sfx.tense(0); this.sfx.breathe(0); this.wp = 'none'; this.hp = HPM; Save.del(CHAP); if (CHS[CHAP + 1] && !Save.get(CHAP + 1)) Save.put(CHAP + 1, { start: 1, input: this.input }); this.go = { i: LAST, t: 0, z: 1e9, ep: 1 }; for (const k in T1.did) if (/^[qs]e\d/.test(k)) delete T1.did[k]; T1.creep = 0; T1.ep0 && T1.ep0(CHAP); this.hud(true); this.ahead5(CHAP + 1);
  };
  // 过场演完：直接接进下一章，不跳结算页
  P0.epiEnd = function () { if (!CHS[CHAP + 1]) { this.ep5 = 1; return wn.call(this); } this.mode = 'end'; this.won = false; if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); this.lights(); if (this.score > this.best) { this.best = this.score; try { localStorage.setItem('last-train-best', this.best); } catch (e) { } } this.tale.cine(0); UI.ch = CHAP + 1; try { localStorage.setItem('last-train-ch', CHAP + 1); } catch (e) { } UI.ride(this.input, CHAP + 1); this.tale.dip(0); };
  // 趁你走路，先把下一章的大文件悄悄下载好
  P0.ahead5 = function (n) { const L = { 2: ['js/kim2.js', 'js/sounds2.js', 'js/props3.js', 'js/ao2.js', 'tex/g0.webp', 'tex/g0n.webp', 'tex/g1.webp', 'tex/g1n.webp', 'tex/g3.webp', 'tex/g3n.webp', 'tex/inn.webp', 'tex/innn.webp'], 3: ['js/uni3.js', 'js/sounds3.js', 'js/props4.js', 'js/ao3.js', 'tex/sch.webp', 'tex/schn.webp', 'tex/gym.webp', 'tex/gymn.webp'], 4: ['js/uni4.js', 'js/sounds4.js', 'js/props5.js', 'js/ao4.js', 'tex/shp.webp', 'tex/shpn.webp'] }[n] || []; if (this['ok' + n] || !L.length || !self.fetch) return; const q = (document.querySelector('script[src*="story.js"]') || { src: '' }).src.replace(/^[^?]*/, ''); (async () => { for (const u of L) { try { const r = await fetch(u + (/\.js$/.test(u) ? q : '')); await r.arrayBuffer(); } catch (e) { return; } } })(); };
  // 校服要到第三章才下载；过场里先用到，就提前拿来
  P0.uni5 = function () { if (self.UM && Object.keys(self.UM).length > 6 || this.un5) return this.un5 || Promise.resolve(); const q = (document.querySelector('script[src*="story.js"]') || { src: '' }).src.replace(/^[^?]*/, ''); return this.un5 = new Promise(r => { const s = document.createElement('script'); s.src = 'js/uni3.js' + q; s.onload = s.onerror = () => r(); document.head.append(s); }); };
  /* 第二、三章也可以从一段平静的路开始：先走完 QST[章][0]，再打第一场 */
  const nx = P0.next, ly = P0.layout; P0.next = function () { if (CHAP === 4 && this.night === -1 && !this.go && !this.tale.did.go0 && !this.tale.did.pr4 && !SC5.skip) { this.tale.did.pr4 = 1; this.calm = 1; this.go = { i: 0, t: 0, z: 1e9, pr: 1 }; this.q0 = []; this.nt = 0; this.bn = 1e9; this.sq = []; this.tale.pro4(); return; } if (CHAP !== 4 && QST[CHAP][0] && this.night === -1 && !this.go && !this.tale.did.go0 && !SC5.skip) { this.tale.did.go0 = 1; this.night = -1; this.rty = 1; this.depart(); this.rty = 0; this.ck = null; Save.put(CHAP, { start: 1, input: this.input }); this.calm = 1; this.tale.pro0 && this.tale.pro0(CHAP); return; } if (this.night === -1 && !this.ep5) this.calm = 0; return nx.call(this); };
  P0.layout = function (i) { if (CHAP !== 4 && i === 0 && QST[CHAP][0] && !this.tale.did.go0 && !SC5.skip) return; return ly.call(this, i); };
}
{ const W0 = Walker.prototype, hp = W0.hitPoints, hu = W0.hurt; W0.hitPoints = function () { return this.calm ? [] : hp.call(this); }; W0.hurt = function (...a) { if (this.calm) return; return hu.apply(this, a); }; }
/* 只用来读的东西：放大了看一张纸、一张照片。没有对错，看完就合上 */
const READ5 = (k, h, s, t, ok = '收好') => { QZ[k] = { h, s, read: t, ok }; };
{ const sv = Tale.prototype.solve4; Tale.prototype.solve4 = function (id, q) { if (this.rd5 && this.rd5[id]) { const f = this.rd5[id]; delete this.rd5[id]; return f(q); } if (QZ[id] && QZ[id].s5) return QZ[id].s5(this, q); return sv ? sv.call(this, id, q) : undefined; }; const wr = Tale.prototype.wrong4; Tale.prototype.wrong4 = function (id, q) { if (QZ[id] && QZ[id].w5) return QZ[id].w5(this, q); if (CHAP !== 4) return null; return wr ? wr.call(this, id, q) : null; };
  // 打开一样东西，看完再往下演
  Tale.prototype.show5 = function* (id) { let ok = 0; (this.rd5 = this.rd5 || {})[id] = () => { ok = 1; }; this.G.qzOpen(id); while (!ok && (this.G.qz || this.G.mode === 'pause')) yield .1; yield .2; }; }

{ const B = Foe.prototype.body; Foe.prototype.body = function (n, s) { return B.call(this, self.NB5 || n, s); }; }
