import { Buffer } from 'node:buffer'
import { gzipSync } from 'node:zlib'

// Group the same byte of each vertex/index together. Only use a transform
// when it improves compression. All arithmetic wraps at 8 bits.
function encode(bytes,range){
  if(bytes.length<512)return bytes
  let best=bytes,size=gzipSync(bytes).length
  for(const stride of [2,3,4,6,8,12]){
    if(bytes.length%stride)continue
    const count=bytes.length/stride,planes=Buffer.alloc(bytes.length)
    for(let j=0;j<stride;j++){
      for(let i=0;i<count;i++)planes[j*count+i]=bytes[i*stride+j]
    }
    for(const delta of [false,true]){
      if(delta)for(let i=planes.length-1;i>0;i--)planes[i]-=planes[i-1]
      const length=gzipSync(planes).length
      if(length<size){
        size=length
        best=Buffer.from(planes)
        Object.assign(range,{stride,delta})
      }
    }
  }
  return best
}

// Keep the licensed bake outputs usable by Node tests and the development server.
export function packMesh(model){
  const parts=[]
  let offset=0
  const manifest=JSON.stringify(model,(key,value)=>{
    if(typeof value!=='string'||!['p','n','i','idx','uv','logo'].includes(key))return value
    const bytes=Buffer.from(value,'base64')
    if(bytes.toString('base64')!==value)throw Error('Invalid mesh field '+key)
    const range={meshOffset:offset,length:bytes.length}
    parts.push(encode(bytes,range))
    offset+=bytes.length
    return range
  })
  return {manifest,source:gzipSync(Buffer.concat(parts),{level:9})}
}

export function meshAssets(){
  return {
    name:'vehicle-mesh-assets',apply:'build',enforce:'pre',
    transform(code,id){
      const match=id.match(/\/three-world\/assets\/(\w+MeshData|motorcycleMeshes|aventador\.geometry)\.js$/)
      if(!match)return
      const model=JSON.parse(code.split('export default ')[1].trim().replace(/;$/,''))
      const {manifest,source}=packMesh(model)
      const ref=this.emitFile({type:'asset',name:match[1]+'.mesh',source})
      return {
        code:`import {registerMesh} from '../meshAssets.js'
          export default registerMesh(import.meta.ROLLUP_FILE_URL_${ref},${manifest})`,
        map:null
      }
    }
  }
}
