// 记账应用 · 后端服务（P3 / T28：写链路打通）
// 跑起来：node server.js     页面：http://localhost:3000/
// 停止：Ctrl + C
//
// 数据存在内存数组 records 里 —— 服务一重启就回到初始的两条（T29 会讲为什么）

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;

const records = [
  { id: 1, amount_cents: 1234, note: '午饭', created_at: '2026-10-30 14:03' },
  { id: 2, amount_cents: 500,  note: '',     created_at: '2026-10-31 09:12' }
];

function pad2(n) {
  return n < 10 ? '0' + n : '' + n;
}

function nowString() {
  const d = new Date();
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate())
    + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
}

function sendJson(res, statusCode, obj) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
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

  // GET /records?limit=5 —— 最近几笔（倒序）
  if (req.method === 'GET' && pathname === '/records') {
    let limit = parseInt(url.searchParams.get('limit'), 10);
    if (isNaN(limit)) limit = 5;
    if (limit < 1) limit = 1;
    if (limit > 50) limit = 50;

    const sorted = records.slice().sort(function (a, b) {
      return a.created_at < b.created_at ? 1 : -1;
    });
    const list = sorted.slice(0, limit);
    sendJson(res, 200, { ok: true, count: list.length, records: list });
    return;
  }

  // GET /summary —— 总金额（求和）
  if (req.method === 'GET' && pathname === '/summary') {
    let total = 0;
    for (let i = 0; i < records.length; i = i + 1) {
      total = total + records[i].amount_cents;
    }
    sendJson(res, 200, { ok: true, count: records.length, total_cents: total });
    return;
  }

  // POST /records —— 记一笔（T28 新增）
  if (req.method === 'POST' && pathname === '/records') {
    let body = '';
    req.on('data', function (chunk) {
      body = body + chunk;
      if (body.length > 10000) { req.destroy(); }   // 防止有人一次塞巨大的请求体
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

      const note = (data.note === undefined || data.note === null) ? '' : String(data.note).trim();

      let maxId = 0;
      for (let i = 0; i < records.length; i = i + 1) {
        if (records[i].id > maxId) maxId = records[i].id;
      }

      const record = { id: maxId + 1, amount_cents: cents, note: note, created_at: nowString() };
      records.push(record);

      console.log('  新增一条：' + JSON.stringify(record));
      sendJson(res, 201, { ok: true, record: record });
    });
    return;
  }

  // 其它路径
  sendJson(res, 404, { ok: false, error: '没有这个接口' });
});

server.listen(PORT, function () {
  console.log('服务已启动：http://localhost:' + PORT);
  console.log('页面：http://localhost:' + PORT + '/');
  console.log('按 Ctrl + C 可以停止服务');
});
