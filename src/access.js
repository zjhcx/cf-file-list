const JWKS_CACHE_TTL_MS = 60 * 60 * 1000;
const CLOCK_SKEW_SECONDS = 60;

let jwksCache = {
  teamDomain: "",
  fetchedAt: 0,
  keys: new Map(),
};

/**
 * Verify Cloudflare Access JWT from Cf-Access-Jwt-Assertion header or CF_Authorization cookie.
 * Fails closed (503) when CF_ACCESS_TEAM_DOMAIN / CF_ACCESS_AUD are not configured,
 * unless DISABLE_CF_ACCESS is explicitly set to "true" (local development only).
 */
export async function verifyCfAccess(request, env) {
  if (env.DISABLE_CF_ACCESS === "true") {
    return {
      ok: true,
      user: {
        email: "local-dev@localhost",
        sub: "local-dev",
        mode: "disabled",
      },
    };
  }

  const teamDomain = normalizeTeamDomain(env.CF_ACCESS_TEAM_DOMAIN);
  const allowedAuds = parseAllowedAudiences(env.CF_ACCESS_AUD);

  if (!teamDomain || allowedAuds.length === 0) {
    return {
      ok: false,
      status: 503,
      code: "ACCESS_NOT_CONFIGURED",
      error: "Cloudflare Access is not configured. Set CF_ACCESS_TEAM_DOMAIN and CF_ACCESS_AUD.",
    };
  }

  const token = extractAccessToken(request);
  if (!token) {
    return {
      ok: false,
      status: 401,
      code: "MISSING_TOKEN",
      error: "Missing Cloudflare Access token.",
    };
  }

  const parsed = parseJwt(token);
  if (!parsed) {
    return {
      ok: false,
      status: 401,
      code: "INVALID_TOKEN",
      error: "Malformed Cloudflare Access JWT.",
    };
  }

  const { header, payload, signingInput, signature } = parsed;
  if (header.alg !== "RS256" || typeof header.kid !== "string" || !header.kid) {
    return {
      ok: false,
      status: 401,
      code: "INVALID_HEADER",
      error: "Unsupported Cloudflare Access JWT header.",
    };
  }

  const expectedIssuer = `https://${teamDomain}`;
  if (payload.iss !== expectedIssuer) {
    return {
      ok: false,
      status: 401,
      code: "INVALID_ISSUER",
      error: "Invalid Cloudflare Access token issuer.",
    };
  }

  if (!hasMatchingAudience(payload.aud, allowedAuds)) {
    return {
      ok: false,
      status: 401,
      code: "INVALID_AUDIENCE",
      error: "Invalid Cloudflare Access token audience.",
    };
  }

  const now = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== "number" || payload.exp + CLOCK_SKEW_SECONDS <= now) {
    return {
      ok: false,
      status: 401,
      code: "TOKEN_EXPIRED",
      error: "Cloudflare Access token has expired.",
    };
  }

  if (typeof payload.nbf === "number" && payload.nbf - CLOCK_SKEW_SECONDS > now) {
    return {
      ok: false,
      status: 401,
      code: "TOKEN_NOT_ACTIVE",
      error: "Cloudflare Access token is not active yet.",
    };
  }

  let cryptoKey;
  try {
    cryptoKey = await getSigningKey(teamDomain, header.kid);
  } catch (err) {
    return {
      ok: false,
      status: 503,
      code: "JWKS_FETCH_FAILED",
      error: err.message || "Failed to fetch Cloudflare Access public keys.",
    };
  }

  if (!cryptoKey) {
    return {
      ok: false,
      status: 401,
      code: "UNKNOWN_KEY",
      error: "Signing key not found for Cloudflare Access token.",
    };
  }

  const valid = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    cryptoKey,
    signature,
    new TextEncoder().encode(signingInput),
  );

  if (!valid) {
    return {
      ok: false,
      status: 401,
      code: "INVALID_SIGNATURE",
      error: "Invalid Cloudflare Access token signature.",
    };
  }

  return {
    ok: true,
    user: {
      email: typeof payload.email === "string" ? payload.email : "",
      sub: typeof payload.sub === "string" ? payload.sub : "",
      country: typeof payload.country === "string" ? payload.country : "",
      identityNonce: typeof payload.identity_nonce === "string" ? payload.identity_nonce : "",
      mode: "cf-access",
    },
  };
}

export function clearJwksCache() {
  jwksCache = {
    teamDomain: "",
    fetchedAt: 0,
    keys: new Map(),
  };
}

export function normalizeTeamDomain(raw) {
  if (typeof raw !== "string") return "";
  return raw
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "")
    .toLowerCase();
}

export function parseAllowedAudiences(raw) {
  if (typeof raw !== "string") return [];
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function extractAccessToken(request) {
  const headerToken = request.headers.get("Cf-Access-Jwt-Assertion");
  if (headerToken && headerToken.trim()) {
    return headerToken.trim();
  }

  const cookieHeader = request.headers.get("Cookie");
  if (!cookieHeader) return "";

  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const eqIndex = part.indexOf("=");
    if (eqIndex === -1) continue;
    const name = part.slice(0, eqIndex).trim();
    if (name === "CF_Authorization") {
      return decodeURIComponent(part.slice(eqIndex + 1).trim());
    }
  }
  return "";
}

