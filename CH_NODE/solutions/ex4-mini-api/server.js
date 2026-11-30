import http from 'node:http';

const PORT = process.env.PORT ?? 3000;

function sendJSON(res, status, data, extra = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    ...extra,
  });
  res.end(body);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method !== 'GET') {
    return sendJSON(res, 405, { error: 'Method Not Allowed' }, { Allow: 'GET' });
  }

  if (url.pathname === '/') {
    const body = '<h1>哈囉，Node.js！</h1>';
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Length': Buffer.byteLength(body),
    });
    return res.end(body);
  }
  if (url.pathname === '/api/time') {
    return sendJSON(res, 200, { now: new Date().toISOString() });
  }
  if (url.pathname === '/api/greet') {
    const name = url.searchParams.get('name') ?? 'Guest';
    return sendJSON(res, 200, { message: `Hello, ${name}` });
  }
  if (url.pathname === '/old') {
    res.writeHead(301, { Location: '/' });
    return res.end();
  }
  sendJSON(res, 404, { error: 'Not Found', path: url.pathname });
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') console.error(`Port ${PORT} 已被占用，換一個 port 試試`);
  else console.error(err);
  process.exit(1);
});

server.listen(PORT, () => console.log(`http://localhost:${PORT}`));
