import * as T from 'three'
import {rabbit,pi} from './model'
import {assets} from './nature'
import {city} from './world'
import {outdoor,names} from './light'
import {course} from './course'
const $=id=>document.getElementById(id)
async function start(){
 await Promise.all([assets(),document.fonts.ready])
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(51,1,.065,350)
 const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance',alpha:false})
 document.body.prepend(renderer.domElement)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 function resize(){
  let w=innerWidth,h=innerHeight;camera.aspect=w/h
  camera.fov=camera.aspect<.86?66:51;camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(2,devicePixelRatio,Math.sqrt(2150000/(w*h))))
  renderer.setSize(w,h);if(scene.children.length&&camera.position.y)light.draw()
 }
 resize();addEventListener('resize',resize)
 const light=outdoor(scene,renderer,camera),move=city(scene),hero=rabbit(scene),pal=rabbit(scene,'#526767','#92877d','#eeeecc'),friend=rabbit(scene,'#bd8338','#cbb9aa','#fffaaf')
 const run=new T.Group();scene.add(run)
 const {update,botJump}=course(run)
 let free=false,state='boot',district=0,best=0,mute=false,time=0,distance=0,coins=0,vx=0,spin=0,squat=0,toast=0,ac,speed=0
 const p={x:-.54,y:0,vy:0,tilt:0},held=new Set()
 try{best=Number(localStorage.hopBest)||0;district=Number(localStorage.hopSky)||0;mute=localStorage.hopMute==='true'}catch{}
 function save(){try{Object.assign(localStorage,{hopBest:best,hopSky:district,hopMute:mute})}catch{}}
 function beep(freq,duration=.13,delay=0,end=freq,volume=.075){
  if(!ac||mute)return
  const o=ac.createOscillator(),gain=ac.createGain(),t=ac.currentTime+delay
  o.type='triangle';o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+duration)
  gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.008);gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
  o.connect(gain);gain.connect(ac.destination);o.start(t);o.stop(t+duration)
 }
 let roll,filter
 function audio(){
  if(!ac&&window.AudioContext){
   ac=new AudioContext()
   const buf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),samples=buf.getChannelData(0)
   for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
   const source=ac.createBufferSource()
   source.buffer=buf;source.loop=true;source.start()
   filter=ac.createBiquadFilter();filter.type='lowpass';filter.frequency.value=350
   roll=ac.createGain();roll.gain.value=0;source.connect(filter);filter.connect(roll);roll.connect(ac.destination)
  }
  if(ac?.state==='suspended')ac.resume()
 }
 function soundOff(){if(roll)roll.gain.setTargetAtTime(0,ac.currentTime,.017)}
 function notice(txt){$('toast').innerText=txt;toast=1}
 function switchMode(){
  if(state==='boot'||state==='loading')return
  free=!free;run.visible=!free
  $('hud').classList.toggle('free',free)
  $('tour').title=free?'Заезд с препятствиями':'Свободный заезд'
  $('tour').setAttribute('aria-label',$('tour').title)
  reset();play()
 }
 $('tour').onclick=$('mode').onclick=switchMode
 function sync(){
  $('modeLabel').textContent=free?'Заезд с препятствиями':'Свободный заезд'
  $('loc').innerText=names[district];$('district').innerText=names[district]+' · '+(district+1)+'/12'
  $('sound').innerText=mute?'Звук выкл.':'Звук вкл.'
  $('gold').textContent=coins;$('dist').textContent=Math.floor(distance)
 }
 function reset(){
  Object.assign(p,{x:-.54,y:0,vy:0,tilt:0});distance=coins=spin=vx=squat=toast=speed=yaw=pitch=camPitch=camYaw=0;held.clear()
  state='idle';$('veil').hidden=true;$('hud').hidden=false;$('hint').hidden=false;sync()
 }
 function play(){
  audio();$('veil').hidden=true;$('hud').hidden=false;$('hint').hidden=true;state='go'
 }
 function pause(end=false){
  if(state==='loading'||state==='boot')return
  soundOff();state=end?'end':'pause';if(!free)best=Math.max(Math.floor(distance),best);save();held.clear()
  $('hud').hidden=true;$('veil').hidden=false
  $('title').textContent=end?'Заезд окончен':'Пауза'
  $('result').textContent=free?('Свободный заезд · '+Math.floor(distance)+' м'):Math.floor(distance)+' м   ·   Монеты '+coins+'   ·   Рекорд '+best+' м'
  $('resume').textContent=end?'Ещё заезд':distance?'Продолжить':'Поехали!'
  $('reset').hidden=end;sync()
 }
 function event(kind){
  if(state!=='go')return
  if(kind==='coin'){coins++;beep(875,.09);beep(1320,.21,.057)}
  if(kind==='boost'){p.vy=8.7;beep(190,.41,0,890);notice('BIG AIR!')}
  if(kind==='crash'){beep(190,.47,0,37,.23);pause(true)}
 }
 function act(id){
  if(state==='idle')play()
  if(state!=='go')return
  if(id==='right'||id==='left')held.add(id)
  if(id==='jump'&&p.y<.04){p.vy=8.35;beep(175,.19,0,540)}
  if(id==='spin'&&!spin&&(p.y<.17||p.vy>2.65)){
   if(p.y<.17)p.vy=8.06
   spin=.001;beep(278,.3,0,810)
  }
 }
 $('pause').onclick=$('place').onclick=()=>pause()
 $('sound').onclick=()=>{audio();mute=!mute;sync();save();beep(650)}
 $('reset').onclick=reset
 $('resume').onclick=()=>{if(state==='end')reset();play()}
 $('change').onclick=async e=>{
  if(state==='loading'||state==='boot')return
  const prev=state,rect=$('change').getBoundingClientRect(),next=(district+(e.clientX<rect.left+rect.width/2?11:1))%12
  state='loading';$('district').textContent='Загрузка…';$('resume').disabled=$('reset').disabled=true
  try{await light.set(next);district=next;light.draw();sync();save()}catch{$('district').textContent='Повторить загрузку'}
  state=prev;$('resume').disabled=$('reset').disabled=false
 }
 for(let b of document.querySelectorAll('.ctrl')){
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);act(b.id)}
  b.onlostpointercapture=()=>held.delete(b.id)
 }

 const keys={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'jump',Space:'jump',KeyX:'spin'}
 window.onkeydown=e=>{
  if(e.repeat)return
  if(e.code==='KeyF')switchMode()
  if(e.code==='Escape'||e.code==='KeyP'){if(state==='go'||state==='idle')pause();else if(state==='pause')play()}
  if(e.code==='Enter'&&(state==='pause'||state==='end')){$('resume').click();e.preventDefault();return}
  if(keys[e.code]&&(state==='go'||state==='idle')){e.preventDefault();act(keys[e.code])}
 }
 window.onkeyup=e=>held.delete(keys[e.code])
 window.onblur=()=>{if(state==='go')pause()}
 document.onvisibilitychange=()=>{if(document.hidden&&state==='go')pause()}
 await light.set(district);state='idle';sync()
 let pointer=null,yaw=0,pitch=0,camYaw=0,camPitch=0
 const canvas=renderer.domElement
 canvas.onpointerdown=e=>{
  if(state!=='idle'&&state!=='go')return
  canvas.setPointerCapture(e.pointerId)
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch}
 }
 canvas.onpointermove=e=>{
  if(e.pointerId!==pointer?.id)return
  yaw=T.MathUtils.clamp(pointer.yaw+(pointer.x-e.clientX)/innerWidth*2.7,-1.03,1.04)
  pitch=T.MathUtils.clamp(pointer.pitch+(e.clientY-pointer.y)/innerHeight*1.6,-.41,.63)
 }
 canvas.onpointerup=e=>{
  if(e.pointerId!==pointer?.id)return
  if(Math.abs(e.clientX-pointer.x)+Math.abs(e.clientY-pointer.y)<8){if(state==='idle')play();else act('jump')}
  pointer=null
 }
 canvas.onlostpointercapture=()=>pointer=null
 let last=performance.now()
 function frame(now){
  const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now
  if(state==='loading'||state==='pause'||state==='end'){return}
  time+=dt;toast-=dt
  $('toast').style.opacity=Math.min(1,toast*5)
  if(state==='go'){
   let steer=Number(held.has('right'))-Number(held.has('left'))
   vx+=(steer*6-vx)*(1-Math.exp(-dt*12))
   p.x=T.MathUtils.clamp(p.x+vx*dt,-3.22,3.22)
   if(Math.abs(p.x)>=3.22)vx=0
   speed=free?6.6:Math.min(17,9.3+distance*.013);distance+=speed*dt
   if(roll){
    roll.gain.setTargetAtTime(p.y>.08||mute?0:.13+.025*Math.cos(distance*9),ac.currentTime,.04)
    filter.frequency.value=200+speed*24+Math.sin(distance*2)*80
   }
   p.tilt*=Math.exp(-dt*6)
   p.vy-=20*dt;p.y+=p.vy*dt
   if(p.y<=0){if(p.vy<-3){squat=1;beep(113,.142,0,43,.16)}p.y=p.vy=0}
   if(spin>0){spin+=dt*1.98;if(spin>=1){spin=0;if(!free){coins+=3;notice('360 FLIP  +3');beep(1110,.2)}}}
   $('dist').textContent=Math.floor(distance);$('gold').textContent=coins
  }
  if(!free)update(distance,time,p,state==='go',event);move(distance,time);light.move(time,distance)
  squat=Math.max(0,squat-dt*4.4)
  hero.root.position.x=p.x;hero.pose(time,vx/6,p.y,spin,squat,p.tilt)
  pal.root.position.set(-2.31+.28*Math.sin(distance*.13),0,-6.3-1.3*Math.sin(distance*.17))
  pal.pose(time+.7,.15*Math.sin(time),free?0:botJump(pal.root.position.x,distance-pal.root.position.z),0)
  friend.root.position.set(-1.11+.53*Math.sin(distance*.12),0,-12.5+Math.sin(distance*.13)*1.37)
  friend.pose(time+.2,.16,free?0:botJump(friend.root.position.x,distance-friend.root.position.z),0)
  const portrait=camera.aspect<.86
  const follow=1-Math.exp(-dt*5.4)
  if(!pointer&&state==='go'&&!free){yaw*=Math.exp(-dt*2.3);pitch*=Math.exp(-dt*2.3)}
  camPitch+=(pitch-camPitch)*follow;camYaw+=(yaw-camYaw)*follow
  const intro=portrait?.12:.34,angle=camYaw+.08+intro*Math.exp(-distance*(free?.032:.26)),el=Math.max(.04,.31+camPitch+.08*Math.exp(-distance*.18)),r=portrait?4.36:4.89
  camera.position.set(p.x*.9-r*Math.sin(angle)*Math.cos(el),.82+p.y*.49+r*Math.sin(el),r*Math.cos(angle)*Math.cos(el))
  camera.position.x=T.MathUtils.clamp(camera.position.x,-3.27,3.45)
  const actual=Math.atan2(p.x*.9-camera.position.x,camera.position.z)
  camera.rotation.set(-el+.128+p.y*.033,-actual-(portrait?.02:.053)-.025*vx/6,-.014*vx/6,'YXZ')
  light.draw()
 }
 frame(last);$('loading').hidden=true;renderer.setAnimationLoop(frame)
}
start().catch(e=>{console.error(e);$('msg').textContent='Ошибка запуска. '+e.message})
