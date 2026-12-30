import * as THREE from 'three'
import {jetAltitude} from './jetFlight.js'
import {AIRPORT_HOME,RUNWAY} from './airportLayout.js'
const rad=Math.PI/180,clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
// This is telemetry of the game simulator, not a certified aircraft avionics
// simulation. The heading references game-map north (-Z), altitude is AGL.
export function jetInstrumentValues(h){return {speed:Math.max(0,Math.round(h.speed*3.6)),altitude:Math.round(jetAltitude(h)),heading:((Math.round(180-h.heading/rad)%360)+360)%360,pitch:-h.pitch/rad,bank:h.bank/rad,vertical:h.verticalSpeed,throttle:clamp(h.throttle,0,1),gear:h.gear,landed:h.landed,parking:h.parking,distance:Math.hypot(h.x-AIRPORT_HOME.x,h.z-AIRPORT_HOME.z),x:h.x,z:h.z}}
const ink='#09131c',white='#eaf3ef',cyan='#67dbe9',green='#9beb9f',dim='#8095a0',amber='#edb66c'
export function drawJetInstrumentAtlas(ctx,h){
 const v=jetInstrumentValues(h),w=256,H=224
 const text=(s,x,y,size=12,color=white,align='left',weight='600')=>{ctx.fillStyle=color;ctx.font=`${weight} ${size}px monospace`;ctx.textAlign=align;ctx.fillText(String(s),x,y)}
 const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 const line=(a,b,color=white,width=1)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke()}
 const frame=(x,title)=>{ctx.save();ctx.translate(x,0);rect(0,0,w,H,ink);rect(0,0,w,19,'#142631');text(title,9,14,11,cyan);text(v.landed?'GND':'FLT',248,14,11,green,'right');ctx.strokeStyle='#445b65';ctx.strokeRect(2,2,w-4,H-4)}
 function pfd(x,title){
  frame(x,title);const lx=49,rx=207,top=27,bt=158,cx=128,cy=91
  ctx.save();ctx.beginPath();ctx.rect(lx,top,rx-lx,bt-top);ctx.clip();ctx.translate(cx,cy);ctx.rotate(-v.bank*rad);const py=clamp(v.pitch*3.5,-70,70)
  rect(-240,-240,480,240+py,'#3279ac');rect(-240,py,480,240,'#8c6848');line([-180,py],[180,py],white,2)
  for(let deg=-30;deg<=30;deg+=5){if(!deg)continue;const y=py-deg*3.5,l=deg%10===0?26:12;line([-l,y],[l,y],white,1.3);if(deg%10===0){text(Math.abs(deg),-l-4,y+4,10,white,'right');text(Math.abs(deg),l+4,y+4,10)}}ctx.restore()
  ctx.strokeStyle=white;ctx.lineWidth=1;ctx.strokeRect(lx,top,rx-lx,bt-top)
  // Fixed aircraft symbol and bank index; attitude field rotates underneath.
  line([95,94],[116,94],'#f6d164',3);line([140,94],[161,94],'#f6d164',3);line([116,94],[122,101],'#f6d164',2);line([140,94],[134,101],'#f6d164',2);rect(126,94,4,4,'#f6d164')
  for(const x of [58,198])line([x,35],[x,44],white)
  function tape(side,value,label,unit,step){const x=side===0?6:211;rect(x,28,39,131,'#182832');text(label,x+19,39,9,cyan,'center');for(let d=-2;d<=2;d++){const n=Math.round(value/step)*step+d*step,y=90+(value-n)/step*23;line([x+3,y],[x+10,y],dim);if(n>=0)text(n,x+34,y+4,10,white,'right','400')}rect(x-2,77,43,25,'#071018');ctx.strokeStyle=white;ctx.strokeRect(x-2,77,43,25);text(value,x+19,95,17,white,'center');text(unit,x+19,155,9,dim,'center')}
  tape(0,v.speed,'SPD','KM/H',20);tape(1,v.altitude,'ALT','M AGL',25)
  rect(54,166,148,44,'#142631');text('HDG',59,177,10,dim);text(String(v.heading).padStart(3,'0')+'°',128,185,20,green,'center');for(let d=-30;d<=30;d+=10){const x=128+d*1.75;line([x,191],[x,197],white);text(((v.heading+d+360)%360).toString().padStart(3,'0'),x,208,9,dim,'center','400')}
  text('V/S',6,179,10,dim);text((v.vertical>=0?'+':'')+v.vertical.toFixed(1),6,197,13,white);text('M/S',7,209,9,dim)
  text(v.gear>.9?'DOWN':v.gear<.1?'UP':'TRANS',250,195,11,v.gear>.9?green:amber,'right');text('GEAR',250,207,9,dim,'right');ctx.restore()
 }
 pfd(0,'PRIMARY FLIGHT')
 frame(256,'LOCAL NAVIGATION')
 const left=10,top=25,rx=246,bt=194,cx=128,cy=105,scale=clamp(145/Math.max(250,v.distance),.037,.58),map=(x,z)=>[cx+(x-v.x)*scale,cy+(z-v.z)*scale]
 ctx.save();ctx.beginPath();ctx.rect(left,top,rx-left,bt-top);ctx.clip();rect(left,top,rx-left,bt-top,'#132b32')
 for(let i=-4;i<=4;i++){line([cx+i*34,top],[cx+i*34,bt],'#28444e');line([left,cy+i*34],[rx,cy+i*34],'#28444e')}
 const [r0x,r0y]=map(RUNWAY.x,RUNWAY.minZ),[r1x,r1y]=map(RUNWAY.x,RUNWAY.maxZ);line([r0x,r0y],[r1x,r1y],'#88969a',Math.max(3,RUNWAY.width*scale));line([r0x,r0y],[r1x,r1y],white,1)
 const [ax,ay]=map(AIRPORT_HOME.x,AIRPORT_HOME.z);line([cx,cy],[ax,ay],'#7bcb99',1.5);ctx.strokeStyle=cyan;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(ax,ay,5,0,Math.PI*2);ctx.stroke();text('PURI',ax+8,ay-8,10,cyan)
 ctx.translate(cx,cy);ctx.rotate(v.heading*rad);ctx.fillStyle=green;ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(7,8);ctx.lineTo(0,4);ctx.lineTo(-7,8);ctx.closePath();ctx.fill();ctx.restore()
 text('N',14,39,12,white);text((v.distance/1000).toFixed(2)+' KM',247,215,13,green,'right');text('AIRPORT',10,214,11,dim);ctx.restore()
 frame(512,'SIM SYSTEMS')
 function gauge(cx,label,value){const cy=79,r=43;ctx.strokeStyle='#40545f';ctx.lineWidth=5;ctx.beginPath();ctx.arc(cx,cy,r,Math.PI*.78,Math.PI*2.22);ctx.stroke();ctx.strokeStyle=green;ctx.beginPath();ctx.arc(cx,cy,r,Math.PI*.78,Math.PI*(.78+1.44*value));ctx.stroke();text(Math.round(value*100)+'%',cx,cy+4,21,white,'center');text(label,cx,cy+23,10,dim,'center')}
 gauge(68,'L POWER',v.throttle);gauge(188,'R POWER',v.throttle)
 rect(10,132,236,27,'#172b35');text('GEAR',17,150,12,dim);text(v.gear>.9?'DOWN':v.gear<.1?'UP':'TRANSIT',238,150,14,v.gear>.9?green:amber,'right')
 rect(10,166,236,24,'#172b35');text('MODE',17,183,11,dim);text(v.parking?'RETURN':v.landed?'GROUND':'FLIGHT',238,183,13,green,'right')
 text('GAME TELEMETRY',128,211,11,dim,'center');ctx.restore()
 pfd(768,'PRIMARY FLIGHT')
 return v
}
export function makeJetInstrumentAtlas(h){
 if(typeof document==='undefined')return {material:new THREE.MeshBasicMaterial({color:0x142b36}),update:()=>jetInstrumentValues(h)}
 const c=document.createElement('canvas');c.width=1024;c.height=224;const ctx=c.getContext('2d');if(!ctx)return {material:new THREE.MeshBasicMaterial({color:0x142b36}),update:()=>jetInstrumentValues(h)}
 const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.minFilter=THREE.LinearFilter;map.magFilter=THREE.LinearFilter;map.generateMipmaps=false
 const material=new THREE.MeshBasicMaterial({map,toneMapped:false});let last=-Infinity,lastKey='',latest
 const update=(now=performance.now(),force=false)=>{const v=jetInstrumentValues(h),key=[v.speed,v.altitude,v.heading,Math.round(v.pitch*10),Math.round(v.bank*10),Math.round(v.vertical*10),Math.round(v.throttle*100),Math.round(v.gear*100),Math.round(v.distance),v.landed,v.parking].join(':');if(force||now-last>=125&&key!==lastKey){last=now;lastKey=key;latest=drawJetInstrumentAtlas(ctx,h);map.needsUpdate=true}return latest}
 update(0,true);return {material,update}
}
