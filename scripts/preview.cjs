const http = require('node:http');
const fs = require('node:fs');
const { stat, realpath } = require('node:fs/promises');
const path = require('node:path');

const root = path.resolve(__dirname, '..', 'website');
const directories = new Set(['assets', 'demos']);
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2',
};

function listen(port, retries = 20) {
  const server = http.createServer(async (request, response) => {
    if (!['GET', 'HEAD'].includes(request.method)) {
      response.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    try {
      const url = new URL(request.url, 'http://127.0.0.1');
      const parts = decodeURIComponent(url.pathname).split('/').filter(Boolean);
      if (parts.some(part => part.startsWith('.')) ||
          (parts.length && !(parts.length === 1 && parts[0] === 'index.html') && !directories.has(parts[0]))) {
        response.writeHead(404).end();
        return;
      }
      let filename = path.resolve(root, ...parts);
      if ((await stat(filename)).isDirectory()) filename = path.join(filename, 'index.html');
      filename = await realpath(filename);
      if (!filename.startsWith(root + path.sep)) {
        response.writeHead(403).end();
        return;
      }
      const info = await stat(filename);
      if (!info.isFile()) throw new Error('Not a file');
      let start = 0;
      let end = info.size - 1;
      const range = request.headers.range;
      if (range) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(range);
        if (!match || (!match[1] && !match[2])) {
          response.writeHead(416, { 'Content-Range': `bytes */${info.size}`, 'Accept-Ranges': 'bytes' }).end();
          return;
        }
        if (!match[1]) {
          const suffix = Number(match[2]);
          if (suffix <= 0) {
            response.writeHead(416, { 'Content-Range': `bytes */${info.size}`, 'Accept-Ranges': 'bytes' }).end();
            return;
          }
          start = Math.max(0, info.size - suffix);
        } else {
          start = Number(match[1]);
          if (match[2]) end = Math.min(Number(match[2]), info.size - 1);
        }
        if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= info.size || start > end) {
          response.writeHead(416, { 'Content-Range': `bytes */${info.size}`, 'Accept-Ranges': 'bytes' }).end();
          return;
        }
      }
      response.writeHead(range ? 206 : 200, {
        'Content-Type': types[path.extname(filename).toLowerCase()] || 'application/octet-stream',
        'Content-Length': range ? end - start + 1 : info.size,
        'Accept-Ranges': 'bytes',
        ...(range ? { 'Content-Range': `bytes ${start}-${end}/${info.size}` } : {}),
        'Cache-Control': 'no-cache',
      });
      if (request.method === 'HEAD') return response.end();
      const stream = fs.createReadStream(filename, range ? { start, end } : {});
      stream.on('error', () => response.destroy());
      response.on('close', () => stream.destroy());
      stream.pipe(response);
    } catch {
      response.writeHead(404).end();
    }
  });
  server.once('error', error => {
    if (error.code === 'EADDRINUSE' && retries > 0) return listen(port + 1, retries - 1);
    console.error(error.message);
    process.exitCode = 1;
  });
  server.listen(port, '127.0.0.1', () => {
    console.log(`Portfolio preview: http://127.0.0.1:${server.address().port}/`);
    console.log('Press Ctrl+C to stop.');
  });
}

const port = Number(process.argv[2] || 4173);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid port');
listen(port);
