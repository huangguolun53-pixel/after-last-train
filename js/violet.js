/* 紫雨。五拍：抽丝（霓虹被抽成细线，流向交叠的指尖）→ 升线 → 静（倒悬的水面在头顶铺开）→ 落（丝雨由近及远扫过整条街）→ 归（光点升回水面）。
   只用细线、细环和留白，不用闪电与爆炸 */
class VioletRain {
  constructor(scene, city) {
    this.u = { uT: { value: -9 }, uTip: { value: V3() }, uTop: { value: V3(0, 11.5, -27) }, uR: { value: 21 } }; this.city = city; this.m = [];
    const add = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending };
    const mk = (g, vs, fs, o = 7, up = 1) => { const m = new THREE.Mesh(g, mat({ ...add, uniforms: this.u, vertexShader: 'uniform float uT,uR;uniform vec3 uTip,uTop;const float T1=.95,V=50.;' + vs, fragmentShader: 'uniform float uT,uR;uniform vec3 uTip,uTop;const float T1=.95,V=50.;' + fs })); m.frustumCulled = false; m.visible = false; m.renderOrder = o; if (up) m.layers.set(1); scene.add(m); this.m.push(m); return m; };
    // 细带：始终面向镜头，宽度按屏幕像素算，远近都是一根细线
    const strip = (n, N, attrs) => { const g = new THREE.InstancedBufferGeometry(), p = [], id = []; for (let i = 0; i <= n; i++) { p.push(i / n, -1, 0, i / n, 1, 0); if (i < n) id.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); for (const k in attrs) g.setAttribute(k, new THREE.InstancedBufferAttribute(attrs[k], attrs[k].length / N)); g.instanceCount = N; return g; };
    const SIDE = `vec3 sideOf(vec3 a,vec3 b){vec3 d=b-a;return normalize(cross(d,cameraPosition-a)+1e-6);}`;

