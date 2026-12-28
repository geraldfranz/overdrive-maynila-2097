import * as THREE from 'three';import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {Rig,Chains,clamp,lerp,smooth,damp,eul} from './rig.js';import {pbr,canvasTex,R,T,IM} from './materials.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion(),{sin,cos,PI,abs,max,min,exp,atan2,hypot}=Math;
const bas=(x,y)=>{const z=x.clone().cross(y).normalize();return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x.clone().normalize(),z.clone().cross(x).normalize(),z));};
export function aswangMaterials(){
  const vein=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.lineCap='round';const br=(x,y,a,l,t)=>{for(let i=0;i<l;i++){const nx=x+cos(a)*9,ny=y+sin(a)*9;for(const ox of [-w,0,w])for(const oy of [-h,0,h]){g.strokeStyle=`rgba(255,${90+t*22|0},20,${.25+t*.2})`;g.lineWidth=t;g.beginPath();g.moveTo(x+ox,y+oy);g.lineTo(nx+ox,ny+oy);g.stroke();}x=nx;y=ny;a+=(R()-.5)*.9;if(t>.9&&R()<.13)br(x,y,a+(R()>.5?.8:-.8),l*.55|0,t*.62);}};for(let i=0;i<9;i++)br(R()*w,R()*h,R()*6.3,24,2.6);});
  vein.repeat.set(2.1,2.1);const e=(c,i)=>new THREE.MeshStandardMaterial({color:'#000',emissive:c,emissiveIntensity:i});
  return {Skin:pbr('#4a3a40','plas',2.4,{ns:2.6,metalness:.05,normalMap:T(IM.asph.n,[1.6,1.6]),emissive:'#fff',emissiveMap:vein,emissiveIntensity:1.5}),Bone:pbr('#d9c49a','plas',5,{ns:.8}),Hair:pbr('#1b181a','fab',5),Eye:e('#ffb02e',6),Tongue:pbr('#b01525','plas',4,{roughness:.45}),Metal:pbr('#69737b','metal',2.5,{metalness:.75}),Vein:e('#ff6a1c',4),Rag:pbr('#5a231c','fab',4,{side:THREE.DoubleSide})};}
