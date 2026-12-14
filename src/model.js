import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
export const pi=Math.PI, tau=pi*2, V=T.Vector3
// Combine rigid parts that move together to keep draw calls low on phones.
const coat=new T.MeshPhongMaterial({vertexColors:true,specular:0x151221,shininess:12})
coat.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
 float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
 float fuzz=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 outgoingLight*=mix(.91,1.03,fuzz)*(.83+normal.y*.29);
 outgoingLight+=vec3(1.,.8,.57)*edge*.15*clamp(normal.x+normal.y+.2,0.,1.);
 #include <opaque_fragment>`)
}
function bake(p){
 let geos=[]
 for(let child of [...p.children]){
  if(child.isGroup){bake(child);continue}
  if(!child.isMesh||child.material.transparent||child.material.vertexColors)continue
  let geo=child.geometry.index?child.geometry.toNonIndexed():child.geometry.clone()
  child.updateMatrix();geo.applyMatrix4(child.matrix)
  let a=new Float32Array(geo.attributes.position.count*3)
  for(let i=0;i<a.length;i+=3)child.material.color.toArray(a,i)
  geo.setAttribute('color',new T.BufferAttribute(a,3))
  geos.push(geo);p.remove(child)
 }
 if(geos.length)mesh(p,mergeGeometries(geos),coat)
}
let seed=1003
export function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
export function texture(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
export function group(p,x=0,y=0,z=0){const g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
export const unit=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,16,12),tube=new T.CylinderGeometry(1,1,1,16),plane=new T.PlaneGeometry()
const mats={}
export function mat(c){
 if(c.isMaterial)return c
 return mats[c]??=new T.MeshPhongMaterial({color:c,shininess:13,specular:0x151422})
}
export function mesh(p,g,c,x=0,y=0,z=0,w=1,h=1,d=1){
 const o=new T.Mesh(g,mat(c));p.add(o);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=o.receiveShadow=true;return o
}
export const box=(p,...v)=>mesh(p,unit,...v),ball=(p,...v)=>mesh(p,sphere,...v),cyl=(p,...v)=>mesh(p,tube,...v)
export function rod(p,c,a,b,r){
 let v=new V(...a),d=new V(...b).sub(v),o=cyl(p,c,...v.addScaledVector(d,.5).toArray(),r,d.length(),r)
 o.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize());return o
}
const dark='#151714',white='#dfdbd1',pink='#ae4c1b'
export const shadowMap=texture(128,128,g=>{let gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'#0e061ee6');gr.addColorStop(.45,'#0c082574');gr.addColorStop(1,'#13072900');g.fillStyle=gr;g.fillRect(0,0,128,128)})
export function flatShadow(p,x,y,z,w,d){
 let o=mesh(p,plane,new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false}),x,y,z,w,d,1);o.rotation.x=-pi/2;o.castShadow=o.receiveShadow=false;return o
}
const logo=texture(256,256,g=>{
 g.fillStyle='white';g.translate(128,151)
 for(let s of [-1,1]){g.beginPath();g.ellipse(s*30,-62,19,66,s*.26,0,tau);g.fill()}
 g.beginPath();g.ellipse(0,11,71,55,0,0,tau);g.fill()
 g.globalCompositeOperation='destination-out';g.lineWidth=10;g.lineCap='round'
 for(let s of [-1,1]){g.beginPath();g.moveTo(-39,10+s*11);g.lineTo(-17,10-s*11);g.stroke()}
 g.beginPath();g.ellipse(30,10,9,15,0,0,tau);g.fill()
})
function rounded(p,c,x,y,z,w,h,d,r){return mesh(p,new RoundedBoxGeometry(w,h,d,2,r),c,x,y,z)}
const hide=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:8,specular:0x222019})
// Short guard hairs follow the ellipsoid surface and taper towards the tips.
function pelt(p,c,x,y,z,w,h,d,count,len,ear=false){
 const base=new T.Color(c),geo=new T.SphereGeometry(1,32,28)
 const color=[],pos=[],normals=[],fibers=[]
 function shade(r,t){
  const k=ear?.78+.23*t-.68*T.MathUtils.smoothstep(t,.53,.993):.75+.23*t
  return base.clone().multiplyScalar(k*(.87+.28*r))
 }
 let attr=geo.attributes.position
 for(let i=0;i<attr.count;i++){
  const t=attr.getY(i)
  let a=shade(rand(),t)
  color.push(a.r,a.g,a.b)
  if(ear)attr.setX(i,attr.getX(i)*(1+t*.21))
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(color,3))
 geo.computeVertexNormals()
 let coat=mesh(p,geo,hide,x,y,z,w,h,d)
 for(let i=0;i<count;i++){
  let t=rand()*2-1,theta=rand()*tau,r=Math.sqrt(1-t*t)
  let ax=r*Math.sin(theta),az=r*Math.cos(theta)
  const center=new V(ax*w*(ear?1+t*.21:1),t*h,az*d),n=new V(ax/w,t/h,az/d).normalize()
  let v=new V().randomDirection(),side=new V().crossVectors(n,v).normalize().multiplyScalar(.0022+rand()*.0016)
  let root=center.clone().addScaledVector(n,-.002)
  let tip=center.clone().addScaledVector(n,len*(.32+.54*rand())).addScaledVector(v,len*.32)
  tip.y+=len*(ear?.7:-.6)
  let a=shade(rand(),t).multiplyScalar(.65+rand()*.81)
  for(let q of [root.clone().sub(side),root.add(side),tip]){
   pos.push(q.x,q.y,q.z);normals.push(n.x,n.y,n.z);fibers.push(a.r,a.g,a.b)
  }
 }
 const tufts=new T.BufferGeometry()
 for(let [name,v] of [['position',pos],['color',fibers],['normal',normals]])tufts.setAttribute(name,new T.Float32BufferAttribute(v,3))
 let fuzz=mesh(p,tufts,hide,x,y,z);fuzz.castShadow=false
 return coat
}
function garment(p,c,x,y,z,w,h,d,folds){
 let g=new T.SphereGeometry(1,36,32),points=g.attributes.position
 for(let i=0;i<points.count;i++){
  let u=points.getX(i),v=points.getY(i),b=points.getZ(i)
  let crease=.024*Math.sin(folds*v+3*u+2*b)+.01*Math.sin(folds*1.63*v+7*u)
  points.setXYZ(i,u*(1+crease),v+.025*u,b*(1+crease))
 }
 g.computeVertexNormals();return mesh(p,g,c,x,y,z,w,h,d)
}

