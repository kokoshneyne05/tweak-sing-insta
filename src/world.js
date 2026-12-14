import * as T from 'three'
import {pi,rand,tau,group,mesh,V,unit,texture,box,rod,cyl} from './model'
import {bank,batch,geos,images,materials,tree} from './nature'
const solid=new T.MeshPhongMaterial({shininess:27,specular:0x282522})
function cityGlass(cols,rows,bright){
 let map=texture(512,1024,(g,w,h)=>{
  g.fillStyle=bright?'#969993':'#4c5453';g.fillRect(0,0,w,h)
  let dx=w/cols,dy=h/rows
  for(let j=0;j<rows;j++){
   let l=rand()
   for(let i=0;i<cols;i++){
    let x=dx*i,y=dy*j
    let fill=rand()
    g.fillStyle=fill>.94?'#f0d7ac':'hsl(202 11% '+(26+rand()*19+l*12+(bright?19:0))+ '%)'
    g.fillRect(x+1,y+1,dx-2,dy*.86)
    g.fillStyle='#2529288a';g.fillRect(x,y,dx,dy*.14)
    if(rand()>.74){g.fillStyle='#c2bdb660';g.fillRect(x+2,y,dx-4,dy*rand()*.78)}
    g.fillStyle='#ecebea55';g.fillRect(x,y,1.3,dy)
   }
   if(j%13===0){g.fillStyle='#20272a';g.fillRect(0,dy*j,512,dy*.73)}
  }
 })
 return new T.MeshPhongMaterial({map,specular:0x333333,shininess:8})
}
function skyline(scene){
 const B=batch(scene,false),glass=[cityGlass(9,24,true),cityGlass(14,32,false),cityGlass(16,54,false),cityGlass(8,16,true)]
 function tower(x,z,w,h,style){
  let g=glass[style],c=style===0?0xc0beba:0x9ca5a6
  B.add(unit,g,x,h/2,z,w,h,w*.85,0,style===3?0xb9ac9c:0xe9ebee)
  B.add(unit,solid,x,h,z,w+.25,.38,w*.85+.25,0,c)
  B.add(unit,solid,x,h+.91,z,w*.65,2,w*.56,0,c)
  if(h>26){
   B.add(unit,solid,x+w*.14,h+3.1,z,.16,6.3,.16,0,0x646461)
   for(let s of [-1,1])B.add(unit,solid,x+s*w*.49,h/2,z,w*.028,h+1,w*.86,0,c)
   if(style===0||style===2)for(let k=0;k<4;k++)B.add(unit,solid,x+w*(k-1.5)/4,h/2,z+w*.43,.21,h,.18,0,c)
  }
 }
 for(let i=0;i<33;i++)tower(i*6-44,-102-rand()*45,6+rand()*10,7+rand()**2*24,i%4)
 for(let i=0;i<16;i++)tower(95+rand()*30,37-9*i,8+rand()*8,8+rand()**2*23,i%4)
 for(let i=0;i<21;i++)tower(-27-rand()*9,30-8*i,14,9+rand()*22,i%4)
 tower(17,-92,9,38,2);tower(26,-103,10,24,0);tower(36,-114,7,32,1);tower(-7,-95,11,30,0)
 tower(86,-31,10,26,0);tower(91,-14,9,33,1)
 B.add(unit,solid,33,.12,-86,207,1.2,12,0,0x586153)
 B.add(unit,solid,84,-.25,0,13,2.4,205,0,0x4c4a45)
 for(let i=0;i<70;i++){
  let h=1+rand()*1.7
  tree(B.add,i<40?-14+i*2.7:82+rand()*3,.23,i<40?-82-rand()*4:25-(i-40)*3.9,'treeA',h,i,true)
 }
 // Small wooded spit and exposed shoreline stones
 for(let k=0;k<27;k++){
  const x=29+rand()*16,z=-13+rand()*16
  B.add(geos['rock'+k%5],materials.rock,x,-.49,z,2.52,1.8,2.7,k)
  if(k%2===0)tree(B.add,x,.29,z,k%4?'treeB':'treeA',1.55+rand()*.98,k,k%4===0)
  B.add(geos.fern0,materials.fern,x-1,.21,z,2.87,2.75,2.89,k)
 }
 B.done()
 // Pedestrian bridge spanning the inlet
 let bridge=group(scene,0,0,-66)
 const iron='#3c4246',cable='#6d7476',stone='#837f75'
 box(bridge,stone,39,5.8,0,118,.72,6)
 box(bridge,iron,39,5.48,2.96,118,.43,.28)
 for(let i=0;i<4;i++){let x=i*27-3
  box(bridge,stone,x,2,0,1.16,7,5)
  box(bridge,stone,x,0,0,2.8,1.5,6)
  box(bridge,iron,x,10,2.4,.74,15,.68).rotation.z=-.16
  for(let k=0;k<7;k++)rod(bridge,cable,[x+1.1,17,2.4],[x+2+k*3.35,6.13,2.4],.045)
 }
 bridge.traverse(o=>o.castShadow=false)
 return bridge
}
function park(scene){
 const B=batch(scene)
 // Narrow coping and pavement joints, all moving at ground speed
 for(let s of [-1,1]){
  for(let i=0;i<40;i++){
   let z=15-3*i
   B.add(unit,materials.cement,s*3.865,-.291,z,.27,.68,2.99,0,0xb0a99b)
   B.add(unit,materials.stones,s*3.592,-.106,z,.31,.217,3)
  }
 }
 B.done()
 return d=>{for(let obj of scene.children)if(obj.isInstancedMesh&&obj.castShadow)obj.position.z=d%3}
}
function detail(root,i){
 let B=batch(root)
 const m=materials.cement
 // Timber mooring posts with galvanized collars
 for(let j=0;j<4;j++){
  const z=j*4-7
  if((j+2*i)%5===0)continue
  let h=.48+rand()*.13
  B.add(unit,m,4.01,h/2-.4,z,.15,h+.8,.15,0,0x39362f)
  B.add(unit,solid,4.01,h-.04,z,.16,.049,.16,0,0xacaaa2)
 }
 // Weathered pedestrian lights
 let x=-3.97
 B.add(unit,solid,x,2.55,-4,.108,5.1,.108,0,0x2a2a27)
 B.add(unit,solid,x,.45,-4,.22,.9,.22,0,0x333634)
 B.add(unit,solid,x+.48,5.09,-4,1.09,.092,.259,0,0x222528)
 B.add(unit,solid,x+.49,5.032,-4,.9,.038,.208,0,0xfff0ce)
 B.done()
}
function riverLife(scene){
 const birds=[]
 const wing=new T.BufferGeometry()
 wing.setAttribute('position',new T.Float32BufferAttribute([0,0,-.055,0,0,.054,.25,.095,-.055,.25,.095,.023,.55,.105,.067,.4,.118,-.011],3))
 wing.setIndex([0,1,2,2,1,3,2,3,5,3,4,5]);wing.computeVertexNormals()
 let m=new T.MeshLambertMaterial({color:'#aaa99d',side:T.DoubleSide})
 for(let i=0;i<5;i++){
  const g=group(scene),w=[]
  mesh(g,new T.SphereGeometry(1,8,6),m,0,0,0,.051,.041,.138)
  for(let s of [-1,1])w.push(mesh(g,wing,m,0,0,0,s,1,1))
  birds.push([g,w])
 }
 const tram=group(scene)
 for(let i=0;i<3;i++){
  box(tram,'#d7d2c2',i*6,7.27,0,5.93,2.1,2.34)
  box(tram,'#526467',i*6,7.53,0,5.97,1.02,2.37)
  box(tram,'#935039',i*6,6.65,0,5.97,.23,2.37)
  for(let j=0;j<5;j++)box(tram,'#dbd6ca',i*6+j-2,7.53,1.19,.08,1.01,.012)
 }
 tram.traverse(o=>o.castShadow=false)
 return (t,z)=>{
  tram.position.set(82-(t*7+27)%130,0,z)
  birds.forEach(([g,w],i)=>{
   const a=t*.22+i*.187
   g.position.set(14+Math.sin(a)*9+i*1.72,2.04+Math.cos(a*1.6)+i*.35,-16+Math.cos(a)*12-i*2.7)
   g.rotation.y=a-pi/2;g.rotation.z=-.12*Math.cos(a*2)
   let wave=.4*Math.sin(t*7+i)*Math.max(0,Math.sin(t*1.7+i))-.15
   w[0].rotation.z=-wave;w[1].rotation.z=wave
  })
 }
}
function litter(root){
 const B=batch(root,false)
 const g=new T.OctahedronGeometry(1)
 for(let i=0;i<95;i++){
  let z=rand()*16-8,x=(rand()<.66?-1:1)*(3.58-Math.pow(rand(),3)*2.8)
  let c=[0x483524,0x765633,0x5e572e,0x6a4621,0x3e3924][i%5]
  B.add(g,solid,x,.01,z,.014+rand()*.028,.005,.044+rand()*.054,rand()*tau,c)
 }
 B.done()
}

export function city(scene){
 const bridge=skyline(scene),life=riverLife(scene)
 let follow=park(scene)
 let blocks=[]
 for(let i=0;i<8;i++){
  let root=group(scene)
  let lod=bank(root,i)
  detail(root,i);litter(root)
  blocks.push({root,lod})
 }
 return (d,t)=>{
  follow(d)
  bridge.position.z=-66+Math.sin(d*.007)*6
  life(t,bridge.position.z)
  blocks.forEach(({root,lod},i)=>{
   const z=((d-16*i+128+105)%128)-105;root.position.z=z
   root.visible=z<19&&z>-97;lod(z)
  })
 }
}
