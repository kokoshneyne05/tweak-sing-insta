const sharp=require('sharp'),fs=require('fs')
let rabbit=fs.readFileSync('src/index.html','utf8').match(/<symbol id="hare"[^>]+>(.*?)<\/symbol>/s)[1]
let make=(sz,n,bg)=>sharp(Buffer.from(`<svg width="${sz}" height="${sz}" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><rect width="100" height="100" fill="${bg}"/><g transform="translate(50 50) scale(${n}) rotate(-8) translate(-38 -36)">${rabbit}</g></svg>`)).removeAlpha().png()
let dir='ios/App/App/Assets.xcassets/'
make(1024,1.14,'#efff35').toFile(dir+'AppIcon.appiconset/AppIcon-512@2x.png')
make(128,1.14,'#efff35').toFile('src/icon.png')
for(let suffix of ['','-1','-2'])make(2732,.315,'#131225').toFile(dir+'Splash.imageset/splash-2732x2732'+suffix+'.png')
