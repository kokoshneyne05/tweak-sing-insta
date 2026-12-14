const rad=Math.PI/180
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v))
const angle=()=>screen.orientation?.angle??window.orientation??0

// Core Motion and deviceorientation use the phone's natural (portrait)
// coordinates. Project gravity onto the right edge of the displayed game.
export function screenTilt(x,y,degrees){
 const a=degrees*rad
 return Math.asin(clamp(x*Math.cos(a)-y*Math.sin(a),-1,1))/rad
}

export function tiltControl({status,failed}){
 const native=window.Capacitor?.Plugins?.HopMotion
 let session=0,active=false,listener=null,watch=null,axis,zero=0,count=0
 let filtered=0,value=0,last=0,level=1
 const sampleCount=9
 const text=(message)=>status(message,value)
 function calibrate(){
  axis=angle();count=0;zero=filtered=value=0
  text('Держи телефон ровно')
 }
 function sample({x,y,failed:error}){
  if(!active)return
  if(error)return unavailable()
  if(!Number.isFinite(x)||!Number.isFinite(y))return
  const now=performance.now(),dt=clamp((now-last)/1000,1/120,.08)
  if(angle()!==axis||now-last>850)calibrate()
  last=now
  const lean=screenTilt(x,y,axis)
  if(count<sampleCount){
   zero+=(lean-zero)/++count
   if(count===sampleCount)text('По центру')
   return
  }
  filtered+=(lean-zero-filtered)*(1-Math.exp(-dt*19))
  const strength=clamp((Math.abs(filtered)-2.4)/[22,15,10][level],0,1)
  value=Math.sign(filtered)*Math.pow(strength,1.14)
  text(!value?'По центру':value<0?'Влево':'Вправо')
 }
 function orientation(e){
  if(!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return
  const b=e.beta*rad
  sample({x:Math.sin(e.gamma*rad)*Math.cos(b),y:-Math.sin(b)})
 }
 function stop(){
  ++session
  clearInterval(watch)
  if(native&&active)native.stop().catch(()=>{})
  listener?.remove();listener=null
  removeEventListener('deviceorientation',orientation)
  active=false;value=last=0
 }
 function unavailable(reason='Нет данных с датчика. Проверь доступ к движению.'){
  stop()
  failed(reason)
 }
 async function start(){
  if(active)return
  active=true
  const id=++session
  calibrate()
  try{
   if(native){
    listener=native.addListener('sample',sample)
    await native.start()
   }else{
    const sensor=window.DeviceOrientationEvent
    if(!sensor)return unavailable('Устройство не поддерживает наклон.')
    if(typeof sensor.requestPermission==='function'){
     const permission=await sensor.requestPermission()
     if(id!==session)return
     if(permission!=='granted')return unavailable('Доступ к движению отклонён.')
    }
    addEventListener('deviceorientation',orientation)
   }
   if(id!==session)return
   last=performance.now()
   watch=setInterval(()=>{
    if(document.hidden){last=performance.now();return}
    if(performance.now()-last>2800)unavailable()
   },600)
  }catch{if(id===session)unavailable()}
 }
 document.addEventListener('visibilitychange',()=>{
  if(active&&!document.hidden){last=performance.now();calibrate()}
 })
 addEventListener('pagehide',e=>{if(!e.persisted)stop()})
 return {start,stop,calibrate,get active(){return active},
  setLevel:n=>{level=clamp(n,0,2)},
  steer:()=>active&&performance.now()-last<320?value:0}
}
