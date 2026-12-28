import * as THREE from 'three';
import {Rig,Chains,clamp,lerp,smooth,damp,eul} from './rig.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),{sin,cos,PI,abs,max,min,exp,atan2,hypot}=Math,Q=()=>new THREE.Quaternion();
const bas=(x,y)=>{const z=x.clone().cross(y).normalize();return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x.clone().normalize(),z.clone().cross(x).normalize(),z));};
// stick swings: keys of [time, R grip pos, R stick dir, L grip pos, L stick dir, torso twist, hip lean]
const K=(t,rp,rd,lp,ld,tw,ln=0,st=0)=>({t,rp:V(...rp),rd:V(...rd).normalize(),lp:V(...lp),ld:V(...ld).normalize(),tw,ln,st});
const GUARD=K(0,[-.26,1.22,.34],[.25,.95,.35],[.24,1.12,.42],[-.35,.85,.45],-.15);
export const MOVES={
  arnis1:{T:.44,hit:[.12,.24],keys:[{...GUARD,t:0},K(.10,[-.40,1.58,.02],[-.45,.7,-.6],[.24,1.10,.36],[-.4,.8,.4],-.75,-.05,0),K(.20,[.10,1.18,.60],[.75,-.05,.65],[.26,1.12,.20],[-.2,.9,.2],.65,.18,.32),K(.29,[.34,.98,.30],[.85,-.45,-.1],[.28,1.14,.14],[-.1,.9,.1],.95,.16,.34),{...GUARD,t:.44}]},
  arnis2:{T:.44,hit:[.10,.24],keys:[K(0,[.22,1.02,.34],[.8,-.2,.3],[.28,1.14,.14],[-.1,.9,.1],.7,.1,.2),K(.09,[.10,1.10,.34],[.4,.7,.3],[.44,1.46,-.04],[.5,.65,-.6],.85,0,.1),K(.20,[-.24,1.16,.16],[.2,.9,.2],[-.08,1.22,.62],[-.75,.0,.65],-.6,.16,-.32),K(.29,[-.28,1.14,.12],[.1,.95,.1],[-.34,1.04,.32],[-.85,-.35,-.1],-.9,.14,-.34),{...GUARD,t:.44}]},
  arnis3:{T:.66,hit:[.22,.40],keys:[{...GUARD,t:0},K(.18,[-.24,1.76,-.02],[-.1,.45,-.9],[.24,1.76,-.02],[.1,.45,-.9],0,-.20,0),K(.31,[-.16,1.04,.60],[.12,-.15,1],[.16,1.04,.60],[-.12,-.15,1],0,.42,.4),K(.44,[-.18,.84,.46],[.1,-.65,.75],[.18,.84,.46],[-.1,-.65,.75],0,.5,.42),{...GUARD,t:.66}]},
  throw:{T:.55,hit:[.24,.27]},dash:{T:.42},hit:{T:.32},reload:{T:.8},die:{T:1.4}};
