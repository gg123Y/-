import { Router } from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import bcrypt from 'bcryptjs';
import { auth,csrf,cookieOptions,publicUser } from '../middleware/auth.js';
import { validate,text,integer,validPassword } from '../middleware/validator.js';
import { query,transaction } from '../db/pool.js';
import { wrap,fail } from '../utils/errors.js';
const router=Router();router.use(auth);
router.get('/',(req,res)=>res.json(req.user));
router.put('/',wrap(async(req,res)=>{
  const b=req.body,e={};
  if(!text(b.username,3,60)) e.username='От 3 до 60 символов';
  if(b.goal && !['muscle','fatloss','endurance','strength'].includes(b.goal)) e.goal='Выберите цель';
  for(const [key,min,max] of [['body_weight',20,500],['height_cm',80,250],['birth_year',1900,new Date().getFullYear()-10]]) if(b[key]!=null && b[key]!=='' && (!Number.isFinite(Number(b[key])) || Number(b[key])<min || Number(b[key])>max || key==='birth_year' && !integer(b[key],min,max))) e[key]=`Значение от ${min} до ${max}`;
  validate(e);
  const row=(await query('UPDATE users SET username=$1,goal=$2,body_weight=$3,height_cm=$4,birth_year=$5,updated_at=NOW() WHERE id=$6 RETURNING *',[b.username.trim(),b.goal||null,b.body_weight||null,b.height_cm||null,b.birth_year||null,req.user.id])).rows[0];res.json(publicUser(row));
}));
router.put('/password',csrf,wrap(async(req,res)=>{
  const e={};if(!validPassword(req.body.new_password)) e.new_password='От 8 символов, буква и цифра; максимум 72 байта';
  if(!text(req.body.current_password,1,72)) e.current_password='Введите текущий пароль';validate(e);
  const user=(await query('SELECT password_hash FROM users WHERE id=$1',[req.user.id])).rows[0];
  if(!await bcrypt.compare(req.body.current_password,user.password_hash)) fail(422,'Текущий пароль неверен',{current_password:'Неверный пароль'});
  const hash=await bcrypt.hash(req.body.new_password,12);
  await transaction(async client=>{await client.query('UPDATE users SET password_hash=$1,updated_at=NOW() WHERE id=$2',[hash,req.user.id]);await client.query('DELETE FROM sessions WHERE user_id=$1',[req.user.id]);});
  res.clearCookie('access_token',cookieOptions);res.clearCookie('refresh_token',cookieOptions);res.json({ok:true});
}));
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:2*1024*1024,files:1,fields:0}});
router.post('/avatar',upload.single('avatar'),wrap(async(req,res)=>{
  const f=req.file;if(!f) fail(422,'Выберите изображение',{avatar:'Изображение обязательно'});
  const b=f.buffer;
  const type=b.length>=8 && b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))?'png':b.length>=3 && b[0]===255 && b[1]===216 && b[2]===255?'jpg':b.length>=12 && b.toString('ascii',0,4)==='RIFF' && b.toString('ascii',8,12)==='WEBP'?'webp':null;
  const mime={png:'image/png',jpg:'image/jpeg',webp:'image/webp'};
  if(!type || f.mimetype!==mime[type]) fail(422,'Разрешены только настоящие JPG, PNG и WebP',{avatar:'Неверный формат'});
  await fs.mkdir(path.resolve('public/uploads'),{recursive:true});
  const url=`/uploads/${crypto.randomUUID()}.${type}`;
  await fs.writeFile(path.resolve('public'+url),b,{flag:'wx'});
  try {await query('UPDATE users SET avatar_url=$1,updated_at=NOW() WHERE id=$2',[url,req.user.id]);}
  catch(error){await fs.unlink(path.resolve('public'+url));throw error;}
  const old=req.user.avatar_url;
  if(old && /^\/uploads\/[a-f0-9-]+\.(png|jpg|webp)$/.test(old)) await fs.unlink(path.resolve('public'+old)).catch(()=>{});
  res.json({avatar_url:url});
}));
export default router;
