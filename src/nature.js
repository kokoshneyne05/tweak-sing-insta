import * as T from 'three'
import {pi,rand,tau,group,mesh,V,unit,texture,shadowMap} from './model'
import layouts from '../pack/geometry.json'
export const geos={},images={},materials={},clock={value:0}
const loader=new T.TextureLoader()
export async function assets(){
 let buffer=await fetch('pack/geometry.bin').then(r=>r.arrayBuffer())
 for(let [key,v] of Object.entries(layouts)){
  let g=geos[key]=new T.BufferGeometry()
  for(let [n,a,c] of [['position','p',3],['normal','n',3],['uv','uv',2]])g.setAttribute(n,new T.BufferAttribute(new Float32Array(buffer,...v[a]),c))
  g.setIndex(new T.BufferAttribute(new Uint32Array(buffer,...v.idx),1))
  if(v.foliage)g.points=new Float32Array(buffer,...v.foliage)
 }
 await Promise.all('treeA treeB treeA-n treeB-n bench bench-n wall wall-n rock rock-n ash oak weed grass fern stones stones-n slab slab-n cement cement-n tar-n ripple'.split(' ').map(async name=>{
  let t=images[name]=await loader.loadAsync('pack/'+name+(name==='ripple'?'.jpg':'.webp'))
  t.flipY=['ash','oak','slab','stones','cement','slab-n','stones-n','cement-n','ripple','tar-n'].includes(name)
  if(!name.endsWith('-n')&&name!=='ripple')t.colorSpace=T.SRGBColorSpace
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=name==='slab'?8:2
 }))
 for(let n of ['treeA','treeB','rock','wall','bench','stones','slab','cement']){
  const m=materials[n]=new T.MeshPhongMaterial({map:images[n],normalMap:images[n+'-n'],shininess:22,specular:0x282925})
  if(n==='rock')m.color.set('#abb9a3')
 }
 for(let n of ['grass','fern','weed','ash','oak']){
  let canopy=n==='ash'||n==='oak'
  let m=materials[n]=new T.MeshLambertMaterial({map:images[n],alphaTest:canopy?.33:.38,side:T.DoubleSide,vertexColors:canopy})
  m.color.set(canopy?'#87a690':'#b8c2a8')
  m.onBeforeCompile=s=>{
   s.uniforms.clock=clock
   s.vertexShader='uniform float clock;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    transformed.x+=.014*sin(clock*1.7+position.z*2.7+position.y*4.7)*min(1.,position.y*1.2);
   `)
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight+=diffuseColor.rgb*.14;
   #include <opaque_fragment>`)
  }
 }
 for(let n of ['treeA','treeB']){
  for(let lod=0;lod<2;lod++){
   let p=geos[n+'0'].points,positions=[],normals=[],uv=[],colors=[],idx=[]
   const a=new V(),b=new V(),v=new V(),normal=new V()
   let count=lod?120:800
   for(let i=0;i<count;i++){
    let j=3*Math.floor(rand()*p.length/3),x=p[j],y=p[j+1],z=p[j+2]
    let angle=rand()*tau,k=(.17+rand()*.16)*(lod?2.16:1.04)*(n==='treeA'?1:.87)
    a.set(Math.cos(angle)*k,0,Math.sin(angle)*k)
    b.set(rand()-.5,rand()-.25,rand()-.5).normalize().multiplyScalar(k)
    normal.set(x,y-(n==='treeA'?2.78:1.9),z-(n==='treeA'?0:1.1)).normalize()
    let shade=(.56+rand()*.65)*T.MathUtils.clamp((y-.5)*.49,.18,1)
    for(let [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     v.set(x,y,z).addScaledVector(a,s).addScaledVector(b,t)
     positions.push(v.x,v.y,v.z);normals.push(normal.x,.45+normal.y,normal.z)
     colors.push(shade*.94,shade,shade*.82);uv.push(.5+s*.5,.5+t*.5)
    }
    let h=i*4;idx.push(h,h+1,h+2,h,h+2,h+3)
   }
   let g=geos[n+'L'+lod]=new T.BufferGeometry()
   for(let [k,d,size] of [['position',positions,3],['normal',normals,3],['color',colors,3],['uv',uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(d,size))
   g.setIndex(idx)
  }
 }
}
// A batch is culled as a patch. Distant patches share the reduced tree crowns.
export function batch(parent,shadow=true){
 let batches=new Map(),tmp=new T.Object3D()
 function add(g,m,x,y,z,w=1,h=w,d=w,yaw=0,c=0xffffff,rx=0,rz=0){
  let key=g.id+'-'+m.id
  if(!batches.has(key))batches.set(key,{g,m,data:[]})
  tmp.position.set(x,y,z);tmp.rotation.set(rx,yaw,rz,'YXZ');tmp.scale.set(w,h,d);tmp.updateMatrix()
  batches.get(key).data.push([tmp.matrix.clone(),new T.Color(c)])
 }
 function done(){
  for(let {g,m,data} of batches.values()){
   const inst=new T.InstancedMesh(g,m,data.length)
   data.forEach(([a,c],i)=>{inst.setMatrixAt(i,a);inst.setColorAt(i,c)})
   inst.castShadow=shadow&&!m.transparent;inst.receiveShadow=true;parent.add(inst)
  }
 }
 return {add,done}
}
const ao=new T.MeshBasicMaterial({map:shadowMap,transparent:true,opacity:.78,depthWrite:false})
const flat=new T.PlaneGeometry()
const solid=new T.MeshLambertMaterial()
export function tree(add,x,y,z,n,size,angle,far=false){
 let color=rand()>.5?0xc1cfaa:0xe1ecdb
 if(!far)add(geos[n+'0'],materials[n],x,y,z,size,size,size,angle)
 else add(unit,solid,x,y+size,z,.1*size,2.1*size,.1*size,angle,0x413730)
 add(geos[n+'L'+(+far)],materials[n==='treeA'?'oak':'ash'],x,y,z,size,size,size,angle,color)
}
export function bank(parent,i){
 const near=group(parent),low=group(parent)
 const a=batch(near),b=batch(low,false)
 let randBetween=(a,b)=>a+rand()*(b-a)
 function plant(n,x,y,z,size,yaw=rand()*tau){a.add(geos[n+'0'],materials[n],x,y,z,size,size,size,yaw)}
 function shade(x,z,w,d){a.add(flat,ao,x,.009,z,w,d,1,0,0xffffff,-pi/2)}
 function grow(x,z,n,size,angle){
  tree(a.add,x,-.1,z,n,size,angle)
  tree(b.add,x,-.1,z,n,size,angle,true)
  shade(x,z,5,6)
 }
 for(let j=0;j<4;j++){
  const z=j*4-7.5
  grow(j%2?-9.62:-8.32,z,'treeA',randBetween(1.34,2.08),rand()*tau)
  grow(-10-rand()*3,z,'treeB',randBetween(1.62,2.7),rand()*tau)
  if(j%2===0)grow(-6.48,z+.86,'treeB',1.83+rand()*.42,-1.45)
  for(let k=0;k<4;k++){
   let x=-4.6-rand()*2.2,u=z+rand()*3.5
   plant(k%3?'fern':'weed',x,-.06,u,k%3?1+rand()*1.7:2.4+rand()*1.5)
   shade(x,u,1.8,2.3)
  }
 }
 for(let k=0;k<17;k++)plant('grass',-4.12-rand()*.55,-.03,rand()*16-8,1.35+rand()*1.6)
 for(let k=0;k<6;k++){
  let h=rand()*.64+.67
  a.add(geos['rock'+k%5],materials.rock,-5.22-rand()*1.4,-.14,rand()*16-8,h,h,h,k*3.47)
 }
 if(i%3===0){plant('bench',-4.17,.044,1.9,1.48,pi/2);shade(-4.18,1.9,2,3.8)}
 for(let j=0;j<10;j++){
  let z=rand()*16-8,x=4.43+rand()*1.34
  let k=(.32+rand()*.64)
  if(i%4===3)k+=.23
  a.add(geos['rock'+j%5],materials.rock,x,-.42,z,k,k,k,rand()*pi)
  if(j%2)plant('grass',4.23,-.085,z,1.5+rand()*2)
 }
 if(i%4===3||i%4===1){
  let z=i%4===1?-4:3
  grow(5.1,z,'treeB',1.95,1.43)
  for(let k=0;k<19;k++)plant(k%2?'fern':'weed',4.25+rand()*.91,.15,z+rand()*4-2,1.3+rand()*1.42)
  for(let k=0;k<5;k++)a.add(geos['rock'+k%5],materials.rock,4.7,-.34,z+rand()*2.5-1.25,.78,.85,.77,k)
 }
 a.done();b.done()
 return z=>{near.visible=z>-29;low.visible=!near.visible}
}
