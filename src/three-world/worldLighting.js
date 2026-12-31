import {ShaderChunk,Frustum,Matrix4,Group} from 'three'

// Three unrolls every point light into a separate copy of the physical
// material shader. Our unshadowed landing lights have small, finite ranges.
// Preserve the original loop for shadow samplers (constant indices in GLSL).
export function compactPointLights(source){
  const marker='for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ )'
  const loop=source.indexOf(marker)
  const start=source.lastIndexOf('#pragma unroll_loop_start',loop)
  const endMarker='#pragma unroll_loop_end'
  const end=source.indexOf(endMarker,loop)
  if(loop<0||start<0||end<0)return source
  const original=source.slice(start,end+endMarker.length)
  const direct=original.match(/RE_Direct\( directLight,[^;]+;/)?.[0]
  if(!direct||!original.includes('getPointLightInfo( pointLight, geometryPosition, directLight );'))return source
  return source.replace(original,`
    #if NUM_POINT_LIGHT_SHADOWS == 0 && NUM_POINT_LIGHTS > 2 && defined( STANDARD )
      for ( int lightIndex = 0; lightIndex < NUM_POINT_LIGHTS; ++ lightIndex ) {
        pointLight = pointLights[ lightIndex ];
        if ( pointLight.distance > 0.0 && distance( pointLight.position, geometryPosition ) >= pointLight.distance ) continue;
        getPointLightInfo( pointLight, geometryPosition, directLight );
        #ifndef USE_CLEARCOAT
          if ( dot( geometryNormal, directLight.direction ) <= 0.0 ) continue;
        #endif
        if ( directLight.visible ) {
          ${direct}
        }
      }
    #else
      ${original}
    #endif
  `)
}

const original=ShaderChunk.lights_fragment_begin
const compact=compactPointLights(original)

// Scope the shader substitution to synchronous draws of this WebGL world.
// Other renderers and custom shader chunks keep their own implementations.
export function renderWorld(renderer,scene,camera){
  if(ShaderChunk.lights_fragment_begin!==original)return renderer.render(scene,camera)
  ShaderChunk.lights_fragment_begin=compact
  try{return renderer.render(scene,camera)}
  finally{ShaderChunk.lights_fragment_begin=original}
}

// Use the same lighting and the actual drawable objects. Submit the visible
// shaders together before the first draw waits on an individual program.
export function queueVisiblePrograms(renderer,scene,camera){
  if(!renderer.extensions.has('KHR_parallel_shader_compile'))return
  const view=new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  const batch=new Group()
  scene.traverseVisible(object=>{
    if(!(object.isMesh||object.isPoints||object.isLine)||!object.layers.test(camera.layers))return
    if(object.frustumCulled&&!view.intersectsObject(object))return
    // Preserve the live parent and avoid recursively compiling hidden children.
    batch.children.push(object.children.length?Object.assign(Object.create(object),{children:[]}):object)
  })
  renderer.compile(batch,camera,scene)
}
