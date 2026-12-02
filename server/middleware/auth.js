import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { query } from '../db/pool.js';
import { HttpError, wrap } from '../utils/errors.js';
export const secret = () => {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET должен содержать минимум 32 символа. Заполните .env.');
  return process.env.JWT_SECRET;
};
export const publicUser = user => { const {password_hash, ...safe} = user; return safe; };
export const auth = wrap(async(req,res,next) => {
  let payload;
  try { payload = jwt.verify(req.cookies.access_token || '', secret(), {algorithms:['HS256'], issuer:'happyfit'}); } catch { throw new HttpError(401,'Войдите в аккаунт'); }
  const { rows } = await query('SELECT u.* FROM users u JOIN sessions s ON s.user_id=u.id WHERE u.id=$1 AND s.id=$2 AND s.expires_at>NOW()',[payload.sub,payload.sid]);
  if (!rows[0]) throw new HttpError(401,'Сессия завершена');
  req.user = publicUser(rows[0]); next();
});
export const optionalAuth = (req,res,next) => req.cookies.access_token ? auth(req,res,error => error?.status === 401 ? next() : next(error)) : next();
export const requireAdmin = (req,res,next) => req.user?.role === 'admin' ? next() : next(new HttpError(403,'Здесь только для администраторов'));
export const csrf = (req,res,next) => {
  const a = Buffer.from(req.cookies.csrf_token || ''); const b = Buffer.from(req.get('X-CSRF-Token') || '');
  if (a.length < 32 || a.length !== b.length || !crypto.timingSafeEqual(a,b)) return next(new HttpError(403,'Обновите страницу и повторите действие'));
  next();
};
export const cookieOptions = {httpOnly:true,sameSite:'strict',secure:process.env.NODE_ENV === 'production',path:'/'};
export function accessCookie(res,user,sessionId) { res.cookie('access_token',jwt.sign({sid:sessionId},secret(),{subject:String(user.id),expiresIn:'15m',algorithm:'HS256',issuer:'happyfit'}),{...cookieOptions,maxAge:900000}); }
export const hashToken = value => crypto.createHash('sha256').update(value).digest('hex');
