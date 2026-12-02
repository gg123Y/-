import path from 'node:path';
export function errorHandler(error,req,res,next) {
  if (res.headersSent) return next(error);
  let status = error.status || 500;
  let message = error.message;
  if (error.code === '23505') {status=409;message='Такой email или slug уже существует';}
  if (error.code === '23503') {status=409;message='Запись используется или связанный объект не существует';}
  if (error.code === '22P02' || error.code === '22007' || error.code === '22008' || error.code === '23514') {status=422;message='Некорректные значения полей';}
  if (error.code === 'LIMIT_FILE_SIZE') {status=422;message='Максимальный размер изображения — 2 МБ';}
  if (status >= 500) { console.error(error); message='Сервер временно недоступен. Попробуйте позже.'; }
  if (req.path.startsWith('/api/')) return res.status(status).json({error:{code:error.code || `HTTP_${status}`,message, ...(error.fields ? {fields:error.fields} : {})}});
  if (status === 401) return res.redirect('/login.html?next='+encodeURIComponent(req.originalUrl));
  res.status(status).sendFile(path.resolve('public',status === 403 ? '403.html' : status === 404 ? '404.html' : '500.html'));
}
