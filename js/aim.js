/* 开镜：拿着枪按住鼠标右键，瞄准镜抬到眼前，视野拉近、枪口稳住；松开就放下。
   冰墙在拿枪的时候改用 V（拿刀时右键照旧）。手机上点「瞄准」那个小图标开、再点一下关。
   爆头：除了两个首领，什么僵尸都是一枪；首领的头挨一枪也比打身上疼得多 */
const AimMix = {
  // 现在想不想开镜、能不能开
  wantAds(on, big) { const M = this.mouse; if (this.wp !== 'gun') { M.ads = this.adsT = 0; return false; } return !!((M.ads || this.adsT) && on && !big && !this.icing() && this.gun.rt < 0 && !(this.mug && this.mug.on)); },
  stepAds(raw, on, big) {
    const g = this.gun, w = this.wantAds(on && this.mode === 'play', big); if (w !== !!this.adsW) { this.adsW = w; this.sfx.play('gdry', { v: w ? .30 : .20, r: w ? .78 : .62, j: .04 }); } g.ads = this.ads = clamp((this.ads || 0) + (w ? raw / .17 : -raw / .15)); const k = g.ak = smooth(0, 1, this.ads);
    if (Math.abs(k - (this.adv || 0)) > .004 || k === 0 && this.adv) { this.adv = k; $('adsv').style.opacity = k.toFixed(3); } $('bZ').classList.toggle('on', !!this.adsT); return k;
  },
  // 头在哪儿：站着的按站着算，躺着、爬着的也一样有头
  headOf(f) { if (!f.z || !f.z.at) return null; const s = f.s || 1; return LIE(f) ? { p: f.z.at('head'), r: .25 * s, k: 1.5, hd: 1 } : null; },
  headDmg(f, k) { return f.boss ? f.max ? f.max / (f.type === 'okami' ? 78 : 120) * (f.type === 'okami' ? k : 1) : 2 : 999; },
  headPop(p, f) { const r = this.reduced ? .4 : 1; this.gore1(p, 1.25, rnd(-.6, .6)); this.fx.shards(p, ['#8d8168', '#6d624c', '#3a0a07'], 16, 5.2, false, .10, .10 * clamp(FAR(p) / 1.7, .28, 1)); if (!f.boss) this.stop = Math.max(this.stop || 0, .028 * r); }
};
Object.assign(Game.prototype, AimMix);
