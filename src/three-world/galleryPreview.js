import * as THREE from 'three'

// Original illustrative UI previews, not screenshots of deployed applications.
// Labels and feature categories are drawn from the portfolio's own case studies.
const styles={
 DDocs:{accent:'#5764b9',panel:'#eef0fa',kind:'document',nav:['Workspace','Documents','Shared'],labels:['Project brief','Architecture notes','Release plan']},
 Jobil:{accent:'#055b50',panel:'#e5f2ed',kind:'list',nav:['Discovery','Saved roles','Outreach'],labels:['Career page monitoring','Role discovery','Email follow-ups']},
 'Arogyam GridTech':{accent:'#147e83',panel:'#e6f2f3',kind:'health',nav:['Care overview','Appointments','Care plans'],labels:['Medication reminders','Caregiver coordination','Patient workflows']},
 'Willow Sports':{accent:'#bd7940',panel:'#f6eee3',kind:'shop',nav:['Equipment','Collections','Orders'],labels:['Cricket bats','Protective gear','Accessories']},
 Monoscrum:{accent:'#4c68a3',panel:'#eaf0f9',kind:'board',nav:['Projects','Sprint board','Tasks'],labels:['To do','In progress','Done']},
 QuickDesk:{accent:'#8b5e65',panel:'#f5e8e9',kind:'list',nav:['Inbox','Queue','Knowledge base'],labels:['Ticket classification','Related tickets','Draft response']},
 'Mental Load':{accent:'#9a795c',panel:'#f5eee6',kind:'calendar',nav:['Family calendar','Reminders','Messages'],labels:['Family events','Weekly planning','SMS reminders']},
 'Arogyam Call Agent':{accent:'#287c78',panel:'#e6f1ee',kind:'voice',nav:['Call schedule','Voice workflow','Escalations'],labels:['Medication reminder','Voice conversation','Caregiver escalation']},
}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function rect(ctx,x,y,w,h,color,r=0){ctx.fillStyle=color;if(r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}else ctx.fillRect(x,y,w,h)}
function text(ctx,value,x,y,size=16,color='#26352f',weight=500,max=Infinity){ctx.font=weight+' '+size+'px Arial, sans-serif';ctx.fillStyle=color;ctx.textBaseline='middle';if(Number.isFinite(max))ctx.fillText(String(value),x,y,max);else ctx.fillText(String(value),x,y)}
function line(ctx,x,y,w,color='#d7dfdc',h=4){rect(ctx,x,y,w,h,color,2)}
function circle(ctx,x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
const texture=c=>{const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
function list(ctx,x,y,w,labels,accent,panel){labels.forEach((v,i)=>{const yy=y+i*63;rect(ctx,x,yy,w,51,'#ffffff',9);rect(ctx,x+12,yy+11,30,30,panel,7);circle(ctx,x+27,yy+26,6,accent);text(ctx,v,x+54,yy+20,14,'#20302e',600,w-80);line(ctx,x+54,yy+34,Math.min(120,w-75));})}
function board(ctx,x,y,w,h,labels,accent,panel){const gap=10,cw=(w-gap*2)/3;labels.forEach((s,k)=>{const xx=x+k*(cw+gap);rect(ctx,xx,y,cw,h,'#e7ebe9',7);text(ctx,s,xx+9,y+19,12,'#40524d',600,cw-16);for(let i=0;i<2;i++){const yy=y+34+i*65;rect(ctx,xx+7,yy,cw-14,55,'#fff',5);line(ctx,xx+14,yy+12,cw-30,i===0?accent:'#bbc7c4',4);line(ctx,xx+14,yy+24,cw*.48);rect(ctx,xx+14,yy+37,34,10,panel,3)}})}
function calendar(ctx,x,y,w,h,accent,panel){const cw=w/7,ch=(h-26)/4;['M','T','W','T','F','S','S'].forEach((v,i)=>text(ctx,v,x+i*cw+8,y+13,11,'#53645d',600));for(let r=0;r<4;r++)for(let col=0;col<7;col++){const xx=x+col*cw,yy=y+26+r*ch;rect(ctx,xx+1,yy+1,cw-2,ch-2,'#fff',3);text(ctx,String(r*7+col+1),xx+6,yy+10,10,'#53645d');if((r+col)%4===1)rect(ctx,xx+6,yy+20,cw-12,Math.max(6,ch-25),panel,3);if(r===1&&col===3)circle(ctx,xx+cw-9,yy+9,4,accent)}}
function content(ctx,s,x,y,w,h,mobile=false){
 if(s.kind==='document'){rect(ctx,x,y,w,h,'#fff',8);text(ctx,'Project brief',x+18,y+28,22,'#28332f',700,w-30);line(ctx,x+18,y+53,w*.74);line(ctx,x+18,y+68,w*.63);line(ctx,x+18,y+83,w*.80);rect(ctx,x+18,y+104,w-36,46,s.panel,6);text(ctx,'AI-assisted editing',x+30,y+127,13,s.accent,600,w-65);for(let i=0;i<4;i++)line(ctx,x+18,y+171+i*15,(w-36)*(.63+(i%3)*.12));}
 else if(s.kind==='board')board(ctx,x,y,w,h,s.labels,s.accent,s.panel)
 else if(s.kind==='calendar')calendar(ctx,x,y,w,h,s.accent,s.panel)
 else if(s.kind==='shop'){
  const n=mobile?2:3,gap=10,cw=(w-(n-1)*gap)/n;for(let k=0;k<n;k++){const xx=x+k*(cw+gap);rect(ctx,xx,y,cw,h,'#fff',9);rect(ctx,xx+9,y+9,cw-18,h*.57,s.panel,7);const cx=xx+cw/2,cy=y+h*.30;ctx.save();ctx.translate(cx,cy);ctx.rotate(-.45);if(k===0){rect(ctx,-7,-44,14,78,'#bd935c',5);rect(ctx,-2,-59,4,19,'#344741',2)}else if(k===1){rect(ctx,-26,-22,52,51,'#f1e5cb',12);for(let a=0;a<4;a++)line(ctx,-19,-10+a*9,38,'#b8a899',3)}else{circle(ctx,0,0,27,'#7c3f36');line(ctx,-18,-1,36,'#d7beab',2)}ctx.restore();text(ctx,s.labels[k],xx+10,y+h*.70,13,'#26352f',600,cw-20);rect(ctx,xx+10,y+h*.80,cw-20,23,s.accent,5);text(ctx,'Explore',xx+17,y+h*.80+12,11,'#fff',600,cw-34)}
 }else if(s.kind==='voice'){rect(ctx,x,y,w,h,'#fff',9);text(ctx,'Voice workflow',x+15,y+20,15,'#26352f',700);for(let i=0;i<26;i++){const hh=8+Math.sin(i*.7)**2*39;rect(ctx,x+14+i*(w-28)/26,y+66-hh/2,Math.max(2,(w-28)/26*.62),hh,s.accent,3)}list(ctx,x+10,y+92,w-20,s.labels.slice(0,2),s.accent,s.panel);}
 else if(s.kind==='health'){rect(ctx,x,y,w,h,'#fff',9);text(ctx,'Care overview',x+16,y+25,19,'#26352f',700,w-30);rect(ctx,x+14,y+47,w-28,42,s.panel,7);text(ctx,'Care plan workspace',x+25,y+67,14,s.accent,600,w-50);list(ctx,x+14,y+99,w-28,s.labels.slice(0,2),s.accent,s.panel)}
 else list(ctx,x,y,w,s.labels,s.accent,s.panel)
}
export function exhibitScreen(item,mobile=false){
 const s=styles[item.title]||styles.DDocs,c=canvas(mobile?360:768,mobile?640:432),ctx=c.getContext('2d'),W=c.width,H=c.height
 rect(ctx,0,0,W,H,'#f5f7f6');rect(ctx,0,0,W,mobile?72:48,'#18342d');text(ctx,item.title,14,mobile?21:24,mobile?18:21,'#fff',700,W-34)
 if(mobile){text(ctx,'Concept preview',15,50,11,'#cbdad5',500);text(ctx,s.nav[0],18,105,20,'#20302e',700);content(ctx,s,15,130,W-30,Math.min(360,H-170),true);rect(ctx,15,H-74,W-30,48,'#e7edea',8);text(ctx,s.nav[1]+'  /  '+s.nav[2],26,H-50,13,'#344741',600,W-52)}
 else{rect(ctx,0,48,164,H-48,'#e8eeeb');s.nav.forEach((k,i)=>{if(i===0)rect(ctx,9,65+i*39,145,31,s.panel,5);text(ctx,k,20,81+i*39,13,i===0?s.accent:'#50655b',600,133)});text(ctx,'Illustrative preview',15,H-22,11,'#63756d',500,145);text(ctx,s.nav[0],184,78,23,'#20302e',700,W-215);rect(ctx,184,100,566,3,s.accent);content(ctx,s,184,119,566,H-147);}
 return texture(c)
}
export function exhibitPlaque(item,index,kind){
 const c=canvas(768,240),ctx=c.getContext('2d'),s=styles[item.title]||styles.DDocs;rect(ctx,0,0,c.width,c.height,'#f4f0e8');rect(ctx,0,0,12,c.height,s.accent);text(ctx,kind==='products'?'PRODUCT / '+(index+1):'CASE STUDY / '+(index+1),32,28,18,'#5d6d63',600);text(ctx,item.title,32,79,42,'#17372e',700,700);text(ctx,item.subtitle,32,130,22,'#4d5c53',500,705);text(ctx,item.tags.slice(0,3).join(' / '),32,180,18,s.accent,600,700);text(ctx,'SELECT TO EXPLORE',32,218,15,'#586b60',600);return texture(c)
}
