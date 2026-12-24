/* 火焰：所有火共用的一套画法。三层气流一层推一层：大涡把整片往两边甩，中涡撕开边缘，细丝在里面往上窜；
   根部发蓝发透，芯子近白，往上由黄变橙变暗红，顶上拖着一截黑烟 */
const FLAME = /* glsl */`uniform sampler2D tF;uniform float uT;
vec3 heat(float t){t=max(t,0.);return vec3(.50,.066,.005)*smoothstep(0.,.32,t)+vec3(.86,.225,.020)*smoothstep(.28,.80,t)+vec3(.95,.62,.20)*smoothstep(.80,1.45,t);}
// p.x -1..1，p.y 0..1。返回温度；fil 是往上窜的亮丝，sm 是顶上的烟
float tongue(vec2 p,float s,float v,float sc,out float fil,out float sm){float T=uT*v,y=p.y;
  float a=texture2D(tF,vec2(p.x*.17*sc+s,y*.25-T*.40)).r-.5,b=texture2D(tF,vec2(p.x*.40*sc-s*1.7+a*.16,y*.54-T*.80)).g-.5,c=texture2D(tF,vec2(p.x*.95*sc+s*2.3+b*.12,y*1.05-T*1.42)).a-.5;
  float x=p.x+(a*1.70+b*.62+c*.20)*pow(y,.80),w=mix(.92,.34,pow(y,.72))*(1.+.42*b),d=1.-abs(x)/w,er=y*1.30-.16+(-a*.85-b*1.02-c*.60)*(.32+.95*y);float t=d*1.02-er;
  float r=1.-abs(2.*texture2D(tF,vec2(x*.75*sc+s,y*.36-T*1.02+a*.1)).g-1.),r2=1.-abs(2.*texture2D(tF,vec2(x*1.7*sc-s,y*.62-T*1.5)).a-1.);fil=(pow(r,7.)*.9+pow(r2,6.)*.45)*smoothstep(.05,.45,t);
  sm=smoothstep(-.42,.06,t)*smoothstep(.10,-.05,t)*smoothstep(.42,.85,y);return t;}
// 真正的火是透的：薄薄一层亮气，根部发蓝、中间空，越往芯子里越亮；只有烟才挡东西
vec4 fire(vec2 p,float s,float v,float sc,float k,float hk){float f,m,t=tongue(p,s,v,sc,f,m),y=p.y;float a=smoothstep(0.,.46,t),core=smoothstep(.26,1.10,t),rim=smoothstep(.02,.16,t)*smoothstep(.50,.18,t);float hol=1.-.70*smoothstep(.36,.02,y)*smoothstep(.10,.60,t);
  vec3 c=heat((t*t*.50+t*.27+f*(.30+.20*hk)+rim*.10)*hk)*(1.+f*.7)*a*(.30+.52*core+.22*rim)*hol;c+=vec3(.010,.060,.26)*smoothstep(.17,.01,y)*smoothstep(.02,.30,t)*.42*hk;
  c+=vec3(.012,.008,.006)*m;return vec4(c,(.035+.150*core)*a*hol+m*.22)*k;}
`;
class Blaze {
  constructor(scene, phone) {
    this.phone = phone; this.scene = scene; const N = this.N = phone ? 46 : 96; this.a1 = new Float32Array(N * 4); this.a2 = new Float32Array(N * 4); this.n = 0; this.U = { uT: { value: 0 }, tF: { value: Pyre.noise() } }; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const [k, a] of [['aP', this.a1], ['aA', this.a2]]) { const q = new THREE.InstancedBufferAttribute(a, 4); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, q); } g.instanceCount = 0; this.g = g;
    const m = this.m = new THREE.Mesh(g, mat({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, uniforms: this.U, vertexShader: `attribute vec4 aP,aA;uniform float uT;varying vec2 vU;varying float vS,vV,vB,vD,vH;void main(){vU=position.xy;vS=mod(aA.x,10.);vH=floor(aA.x*.1)*.1;vV=aA.y;vec3 p=aP.xyz,r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));float h=aP.w*(.88+.16*sin(uT*6.3+vS*9.));p+=normalize(cameraPosition-aP.xyz)*aA.z;p+=r*position.x*aP.w*.42;p.y+=position.y*h;vD=distance(p,cameraPosition);vB=aA.w;gl_Position=aA.w<.01?vec4(0.,0.,9.,1.):projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `/*KEEPCOLOR*/${FLAME}varying vec2 vU;varying float vS,vV,vB,vD,vH;void main(){vec4 f=fire(vU,vS,vV,1.,vB*smoothstep(.02,.15,vU.y-.11*vU.x*vU.x-.035*sin(vU.x*11.+vS*5.))*smoothstep(1.,.76,abs(vU.x)),vH*(1.+.70*smoothstep(.60,.0,vU.y)));f.rgb*=.72+.26*vH;if(f.a<.004)discard;gl_FragColor=f*mix(1.05,.80,smoothstep(8.,50.,vD));}` })); m.frustumCulled = false; m.renderOrder = 8; m.layers.set(1); scene.add(m);
  }
  // 这一帧在 p 处画一团火。s 高度（米），k 旺不旺，seed 让每团火各烧各的。body：烧在尸体上的，多半在身后，不挡住骨架
  put(p, s, k = 1, seed = 0, body = 0) { const h = body ? 9 : 13, L = body ? [[-.04, 0, -.24, 1.12, .80, .95], [.12, 0, -.16, .86, .70, 1.2], [-.10, 0, .20, .50, .42, 1.45]] : s < .3 ? [[0, 0, 0, 1, 1, 1.2]] : [[-.05, 0, -.16, 1.28, .9, .95], [.10, -.02, .16, .92, .8, 1.25], [-.12, -.03, .32, .62, .8, 1.5]]; for (let j = 0; j < L.length; j++) { if (this.n >= this.N) return; const q = this.n++ * 4, l = L[j]; this.a1[q] = p.x + l[0] * s; this.a1[q + 1] = p.y + l[1] * s; this.a1[q + 2] = p.z; this.a1[q + 3] = s * l[3]; this.a2[q] = (seed * .37 + j * .31) % 7 + h * 10; this.a2[q + 1] = l[5]; this.a2[q + 2] = l[2] * s; this.a2[q + 3] = k * l[4]; } }
  flush(raw) { this.U.uT.value += raw; const n = this.n, g = this.g; g.instanceCount = n; this.m.visible = n > 0; if (n) { g.attributes.aP.needsUpdate = g.attributes.aA.needsUpdate = true; } this.n = 0; }
}
