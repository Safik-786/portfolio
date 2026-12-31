const models=[]

export function registerMesh(url,model){
  models.push({url,model})
  return model
}

export async function readMesh(response,model){
  if(!response.ok)throw Error('Vehicle model unavailable ('+response.status+')')
  let buffer
  if(typeof DecompressionStream==='function'&&response.body){
    buffer=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  }else{
    const {gunzipSync}=await import('three/addons/libs/fflate.module.js')
    buffer=gunzipSync(new Uint8Array(await response.arrayBuffer())).slice().buffer
  }
  function extract({meshOffset,length,stride,delta}){
    const bytes=new Uint8Array(buffer,meshOffset,length)
    if(!stride)return bytes.slice().buffer
    if(delta)for(let i=1;i<length;i++)bytes[i]+=bytes[i-1]
    const result=new Uint8Array(length),count=length/stride
    for(let j=0;j<stride;j++){
      for(let i=0;i<count;i++)result[i*stride+j]=bytes[j*count+i]
    }
    return result.buffer
  }
  function unpack(node){
    for(const [key,value] of Object.entries(node)){
      if(!value||typeof value!=='object')continue
      if(value.meshOffset===undefined)unpack(value)
      else node[key]=extract(value)
    }
  }
  unpack(model)
}

// Share requests across React remounts. Retry failed models on the next entry.
export async function loadMeshes({serial=false}={}){
  const load=entry=>entry.pending??=fetch(entry.url)
    .then(response=>readMesh(response,entry.model))
    .catch(error=>{entry.pending=null;throw error})
  if(serial){for(const entry of models)await load(entry);return}
  await Promise.all(models.map(load))
}

export function decodeMesh(value,Type=Uint8Array){
  if(value instanceof ArrayBuffer)return new Type(value)
  const raw=atob(value),bytes=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
  return new Type(bytes.buffer)
}

export function meshFloats(value,Type,divisor){
  const source=decodeMesh(value,Type),result=new Float32Array(source.length)
  for(let i=0;i<source.length;i++)result[i]=source[i]/divisor
  return result
}
