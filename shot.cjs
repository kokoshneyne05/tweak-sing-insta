process.env.EGL_PLATFORM="surfaceless";process.env.LIBGL_ALWAYS_SOFTWARE="1";const {chromium}=require('playwright-core')
const fs=require('fs'),esbuild=require('esbuild')
;(async()=>{
let b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--disable-gpu-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl-egl','--enable-webgl','--disable-dev-shm-usage']})
try{
let page=await b.newPage({viewport:{width:+process.env.W||960,height:+process.env.H||540}})
page.on('console',m=>{console.log(m.text().slice(0,900))})
page.on('pageerror',console.error)
const src=fs.readFileSync('src/game.js','utf8').replace('frame(last);',`
 window.step=(count=1,steer=0,aim=0,lift=0,combo=0,toggle=false)=>{
 if(toggle)switchMode()
 if(state==='go'||steer||combo||count>3){
  if(state==='idle')play()
  input.key('capture',null)
  if(steer<0)input.key('capture','left');if(steer>0)input.key('capture','right')
  if(combo)act(combo===1?'jump':'spin')
 }
 yaw=aim;pitch=lift
 for(let i=0;i<count;i++)frame(last+1000/60)
 light.draw()
 return [distance,p.x,p.y,state,coins,renderer.domElement.toDataURL('image/jpeg',.97)]
 }
 console.log('ready',performance.now())
 frame(last);`).replace('renderer.setAnimationLoop(frame)','').replace('  light.draw()\n }','  // manual\n }')
const test=esbuild.buildSync({stdin:{contents:src,resolveDir:process.cwd()+'/src'},bundle:true,define:{HD:process.env.IS_HD||'false'},write:false}).outputFiles[0].text
await page.route('**/game.js',r=>r.fulfill({body:test,contentType:'text/javascript'}))
await page.goto('http://127.0.0.1:'+(process.env.PORT||3000))
await page.waitForSelector('#loading[hidden]',{state:'attached',timeout:85000})
const start=Date.now()
const dir=process.env.DIR||'/tmp/demo';fs.mkdirSync(dir,{recursive:true})
const N=+(process.argv[2]||4)
for(let i=0;i<N;i++){
 let args=N<=4?[[1],[26,1],[72],[21,0,0,0,2]][i]:i===0?[1]:[3,0]
 if(N>4){
  const f=i<86?i:i-86
  const n=2+f%2
  if(i<86){
    let u=f/85
    args=[n,f<10?1:0,.51*Math.sin(u*3.23)+.09,.397*Math.sin(u*3.97)-.02,0,f===0]
  }else{
    args=[n,f<11?1:f>=63&&f<72?-1:0,0,0,f===45?2:0,f===0]
  }
 }
 let result=await page.evaluate(a=>window.step(...a),args)
 fs.writeFileSync(dir+'/'+String(i).padStart(4,'0')+'.jpg',Buffer.from(result.pop().split(',')[1],'base64'))
 console.log(i,Date.now()-start,result)
}
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