export const AT={swipe:{T:1.15,wind:.46,hit:[.46,.62]},leap:{T:1.45,wind:.5,air:[.5,.98],hit:[.72,1.02]},stagger:{T:.42},spawn:{T:.55},die:{T:2.6},howl:{T:1.2}};
export class Aswang{
  constructor(gltf,mats,{scale=1,alpha=false}={}){this.g=new THREE.Group();const s=clone(gltf.scene);this.g.add(s);this.g.scale.setScalar(scale);this.scale=scale;this.skin=mats.Skin.clone();if(alpha){this.skin.color.set('#7a3038');}this.glow=0;
    s.traverse(o=>{if(o.isMesh){const n=o.material.name;o.material=n==='Skin'?this.skin:mats[n];o.material.vertexColors=!!o.geometry.attributes.color;o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;}});
    this.rig=new Rig(s);const b=this.rig.b;this.h={};for(const sd of 'LR')this.h[sd]=bas(b['hand'+sd].p0.clone().sub(b['farm'+sd].p0),V(0,0,1)).invert();
    this.tongue=new Chains(this.rig,[{bones:['tg0','tg1','tg2','tg3'],stiff:5,drag:3,grav:5,windk:.5,maxk:1.1,ph:R()*6,tip:V(0,-.09,.01)}]);this.reset();}
  reset(){this.v=V();this.ph=R();this.t=R()*9;this.act=null;this.at=0;this.look=0;this.aim=0;this.side=1;this.gal=0;this.flash=0;this.arm={L:V(.34,.6,.34),R:V(-.34,.6,.34)};this.rig.b.hips.p.copy(this.rig.b.hips.p0);}
  play(n){this.act=n;this.at=0;if(n==='swipe')this.side=-this.side;}
  update(dt,{v=V(),mw}={}){const r=this.rig,b=r.b;this.t+=dt;const t=this.t,A=this.act,at=this.at+=dt;if(A&&A!=='die'&&at>=AT[A].T)this.act=null;
    this.v.lerp(v,1-exp(-9*dt));const sp=hypot(this.v.x,this.v.z),mv=smooth(sp/.9),gal=smooth((sp-3)/2.2);this.gal=damp(this.gal,gal,8,dt);const G=this.gal;this.flash=damp(this.flash,0,12,dt);
    const wind=A==='swipe'?smooth(at/.40)*(1-smooth((at-.44)/.10)):A==='leap'?smooth(at/.4)*(1-smooth((at-.48)/.1)):0,air=A==='leap'?smooth((at-.48)/.12)*(1-smooth((at-1.0)/.16)):A==='spawn'?1-smooth((at-.36)/.12):0,land=A==='leap'?smooth((at-.98)/.08)*(1-smooth((at-1.1)/.35)):A==='spawn'?smooth((at-.38)/.06)*(1-smooth((at-.44)/.12)):0,
      str=A==='swipe'?smooth((at-.44)/.12)*(1-smooth((at-.72)/.4)):0,stag=A==='stagger'?sin(PI*clamp(at/.42)):0,howl=A==='howl'?smooth(at*6)*(1-smooth((at-.95)*4)):0,die=A==='die'?smooth(at/.75):0;
    this.skin.emissiveIntensity=lerp(1.5,6,max(wind,howl*.6))*(1-die*.9)+this.flash*9+.35*sin(t*4);
    const stride=lerp(.75,1.7,G);this.ph=(this.ph+sp/(stride*2)*dt*(this.v.z<-.2?-1:1)+10)%1;const ph=this.ph*2*PI,dir=sp>.2&&this.v.z>-.2?clamp(atan2(this.v.x,this.v.z),-1.1,1.1):0;
    const crouch=.10+wind*.16+land*.22+G*.10+die*.62+.012*sin(t*2.1)-howl*.08+stag*.05,bob=mv*lerp(.02,.07,G)*sin(ph*2);
    b.hips.p.set(0,b.hips.p0.y-crouch+bob+air*.10,b.hips.p0.z+str*.12-wind*.10-stag*.14-die*.25);
    const lean=G*.55+wind*-.10+str*.42+air*.35+land*.35-howl*.45-stag*.5-die*1.2+.08*sin(t*1.3),tw=this.side*(wind*-.75+str*.85)*(A==='swipe'?1:0)+mv*(1-G)*.10*sin(ph);
    const hr=eul(lean*.55+G*.08*sin(ph*2+1),dir*.5+tw*.3,mv*.05*sin(ph));r.set('hips',hr);r.set('spine',eul(lean*.8,dir*.3+tw*.65,0));r.set('chest',eul(lean,tw+dir*.15,.04*sin(t*1.7)));
    const hp=-lean*.35+.10*sin(t*2.7)-howl*.5+die*-.5;r.set('neck',eul(lean*.35+hp*.4,tw*.4,0));r.set('head',eul(hp+.05,tw*.1+.16*sin(t*1.1)*(1-mv),.14*sin(t*1.9)*(1-mv)+stag*.4));r.follow('jaw',eul(.10+.10*sin(t*3.1)+wind*.42+air*.55+howl*.65+str*.3+stag*.3,0,0));
    const mid=b.chest.p;
    for(const sd of 'LR'){const s=sd==='L'?1:-1;r.follow('clav'+sd);
      const lp=(this.ph+(s>0?0:lerp(.5,.18,G)))%1,duty=lerp(.6,.4,G);let z,y,fp;if(lp<duty){const q=lp/duty;z=lerp(.5,-.5,q);y=0;fp=smooth((q-.5)*2)*.8;}else{const q=(lp-duty)/(1-duty);z=lerp(-.5,.5,smooth(q));y=sin(PI*q)*lerp(.14,.30,G);fp=lerp(.9,-.2,q);}
      const f=V(s*lerp(.19,.15,mv),y*mv,(1-mv)*(s*.13)+z*stride*duty*mv+.02);f.applyAxisAngle(V(0,1,0),dir*mv);if(A==='swipe'){f.z+=(s===this.side?-.18:.30)*max(wind*.6,str);}
      if(air)f.lerp(V(s*.20,.20+(s>0?.08:0),-.34),air);if(land||wind&&A==='leap')f.lerp(V(s*.24,0,.04),max(land,wind));if(die)f.lerp(V(s*.24,.05,.52+(s>0?.12:0)),die);
      const pf=fp*mv+air*1.0+die*-1.1,an=f.clone();an.y+=b['foot'+sd].p0.y+(pf>0?sin(min(pf,1.2))*.12:0);an.z+=pf>0?(1-cos(pf))*.10:0;const kp=V(s*.28,.2+die*2,1).applyAxisAngle(V(0,1,0),dir*mv);r.ik('thigh'+sd,'shin'+sd,'foot'+sd,an,kp,V(-1,0,0));r.set('foot'+sd,eul(pf,dir*mv+s*.18*(1-mv),0));r.follow('toe'+sd,pf>0?eul(-pf*.7,0,0):undefined);
      // hands
      const ap=(this.ph+(s>0?lerp(.5,.62,G):lerp(0,.80,G)))%1;let h=V(s*(.36+.03*sin(t*1.6+s)),.62+.05*sin(t*2+s*1.3),.36+.05*sin(t*1.4+s)),d=V(-s*.12,-.75,.65);
      const gz=ap<.4?lerp(.62,-.25,ap/.4):lerp(-.25,.62,smooth((ap-.4)/.6)),gy=ap<.4?.10:.10+sin(PI*(ap-.4)/.6)*.34;h.lerp(V(s*.27,gy,gz+.35),G).lerp(V(s*.36,.70,.30+.24*sin(ph+(s>0?PI:0))),mv*(1-G));d.lerp(V(0,-.5,.9),G);
      const main=A==='leap'||s===this.side;if(A==='swipe'||A==='leap'){const up=V(s*.52,1.72,-.18),dn=A==='leap'?V(s*.26,1.05,.88):V(-s*.34,.72,.80),rc=V(s*.20,.52,.52);if(main){h.lerp(up,wind);d.lerp(V(s*.25,.8,.3),wind);const st2=A==='leap'?air:str;const ar=dn.clone();if(A==='swipe'&&at<.52)ar.lerp(V(s*.30,1.35,.86),.5);h.lerp(ar,st2);d.lerp(A==='leap'?V(0,-.2,1):V(-s*.7,-.55,.5),st2);if(land)h.lerp(V(s*.32,.12,.55),land);}else h.lerp(V(s*.42,.75,.1),max(wind,str));}
      if(A==='spawn'){h.lerp(V(s*.55,1.35,.25),air);if(land)h.lerp(V(s*.34,.12,.42),land);}
      if(howl){h.lerp(V(s*.62,.95,.05),howl);d.lerp(V(s*.7,.1,.5),howl);}if(stag){h.lerp(V(s*.55,1.25,-.1),stag);d.lerp(V(s*.6,.6,.2),stag);}if(die){h.lerp(V(s*.6,.10,-.35),die);d.lerp(V(s*.8,-.1,-.3),die);}
      const fast=A==='swipe'||A==='leap'?30:16;this.arm[sd].lerp(h,1-exp(-fast*dt));const H=bas(d.normalize(),V(-s*.45,.25,.85)).multiply(this.h[sd]);r.ik('uarm'+sd,'farm'+sd,'hand'+sd,this.arm[sd],V(s*.75,-.35,-.9),V(.62*s,-.78,.1).cross(V(-.78*s,-.62,0)));r.set('hand'+sd,H);}
    this.g.updateMatrixWorld(true);this.tongue.step(dt,this.g.matrixWorld,[],V(),t);}
}
