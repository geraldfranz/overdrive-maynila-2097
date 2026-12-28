// 360-camera look. Two cameras turned left and right share one very wide view and a shader bends them into a fisheye,
// so the middle stays sharp. The opening uses a cube picture: a tiny planet that unfolds into the street.
import * as THREE from 'three';
const {PI,sin,cos,atan2,hypot,min,max,round,tan}=Math,HF=THREE.HalfFloatType,Y=new THREE.Vector3(0,1,0);
export class Lens{
  constructor(r,sc,cam,fx){Object.assign(this,{r,sc,cam,fx,deg:165,ss:.9,fly:null});
    this.half=[0,1].map(()=>new THREE.WebGLRenderTarget(8,8,{type:HF,samples:2}));this.cams=[0,1].map(()=>new THREE.PerspectiveCamera());
    const M=(f,u)=>new THREE.ShaderMaterial({vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false});
    this.bend=M(`uniform sampler2D a,b;uniform float th,asp,ph;uniform vec3 bd;varying vec2 u;void main(){vec2 p=(u*2.-1.)*vec2(1.,1./asp);float q=max(length(p),1e-5),t=q*th;vec3 d=vec3(p/q*sin(t),cos(t));
      float s=d.x<0.?-1.:1.,x=abs(d.x)*cos(ph)-d.z*sin(ph),z=abs(d.x)*sin(ph)+d.z*cos(ph);vec2 w=vec2((x/z-bd.x)/(bd.y-bd.x),d.y/z/bd.z*.5+.5);gl_FragColor=vec4(s<0.?texture2D(a,vec2(1.-w.x,w.y)).rgb:texture2D(b,w).rgb,1.);}`,
      {a:{value:this.half[0].texture},b:{value:this.half[1].texture},th:{value:1},asp:{value:1},ph:{value:0},bd:{value:new THREE.Vector3()}});
    this.planet=M(`uniform samplerCube c;uniform float k,w,th,asp;uniform mat3 m;varying vec2 u;void main(){vec2 p=(u*2.-1.)*vec2(1.,1./asp);float q=max(length(p),1e-5),t=mix(2.*atan(q*k),q*th,w);gl_FragColor=vec4(textureCube(c,m*vec3(p/q*sin(t),-cos(t))).rgb,1.);}`,
      {c:{value:null},k:{value:1},w:{value:0},th:{value:1},asp:{value:1},m:{value:new THREE.Matrix3()}});}
  // Same size in the middle of the screen as a normal camera with this field of view.
  static match(fov,asp){return 2*asp*tan(fov*PI/360)*180/PI;}
  // Works out how much each half camera has to see, then points both.
  aim(w,h){const {cam}=this,th=this.deg*PI/360,asp=cam.aspect,ph=th*.55;let x0=9,x1=-9,y1=0;for(let i=0;i<=24;i++)for(let j=0;j<=14;j++){const px=i/24,py=j/14/asp,q=hypot(px,py)||1e-6,t=q*th,dx=px/q*sin(t),dz=cos(t),x=dx*cos(ph)-dz*sin(ph),z=max(.05,dx*sin(ph)+dz*cos(ph));x0=min(x0,x/z);x1=max(x1,x/z);y1=max(y1,py/q*sin(t)/z);}
    x0-=.006;x1+=.006;y1+=.006;const f=this.bend.uniforms,n=cam.near;f.th.value=th;f.asp.value=asp;f.ph.value=ph;f.bd.value.set(x0,x1,y1);
    const W=max(8,round(w/2*this.ss)),H=max(8,round(h*this.ss));for(const t of this.half)if(t.width!==W||t.height!==H)t.setSize(W,H);this.ppu=max(W/(x1-x0),H/(2*y1));cam.updateMatrixWorld();
    this.cams.forEach((c,i)=>{c.near=n;c.far=cam.far;c.projectionMatrix.makePerspective((i?x0:-x1)*n,(i?x1:-x0)*n,y1*n,-y1*n,n,cam.far,c.coordinateSystem);c.projectionMatrixInverse.copy(c.projectionMatrix).invert();c.position.copy(cam.position);c.quaternion.setFromAxisAngle(Y,i?-ph:ph).premultiply(cam.quaternion);c.updateMatrixWorld(true);});}
  // Draws the scene bent into the post pass's flat target. Shadows and positions are only worked out once per frame.
  draw(pp){const {r,sc,fx}=this,h=fx.mat.uniforms.h,h0=h.value,sh=r.shadowMap;sh.autoUpdate=false;sh.needsUpdate=true;let m;
    if(this.fly){const f=this.fly,u=this.planet.uniforms;this.cube??=this.makeCube();h.value=this.size*.62;this.cube.position.copy(f.pos);this.cube.updateMatrixWorld();this.cube.update(r,sc);u.c.value=this.cube.renderTarget.texture;u.k.value=f.k;u.w.value=f.w;u.th.value=this.deg*PI/360;u.asp.value=this.cam.aspect;u.m.value.setFromMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(f.pitch,f.yaw,0,'YXZ')));m=this.planet;}
    else{this.aim(pp.w,pp.h);h.value=this.ppu*1.25;this.cams.forEach((c,i)=>{sc.matrixWorldAutoUpdate=!i;r.setRenderTarget(this.half[i]);r.render(sc,c);});sc.matrixWorldAutoUpdate=true;m=this.bend;}
    h.value=h0;sh.autoUpdate=true;pp.pass(m,pp.flat);}
  makeCube(){this.size=this.low?576:864;return new THREE.CubeCamera(.08,500,new THREE.WebGLCubeRenderTarget(this.size,{type:HF,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}));}
  free(){this.fly=null;if(this.cube){this.cube.renderTarget.dispose();this.cube=null;}}
  // Screen place of a point in the bent picture (-1 to 1), for the damage numbers.
  project(v){const c=this.cam;v.applyMatrix4(c.matrixWorldInverse);const h=hypot(v.x,v.y)||1e-6,t=atan2(h,-v.z),q=t/(this.deg*PI/360);return v.set(v.x/h*q,v.y/h*q*c.aspect,t<1.9?.5:2);}
}
