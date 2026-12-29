// Decode a copy of a meshopt GLB for precise local geometry calculations.
// The runtime asset retains its original compressed buffers.
import fs from 'node:fs';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
await MeshoptDecoder.ready;
const [source,output]=process.argv.slice(2);
const f=fs.readFileSync(source),n=f.readUInt32LE(12);
const j=JSON.parse(f.subarray(20,20+n)),bin=f.subarray(28+n);
const views=j.bufferViews.map(v=>{
 const e=v.extensions?.EXT_meshopt_compression;
 if(!e)return bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);
 const out=new Uint8Array(e.count*e.byteStride);
 MeshoptDecoder.decodeGltfBuffer(out,e.count,e.byteStride,bin.subarray(e.byteOffset||0,(e.byteOffset||0)+e.byteLength),e.mode,e.filter);
 return Buffer.from(out);
});
const parts=[];let offset=0;
for(let i=0;i<views.length;i++){
 const v=j.bufferViews[i],data=views[i];v.buffer=0;v.byteOffset=offset;delete v.extensions;
 const pad=Buffer.alloc((4-data.length%4)%4);parts.push(data,pad);offset+=data.length+pad.length;
}
j.buffers=[{byteLength:offset}];j.extensionsUsed=j.extensionsUsed.filter(x=>x!=='EXT_meshopt_compression');j.extensionsRequired=j.extensionsRequired.filter(x=>x!=='EXT_meshopt_compression');
const h=Buffer.from(JSON.stringify(j)),hp=Buffer.concat([h,Buffer.alloc((4-h.length%4)%4,32)]),b=Buffer.concat(parts),head=Buffer.alloc(20),bh=Buffer.alloc(8);
head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(20+hp.length+8+b.length,8);head.writeUInt32LE(hp.length,12);head.writeUInt32LE(0x4e4f534a,16);bh.writeUInt32LE(b.length);bh.writeUInt32LE(0x004e4942,4);
fs.writeFileSync(output,Buffer.concat([head,hp,bh,b]));
