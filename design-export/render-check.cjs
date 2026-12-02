const fs=require('node:fs/promises');
const path=require('node:path');
const sharp=require('C:/Users/Саня/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp');
(async()=>{
 const root=__dirname;await fs.mkdir(path.join(root,'qa'),{recursive:true});
 for(const folder of ['01-mockups','02-wireframes']){
  const files=(await fs.readdir(path.join(root,'HappyFit-SVG',folder))).filter(x=>x.endsWith('.svg')).sort();const composite=[];
  for(const [i,file] of files.entries()){
   const buffer=await fs.readFile(path.join(root,'HappyFit-SVG',folder,file));
   const meta=await sharp(buffer,{limitInputPixels:false}).metadata();
   const png=await sharp(buffer,{limitInputPixels:false}).resize({width:720}).png().toBuffer();
   await fs.writeFile(path.join(root,'qa',folder+'-'+file.replace('.svg','.png')),png);
   const thumb=await sharp(buffer,{limitInputPixels:false}).resize({width:350,height:690,fit:'inside'}).png().toBuffer();
   composite.push({input:thumb,left:(i%4)*370+10,top:Math.floor(i/4)*730+35});
   const label=Buffer.from(`<svg width="350" height="25"><rect width="350" height="25" fill="#e8e4db"/><text x="8" y="18" font-family="Arial" font-size="13">${file}</text></svg>`);
   composite.push({input:label,left:(i%4)*370+10,top:Math.floor(i/4)*730+5});
   console.log(folder+'/'+file,meta.width+'x'+meta.height,'OK');
  }
  await sharp({create:{width:1480,height:1460,channels:3,background:'#d8d4cb'}}).composite(composite).png().toFile(path.join(root,'qa',folder+'-overview.png'));
 }
})().catch(e=>{console.error(e);process.exit(1)});
