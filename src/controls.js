// One pointer per thumb. The camera icon uses its own capture so a boost
// or a second swipe can remain active while looking around.
export function controls(canvas,{playing,swipes,begin,action,pan,center,pulse,steer,switched}) {
 const pointers=new Map(),keys=new Map()
 const eye=document.getElementById('tour')
 let lastTap=null,look=false
 function setLook(on){
  look=on
  eye.setAttribute('aria-pressed',String(look))
  eye.title=look?'Вернуть камеру':'Обзор'
  switched(look)
  if(!look)center()
 }
 function capture(el,e,kind){
  e.preventDefault()
  el.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,{kind,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,drag:false})
 }
 const release=e=>pointers.delete(e.pointerId)
 for(let b of document.querySelectorAll('.ctrl')){
  b.onpointerdown=e=>{
   if(!playing())return
   capture(b,e,b.id)
   begin()
   if(b.id==='turbo'||b.id==='brake')pulse(b.id,false)
   if(b.id==='jump'||b.id==='spin')action(b.id)
  }
  b.onlostpointercapture=b.onpointercancel=b.onpointerup=release
 }
 eye.onpointerdown=e=>{if(playing())capture(eye,e,'eye')}
 eye.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setLook(!look)}}
 canvas.onpointerdown=e=>{
  if(!playing())return
  capture(canvas,e,look?'orbit':swipes()?'swipe':'track')
 }
 function move(e){
  let g=pointers.get(e.pointerId)
  if(!g||!playing())return
  const dx=e.clientX-g.x,dy=e.clientY-g.y
  const distance=Math.hypot(dx,dy)
  if(g.kind==='swipe'){
   if(distance<Math.max(22,Math.min(innerHeight,innerWidth)*.056))return
   lastTap=null;begin()
   if(Math.abs(dx)>Math.abs(dy)){g.kind='lane';steer(Math.sign(dx))}
   else {g.kind=dy<0?'turbo':'brake';pulse(g.kind,true)}
   return
  }
  if(g.kind!=='eye'&&g.kind!=='track'&&g.kind!=='orbit')return
  if(distance<6&&!g.drag)return
  g.drag=true;lastTap=null
  pan((g.lastX-e.clientX)/innerWidth*3.1,(e.clientY-g.lastY)/innerHeight*1.72)
  g.lastX=e.clientX;g.lastY=e.clientY
 }
 function finish(e){
  move(e)
  let g=pointers.get(e.pointerId)
  pointers.delete(e.pointerId)
  if(!g||g.drag||!playing())return
  if(g.kind==='eye'||g.kind==='orbit'){setLook(!look);return}
  if(g.kind==='swipe'||g.kind==='track'){
   if(g.kind==='swipe'&&Math.hypot(e.clientX-g.x,e.clientY-g.y)>13)return
   const first=begin()
   if(g.kind==='track'){if(!first)action('jump');return}
   // Start the ollie immediately, then upgrade it on the second tap.
   const double=lastTap&&e.timeStamp-lastTap.t<=315&&Math.hypot(g.x-lastTap.x,g.y-lastTap.y)<74
   action(double?'combo':'jump')
   lastTap=double?null:{t:e.timeStamp,x:g.x,y:g.y}
  }
 }
 for(const el of [canvas,eye]){
  el.onpointerup=finish;el.onpointermove=move
  el.onpointercancel=el.onlostpointercapture=release
 }
 function down(id){
  for(const v of keys.values())if(v===id)return true
  for(const g of pointers.values())if(g.kind===id)return true
  return false
 }
 return {down,looking:()=>look||down('eye')||down('orbit')||down('track'),
  key:(code,id)=>id?keys.set(code,id):keys.delete(code),
  clear(){pointers.clear();keys.clear();lastTap=null;if(look)setLook(false)}}
}
