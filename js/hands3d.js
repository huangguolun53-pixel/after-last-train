/* 第一人称的双手：25 骨骼蒙皮网格；露指手套 + 皮肤（透光、指节纹、指甲）+ 黄色雨衣袖
   真实手势与鼠标模式共用一套骨架；识别出的招式会向精修姿势靠拢，既跟手又好看 */
const HM3 = (() => {
  const h = self.HANDMESH, u8 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(u8(h.pos).buffer), 3)); g.setAttribute('aJ', new THREE.BufferAttribute(u8(h.j), 4)); g.setAttribute('aWt', new THREE.BufferAttribute(u8(h.w), 4, true)); g.setAttribute('aX', new THREE.BufferAttribute(new Float32Array(u8(h.x).buffer), 4)); g.setAttribute('aN', new THREE.BufferAttribute(new Float32Array(u8(h.nl).buffer), 4)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(u8(h.i).buffer), 1)); g.computeVertexNormals();
  return { g, bind: h.bind.map(p => V3(...p)) };
})();
const CH = [[1, 2, 3, 4], [6, 7, 8, 9], [11, 12, 13, 14], [16, 17, 18, 19], [21, 22, 23, 24]], LM = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [0, 9], [9, 10], [10, 11], [11, 12], [0, 13], [13, 14], [14, 15], [15, 16], [0, 17], [17, 18], [18, 19], [19, 20], [5, 9], [9, 13], [13, 17], [1, 5]];
// f: 四指 [掌指弯曲, 近节, 远节, 侧摆]；t: 拇指三节方向
function pose(f, t) {
  const B = HM3.bind, J = Array(21); J[0] = V3(); let p = B[1].clone(); J[1] = p.clone(); t.forEach((d, k) => { p = p.clone().addScaledVector(V3(...d).normalize(), B[k + 2].distanceTo(B[k + 1])); J[k + 2] = p; });
  f.forEach(([a, b, c, s], i) => { const ch = CH[i + 1]; let q = B[ch[0]].clone(), an = 0; J[LM[i + 1][0]] = q.clone();[a, b, c].forEach((x, k) => { an += x; const L = B[ch[k + 1]].distanceTo(B[ch[k]]); q = q.clone().add(V3(-Math.sin(s) * Math.cos(an), -Math.sin(an), -Math.cos(s) * Math.cos(an)).multiplyScalar(L)); J[LM[i + 1][k + 1]] = q; }); }); return J;
}
const FIST = [[1.32, 1.72, .95, .02], [1.38, 1.7, .9, -.03]], TF = [[-.1, -.62, -.78], [.72, -.42, -.55], [.93, -.1, -.35]];
const POSES = {
  fist: pose([[1.28, 1.74, .95, .03], [1.33, 1.74, .95, .0], ...FIST], TF),
  none: pose([[.42, .5, .3, .1], [.5, .58, .34, .02], [.58, .64, .36, -.06], [.62, .66, .36, -.16]], [[-.5, -.5, -.7], [-.1, -.35, -.93], [.05, -.3, -.95]]),
  point: pose([[.03, .07, .05, .03], [1.22, 1.72, .95, .02], ...FIST], TF),
  palm: pose([[.02,.06,.05,.2],[-.02,.05,.04,.03],[.02,.06,.05,-.13],[.06,.08,.06,-.32]], [[-.78,-.3,-.55],[-.72,-.16,-.68],[-.62,-.1,-.78]]),
  knife: pose([[1.12, 1.46, .80, .03], [1.20, 1.50, .82, .01], [1.26, 1.52, .84, -.01], [1.30, 1.54, .86, -.03]], [[-.16, -.60, -.78], [.52, -.52, -.68], [.80, -.22, -.55]]),
  pray: pose([[.03, .05, .04, .03], [.0, .04, .03, .0], [.02, .05, .04, -.03], [.04, .07, .05, -.075]], [[-.40, -.34, -.85], [-.18, -.10, -.98], [-.06, .02, -1]]),
  cross: pose([[-.03, .30, .16, -.185], [.29, .12, .12, .085], ...FIST], [[-.05, -.62, -.78], [.8, -.38, -.46], [.96, -.05, -.25]])
};
const frame = (o, m, a, b) => { const z = o.clone().sub(m).normalize(), x = b.clone().sub(a); x.addScaledVector(z, -x.dot(z)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, V3().crossVectors(z, x), z)); };
const FBIND = frame(HM3.bind[0], HM3.bind[11], HM3.bind[6], HM3.bind[21]), FAUTH = frame(V3(), POSES.point[9], POSES.point[5], POSES.point[17]);

