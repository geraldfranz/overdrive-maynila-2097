// The manananggal (upper and lower half) and Bernardo Carpio. Poses are blended by weight, limbs are solved with IK.
import * as THREE from 'three';import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {Rig,Chains,clamp,lerp,smooth,damp,eul} from './rig.js';import {pbr,canvasTex,R,T,IM,gray} from './materials.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),{sin,cos,PI,abs,max,min,exp,hypot}=Math;
const bas=(x,y)=>{const z=x.clone().cross(y).normalize();return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x.clone().normalize(),z.clone().cross(x).normalize(),z));};
const glow=(c,i)=>new THREE.MeshStandardMaterial({color:'#000',emissive:c,emissiveIntensity:i});
const cracks=(rgb,n,wide,rep)=>{const t=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.lineCap='round';const br=(x,y,a,l,q)=>{for(let i=0;i<l;i++){const nx=x+cos(a)*9,ny=y+sin(a)*9;for(const ox of [-w,0,w])for(const oy of [-h,0,h]){g.strokeStyle=`rgba(${rgb},${.25+q*.2})`;g.lineWidth=q;g.beginPath();g.moveTo(x+ox,y+oy);g.lineTo(nx+ox,ny+oy);g.stroke();}x=nx;y=ny;a+=(R()-.5)*1.1;if(q>.9&&R()<.12)br(x,y,a+(R()>.5?.8:-.8),l*.55|0,q*.62);}};for(let i=0;i<n;i++)br(R()*w,R()*h,R()*6.3,24,wide);});t.repeat.set(rep,rep);return t;};
function membrane(em){return canvasTex(1536,512,(g,W,H)=>{const q=g.createLinearGradient(0,0,0,H);if(em){q.addColorStop(0,'#3a0a22');q.addColorStop(.6,'#1c0410');q.addColorStop(1,'#4a0c2c');}else{q.addColorStop(0,'#3b1424');q.addColorStop(.7,'#5c1f35');q.addColorStop(1,'#2a0d18');}g.fillStyle=q;g.fillRect(0,0,W,H);if(!em){g.globalCompositeOperation='multiply';for(let x=0;x<W;x+=512)g.drawImage(gray.plas,x,0,512,512);g.globalCompositeOperation='source-over';}
  g.lineCap='round';for(let p=0;p<3;p++)for(let i=0;i<9;i++){let x=(p+.06+.11*i)*512,y=0,a=PI/2+(R()-.5)*.3,l=2.6;while(y<H&&l>.4){const nx=x+cos(a)*14,ny=y+sin(a)*14;g.strokeStyle=em?`rgba(255,40,150,${.25+l*.2})`:'rgba(20,4,10,.7)';g.lineWidth=l*(em?1:1.5);g.beginPath();g.moveTo(x,y);g.lineTo(nx,ny);g.stroke();if(R()<.22){let bx=nx,by=ny,b=a+(R()>.5?.9:-.9);for(let k=0;k<7;k++){const cx=bx+cos(b)*11,cy=by+sin(b)*11;g.lineWidth=l*.5;g.beginPath();g.moveTo(bx,by);g.lineTo(cx,cy);g.stroke();bx=cx;by=cy;b+=(R()-.5)*.7;}}x=nx;y=ny;a+=(R()-.5)*.35;l*=.985;}}});}
