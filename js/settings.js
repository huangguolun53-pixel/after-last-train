/* 设置：游戏、画面、声音、操作四栏。改了马上生效，记在这台设备的浏览器里。
   每一项：k 存的名字，d 默认值，t 控件（seg 几选一、range 滑块、sw 开关），f 怎么用上去 */
const Keys = {
  A: [['KeyW', '前进'], ['KeyS', '后退'], ['KeyA', '左移'], ['KeyD', '右移'], ['KeyE', '紫曜'], ['KeyQ', '归墟'], ['KeyG', '无灯寺'], ['KeyF', '燎原'], ['KeyV', '霜壁'], ['KeyR', '换弹'], ['KeyC', '换大招'], ['KeyX', '查看、动手'], ['Digit1', '拿刀'], ['Digit2', '拿枪'], ['Tab', '大地图'], ['KeyM', '静音']], map: {},
  NM: { Tab: 'Tab', CapsLock: 'Caps', ShiftLeft: 'Shift', ShiftRight: 'R Shift', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/' },
  // 按下的是哪个键 → 游戏里当成哪个键。默认键被挪走以后，原来那个键就不再管用
  of(c) { const m = this.map; for (const [a] of this.A) if (m[a] === c) return a; for (const [a] of this.A) if (a === c) return m[a] ? '' : a; return c; },
  at(a) { return this.map[a] || a; }, can(c) { return /^(Key[A-Z]|Digit\d|Numpad\d)$/.test(c) || c in this.NM; },
  label(a) { const c = this.at(a); return this.NM[c] || c.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num '); },
  // 换键：别的动作正占着这个键，就两边对调
  set(a, c) { const old = this.at(a), b = this.A.find(([q]) => q !== a && this.at(q) === c); this.map[a] = c; if (b) this.map[b[0]] = old; for (const k in this.map) if (this.map[k] === k) delete this.map[k]; this.save(); this.paint(); return b; },
  save() { Opt.put('keys', JSON.stringify(this.map)); },
  load() { let m = null; try { m = JSON.parse(localStorage.getItem('last-train-keys')); } catch (e) { } this.map = {}; if (m && typeof m === 'object') { for (const [a] of this.A) if (typeof m[a] === 'string' && m[a] !== a && this.can(m[a])) this.map[a] = m[a]; const u = this.A.map(([a]) => this.at(a)); if (new Set(u).size !== u.length) this.map = {}; } this.paint(); },
  // 页面上写着按键的地方跟着变：data-kt="按 # 换弹"，# 换成现在的键
  paint() { document.querySelectorAll('[data-kt]').forEach(e => { const s = e.dataset.kt.replace('#', this.label(e.dataset.key)); if (e.textContent !== s) e.textContent = s; }); }
};
const Opt = {
  v: {}, tab: 'game',
  get(k, d, lo, hi) { try { const v = localStorage.getItem('last-train-' + k); if (v === null || v === '') return d; const n = +v; return Number.isFinite(n) ? clamp(n, lo, hi) : d; } catch (e) { return d; } },
  put(k, v) { try { localStorage.setItem('last-train-' + k, v); } catch (e) { } },
  tabs: [['game', '游戏'], ['view', '画面'], ['sound', '声音'], ['ctrl', '操作']],
  list() {
    const g = game, S = g.sfx; return this.L || (this.L = [
      { p: 'game', k: 'dif', d: 1, t: 'seg', n: '难度', o: ['轻松', '普通', '困难'], s: ['僵尸少一些、慢一些，咬一口也没那么疼', '原本的难度', '僵尸多四分之一，跑得更快，咬得更疼'], f: v => { const old = g.dfH || 1; [g.dfH, g.dfD, g.dfN] = [[.82, .65, .8], [1, 1, 1], [1.18, 1.3, 1.25]][v]; g.hard = (g.hard || 1) / old * g.dfH; } },
      { p: 'game', t: 'lang', n: '语言', o: ['中文', 'English'] },
      { p: 'view', k: 'gfx', d: 0, t: 'seg', n: '画质', o: ['自动', '低', '中', '高', '最高'], s: ['卡的时候自己降一点，顺了再升回来', '最流畅，细节会少一些', '流畅和清晰各占一半', '清晰，需要像样的显卡', '最清晰，显卡要好'], f: v => g.setGfx(v) },
      { p: 'view', k: 'bri', d: 1, t: 'range', n: '亮度', a: [.7, 1.6, .05], w: v => Math.round(v * 100) + '%', f: v => { g.fu.uGm.value = 1 / v; } },
      { p: 'view', k: 'fov', d: 62, t: 'range', n: '视野', h: '数字越大，两边看到的越多', a: [54, 86, 1], w: v => v + '°', f: v => { g.fvd = v - 62; if (g.mode !== 'play') { g.cam.fov = (g.W / g.H < .8 ? 78 : 62) + g.fvd; g.cam.updateProjectionMatrix(); } } },
      { p: 'view', k: 'calm', d: g.reduced ? 1 : 0, t: 'sw', n: '减少晃动和闪光', f: v => { g.reduced = !!v; } },
      { p: 'view', k: 'fps', d: 0, t: 'sw', n: '显示帧数', f: v => { $('fps').hidden = !v; } },
      ...(document.fullscreenEnabled ? [{ p: 'view', t: 'full', n: '全屏' }] : []),
      { p: 'sound', k: 'vol', d: 1, t: 'range', n: '总音量', a: [0, 1, .05], w: v => Math.round(v * 100) + '%', f: v => S.loud(v * v) },
      { p: 'sound', k: 'vmus', d: 1, t: 'range', n: '音乐', a: [0, 1, .05], w: v => Math.round(v * 100) + '%', f: v => S.level('um', v * v) },
      { p: 'sound', k: 'vsfx', d: 1, t: 'range', n: '音效', h: '脚步、叫声、武器、雨声', a: [0, 1, .05], w: v => Math.round(v * 100) + '%', f: v => S.level('out', v * v) },
      { p: 'ctrl', k: 'sens', d: 1, t: 'range', n: '转视角的灵敏度', a: [.3, 3, .1], w: v => v.toFixed(1), f: v => { g.sens = v; } },
      { p: 'ctrl', k: 'asens', d: 1, t: 'range', n: '开镜时的灵敏度', a: [.3, 2, .1], w: v => v.toFixed(1), f: v => { g.asens = v; } },
      { p: 'ctrl', k: 'adsm', d: 0, t: 'seg', n: '开镜方式', kb: 1, o: ['按住右键', '点一下右键'], s: ['松开就放下', '再点一下才放下'], f: v => { g.adsm = v; g.adsT = 0; } },
      { p: 'ctrl', k: 'ges', d: 1, t: 'seg', n: '手势判定', o: ['灵敏', '标准', '严格'], s: ['比一下就放，偶尔会认错', '举稳了再放', '举得久一点才放，几乎不会自己放出来'], f: v => { self.Gesture.tune = [[-.14, .4], [0, 1], [.12, 2.2]][v]; } },
      { p: 'ctrl', k: 'inv', d: 0, t: 'sw', n: '上下反转', h: '鼠标往上推，视角往下看', kb: 1, f: v => { g.invY = v ? -1 : 1; } },
      { p: 'ctrl', t: 'keys', n: '按键', kb: 1 }
    ]);
  },
  init() {
    for (const o of this.list()) if (o.k) { const m = o.a || [0, o.o ? o.o.length - 1 : 1]; let v = this.get(o.k, o.d, m[0], m[1]); if (o.t !== 'range') v = Math.round(v); this.v[o.k] = v; o.f(v); } Keys.load(); this.build();
    document.querySelectorAll('[data-opt]').forEach(b => { b.onclick = () => this.open(); }); addEventListener('keydown', e => this.key(e), true); document.addEventListener('fullscreenchange', () => this.sync());
  },
  set(o, v) { this.v[o.k] = v; o.f(v); this.put(o.k, v); this.sync(); },
  build() {
    const L = this.list(), row = (o, i) => { const h = o.s ? `<small data-s="${i}"></small>` : o.h ? `<small>${o.h}</small>` : '', nm = `<span class="on" id="op${i}n"><b>${o.n}</b>${h}</span>`, kb = o.kb ? ' kbo' : '';
      if (o.t === 'keys') return `<div class="opk${kb}"><span class="on"><b>按键</b><small id="opH">点一下要改的键，再按新的键。右键和空格不能改</small></span><div id="opK">${Keys.A.map(([a, n]) => `<button type="button" data-a="${a}"><span>${n}</span><kbd></kbd></button>`).join('')}</div></div>`;
      const c = o.t === 'range' ? `<input type="range" data-i="${i}" min="${o.a[0]}" max="${o.a[1]}" step="${o.a[2]}" aria-labelledby="op${i}n"><output class="num" data-o="${i}"></output>` : o.t === 'sw' ? `<button type="button" class="osw" role="switch" data-i="${i}" aria-labelledby="op${i}n"><i></i></button>` : o.t === 'full' ? `<button type="button" class="osw" role="switch" data-full aria-labelledby="op${i}n"><i></i></button>` : `<span class="oseg" role="group" aria-labelledby="op${i}n">${o.o.map((n, j) => `<button type="button" data-i="${i}" data-j="${j}"${o.t === 'lang' && j ? ' lang="en"' : ''}>${n}</button>`).join('')}</span>`;
      return `<div class="opr${kb}">${nm}<span class="oc">${c}</span></div>`; };
    $('opT').innerHTML = this.tabs.map(([p, n]) => `<button type="button" role="tab" id="opt-${p}" aria-controls="opp-${p}" data-p="${p}">${n}</button>`).join(''); $('opB').innerHTML = this.tabs.map(([p]) => `<div role="tabpanel" id="opp-${p}" aria-labelledby="opt-${p}" data-p="${p}">${L.map((o, i) => o.p === p ? row(o, i) : '').join('')}</div>`).join('');
    $('opT').onclick = e => { const b = e.target.closest('button'); if (b) this.go(b.dataset.p); }; $('opT').onkeydown = e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; const n = this.tabs.length, i = this.tabs.findIndex(t => t[0] === this.tab), p = this.tabs[(i + d + n) % n][0]; this.go(p); $('opt-' + p).focus(); };
    $('opB').oninput = e => { const o = L[e.target.dataset.i]; if (o) this.set(o, +e.target.value); };
    $('opB').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.a) return this.listen(b); if ('full' in b.dataset) { const q = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); q && q.catch && q.catch(() => { }); return; } const o = L[b.dataset.i]; if (!o) return; if (o.t === 'lang') { Lang.set(+b.dataset.j, 1); return this.sync(); } this.set(o, o.t === 'sw' ? this.v[o.k] ? 0 : 1 : +b.dataset.j); };
    $('opOk').onclick = () => this.back(); $('opR').onclick = () => { const b = $('opR'); if (!this.sure) { this.sure = setTimeout(() => { this.sure = 0; b.textContent = '恢复默认'; }, 6000); b.textContent = '再点一次就恢复'; return; } clearTimeout(this.sure); this.sure = 0; b.textContent = '恢复默认'; for (const o of L) if (o.k) { this.v[o.k] = o.d; o.f(o.d); this.put(o.k, o.d); } Keys.map = {}; Keys.save(); Keys.paint(); this.sync(); };
    this.go('game'); this.sync();
  },
  go(p) { this.quiet(); this.tab = p; document.querySelectorAll('#opT button').forEach(b => { const on = b.dataset.p === p; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; }); document.querySelectorAll('#opB>div').forEach(d => { d.hidden = d.dataset.p !== p; }); $('opB').scrollTop = 0; },
  // 把控件画成现在的值
  sync() {
    const L = this.list(); document.querySelectorAll('#opB [data-i]').forEach(e => { const o = L[e.dataset.i], v = this.v[o.k]; if (o.t === 'range') { e.value = v; e.style.setProperty('--p', (v - o.a[0]) / (o.a[1] - o.a[0]) * 100 + '%'); document.querySelector(`#opB [data-o="${e.dataset.i}"]`).textContent = o.w(v); } else if (o.t === 'sw') e.setAttribute('aria-checked', !!v); else e.setAttribute('aria-pressed', +e.dataset.j === (o.t === 'lang' ? Lang.en : v)); });
    document.querySelectorAll('#opB [data-s]').forEach(e => { const o = L[e.dataset.s], s = o.s[this.v[o.k]]; if (e._s !== s) { e._s = s; e.textContent = s; } }); const f = document.querySelector('#opB [data-full]'); if (f) f.setAttribute('aria-checked', !!document.fullscreenElement); document.querySelectorAll('#opK button').forEach(b => { b.lastChild.textContent = Keys.label(b.dataset.a); b.classList.toggle('ch', !!Keys.map[b.dataset.a]); });
  },
  open() { this.from = document.body.dataset.ui === 'paused' ? 'paused' : 'home'; this.sync(); UI.show('opts'); $('opt-' + this.tab).focus({ preventScroll: true }); game.sfx.init(); },
  back() { this.quiet(); game.keys = {}; UI.show(this.from || 'home'); if (this.from === 'paused') $('pGo').focus(); },
  /* 改键 */
  hint(s) { const h = $('opH'); if (h) h.textContent = s || '点一下要改的键，再按新的键。右键和空格不能改'; },
  quiet() { if (this.on) { this.on.classList.remove('wait'); this.on = null; this.sync(); } this.hint(); },
  listen(b) { const same = this.on === b; this.quiet(); if (same) return; this.on = b; b.classList.add('wait'); b.lastChild.textContent = '…'; this.hint('按一下新的键。不改了就按 Esc'); },
  key(e) {
    if (document.body.dataset.ui !== 'opts') return; if (!this.on) { if (e.code === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); this.back(); } else if (!/^(Tab|Enter|Space|Arrow|Home|End|Page)/.test(e.code)) e.stopImmediatePropagation(); return; }
    e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; if (e.code === 'Escape') return this.quiet(); if (!Keys.can(e.code)) return this.hint('这个键不能用，换一个'); const b = this.on, w = Keys.set(b.dataset.a, e.code); this.quiet(); if (w) this.hint(`和「${w[1]}」对调了`); b.focus({ preventScroll: true });
  }
};
const OptMix = {
  // 画质：自动的时候由程序盯着帧数调；其他几档固定不动
  setGfx(v) { const old = this.gfx; this.gfx = v; this.ft.length = 0; const C = this.city; this.rn0 = this.rn0 || [C.rainMesh.geometry.instanceCount, C.splash.instanceCount]; if (v) { this.k = [1, .6, .8, 1, 1][v]; this.q = 0; C.skip = v === 1 ? 3 : v === 2 ? 2 : this.input === 'cam' ? 2 : 1; C.rainMesh.geometry.instanceCount = v === 1 ? 900 : this.rn0[0]; C.splash.instanceCount = v === 1 ? 300 : this.rn0[1]; this.size(); } else { this.pq = null; if (old) this.setLv(0); else this.size(); } },
  /* 自动画质分成一级一级的：0 是屏幕该有的清晰度，先省倒影和雨，再降分辨率；显卡还有余力就往 0 以上走，高分屏会更清楚 */
  setLv(i) { this.lv = i; const C = this.city, [k, q] = i < 0 ? [[1.2, 0], [1.42, 0]][-i - 1] : [[1, 0], [1, 1], [.90, 1], [.90, 2], [.80, 2], [.80, 3], [.70, 3], [.60, 3]][i]; this.k = k; this.q = q; this.rn0 = this.rn0 || [C.rainMesh.geometry.instanceCount, C.splash.instanceCount]; C.skip = Math.max(this.input === 'cam' ? 2 : 1, q + 1); C.rainMesh.geometry.instanceCount = q > 1 ? 900 : this.rn0[0]; C.splash.instanceCount = q > 1 ? 300 : this.rn0[1]; this.size(); },
  // 每半秒看一次中位帧间隔。连着两秒都慢才降一级，顺了一阵子就升回来；刚打开、刚载入、刚从暂停回来的那几秒不算数
  perf(d) {
    if (this.dp0 && this.dp0 !== devicePixelRatio) this.size(); if (this.gfx) return; const F = this.ft, s = this.pq || (this.pq = { w: 3, bad: 0, good: 0, need: 12, up: -99, m0: 0, off: 0, t: 0 }); s.t += Math.min(d, 1);
    if (d > .3 || this.mode !== 'play' || document.body.dataset.ui !== 'play') { F.length = 0; s.w = 3; s.bad = 0; return; } if ((s.w -= d) > 0) return; F.push(d); let n = 0; for (const x of F) n += x; if (F.length < 9 || n < .5) return; const m = [...F].sort((a, b) => a - b)[F.length >> 1], lv = this.lv || 0; F.length = 0;
    if (m > .0195) { s.bad++; s.good = 0; } else { s.bad = Math.max(0, s.bad - 1); if (m < .0178) s.good++; }
    if (s.bad >= (m > .034 ? 2 : 4) && s.t > s.off) { s.bad = 0; if (s.t - s.up < 9) s.need = Math.min(240, s.need * 2.5); if (lv <= 0) s.m0 = m; else if (lv >= 3 && s.m0 && m > s.m0 * .93) { s.off = s.t + 90; s.m0 = 0; s.good = 0; return this.setLv(0); } /* 降了也没用（比如系统限了帧数），那就别糊着 */ if (lv < 7) { s.w = .6; this.setLv(Math.min(7, lv + (m > .034 && lv >= 0 ? 2 : 1))); } }
    else if (s.good >= s.need && lv > (this.input === 'cam' || this.pr >= this.dp0 - .01 && lv <= 0 ? 0 : this.phone ? -1 : -2) && (this.go || this.foes.filter(f => !f.dead).length < 4)) { s.good = 0; s.up = s.t; s.w = .6; this.setLv(lv - 1); }
  },
  /* 用手玩的时候，手往往还放在鼠标和键盘上：食指中指并着，看上去就像在比交叉。
     鼠标在动、按键按着的时候，那只手不可能同时在比手势，告诉识别那边先别认它 */
  handsBusy() {
    const B = self.Gesture.busy, M = this.mouse, K = this.keys, t = performance.now(); if (!B) return; if (M.bt || (M.mm || 0) > 4) this.mb0 = t; M.mm = (M.mm || 0) * .8; for (const k in K) if (K[k] && /^(Key[WASDQERFGCVXZT]|Tab|Shift|Control|Space|Digit)/.test(k)) { this.kb0 = t; break; } B.R = t - (this.mb0 || -1e9) < 260 ? 1 : 0; B.L = t - (this.kb0 || -1e9) < 160 ? 1 : 0;
  },
  stepFps(d) { if ($('fps').hidden) { this.fpN = this.fpT = 0; return; } this.fpN = (this.fpN || 0) + 1; this.fpT = (this.fpT || 0) + d; if (this.fpT > .5) { $('fps').textContent = Math.round(this.fpN / this.fpT) + ' FPS'; this.fpN = this.fpT = 0; } }
};
Object.assign(Game.prototype, OptMix);
