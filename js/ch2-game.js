/* 第二章接进主循环：载入、搭场景、脚步声、零碎的动静 */
const Chap2Mix = {
  /* 第一次进第二章：下载贴图和声音 → 搭场景 → 让显卡先把材质编译好。cb(0..1) 报进度 */
  load2(cb = () => { }) {
    if (this.ld2) { this.ld2cb = cb; return this.ld2; } this.ld2cb = cb; const say = k => this.ld2cb(k), wait = () => new Promise(r => setTimeout(r, 30));
    return this.ld2 = (async () => {
      const js = (n, f) => new Promise(y => { const s = document.createElement('script'); s.src = 'js/' + n + (document.querySelector('script[src*="ch2-game"]') || { src: '' }).src.replace(/^[^?]*/, ''); s.onload = () => y(f && f()); s.onerror = () => y(); document.head.append(s); }), snd = js('sounds2.js', () => this.sfx.load2 && this.sfx.load2()), kim = js('kim2.js'), prp = js('props4.js');
      { // 招牌、墓碑上的字用网页字体画，先等字体到（最多 4 秒）
        const src = [...Object.values(Kirimi.fn), Kakashi.parts].map(String).join('').replace(/\/\*[\s\S]*?\*\//g, '').replace(/ \/\/[^\n]*/g, ''), t = [...new Set(src.match(/[\u3040-\u30ff\u4e00-\u9fff]/g) || [])].join(''); if (document.fonts) await Promise.race([Promise.all(['900 104px "Noto Serif SC"', '900 104px "Noto Sans SC"', '700 104px "Noto Sans SC"'].map(f => document.fonts.load(f, t).catch(() => { }))), new Promise(r => setTimeout(r, 4000))]);
      }
      await prp; await ST2.load(k => say(.62 * k)); await wait(); this.city.game2 = this; const S = this.city.south; this.k2 = new Kirimi(S); this.k2.game = this; this.k2.phone2 = this.phone; this.k2.root2.visible = false; await Shade.load(2, this.k2.root2, this.phone); say(.76); await kim; await wait(); this.foes2(); this.tale.init2(); this.radar.init2(); say(.82); await wait();
      const R = this.k2.root2, T = []; R.traverse(o => { if (o.isMesh) for (const u of Object.values(o.material.uniforms || {})) if (u.value && u.value.isTexture && !T.includes(u.value)) T.push(u.value); }); for (const t of T) { this.R.initTexture(t); if (t.image instanceof HTMLImageElement) t.source.data = null; /* 已经在显卡里了，内存里那份不用留 */ await wait(); } say(.90);
      const vis = R.visible, sc = this.scene, tmp = []; R.visible = true; const mv = this.k2.motes.visible; this.k2.motes.visible = true; for (const t of ['kaka', 'okami']) if (FOES[t]) { const f = new FOES[t](this, t, 0, -12, 1); f.born = 9; tmp.push(f); } try { const lay = this.cam.layers.mask; this.cam.layers.enableAll(); if (this.R.compileAsync) await Promise.race([this.R.compileAsync(sc, this.cam), new Promise(r => setTimeout(r, 12000))]); this.cam.layers.mask = lay; } catch (e) { console.warn('warm2', e); } tmp.forEach(f => f.remove()); this.k2.motes.visible = mv; R.visible = vis; say(.96); await snd; say(1); this.ok2 = 1;
    })();
  },
  amb2(n) { this.fu.uDry.value = n > 1 ? 1 : 0; this.sfx.chap && this.sfx.chap(n); },
  foot2(pan) { const P = this.world.P, s = this.k2.surf(P.x - U2, P.z); if (s === 'wsp') this.k2.ripple(P.x - U2, P.z, .8); this.sfx.play(s, { v: { stt: .15, stw: .17, fg: .30, fl: .30, fw: .26, fm: .34, fa: .30, wsp: .42 }[s] || .2, pan, j: .09 }); }
};
Kirimi.fn.reset2 = function () { this.jz.forEach(q => { q.g.rotation.y = q.r0; }); this.ghosts.visible = false; this.train.position.z = 8.2; this.train.visible = true; this.trL.p[2] = -1.2; this.trW.p[2] = 8; this.trL.off = this.trW.off = false; this.sj.forEach(q => { q.U.uS.value.forEach(v => v.set(0, 0, 0, 0)); q.U.uH.value.forEach(v => v.set(0, 0, 0, 0)); q.U.uNk.value.set(0, 0, 0, 0); q.U.uOn.value = 1; }); this.gates.forEach(g => { g.visible = false; }); G.uMist.value = 1; };
