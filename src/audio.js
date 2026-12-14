import {axles,carLength} from './rail'

const clip=(x,l,h)=>Math.max(l,Math.min(h,x))
export function railMix(pass,x,yaw,speed){
 const relX=pass.x-x,relZ=pass.z
 const r=Math.hypot(relX,relZ)
 const pan=clip((relX*Math.cos(yaw)-relZ*Math.sin(yaw))/r,-.97,.97)
 const approach=pass.local?-(speed+13)*relZ/r:9*relX/r
 const doppler=343/(343-approach)
 const level=pass.gain*(pass.local?Math.min(1,15/r):.43*Math.min(1,60/r))
 return {pan,doppler,level}
}

// Filtered rolling noise, motor harmonics, flange resonance and short
// axle transients. The mix is driven by the very same pass as the mesh.
export class Sound {
 constructor(){this.muted=false}
 unlock(){
  if(!this.ctx&&window.AudioContext){
   const ctx=this.ctx=new AudioContext()
   const gain=(dest,v=0)=>{
    let g=ctx.createGain();g.gain.value=v;g.connect(dest);return g
   }
   this.master=gain(ctx.destination,this.muted?0:.85)
   this.ambience=gain(this.master)
   this.pan=ctx.createStereoPanner()
   this.pan.connect(this.ambience)
   this.rail=gain(this.pan)
   this.noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
   let a=this.noise.getChannelData(0)
   for(let i=0;i<a.length;i++)a[i]=2*Math.random()-1
   const layer=(dest,f,q,level,type='bandpass')=>{
    let n=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=gain(dest,level)
    n.buffer=this.noise;n.loop=true;n.connect(filter);filter.connect(amp)
    filter.type=type;filter.frequency.value=f;filter.Q.value=q;n.start(0,Math.random()*2)
    return {amp:amp.gain,freq:filter.frequency,rate:n.playbackRate}
   }
   this.wheels=layer(this.ambience,450,.65,0,'lowpass')
   this.wind=layer(this.ambience,960,.59,0)
   this.scrape=layer(this.ambience,2200,1.4,0)
   this.rumble=layer(this.rail,140,.67,1.16,'lowpass')
   this.clatter=layer(this.rail,550,.85,.25)
   this.hiss=layer(this.rail,2900,1.6,.049)
   this.flange=layer(this.rail,1780,41,.064)
   this.motors=[52,104,161,315,463].map((f,i)=>{
    const o=ctx.createOscillator()
    o.frequency.value=f
    o.connect(gain(this.rail,[.089,.061,.032,.011,.006][i]));o.start()
    return {o,f}
   })
  }
  if(this.ctx&&['suspended','interrupted'].includes(this.ctx.state))this.ctx.resume()
 }
 mute(value){
  this.muted=value
  if(this.ctx)this.master.gain.setTargetAtTime(value?0:.85,this.ctx.currentTime,.009)
 }
 tone(freq,duration=.13,delay=0,end=freq,volume=.075){
  if(!this.ctx||this.muted)return
  const ctx=this.ctx,o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+delay
  o.type='triangle';o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+duration)
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+duration)
  o.connect(g);g.connect(this.master);o.start(t);o.stop(t+duration)
 }
 knock(onRail,intensity){
  if(!this.ctx||this.muted)return
  const c=this.ctx,t=c.currentTime
  for(let f of (onRail?[175,1310]:[127,660])){
   let src=c.createBufferSource(),g=c.createGain(),b=c.createBiquadFilter()
   src.buffer=this.noise;b.type='bandpass';b.frequency.value=f;b.Q.value=f>300?3:1.6
   src.connect(b);b.connect(g);g.connect(onRail?this.rail:this.ambience)
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(intensity*(f>300?.34:1),t+.004)
   g.gain.exponentialRampToValueAtTime(.0001,t+(f>300?.077:.18))
   src.start(t,Math.random());src.stop(t+.21)
  }
 }
 quiet(){
  if(this.ctx)this.ambience.gain.setTargetAtTime(0,this.ctx.currentTime,.012)
  this.previous=null
 }
 update(pass,x,yaw,distance,air,drive){
  if(!this.ctx||this.muted)return
  const t=this.ctx.currentTime,{speed,boosting,braking}=drive
  const set=(p,v)=>p.setTargetAtTime(v,t,.035)
  set(this.ambience.gain,1)
  set(this.wheels.amp,air?0:Math.min(.18,.016*speed)*(.94+.1*Math.cos(distance*9)))
  set(this.wheels.freq,230+speed*24+Math.sin(distance*2)*80)
  set(this.wind.amp,.0001*speed*speed+(boosting?.027:0))
  set(this.scrape.amp,braking&&!air?.022*Math.min(speed,6):0)
  const {pan,doppler,level}=railMix(pass,x,yaw,speed)
  set(this.pan.pan,pan);set(this.rail.gain,level)
  for(let {o,f} of this.motors)set(o.frequency,f*doppler)
  set(this.flange.freq,(1630+Math.sin(pass.travel*.19)*43)*doppler)
  set(this.clatter.freq,doppler*550);set(this.rumble.freq,doppler*164)
  const last=this.previous
  if(last&&pass.local===last.local&&pass.travel>=last.travel&&pass.travel-last.travel<1.1&&level>.015){
   for(let car=0;car<4;car++)for(let axle of axles){
    const shift=car*carLength+axle
    if(Math.floor((pass.travel-shift)/11)>Math.floor((last.travel-shift)/11))
     this.knock(true,.36/(1+Math.abs(pass.head+shift)*.074))
   }
  }
  this.previous=pass
 }
}
