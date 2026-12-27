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
  gun: [
    { n: '旧钢', d: '用了四十年的黑钢和夹板木', c: '#8d949c' }, { n: '赤漆', d: '朱红大漆，描金海浪', c: '#d8362a' }, { n: '雪迷', d: '冬季迷彩，边角磨掉了漆', c: '#dfe5e8' },
    { n: '夜樱', d: '藏青底，枝头开着夜樱', c: '#ff8fb0' }, { n: '霓虹', d: '电路在黑壳子上流动', c: '#36e0ff' }, { n: '青花', d: '白瓷釉，青花缠枝', c: '#3d6fd6' }
  ]
};
/* 花纹用的小工具：五瓣花、单片花瓣、裂纹、海浪纹 */
const SKG = `
float s5(vec2 p,float R){float a=atan(p.y,p.x),r=length(p)/R,k=.60+.40*pow(abs(cos(a*2.5)),.65);k-=.13*smoothstep(.16,.0,abs(fract(a*.79577+.5)-.5)*2.);return smoothstep(.07,-.05,r-k);}
vec4 bloom5(vec2 s,float g,float dn){vec2 c=floor(s/g);float m=0.,e=0.,id=0.;for(int i=0;i<4;i++){vec2 q=c+vec2(mod(float(i),2.),floor(float(i)*.5))-.5+step(.5,fract(s/g))*1.-.5;q=floor(q+.5);float h=h21(q*1.73+4.1);if(h>dn)continue;vec2 o=(q+.5+(vec2(h21(q+7.3),h21(q+2.9))-.5)*.62)*g,p=s-o;float an=h*61.,R=g*(.26+.24*h21(q+5.5));p=mat2(cos(an),sin(an),-sin(an),cos(an))*p;float k=s5(p,R);if(k>m){m=k;e=length(p)/R;id=h21(q+9.1);}}return vec4(m,e,id,0.);}
float crk(vec2 s){float a=noise(s),b=noise(s*2.13+7.),d=min(abs(a-.5),abs(b-.5)*1.25);return d;}
float sea(vec2 w){float rw=floor(w.y*2.),wa=9.;for(int k=0;k<3;k++){float o=rw+float(k)-1.;vec2 ct=vec2(floor(w.x+.5*mod(o,2.))+.5-.5*mod(o,2.),o*.5);float d=length(w-ct);if(d<.5&&w.y>=ct.y-.02)wa=min(wa,abs(fract(d*6.2)-.5)*2.);}return smoothstep(.55,.20,wa)*step(wa,2.);}
`;
const BLADE_SKIN = `if(uPt>.5){vec2 bs=vec2(y,e*.030);
        if(uPt<1.5){st=mix(vec3(.300,.315,.345)*(.92+.16*wd),vec3(.40,.42,.455)*(.9+.2*pl),hz)*mix(1.,.55,gr);float mo=0.;for(int i=0;i<7;i++){vec2 p=(bs-vec2(.10+float(i)*.082,.0135))/.0078;float a=length(p),b=length(p-vec2(-.95+float(i)*.32,0.));mo=max(mo,smoothstep(.10,-.02,abs(a-.92)-.06)+smoothstep(.06,-.06,a-.90)*smoothstep(-.06,.06,b-.92));}st=mix(st,vec3(.030,.038,.060),clamp(mo,0.,1.)*(1.-.5*gr));}
        else if(uPt<2.5){st=mix(st*vec3(.60,.42,.45),vec3(.20,.205,.215),hz*.5);vec4 f=bloom5(bs+vec2(0.,.003),.017,.70);float fa=smoothstep(.02,.16,y)*(1.-gr);st=mix(st,mix(vec3(.44,.020,.040),vec3(.60,.16,.18),smoothstep(.35,1.,f.y))*(.75+.5*f.z),f.x*fa);st=mix(st,vec3(.75,.45,.16),f.x*fa*smoothstep(.26,.14,f.y));ex+=vec3(.36,.012,.030)*f.x*fa*(uSw*.9+.05);}
        else if(uPt<3.5){st*=vec3(.72,.62,.98);float t=floor(uTime*9.),q=noise(vec2(y*21.-uTime*1.3,e*2.2+h11(t)*2.)),z=noise(vec2(y*47.+t*.7,e*5.+3.)),v=abs(q-.5)+abs(z-.5)*.22;float on=.35+.65*step(.45,h11(t*.37+floor(y*7.)));ex+=vec3(.40,.10,1.15)*smoothstep(.040,.0,v)*on*(.55+uSw*1.6)+vec3(.10,.02,.32)*smoothstep(.17,.0,v)*(.5+uSw);ex+=vec3(.75,.62,1.1)*smoothstep(.012,.0,v)*on*.7;}
        else if(uPt<4.5){float k=crk(vec2(y*34.,e*3.4)),hs=.55+.45*noise(vec2(y*9.-uTime*.7,e*2.+uTime*.3));st=mix(vec3(.018,.016,.016)*(.6+.8*noise(vec2(y*320.,e*22.))),vec3(.16,.13,.12),hz*.35);st*=.35+.65*smoothstep(.0,.05,k);ex+=(vec3(1.5,.34,.030)*smoothstep(.030,.004,k)+vec3(.42,.050,.004)*smoothstep(.10,.0,k))*hs*(.55+uSw*1.5)+vec3(1.1,.26,.03)*smoothstep(.12,.0,e)*(.20+uSw*.8);}
        else{float k=crk(vec2(y*19.,e*2.1+4.)),fk=crk(vec2(y*88.,e*9.));st=mix(vec3(.105,.225,.185),vec3(.190,.300,.255),smoothstep(.1,.9,e)*.6+.3*noise(vec2(y*14.,e*2.)));st*=1.-.16*smoothstep(.03,.0,fk);float gd=smoothstep(.026,.010,k);st=mix(st,vec3(.46,.29,.085),gd);hz=max(hz*.4,.15);ex+=vec3(.55,.33,.08)*gd*(.05+.35*uSw)+vec3(.02,.10,.08)*uSw*.4;}}
`;
const GUN_SKIN = `vec3 gsk(vec3 q,float cv,out vec3 ex,out float gls){ex=vec3(0.);gls=.0;vec2 s=vec2(q.z,q.y+abs(q.x)*1.0);
        if(uPt<1.5){float w=sea(s*62.+vec2(0.,.25)),fd=smoothstep(.052,-.030,q.y+.030*noise(vec2(q.z*9.,3.))),fl=smoothstep(.80,.88,noise(s*230.))*smoothstep(.45,.75,noise(s*17.));vec3 r=mix(vec3(.200,.0085,.0065),vec3(.125,.004,.004),noise(s*9.))*(cv>.5?.16:1.);if(cv>.5)r=vec3(.0085,.0070,.0070);float g=max(w*fd*(1.-step(.5,cv)),fl*.8);gls=.9;return mix(r,vec3(.40,.245,.070),g);}
        if(uPt<2.5){float n=noise(s*13.+3.)*.62+noise(s*31.)*.38,m=noise(s*17.+11.)*.6+noise(s*44.+5.)*.4;vec3 c=vec3(.250,.262,.275);c=mix(c,vec3(.130,.140,.150),smoothstep(.50,.53,n));c=mix(c,vec3(.040,.044,.048),smoothstep(.60,.63,m));gls=-.5;return c*(.86+.28*noise(s*300.));}
        if(uPt<3.5){vec3 c=mix(vec3(.0085,.0105,.0260),vec3(.018,.022,.050),noise(s*8.));float br=abs(q.y-.012-.020*sin(q.z*17.+1.)-.012*sin(q.z*41.));c=mix(c,vec3(.050,.026,.018),smoothstep(.0030,.0012,br-.0012*noise(s*90.)));vec4 f=bloom5(s,.036,.42),p=bloom5(s*1.0+vec2(3.7,1.9),.017,.20);c=mix(c,vec3(.200,.070,.095),p.x*.7);c=mix(c,mix(vec3(.190,.030,.055),vec3(.300,.135,.165),smoothstep(.15,.95,f.y))*(.65+.55*f.z),f.x);c=mix(c,vec3(.55,.36,.10),f.x*smoothstep(.24,.12,f.y));gls=.6;return c;}
        if(uPt<4.5){vec2 g=s*46.,id=floor(g),f=fract(g)-.5;float h=h21(id),ln=h<.42?abs(f.y):h<.62?abs(f.x):h<.80?abs(abs(f.x)+abs(f.y)-.5):9.,nd=h>.80&&h<.90?abs(length(f)-.22):9.,m=smoothstep(.10,.045,min(ln,nd));float pu=pow(.5+.5*sin(q.z*26.+uTime*3.2+floor(s.y*23.)*1.7),6.),tz=smoothstep(-.55,.20,q.z);vec3 nc=mix(vec3(.05,.95,1.25),vec3(1.25,.10,.85),tz);ex=nc*m*(.10+.85*pu)*.62+nc*smoothstep(.34,.0,min(ln,nd))*.030*(1.+2.*pu);gls=.45;return cv>.5?vec3(.011,.011,.013)*(.6+.8*step(.5,fract((s.x+s.y)*330.))*step(.5,fract((s.x-s.y)*330.))):vec3(.0085,.0090,.0115);}
        {vec3 c=vec3(.300,.312,.330)*(.95+.08*noise(s*6.)),bl=vec3(.012,.040,.190);float vy=q.y-.014-.014*sin(q.z*23.),v=smoothstep(.0021,.0008,abs(vy));float cu=1.;for(int i=0;i<2;i++){float o=float(i)*.137;vec2 p=vec2(mod(q.z+o,.273)-.136,q.y-.014-.014*sin((q.z-(mod(q.z+o,.273)-.136))*23.));float r=length(p),a=atan(p.y,p.x);cu=min(cu,abs(r-.004-.0016*(a+3.14))+step(.018,r));}v=max(v,smoothstep(.0016,.0005,cu));vec4 f=bloom5(s+vec2(1.3,.6),.046,.55);vec4 lf=bloom5(s*vec2(1.,1.9)+vec2(5.1,8.2),.019,.36);c=mix(c,mix(bl,vec3(.10,.17,.33),.35),lf.x*.85);c=mix(c,bl*1.1,v);c=mix(c,mix(bl*.8,vec3(.10,.18,.36),smoothstep(.3,.95,f.y)),f.x);c=mix(c,vec3(.30,.31,.33),f.x*smoothstep(.24,.15,f.y));if(cv>.5){float b1=abs(q.z-.300),b2=abs(q.z-.128),bd=min(abs(b1-.006),b2);c=mix(c,bl,smoothstep(.0022,.0012,bd));}gls=1.;return c;}}
`;
const SkinMix = {
  skinInit() { let k = 0, g = 0; try { k = +localStorage.getItem('last-train-skin-knife') || 0; g = +localStorage.getItem('last-train-skin-gun') || 0; } catch (e) { } this.skin = { knife: 0, gun: 0 }; this.setSkin('knife', k); this.setSkin('gun', g); },
  setSkin(w, i, keep) {
    const S = SKINS[w]; i = S[i] ? i : 0; this.skin[w] = i; if (keep) try { localStorage.setItem('last-train-skin-' + w, i); } catch (e) { } const q = S[i];
    if (w === 'gun') { this.gun.u.uPt.value = i; return; } const u = this.blade.u; u.uPt.value = i; u.uSS.value.set(...q.silk); u.uSF.value.set(...q.fit); G.uK1.value.set(...q.k1); G.uK2.value.set(...q.k2); this.bb1 = ['#1c6bff', '#7fc4ff', '#0b2fd0'].map(c => { const o = new THREE.Color(c), t = this.kt(o.r, o.g, o.b); return new THREE.Color(...t); });
  },
  kt(r, g, b) { const a = G.uK1.value, c = G.uK2.value, w = Math.min(r, g, b), G0 = g - w, B0 = b - w; return [w + B0 * a.x + G0 * c.x, w + B0 * a.y + G0 * c.y, w + B0 * a.z + G0 * c.z]; },
  blueLight(p, r, g, b) { this.fx.light(p, ...this.kt(r, g, b)); }
};
