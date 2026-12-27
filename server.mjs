import http from 'node:http';
import fs from 'node:fs';
import { randomBytes, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join, extname } from 'node:path';

const root = fileURLToPath(new URL('.', import.meta.url));
const port = 4173;
const login = 'editor';
const password = process.env.STONE_PASSWORD || randomBytes(12).toString('base64url');
const sessions = new Map();
const galleryFile = join(root, 'gallery-data.js');
const types = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.html': 'text/html', '.webp': 'image/webp' };
const assets = /^(images\/(animals|nature|stories)|uploads)\/[a-zA-Z0-9_-]+\.webp$/;
const files = ['index.html','style.css','logo.svg','collection.js','language.js','storage.js','app.js','gallery-data.js'];

function readGallery() {
  const script = fs.readFileSync(galleryFile, 'utf8');
  return JSON.parse(script.slice(script.indexOf('=') + 1).trim().replace(/;$/, ''));
}

async function body(req, limit) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new Error('Large request');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

const server = http.createServer(async (req, res) => {
  function reply(status, value) {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(value));
  }

  res.setHeader('X-Content-Type-Options', 'nosniff');
  const path = req.url.split('?')[0];
  const method = req.method;
  if (!['localhost:' + port, '127.0.0.1:' + port].includes(req.headers.host)) return reply(403);
  try {
    if (method === 'GET') {
      if (path === '/api/gallery') return reply(200, readGallery());
      const file = path === '/' ? 'index.html' : path.slice(1);
      if (!assets.test(file) && !files.includes(file)) return reply(404);
      const content = fs.readFileSync(join(root, file));
      res.writeHead(200, { 'Content-Type': types[extname(file)], 'Cache-Control': 'no-cache' });
      return res.end(content);
    }

    if (req.headers.origin !== 'http://' + req.headers.host) return reply(403);
    if (path === '/api/login' && method === 'POST') {
      const data = JSON.parse(await body(req, 2048));
      if (data.login !== login || data.password !== password) return reply(401);
      const token = randomBytes(32).toString('hex');
      sessions.set('Bearer ' + token, Date.now() + 3600000);
      return reply(200, { token });
    }
    const session = req.headers.authorization;
    if (!(sessions.get(session) > Date.now())) return reply(401);
    if (path === '/api/logout' && method === 'POST') {
      sessions.delete(session);
      return reply(204);
    }
    if (path === '/api/image' && method === 'POST') {
      const data = await body(req, 5000000);
      if (data.toString('ascii', 0, 4) !== 'RIFF' || data.toString('ascii', 8, 12) !== 'WEBP') return reply(400);
      const image = 'uploads/' + randomUUID() + '.webp';
      fs.mkdirSync(join(root, 'uploads'), { recursive: true });
      fs.writeFileSync(join(root, image), data, { flag: 'wx' });
      return reply(200, { image });
    }
    if (path === '/api/gallery' && method === 'PUT') {
      const update = JSON.parse(await body(req, 5000000));
      if (update.version !== readGallery().version + 1) return reply(409);
      if (!Array.isArray(update.stones) || !update.stones.every(item =>
        typeof item.name === 'string' && typeof item.id === 'string' &&
        assets.test(item.image) && fs.existsSync(join(root, item.image)))) return reply(400);
      const temp = galleryFile + '.tmp';
      fs.writeFileSync(temp, 'const savedGallery = ' + JSON.stringify(update, null, 2) + ';\n');
      fs.renameSync(temp, galleryFile);
      return reply(204);
    }
    reply(404);
  } catch (error) {
    reply(error.code === 'ENOENT' ? 404 : 400);
  }
});

server.on('error', error => {
  if (error.code === 'EADDRINUSE') {
    console.error('Порт 4173 занят. Повторный запуск остановлен.');
    console.error('Если Stone Story уже запущен, откройте http://127.0.0.1:4173 и используйте пароль из первого окна.');
  } else {
    console.error('Не удалось запустить Stone Story на порту ' + port + ' (' + error.code + ').');
  }
  process.exitCode = 1;
});

server.listen(port, '127.0.0.1', () => {
  console.log('Stone Story — http://127.0.0.1:' + port);
  console.log('Логин: ' + login);
  if (!process.env.STONE_PASSWORD) console.log('Пароль для этого запуска: ' + password);
});
