// Procedural animation: every move is computed (IK legs, IK arms, spring cloth), so blends are smooth and hands stay on the weapon.
import * as THREE from 'three';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Qn=()=>new THREE.Quaternion(),{sin,cos,PI,abs,max,min,sqrt,exp}=Math;
export const clamp=(x,a=0,b=1)=>max(a,min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t);},damp=(a,b,k,dt)=>lerp(b,a,exp(-k*dt));
const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1),tq=Qn(),tq2=Qn(),tm=new THREE.Matrix4();
const basis=(d,h)=>{const z=d.clone().normalize(),x=h.clone().addScaledVector(z,-h.dot(z)).normalize(),y=z.clone().cross(x);return Qn().setFromRotationMatrix(tm.makeBasis(x,y,z));};
export const eul=(x,y,z,o='YXZ')=>Qn().setFromEuler(new THREE.Euler(x,y,z,o));
export class Rig{
  constructor(root){this.b={};this.root=root;root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert();
    root.traverse(o=>{if(o.isBone){const m=inv.clone().multiply(o.matrixWorld),p=V(),q=Qn();m.decompose(p,q,V());this.b[o.name]={bone:o,p0:p,q0:q,R:Qn(),p:p.clone(),lp:o.position.clone(),lq:o.quaternion.clone()};}});
    for(const k in this.b){const e=this.b[k],par=e.bone.parent;e.parent=par.isBone?this.b[par.name]:null;if(!e.parent){const q=Qn();par.updateMatrixWorld(true);inv.clone().multiply(par.matrixWorld).decompose(V(),q,V());e.pq=q;e.pm=inv.clone().multiply(par.matrixWorld).invert();}e.off=e.parent?e.p0.clone().sub(e.parent.p0):null;}
    this.len=(a,b)=>this.b[a].p0.distanceTo(this.b[b].p0);this.rest={};}
  // set a bone's rotation relative to rest, in model space; the position follows the parent
  set(n,R){const e=this.b[n];e.R.copy(R);if(e.parent){e.p.copy(e.off).applyQuaternion(e.parent.R).add(e.parent.p);tq.copy(e.parent.R).multiply(e.parent.q0).invert();}else tq.copy(e.pq).invert();e.bone.quaternion.copy(tq.multiply(tq2.copy(R).multiply(e.q0)));if(!e.parent)e.bone.position.copy(e.p).applyMatrix4(e.pm);}
  follow(n,add){const e=this.b[n];this.set(n,add?e.parent.R.clone().multiply(add):e.parent.R);}
  aimRest(n,child,h){const k=n;return this.rest[k]||(this.rest[k]=basis(this.b[child].p0.clone().sub(this.b[n].p0),h).invert());}
  // two-bone IK. hinge0: rest hinge axis; pole: direction the joint should bend towards
  ik(a,b,c,target,pole,hinge0){const A=this.b[a],L1=this.len(a,b),L2=this.len(b,c);A.p.copy(A.off).applyQuaternion(A.parent.R).add(A.parent.p);const d=target.clone().sub(A.p);let L=d.length();const m=(L1+L2)*.998;if(L>m){d.multiplyScalar(m/L);L=m;}if(L<abs(L1-L2)+.02)L=abs(L1-L2)+.02;d.normalize();
    const pl=pole.clone().addScaledVector(d,-pole.dot(d)).normalize(),ca=clamp((L1*L1+L*L-L2*L2)/(2*L1*L),-1,1),sa=sqrt(1-ca*ca),u=d.clone().multiplyScalar(ca).addScaledVector(pl,sa),el=A.p.clone().addScaledVector(u,L1),lo=A.p.clone().addScaledVector(d,L).sub(el).normalize(),h=d.clone().cross(pl).normalize();
    this.set(a,basis(u,h).multiply(this.aimRest(a,b,hinge0)));this.set(b,basis(lo,h).multiply(this.aimRest(b,c,hinge0)));}
}
// springy chains for the coat and scarf
export class Chains{
  constructor(rig,groups){this.rig=rig;this.c=groups.map(g=>{const ns=g.bones,e=ns.map(n=>rig.b[n]),tip=V(0,-1,0);const pts=e.map(x=>x.p0.clone());const last=pts.at(-1).clone().add(g.tip||pts.at(-1).clone().sub(pts.at(-2)));pts.push(last);return{...g,ns,rest:pts,len:pts.slice(1).map((p,i)=>p.distanceTo(pts[i])),w:null,prev:null};});this.inv=new THREE.Matrix4();}
  // colliders: [{a,b,r}] capsules in model space
  step(dt,mw,colliders,wind,t){dt=min(dt,1/30);const sc=mw.getMaxScaleOnAxis();this.inv.copy(mw).invert();const rq=Qn();mw.decompose(V(),rq,V());const rqi=rq.clone().invert();
    for(const c of this.c){const root=this.rig.b[c.ns[0]],P=root.parent,wr=c.rest.map(p=>p.clone().sub(P.p0).applyQuaternion(P.R).add(P.p));const wa=wr.map(p=>p.clone().applyMatrix4(mw));
      if(!c.w||c.w[1].distanceTo(wa[1])>2.5){c.w=wa.map(p=>p.clone());c.prev=wa.map(p=>p.clone());}
      c.w[0].copy(wa[0]);const k=1-exp(-c.stiff*dt);
      for(let i=1;i<c.w.length;i++){const p=c.w[i],v=p.clone().sub(c.prev[i]).multiplyScalar(exp(-c.drag*dt));c.prev[i].copy(p);p.add(v);p.y-=c.grav*dt*dt;p.x+=(wind.x+sin(t*2.3+i+c.ph)*.9)*dt*dt*c.windk;p.z+=(wind.z+cos(t*1.9+i*1.3+c.ph)*.9)*dt*dt*c.windk;p.lerp(wa[i],k/(1+i*.35));
        const lim=c.len.slice(0,i).reduce((a,b)=>a+b,0)*c.maxk*sc,dv=p.clone().sub(wa[i]);if(dv.length()>lim)p.copy(wa[i]).add(dv.setLength(lim));}
      for(let it=0;it<2;it++)for(let i=1;i<c.w.length;i++){const p=c.w[i].clone().applyMatrix4(this.inv);for(const q of colliders){const ab=q.b.clone().sub(q.a),s=clamp(p.clone().sub(q.a).dot(ab)/ab.lengthSq()),n=p.clone().sub(q.a).addScaledVector(ab,-s),l=n.length();if(l<q.r&&l>1e-4){p.addScaledVector(n,(q.r-l)/l);}}if(p.y<.05)p.y=.05;c.w[i].copy(p.applyMatrix4(mw));const d=c.w[i].clone().sub(c.w[i-1]);c.w[i].copy(c.w[i-1]).add(d.setLength(c.len[i-1]*sc));}
      const m=c.w.map(p=>p.clone().applyMatrix4(this.inv));let base=P.R.clone();
      for(let i=0;i<c.ns.length;i++){const r0=c.rest[i+1].clone().sub(c.rest[i]).normalize().applyQuaternion(base),d=m[i+1].clone().sub(m[i]).normalize();const R=Qn().setFromUnitVectors(r0,d).multiply(base);this.rig.set(c.ns[i],R);base=R;}
    }}
}
