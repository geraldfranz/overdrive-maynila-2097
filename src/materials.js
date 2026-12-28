import * as THREE from 'three';
export const CY='#38e8ff', AMB='#ffb52e', RED='#ff2a4a';
const load=(u,n=0)=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>n<2?setTimeout(()=>load(u,n+1).then(ok,no),700*(n+1)):no(new Error('missing '+u));i.src=u;});
const SETS={asph:'asphalt_02',conc:'concrete_floor_worn_001',plas:'painted_plaster_wall',shut:'worn_shutter',metal:'green_metal_rust',fab:'denmin_fabric_02'};
const GRAY={asph:'grayscale(1) brightness(1.5) contrast(1.35)',conc:'grayscale(1) brightness(2.3) contrast(1.7)',plas:'grayscale(1) brightness(1.2) contrast(1.9)',shut:'grayscale(1) brightness(3.2) contrast(1.25)',metal:'grayscale(1) brightness(2.9) contrast(1.5)',fab:'grayscale(1) brightness(1.9) contrast(1.35)'};
export const IM={}, gray={};
let seed=77;export const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
export async function loadTextures(tick=p=>p){
  await Promise.all(Object.entries(SETS).map(async([k,d])=>{const [c,n,a]=await Promise.all(['color','normal','arm'].map(n=>tick(load(`textures/${d}/${n}.webp`))));IM[k]={c,n,a};}));
  for(const k in IM){const q=document.createElement('canvas');q.width=q.height=1024;const g=q.getContext('2d');g.filter=GRAY[k];g.drawImage(IM[k].c,0,0,1024,1024);g.filter='none';
    if(k==='metal'){for(let i=0;i<420;i++){const x=R()*1024,y=R()*1024,a=R()*6.3,l=6+R()*R()*110;g.strokeStyle=R()>.35?`rgba(255,255,255,${.1+R()*.45})`:`rgba(0,0,0,${.2+R()*.5})`;g.lineWidth=.6+R()*1.5;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();}
      for(let i=0;i<90;i++){g.fillStyle=R()>.4?`rgba(255,250,240,${.25+R()*.5})`:`rgba(112,52,20,${.35+R()*.5})`;g.beginPath();const x=R()*1024,y=R()*1024,z=2+R()*R()*15;for(let j=0;j<7;j++)g.lineTo(x+Math.cos(j*.9)*z*(.4+R()*.8),y+Math.sin(j*.9)*z*(.4+R()*.8));g.fill();}}
    gray[k]=q;}
}
const base=new Map();
export function T(src,rep=[1,1],srgb=false){if(!base.has(src)){const b=new THREE.Texture(src);b.needsUpdate=true;base.set(src,b);}const t=base.get(src).clone();t.needsUpdate=true;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;t.repeat.set(...rep);if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t;}
export function canvasTex(w,h,draw,srgb=true){const q=document.createElement('canvas');q.width=w;q.height=h;draw(q.getContext('2d'),w,h);const t=new THREE.CanvasTexture(q);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t;}
export function pbr(color,k,rep,o={}){const {ns=1,...q}=o;return new THREE.MeshStandardMaterial({color,map:T(gray[k],[rep,rep],true),normalMap:T(IM[k].n,[rep,rep]),roughnessMap:T(IM[k].a,[rep,rep]),roughness:1,normalScale:new THREE.Vector2(ns,ns),...q});}
const glow=(c,i)=>new THREE.MeshStandardMaterial({color:'#000',emissive:c,emissiveIntensity:i});
// hand-woven inabel pattern on the coat hem and front edges
function coatDraw(em){return(g,w,h)=>{g.fillStyle=em?'#000':'#4c4752';g.fillRect(0,0,w,h);
  if(!em){g.globalCompositeOperation='multiply';for(let x=0;x<w;x+=256)for(let y=0;y<h;y+=256)g.drawImage(gray.fab,x,y,256,256);g.globalCompositeOperation='source-over';const q=g.createLinearGradient(0,h*.5,0,h);q.addColorStop(0,'rgba(70,56,44,0)');q.addColorStop(1,'rgba(70,56,44,.5)');g.fillStyle=q;g.fillRect(0,0,w,h);}
  const A=em?'#c86a18':'#ff9a3c',B=em?'#5a1420':'#b32436';const y0=h*.76,n=22,s=w/n;
  g.lineWidth=5;g.strokeStyle=A;for(const y of [y0-16,h-16]){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}
  g.strokeStyle=B;g.lineWidth=4;for(const y of [y0-30,y0-4,h-28]){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}
  for(let i=0;i<n;i++){const x=(i+.5)*s,y=(y0+h-22)/2;for(const [r,c,l] of [[.46,A,5],[.28,B,5],[.12,A,6]]){g.strokeStyle=c;g.lineWidth=l;g.beginPath();g.moveTo(x-r*s,y);g.lineTo(x,y-r*s*1.5);g.lineTo(x+r*s,y);g.lineTo(x,y+r*s*1.5);g.closePath();g.stroke();}
    g.fillStyle=A;for(const d of [-1,1]){g.beginPath();g.moveTo(x+s/2-9,y+d*48);g.lineTo(x+s/2,y+d*30);g.lineTo(x+s/2+9,y+d*48);g.fill();}}
  for(const x0 of [0,w-26]){g.fillStyle=B;g.fillRect(x0+(x0?0:20),0,5,h);g.strokeStyle=A;g.lineWidth=3;g.beginPath();for(let y=0;y<h;y+=22)g.lineTo(x0+13+((y/22)%2?7:-7),y);g.stroke();}};}
