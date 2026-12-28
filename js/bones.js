/* 骨架：颅骨、下颌、牙齿、肋骨、脊椎、骨盆、四肢、手脚，和皮肉用同一套 22 根骨头驱动。平时从烂掉的窟窿里露出来，烧死后整副留下 */
const Bones = {
  geo: {},
  raw() {
    if (this.D) return this.D; const Z = self.ZBN, b = Uint8Array.from(atob(Z.d), c => c.charCodeAt(0)), D = new DataView(b.buffer), v = Z.v, P = new Float32Array(v * 3), N = new Float32Array(v * 3), B = new Float32Array(v), A = new Float32Array(v * 2), I = new Uint16Array(Z.i); let o = 0;
    for (let i = 0; i < v * 3; i++, o += 2) P[i] = D.getInt16(o, true) / 12000; for (let i = 0; i < v * 3; i++) N[i] = D.getInt8(o++) / 127; for (let i = 0; i < v; i++) B[i] = b[o++]; for (let i = 0; i < v; i++) A[i * 2] = b[o++] / 255; for (let i = 0; i < v; i++) A[i * 2 + 1] = b[o++]; for (let i = 0; i < Z.i; i++, o += 2) I[i] = D.getUint16(o, true); self.ZBN = null; return this.D = { P, N, B, A, I, j: Z.j.map(p => V3(...p)) };
  },
  // 每个僵尸的身材不同：把标准骨架按关节位置拉到合身
  get(n) {
    if (this.geo[n]) return this.geo[n]; const D = this.raw(), G0 = Corpses.get(n), Ja = D.j, Jn = G0.j, Ea = Corpses.get('a').e[0], En = G0.e[0], C = { 0: 1, 1: 2, 2: 3, 3: 4, 7: 8, 8: 9, 9: 10, 12: 13, 13: 14, 14: 15, 16: 17, 17: 18, 19: 20, 20: 21 }, Q = Ja.map((a, i) => { if (i === 4 || i === 5) return { d: V3(0, En.y - Ea.y, En.z - Ea.z) }; const c = C[i], o = { d: Jn[i].clone().sub(a) }; if (c !== undefined) { const da = Ja[c].clone().sub(a), dn = Jn[c].clone().sub(Jn[i]); o.u = da.clone().divideScalar(da.lengthSq()); o.s = dn.sub(da); o.a = a; } return o; }), P = new Float32Array(D.P.length), v = V3();
    for (let i = 0; i < D.B.length; i++) { v.fromArray(D.P, i * 3); const q = Q[D.B[i]], t = q.u ? v.clone().sub(q.a).dot(q.u) : 0; v.add(q.d); if (q.u) v.addScaledVector(q.s, t); v.toArray(P, i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(D.N, 3)); g.setAttribute('aB', new THREE.BufferAttribute(D.B, 1)); g.setAttribute('aA', new THREE.BufferAttribute(D.A, 2)); g.setIndex(new THREE.BufferAttribute(D.I, 1)); return this.geo[n] = g;
  }
};
const BVS = /* glsl */`attribute float aB;attribute vec2 aA;uniform mat4 uB[22];uniform float uRaw;varying vec3 vN,vW,vP;varying vec2 vA;
void main(){vA=aA;vP=position;mat4 M=uB[int(aB+.5)];vec4 p=M*vec4(position,1.);vN=normalize(mat3(modelMatrix)*(mat3(M)*normal));vec4 w=modelMatrix*vec4(p.xyz,1.);vW=w.xyz;w.xyz+=normalize(w.xyz-cameraPosition)*.022*uRaw;gl_Position=projectionMatrix*viewMatrix*w;}`; // 皮肉还在的时候骨头往后让两厘米，免得从好皮里戳出来
/* uRaw：还带着血肉；uCo：烧焦；uHe：还在发红；uFd：最后化进灰里 */
const BFS = /* glsl */`uniform float uRaw,uCo,uHe,uFd,uKeep,uHit,uVio,uRs,uHy,uBare;uniform vec4 uRot;varying vec3 vN,vW,vP;varying vec2 vA;
void main(){
  // 只有皮肉烂穿的地方才露骨头（和 zombie.js 里烂穿的算法一致，放宽一圈）
  if(uRaw>.5&&uBare<.001){vec3 q=vP;float sd=fract(uRs*.37)<.5?-1.:1.,hd=smoothstep(uHy-.112,uHy-.092,q.y)*smoothstep(-.030,.0,q.x*sd+.010),rn=noise(q.xy*15.+q.z*12.+uRs)*.60+noise(q.xy*37.+q.z*29.)*.28,rb=smoothstep(uHy-.44,uHy-.39,q.y)*smoothstep(uHy-.09,uHy-.14,q.y)*smoothstep(.190,.150,abs(q.x)),ar=smoothstep(.17,.23,abs(q.x))*step(uHy-.62,q.y),lg=smoothstep(uHy-.68,uHy-.74,q.y)*step(.12,q.y);if(rn-max(max(hd*uRot.x,rb*uRot.y),max(ar*uRot.z,lg*uRot.w))*.74>(q.y>uHy-.20?.12:.27))discard;}
  vec3 n=normalize(vN),v=normalize(cameraPosition-vW);if(!gl_FrontFacing)n=-n;float ao=vA.x,te=step(.5,vA.y);
  float n1=fbm(vP.xy*26.+vP.z*19.),n2=noise(vP.xy*170.+vP.z*130.),n3=noise(vec2(vP.x+vP.z*.7,vP.y*.6-vP.z*.4)*74.);if(uFd>.001){if(n1*.75+n2*.25<uFd*1.05-.02)discard;}
  {vec3 dx=dFdx(vW),dy=dFdy(vW);float h=n2*.35+n3*.65,hx=clamp(dFdx(h),-.5,.5),hy=clamp(dFdy(h),-.5,.5);vec3 r1=cross(dy,n),r2=cross(n,dx);float det=dot(dx,r1);n=normalize(abs(det)*n-sign(det)*(hx*r1+hy*r2)*.0022);} // 骨面的细孔和裂纹
  vec3 a=mix(mix(vec3(.150,.122,.086),vec3(.335,.300,.232),n1*1.3-.2),vec3(.36,.31,.215)*(.45+.7*n1),te);a*=.72+.4*n2;a=mix(a,vec3(.075,.042,.024),smoothstep(.80,.25,ao)*.82);           // 凹处积着陈年的污垢
  float bl=smoothstep(.98,.46,ao*.8+n1*.62)*uRaw;a=mix(a,mix(vec3(.050,.005,.004),vec3(.150,.016,.010),n3),clamp(bl*1.4+uRaw*.30*smoothstep(.42,.60,n1),0.,.95)*(1.-te*.55));
  float ck=pow(1.-abs(n3*2.-1.),8.),cb=smoothstep(uCo*1.25-.25,uCo*1.25+.05,n1);a=mix(a,mix(vec3(.085,.071,.056),vec3(.215,.185,.145),smoothstep(.30,.80,n1))*(.82+.3*n2),(1.-cb)*step(.001,uCo));
  float aa=mix(.10,1.,ao*ao),nv=max(dot(n,v),0.);vec3 lit=AMB(n)*1.5+street(vW,n)*.95+vec3(.030,.036,.038)*(.5+.5*n.y);{float st=noise(vec2((vP.x+vP.z*.8)*88.+n1*4.,vP.y*13.)),gr=noise(vP.xy*330.+vP.z*270.),ck2=pow(1.-abs(noise(vec2((vP.x+vP.z*.6)*120.,(vP.y-vP.x*.3)*31.))*2.-1.),14.);a*=(.58+.62*gr)*(1.-.75*ck2);a=mix(a,mix(vec3(.018,.0022,.0018),vec3(.085,.010,.0065),gr),uRaw*(1.-te*.6)*smoothstep(.50,.72,st*.75+n1*.35)*.88);} // 顺着骨头淌下来的血、细裂纹
  vec3 c=a*lit*aa;
  {vec3 l;float k=torchK(vW,l);if(k>.001){vec3 C=TORCH*k;c+=a*C*max(dot(n,l),0.)*mix(.25,1.,ao);c+=C*pow(max(dot(n,normalize(l+v)),0.),mix(18.,60.,uRaw))*(.035+.22*uRaw*bl+.10*te)*ao;}}
  c+=(a*1.7+pow(1.-nv,3.)*.18)*uBolt*vec3(.80,.94,1.2)*(.04+max(dot(n,vec3(-.60,.50,.62)),0.))*aa;c+=a*flash(vW,n)*1.5*aa;
  {float fl=.70+.30*sin(uTime*7.+vP.y*23.+n1*9.);c+=vec3(1.7,.36,.045)*uHe*fl*(smoothstep(.50,.10,ao)*.95+ck*.20*smoothstep(.45,.75,n1)+pow(1.-nv,4.)*.05);} // 缝隙里还在烧
  if(uFd>.001)c+=vec3(1.6,.38,.05)*smoothstep(.07,.0,n1*.75+n2*.25-uFd*1.05+.02)*.9;
  {float kd=domIn(vW)*uKeep;c=mix(c,a*(vec3(.20)+vec3(.6)*max(dot(n,normalize(vec3(-.3,.6,.7))),0.))*aa+vec3(.9)*pow(1.-nv,2.5)*.5,kd*.9);}c=mix(c,vec3(.40,.10,1.)*(.10+pow(1.-nv,4.)*1.6),uVio);c+=uHit*vec3(.35,.03,.012)*pow(1.-nv,2.);gl_FragColor=vec4(world(c,vW,uKeep),1.);}`;
