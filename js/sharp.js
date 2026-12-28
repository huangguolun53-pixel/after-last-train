/* 清晰度：画面内部用多大的分辨率算，和屏幕上显示多大分开。
   显卡吃力时只降内部分辨率，再顺着边缘的走向放大到屏幕原生像素，最后锐化一遍，不再是整张图糊着拉大。
   放大用的是边缘自适应重建（思路来自公开的 FSR 1 算法），锐化按周围明暗自动收着，不会出白边 */
class SharpPass {
  constructor(game) {
    this.G = game; this.enabled = true; this.needsSwap = false; this.clear = false; this.renderToScreen = true; this.nw = this.nh = 4; this.iw = this.ih = 4; const V = 'void main(){gl_Position=vec4(position.xy,0.,1.);}', M = (u, f) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: V, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false });
    this.rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.up = M({ t: { value: null }, uI: { value: new THREE.Vector2() }, uO: { value: new THREE.Vector2() } }, `uniform sampler2D t;uniform vec2 uI,uO;
      void st(inout vec2 dir,inout float len,float w,float A,float B,float C,float D,float E){float lx=max(abs(D-C),abs(C-B)),dx=D-B;dir.x+=dx*w;lx=clamp(abs(dx)/max(lx,1e-5),0.,1.);len+=lx*lx*w;float ly=max(abs(E-C),abs(C-A)),dy=E-A;dir.y+=dy*w;ly=clamp(abs(dy)/max(ly,1e-5),0.,1.);len+=ly*ly*w;}
      void tp(inout vec3 a,inout float W,vec2 o,vec2 dir,vec2 len,float lob,float clp,vec3 c){vec2 v=vec2(dot(o,dir),dot(o,vec2(-dir.y,dir.x)))*len;float d=min(dot(v,v),clp),b=.4*d-1.,e=lob*d-1.;b*=b;e*=e;b=1.5625*b-.5625;float w=b*e;a+=c*w;W+=w;}
      void main(){vec2 pp=gl_FragCoord.xy*uI/uO-.5,fp=floor(pp);pp-=fp;ivec2 q=ivec2(fp),mx=ivec2(uI)-1;
        #define F(x,y) texelFetch(t,clamp(q+ivec2(x,y),ivec2(0),mx),0).rgb
        #define L(c) (c.g+.5*(c.r+c.b))
        vec3 b=F(0,-1),c=F(1,-1),e=F(-1,0),f=F(0,0),g=F(1,0),h=F(2,0),i=F(-1,1),j=F(0,1),k=F(1,1),l=F(2,1),n=F(0,2),o=F(1,2);
        float bL=L(b),cL=L(c),eL=L(e),fL=L(f),gL=L(g),hL=L(h),iL=L(i),jL=L(j),kL=L(k),lL=L(l),nL=L(n),oL=L(o);vec2 dir=vec2(0.);float len=0.;
        st(dir,len,(1.-pp.x)*(1.-pp.y),bL,eL,fL,gL,jL);st(dir,len,pp.x*(1.-pp.y),cL,fL,gL,hL,kL);st(dir,len,(1.-pp.x)*pp.y,fL,iL,jL,kL,nL);st(dir,len,pp.x*pp.y,gL,jL,kL,lL,oL);
        float r=dot(dir,dir);if(r<3.05e-5)dir=vec2(1.,0.);else dir*=inversesqrt(r);len*=.5;len*=len;float s=dot(dir,dir)/max(abs(dir.x),abs(dir.y));vec2 l2=vec2(1.+(s-1.)*len,1.-.5*len);float lob=.5-.29*len,clp=1./lob;vec3 a=vec3(0.);float W=0.;
        tp(a,W,vec2(0.,-1.)-pp,dir,l2,lob,clp,b);tp(a,W,vec2(1.,-1.)-pp,dir,l2,lob,clp,c);tp(a,W,vec2(-1.,1.)-pp,dir,l2,lob,clp,i);tp(a,W,vec2(0.,1.)-pp,dir,l2,lob,clp,j);tp(a,W,-pp,dir,l2,lob,clp,f);tp(a,W,vec2(-1.,0.)-pp,dir,l2,lob,clp,e);tp(a,W,vec2(1.,1.)-pp,dir,l2,lob,clp,k);tp(a,W,vec2(2.,1.)-pp,dir,l2,lob,clp,l);tp(a,W,vec2(2.,0.)-pp,dir,l2,lob,clp,h);tp(a,W,vec2(1.,0.)-pp,dir,l2,lob,clp,g);tp(a,W,vec2(1.,2.)-pp,dir,l2,lob,clp,o);tp(a,W,vec2(0.,2.)-pp,dir,l2,lob,clp,n);
        gl_FragColor=vec4(clamp(a/W,min(min(f,g),min(j,k)),max(max(f,g),max(j,k))),1.);}`);
    this.sh = M({ t: { value: null }, uO: { value: new THREE.Vector2() }, uS: { value: .85 }, uT: { value: 0 }, uGr: { value: .040 } }, `uniform sampler2D t;uniform vec2 uO;uniform float uS,uT,uGr;float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      void main(){ivec2 q=ivec2(gl_FragCoord.xy),mx=ivec2(uO)-1;
        #define F(x,y) clamp(texelFetch(t,clamp(q+ivec2(x,y),ivec2(0),mx),0).rgb,0.,1.)
        vec3 b=F(0,-1),d=F(-1,0),e=F(0,0),f=F(1,0),h=F(0,1),m=min(min(b,d),min(f,h)),M=max(max(b,d),max(f,h));vec3 lo=min(m,e)/max(4.*M,vec3(1e-4)),hi=(1.-max(M,e))/min(4.*m-4.,vec3(-1e-4)),lb=max(-lo,hi);float k=max(-.1875,min(max(lb.r,max(lb.g,lb.b)),0.))*uS;
        float bL=b.g+.5*(b.r+b.b),dL=d.g+.5*(d.r+d.b),eL=e.g+.5*(e.r+e.b),fL=f.g+.5*(f.r+f.b),hL=h.g+.5*(h.r+h.b),nz=.25*(bL+dL+fL+hL)-eL,rg=max(max(max(bL,dL),eL),max(fL,hL))-min(min(min(bL,dL),eL),min(fL,hL));k*=1.-.5*clamp(abs(nz)/max(rg,1e-3),0.,1.);
        vec3 c=(k*(b+d+f+h)+e)/(4.*k+1.);c+=(h1(gl_FragCoord.xy*.7317+fract(uT)*97.)-.5)*uGr;gl_FragColor=vec4(c,1.);}`);
    this.fq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.up); this.fq.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.fq); this.cm = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  setSize(w, h) { this.iw = Math.floor(w); this.ih = Math.floor(h); }
  native(w, h) { if (this.nw === w && this.nh === h) return; this.nw = w; this.nh = h; this.rt.setSize(w, h); }
  draw(R, m, to) { this.fq.material = m; R.setRenderTarget(to); R.render(this.sc, this.cm); }
  render(R, wb, rb) {
    const iw = rb.width, ih = rb.height; let t = rb.texture, w = iw, h = ih; const same = Math.abs(iw - this.nw) < 2 && Math.abs(ih - this.nh) < 2;
    if (!same) { this.up.uniforms.t.value = t; this.up.uniforms.uI.value.set(iw, ih); this.up.uniforms.uO.value.set(this.nw, this.nh); this.draw(R, this.up, this.rt); t = this.rt.texture; w = this.nw; h = this.nh; }
    const u = this.sh.uniforms; u.t.value = t; u.uO.value.set(w, h); u.uS.value = same ? .62 : .95; u.uT.value = this.G.fu.uT.value; this.draw(R, this.sh, null);
  }
  dispose() { }
}
