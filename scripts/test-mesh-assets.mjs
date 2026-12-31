import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { readdirSync,readFileSync } from 'node:fs'
import { packMesh } from './mesh-assets.mjs'
import { readMesh,meshFloats } from '../src/three-world/meshAssets.js'

const dir=new URL('../dist/assets/',import.meta.url)
const files=readdirSync(dir).filter(file=>file.endsWith('.mesh'))
assert.equal(files.length,7,'Run vite build before testing the production models')
let total=0
for(const file of files){
  const name=file.slice(0,file.indexOf('-'))
  const original=(await import('../src/three-world/assets/'+name+'.js')).default
  const {manifest,source}=packMesh(original)
  const built=readFileSync(new URL(file,dir))
  assert(built.equals(source),name+' output is stale')
  total+=built.length
  for(const streaming of [true,false]){
    const result=JSON.parse(manifest)
    const response=new Response(built)
    await readMesh(streaming?response:{ok:true,arrayBuffer:()=>response.arrayBuffer()},result)
    const restored=JSON.stringify(result,(_,value)=>value instanceof ArrayBuffer?Buffer.from(value).toString('base64'):value)
    assert.equal(restored===JSON.stringify(original),true,name+' byte-for-byte round trip')
  }
}
const ints=new Int16Array([-32768,-87,0,127,32767])
assert.deepEqual(meshFloats(ints.buffer,Int16Array,32767),Float32Array.from(ints,x=>x/32767))
console.log('PASS: all seven production meshes match the source with both decoders, '+total+' bytes')
