# Cloudflare Workers 文件列表

这是一个基于 Cloudflare Workers + D1 的文件元数据列表程序。它不存储文件内容，只保存文件名、大小、类型、修改时间和外部链接。

## 功能

- 公开只读列表：访问 `/` 查看和搜索文件列表（对应只读 `/api/*`）
- 管理后台：访问 `/ui/` 进行新增、编辑、删除、筛选和排序（对应 `/ui/api/*`）
- Cloudflare Access 保护：`/ui/` 与 `/ui/api/*` 启用 CF Access JWT 校验（RS256 + JWKS 缓存）
- D1 存储：`files` 表保存文件元数据
- CORS：公开 `/api/*` 默认允许跨域；受保护的 `/ui/api/*` 仅限同源访问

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

## 管理后台（`/ui/` 与 `/ui/api`）

管理后台位于 `/ui/`（访问 `/ui` 会自动跳转至 `/ui/`），所有写操作均通过 `/ui/api/*` 完成：

- `GET /ui/api/health` — 健康检查及当前 Access 状态
- `GET /ui/api/me` — 当前已验证用户信息
- `GET /ui/api/types` — MIME 类型统计列表
- `GET /ui/api/files?q=&type=&limit=20&offset=0&sort=modifiedAt&order=desc` — 列表与全局统计
- `GET /ui/api/files/:id` — 获取单个文件
- `POST /ui/api/files` — 新增文件
- `PUT /ui/api/files/:id` / `PATCH /ui/api/files/:id` — 更新文件
- `DELETE /ui/api/files/:id` — 删除文件

### 启用 Cloudflare Access

Worker 内置了对 `/ui`、`/ui/` 和 `/ui/api/*` 的 Cloudflare Access JWT 校验（校验 `Cf-Access-Jwt-Assertion` 请求头或 `CF_Authorization` Cookie，基于 RS256 与 `/cdn-cgi/access/certs` JWKS 缓存，默认 fail-closed）。

1. **在 Cloudflare Zero Trust 控制台创建 Access 应用**：
   - 创建 Self-hosted Application，Domain 设为你的域名，Path 设为 `ui`（覆盖 `/ui`、`/ui/`、`/ui/api/*`）
   - 配置允许访问的策略（Policy）
   - 复制应用的 **Application Audience (AUD) Tag** 和你的 **Team Domain**（如 `your-team.cloudflareaccess.com`）

2. **配置 Worker 环境变量**：

   ```sh
   npx wrangler secret put CF_ACCESS_TEAM_DOMAIN
   npx wrangler secret put CF_ACCESS_AUD
   ```

   （支持用逗号分隔多个 `CF_ACCESS_AUD`。）

3. **本地开发跳过 CF Access**：

   复制 `.dev.vars.example` 为 `.dev.vars`，其中 `DISABLE_CF_ACCESS=true` 仅用于本地 `wrangler dev`，**切勿在生产环境设置**。

