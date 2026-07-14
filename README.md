# Cloudflare Workers 文件列表

这是一个基于 Cloudflare Workers + D1 的文件元数据列表程序。它不存储文件内容，只保存文件名、大小、类型、修改时间和外部链接。

## 功能

- 纯 HTML 前端：访问 `/` 查看和搜索文件列表
- 只读 API：查询文件元数据
- D1 存储：`files` 表保存文件元数据
- 写入限制：Web UI 和 API 不提供新增、更新、删除，只允许通过 D1 数据库编辑
- CORS：默认允许跨域调用 API

## 初始化

安装依赖：

```sh
npm install
```

创建 D1 数据库：

```sh
npx wrangler d1 create cf-file-list
```

把命令输出里的 `database_id` 填到 `wrangler.toml`：

```toml
[[d1_databases]]
binding = "DB"
database_name = "cf-file-list"
database_id = "你的-database-id"
```

初始化表结构：

```sh
npm run db:migrate
```

导入示例文件列表：

```sh
npm run db:seed
```

本地开发：

```sh
npm run db:migrate:local
npm run db:seed:local
npm run dev
```

部署：

```sh
npm run deploy
```

## API

Web UI 和 API 均为只读。所有写入操作请通过 Cloudflare D1 执行 SQL。

### 健康检查

```http
GET /api/health
```

### 列表

```http
GET /api/files?q=&type=&limit=50&offset=0&sort=modifiedAt&order=desc
```

支持的 `sort`：`id`、`name`、`size`、`type`、`modifiedAt`、`createdAt`、`updatedAt`。

### 获取单个文件

```http
GET /api/files/1
```

### 写请求

```http
POST /api/files
PATCH /api/files/1
PUT /api/files/1
DELETE /api/files/1
```

以上请求都会返回 `405 Method not allowed`。

## 通过 D1 编辑数据

新增：

```sql
INSERT INTO files (name, size, mime_type, modified_at, link)
VALUES ('photo.png', 123456, 'image/png', '2026-07-14T10:00:00.000Z', 'https://example.com/photo.png');
```

更新：

```sql
UPDATE files
SET name = 'new-name.png',
    link = 'https://example.com/new-name.png',
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 1;
```

删除：

```sql
DELETE FROM files WHERE id = 1;
```

远程执行 SQL 文件：

```sh
npx wrangler d1 execute cf-file-list --remote --file=./your-edit.sql
```

## 数据结构

API 返回的文件对象：

```json
{
  "id": 1,
  "name": "photo.png",
  "size": 123456,
  "type": "image/png",
  "modifiedAt": "2026-07-14T10:00:00.000Z",
  "link": "https://example.com/photo.png",
  "createdAt": "2026-07-14T10:01:00.000Z",
  "updatedAt": "2026-07-14T10:01:00.000Z"
}
```
