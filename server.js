// 记账应用 · 最小后端服务（P3 / T27）
// 跑起来：node server.js
// 页面地址：http://localhost:3000
// 停止：在终端按 Ctrl + C
//
// 今天新增：① 三个接口（按 API-v1.md）② 顺便把 index.html 发给浏览器（同源，避开 CORS）

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;

// 假数据：还是写死在内存里（T29 / T31 才接数据库）
const records = [
  { id: 1, amount_cents: 1234, note: '午饭', created_at: '2026-10-30 14:03' },
  { id: 2, amount_cents: 500,  note: '',     created_at: '2026-10-31 09:12' }
];

function sendJson(res, statusCode, obj) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}

const server = http.createServer(function (req, res) {
  console.log(req.method + ' ' + req.url);   // 每来一次请求，打印一行（排错用）

  const url = new URL(req.url, 'http://localhost:' + PORT);
  const pathname = url.pathname;

  // ① 首页：把 index.html 发给浏览器（所以页面和接口是同一个地址 = 同源）
  if (req.method === 'GET' && (pathname === '/' || pathname === '/index.html')) {
    const file = path.join(__dirname, 'index.html');
    fs.readFile(file, function (err, html) {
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

  // ② 看最近几笔：GET /records?limit=5
  if (req.method === 'GET' && pathname === '/records') {
    let limit = parseInt(url.searchParams.get('limit'), 10);
    if (isNaN(limit)) limit = 5;
    if (limit < 1) limit = 1;
    if (limit > 50) limit = 50;

    const sorted = records.slice().sort(function (a, b) {
      return a.created_at < b.created_at ? 1 : -1;   // 倒序：最新在前
    });
    const list = sorted.slice(0, limit);
    sendJson(res, 200, { ok: true, count: list.length, records: list });
    return;
  }

  // ③ 看总金额：GET /summary
  if (req.method === 'GET' && pathname === '/summary') {
    let total = 0;
    for (let i = 0; i < records.length; i = i + 1) {
      total = total + records[i].amount_cents;
    }
    sendJson(res, 200, { ok: true, count: records.length, total_cents: total });
    return;
  }

  // ④ 记一笔：POST /records —— 今天还没做，先明确回 501（不是 200 假成功）
  if (req.method === 'POST' && pathname === '/records') {
    sendJson(res, 501, { ok: false, error: '还没实现：T28 接上 POST' });
    return;
  }

  // 其它路径：404
  sendJson(res, 404, { ok: false, error: '没有这个接口' });
});

server.listen(PORT, function () {
  console.log('服务已启动：http://localhost:' + PORT);
  console.log('页面：http://localhost:' + PORT + '/');
  console.log('接口：/records  /summary');
  console.log('按 Ctrl + C 可以停止服务');
});
