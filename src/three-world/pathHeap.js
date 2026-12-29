// Min-heap with the exact legacy stable-sort/pop tie behaviour: the most
// recently inserted node wins an equal f score, so routes stay identical.
export class PathHeap {
 constructor(){this.nodes=[];this.serial=0}
 get length(){return this.nodes.length}
 before(a,b){return a.f<b.f||(a.f===b.f&&a.serial>b.serial)}
 push(value){
  const a=this.nodes;value.serial=this.serial++;let i=a.length;a.push(value)
  while(i>0){const p=(i-1)>>1;if(!this.before(a[i],a[p]))break;[a[i],a[p]]=[a[p],a[i]];i=p}
 }
 pop(){
  const a=this.nodes;if(!a.length)return undefined;const first=a[0],tail=a.pop();if(!a.length)return first
  a[0]=tail;let i=0;for(;;){let p=i,l=i*2+1,r=l+1;if(l<a.length&&this.before(a[l],a[p]))p=l;if(r<a.length&&this.before(a[r],a[p]))p=r;if(p===i)break;[a[i],a[p]]=[a[p],a[i]];i=p}
  return first
 }
}
