/* 紫曜。整条街的雨停住，被卷上半空，聚成一颗巨大的紫色球；1.5 秒时猛地一缩，向外炸开。
   冲击波一路推到镜头前，最后余下的光变回紫色的细雨落下来 */
class VioletRain {
  constructor(scene) {
    const T1 = VioletRain.T1; this.C = V3(0, 7.0, -21); this.u = { uT: { value: -9 }, uTip: { value: V3() }, uC: { value: this.C }, uR: { value: 0 }, uB: { value: -9 }, uK: { value: 0 } }; this.m = {}; this.blasts = [[-9, 1.5, -13, .16], [8.5, 2, -17, .24], [-6, 1.5, -34, .20], [7, 1.8, -36, .33], [11, 1.5, -9, .40], [-11.5, 2, -24, .46]];
    const HEAD = `uniform float uT,uR,uB,uK;uniform vec3 uTip,uC;const float T1=${T1.toFixed(2)};`, add = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending };
    const mk = (n, g, vs, fs, o = 7, up = 1, opt = {}) => { const m = new THREE.Mesh(g, mat({ ...add, ...opt, uniforms: this.u, vertexShader: HEAD + vs, fragmentShader: '/*KEEPCOLOR*/' + HEAD + fs })); m.frustumCulled = false; m.visible = false; m.renderOrder = o; if (up) m.layers.set(1); scene.add(m); return this.m[n] = m; };
    const strip = (n, N, attrs) => { const g = new THREE.InstancedBufferGeometry(), p = [], id = []; for (let i = 0; i <= n; i++) { p.push(i / n, -1, 0, i / n, 1, 0); if (i < n) id.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); for (const k in attrs) g.setAttribute(k, new THREE.InstancedBufferAttribute(attrs[k], attrs[k].length / N)); g.instanceCount = N; return g; };
    const SIDE = `vec3 sideOf(vec3 a,vec3 b){vec3 d=b-a;return normalize(cross(d,cameraPosition-a)+1e-6);}`, quad = new THREE.PlaneGeometry(2, 2);
    // 面向镜头的方片，倒影里也朝向自己的镜头
    const BILL = k => `varying vec2 vP;void main(){vP=position.xy*${k};vec4 c=viewMatrix*vec4(uC,1.);c.xy+=vP*uR;gl_Position=projectionMatrix*c;}`;

