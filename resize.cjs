const sharp=require('sharp'),fs=require('fs');
fs.mkdirSync('lite',{recursive:true})
;(async()=>{for(const kind of ['road','sky','normal','surface'])for(let i=0;i<12;i++){
 let name=kind+i+'.jpg'
 if(process.argv.includes('--materials')&&(kind==='sky'||kind==='road'))continue
 const widths={sky:3072,road:1536,normal:1024,surface:768}
 await sharp('assets/'+name).resize(widths[kind]).jpeg({quality:87}).toFile('lite/'+name)
}})()