    /* 1. 抽丝：从招牌到指尖，颜色由霓虹本色渐变成紫 */
    const N1 = 36, S1 = new Float32Array(N1 * 4), S = city.signs; for (let i = 0; i < N1; i++) { const s = S[Math.floor(i * 7.3) % S.length]; S1.set([s.x + rnd(-1, 1), s.y + rnd(-2, 2), s.z + .6, Math.random()], i * 4); }
    mk(strip(56, N1, { aS: S1 }), SIDE + `attribute vec4 aS;varying float vK,vY,vSd,vD;
      vec3 P(float u){float s=aS.w;vec3 a=aS.xyz,b=uTip,m=mix(a,b,.62)+vec3(sin(s*40.)*3.2,2.2+3.*fract(s*7.),-1.5);vec3 p=mix(mix(a,m,u),mix(m,b,u),u);float R=.9*pow(1.-u,1.6)*smoothstep(0.,.2,u)+.030*smoothstep(1.,.93,u)*smoothstep(.6,.95,u);float an=u*17.+s*6.283-uT*5.;return p+vec3(cos(an),sin(an),0.)*R;}
      void main(){float u=1.-pow(1.-position.x,2.4);vK=u;vY=position.y;vSd=aS.w;vec3 p=P(u),q=P(min(u+.004,1.));float D=distance(p,cameraPosition);vD=D;p+=sideOf(p,q+1e-4)*position.y*(D*.0021+.0004);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      `varying float vK,vY,vSd,vD;void main(){float t=uT*1.45-vSd*.42,h=smoothstep(0.,1.,t)*1.12;float body=smoothstep(h,h-.03,vK)*smoothstep(h-1.15,h-.25,vK+.12);float end=1.-smoothstep(.74,.92,uT);
      float bead=pow(.5+.5*sin(vK*34.-uT*26.+vSd*40.),10.);vec3 n=vSd<.45?vec3(1.,.20,.10):vSd<.75?vec3(.10,.85,.62):vec3(1.,.62,.22);vec3 c=mix(n,vec3(.52,.20,1.),smoothstep(.15,.62,vK));c=mix(c,vec3(.86,.72,1.),smoothstep(.75,1.,vK)*.55);
      float a=pow(1.-abs(vY),1.3);gl_FragColor=vec4(c*a*body*end*(.55+2.6*bead+1.3*exp(-abs(vK-h)*30.)),1.);}`, 9);

    /* 2. 指尖：两只互相穿过的细环，像交叠的两根手指 */
    const rg = new THREE.TorusGeometry(1, .017, 8, 120), G2 = new THREE.InstancedBufferGeometry(); G2.index = rg.index; G2.setAttribute('position', rg.attributes.position); G2.setAttribute('uv', rg.attributes.uv); G2.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array([0, 1, 2, 3]), 1)); G2.instanceCount = 4;
    mk(G2, `attribute float aI;varying vec2 vU;varying float vI;mat3 rot(vec3 a){vec3 c=cos(a),s=sin(a);return mat3(c.y*c.z,c.y*s.z,-s.y,s.x*s.y*c.z-c.x*s.z,s.x*s.y*s.z+c.x*c.z,s.x*c.y,c.x*s.y*c.z+s.x*s.z,c.x*s.y*s.z-s.x*c.z,c.x*c.y);}
      void main(){vU=uv;vI=aI;float g=smoothstep(.12,.7,uT),b=smoothstep(.74,.92,uT);float R=(.030+.012*aI)*g*(1.+b*1.5);vec3 a=vec3(1.1+aI*.8,aI*1.57+.4,aI*.6)+uT*vec3(2.6,-3.4,1.7)*(1.-.18*aI)*(1.+uT*1.4);vec3 p=uTip+rot(a)*(position*R);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      `varying vec2 vU;varying float vI;void main(){float b=smoothstep(.74,.95,uT);float run=pow(.5+.5*sin(vU.x*6.283+uT*(9.+vI*2.)),3.);vec3 c=mix(vec3(.45,.16,1.),vec3(.95,.86,1.),run);gl_FragColor=vec4(c*(.7+2.4*run)*smoothstep(.08,.3,uT)*(1.-b)*.8,1.);}`, 11);

    /* 3. 升线：一根光从指尖直抵水面 */
    mk(strip(40, 1, { aS: new Float32Array(4) }), SIDE + `varying float vK,vY;void main(){vK=position.x;vY=position.y;vec3 a=uTip,b=uTop,m=vec3(mix(a.x,b.x,.5),b.y*.98,mix(a.z,b.z,.35));float u=vK;vec3 p=mix(mix(a,m,u),mix(m,b,u),u),q=mix(mix(a,m,u+.01),mix(m,b,u+.01),u+.01);float D=distance(p,cameraPosition);p+=sideOf(p,q)*position.y*(D*.006+.0008);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      `varying float vK,vY;void main(){float h=smoothstep(.66,.84,uT)*1.1,e=1.-smoothstep(.86,1.12,uT);float y=abs(vY);float l=exp(-y*y*90.)*3.4+exp(-y*4.)*(1.-y)*.35;gl_FragColor=vec4(mix(vec3(.50,.20,1.),vec3(.95,.88,1.),exp(-y*y*60.))*l*smoothstep(h,h-.05,vK)*smoothstep(h-1.3,h-.1,vK+.25)*e*step(.66,uT),1.);}`, 11);

    /* 4. 倒悬的水面：头顶一整片涟漪，从落点向外荡开，环与环互相干涉 */
    const sky = mk(new THREE.PlaneGeometry(2, 2, 1, 1), `varying vec2 vP;varying vec3 vW;void main(){vP=position.xy;vec3 p=uTop+vec3(position.x,0.,-position.y)*uR;vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      `varying vec2 vP;varying vec3 vW;
      float rip(vec2 p,vec2 c,float t,float gap,float px){float d=length(p-c),f=t*.60,s=(f-d)/gap;if(s<0.||t<=0.)return 0.;float w=max(.0042,px*1.15);return smoothstep(w,0.,abs(fract(s)-.5)*gap)*exp(-floor(s)*.42)*(1.-smoothstep(.45,1.25,f))*min(1.,.006/px+.15);}
      void main(){float r=length(vP);if(r>1.)discard;float t=max(uT-.78,0.),op=smoothstep(0.,.5,t*2.6-r*.6),out_=1.-smoothstep(1.9,3.1,uT);
        vec2 w=vP+.010*vec2(noise(vP*6.+uT*1.3)-.5,noise(vP*6.-uT+4.)-.5);float px=length(fwidth(vP))*.7;
        float l=rip(w,vec2(0.),t*2.1,.062,px)*1.5;for(int i=0;i<9;i++){float s=float(i),q=fract(t*.55+h11(s+1.));float n=floor(t*.55+h11(s+1.));vec2 c=vec2(sin(s*2.4+1.+n*2.1),cos(s*3.7+n*1.3))*(.22+.62*h11(s+3.+n));l+=rip(w,c,min(q*1.3,t),.040,px)*.62*(1.-q);}
        vec3 ir=.5+.5*cos(6.283*(vec3(.0,.33,.62)+r*1.3+uT*.12));vec3 v=mix(vec3(.80,.66,1.),vec3(.80,.66,1.)*(.55+.9*ir),.35);
        float n1=fbm(vP*2.6+uT*.13),body=.05+.36*pow(n1,2.);
        gl_FragColor=vec4((vec3(.17,.05,.60)*body*1.5+v*l*1.25)*op*out_*smoothstep(1.,.5,r),1.);}`, 5, 0);

    /* 5. 丝雨 */
    const N5 = 1150, S5 = new Float32Array(N5 * 4); for (let i = 0; i < N5; i++) { const z = -2.5 - Math.pow(Math.random(), 1.15) * 56; S5.set([rnd(-1, 1) * (5 + -z * .3), z, Math.random(), Math.random()], i * 4); }
    mk(strip(1, N5, { aS: S5 }), SIDE + `attribute vec4 aS;varying float vK,vY,vA,vSd,vF;void main(){vF=mix(1.,.28,smoothstep(12.,52.,-aS.y));vK=position.x;vY=position.y;vSd=aS.w;float t0=T1-aS.y/V-aS.z*.10,t=uT-t0,H=13.4;float v=46.+18.*aS.w,c=t*v-aS.z*9.;float y=H-mod(c,H+5.);float L=2.2+3.2*aS.w;float on=step(0.,c)*(1.-smoothstep(.75+aS.z*.5,1.25+aS.z*.7,t));vA=on*smoothstep(H+.3,H-2.,y);
      vec3 a=vec3(aS.x,y,aS.y),b=a+vec3(0.,L,0.);b.y=min(b.y,H);a.y=max(a.y,.02);b.y=max(b.y,a.y);vec3 p=mix(a,b,position.x);float D=distance(p,cameraPosition);p+=sideOf(a,a+vec3(0.,1.,0.))*position.y*(D*.0013+.0035)*step(.001,vA);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      `varying float vK,vY,vA,vSd,vF;void main(){if(vA<=.001)discard;float a=pow(1.-abs(vY),1.2),hd=exp(-vK*7.);vec3 c=mix(vec3(.34,.10,.95),vec3(.96,.90,1.),hd);c=mix(c,c*vec3(1.25,.72,.95),step(.86,vSd));gl_FragColor=vec4(c*a*vA*(hd*2.4+pow(1.-vK,1.6)*.6)*vF,1.);}`, 8);

    /* 6. 光柱：每只怪物一道，先是一根发丝，铺开，再收回成发丝 */
    this.aF = new Float32Array(26 * 4); const g6 = strip(1, 26, { aS: this.aF }); this.bF = g6.attributes.aS;
    mk(g6, SIDE + `attribute vec4 aS;varying float vK,vY,vT;void main(){vK=position.x;vY=position.y;vT=uT-aS.z;float t=vT;float w=aS.w*(.06+1.*smoothstep(.0,.13,t)*(1.-smoothstep(.16,.75,t)))*step(-.10,t);vec3 p=vec3(aS.x,mix(.0,13.2,position.x),aS.y);p+=sideOf(vec3(aS.x,1.,aS.y),vec3(aS.x,2.,aS.y))*position.y*w;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      `varying float vK,vY,vT;void main(){float t=vT;if(t<-.10||t>1.)discard;float fall=smoothstep(1.-(t+.10)*11.-.06,1.-(t+.10)*11.,vK),y=vY*vY;float fl=.72+.28*sin(vK*46.-t*70.+sin(vY*9.)*1.5)*exp(-y*3.);float core=exp(-y*190.)*1.7,mid=exp(-y*20.)*.34,body=exp(-y*4.2)*(1.-y)*.15*fl;float e=1.-smoothstep(.45,.95,t);vec3 c=vec3(.92,.84,1.)*core+vec3(.50,.22,1.)*mid+vec3(.26,.07,.90)*body;gl_FragColor=vec4(c*fall*e*(.55+.45*smoothstep(0.,.10,t))*smoothstep(1.,.86,vK),1.);}`, 9);

    /* 7. 细环：光柱上缓缓张开的环、雨丝落地的涟漪 */
    const N7 = this.N7 = 300; this.aH = new Float32Array(N7 * 4); this.aQ = new Float32Array(N7 * 2); const q = new THREE.PlaneGeometry(2, 2); q.rotateX(-Math.PI / 2); const g7 = new THREE.InstancedBufferGeometry(); g7.index = q.index; g7.setAttribute('position', q.attributes.position); g7.setAttribute('aH', this.bH = new THREE.InstancedBufferAttribute(this.aH, 4)); g7.setAttribute('aQ', this.bQ = new THREE.InstancedBufferAttribute(this.aQ, 2)); g7.instanceCount = N7;
    mk(g7, `attribute vec4 aH;attribute vec2 aQ;varying vec2 vP;varying float vT,vB;void main(){vP=position.xz;vT=(uT-aH.w)/mix(.7,1.15,step(1.5,aQ.x));vB=aQ.y;float on=step(0.,vT)*step(vT,1.);vec3 p=aH.xyz+position*aQ.x*1.1*on;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      `varying vec2 vP;varying float vT,vB;void main(){if(vT<0.||vT>1.)discard;float r=length(vP)*1.1,e=1.-pow(1.-vT,3.),px=fwidth(r)+.0001;float w=max(px*1.1,.010),l=smoothstep(w,0.,abs(r-e))+smoothstep(w,0.,abs(r-e*.72))*.45+smoothstep(w,0.,abs(r-e*.46))*.2;gl_FragColor=vec4(mix(vec3(.45,.16,1.),vec3(.92,.82,1.),1.-vT)*l*min(1.,.012/px+.35)*pow(1.-vT,1.4)*vB,1.);}`, 8);

    /* 8. 地面：一条细亮的雨线推过去，身后留下整片涟漪的微光 */
    mk(new THREE.PlaneGeometry(1, 1), `varying vec3 vW;void main(){vW=vec3(position.x*76.,.035,-1.+(position.y-.5)*78.-39.);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
      `varying vec3 vW;float cells(vec2 p,float t){vec2 i=floor(p),f=fract(p)-.5;float r=h21(i),T=t*1.25+r*7.,k=fract(T);vec2 o=(h22(i+floor(T))-.5)*.4;float d=length(f-o),px=length(fwidth(p))*.7+.0001,e=k*.42;return smoothstep(max(.022,px),0.,abs(d-e))*(1.-k)*(1.-k)*min(1.,.03/px+.1);}
      void main(){float z=-vW.z,f=(uT-T1)*V,d=f-z;if(d<-3.)discard;float fr=exp(-abs(d)*1.4)*1.1+exp(-max(d,0.)*.16)*step(0.,d)*.10;float aft=smoothstep(0.,2.,d)*(1.-smoothstep(1.7,3.4,uT));vec2 p=vW.xz;float c=(cells(p*.62,uT)+cells(p*1.05+7.3,uT+.4)*.7)*aft;float ca=pow(1.-abs(noise(p*.8+uT*.5)-noise(p*.95-uT*.4+9.)),14.)*aft*.10;float sd=exp(-abs(vW.x)*.025);gl_FragColor=vec4((vec3(.62,.36,1.)*fr*(1.-smoothstep(1.9,2.4,uT))+vec3(.60,.34,1.)*c*.9+vec3(.30,.10,.85)*ca)*sd*exp(-z*.012),1.);}`, 2, 0);
  }
  start() { this.u.uT.value = 0; this.m.forEach(m => m.visible = true); this.aF.fill(-99); this.aH.fill(-99); this.bF.needsUpdate = this.bH.needsUpdate = true; this.hi = 0; }
  halo(x, y, z, t, r, b) { const i = this.hi = (this.hi + 1) % this.N7; this.aH.set([x, y, z, t], i * 4); this.aQ.set([r, b], i * 2); }
  // foes: [{p, r, t}]，t 是雨线扫到它的时刻
  fall(foes) {
    foes.slice(0, 26).forEach((f, i) => { this.aF.set([f.p.x, f.p.z, f.t, .34 + f.r * .42], i * 4); for (let k = 0; k < 3; k++) this.halo(f.p.x, .3 + f.p.y * (.35 + k * .75), f.p.z, f.t + .03 + k * .09, f.r * (2.5 - k * .5), 1.5 - k * .3); this.halo(f.p.x, .06, f.p.z, f.t + .02, f.r * 4.2, 1.5); this.halo(f.p.x, .06, f.p.z, f.t + .2, f.r * 6, .8); });
    for (let i = 0; i < 120; i++) { const z = -rnd(3, 48); this.halo(rnd(-1, 1) * (4 + -z * .3), .05, z, .95 - z / 50 + rnd(1), rnd(.3, .9), rnd(.4, 1)); } this.bF.needsUpdate = this.bH.needsUpdate = this.bQ.needsUpdate = true;
  }
  tick(t, tip) { this.u.uT.value = t; if (tip && t < 1.1) this.u.uTip.value.copy(tip); }
  stop() { this.u.uT.value = -9; this.m.forEach(m => m.visible = false); }
}
