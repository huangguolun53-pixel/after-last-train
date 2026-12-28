/* 武器皮肤：刀六款、枪六款，花纹全部在着色器里现画（原创设计）。
   k1、k2 是刀光的染色：原来的蓝色特效里，深蓝的部分换成 k1，亮蓝的部分换成 k2，白光不动 */
const SKINS = {
  knife: [
    { n: '蓝墨', d: '黑钢，槽里刻着发蓝光的字', c: '#3f8cff', k1: [0, 0, 1], k2: [0, 1, 0], silk: [.030, .034, .050], fit: [.215, .135, .045] },
    { n: '残月', d: '磨成镜子的白钢，刀光像月牙', c: '#dfe9f5', k1: [.235, .295, .400], k2: [.36, .33, .27], silk: [.150, .155, .165], fit: [.200, .208, .220] },
    { n: '血樱', d: '黑刃上落满红樱，刀光猩红', c: '#ff3b52', k1: [1.0, .030, .085], k2: [.10, .34, .42], silk: [.115, .008, .012], fit: [.120, .060, .052] },
    { n: '紫电', d: '闪电在刀身里游走', c: '#a765ff', k1: [.56, .045, 1.0], k2: [.35, .42, .30], silk: [.050, .022, .095], fit: [.110, .085, .160] },
    { n: '余烬', d: '烧裂的炭刃，裂缝里还有火', c: '#ff8a2a', k1: [1.05, .170, .012], k2: [.55, .72, .10], silk: [.042, .020, .010], fit: [.170, .080, .028] },
    { n: '青瓷', d: '青釉做的刀，裂纹用金补上', c: '#5fd3b4', k1: [.030, .62, .50], k2: [.22, .55, .28], silk: [.150, .140, .110], fit: [.255, .165, .050] }
  ],
  // fc 枪口火光打在枪上的颜色，ac 镜口和背带的颜色，rc 镜片里分划的颜色
  gun: [
    { n: '旧钢', d: '用了四十年的黑钢和夹板木', c: '#8d949c', fc: [1.6, .85, .32], ac: [.55, .34, .12], rc: [1.0, .30, .06] },
    { n: '赤漆', d: '描金海浪，一开火金箔乱飞', c: '#e2a03a', fc: [1.9, .80, .16], ac: [1.0, .56, .13], rc: [1.0, .62, .12] },
    { n: '雪迷', d: '冬季迷彩，打中的地方结冰', c: '#bfe2f5', fc: [.75, 1.15, 1.6], ac: [.45, .75, 1.0], rc: [.42, .82, 1.15] },
    { n: '夜樱', d: '夜樱和月亮，子弹带着花瓣', c: '#ff8fb0', fc: [1.7, .70, .95], ac: [1.0, .42, .60], rc: [1.1, .42, .62] },
    { n: '霓虹', d: '满身电路，打中就窜电', c: '#36e0ff', fc: [.45, 1.35, 1.8], ac: [.12, .85, 1.1], rc: [.10, 1.05, 1.25] },
    { n: '青花', d: '白瓷青花，命中溅开青墨和瓷片', c: '#6f9bf0', fc: [.70, 1.0, 1.7], ac: [.10, .26, .85], rc: [.32, .58, 1.3] }
  ]
};
/* 花纹用的小工具：五瓣花、单片花瓣、裂纹、海浪纹 */
const SKG = `
float s5(vec2 p,float R){float a=atan(p.y,p.x),r=length(p)/R,k=.60+.40*pow(abs(cos(a*2.5)),.65);k-=.13*smoothstep(.16,.0,abs(fract(a*.79577+.5)-.5)*2.);return smoothstep(.07,-.05,r-k);}
vec4 bloom5(vec2 s,float g,float dn){vec2 c=floor(s/g);float m=0.,e=0.,id=0.;for(int i=0;i<4;i++){vec2 q=c+vec2(mod(float(i),2.),floor(float(i)*.5))-.5+step(.5,fract(s/g))*1.-.5;q=floor(q+.5);float h=h21(q*1.73+4.1);if(h>dn)continue;vec2 o=(q+.5+(vec2(h21(q+7.3),h21(q+2.9))-.5)*.62)*g,p=s-o;float an=h*61.,R=g*(.26+.24*h21(q+5.5));p=mat2(cos(an),sin(an),-sin(an),cos(an))*p;float k=s5(p,R);if(k>m){m=k;e=length(p)/R;id=h21(q+9.1);}}return vec4(m,e,id,0.);}
float crk(vec2 s){float a=noise(s),b=noise(s*2.13+7.),d=min(abs(a-.5),abs(b-.5)*1.25);return d;}
float sea(vec2 w){float rw=floor(w.y*2.),wa=9.;for(int k=0;k<3;k++){float o=rw+float(k)-1.;vec2 ct=vec2(floor(w.x+.5*mod(o,2.))+.5-.5*mod(o,2.),o*.5);float d=length(w-ct);if(d<.5&&w.y>=ct.y-.02)wa=min(wa,abs(fract(d*6.2)-.5)*2.);}return smoothstep(.55,.20,wa)*step(wa,2.);}
`;
/* 刀身：画好的花纹贴在钢上（描金会反光，凸起有高低），再加上会动的部分——电光沿着刻痕跑，炭缝里的火一明一暗 */
const BLADE_SKIN = `vec2 bu=vec2(y/.76,(e*250.+2.)/256.);vec4 A=vec4(0.),K=vec4(0.);if(uPt<3.5||uPt>4.5){A=texture2D(uArt,bu);K=texture2D(uMsk,bu);float hx=texture2D(uMsk,bu+vec2(.0006,0.)).b-texture2D(uMsk,bu-vec2(.0006,0.)).b,hy=texture2D(uMsk,bu+vec2(0.,.009)).b-texture2D(uMsk,bu-vec2(0.,.009)).b;n=normalize(n-vec3(hx*.5,(hx+hy)*.35,0.));r=reflect(-v,n);}vec3 ar=pow(A.rgb,vec3(2.2));float ac=A.a,gd=K.r*ac,cw=1.;
        if(uPt<.5){st=mix(st,ar*1.5+st*.35,ac*.80*(1.-hz*.75));ex+=kt(vec3(.004,.020,.085))*ac*(.6+uSw*3.)*smoothstep(.55,.7,e);}
        else if(uPt<1.5){st=mix(vec3(.300,.315,.345)*(.92+.16*wd),vec3(.40,.42,.455)*(.9+.2*pl),hz)*mix(1.,.62,gr);st*=mix(vec3(.30,.36,.48),vec3(1.),smoothstep(.615,.585,e))*mix(.55,1.,smoothstep(h+.16,h-.02,e));st=mix(st,ar,ac*(1.-gd)*.85);st=mix(st,vec3(.75,.60,.34),gd);ex+=vec3(.50,.42,.26)*gd*(.05+.55*uSw);cw=1.25;}
        else if(uPt<2.5){st=mix(st*vec3(.62,.42,.45),vec3(.20,.200,.215),hz*.5);st=mix(st,ar*1.7,ac*(1.-gd*.5));st=mix(st,vec3(.70,.44,.15),gd*.8);ex+=ar*ac*step(.12,ar.r-ar.g)*(.10+uSw*1.1);ex+=vec3(.42,.012,.030)*smoothstep(.10,.0,e)*(.10+uSw*.9);}
        else if(uPt<3.5){st*=vec3(.70,.60,.98);st=mix(st,ar*.35,ac*.6);float t=floor(uTime*9.),pu=pow(.5+.5*sin(y*31.-uTime*9.),6.)+pow(.5+.5*sin(y*13.-uTime*5.+2.),10.),q=noise(vec2(y*21.-uTime*1.3,e*2.2+h11(t)*2.)),z=noise(vec2(y*47.+t*.7,e*5.+3.)),vv=abs(q-.5)+abs(z-.5)*.22,on=.35+.65*step(.45,h11(t*.37+floor(y*7.)));ex+=vec3(.42,.12,1.15)*K.g*2.4*(.10+.85*pu+uSw*1.4)+vec3(.55,.40,1.)*K.g*pu*.5;ex+=vec3(.36,.09,1.05)*smoothstep(.026,.0,vv)*on*(.30+uSw*1.6);}
        else if(uPt<4.5){vec2 q=vec2(y*46.,e*3.6);q+=.35*vec2(noise(q*1.7),noise(q*1.7+5.));float k1=crk(q),k2=crk(q*2.7+9.),ht=smoothstep(.95,.05,e),hs=.45+.55*noise(vec2(y*7.-uTime*.55,e*2.+uTime*.25)),as=noise(vec2(y*320.,e*22.))*.6+noise(vec2(y*90.,e*8.))*.4;st=mix(vec3(.013,.012,.012),vec3(.060,.055,.052),as*as)*(.45+.55*smoothstep(.0,.09,k1));st=mix(st,vec3(.11,.095,.09),smoothstep(.66,.85,as)*.7*(1.-ht));float hot=ht*ht*(.55+uSw*1.1);ex+=(vec3(1.7,.46,.055)*smoothstep(.022,.002,k1)*(.35+.65*ht)+vec3(.52,.055,.004)*smoothstep(.085,.0,k1)*ht+vec3(1.2,.24,.02)*smoothstep(.030,.004,k2)*ht*ht*.8)*hs*(.42+uSw*1.4);ex+=vec3(1.5,.42,.055)*smoothstep(.085,.0,e)*hs*(.32+uSw*1.1)+vec3(.50,.060,.004)*exp(-e*5.5)*hot*hs*.55;cw=.45;}
        else{st=mix(vec3(.085,.200,.165),vec3(.165,.285,.240),smoothstep(.1,.9,e)*.6+.3*noise(vec2(y*14.,e*2.)));st*=.92+.12*noise(vec2(y*60.,e*6.));st=mix(st,ar,ac*(1.-gd)*.75);st=mix(st,vec3(.60,.37,.105),gd);hz=max(hz*.35,.12);ex+=vec3(.55,.33,.08)*gd*(.04+.35*uSw)+vec3(.02,.10,.08)*uSw*.4;cw=1.15;}
`;
/* 枪身的质感。
   guv：把枪身展开成平面，侧面和顶面的花纹连着走，不会拉长。gsd：整把枪的大致形状，用来算哪儿被挡住了光——
   缝里、棱下、弹匣和机匣的夹角都会自己暗下去，枪也会给自己投影 */
