export const UI_HTML = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Cloudflare Workers 文件元数据管理后台，受 Cloudflare Access 保护。">
  <title>文件管理控制台</title>
  <style>
    :root {
      color-scheme: light;
      --bg: #f5f6f8;
      --surface: #ffffff;
      --surface-subtle: #f9fafb;
      --text: #111827;
      --text-secondary: #4b5563;
      --text-muted: #6b7280;
      --border: #e5e7eb;
      --border-strong: #d1d5db;
      --accent: #0f62fe;
      --accent-hover: #0353e9;
      --accent-soft: #eef4ff;
      --danger: #dc2626;
      --danger-hover: #b91c1c;
      --danger-soft: #fef2f2;
      --success: #059669;
      --success-soft: #ecfdf5;
      --warn: #b45309;
      --warn-soft: #fffbeb;
      --shadow-sm: 0 1px 2px rgba(17, 24, 39, 0.05);
      --shadow-lg: 0 18px 48px rgba(17, 24, 39, 0.14);
      --radius: 10px;
      --radius-sm: 7px;
      --font: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
      --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }

    html[data-theme="dark"] {
      color-scheme: dark;
      --bg: #0d1015;
      --surface: #151921;
      --surface-subtle: #1b202b;
      --text: #f3f4f6;
      --text-secondary: #cbd5e1;
      --text-muted: #94a3b8;
      --border: #262d3b;
      --border-strong: #374151;
      --accent: #3b82f6;
      --accent-hover: #2563eb;
      --accent-soft: rgba(59, 130, 246, 0.14);
      --danger: #ef4444;
      --danger-hover: #dc2626;
      --danger-soft: rgba(239, 68, 68, 0.14);
      --success: #10b981;
      --success-soft: rgba(16, 185, 129, 0.14);
      --warn: #f59e0b;
      --warn-soft: rgba(245, 158, 11, 0.14);
      --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.35);
      --shadow-lg: 0 20px 56px rgba(0, 0, 0, 0.55);
    }

    * { box-sizing: border-box; }

    body {
      margin: 0;
      min-height: 100vh;
      background: var(--bg);
      color: var(--text);
      font-family: var(--font);
      font-size: 14px;
      line-height: 1.5;
      -webkit-font-smoothing: antialiased;
    }

    .shell {
      max-width: 1200px;
      margin: 0 auto;
      padding: 24px 20px 48px;
    }

    /* Header */
    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
      margin-bottom: 20px;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
    }

    .brand-icon {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      background: var(--accent-soft);
      color: var(--accent);
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }

    .brand h1 {
      margin: 0;
      font-size: 20px;
      font-weight: 650;
      letter-spacing: -0.02em;
      line-height: 1.2;
    }

    .brand-sub {
      margin: 2px 0 0;
      font-size: 12px;
      color: var(--text-muted);
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }

    .access-chip {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 1px 8px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 500;
      background: var(--success-soft);
      color: var(--success);
    }

    .access-chip.is-local {
      background: var(--warn-soft);
      color: var(--warn);
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    /* Buttons */
    button, .btn-link {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      min-height: 36px;
      padding: 0 13px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      font: inherit;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      text-decoration: none;
      white-space: nowrap;
      transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease, transform 0.08s ease;
    }

    button:hover, .btn-link:hover {
      background: var(--surface-subtle);
      border-color: var(--border-strong);
    }

    button:active, .btn-link:active {
      transform: translateY(1px);
    }

    button:focus-visible, .btn-link:focus-visible, input:focus-visible, select:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 1px;
    }

    button:disabled {
      opacity: 0.55;
      cursor: not-allowed;
      transform: none;
    }

    .btn-primary {
      background: var(--accent);
      border-color: var(--accent);
      color: #ffffff;
    }

    .btn-primary:hover {
      background: var(--accent-hover);
      border-color: var(--accent-hover);
      color: #ffffff;
    }

    .btn-danger {
      background: var(--danger);
      border-color: var(--danger);
      color: #ffffff;
    }

    .btn-danger:hover {
      background: var(--danger-hover);
      border-color: var(--danger-hover);
      color: #ffffff;
    }

    .btn-icon {
      width: 34px;
      min-height: 34px;
      padding: 0;
    }

    .btn-ghost {
      border-color: transparent;
      background: transparent;
      color: var(--text-secondary);
    }

    .btn-ghost:hover {
      background: var(--surface-subtle);
      border-color: var(--border);
      color: var(--text);
    }

    .btn-ghost.danger:hover {
      background: var(--danger-soft);
      border-color: transparent;
      color: var(--danger);
    }

    /* Compact summary strip */
    .summary {
      display: flex;
      align-items: center;
      gap: 20px;
      flex-wrap: wrap;
      padding: 12px 16px;
      margin-bottom: 16px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      box-shadow: var(--shadow-sm);
    }

    .summary-item {
      display: flex;
      align-items: baseline;
      gap: 6px;
    }

    .summary-label {
      font-size: 12px;
      color: var(--text-muted);
    }

    .summary-value {
      font-size: 15px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      color: var(--text);
    }

    .summary-sep {
      width: 1px;
      height: 16px;
      background: var(--border);
    }

    .summary-spacer {
      flex: 1;
    }

    .api-hint {
      font-family: var(--mono);
      font-size: 11px;
      color: var(--text-muted);
    }

    /* Main Panel */
    .panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      box-shadow: var(--shadow-sm);
      overflow: hidden;
    }

    .toolbar {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto auto auto auto;
      gap: 10px;
      padding: 14px 16px;
      border-bottom: 1px solid var(--border);
      background: var(--surface);
    }

    .search-wrap {
      position: relative;
      display: flex;
      align-items: center;
      min-width: 0;
    }

    .search-wrap svg {
      position: absolute;
      left: 11px;
      color: var(--text-muted);
      pointer-events: none;
    }

    input, select {
      width: 100%;
      min-height: 36px;
      padding: 0 11px;
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      background: var(--surface-subtle);
      color: var(--text);
      font: inherit;
      font-size: 13px;
      transition: border-color 0.14s ease, background-color 0.14s ease;
    }

    input:focus, select:focus {
      background: var(--surface);
      border-color: var(--accent);
      outline: none;
    }

    .search-wrap input {
      padding-left: 34px;
    }

    .toolbar select {
      width: auto;
      min-width: 132px;
      background: var(--surface);
    }

    /* Table */
    .table-wrap {
      width: 100%;
      overflow-x: auto;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
    }

    th {
      text-align: left;
      font-size: 12px;
      font-weight: 600;
      color: var(--text-muted);
      padding: 11px 16px;
      background: var(--surface-subtle);
      border-bottom: 1px solid var(--border);
      white-space: nowrap;
    }

    td {
      padding: 12px 16px;
      border-bottom: 1px solid var(--border);
      vertical-align: middle;
      font-size: 13px;
    }

    tbody tr {
      transition: background-color 0.12s ease;
    }

    tbody tr:hover {
      background: var(--surface-subtle);
    }

    tbody tr:last-child td {
      border-bottom: 0;
    }

    .col-file { width: 42%; }
    .col-size { width: 12%; }
    .col-type { width: 17%; }
    .col-time { width: 17%; }
    .col-actions { width: 12%; text-align: right; }

    .file-cell {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
    }

    .thumb {
      width: 40px;
      height: 40px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--surface-subtle);
      overflow: hidden;
      flex-shrink: 0;
      display: grid;
      place-items: center;
      color: var(--text-muted);
    }

    .thumb img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .file-meta {
      min-width: 0;
      flex: 1;
    }

    .file-name {
      font-weight: 600;
      color: var(--text);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .file-link-row {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-top: 2px;
      min-width: 0;
    }

    .file-link {
      color: var(--text-muted);
      text-decoration: none;
      font-size: 12px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .file-link:hover {
      color: var(--accent);
      text-decoration: underline;
    }

    .copy-btn {
      width: 22px;
      min-height: 22px;
      padding: 0;
      border: 0;
      background: transparent;
      color: var(--text-muted);
      border-radius: 5px;
      flex-shrink: 0;
    }

    .copy-btn:hover {
      background: var(--accent-soft);
      color: var(--accent);
    }

    .size-text {
      font-variant-numeric: tabular-nums;
      color: var(--text-secondary);
      white-space: nowrap;
    }

    .mime-pill {
      display: inline-block;
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      padding: 2px 8px;
      border-radius: 6px;
      background: var(--surface-subtle);
      border: 1px solid var(--border);
      font-family: var(--mono);
      font-size: 11px;
      color: var(--text-secondary);
      vertical-align: middle;
    }

    .time-text {
      font-variant-numeric: tabular-nums;
      color: var(--text-secondary);
      font-size: 12px;
      white-space: nowrap;
    }

    .row-actions {
      display: inline-flex;
      align-items: center;
      justify-content: flex-end;
      gap: 4px;
    }

    /* Footer / Pagination */
    .panel-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 16px;
      border-top: 1px solid var(--border);
      background: var(--surface-subtle);
      font-size: 12px;
      color: var(--text-muted);
      flex-wrap: wrap;
    }

    .pager {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .pager button {
      min-height: 30px;
      padding: 0 10px;
      font-size: 12px;
    }

    /* Empty / Loading State */
    .empty-state {
      padding: 56px 24px;
      text-align: center;
      color: var(--text-muted);
    }

    .empty-state svg {
      margin-bottom: 10px;
      opacity: 0.5;
    }

    .empty-title {
      font-size: 15px;
      font-weight: 600;
      color: var(--text);
      margin-bottom: 4px;
    }

    .empty-desc {
      font-size: 13px;
      margin-bottom: 16px;
    }

    /* Modals */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.45);
      backdrop-filter: blur(2px);
      display: grid;
      place-items: center;
      padding: 20px;
      z-index: 50;
    }

    .modal-backdrop[hidden] {
      display: none;
    }

    .modal {
      width: 100%;
      max-width: 520px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      box-shadow: var(--shadow-lg);
      overflow: hidden;
      animation: modalIn 0.16s ease;
    }

    @keyframes modalIn {
      from { opacity: 0; transform: translateY(8px) scale(0.985); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }

    .modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 20px;
      border-bottom: 1px solid var(--border);
    }

    .modal-header h2 {
      margin: 0;
      font-size: 16px;
      font-weight: 650;
    }

    .modal-body {
      padding: 18px 20px;
      display: grid;
      gap: 14px;
    }

    .field {
      display: grid;
      gap: 5px;
    }

    .field-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }

    .field label {
      font-size: 12px;
      font-weight: 600;
      color: var(--text-secondary);
    }

    .field-hint {
      font-size: 11px;
      color: var(--text-muted);
    }

    .preview-box {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 12px;
      border: 1px dashed var(--border-strong);
      border-radius: 8px;
      background: var(--surface-subtle);
    }

    .preview-box img {
      width: 52px;
      height: 52px;
      object-fit: cover;
      border-radius: 6px;
      border: 1px solid var(--border);
      background: var(--surface);
    }

    .preview-box span {
      font-size: 12px;
      color: var(--text-muted);
      overflow-wrap: anywhere;
    }

    .form-error {
      padding: 9px 12px;
      border-radius: 8px;
      background: var(--danger-soft);
      color: var(--danger);
      font-size: 12px;
      font-weight: 500;
    }

    .form-error[hidden] {
      display: none;
    }

    .modal-footer {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 8px;
      padding: 14px 20px;
      border-top: 1px solid var(--border);
      background: var(--surface-subtle);
    }

    /* Toast */
    .toast-region {
      position: fixed;
      right: 20px;
      bottom: 20px;
      display: grid;
      gap: 8px;
      z-index: 80;
      pointer-events: none;
    }

    .toast {
      pointer-events: auto;
      min-width: 220px;
      max-width: 360px;
      padding: 10px 14px;
      border-radius: 9px;
      background: var(--text);
      color: var(--surface);
      font-size: 13px;
      font-weight: 500;
      box-shadow: var(--shadow-lg);
      animation: toastIn 0.18s ease;
    }

    .toast.is-error {
      background: var(--danger);
      color: #ffffff;
    }

    @keyframes toastIn {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0); }
    }

    /* Responsive */
    @media (max-width: 860px) {
      .shell { padding: 16px 12px 40px; }
      .toolbar { grid-template-columns: 1fr 1fr; }
      .search-wrap { grid-column: 1 / -1; }
      .summary-sep, .api-hint { display: none; }
      .field-row { grid-template-columns: 1fr; }
      table, thead, tbody, tr, td { display: block; width: auto; }
      thead { display: none; }
      tbody tr {
        padding: 14px 16px;
        border-bottom: 1px solid var(--border);
      }
      td {
        border: 0;
        padding: 4px 0;
        text-align: left;
      }
      .col-actions {
        text-align: left;
        margin-top: 8px;
      }
      .row-actions {
        justify-content: flex-start;
      }
    }
  </style>
