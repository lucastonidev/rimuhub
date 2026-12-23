import { normalizeItemPayload } from "../models/item.model.js";
import { fetchSheetCatalog } from "../services/sheets.service.js";
import {
  createSheetItem,
  updateSheetItem,
  deleteSheetItem,
} from "../services/sheetDb.service.js";
import {
  readConfigFromRequest,
  setConfigCookies,
} from "../config/cookies.config.js";
import {
  ensureValidAccessToken,
  uploadPngToDrive,
} from "../services/drive.service.js";

function getSheetId(req) {
  const cookies = readConfigFromRequest(req);
  return req.query.sheetId || cookies.sheetId || "";
}

function getSheetDbKey(req) {
  const cookies = readConfigFromRequest(req);
  return cookies.sheetDbKey || "";
}

export async function listItems(req, res, next) {
  try {
    const sheetId = getSheetId(req);
    const catalog = await fetchSheetCatalog(sheetId);
    res.json(catalog);
  } catch (err) {
    next(err);
  }
}

export async function createItem(req, res, next) {
  try {
    const sheetDbKey = getSheetDbKey(req);
    if (!sheetDbKey) {
      return res
        .status(400)
        .json({ error: "Chave do SheetDB não configurada nos cookies" });
    }
    const item = normalizeItemPayload(req.body);
    if (!item.titulo || !item.link) {
      return res.status(400).json({ error: "Título e link são obrigatórios" });
    }
    const data = await createSheetItem(sheetDbKey, item);
    res.status(201).json({ success: true, item, data });
  } catch (err) {
    next(err);
  }
}

export async function updateItem(req, res, next) {
  try {
    const sheetDbKey = getSheetDbKey(req);
    if (!sheetDbKey) {
      return res
        .status(400)
        .json({ error: "Chave do SheetDB não configurada nos cookies" });
    }
    const item = normalizeItemPayload({ ...req.body, id: req.params.id });
    if (!item.titulo) {
      return res.status(400).json({ error: "Título é obrigatório" });
    }
    const data = await updateSheetItem(sheetDbKey, req.params.id, item);
    res.json({ success: true, item, data });
  } catch (err) {
    next(err);
  }
}

export async function removeItem(req, res, next) {
  try {
    const sheetDbKey = getSheetDbKey(req);
    if (!sheetDbKey) {
      return res
        .status(400)
        .json({ error: "Chave do SheetDB não configurada nos cookies" });
    }
    const data = await deleteSheetItem(sheetDbKey, req.params.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

const KNOWN_SITE_ICONS = {
  "drive.google.com": [
    {
      url: "https://ssl.gstatic.com/docs/doclist/images/drive_2022q3_32dp.png",
      label: "Google Drive",
      source: "gstatic",
    },
    {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Google_Drive_icon_%282020%29.svg/256px-Google_Drive_icon_%282020%29.svg.png",
      label: "Google Drive (HD)",
      source: "wikimedia",
    },
  ],
  "docs.google.com": [
    {
      url: "https://ssl.gstatic.com/docs/documents/images/kix-favicon7.ico",
      label: "Google Docs",
      source: "gstatic",
    },
  ],
  "sheets.google.com": [
    {
      url: "https://ssl.gstatic.com/docs/spreadsheets/favicon3.ico",
      label: "Google Sheets",
      source: "gstatic",
    },
  ],
};

function resolveAbsoluteUrl(href, base) {
  try {
    const resolved = new URL(href, base);
    if (resolved.protocol === "http:" || resolved.protocol === "https:") {
      return resolved.href;
    }
    return "";
  } catch {
    return "";
  }
}

export async function getFaviconCandidates(req, res) {
  const rawUrl = String(req.query.url || "").trim();
  if (!rawUrl) {
    return res.status(400).json({ error: "Parâmetro url é obrigatório" });
  }

  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return res.status(400).json({ error: "URL inválida" });
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return res
      .status(400)
      .json({ error: "Apenas protocolos http e https são permitidos" });
  }

  const host = parsed.hostname.toLowerCase();
  const seen = new Set();
  const icons = [];
  const pushIcon = (url, label, source) => {
    if (!url || seen.has(url)) return;
    seen.add(url);
    icons.push({ url, label, source });
  };

  // 1) Known subdomain icons (e.g. drive.google.com, docs.google.com)
  if (KNOWN_SITE_ICONS[host]) {
    KNOWN_SITE_ICONS[host].forEach((item) =>
      pushIcon(item.url, item.label, item.source),
    );
  }

  // 2) Try scraping HTML <link rel="...icon..."> and <meta property="og:image">
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    const response = await fetch(parsed.href, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; RimuHubBot/1.0)",
        Accept: "text/html,application/xhtml+xml",
      },
    });
    clearTimeout(timeout);

    if (response.ok) {
      const html = (await response.text()).slice(0, 120_000);
      const linkRegex = /<link\s+[^>]*>/gi;
      const matches = html.match(linkRegex) || [];
      for (const tag of matches) {
        const relMatch = tag.match(/rel\s*=\s*["']([^"']+)["']/i);
        const hrefMatch = tag.match(/href\s*=\s*["']([^"']+)["']/i);
        if (!relMatch || !hrefMatch) continue;
        const rel = relMatch[1].toLowerCase();
        if (rel.includes("icon") || rel.includes("apple-touch-icon")) {
          const abs = resolveAbsoluteUrl(hrefMatch[1], parsed.href);
          pushIcon(abs, rel.includes("apple") ? "Apple Touch" : "Ícone da página", "html");
        }
      }

      const ogRegex =
        /<meta\s+[^>]*property\s*=\s*["']og:image["'][^>]*content\s*=\s*["']([^"']+)["'][^>]*>/gi;
      let ogMatch = ogRegex.exec(html);
      while (ogMatch) {
        const abs = resolveAbsoluteUrl(ogMatch[1], parsed.href);
        pushIcon(abs, "Open Graph", "og:image");
        ogMatch = ogRegex.exec(html);
      }
    }
  } catch {
    // Fallback providers below handle unreachable/blocked sites gracefully
  }

  // 3) Fallback providers using full hostname (never collapses subdomain)
  pushIcon(
    `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`,
    "Google S2 (128px)",
    "google-s2",
  );
  pushIcon(
    `https://icons.duckduckgo.com/ip3/${encodeURIComponent(host)}.ico`,
    "DuckDuckGo",
    "ddg",
  );
  pushIcon(
    `${parsed.origin}/favicon.ico`,
    "favicon.ico",
    "origin",
  );

  return res.json({ hostname: host, icons: icons.slice(0, 12) });
}

