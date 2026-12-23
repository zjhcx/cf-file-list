import { verifyCfAccess, accessErrorHtml } from "./access.js";
import { handleUiApi } from "./ui-api.js";
import { UI_HTML } from "./ui.js";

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

export default {
  async fetch(request, env) {
    if (!env.DB) {
      return json({ error: "D1 binding DB is not configured" }, 500);
    }

    const url = new URL(request.url);

    if (request.method === "OPTIONS" && !url.pathname.startsWith("/ui")) {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }

    try {
      if (url.pathname === "/") {
        return html(INDEX_HTML);
      }

      if (url.pathname === "/ui") {
        const auth = await verifyCfAccess(request, env);
        if (!auth.ok) {
          return html(accessErrorHtml(auth), auth.status);
        }
        return Response.redirect(new URL("/ui/", url.origin), 302);
      }

      if (url.pathname === "/ui/" || url.pathname.startsWith("/ui/")) {
        const isApi = url.pathname === "/ui/api" || url.pathname.startsWith("/ui/api/");
        const auth = await verifyCfAccess(request, env);
        if (!auth.ok) {
          if (isApi) {
            return privateJson({ error: auth.error, code: auth.code }, auth.status);
          }
          return html(accessErrorHtml(auth), auth.status);
        }

        if (isApi) {
          return handleUiApi(request, env, auth.user);
        }

        if (url.pathname === "/ui/" || url.pathname === "/ui/index.html") {
          return html(UI_HTML);
        }

        return privateJson({ error: "Not found" }, 404);
      }

      if (url.pathname === "/api/health" && request.method === "GET") {
        return json({ ok: true });
      }

      if (url.pathname === "/api/files" && request.method === "GET") {
        return listFiles(request, env.DB);
      }

      if (url.pathname === "/api/files") {
        return methodNotAllowed();
      }

      const match = url.pathname.match(/^\/api\/files\/(\d+)$/);
      if (match) {
        const id = Number(match[1]);
        if (request.method === "GET") return getFile(env.DB, id);
        return methodNotAllowed();
      }

      return json({ error: "Not found" }, 404);
    } catch (error) {
      return json({ error: error.message || "Internal server error" }, error.status || 500);
    }
  },
};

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
    where.push("(name LIKE ? ESCAPE '\\' OR link LIKE ? ESCAPE '\\')");
    const pattern = `%${escapeLike(q)}%`;
    bindings.push(pattern, pattern);
  }

  if (type) {
    where.push("mime_type = ?");
    bindings.push(type);
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const [rows, count] = await Promise.all([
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
    db.prepare(`SELECT COUNT(*) AS total FROM files ${whereSql}`).bind(...bindings).first(),
  ]);

  return json({
    files: rows.results.map(toApiFile),
    total: count.total,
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

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      ...corsHeaders(),
    },
  });
}