const cloth=(base,draw,em)=>canvasTex(1024,1024,(g,W,H)=>{g.fillStyle=em?'#000':base;g.fillRect(0,0,W,H);if(!em){g.globalCompositeOperation='multiply';for(let x=0;x<W;x+=256)for(let y=0;y<H;y+=256)g.drawImage(gray.fab,x,y,256,256);g.globalCompositeOperation='source-over';}draw(g,W,H,em);});
export function bossMaterials(){const D=THREE.DoubleSide,wv=cracks('255,40,150',7,2.4,2.0),lv=cracks('255,120,20',9,3.4,2.4);
  const sayaD=(g,W,H,em)=>{for(let i=0;i<8;i++){const x=(i+.5)*W/8;for(const [y,s] of [[H*.80,1],[H*.62,.6]]){g.strokeStyle=em?'rgba(255,60,120,.55)':'#e0a24a';g.lineWidth=5*s;for(let k=0;k<6;k++){g.beginPath();g.ellipse(x+cos(k*PI/3)*22*s,y+sin(k*PI/3)*22*s,16*s,8*s,k*PI/3,0,7);g.stroke();}}}g.fillStyle=em?'rgba(255,50,110,.8)':'#e0a24a';for(const y of [.90,.93,.99])g.fillRect(0,H*y,W,6);},
    tapD=(g,W,H,em)=>{g.strokeStyle=em?'rgba(120,30,80,.8)':'#5d4a78';g.lineWidth=4;for(let i=0;i<16;i++)for(let j=0;j<8;j++){const x=(i+.5)*W/16,y=(j+.5)*H/8;g.beginPath();g.moveTo(x-22,y);g.lineTo(x,y-40);g.lineTo(x+22,y);g.lineTo(x,y+40);g.closePath();g.stroke();}};
  const skin=()=>pbr('#a08d96','plas',2.2,{ns:1.8,emissive:'#fff',emissiveMap:wv,emissiveIntensity:1.3});
  const cl=(b,d,o)=>new THREE.MeshStandardMaterial({map:cloth(b,d,false),emissive:'#fff',emissiveMap:cloth(b,d,true),emissiveIntensity:.5,roughness:.85,normalMap:T(IM.fab.n,[5,5]),side:D,...o});
  return{W:{Skin:skin(),Bone:pbr('#d8c6a0','plas',5,{ns:.8}),Hair:pbr('#17131a','fab',5,{roughness:.7}),Eye:glow('#ff3aa8',7),Maw:pbr('#2a0610','plas',4,{roughness:.4}),Metal:pbr('#69737b','metal',2.5,{metalness:.75}),Vein:glow('#ff2a8c',3.6),Gut:pbr('#7a1a2c','plas',5,{roughness:.45,emissive:'#ff1a50',emissiveIntensity:.10}),Memb:new THREE.MeshStandardMaterial({map:membrane(false),emissive:'#fff',emissiveMap:membrane(true),emissiveIntensity:1.0,roughness:.6,side:D}),Terno:pbr('#eadcb6','fab',5,{ns:1.4,side:D}),
      Saya:cl('#a82238',sayaD),Tapis:cl('#241d33',tapD),Wood:pbr('#b9793a','fab',3,{ns:.4}),LSkin:skin(),LBone:pbr('#d8c6a0','plas',5,{ns:.8}),Stump:glow('#ff2a5c',4)},
    B:{Skin:pbr('#8a5a3c','plas',2.2,{ns:2.2,emissive:'#fff',emissiveMap:lv,emissiveIntensity:1.6}),Rock:pbr('#8a857c','conc',2.5,{ns:2.2,emissive:'#fff',emissiveMap:lv,emissiveIntensity:.9}),Hair:pbr('#1c1817','fab',5),Eye:glow('#ffb84a',7),Metal:pbr('#7c8288','metal',2.2,{metalness:.7}),Red:pbr('#c42436','fab',4,{ns:1.5,side:D}),Gold:new THREE.MeshStandardMaterial({color:'#d89a34',metalness:.95,roughness:.3}),Core:glow('#ff8a24',4)}};}
