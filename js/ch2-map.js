/* 第二章「始发车」：地图、关卡和两章之间的切换。
   第二章的城市坐标整个放在 x = 300 附近，和第一章离得很远；下面的 u 都是 x - 300。
   雾见站 → 杉树林 → 稻草人田 → 霧見館（玄关、纸门长廊、宴会厅、大浴场）→ 后山墓地 → 旧村（人偶屋）→ 鸟居 → 山神神社 */
let CHAP = 1;
const U2 = 300, C2 = {
  rects: { // [u0, u1, z0, z1]
    st: [[-3.6, 3.2, -4.6, 21], [1.8, 7.2, 2.6, 8.4], [-2, 2, -7.4, -3.2], [-11, 11, -19.6, -6]],
    wood: [[-2.4, 2.4, -32.4, -18.6], [-13, 2.4, -36.4, -31], [-13, -8.4, -51, -33], [-18, -6.4, -60, -49.6], [-9, 6.2, -60, -55.2], [1.5, 6.2, -73.6, -56]],
    field: [[-19, 19, -110, -72], [-2.4, 2.4, -119, -108.4]],
    yard: [[-13, 13, -133.2, -117.4]],
    gen: [[-1.6, 1.6, -136.6, -132], [-6.2, 6.2, -143.8, -135.2]],
    cor: [[-1.25, 1.25, -169.9, -142.3], [-1.25, 11, -170.2, -167.7]],
    hall: [[6.4, 9.3, -169.4, -165.3], [3.2, 21.4, -166.8, -150.2]],
    srv: [[17.8, 20.2, -170.6, -165.4], [17.6, 20.4, -182, -169.2]],
    bath: [[9, 20.4, -189.4, -181], [12.3, 15.3, -192, -188], [1.5, 20.4, -210, -190.8]],
    hill: [[-2.2, 3.0, -206.8, -203.6], [-7.4, -.8, -207.8, -203], [-11, -6, -218.6, -203]],
    grave: [[-21, 6.6, -246, -217], [5.2, 13.8, -241.2, -236]],
    tori: [[9.7, 13.4, -287, -240]],
    vil: [[12.6, 23.6, -240.8, -236.4], [16.3, 23.6, -246.6, -231.6], [20.9, 34.3, -252.6, -222.2]],
    hut: [[24.7, 31.3, -258.2, -254.7], [27.25, 28.75, -256, -251.4]],
    jinja: [[-7, 30, -314, -285]]
  },
  block: [], kits: [[-9.6, -8.4], [-16.4, -51.4], [17.2, -74.2], [-17.6, -107.6], [11.6, -120], [-5.4, -142.6], [19.6, -151.6], [18.9, -174.4], [10.4, -188.2], [2.8, -192.4], [-10, -213], [-19.4, -244.6], [5.2, -218.6], [33.6, -251.6], [22.0, -223.0], [30.6, -255.2], [-5, -287.4], [28, -300]],
  ammo: [[6.6, 3.6], [9.8, -18.2], [-11.8, -41], [-17.8, -73.6], [17.6, -108.6], [-11.4, -119.2], [5.2, -136.4], [4.4, -151.4], [20.2, -165.8], [19.9, -181.4], [2.6, -208.9], [-7.4, -204.4], [5.4, -245], [-20, -218.4], [17.2, -244.6], [33.4, -223.2], [25.2, -255.2], [28.6, -287], [-5.4, -312.4]],
  zones: [{ n: '雾见站', u: 0, z: -3, r: 14 }, { n: '稻草人田', u: 0, z: -90, r: 9 }, { n: '宴会厅', u: 12.3, z: -158.6, r: 5 }, { n: '大浴场', u: 11, z: -200, r: 5 }, { n: '后山墓地', u: -7, z: -231, r: 7 }, { n: '旧村', u: 28, z: -239, r: 6 }, { n: '山神神社', u: 11.5, z: -300, r: 7 }],
  notes: [
    { n: '候车室', u: 7.12, y: 1.45, z: 6.8, r: -Math.PI / 2, t: '那年二月四日，大雪封了线路。站长早就知道车不会来，广播却喊了一整夜：末班车马上就到。' },
    { n: '地藏旁边', u: -17.2, y: .92, z: -57.0, r: Math.PI / 2, t: '路过的时候别回头看地藏。它们转过来，是因为后面有东西。' },
    { n: '农具棚', u: 15.45, y: 1.35, z: -76.02, r: Math.PI, t: '田里一共插了十一个稻草人。夜里要是数出十二个，盯着它，别眨眼，慢慢退出去。' },
    { n: '前台', u: 6.12, y: 1.52, z: -140.6, r: -Math.PI / 2, t: '宾客名册上那一夜写着“客满”。可是整间旅馆里，一个客人也没有。门外站着四十三个学生。' },
    { n: '走廊电话', u: 5.4, y: 1.42, z: -170.12, r: 0, t: '她的脸会先到。看见脖子的时候，已经绕了你三圈了。' },
    { n: '更衣室', u: 9.08, y: 1.5, z: -184.6, r: Math.PI / 2, t: '泡汤请勿超过一刻钟。水面以下要是有人拉你的脚，那是上一位客人。' },
    { n: '墓地', u: -20.4, y: 1.0, z: -231.6, r: Math.PI / 2, t: '最里面那几排是同一天立的，一共四十四座。最后一座下面是空的，刻的是你的名字。' },
    { n: '鸟居下', u: 13.18, y: 1.4, z: -262, r: -Math.PI / 2, t: '鸟居一共四十座。走过四十座还没到，就闭上眼往前走，千万别回头数。' },
    { n: '旧村', u: 20.46, y: 1.45, z: -230.7, r: Math.PI / 2, t: '那天夜里，全村的人都听见了敲门声。天亮以后，没有一户承认。' },
    { n: '人偶屋', u: 31.9, y: 1.45, z: -255.5, r: -Math.PI / 2, t: '老板娘的女儿从窗口丢出去一只红皮球。只有一个学生看见了，追着球，走进了一节空车厢。' }]
};
const at2 = (x, z) => { const u = x - U2; for (const k in C2.rects) for (const r of C2.rects[k]) if (u > r[0] - .25 && u < r[1] + .25 && z > r[2] - .25 && z < r[3] + .25) return k; return ''; };
const IN2 = /^(gen|cor|hall|srv|bath|hut)$/; // 在屋里
/* ---- 两章的数据 ---- */
const CHS = {
  1: { N: NIGHTS, last: NIGHTS.length - 1, start: [0, 0, 0], W: { walk: W8.walk, block: W8.block, roof: W8.roof, zones: W8.zones, lift: W8.lift, kits: W8.kits, ammo: W8.ammo, grid: null }, notes: null,
    go: { 0: '00:24', 1: '商店街的栅栏升起来了一半，可以钻过去。左边那条小巷也通到里面', 2: '商店街尽头的栅栏升起来了，往前走就是站前广场。旁边旧公寓的门也开着，里面有把枪', 4: '末班车有一扇门开着，里面还亮着灯', 5: '往车尾走，最后一扇门没有锁', 6: '隧道塌了。左边亮着绿灯的门还能走', 7: '病房后面的走廊尽头，有一部电梯' } },
  2: { start: [U2, 14.5, 0], notes: C2.notes.map(q => ({ ...q, p: [q.u + U2, q.y, q.z] })), go: { 1: '站前只有一条路，往杉树林里走', 2: '田那头亮着灯，是一家旅馆', 3: '宴会厅后面有一条走廊，通往浴场', 4: '浴场的侧门开着，外面是后山', 5: '墓地旁边有一条路，通往山里的旧村', 6: '村口外面有一排鸟居。往里走' },
    W: { walk: [], block: C2.block, roof: [], zones: C2.zones.map(q => ({ ...q, x: q.u + U2 })), lift: { n: '', x: 0, z: 0, r: 1, lift: 1 }, kits: C2.kits.map(([u, z]) => [u + U2, z]), ammo: C2.ammo.map(([u, z]) => [u + U2, z]), grid: [U2 - 39, -336, 54, 240] },
    N: [ // 不管走到哪里，钟都停在 4:44
      { t: '04:44', n: '雾见站', s: '车开走了。你好像来过这里', l: '', w: [['jelly', 12, 1.2]], H: [['jelly', 20], ['hound', 5]], f: 0, lie: 2 },
      { t: '04:44', n: '稻草人田', s: '你盯着它的时候，它不会动', l: '', w: [['jelly', 8, 1.7], ['hound', 6, 2.4]], H: [['jelly', 20], ['hound', 7]], f: 0, lie: 2 },
      { t: '04:44', n: '宴会厅', s: '客人到齐了，只差你一位', l: '', w: [['jelly', 8, 2.2], ['crow', 6, 2.4]], H: [['jelly', 24], ['crow', 5]], f: 0, lie: 0 },
      { t: '04:44', n: '大浴场', s: '水还是温的。有人刚刚起来', l: '', w: [['jelly', 11, 1.5], ['hound', 7, 2.1], ['vendor', 1, 0]], H: [['jelly', 22], ['hound', 8], ['crow', 3]], f: 1, lie: 0 },
      { t: '04:44', n: '后山墓地', s: '土是松的', l: '', w: [['jelly', 13, 1.4], ['vendor', 2, 8], ['crow', 6, 2.4], ['hound', 4, 4]], H: [['jelly', 26], ['hound', 7], ['crow', 4]], f: 1, lie: 3 },
      { t: '04:44', n: '旧村', s: '那天夜里，没有一户人家开门', l: '', w: [['jelly', 12, 1.35], ['kaka', 2, 5], ['hound', 6, 2.2], ['crow', 4, 3]], H: [['jelly', 26], ['hound', 8], ['crow', 4]], f: 0, lie: 2 },
      { t: '04:44', n: '老板娘', s: '她出来迎接迟到了很多年的最后一位客人', l: '', w: [['okami', 1, 0], ['jelly', 8, 6], ['crow', 5, 8]], H: [['jelly', 14], ['crow', 4]], f: 0, lie: 0 }] }
};
CHS[2].last = CHS[2].N.length - 1;
for (const k in C2.rects) for (const r of C2.rects[k]) { const q = [r[0] + U2, r[1] + U2, r[2], r[3]]; CHS[2].W.walk.push(q); if (IN2.test(k) && k !== 'gen') CHS[2].W.roof.push(q); }
CHS[2].W.roof.push([U2 - 6.6, U2 + 6.6, -144, -134.6], [U2 + 2.6, U2 + 7.8, 2, 9]);
{ // 其余模块问“这是哪儿”的时候，第二章有自己的答案
  const a0 = LANE.at; LANE.at = (x, z) => x > 200 ? at2(x, z) : a0(x, z);
  const n0 = ROOM.near; ROOM.near = (x, z) => x > 200 ? IN2.test(at2(x, z)) : n0(x, z);
  const l0 = World.prototype.low; World.prototype.low = function (x, z) { return x > 200 ? IN2.test(at2(x, z)) : l0.call(this, x, z); };
}
World.prototype.deepIn = function () { return CHAP === 1 && this.P.z > 93; };
const ChapMix = {
  /* 换章：关卡表、地图、纸条、急救包整套换掉。第二章的场景第一次进去时才搭 */
  setChapter(n) { Shade.use(n); if (n > 1 && CHAP === 1) for (const k in Street.U) { const x = Street.U[k].value; if (k !== 'uRoad' && x && x.dispose) x.dispose(); } /* 第一章的大贴图先从显存里放掉，回来时会自己重新上传 */
    if (n === CHAP && this.chInit) return; this.chInit = 1; const S = this.city.south, W = this.world, T = this.tale; { const o = CHS[CHAP]; o.notes = o.notes || [...NOTES]; if (T && !o.nm) o.nm = T.nm; if (!o.kit) { o.kit = S.kit; o.am = S.am; } } const c = CHS[n]; CHAP = n; NIGHTS = c.N; LAST = c.last; Object.assign(W8, c.W); W.ok = W.dist2 = null; W.rk = undefined; W.root0 = -1; W.sl = null; W.gates = {}; W.lock = null; W.dy = 0;
    const K = this.kx = n > 1 ? this['k' + n] : null; this.city.game2 = this; if (!c.kit) { c.kit = K ? K.kit : S.kit; c.am = K ? K.am : S.am; } for (const q of [1, 2, 3, 4]) if (q !== n && CHS[q].kit) [...CHS[q].kit, ...CHS[q].am].forEach(m => { m.visible = false; }); S.kit = c.kit; S.am = c.am;
    if (T) { if (!c.nm) { c.nm = n === 1 ? T.nm : T.paper(c.notes); } for (const q of [1, 2, 3, 4]) if (CHS[q].nm) CHS[q].nm.forEach(m => { m.visible = q === n; }); T.nm = c.nm; NOTES.splice(0, NOTES.length, ...c.notes); }
    this.amb2(n); G.uBolt.value = 0; G.uAq.value.x = 0; G.uMist.value = 0; G.uLune.value = 0; this.city.vis1(n === 1); for (const q of [2, 3, 4]) if (this['k' + q]) this['k' + q].root2.visible = n === q; if (this.radar) this.radar.chapter(n); document.body.dataset.ch = n; $('boss').textContent = CHN[n].b; $('pzT').textContent = CHN[n].p; if (n === 1 && this.city.rainMesh) { this.city.rainMesh.visible = true; S.inD = undefined; }
  }
};
City.prototype.vis1 = function (on) { this.c1 = on; const S = this.south; S.north.visible = on; for (const k in S.zones) S.zones[k].visible = on; this.mirror.visible = on; if (this.rainMesh) this.rainMesh.visible = on; };