class HandView {
  constructor(root, side) {
    this.side = side; this.S = side === 'R' ? 1 : -1; this.g = new THREE.Group(); root.add(this.g); this.J = POSES.none.map(p => p.clone()); this.on = 0; this.kick = 0; this.cast = 0; this.q = new THREE.Quaternion(); this.pos = V3(this.S * .3, -.6, -.6); this.vel = V3();
    this.M = [...Array(25)].map(() => new THREE.Matrix4()); this.oc = [...Array(15)].map(() => new THREE.Vector4());
    this.u = { uM: { value: this.M }, uO: { value: this.oc }, uGlow: { value: new THREE.Color(0, 0, 0) }, uTip: { value: V3() }, uTipK: { value: 0 }, uCast: { value: 0 }, uS: { value: this.S } };
    const NM = /* glsl */`uniform mat4 uM[25];attribute vec4 aJ,aWt,aX,aN;varying vec4 vG;varying vec3 vN,vW,vB,vL,vM;varying vec4 vX;uniform float uS;
      void main(){mat4 m=uM[int(aJ.x)]*aWt.x+uM[int(aJ.y)]*aWt.y+uM[int(aJ.z)]*aWt.z+uM[int(aJ.w)]*aWt.w;vec3 p=(m*vec4(position,1.)).xyz;vL=p;vec3 n=normalize(mat3(m)*normal);vM=n;
      p+=n*(.0009*smoothstep(.06,-.02,aN.w)+.0002);vB=position;vX=aX;vG=aN;vec4 w=modelMatrix*vec4(p*vec3(uS,1.,1.),1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*(n*vec3(uS,1.,1.)));gl_Position=projectionMatrix*viewMatrix*w;}`;
    this.mt = mat({ side: this.S < 0 ? THREE.BackSide : THREE.FrontSide, uniforms: this.u, vertexShader: NM, fragmentShader: /* glsl */`
      uniform vec3 uGlow,uTip;uniform float uTipK,uCast,uS;uniform vec4 uO[15];varying vec3 vN,vW,vB,vL,vM;varying vec4 vX,vG;
      float n3(vec3 p){float z=floor(p.z),f=fract(p.z);f=f*f*(3.-2.*f);return mix(noise(p.xy+h11(z)*71.),noise(p.xy+h11(z+1.)*71.),f);}
      float nailMask(vec4 g){ // 圆角的甲面，只在手背一侧
        float v=g.y;float w=mix(.86,1.,smoothstep(0.,.5,v));vec2 q=vec2(abs(g.x)/w,abs(v-.5)*2.);float k=pow(pow(q.x,3.2)+pow(q.y,3.4),.3);return smoothstep(1.03,.95,k)*step(.0,g.z);}
      void main(){
        vec3 n=normalize(vN),v=normalize(cameraPosition-vW);float px=length(fwidth(vB));
        float glove=smoothstep(.035,-.0,vG.w),nail=nailMask(vG)*(1.-glove);
        float dors=smoothstep(-.1,.5,vM.y);
        // ---- 高度场 ----
        float x=vX.y,kn=vX.x;
        float dj=sqrt(-log(clamp(kn,.0005,.9999)))*.75+(n3(vB*130.)-.5)*.075;float crease=(exp(-pow(dj/.030,2.))*.85+exp(-pow((dj-.13)/.026,2.))*.55+exp(-pow((dj-.25)/.024,2.))*.35+exp(-pow((dj-.37)/.022,2.))*.18)*step(.02,kn);
        float skinH=-crease*mix(.45,.85,dors)+n3(vB*820.)*.10*smoothstep(.0007,.0002,px)+n3(vB*150.)*.16;
        float rimN=smoothstep(1.32,1.0,pow(pow(abs(vG.x),3.2)+pow(abs(vG.y-.5)*2.,3.4),.3))*step(0.,vG.z);
        skinH+=(rimN-nail)*.55*smoothstep(1.02,.8,vG.y);                               // 甲沟
        float nailH=.75-.35*vG.x*vG.x;
        vec2 kp=vec2(vB.x*1500.,vB.z*1500.);float knit=mix(.4,(sin(kp.x*1.5)*.5+.5)*(sin(kp.y*1.5)*.5+.5),smoothstep(.0006,.00015,px));
        float rd=1.-abs(n3(vB*vec3(48.,60.,120.)+3.)*2.-1.);float fold=pow(rd,3.)*(.25+.75*kn)*.9+n3(vB*vec3(62.,62.,40.))*.9;
        float hem=smoothstep(-.42,-.38,vG.w);float gloveH=1.1+fold*(1.-hem*.6)+knit*.16*smoothstep(.0008,.0002,px)+hem*.55*smoothstep(.04,-.06,vG.w);
        float sd=vX.z;float seam=exp(-pow((sd-.13)*13.,2.))-exp(-pow(sd*13.,2.));gloveH+=seam*.55;
        float h=mix(mix(skinH,nailH,nail),gloveH,glove);
        vec3 dx=dFdx(vW),dy=dFdy(vW);float hx=clamp(dFdx(h),-.4,.4),hy=clamp(dFdy(h),-.4,.4);vec3 r1=cross(dy,n),r2=cross(n,dx);float det=dot(dx,r1);
        vec3 b=normalize(abs(det)*n-sign(det)*(hx*r1+hy*r2)*mix(.00052,.0009,glove));
        float ao=1.;for(int i=0;i<15;i++){float f=floor(float(i)/3.)+1.;if(abs(f-vX.w)<.5)continue;vec3 d=uO[i].xyz-vL;float q=length(d);ao-=.6*clamp(uO[i].w*uO[i].w/(q*q),0.,1.)*smoothstep(.034,.008,q)*max(dot(vM,d/q)*.8+.35,0.);}
        ao=clamp(ao,.2,1.);ao*=1.-.30*smoothstep(.0,.035,vG.w)*smoothstep(.16,.03,vG.w);  // 手套口压出的阴影
        float k=domIn(cameraPosition+vec3(0.,0.,-1.));
        vec3 L1=normalize(vec3(-.85,.42,.18)),L2=normalize(vec3(.9,.35,-.15)),L3=normalize(vec3(-.12,.93,.36));
        vec3 c1=mix(vec3(1.0,.30,.15),vec3(.42,.43,.47),k),c2=mix(vec3(.12,.62,.50),vec3(.85,.50,.20),k),c3=mix(vec3(.62,.60,.58),vec3(.36,.32,.28),k);
        // ---- 皮肤：红光比蓝光透得更深 ----
        float tipR=smoothstep(.2,1.,vG.y)*step(vG.x,8.);
        vec3 sk=mix(vec3(.70,.39,.29),vec3(.78,.47,.36),n3(vB*60.));sk=mix(sk,vec3(.78,.31,.24),clamp(kn*.42*dors+tipR*.38,0.,.6));sk*=1.-.30*crease*mix(.5,1.,dors);sk=mix(sk,sk*vec3(1.05,.93,.88),1.-dors);
        vec3 nl=mix(vec3(.66,.31,.27),vec3(.74,.39,.34),smoothstep(.1,.8,vG.y));
        float lun=smoothstep(.30,.22,length(vec2(vG.x*.62,vG.y+.02)));nl=mix(nl,vec3(.84,.60,.53),lun*.75);
        nl=mix(nl,vec3(.86,.76,.67),smoothstep(.83,.87,vG.y+.09*vG.x*vG.x));sk=mix(sk,nl,nail);sk*=1.-.62*rimN*(1.-nail)*smoothstep(1.05,.75,vG.y);
        vec3 wrap=vec3(.52,.26,.17);
        #define LIT(L) (smoothstep(vec3(0.),vec3(1.),clamp((vec3(dot(mix(n,b,.65),L))+wrap)/(1.+wrap),0.,1.)))
        vec3 dif=c1*LIT(L1)*.40+c2*LIT(L2)*.36+c3*LIT(L3)*.56+vec3(.030,.032,.036);
        vec3 aoS=pow(vec3(ao),vec3(.62,1.05,1.15));                                      // 遮蔽处泛红
        vec3 cs=sk*dif*aoS;
        float fr=pow(1.-max(dot(b,v),0.),4.);float gl=mix(26.,190.,nail),sp=mix(.10,.62,nail);
        for(int i=0;i<3;i++){vec3 L=i==0?L1:i==1?L2:L3,C=i==0?c1:i==1?c2:c3;float s=pow(max(dot(b,normalize(L+v)),0.),gl);cs+=C*s*sp*ao;}
        vec3 rf=reflect(-v,b);cs+=nail*(smoothstep(.55,.75,rf.y)*.09+.04)*c3;             // 甲面反光条
        cs+=(c1*max(-b.x,0.)+c2*max(b.x,0.)+c3*.25)*fr*.34*ao;
        // ---- 手套：炭黑弹力布 + 反光滚边 ----
        vec3 gb=mix(vec3(.030,.034,.037),vec3(.052,.056,.058),knit*.6+n3(vB*85.)*.4);
        float pipe=smoothstep(-.42,-.36,vG.w)*smoothstep(-.20,-.26,vG.w);
        float st=smoothstep(.022,.008,abs(vG.w+.12))*step(.42,fract((vB.x+vB.y)*420.));
        gb=mix(gb,vec3(.02),exp(-pow(sd*15.,2.))*.8);
        vec3 dg=c1*max(dot(b,L1)*.8+.2,0.)*.9+c2*max(dot(b,L2)*.8+.2,0.)*.9+c3*max(dot(b,L3)*.75+.25,0.)*1.1+.06;
        vec3 cg=gb*dg*ao*1.5;float fg=pow(1.-max(dot(b,v),0.),2.6);cg+=(c1*max(-b.x,0.)+c2*max(b.x,0.)+c3*max(b.y,0.)*.4)*fg*.34*ao;cg+=c3*pow(max(dot(b,normalize(L3+v)),0.),14.)*.045*ao;
        cg=mix(cg,vec3(1.,.68,.06)*(dg*.55+.10),pipe);cg=mix(cg,vec3(.50,.53,.52)*dg,st*.8);
        vec3 c=mix(cs,cg,glove);
        // ---- 施法光：指尖点光、透过指肉的辉光、沿缝线流动的光脉 ----
        vec3 tl=uTip-vW;float td=length(tl);vec3 al=mix(sk,gb*3.,glove);
        c+=al*uGlow*max(dot(b,tl/td)*.7+.3,0.)*.26/(1.+td*td*500.)*uTipK*(.4+.6*ao);
        c+=uGlow*exp(-td*td*5200.)*(.05+.62*pow(1.-max(dot(n,v),0.),2.2))*uTipK;
        float pul=pow(.5+.5*sin(vB.z*85.+uTime*11.),5.),vein=exp(-pow(sd*16.,2.))*glove;
        float w1=n3(vB*vec3(150.,150.,70.)+vec3(0.,0.,uTime*.5)),line=pow(1.-abs(w1*2.-1.),22.)*(1.-glove);
        c+=uGlow*uCast*(vein*(.5+2.2*pul)+pipe*(.6+.8*pul)+line*(.25+pul)*.55+fr*.4);
        c+=al*flash(vW,b)*.30;gl_FragColor=vec4(c,0.);}` });
    this.m = new THREE.Mesh(HM3.g, this.mt); this.m.frustumCulled = false; this.g.add(this.m);
    // 雨衣袖：高密度圆筒 + 布料褶皱 + 反光条 + 水珠
    const sg = new THREE.CylinderGeometry(1, 1, 1, 72, 70, true); this.su = { uGlow: this.u.uGlow, uTip: this.u.uTip, uCast: this.u.uCast };
    this.sl = new THREE.Mesh(sg, mat({ side: THREE.DoubleSide, uniforms: this.su, vertexShader: /* glsl */`varying vec3 vW,vP;varying vec2 vU;varying float vH;
      float hf(vec2 u){float a=u.x*6.2832,y=u.y;float c=smoothstep(.80,.70,y);return c*(.0055*sin(y*34.+sin(a*2.+1.)*2.2+a)+.0035*sin(y*57.-a*2.+sin(a*3.)*1.5)+.003*sin(a*5.+y*12.))+.0032*smoothstep(.985,.965,y)*smoothstep(.79,.81,y)+.0025*(exp(-pow((y-.80)*70.,2.))+exp(-pow((y-.975)*70.,2.)));}
      vec3 P(vec2 u){float a=u.x*6.2832,y=u.y,r=mix(.078,.0385,pow(y,.7))+hf(u);return vec3(cos(a)*r*1.04,(y-.5)*.36,sin(a)*r*.94);}
      void main(){vU=uv;vH=hf(uv);vec3 p=P(uv),x=P(uv+vec2(.004,0.))-p,y=P(uv+vec2(0.,.004))-p;vP=normalize(mat3(modelMatrix)*cross(y,x));vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: /* glsl */`varying vec3 vW,vP;varying vec2 vU;varying float vH;uniform vec3 uGlow,uTip;uniform float uCast;void main(){vec3 v=normalize(cameraPosition-vW),n=normalize(vP);bool in_=gl_FrontFacing;if(dot(n,v)<0.)n=-n;
        vec2 g=vU*vec2(64.,74.),i=floor(g),f=fract(g)-.5;vec2 o=(h22(i)-.5)*.5;float r=.10+.24*h21(i+3.);float d=length(f-o)/r;float bead=step(.52,h21(i+8.))*smoothstep(1.,.8,d);n=normalize(n+bead*(vec3(f.x-o.x,o.y-f.y,0.)/r)*.75);
        float k=domIn(cameraPosition+vec3(0.,0.,-1.));vec3 c1=mix(vec3(.34,.15,.085),vec3(.42,.43,.47),k),c2=mix(vec3(.10,.22,.20),vec3(.40,.40,.42),k);
        float tape=smoothstep(.55,.556,vU.y)*smoothstep(.65,.644,vU.y);float hem=smoothstep(.795,.80,vU.y);
        vec3 a=mix(vec3(.060,.070,.062),vec3(.045,.052,.047),hem);a*=.55+.9*fbm(vU*vec2(9.,14.));a=mix(a,vec3(.045,.012,.008),smoothstep(.60,.72,fbm(vU*vec2(5.,8.)+4.))*.7);a*=.86+vH*26.;a=mix(a,vec3(.215,.225,.205)*(.55+.75*fbm(vU*vec2(14.,60.))),tape);
        vec3 L=normalize(vec3(.05,.95,.32));float w1=max(dot(n,normalize(vec3(-.85,.42,.18))),0.),w2=max(dot(n,normalize(vec3(.9,.35,-.15))),0.),w3=max((dot(n,L)+.35)/1.35,0.);
        vec3 c=a*(c1*w1*1.2+c2*w2*1.1+vec3(.80,.80,.74)*w3*mix(1.,.45,k)*1.25+.16);
        vec3 q=reflect(-v,n);float fr=.05+.95*pow(1.-max(dot(n,v),0.),4.);
        float s1=smoothstep(.80,.93,dot(q,normalize(vec3(-.8,.5,.1))))*smoothstep(.5,.1,abs(q.z)),s2=smoothstep(.82,.94,dot(q,normalize(vec3(.8,.55,-.1)))),s3=pow(max(dot(q,L),0.),46.);
        c+=(c1*s1*.45+c2*s2*.45+vec3(.55)*s3*.35)*(.22+fr)*(.5+.7*noise(vU*vec2(30.,46.)));c+=tape*(.012+.085*pow(max(dot(n,v),0.),4.))*(sin(vU.x*420.)*sin(vU.y*520.)*.15+.85);
        float st=smoothstep(.0016,.0006,min(abs(vU.y-.812),abs(vU.y-.962)))*step(.4,fract(vU.x*70.));c=mix(c,vec3(.10,.10,.09),st*.6);
        c+=bead*(pow(max(dot(q,normalize(vec3(-.3,.85,.4))),0.),20.)*.9);float td=length(uTip-vW);c+=a*uGlow*uCast*.35/(1.+td*td*120.);if(in_)c=vec3(.035,.022,.004);c*=.45+.55*smoothstep(.0,.3,vU.y);gl_FragColor=vec4(c,0.);}` }));
    this.sl.frustumCulled = false; this.g.add(this.sl); this.g.traverse(o => o.layers.set(1));
  }
  tip(v = V3()) { v.copy(this.J[8]); if (this.cast > .3) v.lerp(this.J[12], .5); v.x *= this.S; return this.g.localToWorld(v); }
  solve() { // 关节点 → 25 根骨骼的蒙皮矩阵，保留模型本身的手指比例
    const B = HM3.bind, J = this.J, Rp = frame(J[0], J[9], J[5], J[17]).multiply(FBIND.clone().invert()), s = 1.06, one = V3(s, s, s), T = new THREE.Matrix4(), put = (k, R, p, b) => { this.M[k].compose(p, R, one).multiply(T.makeTranslation(-b.x, -b.y, -b.z)); };
    put(0, Rp, V3(), B[0]); for (const k of [5, 10, 15, 20]) { this.M[k].copy(this.M[0]); }
    CH.forEach((ch, f) => { let p = B[ch[0]].clone().applyQuaternion(Rp).multiplyScalar(s), R = Rp.clone(); for (let k = 0; k < 3; k++) { const seg = B[ch[k + 1]].clone().sub(B[ch[k]]), d = J[LM[f][k + 1]].clone().sub(J[LM[f][k]]).normalize(), now = seg.clone().applyQuaternion(R).normalize(); R = new THREE.Quaternion().setFromUnitVectors(now, d).multiply(R); put(ch[k], R, p, B[ch[k]]); const nx = p.clone().add(seg.clone().applyQuaternion(R).multiplyScalar(s)), O = this.oc[f * 3 + k]; O.set((p.x + nx.x) / 2, (p.y + nx.y) / 2, (p.z + nx.z) / 2, .0095); p = nx; if (k === 2) { put(ch[3], R, p, B[ch[3]]); if (f === 1) this.J8 = p.clone(); if (f === 2) this.J12 = p.clone(); } } });
  }
  /* ctl: {on, g, x, y, w?, target?}; cast 0..1 为施法特写程度 */
  update(dt, ctl, cam, col, cast = 0) {
    const S = this.S, asp = cam.aspect, D = .6, hh = Math.tan(cam.fov * Math.PI / 360) * D, hw = hh * asp, t = G.uTime.value;
    this.on += ((ctl.on ? 1 : 0) - this.on) * (1 - Math.exp(-dt * 9)); this.kick = Math.max(0, this.kick - dt * 4.5); this.cast += (cast - this.cast) * (1 - Math.exp(-dt * 9)); const C = this.cast, g = cast > .05 ? ctl.pose || 'cross' : ctl.g;
    const k = 1 - Math.exp(-dt * (ctl.w ? 70 : 13)), sx = (ctl.x - .5) * 2, sy = (.5 - ctl.y) * 2; let q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'); const P = POSES[g] || POSES.none;
    const aim = () => { const T = ctl.target ? cam.worldToLocal(ctl.target.clone()) : V3(sx * hw / D * 20, sy * hh / D * 20, -20); return T.sub(this.pos).normalize(); };
    if (ctl.w && cast < .05) { // 真实手：镜像 + 纵深翻转 = 从自己的视角看自己的手；左手再翻成右手骨架求解
      const o = ctl.w[0], R = ctl.w.map(p => V3(-(p.x - o.x) * S, -(p.y - o.y), p.z - o.z)), Fr = frame(R[0], R[9], R[5], R[17]).multiply(FAUTH.clone().invert()), mixK = g === 'none' ? 0 : g === 'palm' ? .45 : .78;
      for (let i = 0; i < 21; i++) this.J[i].lerp(mixK ? R[i].lerp(P[i].clone().applyQuaternion(Fr), mixK) : R[i], k);
      if (g === 'point') { const d0 = this.J[8].clone().sub(this.J[5]); d0.x *= S; q.setFromUnitVectors(d0.normalize(), aim()); q.slerp(new THREE.Quaternion(), .1); }
    } else {
      const br = Math.sin(t * 1.6 + S) * .0012; for (let i = 0; i < 21; i++) this.J[i].lerp(V3(P[i].x, P[i].y + br * (i % 4), P[i].z), k);
      if (g === 'point') { const T = aim(); e.set(Math.asin(clamp(T.y, -.9, .9)) + .02, Math.atan2(-T.x, -T.z), S * -.5); } else if (g === 'palm') e.set(1.16 + Math.sin(t * 2.6) * .015, S * .16, S * -.10); else if (g === 'fist') e.set(.92 + Math.sin(t * 2.2) * .02, S * (.30 - .1 * C), S * -.12); else if (g === 'pray') e.set(1.14 + Math.sin(t * 2.2) * .01, S * -.07, S * (-1.52 + .5 * (ctl.sep || 0))); else if (g === 'cross') e.set(1.12 + Math.sin(t * 2.2) * .02, S * (.55 - .2 * C), S * (.1 + .1 * Math.sin(t * 1.4) * (1 - C))); else e.set(.35, S * .28, S * -.35); ctl.gun ? q.copy(ctl.gun.q) : g === 'knife' ? q.copy(Blade.pose(ctl.P, ctl.A, ctl.rk)) : q.setFromEuler(e);
    }
    this.gf = lerp(this.gf || 0, ctl.gun ? 1 : 0, 1 - Math.exp(-dt * 11)); this.q.slerp(q, 1 - Math.exp(-dt * (g === 'knife' && this.kf > .5 || ctl.gun && this.gf > .75 ? 400 : ctl.gun ? 24 : ctl.w ? 60 : 13))); this.kf = lerp(this.kf || 0, g === 'knife' ? 1 : 0, 1 - Math.exp(-dt * 9));
    let tx, ty, tz = -D; const nr = Math.min(1, asp / 1.1);
    if (ctl.w) { tx = clamp(sx * hw * .72, -hw * .8, hw * .8); ty = clamp(sy * hh * .5 - hh * .52, -hh * .95, hh * .15); } else if (g === 'palm') { tx = S * hw * .27 * nr; ty = -hh * .56; tz = -.50; } else if (g === 'cross' || g === 'fist') { tx = S * hw * .3 * nr; ty = -hh * .55; } else { tx = S * hw * .4 + sx * hw * .2; ty = -hh * .66 + sy * hh * .16; }
    if (g === 'point') tz += .06; if (C > .01) { tx = lerp(tx, S * hw * .17 * nr, C); ty = lerp(ty, -hh * .40, C); tz = lerp(tz, -.40, C); if (g === 'pray') { const q = ctl.sep || 0; tx = lerp(tx, S * (.0225 + .20 * q), C); ty = -hh * (.47 + .25 * q); tz = -.46; } } { const b = this.brace = Math.max(0, (this.brace || 0) - dt * 3), z = this.bz = lerp(this.bz || 0, b, 1 - Math.exp(-dt * 7)); tx = clamp(tx + S * hw * .34 * z, -hw * .96, hw * .96); ty -= hh * .17 * z; } tz += this.kick * .06; ty += this.kick * .016 - (1 - this.on) * .55;
    if (g === 'knife') { const w0 = POSES.knife, o = (Blade.o || (Blade.o = [5, 6, 7, 8, 17, 18, 19, 20].reduce((a, i) => a.add(w0[i]), V3()).multiplyScalar(1 / 8))).clone().applyQuaternion(this.q); tx = ctl.P.x - o.x; ty = ctl.P.y - o.y; tz = ctl.P.z - o.z; if (this.kf > .5) { this.pos.set(tx, ty, tz); this.vel.set(0, 0, 0); } }
    if (ctl.gun) { const o = Gun.mid(g, S).applyQuaternion(this.q); tx = ctl.gun.P.x - o.x; ty = ctl.gun.P.y - o.y; tz = ctl.gun.P.z - o.z; const k = this.gf > .75 ? 1 : 1 - Math.exp(-dt * 24); this.pos.lerp(V3(tx, ty, tz), k); this.vel.set(0, 0, 0); tx = this.pos.x; ty = this.pos.y; tz = this.pos.z; } else
    ty += Math.sin(t * 1.7 + S) * .003; tx += Math.sin(t * 1.1 + S * 2) * .002; const j = C * .0016; tx += rnd(-j, j); ty += rnd(-j, j);
    const T = V3(tx, ty, tz); if (g === 'knife' && this.kf > .5 || ctl.gun) this.pos.copy(T); const n = Math.max(1, Math.ceil(dt / .012)); if (ctl.w && C < .05) { this.vel.set(0, 0, 0); this.pos.lerp(T, 1 - Math.exp(-dt * 55)); } else for (let i = 0; i < n; i++) { const h = dt / n; this.vel.addScaledVector(T.clone().sub(this.pos), 230 * h).multiplyScalar(Math.exp(-21 * h)); this.pos.addScaledVector(this.vel, h); } // 弹簧，带一点过冲
    this.g.position.copy(this.pos); this.g.quaternion.copy(this.q); if (this.kick) this.g.rotateX(this.kick * this.kick * .22); this.g.visible = this.on > .02; if (!this.g.visible) return; this.solve();
    const w = this.J[9].clone().normalize(); w.x *= S; const down = V3(S * .42, -.80, .42).normalize().applyQuaternion(this.g.quaternion.clone().invert()), dir = w.multiplyScalar(-1).lerp(down, .6).normalize(), side = this.J[5].clone().sub(this.J[17]); side.x *= S; const z = side.addScaledVector(dir, -side.dot(dir)).normalize(); this.sl.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(z, dir.clone().negate(), V3().crossVectors(z, dir.clone().negate()))); this.sl.position.addVectors(V3(), dir.multiplyScalar(.176));
    this.u.uGlow.value.lerp(new THREE.Color(...(col || [0, 0, 0])), 1 - Math.exp(-dt * 10)); this.u.uCast.value += ((g === 'cross' || g === 'pray' ? .55 + .45 * C : g === 'palm' ? .75 : g === 'fist' ? .3 + .5 * C : 0) - this.u.uCast.value) * (1 - Math.exp(-dt * 8)); this.g.updateMatrixWorld(true); this.u.uTip.value.copy(this.tip()); this.u.uTipK.value += ((g === 'point' || g === 'cross' ? 1 : .1) - this.u.uTipK.value) * k;
  }
}
