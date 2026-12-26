/* 手部识别核心。平时跑在后台线程里：渲染再忙也不拖慢识别，识别再忙也不卡画面。
   后台线程不可用时，页面会把同一份代码直接载入主线程（self.HandCore）。

   三件让它变快的事：
   1. 摄像头画面直接送进后台线程，不等网页把它显示出来；
   2. 画面里只有一只手时只跟踪一只手，另派一个“侦察”线程隔一会儿看看有没有第二只手；
   3. 识别引擎原本要把图片送进显卡再原样读回来，这里直接在内存里交接，显卡再忙也不用排队 */
(() => {
  const W = typeof document === 'undefined', V = W ? '../vendor/' : 'vendor/', abs = f => new URL(V + f, W ? location.href : document.baseURI).href;
  const load = u => W ? Promise.resolve(importScripts(u)) : new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => no(new Error('load ' + u)); document.head.append(s); });
  let post = W ? m => postMessage(m) : () => { }, one = null, two = null, last = 0, org = 0;
  const abst = () => performance.timeOrigin + performance.now();

  /* ---- 绕开显卡 ---- */
  const ctxs = [];
  if (W && self.OffscreenCanvas) { const G0 = OffscreenCanvas.prototype.getContext; OffscreenCanvas.prototype.getContext = function (t, a) { const g = G0.call(this, t, a); if (g && t !== '2d' && !ctxs.includes(g)) ctxs.push(g); return g; }; }
  function shortcut(g) {
    if (g.__cut) return; g.__cut = 1; let src = null; const no = () => { }, ob = () => ({});
    for (const k of ['activeTexture', 'bindTexture', 'texParameteri', 'texParameterf', 'bindFramebuffer', 'framebufferTexture2D', 'deleteSync', 'deleteTexture', 'deleteFramebuffer', 'flush', 'finish', 'pixelStorei', 'viewport', 'waitSync']) g[k] = no;
    g.createTexture = g.createFramebuffer = g.fenceSync = ob; g.clientWaitSync = () => 37146; g.getSyncParameter = () => 37145; g.checkFramebufferStatus = () => 36053; g.getError = () => 0;
    g.texImage2D = (...a) => { src = a[a.length - 1]; }; g.readPixels = (x, y, w, h, f, t, dst, off = 0) => { if (!src || src.width !== w || src.height !== h) throw new Error('shape'); dst.set(src.data, off); };
  }

  function unpack(k) {
    const a = self.HM[k].map(s => Uint8Array.from(atob(s), c => c.charCodeAt(0))), u = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let o = 0;
    for (const x of a) { u.set(x, o); o += x.length; } delete self.HM[k]; return u;
  }
  async function init({ parts, origin, scout }) {
    org = origin || performance.timeOrigin; await load(V + 'vision.js'); post({ t: 'tick' });
    for (let i = 0; i < parts; i++) { await load(V + 'model-' + String(i).padStart(2, '0') + '.js'); post({ t: 'tick' }); }
    const wasm = unpack('vision.wasm'), model = unpack('hand.task'), f0 = self.fetch.bind(self);
    self.fetch = (u, o) => String(u && u.url || u).endsWith('vision.wasm') ? Promise.resolve(new Response(wasm, { headers: { 'Content-Type': 'application/wasm' } })) : f0(u, o);
    const mk = n => Vision.HandLandmarker.createFromOptions({ wasmLoaderPath: abs('vision_wasm.js'), wasmBinaryPath: abs('vision.wasm') }, {
      baseOptions: { modelAssetBuffer: model.slice(), delegate: 'CPU' }, runningMode: 'VIDEO', numHands: n, minHandDetectionConfidence: .36, minHandPresenceConfidence: .3, minTrackingConfidence: .3
    });
    if (!scout) one = await mk(1); two = await mk(2); ctxs.forEach(shortcut);
    const im = new ImageData(64, 48); im.data.fill(128); if (one) one.detectForVideo(im, ++last); two.detectForVideo(im, ++last); // 先空跑一次，第一帧就不会慢
    post({ t: 'ready' });
  }

  /* ---- 取一帧像素 ---- */
  let cx = null;
  function grab(src, sw, sh) { const w = Math.min(640, sw), h = Math.round(w * sh / sw); if (!cx || cx.canvas.width !== w || cx.canvas.height !== h) { const c = W ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }); cx = c.getContext('2d', { willReadFrequently: true }); } cx.drawImage(src, 0, 0, w, h); return cx.getImageData(0, 0, w, h); }

  /* ---- 单手快跟 / 双手全跟，自动切换 ---- */
  // 两只手：离得够远，或者虽然贴着（合十）但一左一右、位置也对不上
  const distinct = r => { if (r.landmarks.length < 2) return false; const [a, b] = r.landmarks; if (Math.hypot(a[9].x - b[9].x, a[9].y - b[9].y) > .12) return true; const h = r.handedness || r.handednesses; return h[0][0].categoryName !== h[1][0].categoryName && Math.min(h[0][0].score, h[1][0].score) > .6 && [0, 5, 8, 12, 17].reduce((n, i) => n + Math.hypot(a[i].x - b[i].x, a[i].y - b[i].y), 0) / 5 > .035; };
  // 复查：侦察到的手和正在跟踪的手对不上（跟丢了、跟到了别处），就用带重新检测的引擎接管一小会儿
  const gist = r => r.landmarks.map(l => [0, 5, 8, 12, 17].map(i => [l[i].x, l[i].y])), off = (a, b) => a.reduce((n, p, i) => n + Math.hypot(p[0] - b[i][0], p[1] - b[i][1]), 0) / a.length;
  const verify = (mine, seen) => { const t = performance.now(); if (seen.length > 1 || mine.length && !seen.length || mine.length && Math.min(...seen.map(h => off(mine[0], h))) > .045) { duo = 1; alone = t; } };
  let mine = [], duo = 0, alone = 0, n = 0, port = null, asked = 0, busy = 0;
  function detect(im, cap, info) {
    const t0 = performance.now(); last = Math.max(last + 1, Math.round(cap)); n++;
    const L = duo || !one ? two : one, r = L.detectForVideo(im, last), t1 = performance.now();
    if (L === two) { if (distinct(r)) { duo = 1; alone = t1; } else if (duo && t1 - alone > 700) duo = 0; }
    post({ t: 'res', cap: cap - org, ms: t1 - t0, duo, l: r.landmarks, w: r.worldLandmarks, h: (r.handedness || r.handednesses).map(x => ({ label: x[0].categoryName, score: x[0].score })), ...info });
    if (!port && !duo && L === one && n % 8 === 0) { const q = two.detectForVideo(im, last); verify(gist(r), distinct(q) ? gist(q) : gist(q).slice(0, 1)); } // 没有侦察线程（低配电脑）：先交出结果，再顺便看一眼第二只手
    if (port && !duo && !busy && t1 - asked > 150) { asked = t1; busy = 1; mine = gist(r); port.postMessage({ im, ts: last }, [im.data.buffer]); }
  }
  function guard(f, init) { try { return f(); } catch (e) { post({ t: 'err', init, m: String(e && e.message || e) }); } }

  // 摄像头直通：只处理最新的一帧，来不及处理的旧帧自动丢掉
  let on = true;
  async function pump(readable) {
    const rd = readable.getReader(), gaps = []; let off = 1e18, pt = 0;
    for (; ;) {
      const { value: f, done } = await rd.read(); if (done || !f) return; if (!on) { f.close(); continue; }
      const now = abst(), ts = f.timestamp / 1000; off = Math.min(off + .02, now - ts); if (pt) { gaps.push(ts - pt); if (gaps.length > 30) gaps.shift(); } pt = ts; // 时间戳换算成这一帧真正到达的时刻
      let im; guard(() => { im = grab(f, f.displayWidth, f.displayHeight); }); f.close(); const g = [...gaps].sort((a, b) => a - b)[Math.min(2, gaps.length - 1)] || 33; if (im) guard(() => detect(im, Math.min(now, ts + off), { gap: g, aspect: im.width / im.height }));
    }
  }
  async function handle(d) {
    if (d.t === 'init') { try { await init(d); } catch (e) { post({ t: 'err', init: true, m: String(e && e.message || e) }); } return; }
    if (d.t === 'port') { port = d.port; port.onmessage = e => { busy = 0; if (!duo) verify(mine, e.data.h); }; return; }
    if (d.t === 'scout') { d.port.onmessage = e => { let h = null; guard(() => { const q = two.detectForVideo(e.data.im, last = Math.max(last + 1, e.data.ts)); h = distinct(q) ? gist(q) : gist(q).slice(0, 1); }); d.port.postMessage({ h: h || [] }); }; return; }
    if (d.t === 'track') { pump(d.r).catch(e => post({ t: 'err', m: String(e) })); return; }
    if (d.t === 'on') { on = d.v; return; }
    guard(() => { const im = d.img instanceof ImageData ? d.img : grab(d.img, d.img.width, d.img.height); d.img.close && d.img.close(); detect(im, d.cap + org, { aspect: im.width / im.height }); });
  }
  if (W) onmessage = e => handle(e.data); else self.HandCore = { handle, set post(f) { post = f; } };
})();
