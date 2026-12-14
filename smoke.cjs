process.env.EGL_PLATFORM='surfaceless';process.env.LIBGL_ALWAYS_SOFTWARE='1'
const {chromium}=require('playwright-core')
const assert=require('node:assert')
const esbuild=require('esbuild')
;(async()=>{
let b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl-egl','--enable-webgl']})
try{
let page=await b.newPage({viewport:{width:844,height:390},hasTouch:true})
const errors=[]
page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))errors.push(m.text());console.log(m.text().slice(0,200))})
page.on('pageerror',e=>errors.push(e.message))
const fs=require('fs')
let script=fs.readFileSync('src/game.js','utf8').replace('frame(last);',`
 window.tick=(n,step=1000/60)=>{for(let i=0;i<n;i++)frame(last+step);return {p,distance,coins,state,district,spin,free,camPitch,camYaw}}
 window.draw=()=>light.draw()
 frame(last);`).replace('renderer.setAnimationLoop(frame)','').replace('  light.draw()\n }','  // manual render\n }')
const test=esbuild.buildSync({stdin:{contents:script,resolveDir:process.cwd()+'/src'},bundle:true,define:{HD:'false'},write:false}).outputFiles[0].text
await page.route('**/game.js',r=>r.fulfill({body:test,contentType:'text/javascript'}))
await page.goto('http://127.0.0.1:3000')
await page.waitForSelector('#loading[hidden]',{state:'attached',timeout:90000})
let tick=n=>page.evaluate(n=>window.tick(n),n)
console.log(await tick(0))
await page.evaluate(()=>window.draw())
await page.screenshot({path:'/tmp/iphone.png'})
await page.mouse.move(350,170);await page.mouse.down()
await page.mouse.move(240,250);let camera=await tick(60)
assert(camera.camPitch>.2&&camera.camYaw>.2)
await page.mouse.up()
await page.locator('#tour').tap()
let trip=await tick(420)
assert(trip.free&&trip.state==='go'&&trip.distance>45&&trip.coins===0)
await page.locator('#tour').tap()
assert(!(await tick(0)).free)
await page.locator('#jump').tap()
assert((await tick(18)).p.y>1)
await page.keyboard.press('Escape')
let stop=await tick(60);assert.equal(stop.state,'pause')
await page.locator('#resume').tap();assert.equal((await tick(3)).state,'go')
await page.keyboard.press('Space')
let end=await tick(200);console.log(end);assert.equal(end.state,'end')
await page.locator('#resume').tap()
await page.keyboard.down('ArrowRight')
assert((await tick(27)).p.x>1)
await page.keyboard.up('ArrowRight')
let air=await tick(90);console.log(air);assert(air.p.y>1&&air.coins>=4)
await page.locator('#spin').tap()
let trick=await tick(38);console.log(trick);assert(trick.coins>=air.coins+3)
await page.locator('#pause').tap();await page.locator('#change').tap({position:{x:12,y:12}})
await page.waitForFunction(()=>window.tick(0).state!=='loading')
assert.equal((await tick(0)).district,11)
await page.locator('#reset').tap()
assert.equal((await tick(0)).distance,0)
await page.keyboard.press('ArrowUp')
for(let i=0;i<2400;i++){
 const st=await tick(1)
 if(st.p.y===0&&st.distance>0){
  let ahead=[19,57,79,109,147,177,199,237].map(t=>((t-st.distance)%240+240)%240)
  if(ahead.some(a=>a>1.3&&a<3.1))await page.keyboard.press('Space')
 }
 if(st.state==='end'){console.log(st);break}
 if(st.distance>241)break
}
console.log(await tick(0))
assert((await tick(0)).distance>240)
await page.evaluate(()=>window.draw())
await page.screenshot({path:'/tmp/noir.png'})
await page.setViewportSize({width:390,height:844})
await tick(2)
await page.evaluate(()=>window.draw())
await page.screenshot({path:'/tmp/portrait.png'})
assert.deepEqual(errors,[]);console.log('PASS')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
