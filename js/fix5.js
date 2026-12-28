/* 首领战的出口：门为什么关着要说清楚；首领倒下以后不再有新的一波；躲在够不着的地方的僵尸会自己过来，不会让人卡住 */
{
  const P0 = Game.prototype, LK = { 1: ['站前广场两边的铁门落下来了。打倒站长，门才会打开', '铁门锁着。打倒站长，门才会打开'], 3: ['门从外面锁上了。打倒班主任，门才会打开', '门锁着。打倒班主任，门才会打开'], 4: ['舱门锁上了。打倒船长，门才会打开', '舱门锁着。打倒船长，门才会打开'] };
  const nx = P0.next; P0.next = function () { const r = nx.apply(this, arguments); this.st5 = 0; this.bk5 = 0; this.lk5 = 0; this.ls5 = this.night === LAST && this.mode === 'play' && LK[CHAP] ? 4.2 : 0; return r; };
  const kd = P0.killed; P0.killed = function (f, p) { const r = kd.call(this, f, p); this.st5 = 0; if (f.boss) { this.bd = 1; this.sg = 1e9; this.sq = []; this.pre = 0; this.q0 = []; if (this.bo) { this.bo = null; this.dark = 0; G.uOutR.value = 999; G.uBolt.value = 0; const e = $('blk'); e && !this.vo && e.classList.remove('on'); this.out = 1; } if (this.out) this.relight(); } return r; };
  const sp = P0.step; P0.step = function (dt) { const r = sp.apply(this, arguments); if (this.mode === 'play' && !SC5.cur) this.unstuck(Math.min(.1, dt || 0)); return r; };
  P0.unstuck = function (dt) {
    const W = this.world, L = W.lock, P = W.P, B = this.bossF, C = CHS[CHAP].lock; if (this.go || this.calm) { this.st5 = 0; return; }
    if (this.ls5 > 0 && (this.ls5 -= dt) <= 0 && B && !B.dead) this.say(LK[CHAP][0]);
    if (this.night === LAST && L && C && B && !B.dead && LK[CHAP]) { this.lk5 = (this.lk5 || 0) - dt; if (this.lk5 < 0 && (P.z > L[3] - 1.1 || P.z < L[2] + 1.1) && this.nt > 7) { this.lk5 = 9; this.say(LK[CHAP][1]); this.sfx.deny && this.sfx.deny(); } }
    // 首领离得太远或者卡住了：绕到你看得见的地方来
    if (B && !B.dead && B.type === 'train') { const d = FAR(B.g.position); this.bk5 = d > 30 || !isFinite(d) ? (this.bk5 || 0) + dt : 0; if (this.bk5 > 7) { this.bk5 = 0; const p = W.spot(12, 22, 'front', true) || W.spot(10, 30, ''); if (p) { B.g.position.x = p.x; B.g.position.z = p.z; } } }
    // 只剩几只，又很久没有打到：从远处绕到附近来；实在找不到路的就算了
    if (this.q0.length || this.bo || this.ult || this.sea || this.dom || this.tem) { this.st5 = 0; return; } const A = this.foes.filter(f => !f.dead && !f.gone && !f.boss && !f.calm); if (!A.length || A.length > 6) { this.st5 = 0; return; } this.st5 = (this.st5 || 0) + dt; if (this.st5 < 16) return; const old = this.n5 = (this.n5 || 0) + 1; this.st5 = 8;
    for (const f of A) { if (f === this.lurk) continue; const d = FAR(f.g.position); if (d < 9 && f.los !== false && !f.nap && !LIE(f)) continue; const p = W.spot(9, 18, 'front', true) || W.spot(8, 26, ''); if (!p || LIE(f) || f.nap || f.held) { f.remove(); this.foes = this.foes.filter(o => o !== f); continue; } f.g.position.x = p.x; f.g.position.z = p.z; f.hold = 0; } void old;
  };
}
HARDER[1].b = 1.75;
Object.assign(EN, { '站前广场两边的铁门落下来了。打倒站长，门才会打开': 'Iron shutters drop on both sides of the plaza. They will not open until the Stationmaster is down', '铁门锁着。打倒站长，门才会打开': 'The shutter is locked. Bring down the Stationmaster to open it', '门从外面锁上了。打倒班主任，门才会打开': 'The door is locked from outside. It will not open until the Homeroom Teacher is down', '门锁着。打倒班主任，门才会打开': 'The door is locked. Bring down the Homeroom Teacher to open it', '舱门锁上了。打倒船长，门才会打开': 'The hatches are locked. They will not open until the Captain is down', '舱门锁着。打倒船长，门才会打开': 'The hatch is locked. Bring down the Captain to open it' });
