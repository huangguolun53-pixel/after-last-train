/* 标题、摄像头流程、手势图标、结算 */
let game;
const UI = {
  show(id) { if (document.pointerLockElement) document.exitPointerLock(); document.querySelectorAll('.pane').forEach(p => p.classList.toggle('on', p.id === id)); document.body.dataset.ui = id; const b = $(id).querySelector('button:not([hidden])'); b && b.focus({ preventScroll: true }); },
  hide() { document.querySelectorAll('.pane').forEach(p => p.classList.remove('on')); document.body.dataset.ui = 'play'; document.activeElement && document.activeElement.blur(); },
  end(w, g, nb) { if (g.mode !== 'end') return; $('ovT').textContent = w ? '天亮了' : '你没能撑到天亮'; $('ovP').textContent = w ? '街上只剩雨水，和几件没人认领的衣服。' + (nb ? '新纪录！' : '') : `时间停在 ${NIGHTS[g.night].t}。${nb ? '不过这是新纪录。' : ''}`; { const n = g.tale ? g.tale.got : 0; $('ovP').textContent += n === NOTES.length ? NOTES.length + ' 张纸条你都找到了。' : `纸条找到了 ${n} / ${NOTES.length} 张。`; } $('stats').innerHTML = [['得分', g.score.toLocaleString('en-US')], ['最高连击', g.maxCombo], ['最佳成绩', g.best.toLocaleString('en-US')]].map(([a, b]) => `<div><dt>${a}</dt><dd class="num">${b}</dd></div>`).join(''); UI.show('over'); },
  home() { game.mode = 'title'; game.aimMode(0); game.reset(); G.uDawn.value = 0; game.city.setBoard('00:24', '外に出ないでください'); UI.show('home'); if (game.warmed) game.crowd(); }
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
  const F = [[1, 2, 3], [17, 18, 19], [13, 14, 15], [9, 10, 11], [5, 6, 7]]; for (const f of F) { const hot = d.pose === 'fist' || d.pose === 'palm' || f[0] === 5 || ((d.pose === 'cross' ) && f[0] === 9); f.forEach(i => seg(BONES[i], 29, '#0b1719')); f.forEach(i => seg(BONES[i], 20, hot && f[0] !== 1 ? d.c : '#f4bd9c')); }
}
// 摄像头小窗：镜像画面 + 骨架
const GN = { point: '–', palm: '张开', cross: '交叉', fist: '握拳', none: '–' };
const dim = () => Gesture.cam && Gesture.cam < 23 && Gesture.ms < 600 / Gesture.cam; // 摄像头自己变慢了（多半是光线太暗），不是电脑慢
function drawCam() {
  if (document.body.dataset.ui === 'play' && (drawCam.k = !drawCam.k)) return; // 游戏中小窗隔帧刷新，省出时间给画面
  const S = Gesture.slots, paintTo = c => { const x = c.getContext('2d'), v = Gesture.video, W = c.width, H = c.height; x.save(); x.translate(W, 0); x.scale(-1, 1); x.globalAlpha = .8; x.drawImage(v, 0, 0, W, H); x.globalAlpha = 1; for (const s of ['L', 'R']) { const q = S[s]; if (!q.seen) continue; x.strokeStyle = x.fillStyle = q.g === 'palm' ? '#8fd0f2' : q.g === 'cross' ? (s === 'R' ? '#bd7bff' : '#f3f3f3') : q.g === 'fist' ? '#8fb6bc' : '#ffffff'; x.lineWidth = W / 90; x.lineCap = 'round'; const a = v.videoWidth / v.videoHeight; for (const [i, j] of BONES) { x.beginPath(); x.moveTo(q.l[i].x / a * W, q.l[i].y * H); x.lineTo(q.l[j].x / a * W, q.l[j].y * H); x.stroke(); } } x.restore(); };
  { paintTo($('cv')); for (const [k, q] of [['bE', S.R.seen && S.R.g === 'cross'], ['bQ', S.L.seen && S.L.g === 'cross'], ['bF', S.L.seen && S.L.g === 'fist' || S.R.seen && S.R.g === 'fist'], ['bH', Gesture.pray], ['bI', S.L.seen && S.L.g === 'palm' || S.R.seen && S.R.g === 'palm']]) $(k).classList.toggle('see', !!q); /* 认出手势，图标立刻亮一圈 */ if (Gesture.pray) { $('gL').textContent = '双手'; $('gR').textContent = '合十'; } else $('gL').textContent = '左 ' + (S.L.seen ? GN[S.L.g] : '–'), $('gR').textContent = '右 ' + (S.R.seen ? GN[S.R.g] : '–'); if ((drawCam.n = (drawCam.n || 0) + 1) % 15 === 0) $('gD').textContent = Math.round(Gesture.delay) + ' ms'; if (dim() && !drawCam.told && game.mode === 'play') { drawCam.told = 1; game.say('光线偏暗，摄像头变慢了。开灯会更跟手'); } }
}
/* 点开始之后：末班车进站，车窗上是规则。看完点“进入游戏”，车开走，夜班开始 */
const rules = input => { UI.next = input; document.body.dataset.how = input === 'cam' ? 'cam' : matchMedia('(hover:none) and (pointer:coarse)').matches ? 'touch' : 'mouse'; $('led').textContent = input === 'cam' ? '手心手背都认得。开局带紫曜和归墟，图标亮满再放' : '霜壁随时能用。大招开局带紫曜和归墟，图标亮满再放'; UI.show('rules'); $('rules').scrollTop = 0; game.sfx.init(); game.sfx.train(); };
async function startCam() {
  UI.show('loading'); $('ldRetry').hidden = true; $('ldT').textContent = '正在打开摄像头'; $('ldP').textContent = '浏览器会询问是否允许使用摄像头，请选择允许。'; const bar = $('bar').firstElementChild; bar.style.width = '4%'; game.sfx.init();
  try { sessionStorage.setItem('last-train-cam', '1'); } catch (e) { } // 授权后页面可能会重新载入，用来接着走
  try {
    if (!navigator.mediaDevices) throw { name: 'NotAllowedError' }; if (!Gesture.video) await Gesture.camera(); try { sessionStorage.removeItem('last-train-cam'); } catch (e) { }
    $('ldT').textContent = '正在载入手势识别'; $('ldP').textContent = '第一次大约要下载 29 MB，之后会快很多。'; await Gesture.load(k => bar.style.width = 4 + k * 96 + '%'); if (document.body.dataset.ui !== 'loading') return;
    Gesture.onFrame = drawCam; Gesture.start(); $('cam').classList.add('on'); rules('cam');
  } catch (e) {
    if (document.body.dataset.ui !== 'loading') return; const n = e && e.name; $('ldT').textContent = n === 'NotFoundError' ? '没有找到摄像头' : n === 'NotReadableError' ? '摄像头正被占用' : n === 'NotAllowedError' ? '摄像头没有打开' : '手势识别没有载入成功';
    $('ldP').textContent = n === 'NotFoundError' ? '接上摄像头后再试一次，或者先用鼠标玩。' : n === 'NotReadableError' ? '关掉其他正在用摄像头的软件，再试一次。' : n === 'NotAllowedError' ? '请在浏览器里允许这个页面使用摄像头。如果是在微信之类的 App 里打开的，请改用 Chrome、Edge 或 Safari 打开。' : '检查网络后再试一次，或者先用鼠标玩。'; $('ldRetry').hidden = false; console.warn('camera/hands:', e);
  }
}
(async () => {
  $('hp').innerHTML = '<span>血量</span><i id="hpB"><s id="hpG"></s><s id="hpF"></s><b id="hpN" class="num">200</b></i>';
  document.querySelectorAll('canvas[data-pose]').forEach(icon); document.body.dataset.ui = 'home';
  // 招牌要用网页字体绘制，最多等 2.5 秒，等不到就用系统字体
  try { await Promise.race([Promise.all([document.fonts.load('700 104px "Noto Sans SC"', '　。〇「」〜いうくけしずたでとなのはばまむらりろウオカグケゲコズセタッテドヒビプホボマミムメラリルレロンー一丁三上不东个么乗也乾了二五人从仏他们会住体你便修候借停傘光全共兵具写冷処出刚副动務十占印厢去又发口古句只叫台各后呢响商喫営四回在坐堂報場墙外夜天头子它安完室宮宿就局屉屋差己常店开当形往快怎急才抬抽拉接控摆数整日早时映是時晚書最月有本来柜格桌梯椅業極横次每氷没河消深済渋湯满物现玻珈理琲璃用电画番病発登的监相看真眼着碗空穿站第筷米純終緊線者脚腐自花茶荘薬街西要见角計談警记话说谷豆貸費質走跟路身車车转过近还送通道避都酒醒里金銀鍵鏡银锁長门院隔雀難雨電霊非面館駅駐髪魚鳴麺麻')]), new Promise(r => setTimeout(r, 2500))]); } catch (e) { }
  try { game = new Game(); } catch (e) { console.error(e); document.querySelector('h1+p').textContent = '这台设备的浏览器没有开启 3D 图形（WebGL），游戏画不出来。请换用最新版 Chrome 或 Edge。'; document.querySelector('.acts').remove(); return; }
  game.reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const leave = () => { const c = document.body.classList; c.add('leave'); setTimeout(() => c.remove('leave'), 1000); }; $('goCam').onclick = startCam; $('ldRetry').onclick = startCam; $('goMouse').onclick = $('ldMouse').onclick = () => rules('mouse'); $('rGo').onclick = () => { leave(); UI.hide(); game.begin(UI.next || 'mouse'); }; $('pGo').onclick = () => game.pause(); game.swapInit(); { const r = $('sens'); r.value = game.sens; $('sensV').textContent = game.sens.toFixed(1); r.oninput = () => { game.sens = +r.value; $('sensV').textContent = game.sens.toFixed(1); try { localStorage.setItem('last-train-sens', r.value); } catch (e) { } }; } $('pQuit').onclick = $('ovQuit').onclick = UI.home; $('ovGo').onclick = () => { UI.hide(); game.begin(game.input); };
  document.addEventListener('click', e => e.target.closest('button') && game.sfx.c && game.sfx.click());
  try { if (sessionStorage.getItem('last-train-cam')) { sessionStorage.removeItem('last-train-cam'); $('goCam').textContent = '摄像头已允许，继续'; } } catch (e) { }
})();