const GUN_SKIN = `
uniform sampler2D uArt,uMsk;uniform vec3 uFc,uAc;
vec2 guv(vec3 q,vec3 o){float w=q.z<-.232?.0215:q.z<.108?.0172:.0190,s=smoothstep(.02,.10,abs(o.y))*sign(o.y);vec2 p=vec2(q.z,q.y+s*max(w-abs(q.x),0.));if(abs(o.z)>.75)p=vec2(q.z+q.x,q.y);return vec2(p.x+.62,(p.y+.19)/.3125);}
float bx(vec3 p,vec3 b){vec3 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.);}
float cz(vec3 p,float r,float a,float b){return max(length(p.xy)-r,max(a-p.z,p.z-b));}
float gsd(vec3 q){
  float d=bx(q-vec3(0.,.030,-.036),vec3(.0165,.0275,.142));d=min(d,max(length(vec2(q.x*1.30,q.y-.057))-.0220,abs(q.z+.009)-.114)*.8);d=min(d,bx(q-vec3(0.,.072,-.206),vec3(.0125,.0185,.030)));d=min(d,bx(q-vec3(0.,.0375,-.206),vec3(.0145,.0195,.029)));
  if(q.z<-.17){d=min(d,bx(q-vec3(0.,.0400,-.320),vec3(.0150,.0135,.080))-.0065);d=min(d,cz(q-vec3(0.,.086,0.),.0165,-.392,-.238));d=min(d,cz(q-vec3(0.,.055,0.),.0078,-.606,-.17));d=min(d,cz(q-vec3(0.,.088,0.),.0098,-.446,-.39));d=min(d,bx(q-vec3(0.,.072,-.450),vec3(.0100,.024,.015)));d=min(d,bx(q-vec3(0.,.095,-.549),vec3(.0120,.028,.012)));d=min(d,bx(q-vec3(0.,.046,-.410),vec3(.020,.023,.006)));}
  if(q.y<.02){float y=clamp(-q.y,0.,.18)/.245,zc=-.088-.245*(1.-sqrt(1.-y*y));d=min(d,bx(vec3(q.x,q.y+.092,q.z-zc),vec3(.0128,.092,.031))*.85);float v=(.004-q.y)/.112;d=min(d,bx(vec3(q.x,q.y+.052,q.z-.030-.034*v),vec3(.0125,.056,.020)));}
  if(q.z>.09){float v=clamp((q.z-.1)/.272,0.,1.),a=.052-.030*v,b=.012-.088*pow(v,1.15);d=min(d,bx(vec3(q.x,q.y-(a+b)*.5,q.z-.236),vec3(.017,(a-b)*.5,.136)));}
  if(q.x<0.){d=min(d,bx(q-vec3(-.0205,.0275,-.018),vec3(.0045,.0068,.046)));d=min(d,bx(q-vec3(-.0245,.0275,-.018),vec3(.0045,.0100,.030)));d=min(d,bx(q-vec3(-.0256,.053,-.016),vec3(.0028,.020,.015)));d=min(d,bx(q-vec3(-.0252,.087,-.012),vec3(.0028,.016,.020)));}
  d=min(d,bx(q-vec3(-.011,.101,-.012),vec3(.015,.0038,.023)));vec2 t=q.xy-vec2(0.,.135);d=min(d,max(abs(length(t)-.0302)-.0022,abs(q.z+.009)-.027));return d;}
float gao(vec3 q,vec3 n){float o=0.,h=.0045;for(int i=0;i<4;i++){o+=max(h-gsd(q+n*h),0.)/h*(i<1?.55:.9);h*=1.95;}return clamp(1.-o*.42,.10,1.);}
float gsh(vec3 q,vec3 l){float r=1.,t=.006;for(int i=0;i<8;i++){float d=gsd(q+l*t);r=min(r,.35+9.*d/t);t+=clamp(d,.005,.020);}return clamp(r,0.,1.);}
// 一块表面怎么反光：a 底色，m 金属，g 光滑程度 0..1，co 清漆
vec3 glit(vec3 a,float m,float g,float co,vec3 n,vec3 v,vec3 l,float ao,float sh,float tk){
  vec3 r=reflect(-v,n);float nv=max(dot(n,v),0.),F=.04+.96*pow(1.-nv,5.),s=exp2(2.2+5.6*g),kl=max(dot(r,l),0.),so=clamp(pow(nv+ao,1.5)-1.+ao,0.,1.);vec3 f0=mix(vec3(.05),a*2.6,m),E=envR(vW,r,s);
  float nt=(1.-.45*uDark)*(1.-.18*uIn);vec3 c=a*(1.-.72*m)*((AMB(n)*6.+street(vW,n)*1.15+.062*nt)*ao+vec3(.38,.40,.43)*nt*max(dot(n,l),0.)*sh+TORCH*tk*.25*ao);
  c+=(E*mix(3.2,5.2,m)*f0+vec3(.58,.62,.68)*nt*pow(kl,s)*(s+8.)*.0060*f0*sh)*so;
  c+=co*so*(envR(vW,reflect(-v,n),150.)*(.30+2.4*F)+vec3(.60,.63,.68)*nt*(pow(kl,170.)*1.1+pow(kl,24.)*.040)*sh+vec3(.020,.024,.030)*F);return c;}
`;
const SkinMix = {
  skinInit() { let k = 0, g = 0; try { k = +localStorage.getItem('last-train-skin-knife') || 0; g = +localStorage.getItem('last-train-skin-gun') || 0; } catch (e) { } this.skin = { knife: 0, gun: 0 }; this.setSkin('knife', k); this.setSkin('gun', g); },
  setSkin(w, i, keep) {
    const S = SKINS[w]; i = S[i] ? i : 0; this.skin[w] = i; if (keep) try { localStorage.setItem('last-train-skin-' + w, i); } catch (e) { } const q = S[i];
    const A = this.arts || (this.arts = {}), K = w[0], put = (u, f) => { const b = A[K]; if (b && b.i === i) return; if (b && b.a) { b.a.c.dispose(); b.a.m.dispose(); } const a = f(); A[K] = { i, a }; u.uArt.value = a ? a.c : Art.blank(); u.uMsk.value = a ? a.m : Art.blank(); }, an = Math.min(8, this.R.capabilities.getMaxAnisotropy()); if (w === 'gun') { const g = this.gun; g.u.uPt.value = i; g.u.uFc.value.set(...q.fc); g.u.uAc.value.set(...q.ac); g.lu.uRc.value.set(...q.rc); put(g.u, () => Art.gun(i, this.phone, an)); return; } const u = this.blade.u; put(u, () => Art.blade(i, this.phone, an)); u.uPt.value = i; u.uSS.value.set(...q.silk); u.uSF.value.set(...q.fit); G.uK1.value.set(...q.k1); G.uK2.value.set(...q.k2); this.bb1 = ['#1c6bff', '#7fc4ff', '#0b2fd0'].map(c => { const o = new THREE.Color(c), t = this.kt(o.r, o.g, o.b); return new THREE.Color(...t); });
  },
  kt(r, g, b) { const a = G.uK1.value, c = G.uK2.value, w = Math.min(r, g, b), G0 = g - w, B0 = b - w; return [w + B0 * a.x + G0 * c.x, w + B0 * a.y + G0 * c.y, w + B0 * a.z + G0 * c.z]; },
  blueLight(p, r, g, b) { this.fx.light(p, ...this.kt(r, g, b)); }
};