const LOWER=/^(Saya|Tapis|Wood|LSkin|LBone|Stump)$/;
function half(gltf,mats,low){const s=clone(gltf.scene);s.traverse(o=>{if(o.isMesh){const n=o.material.name;o.visible=LOWER.test(n)===low;o.material=mats[n];if(!o.material)throw new Error('no material '+n);o.material.vertexColors=!!o.geometry.attributes.color;o.castShadow=o.receiveShadow=true;o.frustumCulled=false;}});return s;}
export class Manananggal{
  constructor(gltf,mats,scale=1.5){this.g=new THREE.Group();this.g.scale.setScalar(scale);this.scale=scale;const s=half(gltf,mats,false);this.g.add(s);this.m=mats;this.rig=new Rig(s);const b=this.rig.b;this.h={};for(const sd of 'LR')this.h[sd]=bas(b['hand'+sd].p0.clone().sub(b['farm'+sd].p0),V(0,0,1)).invert();
    this.ch=new Chains(this.rig,[{bones:['gt0','gt1','gt2','gt3'],stiff:7,drag:3,grav:7,windk:.6,maxk:1.2,ph:1},{bones:['hr0','hr1','hr2','hr3'],stiff:9,drag:3.4,grav:5,windk:1,maxk:1.2,ph:2.4}]);
    this.low=new THREE.Group();this.low.scale.setScalar(scale*.92);this.low.add(half(gltf,mats,true));this.reset();}
  reset(){this.t=0;this.f=0;this.p='hover';this.pt=0;this.w={dive:0,wind:0,scream:0,cast:0,held:0,die:0};this.v=V();this.flash=0;this.arm={L:V(.4,1.1,.3),R:V(-.4,1.1,.3)};this.burn=0;this.ch.c.forEach(c=>c.w=null);}
  pose(p){if(this.p!==p){this.p=p;this.pt=0;}}
  update(dt,{v=V()}={}){const r=this.rig,b=r.b,w=this.w,t=this.t+=dt;this.pt+=dt;for(const k in w)w[k]=damp(w[k],this.p===k?1:0,k==='cast'||k==='wind'?11:8,dt);this.v.lerp(v,1-exp(-5*dt));this.flash=damp(this.flash,0,12,dt);
    this.m.Skin.emissiveIntensity=1.3+w.wind*4+w.scream*3+this.flash*8+.4*sin(t*4);this.m.Memb.emissiveIntensity=.9+w.wind*1.6+w.scream*1.8+this.flash*3;
    const rate=lerp(lerp(8.2,3,w.dive),lerp(11,17,w.die),max(w.held,w.die));this.f+=dt*rate;const f=this.f,amp=lerp(lerp(.62,.10,w.dive),.34,w.held)*(1-w.wind*.75)*(1-w.scream*.6)*(1-w.die*.4);
    const lean=clamp(this.v.z*.055,-.4,.55)*(1-w.dive)+w.dive*1.28-w.wind*.45-w.scream*.18+w.held*1.05+w.die*.5+.05*sin(t*1.7),roll=clamp(-this.v.x*.05,-.4,.4)+(w.held+w.die)*.16*sin(t*9);
    b.hips.p.copy(b.hips.p0);b.hips.p.y+=-.07*sin(f-.6)*(1-w.dive)*(1-w.held);r.set('hips',eul(lean*.8,(w.held+w.die)*.2*sin(t*7),roll));r.follow('spine',eul(lean*.12-w.scream*.15+w.die*.25*sin(t*13),0,0));r.follow('chest',eul(lean*.1-w.scream*.25-w.wind*.2,0,0));
    const hp=-lean*.62+w.scream*(.45+.05*sin(t*60))+(w.held+w.die)*(-.35+.35*sin(t*8.3))-w.wind*.2;r.follow('neck',eul(hp*.5,(w.held+w.die)*.4*sin(t*6.1),0));r.follow('head',eul(hp*.5,.14*sin(t*1.1),.16*sin(t*1.6)+(w.held+w.die)*.35*sin(t*7.7)));r.follow('jaw',eul(.12+.06*sin(t*3)+w.scream*.75+w.wind*.35+w.dive*.55+(w.held+w.die)*(.4+.25*sin(t*5)),0,0));
    const CR=b.chest.R,cp=b.chest.p;
    for(const sd of 'LR'){const s=sd==='L'?1:-1,A=amp*sin(f+(w.held+w.die)*s*.7),B=amp*sin(f-.8),C=amp*sin(f-1.35);
      r.follow('wa'+sd,eul(0,s*(.18+w.dive*.62+w.held*.25+.18*cos(f)*amp),s*(A+.05+w.wind*.45+w.scream*.30-w.dive*.10+w.held*.15-w.die*.5)));r.follow('wb'+sd,eul(0,s*(.10+w.dive*.30),s*(B*.75-w.dive*.50+w.wind*.20-w.held*.35-w.die*.9)));
      const fold=w.dive*.55+w.held*.18+w.die*.5;r.follow('f1'+sd,eul(0,s*C*.3,s*(C*.55-fold*.9)));r.follow('f2'+sd,eul(0,s*C*.35,s*(C*.45-fold*.35)));r.follow('f3'+sd,eul(0,s*C*.3,s*(C*.35+fold*.25)));r.follow('clav'+sd);
      let h=V(s*(.40+.03*sin(t*1.7+s)),-.24+.04*sin(t*2.1+s),.36),d=V(-s*.15,-.55,.8);const L=(p,q,k)=>{h.lerp(p,k);d.lerp(q,k);};
      L(V(s*.50,.42,-.12),V(s*.2,.9,.2),w.wind);L(V(s*.20,.36,.40),V(-s*.1,.95,.3),w.dive);L(V(s*.62,.10,.05),V(s*.7,.35,.5),w.scream);if(w.cast>.01){const q=smooth((this.pt-.22)/.14);L(V(s*.42,.52,-.05).lerp(V(s*.16,.10,.62),q),V(0,.8,.4).lerp(V(0,.1,1),q),w.cast);}
      const X=w.held+w.die;if(X>.01)L(V(s*(.44+.08*sin(t*8+s)),.30+.14*sin(t*9.3+s*2),.34),V(s*.2,.3+.5*sin(t*7+s),.8),min(1,X));
      this.arm[sd].lerp(h,1-exp(-18*dt));const tg=this.arm[sd].clone().applyQuaternion(CR).add(cp);r.ik('uarm'+sd,'farm'+sd,'hand'+sd,tg,V(s*.8,-.45,-.7).applyQuaternion(CR),V(.6*s,-.79,.12).cross(V(-.79*s,-.6,0)));r.set('hand'+sd,CR.clone().multiply(bas(d.normalize(),V(-s*.5,.3,.8)).multiply(this.h[sd])));}
    this.g.updateMatrixWorld(true);this.ch.step(dt,this.g.matrixWorld,[],V(0,0,0),t);
    const q=this.burn,l=this.low;l.rotation.z=.012*sin(t*2.3)+q*.05*sin(t*31);l.rotation.x=.010*sin(t*1.9)+q*.05*sin(t*27);this.m.Stump.emissiveIntensity=4+2*sin(t*3.4)+q*6;this.m.Saya.emissiveIntensity=.5+q*5;this.m.Tapis.emissiveIntensity=.5+q*5;}
  at(n,o=V()){const b=this.rig.b[n];return o.clone().applyQuaternion(b.R).add(b.p).applyMatrix4(this.g.matrixWorld);}
}
export const HIP=.86;
export class Bernardo{
  constructor(gltf,mats,scale=3.4){this.g=new THREE.Group();this.g.scale.setScalar(scale);this.scale=scale;const s=clone(gltf.scene);this.g.add(s);this.m=mats;this.plane=new THREE.Plane(V(0,1,0),.02);
    s.traverse(o=>{if(o.isMesh){o.material=mats[o.material.name];o.material.vertexColors=!!o.geometry.attributes.color;o.material.clippingPlanes=[this.plane];o.castShadow=o.receiveShadow=true;o.frustumCulled=false;}});
    this.rig=new Rig(s);const b=this.rig.b;this.h={};for(const sd of 'LR')this.h[sd]=bas(b['hand'+sd].p0.clone().sub(b['farm'+sd].p0),V(0,0,1)).invert();this.ch=new Chains(this.rig,['L','R'].map((sd,i)=>({bones:[0,1,2,3].map(k=>`ch${k}${sd}`),stiff:.25,drag:1.4,grav:22,windk:.3,maxk:2.2,ph:i*2})));this.reset();}
  reset(){this.t=0;this.p='up';this.w={up:1,brace:0,hold:0,salute:0,roar:0};this.k=0;this.look=[0,0];this.arm={L:V(.3,1.9,.1),R:V(-.3,1.9,.1)};this.strain=0;this.ch.c.forEach(c=>c.w=null);}
  pose(p){this.p=p;}
  // k: how far he is out of the ground; hold: world positions for both hands
  update(dt,{hold,look}={}){const r=this.rig,b=r.b,w=this.w,t=this.t+=dt;for(const n in w)w[n]=damp(w[n],this.p===n?1:0,6.5,dt);const S=this.scale;this.g.position.y=-HIP*S-(1-smooth(this.k))*3.6;const st=this.strain;
    this.m.Skin.emissiveIntensity=1.5+st*2.4+w.roar*2+.5*sin(t*3)+st*.6*sin(t*21);
    let ht=1;if(hold){const q=hold.L.clone().add(hold.R).multiplyScalar(.5).applyMatrix4(this.g.matrixWorld.clone().invert());ht=clamp((1.85-q.y)/.55);}this.ht=damp(this.ht??1,ht,14,dt);const lean=.10+w.hold*(this.ht*.80-.16)+w.brace*.30-w.up*.12-w.roar*.30-w.salute*.02+.02*sin(t*1.6)+st*.02*sin(t*23),tw=.05*sin(t*.9)+st*.03*sin(t*17);
    b.hips.p.copy(b.hips.p0);r.set('hips',eul(lean*.35,tw*.4,0));r.set('spine',eul(lean*.75,tw*.7,0));r.set('chest',eul(lean+.025*sin(t*1.6),tw,.02*sin(t*1.1)));
    if(look){const q=look.clone().applyMatrix4(this.g.matrixWorld.clone().invert()).sub(b.head.p),yw=clamp(Math.atan2(q.x,q.z),-1,1),pt=clamp(-Math.atan2(q.y,hypot(q.x,q.z)),-.7,.7);this.look[0]=damp(this.look[0],yw,5,dt);this.look[1]=damp(this.look[1],pt,5,dt);}
    const hx=lerp(this.look[1],-.45,w.roar)+w.salute*.12,hy=this.look[0]*(1-w.roar);r.set('neck',eul(lerp(lean,hx,.5),hy*.5,0));r.set('head',eul(hx,hy,.03*sin(t*1.3)+st*.05*sin(t*19)));
    const CR=b.chest.R,cp=b.chest.p,inv=this.g.matrixWorld.clone().invert();
    for(const sd of 'LR'){const s=sd==='L'?1:-1;r.follow('clav'+sd,eul(0,0,s*(w.up*.35+w.roar*.12)));
      const bdy=(x,y,z)=>V(x,y,z).applyQuaternion(CR).add(cp);let h=V(s*.62,HIP+.04,.34),d=V(-s*.25,-.35,.9),n=V(-s*.9,.4,0);const L=(p,q,u,k)=>{h.lerp(p,k);d.lerp(q,k);n.lerp(u,k);};
      L(V(s*.34,1.98,.16),V(0,1,.1),V(-s*.3,0,.9),w.up);L(bdy(s*.66,.10,.18),V(s*.35,.8,.3),V(0,0,1),w.roar);L(s>0?bdy(-.06,.10,.21):V(s*.55,HIP+.05,.30),s>0?V(-.95,.25,.1):V(0,-.4,.9),V(0,.9,.3),w.salute);
      if(hold){L(hold[sd].clone().applyMatrix4(inv),V(-s*.45,-.45,.75),V(-s*.2,.9,.3),w.hold);}
      this.arm[sd].lerp(h,1-exp(-(w.hold>.5?24:11)*dt));r.ik('uarm'+sd,'farm'+sd,'hand'+sd,this.arm[sd],V(s*1,-.15-w.up*.3,-.55),V(.6*s,-.8,.06).cross(V(-.8*s,-.6,0)));r.set('hand'+sd,bas(d.normalize(),n).multiply(this.h[sd]));}
    this.g.updateMatrixWorld(true);this.ch.step(dt,this.g.matrixWorld,[],V(),t);}
}
