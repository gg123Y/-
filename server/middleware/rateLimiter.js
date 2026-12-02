import { HttpError } from '../utils/errors.js';
const buckets = new Map();
const timer = setInterval(() => { for (const [key, b] of buckets) if (b.reset < Date.now()) buckets.delete(key); }, 60000); timer.unref();
export const rateLimiter = (prefix, max, windowMs, withEmail = false) => (req, res, next) => {
  const key = `${prefix}:${req.ip}:${withEmail ? String(req.body.email || '').toLowerCase() : ''}`;
  let b = buckets.get(key);
  if (!b || b.reset < Date.now()) { b = { count:0, reset:Date.now()+windowMs }; buckets.set(key,b); }
  if (++b.count > max) { res.set('Retry-After', String(Math.ceil((b.reset-Date.now())/1000))); return next(new HttpError(429,'Слишком много запросов. Попробуйте позже.')); }
  next();
};
