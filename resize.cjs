const sharp=require('sharp'),fs=require('fs');
fs.mkdirSync('lite',{recursive:true})
;(async()=>{for(const kind of ['road','sky'])for(let i=0;i<12;i++){
 let name=kind+i+'.jpg'
 await sharp('assets/'+name).resize(kind=='sky'?3072:1536).jpeg({quality:87}).toFile('lite/'+name)
}})()