export function rabbit(scene,color=pink,fur=white,accent='#d7caaa'){
 let root=group(scene),body=group(root),head=group(body,0,1.04,-.073),deck=group(root,0,.115,0)
 let ears=[],arms=[]
 const edge='#b97c42',jean='#232726',hero=color===pink
 rounded(deck,edge,0,0,0,.31,.043,1.08,.021)
 rounded(deck,dark,0,.021,0,.31,.017,1.07,.008)
 for(let s of [-1,1]){
  const tip=group(deck,0,.032,.543*s);tip.rotation.x=-s*.32
  ball(tip,edge,0,0,0,.155,.023,.163)
  ball(tip,dark,0,.018,0,.155,.021,.163)
  ball(tip,jean,0,-.013,0,.152,.019,.16)
  const z=s*.389
  box(deck,'#a4a4b7',0,-.044,z,.24,.055,.052)
  for(let k of [-1,1]){
   cyl(deck,accent,k*.14,-.064,z,.055,.056,.055).rotation.z=pi/2
   cyl(deck,dark,k*.171,-.064,z,.023,.008,.023).rotation.z=pi/2
  }
  let foot=group(root,0,.157,s*.25);foot.rotation.y=-1.38+s*.22
  rounded(foot,white,0,.024,0,.161,.051,.326,.025)
  rounded(foot,dark,0,.087,.012,.16,.13,.297,.06)
  rounded(foot,white,0,.071,-.1,.16,.077,.131,.036)
  rounded(foot,color,0,.117,.086,.165,.086,.128,.03)
  for(let k of [-1,1])box(foot,white,.081*k,.09,.014,.009,.022,.14).rotation.x=.32
  for(let k=0;k<3;k++)box(foot,white,0,.144-k*.006,-.022-k*.024,.106,.011,.014)
  const knee=[-.106,.399,s*.26]
  rod(body,white,[0,.25,s*.25],knee,.071)
  for(let t=0;t<2;t++)cyl(body,color,-.054+t*.017,.337-t*.026,s*.254,.074,.014,.074).rotation.z=.62
  rod(body,jean,[.035,.535,s*.086],knee,.113)
  ball(body,jean,...knee,.114,.11,.11)
 }
 ball(body,jean,.019,.508,0,.195,.16,.22)
 garment(body,color,.005,.709,-.014,.231,.318,.218,16)
 garment(body,color,0,.563,0,.235,.13,.224,8)
 cyl(body,jean,0,.512,0,.207,.051,.211)
 pelt(body,fur,.123,.477,.212,.092,.101,.1,hero?2100:230,.019)
 for(let s of [-1,1]){
  const a=group(body,s*.179,.819,-.021+s*.04);arms.push(a)
  garment(a,color,s*.07,-.091,0,.101,.167,.112,10).rotation.z=s*.48
  garment(a,color,s*.169,-.194,.006,.149,.106,.106,9).rotation.z=-s*.59
  cyl(a,jean,s*.25,-.248,0,.076,.085,.076).rotation.z=s*1.04
  rounded(a,jean,s*.124,-.112,.084,.085,.043,.039,.01).rotation.z=s*.44
  ball(a,fur,s*.305,-.283,.005,.093,.076,.085)
  ball(a,fur,s*.291,-.307,-.064,.041,.045,.045)
 }
 // Daypack, seams, compression straps and stitched badge
 const fabric='#212728',trim='#433e35'
 rounded(body,fabric,0,.733,.191,.339,.349,.202,.084)
 rounded(body,trim,0,.731,.231,.31,.334,.136,.066)
 rounded(body,'#262e2e',0,.727,.246,.297,.321,.125,.061)
 rounded(body,fabric,0,.656,.283,.302,.138,.101,.035)
 rounded(body,'#443a2d',0,.657,.32,.282,.012,.038,.006)
 for(let s of [-1,1]){
  rod(body,jean,[s*.132,.855,.235],[s*.227,.86,-.057],.033)
  rod(body,jean,[s*.121,.64,.235],[s*.211,.59,-.04],.029)
  rounded(body,jean,s*.116,.76,.299,.037,.27,.034,.013)
  rounded(body,'#a2977e',s*.116,.735,.317,.046,.039,.019,.005)
  rounded(body,dark,s*.116,.736,.328,.032,.021,.005,.002)
 }
 const patch=mesh(body,plane,new T.MeshLambertMaterial({map:logo,color:'#efe7c5',transparent:true,depthWrite:false}),0,.798,.315,.117,.117,1)
 patch.castShadow=false
 garment(body,color,0,.897,.037,.262,.111,.214,9)
 garment(body,color,0,.927,.047,.264,.098,.214,8)
 pelt(head,fur,0,.097,0,.251,.238,.256,hero?11000:850,.016)
 for(let s of [-1,1]){
  let e=group(head,s*.109,.283,.02);ears.push(e)
  pelt(e,fur,0,.215,0,.081,.311,.061,hero?2400:280,.009,true)

  ball(e,'#c4928a',0,.245,-.04,.059,.209,.029)
  ball(head,fur,s*.138,.025,-.091,.118,.098,.144)
  ball(head,fur,s*.07,.048,-.26,.105,.077,.064)
  ball(head,dark,s*.157,.121,-.191,.029,.041,.036)
  ball(head,white,s*.157,.14,-.222,.008,.01,.008)
  for(let k=0;k<3;k++)ball(head,fur,s*(.196-k*.013),.028-k*.023,.063,.067,.024,.036).rotation.z=s*(.38-k*.27)
  for(let k=0;k<3;k++)cyl(head,[dark,color,dark][k],s*(.239+.024*k),.119,.005,.12-k*.012,.04,.12-k*.012).rotation.z=pi/2
  cyl(head,accent,s*.308,.119,.005,.053,.008,.053).rotation.z=pi/2
  cyl(head,dark,s*.314,.119,.005,.038,.008,.038).rotation.z=pi/2
 }
 ball(head,'#e87286',0,.069,-.322,.033,.021,.016)
 let band=mesh(head,new T.TorusGeometry(.249,.02,10,48,pi),dark,0,.109,.081);band.scale.y=.877
 bake(root);let shadow=flatShadow(scene,0,.019,0,1.38,1.85)
 return {root,body,deck,shadow,pose(t,lean,y,spin,squat=0,tilt=0){
  shadow.position.set(root.position.x,.019,root.position.z);shadow.material.opacity=Math.max(.22,1-y*.45)
  root.position.y=y;root.rotation.y=-.12-lean*.32+spin*tau
  deck.rotation.set(tilt-.14*Math.sin(spin*pi*2),0,spin*tau)
  body.position.y=Math.sin(t*5)*.009-squat*.09+Math.sin(spin*pi)*.17
  body.rotation.z=-lean*.244;body.rotation.y=-.27
  head.rotation.y=.35+Math.sin(t*1.9)*.135;head.rotation.x=.06+Math.sin(t*3)*.035
  ears.forEach((e,i)=>{const s=i*2-1;e.rotation.z=-s*(.24+.07*Math.sin(t*4+i))+lean*.13;e.rotation.x=.4+.16*Math.sin(t*5+i)+.1*y
  arms[i].rotation.z=s*(.16+.1*Math.sin(t*3+i)+Math.min(.83,y*.57))+.25*lean})
 }}
}