function privateJson(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function html(body, status = 200) {
  return new Response(body, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function corsHeaders() {
  return {
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET,OPTIONS",
    "access-control-allow-headers": "content-type",
  };
}

function methodNotAllowed() {
  return json({ error: "Method not allowed; this API is read-only" }, 405);
}

const INDEX_HTML = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>文件列表</title>
  <style>
    :root {
      color-scheme: light dark;
      font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      background: Canvas;
      color: CanvasText;
    }
    body {
      margin: 0;
      padding: 24px;
    }
    main {
      max-width: 1100px;
      margin: 0 auto;
    }
    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 20px;
    }
    h1 {
      margin: 0;
      font-size: 24px;
      line-height: 1.2;
    }
    .toolbar {
      display: grid;
      gap: 12px;
      margin-bottom: 18px;
    }
    .toolbar {
      grid-template-columns: minmax(0, 1fr) auto;
    }
    input, button {
      min-height: 40px;
      box-sizing: border-box;
      border: 1px solid color-mix(in srgb, CanvasText 22%, transparent);
      border-radius: 6px;
      padding: 8px 10px;
      font: inherit;
      background: Canvas;
      color: CanvasText;
    }
    button {
      cursor: pointer;
      background: ButtonFace;
      color: ButtonText;
      white-space: nowrap;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th, td {
      border-bottom: 1px solid color-mix(in srgb, CanvasText 14%, transparent);
      padding: 10px 8px;
      text-align: left;
      vertical-align: top;
    }
    th {
      font-size: 13px;
    }
    td {
      overflow-wrap: anywhere;
    }
    .muted {
      color: color-mix(in srgb, CanvasText 60%, transparent);
    }
    .status {
      min-height: 22px;
      margin-bottom: 10px;
    }
    @media (max-width: 820px) {
      body { padding: 16px; }
      header, .toolbar { grid-template-columns: 1fr; display: grid; align-items: stretch; }
      table, thead, tbody, tr, th, td { display: block; }
      thead { display: none; }
      tr { border-bottom: 1px solid color-mix(in srgb, CanvasText 14%, transparent); padding: 10px 0; }
      td { border: 0; padding: 5px 0; }
      td::before { content: attr(data-label); display: block; font-size: 12px; font-weight: 700; }
    }
  </style>
</head>
<body>
  <main>
    <header>
      <h1>文件列表</h1>
      <button id="refresh" type="button">刷新</button>
    </header>

    <div class="toolbar">
      <input id="search" placeholder="搜索名称或链接">
      <button id="searchButton" type="button">搜索</button>
    </div>

    <div id="status" class="status muted"></div>
    <table>
      <thead>
        <tr>
          <th>ID</th>
          <th>名称</th>
          <th>大小</th>
          <th>类型</th>
          <th>修改时间</th>
          <th>链接</th>
        </tr>
      </thead>
      <tbody id="rows"></tbody>
    </table>
  </main>

  <script>
    const rows = document.querySelector("#rows");
    const status = document.querySelector("#status");
    const search = document.querySelector("#search");

    document.querySelector("#refresh").addEventListener("click", loadFiles);
    document.querySelector("#searchButton").addEventListener("click", loadFiles);
    search.addEventListener("keydown", (event) => {
      if (event.key === "Enter") loadFiles();
    });

    async function loadFiles() {
      setStatus("加载中...");
      const params = new URLSearchParams({ sort: "modifiedAt", order: "desc" });
      if (search.value.trim()) params.set("q", search.value.trim());
      const data = await request("/api/files?" + params.toString());
      rows.innerHTML = "";
      for (const file of data.files) rows.append(renderRow(file));
      setStatus("共 " + data.total + " 个文件");
    }

    function renderRow(file) {
      const tr = document.createElement("tr");
      tr.innerHTML =
        cell("ID", file.id) +
        cell("名称", escapeHtml(file.name)) +
        cell("大小", formatBytes(file.size)) +
        cell("类型", escapeHtml(file.type)) +
        cell("修改时间", new Date(file.modifiedAt).toLocaleString()) +
        '<td data-label="链接"><a href="' + escapeAttribute(file.link) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(file.link) + '</a></td>';

      return tr;
    }

    function cell(label, value) {
      return '<td data-label="' + label + '">' + value + '</td>';
    }

    async function request(url, options) {
      const response = await fetch(url, options);
      const data = await response.json();
      if (!response.ok) {
        setStatus(data.error || "请求失败");
        throw new Error(data.error || "Request failed");
      }
      return data;
    }

    function setStatus(message) {
      status.textContent = message;
    }

    function formatBytes(bytes) {
      if (bytes < 1024) return bytes + " B";
      const units = ["KB", "MB", "GB", "TB"];
      let value = bytes / 1024;
      let index = 0;
      while (value >= 1024 && index < units.length - 1) {
        value /= 1024;
        index += 1;
      }
      return value.toFixed(value >= 10 ? 1 : 2) + " " + units[index];
    }

    function escapeHtml(value) {
      return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
    }

    function escapeAttribute(value) {
      return escapeHtml(value);
    }

    loadFiles().catch((error) => setStatus(error.message));
  </script>
</body>
</html>`;
