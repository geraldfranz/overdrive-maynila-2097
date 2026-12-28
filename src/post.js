// Small, cheap bloom + color grade in one final pass.
import * as THREE from 'three';
const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post{
  constructor(r){this.r=r;this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.q.frustumCulled=false;this.s=new THREE.Scene();this.s.add(this.q);const o={type:THREE.HalfFloatType,depthBuffer:false};this.main=new THREE.WebGLRenderTarget(8,8,{type:THREE.HalfFloatType,samples:2});this.flat=new THREE.WebGLRenderTarget(8,8,o);this.b=[0,1,2,3].map(()=>new THREE.WebGLRenderTarget(8,8,o));
    const M=(f,u)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false});
    this.down=M('uniform sampler2D a;uniform vec2 p;uniform float k;varying vec2 u;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);c+=min(texture2D(a,u+o*p).rgb,vec3(6.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(k>0.?c*smoothstep(k,k+.8,l):c,1.);}',{a:{value:null},p:{value:new THREE.Vector2()},k:{value:0}});
    this.blur=M('uniform sampler2D a;uniform vec2 p;varying vec2 u;void main(){vec3 c=texture2D(a,u).rgb*.227;c+=(texture2D(a,u+p*1.385).rgb+texture2D(a,u-p*1.385).rgb)*.316;c+=(texture2D(a,u+p*3.231).rgb+texture2D(a,u-p*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}',{a:{value:null},p:{value:new THREE.Vector2()}});
    this.fin=M(`uniform sampler2D a,b1,b2;uniform float bl,hurt,od,low,t;varying vec2 u;
      vec3 aces(vec3 v){v*=.92;mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);v=A*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081);return clamp(B*v,0.,1.);}
      void main(){vec2 d=u-.5;float r=dot(d,d);float ca=(hurt*.012+od*.0025)*r*3.;vec3 c=texture2D(a,u).rgb;if(ca>.0002){c.r=texture2D(a,u+d*ca).r;c.b=texture2D(a,u-d*ca).b;}
      c+=(texture2D(b1,u).rgb*.55+texture2D(b2,u).rgb*.75)*bl;c=mix(c,dot(c,vec3(.3,.55,.15))*vec3(1.35,1.02,.58),od*.34);c*=1.-r*(.75+low*.8);c=aces(c*1.25);c=mix(c,vec3(.75,.02,.05),clamp((r-.10)*2.2*(hurt*.75+low*.4),0.,.5));c=pow(c,vec3(1./2.2));c+=(fract(sin(dot(u*(t+1.),vec2(12.98,78.23)))*43758.5)-.5)*.018;gl_FragColor=vec4(c,1.);}`,{a:{value:null},b1:{value:null},b2:{value:null},bl:{value:1},hurt:{value:0},od:{value:0},low:{value:0},t:{value:0}});}
  size(w,h){this.w=w;this.h=h;this.main.setSize(w,h);this.flat.setSize(w,h);this.b.forEach((t,i)=>t.setSize(Math.max(4,w>>(i<2?2:4)),Math.max(4,h>>(i<2?2:4))));}
  pass(m,to){this.q.material=m;this.r.setRenderTarget(to);this.r.render(this.s,this.cam);}
  render(scene,cam,f){const r=this.r,[b0,b1,b2,b3]=this.b;const src=f.lens?this.flat:this.main;if(f.lens)f.lens.draw(this);else{r.setRenderTarget(this.main);r.render(scene,cam);}const D=this.down.uniforms,B=this.blur.uniforms,F=this.fin.uniforms;
    if(f.bloom){D.a.value=src.texture;D.p.value.set(1/this.w,1/this.h);D.k.value=.9;this.pass(this.down,b0);const bl=(a,b)=>{for(const [s,d,x,y] of [[a,b,1/a.width,0],[b,a,0,1/a.height]]){B.a.value=s.texture;B.p.value.set(x,y);this.pass(this.blur,d);}};bl(b0,b1);D.a.value=b0.texture;D.p.value.set(1.5/b0.width,1.5/b0.height);D.k.value=0;this.pass(this.down,b2);bl(b2,b3);bl(b2,b3);}
    F.a.value=src.texture;F.b1.value=b0.texture;F.b2.value=b2.texture;F.bl.value=f.bloom?.8:0;F.hurt.value=f.hurt;F.od.value=f.od;F.low.value=f.low;F.t.value=f.t%10;this.pass(this.fin,null);}
}
