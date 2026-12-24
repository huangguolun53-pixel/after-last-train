/* 标题、摄像头流程、手势图标、结算 */
let game;
const UI = {
  show(id) { if (document.pointerLockElement) document.exitPointerLock(); document.querySelectorAll('.pane').forEach(p => p.classList.toggle('on', p.id === id)); document.body.dataset.ui = id; const b = $(id).querySelector('button:not([hidden])'); b && b.focus({ preventScroll: true }); },
  hide() { document.querySelectorAll('.pane').forEach(p => p.classList.remove('on')); document.body.dataset.ui = 'play'; document.activeElement && document.activeElement.blur(); },
  end(w, g, nb) { if (g.mode !== 'end') return; $('ovT').textContent = w ? '天亮了' : '你没能撑到天亮'; $('ovP').textContent = w ? '街上只剩雨水，和几件没人认领的衣服。' + (nb ? '新纪录！' : '') : `时间停在 ${NIGHTS[g.night].t}。${nb ? '不过这是新纪录。' : ''}`; { const n = g.tale ? g.tale.got : 0; $('ovP').textContent += n === NOTES.length ? NOTES.length + ' 张纸条你都找到了。' : `纸条找到了 ${n} / ${NOTES.length} 张。`; } $('stats').innerHTML = [['得分', g.score.toLocaleString('en-US')], ['最高连击', g.maxCombo], ['最佳成绩', g.best.toLocaleString('en-US')]].map(([a, b]) => `<div><dt>${a}</dt><dd class="num">${b}</dd></div>`).join(''); UI.show('over'); },
  home() { Cal.back = 0; game.mode = 'title'; game.aimMode(0); game.reset(); G.uDawn.value = 0; game.city.setBoard('00:24', '外に出ないでください'); UI.show('home'); if (game.warmed) game.crowd(); }
};
// 手势示意图：把同一套骨架画成平面图标
const ICON_X = pose([[-.02, .1, .1, -.40], [.2, .1, .08, .34], ...FIST], [[-.05, -.62, -.78], [.8, -.38, -.46], [.96, -.05, -.25]]); // 图标里夸张一点，一眼看出交叉
function icon(c) {
  if (c.dataset.pose === 'pray') { // 合十：两只手对着贴在一起
    const n = c.width = c.height = 220, x = c.getContext('2d'); x.lineCap = x.lineJoin = 'round'; for (const s of [-1, 1]) { const L = (w, col, ...p) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(110 + s * p[0], p[1]); x.quadraticCurveTo(110 + s * p[2], p[3], 110 + s * p[4], p[5]); x.stroke(); }; x.fillStyle = '#3a423d'; x.beginPath(); x.moveTo(110 + s * 30, 168); x.lineTo(110 + s * 66, 158); x.lineTo(110 + s * 92, 220); x.lineTo(110 + s * 40, 220); x.fill(); L(46, '#0b1719', 40, 160, 32, 122, 24, 92); L(36, '#465357', 40, 160, 32, 122, 24, 92); for (const [a, b, q] of [[33, 96, 60], [22, 90, 40], [12, 86, 24]]) { L(23, '#0b1719', a, b, a * .8, 66, a * .34 + 2, q); L(15, c.dataset.c, a, b, a * .8, 66, a * .34 + 2, q); } L(22, '#0b1719', 26, 136, 12, 122, 11, 100); L(14, '#f4bd9c', 26, 136, 12, 122, 11, 100); } return;
  }
  const d = c.dataset, S = d.side === 'L' ? -1 : 1, P = d.pose === 'cross' ? ICON_X : POSES[d.pose], n = c.width = c.height = 220, x = c.getContext('2d'), tilt = d.pose === 'point' ? .75 : 1.25, z = 860;
  const pr = p => { const y = p.y * Math.cos(tilt) - p.z * Math.sin(tilt), q = d.pose === 'point' ? .5 : 0, X = p.x * S; return [n / 2 + (X * Math.cos(q) + y * Math.sin(q)) * z - (d.pose === 'point' ? 34 : 0), n * .82 - (y * Math.cos(q) - X * Math.sin(q)) * z]; }; x.lineCap = x.lineJoin = 'round';
  const o = [...BONES].map((b, i) => [b, i]), dep = i => (P[BONES[i][0]].y + P[BONES[i][1]].y); o.sort((a, b) => dep(a[1]) - dep(b[1])); const seg = (b, w, col) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(...pr(P[b[0]])); x.lineTo(...pr(P[b[1]])); x.stroke(); }; const palm = i => i > 19 || [0, 4, 8, 12, 16].includes(i);
  x.fillStyle = '#3a423d'; const w0 = pr(P[0]); x.beginPath(); x.moveTo(w0[0] - 25, w0[1] + 4); x.lineTo(w0[0] + 25, w0[1] + 4); x.lineTo(w0[0] + 36, n); x.lineTo(w0[0] - 36, n); x.fill();
  o.filter(([, i]) => palm(i)).forEach(([b]) => seg(b, 38, '#0b1719')); o.filter(([, i]) => palm(i)).forEach(([b]) => seg(b, 30, '#465357'));
  const F = [[1, 2, 3], [17, 18, 19], [13, 14, 15], [9, 10, 11], [5, 6, 7]]; for (const f of F) { const hot = d.pose === 'fist' || f[0] === 5 || ((d.pose === 'cross' ) && f[0] === 9); f.forEach(i => seg(BONES[i], 29, '#0b1719')); f.forEach(i => seg(BONES[i], 20, hot && f[0] !== 1 ? d.c : '#f4bd9c')); }
}
// 摄像头小窗：镜像画面 + 骨架
const GN = { point: '指向', cross: '交叉', fist: '握拳', none: '–' }, seenG = {};
const dim = () => Gesture.cam && Gesture.cam < 23 && Gesture.ms < 600 / Gesture.cam; // 摄像头自己变慢了（多半是光线太暗），不是电脑慢
function drawCam() {
  if (document.body.dataset.ui === 'play' && (drawCam.k = !drawCam.k)) return; // 游戏中小窗隔帧刷新，省出时间给画面
  const S = Gesture.slots, paintTo = c => { const x = c.getContext('2d'), v = Gesture.video, W = c.width, H = c.height; x.save(); x.translate(W, 0); x.scale(-1, 1); x.globalAlpha = .8; x.drawImage(v, 0, 0, W, H); x.globalAlpha = 1; for (const s of ['L', 'R']) { const q = S[s]; if (!q.seen) continue; x.strokeStyle = x.fillStyle = q.g === 'point' ? '#ff5a3c' : q.g === 'cross' ? (s === 'R' ? '#bd7bff' : '#f3f3f3') : q.g === 'fist' ? '#8fb6bc' : '#ffffff'; x.lineWidth = W / 90; x.lineCap = 'round'; const a = v.videoWidth / v.videoHeight; for (const [i, j] of BONES) { x.beginPath(); x.moveTo(q.l[i].x / a * W, q.l[i].y * H); x.lineTo(q.l[j].x / a * W, q.l[j].y * H); x.stroke(); } } x.restore(); };
  if (document.body.dataset.ui === 'check') { paintTo($('ck')); Cal.frame(); }
  else { paintTo($('cv')); if (Gesture.pray) { $('gL').textContent = '双手'; $('gR').textContent = '合十'; } else $('gL').textContent = '左 ' + (S.L.seen ? GN[S.L.g] : '–'), $('gR').textContent = '右 ' + (S.R.seen ? GN[S.R.g] : '–'); if ((drawCam.n = (drawCam.n || 0) + 1) % 15 === 0) $('gD').textContent = Math.round(Gesture.delay) + ' ms'; if (dim() && !drawCam.told && game.mode === 'play') { drawCam.told = 1; game.say('光线偏暗，摄像头变慢了。开灯会更跟手'); } }
}
/* 三点校准：记住“你指着这里”时手指的样子，之后光束就打在你指的地方 */
const Cal = {
  P: [[.5, .5], [.2, .3], [.8, .72]], i: 0, pts: [], buf: [],
  begin(force) { let c = null; try { c = JSON.parse(localStorage.getItem('last-train-cal2')); } catch (e) { } this.pts = []; this.buf = []; this.hold = performance.now() + 700; this.bad = 0; if (c && c.gx && !force) { Gesture.setCal(c); this.i = 3; } else { Gesture.setCal(null); this.i = 0; } this.draw(); UI.show('check'); },
  draw() {
    const T = $('calT'), d = this.i >= 3; T.style.display = d ? 'none' : 'block'; if (!d) { T.style.left = this.P[this.i][0] * 100 + '%'; T.style.top = this.P[this.i][1] * 100 + '%'; T.style.setProperty('--k', 0); }
    $('ckH').textContent = d ? '动一动手指，光点会跟着走' : this.i ? '再指这里' : '伸出食指，指着红点'; $('ckGo').textContent = d ? '开始夜班' : '跳过校准'; $('ckRe').hidden = !d; if (!d) $('ckS').textContent = '像平时那样指着屏幕就行，保持不动，圆圈转满就好。';
  },
  frame() {
    const S = Gesture.slots, q = S.R.g === 'point' && S.R.seen ? S.R : S.L.g === 'point' && S.L.seen ? S.L : null, now = performance.now(), dot = $('calP');
    if (Gesture.pray) seenG.pray = 1; for (const s of ['L', 'R']) if (S[s].seen) seenG[S[s].g + (S[s].g === 'cross' ? s : '')] = 1;
    if (this.i >= 3) { const f = q && q.now(); dot.style.display = f ? 'block' : 'none'; if (f) dot.style.transform = `translate(${f.x * innerWidth}px,${f.y * innerHeight}px)`; $('ckS').textContent = [['point', '食指指向'], ['crossR', '右手交叉'], ['crossL', '左手交叉'], ['fist', '握拳'], ['pray', '双手合十']].map(([k, n]) => (seenG[k] ? '✓ ' : '○ ') + n).join('　') + '　延迟 ' + Math.round(Gesture.delay) + ' 毫秒' + (dim() ? '　光线偏暗，摄像头每秒只有 ' + Math.round(Gesture.cam) + ' 帧，开灯会更跟手' : ''); return; }
    if (!q || now < this.hold) { this.buf = []; $('calT').style.setProperty('--k', 0); return; }
    this.buf.push({ ...q.f, t: now }); this.buf = this.buf.filter(b => now - b.t < 900); const B = this.buf, m = k => B.reduce((a, b) => a + b[k], 0) / B.length, mx = m('x'), my = m('y');
    if (Math.hypot(q.f.x - mx, q.f.y - my) > .075) { this.buf = [B[B.length - 1]]; return; } // 手还在动，重新计时
    const k = (now - B[0].t) / 750; $('calT').style.setProperty('--k', Math.min(1, k)); if (k < 1 || B.length < 5) return;
    this.pts.push({ sx: this.P[this.i][0], sy: this.P[this.i][1], x: mx, y: my }); this.buf = []; this.hold = now + 550; this.i++; game.sfx.click();
    if (this.i >= 3) {
      const c = Gesture.fit(this.pts); // 三个点互相对不上，说明有一次没指准：重来，免得整局都偏
      if (c.err > .11 && ++this.bad < 3) { this.i = 0; this.pts = []; this.hold = now + 900; this.draw(); $('ckH').textContent = '刚才有一下没指准，再来一次'; return; }
      Gesture.setCal(c.err > .11 ? { x: c.x, y: c.y } : c); try { localStorage.setItem('last-train-cal2', JSON.stringify(c.err > .11 ? null : c)); } catch (e) { } game.sfx.ready(0);
    } this.draw();
  }
};
async function startCam() {
  UI.show('loading'); $('ldRetry').hidden = true; $('ldT').textContent = '正在打开摄像头'; $('ldP').textContent = '浏览器会询问是否允许使用摄像头，请选择允许。'; const bar = $('bar').firstElementChild; bar.style.width = '4%'; game.sfx.init();
  try { sessionStorage.setItem('last-train-cam', '1'); } catch (e) { } // 授权后页面可能会重新载入，用来接着走
  try {
    if (!navigator.mediaDevices) throw { name: 'NotAllowedError' }; if (!Gesture.video) await Gesture.camera(); try { sessionStorage.removeItem('last-train-cam'); } catch (e) { }
    $('ldT').textContent = '正在载入手势识别'; $('ldP').textContent = '第一次大约要下载 29 MB，之后会快很多。'; await Gesture.load(k => bar.style.width = 4 + k * 96 + '%'); if (document.body.dataset.ui !== 'loading') return;
    Gesture.onFrame = drawCam; Gesture.start(); $('cam').classList.add('on'); $('pCal').hidden = false; Cal.begin();
  } catch (e) {
    if (document.body.dataset.ui !== 'loading') return; const n = e && e.name; $('ldT').textContent = n === 'NotFoundError' ? '没有找到摄像头' : n === 'NotReadableError' ? '摄像头正被占用' : n === 'NotAllowedError' ? '摄像头没有打开' : '手势识别没有载入成功';
    $('ldP').textContent = n === 'NotFoundError' ? '接上摄像头后再试一次，或者先用鼠标玩。' : n === 'NotReadableError' ? '关掉其他正在用摄像头的软件，再试一次。' : n === 'NotAllowedError' ? '请在浏览器里允许这个页面使用摄像头。如果是在微信之类的 App 里打开的，请改用 Chrome、Edge 或 Safari 打开。' : '检查网络后再试一次，或者先用鼠标玩。'; $('ldRetry').hidden = false; console.warn('camera/hands:', e);
  }
}
(async () => {
  $('hp').innerHTML = '<svg viewBox="0 0 34 34"><path d="M17 3c5.500 8 9.500 12.500 9.500 18a9.500 9.500 0 0 1-19 0C7.500 15.500 11.500 11 17 3z" fill="#8e1c14"/><path d="M12 21c0 3 2 5 4.500 5.500" fill="none" stroke="#e6b9a8" stroke-width="1.800" stroke-linecap="round" opacity=".6"/></svg>'.repeat(5);
  document.querySelectorAll('canvas[data-pose]').forEach(icon); document.body.dataset.ui = 'home';
  // 招牌要用网页字体绘制，最多等 2.5 秒，等不到就用系统字体
  try { await Promise.race([Promise.all([document.fonts.load('700 104px "Noto Sans SC"', '　〜いうくけしずたでとなのはばまむらりろウオカグケゲコズセタッテドヒビプホボマミムメラリルレロンー一丁三乗乾人仏体便修停傘光具写処出占口古各商喫営回堂報場夜宮宿局屋常店形急整日映時書最月本業極横氷河消深済渋湯物珈理琲用画番病発相真眼第米純終緊線者腐花茶荘薬街角計談警谷豆貸費質車近送通道避酒金銀鍵鏡银院雀難雨電非館駅駐髪魚鳴麺麻')]), new Promise(r => setTimeout(r, 2500))]); } catch (e) { }
  try { game = new Game(); } catch (e) { console.error(e); document.querySelector('h1+p').textContent = '这台设备的浏览器没有开启 3D 图形（WebGL），游戏画不出来。请换用最新版 Chrome 或 Edge。'; document.querySelector('.acts').remove(); $('led').textContent = '五种招式'; document.querySelectorAll('.win').forEach(b => b.disabled = true); return; }
  game.reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const leave = () => { const c = document.body.classList; c.add('leave'); game.sfx.init(); game.sfx.train(); setTimeout(() => c.remove('leave'), 1000); }; $('goCam').onclick = () => { leave(); startCam(); }; $('ldRetry').onclick = startCam; $('goMouse').onclick = () => { leave(); UI.hide(); game.begin('mouse'); }; $('ldMouse').onclick = () => { UI.hide(); game.begin('mouse'); }; document.querySelectorAll('.win').forEach(b => b.onclick = e => { e.stopPropagation(); game.demo(b.dataset.demo); }); $('stage').addEventListener('pointerdown', () => game.dm && game.dm.t > .4 && game.endDemo()); addEventListener('keydown', e => { if (game.dm && !e.repeat) { e.preventDefault(); game.endDemo(); } }); $('ckGo').onclick = () => { UI.hide(); if (Cal.back) { Cal.back = 0; game.mode = 'play'; game.grab(); } else game.begin('cam'); }; $('ckRe').onclick = () => Cal.begin(1); $('pCal').onclick = () => { Cal.back = 1; Cal.begin(1); }; $('pGo').onclick = () => game.pause(); { const r = $('sens'); r.value = game.sens; $('sensV').textContent = game.sens.toFixed(1); r.oninput = () => { game.sens = +r.value; $('sensV').textContent = game.sens.toFixed(1); try { localStorage.setItem('last-train-sens', r.value); } catch (e) { } }; } $('pQuit').onclick = $('ovQuit').onclick = UI.home; $('ovGo').onclick = () => { UI.hide(); game.begin(game.input); };
  document.addEventListener('click', e => e.target.closest('button') && game.sfx.c && game.sfx.click());
  try { if (sessionStorage.getItem('last-train-cam')) { sessionStorage.removeItem('last-train-cam'); $('goCam').textContent = '摄像头已允许，继续'; } } catch (e) { }
})();
