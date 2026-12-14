import * as T from 'three'
import {unit,plane,pi,tube,texture,rand,group,mesh} from './model'
import {materials,geos,batch} from './nature'
import {cityGlass} from './world'
import {train,railPass,deckHeight} from './rail'

const metal=new T.MeshPhongMaterial({shininess:40,specular:0x555454})
const neon=new T.MeshBasicMaterial()
const ink=0x20262d,beige=0xaba39a
const ice=new T.Color(.09,2.4,3.8),rose=new T.Color(4,.07,.53),amber=new T.Color(4,1.43,.2)
const brands=['ARCADE','METRO','RAMEN','VINYL','KIOSK','NOVA','SK8','STUDIO']
function signAtlas(){
 return brands.map((name,i)=>{
  const map=texture(512,144,g=>{
   const c=['#ff366e','#5afaff','#ffae45'][i%3]
   g.fillStyle='#101523';g.fillRect(0,0,512,144)
   g.strokeStyle=c;g.lineWidth=3;g.strokeRect(7,7,498,130)
   g.fillStyle=c;g.shadowColor=c;g.shadowBlur=15
   g.textBaseline='middle';g.textAlign='center'
   g.font='900 100px sans-serif';g.fillText(name,256,78,474)
  })
  return new T.MeshBasicMaterial({map,color:new T.Color(2.4,2.4,2.4)})
 })
}
function facade(){
 const map=texture(1024,1024,(g,w,h)=>{
  g.fillStyle='#2c323b';g.fillRect(0,0,w,h)
  for(let i=0;i<8;i++)for(let j=0;j<10;j++){
   let x=i*128,y=j*102
   g.fillStyle=['#35404c','#354454','#121e29','#17202a','#eeb77e','#506779'][Math.floor(rand()*6)]
   g.fillRect(x+5,y+5,119,84)
   g.fillStyle='#0e1c2699';g.fillRect(x+63,y,4,91);g.fillRect(x+5,y+54,119,4)
   if(rand()<.6)for(let k=0;k<6;k++)g.fillRect(x+7,y+6+k*5,115,2)
   g.fillStyle='#8c8a83';g.fillRect(x,y+94,128,3)
  }
 })
 return new T.MeshPhongMaterial({map,emissiveMap:map,emissive:0x544943,specular:0x76838a})
}
export function metro(parent){
 const frames=[],signs=signAtlas(),offices=facade(),glass=cityGlass(12,26,false)
 const convoy=train(parent,true)
 const backdrop=batch(parent,false)
 for(let i=0;i<26;i++){
  const h=12+rand()*53
  backdrop.add(unit,i%2?glass:offices,-60+rand()*120,h*.5,-108-rand()*23,8+rand()*7,h,11)
 }
 for(let s of [-1,1])for(let i=0;i<12;i++){
  const h=22+rand()*33
  backdrop.add(unit,glass,s*(24+rand()*13),h*.5,12-11*i,14,h,11)
 }
 backdrop.done()
 for(let n=0;n<6;n++){
  const root=group(parent),B=batch(root),add=B.add
  const block=(x,y,z,w,h,d,c,mat=metal,roll=0)=>add(unit,mat,x,y,z,w,h,d,0,c,0,roll)
  const beam=(x,y,z,w,h,d,c)=>block(x,y,z,w,h,d,c,neon)
  const strip=n%2===0?ice:rose
  // Elevated railway, rails, concrete piers, girders and maintenance railings.
  const h=deckHeight
  block(7.2,h-.32,0,4,.42,24,0x998e88,materials.cement)
  for(let s of [-1,1]){
   block(7.2+s*.99,h-.065,0,.104,.13,24,0x6a6561)
   block(7.2+s*1.94,h-.51,0,.16,.9,24,0x424e53)
   block(7.2+s*1.95,h+.31,0,.05,.058,24,0x3c4041)
   beam(7.2+s*2.03,h-.76,0,.038,.057,24,ice)
  }
  for(let j=0;j<12;j++)block(5.25,h+.04,-11+j*2,.056,.55,.06,0x484848)
  block(9.14,h+1.79,-7,.14,4.01,.12,ink)
  block(7.97,h+3.72,-7,2.45,.12,.1,ink)
  block(7.2,h+3.5,-7,.083,.46,.083,ink)
  block(7.2,h+3.27,0,.028,.028,24,ink)
  for(let z of [-8,4]){
   block(7.21,(h-.68)/2,z,.86,h-.68,1.28,beige,materials.cement)
   block(7.21,h-.94,z,3.83,.61,1.46,beige,materials.cement)
   block(7.21,.39,z,1.32,.81,1.75,0x3d4142)
   for(let s of [-1,1])block(7.2+s*.96,h-1.6,z,.31,1.76,.56,0x5b6362,metal,-s*.75)
  }
  for(let s of [-1,1]){
   const edge=s<0?-5.75:10.1
   block(s*8,-.25,0,8.68,.64,24,0xaaa19b,materials.cement)
   block(s*3.71,.077,0,.14,.164,24,0xe3aa49)
   for(let j=0;j<3;j++){
    const z=8-j*8,k=(n*3+j+(s<0?0:4))%8,H=13+rand()*22
    const light=[rose,ice,amber][k%3]
    block(edge+s*4.3,H/2,z,8,H,7.99,k%2?0xd4cdc2:0xb8c3d3,offices)
    block(edge+s*.21,2.25,z,.58,4.55,7.94,ink)
    block(edge-.11*s,1.36,z,.11,2.4,7.68,0x688594,glass)
    for(let i=-3;i<=3;i++)block(edge-.2*s,1.44,z+i*1.19,.084,2.64,.072,ink)
    block(edge-s*.32,3.01,z,.86,.27,7.98,0x393e47)
    beam(edge-s*.76,3.09,z,.056,.091,7.72,light)
    add(plane,signs[k],edge-.12*s,3.86,z,5.55,1.26,1,-s*pi/2)
    for(let l=0;l<3;l++){
     const y=5+l*3.28
     block(edge-s*.17,y,z,1.11,.16,7.95,0x6f6c68)
     block(edge-s*.68,y+.67,z,.04,.05,7.9,ink)
     for(let q=-3;q<=3;q++)block(edge-s*.68,y+.33,z+q,.031,.67,.04,ink)
    }
    block(edge-s*.59,6.45,z+2.7,1.72,3.24,.19,ink)
    add(plane,signs[(k+3)%8],edge-.59*s,6.45,z+2.81,3.08,.96,1,0,0xffffff,0,pi/2)
    for(let l of [-1,1])beam(edge-s*.59+l*.79,6.45,z+2.81,.036,3.2,.04,light)
    // Lanterns and striped shop fronts face the street.
    if(s===-1){
     for(let l=-2;l<=2;l++){
      let zz=z+l*1.33
      block(-5.28,2.67,zz,.07,.68,.07,ink)
      add(tube,neon,-5.28,2.26,zz,.154,.41,.154,0,k%2?amber:rose)
      block(-5.28,2.046,zz,.22,.038,.22,ink)
     }
     if(j===0)add(geos.bench0,materials.bench,-4.47,.07,z,1.51,1.51,1.51,pi/2)
    }
   }
  }
  for(let j=0;j<8;j++){
   const z=j*3-10.5
   block(4.21,.58,z,.098,1.17,.102,ink)
   beam(4.21,1.15,z,.14,.105,.14,amber)
  }
  for(let h of [.46,.99])block(4.21,h,0,.068,.061,24,ink)
  // Repeating pedestrian bridges and illuminated gates above the course.
  if(n%2===0){
   block(.42,9.1,-7,14,.62,3.38,0x535761)
   block(.42,10.48,-7,14,2.19,3.28,0x99a6ba,glass)
   beam(.42,8.79,-5.31,13.8,.11,.08,rose)
   block(-.04,9.55,-5.28,6.5,1.48,.21,ink)
   add(plane,signs[n===2?0:1],0,9.55,-5.14,6,1.37,1)
  }else{
   for(let s of [-1,1])block(s*4.39,3.37,-7,.16,6.75,.22,ink)
   block(0,6.63,-7,8.95,.49,.33,ink)
   beam(0,6.55,-6.8,8.76,.112,.05,strip)
   for(let s of [-1,1])beam(s*4.36,3.37,-6.85,.074,6.54,.05,strip)
  }
  B.done()
  frames.push(root)
 }
 return (d,t)=>{
  frames.forEach((g,i)=>{g.position.z=(d-i*24+260)%144-116;g.visible=g.position.z<22})
  return railPass(convoy,t,d,true)
 }
}
