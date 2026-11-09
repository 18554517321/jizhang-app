// 记账应用 · SQLite 最小实验（P3 / T30）
// 用法：
//   node db-test.js insert     ← 写一条记录进数据库
//   node db-test.js list       ← 把库里的记录查出来
//
// 每次运行都是一个"新的进程"。如果第二次运行还能看到第一条，就说明数据在磁盘上。

const { DatabaseSync } = require('node:sqlite');   // Node 自带，不用装任何东西

const db = new DatabaseSync('records.db');         // ← 就是当前目录下这个文件

// 建表（已存在就跳过）
db.exec(`
  CREATE TABLE IF NOT EXISTS records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    amount_cents INTEGER NOT NULL,
    note TEXT,
    created_at TEXT NOT NULL
  )
`);

const action = process.argv[2];

if (action === 'insert') {
  const stmt = db.prepare('INSERT INTO records (amount_cents, note, created_at) VALUES (?, ?, ?)');
  const info = stmt.run(1234, '午饭', '2026-11-09 11:05');
  console.log('已插入一条：12.34 元 / 午饭，新 id =', info.lastInsertRowid);
} else if (action === 'list') {
  const rows = db.prepare('SELECT * FROM records ORDER BY id DESC').all();
  console.log('库里共 ' + rows.length + ' 条：');
  for (const r of rows) {
    console.log('  id=' + r.id + ' | ' + r.amount_cents + ' 分 | ' + (r.note || '(没有用途)') + ' | ' + r.created_at);
  }
} else {
  console.log('用法：node db-test.js insert   或   node db-test.js list');
}

db.close();
