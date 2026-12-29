import * as THREE from 'three'
// Original low-cost stone aggregate texture: angular gray, rust and ochre
// rocks with small shaded gaps rather than a perfectly flat brown ribbon.
export function makeBallastTexture({repeatX=1,repeatY=1}={}){
 if(typeof document==='undefined')return null
 const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');if(!ctx?.fillRect||!ctx.beginPath)return null
 let seed=49215;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 ctx.fillStyle='#777064';ctx.fillRect(0,0,256,256)
 const colors=['#a79c8b','#b5ada0','#8b847a','#93816c','#ba966c','#787f80','#c1bab1','#766b61','#928e87']
 for(let i=0;i<2800;i++){
  const x=rand()*256,y=rand()*256,r=1.2+rand()*3.6,n=5+Math.floor(rand()*3),rotation=rand()*6.283
  const points=Array.from({length:n},(_,k)=>{const a=k/n*6.283+rotation,q=r*(.64+rand()*.55);return [x+Math.cos(a)*q,y+Math.sin(a)*q]})
  ctx.beginPath();ctx.moveTo(points[0][0]+.45,points[0][1]+.65);for(const p of points.slice(1))ctx.lineTo(p[0]+.45,p[1]+.65);ctx.closePath();ctx.fillStyle='#655c50';ctx.fill()
  ctx.beginPath();ctx.moveTo(...points[0]);for(const p of points.slice(1))ctx.lineTo(...p);ctx.closePath();ctx.fillStyle=colors[Math.floor(rand()*colors.length)];ctx.fill()
 }
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repeatX,repeatY);t.anisotropy=4;return t
}
