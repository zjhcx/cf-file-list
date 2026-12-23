const MAX_LIMIT = 100;
const DEFAULT_LIMIT = 50;
const SORT_COLUMNS = new Map([
  ["id", "id"],
  ["name", "name"],
  ["size", "size"],
  ["type", "mime_type"],
  ["modifiedAt", "modified_at"],
  ["createdAt", "created_at"],
  ["updatedAt", "updated_at"],
]);

/**
 * Handle authenticated management API requests under /ui/api/*.
 */
export async function handleUiApi(request, env, accessUser) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  if (method === "OPTIONS") {
    return new Response(null, { status: 204 });
  }

  if (path === "/ui/api/health" && method === "GET") {
    return json({ ok: true, access: { mode: accessUser.mode, email: accessUser.email } });
  }

  if (path === "/ui/api/me" && method === "GET") {
    return json({ user: accessUser });
  }

  if (path === "/ui/api/types" && method === "GET") {
    return listTypes(env.DB);
  }

  if (path === "/ui/api/files") {
    if (method === "GET") return listFiles(request, env.DB);
    if (method === "POST") return createFile(request, env.DB);
    return json({ error: "Method not allowed" }, 405);
  }

  const match = path.match(/^\/ui\/api\/files\/(\d+)$/);
  if (match) {
    const id = Number(match[1]);
    if (method === "GET") return getFile(env.DB, id);
    if (method === "PUT" || method === "PATCH") return updateFile(request, env.DB, id);
    if (method === "DELETE") return deleteFile(env.DB, id);
    return json({ error: "Method not allowed" }, 405);
  }

  return json({ error: "Not found" }, 404);
}

async function listTypes(db) {
  const result = await db
    .prepare(
      `SELECT mime_type AS type, COUNT(*) AS count
       FROM files
       GROUP BY mime_type
       ORDER BY count DESC, mime_type ASC`,
    )
    .all();

  return json({
    types: result.results.map((row) => ({ type: row.type, count: row.count })),
  });
}

async function listFiles(request, db) {
  const url = new URL(request.url);
  const q = normalizeOptionalString(url.searchParams.get("q"));
  const type = normalizeOptionalString(url.searchParams.get("type"));
  const limit = clampInteger(url.searchParams.get("limit"), DEFAULT_LIMIT, 1, MAX_LIMIT);
  const offset = clampInteger(url.searchParams.get("offset"), 0, 0, Number.MAX_SAFE_INTEGER);
  const sort = SORT_COLUMNS.get(url.searchParams.get("sort")) || "modified_at";
  const order = url.searchParams.get("order")?.toLowerCase() === "asc" ? "ASC" : "DESC";

  const where = [];
  const bindings = [];

  if (q) {
    where.push("(name LIKE ? ESCAPE '\\' OR link LIKE ? ESCAPE '\\' OR mime_type LIKE ? ESCAPE '\\')");
    const pattern = `%${escapeLike(q)}%`;
    bindings.push(pattern, pattern, pattern);
  }

  if (type) {
    where.push("mime_type = ?");
    bindings.push(type);
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const [rows, stats, globalStats] = await Promise.all([
    db
      .prepare(
        `SELECT id, name, size, mime_type, modified_at, link, created_at, updated_at
         FROM files
         ${whereSql}
         ORDER BY ${sort} ${order}, id DESC
         LIMIT ? OFFSET ?`,
      )
      .bind(...bindings, limit, offset)
      .all(),
    db
      .prepare(`SELECT COUNT(*) AS total, COALESCE(SUM(size), 0) AS total_size FROM files ${whereSql}`)
      .bind(...bindings)
      .first(),
    db
      .prepare(`SELECT COUNT(*) AS total_files, COALESCE(SUM(size), 0) AS total_size, COUNT(DISTINCT mime_type) AS type_count FROM files`)
      .first(),
  ]);

  return json({
    files: rows.results.map(toApiFile),
    total: stats.total,
    totalSize: stats.total_size,
    stats: {
      totalFiles: globalStats.total_files,
      totalSize: globalStats.total_size,
      typeCount: globalStats.type_count,
    },
    limit,
    offset,
  });
}

async function getFile(db, id) {
  const row = await db
    .prepare(
      `SELECT id, name, size, mime_type, modified_at, link, created_at, updated_at
       FROM files
       WHERE id = ?`,
    )
    .bind(id)
    .first();

  if (!row) return json({ error: "File not found" }, 404);
  return json({ file: toApiFile(row) });
}

async function createFile(request, db) {
  const body = await readJsonBody(request);
  const parsed = validateCreatePayload(body);
  if (parsed.error) return json({ error: parsed.error }, 400);

  const { name, size, mimeType, modifiedAt, link } = parsed.data;
  const now = new Date().toISOString();

  const row = await db
    .prepare(
      `INSERT INTO files (name, size, mime_type, modified_at, link, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       RETURNING id, name, size, mime_type, modified_at, link, created_at, updated_at`,
    )
    .bind(name, size, mimeType, modifiedAt, link, now, now)
    .first();

  return json({ file: toApiFile(row) }, 201);
}

async function updateFile(request, db, id) {
  const existing = await db
    .prepare(
      `SELECT id, name, size, mime_type, modified_at, link, created_at, updated_at
       FROM files
       WHERE id = ?`,
    )
    .bind(id)
    .first();

  if (!existing) return json({ error: "File not found" }, 404);

  const body = await readJsonBody(request);
  const parsed = validateUpdatePayload(body, existing);
  if (parsed.error) return json({ error: parsed.error }, 400);

  const { name, size, mimeType, modifiedAt, link } = parsed.data;
  const now = new Date().toISOString();

  const row = await db
    .prepare(
      `UPDATE files
       SET name = ?, size = ?, mime_type = ?, modified_at = ?, link = ?, updated_at = ?
       WHERE id = ?
       RETURNING id, name, size, mime_type, modified_at, link, created_at, updated_at`,
    )
    .bind(name, size, mimeType, modifiedAt, link, now, id)
    .first();

  return json({ file: toApiFile(row) });
}

async function deleteFile(db, id) {
  const deleted = await db
    .prepare(`DELETE FROM files WHERE id = ? RETURNING id, name`)
    .bind(id)
    .first();

  if (!deleted) return json({ error: "File not found" }, 404);
  return json({ deleted: true, id: deleted.id, name: deleted.name });
}

async function readJsonBody(request) {
  let text = "";
  try {
    text = await request.text();
  } catch {
    throw createHttpError(400, "Failed to read request body");
  }
  if (!text.trim()) {
    throw createHttpError(400, "Request body must be valid JSON");
  }
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Expected JSON object");
    }
    return parsed;
  } catch {
    throw createHttpError(400, "Invalid JSON payload");
  }
}

