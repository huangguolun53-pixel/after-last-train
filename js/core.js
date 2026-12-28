/* 共享的渲染基础：全局 uniform、雾与“归墟”的世界着色、几何体拼装工具 */
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/* 取一张贴图：网络断断续续的时候自己多试几次，不会因为少了一张就整场都是糊的。
   地址后面跟着和脚本一样的版本号，更新以后不会拿到旧图 */
const Pics = { n: 0, d: 0, v: (document.querySelector('script[src*="core.js"]') || { src: '' }).src.replace(/^[^?]*/, '') };
const pic = async u => {
  Pics.n++; for (let k = 0; ; k++) try { const i = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('tex ' + u)); i.src = u + Pics.v; }); Pics.d++; return i; } catch (e) { if (k > 4) { Pics.d++; throw e; } await new Promise(r => setTimeout(r, [400, 1000, 2000, 4000, 7000][k])); }
};
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };

/* 搭场景时换成固定的随机数：每次搭出来都一模一样，才能用上 Blender 里烘好的阴影 */
const RS = { r0: Math.random, s: 0, on(n) { this.s = n; Math.random = () => { this.s = (this.s * 48271) % 2147483647; return this.s / 2147483647; }; }, off() { Math.random = this.r0; this.s = 0; }, iso(k, f) { if (!this.s) return f(); const s = this.s; let h = 7; for (const c of k) h = (h * 131 + c.charCodeAt(0)) % 2147483629; this.s = h + 1; const v = f(); this.s = s; return v; } };
const TEX1 = (r, g, b, a) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1); t.needsUpdate = true; return t; };
const G = {   // 所有材质共用同一份 uniform
  uDt: { value: TEX1(128, 128, 158, 0) }, uAoT: { value: TEX1(255, 255, 255, 255) }, uAoR: { value: new THREE.Vector4(0, 0, 0, 0) },
  uTime: { value: 0 }, uRainT: { value: 0 }, uFreeze: { value: 0 },
  uDomR: { value: 0 }, uFlashP: { value: V3() }, uFlashC: { value: V3() },
  uK1: { value: V3(0, 0, 1) }, uK2: { value: V3(0, 1, 0) }, uDrain: { value: 0 }, uViolet: { value: 0 }, uDawn: { value: 0 }, uMono: { value: 0 }, uGloom: { value: 0 }, uBlack: { value: 0 }, uLf: { value: new THREE.Vector4(1, 1, 1, 1) }, uDark: { value: 0 }, uOutR: { value: 999 }, uFire: { value: 0 }, uFireR: { value: 0 }, uLit: { value: 0 }, uBolt: { value: 0 }, uIn: { value: 0 }, uBore: { value: new THREE.Vector4(0, 7, -21, 0) }, uBoreR: { value: 0 }, uMist: { value: 0 }, uLune: { value: 0 }, uDm: { value: 1 }, uLuneD: { value: V3(0, 1, 0) }, uAq: { value: new THREE.Vector4(0, 9, 1, 0) }, uPl: { value: new THREE.Vector4(0, 0, 1, 0) }, uLP: { value: Array.from({ length: 7 }, () => new THREE.Vector4(0, 99, 0, 1)) }, uLC: { value: Array.from({ length: 7 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uHP: { value: V3(-4.05, .70, -35.7) }, uHD: { value: V3(.1980, -.045, .9792) },
  uTorP: { value: V3(.3, 1.5, 0) }, uTorD: { value: V3(0, 0, -1) }, uTor: { value: 1 }
};

const COMMON = /* glsl */`
uniform vec3 uK1,uK2;vec3 kt(vec3 c){float w=min(c.r,min(c.g,c.b));vec3 d=c-w;return vec3(w+d.r,w,w)+d.b*uK1+d.g*uK2;}
uniform float uMono,uTime,uRainT,uFreeze,uDomR,uDrain,uViolet,uDawn,uGloom,uBlack; uniform vec3 uFlashP,uFlashC,uTorP,uTorD;uniform float uTor,uFire,uFireR,uOutR,uLit,uDark,uBolt,uIn,uBoreR;uniform vec4 uBore,uLf,uPl,uLP[7],uLC[7];uniform vec3 uHP,uHD,uLuneD;uniform float uMist,uLune,uDm;uniform vec4 uAq;
vec2 toC(vec2 p){return vec2(uPl.z*p.x+uPl.w*p.y,-uPl.w*p.x+uPl.z*p.y)+uPl.xy;}   // 画面坐标 → 城市坐标
float inR(vec2 p,vec4 r){return step(r.x,p.x)*step(p.x,r.y)*step(r.z,p.y)*step(p.y,r.w);}
float flatK(vec2 p){return max(max(max(inR(p,vec4(11.8,22.5,30.2,42.4)),max(inR(p,vec4(-16.6,-9.6,104.4,118.4)),inR(p,vec4(-12.4,-6.6,118.4,122.5)))),max(inR(p,vec4(5.2,22.4,42.4,45.6)),inR(p,vec4(19.2,22.4,45.6,59.)))),max(inR(p,vec4(12.8,19.2,55.8,59.)),inR(p,vec4(12.8,16.,59.,62.))));}
float laneK(vec2 p){return max(max(inR(p,vec4(-12.4,-9.2,10.8,30.4)),inR(p,vec4(-21.2,-9.2,27.2,30.4))),max(max(inR(p,vec4(-27.2,-17.8,26.,38.2)),inR(p,vec4(-21.6,-18.6,38.2,50.4))),inR(p,vec4(-21.6,-5.2,47.4,50.4))));}
float deepR(vec2 p,float y){return max(max(inR(p,vec4(3.7,7.3,131.9,194.6))*step(y,2.6),inR(p,vec4(.6,9.1,190.,262.))*step(y,4.1)),max(inR(p,vec4(9.,31.2,214.,256.2))*step(y,3.1),inR(p,vec4(-22.8,-19.,67.2,70.8))*step(y,2.5)));}
float roof2(vec2 p,float y){return max(max(max(inR(p,vec4(2.4,7.8,1.8,9.2))*step(y,3.3),inR(p,vec4(-6.5,6.5,-144.2,-133.))*step(y,2.9)),max(inR(p,vec4(-1.4,11.2,-170.4,-143.8)),inR(p,vec4(2.9,21.7,-167.6,-149.9)))*step(y,2.9)),max(max(inR(p,vec4(17.3,20.7,-182.2,-167.)),inR(p,vec4(8.7,20.7,-190.8,-181.9)))*step(y,2.8),inR(p,vec4(-.7,20.7,-210.3,-190.5))*step(y,6.4)));}
float roofed(vec2 p,float y){if(p.x>200.)return roof2(p-vec2(300.,0.),y);return max(max(inR(p,vec4(-5.2,5.2,12.,60.))*step(y,7.6),inR(p,vec4(-9.5,9.5,94.,118.4))*step(y,4.6)),max(max(inR(p,vec4(-75.,75.,-46.4,-39.6))*step(y,9.),inR(p,vec4(-6.6,-.9,118.4,174.))*step(y,4.4)),max(inR(p,vec4(-9.2,-5.2,47.4,50.4))*step(y,3.3),max(flatK(p)*step(y,2.75),deepR(p,y)))));}
float dkK(vec3 w){return max(uDark,smoothstep(uOutR,uOutR+2.5,length(w.xz)));}   // 这个地方停电了没有
const vec3 TORCH=vec3(1.,.90,.74);
float h11(float n){return fract(sin(n*127.1)*43758.5453);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n+3.1));}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+7.1;a*=.5;}return s;}
#ifdef FRAG
uniform sampler2D uDt,uAoT;uniform vec4 uAoR;
float aoG(vec2 p){vec2 u=(p+uAoR.xy)*uAoR.zw;return uAoR.z<=0.||u.x<0.||u.y<0.||u.x>1.||u.y>1.?1.:texture2D(uAoT,u).r;} // 地面的环境光遮蔽：Blender 里从上往下烘的一张图，按城市坐标取
vec2 dtA(inout vec3 a,vec2 q,float d,float k){vec4 D=texture2D(uDt,q*1.25),E=texture2D(uDt,q.yx*.31+.3);float n=smoothstep(9.,1.5,d)*k;a*=mix(1.,.46+.86*D.z,n)*mix(1.,.70+.48*E.z,k*.8);a=mix(a,a*vec3(.52,.46,.38),E.w*.42*k);return (D.xy*2.-1.)*n+(E.xy*2.-1.)*.45*k*smoothstep(26.,6.,d);} // 近看的划痕、麻点、积灰
#endif
const vec3 VOID=vec3(.0016,.0015,.0017);   // 归墟的底色：近乎纯黑的漆面
float sinkK(vec3 w){float k=uDomR>.01?smoothstep(0.,24.,uDomR-length(w.xz)-2.):0.;return uGloom>.01?max(k,smoothstep(.20,.92,uGloom)*max(uIn,smoothstep(-20.,-30.,w.z)*smoothstep(46.,34.,abs(w.x)))):k;}   // 城市折进地面
float stars(vec3 d,float s,float cut){ // 圆的星点，最亮的几颗带十字星芒
  vec2 q=vec2(atan(d.x,-d.z)*s,asin(clamp(d.y,-1.,1.))*s);vec2 i=floor(q),f=fract(q)-.5;float r=h21(i+s);if(r<cut)return 0.;
  f-=(h22(i+3.)-.5)*.6;float m=h21(i+9.),sz=.045+.055*pow(m,5.);f/=sz;float l=length(f);
  return (smoothstep(1.,.1,l)+.20*exp(-l*1.1)+step(.93,m)*max(0.,1.-l*.22)*exp(-min(abs(f.x),abs(f.y))*5.)*.8)*(.6+.4*sin(uTime*(1.+2.*r)+r*90.))*(.25+h21(i+21.));}
const vec3 HOLE=vec3(0.,.2933,-.9560);   // 雨眼的方向
vec3 cosmos(vec3 d){
  // 雨眼周围的星光被拽弯
  float ca=clamp(dot(d,HOLE),-1.,1.),an=acos(ca);if(an<1.2){vec3 tn=normalize(d-HOLE*ca+1e-5);float sw=.34*exp(-an*2.6),pl=.045/(an+.10);vec3 sd=cross(HOLE,tn);d=normalize(HOLE*cos(an-pl)+(tn*cos(sw)+sd*sin(sw))*sin(max(an-pl,.0)));}
  float a=atan(d.x,-d.z),h=d.y;vec3 c=VOID+vec3(.0032,.0024,.0016)*exp(-abs(h)*6.);
  float w=h-.40-.17*sin(a*1.3+.5);vec2 u=vec2(a*2.2+uTime*.012,h*4.);float n=fbm(u+fbm(u*1.7+uTime*.02)*1.3);
  float band=exp(-w*w*20.);                                             // 倒悬的雨水之河
  float wash=pow(max(fbm(u*.9+n*2.6)-.36,0.)*2.,2.);                    // 黑底上极淡的水墨晕染
  c+=band*(vec3(.022)*wash);
  float dk=smoothstep(.45,.75,fbm(u*2.3+4.));c*=1.-.55*dk*band;
  c+=vec3(.80,.83,.88)*stars(d,26.,.86)*.8+vec3(1.,.74,.42)*stars(d,43.,.88-.2*band)*.7+vec3(.80,.72,.60)*stars(d,78.,.86-.3*band)*.4;
  return c;}
vec3 haze(vec3 dir){ // 雨夜的城市天光：上方墨绿，地平线泛暖
  float h=clamp(dir.y,0.,1.);
  vec3 night=mix(vec3(.0074,.0094,.0108),vec3(.0011,.0018,.0026),pow(h,.36));
  vec3 dawn=mix(vec3(.62,.34,.24),vec3(.09,.17,.24),pow(h,.42));
  return mix(mix(night*(1.-.62*uDark)*(1.+.55*uLit)+uBolt*vec3(.030,.038,.056)*(.5+.9*h),dawn,uDawn),vec3(.0050,.0072,.0082),uGloom*.92)+uViolet*vec3(.022,.004,.045)*(1.-h)+uFire*vec3(.024,.0040,.0006)*(1.05-.55*h)+(uMist>.001?uMist*(1.-uGloom)*(1.-.75*uDark)*(vec3(.0050,.0070,.0092)*(1.05-h)+vec3(.016,.020,.026)*uLune*pow(max(dot(dir,uLuneD),0.),5.)):vec3(0.));
}
// 手电：你手里唯一可靠的光
float torchK(vec3 wp,out vec3 l){vec3 d=uTorP-wp;float D=length(d);l=d/D;float c=dot(-l,uTorD);float hot=smoothstep(.950,.993,c),mid=smoothstep(.865,.975,c),rim=smoothstep(.70,.92,c);return uTor*(hot*.62+mid*.24+rim*.030)*(.90+.10*noise(vec2(uTime*5.,3.)))*6.8/(2.9+D*.06+D*D*.0185);}
vec3 torch(vec3 wp,vec3 n){vec3 l;float k=torchK(wp,l);return TORCH*k*max(dot(n,l),0.);}
/* 街上真实存在的光源：四盏钠灯、三台售货机、一辆还亮着车灯的弃车。楼、路、车、僵尸都由它们照亮 */
const vec3 SOD=vec3(1.,.50,.17),COOL=vec3(.72,.92,1.),HEAD=vec3(1.,.90,.72);
float vendF(float k){return k<.5?1.:k<1.5?uLf.w:.9;}
vec3 AMB(vec3 n){return uDm*uLune*(1.-.94*uIn)*(1.-.55*uDark)*(1.-uGloom)*(1.-uDrain*.7)*vec3(.030,.041,.058)*max(dot(n,uLuneD)*.85+.15,0.)+uDm*vec3(.0066,.0088,.0114)*(.62+.38*n.y)*(1.-.68*uDark)*(1.+.55*uLit)+uBolt*vec3(.30,.38,.54)*(.045+.62*pow(max(dot(n,vec3(-.60,.50,.62)),0.),1.6));}
vec3 headE(vec3 wp,vec3 n){vec3 d=wp-uHP;float L=length(d);d/=L;return HEAD*uLf.z*smoothstep(.955,.997,dot(d,uHD))*max(dot(n,-d)*.9+.1,0.)*7./(1.+L*L*.010);}
// 燎原：火海从脚下往上照，墙根最亮，越高越暗，忽明忽暗
vec3 fireE(vec3 w,vec3 n){if(uFire<.003)return vec3(0.);float k=uFire*smoothstep(uFireR+3.,uFireR-5.,length(w.xz)),y=max(w.y,0.),f=.74+.42*noise(vec2(w.x*.19+uTime*2.1,w.z*.19-uTime*1.7));return vec3(1.,.235,.032)*k*f*(.52*exp(-y*.055)*(.52-.48*n.y)+.55*exp(-y*.50));}
vec3 street(vec3 wp,vec3 n){
  vec3 E=headE(wp,n);for(int i=0;i<7;i++){vec3 d=uLP[i].xyz-wp;float q=dot(d,d)+.02;vec3 l=d*inversesqrt(q);E+=uLC[i].rgb*mix(1.,smoothstep(.10,.80,l.y),uLC[i].w)*max(dot(n,l)*.86+.14,0.)/(1.+q*uLP[i].w);}
  return E*uDm*(1.-uDrain*.92)*(1.-uGloom)*(1.-uDark)+fireE(wp,n);}
// 反射方向上能看见什么：低空的雾光、几盏灯、远处零星的窗
vec3 envR(vec3 wp,vec3 r,float s){
  float g=(s+8.)*.0085;vec3 c=mix(vec3(.0030,.0040,.0052),vec3(.012,.015,.018),smoothstep(-.12,.10,r.y)*smoothstep(1.,.12,r.y)),q=vec3(0.);
  for(int i=0;i<7;i++){vec3 d=uLP[i].xyz-wp;float e=dot(d,d)+.02;q+=uLC[i].rgb*pow(max(dot(r,d*inversesqrt(e)),0.),s*mix(.5,1.,uLC[i].w))/(1.+e*mix(.012,.0022,uLC[i].w));}
  {vec3 d=uHP-wp;float e=dot(d,d);q+=HEAD*uLf.z*2.4*pow(max(dot(r,d*inversesqrt(e)),0.),s)/(1.+e*.0022);}c+=q*.36*g*(1.-uDrain*.9)*(1.-uGloom)*(1.-uDark);
  vec2 rc=toC(r.xz)-uPl.xy;float a=atan(rc.x,-rc.y);c+=exp(-pow((r.y-.16)*4.5,2.))*mix(vec3(.10,.055,.026),vec3(.04,.075,.080),step(.5,fract(a*1.9)))*smoothstep(.50,.80,noise(vec2(a*11.,r.y*9.)))*(1.-.94*uIn)*(1.-uDrain*.9)*(1.-uGloom)*(1.-uDark);return c;}
// 空气里的散射：雾、雨丝、灯光周围的光晕
vec3 airL(vec3 wp){vec3 E=vec3(0.),d=wp-uHP;float L=length(d);for(int i=0;i<7;i++){vec3 e=uLP[i].xyz-wp;float q=dot(e,e)+.02;E+=uLC[i].rgb*mix(.5,smoothstep(.10,.80,e.y*inversesqrt(q)),uLC[i].w)/(1.+q*uLP[i].w);}return (E+HEAD*uLf.z*smoothstep(.95,.999,dot(d/L,uHD))*2.4/(1.+L*.05))*(1.-uDrain*.92)*(1.-uGloom)*(1.-uDark)+vec3(1.,.22,.03)*uFire*.15;}
float domIn(vec3 wp){return uDomR>.01?smoothstep(uDomR+.2,uDomR-1.8,length(wp.xz)):0.;}
vec3 flash(vec3 wp,vec3 n){vec3 d=uFlashP-wp;float q=dot(d,d);return uFlashC*max(dot(n,d)/sqrt(q+.01)*.7+.3,0.)/(1.+q*.09);}
#if defined(CUT)&&defined(FRAG)
uniform vec4 uCut,uCut2;uniform float uDis,uHot;uniform vec3 uEdge; // 被斩开的一半：刀口另一侧不画，之后化成灰
#endif
vec3 world(vec3 c,vec3 wp,float keep){
#ifdef FRAG
  if(keep<.5&&wp.y>.06&&wp.y<2.3&&(uDomR>.01||uGloom>.01)&&dot(wp.xz,wp.xz)<200.){float sk=sinkK(vec3(wp.x,0.,wp.z));if(sk>.02&&(wp.y+.6*sk*sk)/(1.-.998*sk)>2.7)discard;} // 屋顶折下来时不要糊在脸上
  if(uBore.w>.001&&keep<.5&&wp.y>.06){vec3 A=vec3(0.,1.85,0.),D=uBore.xyz-A;float L=length(D),t=dot(wp-A,D)/L;vec3 q=wp-A-D*clamp(t/L,0.,1.);float R=mix(.8,uBoreR,clamp(t/L,0.,1.));float e=(R-length(q))*.55+(noise(wp.xy*1.7+wp.z*vec2(1.5,1.1))+noise(wp.zy*4.3+wp.x*vec2(3.1,2.3))*.5-.75)*2.2;e=mix(-3.,e,uBore.w);if(e>0.)discard;c+=vec3(.62,.16,1.9)*exp(e*3.3)*1.35*step(-3.,t);}
#endif
#if defined(CUT)&&defined(FRAG)
  float cutD=dot(wp,uCut.xyz)-uCut.w,cutE=dot(uCut2,uCut2)>0.?dot(wp,uCut2.xyz)-uCut2.w:-9.;if(max(cutD,cutE)>0.)discard;cutD=max(cutD,cutE);float ash=noise(wp.xy*5.+wp.z*3.)*.7+noise(wp.xy*17.)*.3;if(ash<uDis*1.05)discard;
  if(!gl_FrontFacing)c=mix(c,vec3(.020,.030,.034),.8);c+=uEdge*(exp(cutD*30.)*2.6*uHot+smoothstep(.12,.0,ash-uDis*1.05)*step(.01,uDis)*.9);
#endif
  vec3 v=wp-cameraPosition;float d=length(v);
  if(uAq.x>.001){vec2 q=toC(wp.xz);float cy=cameraPosition.y,yy=uAq.y,L=d,iw=step(wp.y,yy),zi=step(q.y,-138.85),ci=step(uPl.y,-138.85);if(zi*ci<.5)L*=zi+ci<.5?0.:clamp(mix(q.y+138.85,uPl.y+138.85,ci)/mix(q.y-uPl.y,uPl.y-q.y,ci),0.,1.);iw*=zi;if(cy<yy)L*=mix(clamp((yy-cy)/max(wp.y-cy,1e-3),0.,1.),1.,iw);else L*=iw*clamp((yy-wp.y)/max(cy-wp.y,1e-3),0.,1.); // 整间屋子泡在水里：红光先被吃掉，远处化进蓝绿，墙上爬着水纹
    vec2 p=q*.8+wp.y*.42;float w1=abs(noise(p*1.5+uTime*.31)-.5),w2=abs(noise(p.yx*2.1-uTime*.26)-.5),ca=pow(max(0.,1.-(w1+w2)*2.3),4.);c=c*(1.+iw*uAq.w*ca*2.6)+iw*uAq.w*ca*vec3(.0008,.0042,.0044);
    vec3 dv=v/d;float az=atan(dv.x,-dv.z);vec3 wc=vec3(.0014,.0150,.0178)*uAq.z*(.35+1.1*smoothstep(-.5,.9,dv.y))*(.75+.6*pow(noise(vec2(az*5.+uTime*.05,dv.y*1.4)),2.));c=mix(c*exp(-L*vec3(.17,.050,.042)*uAq.x),wc,(1.-exp(-L*.064))*uAq.x);}
  vec3 hz=haze(v/d);c=mix(c,hz,(1.-exp(-pow(d*.0165*(1.+.55*uMist),1.7)))*(1.-.9*min(uAq.x,1.)));if(uMist>.01&&keep<.95){vec2 q=toC(wp.xz);float g=exp(-max(wp.y,0.)*1.25)*(.18+1.35*noise(q*.15+vec2(uTime*.10,uTime*.045))*noise(q*.41-vec2(uTime*.06,0.)));g*=1.-exp(-d*.060);c=mix(c,hz*1.7+vec3(.003,.004,.005)*uLune,clamp(g*uMist*.80,0.,.80)*(1.-uIn*.9)*(1.-keep*.5));} {vec3 tl;c+=TORCH*torchK(cameraPosition+v*min(1.,9./d),tl)*.0042*smoothstep(4.,30.,d)*(1.-uGloom)*(1.-uDark);}
  float k=domIn(wp);
  if(k>0.){
    c=mix(c,mix(c*vec3(.30,.42,.50),VOID,1.-exp(-d*.03)),k*(1.-keep));
  }
  if(uGloom>0.){float gl=uGloom*(1.-.78*keep),lu=dot(c,vec3(.3,.5,.2));c=mix(c,mix(mix(c,vec3(lu),.6)*vec3(.30,.37,.40),vec3(.0040,.0058,.0066),1.-exp(-pow(d*.034,1.7))),gl);c=min(c,vec3(mix(24.,.07,gl)));}
  if(uDomR>.01)c+=mix(vec3(1.1),vec3(.55),fbm(wp.xz*.7+wp.y))*exp(-abs(length(wp.xz)-uDomR)*.8)*(1.1-keep)*smoothstep(1.,9.,uDomR);
  return c;
}`;

// 边缘像素的插值可能算出 NaN，经泛光会糊满全屏；统一在输出处拦掉
const safe = f => f.replace(/void main\(\)\s*\{/, 'void shade(){') + `
void main(){shade();vec4 o=gl_FragColor;if(any(isnan(o))||any(isinf(o)))o=vec4(0.);${f.includes('KEEPCOLOR') ? '' : 'o.rgb=mix(o.rgb,vec3(dot(o.rgb,vec3(.42,.42,.16))),uMono)*(1.-uBlack);'}gl_FragColor=vec4(clamp(o.rgb,0.,24.),clamp(o.a,0.,1.));}`;
const mat = (o) => new THREE.ShaderMaterial({
  ...o, uniforms: { ...G, ...(o.uniforms || {}) },
  vertexShader: COMMON + o.vertexShader, fragmentShader: '#define FRAG\n' + COMMON + safe(o.fragmentShader)
});
// ShaderMaterial 构造时不会复制 uniform 对象，因此上面的 G 真正被共享

/* ---- 顶点色几何体：颜色 rgb + 自发光 a ---- */
function paint(geo, color, emis = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b, emis], i * 4);
  g.setAttribute('aC', new THREE.BufferAttribute(a, 4));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'aC'].includes(k)) g.deleteAttribute(k);
  return g;
}
const at = (geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  geo.applyMatrix4(new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V3(sx, sy, sz)));
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (a, b, h, s = 16, open = false) => new THREE.CylinderGeometry(a, b, h, s, 1, open);
// 带倒角的盒子：边缘能吃到高光，不再像积木
const rbox = (w, h, d) => { const m = Math.min(w, h, d); return m < .09 ? box(w, h, d) : new THREE.RoundedBoxGeometry(w, h, d, m > .5 ? 2 : 1, Math.min(m * .2, .09)); };
const ball = (r, s = 14) => new THREE.SphereGeometry(r, s, Math.ceil(s * .7));
const merge = list => THREE.mergeGeometries(list);

