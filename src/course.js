import * as T from 'three'
import {materials,geos} from './nature'
import {pi,tau,group,mesh,plane,texture,flatShadow,box,cyl} from './model'
const yellow=new T.MeshPhongMaterial({color:'#ad7638',specular:'#ffcf56',emissive:'#5c3614',shininess:27}),rim=new T.MeshPhongMaterial({color:'#ecc885',emissive:'#8b652e'}),starMat=new T.MeshPhongMaterial({color:'#ffe5a0',emissive:'#a77833'})
let shape=new T.Shape()
for(let i=0;i<10;i++){
 const a=i*pi/5,r=i%2?.103:.202
 shape[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)
}
shape.closePath()
const star=new T.ExtrudeGeometry(shape,{depth:.014,bevelThickness:.004,bevelSize:.004,bevelSegments:1}),ring=new T.TorusGeometry(.244,.023,8,36)
const glow=new T.SpriteMaterial({map:texture(128,128,g=>{let gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'#ffb100fa');gr.addColorStop(.52,'#ff8b009a');gr.addColorStop(1,'#ff9b0000');g.fillStyle=gr;g.fillRect(0,0,128,128)}),blending:T.AdditiveBlending,depthWrite:false})
function coin(g){
 const badge=group(g)
 cyl(badge,yellow,0,0,0,.273,.095,.273).rotation.x=pi/2
 for(let s of [-1,1]){
  mesh(badge,ring,rim,0,0,s*.044)
  mesh(badge,star,starMat,0,0,s*.057)
 }
 let aura=new T.Sprite(glow);aura.scale.setScalar(.85);aura.material.opacity=.116;badge.scale.setScalar(.65);g.add(aura)
 flatShadow(g,0,-.635,0,.94,.54)
 return badge
}
const dark='#383733',orange='#aa5032'
const stripes=new T.MeshLambertMaterial({map:texture(512,128,(g)=>{
 g.fillStyle='#bd5125';g.fillRect(0,0,512,128);g.fillStyle='#e2d6c6';g.transform(1,0,-.53,1,0,0)
 for(let i=0;i<6;i++)g.fillRect(i*102,0,51,128)
})})
const rampTex=new T.MeshLambertMaterial({map:texture(512,768,g=>{
 g.fillStyle='#49473f';g.fillRect(0,0,512,768)
 for(let i=0;i<24;i++){g.fillStyle='#57554c';g.fillRect(0,i*32,512,2)}
 for(let j=0;j<3;j++){
  g.beginPath();g.strokeStyle=['#d7c797','#b78d47','#a67837'][j];g.lineWidth=32
  g.moveTo(110,262+j*171);g.lineTo(256,144+j*171);g.lineTo(402,262+j*171);g.stroke()
 }
 for(let i=0;i<18000;i++){
  g.fillStyle=Math.random()>.5?'#15120f2d':'#fff9e414'
  g.fillRect(Math.random()*512,Math.random()*768,2,Math.random()*11)
 }
})})
function ramp(g){
 let a=Math.atan(1.05/3.6)
 box(g,dark,0,.45,-1.62,2.2,.89,.34)
 let top=group(g,0,.495,0);top.rotation.x=a
 box(top,dark,0,-.064,0,2.22,.13,3.75)
 mesh(top,plane,rampTex,0,.005,0,2.14,3.75,1).rotation.x=-pi/2
 for(let s of [-1,1])box(top,'#bda364',s*1.05,.01,0,.123,.082,3.75)
 flatShadow(g,0,.02,0,3.5,5)
}
function barrier(g){
 mesh(g,geos.wall0,materials.wall,0,0,0,1.33,.87,1)
 box(g,stripes,0,.718,.173,2.048,.239,.05)
 flatShadow(g,0,.02,0,3.8,1.54)
}
export function course(scene,metro=false){
 const sequence=metro?[1,2,1,0,2,0,1,2,0,1]:[2,1,0,2,0,1,2,0]
 const spacing=metro?28:30,length=sequence.length*spacing
 const objects=[]
 function botJump(x,d){
  let y=0
  for(const o of objects){
   if(o.kind==='coin'||Math.abs(o.x-x)>1.5)continue
   const gap=(d-o.z+1.5*length)%length-length*.5
   y=Math.max(y,(o.kind==='ramp'?1.68:1.39)*(1-(gap/4.7)**2))
  }
  return y
 }
 // Each map has a different obstacle circuit. z is measured forward from the starting line.
 function make(kind,x,z,h=0){
  let g=group(scene),badge=({coin,ramp,barrier})[kind](g)
  objects.push({kind,x,z,h,g,badge,lap:-9})
 }
 const lanes=[0,-2.36,2.36]
 for(let i=0;i<sequence.length;i++){
  const z=spacing*i,r=sequence[i],b=(r+(metro&&i%2===0?2:1))%3
  for(let k=0;k<6;k++)make('coin',lanes[r]*(.42+k*.116),z+3.9+k*2.08,k==5?.24:0)
  make('ramp',lanes[r],z+16)
  make('barrier',lanes[b],z+19)
  for(let k=0;k<4;k++)make('coin',lanes[r],z+17.6+k*2.44,1+1.23*Math.sin(pi*k/4))
  make('barrier',lanes[3-r-b],z+spacing-3)
 }
 return {length,botJump,reset(){for(const o of objects)o.lap=-9},update(d,time,player,active,hit,sprint=false){
  for(let o of objects){
   let lap=Math.floor((d+length-12-o.z)/length),ahead=o.z+length*lap-d
   let {g,kind,x,h}=o
   if(o.lap!==lap||!active&&d===0){o.lap=lap;o.gone=false}
   // Retire missed pickups behind the player before they cross the chase camera.
   g.visible=(!sprint||lap===0)&&lap>=0&&!o.gone&&ahead>(kind==='coin'?-.94:-3.8)&&ahead<(kind==='coin'?45:77)
   if(!g.visible)continue
   g.position.set(x,0,-ahead)
   if(kind==='coin'){
    o.badge.position.y=.065*Math.sin(time*3+o.z)
    g.position.y=.66+h;o.badge.rotation.y=Math.sin(time*2.7+o.z*.3)*.48
    g.children[2].visible=h===0
   }
   if(!active)continue
   const gap=Math.abs(x-player.x)
   if(kind==='coin'&&Math.abs(ahead)<.62&&gap<.81&&Math.abs(player.y-h)<1.17){
    g.visible=false;o.gone=true;hit('coin')
   }
   if(kind==='barrier'&&Math.abs(ahead)<.42&&gap<1.18&&player.y<.95){o.gone=true;g.visible=false;hit('crash')}
   if(kind==='ramp'&&ahead<1.8&&ahead>=-1.8&&gap<1.17&&player.vy<=0){
    let height=(1.8-ahead)*1.05/3.6
    if(player.y<=height+.21){player.y=height;player.vy=0;player.tilt=.28
    if(ahead<-.92){hit('boost')}}
   }
  }
 }
}}
