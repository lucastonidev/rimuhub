const BASE_URL = "https://sheetdb.io/api/v1";

function resolveEndpoint(apiKeyOrUrl) {
  const value = String(apiKeyOrUrl || "").trim();
  if (!value) {
    const err = new Error("Configuração do SheetDB não informada");
    err.status = 400;
    throw err;
  }
  if (value.startsWith("http://") || value.startsWith("https://")) {
    return value.replace(/\/+$/, "");
  }
  return `${BASE_URL}/${encodeURIComponent(value)}`;
}

async function requestSheetDb(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) {
    let detail = "";
    try {
      const payload = await response.json();
      detail = payload?.error || payload?.message || "";
    } catch {
      detail = "";
    }
    const suffix = detail ? `: ${detail}` : "";
    const err = new Error(`Falha no SheetDB (HTTP ${response.status})${suffix}`);
    err.status = response.status >= 400 && response.status < 500 ? response.status : 502;
    throw err;
  }
  return response.json();
}

export async function createSheetItem(apiKeyOrUrl, item) {
  const endpoint = resolveEndpoint(apiKeyOrUrl);
  return requestSheetDb(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data: [item] }),
  });
}

export async function updateSheetItem(apiKeyOrUrl, id, item) {
  const endpoint = resolveEndpoint(apiKeyOrUrl);
  return requestSheetDb(`${endpoint}/id/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data: item }),
  });
}

export async function deleteSheetItem(apiKeyOrUrl, id) {
  const endpoint = resolveEndpoint(apiKeyOrUrl);
  return requestSheetDb(`${endpoint}/id/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
  });
}