const SOLID_V = /* glsl */`
attribute vec4 aC; varying vec4 vC; varying vec3 vN,vW,vP;
uniform float uFold,uWob,uWp;void main(){vC=aC;vP=position;vec3 q=position;if(uWob>0.){float k=clamp(-q.y,0.,3.);q.x+=sin(uTime*7.+k*5.+uWp)*k*uWob;q.z+=cos(uTime*5.3+k*4.+uWp)*k*uWob*.8;}vec4 w=modelMatrix*vec4(q,1.);if(uFold>.5){float sk=sinkK(w.xyz);w.y=w.y*(1.-.998*sk)-.6*sk*sk;}vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
const SOLID_F = /* glsl */`
varying vec4 vC; varying vec3 vN,vW,vP; uniform float uHit,uVio,uKeep,uGloss,uFold;
vec2 plane(vec3 p,vec3 n){n=abs(n);return n.y>n.x&&n.y>n.z?p.xz:n.x>n.z?p.zy:p.xy;}
void main(){
  vec3 n=normalize(vN),v=normalize(cameraPosition-vW);if(!gl_FrontFacing)n=-n;
  vec3 a=vC.rgb;float dist=length(cameraPosition-vW),nr=smoothstep(34.,8.,dist)*step(vC.a,1.2);
  vec3 on=normalize(cross(dFdx(vP),dFdy(vP)));vec2 q=plane(vP,on);
  float curv=clamp(length(fwidth(n))/(length(fwidth(vP))+1e-4)*.05,0.,1.);
  float gr=fbm(q*3.1+7.),fine=noise(q*46.);
  float streak=smoothstep(.55,.9,noise(vec2(q.x*13.,q.y*.9)))*(1.-abs(n.y));
  a*=1.-nr*(.42*smoothstep(.40,.75,gr)+.30*streak+.10*fine);          // 污渍与雨水冲痕
  a=mix(a,a*1.35+.05,curv*nr*.55*smoothstep(.35,.6,gr));              // 棱边磨白
  {vec2 nd=dtA(a,q,dist,step(vC.a,1.2)*(1.-step(vC.a,-1.5))*mix(1.,.45,step(vC.a,-.5)));vec3 q0=dFdx(vW),q1=dFdy(vW);vec2 s0=dFdx(q),s1=dFdy(q);vec3 a1=cross(q1,n),a0=cross(n,q0),T=a1*s0.x+a0*s1.x,B=a1*s0.y+a0*s1.y;float dm=max(dot(T,T),dot(B,B));if(dm>1e-20)n=normalize(n+(T*nd.x+B*nd.y)*inversesqrt(dm)*.55);}
  // 挂在表面的水珠
  vec2 g=q*17.,ci=floor(g),cf=fract(g)-.5;float cr=.12+.24*h21(ci+3.);vec2 co=(h22(ci)-.5)*.45;
  float bd=length((cf-co)/vec2(1.,1.25))/cr,bead=step(.58,h21(ci+8.))*smoothstep(1.,.75,bd)*nr*uGloss*smoothstep(16.,6.,dist)*(1.-roofed(toC(vW.xz),vW.y-.2));
  vec2 bn=(cf-co)/cr;n=normalize(n+bead*vec3(bn.x,-bn.y*.8,0.)*.7);
  // 车漆 a=-1、玻璃 a=-2：清漆层倒映街灯；其余是粗糙的湿表面
  float coat=step(vC.a,-.5),gls=step(vC.a,-1.5);float sd=max(dot(n,normalize(vec3(-.6,.5,.5))),0.);
  vec3 lit=AMB(n)*1.25+street(vW,n)+torch(vW,n)*1.1+uGloom*(vec3(.030,.036,.038)+vec3(.115,.108,.100)*(max(dot(n,normalize(vec3(-.9,.25,.35))),0.)+max(dot(n,normalize(vec3(.9,.3,.25))),0.)));
  lit=mix(lit,vec3(.55,.47,.42)*(.7+.5*n.y),uDawn*.6);
  vec3 c=a*lit*(1.-gls*.8);
  float fr=pow(1.-max(dot(n,v),0.),4.);vec3 r=reflect(-v,n);
  vec3 en=envR(vW,r,mix(26.,260.,coat));c+=en*mix(uGloss*(.035+.40*fr),.055+.80*fr,coat)*(1.-uDawn*.5);
  {vec3 tl;float tk=torchK(vW,tl);float h=max(dot(n,normalize(tl+v)),0.);c+=TORCH*tk*(uGloss*pow(h,36.)*.22*(1.-coat)*(1.-.75*uFold)+coat*(pow(h,420.)*1.1+pow(h,40.)*.018));}
  c+=bead*pow(max(dot(r,normalize(vec3(-.3,.85,.45))),0.),14.)*.8;
  float kd=domIn(vW)*uKeep;c=mix(c,a*(vec3(.05,.07,.09)+vec3(.30,.24,.17)*max(n.y,0.))+fr*(vec3(.62,.64,.70)*step(n.x,0.)+vec3(1.25,.72,.30)*step(0.,n.x))*.8,kd*.78);
  c+=a*flash(vW,n)+fr*flash(vW,n)*.35;
  c+=a*max(vC.a,0.)*(1.+.06*sin(uTime*9.+vW.x))*(1.-dkK(vW)*.985);
  c=mix(c,vec3(.40,.07,1.)*(.22+fr*1.3),uVio);
  c+=uHit*vec3(.30,.02,.012);
  gl_FragColor=vec4(world(c,vW,uKeep),1.);
}`;
const solid = (keep = 0, gloss = 1, extra = {}) => mat({
  uniforms: { uHit: { value: 0 }, uVio: { value: 0 }, uKeep: { value: keep }, uFold: { value: 0 }, uWob: { value: 0 }, uWp: { value: 0 }, uGloss: { value: gloss }, ...extra },
  vertexShader: SOLID_V, fragmentShader: SOLID_F
});
