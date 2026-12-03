# 记账应用

记录每日开销的小工具：输入金额（可选填用途）→ 点保存 → 看总金额和最近几笔。

- 规格（做什么 / 不做什么 / 质量约束 / 已知限制）：见 [Spec-v1.md](Spec-v1.md)
- 接口约定（路径、状态码、错误）：见 [API-v1.md](API-v1.md)

## 需要什么

- **Node.js 22.5 或更高**（本项目在 `v24.19.0` 上验证通过）
  - 依据：代码里用了 Node 内置的 `node:sqlite` 模块，它是在 **Node 22.5.0** 才加入的（当时还需要 `--experimental-sqlite` 标志；Node 24 起可直接使用）
  - 版本太旧会报：`Error: Cannot find module 'node:sqlite'`
- **不需要装任何依赖**：没有 `package.json`，也没有 `node_modules`（零第三方依赖）

## 怎么跑起来

```cmd
cd /d D:\Projects\记账应用
node server.js
```

然后浏览器打开：**http://localhost:3000/**

停止：在这个命令行窗口按 **Ctrl + C**

预期看到启动信息：

```
服务已启动：http://localhost:3000
页面：http://localhost:3000/
数据库：D:\Projects\记账应用\records.db
按 Ctrl + C 可以停止服务
```

## 怎么算"它真的在跑"

1. **看页面**：输入金额 `1.00`，用途填 `早饭`，点「保存」→ 出现保存成功提示，列表多出一条，**总金额跟着变**（记完可以删掉，总额会变回去）
2. **跑自检**（另开一个命令行窗口）：

```cmd
cd /d D:\Projects\记账应用
node check.js
```

应看到三行 ✅ 加一句「全部通过」：

```
✅ 数据库可读（表 records 存在）：N 条记录
✅ GET /summary：状态码 200，count=N，total_cents=...
✅ 对账：明细之和 ... = 总额 ...（分）
全部通过
```

> 三行任何一行变红，就**从第一行红的那句开始修** —— 输出顺序就是排查顺序。

## 数据在哪

- 存在 **`records.db`**（就在项目目录里，SQLite 单文件）
- ⚠️ 它被 `.gitignore` 忽略：**不在 git 里，删了 git 救不回来** —— 动数据之前先把 `records.db` 复制一份备份

## 出问题了看哪

1. **`排错速查.md`** —— 端口被占用 / 路径写错 / 依赖没装，三类高频故障的特征与修法
2. 两个最常踩的坑：
   - 改了 `server.js` **必须重启服务**才生效（`index.html` 刷新就重读）
   - 页面报 `Failed to fetch` → 先确认服务在跑：`netstat -ano | findstr LISTENING | findstr :3000`

## 文件都是干什么的

| 文件 | 作用 |
|---|---|
| `server.js` | 后端：发页面 + 4 个接口（`GET /records`、`GET /summary`、`POST /records`、`DELETE /records/:id`）；SQL 集中写在数据访问函数里 |
| `index.html` | 前端页面：保存、列表、总金额、删除 |
| `records.db` | SQLite 数据文件（**不在 git 里**） |
| `check.js` | 自检脚本：库可读 / 接口活着 / 明细之和 = 总额 |
| `Spec-v1.md` | 规格：做什么、不做什么、质量约束 Q1–Q4、已知限制 L1 |
| `API-v1.md` | 接口约定：路径、状态码、错误说明 |
| `排错速查.md` | 常见故障特征与修法 |
| `选题卡.md` | 最初的选题（历史文档） |

## 这一版不做什么

- 没有登录、多人、分类、统计图表
- 重复提交没有后端防护（详见 `Spec-v1.md` 第七章「已知限制 L1」）
