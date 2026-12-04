// 记账应用 · 后端服务
// 跑起来：node server.js     页面：http://localhost:3000/
// 停止：Ctrl + C
// 规格见 Spec-v1.md，接口见 API-v1.md，常见故障见 排错速查.md

const http = require('http');
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const PORT = 3000;

// 数据库文件固定在"这个文件所在的目录"，不受你从哪个目录启动影响
const DB_FILE = path.join(__dirname, 'records.db');
const db = new DatabaseSync(DB_FILE);

// /summary 的结果缓存：第一次算完就记下来，之后直接用
// ⚠️ 所有写操作（POST 新增 / DELETE 删除 / 将来加"修改"）之后都必须把它置为 null，
//    否则页面会显示旧的总额
let summaryCache = null;

// 建表（已存在就跳过）
db.exec(`
  CREATE TABLE IF NOT EXISTS records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    amount_cents INTEGER NOT NULL,
    note TEXT,
    created_at TEXT NOT NULL
  )
`);

function pad2(n) {
  return n < 10 ? '0' + n : '' + n;
}

function nowString() {
  const d = new Date();
  const y = d.getFullYear();
  const m = pad2(d.getMonth() + 1);
  const day = pad2(d.getDate());
  const h = pad2(d.getHours());
  const min = pad2(d.getMinutes());
  return `${y}-${m}-${day} ${h}:${min}`;
}

function sendJson(res, statusCode, obj) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}

// ---- 数据访问层：SQL 只写在这几个函数里，路由只负责 HTTP ----
function listRecords(limit) {
  return db.prepare(
    'SELECT id, amount_cents, note, created_at FROM records ORDER BY created_at DESC, id DESC LIMIT ?'
  ).all(limit);
}

function getSummaryRow() {
  return db.prepare(
    'SELECT COUNT(*) AS n, COALESCE(SUM(amount_cents), 0) AS total FROM records'
  ).get();
}

function insertRecord(cents, note, createdAt) {
  return db.prepare(
    'INSERT INTO records (amount_cents, note, created_at) VALUES (?, ?, ?)'
  ).run(cents, note, createdAt);
}

function findRecord(id) {
  return db.prepare(
    'SELECT id, amount_cents, note, created_at FROM records WHERE id = ?'
  ).get(id);
}

function deleteRecord(id) {
  return db.prepare('DELETE FROM records WHERE id = ?').run(id);
}

const server = http.createServer(function (req, res) {
  console.log(req.method + ' ' + req.url);

  const url = new URL(req.url, 'http://localhost:' + PORT);
  const pathname = url.pathname;

  // GET / —— 把页面发给浏览器（同源）
  if (req.method === 'GET' && (pathname === '/' || pathname === '/index.html')) {
    fs.readFile(path.join(__dirname, 'index.html'), function (err, html) {
      if (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('读不到 index.html');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
    });
    return;
  }

  // GET /records?limit=5 —— 最近几笔（从数据库查，倒序）
  if (req.method === 'GET' && pathname === '/records') {
    let limit = parseInt(url.searchParams.get('limit'), 10);
    if (isNaN(limit)) limit = 5;
    if (limit < 1) limit = 1;
    if (limit > 50) limit = 50;

    const rows = listRecords(limit);

    sendJson(res, 200, { ok: true, count: rows.length, records: rows });
    return;
  }

  // GET /summary —— 总金额（数据库里求和）
  if (req.method === 'GET' && pathname === '/summary') {
    if (summaryCache) {
      sendJson(res, 200, summaryCache);
      return;
    }

    const row = getSummaryRow();

    summaryCache = { ok: true, count: row.n, total_cents: row.total };
    sendJson(res, 200, summaryCache);
    return;
  }

  // POST /records —— 记一笔（写进数据库）
  if (req.method === 'POST' && pathname === '/records') {
    let body = '';
    req.on('data', function (chunk) {
      body = body + chunk;
      if (body.length > 10000) { req.destroy(); }
    });
    req.on('end', function () {
      let data;
      try {
        data = JSON.parse(body === '' ? '{}' : body);
      } catch (e) {
        sendJson(res, 400, { ok: false, error: '请求体不是合法 JSON' });
        return;
      }

      const cents = data.amount_cents;
      if (!Number.isInteger(cents) || cents <= 0) {
        sendJson(res, 400, { ok: false, error: 'amount_cents 必须是正整数（单位：分）' });
        return;
      }

      // 边界：金额上限 100 万元（100000000 分）—— T47 边界测试补上（Spec Q4）
      if (cents > 100000000) {
        sendJson(res, 400, { ok: false, error: 'amount_cents 不能超过 100000000（即 100 万元）' });
        return;
      }

      const note = (data.note === undefined || data.note === null) ? '' : String(data.note).trim();

      // id 由数据库生成（AUTOINCREMENT），时间由服务生成
      const info = insertRecord(cents, note, nowString());

      summaryCache = null;   // 写入成功 → 让缓存失效

      const record = findRecord(info.lastInsertRowid);

      console.log('  写入数据库：' + JSON.stringify(record));
      sendJson(res, 201, { ok: true, record: record });
    });
    return;
  }

  // DELETE /records/:id —— 删除一笔（T33 新增）
  if (req.method === 'DELETE' && pathname.startsWith('/records/')) {
    const id = parseInt(pathname.slice('/records/'.length), 10);
    if (isNaN(id) || id <= 0) {
      sendJson(res, 400, { ok: false, error: 'id 必须是正整数' });
      return;
    }

    const info = deleteRecord(id);

    if (info.changes === 0) {
      sendJson(res, 404, { ok: false, error: '没有这一笔（id=' + id + '）' });
      return;
    }
    summaryCache = null;   // 删除成功 → 让缓存失效

    console.log('  从数据库删除 id=' + id);
    sendJson(res, 200, { ok: true, deleted: id });
    return;
  }

  // 其它路径
  sendJson(res, 404, { ok: false, error: '没有这个接口' });
});

server.listen(PORT, function () {
  console.log('服务已启动：http://localhost:' + PORT);
  console.log('页面：http://localhost:' + PORT + '/');
  console.log('数据库：' + DB_FILE);
  console.log('按 Ctrl + C 可以停止服务');
});
