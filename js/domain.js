/* 归墟：天汉之流，莫不注之。黑洞的光线弯折按史瓦西测地线预先算好存成一张图，画面里只查表，所以又准又省 */
class Abyss {
  constructor(scene, city, phone) {
    const HC = city.hole, H3 = `vec3(${HC.x.toFixed(1)},${HC.y.toFixed(1)},${HC.z.toFixed(1)})`; this.HC = HC; this.scene = scene; this.city = city; this.grp = city.vg; this.on = 0;
    const U = this.U = { uA: city.vA, uE: city.vE, uC: city.vC, uW: { value: 0 }, uS: { value: 0 }, uB: { value: -1 }, uK: { value: 0 }, tG: { value: null }, tN: { value: null } };
    const HEAD = `uniform float uA,uE,uC,uW,uS,uB,uK;const vec3 HC=${H3},HX=vec3(1.,0.,0.),HY=vec3(0.,.958,.287),HZ=vec3(0.,-.287,.958);const float RS=6.2;`;
    const over = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }, glow = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending };
    const mk = (g, vs, fs, o, opt = glow, up = 0, u = {}, to = this.grp) => { const m = new THREE.Mesh(g, mat({ ...opt, uniforms: { ...U, ...u }, vertexShader: HEAD + vs, fragmentShader: HEAD + fs })); m.frustumCulled = false; m.renderOrder = o; if (up) m.layers.set(1); to.add(m); return m; };
    const strip = (n, N, at) => { const g = N ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry(), p = [], id = []; for (let i = 0; i <= n; i++) { p.push(i / n, -1, 0, i / n, 1, 0); if (i < n) id.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); for (const k in at) g.setAttribute(k, new THREE.InstancedBufferAttribute(at[k], at[k].length / N)); if (N) g.instanceCount = N; return g; };
    const SIDE = `vec3 sideOf(vec3 a,vec3 b){vec3 d=b-a;return normalize(cross(d,cameraPosition-a)+1e-6);}`, quad = new THREE.PlaneGeometry(2, 2);

    /* 1. 黑洞：影子、光子环、吸积盘的正面像与从背后绕过来的像 */
    mk(quad, `varying vec2 vU;void main(){vU=position.xy;float g=smoothstep(0.,.34,uA);g*=1.+.22*sin(g*3.14)*(1.-uS);g*=(1.+.10*uE)*(1.-uC);gl_Position=projectionMatrix*viewMatrix*vec4(HC+(HX*position.x+HY*position.y)*RS*13.*g,1.);}`, `uniform sampler2D tG;varying vec2 vU;
      float pn(vec2 p,float per){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=mod(i.x,per),b=mod(i.x+1.,per);return mix(mix(h21(vec2(a,i.y)),h21(vec2(b,i.y)),f.x),mix(h21(vec2(a,i.y+1.)),h21(vec2(b,i.y+1.)),f.x),f.y);}
      vec4 disk(vec2 q,float fine){
        float r=length(q);if(r<2.8||r>12.8)return vec4(0.);float ph=atan(q.y,q.x),w=2.5*pow(3./r,1.5),n=0.,out1=mix(2.9,11.6,uS);
        for(int k=0;k<2;k++){float c=uW*.17+.5*float(k),f=fract(c),a=(ph+w*(f-.5)*5.9)/6.28318+floor(c)*.23+float(k)*.4;    // 两相位交替，里圈转得快也不会越拧越细
          n+=(.42*pn(vec2(a*7.,r*2.1+floor(c)*7.),7.)+.33*pn(vec2(a*19.,r*6.3),19.)+fine*.25*pn(vec2(a*46.,r*19.),46.))*(1.-abs(2.*f-1.));}
        float s=smoothstep(.30,.74,n),ed=smoothstep(out1,out1*.70,r)*smoothstep(2.85,3.2,r);
        float z=fract((ph+uW*.55)/6.28318*34.+r*.55),bar=smoothstep(.02,.12,z)*smoothstep(.56,.46,z);            // 外圈还看得出是斑马线，往里被碾成光丝
        float m=smoothstep(5.2,8.2,r);float den=ed*mix(.10+1.5*s*s,(.25+.75*bar)*(.35+.9*s),m*.45);
        float dop=pow(1./(1.-sqrt(.5/(r-1.))*.985*cos(ph)),1.75);                                                   // 迎面转来的一侧更亮
        float I=den*pow(3.3/r,1.6)*1.05*dop*(1.+.9*uE)+ed*exp(-abs(r-out1*.9)*1.4)*(1.-uS)*1.6;
        return vec4(vec3(I),clamp(den*1.25,0.,.97));}
      void main(){vec2 p=vU*13.;float b=length(p),aa=fwidth(b);vec4 g=texture2D(tG,vU*.5+.5);float sh=1.-smoothstep(2.58-aa,2.58+aa,b);
        float al=max(sh,.92*smoothstep(8.5,2.8,b));vec3 c=vec3(0.);
        vec4 d2=disk(g.zw,0.);d2*=1.-sh;c=d2.rgb*.8;al=max(al,d2.a);
        float side=1.+.6*p.x/max(b,.1);float rg=exp(-pow((b-2.66)/max(.040,aa*.9),2.));c+=vec3(.62)*rg*side*(.55+.9*noise(vec2(atan(p.y,p.x)*2.5+uW*.6,uW*.3)))*smoothstep(0.,.25,uA)*(.35+.65*uS);c+=vec3(.07)*exp(-abs(b-2.66)*2.2)*side*(1.-sh);
        vec4 d1=disk(g.xy,1.);c=c*(1.-d1.a)+d1.rgb;al=al+(1.-al)*d1.a;
        float e=smoothstep(13.,11.6,b);gl_FragColor=vec4(c*e,al*e*smoothstep(0.,.03,uA));}`, -4, over);

    /* 2. 星图环：黑漆底、银线刻度和星宿，像拆开的浑天仪。前半圈压在黑洞前面，后半圈藏在后面 */
    const RG = [[126, 7.4, 0, .010, -1.16, .30, .0, .55], [92, 5.6, 1, -.014, .42, .34, .3, .10], [68, 4.2, 2, .022, 1.12, .62, .6, .28], [50, 3.1, 0, -.034, -1.02, -.75, .1, .42]], nR = RG.length, iA = new Float32Array(nR * 4), iB = new Float32Array(nR * 4); RG.forEach((r, i) => { iA.set(r.slice(0, 4), i * 4); iB.set(r.slice(4), i * 4); });
    const rv = `attribute vec4 iA,iB;varying vec4 vR;varying vec3 vW;varying float vG;void main(){float a=position.x*6.28318,R=iA.x*(1.-uC)*(1.-.10*uE);vec3 p=vec3(cos(a),sin(a),0.)*(R+position.y*iA.y*(1.-uC));
      float tx=iB.x+.05*sin(uW*.35+iB.z*9.)+uE*.5*sign(iB.x),tz=iB.y+uW*.012;p=vec3(p.x,p.y*cos(tx),p.y*sin(tx));p=vec3(p.x*cos(tz)-p.y*sin(tz),p.x*sin(tz)+p.y*cos(tz),p.z);
      vW=HC+HX*p.x+HY*p.y+HZ*p.z;vR=vec4(position.x-iA.w*uW,position.y*.5+.5,iA.z,iA.x);vG=clamp((uA*1.9-iB.w)/.62,0.,1.)*1.02-abs(fract(position.x+iB.z)-.5)*2.;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
      rf = F => `uniform sampler2D tN;varying vec4 vR;varying vec3 vW;varying float vG;float ln(float v,float a,float w,float f){return smoothstep(w+f,w,abs(v-a));}
      float tk(float d,float f){return smoothstep(.055+f,.055,abs(fract(d+.5)-.5))*smoothstep(1.1,.35,f);}
      void main(){if(vG<0.||vW.y<.04)discard;float z=dot(vW-HC,HZ);if(${F ? 'z<0.' : 'z>=0.'})discard;
        float v=vR.y,fv=fwidth(v),d=vR.x*360.,fd=fwidth(d),L=0.;L+=ln(v,.025,.012,fv)+ln(v,.975,.012,fv)+.55*ln(v,.80,.004,fv)+.55*ln(v,.17,.004,fv);
        L+=tk(d,fd)*step(.80,v)*step(v,.86)*.55+tk(d/5.,fd/5.)*step(.80,v)*step(v,.92)*.9+tk(d/15.,fd/15.)*step(.80,v)+tk(d/3.,fd/3.)*step(v,.17)*step(.09,v)*.6;
        float g=v>.19&&v<.78?texture2D(tN,vec2(-vR.x*2.,(vR.z+(v-.19)/.59)/4.)).r:0.;
        float sw=pow(.5+.5*cos(vR.x*12.566+uW*1.1+vR.w),14.),D=distance(vW,cameraPosition);                   // 一道光沿着刻度扫过去
        vec3 c=vec3(.004)+vec3(.34+1.7*sw)*(L+g*1.2)*(.75+.8*uE);c+=vec3(.8)*smoothstep(.022,.0,vG)*step(uA,.99);
        float a=mix(.80,1.,clamp(L+g,0.,1.))*smoothstep(6.,24.,D);gl_FragColor=vec4(c*a*(1.-.45*smoothstep(90.,190.,D)),a);}`;
    const rgeo = strip(phone ? 180 : 300, nR, { iA, iB }); mk(rgeo, rv, rf(0), -7, over); mk(rgeo, rv, rf(1), -3, over);

    /* 3. 天汉：两条银河从头顶垂下来，绕着黑洞盘旋注入。薄纱 + 光丝 + 星尘，三层走同一条路 */
    const WAY = `vec3 wayT(float i){return i<.5?vec3(1.22,4.15,7.4):vec3(-.55,5.55,7.4);} // 倾角、起始角、总转角
      vec3 way(float s,float i,vec2 o){vec3 T=wayT(i);float R=mix(158.,17.,pow(s,.60)),a=T.y-T.z*pow(s,1.25);float w=mix(15.,1.3,pow(s,.55));R+=o.x*w;vec2 q=vec2(cos(a),sin(a))*R;vec3 p=vec3(q.x,q.y*cos(T.x),q.y*sin(T.x))+vec3(0.,-sin(T.x),cos(T.x))*o.y*w*.55;p*=1.-uC;return HC+HX*p.x+HY*p.y+HZ*p.z;}`;
    const vN = phone ? 2 : 4, va = new Float32Array(vN * 4); for (let i = 0; i < vN; i++) va.set([i % 2, (i >> 1) * .7 - .3, i * 3.7, 1 - .35 * (i >> 1)], i * 4);
    mk(strip(96, vN, { aV: va }), WAY + SIDE + `attribute vec4 aV;varying vec4 vV;varying float vN;void main(){float s=position.x;vec3 a=way(s,aV.x,vec2(aV.y,.0)),b=way(min(s+.01,1.01),aV.x,vec2(aV.y,0.));vec3 p=a+sideOf(a,b)*position.y*mix(26.,2.4,pow(s,.5))*(1.-uC);vV=vec4(s,position.y,aV.z,aV.w);vN=smoothstep(3.,40.,distance(p,cameraPosition));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      `varying vec4 vV;varying float vN;void main(){float s=vV.x,y=vV.y;float g=smoothstep(s*.8,s*.8+.25,uA*1.25-.2);if(g<.002)discard;float x=s*9.-uW*.55+vV.z,k=y+(noise(vec2(x*.7,vV.z))-.5)*.7;
        float th=pow(noise(vec2(x*.5,k*9.+vV.z)),2.)*.8+pow(noise(vec2(x*1.1,k*26.)),3.)*1.1,cl=fbm(vec2(x*.9,k*2.2+vV.z));float e=pow(max(0.,1.-y*y),1.6);gl_FragColor=vec4(vec3(.060+.075*s)*(th*.75+smoothstep(.42,.85,cl)*.55)*e*g*vV.w*vN*smoothstep(1.,.86,s)*(1.+uE),1.);}`, -6, glow);
    const sN = phone ? 220 : 460, sa = new Float32Array(sN * 4), gs = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.3; for (let i = 0; i < sN; i++) sa.set([Math.random(), gs(), gs(), Math.random()], i * 4);
    mk(strip(10, sN, { aS: sa }), WAY + SIDE + `attribute vec4 aS;varying vec3 vL;void main(){float i=step(.5,fract(aS.w*37.)),t=fract(aS.x+uW*(.055+.05*aS.w)),l=(.020+.055*aS.w)*(1.+uE),s=max(0.,t-l*(1.-position.x));vec3 a=way(s,i,aS.yz),b=way(s+.004,i,aS.yz);float D=distance(a,cameraPosition);vec3 p=a+sideOf(a,b)*position.y*(D*.00075+.004)*(.6+1.3*pow(aS.w,6.));
      float g=smoothstep(s*.8,s*.8+.2,uA*1.25-.2);vL=vec3(position.x,position.y,g*smoothstep(0.,.06,t)*(1.-smoothstep(.93,1.,t))*smoothstep(4.,22.,D)*(.5+.9*fract(aS.w*91.)));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, `varying vec3 vL;void main(){float k=pow(vL.x,2.6)*(1.-vL.y*vL.y)*vL.z;gl_FragColor=vec4(vec3(.40)*k+vec3(1.1)*smoothstep(.93,1.,vL.x)*k,1.);}`, -2, glow);
    const dN = phone ? 3200 : 7600, da = new Float32Array(dN * 4), dg = new THREE.BufferGeometry(); for (let i = 0; i < dN; i++) da.set([Math.random(), gs() * 1.15, gs() * 1.3, Math.random()], i * 4); dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(dN * 3), 3)); dg.setAttribute('aS', new THREE.BufferAttribute(da, 4));
    const dust = new THREE.Points(dg, mat({ ...glow, uniforms: U, vertexShader: HEAD + WAY + `attribute vec4 aS;varying vec2 vC;void main(){float i=step(.5,fract(aS.w*53.)),s=fract(aS.x+uW*(.020+.022*fract(aS.w*7.)));vec3 p=way(s,i,aS.yz*1.25);vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;float big=pow(aS.w,16.),g=smoothstep(s*.8,s*.8+.2,uA*1.25-.2);
      vC=vec2(g*smoothstep(0.,.05,s)*(1.-smoothstep(.92,1.,s))*(.30+.70*fract(aS.w*31.))*(.7+.3*sin(uTime*(2.+5.*aS.w)+aS.w*90.))*smoothstep(3.,16.,-m.z),big);gl_PointSize=clamp((70.+120.*fract(aS.w*17.))/max(-m.z,1.),1.3,3.2)*(1.+5.*big);}`, fragmentShader: `varying vec2 vC;void main(){vec2 q=(gl_PointCoord-.5)*2.;float d=length(q),x=max(0.,1.-abs(q.x*q.y)*70.-d)*vC.y;gl_FragColor=vec4(vec3(.62)*vC.x*(pow(max(0.,1.-d*mix(1.,2.6,vC.y)),2.)+x*.9),1.);}` })); dust.frustumCulled = false; dust.renderOrder = -2; dust.layers.set(1); this.grp.add(dust);

    /* 4. 命盘：每只怪物脚下和身周各一圈，被钉死在星图上；收尾时一根银丝牵进黑洞 */
    const fN = this.fN = 18; this.fa = new THREE.InstancedBufferAttribute(new Float32Array(fN * 8), 4).setUsage(THREE.DynamicDrawUsage); this.fb = new THREE.InstancedBufferAttribute(new Float32Array(fN * 8), 4).setUsage(THREE.DynamicDrawUsage);
    const sg = this.sg = strip(72, fN * 2, {}); sg.setAttribute('aF', this.fa); sg.setAttribute('aK', this.fb); sg.instanceCount = 0;
    this.seal = mk(sg, `attribute vec4 aF,aK;varying vec3 vU;varying vec2 vQ;void main(){float a=position.x*6.28318,k=aK.x,R=aF.w*mix(2.2,1.,k)*(1.+position.y*.13);vec3 p=vec3(cos(a),0.,sin(a))*R;float s=aK.y;p=vec3(p.x*cos(s)-p.y*sin(s),p.x*sin(s)+p.y*cos(s),p.z);p=vec3(p.x,p.y*cos(s*.7)-p.z*sin(s*.7),p.y*sin(s*.7)+p.z*cos(s*.7));vU=vec3(position.x+uW*.09*(s==0.?1.:-1.),position.y*.5+.5,position.x);vQ=vec2(k,aK.z);gl_Position=projectionMatrix*viewMatrix*vec4(aF.xyz+p,1.);}`,
      `varying vec3 vU;varying vec2 vQ;void main(){if(vU.z>vQ.x*1.05)discard;float v=vU.y,fv=fwidth(v),d=vU.x*48.,fd=fwidth(d);float L=smoothstep(.05+fv,.05,abs(v-.92))+.6*smoothstep(.03+fv,.03,abs(v-.40))+smoothstep(.10+fd,.10,abs(fract(d)-.5))*step(.40,v)*step(v,.66)*.8+smoothstep(.06+fd/6.,.06,abs(fract(d/6.)-.5))*step(.40,v)*step(v,.92);float e=smoothstep(.30,.36,v)*0.+step(.5,fract(vU.x*3.))*smoothstep(.06+fv,.06,abs(v-.12));gl_FragColor=vec4(vec3(.17)*(L+e)*vQ.y*(1.+3.*smoothstep(.6,1.,cos(vU.x*6.283+uW*2.))),1.);}`, 4, glow, 1);
    this.seal.material.depthTest = true;
    this.ta = new THREE.InstancedBufferAttribute(new Float32Array(fN * 3 * 4), 4).setUsage(THREE.DynamicDrawUsage); const tg = this.tg = strip(28, fN * 3, {}); tg.setAttribute('aF', this.ta); tg.instanceCount = 0;
    mk(tg, SIDE + `attribute vec4 aF;varying vec3 vL;vec3 P(float s){float j=fract(aF.w)*40.;vec3 a=aF.xyz,b=HC;vec3 p=mix(a,b,s);float w=sin(s*3.1416);return p+vec3(sin(s*7.+j+uW*2.)*w*5.,(1.-s)*s*18.+cos(s*6.+j)*w*2.,0.);}void main(){float s=position.x;vec3 a=P(s),b=P(s+.01);float D=distance(a,cameraPosition);vL=vec3(s,position.y,fract(aF.w)*9.);gl_Position=projectionMatrix*viewMatrix*vec4(a+sideOf(a,b)*position.y*(D*.0011+.006),1.);}`, `varying vec3 vL;void main(){float h=uK*1.5;float k=smoothstep(h,h-.12,vL.x)*(1.-vL.y*vL.y);float f=pow(.5+.5*sin(vL.x*46.-uW*30.+vL.z),4.);gl_FragColor=vec4(vec3(.5)*k*(.28+1.5*f)*smoothstep(0.,.05,uK)*(1.-smoothstep(.86,1.,vL.x)),1.);}`, 3, glow, 1);

    /* 5. 坍缩之后：一点星芒横贯画面，光环扫过头顶 */
    const top = this.top = new THREE.Group(); top.visible = false; scene.add(top);
    mk(quad, `varying vec2 vU;void main(){vec4 c=projectionMatrix*viewMatrix*vec4(HC,1.);vU=position.xy;gl_Position=vec4(c.xy/c.w+position.xy*vec2(1.9,1.9),0.,1.);}`, `uniform float uX;varying vec2 vU;void main(){vec2 p=vU*vec2(uX,1.);float l=length(p),k=exp(-uB*5.5),a=atan(p.y,p.x);float h=exp(-abs(p.y)*(150.+uB*300.))*exp(-abs(p.x)*(.7+uB*1.2)),v=exp(-abs(p.x)*220.)*exp(-abs(p.y)*4.2);float ry=pow(noise(vec2(a*9.,3.)),5.)*exp(-l*2.6)*2.;
      float I=(h*3.4+v*1.5+exp(-l*22.)*3.6+exp(-l*5.)*.08+ry*.30)*k;gl_FragColor=vec4(vec3(min(I,3.2)),1.);}`, 9, { ...glow, depthTest: false }, 1, { uX: (this.uX = { value: 1.7 }) }, top);
    mk(strip(160), `varying vec3 vU;void main(){float a=position.x*6.28318,q=1.-exp(-max(uB,0.)*2.1),R=4.+185.*q,w=3.+30.*q;vec3 p=vec3(cos(a),0.,sin(a))*(R+position.y*w);p=vec3(p.x*.976+p.y*.22,-p.x*.22+p.y*.976,p.z);float s=.17;p=vec3(p.x,p.y*cos(s)-p.z*sin(s),p.y*sin(s)+p.z*cos(s));vU=vec3(position.x,position.y*.5+.5,R);gl_Position=projectionMatrix*viewMatrix*vec4(HC+p,1.);}`,
      `varying vec3 vU;void main(){float x=vU.x*90.,v=vU.y;float th=pow(noise(vec2(x*2.,v*1.4-uB*2.)),2.)*1.6+pow(noise(vec2(x*7.,v*2.)),4.)*2.;gl_FragColor=vec4(vec3(1.)*(smoothstep(.55,.97,v)*smoothstep(1.,.97,v)*.55+th*v*v*.15)*exp(-uB*2.3)*smoothstep(0.,.05,uB),1.);}`, 8, glow, 1, {}, top);
    this.ink();
  }
  /* 星图上的字和星点：二十八宿、二十四节气、干支。整张画在一块画布上 */
  ink() {
    const c = this.cv = document.createElement('canvas'); c.width = 4096; c.height = 512; const x = c.getContext('2d'), F = '"Noto Serif SC","Songti SC","Noto Serif CJK SC","STSong",serif', T = ['角亢氐房心尾箕斗牛女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸', '甲子乙丑丙寅丁卯戊辰己巳庚午辛未壬申癸酉甲戌乙亥', '立春雨水惊蛰春分清明谷雨立夏小满芒种夏至小暑大暑立秋处暑白露秋分寒露霜降立冬小雪大雪冬至小寒大寒'];
    const draw = () => { x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, 4096, 512); x.textAlign = 'center'; x.textBaseline = 'middle'; let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      T.forEach((s, k) => { const n = k ? s.length / 2 : s.length, W = 4096 / n, y0 = (3 - k) * 128; for (let i = 0; i < n; i++) { const X = (i + .5) * W; x.save(); x.translate(X - (k ? 0 : W * .24), y0 + 66); x.scale(.77, 1); x.fillStyle = '#fff'; if (k) { x.font = `900 58px ${F}`; x.fillText(s[i * 2], 0, -31); x.fillText(s[i * 2 + 1], 0, 31); } else { x.font = `900 98px ${F}`; x.fillText(s[i], 0, 0); } x.restore();
          const m = 3 + Math.floor(r() * 4), P = []; for (let j = 0; j < m; j++) P.push([X + (k ? W * .30 : W * .04) + j / (m - 1) * W * (k ? .40 : .38), y0 + 24 + r() * 80]); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 2; x.beginPath(); P.forEach((p, j) => j ? x.lineTo(...p) : x.moveTo(...p)); x.stroke(); for (const p of P) { const R = 3.5 + r() * 4; x.fillStyle = '#000'; x.beginPath(); x.ellipse(p[0], p[1], (R + 4) * .77, R + 4, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(p[0], p[1], R * .77, R, 0, 0, 7); x.fill(); } } });
      if (this.U.tN.value) this.U.tN.value.needsUpdate = true; };
    draw(); const t = this.U.tN.value = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; try { document.fonts.load('900 98px "Noto Serif SC"', T.join('')).then(f => f.length && draw()).catch(() => { }); } catch (e) { }
  }
  /* 从屏幕每一点射出一条光，沿弯曲的空间走，记下它第一次、第二次穿过吸积盘的位置。只算一次 */
  bake(R) {
    if (this.U.tG.value) return; const S = 640, rt = new THREE.WebGLRenderTarget(S, S, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }), sc = new THREE.Scene(), cm = new THREE.Camera(), m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, vertexShader: 'varying vec2 vU;void main(){vU=position.xy;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 vU;const float S=.9816,C=.1908;void main(){
      vec2 p=vU*13.;p=mat2(.976,.218,-.218,.976)*p;vec3 x=vec3(p,20.),v=vec3(0.,0.,-1.),n=vec3(0.,S,C),e=vec3(0.,C,-S);vec3 L=cross(x,v);float h=dot(L,L),d0=dot(x,n);vec2 A=vec2(0.),B=vec2(0.);int k=0;bool cap=false;
      for(int i=0;i<520;i++){float r=length(x),dt=clamp(r*.045,.012,.9);vec3 o=x;v-=1.5*h*x/(r*r*r*r*r)*dt;x+=v*dt;float d1=dot(x,n);if(d0*d1<0.){vec3 q=mix(o,x,d0/(d0-d1));vec2 w=vec2(q.x,dot(q,e));w*=min(1.,40./length(w));if(k==0)A=w;else if(k==1)B=w;k++;}d0=d1;if(r<1.03){cap=true;break;}if(r>24.&&dot(x,v)>0.)break;}
      vec2 u=normalize(vec2(v.x,dot(v,e))+1e-5)*40.;if(!cap){if(k==0)A=u;if(k<2)B=u;}gl_FragColor=vec4(A,B);}` })); m.frustumCulled = false; sc.add(m);
    const old = R.getRenderTarget(); R.setRenderTarget(rt); R.render(sc, cm); R.setRenderTarget(old); m.geometry.dispose(); m.material.dispose(); this.U.tG.value = rt.texture;
  }
  start() { this.on = 1; this.U.uW.value = rnd(4, 9); this.U.uS.value = this.U.uC.value = this.U.uK.value = 0; this.U.uB.value = -1; }
  stop() { this.on = 0; this.U.uC.value = this.U.uK.value = this.U.uS.value = 0; this.U.uB.value = -1; this.top.visible = false; this.sg.instanceCount = this.tg.instanceCount = 0; }
  burst() { this.top.visible = true; this.U.uB.value = 0; }
  after(raw) { if (!this.top.visible) return; const b = this.U.uB; b.value += raw; if (b.value > 1.9) { b.value = -1; this.top.visible = false; } }
  /* t：归墟展开后的秒数；foes：场上的怪物 */
  tick(t, raw, foes, T) {
    const U = this.U; U.uW.value += raw * (1 + 3.2 * U.uE.value); U.uS.value = smooth(T.hole + .45, T.hole + 2.1, t); U.uK.value = clamp((t - T.eat) / 1.1);
    let n = 0, m = 0; const A = this.fa.array, B = this.fb.array, C = this.ta.array, k = smooth(T.hole - .2, T.hole + .9, t), f0 = 1 - smooth(T.eat + .05, T.eat + .55, t); if (t < T.end) for (const f of foes) { if (f.dead || n >= this.fN) continue; const c = f.center(), r = f.r * (f.boss ? 1.5 : 1.25); for (let j = 0; j < 2; j++) { const i = (n * 2 + j) * 4; A[i] = c.x; A[i + 1] = j ? c.y : Math.max(.06, f.boss ? .1 : f.g.position.y + .06); A[i + 2] = c.z; A[i + 3] = r * (j ? 1.05 : 1.30); B[i] = clamp(k * 1.4 - j * .3 - (n % 5) * .02); B[i + 1] = j ? .42 : 0; B[i + 2] = f0; } if (t > T.eat) for (let j = 0; j < 3; j++) { const i = m * 4; C[i] = c.x + (j - 1) * r * .35; C[i + 1] = c.y; C[i + 2] = c.z; C[i + 3] = (n * .137 + j * .31) % 1; m++; } n++; }
    this.sg.instanceCount = f0 > .01 ? n * 2 : 0; this.tg.instanceCount = m; this.fa.needsUpdate = this.fb.needsUpdate = this.ta.needsUpdate = true;
  }
}
