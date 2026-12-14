import * as T from 'three'
import {rabbit} from './model'
import {assets} from './nature'
import {city} from './world'
import {metro} from './metro'
import {outdoor,names} from './light'
import {course} from './course'
import {controls} from './controls'
import {newDrive,driveStep,gestureDrive} from './motion'
import {tiltControl} from './tilt'
import {finishGate,crossing,seconds} from './sprint'
import {Sound} from './audio'

const $=id=>document.getElementById(id)
const clamp=T.MathUtils.clamp
const places=['Речной парк','Неоновый квартал']
const clockText=h=>[Math.floor(h),Math.floor(h*60)%60].map(n=>String(n).padStart(2,'0')).join(':')

async function start(){
 await Promise.all([assets(),document.fonts.ready])
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(51,1,.065,350)
 const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance',alpha:false})
 const canvas=renderer.domElement
 document.body.prepend(canvas)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 let free=false,state='boot',district=0,best=0,mute=false,time=0,distance=0,coins=0,vx=0,spin=0,squat=0,toast=0
 let gyro=false,sensitivity=1,gyroError=""
 let map=0,swipe=false,auto=true,hour=15,elapsed=0,target=null
 let yaw=0,pitch=0,camYaw=0,camPitch=0
 let drive=newDrive()
 const p={x:-.54,y:0,vy:0,tilt:0}
 try{
  best=Number(localStorage.hopBest)||0
  district=clamp(Math.trunc(Number(localStorage.hopSky)||0),0,names.length-1)
  mute=localStorage.hopMute==='true'
  gyro=localStorage.hopGyro==='true'
  sensitivity=clamp(parseInt(localStorage.hopSensitivity??'1',10)||0,0,2)
  swipe=!gyro&&localStorage.hopSwipe==='true'
  map=Number(localStorage.hopMap==='1')
  auto=localStorage.hopCycle===undefined?district===0:localStorage.hopCycle==='true'
 }catch{}
 function save(){
  try{Object.assign(localStorage,{hopBest:best,hopSky:district,hopMute:mute,hopSwipe:swipe,hopGyro:gyro,hopSensitivity:sensitivity,hopMap:map,hopCycle:auto})}catch{}
 }
 const tilt=tiltControl({
  status:(message,value)=>{
   if($('veil').hidden)return
   label('balance',message)
   $('cursor').style.left=(50+46*value)+'%'
  },
  failed:message=>{
   gyro=false;gyroError=message
   save();sync()
   if($('veil').hidden)notice('Гироскоп недоступен · включены кнопки')
  }
 })
 tilt.setLevel(sensitivity)
 const sound=new Sound()
 sound.mute(mute)
 const light=outdoor(scene,renderer,camera)
 function resize(){
  let w=innerWidth,h=innerHeight;camera.aspect=w/h
  camera.fov=camera.aspect<.86?66:51;camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(2,devicePixelRatio,Math.sqrt(2150000/(w*h))))
  renderer.setSize(w,h)
  if(state==='pause'||state==='end')light.draw()
 }
 resize();addEventListener('resize',resize)
 const maps=[],gate=finishGate(scene),records=[0,0]
 let sprint=false,penalty=0,finishTimes=[]
 try{
  for(const i of [0,1])records[i]=Number(localStorage['hopTime'+i])||0
 }catch{}
 let current
 function selectMap(i){
  if(!maps[i]){
   const world=new T.Group(),run=new T.Group()
   scene.add(world,run)
   maps[i]={world,run,move:(i?metro:city)(world),track:course(run,i===1)}
  }
  map=i;current=maps[i]
  for(const entry of maps){
   if(!entry)continue
   entry.world.visible=entry===current
   entry.run.visible=entry===current&&!free
  }
  light.map(i)
 }
 selectMap(map)
 const hero=rabbit(scene),pal=rabbit(scene,'#526767','#92877d','#eeeecc'),friend=rabbit(scene,'#bd8338','#cbb9aa','#fffaaf')
 const rivals=[pal,friend]
 function notice(txt){$('toast').innerText=txt;toast=1.1}
 function sync(){
  $('hud').classList.toggle('free',free)
  $('hud').classList.toggle('swipe',swipe)
  $('hud').classList.toggle('gyro',gyro)
  $('gyroPanel').hidden=!gyro
  $('gyroError').hidden=!gyroError
  label('gyroError',gyroError)
  label('sensitivity','Чувств. '+['низкая','средняя','высокая'][sensitivity])
  $('modeLabel').textContent=free?'Бесконечный':'Свободный заезд'
  $('sprint').textContent=sprint?'Бесконечный':'Спринт · '+current.track.length+' м'
  $('lap').hidden=!sprint
  $('loc').innerText=places[map]
  $('district').innerText=auto?'Авто · '+clockText(hour):names[district]+' · '+(district+1)+'/12'
  for(const [id,on] of Object.entries({sound:!mute,cycle:auto,buttons:!swipe&&!gyro,swipes:swipe,gyro,river:map===0,neon:map===1})){
   $(id).setAttribute('aria-pressed',String(on))
  }
  $('hint').textContent=gyro?'Наклоняй телефон · Тап для старта':swipe?'Свайп для движения · Тап для прыжка':'Коснись, чтобы ехать'
  $('guide').textContent=gyro?'Наклоняй телефон влево и вправо.\nТап — прыжок, два тапа — трюк. ↑ Турбо · ↓ Тормоз.':(swipe?
   '← →  Сменить полосу\n↑  Турбо · ↓  Тормоз\nТап — прыжок, два тапа — трюк.\nПосле свайпа удерживай палец для длинного разгона или торможения.':
   'Стрелки для поворота, ↑ для прыжка, ↻ для трюка.\nУдерживай молнию для разгона или двойную стрелку для торможения.')+
   '\nВеди по значку глаза для обзора.'
  $('clock').hidden=!auto
  hud()
 }
 function label(id,value){
  const node=$(id),text=String(value)
  if(node.textContent!==text)node.textContent=text
 }
 function hud(){
  if(sprint){
   label('seconds',seconds(elapsed));label('remaining',Math.max(0,Math.ceil(current.track.length-distance))+' м')
   $('progress').style.transform='scaleX('+Math.min(1,distance/current.track.length)+')'
  }
  label('gold',coins);label('dist',Math.floor(distance))
  label('kmh',Math.round(drive.speed*3.6))
  label('placeNo',drive.place)
  if(auto)label('clock',clockText(hour))
  $('charge').style.strokeDashoffset=String(100*(1-drive.charge))
  label('boostLabel',drive.locked?Math.round(drive.charge*100)+'%':'Турбо')
  $('turbo').classList.toggle('active',drive.boosting)
  $('turbo').classList.toggle('empty',drive.locked)
  $('brake').classList.toggle('active',drive.braking)
 }
 function center(){yaw=pitch=0}
 function clearInput(){
  input.clear();center();drive.pulse=drive.slow=0;target=null
 }
 function reset(){
  Object.assign(p,{x:-.54,y:0,vy:0,tilt:0})
  distance=coins=spin=vx=squat=toast=time=elapsed=camPitch=camYaw=0
  drive=newDrive();hour=map?19.5:15
  penalty=0;finishTimes=[Infinity,Infinity];gate.visible=false
  if(sprint){drive.rivals=[0,0];drive.place=1;p.x=0}
  clearInput();current.track.reset();current.run.visible=!free
  state='idle';$('veil').hidden=true;$('hud').hidden=false;$('hint').hidden=false
  $('toast').style.opacity=0
  sync()
 }
 function play(){
  sound.unlock()
  if(gyro)tilt.start()
  $('veil').hidden=true;$('hud').hidden=false;$('hint').hidden=true;state='go'
 }
 function begin(){
  if(state!=='idle')return false
  play();return true
 }
 function switchMode(){
  if(state==='boot'||state==='loading')return
  free=!free;sprint=false;reset();play()
 }
 function pause(end=false){
  if(state==='loading'||state==='boot')return
  sound.quiet();clearInput()
  state=end?'end':'pause';if(!free&&!sprint)best=Math.max(Math.floor(distance),best);save()
  $('hud').hidden=true;$('veil').hidden=false
  $('title').textContent=end?'Заезд окончен':'Пауза'
  $('result').textContent=(free?'Свободный заезд · ':'')+Math.floor(distance)+' м'+(free?'':'  ·  Монеты '+coins+'  ·  Рекорд '+best+' м')
  if(sprint){
   $('title').textContent=end?'Финиш · '+drive.place+'-е место':'Спринт · '+current.track.length+' м'
   $('result').textContent=seconds(elapsed)+(records[map]?' · Рекорд '+seconds(records[map]):'')+' · Монеты '+coins
  }
  $('resume').textContent=end?'Ещё заезд':distance?'Продолжить':'Поехали!'
  $('reset').hidden=end;sync()
  if(gyro)tilt.start()
 }
 function event(kind){
  if(state!=='go')return
  if(kind==='coin'){coins++;sound.tone(875,.09);sound.tone(1320,.21,.057)}
  if(kind==='boost'){p.vy=8.7;sound.knock(false,.55);notice('BIG AIR!')}
  if(kind==='crash'){
   sound.tone(190,.47,0,37,.23)
   if(!sprint){pause(true);return}
   penalty=.75;drive.speed=2;drive.pulse=0;squat=1;notice('Столкновение')
  }
 }
 function act(id){
  begin()
  if(state!=='go')return
  if(id==='jump'&&p.y<.04&&p.vy<=0){p.vy=8.35;sound.knock(false,.78)}
  if((id==='spin'||id==='combo')&&!spin&&(p.y<.17||p.vy>2.65||(id==='combo'&&p.vy>1.3))){
   if(p.y<.17&&p.vy<=0)p.vy=8.06
   spin=.001;sound.tone(278,.3,0,810)
  }
 }
 const input=controls(canvas,{
  playing:()=>state==='go'||state==='idle',swipes:()=>swipe||gyro,begin,action:act,
  pan:(dx,dy)=>{yaw=clamp(yaw+dx,-1.03,1.04);pitch=clamp(pitch+dy,-.41,.63)},
  center,pulse:(id,gesture)=>{
   if(gesture)gestureDrive(drive,id)
   else if(id==='brake')drive.pulse=0
   else drive.slow=0
  },
  steer:sign=>{if(gyro)return;target=clamp(Math.round((target??p.x)/2.36)+sign,-1,1)*2.36},
  switched:look=>{if(look)notice('Обзор · глаз для выхода')}
 })
 $('mode').onclick=switchMode
 $('sprint').onclick=()=>{sprint=!sprint;free=false;reset();play()}
 $('pause').onclick=$('place').onclick=()=>pause()
 $('sound').onclick=()=>{sound.unlock();mute=!mute;sound.mute(mute);sync();save();sound.tone(650)}
 $('reset').onclick=reset
 $('resume').onclick=()=>{if(state==='end')reset();play()}
 for(const [id,n] of [['river',0],['neon',1]])$(id).onclick=()=>{
  if(map===n)return
  selectMap(n);save();reset();pause()
  $('result').textContent=places[map]+' · Новый заезд'
  frame(performance.now(),true)
 }
 for(const id of ['buttons','swipes','gyro'])$(id).onclick=()=>{
  gyroError=''
  gyro=id==='gyro';swipe=id==='swipes'
  clearInput();save();sync()
  if(gyro)tilt.start()
  else tilt.stop()
 }
 $('calibrate').onclick=tilt.calibrate
 $('sensitivity').onclick=()=>{
  sensitivity=(sensitivity+1)%3
  tilt.setLevel(sensitivity);save();sync()
 }
 $('cycle').onclick=()=>{
  auto=!auto;light.cycle(auto?hour:-1);save();sync();light.draw()
 }
 $('change').onclick=async e=>{
  if(state==='loading'||state==='boot')return
  const prev=state,rect=$('change').getBoundingClientRect(),next=(district+(e.clientX<rect.left+rect.width/2?11:1))%names.length
  state='loading';$('district').textContent='Загрузка…'
  const buttons=document.querySelectorAll('#panel button')
  buttons.forEach(b=>b.disabled=true)
  try{
   await light.set(next);district=next;auto=false;light.cycle(-1);light.draw();sync();save()
  }catch{$('district').textContent='Повторить загрузку'}
  state=prev;buttons.forEach(b=>b.disabled=false)
 }
 const keys={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'jump',Space:'jump',KeyX:'spin',KeyW:'turbo',ShiftLeft:'turbo',ShiftRight:'turbo',KeyS:'brake',ArrowDown:'brake'}
 window.onkeydown=e=>{
  if(e.repeat||state==='boot'||state==='loading')return
  if(e.code==='KeyF')switchMode()
  if(e.code==='Escape'||e.code==='KeyP'){if(state==='go'||state==='idle')pause();else if(state==='pause')play()}
  if(e.code==='Enter'&&(state==='pause'||state==='end')){$('resume').click();e.preventDefault();return}
  if(keys[e.code]&&(state==='go'||state==='idle')){
   e.preventDefault();input.key(e.code,keys[e.code]);act(keys[e.code])
  }
 }
 window.onkeyup=e=>input.key(e.code,null)
 window.onblur=()=>{if(state==='go')pause()}
 document.onvisibilitychange=()=>{if(document.hidden&&state==='go')pause()}
 await light.set(district)
 reset()
 if(gyro&&window.Capacitor?.Plugins?.HopMotion)tilt.start()
 function physics(dt){
  const steer=Number(input.down('right'))-Number(input.down('left'))||(gyro?tilt.steer():0)
  if(steer)target=null
  if(target!==null){
   const delta=target-p.x,step=Math.sign(delta)*Math.min(Math.abs(delta),dt*8.6)
   p.x+=step
   vx+=(clamp(delta*13,-6,6)-vx)*(1-Math.exp(-dt*17))
  }else{
   vx+=(steer*6-vx)*(1-Math.exp(-dt*12))
   p.x=clamp(p.x+vx*dt,-3.22,3.22)
   if(Math.abs(p.x)>=3.22)vx=0
  }
  const oldPlace=drive.place,previous=distance
  const first=drive.rivals[0],second=drive.rivals[1]
  penalty=Math.max(0,penalty-dt)
  distance=driveStep(drive,dt,distance,free,!penalty&&input.down('turbo'),input.down('brake'),elapsed,penalty)
  if(sprint){
   const finish=current.track.length
   for(let i=0;i<2;i++)if(!Number.isFinite(finishTimes[i])){
    finishTimes[i]=crossing(elapsed,dt,i?second:first,drive.rivals[i],finish)
   }
   if(distance>=finish){
    elapsed=crossing(elapsed,dt,previous,distance,finish)
    distance=finish;drive.place=1+finishTimes.filter(t=>t<elapsed).length
    records[map]=Math.min(records[map]||Infinity,elapsed)
    try{localStorage['hopTime'+map]=records[map]}catch{}
    for(const [i,n] of [440,554,659,880].entries())sound.tone(n,.34,i*.095)
    pause(true);return
   }
  }
  elapsed+=dt
  if(auto)hour=(hour+dt*.2)%24
  if(drive.place<oldPlace)notice(drive.place+'-е место')
  p.tilt*=Math.exp(-dt*6)
  p.vy-=20*dt;p.y+=p.vy*dt
  if(p.y<=0){if(p.vy<-3){squat=1;sound.knock(false,.94)}p.y=p.vy=0}
  if(spin>0){spin+=dt*1.98;if(spin>=1){spin=0;if(!free){coins+=3;notice('360 FLIP  +3');sound.tone(1110,.2)}}}
  if(!free)current.track.update(distance,time,p,true,event,sprint)
 }
 function poseRivals(){
  for(let i=0;i<2;i++){
   const bot=rivals[i],d=drive.rivals[i],depth=distance-d
   let x=i?(sprint?2.16:-1.11)+.53*Math.sin(d*.12):-2.31+.28*Math.sin(d*.13)
   const gap=x-p.x
   if(Math.abs(gap)<1.07&&Math.abs(depth)<4.5){
    const side=p.x<-2?1:p.x>2?-1:gap<0?-1:1
    x=T.MathUtils.lerp(x,p.x+side*1.1,1-T.MathUtils.smoothstep(Math.abs(depth),.65,4.5))
   }
   bot.root.visible=bot.shadow.visible=depth<2.1&&depth>-83
   bot.root.position.set(x,0,depth)
   bot.pose(time+i*.4,.13*Math.sin(time+i),free?0:current.track.botJump(x,d),0)
  }
 }
 let last=performance.now()
 function frame(now,preview=false){
  const dt=preview===true?0:Math.max(0,Math.min(.08,(now-last)/1000));last=now
  if(preview!==true&&state!=='go'&&state!=='idle')return
  time+=dt;toast-=dt
  $('toast').style.opacity=clamp(toast*5,0,1)
  if(state==='go'){
   // Resolve brief contacts even at full boost on slower displays.
   const steps=Math.ceil(dt*60)
   for(let i=0;i<steps&&state==='go';i++)physics(dt/steps)
  }else if(!free)current.track.update(distance,time,p,false,event,sprint)
  gate.visible=sprint&&current.track.length-distance<80
  if(gate.visible)gate.position.z=distance-current.track.length
  light.move(time,distance);light.cycle(auto?hour:-1)
  const pass=current.move(distance,elapsed,light.brightness)
  squat=Math.max(0,squat-dt*4.4)
  hero.root.position.x=p.x;hero.pose(time,vx/6,p.y,spin,squat+(drive.braking?.45:0),p.tilt)
  poseRivals()
  const portrait=camera.aspect<.86
  const follow=1-Math.exp(-dt*5.4)
  if(!input.looking()&&state==='go'&&!free){yaw*=Math.exp(-dt*2.3);pitch*=Math.exp(-dt*2.3)}
  camPitch+=(pitch-camPitch)*follow;camYaw+=(yaw-camYaw)*follow
  const intro=map?(portrait?0:.1):(portrait?.12:.34),angle=camYaw+.08+intro*Math.exp(-distance*(free?.032:.26)),el=Math.max(.04,.31+camPitch+.08*Math.exp(-distance*.18)),r=portrait?4.36:4.89
  const fov=(portrait?66:51)+(drive.boosting?5:0)
  if(Math.abs(camera.fov-fov)>.01){camera.fov+=(fov-camera.fov)*follow;camera.updateProjectionMatrix()}
  camera.position.set(p.x*.9-r*Math.sin(angle)*Math.cos(el),.82+p.y*.49+r*Math.sin(el),r*Math.cos(angle)*Math.cos(el))
  camera.position.x=clamp(camera.position.x,-3.27,3.45)
  const actual=Math.atan2(p.x*.9-camera.position.x,camera.position.z)
  camera.rotation.set(-el+.128+p.y*.033,-actual-(portrait?.02:.053)-.025*vx/6,-.014*vx/6,'YXZ')
  if(state==='go')sound.update(pass,p.x,camera.rotation.y,distance,p.y>.08,drive)
  hud()
  light.draw()
 }
 frame(last);$('loading').hidden=true;renderer.setAnimationLoop(frame)
}
start().catch(e=>{console.error(e);$('msg').textContent='Ошибка запуска. '+e.message})
