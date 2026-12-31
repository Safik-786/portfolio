import {Box3,BufferAttribute,BufferGeometry,DynamicDrawUsage,Matrix4,Vector3} from 'three'

// The terrain and road ribbons each span most of the map. Select contiguous
// blocks of their original triangles, sharing every vertex, UV and normal.
export function groundSections(mesh){
  const source=mesh.geometry,positions=source.attributes.position,indices=source.index.array
  const stride=source.type==='PlaneGeometry'?6*Math.ceil(source.parameters.widthSegments/5):768
  const proxy=new BufferGeometry(),blocks=[],point=new Vector3()
  for(const [key,attribute] of Object.entries(source.attributes))proxy.setAttribute(key,attribute)
  const out=new BufferAttribute(new indices.constructor(indices.length),1).setUsage(DynamicDrawUsage)
  proxy.setIndex(out)
  if(!source.boundingSphere)source.computeBoundingSphere()
  proxy.boundingSphere=source.boundingSphere
  for(let start=0;start<indices.length;start+=stride){
    const range=indices.subarray(start,Math.min(indices.length,start+stride))
    const bounds=new Box3()
    for(const id of range)bounds.expandByPoint(point.fromBufferAttribute(positions,id))
    blocks.push({bounds,range,offset:-1})
  }
  const world=new Box3(),identity=new Matrix4()
  function select(intersects){
    let count=0,dirty=false
    const local=mesh.matrixWorld.equals(identity)
    for(const block of blocks){
      const bounds=local?block.bounds:world.copy(block.bounds).applyMatrix4(mesh.matrixWorld)
      if(!intersects(bounds)){block.offset=-1;continue}
      if(block.offset!==count||dirty){
        out.array.set(block.range,count)
        block.offset=count
        dirty=true
      }
      count+=block.range.length
    }
    if(dirty&&count){
      out.clearUpdateRanges()
      out.addUpdateRange(0,count)
      out.needsUpdate=true
    }
    proxy.setDrawRange(0,count)
    mesh.geometry=proxy
  }
  return {select,restore(){mesh.geometry=source},dispose(){proxy.dispose()}}
}
