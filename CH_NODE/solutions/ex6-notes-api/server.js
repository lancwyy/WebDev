import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';

const PORT = process.env.PORT ?? 3000;
const DB = path.join(import.meta.dirname, 'notes.json');
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function sendJSON(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    ...CORS,
  });
  res.end(body);
}

async function readNotes() {
  try {
    return JSON.parse(await fs.readFile(DB, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return []; // 檔案還不存在就當作空陣列
    throw err;
  }
}

// req 是 Readable stream：用 for await 把 body 一塊一塊收下來
async function readBody(req, limit = 1e6) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw Object.assign(new Error('Payload Too Large'), { status: 413 });
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

const server = http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (req.method === 'OPTIONS') {           // CORS 預檢請求
      res.writeHead(204, CORS);
      return res.end();
    }
    if (pathname === '/api/notes' && req.method === 'GET') {
      return sendJSON(res, 200, await readNotes());
    }
    if (pathname === '/api/notes' && req.method === 'POST') {
      let payload;
      try {
        payload = JSON.parse(await readBody(req));
      } catch (err) {
        if (err.status) throw err;
        return sendJSON(res, 400, { error: 'Body 不是合法的 JSON' });
      }
      const text = typeof payload.text === 'string' ? payload.text.trim() : '';
      if (!text) return sendJSON(res, 400, { error: 'text 為必填字串' });

      const notes = await readNotes();
      const note = { id: Date.now(), text, createdAt: new Date().toISOString() };
      notes.push(note);
      await fs.writeFile(DB, JSON.stringify(notes, null, 2), 'utf8');
      return sendJSON(res, 201, note);
    }
    sendJSON(res, 404, { error: 'Not Found' });
  } catch (err) {
    console.error(err);
    sendJSON(res, err.status ?? 500, { error: err.message ?? 'Internal Server Error' });
  }
});

server.listen(PORT, () => console.log(`http://localhost:${PORT}`));