    /* 1. 雨被吸走：满街的雨丝先是一顿，再打着旋扑向球心 */
    const N1 = 620, S1 = new Float32Array(N1 * 4); for (let i = 0; i < N1; i++) { const z = -2 - Math.random() * 50; S1.set([rnd(-1, 1) * (6 + -z * .42), rnd(.1, 19), z, Math.random()], i * 4); }
    mk('suck', strip(10, N1, { aS: S1 }), SIDE + `attribute vec4 aS;varying float vK,vY,vA,vH;
      vec3 P(float s,vec3 a){vec3 d=a-uC;float an=s*s*(2.2+1.6*aS.w);float c=cos(an),n=sin(an);d.xz=mat2(c,n,-n,c)*d.xz;float k=1.-s;return uC+normalize(d)*mix(uR*.82,length(d),k)+vec3(0.,sin(s*3.14)*1.6,0.);}
      void main(){float r=.62+.9*aS.w,t=uT*r-aS.w*.42,cy=floor(max(t,0.)),f=fract(max(t,0.)),h=pow(f,2.3),l=.035+.24*f*f;vec3 a=aS.xyz+vec3(sin(cy*7.+aS.w*40.)*3.,0.,cos(cy*5.+aS.w*30.)*3.);float s=clamp(h-l*(1.-position.x),0.,1.);
      vK=position.x;vY=position.y;vH=h;vA=step(0.,t)*smoothstep(0.,.12,f)*(1.-smoothstep(.93,1.,f))*(1.-smoothstep(T1-.16,T1-.05,uT));vec3 p=P(s,a),q=P(min(s+.01,1.),a);float D=distance(p,cameraPosition);p+=sideOf(p,q+1e-4)*position.y*(D*.0013+.002)*step(.001,vA);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      `varying float vK,vY,vA,vH;void main(){if(vA<=.001)discard;float a=pow(1.-abs(vY),1.2)*pow(vK,1.6);vec3 c=mix(vec3(.55,.60,.78),vec3(.42,.13,1.),smoothstep(.05,.55,vH));c=mix(c,vec3(.95,.86,1.),smoothstep(.86,1.,vK)*.8);gl_FragColor=vec4(c*a*vA*(.45+.75*vH)*(1.-.75*smoothstep(.55,.95,vH)),1.);}`, 8);

    /* 2. 指尖牵出去的一根光丝，连着半空的球 */
    mk('thread', strip(40, 1, { aS: new Float32Array(4) }), SIDE + `varying float vK,vY;vec3 P(float u){vec3 m=mix(uTip,uC,.45)+vec3(1.6,2.2,0.);return mix(mix(uTip,m,u),mix(m,uC,u),u)+vec3(sin(u*16.-uT*22.),cos(u*13.-uT*19.),0.)*.10*u*(1.-u)*4.;}
      void main(){vK=position.x;vY=position.y;vec3 p=P(vK),q=P(vK+.01);float D=distance(p,cameraPosition);p+=sideOf(p,q)*position.y*(D*.0052+.0006);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      `varying float vK,vY;void main(){float h=smoothstep(.03,.22,uT)*1.05,e=1.-smoothstep(T1-.12,T1,uT),y=abs(vY);float run=pow(.5+.5*sin(vK*40.-uT*46.),6.);gl_FragColor=vec4((vec3(.93,.82,1.)*exp(-y*y*110.)*(.9+1.8*run)+vec3(.42,.13,1.)*exp(-y*4.5)*(1.-y)*.40)*smoothstep(h,h-.04,vK)*e*smoothstep(0.,.03,uT),1.);}`, 10);

    /* 3. 球体：雨水裹成的球面，里头是翻涌的紫色电浆，深处一团白热 */
    const SPH = `vec3 ball(vec2 p,out float al){float r=length(p),an=atan(p.y,p.x);float k=uK,ed=1.+(noise(vec2(an*3.+uT*2.,uT*3.))-.5)*(.03+.16*k*k)+(noise(vec2(an*11.-uT*5.,uT*7.))-.5)*(.015+.08*k*k);float q=r/ed;al=smoothstep(1.,.985,q);if(q>=1.)return vec3(0.);
        vec3 n=vec3(p/ed,sqrt(max(0.,1.-q*q)));float a=uT*(1.1+1.5*k),c=cos(a),s=sin(a);vec3 m=vec3(c*n.x+s*n.z,n.y,c*n.z-s*n.x);float b=-uT*(.7+k),cb=cos(b),sb=sin(b);vec3 m2=vec3(n.x*cb-n.y*sb,n.x*sb+n.y*cb,n.z);
        vec2 g=vec2(m.x*1.25+m.z*.85,m.y*1.5-m.z*.65),w=vec2(fbm(g*1.7+uT*.5),fbm(g*1.7+5.2-uT*.4));float f=fbm(g*1.5+w*2.4),f2=fbm(vec2(m2.x*2.3+m2.z,m2.y*2.3-m2.z)+w*1.7-uT*.6);
        float ve=pow(1.-abs(2.*f-1.),7.),ve2=pow(1.-abs(2.*f2-1.),10.),fr=1.-n.z;
        float rain=pow(noise(vec2((m.x+m.z*.6)*17.,m.y*1.3-uT*5.5)),5.)*1.8; // 雨丝还贴着球面往上爬
        vec3 v=mix(vec3(.006,.001,.022),vec3(.085,.014,.36),f*f*1.7)*(.45+.75*n.z);v+=vec3(.50,.17,1.)*ve*(.17+.24*k)+vec3(.85,.62,1.)*ve2*(.13+.42*k)+vec3(.45,.30,1.)*rain*(.10+.22*fr);
        v+=mix(vec3(.45,.12,1.),vec3(1.,.90,1.),smoothstep(.5,0.,r))*exp(-r*r*(17.-7.*k))*(.10+.95*k*k)*(.6+.8*f2);v+=vec3(.40,.13,1.)*pow(fr,3.)*.42+vec3(.95,.78,1.)*pow(fr,12.)*.75;return v;}`;
    mk('ball', quad, BILL('1.2'), SPH + `varying vec2 vP;void main(){float al;vec3 c=ball(vP,al);if(al<=.002)discard;gl_FragColor=vec4(c,al*.97*step(uB,0.));}`, 7, 0, { blending: THREE.NormalBlending });

    /* 4. 球外：往里收的光晕与电弧状的日冕 */
    mk('halo', quad, BILL('3.4'), `varying vec2 vP;void main(){if(uB>0.)discard;float r=length(vP),an=atan(vP.y,vP.x),o=max(r-1.,0.);if(r>3.4||r<.9)discard;float l=log(r);
        float a1=pow(noise(vec2(an*2.6+l*3.5+uT*3.,l*4.+uT*5.)),3.),a2=pow(noise(vec2(an*8.-l*5.-uT*4.,l*9.+uT*9.)),5.);float f=fract(l*1.7+uT*1.9),rg=smoothstep(.10,0.,abs(f-.5)*.6)*exp(-o*1.5);
        gl_FragColor=vec4((vec3(.30,.075,.95)*(exp(-o*4.2)*.13+a1*exp(-o*1.7)*.22)+vec3(.78,.55,1.)*(a2*exp(-o*2.4)*.7+rg*.05)+vec3(.9,.7,1.)*exp(-o*26.)*.22)*(.5+.7*uK)*smoothstep(3.4,2.2,r),1.);}`, 6, 0);

    /* 5. 环：四道倾斜的细环越转越快，炸开时被崩飞 */
    const rg = new THREE.TorusGeometry(1, .0045, 6, 160), G2 = new THREE.InstancedBufferGeometry(); G2.index = rg.index; G2.setAttribute('position', rg.attributes.position); G2.setAttribute('uv', rg.attributes.uv); G2.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array([0, 1, 2, 3]), 1)); G2.instanceCount = 4;
    mk('rings', G2, `attribute float aI;varying vec2 vU;varying float vI,vF;mat3 rot(vec3 a){vec3 c=cos(a),s=sin(a);return mat3(c.y*c.z,c.y*s.z,-s.y,s.x*s.y*c.z-c.x*s.z,s.x*s.y*s.z+c.x*c.z,s.x*c.y,c.x*s.y*c.z+s.x*s.z,c.x*s.y*s.z-s.x*c.z,c.x*c.y);}
      void main(){vU=uv;vI=aI;float b=max(uB,0.);vF=1.-smoothstep(0.,.42,b);float tt=uT*(1.+uT*.9);vec3 a=vec3(1.2+aI*.75,aI*1.4+.5,aI*.6)+tt*vec3(1.4,-1.1,.8)*(1.-.15*aI);vec3 p=uC+rot(a)*(position*(uR*(1.20+.13*aI)+b*(34.+aI*9.)));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      `varying vec2 vU;varying float vI,vF;void main(){float run=pow(.5+.5*sin(vU.x*6.283*2.+uT*(8.+vI*3.)),4.);gl_FragColor=vec4(mix(vec3(.38,.12,1.),vec3(.96,.86,1.),run)*(.16+1.1*run)*smoothstep(.25,.7,uT)*vF,1.);}`, 9);

    /* 6. 地面：球的倒影光、往里收的涟漪；炸开后是一圈推出去的亮边和龟裂的余光 */
    mk('floor', new THREE.PlaneGeometry(1, 1), `varying vec3 vW;void main(){vW=vec3(position.x*110.,.04,-26.+position.y*70.);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
      `varying vec3 vW;void main(){vec2 p=vW.xz-uC.xz;float r=length(p);vec3 c=vec3(0.);if(uB<0.){float f=fract(r*.17+uT*1.7);c=vec3(.26,.07,.85)*exp(-r*.15)*uR*.026*(.5+.8*noise(p*.9+uT))+vec3(.66,.42,1.)*smoothstep(.10,0.,abs(f-.5))*exp(-r*.11)*.30*smoothstep(.15,.8,uT);}
        else{float R=uB*${(VioletRain.V).toFixed(1)},d=r-R,n=noise(p*.7);float e=exp(-abs(d+n*1.2)*1.3)*.75+exp(-max(-d,0.)*.22)*step(d,0.)*.14;float cr=pow(1.-abs(noise(p*.62+3.)*2.-1.),12.)*step(d,0.);float fade=1.-smoothstep(.8,1.95,uB);c=(vec3(.42,.13,1.)*e+vec3(1.,.88,1.)*exp(-abs(d+n*1.2)*5.)*.9)*(1.-smoothstep(.35,.95,uB))+vec3(.55,.20,1.)*cr*fade*.85*exp(-r*.018);}
        gl_FragColor=vec4(c,1.);}`, 2, 0);

    /* 7. 爆心：先是一瞬白热，再翻成紫色的火云；随后沿街一连串小爆炸。aB = 位置 + 起爆时刻，aZ = 大小、种子 */
    const FQ = new THREE.InstancedBufferGeometry(), bl = [[this.C.x, this.C.y, this.C.z, 0], ...this.blasts]; FQ.index = quad.index; FQ.setAttribute('position', quad.attributes.position); FQ.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(bl.flat()), 4)); FQ.setAttribute('aZ', new THREE.InstancedBufferAttribute(new Float32Array(bl.flatMap((_, i) => [i ? rnd(7.5, 10.5) : 40, i * 3.7])), 2)); FQ.instanceCount = bl.length;
    mk('fire', FQ, `attribute vec4 aB;attribute vec2 aZ;varying vec2 vP;varying float vB,vS;void main(){vP=position.xy;vS=aZ.y;float D=mix(1.35,.75,step(aZ.x,20.));vB=(uB-aB.w)/D;float b=max(uB-aB.w,0.);vec4 c=viewMatrix*vec4(aB.xyz+vec3(0.,b*3.,0.),1.);c.xy+=vP*aZ.x*(.13+.87*(1.-exp(-b*mix(4.4,8.,step(aZ.x,20.)))))*step(0.,vB)*step(vB,1.);gl_Position=projectionMatrix*c;}`,
      `varying vec2 vP;varying float vB,vS;void main(){float b=vB;if(b<=0.||b>1.)discard;float r=length(vP),an=atan(vP.y,vP.x),k=b;vec2 q=vP*(2.8-1.1*k)+vS;float n=fbm(q*1.6+fbm(q*2.1-b*1.6)*1.5+vec2(0.,-b*.8)),n2=fbm(q*4.2+n*2.+b);float d=n*.98+.42-r*1.08-k*.92+n2*.26;float body=smoothstep(.0,.30,d),rim=smoothstep(.28,.02,d)*smoothstep(-.03,.05,d);
        float hot=exp(-b*21.),die=1.-smoothstep(.45,1.,b);vec3 c=vec3(.21,.045,.85)*body*(.06+.95*n2*n2)*die*1.25+vec3(.70,.38,1.)*rim*die*.55+vec3(1.,.90,1.)*(exp(-r*r*(6.+b*40.))*hot*4.2+smoothstep(.40,.70,d)*(1.-smoothstep(.02,.24,b))*.50)+vec3(1.,.42,.70)*smoothstep(.30,.60,d)*n2*(1.-smoothstep(.15,.65,b))*.30;
        float ray=pow(noise(vec2(an*5.,3.+vS)),4.)*3.5+pow(noise(vec2(an*17.,9.+vS)),6.)*4.;c+=vec3(.66,.40,1.)*ray*exp(-r*2.)*hot*1.6;gl_FragColor=vec4(c*smoothstep(1.,.72,r),1.);}`, 10);

    /* 7b. 通天光柱与横贯画面的十字光 */
    mk('pillar', strip(24, 1, { aS: new Float32Array(4) }), SIDE + `varying float vK,vY;void main(){vK=position.x;vY=position.y;float b=max(uB,0.),w=(5.2*smoothstep(0.,.07,b)*(1.-smoothstep(.12,.85,b))+.25)*step(0.,uB);vec3 p=vec3(uC.x,vK*74.,uC.z);p+=sideOf(uC,uC+vec3(0.,1.,0.))*vY*w;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      `varying float vK,vY;void main(){if(uB<0.||uB>.95)discard;float y=abs(vY),n=noise(vec2(vY*5.,vK*16.-uB*34.))*.6+noise(vec2(vY*13.,vK*40.-uB*70.))*.4;float up=smoothstep(uB*9.+.12,uB*9.-.05,vK);vec3 c=vec3(.34,.09,1.)*(exp(-y*3.4)*(1.-y))*(.35+.9*n)+vec3(1.,.90,1.)*smoothstep(.30,.04,y+(n-.5)*.16)*1.7;gl_FragColor=vec4(c*up*(1.-smoothstep(.40,.92,uB))*(1.-.6*vK),1.);}`, 9);
    mk('cross', quad, `varying vec2 vP;void main(){vP=position.xy;vec4 c=viewMatrix*vec4(uC,1.);c.xy+=vP*vec2(64.,7.);gl_Position=projectionMatrix*c;}`, `varying vec2 vP;void main(){if(uB<0.||uB>.6)discard;float y=abs(vP.y),x=abs(vP.x),h=exp(-uB*6.);gl_FragColor=vec4((vec3(.50,.20,1.)*exp(-y*13.)*.55+vec3(1.,.92,1.)*exp(-y*70.)*2.)*pow(1.-x,1.8)*h*smoothstep(0.,.02,uB),1.);}`, 11);

    /* 8. 冲击波：一层球壳扩散出来，穿过镜头 */
    mk('shell', new THREE.SphereGeometry(1, 72, 48), `varying vec3 vN,vW,vO;void main(){float R=max(uB,0.)*${(VioletRain.V).toFixed(1)}+2.;vO=position;vW=uC+position*R;vN=position;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
      `varying vec3 vN,vW,vO;void main(){if(uB<0.||uB>.85||vW.y<0.)discard;vec3 v=normalize(cameraPosition-vW);float f=1.-abs(dot(v,normalize(vN)));vec2 g=vec2(vO.x*2.+vO.z*1.4,vO.y*2.4-vO.z)*2.2;float n=fbm(g+uB*1.5);float e=pow(f,6.)*1.25+pow(f,2.)*.05*n+pow(1.-abs(2.*n-1.),14.)*.22*f;gl_FragColor=vec4(mix(vec3(.40,.12,1.),vec3(.95,.86,1.),pow(f,9.))*e*(1.-smoothstep(.30,.85,uB)),1.);}`, 9);

    /* 9. 炸飞的雨针 */
    const N9 = 1500, S9 = new Float32Array(N9 * 4); for (let i = 0; i < N9; i++) { const y = rnd(-.45, 1), a = rnd(6.283), q = Math.sqrt(1 - y * y); S9.set([Math.cos(a) * q, y, Math.sin(a) * q, Math.random()], i * 4); }
    mk('needle', strip(1, N9, { aS: S9 }), SIDE + `attribute vec4 aS;varying float vK,vY,vA,vS;void main(){float b=max(uB,0.),v=44.+130.*aS.w*aS.w,e=(1.-exp(-b*2.6))/2.6,d=v*e+2.,L=min(d-1.,v*.075*exp(-b*1.6)+.25);vK=position.x;vY=position.y;vS=aS.w;vec3 g=vec3(0.,-7.*b*b,0.);vec3 a=uC+aS.xyz*(d-L)+g,c=uC+aS.xyz*d+g;vec3 p=mix(a,c,vK);float D=distance(p,cameraPosition);vA=step(0.,uB)*(1.-smoothstep(.35+.5*aS.w,.75+.7*aS.w,b))*step(.02,p.y)*smoothstep(1.2,4.,D);p+=sideOf(a,c)*position.y*(D*.0016+.004)*step(.001,vA);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      `varying float vK,vY,vA,vS;void main(){if(vA<=.001)discard;float a=pow(1.-abs(vY),1.2)*pow(vK,1.8);gl_FragColor=vec4(mix(vec3(.42,.13,1.),vec3(1.,.90,1.),smoothstep(.6,1.,vK)*.85)*a*vA*(.6+1.2*vS),1.);}`, 9);

    /* 10. 余韵：碎成的紫色雨丝慢慢落回地面 */
    const N10 = 700, S10 = new Float32Array(N10 * 4); for (let i = 0; i < N10; i++) { const z = -2.5 - Math.pow(Math.random(), 1.15) * 50; S10.set([rnd(-1, 1) * (5 + -z * .32), z, Math.random(), Math.random()], i * 4); }
    mk('fall', strip(1, N10, { aS: S10 }), SIDE + `attribute vec4 aS;varying float vK,vY,vA;void main(){vK=position.x;vY=position.y;float t=uB-.38-aS.z*.45,H=17.,v=13.+7.*aS.w,y=H-max(t,0.)*v-aS.w*5.,L=.5+1.1*aS.w;vA=step(0.,t)*step(.0,y)*(1.-smoothstep(1.25,1.95,uB))*smoothstep(H,H-6.,y);vec3 a=vec3(aS.x,max(y,.02),aS.y),b=a+vec3(0.,L,0.);vec3 p=mix(a,b,vK);float D=distance(p,cameraPosition);p+=sideOf(a,b)*position.y*(D*.0011+.003)*step(.001,vA);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      `varying float vK,vY,vA;void main(){if(vA<=.001)discard;gl_FragColor=vec4(mix(vec3(.38,.12,1.),vec3(.96,.88,1.),exp(-vK*6.))*pow(1.-abs(vY),1.2)*vA*(exp(-vK*6.)*1.7+pow(1.-vK,1.6)*.45),1.);}`, 8);
  }
  static size(t) { const T1 = VioletRain.T1; return 6.2 * Math.pow(smooth(.10, 1.18, t), .85) * (1 - .30 * smooth(T1 - .42, T1 - .2, t)) * (1 - .86 * smooth(T1 - .18, T1 - .03, t)) * (1 + .018 * Math.sin(t * 31) * smooth(.6, 1.2, t)); }
  start() { this.u.uT.value = 0; this.u.uB.value = -9; for (const k in this.m) this.m[k].visible = true; }
  // 冲击波到达某点的时刻
  reach(p) { return VioletRain.T1 + Math.max(0, Math.hypot(p.x - this.C.x, p.z - this.C.z) - 3) / VioletRain.V; }
  tick(t, tip) {
    const T1 = VioletRain.T1, u = this.u, b = t - T1, m = this.m; u.uT.value = t; u.uB.value = b < 0 ? -1 : b; u.uK.value = smooth(.45, T1, t); u.uR.value = Math.max(.001, VioletRain.size(Math.min(t, T1))); if (tip) u.uTip.value.copy(tip);
    m.suck.visible = m.thread.visible = m.ball.visible = m.halo.visible = b < 0; m.fire.visible = b >= 0 && b < 1.36; m.pillar.visible = b >= 0 && b < .95; m.cross.visible = b >= 0 && b < .6; m.shell.visible = b >= 0 && b < .85; m.needle.visible = b >= 0 && b < 1.5; m.rings.visible = b < .42; m.floor.visible = b < 2; m.fall.visible = b > .3 && b < 2;
  }
  stop() { this.u.uT.value = this.u.uB.value = -9; for (const k in this.m) this.m[k].visible = false; }
}
VioletRain.T1 = 1.5; VioletRain.V = 72; // 1.5 秒后爆炸；冲击波每秒 72 米
