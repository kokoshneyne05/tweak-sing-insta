const assert=require('node:assert/strict')
const build=require('esbuild').buildSync
const modules={}
for(const name of ['tilt','motion']) {
 const bundle=build({entryPoints:['src/'+name+'.js'],format:'cjs',write:false}).outputFiles[0].text
 const mod={};new Function('module',bundle)(mod);Object.assign(modules,mod.exports)
}
const {newDrive,driveStep,tiltControl}=modules
async function test(){
 let feed=null,stopped=0,now=100
 global.performance={now:()=>now}
 global.screen={orientation:{angle:0}}
 global.document={addEventListener(){}}
 global.addEventListener=global.removeEventListener=()=>{}
 global.window={Capacitor:{Plugins:{HopMotion:{
  async start(){},async stop(){stopped++},
  addListener(name,fn){assert.equal(name,'sample');feed=fn;return {remove(){feed=null}}}
 }}}}
 const tilt=tiltControl({status(){},failed:m=>assert.fail(m)})
 await tilt.start()
 const emit=(x,y,n=35)=>{for(let i=0;i<n;i++){now+=20;feed({x,y})}}
 try{
  for(const [angle,x,y] of [[0,1,0],[90,0,-1],[270,0,1],[180,-1,0]]){
   screen.orientation.angle=angle
   emit(0,0);assert.equal(tilt.steer(),0)
   emit(.024*x,.024*y);assert.equal(Math.abs(tilt.steer()),0)
   emit(.4*x,.4*y);assert(tilt.steer()>.99)
   emit(-.4*x,-.4*y);assert(tilt.steer()<-.99)
   tilt.calibrate();emit(-.4*x,-.4*y);assert.equal(Math.abs(tilt.steer()),0)
  }
  emit(0,0);now+=350;assert.equal(tilt.steer(),0)
 }finally{tilt.stop()}
 assert.equal(feed,null);assert.equal(stopped,1)
 for(const fps of [30,60,90,120]){
  let s=0,m=0,car=newDrive()
  const run=(duration,boost,brake=false)=>{
   for(let i=0;i<Math.round(fps*duration);i++){
    m=driveStep(car,1/fps,m,true,boost,brake,s)
    s+=1/fps
   }
  }
  run(1.5,true);assert(Math.abs(car.charge-.5)<.00001)
  run(1.5,true);assert(car.locked&&!car.boosting&&car.charge===0&&car.place===1)
  run(9,true);assert(car.locked&&!car.boosting)
  run(4,false,true);assert(car.speed===0&&car.place===3&&car.charge===1)
  run(.5,true);assert(car.boosting)
 }
 console.log('Motion bridge, calibration, screen rotation and racing physics passed')
}
test().catch(error=>{console.error(error);process.exitCode=1})
