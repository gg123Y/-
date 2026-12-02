import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { query, transaction } from '../db/pool.js';
import { fail } from '../utils/errors.js';
import { validateAuth } from '../middleware/validator.js';
import { hashToken, cookieOptions, accessCookie, publicUser } from '../middleware/auth.js';
async function session(req,res,user) {
  const token=crypto.randomBytes(48).toString('hex');
  const s=(await query("INSERT INTO sessions(user_id,token_hash,user_agent,ip,expires_at) VALUES($1,$2,$3,$4,NOW()+INTERVAL '7 days') RETURNING id",[user.id,hashToken(token),req.get('user-agent')?.slice(0,500),req.ip])).rows[0];
  accessCookie(res,user,s.id); res.cookie('refresh_token',token,{...cookieOptions,maxAge:604800000});
}
export async function register(req,res) {
  validateAuth(req.body,true);
  const {email,username,password}=req.body;
  const passwordHash=await bcrypt.hash(password,12);
  const user=(await query('INSERT INTO users(email,username,password_hash) VALUES($1,$2,$3) RETURNING *',[email.trim().toLowerCase(),username.trim(),passwordHash])).rows[0];
  await session(req,res,user); res.status(201).json(publicUser(user));
}
const dummyHash=bcrypt.hashSync('invalid-password-for-timing',12);
export async function login(req,res) {
  validateAuth(req.body);
  const user=(await query('SELECT * FROM users WHERE email=$1',[req.body.email.trim().toLowerCase()])).rows[0];
  const valid=await bcrypt.compare(req.body.password,user?.password_hash || dummyHash);
  if(!user || !valid) fail(401,'Неверный email или пароль',{password:'Проверьте email и пароль'});
  await session(req,res,user); res.json(publicUser(user));
}
export async function refresh(req,res) {
  const old=req.cookies.refresh_token;
  if(!old || !/^[a-f0-9]{96}$/.test(old)) fail(401,'Войдите в аккаунт снова');
  const token=crypto.randomBytes(48).toString('hex');
  const result=await transaction(async client=>{
    const s=(await client.query('SELECT * FROM sessions WHERE token_hash=$1 AND expires_at>NOW() FOR UPDATE',[hashToken(old)])).rows[0];
    if(!s) fail(401,'Сессия завершена');
    const user=(await client.query('SELECT * FROM users WHERE id=$1',[s.user_id])).rows[0];
    await client.query('UPDATE sessions SET token_hash=$1 WHERE id=$2',[hashToken(token),s.id]);
    return {user,s};
  });
  accessCookie(res,result.user,result.s.id);
  res.cookie('refresh_token',token,{...cookieOptions,maxAge:Math.max(0,new Date(result.s.expires_at)-Date.now())});
  res.json(publicUser(result.user));
}
export async function logout(req,res) {
  if(req.cookies.refresh_token) await query('DELETE FROM sessions WHERE token_hash=$1',[hashToken(req.cookies.refresh_token)]);
  res.clearCookie('access_token',cookieOptions);res.clearCookie('refresh_token',cookieOptions);res.json({ok:true});
}
