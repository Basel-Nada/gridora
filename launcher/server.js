/* Gridora — مشغّل النسخة الأوفلاين على اللابتوب
   بيخدم ملفات اللعبة من الفولدر ده على http://localhost:PORT
   وبيبعت كل طلبات /api/* للسيرفر الحيّ عشان الأصدقاء والمكالمة يشتغلوا. */
'use strict';
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const LIVE = 'https://gridora.sharena-afnan.workers.dev';
const UP = new URL(LIVE);
const START_PORT = parseInt(process.env.GRIDORA_PORT || '8123', 10);
const NO_OPEN = process.env.GRIDORA_NO_OPEN === '1';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.wav': 'audio/wav',
  '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon'
};

function serveFile(req, res, filePath) {
  const type = TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
  let stat;
  try { stat = fs.statSync(filePath); } catch { res.writeHead(404); return res.end('not found'); }
  const range = req.headers.range;
  if (range) {
    const m = /bytes=(\d*)-(\d*)/.exec(range);
    if (m) {
      let start = m[1] ? parseInt(m[1], 10) : 0;
      let end = m[2] ? parseInt(m[2], 10) : stat.size - 1;
      if (isNaN(start) || start < 0) start = 0;
      if (isNaN(end) || end >= stat.size) end = stat.size - 1;
      if (start > end) { res.writeHead(416, { 'Content-Range': 'bytes */' + stat.size }); return res.end(); }
      res.writeHead(206, {
        'Content-Type': type, 'Content-Length': end - start + 1,
        'Content-Range': 'bytes ' + start + '-' + end + '/' + stat.size,
        'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store'
      });
      return fs.createReadStream(filePath, { start, end }).pipe(res);
    }
  }
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': stat.size, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' });
  fs.createReadStream(filePath).pipe(res);
}

function proxyHttp(req, res) {
  const opts = {
    hostname: UP.hostname, port: 443, path: req.url, method: req.method,
    headers: Object.assign({}, req.headers, { host: UP.hostname, origin: LIVE, referer: LIVE + '/' })
  };
  delete opts.headers['accept-encoding'];
  const up = https.request(opts, (ur) => {
    res.writeHead(ur.statusCode || 502, ur.headers);
    ur.pipe(res);
  });
  up.on('error', () => { try { res.writeHead(502, { 'Content-Type': 'application/json' }); res.end('{"error":"PROXY_ERROR"}'); } catch (_) {} });
  req.pipe(up);
}

const server = http.createServer((req, res) => {
  const urlPath = req.url.split('?')[0];
  if (urlPath.indexOf('/api/') === 0) return proxyHttp(req, res);
  let rel = decodeURIComponent(urlPath);
  if (rel === '/' || rel === '') rel = '/index.html';
  const filePath = path.join(ROOT, rel);
  if (filePath.indexOf(ROOT) !== 0) { res.writeHead(403); return res.end('forbidden'); }
  serveFile(req, res, filePath);
});

server.on('upgrade', (req, socket) => {
  if (req.url.indexOf('/api/') !== 0) return socket.destroy();
  const opts = {
    hostname: UP.hostname, port: 443, path: req.url, method: 'GET',
    headers: Object.assign({}, req.headers, { host: UP.hostname, origin: LIVE, referer: LIVE + '/' })
  };
  const up = https.request(opts);
  up.on('upgrade', (ur, usock, uhead) => {
    const head = Object.keys(ur.headers).map((k) => k + ': ' + ur.headers[k]).join('\r\n');
    socket.write('HTTP/1.1 101 Switching Protocols\r\n' + head + '\r\n\r\n');
    if (uhead && uhead.length) socket.write(uhead);
    usock.pipe(socket); socket.pipe(usock);
    usock.on('error', () => socket.destroy());
    socket.on('error', () => usock.destroy());
  });
  up.on('response', (ur) => { socket.write('HTTP/1.1 ' + (ur.statusCode || 502) + ' Proxy\r\n\r\n'); socket.destroy(); });
  up.on('error', () => socket.destroy());
  up.end();
});

function openBrowser(url) {
  if (NO_OPEN) return;
  const cmd = process.platform === 'win32' ? 'start "" "' + url + '"'
    : process.platform === 'darwin' ? 'open "' + url + '"'
    : 'xdg-open "' + url + '"';
  exec(cmd, () => {});
}

let port = START_PORT;
let tries = 0;
function listen() {
  server.once('error', (e) => {
    if (e && e.code === 'EADDRINUSE' && tries < 10) { tries++; port++; return listen(); }
    console.log('\nمش قادر أشغّل السيرفر المحلي: ' + (e && e.message ? e.message : e));
    process.exit(1);
  });
  server.listen(port, '127.0.0.1', () => {
    const url = 'http://localhost:' + port + '/index.html';
    console.log('');
    console.log('  جريدورا شغالة أوفلاين على: ' + url);
    console.log('  الأصدقاء والمكالمة شغالين من خلال المشغّل ده.');
    console.log('  سيبّي الشباك ده مفتوح… لما تقفليه اللعبة بتقفل.');
    console.log('');
    openBrowser(url);
  });
}
listen();
