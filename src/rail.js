import * as T from 'three'
import {group,unit,tube,pi} from './model'
import {batch} from './nature'

// Local +X runs from the leading cab to the rear. Both lines use the
// same carriage dimensions so axle clicks follow the visible bogies.
export const carLength=8.6,deckHeight=2.86
export const axles=[-3.24,-2.16,2.16,3.24]
const paint=new T.MeshPhongMaterial({shininess:48,specular:0x626568})
const panes=new T.MeshBasicMaterial()
const frontLight=new T.Color(7,6,4)
const lineLight=new T.Color(.04,1.87,1.48)
export function train(parent,local=false){
 const root=group(parent),B=batch(root,false)
 const trim=local?0x14aaa8:0xb53623
 const block=(x,y,z,w,h,d,c,lit=false)=>B.add(unit,lit?panes:paint,x,y,z,w,h,d,0,c)
 for(let i=0;i<4;i++){
  const x=i*carLength
  block(x,1.58,0,8.35,2.26,2.52,0xcacdd0)
  block(x,2.76,0,8.08,.16,2.38,0x697478)
  block(x,2.96,0,4,.27,1.77,0x71777a)
  block(x,.49,0,8.13,.37,2.27,0x242931)
  block(x,1.02,0,8.39,.34,2.55,trim)
  if(local)block(x,1.22,0,8.35,.057,2.553,lineLight,true)
  block(x,1.91,0,8.395,1.04,2.56,0x1d2c37)
  if(i)block(x-4.3,1.53,0,.42,2,2.28,0x272d32)
  for(const s of [-1,1]){
   for(let j=0;j<7;j++){
    const door=j===1||j===5
    let pos=x+(j-3)*1.12
    if(door)block(pos,1.55,1.284*s,1.05,2.08,.04,trim)
    block(pos,1.94,1.31*s,door?.76:.95,.82,.035,(j+i)%3?0xffdda1:0x8aacb6,true)
    block(pos,2.29,1.332*s,door?.76:.95,.075,.025,0xfffcde,true)
    if(door)block(pos,1.56,1.346*s,.047,2,.021,0x2d3b3e)
    else{
     block(pos+.23,1.86,1.34*s,.041,.73,.02,0x33404b)
     if((i+j)%3===1){
      block(pos-.11,1.61,1.34*s,.38,.16,.02,0x344452)
      B.add(tube,paint,pos-.11,1.76,1.34*s,.114,.028,.114,0,0x344452,pi/2)
     }
    }
   }
   for(let a of axles)B.add(tube,paint,x+a,.34,1.06*s,.313,.27,.313,0,0x25282c,pi/2)
  }
 }
 for(const s of [-1,1]){
  block(-4.221,.96,s*.9,.066,.19,.4,frontLight,true)
  block(-4.22,1.89,s*.55,.058,.89,1.04,0x172b3b)
  block(-4.25,2.21,s*.55,.015,.066,1,0x547084,true)
  block(3*carLength+4.22,.96,s*.9,.066,.19,.4,0xff4a31,true)
 }
 block(-4.24,2.52,0,.07,.29,1.4,0x142331)
 for(let i=0;i<5;i++)block(-4.28,2.53,-.42+.2*i,.04,.109,i%2?.15:.09,0xff8627,true)
 block(-4.24,.63,0,.09,.19,2.03,0x1e2d38)
 B.done()
 return root
}

export function railPass(root,t,d,local,z=-66){
 // The metro heads towards the skater. Its apparent velocity includes
 // the travelled distance. The river train crosses a fixed distant bridge.
 const travel=local?13*t+d:9*t
 const head=local?93-((travel+38)%198):60-(travel%140)
 const center=head+1.5*carLength
 root.rotation.y=local?pi/2:0
 root.position.set(local?7.2:head,local?deckHeight:6.16,local?-head:z)
 const x=local?7.2:center,depth=local?-center:z
 const gain=local?Math.max(0,1-Math.abs(center)/61):Math.min(1,Math.max(0,(67-Math.abs(center))/30))
 return {local,x,z:depth,head,gain,travel:local?13*t:9*t}
}
