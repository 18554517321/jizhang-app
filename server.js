// 记账应用 · 最小后端服务（P3 / T25）
// 跑起来：node server.js
// 然后浏览器打开：http://localhost:3000
// 停止：在终端按 Ctrl + C

const http = require('http');   // Node 自带的 http 模块，不用装任何东西

const PORT = 3000;

const server = http.createServer(function (req, res) {
  // 每来一次请求，这段代码就执行一次

  // 假数据：先写死两条，字段按 Spec-v1.md 的四个字段
  const records = [
    { id: 1, amount_cents: 1234, note: '午饭', created_at: '2026-10-30 14:03' },
    { id: 2, amount_cents: 500,  note: '',     created_at: '2026-10-31 09:12' }
  ];

  // 总金额 = 所有 amount_cents 之和（按 Spec 的「关键约束一」：查出来的，不是累加变量）
  let total_cents = 0;
  for (let i = 0; i < records.length; i = i + 1) {
    total_cents = total_cents + records[i].amount_cents;
  }

  // 状态码 200 + 告诉浏览器「我回的是 JSON」
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });

  // 把对象变成 JSON 字符串，发回去
  res.end(JSON.stringify({
    ok: true,
    count: records.length,
    total_cents: total_cents,
    records: records
  }));
});

server.listen(PORT, function () {
  console.log('服务已启动：http://localhost:' + PORT);
  console.log('浏览器打开上面的地址就能看到 JSON');
  console.log('按 Ctrl + C 可以停止服务');
});