function hasMatchingAudience(aud, allowedAuds) {
  const allowedSet = new Set(allowedAuds);
  if (typeof aud === "string") return allowedSet.has(aud);
  if (Array.isArray(aud)) return aud.some((item) => typeof item === "string" && allowedSet.has(item));
  return false;
}

function parseJwt(token) {
  const segments = token.split(".");
  if (segments.length !== 3) return null;

  try {
    const header = JSON.parse(new TextDecoder().decode(base64UrlDecode(segments[0])));
    const payload = JSON.parse(new TextDecoder().decode(base64UrlDecode(segments[1])));
    const signature = base64UrlDecode(segments[2]);
    if (!header || typeof header !== "object" || !payload || typeof payload !== "object") {
      return null;
    }
    return {
      header,
      payload,
      signingInput: `${segments[0]}.${segments[1]}`,
      signature,
    };
  } catch {
    return null;
  }
}

function base64UrlDecode(input) {
  const normalized = input.replaceAll("-", "+").replaceAll("_", "/");
  const padding = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  const binary = atob(normalized + padding);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function getSigningKey(teamDomain, kid) {
  const isCacheValid =
    jwksCache.teamDomain === teamDomain &&
    Date.now() - jwksCache.fetchedAt < JWKS_CACHE_TTL_MS &&
    jwksCache.keys.size > 0;

  if (isCacheValid && jwksCache.keys.has(kid)) {
    return jwksCache.keys.get(kid);
  }

  // Refresh once if cache expired or kid not found (key rotation)
  const freshKeys = await fetchJwksKeys(teamDomain);
  jwksCache = {
    teamDomain,
    fetchedAt: Date.now(),
    keys: freshKeys,
  };

  return freshKeys.get(kid) || null;
}

async function fetchJwksKeys(teamDomain) {
  const response = await fetch(`https://${teamDomain}/cdn-cgi/access/certs`, {
    headers: { accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(`Unable to fetch Cloudflare Access JWKS (HTTP ${response.status})`);
  }

  const data = await response.json();
  const keys = new Map();
  const jwkList = Array.isArray(data?.keys) ? data.keys : [];

  for (const jwk of jwkList) {
    if (!jwk || jwk.kty !== "RSA" || typeof jwk.kid !== "string" || !jwk.kid) continue;
    const key = await crypto.subtle.importKey(
      "jwk",
      jwk,
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["verify"],
    );
    keys.set(jwk.kid, key);
  }

  return keys;
}

export function accessErrorHtml(authResult) {
  const isConfigError = authResult.status === 503;
  const title = isConfigError ? "Cloudflare Access 未配置" : "需要身份验证";
  const badge = isConfigError ? "503 Service Unavailable" : "401 Unauthorized";
  const message = isConfigError
    ? "管理后台 /ui/ 已启用 Cloudflare Access 保护，但环境变量 CF_ACCESS_TEAM_DOMAIN 或 CF_ACCESS_AUD 尚未配置。"
    : "访问 /ui/ 需要通过 Cloudflare Access 身份验证。请确认已为该路径配置 Access 应用并重新登录后重试。";

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title} - 文件管理</title>
  <style>
    :root {
      color-scheme: light dark;
      --bg: #f6f7f9;
      --surface: #ffffff;
      --text: #111827;
      --muted: #5b6472;
      --border: #e5e7eb;
      --accent: #0f62fe;
      --danger-bg: #fef2f2;
      --danger-text: #b91c1c;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --bg: #0f1115;
        --surface: #171a21;
        --text: #f3f4f6;
        --muted: #9ca3af;
        --border: #2a2f3a;
        --accent: #4589ff;
        --danger-bg: #2c1414;
        --danger-text: #fca5a5;
      }
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 24px;
      background: var(--bg);
      color: var(--text);
      font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
    .card {
      width: 100%;
      max-width: 480px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 28px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.06);
    }
    .badge {
      display: inline-block;
      font-size: 12px;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 999px;
      background: var(--danger-bg);
      color: var(--danger-text);
      margin-bottom: 14px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    h1 {
      margin: 0 0 10px;
      font-size: 20px;
      letter-spacing: -0.01em;
    }
    p {
      margin: 0 0 14px;
      font-size: 14px;
      line-height: 1.6;
      color: var(--muted);
    }
    code {
      display: block;
      padding: 10px 12px;
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 8px;
      font-size: 12px;
      color: var(--text);
      overflow-wrap: anywhere;
      margin-bottom: 18px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .actions {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }
    a, button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 36px;
      padding: 0 14px;
      border-radius: 8px;
      font: inherit;
      font-size: 13px;
      font-weight: 500;
      text-decoration: none;
      cursor: pointer;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
    }
    .primary {
      background: var(--accent);
      border-color: var(--accent);
      color: #fff;
    }
  </style>
</head>
<body>
  <main class="card">
    <span class="badge">${badge}</span>
    <h1>${title}</h1>
    <p>${message}</p>
    <code>${escapeHtmlText(authResult.error)}</code>
    <div class="actions">
      <a class="primary" href="/ui/">重新尝试</a>
      <a href="/">返回公开列表</a>
    </div>
  </main>
</body>
</html>`;
}

function escapeHtmlText(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