export async function proxyIconImage(req, res) {
  const rawUrl = String(req.query.url || "").trim();
  if (!rawUrl) {
    return res.status(400).json({ error: "Parâmetro url é obrigatório" });
  }
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return res.status(400).json({ error: "URL inválida" });
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return res
      .status(400)
      .json({ error: "Apenas protocolos http e https são permitidos" });
  }

  try {
    const response = await fetch(parsed.href, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; RimuHubBot/1.0)" },
    });
    if (!response.ok) {
      return res.status(404).json({ error: "Imagem não encontrada" });
    }
    const contentType = response.headers.get("content-type") || "image/png";
    if (!contentType.startsWith("image/")) {
      return res.status(415).json({ error: "O destino não é uma imagem" });
    }
    const buffer = Buffer.from(await response.arrayBuffer());
    res.setHeader("Content-Type", contentType);
    res.setHeader("Cache-Control", "public, max-age=86400");
    return res.send(buffer);
  } catch {
    return res.status(502).json({ error: "Falha ao carregar imagem externa" });
  }
}

export async function getFavicon(req, res) {
  const rawUrl = String(req.query.url || "").trim();
  if (!rawUrl) {
    return res.status(400).json({ error: "Parâmetro url é obrigatório" });
  }

  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return res.status(400).json({ error: "URL inválida" });
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return res
      .status(400)
      .json({ error: "Apenas protocolos http e https são permitidos" });
  }

  const faviconUrl = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(parsed.hostname)}&sz=128`;
  try {
    const response = await fetch(faviconUrl);
    if (!response.ok) {
      return res
        .status(404)
        .json({ error: "Não foi possível obter o ícone deste site" });
    }
    const contentType = response.headers.get("content-type") || "image/png";
    const buffer = Buffer.from(await response.arrayBuffer());
    res.setHeader("Content-Type", contentType);
    res.setHeader("Cache-Control", "public, max-age=86400");
    return res.send(buffer);
  } catch (err) {
    console.error("Erro ao buscar favicon:", err);
    return res.status(502).json({ error: "Falha ao buscar ícone externo" });
  }
}

export async function uploadItemImageToDrive(req, res, next) {
  try {
    const accessToken = await ensureValidAccessToken(req, res);
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      return res
        .status(400)
        .json({ error: "Arquivo PNG inválido ou vazio" });
    }

    const cookies = readConfigFromRequest(req);
    const folderId = String(
      req.headers["x-drive-folder-id"] ||
        req.query.folderId ||
        cookies.driveFolderId ||
        "",
    ).trim();

    if (folderId && folderId !== cookies.driveFolderId) {
      setConfigCookies(res, { driveFolderId: folderId });
    }

    const rawName = String(req.headers["x-file-name"] || "rimuhub-card.png")
      .replace(/[^a-zA-Z0-9._-]/g, "-")
      .slice(0, 80);
    const fileName = rawName.toLowerCase().endsWith(".png")
      ? rawName
      : `${rawName}.png`;

    const result = await uploadPngToDrive({
      accessToken,
      buffer: req.body,
      fileName,
      folderId,
      makePublic: true,
    });

    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}
