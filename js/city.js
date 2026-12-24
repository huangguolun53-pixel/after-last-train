/* 雨夜的涩谷十字路口：建筑、招牌、大屏、湿地面、雨。店名与招牌全部虚构 */
class City {
  constructor(scene, q) {
    this.scene = scene; this.signs = [];
    this.sky(); this.voidSky(); this.buildings(); this.neon(); this.street(); this.air(); this.ground(q); this.rain(q);
  }
  sky() {
    const m = mat({
      side: THREE.BackSide, depthWrite: false,
      vertexShader: `varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
      fragmentShader: `varying vec3 vD;void main(){vec3 d=normalize(vD);vec3 c=haze(d);
        float cl=fbm(d.xz/(abs(d.y)+.16)*1.3+uRainT*.02);c*=.72+.75*cl;
        c+=vec3(.05,.012,.008)*smoothstep(.55,.9,cl)*exp(-d.y*3.);
        float k=uDomR>.01?smoothstep(20.,75.,uDomR):0.;float ed=fbm(d.xz*3.+d.y*4.)*.5;k=smoothstep(ed,ed+.45,smoothstep(8.,95.,uDomR)*1.5-d.y*.3);vec3 cs=cosmos(d);c=mix(c,cs,k)+vec3(.8)*k*(1.-k)*.7;
        gl_FragColor=vec4(c,1.);}`
    });
    const s = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), m); s.frustumCulled = false; s.renderOrder = -10; this.scene.add(s);
  }
  /* 归墟的天空：失物星座、流动的雨河、一列划过的末班车 */
  voidSky() {
    this.vA = { value: 0 }; const R = 150, on = (az, el) => V3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).multiplyScalar(R);
    const fig = { // 失物的轮廓，单位坐标
      umbrella: [[-1, 0, -.86, .5], [-.86, .5, -.45, .9], [-.45, .9, 0, 1.03], [0, 1.03, .45, .9], [.45, .9, .86, .5], [.86, .5, 1, 0], [-1, 0, -.5, .16], [-.5, .16, 0, 0], [0, 0, .5, .16], [.5, .16, 1, 0], [0, 1.03, -.5, .16], [0, 1.03, .5, .16], [0, 1.03, 0, -.95], [0, -.95, .13, -1.15], [.13, -1.15, .32, -1.1], [.32, -1.1, .36, -.9]],
      key: [[-.9, 0, -.7, .34], [-.7, .34, -.35, .34], [-.35, .34, -.15, 0], [-.15, 0, -.35, -.34], [-.35, -.34, -.7, -.34], [-.7, -.34, -.9, 0], [-.15, 0, .95, 0], [.95, 0, .95, -.3], [.62, 0, .62, -.36], [.34, 0, .34, -.24]],
      shoe: [[-1, .55, -.9, -.3], [-.9, -.3, .95, -.3], [.95, -.3, .8, .06], [.8, .06, .25, .2], [.25, .2, -.2, .62], [-.2, .62, -1, .55], [.25, .2, .02, -.02], [-.02, .42, -.24, .2], [-1, .55, -.6, .1]],
      glass: [[-1, .2, -.72, .42], [-.72, .42, -.3, .35], [-.3, .35, -.16, .02], [-.16, .02, -.4, -.3], [-.4, -.3, -.8, -.26], [-.8, -.26, -1, .2], [-.16, .02, .16, .02], [1, .2, .72, .42], [.72, .42, .3, .35], [.3, .35, .16, .02], [.16, .02, .4, -.3], [.4, -.3, .8, -.26], [.8, -.26, 1, .2]]
    }, pos = [], aT = [], sp = [], ss = [];
    [['umbrella', .66, .50, .12, .25], ['key', -.74, .30, .11, .35], ['shoe', .80, .22, .09, -.12], ['glass', -.62, .56, .09, .2], ['key', 1.12, .7, .12, -.5], ['shoe', -1.15, .62, .12, .2]].forEach(([n, a, e, s, rot], f) => { const L = fig[n], P = (x, y) => on(a + (x * Math.cos(rot) - y * Math.sin(rot)) * s / Math.cos(e) * .9, e + (x * Math.sin(rot) + y * Math.cos(rot)) * s); L.forEach((l, i) => { const A = P(l[0], l[1]), B = P(l[2], l[3]), t0 = f * .12 + i / L.length * .8; for (const [p, t] of [[A, t0], [B, t0 + .1]]) { pos.push(...p); aT.push(t); } sp.push(...A); ss.push(t0, 1 + Math.random()); }); });
    const base = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uA: this.vA } }, geo = (p, k, a, n) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); return g; }, G0 = this.vg = new THREE.Group(); this.scene.add(G0);
    const add = o => { o.frustumCulled = false; o.renderOrder = -5; G0.add(o); return o; };
    add(new THREE.LineSegments(geo(pos, 'aT', aT, 1), mat({ ...base, vertexShader: `attribute float aT;varying float vT;void main(){vT=aT;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, fragmentShader: `uniform float uA;varying float vT;void main(){float k=smoothstep(vT,vT+.12,uA*1.9);gl_FragColor=vec4(vec3(.72,.50,.25)*(.40+1.5*exp(-abs(uA*1.9-vT)*9.))*k*min(uA*3.,1.),1.);}` })));
    add(new THREE.Points(geo(sp, 'aS', ss, 2), mat({ ...base, vertexShader: `attribute vec2 aS;varying float vK;uniform float uA;void main(){vK=smoothstep(aS.x,aS.x+.08,uA*1.9)*(.75+.25*sin(uTime*2.+aS.x*50.));vec4 p=projectionMatrix*viewMatrix*vec4(position,1.);gl_Position=p;gl_PointSize=(9.+7.*aS.y)*vK+.01;}`, fragmentShader: `varying float vK;void main(){vec2 q=(gl_PointCoord-.5)*2.;float d=length(q);float x=max(0.,1.-abs(q.x*q.y)*60.-d)*.8;gl_FragColor=vec4(vec3(1.,.90,.70)*(smoothstep(.45,.0,d)*1.8+x)*vK,1.);}` })));
    // 雨河：几千滴水沿着空中的曲线游动，绕过每一只怪物
    const N = 3600, rs = new Float32Array(N * 4), rp = new Float32Array(N * 3); for (let i = 0; i < N; i++) rs.set([Math.random(), rnd(-1, 1), rnd(-1, 1), Math.random()], i * 4); const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rg.setAttribute('aS', new THREE.BufferAttribute(rs, 4));
    this.river = add(new THREE.Points(rg, mat({ ...base, vertexShader: `attribute vec4 aS;varying vec3 vC;uniform float uA;
      vec3 path(float s,float b){float a=s*6.2832;return b<.5?vec3(sin(a)*(24.+5.*sin(a*2.)),7.+4.5*sin(a*2.+1.),-26.+cos(a)*20.):vec3(sin(a+2.)*15.,3.2+2.4*cos(a*3.),-19.+cos(a+2.)*12.);}
      void main(){float b=step(.62,aS.w);float s=fract(aS.x+uTime*(b<.5?.035:-.055));vec3 p=path(s,b);float w=(b<.5?2.6:1.1)*(.35+.65*pow(abs(aS.y),2.));float tw=uTime*1.3+aS.x*60.;p+=vec3(cos(tw)*aS.y*w,sin(tw)*aS.z*w*.7,sin(tw*.7)*aS.y*w);
      float grow=smoothstep(aS.x*.6,aS.x*.6+.3,uA);vC=mix(vec3(.80,.46,.17),vec3(.72,.74,.78),smoothstep(.70,.95,h11(aS.w*91.)))*.6*grow*(.55+.45*sin(tw*2.));vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp((26.+50.*pow(aS.w,8.))/max(-m.z,1.),1.1,7.)*grow+.01;}`, fragmentShader: `varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*(pow(max(0.,1.-d),2.)*1.5),1.);}` })));
    // 归墟：路口被整个掀起来，斑马线拧成漩涡卷进一个纯黑的圆洞
    const HC = this.hole = V3(0, 32.7, -103), C = 'vec3(0.,32.7,-103.)';
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat({ transparent: true, depthWrite: false, uniforms: { uA: this.vA, uE: (this.vE = { value: 0 }) }, vertexShader: `varying vec2 vU;uniform float uA,uE;void main(){vU=uv*2.-1.;float g=smoothstep(.02,.55,uA);gl_Position=projectionMatrix*viewMatrix*vec4(${C}+vec3(position.xy*96.*g*(1.+.10*uE),-6.),1.);}`, fragmentShader: `uniform float uA,uE;varying vec2 vU;void main(){
      vec2 p=vU;float r=length(p),a=atan(p.y,p.x),t=uTime*(1.+uE*1.6),lr=log(r+.004);
      // 远景：被碾碎的白漆，沿漩涡拖成细线，越靠近洞口越快越暗
      float s=a+lr*2.6+t*.9;vec2 c=vec2(sin(s),cos(s));
      float fine=pow(noise(vec2(c.x*70.+c.y*61.,lr*5.+t*1.6)),4.)*2.2,wide=smoothstep(.52,.80,noise(vec2(c.x*9.+c.y*7.,lr*3.+t*.9)));
      float lit=.55+.45*dot(vec2(cos(a),sin(a)),normalize(vec2(-.5,.85)));                  // 光从左上来，漏斗壁一侧亮一侧暗
      float I=(fine*.55+wide*.16)*lit*smoothstep(1.,.45,r)*smoothstep(.17,.42,r)*.55;
      float dark=smoothstep(.72,.16,r);float core=smoothstep(.166,.158,r);
      float al=clamp(max(core,dark*.96)+I,0.,1.)*smoothstep(1.,.8,r);gl_FragColor=vec4(vec3(I)/max(al,.03)*(1.-core),al*smoothstep(0.,.1,uA));}` })); hole.frustumCulled = false; hole.renderOrder = -9; G0.add(hole);
    // 五条斑马线路带：从地面剥离 → 翘起 → 绕洞盘旋 → 坠入
    const roads = [], bez = (a, b, c, d, u) => { const v = 1 - u; return a.clone().multiplyScalar(v * v * v).addScaledVector(b, 3 * v * v * u).addScaledVector(c, 3 * v * u * u).addScaledVector(d, u * u * u); };
    [[V3(0, .05, -13), V3(0, .05, -52), 8.4, -1.9, 1.35, 0], [V3(-46, .05, -24), V3(-40, 2, -74), 9, 3.5, 1.2, 1], [V3(46, .05, -24), V3(44, 2, -78), 9, .15, 1.2, 2], [V3(-60, 70, -70), V3(-52, 60, -96), 9, 2.3, 1.25, 3], [V3(62, 66, -72), V3(54, 58, -96), 9, .9, 1.25, 4]].forEach(([S, B, W0, a0, turns, id]) => {
      const N = 220, pos = [], dat = [], idx = [], pts = [], wd = [];
      const spin = u => { const R = lerp(76, 15, Math.pow(u, .74)), a = a0 - u * turns * 6.283; return V3(HC.x + Math.cos(a) * R, HC.y + Math.sin(a) * R * .8, HC.z + 10 * (1 - u) - 8 * u); }, E = spin(.16), T = spin(.17).sub(spin(.15)).normalize();
      for (let i = 0; i <= N; i++) { const u = i / N, k = .36; pts.push(u < k ? bez(S, B, E.clone().addScaledVector(T, -34), E, u / k) : spin(.16 + (u - k) / (1 - k) * .84)); const q = u < k ? 0 : (u - k) / (1 - k); wd.push(W0 * (u < k ? lerp(id ? 1 : .75, 1.25, u / k) : lerp(1.25, .16, Math.pow(q, .8)))); }
      let sig = 0; const side0 = id === 0 ? V3(1, 0, 0) : null;
      for (let i = 0; i <= N; i++) {
        const u = i / N, t = pts[Math.min(N, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(); if (i) sig += pts[i].distanceTo(pts[i - 1]) / (wd[i] * 2);
        const face = pts[i].clone().sub(V3(0, 1.85, 0)).normalize(); let sd = V3().crossVectors(t, face).normalize(); if (id === 0) { if (sd.x < 0 && u < .3) sd.negate(); sd.lerp(side0, 1 - smooth(.16, .40, u)).normalize(); } else if (S.y < 1) { const fl = V3().crossVectors(t, V3(0, 1, 0)).normalize(); if (fl.dot(sd) < 0) fl.negate(); sd.lerp(fl, 1 - smooth(.10, .34, u)).normalize(); }
        const roll = Math.sin(u * 9 + id) * .5 * smooth(.35, .6, u) * (1 - smooth(.85, 1, u)); sd.addScaledVector(face, roll).normalize(); const n = V3().crossVectors(sd, t).normalize(), lit = Math.abs(n.dot(V3(-.35, .75, .55).normalize()));
        for (const m of [-1, 1]) { const p = pts[i].clone().addScaledVector(sd, m * wd[i]); pos.push(p.x, p.y, p.z); dat.push(sig, m, u, lit); } if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(dat, 4)); g.setIndex(idx); roads.push(g);
    });
    const road = new THREE.Mesh(merge(roads), mat({ side: THREE.DoubleSide, uniforms: { uA: this.vA, uE: this.vE }, vertexShader: `attribute vec4 aD;varying vec4 vD;varying vec3 vW;uniform float uE;void main(){vD=aD;vec3 p=position;float w=smoothstep(.12,.4,aD.z)*(1.-smoothstep(.8,1.,aD.z));p+=vec3(sin(uTime*.9+aD.z*17.),cos(uTime*.8+aD.z*21.),0.)*w*(.9+uE*1.4);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: `uniform float uA,uE;varying vec4 vD;varying vec3 vW;void main(){
      float u=vD.z,grow=uA*1.7;if(u>grow)discard;float x=vD.y,ax=abs(x),y=vD.x*1.5-uTime*(.55+uE*1.1);
      float rag=noise(vec2(vD.x*7.,x>0.?3.:9.))*.10+noise(vec2(vD.x*23.,x>0.?5.:1.))*.05;if(ax>.99-rag)discard;                         // 撕裂的沥青边
      float d=length(vW-cameraPosition),fw=fwidth(y)+1e-4,f=fract(y);
      float bar=smoothstep(.25-fw,.25+fw,abs(f-.5));bar=mix(bar,.5,smoothstep(.35,1.1,fw));bar*=smoothstep(.86,.84,ax);
      float wear=smoothstep(.16,.36,fbm(vec2(vD.x*9.,x*5.)+floor(y)*1.7));bar*=mix(1.,wear,.55);
      float gr=noise(vec2(vD.x*60.,x*30.)),edge=smoothstep(.90-rag,.97-rag,ax);
      float shade=.22+.95*vD.w*vD.w;float fall=(1.-smoothstep(.74,.97,u))*mix(1.,.42,smoothstep(.30,.80,u));fall*=.62+.38*smoothstep(1.,.2,ax);                          // 越过洞沿就没入黑暗
      vec3 c=mix(vec3(.020)+.018*gr,vec3(.60)*(.90+.10*gr),bar)*shade;c+=edge*vec3(.10)*(.4+.6*gr);
      c*=fall;c=mix(c,vec3(.0018),smoothstep(60.,150.,d)*.30);c+=vec3(.30)*smoothstep(.02,.0,grow-u)*step(uA,.79);
      float near=smoothstep(.0,.03,u);if(u<.03&&bar<.5)discard;gl_FragColor=vec4(c*near,1.);}` })); road.frustumCulled = false; road.renderOrder = -4; G0.add(road);
    // 被连根拔起的楼：亮着窗，拉长，旋进洞里
    const tw = (w, h, d) => { const l = [paint(rbox(w, h, d), '#33383a', .10), paint(at(box(w * .5, h * .07, d * .5), 0, h * .53, 0), '#4a5052', .1)]; for (let y = 0; y < 9; y++) for (let x = 0; x < 4; x++) if (Math.random() < .62) for (const z of [-1, 1]) l.push(paint(at(box(w * .15, h * .055, .06), (x - 1.5) * w * .22, (y - 4) * h * .1, z * d * .505), '#ffffff', .75)); return merge(l); }, TG = [tw(4.5, 13, 4.5), tw(6, 9, 5), tw(3.6, 17, 4)];
    this.towers = [...Array(15)].map((_, i) => { const o = new THREE.Mesh(TG[i % 3], solid(1, .6)); o.frustumCulled = false; o.userData = { p: i / 15, a: i * 2.4, r: rnd(-1, 1), w: rnd(.85, 1.2) }; G0.add(o); return o; });
    // 被吸进去的雨：一半绕着雨眼盘旋，一半从玩家头顶掠过
    const M = 3000, ia = new Float32Array(M * 4); for (let i = 0; i < M; i++) ia.set([Math.random(), rnd(6.283), rnd(-1, 1), Math.random()], i * 4); const ig = new THREE.BufferGeometry(); ig.setAttribute('position', new THREE.BufferAttribute(new Float32Array(M * 3), 3)); ig.setAttribute('aS', new THREE.BufferAttribute(ia, 4));
    add(new THREE.Points(ig, mat({ ...base, uniforms: { uA: this.vA, uE: this.vE }, vertexShader: `attribute vec4 aS;uniform float uA,uE;varying vec3 vC;void main(){float t=fract(aS.x+uTime*(.07+.05*aS.w)*(1.+uE*2.));vec3 p;float k;
      if(aS.w<.42){float R=mix(98.,20.,pow(t,.62));float a=aS.y-3.4*log(R/98.)*-1.-uTime*.25;vec2 q=vec2(cos(a),sin(a)*.56)*R*(1.+aS.z*.07);q=mat2(.95,.31,-.31,.95)*q;p=${C}+vec3(q,aS.z*5.);k=smoothstep(0.,.12,t)*(1.-smoothstep(.84,1.,t));}
      else{float u=pow(t,1.7);vec3 s=vec3(sin(aS.y)*(8.+16.*abs(aS.z)),.05,-3.-30.*fract(aS.w*91.));  // 从地上的积水里被拽起来
        float sw=(1.-u)*u*46.;float a=aS.y+t*8.;p=mix(s,${C},u)+vec3(cos(a),sin(a)*.6,0.)*sw*.5;vec2 cd=(p.xy/max(1.,-p.z)*103.-vec2(0.,33.))*vec2(1.,.8);k=smoothstep(0.,.1,t)*smoothstep(16.,20.,length(cd)+max(0.,40.+p.z)*.3);}
      k*=smoothstep(.25,.8,uA);vC=mix(vec3(.62,.60,.58),vec3(1.15,.62,.22),smoothstep(.15,.75,t))*.62*k*(.7+.6*fract(aS.w*53.));vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp((85.+150.*pow(fract(aS.w*17.),7.))/max(-m.z,1.),1.1,6.)*k+.01;}`, fragmentShader: `varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*pow(max(0.,1.-d),1.8)*1.5,1.);}` })));
    // 一起坠落的失物：路锥、车票、伞
    const cone = merge([paint(cyl(.12, .8, 2.2, 16), '#ff5a26', .5), paint(at(cyl(.36, .5, .45, 16), 0, .05, 0), '#fff4e0', .5), paint(at(box(1.7, .16, 1.7), 0, -1.1, 0), '#d8481d', .3)]), tick = merge([paint(box(2.4, .05, 1.3), '#ff9e55', .5), paint(at(box(2.4, .06, .3), 0, 0, .4), '#2a211d')]), um = cols => { const g = canopyGeo(1.7, 1); return merge([paint(g, cols, .45), paint(at(cyl(.05, .05, 2.6, 6), 0, -.3, 0), '#e8efe9', .3)]); };
    this.lost = [...Array(16)].map((_, i) => { const lm = solid(1, .5); lm.side = THREE.DoubleSide; const o = new THREE.Mesh(i % 4 === 0 ? cone : i % 4 === 1 ? um(['#c9963f', '#2b2a2c', '#8a3a1a', '#d8d2c6'][i >> 2]) : i % 4 === 2 ? tick : cone, lm); o.userData = { p: i / 16, a: rnd(6.283), s: rnd(1.5, 2.8), r: rnd(-2, 2) }; o.frustumCulled = false; G0.add(o); return o; });
    // 星空列车
    const l = []; for (let i = 0; i < 9; i++) { l.push(paint(at(box(6.4, 2.2, 1.6), i * 7, 0, 0), '#0b1518', .3)); for (let k = 0; k < 6; k++) l.push(paint(at(box(.72, .9, 1.7), i * 7 - 2.4 + k * .96, .3, 0), '#ffb55e', 1.0)); l.push(paint(at(box(6.4, .12, 1.7), i * 7, -.55, 0), '#c98a3a', .6)); } l.push(paint(at(ball(.5, 12), -3.4, 0, 0), '#fff2cf', 4));
    this.starTrain = new THREE.Mesh(merge(l), mat({ transparent: true, depthWrite: false, uniforms: { uA: this.vA, uX: { value: 0 } }, vertexShader: `attribute vec4 aC;uniform float uX;varying vec4 vC;vec3 orb(float x){float v=x/70.,k=smoothstep(-1.6,2.2,v);float R=mix(78.,1.,pow(k,.8)),a=2.75-v*1.5-k*2.2;vec2 q=vec2(cos(a),sin(a)*.56)*R;q=mat2(.95,.31,-.31,.95)*q;return vec3(q.x,32.7+q.y,-103.+8.*(1.-k));}void main(){vC=aC;vec3 c=orb(uX-position.x),t=normalize(orb(uX-position.x-1.)-c+1e-4);vec3 u=normalize(cross(vec3(0,0,1),t));float z=clamp(length(c-vec3(0.,32.7,-103.))/62.,.03,1.);gl_Position=projectionMatrix*viewMatrix*vec4(c+(u*position.y+vec3(0,0,1)*position.z)*z,1.);}`, fragmentShader: `varying vec4 vC;uniform float uA;void main(){gl_FragColor=vec4(vC.rgb*(.25+vC.a),smoothstep(.45,.8,uA));}` })); add(this.starTrain); G0.visible = false;
  }
  buildings() {
    // [中心x, 中心z, 宽, 深, 高]
    const B = [[-24, -3, 16, 22, 26], [25, -2, 17, 22, 22], [-27, -30, 18, 14, 38], [28, -31, 18, 16, 31],
      [-15, -62, 18, 26, 44], [17, -63, 20, 26, 37], [1, -92, 15, 20, 60], [-37, -60, 18, 40, 52], [40, -62, 18, 40, 48],
      [-52, -20, 22, 60, 40], [54, -20, 22, 60, 46], [-18, -112, 20, 20, 70], [22, -114, 22, 20, 64], [-42, -110, 22, 24, 84], [48, -112, 24, 24, 78]];
    const gs = [], trim = [];
    B.forEach(([x, z, w, d, h], i) => {
      const g = at(box(w, h, d), x, h / 2, z), n = g.attributes.position.count, s = new Float32Array(n).fill(i + 1.37);
      g.setAttribute('aS', new THREE.BufferAttribute(s, 1)); gs.push(g);
      // 楼顶设备、檐口
      trim.push(paint(at(box(w + .5, .5, d + .5), x, h, z), '#20282a'), paint(at(box(w + .7, .35, d + .7), x, 4.4, z), '#2a3133'));
      for (let k = 0; k < 4; k++) trim.push(paint(at(box(rnd(1, 3), rnd(1, 3.4), rnd(1, 3)), x + rnd(-w, w) * .35, h + 1, z + rnd(-d, d) * .3), '#161d1f'));
      trim.push(paint(at(cyl(.05, .09, 7, 5), x + w * .3, h + 3.5, z), '#1d2426'), paint(at(ball(.16, 6), x + w * .3, h + 7, z), '#ff3a20', 5));
    });
    const m = mat({
      vertexShader: `attribute float aS;varying float vS;varying vec3 vN,vW;void main(){vS=aS;vN=normal;vW=position;vec3 p=position;float k=sinkK(p);p.y*=1.-.998*k;p.x+=k*(1.-k)*sin(position.y*.35)*2.;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying float vS;varying vec3 vN,vW;
      void main(){
        float u=abs(vN.x)>.5?vW.z:vW.x,y=vW.y;
        float kind=h11(vS*3.7);
        vec2 cell=mix(vec2(2.3,3.3),vec2(1.35,3.1),step(.5,kind));
        vec2 g=vec2(u,y-4.6)/cell,id=floor(g),f=fract(g);
        float fw=max(fwidth(u)/cell.x,fwidth(y)/cell.y),lod=smoothstep(.22,.75,fw),D=1.-smoothstep(.05,.16,fw);
        vec3 wall=mix(vec3(.115,.120,.115),vec3(.135,.118,.100),h11(vS));vec2 q=vec2(u,y);
        float st=smoothstep(.42,.85,noise(vec2(u*1.9+vS*9.,y*.10)))*(.55+.45*noise(q*vec2(6.,.5))),gm=fbm(q*.35+vS),fin=noise(q*9.)*.5+noise(q*31.)*.5*smoothstep(60.,12.,length(cameraPosition-vW));
        wall*=(.45+.85*gm)*(1.-.62*st)*(.80+.35*fin);wall*=1.-.55*smoothstep(.03,.0,abs(noise(q*.45+vS*3.)-.5))*smoothstep(50.,10.,length(cameraPosition-vW)); // 雨渍、霉斑、裂缝
        wall*=1.-.5*smoothstep(5.,0.,y);
        vec3 amb=vec3(.050,.062,.064)*(.55+.45*vN.z)+vec3(.21,.11,.045)*exp(-abs(y-7.)*.22)*(1.-uDrain),tor=torch(vW,vN);
        vec3 c=wall*(amb+tor*1.5);
        if(abs(vN.y)<.5){
          if(y>4.6){
            float fk=h21(id*3.1+vS),blink=mix(1.,step(.35,noise(vec2(uTime*7.+fk*50.,fk*9.))),step(.72,fk));float win=smoothstep(.06,.1,f.x)*smoothstep(.94,.9,f.x)*smoothstep(.2,.24,f.y)*smoothstep(.88,.84,f.y);
            float r=h21(id+vS*17.),row=h21(vec2(id.y,vS));
            win=mix(win,.62,lod);float on=mix(step(.945-.10*step(.86,row),r),.055,lod)*blink;
            vec3 warm=mix(vec3(.85,.42,.13),vec3(.42,.62,.58),step(.55,h21(id*1.7+vS)));
            float blind=mix(.86,.55+.45*step(fract(f.y*9.),.72)*step(.5,h21(id+9.)),D);
            float inner=.5+.5*noise(vec2(f.x*5.+id.x*3.,f.y*3.+id.y));inner*=1.-.55*D*smoothstep(.035,.02,abs(f.x-.5));
            float per=step(.86,h21(id+33.))*smoothstep(.13,.10,length((f-vec2(.35+.3*h21(id),.52))*vec2(1.,1.3)));inner*=1.-.8*D*max(per,step(.86,h21(id+33.))*step(f.y,.46)*smoothstep(.2,.17,abs(f.x-.35-.3*h21(id))));
            float brk=step(.80,h21(id+71.+vS))*step(.42,noise(f*vec2(5.,7.)+id*3.));vec3 vr=normalize(vW-cameraPosition);vec3 pane=mix(vec3(.006,.009,.010)+haze(vec3(0,.12,0))*.35+tor*.10*pow(max(dot(reflect(vr,vN),-uTorD),0.),6.),vec3(.0015),brk);pane*=.6+.8*noise(q*2.7);c=mix(c,pane,win);
            c+=win*on*warm*blind*inner*(.25+.45*h21(id+3.))*(1.-uDrain*.75);
          }else{ // 街面店铺
            float s=fract(u/3.6),i=floor(u/3.6)+vS*7.;float D2=1.-smoothstep(.012,.05,max(fwidth(u)/3.6,fwidth(y)*.4));
            float open=step(.80,h11(i))*mix(1.,step(.4,noise(vec2(uTime*6.,i))),step(.5,h11(i+9.)));
            float glass=smoothstep(.04,.07,s)*smoothstep(.96,.93,s)*smoothstep(.25,.35,y)*smoothstep(3.5,3.4,y);
            float shelf=.55+.45*step(.35,fract(y*1.6))*(.4+.6*h21(vec2(floor(s*14.),floor(y*1.6))+i));
            vec3 sc=mix(vec3(1.,.72,.4),vec3(.75,.95,.86),step(.55,h11(i+4.)));
            float gl=exp(-abs(y-3.1)*1.1);vec3 goods=mix(vec3(.9,.25,.14),mix(vec3(.12,.6,.5),vec3(1.,.72,.25),step(.6,h21(vec2(floor(s*18.),i)))),step(.33,h21(vec2(floor(s*18.),floor(y*2.2)+i))));
            c+=.45*glass*open*(sc*gl*.75+mix(vec3(.42,.36,.24),goods*step(.3,fract(y*2.2))*step(.18,fract(s*18.)),D2)*.32)*(.6+.4*mix(.7,shelf,D2))*(1.-uDrain*.7);
            c+=open*sc*.16*smoothstep(3.55,3.65,y)*smoothstep(4.25,4.15,y)*mix(vec3(1.),goods,.8);
            float sl=.55+.45*mix(.5,smoothstep(.1,.5,abs(fract(y*5.)-.5)*2.),D2);vec3 sh=vec3(.13,.13,.125)*sl*(.45+.8*fbm(q*1.3+i))*(1.-.75*smoothstep(.50,.72,fbm(q*vec2(1.6,.5)+i*3.)));sh=mix(sh,vec3(.09,.045,.025),.75*smoothstep(.55,.75,fbm(q*2.1+i*7.)));c=mix(c,sh*(amb+tor*1.7),glass*(1.-open));
          }
        }
        c+=wall*flash(vW,vN)*2.+uViolet*vec3(.020,.003,.045)*(.4+.6*max(vN.z,0.));
        // 折叠时楼体只剩发光的线框
        float k=domIn(vW);
        if(k>0.){vec2 e=min(f,1.-f)*cell;float line=1.-smoothstep(.0,.06,min(e.x,e.y));c=mix(c,vec3(.62)*line*step(4.6,y)*1.4,k);}
        gl_FragColor=vec4(world(c,vW,0.),1.);
      }`
    });
    this.scene.add(new THREE.Mesh(merge(gs), m));
    this.trim = trim;
  }
  signTex(text, col, vert, style) {
    const c = document.createElement('canvas'), chars = [...text], S = 128;
    c.width = vert ? 160 : S * chars.length * .98 + 60; c.height = vert ? S * chars.length * .98 + 60 : 176;
    const x = c.getContext('2d'), W = c.width, H = c.height;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    if (style === 'box') { x.fillStyle = col; x.fillRect(0, 0, W, H); x.fillStyle = '#0b1214'; }
    else {
      x.fillStyle = '#070c0d'; x.fillRect(0, 0, W, H);
      x.strokeStyle = col; x.lineWidth = 6; x.strokeRect(12, 12, W - 24, H - 24);
      x.fillStyle = col;
    }
    x.lineJoin = 'round'; x.font = `700 104px "Noto Sans SC","Noto Sans CJK JP","Hiragino Sans","PingFang SC",sans-serif`;
    chars.forEach((ch, i) => {
      const p = 30 + S * .98 * (i + .5);
      x.save(); vert ? x.translate(W / 2, p) : x.translate(p, H / 2 + 4);
      if (vert && 'ーー〜'.includes(ch)) x.rotate(Math.PI / 2);
      if (style === 'box') x.fillText(ch, 0, 0);
      else { x.shadowColor = col; x.shadowBlur = 26; x.globalAlpha = .55; x.fillText(ch, 0, 0); x.globalAlpha = 1; x.shadowBlur = 8; x.lineWidth = 7; x.strokeStyle = col; x.strokeText(ch, 0, 0); x.shadowBlur = 0; x.lineWidth = 2; x.strokeStyle = '#ffffffb0'; x.strokeText(ch, 0, 0); }
      x.restore();
    });
    if (style === 'box') { const g = x.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, Math.max(W, H) * .62); g.addColorStop(0, '#ffffff30'); g.addColorStop(1, '#00000070'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.strokeStyle = '#0b1214'; x.lineWidth = 10; x.strokeRect(5, 5, W - 10, H - 10); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  sign(tex, x, y, z, ry, w, h, power = 1.6, scr = 0) {
    const m = mat({
      uniforms: { uMap: { value: tex }, uPow: { value: scr ? power * .62 : power * [.02, .34, .02, .46, .02][(City.k = (City.k || 0) + 1) % 5] }, uSeed: { value: rnd(100) }, uScr: { value: scr } },
      vertexShader: `varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);w.y*=1.-.998*sinkK(w.xyz);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `uniform sampler2D uMap;uniform float uPow,uSeed,uScr;varying vec2 vU;varying vec3 vW;void main(){
        vec3 t=texture2D(uMap,vU).rgb;
        float fl=mix(1.,step(.38,noise(vec2(uTime*9.+uSeed,uSeed)))*(.7+.3*noise(vec2(uTime*31.,uSeed))),step(.45,h11(uSeed)));t=mix(vec3(dot(t,vec3(.35,.5,.15))),t,.72);float dirt=.35+.75*fbm(vU*vec2(3.,6.)+uSeed);
        if(uScr>.5){vec2 q=fract(vU*vec2(150.,84.))-.5;t*=.72+.5*smoothstep(.5,.2,length(q));}
        float l=dot(t,vec3(.35,.5,.15));
        vec3 c=t*uPow*fl*dirt*(1.-uDrain*.93)+(vec3(.035)+t*.22)*dirt*(vec3(.05,.06,.062)+torch(vW,vec3(0.,0.,1.))*1.4)*(1.-uScr);
        c+=l*uViolet*vec3(.62,.10,1.35);
        gl_FragColor=vec4(world(c,vW,uScr*.35),1.);}`
    });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); s.position.set(x, y, z); s.rotation.y = ry; this.scene.add(s);
    this.signs.push(s.position.clone());
    this.trim.push(paint(at(box(w + .3, h + .3, .4), x - Math.sin(ry) * .24, y, z - Math.cos(ry) * .24, 0, ry), '#141b1d'));
    return s;
  }
  neon() {
    const R = '#ff4a2e', M = '#4fe3b6', W = '#ffe9c9', Y = '#ffc53d', C = '#8fe8ff', H = Math.PI / 2;
    const put = (t, c, v, x, y, z, ry, size, st) => { const n = [...t].length, a = size, b = size * (n * .98 + .4); this.sign(this.signTex(t, c, v, st), x, y, z, ry, v ? a : b, v ? b : a * 1.1, st === 'box' ? .8 : ({ [C]: .95, [W]: .85, [M]: 1.35 })[c] || 1.75); };
    // 左前楼（朝右）与右前楼（朝左）
    put('喫茶ミズタマ', R, 1, -15.7, 11.5, 2.2, H, 1.7); put('夜光カラオケ', M, 1, -15.7, 12, -7.5, H, 2); put('傘', W, 0, -15.7, 6.2, -3, H, 2.2, 'box'); put('麺処しずく', Y, 0, -15.7, 19, -4, H, 2.1);
    put('終夜薬局', M, 1, 16.2, 10.5, 2, -H, 2, 'box'); put('雨宿り酒場', R, 1, 16.2, 12, -6.5, -H, 1.9); put('貸ロッカー', C, 0, 16.2, 6.3, -2.4, -H, 1.5); put('古書とレコード', W, 0, 16.2, 17.6, -4, -H, 1.5);
    // 路口对面
    put('银河湯'.replace('银', '銀'), C, 1, -20.5, 15, -22.8, 0, 2.6); put('ボウリング', R, 0, -28, 27, -22.8, 0, 2.4); put('深夜便', Y, 1, -33.5, 13, -22.8, 0, 2.5, 'box');
    put('質', R, 0, 21, 8, -22.8, 0, 3, 'box'); put('時計修理', W, 1, 22, 18, -22.8, 0, 2.3); put('ホテル三日月', M, 1, 34, 17, -22.8, 0, 2.4);
    put('湯けむり', R, 1, -17.8, 13, -25.5, H, 2.6); put('夜光堂', M, 1, -17.8, 20, -31, H, 3); put('ラーメン', Y, 1, -17.8, 11, -34.5, H, 2.2, 'box'); put('傘の病院', C, 1, 18.8, 14, -25.5, -H, 2.6); put('三角ビル', R, 1, 18.8, 20, -31, -H, 2.8); put('終夜営業', M, 1, 18.8, 11, -36, -H, 2.2, 'box');
    put('雨具', R, 0, -20.6, 7, -22.8, 0, 2.2, 'box'); put('珈琲', Y, 0, 27, 7, -22.8, 0, 2, 'box');
    // 大街深处
    put('映画館', R, 1, -5.8, 19, -56, H * .55, 3); put('純米', W, 1, -5.9, 31, -58, H * .55, 3); put('ゲーム', M, 1, 7, 22, -57, -H * .55, 3); put('月極駐車', Y, 1, 7, 9.5, -56, -H * .55, 2);
    put('カレー', Y, 0, -14, 8, -48.8, 0, 2.4, 'box'); put('眼鏡', M, 0, 15, 8.5, -49.8, 0, 2.8); put('花', R, 0, 22, 14, -49.8, 0, 3.4, 'box');
    // 三块大屏
    this.board = document.createElement('canvas'); this.board.width = 768; this.board.height = 432;
    this.boardTex = new THREE.CanvasTexture(this.board); this.boardTex.colorSpace = THREE.SRGBColorSpace;
    this.sign(this.boardTex, -14.5, 23, -48.8, 0, 17, 9.6, 1.15, 1);
    this.sign(this.boardTex, 1, 30, -81.7, 0, 13, 7.4, 1.1, 1);
    this.eye = document.createElement('canvas'); this.eye.width = 96; this.eye.height = 96;
    this.eyeTex = new THREE.CanvasTexture(this.eye); this.eyeTex.colorSpace = THREE.SRGBColorSpace;
    this.sign(this.eyeTex, 17, 25, -49.8, 0, 12, 12, 1.1, 1);
    this.setBoard('00:24', '終電は出ました'); this.drawEye(0);
  }
  setBoard(time, line) {
    const x = this.board.getContext('2d'), W = 768, H = 432; this.bTime = time; this.bLine = line; x.fillStyle = '#060404'; x.fillRect(0, 0, W, H); const F = '"Noto Sans CJK JP","Hiragino Sans","PingFang SC",sans-serif';
    x.fillStyle = '#8e140e'; x.fillRect(0, 0, W, 92); x.fillStyle = '#e9ddd0'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 50px ${F}`; x.fillText('緊急避難警報', W / 2, 48);
    x.fillStyle = '#b9b2a6'; x.font = `300 170px ${F}`; x.fillText(time, W / 2, 222); x.fillStyle = '#9b2a1e'; x.font = `500 40px ${F}`; x.fillText(line, W / 2, 366, W - 60);
    for (let k = 0; k < 5; k++) { const y = Math.random() * H, h = 4 + Math.random() * 22, d = x.getImageData(0, y, W, Math.max(1, h | 0)); x.putImageData(d, (Math.random() - .5) * 80, y); } this.boardTex.needsUpdate = true;
  }
  drawEye(t) { // 雪花屏。看久了，里面好像站着一个人
    const x = this.eye.getContext('2d'), n = 96, d = x.createImageData(n, n), k = Math.pow(Math.max(0, Math.sin(t * .23)), 6), j = Math.sin(t * 40) * 2 * k; for (let i = 0; i < n * n; i++) { const X = i % n, Y = (i / n) | 0, u = (X - 48 - j) / 17, v = (Y - 44) / 23, b = (X - 48 - j) / 34, c = (Y - 98) / 34, m = Math.max(0, 1 - Math.max(0, Math.min(u * u + v * v, b * b + c * c) - .7) * 3), e = Math.exp(-(((Math.abs(X - 48 - j) - 6) / 1.8) ** 2) - ((Y - 40) / 1.6) ** 2); let q = 20 + Math.random() * 120 + ((Y + t * 40) % 48 < 5 ? 40 : 0); q = q * (1 - m * k * .92) + e * k * 190; d.data.set([q * .92, q, q * .97, 255], i * 4); } x.putImageData(d, 0, 0); this.eyeTex.needsUpdate = true;
  }
  street() {
    const p = this.trim, add = (g, c, e = 0) => p.push(paint(g, c, e));
    // 高架铁路
    add(at(box(150, 1.5, 6.5), 0, 9.2, -43), '#2c3534'); add(at(box(150, .9, .3), 0, 10.4, -39.8), '#4a2419'); add(at(box(150, .5, .3), 0, 10.4, -46.2), '#39423f');
    for (let x = -66; x <= 66; x += 22) { add(at(box(2, 9, 3), x + 11 * (Math.abs(x) < 1 ? 1 : 0), 4.4, -43), '#333c3a'); }
    for (let x = -70; x < 72; x += 10) { add(at(cyl(.09, .12, 6, 6), x, 13, -45.6), '#2a3231'); add(at(box(.12, .12, 5), x, 15.6, -43.4), '#2a3231'); }
    for (const z of [-41.6, -44.6]) add(at(box(150, .04, .04), 0, 15.2, z), '#0e1314');
    // 路灯与信号灯
    for (const [x, z, s] of [[-12.6, -2, 1], [12.6, -2, -1], [-12.6, -24, 1], [12.6, -24, -1], [-9, -52, 1], [9.5, -52, -1]]) {
      add(at(cyl(.09, .14, 8, 8), x, 4, z), '#3b4644'); add(at(box(3, .12, .14), x + s * 1.4, 8, z), '#3b4644'); add(at(box(1.1, .1, .34), x + s * 2.6, 7.9, z), '#ffb066', 2.4);
    }
    this.lamps = [];
    for (const [x, z, s] of [[-10.6, -9.6, 1], [10.6, -9.6, -1], [-10.6, -27.6, 1], [10.6, -27.6, -1]]) {
      add(at(cyl(.08, .1, 6, 8), x, 3, z), '#4a5553'); add(at(box(3.4, .1, .1), x + s * 1.6, 5.9, z), '#4a5553'); add(at(box(1.9, .62, .3), x + s * 2.6, 5.7, z), '#141a1b');
      for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(paint(at(new THREE.CircleGeometry(.21, 18), 0, 0, 0), ['#2dffa8', '#ffc02d', '#ff3320'][i], 1), solid(0, 0)); l.material.uniforms.uFold.value = 1; l.position.set(x + s * 2.6 + (i - 1) * .58, 5.7, z + .17); this.scene.add(l); this.lamps.push([l, i]); }
      add(at(box(.5, 1, .36), x, 2.9, z + .1), '#141a1b'); add(at(box(.34, .34, .05), x, 2.7, z + .3), '#1c2a24', .05);
    }
    // 电线
    for (let i = 0; i < 7; i++) { const y = 10 + i * .9, z = -12 - i * 5; const c = new THREE.QuadraticBezierCurve3(V3(-17, y + 2, z), V3(rnd(-4, 4), y - 1.4, z - 3), V3(17, y + 1, z - 6)); add(new THREE.TubeGeometry(c, 20, .028, 4), '#07090a'); }
    // 停在路边的车
    this.wrecks(p);
    // 空调外机、遮阳棚、水管、井盖
    for (const [x, z0, n, s] of [[-18, -24, 5, 1], [19, -24, 5, -1], [-16, 6, 7, 1], [16.5, 6, 7, -1]]) for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) if (Math.random() < .62) {
      const z = z0 - i * 2.6, y = 6.4 + k * 3.3; add(at(rbox(.55, .8, 1.15), x + s * .28, y, z), '#59635f'); add(at(cyl(.3, .3, .06, 18), x + s * .57, y, z - .12, 0, 0, Math.PI / 2), '#1a2122'); add(at(box(.03, .5, .03), x + s * .61, y, z - .12), '#59635f'); add(at(cyl(.035, .035, 3.2, 6), x + s * .1, y - 1.6, z + .5), '#39423f'); }
    for (const [x, z, s, cs] of [[-18, -26, 1, ['#3c1a14', '#5a564c']], [-18, -33, 1, ['#1c3a34', '#5a564c']], [19, -26, -1, ['#4a3c1e', '#5a564c']], [19, -33.5, -1, ['#3c1712', '#5a564c']]]) for (let i = 0; i < 10; i++) add(at(box(1.5, .05, .42), x + s * .72, 3.55, z - i * .42 + 1.9, 0, 0, -s * .38), cs[i % 2], .05);
    for (let i = 0; i < 6; i++) { const y0 = 4.4; for (const [x, s] of [[-18, 1], [19, -1]]) add(at(cyl(.07, .07, 26, 6), x + s * .1, 17, -23.4 - i * 2.4), i % 2 ? '#2b3432' : '#3c4643'); }
    for (const [x, z] of [[-3.4, -11.5], [5.2, -21], [-6, -26]]) { add(at(cyl(.62, .62, .03, 28), x, .012, z), '#3a4140'); add(at(new THREE.TorusGeometry(.5, .025, 5, 28), x, .03, z, 1.57), '#59615e'); for (let k = -2; k < 3; k++) add(at(box(.9 - Math.abs(k) * .13, .02, .05), x, .035, z + k * .17), '#59615e'); }
    // 护栏、散落的伞与路锥
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = s * (12.8 + i * 0), z = -13 - i * 2.2; add(at(box(.08, .9, .08), x, .45, z), '#8f9a94'); add(at(box(.07, .07, 2.2), x, .85, z - 1.1), '#8f9a94'); add(at(box(.07, .07, 2.2), x, .5, z - 1.1), '#8f9a94'); }
    for (const [x, z] of [[-7.4, -8], [7.8, -7.4], [8.6, -20], [-8.8, -30]]) { const g = merge([paint(at(cyl(.04, .24, .72, 14), 0, .38, 0), '#7a3318'), paint(at(cyl(.11, .15, .15, 14), 0, .45, 0), '#8b877c'), paint(at(box(.52, .05, .52), 0, .03, 0), '#5a2614')]); at(g, 0, 0, 0, x > 8 ? 1.5 : 0, rnd(6), 0); at(g, x, x > 8 ? .24 : 0, z); p.push(g); }
    const cm = solid(0, .8); cm.uniforms.uFold.value = 1; this.scene.add(new THREE.Mesh(merge(p), cm)); this.trim = null;
  }
  /* 弃车、垃圾袋、瓦砾、路障：这条街是匆忙逃空的 */
  wrecks(p) {
    const side = (pts, w, b) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); const g = new THREE.ExtrudeGeometry(s, { depth: w - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 4 }); g.translate(0, 0, -(w - b * 2) / 2); g.rotateY(-Math.PI / 2); return g; };
    const car = (x, z, ry, col, o = {}) => {
      const G = []; G.push(paint(side([[-2.18, .34], [-2.22, .72], [-2.05, .90], [-1.05, 1.02], [1.35, 1.04], [2.12, .92], [2.24, .70], [2.20, .34]], 1.72, .07), col), paint(side([[-1.02, .98], [-.42, 1.44], [.92, 1.48], [1.62, 1.02]], 1.50, .09), col), paint(side([[-.90, 1.02], [-.38, 1.40], [.88, 1.43], [1.50, 1.04]], 1.60, .03), '#050708'), paint(side([[-.98, 1.02], [-.50, 1.385], [-.44, 1.40], [-.92, 1.02]], 1.36, .01), '#060809'));
      for (const k of [-1.36, 1.36]) for (const s of [-1, 1]) G.push(paint(at(cyl(.335, .335, .21, 26), s * .80, .335, k, 0, 0, 1.571), '#0b0c0d'), paint(at(cyl(.20, .20, .22, 14), s * .805, .335, k, 0, 0, 1.571), '#3a3d3e'), paint(at(new THREE.TorusGeometry(.39, .05, 6, 20, 3.3), s * .845, .36, k, 0, 1.571, 0), '#0a0a0a')); // 车头朝 -z 转后
      G.push(paint(at(box(1.62, .16, .1), 0, .46, 2.23), '#17191a'), paint(at(box(1.62, .16, .1), 0, .46, -2.23), '#17191a'), paint(at(box(.55, .13, .02), 0, .55, 2.29), '#6d6b62')); for (const s of [-1, 1]) G.push(paint(at(rbox(.36, .15, .08), s * .60, .74, 2.24), o.haz ? '#ff7a1c' : '#4a4d4b', o.haz ? .0 : 0), paint(at(rbox(.36, .14, .08), s * .62, .76, -2.24), '#2c0806'), paint(at(box(.02, .5, .012), s * .868, .74, .30), '#050505'), paint(at(rbox(.10, .12, .20), s * .96, 1.02, .82), '#101213'));
      if (o.door) G.push(paint(at(rbox(.05, .62, 1.05), .87 + .46, .70, .22, 0, .95, 0), col), paint(at(rbox(.04, .36, .9), .87 + .46, 1.16, .20, 0, .95, 0), '#050708')); const g = merge(G); if (o.roll) at(g, 0, .86, 0, 0, 0, o.roll); at(g, x, 0, z, 0, ry); p.push(g);
    };
    car(-8.6, -13.5, .62, '#2b3436', { door: 1 }); car(8.9, -18.5, -2.5, '#3b2420'); car(-10.4, -27, -.18, '#4a4a44', { roll: 1.62 }); car(6.4, -33, 1.9, '#1c2a33', { door: 1 }); car(-4.6, -38, .35, '#53514a'); car(11.2, -41, .05, '#2a2c2c'); car(1.8, -55, .3, '#33241f');
    const blob = (r, sq, col) => { const g = new THREE.IcosahedronGeometry(r, 3), a = g.attributes.position, s = rnd(50); for (let i = 0; i < a.count; i++) { const v = V3(a.getX(i), a.getY(i), a.getZ(i)), n = 1 + .26 * Math.sin(v.x * 7 / r * .4 + s) * Math.cos(v.y * 9 / r * .4 + s * 2) + .12 * Math.sin(v.z * 19 / r * .4 + s); v.multiplyScalar(n); a.setXYZ(i, v.x, Math.max(-r * .55, v.y * sq), v.z); } g.computeVertexNormals(); return paint(g, col); };
    for (const [x, z, n] of [[-11.2, -8.5, 6], [11.4, -11, 5], [-11.6, -20, 5], [10.9, -25.5, 6], [-6, -31, 3]]) for (let i = 0; i < n; i++) { const r = rnd(.24, .42); p.push(at(blob(r, .8, ['#0b0d0e', '#101315', '#1a1b17'][i % 3]), x + rnd(-1, 1), r * .5, z + rnd(-1.1, 1.1), 0, rnd(6))); }
    for (const [x, z, n, w] of [[4.2, -15.5, 16, 1.6], [-4.4, -22.5, 20, 2], [9.6, -9.2, 12, 1.2], [-1, -34, 18, 2.4]]) for (let i = 0; i < n; i++) { const r = rnd(.05, .24); p.push(at(paint(new THREE.IcosahedronGeometry(r, 0), ['#4b4d49', '#5c5a54', '#3a3c3a'][i % 3]), x + rnd(-w, w), r * .5, z + rnd(-w, w) * .8, rnd(3), rnd(3), 0)); }
    for (let i = 0; i < 70; i++) { const g = new THREE.PlaneGeometry(rnd(.14, .34), rnd(.2, .42), 3, 3), a = g.attributes.position; for (let k = 0; k < a.count; k++) a.setZ(k, rnd(.05)); g.rotateX(-Math.PI / 2); g.computeVertexNormals(); p.push(paint(at(g, rnd(-12, 12), .025, -rnd(3, 40), 0, rnd(6)), ['#6b675c', '#57554d', '#7a7364'][i % 3])); } // 湿透的传单
    for (const [x, z, ry] of [[-2.6, -29.6, .1], [.4, -30.1, -.15], [3.3, -29.4, .3]]) { const G = [paint(at(box(2.5, .24, .05), 0, .98, 0), '#6f6a5c'), paint(at(box(2.5, .24, .05), 0, .58, 0), '#6f6a5c')]; for (let k = -2; k <= 2; k++) for (const y of [.58, .98]) G.push(paint(at(box(.26, .24, .056), k * .5, y, 0, 0, 0, 0), '#3e1510')); for (const s of [-1, 1]) for (const q of [-1, 1]) G.push(paint(at(box(.05, 1.25, .05), s * 1.05, .58, q * .22, q * .33), '#33383a')); p.push(at(merge(G), x, 0, z, 0, ry)); }
  }
  /* 空气感：路灯光束、贴地雾、井盖蒸汽、雨滴溅花 */
  air() {
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }, put = (g, m, o) => { const h = new THREE.Mesh(g, m); h.frustumCulled = false; h.renderOrder = o; h.layers.set(1); this.scene.add(h); return h; };
    const cones = []; for (const [x, z, s] of [[-12.6, -24, 1], [12.6, -24, -1], [-9, -52, 1], [9.5, -52, -1]]) { const g = new THREE.CylinderGeometry(.35, 3.1, 7.8, 32, 1, true); g.translate(x + s * 2.6, 3.95, z); cones.push(g); }
    put(merge(cones), mat({ ...add, vertexShader: `varying vec3 vW,vN;varying vec2 vU;void main(){vU=uv;vN=normal;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, fragmentShader: `varying vec3 vW,vN;varying vec2 vU;void main(){vec3 v=normalize(cameraPosition-vW);float e=pow(abs(dot(normalize(vN),normalize(vec3(v.x,0.,v.z)))),2.6);float rn=.65+.7*noise(vec2(vU.x*60.,vW.y*1.3+uRainT*13.));gl_FragColor=vec4(vec3(1.,.55,.24)*e*pow(vU.y,1.7)*.10*rn*mix(1.,step(.4,noise(vec2(uTime*8.,1.))),step(vW.z,-40.))*(1.-domIn(vW))*(1.-uDrain),1.);}` }), 4);
    const fog = []; for (let i = 0; i < 9; i++) { const g = new THREE.PlaneGeometry(46, 6.5); g.translate(rnd(-7, 7), 2.4, -9 - i * 6.2); fog.push(g); }
    put(merge(fog), mat({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `varying vec3 vW;varying vec2 vU;void main(){vU=uv;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, fragmentShader: `varying vec3 vW;varying vec2 vU;void main(){float n=fbm(vec2(vW.x*.13+uRainT*.09+vW.z,vW.y*.36-uRainT*.03+vW.z*.7));float a=smoothstep(.34,.85,n)*smoothstep(0.,.22,vU.y)*smoothstep(1.,.35,vU.y)*smoothstep(0.,.18,vU.x)*smoothstep(1.,.82,vU.x);vec3 tl;vec3 c=vec3(.040,.048,.045)+vec3(.030,.012,.006)*smoothstep(6.,-9.,vW.x)+TORCH*torchK(vW,tl)*.085+uViolet*vec3(.05,.01,.14);c+=flash(vW,vec3(0,0,1))*.035;gl_FragColor=vec4(c,a*.50*(1.-domIn(vW)));}` }), 3);
    const st = []; for (const [x, z] of [[-3.4, -11.5], [5.2, -21], [-6, -26]]) { const g = new THREE.PlaneGeometry(2.6, 5); g.translate(x, 2.45, z); st.push(g); }
    put(merge(st), mat({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `varying vec3 vW;varying vec2 vU;void main(){vU=uv;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, fragmentShader: `varying vec3 vW;varying vec2 vU;void main(){float w=(vU.x-.5)*2.;float y=vU.y;float sw=w-(noise(vec2(y*2.4-uRainT*.55,vW.z))-.5)*1.1*y;float n=fbm(vec2(sw*1.7+vW.z,y*2.6-uRainT*.85));float a=smoothstep(.36,.8,n)*smoothstep(.18+.8*y,0.,abs(sw))*smoothstep(0.,.07,y)*pow(1.-y,1.3);gl_FragColor=vec4(vec3(.40,.42,.40)*.55+flash(vW,vec3(0,0,1))*.2,a*.7*(1.-domIn(vW)));}` }), 4);
    // 溅花：每颗在 0.3 秒里弹起、散开、换地方
    const N = 900, g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1), a = new Float32Array(N); for (let i = 0; i < N; i++) a[i] = i + Math.random(); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv); g.setAttribute('aI', new THREE.InstancedBufferAttribute(a, 1)); g.instanceCount = N; this.splash = g;
    put(g, mat({ ...add, vertexShader: `attribute float aI;varying vec2 vU;varying float vT,vS;varying vec3 vW;void main(){vU=uv;float c=uRainT*2.7+h11(aI)*40.;vT=fract(c);float k=floor(c);vec2 r=vec2(h11(aI*1.37+k*.73),h11(aI*2.11+k*1.19));float z=-1.6-pow(r.y,1.7)*26.;vec3 p=vec3((r.x-.5)*(5.-z*1.5),.0,z);vS=h11(aI*3.3);float s=.035+.05*vS;p.x+=position.x*s*2.6;p.y+=(position.y+.5)*s*2.6;vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: `varying vec2 vU;varying float vT,vS;varying vec3 vW;void main(){vec2 q=vec2((vU.x-.5)*2.,vU.y);float a=0.;for(int i=0;i<5;i++){float f=(float(i)-2.)*.42+(vS-.5)*.3;float x=f*vT*1.15,y=vT*(1.7-abs(f)*.5)-vT*vT*1.55;float th=(1.-vT)*.075+.012;a+=smoothstep(th,0.,length((q-vec2(x,y))*vec2(1.,.42)))*.55;}a+=smoothstep(.09,.0,abs(length(q*vec2(1.,5.))-vT*.95))*.45*(1.-vT);gl_FragColor=vec4(vec3(.62,.72,.70)*a*(1.-vT)*.55*(1.-uFreeze)*(1.-domIn(vW)),1.);}` }), 4);
  }
  ground(q) {
    const g = new THREE.PlaneGeometry(240, 240);
    const r = this.mirror = new THREE.Reflector(g, {
      textureWidth: q, textureHeight: Math.round(q * .6), clipBias: .003, multisample: 0,
      shader: {
        uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
        vertexShader: `uniform mat4 textureMatrix;varying vec4 vR;varying vec3 vW;void main(){vR=textureMatrix*vec4(position,1.);vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
        fragmentShader: COMMON + safe(/* glsl */`
        uniform sampler2D tDiffuse;varying vec4 vR;varying vec3 vW;
        vec2 ripple(vec2 p,float t){ // 雨点溅起的涟漪
          vec2 s=vec2(0.);for(int k=0;k<2;k++){vec2 q=p*(1.+float(k)*.63)+float(k)*5.3,i=floor(q),f=fract(q)-.5;float o=h21(i+float(k)*9.);float a=fract(t*.95+o);vec2 c=(h22(i+floor(t*.95+o))-.5)*.5;vec2 d=f-c;float l=length(d);s+=d/(l+.001)*sin((l-a*.45)*46.)*exp(-abs(l-a*.45)*24.)*(1.-a);}return s;}
        float bars(float x,float w){float f=abs(fract(x)-.5);return smoothstep(w+.015,w-.015,f);}
        void main(){
          vec2 p=vW.xz;float d=distance(vW,cameraPosition),near=exp(-d*.045);
          // 人行横道
          float z=0.;float inX=smoothstep(10.2,10.,abs(p.x));
          z=max(z,bars(p.x/1.25,.25)*step(-9.4,p.y)*step(p.y,-5.2)*inX);
          z=max(z,bars(p.x/1.25,.25)*step(-32.,p.y)*step(p.y,-28.)*inX);
          float inZ=step(-26.6,p.y)*step(p.y,-10.8);
          z=max(z,bars(p.y/1.25,.25)*inZ*(step(10.2,abs(p.x))*step(abs(p.x),14.)));
          vec2 e=(p-vec2(0.,-18.7));vec2 a=vec2(e.x+e.y,e.x-e.y)*.7071;
          float box=step(abs(e.x),9.)*step(abs(e.y),7.6);
          float dz=max(bars(a.y/1.25,.25)*step(abs(a.x),1.9),bars(a.x/1.25,.25)*step(abs(a.y),1.9)*step(1.9,abs(a.x)));
          z=max(z,dz*box);
          z=max(z,step(abs(p.x),.09)*step(p.y,-34.)*step(fract(p.y*.16),.55));
          z*=.18+.82*smoothstep(.36,.62,fbm(p*1.9)*.62+noise(p*9.)*.38);z*=.80;
          float walk=smoothstep(12.9,13.1,abs(p.x))*step(-60.,p.y);
          float tile=min(abs(fract(p.x*1.1)-.5),abs(fract(p.y*1.1)-.5));
          float grain=noise(p*38.)*near;
          float wet=smoothstep(.38,.62,fbm(p*.33+3.));
          float ck=smoothstep(.030,.0,abs(noise(p*.62+noise(p*2.6)*.35)-.5))*smoothstep(30.,6.,d),pt=smoothstep(.60,.63,fbm(p*.21+17.));vec3 base=mix(vec3(.040,.043,.042),vec3(.085,.088,.083),grain*.7)*(.62+.6*fbm(p*.9));base*=mix(1.,.62,pt)*(1.-.75*ck);
          base=mix(base,vec3(.055,.06,.058)*(.7+.3*smoothstep(.02,.05,tile)),walk);
          base=mix(base,vec3(.30,.30,.275)*(.62+.45*grain)*(.7+.5*fbm(p*1.3+5.)),z);
          float bl=smoothstep(.655,.70,fbm(p*.42+31.)+.10*noise(p*5.))*smoothstep(-3.,-6.,p.y);base=mix(base,vec3(.030,.004,.003),bl*.85);wet=max(wet,bl);
          vec2 rp=ripple(p*2.1,uRainT)*near*(1.-uFreeze);
          vec2 n=rp*.6+(vec2(noise(p*7.),noise(p*7.+9.))-.5)*(1.-wet)*.55;
          vec4 uv=vR;uv.xy+=n*vec2(.05,.12)*uv.w*(.35+near);
          vec3 r=vec3(0.);float k=.0;for(int i=0;i<4;i++){vec4 u2=uv;u2.y-=float(i)*(.008+.018*(1.-wet))*uv.w;r+=texture2DProj(tDiffuse,u2).rgb;}r*=.25;
          vec3 v=normalize(cameraPosition-vW);float fr=.12+.88*pow(1.-max(v.y,0.),4.);
          vec3 c=base*(vec3(.075,.090,.092)+vec3(.30,.16,.065)*(exp(-pow(length(p-vec2(-10.,-24.))*.16,2.))+exp(-pow(length(p-vec2(10.,-24.))*.16,2.)))*(1.-uDrain))+base*torch(vW,normalize(vec3(n.x*.6,1.,n.y*.6)))*3.0+base*flash(vW,vec3(0,1,0))*2.4;
          c+=r*fr*mix(.30,1.,wet)*(1.-z*.35)*1.05;{vec3 tl;float tk=torchK(vW,tl);vec3 nn=normalize(vec3(n.x,1.,n.y));c+=TORCH*tk*pow(max(dot(nn,normalize(tl+v)),0.),90.)*wet*1.6;}
          c+=(abs(rp.x)+abs(rp.y))*.035*vec3(.9,1.,1.);
          c+=uViolet*base*vec3(.5,.08,1.2);
          float dm=domIn(vW);
          if(dm>0.){ // 归墟：路面是一面映着星河的黑水，斑马线化作光的台阶伸向远方
            float rr=length(p);float t1=uTime*.55;vec2 dir=p/(rr+.01);
            float rg=0.;for(int i=0;i<3;i++){float f=fract(t1*.32+float(i)/3.);rg+=sin((rr-f*46.)*2.6)*exp(-abs(rr-f*46.)*.75)*(1.-f);}
            vec4 q=vR;q.xy+=(dir*rg*.03+(vec2(noise(p*.8+uTime*.15),noise(p*.8+9.-uTime*.15))-.5)*.014)*q.w;
            vec3 m=vec3(0.);for(int i=0;i<3;i++){vec4 q2=q;q2.y-=float(i)*.006*q.w;m+=texture2DProj(tDiffuse,q2).rgb;}m/=3.;
            float s=bars((p.y+uTime*.55)/3.2,.21)*smoothstep(6.4,6.1,abs(p.x))*exp(-d*.024);
            float ed=(smoothstep(.29,.21,abs(abs(fract((p.y+uTime*.55)/3.2)-.5)-.21)*3.2))*smoothstep(6.4,6.1,abs(p.x))*exp(-d*.02);
            vec3 pap=VOID+m*(.12+.50*fr)+s*vec3(.0035,.0030,.0025)+ed*vec3(.42,.25,.095)*.12*(.7+.3*sin(p.y*.4-uTime*2.));
            pap+=abs(rg)*vec3(.045,.028,.012);pap+=flash(vW,vec3(0,1,0))*.05;
            c=mix(c,pap,dm);c+=mix(vec3(1.1),vec3(.55),fbm(p*.7))*exp(-abs(rr-uDomR)*.8)*2.;
            gl_FragColor=vec4(c,1.);if(dm>.995)return;
          }
          gl_FragColor=vec4(world(c,vW,0.),1.);
        }`)
      }
    });
    for (const k in G) r.material.uniforms[k] = G[k];
    r.rotation.x = -Math.PI / 2; r.position.z = -60; this.scene.add(r);
    // 只在需要时更新倒影（性能档位）
    const upd = r.onBeforeRender; this.skip = 1; let n = 0;
    r.onBeforeRender = (...a) => { if (n++ % this.skip === 0) upd.apply(r, a); };
  }
  rain(q) {
    const N = this.rainN = q > 500 ? 3400 : 1800, g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1);
    g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv);
    const a = new Float32Array(N * 4); for (let i = 0; i < N; i++) a.set([rnd(-24, 24), rnd(20), rnd(-46, 1), rnd()], i * 4);
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = N;
    const m = this.rainM = mat({
      transparent: true, depthWrite: false,
      vertexShader: `attribute vec4 aP;varying vec2 vU;varying vec3 vW;varying float vA;void main(){
        vU=uv;float fall=uRainT*(15.+aP.w*6.);vec3 c=aP.xyz;c.y=mod(aP.y-fall,20.);c.x+=(c.y-10.)*.045*(1.-uFreeze);
        c.y+=uFreeze*sin(uTime*.8+aP.w*40.)*.05;
        vec3 v=c-cameraPosition;vec3 rt=normalize(cross(v,vec3(0,1,0)));vec3 up=normalize(mix(vec3(.045,1.,0.),cross(rt,normalize(v)),uFreeze));
        float s=.032+.036*aP.w;/*近处的雨丝不要糊成一道白*/float w=mix(max(.011,length(v)*.0011),s,uFreeze),h=mix(.55+aP.w*.35,s*1.22,uFreeze);
        vec3 p=c+rt*position.x*w*2.+up*position.y*h*2.;vW=p;vA=smoothstep(1.6,6.,length(v));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec2 vU;varying vec3 vW;varying float vA;void main(){vec2 q=clamp(vU*2.-1.,-1.,1.);
        float st=max(0.,1.-abs(q.x))*smoothstep(0.,.5,vU.y)*smoothstep(1.,.9,vU.y)*.17;
        vec3 tl;vec3 sc=vec3(.20,.235,.24)+TORCH*torchK(vW,tl)*.62+uViolet*vec3(.8,-.2,1.6)+flash(vW,vec3(0,0,1))*.8;
        float r=length(q);float body=smoothstep(1.,.86,r);
        float rim=smoothstep(.45,.95,r);vec3 dc=vec3(.01,.03,.04)+rim*mix(vec3(.55,.32,.13),vec3(.80,.78,.76),vU.y)*.55+smoothstep(.32,.1,length(q-vec2(-.34,.36)))*2.4+smoothstep(.5,.15,length(q-vec2(.3,-.42)))*vec3(.40,.24,.10);
        gl_FragColor=vec4(mix(sc,dc,uFreeze),mix(st,body*(.25+.75*max(rim,smoothstep(.4,.1,length(q-vec2(-.34,.36))))),uFreeze)*vA);}`
    });
    const r = this.rainMesh = new THREE.Mesh(g, m); r.frustumCulled = false; r.renderOrder = 5; this.scene.add(r); r.layers.set(1); // 倒影里不画雨
  }
  update(t) {
    this.vg.visible = this.vA.value > .01; if (this.vg.visible) { this.starTrain.material.uniforms.uX.value = this.trainX || 0; const A = smooth(.35, .8, this.vA.value); for (const o of this.towers) { const u = o.userData, k = (u.p + t * .045) % 1, R = lerp(92, 11, Math.pow(k, .7)) * u.w, a = u.a - k * 6.5; o.position.set(Math.cos(a) * R, 32.7 + Math.sin(a) * R * .8, -101 + 12 * (1 - k)); o.rotation.set(u.r * .6 + t * .12, t * .1 + u.a, a + 1.57); const z = A * Math.min(1, k * 7) * (1 - .86 * Math.pow(k, 2)); o.scale.set(z * (1 - .5 * k) + .001, z * (1 + 1.1 * k * k) + .001, z + .001); }
      for (const o of this.lost) { const u = o.userData, k = (u.p + t * .085) % 1, R = lerp(88, 5, Math.pow(k, .75)), a = u.a + k * 9, x = Math.cos(a) * R, y = Math.sin(a) * R * .56; o.position.set(x * .95 - y * .31, 32.7 + x * .31 + y * .95, -101 + 14 * (1 - k)); o.rotation.set(t * u.r, t * 1.3, t * u.r * .7); o.scale.setScalar(u.s * A * Math.min(1, k * 8) * (1 - .9 * Math.pow(k, 3)) + .001); } }
    const dom = G.uDomR.value > 12, on = t % 1.5 < .75; // 停电后只剩黄灯在闪
    for (const [l, i] of this.lamps) l.material.uniforms.uHit.value = 0, this.lampE(l, dom ? (i === 2 ? 5 : .06) : i === 1 && on ? 2.2 : .03);
    if ((this.ef = (this.ef || 0) + 1) % 4 === 0 && G.uDomR.value < 1 && G.uGloom.value < .5) this.drawEye(t);
  }
  lampE(l, e) { if (l.userData.e === e) return; l.userData.e = e; const a = l.geometry.attributes.aC; for (let i = 0; i < a.count; i++) a.setW(i, e); a.needsUpdate = true; }
}
