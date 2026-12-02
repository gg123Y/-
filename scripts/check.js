import fs from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
let errors=0,count=0;
async function walk(dir){for(const entry of await fs.readdir(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory())await walk(file);else if(file.endsWith('.js')){const result=spawnSync(process.execPath,['--check',file],{encoding:'utf8'});count++;if(result.status){errors++;console.error(result.stderr);}}}}
for(const dir of ['server','public/js','scripts','tests'])await walk(dir);
console.log(`Проверены ${count} JavaScript-файлов. Ошибок: ${errors}`);process.exitCode=errors?1:0;
