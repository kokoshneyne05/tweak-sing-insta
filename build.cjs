const fs=require('fs'), es=require('esbuild')
const hd=process.argv.includes('--hd')
fs.mkdirSync('www',{recursive:true})
fs.cpSync('src/index.html','www/index.html')
fs.copyFileSync('src/icon.png','www/icon.png')
fs.cpSync('pack','www/pack',{recursive:true})
fs.copyFileSync('lite/sky11.jpg','www/pack/night.jpg')
fs.copyFileSync('lite/sky0.jpg','www/pack/day.jpg')
es.buildSync({entryPoints:['src/game.js'],bundle:true,outfile:'www/game.js',minify:true,target:'safari16',define:{HD:JSON.stringify(hd)}})
for(const [f,a,w] of [['anton','latin',400],['unbounded','cyrillic',800],['unbounded','latin',800]]){
 fs.copyFileSync('node_modules/@fontsource/'+f+'/files/'+f+'-'+a+'-'+w+'-normal.woff2','www/'+f+a+'.woff2')
 fs.copyFileSync('node_modules/@fontsource/'+f+'/LICENSE','www/'+f+'.txt')
}
fs.copyFileSync('node_modules/three/LICENSE','www/three.txt')
for(let i=0;i<12;i++)for(let k of ['sky','road','normal','surface']){
 const file=k+i+'.jpg'
 fs.copyFileSync((hd?(fs.existsSync('assets/'+file)?'assets/':'ios/App/App/public/'):'lite/')+file,'www/'+file)
}