export class Anino{
  constructor(gltf,mats){const s=gltf.scene;this.g=new THREE.Group();this.g.add(s);this.mats=mats;const D={};s.traverse(o=>{if(o.isMesh){const m=mats[o.material.name];o.material=m;m.vertexColors=!!o.geometry.attributes.color;o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;}if(o.name==='Rifle'||o.name==='Stick')D[o.name]=o;});
    this.rig=new Rig(s);const r=this.rig,b=r.b;
    this.rifle=D.Rifle;this.stickR=D.Stick;this.stickL=D.Stick.clone();this.g.add(this.rifle,this.stickR,this.stickL);
    this.hotM=new THREE.MeshStandardMaterial({color:'#000',emissive:'#ffb52e',emissiveIntensity:3.4});this.stickMeshes=[];for(const st of [this.stickR,this.stickL])st.traverse(o=>{if(o.isMesh&&o.material.name!==undefined&&(o.material===mats.Wood||o.material===mats.Dark))this.stickMeshes.push([o,o.material]);});
    this.hand={};for(const sd of 'LR'){const h=b['hand'+sd],g=b['grip'+sd].p0,d=h.p0.clone().sub(b['farm'+sd].p0).normalize();this.hand[sd]={off:g.clone().sub(h.p0),inv:bas(d,V(0,0,1)).invert()};}
    const cf=[-142,-95,-48,0,48,95,142];this.cloth=new Chains(r,[...cf.map((a,i)=>({bones:[0,1,2].map(j=>`c${i}_${j}`),stiff:7,drag:3.2,grav:7,windk:1,maxk:.75,ph:i*.9,tip:V(0,-.21,0)})),...[0,1].map(i=>({bones:[0,1,2,3].map(j=>`s${i}_${j}`),stiff:2.2,drag:2.2,grav:4.5,windk:2.2,maxk:1.3,ph:i*2+.5,tip:V(0,-.13,0)}))]);
    this.muzzle=V(0,.048,.63);this.t=0;this.ph=0;this.v=V();this.mode='rifle';this.w=1;this.act=null;this.at=0;this.rec=0;this.lean=V();this.yaw=0;this.pitch=0;this.hipY=.97;this.air=0;this.legYaw=0;this.breath=0;this.hot=0;this.trailR=[];this.trailL=[];}
  play(n){this.act=n;this.at=0;if(n==='dash'){const l=hypot(this.v.x,this.v.z);this.dd=l>.5?V(this.v.x/l,0,this.v.z/l):V(0,0,1);}if(n.startsWith('arnis')){this.mode='sticks';this.hold=1.1;}}
  shoot(){this.rec=1;}
  setHot(on){for(const [o,m] of this.stickMeshes)o.material=on?this.hotM:m;}
  hits(){const m=MOVES[this.act];return !!(m&&m.hit&&this.at>=m.hit[0]&&this.at<=m.hit[1]);}
  // wrist position that puts the grip at p with hand axes (knuckle dir d, thumb dir u)
  wrist(sd,p,d,u){const H=this.hand[sd],R=bas(d,u).multiply(H.inv);return{R,w:p.clone().sub(H.off.clone().applyQuaternion(R))};}
  arm(sd,p,d,u,pole){const s=sd==='L'?1:-1,r=this.rig,{R,w}=this.wrist(sd,p,d,u);r.ik('uarm'+sd,'farm'+sd,'hand'+sd,w,pole,V(-.766*s,-.643,0).cross(V(.643*s,-.766,0)).multiplyScalar(-s*s));r.set('hand'+sd,R);r.follow('grip'+sd);}
  // v: velocity in the character's own space (x left, z forward); pitch: aim up/down
  update(dt,{v=V(),pitch=0,grounded=true,wind=V(),dt2}={}){const r=this.rig,b=r.b;this.t+=dt;const t=this.t;const k=1-exp(-11*dt);this.v.lerp(v,k);this.pitch=damp(this.pitch,pitch,16,dt);const sp=hypot(this.v.x,this.v.z),run=clamp(sp/5.2,0,1.25),mv=smooth(sp/1.2);
    if(this.act){this.at+=dt;if(this.at>=MOVES[this.act].T&&this.act!=='die'){this.act=null;}}
    if(this.mode==='sticks'){if(!this.act?.startsWith('arnis'))this.hold-=dt;if(this.hold<0&&!this.keep)this.mode='rifle';}
    this.w=damp(this.w,this.mode==='rifle'?1:0,18,dt);this.rec=damp(this.rec,0,15,dt);const A=this.act,at=this.at,dash=A==='dash'?sin(PI*clamp(at/.42)):0,die=A==='die'?smooth(at/.9):0,hurt=A==='hit'?sin(PI*clamp(at/.32)):0;
    // sticks pose
    let S={...GUARD};if(A?.startsWith('arnis')){const ks=MOVES[A].keys;let i=0;while(i<ks.length-2&&at>ks[i+1].t)i++;const a=ks[i],c=ks[i+1],f=clamp((at-a.t)/(c.t-a.t)),e=i===1?f*f*(3-2*f):smooth(f);S={rp:a.rp.clone().lerp(c.rp,e),rd:a.rd.clone().lerp(c.rd,e).normalize(),lp:a.lp.clone().lerp(c.lp,e),ld:a.ld.clone().lerp(c.ld,e).normalize(),tw:lerp(a.tw,c.tw,e),ln:lerp(a.ln,c.ln,e),st:lerp(a.st,c.st,e)};}
    if(!this.Sp)this.Sp={...S,rp:S.rp.clone(),rd:S.rd.clone(),lp:S.lp.clone(),ld:S.ld.clone()};{const q=1-exp(-42*dt),o=this.Sp;for(const n of ['rp','rd','lp','ld'])o[n].lerp(S[n],q);for(const n of ['tw','ln','st'])o[n]=lerp(o[n],S[n],q);S={...o,rp:o.rp.clone(),rd:o.rd.clone().normalize(),lp:o.lp.clone(),ld:o.ld.clone().normalize()};}
    const w=this.w,thr=A==='throw'?at/.55:-1;
    // hips and legs
    const back=this.v.z<-.3,dir=sp>.15?atan2(this.v.x,this.v.z)+(back?PI:0):0;let ly=((dir+PI)%(2*PI)+2*PI)%(2*PI)-PI;ly=clamp(ly,-1.15,1.15)*mv;this.legYaw=damp(this.legYaw,ly,10,dt);
    const stride=lerp(.55,1.18,clamp(run)),cyc=sp/(stride*2);this.ph=(this.ph+cyc*dt*(back?-1:1)+10)%1;const ph=this.ph*2*PI;
    const bob=mv*lerp(.012,.035,run)*cos(ph*2+.6),crouch=lerp(.035,.075,run*mv)+S.ln*.10*(1-w)+dash*.20+hurt*.05+(1-mv)*.012*sin(t*1.7)*.4;
    const hp=V(.0,b.hips.p0.y-crouch-bob-die*.80,-.01+(S.ln*.10+abs(S.st)*.12)*(1-w)-hurt*.06-die*.35);b.hips.p.copy(hp);
    const lean=clamp(this.v.z/5.2,-1,1)*.16*mv,side=clamp(this.v.x/5.2,-1,1)*-.10*mv,dl=this.dd||V();
    const hipR=eul(lean*.6+dash*.42*(dl.z)+die*-1.35,this.legYaw*.55+(1-w)*S.tw*.30+w*-.34*(1-mv*.5),side+dash*-.35*dl.x+mv*.05*sin(ph));r.set('hips',hipR);
    const tw=w*-.42+(1-w)*S.tw,pt=-this.pitch;const up=(f)=>eul((lean*.5+.05+pt*.55*f+S.ln*(1-w)*.9*f-hurt*.35*f+dash*.25*f+sin(t*1.7)*.012*f-this.rec*.035*f)+die*-1.45,(tw*f+(thr>=0?lerp(-.5,.55,smooth((thr-.2)*3))*f:0)-mv*.10*sin(ph)*f),side*.4*f+dash*-.2*dl.x);
    r.set('spine',hipR.clone().slerp(up(.55),.6));r.set('chest',up(1));const ch=b.chest;
    r.set('neck',eul(lean*.3+pt*.5+die*-1.3,tw*.35,0));r.set('head',eul(pt*.75-lean*.0+(w>.5?.05:0)+hurt*-.3+die*-1.25,(1-w)*S.tw*.12+w*-.04,w*-.07*(1-mv*.4)));
    for(const sd of 'LR'){const s=sd==='L'?1:-1;r.follow('clav'+sd);
      const p=(this.ph+(s>0?0:.5))%1,duty=lerp(.62,.42,clamp(run)),fw=V(sin(this.legYaw),0,cos(this.legYaw)),sd2=V(cos(this.legYaw),0,-sin(this.legYaw));let z,y,fp;
      if(p<duty){const q=p/duty;z=lerp(.5,-.5,q);y=0;fp=lerp(-.22,.55,smooth((q-.45)/.55))*(q<.12?1:1);if(q<.15)fp=lerp(-.28,0,q/.15);else if(q<.5)fp=0;else fp=smooth((q-.5)*2)*.75;}
      else{const q=(p-duty)/(1-duty);z=lerp(-.5,.5,smooth(q));y=sin(PI*Math.pow(q,.8))*lerp(.10,.34,clamp(run));fp=lerp(.95,-.28,smooth(q*1.1));}
      const amp=stride*duty*mv,stx=.105+(1-mv)*(.055+(1-w)*.05)+dash*.03;let f=V(s*stx*1,0,(1-mv)*(s>0?.17:-.15)*lerp(1,1.15,1-w));f.applyAxisAngle(V(0,1,0),this.legYaw*mv);f.addScaledVector(fw,z*amp);f.y=y*mv;let pitchF=fp*mv*clamp(run+.3);
      if(A?.startsWith('arnis')){const lead=S.st*s<0?1:-1;f.z+=(lead>0?.34:-.26)*abs(S.st)/.36*.8*(1-mv*.6);if(lead<0)pitchF+=.45*abs(S.st);}
      if(dash){f.lerp(V(s*.13,.10+(s>0?.10:0),s>0?.30:-.42).applyAxisAngle(V(0,1,0),atan2(dl.x,dl.z)*.7),dash);pitchF+=dash*(s>0?-.2:.8);}
      if(!grounded){f.y+=.22+(s>0?.1:0);pitchF+=.5;}
      if(die)f.lerp(V(s*.2,.06,.42+(s>0?.12:0)),die);
      const toeOut=s*(1-mv)*.32+(s<0?-.25*(1-mv):0);const FR=eul(pitchF+die*-.9,this.legYaw*mv+toeOut,0);const ank=b['foot'+sd].p0,toe=b['toe'+sd].p0;let a=f.clone().add(V(0,ank.y,0));if(pitchF>0){a.y+=sin(min(pitchF,1.2))*.13;a.addScaledVector(fw,(1-cos(pitchF))*.12);}else a.y+=-pitchF*.04;
      const kp=fw.clone().multiplyScalar(1).addScaledVector(sd2,s*lerp(.34,.10,mv));kp.y=.25+die*2;r.ik('thigh'+sd,'shin'+sd,'foot'+sd,a,kp,V(-1,0,0));r.set('foot'+sd,FR);r.follow('toe'+sd,pitchF>0?eul(-pitchF*.75,0,0):undefined);}
    // --- weapon and arms
    const aim=eul(pt+die*-1.2,0,0),chp=b.uarmR.p.clone();const sw=mv*.012*sin(ph*2);
    let gp=V(-.135,1.375,.300).sub(V(-.185,1.435,0)).applyQuaternion(aim).add(V(-.185,1.435,0));gp.y+=hp.y-b.hips.p0.y+.05+sw;gp.x+=mv*.010*sin(ph);gp.z+=hp.z+lean*.45-this.rec*.045;let gR=aim.clone().multiply(eul(-this.rec*.05,.02+sin(t*1.3)*.006,0));
    const rl=A==='reload'?at/.8:-1;if(rl>=0){const q=smooth(min(rl*5,(1-rl)*5));gR.multiply(eul(-.35*q,.35*q,-.45*q));gp.y-=.05*q;}
    if(dash||thr>=0){const q=max(dash,thr>=0?smooth(min(thr*6,(1-thr)*5)):0);gR.multiply(eul(.55*q,.55*q,0));gp.y-=.14*q;gp.z-=.06*q;}
    const fwd=V(0,0,1).applyQuaternion(gR),upv=V(0,1,0).applyQuaternion(gR),lft=V(1,0,0).applyQuaternion(gR);
    const by=hp.y-b.hips.p0.y+.05,bz=hp.z+.01;
    const mix=(sd,rp,rk,ru,sp2,sdr)=>{const s=sd==='L'?1:-1,p2=sp2.clone().add(V(0,by,bz)),kn=sdr.clone().cross(V(s,0,0)).add(V(0,0,.0));let k2=p2.clone().sub(b['uarm'+sd].p).normalize();k2.addScaledVector(sdr,-k2.dot(sdr)).normalize();const p=p2.lerp(rp,w),d=k2.lerp(rk,w).normalize(),u=sdr.clone().lerp(ru,w).normalize();this.arm(sd,p,d,u,V(s*lerp(.75,sd==='R'?.8:.5,w),-1,lerp(-.35,sd==='R'?-.45:.0,w)));};
    const rg=gp.clone().addScaledVector(upv,-.03).addScaledVector(fwd,.0);mix('R',rg,fwd.clone().addScaledVector(upv,-.22),upv.clone().addScaledVector(fwd,.15),S.rp,S.rd);
    let lp=gp.clone().addScaledVector(fwd,.30).addScaledVector(upv,.006).addScaledVector(lft,.012),lk=lft.clone().multiplyScalar(-.75).addScaledVector(upv,.55).addScaledVector(fwd,.25),lu=fwd.clone().addScaledVector(lft,.25);
    if(rl>=0){const q=smooth(clamp(rl*5))*smooth(clamp((1-rl)*5)),mz=gp.clone().addScaledVector(fwd,.125).addScaledVector(upv,-.10),bl=V(.20,1.0+by,.08),z=rl<.25?mz:rl<.5?mz.clone().lerp(bl,smooth((rl-.25)*6)):bl.clone().lerp(mz,smooth((rl-.52)*5));lp.lerp(z,q);lk.lerp(lft.clone().multiplyScalar(-.6).addScaledVector(fwd,.7),q);lu.lerp(upv,q);}
    if(thr>=0){const f=thr,wd=V(.36,1.52,-.24),re=V(.10,1.62,.52),en=V(-.02,1.12,.46),q=smooth(clamp(f*6))*smooth(clamp((1-f)*4)),z=f<.38?wd:f<.56?wd.clone().lerp(re,smooth((f-.38)/.12)):re.clone().lerp(en,smooth((f-.56)/.3));z.y+=by;z.z+=bz;lp.lerp(z,q);const kk=f<.45?V(.1,.8,-.5):V(0,.3,.95);lk.lerp(kk,q);lu.lerp(V(-.6,.3,.5),q);}
    mix('L',lp,lk.normalize(),lu.normalize(),S.lp,S.ld);
    // attach weapons
    const inHand=w>.45;this.rifle.visible=true;if(inHand){this.rifle.position.copy(gp);this.rifle.quaternion.copy(gR);}else{const c=ch.R;this.rifle.position.copy(V(.16,1.12,-.265).sub(ch.p0).applyQuaternion(c).add(ch.p));this.rifle.quaternion.copy(c).multiply(eul(-1.05,PI/2,0,'YXZ')).multiply(eul(0,0,PI/2));}
    const pl=(st,sd,on,i)=>{const H=this.hand[sd],h=b['hand'+sd];if(!on){st.position.copy(H.off).applyQuaternion(h.R).add(h.p);const u=V(0,0,1).applyQuaternion(h.R);st.quaternion.setFromUnitVectors(V(0,1,0),u);}else{const c=ch.R,s=sd==='L'?1:-1;st.position.copy(V(s*.22,1.00,-.235).sub(ch.p0).applyQuaternion(c).add(ch.p));st.quaternion.copy(c).multiply(eul(0,0,s*.62));}};
    pl(this.stickR,'R',inHand);pl(this.stickL,'L',inHand);
    // cloth
    this.g.updateMatrixWorld(true);const col=[];for(const sd of 'LR')col.push({a:b['thigh'+sd].p.clone(),b:b['shin'+sd].p.clone(),r:.135},{a:b['shin'+sd].p.clone(),b:b['foot'+sd].p.clone(),r:.095});col.push({a:b.hips.p.clone().add(V(0,.02,.02)),b:b.chest.p.clone(),r:.135});
    this.cloth.step(dt2??dt,this.g.matrixWorld,col,wind,t);}
  tip(sd,o=.62){const st=sd==='L'?this.stickL:this.stickR;return st.localToWorld(V(0,o,0));}
  muzzleWorld(){return this.rifle.localToWorld(this.muzzle.clone());}
}
