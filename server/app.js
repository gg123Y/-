import express from 'express';
import cookieParser from 'cookie-parser';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { auth,requireAdmin } from './middleware/auth.js';
import { rateLimiter } from './middleware/rateLimiter.js';
import { errorHandler } from './middleware/errorHandler.js';
import { HttpError } from './utils/errors.js';
import authRoutes from './routes/auth.routes.js';
import metaRoutes from './routes/meta.routes.js';
import exerciseRoutes from './routes/exercises.routes.js';
import workoutRoutes from './routes/workouts.routes.js';
import progressRoutes from './routes/progress.routes.js';
import profileRoutes from './routes/profile.routes.js';
import adminRoutes from './routes/admin.routes.js';
export const app=express();
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../public');
app.disable('x-powered-by');
app.use((req,res,next)=>{
 res.set({
  'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://images.unsplash.com; frame-src https://vk.com https://vkvideo.ru; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'",
  'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','X-Frame-Options':'SAMEORIGIN',
  'Permissions-Policy':'camera=(), microphone=(), geolocation=()'
 });
 if(req.path.startsWith('/api/')) res.set('Cache-Control','no-store');
 next();
});
app.use(express.json({limit:'200kb'}),cookieParser());
app.use((req,res,next)=>{
 if(req.is('application/json') && (req.body===null || typeof req.body!=='object' || Array.isArray(req.body))) return next(new HttpError(422,'Ожидается JSON-объект'));
 next();
});
app.use((req,res,next)=>{
 if(!req.cookies.csrf_token) res.cookie('csrf_token',crypto.randomBytes(32).toString('hex'),{sameSite:'strict',secure:process.env.NODE_ENV==='production',path:'/'});
 if(!['GET','HEAD','OPTIONS'].includes(req.method) && req.get('sec-fetch-site')==='cross-site') return next(new HttpError(403,'Запрос с другого сайта запрещён'));
 if(!['GET','HEAD','OPTIONS'].includes(req.method) && req.get('origin')) {
  try {if(new URL(req.get('origin')).host!==req.get('host')) return next(new HttpError(403,'Недопустимый источник запроса'));} catch {return next(new HttpError(403,'Недопустимый источник запроса'));}
 }
 next();
});
app.use('/api',rateLimiter('global',100,900000));
app.get('/api/health',(req,res)=>res.json({ok:true,name:'HappyFit'}));
app.use('/api/auth',authRoutes);app.use('/api/meta',metaRoutes);app.use('/api/exercises',exerciseRoutes);
app.use('/api/workouts',workoutRoutes);app.use('/api/progress',progressRoutes);app.use('/api/profile',profileRoutes);app.use('/api/admin',adminRoutes);
app.use('/admin',auth,requireAdmin);
app.use(express.static(root,{index:'index.html',dotfiles:'deny'}));
app.use((req,res,next)=>next(new HttpError(404,'Страница не найдена')));
app.use(errorHandler);
