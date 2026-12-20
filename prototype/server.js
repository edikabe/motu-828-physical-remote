import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import WebSocket, { WebSocketServer } from 'ws';
import { ids } from './volume.js';

const host = '127.0.0.1';
const files = new Map([
  ['/index.html', '../docs/site/index.html'],
  ['/project-i18n.js', '../docs/site/project-i18n.js'],
  ...['3d', 'A', 'B', 'C', 'D', 'rear', 'bottom', 'terminal'].map(n => [`/${n}.webp`, `../docs/site/${n}.webp`]),
  ['/theme.js', '../docs/site/theme.js'],
  ['/language.js', '../docs/site/language.js'],
  ['/prototype/i18n.js', 'i18n.js'],
  ['/prototype/', 'index.html'],
  ['/prototype/index.html', 'index.html'],
  ['/prototype/style.css', 'style.css'],
  ['/prototype/app.js', 'app.js'],
  ['/prototype/after-hours.mp3', 'after-hours.mp3'],
  ['/prototype/model.js', 'model.js'],
  ['/prototype/fonts/bevan-latin-400-normal.woff2', 'fonts/bevan-latin-400-normal.woff2'],
  ['/prototype/fonts/michroma-latin-400-normal.woff2', 'fonts/michroma-latin-400-normal.woff2'],
  ['/prototype/palettes.js', 'palettes.js'],
  ['/prototype/volume.js', 'volume.js'],
  ['/three/three.module.js', 'node_modules/three/build/three.module.js'],
  ['/three/three.core.js', 'node_modules/three/build/three.core.js'],
  ['/three/RoundedBoxGeometry.js', 'node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'],
]);

function command(data) {
  let value;
  try {
    value = JSON.parse(data.toString());
  } catch {
    return;
  }
  if (!value || Object.keys(value).length !== 4) return;
  const { id, action, output, db, enabled } = value;
  if (!Number.isSafeInteger(id) || id < 0 || !ids.includes(output)) return;
  if (action === 'adjust' && (db === 1 || db === -1)) {
    return JSON.stringify({ id, action, output, db });
  }
  if (typeof enabled === 'boolean' &&
      (action === 'setMute' || (action === 'setMono' && output === 'monitors12'))) {
    return JSON.stringify({ id, action, output, enabled });
  }
}

function relay(browser, path, port) {
  const upstream = new WebSocket(`ws://${host}:${port}${path}`, { handshakeTimeout: 5000 });
  let pending;
  browser.on('message', (data, binary) => {
    if (browser.readyState !== WebSocket.OPEN) return;
    const text = path === '/ws' && !binary && command(data);
    if (!text || pending) return browser.close(1008);
    if (upstream.readyState === WebSocket.CONNECTING) pending = text;
    else if (upstream.readyState === WebSocket.OPEN) upstream.send(text);
  });
  upstream.on('open', () => {
    if (pending && browser.readyState === WebSocket.OPEN) upstream.send(pending);
    pending = undefined;
  });
  upstream.on('message', (data, binary) => {
    if (path === '/ws/meters' && browser.bufferedAmount > 0) return;
    if (!binary && browser.readyState === WebSocket.OPEN) browser.send(data, { binary: false });
  });
  upstream.on('error', () => browser.close(1011));
  upstream.on('close', () => browser.close());
  browser.on('error', () => upstream.terminate());
  browser.on('close', () => upstream.close());
}

function localHost(req) {
  return req.headersDistinct.host?.length === 1 && req.headers.host === `${host}:${req.socket.localPort}`;
}

export function startServer(port = 8281, upstreamPort = 8280) {
  const server = createServer(async (req, res) => {
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Content-Security-Policy', "frame-ancestors 'none'");
    if (!localHost(req)) return res.writeHead(403).end();
    if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end();
    const [path] = req.url.split('?', 1);
    if (path === '/') return res.writeHead(302, { Location: `/prototype/${req.url.slice(1)}` }).end();
    const file = files.get(path);
    if (!file) return res.writeHead(404).end();
    try {
      const body = await readFile(new URL(file, import.meta.url));
      const type = file.endsWith('.html') ? 'text/html' : file.endsWith('.css') ? 'text/css' : 'text/javascript';
      res.writeHead(200, { 'Content-Type': file.endsWith('.mp3') ? 'audio/mpeg' : file.endsWith('.woff2') ? 'font/woff2' : file.endsWith('.webp') ? 'image/webp' : `${type}; charset=utf-8` }).end(body);
    } catch (error) {
      res.writeHead(error.code === 'ENOENT' ? 404 : 500).end();
    }
  });
  const sockets = new WebSocketServer({ noServer: true, maxPayload: 4096 });
  server.on('upgrade', (req, socket, head) => {
    if (!localHost(req) || req.headers.origin !== `http://${req.headers.host}`
        || !['/ws', '/ws/watch', '/ws/modes', '/ws/meters'].includes(req.url)) {
      return socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
    }
    sockets.handleUpgrade(req, socket, head, browser => relay(browser, req.url, upstreamPort));
  });
  return server.listen(port, host);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startServer().once('listening', () => console.log('Prototype 3D : http://127.0.0.1:8281/prototype/'));
}
