import 'dotenv/config';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import pg from 'pg';
if(!process.env.DATABASE_URL) {
 const content=`DATABASE_URL=postgresql://postgres:postgres@localhost:5432/happyfit\nJWT_SECRET=${crypto.randomBytes(48).toString('hex')}\nNODE_ENV=development\nPORT=3000\nHOST=127.0.0.1\n`;
 try {await fs.writeFile('.env',content,{flag:'wx'});console.log('Создан локальный .env. При необходимости измените DATABASE_URL.');} catch(error) {if(error.code!=='EEXIST') throw error;}
 const dotenv=await import('dotenv');dotenv.config();
}
const url=new URL(process.env.DATABASE_URL);
if(!/^happyfit(?:_[a-z0-9]+)?$/.test(url.pathname.slice(1))) throw new Error('Для db:setup используйте отдельную базу happyfit или happyfit_<суффикс>.');
const adminUrl=new URL(url);adminUrl.pathname='/postgres';
const admin=new pg.Client({connectionString:adminUrl.href});
const client=new pg.Client({connectionString:url.href});
try {
 await admin.connect();
 const name=url.pathname.slice(1);
 const exists=await admin.query('SELECT 1 FROM pg_database WHERE datname=$1',[name]);
 if(!exists.rowCount) await admin.query(`CREATE DATABASE "${name}"`);
 await client.connect();await client.query('BEGIN');
 if(process.argv.includes('--reset')) {
  if(!process.argv.includes('--confirm')) throw new Error('Сброс удалит данные. Повторите: npm run db:reset -- --confirm');
  await client.query('DROP TABLE IF EXISTS personal_records,favorites,sets,workout_exercises,workouts,exercise_equipment,exercise_muscles,exercises,equipment,muscle_groups,sessions,users CASCADE');
 }
 await client.query(await fs.readFile(new URL('./schema.sql',import.meta.url),'utf8'));await client.query('COMMIT');console.log('Схема HappyFit готова.');
} catch(error){await client.query('ROLLBACK').catch(()=>{});console.error(error.message);process.exitCode=1;}
finally{await client.end().catch(()=>{});await admin.end().catch(()=>{});}
if(!process.exitCode) await import('./seed.js');
