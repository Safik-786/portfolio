import * as THREE from 'three'

// The outfit uses the avatar's original 69-joint skeleton and same body.
// The original clothing is never discarded; only the temple variant is
// visible within the compound. No new external model or paid asset is used.
export function createTempleAttire(model){
  const all=[];model.traverse(o=>{if(o.isSkinnedMesh)all.push(o)})
  const shirt=all.find(o=>o.material.name==='Relaxed white formal shirt')
  const skin=all.find(o=>o.material.name==='Skin')
  const jeans=all.find(o=>o.material.name==='Regular fit blue denim')
  if(!shirt||!skin||!jeans)return null
  model.updateMatrixWorld(true)
  const orange=0xe5781a,ivory=0xf6f2e8
  const shirtMaterials=new Map(),normal=[]
  const skinColor=new THREE.MeshStandardMaterial({name:'Barefoot skin',color:0xd9ac94,roughness:.84})
  const nailColor=new THREE.MeshStandardMaterial({name:'Barefoot toenails',color:0xe6bbad,roughness:.52})
  const orangeFabric=shirt.material.clone();orangeFabric.name='Temple orange woven kurta';orangeFabric.color.setHex(orange);orangeFabric.roughness=.97
  // The torso/sleeve material retains the existing cotton texture and
  // normal map; the lower panels are sewn to its hem.
  const bandFabric=orangeFabric.clone();bandFabric.name='Temple kurta seam';bandFabric.color.setHex(0xc76316)
  for(const o of all){
    const n=o.material.name
    if(n.includes('Sneaker')||n==='Black silk necktie'){
      normal.push({o,material:o.material,visible:o.visible,hide:true});continue
    }
    if(n==='Relaxed white formal shirt'||n==='Formal button placket'||n==='Fitted rear collar stand'||n==='Regular fit blue denim'){
      const m=o.material.clone()
      m.name=n==='Regular fit blue denim'?'Temple white trousers':'Temple orange kurta'
      m.color.setHex(n==='Regular fit blue denim'?ivory:orange)
      // Denim is re-finished as white twill. Remove its blue diffuse tint,
      // retain weave normals; the skinned trouser silhouette remains intact.
      if(n==='Regular fit blue denim'){m.map=null;m.roughness=.94;m.metalness=0}
      shirtMaterials.set(o,m);normal.push({o,material:o.material,visible:o.visible,hide:false})
    }
  }
  // The source's ankle skin is clipped for sneakers. Swap only those
  // triangles during temple entry to avoid a mismatched skin seam; all
  // facial/hair/body geometry remains exactly as before.
  const originalSkinGeometry=skin.geometry,templeSkinGeometry=skin.geometry.clone(),skinPos=skin.geometry.getAttribute('position'),skinIndex=skin.geometry.index,newSkinIndices=[]
  const localY=i=>skin.localToWorld(new THREE.Vector3().fromBufferAttribute(skinPos,i)).y
  for(let i=0;i<skinIndex.count;i+=3){const a=skinIndex.getX(i),b=skinIndex.getX(i+1),c=skinIndex.getX(i+2);if((localY(a)+localY(b)+localY(c))/3>=.155)newSkinIndices.push(a,b,c)}
  templeSkinGeometry.setIndex(newSkinIndices)
  const added=[],bareFeet=[]
  const skeleton=shirt.skeleton,ids=new Map(skeleton.bones.map((b,i)=>[b.name,i]))
  const hip=ids.get('Hips'),left=ids.get('LeftUpLeg'),right=ids.get('RightUpLeg')
  // Generate in the unscaled model's bind-space, then convert to the
  // original quantized mesh coordinate system. The same bind matrix and
  // joint weights mean the fabric and feet follow every existing clip.
  const make=(name,material,build)=>{
    const pos=[],uv=[],joint=[],weight=[],tri=[]
    function vertex(x,y,z,u,v,j,w){
      const p=shirt.worldToLocal(new THREE.Vector3(x,y,z))
      const i=pos.length/3;pos.push(p.x,p.y,p.z);uv.push(u,v)
      joint.push(j[0]??hip,j[1]??hip,j[2]??hip,j[3]??hip)
      weight.push(w[0]??1,w[1]??0,w[2]??0,w[3]??0)
      return i
    }
    function quad(a,b,c,d){tri.push(a,c,b,b,c,d)}
    build(vertex,quad,tri)
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(joint,4));geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weight,4));geo.setIndex(tri);geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere()
    const mesh=new THREE.SkinnedMesh(geo,material);mesh.name=name;mesh.position.copy(shirt.position);mesh.quaternion.copy(shirt.quaternion);mesh.scale.copy(shirt.scale);shirt.parent.add(mesh);mesh.bind(skeleton,shirt.bindMatrix);mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;mesh.visible=false;added.push(mesh);return mesh
  }
  const rings=(v,q,rows,segments,coord)=>{
    const points=[]
    for(let i=0;i<rows;i++){const row=[];for(let k=0;k<=segments;k++)row.push(v(...coord(i/(rows-1),k/segments)));points.push(row)}
    for(let i=0;i<rows-1;i++)for(let k=0;k<segments;k++)q(points[i][k],points[i][k+1],points[i+1][k],points[i+1][k+1])
  }
  // Two long, separately skinned panels with open side seams below the
  // hips (traditional kurta slit). The hem reaches mid-thigh, rather than
  // simply recolouring the existing short formal shirt.
  function panel(sign){
    return make(sign>0?'Kurta front long panel':'Kurta rear long panel',orangeFabric,(v,q)=>{
      rings(v,q,17,38,(t,u)=>{
        const slit=THREE.MathUtils.smoothstep(t,.28,.86)*.12
        const a=(-Math.PI/2+slit)+(Math.PI-2*slit)*u
        const rx=THREE.MathUtils.lerp(.171,.240,t),rz=THREE.MathUtils.lerp(.123,.211,t)
        const fold=1+.028*Math.cos(u*Math.PI*12)*t
        const x=rx*Math.sin(a)*fold,y=1.065-.408*t+.008*Math.cos(u*Math.PI*2)*t
        const z=.021+sign*rz*Math.cos(a)*fold
        const follow=t*.58,bias=THREE.MathUtils.smoothstep(x,-.12,.12)
        return [x,y,z,u,t,[hip,left,right],[1-follow,follow*bias,follow*(1-bias)]]
      })
    })
  }
  panel(1);panel(-1);orangeFabric.side=THREE.DoubleSide
  // Narrow standing collar with a short front split. It sits above the
  // original shirt neckline while leaving the neck and face unaffected.
  const spine=ids.get('Spine2'),neck=ids.get('Neck')
  make('Kurta standing collar',bandFabric,(v,q)=>rings(v,q,4,32,(t,u)=>{
    const a=.17+u*(Math.PI*2-.34),r=.088-.007*t
    return [r*Math.sin(a),1.462+.061*t,.021+.073*Math.cos(a),u,t,[spine,neck],[.64,.36]]
  }))
  // A single anatomically shaped barefoot mesh for each leg. The original
  // avatar's skin stops above the ankle, so merely hiding footwear would
  // leave missing feet. Model heel, instep, tapered forefoot and five toes.
  for(const side of [-1,1]){
    const bone=ids.get(side>0?'LeftFoot':'RightFoot'),toeBone=ids.get(side>0?'LeftToeBase':'RightToeBase')
    const foot=model.getObjectByName(side>0?'LeftFoot':'RightFoot').getWorldPosition(new THREE.Vector3())
    function footWeights(z){const t=THREE.MathUtils.smoothstep(z,.055,.125);return [[bone,toeBone],[1-t,t]]}
    const f=make('Barefoot '+(side>0?'left':'right'),skinColor,(v,q)=>{
      const rows=[
        [-.060,.027,.032,.035],[-.046,.043,.038,.041],[-.020,.046,.044,.047],
        [.005,.043,.060,.061],[.035,.040,.057,.054],[.060,.045,.044,.042],
        [.085,.053,.034,.031],[.113,.054,.027,.024],[.139,.047,.022,.019],[.153,.032,.020,.014]
      ]
      rings(v,q,rows.length,26,(t,u)=>{
        const [z,r,y,ry]=rows[Math.round(t*(rows.length-1))],a=u*Math.PI*2
        return [foot.x+side*(r*Math.sin(a)-.003*t),Math.max(.004,y+ry*Math.cos(a)),z,u,t,...footWeights(z)]
      })
      // Rounded, individual toes join the tapered forefoot; the medial
      // hallux is largest and the other toes shorten naturally.
      for(let i=0;i<5;i++){
        const w=[.024,.020,.018,.015,.012][i],center=foot.x+side*(-.037+i*.0185),z=.145+[.022,.019,.015,.010,.005][i],rz=[.039,.035,.031,.026,.022][i]
        rings(v,q,8,14,(t,u)=>{const a=u*2*Math.PI,theta=Math.PI*t;const zz=z+rz*Math.cos(theta);return [center+w*.49*Math.sin(theta)*Math.sin(a),Math.max(.004,.019+.015*Math.sin(theta)*Math.cos(a)),zz,u,t,...footWeights(zz)]})
      }
      // Ankle cuff smoothly overlaps the real skin ending near .10m.
      rings(v,q,5,20,(t,u)=>{const a=u*2*Math.PI;return [foot.x+(.040-.005*t)*Math.sin(a),.063+.105*t,foot.z+(.044-.006*t)*Math.cos(a),u,t,[bone],[1]]})
    })
    skinColor.side=THREE.DoubleSide;bareFeet.push(f)
    make('Barefoot nails '+(side>0?'left':'right'),nailColor,(v,q)=>{
      for(let i=0;i<5;i++){
        const w=[.024,.020,.018,.015,.012][i],center=foot.x+side*(-.037+i*.0185),z=.145+[.022,.019,.015,.010,.005][i],rz=[.039,.035,.031,.026,.022][i]
        rings(v,q,4,10,(t,u)=>{const a=u*2*Math.PI,theta=Math.PI*t,zz=z+rz*.44+rz*.26*Math.sin(theta)*Math.cos(a);return [center+w*.35*Math.sin(theta)*Math.sin(a),.033+.002*Math.cos(theta),zz,u,t,...footWeights(zz)]})
      }
    })
    nailColor.side=THREE.DoubleSide
  }
  // Fitted white rounded taqiyah, made in the same bind pose as the clothing.
  // Use the original hair bounds, so the cap cannot float over the head.
  const head=ids.get('Head'),hair=all.find(o=>o.material.name==='Hair')
  const capMat=new THREE.MeshStandardMaterial({name:'White woven prayer cap',color:0xfcfcf8,roughness:.95,side:THREE.DoubleSide})
  const seamMat=new THREE.MeshStandardMaterial({name:'White prayer cap embroidery',color:0xe1e2de,roughness:.9,side:THREE.DoubleSide})
  let cap=null,capEmbroidery=null
  if(head!==undefined&&hair){
    const bounds=new THREE.Box3(),point=new THREE.Vector3(),hp=hair.geometry.attributes.position
    for(let i=0;i<hp.count;i++){hair.getVertexPosition(i,point);hair.localToWorld(point);bounds.expandByPoint(point)}
    // Sideburns extend down near the jaw and are not a hat-sizing reference.
    // Fit only the crown above the eyebrows/glasses, then skin to Head.
    const faceTop=new THREE.Box3()
    for(const mesh of all.filter(o=>/Eyebrows|eyeglass frames/i.test(o.material.name))){
      for(let i=0;i<mesh.geometry.attributes.position.count;i++){mesh.getVertexPosition(i,point);mesh.localToWorld(point);faceTop.expandByPoint(point)}
    }
    const bottom=Math.max(bounds.max.y-.084,faceTop.max.y+.031),top=bounds.max.y+.012
    const crown=new THREE.Box3()
    for(let i=0;i<hp.count;i++){hair.getVertexPosition(i,point);hair.localToWorld(point);if(point.y>=bottom-.012)crown.expandByPoint(point)}
    const center=crown.getCenter(new THREE.Vector3()),size=crown.getSize(new THREE.Vector3())
    const rx=size.x/2+.009,rz=size.z/2+.009
    const profile=[[1,0],[1,.14],[.99,.82],[.94,.97],[.70,1],[.35,1.014],[0,1.017]]
    cap=make('Mosque rounded prayer cap',capMat,(v,q)=>rings(v,q,profile.length,48,(t,u)=>{
      const [r,h]=profile[Math.round(t*(profile.length-1))],a=u*Math.PI*2
      return [center.x+rx*r*Math.sin(a),THREE.MathUtils.lerp(bottom,top,h),center.z+rz*r*Math.cos(a),u,t,[head],[1]]
    }))
    capEmbroidery=make('Mosque cap woven bands',seamMat,(v,q)=>{
      for(const height of [.13,.27,.73,.86])rings(v,q,3,48,(t,u)=>{const a=u*Math.PI*2,r=1.008;return [center.x+rx*r*Math.sin(a),THREE.MathUtils.lerp(bottom,top,height+(t-.5)*.021),center.z+rz*r*Math.cos(a),u,t,[head],[1]]})
    })
  }
  let active=false,mode=null
  function set(value,style='temple'){
    value=Boolean(value);const next=value?style:null;if(value===active&&next===mode)return
    active=value;mode=next
    const mosque=mode==='mosque',cloth=mosque?0xfcfcf8:orange
    orangeFabric.color.setHex(cloth);bandFabric.color.setHex(mosque?0xe5e4df:0xc76316)
    for(const [o,m] of shirtMaterials){const trousers=o.material.name.includes('denim')||m.name.includes('trousers');m.color.setHex(trousers?(mosque?0xfcfcf8:ivory):cloth);m.name=trousers?(mosque?'Mosque white trousers':'Temple white trousers'):(mosque?'Mosque white kurta':'Temple orange kurta')}

    for(const {o,material,visible,hide} of normal){o.visible=value&&hide?false:visible;o.material=value?(shirtMaterials.get(o)??material):material}
    skin.geometry=value?templeSkinGeometry:originalSkinGeometry
    for(const o of added)o.visible=value
    if(cap)cap.visible=mosque;if(capEmbroidery)capEmbroidery.visible=mosque
  }
  // The normal shoe soles are not usable barefoot; use actual skin points.
  model.updateMatrixWorld(true)
  const contacts=[]
  for(const mesh of bareFeet){const p=mesh.geometry.getAttribute('position'),list=[]
    for(let i=0;i<p.count;i++){const v=new THREE.Vector3();mesh.getVertexPosition(i,v);mesh.localToWorld(v);if(v.y<.012)list.push({mesh,index:i,x:v.x,z:v.z,y:v.y})}
    const bins=new Map();for(const c of list){const key=Math.floor(c.z/.035);const curr=bins.get(key);if(!curr||c.y<curr.y)bins.set(key,c)}contacts.push(...bins.values())
  }
  return {set,get active(){return active},contacts,meshes:added,release(){set(false);templeSkinGeometry.dispose();for(const m of shirtMaterials.values())m.dispose();capMat.dispose();seamMat.dispose()}}
}
