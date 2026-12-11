import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import vagas from '../api/vagas.js';

const port = Number(process.env.PORT || 3000);
createServer(async (req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (pathname === '/api/vagas') return vagas(req, res);
  const pages = { '/': ['index.html', 'text/html'], '/busca.js': ['busca.js', 'text/javascript'] };
  if (req.method !== 'GET' || !Object.hasOwn(pages, pathname)) {
    res.writeHead(404).end();
    return;
  }
  try {
    const [file, type] = pages[pathname];
    const body = await readFile(new URL(`../public/${file}`, import.meta.url));
    res.writeHead(200, { 'Content-Type': `${type}; charset=utf-8` }).end(body);
  } catch {
    res.writeHead(500).end();
  }
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}`));
