/* 共享的渲染基础：全局 uniform、雾与“归墟”的世界着色、几何体拼装工具 */
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };

const G = {   // 所有材质共用同一份 uniform
  uTime: { value: 0 }, uRainT: { value: 0 }, uFreeze: { value: 0 },
  uDomR: { value: 0 }, uFlashP: { value: V3() }, uFlashC: { value: V3() },
  uDrain: { value: 0 }, uViolet: { value: 0 }, uDawn: { value: 0 }, uMono: { value: 0 }, uGloom: { value: 0 }, uBlack: { value: 0 },
  uTorP: { value: V3(.3, 1.5, 0) }, uTorD: { value: V3(0, 0, -1) }, uTor: { value: 1 }
};

const COMMON = /* glsl */`
uniform float uMono,uTime,uRainT,uFreeze,uDomR,uDrain,uViolet,uDawn,uGloom,uBlack; uniform vec3 uFlashP,uFlashC,uTorP,uTorD;uniform float uTor;
const vec3 TORCH=vec3(1.,.90,.74);
float h11(float n){return fract(sin(n*127.1)*43758.5453);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n+3.1));}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+7.1;a*=.5;}return s;}
const vec3 VOID=vec3(.0016,.0015,.0017);   // 归墟的底色：近乎纯黑的漆面
float sinkK(vec3 w){float k=uDomR>.01?smoothstep(0.,24.,uDomR-length(w.xz)-2.):0.;return uGloom>.01?max(k,smoothstep(.20,.92,uGloom)*smoothstep(-20.,-30.,w.z)*smoothstep(46.,34.,abs(w.x))):k;}   // 城市折进地面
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
  vec3 night=mix(vec3(.026,.030,.027),vec3(.0035,.0060,.0070),pow(h,.34));
  vec3 dawn=mix(vec3(.62,.34,.24),vec3(.09,.17,.24),pow(h,.42));
  return mix(mix(night,dawn,uDawn),vec3(.0050,.0072,.0082),uGloom*.92)+uViolet*vec3(.022,.004,.045)*(1.-h);
}
// 手电：你手里唯一可靠的光
float torchK(vec3 wp,out vec3 l){vec3 d=uTorP-wp;float D=length(d);l=d/D;float c=dot(-l,uTorD);float hot=smoothstep(.945,.992,c),mid=smoothstep(.80,.97,c),rim=smoothstep(.62,.90,c);return uTor*(hot*.55+mid*.40+rim*.07)*(.93+.07*noise(vec2(uTime*5.,3.)))*5.4/(2.5+D*.05+D*D*.0145);}
vec3 torch(vec3 wp,vec3 n){vec3 l;float k=torchK(wp,l);return TORCH*k*max(dot(n,l),0.);}
float domIn(vec3 wp){return uDomR>.01?smoothstep(uDomR+.2,uDomR-1.8,length(wp.xz)):0.;}
vec3 flash(vec3 wp,vec3 n){vec3 d=uFlashP-wp;float q=dot(d,d);return uFlashC*max(dot(n,d)/sqrt(q+.01)*.7+.3,0.)/(1.+q*.09);}
#if defined(CUT)&&defined(FRAG)
uniform vec4 uCut,uCut2;uniform float uDis,uHot;uniform vec3 uEdge; // 被斩开的一半：刀口另一侧不画，之后化成灰
#endif
vec3 world(vec3 c,vec3 wp,float keep){
#if defined(CUT)&&defined(FRAG)
  float cutD=dot(wp,uCut.xyz)-uCut.w,cutE=dot(uCut2,uCut2)>0.?dot(wp,uCut2.xyz)-uCut2.w:-9.;if(max(cutD,cutE)>0.)discard;cutD=max(cutD,cutE);float ash=noise(wp.xy*5.+wp.z*3.)*.7+noise(wp.xy*17.)*.3;if(ash<uDis*1.05)discard;
  if(!gl_FrontFacing)c=mix(c,vec3(.020,.030,.034),.8);c+=uEdge*(exp(cutD*30.)*2.6*uHot+smoothstep(.12,.0,ash-uDis*1.05)*step(.01,uDis)*.9);
#endif
  vec3 v=wp-cameraPosition;float d=length(v);
  c=mix(c,haze(v/d),1.-exp(-pow(d*.0185,1.75)));{vec3 tl;c+=TORCH*torchK(cameraPosition+v*min(1.,9./d),tl)*.0042*smoothstep(4.,30.,d)*(1.-uGloom);}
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
varying vec4 vC; varying vec3 vN,vW,vP; uniform float uHit,uVio,uKeep,uGloss;
vec2 plane(vec3 p,vec3 n){n=abs(n);return n.y>n.x&&n.y>n.z?p.xz:n.x>n.z?p.zy:p.xy;}
void main(){
  vec3 n=normalize(vN),v=normalize(cameraPosition-vW);
  vec3 a=vC.rgb;float dist=length(cameraPosition-vW),nr=smoothstep(34.,8.,dist)*step(vC.a,1.2);
  vec3 on=normalize(cross(dFdx(vP),dFdy(vP)));vec2 q=plane(vP,on);
  float curv=clamp(length(fwidth(n))/(length(fwidth(vP))+1e-4)*.05,0.,1.);
  float gr=fbm(q*3.1+7.),fine=noise(q*46.);
  float streak=smoothstep(.55,.9,noise(vec2(q.x*13.,q.y*.9)))*(1.-abs(n.y));
  a*=1.-nr*(.30*smoothstep(.42,.75,gr)+.22*streak+.07*fine);          // 污渍与雨水冲痕
  a=mix(a,a*1.35+.05,curv*nr*.55*smoothstep(.35,.6,gr));              // 棱边磨白
  // 挂在表面的水珠
  vec2 g=q*17.,ci=floor(g),cf=fract(g)-.5;float cr=.12+.24*h21(ci+3.);vec2 co=(h22(ci)-.5)*.45;
  float bd=length((cf-co)/vec2(1.,1.25))/cr,bead=step(.58,h21(ci+8.))*smoothstep(1.,.75,bd)*nr*uGloss*smoothstep(16.,6.,dist);
  vec2 bn=(cf-co)/cr;n=normalize(n+bead*vec3(bn.x,-bn.y*.8,0.)*.7);
  // 两侧霓虹：左朱红、右薄荷绿，头顶是冷雨天光
  float L=max(dot(n,normalize(vec3(-.9,.25,.35))),0.),R=max(dot(n,normalize(vec3(.9,.3,.25))),0.);
  vec3 lit=vec3(.040,.050,.052)*(.6+.4*n.y)+(vec3(.24,.075,.045)*L+vec3(.030,.13,.105)*R)*(1.-uDrain*.8)+torch(vW,n)*1.1;
  lit=mix(lit,vec3(.55,.47,.42)*(.7+.5*n.y),uDawn*.6);
  vec3 c=a*lit;
  float fr=pow(1.-max(dot(n,v),0.),3.);
  vec3 r=reflect(-v,n);
  float wet=pow(max(dot(r,normalize(vec3(-.6,.6,.5))),0.),38.)+pow(max(dot(r,normalize(vec3(.7,.5,.3))),0.),38.);
  c+=uGloss*(fr*(vec3(.30,.13,.08)*step(n.x,0.)+vec3(.07,.22,.18)*step(0.,n.x))*.40+wet*.07);{vec3 tl;float tk=torchK(vW,tl);c+=TORCH*tk*uGloss*pow(max(dot(n,normalize(tl+v)),0.),36.)*.30;}
  // 街道霓虹在湿表面上的倒影
  float hz=exp(-pow((r.y-.12)*3.2,2.));float bars=smoothstep(.35,.75,noise(vec2(atan(r.x,-r.z)*7.,floor(r.y*7.))));
  c+=uGloss*(.05+fr*.5)*hz*bars*mix(vec3(.05,.24,.20),vec3(.38,.13,.06),smoothstep(.2,-.2,r.x))*(1.-uDrain*.8)*(1.-domIn(vW));
  c+=bead*pow(max(dot(r,normalize(vec3(-.3,.85,.45))),0.),14.)*.8;
  float kd=domIn(vW)*uKeep;c=mix(c,a*(vec3(.05,.07,.09)+vec3(.30,.24,.17)*max(n.y,0.))+fr*(vec3(.62,.64,.70)*step(n.x,0.)+vec3(1.25,.72,.30)*step(0.,n.x))*.8,kd*.78);
  c+=a*flash(vW,n)+fr*flash(vW,n)*.35;
  c+=a*vC.a*(1.+.12*sin(uTime*9.+vW.x));
  c=mix(c,vec3(.40,.07,1.)*(.22+fr*1.3),uVio);
  c+=uHit*vec3(.30,.02,.012);
  gl_FragColor=vec4(world(c,vW,uKeep),1.);
}`;
const solid = (keep = 0, gloss = 1, extra = {}) => mat({
  uniforms: { uHit: { value: 0 }, uVio: { value: 0 }, uKeep: { value: keep }, uFold: { value: 0 }, uWob: { value: 0 }, uWp: { value: 0 }, uGloss: { value: gloss }, ...extra },
  vertexShader: SOLID_V, fragmentShader: SOLID_F
});