function validateCreatePayload(body) {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) return { error: "文件名不能为空" };
  if (name.length > 512) return { error: "文件名长度不能超过 512 个字符" };

  const size = Number(body.size);
  if (!Number.isInteger(size) || size < 0) {
    return { error: "文件大小必须为非负整数（字节）" };
  }

  const rawType = body.type ?? body.mimeType ?? body.mime_type;
  const mimeType =
    typeof rawType === "string" && rawType.trim()
      ? rawType.trim()
      : "application/octet-stream";
  if (mimeType.length > 255) return { error: "MIME 类型长度不能超过 255 个字符" };

  const rawLink = typeof body.link === "string" ? body.link.trim() : "";
  if (!isValidHttpUrl(rawLink)) {
    return { error: "链接必须是有效的 http:// 或 https:// URL" };
  }

  const rawModified = body.modifiedAt ?? body.modified_at;
  const modifiedAt = parseIsoTimestamp(rawModified, new Date().toISOString());
  if (!modifiedAt) {
    return { error: "修改时间必须是有效的日期时间格式" };
  }

  return {
    data: { name, size, mimeType, modifiedAt, link: rawLink },
  };
}

function validateUpdatePayload(body, existing) {
  const name =
    body.name !== undefined
      ? typeof body.name === "string"
        ? body.name.trim()
        : ""
      : existing.name;
  if (!name) return { error: "文件名不能为空" };
  if (name.length > 512) return { error: "文件名长度不能超过 512 个字符" };

  const size = body.size !== undefined ? Number(body.size) : existing.size;
  if (!Number.isInteger(size) || size < 0) {
    return { error: "文件大小必须为非负整数（字节）" };
  }

  const rawType = body.type ?? body.mimeType ?? body.mime_type;
  const mimeType =
    rawType !== undefined
      ? typeof rawType === "string" && rawType.trim()
        ? rawType.trim()
        : "application/octet-stream"
      : existing.mime_type;
  if (mimeType.length > 255) return { error: "MIME 类型长度不能超过 255 个字符" };

  const link =
    body.link !== undefined
      ? typeof body.link === "string"
        ? body.link.trim()
        : ""
      : existing.link;
  if (!isValidHttpUrl(link)) {
    return { error: "链接必须是有效的 http:// 或 https:// URL" };
  }

  const rawModified = body.modifiedAt ?? body.modified_at;
  const modifiedAt =
    rawModified !== undefined
      ? parseIsoTimestamp(rawModified, null)
      : existing.modified_at;
  if (!modifiedAt) {
    return { error: "修改时间必须是有效的日期时间格式" };
  }

  return {
    data: { name, size, mimeType, modifiedAt, link },
  };
}

function isValidHttpUrl(value) {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function parseIsoTimestamp(value, fallback) {
  if (value === undefined || value === null || value === "") return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

function normalizeOptionalString(value) {
  if (typeof value !== "string") return "";
  return value.trim();
}

function clampInteger(value, fallback, min, max) {
  const number = Number(value);
  if (!Number.isInteger(number)) return fallback;
  return Math.min(Math.max(number, min), max);
}

function escapeLike(value) {
  return value.replaceAll("\\", "\\\\").replaceAll("%", "\\%").replaceAll("_", "\\_");
}

function toApiFile(row) {
  return {
    id: row.id,
    name: row.name,
    size: row.size,
    type: row.mime_type,
    modifiedAt: row.modified_at,
    link: row.link,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function createHttpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
