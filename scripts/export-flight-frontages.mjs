// Snapshot the existing game-authored street-frontage layout for inexpensive
// aerial rendering. Not surveyed buildings; regenerate when frontage rules
// change. This keeps aircraft rooftops aligned to the playable ground city
// without a costly full collision/layout solve while in flight.
import fs from 'node:fs'
import {frontageTileLayout,FRONTAGE_TILE} from '../src/three-world/regional/bbsStreetFrontage.js'
import {BBS_ROAD_BOUNDS} from '../src/three-world/regional/bbsRoadCorridors.js'
const rows=[],round=n=>Math.round(n*100)/100
const random=(seed,i)=>{let x=(seed+Math.imul(i+1,0x9e3779b1))>>>0;x=Math.imul(x^(x>>>16),0x21f0aaad);x=Math.imul(x^(x>>>15),0x735a2d97);return ((x^(x>>>15))>>>0)/4294967296}
for(let i=Math.floor(BBS_ROAD_BOUNDS.minX/FRONTAGE_TILE)-1;i<=Math.floor(BBS_ROAD_BOUNDS.maxX/FRONTAGE_TILE)+1;i++)for(let j=Math.floor(BBS_ROAD_BOUNDS.minZ/FRONTAGE_TILE)-1;j<=Math.floor(BBS_ROAD_BOUNDS.maxZ/FRONTAGE_TILE)+1;j++)for(const b of frontageTileLayout(i,j))rows.push([round(b.x),round(b.z),round(b.w),round(b.d),round(b.h),round(b.heading),b.color,['house','shop','commercial','hotel','office'].indexOf(b.type),b.type==='house'&&random(b.seed,11)>.40?0x9a4e35:0x55605d,(b.type==='house'&&random(b.seed,10)>.30?1:0)|(b.type==='house'&&random(b.seed,16)>.45?2:0)])
const output={note:'Original in-game authored street frontage massing from the exact playable ground layout. OSM road positions only; no surveyed building claim.',columns:['x','z','width','depth','height','heading','wallColor','kind','roofColor','roofFlags'],buildings:rows}
fs.writeFileSync(new URL('../src/three-world/regional/data/flight-frontages.json',import.meta.url),JSON.stringify(output)+'\n');console.log('Exported existing ground frontage buildings:',rows.length)
