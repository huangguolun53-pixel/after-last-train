/* 游戏主循环：输入 → 技能 → 怪物 → 画面 */
const $ = i => document.getElementById(i);
const FINAL = {
  uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uHurt: { value: 0 }, uV: { value: 0 }, uD: { value: 0 }, uAsp: { value: 1.6 }, uPx: { value: new THREE.Vector2(.001, .001) }, uLow: { value: 0 }, uS: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) }, uG: { value: V3() }, uCu: { value: [0, 1, 2].map(() => new THREE.Vector4(-.2, 0, 0, 0)) }, uGl: { value: 0 }, uH: { value: new THREE.Vector4(.5, .7, 0, 0) }, uIr: { value: 9 }, tBl: { value: null }, uBl: { value: new THREE.Vector4(0, 0, .5, .5) } },
  vertexShader: `varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader: `uniform sampler2D tDiffuse;uniform float uT,uHurt,uV,uD,uAsp,uLow;uniform vec4 uS[4];uniform vec3 uG;uniform vec2 uPx;uniform vec4 uCu[3],uH;uniform float uGl,uIr;uniform sampler2D tBl;uniform vec4 uBl;varying vec2 vU;
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  // 边缘抗锯齿放在最后一步做：比多重采样省近四成显卡时间
  vec3 S(vec2 u){vec3 c=min(texture2D(tDiffuse,u).rgb,vec3(60.));return c/(1.+max(c.r,max(c.g,c.b)));}float lu(vec3 c){return dot(c,vec3(.3,.59,.11));}
  vec3 aa(vec2 u){vec3 cm=S(u);float m=lu(cm),nw=lu(S(u-uPx)),se=lu(S(u+uPx)),ne=lu(S(u+uPx*vec2(1.,-1.))),sw=lu(S(u+uPx*vec2(-1.,1.)));float mn=min(m,min(min(nw,ne),min(sw,se))),mx=max(m,max(max(nw,ne),max(sw,se)));vec3 o=cm;
    if(mx-mn>max(.018,mx*.09)){vec2 d=vec2(-((nw+ne)-(sw+se)),(nw+sw)-(ne+se));float k=max((nw+ne+sw+se)*.03125,.0078);d=clamp(d/(min(abs(d.x),abs(d.y))+k),-8.,8.)*uPx;vec3 a=.5*(S(u-d*.1667)+S(u+d*.1667)),b=a*.5+.25*(S(u-d*.5)+S(u+d*.5));float l=lu(b);o=l<mn||l>mx?a:b;}
    return o/max(1.-max(o.r,max(o.g,o.b)),.016);}
  void main(){vec2 q=vU-.5;float r=length(q*vec2(uAsp,1.)/max(uAsp,1.)*1.35);
    vec2 u=vU;float ab=.0012+.006*uHurt+.0008*uV;
    // 受伤时雨水糊住边缘
    vec2 g=floor(vU*vec2(uAsp,1.)*26.);vec2 o=(vec2(h(g),h(g+7.))-.5);u+=o*.03*uHurt*smoothstep(.25,.8,r);
    // 镜头上的雨珠：缓慢下滑，把背后的霓虹折进去
    vec3 hl=vec3(0.);for(int L=0;L<2;L++){float sc=L==0?7.:13.;vec2 a=vU*vec2(uAsp,1.)*sc;a.y+=uT*(L==0?.05:.018);vec2 i=floor(a),f=fract(a)-.5;float n=h(i+float(L)*31.);if(n<.885)continue;vec2 o=(vec2(h(i+2.),h(i+5.))-.5)*.5;vec2 e=(f-o)*vec2(1.,.82);float R=.07+.13*h(i+9.);float d=length(e)/R;float edge=smoothstep(.28,.75,length(q*vec2(1.,1.1))*1.35);float m=smoothstep(1.,.82,d)*edge*(1.-uD);u-=e*m*(.5+.9*d*d)*1.1/sc*vec2(1./uAsp,1.);hl+=m*(smoothstep(.22,.0,length(e/R-vec2(-.35,.42)))*.10+smoothstep(.55,.95,d)*smoothstep(.3,-.9,e.y/R)*.018);}
    // 一刀把整个画面错开
    float cg=0.,cl=0.;for(int k=0;k<3;k++){vec4 C=uCu[k];if(C.y<.0001&&C.z<.001)continue;vec2 A=vec2(uAsp,1.),t=vec2(cos(C.x),sin(C.x)),n=vec2(-t.y,t.x);float s=dot((vU-vec2(.5,.46+(k==1?.10:k==2?-.13:0.)))*A,n),l=dot((vU-.5)*A,t)/uAsp+.5;u+=t/A*sign(s)*C.y;float sl=smoothstep(.0,.004,C.y);cg=max(cg,smoothstep(.0022+C.y*.16,.0012+C.y*.10,abs(s))*sl);cl+=C.z*(exp(-abs(s)*520.)*1.6+exp(-abs(s)*38.)*.16)*smoothstep(C.w*1.25,C.w*1.25-.12,l);}
    if(uH.z+uH.w>.0005){vec2 A=vec2(uAsp,1.),e=(u-uH.xy)*A,g=min(u,1.-u);float l=length(e),ed=smoothstep(0.,.22,min(g.x,g.y)),t=ed*uH.w*exp(-l*2.6),cs=cos(t),sn=sin(t);e=mat2(cs,sn,-sn,cs)*e*(1.+ed*uH.z*exp(-l*l*3.2));u=clamp(uH.xy+e/A,0.,1.);} // 归墟张开：整个画面往洞里拧
    vec2 ds=vec2(0.);for(int i=0;i<4;i++){if(uS[i].w<=0.)continue;vec2 e=(vU-uS[i].xy)*vec2(uAsp,1.);float l=length(e);float w=(l-uS[i].z)*15.;ds-=e/(l+.001)*exp(-w*w)*w*uS[i].w;}u+=ds/vec2(uAsp,1.); // 冲击波折射
    vec3 c=aa(u);{vec2 e=q*ab*r*3.+ds*.35;float k=smoothstep(.4,1.6,length(e/uPx));if(k>0.){c.r=mix(c.r,texture2D(tDiffuse,u+e).r,k);c.b=mix(c.b,texture2D(tDiffuse,u-e).b,k);}}
    if(uG.z>.01){vec3 g=vec3(0.);vec2 st=(uG.xy-u)*.045;float j=h(vU*811.+fract(uT));for(int i=0;i<16;i++){vec3 t=texture2D(tDiffuse,u+st*(float(i)+j)).rgb;g+=min(max(t-.75,0.),vec3(1.5))*(1.-float(i)/16.);}c+=min(g*.055,vec3(.16))*uG.z;} // 放射光
    c+=hl;c=max(c,0.); // 溅在镜头上的血、拍上来的手印
    if(uBl.x+uBl.y>.004){vec2 b=vec2((vU.x-.5)*min(uAsp,1.9)/1.9+.5,vU.y);float s=texture2D(tBl,vec2(b.x*.5,b.y+.02*(1.-uBl.x))).r;vec2 p=(vU-uBl.zw)*vec2(uAsp,1.)/.62+.5;float h1=p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.?texture2D(tBl,vec2(p.x*.5+.5,p.y)).r:0.;float k=max(s*smoothstep(0.,.35,uBl.x+s*.35-.35+uBl.x*.5),h1*smoothstep(0.,.55,uBl.y+h1*.3-.3+uBl.y*.5));k=clamp(k,0.,1.);c=mix(c,c*vec3(.42,.020,.014)+vec3(.030,.0012,.001)*(1.-k*.5),k*.94);}{float e=1.95-.75*uV-.55*uD-.45*uGl,mx=max(c.r,max(c.g,c.b)),rd=smoothstep(1.35,3.2,c.r/(max(c.g,c.b)+.06));vec3 pc=aces(c*e),hk=c/max(mx,1e-4)*aces(vec3(mx*e)).x;hk.gb=hk.gb*.62+vec2(.72,.60)*smoothstep(2.2,8.,mx);c=mix(pc,hk,rd*.92);} // 红光再亮也保持红色，不会过曝成白
    c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.35);
    {float L=dot(c,vec3(.32,.54,.14)),k=1.-max(uV,max(uD,uGl));vec3 d=mix(vec3(L),c,.86);d*=mix(vec3(.90,1.01,1.09),vec3(1.05,1.,.92),smoothstep(.04,.55,L));c=mix(c,d,k*(1.-.6*smoothstep(.12,.45,c.r-max(c.g,c.b))));c*=1.-.30*k*smoothstep(.30,1.05,r);}
    if(uGl>0.){float L=dot(c,vec3(.3,.52,.18)),w=smoothstep(.06,.30,c.r-c.b);vec3 g3=mix(vec3(.004,.007,.009),vec3(.40,.49,.51),smoothstep(0.,.72,L));g3=mix(g3,vec3(.95,1.,1.),smoothstep(.6,1.,L));c=mix(c,mix(g3,c,w*.85),uGl*.78);c*=1.-.45*uGl*smoothstep(.35,1.05,r);}
    c*=1.-(.42-.2*uD)*smoothstep(.35,1.05,r);
    c=mix(c,vec3(.85,.10,.05),(.55*uHurt+.16*uLow*(.6+.4*sin(uT*5.)))*smoothstep(.3,.95,r));
    if(uV>0.){float L=dot(c,vec3(.32,.56,.12));vec3 g2=mix(vec3(.010,.006,.030),vec3(.28,.18,.54),smoothstep(.02,.62,L));g2=mix(g2,vec3(1.,.97,1.),smoothstep(.5,1.,L));vec3 k=mix(c*c*(3.-2.*c),c,.5);c=mix(c,mix(k,g2,.62),uV);}
    if(uD>0.){c=mix(c,vec3(dot(c,vec3(.32,.54,.14))),uD);float l=length((vU-uH.xy)*vec2(uAsp,1.));c*=1.-smoothstep(uIr*.55,uIr,l);} // 归墟只有黑白；坍缩时黑暗从四周收拢
    c=mix(c,vec3(.0,.001,.002),cg)+vec3(.86,.97,1.)*cl;
    c+=(h(vU*vec2(913.,717.)+fract(uT))-.5)*.040;gl_FragColor=vec4(c,1.);}`
};
const REGEN = 100 / 10, CHARGE = 2, BEAM = 1.6, TICK = .1, BURN = 2.6; // 大招 10 秒自动回满（打怪更快）；赤霓：指住怪物 2 秒聚满，巨炮烧 1.6 秒，每 0.1 秒给光柱里的所有怪物结算一次
const NIGHTS = [ // w：种类、数量、间隔；h：尸潮；f：突脸次数；b：停电；lie：装死的尸体
  { t: '00:24', n: '末班车已开走', s: '站台上的人没有离开。指住它们，等红光聚满', l: '外に出ないでください', w: [['jelly', 12, 1.35]], h: 0, f: 1, lie: 2 },
  { t: '00:58', n: '它们在爬', s: '爬得很快，先打近的', l: '戸締まりを確認', w: [['hound', 12, 1.05], ['jelly', 8, 1.9]], h: 5, f: 1, b: 1, lie: 2 },
  { t: '01:40', n: '别抬头', s: '有人飘在半空，把手指抬高', l: '窓を見ないで', w: [['crow', 11, 1.15], ['jelly', 8, 1.9], ['hound', 6, 2.3]], h: 6, f: 2, b: 1, lie: 3 },
  { t: '02:33', n: '脚步声', s: '末班车停在这里。巨尸会砸来水泥块，指一下就能烧碎', l: '応答なし', w: [['vendor', 3, 7.5], ['hound', 10, 1.8], ['crow', 8, 2.2]], h: 7, f: 2, b: 1, lie: 3 },
  { t: '03:59', n: '站长', s: '两头的铁门都落下来了。他冲过来的时候，躲开', l: '終電', w: [['train', 1, 0], ['jelly', 8, 5], ['crow', 6, 6.5], ['hound', 4, 8]], h: 0, f: 2, lie: 2 }];

class Game {
  constructor() {
    this.R = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' }); this.R.outputColorSpace = THREE.LinearSRGBColorSpace; this.R.toneMapping = THREE.NoToneMapping; this.R.info.autoReset = true;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(62, 1.6, .05, 400); this.cam.position.set(0, 1.85, 0); this.cam.layers.enable(1); this.scene.add(this.cam);
    const phone = Math.min(innerWidth, innerHeight) < 520; this.phone = phone; this.q = 0; this.k = 1; this.gl = this.R.getContext(); this.fq = []; this.ft = [];
    this.city = new City(this.scene, phone ? 384 : 640); new South(this.city); this.world = new World(this.city); this.fx = new FX(this.scene); this.fx.cam = this.cam.position; this.abyss = new Abyss(this.scene, this.city, phone); this.rainV = new VioletRain(this.scene, this.city); this.shrine = new Temple(this.scene, phone); this.sfx = new Sound();
    this.hv = { L: new HandView(this.cam, 'L'), R: new HandView(this.cam, 'R') };
    this.cp = new THREE.EffectComposer(this.R, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 0 })); this.cp.addPass(new THREE.RenderPass(this.scene, this.cam)); this.bloom = new THREE.UnrealBloomPass(new THREE.Vector2(4, 4), .36, .5, .95); { const f = this.bloom.setSize; this.bloom.setSize = (w, h) => f.call(this.bloom, w * .62, h * .62); } this.cp.addPass(this.bloom); this.fin = new THREE.ShaderPass(FINAL); this.cp.addPass(this.fin); this.fu = this.fin.uniforms;
    this.ray = new THREE.Raycaster(); this.foes = []; this.bodies = []; this.torD = V3(0, 0, -1); this.shots = []; this.shake = 0; this.hard = 1; this.mode = 'title'; this.input = 'mouse'; this.mouse = { x: .5, y: .45, fire: 0 }; this.keys = {}; this.reset(); this.best = 0; try { this.best = +localStorage.getItem('last-train-best') || 0; } catch (e) { }
    this.size(); new ResizeObserver(() => this.size()).observe($('stage')); this.bind(); this.last = performance.now(); this.loop = this.loop.bind(this); requestAnimationFrame(this.loop); this.warm();
  }
  reset() { this.bodies.forEach(f => this.scene.remove(f.g)); this.bodies = []; if (this.rainV) this.rainV.stop(); if (this.shrine) this.shrine.stop(); if (this.abyss) this.abyss.stop(); this.fu.uH.value.set(.5, .7, 0, 0); this.fu.uIr.value = 9; this.dz = this.dp = 0; this.lurk = null; if (this.world) { this.world.lock = null; this.world.set(0, 0, 0); this.gate(0); this.city.south.kit.forEach(k => { k.visible = true; }); } this.go = null; this.mv = { f: 0, s: 0, t: 0 }; this.joy = null; this.mouse.out = 1; this.bob = 0; this.dir2 = [0, 0]; G.uIn.value = 0; G.uBore.value.w = 0; this.pre = this.dim = this.fl = 0; this.sq = []; this.hd = this.bn = 1e9; this.bo = null; this.dark = 0; this.pant = 0; this.oe = this.lt = undefined; G.uDark.value = G.uBolt.value = 0; if (this.watch) { this.watch.hide(); this.watch.n = 0; } this.fu.uBl.value.set(0, 0, .5, .5); this.sfx.tense && this.sfx.tense(0); this.sfx.breathe && this.sfx.breathe(0); this.sfx.hush && this.sfx.hush(); this.tem = null; G.uGloom.value = G.uBlack.value = this.fu.uGl.value = 0; this.fu.uCu.value.forEach(c => c.set(-.2, 0, 0, 0)); G.uDrain.value = G.uViolet.value = G.uDomR.value = G.uFreeze.value = G.uMono.value = 0; this.fu.uV.value = this.fu.uD.value = 0; this.city.vA.value = this.city.vE.value = 0; this.stop = 0; this.won = false; this.foes.forEach(f => f.remove()); this.foes = []; this.shots.forEach(s => this.scene.remove(s.m)); this.shots = []; Object.assign(this, { hp: 5, score: 0, combo: 0, comboT: 0, maxCombo: 0, kills: 0, violet: 100, still: 100, lamp: 100, night: -1, q0: [], ult: null, dom: null, inv: 0, ts: 1, aim: { L: { b: V3() }, R: { b: V3() } }, wasReady: { violet: 1, still: 1, lamp: 1 } }); this.hud(true); }
  size() {
    const w = $('stage').clientWidth, h = $('stage').clientHeight; if (!w || !h) return; this.W = w; this.H = h; this.cam.aspect = w / h; this.cam.fov = w / h < .8 ? 78 : 62; this.cam.updateProjectionMatrix();
    // 总像素封顶：大屏、高分屏也不会把显卡拖慢。用摄像头玩时给得更省，反应优先
    const c = this.input === 'cam', d = devicePixelRatio || 1; this.pr = Math.min(d, this.phone ? 1.25 : c ? 1.15 : 1.5, Math.sqrt((c ? 1.45e6 : 2.3e6) / (w * h))) * this.k;
    this.R.setPixelRatio(this.pr); this.R.setSize(w, h, false); this.cp.setPixelRatio(this.pr); this.cp.setSize(w, h); this.fu.uAsp.value = w / h; this.fu.uPx.value.set(1 / (w * this.pr), 1 / (h * this.pr));
  }
  bind() {
    const s = $('stage'), M = this.mouse, J = $('joy'), mv = e => { if (e.pointerId === this.jid) return; if (e.pointerType === 'touch' && !this.touchy) { this.touchy = 1; document.body.classList.add('touchy'); } M.out = 0; M.tp = e.pointerType === 'touch'; const r = s.getBoundingClientRect(); M.x = clamp((e.clientX - r.left) / r.width); M.y = clamp((e.clientY - r.top) / r.height); };
    s.addEventListener('pointermove', mv); s.addEventListener('pointerdown', e => { if (e.target.closest('button,#joy')) return; mv(e); M.id = e.pointerId; M.fire = 1; }); s.addEventListener('pointerleave', () => { M.out = 1; }); const jm = e => { if (e.pointerId !== this.jid) return; const r = J.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left) / R - 1, y = (e.clientY - r.top) / R - 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.joy = { x, y }; J.style.setProperty('--x', x.toFixed(3)); J.style.setProperty('--y', y.toFixed(3)); }, je = e => { if (e.pointerId !== this.jid) return; this.jid = null; this.joy = null; J.style.setProperty('--x', 0); J.style.setProperty('--y', 0); }; J.addEventListener('pointerdown', e => { this.jid = e.pointerId; try { J.setPointerCapture(e.pointerId); } catch (_) { } jm(e); e.preventDefault(); }); J.addEventListener('pointermove', jm); J.addEventListener('pointerup', je); J.addEventListener('pointercancel', je);
    addEventListener('pointerup', e => { if (e.pointerId === M.id || e.pointerType !== 'touch') { M.fire = 0; if (e.pointerType === 'touch') M.out = 1; } }); addEventListener('blur', () => { M.fire = 0; this.keys = {}; }); s.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey) return; this.keys[e.code] = 1; if (e.code === 'KeyP' || e.code === 'Escape') this.pause(); if (e.code === 'KeyM') this.mute(); if (/^(Space|Arrow)/.test(e.code) && this.mode === 'play') e.preventDefault(); }); addEventListener('keyup', e => { this.keys[e.code] = 0; });
    $('pause').onclick = () => this.pause(); $('mute').onclick = () => this.mute(); $('bE').onclick = () => this.touch = 'violet'; $('bQ').onclick = () => this.touch = 'domain'; $('bF').onclick = () => this.touch = 'temple'; document.addEventListener('visibilitychange', () => document.hidden && this.mode === 'play' && this.pause());
  }
  mute() { const on = this.sfx.toggle(); $('mute').classList.toggle('off', !on); $('mute').setAttribute('aria-label', on ? '静音' : '打开声音'); }
  pause() { if (this.mode === 'play') { this.sfx.tense(0); this.sfx.breathe(0); this.mode = 'pause'; UI.show('paused'); } else if (this.mode === 'pause') { UI.hide(); this.mode = 'play'; } }
  begin(input) { this.dm = null; document.body.classList.remove('demo'); this.input = input; document.body.dataset.input = input; this.city.skip = Math.max(input === 'cam' ? 2 : 1, this.q ? this.city.skip : 1); this.size();
    this.reset(); this.hard = 1; this.sfx.init(); this.mode = 'play'; G.uDawn.value = 0; this.layout(0); this.next(); }

  /* ---- 标题画面：雨里站着几只僵尸；点车窗可以看招式演示 ---- */
  crowd() { this.foes.forEach(f => f.remove()); this.foes = []; for (const [k, x, z] of [['jelly', 2.3, -10.5], ['jelly', -2.4, -17], ['jelly', 5.6, -18.5], ['jelly', 1.1, -24], ['jelly', 8.6, -27], ['jelly', -6.8, -26], ['crow', 4.2, -31]]) { const f = new FOES[k](this, k, x, z, 1); f.born = 9; f.idle(.02); this.foes.push(f); } }
  demo(k) {
    if (this.mode !== 'title' || this.dm || !this.warmed) return; this.sfx.init(); this.violet = this.still = this.lamp = 100; if (this.foes.length < 5) this.crowd(); this.dm = { k, t: 0 }; document.body.classList.add('demo');
  }
  endDemo() { if (!this.dm) return; this.dm = null; document.body.classList.remove('demo'); this.reset(); this.sfx.beam('R', -1); this.sfx.gather('R', -1); if (this.mode === 'title') this.crowd(); }
  stepDemo(raw) {
    const d = this.dm, old = d.t; d.t += raw; if (old < .45 && d.t >= .45) { if (d.k === 'violet') this.castViolet('R'); else if (d.k === 'domain') this.castDomain('L'); else if (d.k === 'temple') this.castTemple('R'); }
    if (d.k === 'neon') { const A = this.aim.R, T = this.foes[1]; if (!d.b && T && !T.dead) { const v = T.center().project(this.cam); d.x = v.x * .5 + .5; d.y = .5 - v.y * .5; } if (A.beam > 0) { d.b = 1; d.x += raw * .13; } }
    const busy = this.ult || this.dom || this.tem || d.k === 'neon' && (!d.b || this.aim.R.beam > 0); if (d.t > 1 && !busy && (d.o = (d.o || 0) + raw) > .7 || d.t > 14) this.endDemo();
  }
  /* ---- 走动 ---- */
  // 真正动的是世界：玩家往前走一步，怪物、碎片、飞来的石块就一起退一步
  move(raw) {
    const W = this.world, I = this.mv, A = this.aim, lock = this.mode !== 'play' && !(this.mode === 'end' && this.won) || this.dom || this.tem || this.ult && this.ult.t < 2.4, k = (this.lurk ? .3 : 1) * (this.bo ? .7 : 1), hot = A.L.beam > 0 || A.R.beam > 0 ? .45 : 1, D = lock ? W.walk(0, 0, 0, raw) : W.walk(I.f * k * hot, I.s * k * hot, I.t * k * hot, raw); this.pace = lerp(this.pace || 0, D ? clamp((W.step || 0) / Math.max(raw, .001) / 4.3) : 0, 1 - Math.exp(-raw * 8)); if (!D) return;
    const dy = W.dy || 0, c = Math.cos(-dy), s = Math.sin(-dy), rot = v => { if (!v) return; const x = v.x; v.x = c * x + s * v.z; v.z = -s * x + c * v.z; }; for (const L of [this.foes, this.bodies]) for (const f of L) { if (f.lurk) continue; f.g.position.applyMatrix4(D); f.yaw -= dy; f.g.rotation.y -= dy; f.from && f.from.applyMatrix4(D); f.E && f.E.applyMatrix4(D); rot(f.fv); rot(f.dir); rot(f.wp); }
    for (const o of this.shots) { o.m.position.applyMatrix4(D); rot(o.v); } this.fx.shift(D, c, s); this.watch.g.position.applyMatrix4(D); this.bob += W.step; const n = Math.floor(this.bob / .78); if (n !== this.bn2 && W.step > 0) { this.bn2 = n; this.sfx.foot(W.P.z > 93.5 || W.covered(W.P.x, W.P.z), n % 2 ? .22 : -.22); }
    this.city.south.kit.forEach((q, i) => { if (!q.visible) return; if (Math.hypot(q.position.x - W.P.x, q.position.z - W.P.z) < 1.5) { q.visible = false; this.sfx.pick(); if (this.hp < 5) { this.hp++; this.hud(true); this.say('捡到急救包：体力 +1'); } else { this.gain(50, 50); this.say('捡到急救包：大招能量 +50%'); } } });
  }
  gate(on) { const S = this.city.south; S.gates.forEach(q => { q.visible = !!on; q.position.y = q.userData.h; }); this.gt = on ? 0 : null; }
  // 提前布置下一处：躺着装死的、面壁站着的
  layout(i) {
    const N = NIGHTS[i], Z = W8.zones[i], W = this.world, put = (x, z) => { const f = new Walker(this, 'jelly', 0, -20, this.hard); W.local(x, z, f.g.position); f.born = 2; f.g.rotation.y = f.yaw = rnd(6.28); this.foes.push(f); return f; }, near = (cx, cz, r0, r1) => { for (let k = 0; k < 60; k++) { const a = rnd(6.283), r = rnd(r0, r1), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, p = {x, z}; if (!W.inside(x, z, .8) || W8.block.some(o => Math.hypot(x - o[0], z - o[1]) < o[2] + .8)) continue; W.local(x, z, W.tv || (W.tv = V3())); if (W.tv.length() < (i ? 14 : 8)) continue; return p; } return null; };
    for (let n = 0; n < (N.lie || 0); n++) { const p = i ? near(Z.x, Z.z, 4, 14) : near(0, -14, 1, 8); if (!p) continue; const f = put(p.x, p.z); f.lie = lerp(8, 24, (n + rnd(.1, .9)) / N.lie) + 3.6; f.lz = 1; f.nn = i; f.fdr = Math.random() < .5 ? 1 : -1; f.z.first = 1; f.move(.01); }
    if (i) { const A = W8.zones[i - 1], n = 2 + (i > 1); for (let k = 0; k < n; k++) { const u = (k + rnd(.4, .9)) / n, p = near(lerp(W.P.x, Z.x, u), lerp(W.P.z, Z.z, u), 1, 4.5); if (!p) continue; const f = put(p.x, p.z); f.nap = 1; f.z.stut = 0; } }
  }
  depart() { const i = this.night + 1, Z = W8.zones[i]; if (!NIGHTS[i]) return this.next(); this.go = { i, t: 0, z: 1e9 }; this.q0 = []; this.nt = 0; this.bn = this.hd = 1e9; this.sq = Math.random() < .7 ? [rnd(6, 11)] : []; if (i === 4) this.world.lock = null; this.layout(i); this.sfx.chime(); this.say('这里安静了。去' + Z.n + '：' + (this.input === 'cam' ? '竖起剪刀手往前走' : this.phone || this.touchy ? '推左下角的摇杆' : 'W 往前走，鼠标移到两边转身')); }
  stepGo(dt) { const G1 = this.go, Z = W8.zones[G1.i], d = this.world.gap(Z); G1.t += dt; if (d < G1.z - 1) { G1.z = d; G1.idle = 0; } else if (!this.foes.some(f => !f.nap && !LIE(f) && FAR(f.g.position) < 22)) G1.idle = (G1.idle || 0) + dt; if (d < Z.r) { this.go = null; return this.next(); } if (G1.idle > 14 && !G1.told) { G1.told = 1; this.say(this.input === 'cam' ? '竖起食指和中指，分开，就会往前走' : this.touchy ? '推左下角的摇杆走过去' : '按住 W 往前走，箭头指着下一处'); } if (G1.idle > 16 && (G1.w = (G1.w || 0) - dt) < 0 && (G1.n = G1.n || 0) < 10) { G1.w = 6; G1.n++; this.spawn(Math.random() < .6 ? 'jelly' : 'hound'); if (!G1.come) { G1.come = 1; this.say('站着不走，它们会找过来'); } } } // 赖着不走，它们会找过来
  /* ---- 场次 ---- */
  next() {
    this.night++; const N = NIGHTS[this.night]; if (!N) return this.win(); if (this.night) this.hp = Math.min(5, this.hp + 1); this.q0 = []; this.nt = -3.6; this.go = null;
    for (const [type, n, gap] of N.w) for (let i = 0; i < n; i++) this.q0.push([type, i * gap + rnd(.4) + (type === N.w[0][0] ? 0 : 2.5)]); const T = Math.max(...this.q0.map(q => q[1])); if (N.h) for (let i = 0; i < N.h; i++) this.q0.push(['jelly', T * .62 + i * .16, 1]); this.q0.sort((a, b) => a[1] - b[1]); this.sq = []; for (let i = 0; i < N.f; i++) this.sq.push(lerp(this.night ? 5 : 9, Math.max(12, Math.min(T, 34)), (i + rnd(.25, .75)) / N.f)); this.hd = N.h ? T * .62 - .8 : 1e9; this.pre = 0; this.bn = N.b ? T * rnd(.30, .42) : 1e9; if (this.night === 4) { this.world.lock = [-18.2, 18.2, 63.2, 92.4]; this.gate(1); }
    this.city.setBoard(N.t, N.l); this.banner(N.t, N.n, N.s); this.sfx.chime(); this.hud(true);
    if (this.night === 4) setTimeout(() => this.mode === 'play' && this.sfx.horn(), 3000);
  }
  spawn(type, horde) { // 多半从前方的暗处来，也有绕到侧面和身后的
    const F = FOES[type], W = this.world, sd = !horde && type !== 'vendor' && this.night > 0 && Math.random() < (type === 'crow' ? .20 : .22), p = W.spot(...(type === 'vendor' ? [18, 34] : horde ? [20, 32] : sd ? [17, 28] : [21, 36]), sd ? 'side' : 'front', type !== 'vendor') || W.spot(14, 44, '', true) || V3(0, 0, -20), f = new F(this, type, p.x, p.z, this.hard); this.foes.push(f); if (this.t - (this.callT || -9) > .35) { this.callT = this.t; this.sfx.call(type, PAN(p)); } if (f.boss) { this.bossF = f; } return f; }
  shootAt(o, kind, sp) {
    this.sfx.toss(PAN(o));
    const geo = rubble();
    const m = new THREE.Mesh(geo, solid(.95)); m.position.copy(o); this.scene.add(m); const T = V3(rnd(-.4, .4), 1.6, 0), d = T.sub(o), t = d.length() / sp; this.shots.push({ m, a: 0, v: V3(d.x / t, d.y / t + (kind === 'can' ? 2.2 * t : 0), d.z / t), g: kind === 'can' ? -4.4 : 0, r: .55, kind });
  }
  /* 停电：整条街黑下来，只剩一双双眼睛。每道闪电亮起，它们就近了一截 */
  stepBlack(raw) {
    const b = this.bo; if (!b) { if (this.nt < (this.bn || 1e9) || this.lurk || this.pre > 0 || this.inv > 0 || this.foes.some(f => f.st === 'wind' || f.st === 'leap' || !LIE(f) && FAR(f.g.position) < (this.nt > this.bn + 4 ? 4.6 : 6.5))) return false; const A = this.aim; if (A.L.beam > 0 || A.R.beam > 0) return false; this.bn = 1e9; this.bo = { t: 0, k: 0 }; this.sfx.power(); this.watch.hide(); while (this.foes.filter(f => !LIE(f)).length < 6) { const f = this.spawn('jelly', 1); f.born = 2; } return true; }
    const old = b.t, F = [2.1, 3.15, 4.05], END = 4.95; b.t += raw; const t = b.t; G.uDark.value = t < .95 ? (Math.sin(t * 61) + Math.sin(t * 37) > .3 ? .95 : .15) : t < END ? 1 : 0; b.fl = 0;
    F.forEach((q, i) => { if (old < q && t >= q) { this.sfx.bolt(i); for (const f of this.foes) { if (f.dead || f.boss || f.lie !== undefined || f.st !== 'come') continue; const p = f.g.position; this.world.stride(p, rnd(4.2, 7.5)); { const d = FAR(p) || 1, s = rnd(-1.2, 1.2) / d, x = p.x; p.x -= p.z * s; p.z += x * s; } if (FAR(p) > 5.5) this.world.push(p); if (f.type !== 'crow') p.y = 0; f.tl = rnd(-1, 1) > 0 ? 1 : -1; f.yaw = f.g.rotation.y = Math.atan2(-p.x, -p.z); if (f.type === 'jelly') { f.z.stut = 0; f.z.first = 1; f.z.stare(1, 0, f.tl); } } if (i === 1) this.watch.show(1); if (i === 2) this.watch.hide(); } const u = t - q; if (u >= 0 && u < .55) b.fl = Math.max(b.fl, this.reduced ? .5 * Math.exp(-u * 6) : u < .06 ? 1 : u < .13 ? .12 : Math.exp(-(u - .13) * 7.5)); });
    if (t > .95) for (const f of this.foes) if (!f.dead && f.z && !LIE(f)) for (const e of f.z.eyes()) { const d = FAR(e); if (e.z > -.5 || f.los === false && d > 5) continue; e.x -= e.x / d * .06; e.z -= e.z / d * .06; this.fx.spark(e, V3(), this.ec || (this.ec = new THREE.Color(1.5, 1.4, 1.15)), .004 + d * .00095, .05, 0, 0); } // 黑暗里只剩眼睛
    G.uBolt.value = b.fl * 1.15; if (t >= END) { G.uDark.value = G.uBolt.value = 0; this.bo = null; this.dim = 1; this.sfx.power(1); this.sd = Math.random() < .5 ? -1 : 1; this.pre = .16; } return true;
  }
  /* 突脸：路灯一暗，耳边有喘息，然后从你没在看的那一侧扑上来 */
  stepScare(raw) {
    const L = this.lurk; if (L) { if (L.dead || L.gone) this.lurk = null; else return; } this.dim = Math.max(0, (this.dim || 0) - raw * 5);
    if (this.pre > 0) { this.pre -= raw; this.dim = Math.max(this.dim, smooth(1.15, .75, this.pre)); if (this.pre <= 0) { this.pre = 0; this.dim = .35; const f = this.lurk = new Lurker(this, this.sd); this.foes.push(f); this.sfx.scare(this.sd * .55); this.hurtK = Math.max(this.hurtK || 0, .55); this.kf = this.reduced ? 0 : 16; this.shake = Math.max(this.shake, 1.05); this.fl = this.reduced ? 0 : 1; if (Math.random() < .6) { this.fu.uBl.value.set(this.fu.uBl.value.x, 1, .5 - this.sd * rnd(.10, .26), rnd(.42, .62)); this.sfx.slap(-this.sd * .3); } if (!this.told) { this.told = 1; this.say(this.input === 'cam' ? '快指住它！' : '快按住它！'); } } return; }
    if (!this.sq || !this.sq.length || this.sq[0] > this.nt) return; const a = this.aim; if (a.L.beam > 0 || a.R.beam > 0 || this.inv > 0 || this.foes.some(f => f.st === 'wind' || f.st === 'leap' || f.mode === 'aim' || f.mode === 'charge' || !LIE(f) && !f.nap && FAR(f.g.position) < 6)) return;
    this.sq.shift(); this.pre = 1.15; const A = a.R.show ? a.R : a.L.show ? a.L : { x: .5 }; this.sd = Math.random() < .8 ? (A.x > .5 ? -1 : 1) : (A.x > .5 ? 1 : -1); this.sfx.creep(this.sd * .95);
  }
  /* 零碎的不对劲：看着你的人、远处的闪电、敲卷帘门、走调的八音盒、哭声 */
  eerie(raw) {
    const q = !!(this.bo || this.lurk || this.pre > 0 || this.ult || this.dom || this.tem); this.watch.tick(raw, q); if (!this.bo) { this.lt = (this.lt === undefined ? rnd(9, 16) : this.lt) - raw; if (this.lt < 0) { this.lt = rnd(16, 30); this.lb = .55; this.sfx.play('thunder', { v: .20, at: rnd(.6, 1.5), pan: rnd(-.6, .6), lp: 700, r: .75 }); } this.lb = Math.max(0, (this.lb || 0) - raw); const u = .55 - this.lb; G.uBolt.value = this.lb > 0 && !this.dom && !this.tem ? (this.reduced ? .10 : .26) * (u < .05 ? 1 : u < .12 ? .15 : Math.exp(-(u - .12) * 8)) : 0; }
    this.oe = (this.oe === undefined ? rnd(6, 10) : this.oe) - raw; if (this.oe < 0 && !q) { this.oe = rnd(9, 17); const PZ = this.world.P; if (PZ.z > 52 && PZ.z < 98 && Math.random() < .5) { const v = this.world.local(-14, 84); this.sfx.phone(PAN(v), smooth(38, 6, FAR(v))); } else this.sfx.odd(rnd(-1, 1)); if (Math.random() < .22) this.city.omen(['後ろ', '逃げて', '帰れない', 'まだいる'][Math.floor(rnd(4))]); }
    let d = 60, n = 0; for (const f of this.foes) if (!f.dead && !LIE(f)) { if (f.nap) continue; d = Math.min(d, FAR(f.g.position)); n++; } this.sfx.tense(this.dom || this.tem ? 0 : clamp(smooth(20, 6, d) * .75 + n / 22 + (this.bo ? .6 : 0) + (this.lurk ? .4 : 0))); this.pant = Math.max(0, (this.pant || 0) - raw); this.sfx.breathe(this.dom || this.tem ? 0 : this.hp <= 1 ? 1 : this.bo ? .9 : clamp(this.pant / 3) * .8);
  }
  repel(f, tip, pan) { const p = f.HT.clone(); for (let i = 0; i < 6; i++) this.fx.arc(tip, p.clone().add(V3(rnd(-.12, .12), rnd(-.2, .1), 0)), '#ff2a14', .010, .06, 5); this.fx.burst(p, '#ff2a0c', 34, 5); this.fx.light(p.clone().add(V3(0, 0, .3)), .9, .06, .02); this.shake = Math.max(this.shake, .6); this.shock(p, .06); this.sfx.zap(pan); this.sfx.shriek(pan, 1.1); f.fv = V3(f.side * 2.6, 1.6, -7); f.fs = f.side * 2; this.gain(12, 12); f.die(); this.lurk = null; }
  bitten(f) { this.struck(1); this.fu.uBl.value.x = 1.25; this.sfx.bite(f.side * .4); this.hurtK = 1; this.shake = 1; f.dead = true; setTimeout(() => f.remove(), 160); this.lurk = null; }
  struck(n, from) {
    if (this.inv > 0 || this.mode !== 'play') return; if (from && from.z > -.4 * FAR(from)) this.dir2[from.x > 0 ? 1 : 0] = 1.4; this.hp -= n; this.inv = 1.6; for (const f of this.foes) if (!f.dead && !f.boss && !f.lurk && !LIE(f) && FAR(f.g.position) < 7) { f.kb = Math.max(f.kb || 0, 1.5); if (f.st === 'wind') { f.st = 'come'; f.wind = 0; } } this.hurtK = 1; this.shake = .5; this.combo = 0; this.fu.uBl.value.x = Math.max(this.fu.uBl.value.x, .95); this.pant = 6; this.sfx.hurt(); this.hud(true); if (this.hp <= 0) this.lose();
  }
  gain(v, s) { this.violet = Math.min(100, this.violet + v); this.still = Math.min(100, this.still + s); this.lamp = Math.min(100, this.lamp + s); for (const [k, n] of [['violet', '紫曜'], ['still', '归墟'], ['lamp', '无灯寺']]) if (this[k] >= 100 && !this.wasReady[k]) { this.wasReady[k] = 1; this.sfx.ready(k === 'still'); this.say(k === 'lamp' ? (this.input === 'cam' ? '无灯寺就绪：握拳' : '无灯寺就绪：按 R') : k === 'violet' ? (this.input === 'cam' ? '紫曜就绪：右手食指中指交叉' : '紫曜就绪：按 E') : (this.input === 'cam' ? '归墟就绪：左手食指中指交叉' : '归墟就绪：按 Q')); } }
  killed(f, p) {
    this.kills++; this.combo++; this.comboT = 3.2; this.maxCombo = Math.max(this.maxCombo, this.combo); const add = Math.round(f.score * (1 + Math.min(20, this.combo - 1) * .1)); this.score += add; if (!this.ult) this.gain(f.big ? 30 : 10, f.big ? 30 : 10); if (!this.tem) { this.sfx.smash(f.big ? 1.3 : 1, f.type, PAN(p)); if (this.combo > 1) this.sfx.combo(this.combo); } this.shake = Math.max(this.shake, this.ult ? .2 : f.big ? .5 : .1); this.pop(p, '+' + add); const vr = this.ult && this.ult.t >= 1.5 || this.tem; if (!vr) { this.fx.puff(p, this.dom ? '#d8d8d8' : '#8a200c', f.big ? 3.4 : 1.7, 1.3); this.shock(p, f.big ? .045 : .014); } if (f.big && !vr) for (let i = 0; i < 8; i++) this.fx.arc(p, p.clone().add(V3(rnd(-5, 5), rnd(-2, 5), rnd(-3, 3))), '#ffb060', .05, .2, 3);
    if (f.boss) { this.world.lock = null; this.gate(0); this.foes.forEach(o => o !== f && !o.dead && o.die()); this.q0 = []; this.shots.forEach(s => this.scene.remove(s.m)); this.shots = []; this.bossF = null; }
  }
  win() { this.mode = 'end'; this.city.setBoard('04:30', '始発がまいります'); this.sfx.chime(); this.finish(true); }
  lose() { this.mode = 'end'; this.finish(false); }
  lights() { this.bo = null; this.dark = 0; G.uDark.value = G.uBolt.value = 0; }
  finish(w) { this.lights(); this.sfx.tense(0); this.sfx.breathe(0); this.watch.hide(); const nb = this.score > this.best; if (nb) { this.best = this.score; try { localStorage.setItem('last-train-best', this.best); } catch (e) { } } this.won = w; setTimeout(() => UI.end(w, this, nb), w ? 2600 : 1100); }

  /* ---- 技能 ---- */
  castViolet(h) { // 紫曜：雨聚成巨大的紫色球，1.5 秒后炸开
    if (this.ult || this.tem || this.dom && this.dom.t < 1) return; if (this.violet < 100) return this.denied('violet'); this.violet = 0; this.wasReady.violet = 0; this.ult = { t: 0, h, hit: new Set() }; this.sfx.charge(); this.title('紫曜', '万雨归一，一瞬俱灭', 'v');
  }
  castDomain(h) { // 归墟
    if (this.dom || this.tem || this.ult && this.ult.t < 2.4) return; if (this.still < 100) return this.denied('still'); this.still = 0; this.wasReady.still = 0; this.dom = { t: 0, h }; this.sfx.domain(); setTimeout(() => this.title('归墟', '天汉之流，莫不注之', 'd'), 900);
  }
  denied(k) { if (this.t - (this.dt0 || 0) < 1.4) return; this.dt0 = this.t; this.sfx.deny(); const e = $({ violet: 'bE', still: 'bQ', lamp: 'bF' }[k]); e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); }
  castK(s) { const u = this.ult, d = this.dom, m = this.tem; return Math.max(m && m.h === s ? smooth(0, .16, m.t) * (1 - smooth(1.25, 1.65, m.t)) : 0, u && u.h === s ? smooth(0, .18, u.t) * (1 - smooth(1.55, 1.95, u.t)) : 0, d && d.h === s ? smooth(0, .2, d.t) * (1 - smooth(.95, 1.5, d.t)) : 0); }
  castTemple(h) { // 无灯寺
    if (this.ult || this.dom || this.tem) return; if (this.lamp < 100) return this.denied('lamp'); this.lamp = 0; this.wasReady.lamp = 0; this.tem = { t: 0, h, k: [] }; this.sfx.temple(); setTimeout(() => this.tem && this.title('无灯寺', '灯灭之时，万物皆断', 'k'), 420);
  }
  /* 无灯寺：灯火点亮 → 钟响灯灭 → 黑暗里连斩，越来越快 → 收刀 → 塔、月亮、画面和所有怪物同时裂开 */
  stepTemple(raw) {
    const m = this.tem, T = this.shrine, F = this.fu; if (!m) return; const old = m.t, TC = Temple.TC, TG = Temple.TG, at = x => old < x && m.t >= x; if (!m.on) { m.on = 1; G.uIn.value = 1; T.start(); } m.t += raw; const t = m.t; T.tick(t, raw);
    G.uGloom.value = F.uGl.value = smooth(0, .65, t) * (1 - smooth(TG + .95, TG + 1.7, t)); G.uDrain.value = smooth(0, .55, t) * (1 - smooth(TG + 1, TG + 1.75, t)); m.fl = Math.max(0, (m.fl || 0) - raw * 9); G.uBlack.value = smooth(1.84, 2.0, t) * (1 - smooth(TG + .01, TG + .14, t)) * (1 - (this.reduced ? 0 : .34) * m.fl * (t < TG - .22 ? 1 : 0)); G.uFreeze.value = smooth(1.5, 1.95, t) * (1 - smooth(TG + .5, TG + 1, t));
    if (t < 1.5) this.shake = Math.max(this.shake, .30 * smooth(.12, .4, t) * (1 - smooth(1.0, 1.45, t)));
    if (at(1.62)) { T.toll(); this.shock(V3(0, 7, -43), .035); }
    if (at(TC)) { // 先给每只怪物一刀，再是满街的连斩
      m.q = this.foes.filter(f => !f.dead && !f.lurk || f.lurk && !f.dead).sort((a, b) => FAR(a.g.position) - FAR(b.g.position)); m.s = []; const D = TG - .20 - TC, N = this.phone ? 46 : 78, gap = Math.min(.05, .34 / Math.max(1, m.q.length)); m.q.forEach((f, i) => { f.ca = (i % 2 ? 1 : -1) * rnd(.28, 1.0); m.s.push({ t: TC + i * gap, f, a: f.ca, k: 1, L: f.boss ? 6 : Math.max(2, f.r * 2.7) }); });
      for (let i = 0; i < N; i++) { const f = m.q.length && i % 5 < 3 ? m.q[i % m.q.length] : null, z = -rnd(7, 34); m.s.push({ t: TC + .16 + (D - .16) * Math.pow((i + rnd(1)) / N, .60), f, p: f ? null : V3(rnd(-1, 1) * (2.5 + -z * .32), rnd(.4, 2 + -z * .22), z), a: (i % 2 ? 1 : -1) * rnd(.12, 1.35), k: .55, L: f ? Math.max(1.6, f.r * rnd(1.5, 3)) : rnd(2.5, 4) + -z * .16 }); }
      for (const [x, a, y] of [[.42, .38, 2.6], [.66, -.52, 3.2], [.80, .95, 2.4], [.90, -.18, 3], [.97, .62, 2.8]]) m.s.push({ t: TC + D * x, p: V3(rnd(-1, 1), y, -9), a, k: 1.6, L: 15, big: 1 }); m.s.sort((a, b) => a.t - b.t); m.i = 0;
    }
    while (m.s && m.i < m.s.length && m.s[m.i].t <= t) {
      const q = m.s[m.i++], f = q.f, c = f ? f.center() : q.p; if (f && q.k < 1) c.add(V3(rnd(-.5, .5) * f.r, rnd(-.7, .7) * f.r, .4)); T.line(c, q.L, q.a, t, q.big ? rnd(.03, .07) * (q.a > 0 ? 1 : -1) : undefined); m.fl = Math.max(m.fl, q.big ? 1 : .55); this.shake = Math.max(this.shake, q.big ? .42 : .16); if (q.big) { this.fx.light(V3(c.x, 3, -13), .16, .23, .27); this.kf = 3; }
      if (q.big || q.k === 1 || t - (m.sn || 0) > .040) { m.sn = t; this.sfx.cut(clamp(c.x / 10, -1, 1), q.big ? 1.5 : q.k === 1 ? 1 : .62, !!f); }
      const C = this.gc || (this.gc = new THREE.Color('#b9d2d6')), O = this.ge || (this.ge = new THREE.Color('#ff8a3a')), dx = Math.cos(q.a), dy = Math.sin(q.a); for (let i = 0; i < (q.big ? 26 : 5); i++) { const u = rnd(-1, 1) * q.L * .8; this.fx.spark(c.clone().add(V3(dx * u, dy * u, 0)), V3(dx * rnd(3, 16), dy * rnd(3, 16) + rnd(-1, 2), rnd(-1, 3)), i % 3 ? C : O, rnd(.012, .035), rnd(.2, .6), 2, 4); }
      if (f && q.k === 1) { f.cutd = 1; if (f.dead) continue; if (f.boss) { m.boss = f; continue; } T.cleave(f, f.ca, this.cam, m.q.length < 14 || FAR(f.g.position) < 20); f.dead = true; f.remove(); m.k.push([f, f.center()]); }
    }
    if (at(TG - .21)) { this.sfx.sheath(); this.shots.forEach(s => this.scene.remove(s.m)); this.shots = []; } // 收刀：一片漆黑，只有一声「咔」
    if (at(TG)) {
      this.sfx.cutAll(); this.shake = 1.15; this.kf = 12; this.stop = .06; T.release(); this.hv[m.h].kick = 1; const C = this.gc || (this.gc = new THREE.Color('#b9d2d6')), O = this.ge || (this.ge = new THREE.Color('#ff8a3a')); for (const [f, c] of m.k) { this.killed(f, c); for (let i = 0; i < (f.big ? 40 : 22); i++) this.fx.spark(c.clone().add(V3(rnd(-1, 1) * f.r, rnd(-.6, .6) * f.r, 0)), V3(rnd(-6, 6), rnd(-.5, 5), rnd(-1, 3)), i % 3 ? C : O, rnd(.015, .045), rnd(.4, 1.3), 1.4, 5); f.splat && f.splat(c, f.big ? 24 : 9); }
      this.shock(V3(0, 4, -16), .035); this.fx.shards(V3(0, 12, -40), ['#2a2522', '#1b2326', '#4a4038'], 110, 15, false, 7); this.fx.shards(V3(0, 1, -14), ['#cfc6ab', '#b9a57a', '#7e1e14'], 90, 12, false, 6); for (let i = 0; i < 150; i++) this.fx.spark(V3(rnd(-12, 12), rnd(.5, 9), -rnd(6, 38)), V3(rnd(-5, 5), rnd(-1, 5), rnd(-1, 5)), i % 4 ? O : C, rnd(.02, .06), rnd(.6, 2), 1.2, 1.5); // 碎木、纸屑和灯火
      const b = m.boss; if (b && !b.dead) { const c = b.center(); b.hurt(45, c); for (let i = 0; i < 70; i++) this.fx.spark(c, V3(rnd(-10, 10), rnd(-3, 10), rnd(-3, 6)), C, rnd(.03, .08), rnd(.4, 1.1), 1.4, 5); }
    }
    // 整个画面被三刀切成几块，错开，再慢慢合上
    F.uCu.value.forEach((c, i) => { const g = TG + i * .055, w = [.024, .017, .013][i]; c.set([-.34, .62, -1.02][i], w * smooth(g, g + .05, t) * (1 - smooth(g + .42, g + .72, t)), smooth(g - .05, g - .02, t) * (1 - smooth(g + .12, g + .5, t)), clamp((t - g + .05) / .06)); });
    if (t > TG + 1.8) { G.uGloom.value = G.uDrain.value = G.uBlack.value = G.uFreeze.value = F.uGl.value = 0; F.uCu.value.forEach(c => c.set(-.2, 0, 0, 0)); T.stop(); this.tem = null; }
  }
  stepUlt(raw) { // 紫曜：雨聚成球（1.5 秒）→ 一缩 → 炸开 → 冲击波扫过整条街 → 余雨
    const u = this.ult; if (!u) return; const old = u.t, R = this.rainV, T1 = VioletRain.T1, C = R.C; if (!u.on) { u.on = 1; u.in = G.uIn.value; R.start(); } { const q = u.t - T1; u.t += raw * (q > .02 && q < .26 ? .40 : 1); } const t = u.t, b = t - T1, at = x => old < x && t >= x, tip = b < .05 ? this.hv[u.h].tip() : null; R.tick(t, tip);
    G.uDrain.value = smooth(0, .5, t) * (1 - smooth(T1 + .5, T1 + 1.8, t)); G.uViolet.value = b < 0 ? .5 * smooth(.2, 1.35, t) : .75 * Math.exp(-b * 3.5) + .30 * (1 - smooth(.4, 1.9, b)); this.fu.uV.value = .82 * smooth(0, .6, t) * (1 - smooth(T1 + .55, T1 + 1.85, t)); G.uBlack.value = .92 * smooth(T1 - .15, T1 - .05, t) * (1 - smooth(T1, T1 + .015, t)); if (t < T1 + .3 && !this.dom) G.uFreeze.value = smooth(0, .35, t) * (1 - smooth(T1, T1 + .25, t));
    { const B = G.uBore.value; B.set(C.x, C.y, C.z, u.in * smooth(.02, .45, t) * (1 - smooth(1.25, 2.1, b))); G.uBoreR.value = b < 0 ? VioletRain.size(t) + 3.2 * smooth(0, .4, t) : lerp(4, 90, Math.min(1, b * 2.4)); }
    if (b < 0) {
      const k = smooth(.2, T1, t); this.fx.light(C.clone().add(V3(0, -4, 3)), .10 * k, .03 * k, .34 * k); this.shake = Math.max(this.shake, .10 + .36 * k * k);
      if (t > .35 && (u.z = (u.z || 0) - raw) < 0) { u.z = .13 - .09 * k; const r = VioletRain.size(t), a = rnd(6.283), p = C.clone().add(V3(Math.cos(a) * r, Math.sin(a) * r, 1)); this.fx.arc(p, p.clone().add(V3(Math.cos(a) * rnd(2, 9), Math.sin(a) * rnd(1, 6) - 1.5, rnd(-4, 5))), Math.random() < .3 ? '#e6d2ff' : '#7a35ff', .03 + .03 * k, .16, 6); } // 球面往外甩电弧
    }
    if (at(T1)) { // 炸！
      this.sfx.nova(); this.stop = .08; this.shake = 1.5; this.kf = 22; this.hv[u.h].kick = 1; this.shock(C, .15); u.foes = this.foes.filter(f => !f.dead); u.foes.forEach(f => { f.held = 1; f.vt = R.reach(f.g.position); });
      const A = this.vA || (this.vA = ['#7a35ff', '#b98aff', '#f0e2ff'].map(c => new THREE.Color(c))); for (let i = 0; i < 420; i++) { const d = V3(rnd(-1, 1), rnd(-.5, 1), rnd(-1, 1)).normalize(); this.fx.spark(C.clone().addScaledVector(d, 2), d.multiplyScalar(rnd(14, 64)), A[i % 3], rnd(.05, .20), rnd(.7, 2.2), 1.5, 6); }
      this.fx.shards(V3(C.x, .6, C.z), ['#33383a', '#474c4d', '#23282a', '#5a4a78'], 190, 25, false, 4); // 柏油路面被整块掀起来
      for (let i = 0; i < 9; i++) { const a = rnd(6.283), L = rnd(12, 26); this.fx.arc(C.clone(), C.clone().add(V3(Math.cos(a) * L, Math.sin(a) * L * .6, rnd(-6, 10))), i % 3 ? '#8a4dff' : '#f0e2ff', .10, .16, 2.2); }
      if (!this.reduced) $('whiteout').animate([{ opacity: .85, background: '#f3eaff' }, { opacity: .35, background: '#b98aff', offset: .4 }, { opacity: 0, background: '#8a4dff' }], { duration: 420, easing: 'ease-out' });
    }
    if (b >= 0) {
      this.fx.light(C, .13 * Math.exp(-b * 3.5), .045 * Math.exp(-b * 3.5), .40 * Math.exp(-b * 3.5)); if (b < 1.1) this.shake = Math.max(this.shake, .85 * (1 - b / 1.1));
      R.blasts.forEach((q, i) => { if (!u['q' + i] && b >= q[3]) { u['q' + i] = 1; const p = V3(q[0], q[1], q[2]); this.shake = Math.max(this.shake, .7); this.sfx.boom(q[0] / 14); this.fx.shards(p.clone().setY(.5), ['#33383a', '#474c4d', '#23282a'], 26, 13, false, 1.6); for (let k = 0; k < 26; k++) this.fx.spark(p, V3(rnd(-14, 14), rnd(2, 20), rnd(-8, 12)), this.vA[k % 3], rnd(.04, .12), rnd(.5, 1.3), 1.5, 9); } }); // 沿街连环爆
      if (b > .05 && b < .7 && (u.gl = (u.gl || 0) - raw) < 0) { u.gl = .035; const z = C.z + b * VioletRain.V * .8, s = Math.random() < .5 ? -1 : 1; if (z < -2) this.fx.shards(V3(s * rnd(12, 14), rnd(3, 14), Math.min(z, -4)), ['#8f86b8', '#c9c0ea', '#565070'], 9, 9, false, 1.4); } // 冲击波经过，两边的玻璃一路碎过来
      if (at(T1 + .30)) { this.shake = 1.1; this.kf = Math.max(this.kf, 9); this.shock(V3(0, 3, -9), .13); } // 冲击波穿过镜头
      for (const f of u.foes) { if (f.dead || t < f.vt) continue; const c = f.center(), d = c.clone().sub(C).setY(0).normalize(); f.u.uVio.value = 1; f.fv = d.multiplyScalar(f.boss ? 9 : f.big ? 13 : rnd(24, 36)).add(V3(0, f.boss ? 6 : rnd(8, 15), 0)); f.fs = rnd(-7, 7) * (f.big ? .3 : 1); this.fx.ascend(c, f.r, f.big ? 90 : 34); f.wipe(c); } // 全部掀飞，在半空化成灰
      for (const o of [...this.shots]) if (t >= R.reach(o.m.position)) { this.fx.shards(o.m.position, ['#5d605c', '#4a4c49', '#33302c'], 14, 8, true); this.scene.remove(o.m); this.shots.splice(this.shots.indexOf(o), 1); }
    }
    if (t > T1 + 2.2) { G.uBlack.value = G.uViolet.value = G.uDrain.value = 0; if (!this.dom) G.uFreeze.value = 0; this.fu.uV.value = 0; G.uBore.value.w = 0; this.ult = null; R.stop(); }
  }
  /* 归墟：指尖凝出一滴墨 → 落地，黑暗荡开、城市沉进镜面 → 黑洞点亮，星图环一圈圈刻出来，银河倾泻 → 张口吞噬 → 坍缩成一点，全黑、无声 → 爆开 */
  stepDomain(raw) {
    const d = this.dom; if (!d) return; const old = d.t; d.t += raw; const t = d.t, E = 8.6, T0 = .85, TH = 1.35, TS = E - 1.75, TC = E - .36, A = this.abyss, U = A.U, C = this.city, F = this.fu, HC = C.hole, at = x => old < x && t >= x, W = this.dw || (this.dw = ['#ffffff', '#cfcfcf', '#8f8f8f'].map(c => new THREE.Color(c)));
    if (!A.on) A.start(); if (t < E) A.tick(t, raw, this.foes, { hole: TH, eat: TS, end: TC });
    if (t < T0) { // 指尖凝出一滴，落地
      const tip = this.hv[d.h].tip(), gd = V3(0, .05, -5.5); G.uFreeze.value = smooth(.05, .6, t); if (t < .5) for (let i = 0; i < 5; i++) { const a = V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(.14, .42)).add(tip); this.fx.spark(a, V3(), W[i % 2], rnd(.003, .006), .28, 0, 0, tip); } else { const k = (t - .5) / (T0 - .5), p = tip.clone().lerp(gd, k); p.y = lerp(tip.y, .05, k * k) + Math.sin(k * 3.14) * .5; this.fx.spark(p, V3(0, -3, -3), W[0], .06, .14, 0, 0); this.fx.spark(p, V3(rnd(-1, 1), rnd(0, 2), rnd(-1, 1)), W[1], .02, .3, 0, 3); } }
    if (at(T0)) { const p = V3(0, .06, -5.5); this.fx.ring(p, '#3a3a3a', 5, 1); this.shock(p, .13); this.shake = .85; this.kf = 10; this.sfx.drop(); for (let i = 0; i < 46; i++) { const a = rnd(6.283); this.fx.spark(p, V3(Math.cos(a) * rnd(1, 5), rnd(3, 9), Math.sin(a) * rnd(1, 5)), W[i % 3], rnd(.015, .05), rnd(.5, 1.1), .6, 9); } }
    if (t >= T0 && t < E) { const k = clamp((t - T0) / 1.5); G.uDomR.value = 215 * k * k * (1.7 - .7 * k) + .02; F.uD.value = clamp((t - T0) / .15); C.vA.value = clamp((t - TH) / 2); C.trainX = lerp(-90, 235, (t - T0) / (E - T0 - .8)); C.vE.value = smooth(TS, E - .4, t); $('dclock').style.setProperty('--k', 1 - t / E); }
    if (at(TH)) { this.sfx.hole(E - .36 - TH); this.shock(HC, .10); } for (let i = 0; i < 4; i++) if (at(TH + .42 + i * .30)) { this.sfx.dial(i); this.shake = Math.max(this.shake, .24); } if (at(TH + .62)) { this.sfx.ignite(); this.shake = Math.max(this.shake, .7); this.shock(HC, .09); }
    const ig = t - TH - .62, v = HC.clone().project(this.cam); F.uH.value.x = v.x * .5 + .5; F.uH.value.y = v.y * .5 + .5; const e = C.vE.value, c = smooth(TC, TC + .2, t); C.vC.value = t < E ? Math.pow(c, 1.6) : C.vC.value; F.uH.value.z = t < E ? (this.reduced ? .3 : 1) * (.30 * e + 1.6 * c) : 0; F.uIr.value = t < TC || t >= E ? 9 : 2.6 * Math.pow(1 - smooth(TC, E - .06, t), 2) + .012; F.uH.value.w = t < E ? (this.reduced ? 0 : 1) * (.55 * e * e + 1.8 * c) : 0;
    this.dp = .085 * smooth(T0 + .2, TH + 1, t) * (1 - smooth(E, E + .8, t)); this.dz = t < E ? -5 * smooth(T0, TH + .8, t) * (1 - smooth(TH + .8, TS, t)) + 11 * e * (this.reduced ? .3 : 1) : 6 * Math.exp(-(t - E) * 5); if (ig > 0 && t < TC) this.gr = .05 + .35 * Math.exp(-ig * 3) + .25 * e; else this.gr = 0;
    if (at(TS)) { this.sfx.devour(); this.shock(HC, .10); }
    if (t >= TS && t < TC) { this.shake = Math.max(this.shake, .20 + .22 * e); const L = this.foes.filter(f => !f.dead); L.forEach((f, i) => { const c = f.center(); for (let j = 0; j < 2; j++) this.fx.spark(c.clone().add(V3(rnd(-.7, .7) * f.r, rnd(-1, 1) * f.r, 0)), V3(rnd(-6, 6), rnd(2, 9), 0), W[j], rnd(.03, .09), .55, 0, 0, c.clone().lerp(HC, .35)); if (f.boss) return;
      const s0 = f.s0 || (f.s0 = f.g.position.clone()), t0 = TS + Math.min(.32, i * .055), k = clamp((t - t0) / .98), q = k * k * k, w = Math.sin(k * 3.14) * 8, l = smooth(0, .5, k); if (t0 > old && t0 <= t || i === 0 && old < t0) this.sfx.swallow(clamp(c.x / 9, -1, 1)); // 头朝黑洞，被拉成一条细丝
      f.g.position.lerpVectors(s0, HC, q); f.g.position.x += Math.cos(k * 7 + i) * w * l; f.g.position.y += Math.sin(k * 7 + i) * w * .4 * l + Math.sin(k * 3.14) * 2.2; f.g.rotation.x = -1.25 * l; f.g.rotation.z = Math.sin(i * 2.1) * l * .9 + q * 5; f.g.scale.set(1 - .72 * q, 1 + 2.1 * k * k * (1 - .4 * q), 1 - .72 * q).multiplyScalar(Math.max(.05, 1 - .4 * q)); }); for (const s of this.shots) s.m.position.lerp(HC, raw * 3); }
    if (at(TC)) this.sfx.collapse(); if (t >= TC && t < E) { G.uBlack.value = smooth(TC + .10, TC + .22, t); for (const f of this.foes) if (!f.boss) f.g.scale.setScalar(.001); }
    if (at(E)) { // 全黑一瞬之后，从一个点里炸开
      G.uBlack.value = 0; C.vA.value = C.vE.value = C.vC.value = 0; A.sg.instanceCount = A.tg.instanceCount = 0; this.sfx.undomain(); this.shake = 1.35; this.kf = 14; this.stop = .05; this.shock(HC, .17); this.fx.ring(HC, '#ffffff', 60); A.burst(); for (let i = 0; i < 260; i++) { const a = V3(rnd(-1, 1), rnd(-.55, 1), rnd(-.3, 1)).normalize(); this.fx.spark(HC.clone().multiplyScalar(.42).addScaledVector(a, 2), a.multiplyScalar(rnd(10, 46)), W[i % 3], rnd(.04, .15), rnd(.8, 2.4), 1.3, 5); }
      this.shots.forEach(s => this.scene.remove(s.m)); this.shots = []; for (const f of [...this.foes]) if (!f.dead) { const c = f.center(); if (f.boss) { for (let i = 0; i < 8; i++) this.fx.arc(c.clone().add(V3(rnd(-7, 7), rnd(3, 12), rnd(-5, 5))), c, i % 3 ? '#f4f4f4' : '#cfcfcf', .05, .03, 2.6); f.hurt(14, c); } else f.hurt(9999, c); } $('whiteout').animate([{ opacity: this.reduced ? .10 : .26, background: '#ffffff' }, { opacity: 0, background: '#ffffff' }], { duration: 380 });
    }
    if (t >= E) { const b = t - E, k = clamp(b / .95); A.uX.value = this.W / this.H; G.uDomR.value = 215 * Math.pow(1 - k, 2.2); G.uFreeze.value = 1 - k; F.uD.value = 1 - k; if (k >= 1) { G.uDomR.value = G.uFreeze.value = F.uD.value = this.dz = this.dp = 0; A.on = 0; this.dom = null; } }
  }
  /* ---- 瞄准：手指/鼠标 → 最近的目标（带吸附） ---- */
  pick(x, y, keep) {
    let best = null, bd = 1; const v = V3(), test = (p, r, o) => { v.copy(p).project(this.cam); if (v.z > 1 || p.z > -.5) return; const dx = (v.x * .5 + .5 - x) * this.W, dy = (.5 - v.y * .5 - y) * this.H, dist = p.distanceTo(this.cam.position), pr = r / dist / Math.tan(this.cam.fov * Math.PI / 360) * this.H * .5; const lim = pr * 1.05 + (this.input === 'cam' ? Math.max(64, this.H * .085) : 34), d = Math.hypot(dx, dy) / lim / (keep && o.foe === keep ? 1.3 : 1); if (d < bd) { bd = d; best = { ...o, p: p.clone(), sx: v.x * .5 + .5, sy: .5 - v.y * .5, pr }; } };
    for (const f of this.foes) if (!f.dead && f.born > .35 && f.los !== false) for (const h of f.hitPoints()) test(h.p, h.r, h); for (const s of this.shots) test(s.m.position, s.r, { shot: s }); return best;
  }
  far(x, y, L = 46) { return V3((x - .5) * 2, (.5 - y) * 2, .5).unproject(this.cam).sub(this.cam.position).normalize().multiplyScalar(L).add(this.cam.position); }
  /* 赤霓：指住怪物就开始聚红光，聚满放出贯穿整条街的巨炮；期间换手势、放大招都会立刻收住 */
  neon(s, c, A, raw, play, mute) {
    const h = this.hv[s], pan = (c.x - .5) * 1.4, tip = (A.tip || (A.tip = V3())).copy(h.tip()), RED = this.rc || (this.rc = new THREE.Color('#ff2408')); A.beam = A.beam || 0; A.ch = A.ch || 0;
    if (mute || this.mode === 'title' && !this.dm) { A.beam = 0; A.ch = 0; A.lk = 0; }
    if (this.mode === 'end' && A.beam > .2) A.beam = .2;
    const pt = A.show && c.fire, was = A.ch;
    if (A.beam > 0) {
      const age = BEAM - A.beam; A.beam = Math.max(0, A.beam - raw); if (c.on) { A.ox *= Math.exp(-raw * .9); A.oy *= Math.exp(-raw * .9); A.bx = c.x + A.ox; A.by = c.y + A.oy; } A.b.lerp(this.far(A.bx, A.by, 60), 1 - Math.exp(-raw * 34)); // 紧跟手指
      const e = smooth(0, .05, age + raw) * smooth(0, .28, A.beam), p = Math.exp(-age * 7); A.e = e; A.p = p; h.brace = 1; h.kick = Math.max(h.kick, .34 + .14 * Math.random()); this.shake = Math.max(this.shake, .40 * e);
      const d = A.b.clone().sub(tip).normalize(), n = raw * 190 * e; this.fx.light(tip.clone().addScaledVector(d, 9), .24 * e, .009 * e, .003 * e);
      for (let i = 0; i < n; i++) { const L = 1.5 + 40 * Math.random() * Math.random(), a = rnd(6.283), r = L * .085; this.fx.spark(tip.clone().addScaledVector(d, L).add(V3(Math.cos(a) * r, Math.sin(a) * r, 0)), d.clone().multiplyScalar(rnd(14, 46)).add(V3(Math.cos(a) * rnd(1, 7), Math.sin(a) * rnd(1, 6), 0)), RED, rnd(.012, .045), rnd(.2, .6), 1.4, 3); }
      if ((A.rg = (A.rg || 0) - raw) < 0) { A.rg = .075; const L = rnd(3, 26), q = tip.clone().addScaledVector(d, L); this.fx.arc(q.clone().add(V3(rnd(-1, 1), rnd(-1, 1), 0).multiplyScalar(L * .12)), q.clone().addScaledVector(d, L * .6).add(V3(rnd(-1, 1), rnd(-1, 1), 0).multiplyScalar(L * .3)), '#ff3018', .03, .16, 5); if (A.b.y < 4) this.fx.ring(V3(q.x, .06, q.z), '#c01804', 2.2, 1); }
      if ((A.cd -= raw) <= 0 && e > .25) { A.cd = TICK; this.scorch(s, pan); }
      this.sfx.beam(s, this.mode === 'pause' ? -1 : 1.5 * e, pan); this.sfx.gather(s, -1); if (A.beam <= 0) { A.ch = 0; A.lk = 0; this.sfx.fade(pan); }
    } else {
      A.e = A.p = 0; this.sfx.beam(s, -1);
      if (pt) {
        A.lk = A.t && A.t.foe ? .5 : Math.max(0, (A.lk || 0) - raw); A.gr = .35; if (A.lk > 0) A.ch = Math.min(1, A.ch + raw / CHARGE); // 手抖一下、目标闪开，都不会打断
        if (A.t && A.t.foe && A.t.foe.lurk) { if ((A.sc = (A.sc || 0) + raw) > .28) { A.sc = 0; this.repel(A.t.foe, tip, pan); } } else A.sc = 0;
        if (A.t && A.t.shot) { if ((A.sh = (A.sh || 0) + raw) > .16) { A.sh = 0; this.zap(A.t.shot, tip, pan); } } else A.sh = 0;
      } else { A.sh = 0; A.gr = (A.gr || 0) - raw; if (A.gr < 0) A.ch = Math.max(0, A.ch - raw / .7); }
      if (A.ch > 0 && play) {
        const k = A.ch, up = k > was; h.brace = Math.max(h.brace || 0, k); h.kick = Math.max(h.kick, k * k * .16 * Math.random()); this.shake = Math.max(this.shake, .26 * k * k); this.fx.light(tip, .05 + .16 * k * k, .006, .002); this.sfx.gather(s, up ? k : k * .5, pan);
        if (up) { // 整条街的红光往指尖吸
          A.em = (A.em || 0) + raw * (50 + 230 * k); for (; A.em > 1; A.em--) { const a = rnd(6.283), z = rnd(1.2, 3 + 17 * k), q = this.far(clamp(c.x + Math.cos(a) * rnd(.12, .7), -.1, 1.1), clamp(c.y + Math.sin(a) * rnd(.12, .7), -.1, 1.1), z); this.fx.spark(q, V3(rnd(-1, 1), rnd(-.6, 1), 0).multiplyScalar(z * .10), RED, rnd(.0025, .0055) * (1 + z * .25), rnd(.35, .75), 0, 0, A.tip); }
          if ((A.rg = (A.rg || 0) - raw) < 0 && k > .3) { A.rg = .16 - .1 * k; this.fx.arc(this.far(clamp(c.x + rnd(-.5, .5)), clamp(c.y + rnd(-.45, .25)), rnd(2, 9)), tip, '#ff2a12', .010 + .012 * k, .12, 5.5); }
        }
      } else this.sfx.gather(s, -1);
      if (A.ch >= 1 && pt) { // 放！
        const T = A.t; A.beam = BEAM; A.cd = 0; A.n = (A.n || 0) + 1; A.ox = T ? T.sx - c.x : 0; A.oy = T ? T.sy - c.y : 0; A.bx = c.x + A.ox; A.by = c.y + A.oy; A.b = this.far(A.bx, A.by, 60); const d = A.b.clone().sub(tip).normalize();
        this.sfx.mega(pan); this.sfx.gather(s, -1); h.kick = 1; this.shake = .8; this.stop = .05; this.kf = 9; this.shock(tip.clone().addScaledVector(d, 2), .045); for (let i = 0; i < 70; i++) { const a = rnd(6.283), q = tip.clone().addScaledVector(d, rnd(1.2, 9)); this.fx.spark(q, d.clone().multiplyScalar(rnd(6, 22)).add(V3(Math.cos(a) * rnd(4, 13), Math.sin(a) * rnd(3, 11), 0)), RED, rnd(.012, .04), rnd(.3, .8), 1.6, 4); } if (!this.reduced) $('whiteout').animate([{ opacity: .16, background: '#ff2a10' }, { opacity: 0, background: '#ff2a10' }], { duration: 260 });
      }
    }
    A.on = A.beam > 0;
  }
  // 镜头位置（含震动）定下来之后再画，光柱的根部才不会和手指错开
  neonDraw(raw) { for (const s of ['L', 'R']) { const A = this.aim[s], N = this.fx.neon[s]; if (!A.tip || !(A.e > 0 || A.ch > 0 || N.i > 0 || N.c > 0 || N.s > 0)) continue; A.tip.copy(this.hv[s].tip()); this.fx.mega(s, A.e || 0, A.p || 0, A.tip, A.b, raw); this.fx.gather(s, A.e > 0 ? 0 : A.ch || 0, A.tip, raw); } }
  /* 光柱里的全部怪物一起受伤：按画面上看到的宽度判定，看着碰到了就算打中 */
  scorch(s, pan) {
    const N = this.fx.neon[s], tf = Math.tan(this.cam.fov * Math.PI / 360), H = this.H, W = this.W, S = [], v = V3(), px = p => { v.copy(p).project(this.cam); return [(v.x * .5 + .5) * W, (.5 - v.y * .5) * H]; }; let hits = 0;
    for (let j = 4; j < N.n; j += 2) { const [x, y] = px(N.Q[j]); S.push([x, y, N.W[j] * .68 / N.Q[j].distanceTo(this.cam.position) / tf * H * .5]); }
    const inside = (p, r) => { if (p.z > -.5) return false; const pr = r / p.distanceTo(this.cam.position) / tf * H * .5, [x, y] = px(p); return S.some(q => Math.hypot(q[0] - x, q[1] - y) < q[2] + pr * .8); };
    for (const f of [...this.foes]) { if (f.dead || f.gone || f.born < .35 || f.los === false) continue; let b = null; for (const h of f.hitPoints()) if (inside(h.p, h.r) && (!b || h.k > b.k)) b = h; if (!b) continue; const p = b.p.clone(); if (++hits < 7) { this.fx.burst(p, '#ff2a0c', 6, 11); if (Math.random() < .4) this.fx.puff(p, '#5c0c04', 1.6, 2); } f.hurt(BURN * (b.k || 1), p); this.gain(1, 1); }
    for (const o of [...this.shots]) if (inside(o.m.position, o.r)) this.crush(o); if (hits) this.sfx.hit(pan); return hits;
  }
  crush(o) { const i = this.shots.indexOf(o), p = o.m.position.clone(); if (i < 0) return; this.shots.splice(i, 1); this.scene.remove(o.m); this.fx.shards(p, ['#5d605c', '#4a4c49', '#33302c'], 22, 6); this.fx.puff(p, '#4a4a46', 1.6, 1.6); this.score += 50; this.gain(3, 3); }
  zap(o, tip, pan) { const p = o.m.position.clone(); for (let i = 0; i < 3; i++) this.fx.arc(tip, p, '#ff2a14', .016, .05, 5); this.fx.burst(p, '#ff2a0c', 14, 8); this.fx.light(p, .5, .03, .01); this.sfx.zap(pan); this.crush(o); } // 飞来的水泥块：指一下就烧碎，不用等蓄满
  controls(raw) {
    const M = this.mouse, K = this.dm ? {} : this.keys, S = self.Gesture.slots, play = this.mode === 'play' || !!this.dm;
    for (const s of ['L', 'R']) {
      let c; if (this.input === 'cam' && Gesture.live && !this.dm) { const q = S[s], f = q.now(); c = { on: q.seen, g: q.g, x: f.x, y: f.y, w: q.seen ? q.w : null, fire: q.g === 'point', px: q.seen && q.info && q.info.p ? Math.max(q.info.p[2], q.info.f > .35 ? q.info.f : 0) : 0 }; }
      else { const g = K.KeyR && s === 'R' || this.tem && this.tem.h === s && this.tem.t < 1.7 ? 'fist' : K.KeyE && s === 'R' || this.ult && this.ult.h === s && this.ult.t < 1.9 ? 'cross' : K.KeyQ && s === 'L' || this.dom && this.dom.h === s && this.dom.t < 1.3 ? 'cross' : s === 'R' && (!this.dm || this.dm.k === 'neon') ? 'point' : 'none', D = this.dm; c = { on: D ? g !== 'none' : s === 'R' ? this.mode !== 'title' : g !== 'none', g, x: D && D.x || M.x, y: D && D.y || M.y, fire: s === 'R' && g === 'point' && (D ? D.t > .45 : !!M.fire) }; }
      if (!play) c.fire = false; const A = this.aim[s]; A.t = null; A.x = c.x; A.y = c.y; // 放大招时赤霓不触发：紫曜、归墟、无灯寺进行中两只手都不聚光、不出激光；刚松开交叉的那只手也缓一下
      A.hush = c.g === 'cross' && c.on ? .35 : Math.max(0, (A.hush || 0) - raw); const mute = !!(this.ult || this.dom || this.tem) || A.hush > 0; A.show = play && c.on && c.g === 'point' && !mute;
      if (A.show) { A.t = this.pick(c.x, c.y, A.foe); A.foe = A.t && A.t.foe; if (A.foe) A.foe.fear = .3; }
      // 能量没满时保持交叉手势，一满就放
      if (play && c.g === 'cross' && c.on) { A.cr = (A.cr || 0) + raw; if (A.cr > (this.input === 'cam' ? .03 : .01) && !A.did) { s === 'R' ? this.castViolet('R') : this.castDomain('L'); if (s === 'R' ? this.ult : this.dom) A.did = 1; } } else { A.cr = 0; A.did = 0; }
      // 握拳：每次攥紧只放一次；没松开过就不会重复触发
      if (play && c.g === 'fist' && c.on) { A.fi = (A.fi || 0) + raw; if (A.fi > (this.input === 'cam' ? .14 : .01) && !A.fd) { A.fd = 1; this.castTemple(s); } } else { A.fi = 0; if (c.on) A.fd = 0; }
      let col = c.g === 'fist' ? [.30, .37, .39] : A.beam > 0 && !mute ? [4.2, .5, .2] : c.g === 'point' && c.on ? (mute ? [0, 0, 0] : [.5 + 2.6 * (A.ch || 0), .07 + .30 * (A.ch || 0), .03 + .12 * (A.ch || 0)]) : c.g === 'cross' ? (s === 'R' ? [.42, .10, 1.05] : [.50, .50, .54]) : [0, 0, 0]; if (this.mode === 'title' && !this.dm) col = [0, 0, 0];
      this.hv[s].update(raw, { ...c, target: A.t && A.t.p, pose: this.tem && this.tem.h === s ? 'fist' : 'cross' }, this.cam, col, this.castK(s));
this.neon(s, c, A, raw, play, mute);
    }
    { const a = this.aim, k = Math.max(a.L.beam > 0 ? 1 : smooth(.15, 1, a.L.ch || 0), a.R.beam > 0 ? 1 : smooth(.15, 1, a.R.ch || 0)); if (!this.ult && !this.dom && !this.tem) G.uDrain.value = lerp(G.uDrain.value, .5 * k, 1 - Math.exp(-raw * 8)); this.zoom = lerp(this.zoom || 0, k * (a.L.beam > 0 || a.R.beam > 0 ? 0 : 5), 1 - Math.exp(-raw * 9)); } // 聚能时吸走街上的灯光，镜头微微推近
    { // 走路和转身：剪刀手 / 键盘和鼠标靠边 / 摇杆
      const V = this.mv; V.f = V.s = V.t = 0; const hot = Math.max(this.aim.L.ch || 0, this.aim.R.ch || 0) > 0 && (this.aim.L.foe || this.aim.R.foe) || this.aim.L.beam > 0 || this.aim.R.beam > 0, edge = (x, a, b) => Math.sign(x - .5) * smooth(a, b, Math.abs(x - .5)); if (this.mode === 'play' && !this.dm) {
        if (this.input === 'cam') { for (const s of ['L', 'R']) { const q = S[s], A = this.aim[s]; if (q.seen && q.g === 'walk' && q.l0) { const x = 1 - q.l0[9].x, y = q.l0[9].y; if (!A.wk) { A.wk = { x, y }; } const W = A.wk, dx = x - W.x, dy = y - W.y; if (Math.abs(dx) > .20) W.x = x - Math.sign(dx) * .20; if (dy < 0) W.y = y; V.f = dy > .13 ? -1 : 1; V.t += Math.sign(dx) * smooth(.025, .15, Math.abs(dx)); } else A.wk = null; if (A.show && !A.foe && !(A.beam > 0)) V.t += edge(A.x, .36, .48) * .8; } }
        else { V.f = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0); V.s = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0); V.t = (K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0); if (this.joy) { const j = this.joy; V.f = Math.abs(j.y) > .16 ? -j.y : 0; V.t += Math.sign(j.x) * smooth(.14, .95, Math.abs(j.x)); } if (!M.out && (!M.tp || M.fire)) V.t += edge(M.x, M.tp ? .34 : .26, .49) * (hot ? .22 : 1); }
        V.f = clamp(V.f, -1, 1); V.t = clamp(V.t, -1, 1); } }
    if (this.touch && play) { this.touch === 'violet' ? this.castViolet('R') : this.touch === 'temple' ? this.castTemple('R') : this.castDomain('L'); } this.touch = null;
  }
  loop(now) {
    requestAnimationFrame(this.loop); if (this.manual || !this.warmed) return;
    // 显卡还压着两帧没画完就先不送新的：排队的画面都是“过去的手指”
    const gl = this.gl, q = this.fq; while (q.length && (now - q[0].t > 250 || gl.getSyncParameter(q[0].f, gl.SYNC_STATUS) === gl.SIGNALED)) gl.deleteSync(q.shift().f); if (q.length > 1) return;
    const d = Math.max(0, (now - this.last) / 1000), raw = Math.min(.05, d); this.last = now; this.perf(d); this.step(raw); this.cp.render(raw);
    const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (f) { q.push({ f, t: now }); gl.flush(); }
  }
  /* 自动调画质：盯着每半秒的中位帧间隔，低于约 54 帧就按比例降分辨率；降了没用（比如系统限帧）就退回去 */
  perf(d) {
    const F = this.ft; if (d > .3 || this.mode === 'pause' || this.locked || document.body.dataset.ui === 'loading') { F.length = 0; return; } F.push(d); let n = 0; for (const x of F) n += x; if (F.length < 18 || n < .5) return;
    const m = [...F].sort((a, b) => a - b)[F.length >> 1]; F.length = 0; if (this.tried) { const t = this.tried; this.tried = null; if (m > t.m * .93) { if (++this.nogain >= 2) { this.k = Math.min(1, t.k0); this.locked = 1; this.size(); return; } } else this.nogain = 0; }
    if (m < .0188) return; const k0 = this.k; if (this.k > .56) { this.tried = { m, k0: this.nogain ? this.k0 : k0 }; this.k0 = this.tried.k0; this.k = Math.max(.55, this.k * clamp(Math.sqrt(.0158 / m), .72, .93)); }
    else if (this.q < 3) { this.q++; if (this.q === 1) this.city.skip = 2; if (this.q === 2) { this.city.skip = 3; this.city.rainMesh.geometry.instanceCount = 900; this.city.splash.instanceCount = 300; } if (this.q === 3) this.city.skip = 4; } else return; this.nogain = this.nogain || 0; this.size();
  }
  /* 开场前把所有怪物和特效先画一遍：显卡要在第一次用到某种材质时现场编译，放到战斗里就是一次卡顿 */
  async warm() {
    try { await Promise.race([Promise.all([Corpses.load(), Street.load()]), new Promise((_, no) => setTimeout(() => no(new Error('tex timeout')), 20000))]); } catch (e) { console.warn('textures:', e); }
    this.abyss.bake(this.R); this.watch = new Watcher(this); this.fu.tBl.value = this.gore(); const sc = this.scene, seen = [], tmp = []; const show = o => o.traverse(c => { seen.push([c, c.visible]); c.visible = true; }); const fc = []; this.city.root.traverse(o => { if (o.isMesh && o.frustumCulled) { fc.push(o); o.frustumCulled = false; } const t = o.material && o.material.uniforms && o.material.uniforms.uMap; if (t && t.value) this.R.initTexture(t.value); }); // 走到哪里都不现场上传，免得卡一下
    { const f = new Lurker(this, 1); tmp.push(f); } for (const t in FOES) { const f = new FOES[t](this, t, 0, -12, 1); f.born = 9; tmp.push(f); if (t !== 'train') this.shrine.cleave(f, .4, this.cam); } const m1 = new THREE.Mesh(box(.1, .1, .1), solid(.95)); sc.add(m1); show(sc);
    try { const lay = this.cam.layers.mask; this.cam.layers.enableAll(); if (this.R.compileAsync) await Promise.race([this.R.compileAsync(sc, this.cam), new Promise(r => setTimeout(r, 9000))]); this.cam.layers.mask = lay; this.city.update(0); this.cp.render(.016); this.cp.render(.016); } catch (e) { console.warn('warm:', e); }
    fc.forEach(o => { o.frustumCulled = true; });
    for (const [c, v] of seen) c.visible = v; sc.remove(m1); tmp.forEach(f => f.remove()); this.warmKeep = this.shrine.pieces; this.shrine.stop(); this.last = performance.now(); this.warmed = 1; $('stage').classList.add('ready'); if (this.mode === 'title') this.crowd();
  }
  /* 镜头上的血：左半张是溅射，右半张是带拖痕的手印 */
  gore() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 512); x.fillStyle = x.strokeStyle = '#fff'; x.lineCap = 'round'; const dot = (X, Y, r, e = 1, a = 0) => { x.beginPath(); x.ellipse(X, Y, r * e, r, a, 0, 7); x.fill(); };
    for (let i = 0; i < 150; i++) { const a = rnd(6.283), d = 150 + Math.pow(Math.random(), .7) * 230, X = 256 + Math.cos(a) * d * .9, Y = 256 + Math.sin(a) * d * .85, r = Math.pow(Math.random(), 5) * 26 + 1.2; if (X < 2 || X > 510) continue; x.globalAlpha = rnd(.55, 1); dot(X, Y, r, 1 + Math.random() * 1.2, a); if (r > 7) { for (let k = 0; k < 6; k++) dot(X + rnd(-r, r), Y + rnd(-r, r), r * rnd(.3, .7)); x.lineWidth = r * rnd(.25, .5); x.beginPath(); x.moveTo(X, Y); const L = rnd(30, 170); x.quadraticCurveTo(X + rnd(-4, 4), Y + L * .5, X + rnd(-6, 6), Y + L); x.stroke(); dot(X + rnd(-3, 3), Y + L, x.lineWidth * .7); } }
    x.save(); x.translate(768, 250); x.rotate(.12); const P = [[-78, -40, -118, -92, 24], [-42, -76, -58, -178, 25], [-4, -84, -4, -200, 26], [34, -76, 50, -178, 25], [70, -30, 128, -86, 24]]; x.globalAlpha = .92; dot(-4, 8, 74, 1.05); dot(-30, 44, 42); dot(28, 44, 42); for (const [a, b, d, e, w] of P) { x.lineWidth = w; x.beginPath(); x.moveTo(a * .8, b * .6); x.lineTo(a, b); x.stroke(); x.lineWidth = w + 7; for (let k = 0; k < 3; k++) { const u0 = .12 + k * .33, u1 = u0 + .20; x.beginPath(); x.moveTo(lerp(a, d, u0), lerp(b, e, u0)); x.lineTo(lerp(a, d, u1), lerp(b, e, u1)); x.stroke(); } } x.globalAlpha = .5; for (let k = 0; k < 9; k++) { x.lineWidth = rnd(4, 15); const X = rnd(-84, 78); x.beginPath(); x.moveTo(X, rnd(10, 60)); x.lineTo(X + rnd(-8, 8), rnd(110, 235)); x.stroke(); } x.globalCompositeOperation = 'destination-out'; x.globalAlpha = .35; for (let k = 0; k < 420; k++) dot(rnd(-140, 140), rnd(-220, 230), rnd(1, 5), rnd(1, 3), rnd(3)); x.restore();
    const o = document.createElement('canvas'); o.width = 1024; o.height = 512; const y = o.getContext('2d'); y.fillStyle = '#000'; y.fillRect(0, 0, 1024, 512); y.filter = 'blur(1.2px)'; y.drawImage(c, 0, 0); const t = new THREE.CanvasTexture(o); t.colorSpace = THREE.NoColorSpace; return t;
  }
  step(raw) {
    if (this.mode === 'pause') raw = 0; if (this.stop > 0) { this.stop -= raw; this.ts = .12; } this.t = (this.t || 0) + raw; const frozen = !!this.dom && this.dom.t < 8.6 || !!this.tem && this.tem.t < Temple.TG + .5; const slow = this.ult && this.ult.t < 1.5 ? .22 : 1; this.ts += (slow - this.ts) * Math.min(1, raw * 14); const dt = raw * this.ts;
    { const d = this.dom; G.uMono.value = d ? smooth(.8, 1.15, d.t) * (1 - smooth(8.9, 9.5, d.t)) : 0; }
    G.uTime.value += raw; G.uRainT.value += dt * (1 - G.uFreeze.value); this.move(raw); if (!this.ult && !this.dom && !this.tem) G.uIn.value = lerp(G.uIn.value, this.mode === 'title' ? 0 : this.world.covered(this.world.P.x, this.world.P.z) || this.world.P.z > 93 ? 1 : 1 - smooth(17, 27, this.world.ahead(28)), 1 - Math.exp(-raw * 5)); if (this.gt !== null && this.gt !== undefined) { const o = this.gt; this.gt = Math.min(1.2, this.gt + raw); this.city.south.gates.forEach(q => { q.position.y = q.userData.h * (1 - Math.min(1, Math.pow(this.gt / .55, 2))); }); if (o < .55 && this.gt >= .55) { this.sfx.slam(); this.shake = Math.max(this.shake, .7); } } this.controls(raw); this.stepUlt(raw); this.stepDomain(raw); this.abyss.after(raw); this.stepTemple(raw);
    if (this.mode === 'play' || this.mode === 'end') {
      if (this.mode === 'play' && !frozen) { if (!(this.ult && this.ult.t < 2.6) && !this.bo) this.nt += dt; while (this.q0.length && this.q0[0][1] < this.nt && this.foes.length < (this.phone ? 12 : 18)) { const q = this.q0.shift(); this.spawn(q[0], q[2]); } if (this.nt > this.hd) { this.hd = 1e9; this.sfx.horde(); this.say('它们成群来了'); this.shake = Math.max(this.shake, .3); } if (this.mode === 'play' && !this.ult) { this.dark = this.stepBlack(raw); if (!this.dark) this.stepScare(raw); } if (this.mode === 'play') this.eerie(raw); if (this.go) this.stepGo(dt); else if (!this.q0.length && !this.foes.length && this.nt > 0) { this.clear = (this.clear || 0) + dt; if (this.clear > 1.4) { this.clear = 0; this.depart(); } } else this.clear = 0; this.gain(raw * REGEN, raw * REGEN); }
      if (!frozen) { for (const f of [...this.foes]) { if (!f.gone && !f.held) { if (this.bo && this.bo.t > .95) { if (f.lie === undefined && f.type === 'jelly' && this.bo.t > 2.1) f.z.stare(raw, this.t + f.seed, f.tl || 1); continue; } f.tick(this.lurk && f !== this.lurk ? dt * .3 : dt); } } } else for (const f of this.foes) { f.u.uHit.value = Math.max(0, f.u.uHit.value - raw * 5); f.t += raw * .5; f.look(raw, 1); } this.foes = this.foes.filter(f => !f.gone);
      if (!frozen) for (const s of [...this.shots]) { s.v.y += s.g * dt; s.m.position.addScaledVector(s.v, dt); s.m.rotation.x += dt * 9; s.m.rotation.z += dt * 5; if (Math.random() < .5) this.fx.spark(s.m.position, V3(0, .3, 0), this.oc || (this.oc = new THREE.Color('#ff8a3a')), .06, .3, 1, 0); s.a += dt; const q = s.m.position; if (FAR(q) < 1.05 && q.y < 3) { this.struck(1, q); this.scene.remove(s.m); this.shots.splice(this.shots.indexOf(s), 1); } else if (q.y < .1 || s.a > 7) { this.fx.shards(q, ['#5d605c', '#4a4c49', '#33302c'], 14, 5); this.fx.puff(q, '#4a4a46', 1.4, 1.6); this.sfx.stomp && this.sfx.stomp(PAN(q), .6); this.scene.remove(s.m); this.shots.splice(this.shots.indexOf(s), 1); } }
      this.inv = Math.max(0, this.inv - dt); if (this.comboT > 0 && !frozen) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
    }
    else if (this.mode === 'title') { if (this.dm) this.stepDemo(raw); for (const f of this.foes) if (!f.gone && !f.held && !f.dead) frozen ? f.look(raw, 1) : f.idle(dt); this.foes = this.foes.filter(f => !f.gone); }
    if (this.bo && (this.ult || this.dom || this.tem)) this.lights();
    if (this.bodies.length) this.bodies = this.bodies.filter(f => !f.ash(raw));
    this.torch(raw);
    if (this.won && this.mode === 'end') G.uDawn.value = Math.min(1, G.uDawn.value + raw * .3);
    this.fx.tick(dt, frozen, raw); this.fx.shadows(this.foes); this.city.update(this.t); { const k = 1 - .88 * (this.dim || 0) * (this.reduced ? .5 : 1), F = G.uLf.value; F.multiplyScalar(k); this.world.lights(raw); { const P = this.world.P; this.sfx.roof = lerp(this.sfx.roof || 0, this.world.covered(P.x, P.z) ? (P.z > 93 && P.z < 119 ? 1 : .55) : 0, 1 - Math.exp(-raw * 4)); } this.sfx.dim = this.pre > 0 || this.bo ? 1 : 0; { const b = this.fu.uBl.value; b.x = Math.max(0, b.x - raw * .17); b.y = Math.max(0, b.y - raw * .20); } this.fl = Math.max(0, (this.fl || 0) - raw * .9); } this.sfx.heat = this.night / 4; this.sfx.scene = this.mode === 'title' ? 'title' : this.mode === 'pause' ? 'pause' : this.mode === 'end' ? (this.won ? 'win' : 'lose') : this.bo ? 'dark' : this.bossF && !this.bossF.dead ? 'boss' : this.go ? 'go' : 'fight'; this.sfx.tick(this.mode === 'play', frozen, raw);
    this.hurtK = Math.max(0, (this.hurtK || 0) - raw * 1.5); this.fu.uHurt.value = this.hurtK; this.fu.uLow.value = this.mode === 'play' && this.hp === 1 ? 1 : 0; if (this.fu.uLow.value && this.t - (this.hbT || 0) > .95) { this.hbT = this.t; this.sfx.heart(); } this.fu.uT.value = this.t; this.shake = Math.max(0, this.shake - raw * 1.3); const s = this.reduced ? 0 : this.shake * this.shake * .4, a = this.t, lx = this.input === 'cam' ? 0 : (this.mouse.x - .5); { const b = this.bob / .78 * Math.PI, k = (this.reduced ? .3 : 1) * (this.pace || 0); this.cam.position.set(rnd(-s, s) + Math.sin(b) * .022 * k, 1.85 + Math.sin(a * 1.3) * .012 - Math.abs(Math.sin(b)) * .050 * k + rnd(-s, s), 0); } this.px = lerp(this.px === undefined ? -.075 : this.px, this.mode === 'title' && !this.dm ? -.075 : .055, this.mode === 'title' ? 1 - Math.exp(-raw * 5) : 1); this.cam.rotation.set(this.px + (this.dp || 0) - (this.input === 'cam' ? 0 : (this.mouse.y - .5) * .05), this.mode === 'title' && !this.dm ? .05 + Math.sin(a * .13) * .05 : -lx * .09, rnd(-s, s) * .1); if (this.fl > 0) { const q = this.fl * this.fl, s = this.sd || 1; this.cam.rotation.y -= s * .10 * q; this.cam.rotation.z += s * .055 * q * Math.cos((1 - this.fl) * 9); } this.cam.updateMatrixWorld(true);
    this.stepLens(raw); this.neonDraw(raw); this.compass(raw);
    { const a = this.aim, k = Math.max(a.L.e || 0, a.R.e || 0, .6 * smooth(.2, 1, Math.max(a.L.ch || 0, a.R.ch || 0))); this.bloom.strength = lerp(lerp(.36, .26, this.fu.uD.value) - this.fu.uV.value * .27 - (this.tem && this.tem.t > 2 ? .24 : 0), .038, k); } this.hud();
  }
  /* 手电跟着手指（或鼠标）转，慢半拍；电池快没电了，偶尔会闪 */
  torch(raw) {
    const A = this.aim.R.show ? this.aim.R : this.aim.L.show ? this.aim.L : null, x = A ? A.x : this.input === 'cam' ? .5 : this.mouse.x, y = A ? A.y : this.input === 'cam' ? .5 : this.mouse.y, d = this.far(lerp(.5, x, .8), lerp(.52, y, .7)).sub(this.cam.position).normalize(); if (this.lurk && this.lurk.HT) { d.copy(this.lurk.HT).sub(V3(.34, -.30, .25).add(this.cam.position)).normalize(); this.torD.lerp(d, 1 - Math.exp(-raw * 26)).normalize(); } else this.torD.lerp(d, 1 - Math.exp(-raw * 9)).normalize(); G.uTorD.value.copy(this.torD); G.uTorP.value.copy(this.cam.position).add(V3(.34, -.30, .25));
    this.tf = Math.max(0, (this.tf || 0) - raw); if (Math.random() < raw * .09) this.tf = rnd(.12, .5); const f = this.bo ? (this.bo.t < .95 ? (Math.sin(this.bo.t * 80) > 0 ? .7 : .05) : Math.sin(this.bo.t * 7) > .93 ? .30 : 0) : this.pre > .02 ? (this.pre > .85 && Math.sin(this.pre * 95) > 0 ? .8 : .03) : this.lurk ? .42 : this.tf > 0 && Math.sin(this.tf * 90) > -.1 ? .18 : 1; G.uTor.value = lerp(G.uTor.value, f * (1 - .80 * G.uGloom.value) * (1 - .85 * this.fu.uD.value) * (1 - .55 * this.fu.uV.value) * (1 - G.uDawn.value), Math.min(1, raw * 40));
  }
  shock(p, s) { const v = p.clone().project(this.cam); if (v.z > 1) return; const a = this.fu.uS.value, i = this.shi = ((this.shi || 0) + 1) % 4; a[i].set(v.x * .5 + .5, v.y * .5 + .5, .01, s); a[i].s0 = s; }
  stepLens(raw) { for (const a of this.fu.uS.value) if (a.w > 0) { a.z += raw * 1.25; a.w = a.s0 * Math.max(0, 1 - a.z / .85); } const g = this.fu.uG.value, u = this.ult, nb = this.aim.R.beam > 0 ? this.aim.R : this.aim.L.beam > 0 ? this.aim.L : null; if (nb && !this.q) { const v = nb.tip.clone().lerp(nb.b, .06).project(this.cam); g.set(v.x * .5 + .5, v.y * .5 + .5, .3 * (nb.p || 0)); } else if (u && u.t < 2.4) { const v = this.rainV.C.clone().project(this.cam), b = u.t - VioletRain.T1; g.set(v.x * .5 + .5, v.y * .5 + .5, b < 0 ? .10 * smooth(.3, 1.4, u.t) : .85 * Math.exp(-b * 4)); } else if (this.dom && this.gr > 0) g.set(this.fu.uH.value.x, this.fu.uH.value.y, this.gr); else g.z = Math.max(0, g.z - raw * 3); const c = Math.max(this.castK('L'), this.castK('R')), f = (this.W / this.H < .8 ? 78 : 62) - c * 9 + (this.dz || 0) + (this.kf = Math.max(0, (this.kf || 0) - raw * 20)); if (Math.abs(f - this.cam.fov) > .01) { this.cam.fov = f; this.cam.updateProjectionMatrix(); } }
  /* ---- 界面 ---- */
  compass(raw) { const W = this.world, e = $('way'), G1 = this.go; e.classList.toggle('on', !!G1 && this.mode === 'play'); if (G1) { const Z = W8.zones[G1.i], v = W.route(Z.x, Z.z, this.wv || (this.wv = V3())), a = Math.atan2(v.x, -v.z); let A = this.wa === undefined ? a : this.wa; A += TURN(a - A) * (1 - Math.exp(-raw * 12)); this.wa = A; e.firstElementChild.style.transform = `rotate(${A.toFixed(3)}rad)`; const s = Z.n + '　' + Math.max(1, Math.round(W.gap(Z) - Z.r)) + ' 米'; if (e._t !== s) e.lastElementChild.textContent = e._t = s; }
    const B = [0, 0]; if (this.mode === 'play' && !this.dom && !this.tem) for (const f of this.foes) { if (f.dead || f.lurk || f.nap || LIE(f) || f.born < .8) continue; const p = f.g.position, d = FAR(p); if (d > 13 || p.z < 0 && Math.abs(p.x) < -p.z * this.cam.aspect * .62) continue; const i = p.x > 0 ? 1 : 0; B[i] = Math.max(B[i], smooth(13, 4.5, d) * (f.st === 'wind' || f.mode === 'charge' ? 1.4 : .9)); } for (const i of [0, 1]) { this.dir2[i] = Math.max(B[i], this.dir2[i] - raw * 2.2); const k = Math.min(1, this.dir2[i]), q = $(i ? 'dR' : 'dL'); if (Math.abs((q._k || 0) - k) > .02) { q._k = k; q.style.opacity = k.toFixed(2); } } }
  title(a, b, c) { const e = $('skill'); e.className = c; $('banner').classList.remove('go'); $('sk1').textContent = a; $('sk2').textContent = b; void e.offsetWidth; e.classList.add('go'); }
  banner(a, b, c) { $('bn2').textContent = b; $('bn3').textContent = c; const e = $('banner'); e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); }
  say(s) { const e = $('say'); e.textContent = s; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); }
  pop(p, s) { const v = p.clone().project(this.cam); if (v.z > 1) return; const e = document.createElement('i'); e.textContent = s; e.style.left = clamp(v.x * 50 + 50, 4, 96) + '%'; e.style.top = clamp(50 - v.y * 50, 6, 90) + '%'; $('pops').append(e); setTimeout(() => e.remove(), 900); }
  hud(force) {
    const set = (id, k, v) => { const e = $(id); if (e['_' + k] !== v || force) { e['_' + k] = v; k === 'text' ? e.textContent = v : e.style.setProperty(k, v); } };
    set('score', 'text', this.score.toLocaleString('en-US')); set('clock', 'text', NIGHTS[Math.max(0, Math.min(4, this.night))].t); set('combo', 'text', this.combo > 1 ? this.combo + ' 连击' : ''); if (this._hp !== this.hp || force) { this._hp = this.hp;[...$('hp').children].forEach((e, i) => e.classList.toggle('lost', i >= this.hp)); $('hp').setAttribute('aria-label', '剩余体力 ' + Math.max(0, this.hp)); }
    set('bE', '--k', (this.violet / 100).toFixed(3)); set('bQ', '--k', (this.still / 100).toFixed(3)); set('bF', '--k', (this.lamp / 100).toFixed(3)); $('bF').classList.toggle('full', this.lamp >= 100); $('bE').classList.toggle('full', this.violet >= 100); $('bQ').classList.toggle('full', this.still >= 100); $('dclock').classList.toggle('show', !!this.dom && this.dom.t < 8.6);
    const b = this.bossF; $('boss').classList.toggle('show', !!b && !b.dead && this.mode === 'play'); if (b) set('boss', '--k', clamp(b.hp / b.max).toFixed(3));
    for (const s of ['L', 'R']) { const A = this.aim[s], e = $('aim' + s); e.classList.toggle('show', !!A.show && !A.on); if (!A.show || A.on) continue; e.style.setProperty('--k', (A.ch || 0).toFixed(3)); const T = A.t, x = (T ? T.sx : A.x) * this.W, y = (T ? T.sy : A.y) * this.H, z = T ? clamp(T.pr * 1.5, 30, 130) : 22; const lk = this.input === 'cam' ? 1 : .5; A.vx = A.vx === undefined ? x : lerp(A.vx, x, lk); A.vy = A.vy === undefined ? y : lerp(A.vy, y, lk); e.style.setProperty('--dx', A.x * this.W - A.vx + 'px'); e.style.setProperty('--dy', A.y * this.H - A.vy + 'px'); A.vz = lerp(A.vz || 22, z, .3); e.style.transform = `translate(${A.vx}px,${A.vy}px)`; e.style.setProperty('--z', A.vz * 2 + 'px'); e.classList.toggle('lock', !!T); }
  }
}
