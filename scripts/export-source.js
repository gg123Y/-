import fs from 'node:fs/promises';
import path from 'node:path';
const files=['package.json','.env.example','.gitignore'];
async function walk(dir){for(const entry of (await fs.readdir(dir,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){const file=path.join(dir,entry.name);if(file.startsWith(path.join('public','uploads')))continue;if(entry.isDirectory())await walk(file);else if(/\.(js|css|sql|html|svg)$/.test(file))files.push(file);}}
for(const dir of ['server','public','scripts','tests'])await walk(dir);files.push('README.md');
const rank=file=>file==='package.json'?0:file.startsWith('.')?1:file.endsWith('schema.sql')?2:file.startsWith('server')&&!file.endsWith('seed.js')&&!file.endsWith('seed.sql')?3:file.includes('seed.')?4:file.endsWith('.css')?5:file.startsWith('public/js')?6:file.endsWith('.html')?7:file==='README.md'?10:8;
files.sort((a,b)=>rank(a)-rank(b)||a.localeCompare(b));
let output='# HappyFit — полные исходные файлы\n\nСгенерировано из текущего проекта. Секреты и загруженные файлы исключены.\n\n';
for(const file of files){const ext=path.extname(file).slice(1)||'text';output+=`## 📄 ${path.resolve(file)}\n\n\`\`\`${ext==='md'?'markdown':ext}\n${await fs.readFile(file,'utf8')}\n\`\`\`\n\n`;}
await fs.writeFile('SOURCES.md',output);console.log(`SOURCES.md: ${files.length} полных файлов`);
