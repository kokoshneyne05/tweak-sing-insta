import * as T from 'three'
import {group,mesh,plane,box,texture,pi} from './model'

export function finishGate(scene){
 const gate=group(scene)
 const checker=texture(1024,128,(g,w,h)=>{
  g.fillStyle='#192128';g.fillRect(0,0,w,h)
  g.fillStyle='#f9edce'
  for(let i=0;i<32;i++)for(let j=0;j<4;j++)if((i+j)%2===0)g.fillRect(i*32,j*32,32,32)
 })
 const banner=texture(1024,128,(g,w,h)=>{
  g.drawImage(checker.image,0,0)
  g.fillStyle='#112127';g.fillRect(250,0,w-500,h)
  g.fillStyle='#ffda8b';g.textAlign='center';g.textBaseline='middle'
  g.font='900 89px system-ui';g.fillText('Ф И Н И Ш',w/2,58,450)
 })
 const glow=new T.MeshBasicMaterial({color:new T.Color(3,1.9,.45)})
 for(const side of [-1,1]){
  box(gate,0x243644,3.54*side,2.52,0,.19,5.04,.23)
  box(gate,glow,3.54*side,2.39,.12,.064,4.76,.05)
 }
 box(gate,0x132727,0,4.96,0,7.37,1,.32)
 mesh(gate,plane,new T.MeshBasicMaterial({map:banner}),0,4.96,.171,7.23,.9,1)
 mesh(gate,plane,new T.MeshBasicMaterial({map:checker}),0,.015,0,7.04,.88,1).rotation.x=-pi/2
 gate.visible=false
 return gate
}

// Interpolate inside the physics step so a close finish isn't decided by frame rate.
export function crossing(t,dt,before,after,finish){
 if(before>=finish||after<finish)return Infinity
 return t+dt*(finish-before)/(after-before)
}
export const seconds=t=>t.toFixed(2).replace('.',',')+' с'
