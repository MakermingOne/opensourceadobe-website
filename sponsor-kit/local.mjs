import { createServer } from 'node:http';
import { readFileSync, mkdirSync } from 'node:fs';
import { checkSite } from './src/config.mjs';
import { handler } from './src/worker.mjs';
import { memoryDB, simulate, fixture } from './tests/simulation.mjs';

const name = process.argv[2] || 'directory';
if (!/^[a-z0-9-]+$/.test(name)) throw Error('Invalid site name');
const site = checkSite(JSON.parse(readFileSync(new URL('./sites/' + name + '.json', import.meta.url))));
const port = Number(process.argv[3] || 8798),
  host = '127.0.0.1:' + port,
  origin = 'http://' + host;
mkdirSync(new URL('./.local/', import.meta.url), { recursive: true, mode: 0o700 });
const db = memoryDB(new URL('./.local/' + site.id + '.sqlite', import.meta.url));
const env = {
  ...fixture(site),
  DB: db,
  ASSETS: {
    fetch(request) {
      const url = new URL(request.url);
      const type = url.pathname.endsWith('html')
        ? 'text/html'
        : url.pathname.endsWith('.css')
          ? 'text/css'
          : 'text/javascript';
      return new Response(readFileSync(new URL('./public' + url.pathname, import.meta.url)), {
        headers: { 'content-type': type + '; charset=utf-8' },
      });
    },
  },
};
const route = handler(simulate);
createServer(async (req, res) => {
  if (req.headers.host !== host || !req.url.startsWith('/') || req.url.startsWith('//'))
    return res.writeHead(403).end();

  if (req.url === '/partners/local-preview.js')
    return res
      .writeHead(200, { 'content-type': 'text/javascript' })
      .end("window.sitePrivacy={get:()=> 'accepted'};");
  const path = new URL(req.url, origin).pathname;
  if (site.categories.some((c) => Object.hasOwn(c.pages, path))) {
    return res
      .writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' })
      .end(
        '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
          '<title>Local preview</title><link rel="stylesheet" href="/partners/site.css"><script src="/partners/local-preview.js"></script>' +
          '<main class="wrap"><p class="eyebrow">Local placement preview</p><a href="/partners/status/">← Your submission</a>' +
          '<div data-sponsor-slot><script defer src="/partners/embed.js"></script></div></main></html>',
      );
  }
  if (req.url === '/') return res.writeHead(302, { location: '/partners/' }).end();
  const headers = new Headers(req.headers);
  headers.delete('cf-connecting-ip');
  if (req.url.startsWith('/partners/api/admin/') && headers.get('origin') === origin)
    headers.set('authorization', 'Bearer ' + env.ADMIN_KEY);
  const params = { headers, method: req.method };
  if (req.method === 'POST') Object.assign(params, { body: req, duplex: 'half' });
  try {
    const response = await route(new Request(origin + req.url, params), env);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    res.writeHead(500).end();
  }
}).listen(port, '127.0.0.1', () =>
  console.log('Local preview only: ' + origin + '/partners/  ·  ' + origin + '/partners/admin/'),
);
