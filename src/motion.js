// Distances are in metres. Only the rider's speed is affected by the controls.
export const turboSeconds = 3
export function newDrive() {
 return {speed:0,charge:1,boosting:false,braking:false,locked:false,delay:0,
  pulse:0,slow:0,rivals:[6.3,12.5],place:3}
}

export function driveStep(d,seconds,meters,free,turbo,brake,elapsed,penalty=0) {
 const base=free?6.6:Math.min(17,9.3+meters*.013)
 const wants=!penalty&&(turbo||d.pulse>0)
 d.braking=brake||d.slow>0
 if(!wants&&d.charge>=.16)d.locked=false
 d.boosting=wants&&!d.braking&&!d.locked&&d.charge>0
 if(d.boosting){
  d.charge=Math.max(0,d.charge-seconds/turboSeconds)
  d.delay=1.2
  if(d.charge<.00001){d.charge=0;d.locked=true;d.boosting=false}
 }else if(d.delay>0)d.delay-=seconds
 else if(!wants||d.locked)d.charge=Math.min(1,d.charge+seconds/7)
 d.pulse=Math.max(0,d.pulse-seconds);d.slow=Math.max(0,d.slow-seconds)
 const target=d.braking?0:penalty?3.5:base+(d.boosting?8.7:0)
 const accel=d.braking?24:d.boosting?18:10
 if(!elapsed)d.speed=base
 d.speed+=Math.max(-accel*seconds,Math.min(accel*seconds,target-d.speed))
 for(let i=0;i<2;i++){
  const gap=d.rivals[i]-meters
  // The other skaters vary their pace, easing off if they get too far ahead.
  const pace=base+(i?.15:-.23)+Math.sin(elapsed*.97+i*2)*.75
  const catchUp=Math.max(-pace,Math.min(3,-gap*.08))
  d.rivals[i]+=Math.max(0,pace+catchUp)*seconds
 }
 const next=meters+d.speed*seconds
 d.place=1+d.rivals.filter(other=>other>next).length
 return next
}

export function gestureDrive(d,direction){
 if(direction==='turbo'){d.pulse=1;d.slow=0}
 if(direction==='brake'){d.slow=.67;d.pulse=0}
}
