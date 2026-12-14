import * as T from 'three'
import {pi,mesh,plane,V} from './model'
import {images,clock} from './nature'
export const names=['Речной парк','Утренний бриз','Золотой час','Полдень','Ветер с залива','После дождя','Вечерний парк','Розовый закат','Последний луч','Сумерки','Лунная бухта','Млечный Путь']
const sunVec=new V(.91,.42,-1).normalize()
const groundVS=`
varying vec3 world;
void main(){
 world=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const mirrorCode=`
uniform sampler2D reflection;
uniform mat4 mirrorVP;
uniform float time,distanceRun,day;
uniform vec3 sunlight,air;
varying vec3 world;
vec3 reflectAt(vec3 pt, vec2 offset){
 vec4 proj=mirrorVP*vec4(pt,1.);
 vec2 uv=proj.xy/proj.w*.5+.5+offset;
 return texture2D(reflection,clamp(uv,.002,.998)).rgb;
}
`
export function outdoor(scene,renderer,camera){
 let mirror=new T.PerspectiveCamera(),vp=new T.Matrix4(),rt=new T.WebGLRenderTarget(640,360,{type:T.HalfFloatType})
 let haze=new T.Color('#d6dfe0')
 const shared={time:clock,distanceRun:{value:0},air:{value:haze},sunlight:{value:sunVec},day:{value:1},reflection:{value:rt.texture},mirrorVP:{value:vp}}
 let skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{...shared,pano:{value:null}},vertexShader:groundVS,fragmentShader:`
 uniform sampler2D pano;
 uniform vec3 sunlight,air;
 uniform float day;
 varying vec3 world;
 void main(){
 vec3 d=normalize(world-cameraPosition);
 float alt=asin(max(.001,d.y));
 vec2 uv=vec2(.6+(atan(d.x,-d.z)-.74)/6.2831853,.5+alt*.31831);
 vec3 c=texture2D(pano,uv).rgb;
 float luma=dot(c,vec3(.21,.72,.07));
 c=mix(c,vec3(luma)*vec3(.8,1.,1.24),day*.53);
 c=c*1.35+.098*day;
 c=mix(air*.85,c,smoothstep(.0,.32,d.y)*.87+.13);
 float glow=max(.0,dot(d,sunlight));
 c+=vec3(1.,.876,.73)*(.91*pow(glow,12.)+1.23*pow(glow,88.)+30.*pow(glow,5000.))*day;
 gl_FragColor=vec4(c,1.);
 }`})
 let sky=mesh(scene,new T.SphereGeometry(290,48,32),skyMat);sky.castShadow=false;sky.renderOrder=10
 // Mirror the same camera for the water and rain film. Wave slopes break up the reflection.
 let water=new T.ShaderMaterial({uniforms:{...shared,waves:{value:images.ripple},riverbed:{value:images.stones}},vertexShader:groundVS,fragmentShader:mirrorCode+`
 uniform sampler2D waves,riverbed;
 vec3 ripple(vec2 p){
  vec3 n=texture2D(waves,p*.027+vec2(time*.013,-time*.006)).xyz;
  n+=texture2D(waves,p.yx*.068+vec2(time*.007,time*.013)).xyz;
  n+=texture2D(waves,p*.176+vec2(-time*.021,.003*time)).xyz*.35;
  return n-vec3(1.175);
 }
 void main(){
  vec3 eye=cameraPosition-world;
  float dist=length(eye);
  eye/=dist;
  vec2 p=world.xz-vec2(0.,distanceRun);
  vec3 slopes=ripple(p);
  vec3 normal=normalize(vec3(slopes.x*.69,1.,slopes.y*.72));
  float facing=clamp(dot(normal,eye),0.,1.);
  float reflectionAmount=.026+.67*pow(1.-facing,5.1);
  vec3 reflected=reflectAt(world,normal.xz*(.09+1.18/max(3.,dist)));
  vec2 bedUv=(p+normal.xz*1.39)*.26;
  float shelf=1.-smoothstep(3.5,10.,world.x+1.2*sin(p.y*.82));
  float groundLuma=texture2D(riverbed,bedUv).r;
  vec3 deep=vec3(.007,.027,.019);
  vec3 bed=mix(deep,vec3(.056,.116,.048)*(.27+4.4*groundLuma),shelf);
  float caustics=1.-abs(slopes.x+slopes.y);
  bed+=pow(max(0.,caustics),24.)*.01*shelf;
  vec3 col=mix(bed*(day+.065),reflected*vec3(.58,.68,.59),reflectionAmount);
  vec3 halfway=normalize(sunlight+eye);
  float spec=max(dot(halfway,normal),0.);
  float flash=(pow(spec,107.)*.094+pow(spec,1310.)*18.)*smoothstep(.0,.13,facing+.06);
  col+=flash*vec3(1.,.942,.83)*day;
  col=mix(col,air*.79,1.-exp(-dist*dist*.000062));
  gl_FragColor=vec4(col,1.);
 }`})
 let sea=mesh(scene,plane,water,65,-.255,-20,125,225,1);sea.rotation.x=-pi/2;sea.castShadow=false
 const roadMat=new T.MeshPhongMaterial({normalMap:images['tar-n'],shininess:27,specular:0x111314})
 roadMat.normalScale.set(.39,.39)
 roadMat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,shared,{slabs:{value:images.slab},slabN:{value:images['slab-n']},wetNoise:{value:images.cement}})
  s.vertexShader='varying vec3 world;\n'+s.vertexShader.replace('#include <project_vertex>',`
  world=(modelMatrix*vec4(position,1.)).xyz;
  #include <project_vertex>`)
  s.fragmentShader=mirrorCode+'uniform sampler2D slabs,slabN,wetNoise;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 p=vec2(world.x,world.z-distanceRun);
   float margin=smoothstep(2.94,2.96,abs(world.x));
   vec2 uv=p/3.5;
   vec3 slab=texture2D(slabs,uv).rgb;
   vec3 n=mix(texture2D(normalMap,vNormalMapUv).rgb,texture2D(slabN,uv).rgb,margin)*2.-1.;
   float grit=dot(diffuseColor.rgb,vec3(.3,.57,.13));
   vec3 base=mix(diffuseColor.rgb,slab,margin);
   float lightness=texture2D(wetNoise,uv*.5).r;
   float wet=smoothstep(.075,.145,lightness+.2*grit-.02*n.x);
   float paint=step(abs(abs(p.x)-2.87),.028)*smoothstep(.051,.17,grit+.035*n.y);
   vec3 direct=outgoingLight/(diffuseColor.rgb+.003);
   base=mix(base,vec3(.55,.48,.3),paint*.84);
   float border=smoothstep(2.4,3.98,abs(p.x));
   base*=1.-border*.46;
   vec3 eye=normalize(cameraPosition-world);
   vec3 r=reflectAt(world,n.xy*(.004+.016*(1.-wet)));
   float fresnel=pow(1.-abs(eye.y),3.8);
   float f=(.018+.187*fresnel)*(.08+.92*wet);
   vec3 norm=normalize(vec3(n.x*.22,1.,n.y*.22));
   float sparkle=pow(clamp(dot(norm,normalize(eye+sunlight)),0.,1.),300.)*wet;
   outgoingLight=mix(base*direct*(1.03-wet*.51),r,f)+vec3(1.,.84,.61)*sparkle*day*1.15;
   #include <opaque_fragment>`)
 }
 let road=mesh(scene,plane,roadMat,-5.7,0,-41,18.48,118,1);road.rotation.x=-pi/2;road.castShadow=false
 let sun=new T.DirectionalLight('#fff1d2',3.6),hemi=new T.HemisphereLight('#cfdeeb','#a9a698',1.23)
 sun.target.position.set(0,0,-5);sun.position.copy(sunVec).multiplyScalar(38).add(sun.target.position);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-14,right:14,top:15,bottom:-11,near:1,far:69});sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.023;sun.shadow.bias=-.00016
 scene.add(sun,sun.target,hemi)
 scene.fog=new T.FogExp2('#c7d5da',.0095)
 const loader=new T.TextureLoader()
 async function get(name){
  let tex=await loader.loadAsync(name+'.jpg')
  if(HD&&tex.image.width>4096){
   let c=document.createElement('canvas');c.width=4096;c.height=2048
   c.getContext('2d').drawImage(tex.image,0,0,c.width,c.height);tex.image=c
  }
  tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;return tex
 }
 async function set(i){
  let day=[1,.98,.69,1,1,.97,.88,.53,.73,.32,.16,.08][i]
  let sky=await get('sky'+i),ground=await get('road'+i)
  skyMat.uniforms.pano.value?.dispose();roadMat.map?.dispose()
  skyMat.uniforms.pano.value=sky;shared.day.value=day
  ground.repeat.set(18.48/6,118/6);ground.anisotropy=8;roadMat.map=ground
  roadMat.normalMap.repeat.copy(ground.repeat)
  roadMat.color.setScalar([.85,1.2,.56,1,.57,.99,.69,1.14,1.38,1.26,1.55,1.25][i])
  sun.intensity=4*day+.24;hemi.intensity=.54+day*.73
  hemi.color.set(day<.5?'#909dff':'#cbdcf1');sun.color.set(day>.9?'#fff1d5':day>.3?'#ffbf95':'#9bc7ff')
  scene.fog.color.set(day>.9?'#c3d2d7':day>.6?'#ebbb98':day>.3?'#bc8f99':'#273144')
  haze.copy(scene.fog.color)
 }
 // HDR scene target with a broad highlight halo and filmic curve
 const half=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')
 if(!half)rt.texture.type=T.UnsignedByteType
 const buffer=new T.WebGLRenderTarget(1,1,{type:half?T.HalfFloatType:T.UnsignedByteType,samples:2,generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter})
 const screen=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,.1,10)
 lens.position.z=1
 const grade=new T.ShaderMaterial({uniforms:{frame:{value:buffer.texture}},depthTest:false,depthWrite:false,vertexShader:`
 varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy*2.,0.,1.);}
 `,fragmentShader:`
 varying vec2 v;uniform sampler2D frame;
 void main(){
  vec3 x=texture2D(frame,v).rgb;
  vec3 blur=textureLod(frame,v,3.).rgb;
  vec3 mist=textureLod(frame,v,5.).rgb;
  x+=max(vec3(0.),blur-.62)*.085+max(vec3(0.),mist-.54)*.15;
  float vign=dot(v-.5,v-.5);
  x*=1.14-.92*vign;
  x=mix(vec3(dot(vec3(.222,.708,.07),x)),x,.83);
  x=x*(2.18*x+.21)/(x*(2.01*x+.72)+.184);
  x+=vec3(.005,.007,.012);
  float dust=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  gl_FragColor=vec4(x+(dust-.5)*.009,1.);
  #include <colorspace_fragment>
 }`})
 mesh(screen,plane,grade)
 let size=new T.Vector2(),look=new V(),up=new V()
 function draw(){
  renderer.getDrawingBufferSize(size)
  if(buffer.width!==size.x||buffer.height!==size.y){
   buffer.setSize(size.x,size.y)
   rt.setSize(Math.ceil(size.x*.46),Math.ceil(size.y*.46))
  }
  mirror.copy(camera);mirror.position.y=-camera.position.y-.28
  camera.getWorldDirection(look);look.y*=-1
  up.set(0,1,0).applyQuaternion(camera.quaternion);up.y*=-1;mirror.up.copy(up)
  mirror.lookAt(look.add(mirror.position));mirror.updateMatrixWorld()
  vp.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
  road.visible=sea.visible=false
  renderer.setRenderTarget(rt);renderer.render(scene,mirror)
  road.visible=sea.visible=true
  renderer.shadowMap.autoUpdate=false
  renderer.setRenderTarget(buffer);renderer.render(scene,camera)
  renderer.shadowMap.autoUpdate=true
  renderer.setRenderTarget(null);renderer.render(screen,lens)
 }
 return {draw,set,move(t,d){clock.value=t;shared.distanceRun.value=d;roadMat.map.offset.y=roadMat.normalMap.offset.y=d/6}}
}
