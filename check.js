// 记账应用 · 最小自检脚本（P3 / T37）
// 用法：node check.js
//   全部通过：退出码 0，最后打印「全部通过」
//   有项目失败：退出码 1，并明确说是哪一项、为什么
//
// 它检查三件事：
//   ① 数据库能打开、表能查
//   ② 接口活着（GET /summary 有响应且是 200）
//   ③ 对账：明细金额之和 == 接口给的总额

const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const BASE = 'http://localhost:3000';
let db = null;
let failed = 0;

function pass(name, extra) {
  console.log('✅ ' + name + (extra ? '：' + extra : ''));
}

function fail(name, why) {
  failed = failed + 1;
  console.log('❌ ' + name + '：' + why);
}

async function main() {
  console.log('=== 记账应用自检 ===');

  // ① 数据库
  let dbCount = null;
  try {
    db = new DatabaseSync(path.join(__dirname, 'records.db'));
    const row = db.prepare('SELECT COUNT(*) AS n FROM records').get();
    dbCount = row.n;
    pass('数据库可读（表 records 存在）', dbCount + ' 条记录');
  } catch (e) {
    fail('数据库', e.message);
  }

  // ② 接口活着
  let summary = null;
  try {
    const res = await fetch(BASE + '/summary');
    if (res.status !== 200) {
      fail('GET /summary', '状态码是 ' + res.status + '，不是 200');
    } else {
      summary = await res.json();
      pass('GET /summary', '状态码 200，count=' + summary.count + '，total_cents=' + summary.total_cents);
    }
  } catch (e) {
    fail('GET /summary', '连不上（服务没在跑？）—— ' + e.message);
  }

  // ③ 对账：明细之和 == 总额
  if (summary) {
    try {
      const res = await fetch(BASE + '/records?limit=50');
      const list = await res.json();
      const sum = list.records.reduce(function (acc, r) { return acc + r.amount_cents; }, 0);

      if (summary.count > 50) {
        console.log('⚠️  记录超过 50 条，接口一次最多给 50 条 —— 本次跳过对账');
      } else if (sum === summary.total_cents) {
        pass('对账', '明细之和 ' + sum + ' = 总额 ' + summary.total_cents + '（分）');
      } else {
        fail('对账', '明细之和 ' + sum + ' ≠ 总额 ' + summary.total_cents + '（分）');
      }

      // 顺带核对：数据库条数 vs 接口条数（这两个也对不上，说明读的不是同一个库）
      if (dbCount !== null && dbCount !== summary.count) {
        fail('库 ↔ 接口一致', '数据库 ' + dbCount + ' 条，接口说 ' + summary.count + ' 条');
      }
    } catch (e) {
      fail('GET /records', e.message);
    }
  }

  // 关掉数据库句柄（Windows 上不关就 exit 会触发 libuv 断言）
  if (db) {
    try { db.close(); } catch (e) { /* 已经关了 */ }
  }

  console.log('');
  if (failed === 0) {
    console.log('全部通过');
    process.exitCode = 0;
  } else {
    console.log('有 ' + failed + ' 项没通过');
    process.exitCode = 1;
  }
}

main();
