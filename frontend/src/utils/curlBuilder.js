// ============================================================
// Utilidad para construir comandos cURL y copiar al portapapeles
// (Compatible con HTTPS, localhost y entornos HTTP por IP)
// ============================================================

export function parseRequestJson(raw) {
  if (!raw) return null;
  let obj = raw;
  if (typeof raw === "string") {
    try {
      obj = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!obj || typeof obj !== "object") return null;

  const url = obj.url || obj.endpoint || "";
  const method = (obj.method || obj.metodo || "GET").toUpperCase();
  const headers = obj.headers && typeof obj.headers === "object" ? obj.headers : {};
  const query = obj.query || obj.params || null;
  const body =
    obj.body !== undefined
      ? obj.body
      : obj.payload !== undefined
      ? obj.payload
      : obj.json !== undefined
      ? obj.json
      : null;

  if (!url) return null;

  let fullUrl = String(url);
  if (query && typeof query === "object" && Object.keys(query).length > 0 && !fullUrl.includes("?")) {
    const qs = new URLSearchParams(
      Object.entries(query).map(([k, v]) => [k, String(v)])
    ).toString();
    if (qs) fullUrl = `${fullUrl}?${qs}`;
  }

  return { method, url: fullUrl, headers, body };
}

export function hasNetworkRequest(raw) {
  return Boolean(parseRequestJson(raw));
}

function escapeSingleQuotes(str) {
  return String(str).replace(/'/g, "'\\''");
}

export function buildCurlCommand(reqInput) {
  const req = reqInput?.url ? reqInput : parseRequestJson(reqInput);
  if (!req || !req.url) return "";

  const parts = [`curl -X ${req.method || "GET"} '${escapeSingleQuotes(req.url)}'`];

  const headers = req.headers || {};
  Object.entries(headers).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== "") {
      parts.push(`  -H '${escapeSingleQuotes(`${k}: ${v}`)}'`);
    }
  });

  if (req.body !== null && req.body !== undefined && req.body !== "") {
    const bodyStr =
      typeof req.body === "string" ? req.body : JSON.stringify(req.body);
    if (bodyStr && bodyStr !== "{}" && bodyStr !== "null") {
      parts.push(`  -d '${escapeSingleQuotes(bodyStr)}'`);
    }
  }

  return parts.join(" \\\n");
}

export function splitUrlForApiTest(fullUrl) {
  try {
    const u = new URL(fullUrl);
    return {
      base_url: `${u.protocol}//${u.host}`,
      endpoint: `${u.pathname}${u.search}`,
    };
  } catch {
    return { base_url: fullUrl, endpoint: "" };
  }
}

export async function copyTextToClipboard(text) {
  if (!text) return false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
