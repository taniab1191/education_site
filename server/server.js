/**
 * Сервер «Піксельної школи» для Render (і будь-якого Node-хостингу).
 * Роздає зібраний фронтенд із dist/ і повертає index.html для клієнтських
 * маршрутів, тож пряме відкриття або перезавантаження будь-якої адреси не дає 404.
 *
 *   npm run build   — зібрати фронтенд у dist/
 *   npm start       — запустити сервер (порт PORT або 10000, інтерфейс 0.0.0.0)
 */
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DIST_DIR = path.join(ROOT, 'dist');

const PORT = Number(process.env.PORT) || 10000;
const HOST = process.env.HOST || '0.0.0.0';

/** Створює Express-застосунок, що роздає вказану теку зі збіркою. */
export function createApp(distDir = DIST_DIR) {
  const indexFile = path.join(distDir, 'index.html');
  const assetsDir = path.join(distDir, 'assets');
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1); // за проксі Render req.secure береться з X-Forwarded-Proto

  app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Перевірка стану для Render (healthCheckPath)
  app.get('/healthz', (req, res) => {
    res.type('text/plain').send('ok');
  });

  // Файли збірки мають хеш у назві — їх можна кешувати назавжди.
  // Шляхи в index.html відносні (./assets/...), тому на вкладеній адресі
  // (/щось/глибоко) браузер просить /щось/assets/файл — віддаємо той самий файл.
  app.get(/^(?:\/.*)?\/assets\/([^/]+)$/, (req, res, next) => {
    const name = path.basename(decodeURIComponent(req.params[0]));
    const file = path.join(assetsDir, name);
    if (!file.startsWith(assetsDir + path.sep) || !fs.existsSync(file)) return next();
    res.sendFile(file, { maxAge: '1y', immutable: true });
  });

  // Інші статичні файли (без кешування HTML)
  app.use(
    express.static(distDir, {
      index: false,
      setHeaders(res, filePath) {
        if (filePath.endsWith('.html')) res.set('Cache-Control', 'no-cache');
      },
    }),
  );

  // SPA-фолбек: будь-яка адреса без розширення файлу → index.html
  app.get('*', (req, res, next) => {
    if (path.extname(req.path)) return next(); // відсутній файл (.js, .png…) — справжній 404
    if (!fs.existsSync(indexFile)) {
      return res
        .status(503)
        .type('text/plain; charset=utf-8')
        .send('Збірку не знайдено. Виконайте «npm run build» перед «npm start».');
    }
    res.set('Cache-Control', 'no-cache');
    res.sendFile(indexFile);
  });

  app.use((req, res) => {
    res.status(404).type('text/plain; charset=utf-8').send('Не знайдено');
  });

  return app;
}

// Запуск лише тоді, коли файл виконується напряму (а не імпортується в тестах)
const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    console.warn('Увага: теки dist/ немає. Спершу виконайте «npm run build».');
  }
  const server = createApp().listen(PORT, HOST, () => {
    console.log(`Піксельна школа: сервер слухає ${HOST}:${PORT}`);
  });
  // Render зупиняє сервіс сигналом SIGTERM — завершуємо роботу акуратно
  for (const signal of ['SIGTERM', 'SIGINT']) {
    process.on(signal, () => server.close(() => process.exit(0)));
  }
}
