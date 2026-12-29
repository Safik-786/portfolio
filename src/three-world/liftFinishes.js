import * as THREE from 'three'

// Shared luxury elevator palette: the original tower's bronze, blackened
// architectural trim, pale polished stone and warm recessed lights.
export function createLiftFinishes(){
 const standard=(color,options)=>new THREE.MeshStandardMaterial({color,...options})
 return {
  cabinStone:standard(0xf3eee5,{roughness:.19,metalness:.04}),
  panel:standard(0x494541,{roughness:.56,metalness:.10}),
  darkPanel:standard(0x272724,{roughness:.61,metalness:.15}),
  blackTrim:standard(0x292c30,{roughness:.21,metalness:.94,envMapIntensity:1.5}),
  satinBronze:new THREE.MeshPhysicalMaterial({name:'Satin architectural bronze',color:0x9c7b5d,metalness:1,roughness:.17,envMapIntensity:1.35,clearcoat:.25,clearcoatRoughness:.13,anisotropy:.14}),
  railMat:new THREE.MeshPhysicalMaterial({name:'Polished bronze handrail',color:0xad8c6c,metalness:1,roughness:.115,envMapIntensity:1.45,clearcoat:.22,clearcoatRoughness:.10}),
  warmLight:new THREE.MeshStandardMaterial({color:0xffe2ae,emissive:0xffc47a,emissiveIntensity:2.5,roughness:.4})
 }
}
