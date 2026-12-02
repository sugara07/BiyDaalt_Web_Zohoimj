const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { createReadStream } = require('node:fs');
const { pipeline } = require('node:stream/promises');

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav', '.mp4': 'video/mp4', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff': 'font/woff'
};

function reply(res, status, message) {
  res.writeHead(status, { 'Content-Type': types['.json'] });
  res.end(JSON.stringify({ message, saved: false }));
}

async function feedback(req, res) {
  const invalid = 'Нэр 2–60, санал 5–300 тэмдэгт байна.';
  if ((req.headers['content-type'] || '').split(';')[0].trim().toLowerCase() !== 'application/json') {
    return reply(res, 415, 'JSON мэдээлэл шаардлагатай.');
  }
  let body = '';
  let size = 0;
  let tooLarge = false;
  req.setEncoding('utf8');
  for await (const chunk of req) {
    size += Buffer.byteLength(chunk);
    if (size > 8192) tooLarge = true;
    if (!tooLarge) body += chunk;
  }
  if (tooLarge) return reply(res, 413, 'Хүсэлтийн хэмжээ хэтэрсэн.');
  let data;
  try {
    data = JSON.parse(body);
  } catch {
    return reply(res, 400, invalid);
  }
  if (!data || typeof data.name !== 'string' || typeof data.message !== 'string' ||
      data.name.trim().length < 2 || data.name.trim().length > 60 ||
      data.message.trim().length < 5 || data.message.trim().length > 300) {
    return reply(res, 400, invalid);
  }
  reply(res, 200, 'Туршилтын санал хүлээн авлаа.');
}

const server = http.createServer({requestTimeout: 20000, headersTimeout: 10000, connectionsCheckingInterval: 2000}, async (req, res) => {

  try {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname === '/healthz') {
      if (!['GET','HEAD'].includes(req.method)) {
        res.setHeader('Allow', 'GET, HEAD');
        return reply(res, 405, 'GET эсвэл HEAD хүсэлт шаардлагатай.');
      }
      res.writeHead(200, {'Content-Type': types['.json'], 'X-Khukh-Tenger':'demo', 'Cache-Control':'no-store'});
      return res.end(req.method === 'HEAD' ? undefined : JSON.stringify({status:'ok'}));
    }
    if (url.pathname === '/api/feedback') {
      if (req.method === 'POST') return await feedback(req, res);
      res.setHeader('Allow', 'POST');
      return reply(res, 405, 'POST хүсэлт шаардлагатай.');
    }
    if (url.pathname.startsWith('/api/')) return reply(res, 404, 'Endpoint олдсонгүй.');
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.setHeader('Allow', 'GET, HEAD');
      return reply(res, 405, 'Хүсэлтийн арга зөвшөөрөгдөөгүй.');
    }
    let name = decodeURIComponent(url.pathname).slice(1);
    if (!name || name.endsWith('/')) name += 'index.html';
    const page = /^(?:(?:services|booking|menu|visit)\/)?[a-z0-9-]+\.html$/i;
    const asset = /^(?:css|js|img|audio|media|data|fonts|fragments)\/[a-z0-9 ._-]+\.[a-z0-9]+$/i;
    const type = types[path.extname(name)];
    if (!type || !(page.test(name) || asset.test(name))) return reply(res, 404, 'Файл олдсонгүй.');
    const file = await fs.realpath(path.join(__dirname, name));
    if (!file.startsWith(__dirname + path.sep)) return reply(res, 404, 'Файл олдсонгүй.');
    const { size } = await fs.stat(file);
    const headers = { 'Content-Type': type, 'Content-Length': size };
    let range;
    if (type.startsWith('video/') || type.startsWith('audio/')) {
      headers['Accept-Ranges'] = 'bytes';
      if (req.headers.range) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
        const start = match && match[1] ? Number(match[1]) : Math.max(0, size - Number(match?.[2]));
        const end = match && match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
        if (!match || !Number.isSafeInteger(start) || start > end || start >= size) {
          res.setHeader('Content-Range', 'bytes */' + size);
          return reply(res, 416, 'Муж буруу байна.');
        }
        range = { start, end };
        headers['Content-Length'] = end - start + 1;
        headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + size;
      }
    }
    res.writeHead(range ? 206 : 200, headers);
    if (req.method === 'HEAD') return res.end();
    await pipeline(createReadStream(file, range), res);
  } catch (error) {
    if (res.destroyed || req.aborted) return;
    if (error.code === 'ENOENT' || error.code === 'EISDIR') return reply(res, 404, 'Файл олдсонгүй.');
    if (error instanceof URIError) return reply(res, 400, 'Хаяг буруу байна.');
    if (!res.headersSent) reply(res, 500, 'Серверийн алдаа.');
    else res.end();
  }
});

const rawPort = process.env.PORT ?? "8000";
const port = Number(rawPort);
const host = process.env.HOST || "127.0.0.1";
if (!/^\d+$/.test(rawPort) || !Number.isInteger(port) || port < 1 || port > 65535) {
  console.error("PORT must be an integer from 1 to 65535.");
  process.exitCode = 1;
} else {
  server.on("error", error => {
    console.error(error.code === "EADDRINUSE" ? "Port " + port + " is already in use." :
      "Unable to listen on HOST=" + host + ", PORT=" + port + " (" + error.code + ").");
    process.exitCode = 1;
  });
  server.listen(port, host, () => console.log("http://" + host + ":" + port + "/"));
}
