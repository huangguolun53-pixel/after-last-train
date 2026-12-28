/* 带哪两个大招：开局是紫曜和归墟。守完第一处会停下来让玩家选一次，之后每段赶路的时候都能按 C 再换。
   换上来的招接着用原来那一招攒的能量，换来换去占不到便宜 */
const ULTS = {
  violet: { n: '紫曜', b: 'bE', key: 'E', l: '#9a5cff', img: 'violet', hand: '右手食指和中指交叉', d: '聚起一颗紫色巨球，炸开时清掉整条街。' },
  still: { n: '归墟', b: 'bQ', key: 'Q', l: '#f1efe9', img: 'domain', hand: '左手食指和中指交叉', d: '身后张开黑洞，把周围的僵尸全部吞掉。' },
  lamp: { n: '无灯寺', b: 'bF', key: 'G', l: '#e58a35', img: 'temple', hand: '握拳', d: '身后立起一座寺，灯一灭，僵尸全被斩断。' },
  blaze: { n: '燎原', b: 'bH', key: 'F', l: '#ff6a1c', img: 'pyre', hand: '双手合十', d: '整片街区烧成火海，最后天黑落雷。' }
};
const LoadMix = {
  has(k) { return !!this.dm || this.eq.includes(k); },
  // 现在能不能换：守完第一处以后，去下一处的路上；正在放招、被贴脸、演剧情的时候不行
  swapCan() { return this.mode === 'play' && !!this.go && !(this.vo || this.ult || this.dom || this.tem || this.sea || this.lurk || this.bo || this.mug && this.mug.on || this.tale && (this.tale.creep || this.tale.ride)); },
  lack(k) {
    if (this.t - (this.lk0 || -99) < (this.input === 'cam' ? 7 : 1.6)) return; this.lk0 = this.t; this.sfx.deny();
    this.say(ULTS[k].n + '没带在身上' + (this.swapCan() ? this.touchy ? '，点「换大招」换上' : '，按 ' + Keys.label('KeyC') + ' 换上' : this.night < LAST ? '，守完这一处可以换' : ''));
  },
  swapInit() {
    $('swL').innerHTML = Object.entries(ULTS).map(([k, u]) => `<button class="win" type="button" data-k="${k}" aria-pressed="false" style="--l:${u.l}"><u>带着</u><span class="glass"><img src="tex/k-${u.img}.webp" alt="" width="640" height="356"></span><span class="belt"></span><span class="tx"><span class="nm"><b>${u.n}</b><i data-kt="#" data-key="Key${u.key}">${u.key}</i></span><span class="ds"><em>${u.hand}</em>${u.d}</span></span></button>`).join('');
    $('swL').onclick = e => { const b = e.target.closest('.win'); b && this.swapPick(b.dataset.k); }; $('swGo').onclick = () => this.swapDone(); $('bC').onclick = () => this.swapOpen();
    addEventListener('keydown', e => { if (!this.swp || e.repeat || e.ctrlKey || e.metaKey) return; const k = Object.keys(ULTS).find(k => Keys.of(e.code) === 'Key' + ULTS[k].key); if (k) { this.sfx.click(); this.swapPick(k); } else if (Keys.of(e.code) === 'KeyC') this.swapDone(); });
  },
  swapOpen() {
    const first = this.mode === 'play' && this.night === 0 && !this.go && !this.swd; if (this.swp || !first && !this.swapCan()) return;
    if (first) this.save(0, 1); this.sfx.tense(0); this.sfx.breathe(0); this.mode = 'pause'; this.mouse.ice = this.mouse.cut = this.mouse.hold = 0; this.swp = 1; this.swf = first; this.sw0 = performance.now(); this.pk = [...this.eq]; this.swapDraw(); UI.show('swap'); $('swGo').focus({ preventScroll: true }); $('swap').scrollTop = 0;
  },
  // 永远正好两招：点没带的那一招，就把更早选的换下来
  swapPick(k) { if (!this.swp || performance.now() - this.sw0 < 350 || this.pk.includes(k)) return; this.pk = [this.pk[1], k]; this.swapDraw(); },
  swapDraw() { document.querySelectorAll('#swL .win').forEach(b => { const on = this.pk.includes(b.dataset.k); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); $('swGo').textContent = '带上' + this.pk.map(k => ULTS[k].n).join('和') + '，继续走'; },
  swapDone() {
    if (!this.swp || performance.now() - this.sw0 < 350) return; const out = this.eq.filter(k => !this.pk.includes(k)), add = this.pk.filter(k => !this.eq.includes(k)); add.forEach((k, i) => { this[k] = this[out[i]]; this.wasReady[k] = this[k] >= 100 ? 1 : 0; });
    this.eq = [...this.pk]; this.swp = 0; this.pz = performance.now(); UI.hide(); this.mode = 'play'; this.grab(); this.hud(true); if (this.swf) { this.swf = 0; this.swd = 1; this.depart(); }
  },
  swapHud() { const s = this.eq.join() + (this.swapCan() ? 1 : 0); if (s === this.sh0) return; this.sh0 = s; for (const k in ULTS) $(ULTS[k].b).classList.toggle('off', !this.eq.includes(k)); document.body.classList.toggle('cansw', this.swapCan()); }
};
