import 'dotenv/config';
import { app } from './app.js';
import { pool } from './db/pool.js';
import { applyThumbnails } from './db/thumbnails.js';
import { secret } from './middleware/auth.js';

secret();

try {
  await pool.query('SELECT 1 FROM users LIMIT 1');
} catch (error) {
  console.error('Не удалось подключиться к готовой БД. Проверьте .env и выполните npm run db:setup.\n' + error.message);
  process.exit(1);
}

await applyThumbnails((sql, params) => pool.query(sql, params)).catch(error => console.error('Превью не обновлены:', error.message));

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0'; // Обязательно для работы внутри контейнеров (Docker/EthioDeploy)

const server = app.listen(PORT, HOST, () => {
  console.log(`HappyFit → http://${HOST}:${PORT}`);
});

server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? `Порт ${PORT} занят. Измените PORT в .env (например, на 3001).` : error.message);
  pool.end().finally(() => process.exit(1));
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  });
}