/* 雨夜的涩谷十字路口：建筑、招牌、大屏、湿地面、雨。店名与招牌全部虚构 */
class City {
  constructor(scene, q) {
    this.scene = scene; this.signs = []; this.root = new THREE.Group(); scene.add(this.root); this.lights = [];
    this.sky(); this.voidSky(); this.buildings(); this.neon(); this.street(); this.air(); this.ground(q); this.rain(q);
  }
  sky() {
    const m = mat({
      side: THREE.BackSide, depthWrite: false,
      vertexShader: `varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
      fragmentShader: `varying vec3 vD;void main(){vec3 d=normalize(vD);vec3 c=haze(d);
        float cl=fbm((toC(d.xz)-uPl.xy)/(abs(d.y)+.16)*1.3+uRainT*.02);c*=.72+.75*cl;
        if(uLune>.001){float a=dot(d,uLuneD),m=smoothstep(.99885,.99905,a);vec3 q=d-uLuneD;float cr=noise(q.xy*46.+q.z*31.)*.6+noise(q.xy*110.+3.)*.4;c+=uLune*(1.-uDrain)*(1.-uGloom)*(m*vec3(1.05,1.10,1.06)*(.42+.55*cr)*(1.-.72*cl)+vec3(.050,.062,.078)*exp(-(1.-a)*170.)+vec3(.016,.021,.028)*exp(-(1.-a)*16.)*(.5+cl));vec2 z=normalize(toC(d.xz)-uPl.xy);float an=atan(z.x,-z.y),h1_=.10+.085*noise(vec2(an*2.6,3.))+.035*noise(vec2(an*9.,7.)),h2_=.05+.07*noise(vec2(an*4.3+9.,1.))+.022*noise(vec2(an*31.,2.));vec3 hz=haze(d);c=mix(c,hz*.92+vec3(.0008,.0010,.0013),uLune*smoothstep(.006,-.006,d.y-h1_));c=mix(c,hz*.84,uLune*smoothstep(.005,-.005,d.y-h2_));}else c+=vec3(.05,.012,.008)*smoothstep(.55,.9,cl)*exp(-d.y*3.);
        float k=uDomR>.01?smoothstep(20.,75.,uDomR):0.;float ed=fbm(d.xz*3.+d.y*4.)*.5;k=smoothstep(ed,ed+.45,smoothstep(8.,95.,uDomR)*1.5-d.y*.3);vec3 cs=cosmos(d);c=mix(c,cs,k)+vec3(.8)*k*(1.-k)*.7;
        gl_FragColor=vec4(c,1.);}`
    });
    const s = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), m); s.frustumCulled = false; s.renderOrder = 50; this.scene.add(s);
  }
  /* 归墟里的街：路面被整条掀起来卷进黑洞，楼连根拔起，末班车也开了进去。黑洞、星图和银河在 domain.js */
  voidSky() {
    this.vA = { value: 0 }; this.vC = { value: 0 }; this.vE = { value: 0 };
    const base = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uA: this.vA } }, geo = (p, k, a, n) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); return g; }, G0 = this.vg = new THREE.Group(); this.scene.add(G0);
    const add = o => { o.frustumCulled = false; o.renderOrder = -5; G0.add(o); return o; };
    // 归墟：路口被整个掀起来，斑马线拧成漩涡卷进一个纯黑的圆洞
    const HC = this.hole = V3(0, 32.7, -103), C = 'vec3(0.,32.7,-103.)';
    // 五条斑马线路带：从地面剥离 → 翘起 → 绕洞盘旋 → 坠入
    const roads = [], bez = (a, b, c, d, u) => { const v = 1 - u; return a.clone().multiplyScalar(v * v * v).addScaledVector(b, 3 * v * v * u).addScaledVector(c, 3 * v * u * u).addScaledVector(d, u * u * u); };
    [[V3(0, .05, -13), V3(0, .05, -52), 8.4, -1.9, 1.35, 0], [V3(-46, .05, -24), V3(-40, 2, -74), 9, 3.5, 1.2, 1], [V3(46, .05, -24), V3(44, 2, -78), 9, .15, 1.2, 2]].forEach(([S, B, W0, a0, turns, id]) => {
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
    const road = new THREE.Mesh(merge(roads), mat({ side: THREE.DoubleSide, uniforms: { uA: this.vA, uE: this.vE, uC: this.vC }, vertexShader: `attribute vec4 aD;varying vec4 vD;varying vec3 vW;uniform float uE,uC;void main(){vD=aD;vec3 p=position;float w=smoothstep(.12,.4,aD.z)*(1.-smoothstep(.8,1.,aD.z));p+=vec3(sin(uTime*.9+aD.z*17.),cos(uTime*.8+aD.z*21.),0.)*w*(.9+uE*1.4);p=mix(p,${C},uC*uC);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: `uniform float uA,uE,uC;varying vec4 vD;varying vec3 vW;void main(){
      float u=vD.z,grow=uA*1.7;if(u>grow)discard;float x=vD.y,ax=abs(x),y=vD.x*1.5-uTime*(.55+uE*1.1);
      float rag=noise(vec2(vD.x*7.,x>0.?3.:9.))*.10+noise(vec2(vD.x*23.,x>0.?5.:1.))*.05;if(ax>.99-rag)discard;                         // 撕裂的沥青边
      float d=length(vW-cameraPosition),fw=fwidth(y)+1e-4,f=fract(y);
      float bar=smoothstep(.25-fw,.25+fw,abs(f-.5));bar=mix(bar,.5,smoothstep(.35,1.1,fw));bar*=smoothstep(.86,.84,ax);
      float wear=smoothstep(.16,.36,fbm(vec2(vD.x*9.,x*5.)+floor(y)*1.7));bar*=mix(1.,wear,.55);
      float gr=noise(vec2(vD.x*60.,x*30.)),edge=smoothstep(.90-rag,.97-rag,ax);
      float hd=length(vW-${C}),hot=smoothstep(.52,.82,u);float er=noise(vec2(vD.x*4.,x*7.))*.65+noise(vec2(vD.x*17.,x*23.))*.35;if(er<hot*1.12-.06)discard;                  // 靠近洞口，白漆先碎成光屑
      float shade=.10+1.05*vD.w*vD.w;float fall=.10+1.15*exp(-pow(hd/50.,2.))+.16*smoothstep(-34.,-10.,vW.z);fall*=.55+.45*smoothstep(1.,.1,ax);
      vec3 c=mix(vec3(.020)+.018*gr,vec3(.34)*(.80+.20*gr),bar)*shade;c+=bar*vec3(.55)*pow(vD.w,6.)*smoothstep(.12,.4,u);c+=edge*vec3(.10)*(.4+.6*gr);
      c*=fall;c+=bar*hot*vec3(.75)*(.4+er)+vec3(1.9)*smoothstep(.10,.0,er-hot*1.12+.06)*smoothstep(.02,.2,hot);c*=1.-uC;c+=vec3(.30)*smoothstep(.02,.0,grow-u)*step(uA,.79);
      float near=smoothstep(.0,.03,u);if(bar<.5&&u<.17+.05*er)discard;gl_FragColor=vec4(c*near,1.);}` })); road.frustumCulled = false; road.renderOrder = -4; G0.add(road);
    // 被连根拔起的楼：亮着窗，拉长，旋进洞里
    const tw = (w, h, d) => { const l = [paint(rbox(w, h, d), '#33383a', .10), paint(at(box(w * .5, h * .07, d * .5), 0, h * .53, 0), '#4a5052', .1)]; for (let y = 0; y < 9; y++) for (let x = 0; x < 4; x++) if (Math.random() < .62) for (const z of [-1, 1]) l.push(paint(at(box(w * .15, h * .055, .06), (x - 1.5) * w * .22, (y - 4) * h * .1, z * d * .505), '#ffffff', .75)); return merge(l); }, TG = [tw(4.5, 13, 4.5), tw(6, 9, 5), tw(3.6, 17, 4)];
    this.towers = [...Array(15)].map((_, i) => { const o = new THREE.Mesh(TG[i % 3], solid(1, .6)); o.frustumCulled = false; o.userData = { p: i / 15, a: i * 2.4, r: rnd(-1, 1), w: rnd(.85, 1.2) }; G0.add(o); return o; });
    // 星空列车
    const l = []; for (let i = 0; i < 9; i++) { l.push(paint(at(box(6.4, 2.2, 1.6), i * 7, 0, 0), '#0b1518', .3)); for (let k = 0; k < 6; k++) l.push(paint(at(box(.72, .9, 1.7), i * 7 - 2.4 + k * .96, .3, 0), '#ffb55e', 1.0)); l.push(paint(at(box(6.4, .12, 1.7), i * 7, -.55, 0), '#c98a3a', .6)); } l.push(paint(at(ball(.5, 12), -3.4, 0, 0), '#fff2cf', 4));
    this.starTrain = new THREE.Mesh(merge(l), mat({ transparent: true, depthWrite: false, uniforms: { uA: this.vA, uC: this.vC, uX: { value: 0 } }, vertexShader: `attribute vec4 aC;uniform float uX;varying vec4 vC;vec3 orb(float x){float v=x/70.,k=smoothstep(-1.6,2.2,v);float R=mix(78.,1.,pow(k,.8)),a=2.75-v*1.5-k*2.2;vec2 q=vec2(cos(a),sin(a)*.56)*R;q=mat2(.95,.31,-.31,.95)*q;return vec3(q.x,32.7+q.y,-103.+8.*(1.-k));}void main(){vC=aC;vec3 c=orb(uX-position.x),t=normalize(orb(uX-position.x-1.)-c+1e-4);vec3 u=normalize(cross(vec3(0,0,1),t));float z=clamp(length(c-vec3(0.,32.7,-103.))/62.,.03,1.);gl_Position=projectionMatrix*viewMatrix*vec4(c+(u*position.y+vec3(0,0,1)*position.z)*z,1.);}`, fragmentShader: `varying vec4 vC;uniform float uA,uC;void main(){gl_FragColor=vec4(vC.rgb*(.25+vC.a),smoothstep(.45,.8,uA)*(1.-uC));}` })); add(this.starTrain); G0.visible = false;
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
      trim.push(paint(at(box(w + .5, .5, d + .5), x, h, z), '#4a4d4a'), paint(at(box(w + .5, .16, d + .5), x, 4.62, z), '#55574f'));
      for (let k = 0; k < 4; k++) trim.push(paint(at(box(rnd(1, 3), rnd(1, 3.4), rnd(1, 3)), x + rnd(-w, w) * .35, h + 1, z + rnd(-d, d) * .3), '#161d1f'));
      trim.push(paint(at(cyl(.05, .09, 7, 5), x + w * .3, h + 3.5, z), '#1d2426'), paint(at(ball(.16, 6), x + w * .3, h + 7, z), '#ff3a20', 5));
    });
    const m = mat({
      vertexShader: `attribute float aS;varying float vSi;varying vec3 vN,vW,vC;void main(){vSi=aS;vN=normal;vC=position;vec3 p=(modelMatrix*vec4(position,1.)).xyz;vW=p;float k=sinkK(p);p.y=p.y*(1.-.998*k)-.6*k*k;p.x+=k*(1.-k)*sin(position.y*.35)*2.;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      uniforms: Street.U,
      fragmentShader: `uniform sampler2D uWall,uWallN,uShop,uShopN;varying float vSi;varying vec3 vN,vW,vC;
      vec3 rotW(vec3 a){return vec3(uPl.z*a.x-uPl.w*a.z,a.y,uPl.w*a.x+uPl.z*a.z);}
      void main(){float vS=floor(vSi)+.37;
        vec3 N=normalize(vN),T=vec3(N.z,0.,-N.x);float u=dot(vC,T),y=vC.y,dist=length(cameraPosition-vW);vec2 q=vec2(u,y);
        vec2 w=vec2(u+vS*7.3,y-4.6)/vec2(10.8,9.9),wx=dFdx(w)*.5,wy=dFdy(w)*.5;
        // 街角的铺面固定好，其余随机
        float cu=u,first=0.;if(N.z>.5&&vS>3.&&vS<4.){cu=-18.-u;first=1.;}else if(N.z>.5&&vS>4.&&vS<5.){cu=u-19.;first=2.;}
        float sx=first==1.?-cu/3.6:cu/3.6,bi=floor(first==1.?cu/3.6:sx),b=floor(h11(bi*1.37+vS*5.1)*7.99);if(first==1.)b=bi<.5?3.:bi<1.5?5.:bi<2.5?0.:b;if(first==2.)b=bi<.5?6.:bi<1.5?0.:bi<2.5?2.:b;
        vec2 s=vec2(sx,y/4.6),dsx=dFdx(s)*vec2(.25,.5),dsy=dFdy(s)*vec2(.25,.5);
        vec3 alb=vec3(.10),nt=vec3(0.,0.,1.);float gl=0.,em=0.;vec2 id=vec2(0.),cl=vec2(1.);
        if(abs(N.y)<.5){
          if(y>4.6){
            float kd=floor(h11(vS*3.7+.5)*3.99);vec2 f=clamp(fract(w),.002,.998)*.5+vec2(mod(kd,2.)*.5,step(kd,1.5)*.5);
            alb=textureGrad(uWall,f,wx,wy).rgb;vec3 x=textureGrad(uWallN,f,wx,wy).rgb;nt=vec3(x.xy*2.-1.,1.);gl=x.z;
            float bay=kd==2.?3.6:2.7;vec2 g=vec2(w.x*10.8/bay,(y-4.6)/3.3);id=floor(g);cl=min(fract(g),1.-fract(g))*vec2(bay,3.3);
          }else{
            vec2 f=vec2((mod(b,4.)+clamp(fract(s.x),.004,.996))*.25,(b<3.5?.5:0.)+clamp(s.y,.004,.996)*.5);
            alb=textureGrad(uShop,f,dsx,dsy).rgb;vec3 x=textureGrad(uShopN,f,dsx,dsy).rgb;nt=vec3(x.xy*2.-1.,1.);em=clamp(x.z*2.-1.,0.,1.);gl=smoothstep(.15,.33,x.z)*(1.-smoothstep(.40,.5,x.z));
          }
        }
        alb*=alb;alb*=.62+.70*fbm(q*.21+vS*3.);alb*=.55+.45*smoothstep(0.,1.4,y);float lu=dot(alb,vec3(.33));alb=mix(alb,vec3(lu),.12);
        vec3 n=rotW(normalize(T*nt.x*1.3+vec3(0.,nt.y*1.3,0.)+N));N=rotW(N);
        vec3 L=AMB(n)+street(vW,n)+vec3(.030,.013,.008)*exp(-abs(y-9.)*.16)*(1.-uDrain),tor=torch(vW,n),v=normalize(cameraPosition-vW),r=reflect(-v,n);
        vec3 c=alb*(L*1.15+AMB(n)*1.1+tor*1.35);c+=envR(vW,r,18.)*(.02+.22*pow(1.-max(dot(n,v),0.),4.))*(1.-gl);
        if(y>4.6){ // 窗：大多数黑着，偶尔有一扇还亮，灯管在跳
          float rr=h21(id+vS*17.),fk=h21(id*3.1+vS),blink=mix(1.,step(.35,noise(vec2(uTime*7.+fk*50.,fk*9.))),step(.72,fk)),on=step(.950-.17*uLit,rr)*blink;
          vec3 warm=mix(vec3(1.,.50,.17),vec3(.55,.86,.80),step(.6,h21(id*1.7+vS)));float brk=step(.86,h21(id+71.+vS))*step(.45,noise(q*vec2(2.,2.6)+id*3.));
          vec3 rg=reflect(-v,normalize(N+vec3(nt.x,nt.y,0.)*.1+(noise(q*3.)-.5)*.03));vec3 pane=envR(vW,rg,120.)*(.10+.9*pow(1.-max(dot(N,v),0.),4.))+alb*(L+tor*.5)*.10;pane*=1.-.85*brk;pane*=.55+.9*noise(q*vec2(9.,1.1)+vS);
          c=mix(c,pane,gl);c+=gl*on*warm*mix(.24,lu*1.25,.62)*(.16+.50*h21(id+3.))*(.75+.25*smoothstep(0.,.6,cl.x))*(1.-uDrain*.8)*(1.-uGloom)*(1.-dkK(vW));
        }else{
          float k=mix(1.,.25+.75*step(.42,noise(vec2(uTime*8.,bi+vS))),step(.5,h11(bi+vS+9.)));if(first>.5&&bi<.5)k=first==1.?1.:.35+.65*uLf.w;else k*=step(vS>20.?.80:.62,h11(bi*2.31+vS*3.3))*(vS>20.?.38:.8)*(1.+.35*uLit)+.03;
          vec3 pane=envR(vW,reflect(-v,N),160.)*(.08+.9*pow(1.-max(dot(N,v),0.),4.));c=mix(c,pane+c*.15,gl);c+=alb*em*em*.50*k*(1.-uDrain*.85)*(1.-uGloom)*(1.-dkK(vW));
        }
        c+=alb*flash(vW,N)*2.+uViolet*vec3(.020,.003,.045)*(.4+.6*max(N.z,0.));
        float k=domIn(vW); // 折叠时楼体只剩发光的线框
        if(k>0.){float line=1.-smoothstep(.0,.06,min(cl.x,cl.y));c=mix(c,vec3(.62)*line*step(4.6,y)*1.4,k);}
        gl_FragColor=vec4(world(c,vW,0.),1.);
      }`
    });
    this.wallM = m; this.root.add(new THREE.Mesh(merge(gs), m));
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
      vertexShader: `varying vec2 vU;varying vec3 vW,vN;void main(){vU=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);{float sk=sinkK(w.xyz);w.y=w.y*(1.-.998*sk)-.6*sk*sk;}vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `uniform sampler2D uMap;uniform float uPow,uSeed,uScr;varying vec2 vU;varying vec3 vW,vN;void main(){
        vec3 t=texture2D(uMap,vU).rgb;
        float fl=mix(1.,step(.38,noise(vec2(uTime*9.+uSeed,uSeed)))*(.7+.3*noise(vec2(uTime*31.,uSeed))),step(.45,h11(uSeed)));t=mix(vec3(dot(t,vec3(.35,.5,.15))),t,.72);float dirt=.35+.75*fbm(vU*vec2(3.,6.)+uSeed);
        if(uScr>.5){vec2 q=fract(vU*vec2(150.,84.))-.5;t*=.72+.5*smoothstep(.5,.2,length(q));}
        float l=dot(t,vec3(.35,.5,.15));
        vec3 c=t*uPow*fl*dirt*(1.-uDrain*.93)*(1.-dkK(vW)*.99)+(vec3(.03)+t*.25)*dirt*uBolt*vec3(.3,.36,.48)+(vec3(.035)+t*.22)*dirt*(vec3(.05,.06,.062)+torch(vW,vN)*1.4)*(1.-uScr);
        c+=l*uViolet*vec3(.62,.10,1.35);
        gl_FragColor=vec4(world(c,vW,uScr*.35),1.);}`
    });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); s.position.set(x, y, z); s.rotation.y = ry; (this.into || this.root).add(s);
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
  omen(s) { // 大屏上闪过一句不该出现的话
    if (this.om) return; this.om = 1; const x = this.board.getContext('2d'), W = 768, H = 432, a = this.bTime, b = this.bLine; x.fillStyle = '#030202'; x.fillRect(0, 0, W, H); x.fillStyle = '#c81a10'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${Math.min(230, 700 / [...s].length)}px "Noto Sans SC","Noto Sans CJK JP","Hiragino Sans","PingFang SC",sans-serif`; x.fillText(s, W / 2, H / 2 + 8); for (let k = 0; k < 12; k++) { const y = Math.random() * H, h = 3 + Math.random() * 26, d = x.getImageData(0, y, W, Math.max(1, h | 0)); x.putImageData(d, (Math.random() - .5) * 90, y); } this.boardTex.needsUpdate = true; setTimeout(() => { this.om = 0; this.setBoard(this.bTime, this.bLine); }, 1500);
  }
  drawEye(t) { // 雪花屏。看久了，里面好像站着一个人
    const x = this.eye.getContext('2d'), n = 96, d = x.createImageData(n, n), k = Math.pow(Math.max(0, Math.sin(t * .23)), 6), j = Math.sin(t * 40) * 2 * k; for (let i = 0; i < n * n; i++) { const X = i % n, Y = (i / n) | 0, u = (X - 48 - j) / 17, v = (Y - 44) / 23, b = (X - 48 - j) / 34, c = (Y - 98) / 34, m = Math.max(0, 1 - Math.max(0, Math.min(u * u + v * v, b * b + c * c) - .7) * 3), e = Math.exp(-(((Math.abs(X - 48 - j) - 6) / 1.8) ** 2) - ((Y - 40) / 1.6) ** 2); let q = 20 + Math.random() * 120 + ((Y + t * 40) % 48 < 5 ? 40 : 0); q = q * (1 - m * k * .92) + e * k * 190; d.data.set([q * .92, q, q * .97, 255], i * 4); } x.putImageData(d, 0, 0); this.eyeTex.needsUpdate = true;
  }
  street() {
    const p = this.trim, add = (g, c, e = 0) => p.push(paint(g, c, e));
    // 高架铁路
    add(at(box(150, 1.5, 6.5), 0, 9.2, -43), '#5a5d55'); add(at(box(150, .9, .3), 0, 10.4, -39.8), '#6a3420'); add(at(box(150, .5, .3), 0, 10.4, -46.2), '#5b625c'); add(at(box(150, .10, .5), 0, 8.42, -39.75), '#6a3a26'); add(at(box(150, .08, .42), 0, 9.92, -39.75), '#6a3a26'); for (let x = -40; x <= 40; x += 1.6) add(at(box(.07, 1.45, .22), x, 9.18, -39.64), '#63321f');
    for (let x = -66; x <= 66; x += 22) { add(at(box(2, 9, 3), x + 11 * (Math.abs(x) < 1 ? 1 : 0), 4.4, -43), '#6b6c64'); }
    for (let x = -70; x < 72; x += 10) { add(at(cyl(.09, .12, 6, 6), x, 13, -45.6), '#2a3231'); add(at(box(.12, .12, 5), x, 15.6, -43.4), '#2a3231'); }
    for (const z of [-41.6, -44.6]) add(at(box(150, .04, .04), 0, 15.2, z), '#0e1314');
    // 路灯与信号灯
    for (const [x, z, s, on] of [[-12.6, -2, 1, 2], [12.6, -2, -1, 2], [-12.6, -24, 1, 1], [12.6, -24, -1, 1], [-9, -52, 1, 1], [9.5, -52, -1, 1]]) {
      add(at(cyl(.07, .13, 7.2, 14), x, 3.6, z), '#6a706c'); add(at(cyl(.13, .17, .7, 14), x, .35, z), '#4d524f'); const c = new THREE.QuadraticBezierCurve3(V3(x, 7.15, z), V3(x + s * .25, 8.2, z), V3(x + s * 2.15, 8.12, z)); add(new THREE.TubeGeometry(c, 14, .05, 8), '#6a706c'); add(at(ball(1, 16), x + s * 2.6, 8.08, z, 0, 0, 0, .52, .10, .19), '#474c4a'); add(at(ball(1, 16), x + s * 2.65, 8.01, z, 0, 0, 0, .34, .065, .14), on ? '#ffb469' : '#5c5c55', on ? 7 : 0); if (on) this.lights.push({ p: [x + s * 2.6, 7.7, z], c: z < -40 ? [2.4, 1.2, .41] : [3.0, 1.5, .51], k: .030, cone: 1, f: s > 0 ? 1 : 2, h: 5.4, lz: on === 2 ? 1 : 0 });
    }
    this.lamps = [];
    for (const [x, z, s] of [[-10.6, -9.6, 1], [10.6, -9.6, -1], [-10.6, -27.6, 1], [10.6, -27.6, -1]]) {
      Street.signal(x, z, s, add);
      for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(paint(new THREE.CircleGeometry(.155, 24), ['#0c5a3c', '#6a4406', '#5c0c07'][i], 0), solid(0, .6)); l.material.uniforms.uFold.value = 1; l.position.set(x + s * 2.6 + (i - 1) * .46, 5.77, z + .118); this.root.add(l); this.lamps.push([l, i]); }
    }
    for (const s of [-1, 1]) for (let z = -12; z > -58; z -= 1.02) if (!(z < -26 && z > -33)) add(at(rbox(.22, .20, 1.0), s * 12.95, .06, z), Math.round(-z) % 4 ? '#8a8a82' : '#a09a5a'); // 路缘石
    // 电线
    for (let i = 0; i < 7; i++) { const y = 10 + i * .9, z = -12 - i * 5; const c = new THREE.QuadraticBezierCurve3(V3(-17, y + 2, z), V3(rnd(-4, 4), y - 1.4, z - 3), V3(17, y + 1, z - 6)); add(new THREE.TubeGeometry(c, 20, .028, 4), '#07090a'); }
    // 停在路边的车
    this.wrecks(p);
    // 空调外机、遮阳棚、水管、井盖
    for (const [x, z0, n, s] of [[-18, -24, 5, 1], [19, -24, 5, -1], [-16, 6, 7, 1], [16.5, 6, 7, -1]]) for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) if (Math.random() < .62) {
      const z = z0 - i * 2.6, y = 6.4 + k * 3.3; add(at(rbox(.55, .8, 1.15), x + s * .28, y, z), '#8b8e86'); add(at(cyl(.3, .3, .06, 18), x + s * .57, y, z - .12, 0, 0, Math.PI / 2), '#15191a'); add(at(box(.03, .5, .03), x + s * .61, y, z - .12), '#8b8e86'); add(at(cyl(.035, .035, 3.2, 6), x + s * .1, y - 1.6, z + .5), '#5d605a'); }
    for (const [x, z, s, cs] of [[-18, -26, 1, ['#3c1a14', '#5a564c']], [-18, -33, 1, ['#1c3a34', '#5a564c']], [19, -26, -1, ['#4a3c1e', '#5a564c']], [19, -33.5, -1, ['#3c1712', '#5a564c']]]) for (let i = 0; i < 10; i++) add(at(box(1.5, .05, .42), x + s * .72, 3.55, z - i * .42 + 1.9, 0, 0, -s * .38), cs[i % 2], .05);
    for (let i = 0; i < 6; i++) { const y0 = 4.4; for (const [x, s] of [[-18, 1], [19, -1]]) add(at(cyl(.07, .07, 26, 6), x + s * .1, 17, -23.4 - i * 2.4), i % 2 ? '#4f5450' : '#646a64'); }
    for (const [x, z] of [[-3.4, -11.5], [5.2, -21], [-6, -26]]) { add(at(cyl(.62, .62, .03, 28), x, .012, z), '#3a4140'); add(at(new THREE.TorusGeometry(.5, .025, 5, 28), x, .03, z, 1.57), '#59615e'); for (let k = -2; k < 3; k++) add(at(box(.9 - Math.abs(k) * .13, .02, .05), x, .035, z + k * .17), '#59615e'); }
    // 护栏、散落的伞与路锥
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = s * (12.8 + i * 0), z = -30 - i * 2.2; add(at(box(.08, .9, .08), x, .45, z), '#a9aba2'); add(at(box(.07, .07, 2.2), x, .85, z - 1.1), '#a9aba2'); add(at(box(.07, .07, 2.2), x, .5, z - 1.1), '#a9aba2'); }
    for (const [x, z] of [[-7.4, -8], [7.8, -7.4], [8.6, -20], [-8.8, -30]]) { const g = merge([paint(at(cyl(.04, .24, .72, 14), 0, .38, 0), '#7a3318'), paint(at(cyl(.11, .15, .15, 14), 0, .45, 0), '#8b877c'), paint(at(box(.52, .05, .52), 0, .03, 0), '#5a2614')]); at(g, 0, 0, 0, x > 8 ? 1.5 : 0, rnd(6), 0); at(g, x, x > 8 ? .24 : 0, z); p.push(g); }
    for (const [x, z, r, k] of [[-19.4, -22.55, 0, 0], [20.5, -22.55, 0, 1], [21.62, -22.55, 0, 2], [-8.6, -48.4, 0, 2]]) { p.push(Street.vend(this.root, x, z, r, k)); if (k < 2) this.lights.push({ p: [x, 1.35, z + 1.1], c: [.68, .87, .95], k: .20, cone: 0, f: k ? 3 : 0, h: 3.4 }); } this.lights.push({ p: [-8.6, 1.35, -47.3], c: [.58, .74, .80], k: .20, cone: 0, f: 0, h: 3.2 }); const cm = solid(0, .8); cm.side = THREE.DoubleSide; cm.uniforms.uFold.value = 1; this.solidM = cm; this.root.add(new THREE.Mesh(merge(p), cm)); this.trim = null;
  }
  /* 弃车、垃圾袋、瓦砾、路障：这条街是匆忙逃空的 */
  wrecks(p) {
    const car = (x, z, ry, col, o = {}) => { const g = Street.car(col, o); if (o.roll) at(g, 0, .80, 0, 0, 0, o.roll); p.push(at(g, x, 0, z, 0, ry)); };
    car(-8.8, -14.2, .62, '#23292d', { door: 1 }); car(8.9, -18.5, -2.5, '#4a1613'); car(-10.4, -27, -.18, '#8f908a', { roll: 1.62 }); car(6.4, -33, 1.9, '#1b2b3a', { door: 1 }); car(-4.55, -38, .20, '#a7a69c', { lit: 2 }); car(11.2, -41, .05, '#2c2e2e', { hood: 1 }); car(2.6, -56, .3, '#3a2a22');
    const blob = (r, sq, col) => { const g = new THREE.IcosahedronGeometry(r, 2), a = g.attributes.position, s = rnd(50); for (let i = 0; i < a.count; i++) { const v = V3(a.getX(i), a.getY(i), a.getZ(i)), n = 1 + .26 * Math.sin(v.x * 7 / r * .4 + s) * Math.cos(v.y * 9 / r * .4 + s * 2) + .12 * Math.sin(v.z * 19 / r * .4 + s); v.multiplyScalar(n); a.setXYZ(i, v.x, Math.max(-r * .55, v.y * sq), v.z); } g.computeVertexNormals(); return paint(g, col); };
    for (const [x, z, n] of [[-11.2, -8.5, 6], [11.4, -11, 5], [-11.6, -20, 5], [10.9, -25.5, 6], [-6, -31, 3]]) for (let i = 0; i < n; i++) { const r = rnd(.24, .42); p.push(at(blob(r, .8, ['#0b0d0e', '#101315', '#1a1b17'][i % 3]), x + rnd(-1, 1), r * .5, z + rnd(-1.1, 1.1), 0, rnd(6))); }
    for (const [x, z, n, w] of [[4.2, -15.5, 16, 1.6], [-4.4, -22.5, 20, 2], [9.6, -9.2, 12, 1.2], [-1, -34, 18, 2.4]]) for (let i = 0; i < n; i++) { const r = rnd(.05, .24); const st = new THREE.IcosahedronGeometry(r, r > .15 ? 2 : 1), A = st.attributes.position, q = rnd(9); for (let k = 0; k < A.count; k++) { const x = A.getX(k) / r, y = A.getY(k) / r, z = A.getZ(k) / r, n = .62 + .34 * noise1((x * 2.1 + y * 1.3 + z * 1.7) * 1.5 + q) + .16 * noise1((x * 4 - y * 5 + z * 3) * 1.6 + q); A.setXYZ(k, x * n * r * 1.15, y * n * r * .72, z * n * r); } st.computeVertexNormals(); p.push(at(paint(st, ['#7b7c75', '#8a867c', '#66675f'][i % 3]), x + rnd(-w, w), r * .5, z + rnd(-w, w) * .8, rnd(3), rnd(3), 0)); }
    for (let i = 0; i < 70; i++) { const g = new THREE.PlaneGeometry(rnd(.14, .34), rnd(.2, .42), 3, 3), a = g.attributes.position; for (let k = 0; k < a.count; k++) a.setZ(k, rnd(.05)); g.rotateX(-Math.PI / 2); g.computeVertexNormals(); p.push(paint(at(g, rnd(-12, 12), .025, -rnd(3, 40), 0, rnd(6)), ['#6b675c', '#57554d', '#7a7364'][i % 3])); } // 湿透的传单
    for (const [x, z, ry] of [[-5.0, -29.6, .1], [-7.7, -30.1, -.15], [5.6, -29.4, .3]]) { const G = [paint(at(box(2.5, .24, .05), 0, .98, 0), '#6f6a5c'), paint(at(box(2.5, .24, .05), 0, .58, 0), '#6f6a5c')]; for (let k = -2; k <= 2; k++) for (const y of [.58, .98]) G.push(paint(at(box(.26, .24, .056), k * .5, y, 0, 0, 0, 0), '#3e1510')); for (const s of [-1, 1]) for (const q of [-1, 1]) G.push(paint(at(box(.05, 1.25, .05), s * 1.05, .58, q * .22, q * .33), '#33383a')); p.push(at(merge(G), x, 0, z, 0, ry)); }
  }
  /* 空气感：路灯光束、贴地雾、井盖蒸汽、雨滴溅花 */
  air() {
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }, put = (g, m, o, r) => { const h = new THREE.Mesh(g, m); h.frustumCulled = false; h.renderOrder = o; h.layers.set(1); (r ? this.root : this.scene).add(h); return h; }; this.airPut = put; this.airAdd = add;
    const cones = []; for (const [x, z, s] of [[-12.6, -24, 1], [12.6, -24, -1], [-9, -52, 1], [9.5, -52, -1]]) { const g = new THREE.CylinderGeometry(.35, 3.1, 7.8, 32, 1, true); g.translate(x + s * 2.6, 3.95, z); cones.push(g); }
    this.coneM = mat({ ...add, vertexShader: `varying vec3 vW,vN,vC;varying vec2 vU;void main(){vU=uv;vN=mat3(modelMatrix)*normal;vC=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `varying vec3 vW,vN,vC;varying vec2 vU;void main(){vec3 v=normalize(cameraPosition-vW);float e=pow(abs(dot(normalize(vN),normalize(vec3(v.x,0.,v.z)))),2.6);float rn=.65+.7*noise(vec2(vU.x*60.,vW.y*1.3+uRainT*13.));gl_FragColor=vec4(vec3(1.,.50,.19)*e*pow(vU.y,2.0)*.13*rn*(vC.x<0.?uLf.x:uLf.y)*(1.+.4*uLit)*(1.-dkK(vW))*(1.-domIn(vW))*(1.-uDrain)*(1.-uGloom)*smoothstep(1.2,5.,length(vW.xz)),1.);}` }); put(merge(cones), this.coneM, 4, 1);
    const fog = []; for (let i = 0; i < 9; i++) { const g = new THREE.PlaneGeometry(46, 6.5, 36, 6); g.translate(rnd(-7, 7), 2.4, -9 - i * 6.2); fog.push(g); }
    put(merge(fog), mat({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `varying vec3 vW,vL;varying vec2 vU;void main(){vU=uv;vW=position;vec3 tl;vL=airL(position)*.085+TORCH*torchK(position,tl)*.075;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, fragmentShader: `varying vec3 vW,vL;varying vec2 vU;void main(){vec2 cw=toC(vW.xz);float n=fbm(vec2((cw.x+cw.y*.6)*.13+uRainT*.09,vW.y*.36-uRainT*.03+(cw.y-cw.x*.5)*.11));float a=smoothstep(.34,.85,n)*smoothstep(0.,.22,vU.y)*smoothstep(1.,.35,vU.y)*smoothstep(0.,.18,vU.x)*smoothstep(1.,.82,vU.x);if(a<.004)discard;vec3 c=vec3(.016,.021,.025)+vL+uViolet*vec3(.05,.01,.14);c+=flash(vW,vec3(0,0,1))*.035;gl_FragColor=vec4(c,a*mix(.55,.20,uIn)*(1.-domIn(vW)));}` }), 3);
    const st = []; for (const [x, z] of [[-3.4, -11.5], [5.2, -21], [-6, -26]]) { const g = new THREE.PlaneGeometry(2.6, 5), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([x, 2.45, z], i * 3); g.setAttribute('aO', new THREE.BufferAttribute(a, 3)); st.push(g); }
    put(merge(st), mat({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `attribute vec3 aO;varying vec3 vW,vL;varying vec2 vU;void main(){vU=uv;vec3 q=(modelMatrix*vec4(aO,1.)).xyz+position;vW=vec3(q.x,q.y,aO.z);vec3 tl;vL=airL(q)*.30+TORCH*torchK(q,tl)*.16;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`, fragmentShader: `varying vec3 vW,vL;varying vec2 vU;void main(){float w=(vU.x-.5)*2.;float y=vU.y;float sw=w-(noise(vec2(y*2.4-uRainT*.55,vW.z))-.5)*1.1*y;float n=fbm(vec2(sw*1.7+vW.z,y*2.6-uRainT*.85));float a=smoothstep(.36,.8,n)*smoothstep(.18+.8*y,0.,abs(sw))*smoothstep(0.,.07,y)*pow(1.-y,1.3);gl_FragColor=vec4(vec3(.05,.058,.062)+vL+flash(vW,vec3(0,0,1))*.2,a*.75*(1.-(uDomR>.01?1.:0.)));}` }), 4, 1);
    // 车灯光束：穿过雾和雨，照向路口
    { const g = new THREE.CylinderGeometry(3.6, .22, 34, 40, 1, true); g.translate(0, 17, 0); g.rotateX(Math.PI / 2 + .045); g.rotateY(.1995); g.translate(-4.05, .74, -35.7); this.beam = put(g, mat({ ...add, vertexShader: `varying vec3 vW,vN;varying vec2 vU;void main(){vU=uv;vN=mat3(modelMatrix)*normal;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `varying vec3 vW,vN;varying vec2 vU;void main(){vec3 v=normalize(cameraPosition-vW);float e=pow(abs(dot(normalize(vN),v)),2.2),t=vU.y;float n=.55+.9*fbm(vec2(vW.x*.5+uRainT*.25,vW.y*.8+vW.z*.35-uRainT*.1));gl_FragColor=vec4(HEAD*uLf.z*e*n*(.20*exp(-t*3.6)+.018)*smoothstep(1.,.55,t)*smoothstep(.0,.02,t)*smoothstep(2.,9.,length(vW-cameraPosition))*(1.-domIn(vW))*(1.-uDrain)*(1.-uGloom)*(1.-uDark),1.);}` }), 4, 1); }
    // 溅花：极小的一圈水纹和两三粒弹起的水珠，只有被灯照到才看得清
    const N = 1100, g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1), a = new Float32Array(N); for (let i = 0; i < N; i++) a[i] = i + Math.random(); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv); g.setAttribute('aI', new THREE.InstancedBufferAttribute(a, 1)); g.instanceCount = N; this.splash = g;
    put(g, mat({ ...add, vertexShader: `attribute float aI;varying vec2 vU;varying float vT,vS;varying vec3 vW,vL;void main(){vU=uv;float c=uRainT*3.4+h11(aI)*40.;vT=fract(c);float k=floor(c);vec2 r=vec2(h11(aI*1.37+k*.73),h11(aI*2.11+k*1.19));float z=-1.4-pow(r.y,1.5)*30.;vec3 p=vec3((r.x-.5)*(5.-z*1.5),.0,z);float dry=roofed(toC(p.xz),1.);vS=h11(aI*3.3)*(1.-dry);{vec3 tl;vL=vec3(.045,.055,.060)+airL(p)*.45+TORCH*torchK(p,tl)*.55;}float s=(.020+.030*vS)*(1.-dry);p.x+=position.x*s*2.6;p.y+=(position.y+.5)*s*2.6;vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: `varying vec2 vU;varying float vT,vS;varying vec3 vW,vL;void main(){vec2 q=vec2((vU.x-.5)*2.,vU.y);float a=0.;for(int i=0;i<3;i++){float f=(float(i)-1.)*.5+(h11(vS*9.+float(i))-.5)*.7;vec2 o=vec2(f*vT,vT*(1.5-abs(f)*.6)-vT*vT*1.5);a+=smoothstep(.085*(1.-vT)+.02,0.,length((q-o)*vec2(1.,.8)))*.8;}a+=smoothstep(.10,.0,abs(length(q*vec2(1.,6.))-vT*.9))*.30*(1.-vT)+exp(-dot(q*vec2(1.6,3.),q*vec2(1.6,3.))*5.)*.35*(1.-vT)*(1.-vT);gl_FragColor=vec4(vL*a*(1.-vT)*(1.-uFreeze)*(1.-domIn(vW)),1.);}` }), 4);
  }
  ground(q) {
    const g = new THREE.PlaneGeometry(240, 240);
    const r = this.mirror = new THREE.Reflector(g, {
      textureWidth: q, textureHeight: Math.round(q * .6), clipBias: .003, multisample: 0,
      shader: {
        uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uRoad: { value: null }, uPit: { value: 0 } },
        vertexShader: `uniform mat4 textureMatrix;varying vec4 vR;varying vec3 vW;void main(){vR=textureMatrix*vec4(position,1.);vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
        fragmentShader: COMMON + safe(/* glsl */`
        uniform sampler2D tDiffuse,uRoad;uniform float uPit;varying vec4 vR;varying vec3 vW;
        vec2 ripple(vec2 p,float t){ // 雨点溅起的涟漪
          vec2 s=vec2(0.);for(int k=0;k<2;k++){vec2 q=p*(1.+float(k)*.63)+float(k)*5.3,i=floor(q),f=fract(q)-.5;float o=h21(i+float(k)*9.);float a=fract(t*.95+o);vec2 c=(h22(i+floor(t*.95+o))-.5)*.5;vec2 d=f-c;float l=length(d);s+=d/(l+.001)*sin((l-a*.45)*46.)*exp(-abs(l-a*.45)*24.)*(1.-a);}return s;}
        float bars(float x,float w){float f=abs(fract(x)-.5);return smoothstep(w+.015,w-.015,f);}
        void main(){
          vec2 p=toC(vW.xz);if(uPit>.5&&uDomR<.01&&uGloom<.3&&p.x>3.53&&p.x<10.9&&p.y>118.&&p.y<175.)discard;float d=distance(vW,cameraPosition),near=exp(-d*.045),dry=roofed(p,1.);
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
          float walk=max(smoothstep(12.9,13.1,abs(p.x))*step(-60.,p.y),step(10.6,p.y)),arc=inR(p,vec4(-5.2,5.2,11.4,62.)),hall=inR(p,vec4(-9.6,9.6,94.,118.4)),plat=step(118.4,p.y),lane=laneK(p),flt=flatK(p);walk*=1.-lane;
          float tile=min(abs(fract(p.x*1.1)-.5),abs(fract(p.y*1.1)-.5));float tv=0.;
          if(arc>.5){vec2 b=vec2(p.x*3.2,p.y*6.4);b.x+=step(1.,mod(b.y,2.))*.5;vec2 bi=floor(b),bf=fract(b);tile=min(min(bf.x,1.-bf.x)*.31,min(bf.y,1.-bf.y)*.156)*1.6;tv=h21(bi)-.5;}
          else if(hall>.5){vec2 b=p/.45,bi=floor(b),bf=fract(b);tile=min(min(bf.x,1.-bf.x),min(bf.y,1.-bf.y))*.9;tv=(h21(bi)-.5)*.5;}
          else if(flt>.5){vec2 b=p/.305,bi=floor(b),bf=fract(b);tile=min(min(bf.x,1.-bf.x),min(bf.y,1.-bf.y))*.75;tv=(h21(bi)-.5)*.55+(mod(bi.x+bi.y,2.)-.5)*.75;}
          else if(plat>.5){vec2 b=p/vec2(1.2,1.2),bf=fract(b);tile=min(min(bf.x,1.-bf.x),min(bf.y,1.-bf.y))*1.6;tv=(h21(floor(b))-.5)*.3;}
          vec3 t1=texture2D(uRoad,p/2.6).rgb,t2=texture2D(uRoad,mat2(.8,.6,-.6,.8)*p/6.1+.37).rgb;float ag=t1.z*.62+t2.z*.38;vec2 mn=((t1.xy-.5)*1.3+(t2.xy-.5)*.7);
          float macro=fbm(p*.33+3.),wet=smoothstep(.40,.60,macro+(.5-ag)*.10)*(1.-dry*mix(.80,.45,smoothstep(.45,.7,macro)));wet=max(wet,arc*.18);if(lane>.5)wet=max(wet,smoothstep(.40,.66,noise(p*vec2(.9,.7)+3.)*.7+noise(p*3.1)*.3)*(1.-dry)*.95);                                          // 低洼处积水，石子露出水面
          float ck=smoothstep(.022,.0,abs(noise(p*.62+noise(p*2.6)*.35+ag*.06)-.5))*smoothstep(34.,6.,d),pt=smoothstep(.60,.615,fbm(p*.21+17.));
          vec3 base=vec3(.092,.094,.096)*ag*ag*2.6*(.55+.75*fbm(p*.9));base*=mix(1.,.58,pt)*(1.-.8*ck);
          base=mix(base,vec3(.115,.112,.104)*(.35+.9*ag)*(.30+.70*smoothstep(.012,.035,tile))*(1.+tv*.9)*mix(vec3(1.),arc>.5?mix(vec3(1.10,.80,.66),vec3(.72,.74,.76),step(1.6,abs(p.x))):hall>.5?vec3(1.30,1.28,1.20):flt>.5?vec3(.92,.80,.58):vec3(1.),max(max(arc,hall),flt)),walk);if(lane>.5)base*=.80+.35*fbm(p*1.7+5.);if(plat>.5){float yl=step(2.45,p.x)*step(p.x,2.85),bd=smoothstep(.20,.12,length(fract(p*9.)-.5));base=mix(base,vec3(.42,.30,.035)*(.55+.45*bd)*(.5+.6*ag),yl);base=mix(base,vec3(.40)*(.4+.6*ag),step(3.35,p.x)*step(p.x,3.52));}if(z>0.){z*=smoothstep(.20,.46,ag+.25*fbm(p*2.3));base=mix(base,vec3(.42,.415,.385)*(.50+.55*ag)*(.6+.6*macro),z);}base*=mix(1.,.52,wet*(1.-z*.5));
          float bl=smoothstep(.655,.70,fbm(p*.42+31.)+.10*noise(p*5.))*smoothstep(1.5,5.,length(p));
          {vec2 a0=vec2(-2.6,-8.6),b0=vec2(3.6,-20.),ab=b0-a0;float h=clamp(dot(p-a0,ab)/dot(ab,ab),0.,1.);vec2 o=p-a0-ab*h;float w=dot(o,vec2(-ab.y,ab.x))/length(ab)+.35*sin(h*7.);float s1=smoothstep(.40,.10,abs(w))*smoothstep(.36,.62,noise(vec2(w*14.,h*5.))*.6+noise(p*3.)*.5)*step(.001,h)*step(h,.999)*(.45+.55*smoothstep(1.,.2,h));bl=max(bl,s1*.95);} // 有人被拖走了
          base=mix(base,vec3(.042,.0035,.0025)*(.6+.6*ag),bl*.88);wet=max(wet,bl*.75);
          vec2 rp=ripple(p*2.1,uRainT)*near*(1.-uFreeze)*(1.-dry);
          vec2 n=rp*.55*(.35+.65*wet)+mn*(1.-wet)*mix(1.1,.16,hall)*smoothstep(40.,8.,d)+(vec2(noise(p*1.7),noise(p*1.7+9.))-.5)*.05;
          vec3 v=normalize(cameraPosition-vW);float cv=max(v.y,0.),fw=.03+.97*pow(1.-cv,5.),fd=mix(.018,.055,hall)+mix(.40,.70,hall)*pow(1.-cv,4.),fr=mix(fd,fw,wet);
          // 倒影：积水里清楚，粗糙处被拉成长长的光条
          vec3 r=vec3(0.);float jt=h21(gl_FragCoord.xy+fract(uTime)*47.),sp=mix(mix(.105,.028,hall),.010,wet);for(int i=0;i<6;i++){float o=(float(i)+jt)/6.;o=(o-.32)*sp*(.35+1.3*o);vec4 u2=vR;u2.xy+=(n*vec2(.045,.11)*(.35+near)+vec2((h21(vec2(float(i),jt))-.5)*sp*.10,-o))*vR.w;r+=min(texture2DProj(tDiffuse,u2).rgb,vec3(6.));}r*=.1667;
          vec3 nn=normalize(vec3(n.x,1.,n.y));vec3 L0=AMB(nn)*1.15+street(vW,nn);
          vec3 c=base*(L0+torch(vW,normalize(vec3(n.x*.6,1.,n.y*.6)))*2.1)+base*flash(vW,vec3(0,1,0))*2.4;
          c+=r*fr*(1.-z*.3)*1.25;{vec3 tl;float tk=torchK(vW,tl);float hh=max(dot(nn,normalize(tl+v)),0.);c+=TORCH*tk*(pow(hh,110.)*wet*1.5+pow(hh,22.)*.10*(1.-wet));}
          {vec2 nl=rp*.45+mn*.10*(1.-wet)+(vec2(noise(p*2.3),noise(p*2.3+9.))-.5)*.16;vec3 rr=reflect(-v,normalize(vec3(nl.x,1.,nl.y*1.5)));rr.y*=.55;c+=envR(vW,normalize(rr),mix(9.,46.,wet))*fr*.62*(1.-walk*.3);}
          c+=(abs(rp.x)+abs(rp.y))*(.010+.05*dot(L0,vec3(.33)))*vec3(.9,1.,1.);
          c+=uViolet*base*vec3(.5,.08,1.2);
          float dm=domIn(vW);
          if(dm>0.){ // 归墟：路面是一面映着星河的黑水，斑马线化作光的台阶伸向远方
            float rr=length(p);float t1=uTime*.55;vec2 dir=p/(rr+.01);
            float rg=0.;for(int i=0;i<3;i++){float f=fract(t1*.32+float(i)/3.);rg+=sin((rr-f*46.)*2.6)*exp(-abs(rr-f*46.)*.75)*(1.-f);}
            vec4 q=vR;q.xy+=(dir*rg*.0035+(vec2(noise(p*.8+uTime*.15),noise(p*.8+9.-uTime*.15))-.5)*.0022)*q.w;
            vec3 m=vec3(0.);float jt=h21(gl_FragCoord.xy+fract(uTime)*61.);for(int i=0;i<7;i++){vec4 q2=q;float o=(float(i)+jt-3.5);q2.xy+=vec2(sin(o*2.4)*.0011,o*.0030)*q.w;m+=min(texture2DProj(tDiffuse,q2).rgb,vec3(3.));}m/=7.;
            float s=bars((p.y+uTime*.55)/3.2,.21)*smoothstep(6.4,6.1,abs(p.x))*exp(-d*.024);
            float ed=(smoothstep(.29,.21,abs(abs(fract((p.y+uTime*.55)/3.2)-.5)-.21)*3.2))*smoothstep(6.4,6.1,abs(p.x))*exp(-d*.02);
            vec3 pap=VOID+m*(.26+.62*fr)+s*vec3(.0035,.0030,.0025)+ed*vec3(.42,.25,.095)*.12*(.7+.3*sin(p.y*.4-uTime*2.));
            pap+=abs(rg)*vec3(.022);pap+=flash(vW,vec3(0,1,0))*.05;
            c=mix(c,pap,dm);c+=mix(vec3(1.1),vec3(.55),fbm(p*.7))*exp(-abs(rr-uDomR)*.8)*2.*smoothstep(1.,9.,uDomR);
            gl_FragColor=vec4(c,1.);if(dm>.995)return;
          }
          gl_FragColor=vec4(world(c,vW,0.),1.);
        }`)
      }
    });
    for (const k in G) r.material.uniforms[k] = G[k]; r.material.uniforms.uRoad = Street.U.uRoad;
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
      vertexShader: `attribute vec4 aP;varying vec2 vU;varying vec3 vW,vL;varying float vA;void main(){
        vU=uv;float fall=uRainT*(15.+aP.w*6.);vec3 c=aP.xyz;vec2 ct=uPl.xy+vec2(-uPl.w,-uPl.z)*19.,cc=mod(aP.xz-ct,46.)-23.+ct,lo=cc-uPl.xy;c.xz=vec2(uPl.z*lo.x-uPl.w*lo.y,uPl.w*lo.x+uPl.z*lo.y);c.y=mod(aP.y-fall,20.);float dry=roofed(cc,c.y)*(1.-uFreeze);c.x+=(c.y-10.)*.045*(1.-uFreeze);
        c.y+=uFreeze*sin(uTime*.8+aP.w*40.)*.05;
        vec3 v=c-cameraPosition;vec3 rt=normalize(cross(v,vec3(0,1,0)));vec3 up=normalize(mix(vec3(.045,1.,0.),cross(rt,normalize(v)),uFreeze));
        float s=.032+.036*aP.w;/*近处的雨丝不要糊成一道白*/float w=mix(max(.0065,length(v)*.00085),s,uFreeze),h=mix(.55+aP.w*.35,s*1.22,uFreeze);
        vec3 p=c+rt*position.x*w*2.+up*position.y*h*2.;vW=p;vA=smoothstep(2.6,10.,length(v))*(1.-dry);{vec3 tl;vL=airL(c)*.42+TORCH*torchK(c,tl)*.32;}gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec2 vU;varying vec3 vW,vL;varying float vA;void main(){vec2 q=clamp(vU*2.-1.,-1.,1.);
        float st=max(0.,1.-abs(q.x))*smoothstep(0.,.5,vU.y)*smoothstep(1.,.9,vU.y)*.34;
        vec3 sc=vec3(.050,.060,.066)+vL+uViolet*vec3(.8,-.2,1.6)+flash(vW,vec3(0,0,1))*.8;
        float r=length(q);float body=smoothstep(1.,.86,r);
        float rim=smoothstep(.45,.95,r);vec3 dc=vec3(.01,.03,.04)+rim*mix(vec3(.55,.32,.13),vec3(.80,.78,.76),vU.y)*.55+smoothstep(.32,.1,length(q-vec2(-.34,.36)))*2.4+smoothstep(.5,.15,length(q-vec2(.3,-.42)))*vec3(.40,.24,.10);
        gl_FragColor=vec4(mix(sc,dc,uFreeze),mix(st,body*(.25+.75*max(rim,smoothstep(.4,.1,length(q-vec2(-.34,.36))))),uFreeze)*vA*(1.-.86*domIn(vW)));}`
    });
    const r = this.rainMesh = new THREE.Mesh(g, m); r.frustumCulled = false; r.renderOrder = 5; this.scene.add(r); r.layers.set(1); // 倒影里不画雨
  }
  update(t) {
    this.vg.visible = this.vA.value > .01; if (this.vg.visible) { this.starTrain.material.uniforms.uX.value = this.trainX || 0; const A = smooth(.35, .8, this.vA.value); const Z = 1 - this.vC.value; for (const o of this.towers) { const u = o.userData, k = (u.p + t * .045) % 1, R = lerp(92, 11, Math.pow(k, .7)) * u.w, a = u.a - k * 6.5; o.position.set(Math.cos(a) * R, 32.7 + Math.sin(a) * R * .8, -101 + 12 * (1 - k)); o.rotation.set(u.r * .6 + t * .12, t * .1 + u.a, a + 1.57); const z = Z * A * Math.min(1, k * 7) * (1 - .86 * Math.pow(k, 2)); o.scale.set(z * (1 - .5 * k) + .001, z * (1 + 1.1 * k * k) + .001, z + .001); } }
    const dom = G.uDomR.value > 12, on = t % 1.5 < .75; // 停电后只剩黄灯在闪
    for (const [l, i] of this.lamps) l.material.uniforms.uHit.value = 0, this.lampE(l, dom ? (i === 2 ? 14 : .2) : i === 1 && on ? 11 : 0); { const n = (a, b) => { const s = Math.sin(Math.floor(t * a) * 12.9898 + b) * 43758.5453; return s - Math.floor(s); }, F = G.uLf.value, c = t % 11; F.x = .96 + .04 * Math.sin(t * 37); F.y = c < 1.5 ? (n(17, 1) > .45 ? 1 : .12) : c < 2.4 ? .05 : 1; F.z = t % 7.3 < .5 ? (n(22, 5) > .5 ? 1 : .2) : .95 + .05 * n(30, 3); F.w = n(13, 9) > .16 || t % 5 > 1.6 ? 1 : .25; }
    if ((this.ef = (this.ef || 0) + 1) % 4 === 0 && G.uDomR.value < 1 && G.uGloom.value < .5) this.drawEye(t);
  }
  lampE(l, e) { if (l.userData.e === e) return; l.userData.e = e; const a = l.geometry.attributes.aC; for (let i = 0; i < a.count; i++) a.setW(i, e); a.needsUpdate = true; }
}