export function heroMaterials(){
  const weave=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#8d8a78';g.fillRect(0,0,w,h);for(let y=0;y<8;y++)for(let x=0;x<8;x++){const o=(x+y)%2,v=o?150+R()*50:80+R()*40;g.fillStyle=`rgb(${v},${v*.96},${v*.82})`;g.fillRect(x*16+1,y*16+1,14,14);g.fillStyle='rgba(0,0,0,.35)';for(let k=3;k<14;k+=4)o?g.fillRect(x*16+1,y*16+k,14,1):g.fillRect(x*16+k,y*16+1,1,14);}});weave.repeat.set(.5,.5);
  const wn=canvasTex(128,128,(g,w,h)=>{for(let y=0;y<8;y++)for(let x=0;x<8;x++){const o=(x+y)%2,q=o?g.createLinearGradient(x*16,0,x*16+16,0):g.createLinearGradient(0,y*16,0,y*16+16);q.addColorStop(0,'#111');q.addColorStop(.5,'#fff');q.addColorStop(1,'#111');g.fillStyle=q;g.fillRect(x*16,y*16,16,16);}},false);wn.repeat.set(.5,.5);
  const glyph=canvasTex(512,300,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.font='700 190px "Noto Sans Tagalog"';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.fillText('ᜀᜈᜒᜈᜓ',w/2,h/2,w*.9);});
  const D=THREE.DoubleSide,F=t=>{t.flipY=false;return t;};
  return {Suit:pbr('#343c45','fab',4.5,{ns:1.3}),Armor:pbr('#5a6b77','metal',2.2,{metalness:.6,roughness:.9,ns:1.2}),Dark:pbr('#2a323a','metal',2.6,{metalness:.45,ns:1.2}),Steel:pbr('#8f9aa2','metal',2,{metalness:.9,roughness:.7}),
    Red:pbr('#c42436','fab',4,{ns:1.5,side:D}),Belt:pbr('#6a4a34','fab',5,{ns:1.2}),Weave:new THREE.MeshStandardMaterial({color:'#7d8178',map:weave,bumpMap:wn,bumpScale:2.2,roughness:.62,metalness:.15}),
    Coat:new THREE.MeshStandardMaterial({map:F(canvasTex(2048,1024,coatDraw(false))),emissive:'#fff',emissiveMap:F(canvasTex(1024,512,(g,w,h)=>{g.scale(.5,.5);coatDraw(true)(g,w*2,h*2);})),emissiveIntensity:.55,roughness:.9,normalMap:T(IM.fab.n,[6,3]),normalScale:new THREE.Vector2(1.4,1.4),side:D}),
    Gold:new THREE.MeshStandardMaterial({color:'#c98a2c',metalness:.9,roughness:.35}),Wood:pbr('#b9793a','fab',3,{ns:.4}),Glow:glow(CY,2.4),Visor:glow('#8ff4ff',3.2),Amber:glow(AMB,2.6),Glyph:new THREE.MeshStandardMaterial({color:'#05090c',emissive:CY,emissiveMap:F(glyph),emissiveIntensity:3})};}