</head>
<body>
  <div class="shell">
    <header class="topbar">
      <div class="brand">
        <div class="brand-icon" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>
            <polyline points="14 2 14 8 20 8"/>
          </svg>
        </div>
        <div>
          <h1>文件管理控制台</h1>
          <div class="brand-sub">
            <span id="accessBadge" class="access-chip">CF Access 已保护</span>
            <span id="userEmail" class="muted">正在验证身份...</span>
          </div>
        </div>
      </div>

      <div class="header-actions">
        <a class="btn-link" href="/" id="publicViewLink" title="查看公开只读文件列表">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
            <polyline points="15 3 21 3 21 9"/>
            <line x1="10" y1="14" x2="21" y2="3"/>
          </svg>
          公开列表
        </a>
        <button id="themeToggle" type="button" class="btn-icon" title="切换浅色/深色主题" aria-label="切换主题">
          <svg id="themeIcon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
          </svg>
        </button>
        <button id="addButton" type="button" class="btn-primary">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="12" y1="5" x2="12" y2="19"/>
            <line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          新增文件
        </button>
      </div>
    </header>

    <section class="summary" aria-label="统计摘要">
      <div class="summary-item">
        <span class="summary-label">文件总数</span>
        <span id="statCount" class="summary-value">-</span>
      </div>
      <div class="summary-sep" aria-hidden="true"></div>
      <div class="summary-item">
        <span class="summary-label">总体积</span>
        <span id="statSize" class="summary-value">-</span>
      </div>
      <div class="summary-sep" aria-hidden="true"></div>
      <div class="summary-item">
        <span class="summary-label">MIME 类型</span>
        <span id="statTypes" class="summary-value">-</span>
      </div>
      <div class="summary-spacer"></div>
      <span class="api-hint">API: /ui/api/files</span>
    </section>

    <main class="panel">
      <div class="toolbar">
        <div class="search-wrap">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8"/>
            <line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input id="searchInput" type="search" placeholder="搜索文件名、链接或 MIME 类型（按 / 聚焦）" aria-label="搜索文件">
        </div>

        <select id="typeFilter" aria-label="按类型筛选">
          <option value="">全部类型</option>
        </select>

        <select id="sortSelect" aria-label="排序字段">
          <option value="modifiedAt">按修改时间</option>
          <option value="name">按文件名</option>
          <option value="size">按文件大小</option>
          <option value="type">按 MIME 类型</option>
          <option value="id">按 ID</option>
        </select>

        <button id="orderToggle" type="button" class="btn-icon" title="切换升序/降序" aria-label="切换排序方向">
          <svg id="orderIcon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 5v14"/>
            <path d="m19 12-7 7-7-7"/>
          </svg>
        </button>

        <button id="refreshButton" type="button" class="btn-icon" title="刷新列表" aria-label="刷新列表">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
            <path d="M3 3v5h5"/>
            <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/>
            <path d="M16 16h5v5"/>
          </svg>
        </button>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th class="col-file">文件</th>
              <th class="col-size">大小</th>
              <th class="col-type">类型</th>
              <th class="col-time">修改时间</th>
              <th class="col-actions">操作</th>
            </tr>
          </thead>
          <tbody id="rows"></tbody>
        </table>
      </div>

      <div id="emptyState" class="empty-state" hidden>
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>
          <polyline points="14 2 14 8 20 8"/>
          <line x1="9" y1="15" x2="15" y2="15"/>
        </svg>
        <div class="empty-title" id="emptyTitle">暂无匹配文件</div>
        <div class="empty-desc" id="emptyDesc">尝试更换搜索关键词或添加新的文件记录。</div>
        <button id="emptyAction" type="button" class="btn-primary">新增文件</button>
      </div>

      <footer class="panel-footer">
        <span id="statusText">加载中...</span>
        <div class="pager">
          <button id="prevPage" type="button">上一页</button>
          <span id="pageInfo">1 / 1</span>
          <button id="nextPage" type="button">下一页</button>
        </div>
      </footer>
    </main>
  </div>

  <!-- Create / Edit Modal -->
  <div id="editorBackdrop" class="modal-backdrop" hidden role="dialog" aria-modal="true" aria-labelledby="editorTitle">
    <div class="modal">
      <div class="modal-header">
        <h2 id="editorTitle">新增文件</h2>
        <button id="closeEditor" type="button" class="btn-icon btn-ghost" aria-label="关闭">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>
      <form id="editorForm" novalidate>
        <div class="modal-body">
          <div id="formError" class="form-error" hidden></div>

          <div class="field">
            <label for="fieldName">文件名 *</label>
            <input id="fieldName" name="name" type="text" required placeholder="例如：wallpaper.jpg">
          </div>

          <div class="field">
            <label for="fieldLink">外部链接 *</label>
            <input id="fieldLink" name="link" type="url" required placeholder="https://example.com/wallpaper.jpg">
          </div>

          <div class="field-row">
            <div class="field">
              <label for="fieldSize">大小（字节） *</label>
              <input id="fieldSize" name="size" type="number" min="0" step="1" required placeholder="152660">
              <span id="sizePreview" class="field-hint">0 B</span>
            </div>

            <div class="field">
              <label for="fieldType">MIME 类型</label>
              <input id="fieldType" name="type" type="text" list="mimePresets" placeholder="image/jpeg">
              <datalist id="mimePresets">
                <option value="image/jpeg"></option>
                <option value="image/png"></option>
                <option value="image/webp"></option>
                <option value="image/gif"></option>
                <option value="video/mp4"></option>
                <option value="audio/mpeg"></option>
                <option value="application/pdf"></option>
                <option value="application/zip"></option>
                <option value="text/plain"></option>
                <option value="application/octet-stream"></option>
              </datalist>
            </div>
          </div>

          <div class="field">
            <label for="fieldModifiedAt">修改时间</label>
            <input id="fieldModifiedAt" name="modifiedAt" type="datetime-local">
          </div>

          <div id="imagePreviewBox" class="preview-box" hidden>
            <img id="imagePreview" alt="链接预览">
            <span id="imagePreviewCaption">图片链接预览</span>
          </div>
        </div>

        <div class="modal-footer">
          <button id="cancelEditor" type="button">取消</button>
          <button id="submitEditor" type="submit" class="btn-primary">保存</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Delete Confirm Modal -->
  <div id="deleteBackdrop" class="modal-backdrop" hidden role="dialog" aria-modal="true" aria-labelledby="deleteTitle">
    <div class="modal" style="max-width: 420px;">
      <div class="modal-header">
        <h2 id="deleteTitle">确认删除</h2>
        <button id="closeDelete" type="button" class="btn-icon btn-ghost" aria-label="关闭">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>
      <div class="modal-body">
        <p style="margin: 0; font-size: 13px; color: var(--text-secondary);">
          确定要删除文件记录 <strong id="deleteFileName" style="color: var(--text);"></strong> 吗？此操作仅删除数据库中的元数据记录，不会影响外部链接本身，但无法撤销。
        </p>
      </div>
      <div class="modal-footer">
        <button id="cancelDelete" type="button">取消</button>
        <button id="confirmDelete" type="button" class="btn-danger">确认删除</button>
      </div>
    </div>
  </div>

  <div id="toastRegion" class="toast-region" aria-live="polite"></div>

  <script>
    const API_BASE = "./api";
    const PAGE_LIMIT = 20;

    const state = {
      q: "",
      type: "",
      sort: "modifiedAt",
      order: "desc",
      offset: 0,
      total: 0,
      files: [],
      editingId: null,
      deletingFile: null,
    };

    const el = {
      accessBadge: document.querySelector("#accessBadge"),
      userEmail: document.querySelector("#userEmail"),
      themeToggle: document.querySelector("#themeToggle"),
      themeIcon: document.querySelector("#themeIcon"),
      addButton: document.querySelector("#addButton"),
      emptyAction: document.querySelector("#emptyAction"),
      statCount: document.querySelector("#statCount"),
      statSize: document.querySelector("#statSize"),
      statTypes: document.querySelector("#statTypes"),
      searchInput: document.querySelector("#searchInput"),
      typeFilter: document.querySelector("#typeFilter"),
      sortSelect: document.querySelector("#sortSelect"),
      orderToggle: document.querySelector("#orderToggle"),
      orderIcon: document.querySelector("#orderIcon"),
      refreshButton: document.querySelector("#refreshButton"),
      rows: document.querySelector("#rows"),
      emptyState: document.querySelector("#emptyState"),
      emptyTitle: document.querySelector("#emptyTitle"),
      emptyDesc: document.querySelector("#emptyDesc"),
      statusText: document.querySelector("#statusText"),
      prevPage: document.querySelector("#prevPage"),
      nextPage: document.querySelector("#nextPage"),
      pageInfo: document.querySelector("#pageInfo"),
      editorBackdrop: document.querySelector("#editorBackdrop"),
      editorTitle: document.querySelector("#editorTitle"),
      editorForm: document.querySelector("#editorForm"),
      formError: document.querySelector("#formError"),
      fieldName: document.querySelector("#fieldName"),
      fieldLink: document.querySelector("#fieldLink"),
      fieldSize: document.querySelector("#fieldSize"),
      sizePreview: document.querySelector("#sizePreview"),
      fieldType: document.querySelector("#fieldType"),
      fieldModifiedAt: document.querySelector("#fieldModifiedAt"),
      imagePreviewBox: document.querySelector("#imagePreviewBox"),
      imagePreview: document.querySelector("#imagePreview"),
      imagePreviewCaption: document.querySelector("#imagePreviewCaption"),
      closeEditor: document.querySelector("#closeEditor"),
      cancelEditor: document.querySelector("#cancelEditor"),
      submitEditor: document.querySelector("#submitEditor"),
      deleteBackdrop: document.querySelector("#deleteBackdrop"),
      deleteFileName: document.querySelector("#deleteFileName"),
      closeDelete: document.querySelector("#closeDelete"),
      cancelDelete: document.querySelector("#cancelDelete"),
      confirmDelete: document.querySelector("#confirmDelete"),
      toastRegion: document.querySelector("#toastRegion"),
    };

    // Theme setup
    function applyTheme(theme) {
      document.documentElement.setAttribute("data-theme", theme);
      localStorage.setItem("ui-theme", theme);
      el.themeIcon.innerHTML = theme === "dark"
        ? '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>'
        : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
    }

    const savedTheme = localStorage.getItem("ui-theme");
    const systemDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(savedTheme || (systemDark ? "dark" : "light"));

    el.themeToggle.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      applyTheme(current === "dark" ? "light" : "dark");
    });

    // Events
    let searchTimer = null;
    el.searchInput.addEventListener("input", () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        state.q = el.searchInput.value.trim();
        state.offset = 0;
        loadFiles();
      }, 220);
    });

    el.typeFilter.addEventListener("change", () => {
      state.type = el.typeFilter.value;
      state.offset = 0;
      loadFiles();
    });

    el.sortSelect.addEventListener("change", () => {
      state.sort = el.sortSelect.value;
      state.offset = 0;
      loadFiles();
    });

    el.orderToggle.addEventListener("click", () => {
      state.order = state.order === "desc" ? "asc" : "desc";
      el.orderIcon.innerHTML = state.order === "desc"
        ? '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>'
        : '<path d="M12 19V5"/><path d="m5 12 7-7 7 7"/>';
      state.offset = 0;
      loadFiles();
    });

    el.refreshButton.addEventListener("click", () => {
      loadTypes();
      loadFiles();
    });

    el.prevPage.addEventListener("click", () => {
      if (state.offset <= 0) return;
      state.offset = Math.max(0, state.offset - PAGE_LIMIT);
      loadFiles();
    });

    el.nextPage.addEventListener("click", () => {
      if (state.offset + PAGE_LIMIT >= state.total) return;
      state.offset += PAGE_LIMIT;
      loadFiles();
    });

    el.addButton.addEventListener("click", () => openEditor(null));
    el.emptyAction.addEventListener("click", () => openEditor(null));
    el.closeEditor.addEventListener("click", closeEditor);
    el.cancelEditor.addEventListener("click", closeEditor);
    el.editorBackdrop.addEventListener("click", (event) => {
      if (event.target === el.editorBackdrop) closeEditor();
    });

    el.closeDelete.addEventListener("click", closeDelete);
    el.cancelDelete.addEventListener("click", closeDelete);
    el.deleteBackdrop.addEventListener("click", (event) => {
      if (event.target === el.deleteBackdrop) closeDelete();
    });

    el.fieldSize.addEventListener("input", () => {
      const value = Number(el.fieldSize.value);
      el.sizePreview.textContent = Number.isInteger(value) && value >= 0 ? formatBytes(value) : "请输入非负整数";
    });

    el.fieldLink.addEventListener("input", updateImagePreview);
    el.fieldType.addEventListener("input", updateImagePreview);

    el.editorForm.addEventListener("submit", handleSave);
    el.confirmDelete.addEventListener("click", handleConfirmDelete);

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        if (!el.editorBackdrop.hidden) closeEditor();
        if (!el.deleteBackdrop.hidden) closeDelete();
      }
      if (event.key === "/" && document.activeElement.tagName !== "INPUT" && document.activeElement.tagName !== "TEXTAREA") {
        event.preventDefault();
        el.searchInput.focus();
      }
    });

    // Data loading
    async function loadMe() {
      try {
        const data = await request(API_BASE + "/me");
        const user = data.user || {};
        if (user.mode === "disabled") {
          el.accessBadge.textContent = "本地开发模式";
          el.accessBadge.classList.add("is-local");
          el.userEmail.textContent = "CF Access 已在本地禁用";
        } else {
          el.accessBadge.textContent = "CF Access 已验证";
          el.accessBadge.classList.remove("is-local");
          el.userEmail.textContent = user.email || user.sub || "已登录";
        }
      } catch (err) {
        el.userEmail.textContent = err.message || "身份信息获取失败";
      }
    }

    async function loadTypes() {
      try {
        const data = await request(API_BASE + "/types");
        const current = state.type;
        el.typeFilter.innerHTML = '<option value="">全部类型</option>';
        for (const item of data.types || []) {
          const opt = document.createElement("option");
          opt.value = item.type;
          opt.textContent = item.type + " (" + item.count + ")";
          if (item.type === current) opt.selected = true;
          el.typeFilter.append(opt);
        }
      } catch {
        // Keep existing options on transient error
      }
    }

    async function loadFiles() {
      el.statusText.textContent = "加载中...";
      const params = new URLSearchParams({
        sort: state.sort,
        order: state.order,
        limit: String(PAGE_LIMIT),
        offset: String(state.offset),
      });
      if (state.q) params.set("q", state.q);
      if (state.type) params.set("type", state.type);

      try {
        const data = await request(API_BASE + "/files?" + params.toString());
        state.files = data.files || [];
        state.total = data.total || 0;

        if (data.stats) {
          el.statCount.textContent = String(data.stats.totalFiles);
          el.statSize.textContent = formatBytes(data.stats.totalSize || 0);
          el.statTypes.textContent = String(data.stats.typeCount);
        }

        renderRows();
        updatePager();
      } catch (err) {
        el.statusText.textContent = err.message || "加载失败";
        showToast(err.message || "加载文件列表失败", true);
      }
    }

    function renderRows() {
      el.rows.innerHTML = "";
      if (state.files.length === 0) {
        el.emptyState.hidden = false;
        const hasFilter = Boolean(state.q || state.type);
        el.emptyTitle.textContent = hasFilter ? "未找到匹配的文件" : "暂无文件记录";
        el.emptyDesc.textContent = hasFilter ? "请尝试调整搜索词或清除类型筛选。" : "点击“新增文件”添加第一条文件元数据。";
        el.emptyAction.textContent = hasFilter ? "清除筛选" : "新增文件";
        el.emptyAction.onclick = hasFilter
          ? () => {
              state.q = "";
              state.type = "";
              state.offset = 0;
              el.searchInput.value = "";
              el.typeFilter.value = "";
              loadFiles();
            }
          : () => openEditor(null);
        return;
      }

      el.emptyState.hidden = true;
      for (const file of state.files) {
        const tr = document.createElement("tr");

        const tdFile = document.createElement("td");
        tdFile.className = "col-file";
        const fileCell = document.createElement("div");
        fileCell.className = "file-cell";

        const thumb = document.createElement("div");
        thumb.className = "thumb";
        if (file.type && file.type.startsWith("image/") && isSafeUrl(file.link)) {
          const img = document.createElement("img");
          img.src = file.link;
          img.alt = file.name;
          img.loading = "lazy";
          img.referrerPolicy = "no-referrer";
          img.onerror = () => { thumb.innerHTML = fileIconSvg(); };
          thumb.append(img);
        } else {
          thumb.innerHTML = fileIconSvg();
        }

        const meta = document.createElement("div");
        meta.className = "file-meta";
        const nameDiv = document.createElement("div");
        nameDiv.className = "file-name";
        nameDiv.textContent = file.name;
        nameDiv.title = file.name;

        const linkRow = document.createElement("div");
        linkRow.className = "file-link-row";
        const linkEl = document.createElement("a");
        linkEl.className = "file-link";
        linkEl.href = isSafeUrl(file.link) ? file.link : "#";
        linkEl.target = "_blank";
        linkEl.rel = "noopener noreferrer";
        linkEl.textContent = file.link;
        linkEl.title = file.link;

        const copyBtn = document.createElement("button");
        copyBtn.type = "button";
        copyBtn.className = "copy-btn";
        copyBtn.title = "复制链接";
        copyBtn.setAttribute("aria-label", "复制链接");
        copyBtn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
        copyBtn.addEventListener("click", () => copyLink(file.link));

        linkRow.append(linkEl, copyBtn);
        meta.append(nameDiv, linkRow);
        fileCell.append(thumb, meta);
        tdFile.append(fileCell);

        const tdSize = document.createElement("td");
        tdSize.className = "col-size";
        const sizeSpan = document.createElement("span");
        sizeSpan.className = "size-text";
        sizeSpan.textContent = formatBytes(file.size);
        sizeSpan.title = file.size.toLocaleString() + " 字节";
        tdSize.append(sizeSpan);

        const tdType = document.createElement("td");
        tdType.className = "col-type";
        const pill = document.createElement("span");
        pill.className = "mime-pill";
        pill.textContent = file.type;
        pill.title = file.type;
        tdType.append(pill);

        const tdTime = document.createElement("td");
        tdTime.className = "col-time";
        const timeSpan = document.createElement("span");
        timeSpan.className = "time-text";
        timeSpan.textContent = formatDateTime(file.modifiedAt);
        timeSpan.title = file.modifiedAt;
        tdTime.append(timeSpan);

        const tdActions = document.createElement("td");
        tdActions.className = "col-actions";
        const actions = document.createElement("div");
        actions.className = "row-actions";

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "btn-icon btn-ghost";
        editBtn.title = "编辑";
        editBtn.setAttribute("aria-label", "编辑 " + file.name);
        editBtn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>';
        editBtn.addEventListener("click", () => openEditor(file));

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "btn-icon btn-ghost danger";
        delBtn.title = "删除";
        delBtn.setAttribute("aria-label", "删除 " + file.name);
        delBtn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>';
        delBtn.addEventListener("click", () => openDelete(file));

        actions.append(editBtn, delBtn);
        tdActions.append(actions);

        tr.append(tdFile, tdSize, tdType, tdTime, tdActions);
        el.rows.append(tr);
      }
    }

    function updatePager() {
      const totalPages = Math.max(1, Math.ceil(state.total / PAGE_LIMIT));
      const currentPage = Math.floor(state.offset / PAGE_LIMIT) + 1;
      const start = state.total === 0 ? 0 : state.offset + 1;
      const end = Math.min(state.total, state.offset + state.files.length);

      el.statusText.textContent = "显示 " + start + "–" + end + " / 共 " + state.total + " 条记录";
      el.pageInfo.textContent = currentPage + " / " + totalPages;
      el.prevPage.disabled = state.offset <= 0;
      el.nextPage.disabled = state.offset + PAGE_LIMIT >= state.total;
    }

    // Editor modal
    function openEditor(file) {
      state.editingId = file ? file.id : null;
      el.editorTitle.textContent = file ? "编辑文件 #" + file.id : "新增文件";
      el.formError.hidden = true;
      el.formError.textContent = "";

      el.fieldName.value = file ? file.name : "";
      el.fieldLink.value = file ? file.link : "";
      el.fieldSize.value = file ? String(file.size) : "0";
      el.fieldType.value = file ? file.type : "application/octet-stream";
      el.fieldModifiedAt.value = toLocalDatetimeValue(file ? file.modifiedAt : new Date().toISOString());
      el.sizePreview.textContent = formatBytes(file ? file.size : 0);

      updateImagePreview();
      el.editorBackdrop.hidden = false;
      setTimeout(() => el.fieldName.focus(), 20);
    }

    function closeEditor() {
      el.editorBackdrop.hidden = true;
      state.editingId = null;
    }

    function updateImagePreview() {
      const link = el.fieldLink.value.trim();
      const type = el.fieldType.value.trim();
      const looksImage = type.startsWith("image/") || /\.(png|jpe?g|gif|webp|avif|svg)(\?.*)?$/i.test(link);
      if (looksImage && isSafeUrl(link)) {
        el.imagePreviewBox.hidden = false;
        el.imagePreview.src = link;
        el.imagePreviewCaption.textContent = "图片预览：" + link;
        el.imagePreview.onerror = () => {
          el.imagePreviewCaption.textContent = "无法加载图片预览，请检查链接是否可访问。";
        };
      } else {
        el.imagePreviewBox.hidden = true;
      }
    }

    async function handleSave(event) {
      event.preventDefault();
      el.formError.hidden = true;

      const name = el.fieldName.value.trim();
      const link = el.fieldLink.value.trim();
      const size = Number(el.fieldSize.value);
      const type = el.fieldType.value.trim() || "application/octet-stream";
      const modifiedRaw = el.fieldModifiedAt.value;

      if (!name) return showFormError("文件名不能为空");
      if (!isSafeUrl(link)) return showFormError("请输入有效的 http:// 或 https:// 链接");
      if (!Number.isInteger(size) || size < 0) return showFormError("文件大小必须为非负整数（字节）");

      const payload = {
        name,
        link,
        size,
        type,
        modifiedAt: modifiedRaw ? new Date(modifiedRaw).toISOString() : new Date().toISOString(),
      };

      el.submitEditor.disabled = true;
      el.submitEditor.textContent = "保存中...";
      try {
        if (state.editingId) {
          await request(API_BASE + "/files/" + state.editingId, {
            method: "PATCH",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(payload),
          });
          showToast("已更新：" + name);
        } else {
          await request(API_BASE + "/files", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(payload),
          });
          showToast("已添加：" + name);
        }
        closeEditor();
        loadTypes();
        loadFiles();
      } catch (err) {
        showFormError(err.message || "保存失败");
      } finally {
        el.submitEditor.disabled = false;
        el.submitEditor.textContent = "保存";
      }
    }

    function showFormError(message) {
      el.formError.textContent = message;
      el.formError.hidden = false;
    }

    // Delete modal
    function openDelete(file) {
      state.deletingFile = file;
      el.deleteFileName.textContent = file.name;
      el.deleteBackdrop.hidden = false;
    }

    function closeDelete() {
      el.deleteBackdrop.hidden = true;
      state.deletingFile = null;
    }

    async function handleConfirmDelete() {
      if (!state.deletingFile) return;
      const target = state.deletingFile;
      el.confirmDelete.disabled = true;
      el.confirmDelete.textContent = "删除中...";
      try {
        await request(API_BASE + "/files/" + target.id, { method: "DELETE" });
        showToast("已删除：" + target.name);
        closeDelete();
        if (state.files.length === 1 && state.offset > 0) {
          state.offset = Math.max(0, state.offset - PAGE_LIMIT);
        }
        loadTypes();
        loadFiles();
      } catch (err) {
        showToast(err.message || "删除失败", true);
      } finally {
        el.confirmDelete.disabled = false;
        el.confirmDelete.textContent = "确认删除";
      }
    }

    // Helpers
    async function request(url, options) {
      const response = await fetch(url, options);
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || ("请求失败（HTTP " + response.status + "）"));
      }
      return data;
    }

    async function copyLink(url) {
      try {
        await navigator.clipboard.writeText(url);
        showToast("链接已复制到剪贴板");
      } catch {
        showToast("复制失败，请手动复制", true);
      }
    }

    function showToast(message, isError = false) {
      const node = document.createElement("div");
      node.className = isError ? "toast is-error" : "toast";
      node.textContent = message;
      el.toastRegion.append(node);
      setTimeout(() => node.remove(), 2600);
    }

    function formatBytes(bytes) {
      if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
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

    function formatDateTime(iso) {
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return iso || "-";
      const y = date.getFullYear();
      const m = String(date.getMonth() + 1).padStart(2, "0");
      const d = String(date.getDate()).padStart(2, "0");
      const hh = String(date.getHours()).padStart(2, "0");
      const mm = String(date.getMinutes()).padStart(2, "0");
      return y + "-" + m + "-" + d + " " + hh + ":" + mm;
    }

    function toLocalDatetimeValue(iso) {
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return "";
      const offsetMs = date.getTimezoneOffset() * 60000;
      return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
    }

    function isSafeUrl(value) {
      try {
        const parsed = new URL(value);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    }

    function fileIconSvg() {
      return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>';
    }

    loadMe();
    loadTypes();
    loadFiles();
  </script>
</body>
</html>`;
