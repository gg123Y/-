import 'dotenv/config';
import { app } from './app.js';
import { pool } from './db/pool.js';
import { applyThumbnails } from './db/thumbnails.js';
import { secret } from './middleware/auth.js';
secret();
try {await pool.query('SELECT 1 FROM users LIMIT 1');}
catch(error) {console.error('Не удалось подключиться к готовой БД. Проверьте .env и выполните npm run db:setup.\n'+error.message);process.exit(1);}
await applyThumbnails((sql, params) => pool.query(sql, params)).catch(error => console.error('Превью не обновлены:', error.message));
const server=app.listen(Number(process.env.PORT)||3000,process.env.HOST||'127.0.0.1',()=>console.log(`HappyFit → http://localhost:${process.env.PORT||3000}`));
server.on('error',error=>{console.error(error.code==='EADDRINUSE'?'Порт занят. Измените PORT в .env (например, на 3001).':error.message);pool.end().finally(()=>process.exit(1));});
for(const signal of ['SIGINT','SIGTERM']) process.on(signal,()=>server.close(async()=>{await pool.end();process.exit(0);}));
