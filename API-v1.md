# API v1 · 记账应用接口设计

- 对应 Spec：`Spec-v1.md`（v1.1）
- 服务：`server.js`（Node 自带 `http` 模块），端口 `3000`
- 约定：请求体与响应体都是 **JSON**；响应头 `Content-Type: application/json; charset=utf-8`

## 接口一览

| # | 方法 | 路径 | 干什么 | 参数 / 请求体 | 成功状态码 | 返回 |
|---|---|---|---|---|---|---|
| 1 | `GET` | `/records` | 看最近几笔 | 查询参数 `?limit=5`（可省，默认 5） | `200` | `{ok, count, records: [...]}` |
| 2 | `POST` | `/records` | 记一笔 | 请求体 `{amount_cents, note}`（`note` 可省） | `201` | `{ok, record: {...}}` |
| 3 | `GET` | `/summary` | 看总金额 | 无 | `200` | `{ok, count, total_cents}` |

## 三条硬约定

1. **路径只写「东西」**：`/records`、`/summary`；动词交给方法（`GET` / `POST`）。
   ❌ `/getRecords`、`/addRecord`
2. **读用 `GET`，写用 `POST`**。`GET /records` 刷新一百次也不会新增记录。
3. **`id` 和 `created_at` 由服务生成**，页面不传；页面只传 `amount_cents` 和 `note`。

## 参数细节

- `limit`：整数，1~50；不传默认 **5**；超过 50 按 50 处理。
- `amount_cents`：**正整数**（单位：分）。`12.34 元` → `1234`。
- `note`：字符串，可为空 / 不传。

## 逐接口说明

### 1. `GET /records` —— 最近几笔

**请求**

```
GET http://localhost:3000/records?limit=2
```

**响应 `200`**

```json
{
  "ok": true,
  "count": 2,
  "records": [
    { "id": 2, "amount_cents": 500,  "note": "",     "created_at": "2026-10-31 09:12" },
    { "id": 1, "amount_cents": 1234, "note": "午饭", "created_at": "2026-10-30 14:03" }
  ]
}
```

> `records` 是**数组**（`[...]`），按 `created_at` **倒序**（最新在前）。
> 一条记录都没有时：`{ "ok": true, "count": 0, "records": [] }`。

### 2. `POST /records` —— 记一笔

**请求**

```
POST http://localhost:3000/records
```

**请求体**

```json
{ "amount_cents": 1234, "note": "午饭" }
```

**响应 `201`**

```json
{
  "ok": true,
  "record": { "id": 3, "amount_cents": 1234, "note": "午饭", "created_at": "2026-11-02 16:40" }
}
```

**出错时**

| 情况 | 状态码 | 响应体 |
|---|---|---|
| 缺 `amount_cents` | `400` | `{ "ok": false, "error": "缺少 amount_cents" }` |
| `amount_cents` 不是正整数 | `400` | `{ "ok": false, "error": "amount_cents 必须是正整数（单位：分）" }` |
| 路径写错 | `404` | `{ "ok": false, "error": "没有这个接口" }` |

### 3. `GET /summary` —— 总金额

**请求**

```
GET http://localhost:3000/summary
```

**响应 `200`**

```json
{ "ok": true, "count": 2, "total_cents": 1734 }
```

> `total_cents` 必须是**从记录算出来的**（求和），不是另存一个变量 —— 对应 Spec 的「关键约束一」。

## 还不做的（第一版）

- 不做分页、筛选、搜索
- 不做 `PUT` / `DELETE`（删除留到第二版）
- 不做鉴权、不做多用户
- 不做分类与统计图表

## 变更记录

| 版本 | 日期 | 改了什么 | 为什么 |
|---|---|---|---|
| v1 | 2026-11-02 | 初版：3 个接口（GET/POST `/records`、GET `/summary`） | 对应 Spec 的 3 件事 |
