import {
  readDriveTokenFromRequest,
  setDriveTokenCookie,
} from "../config/cookies.config.js";

const OAUTH_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const OAUTH_TOKEN_URL = "https://oauth2.googleapis.com/token";
const DRIVE_FILES_URL = "https://www.googleapis.com/drive/v3/files";
const DRIVE_UPLOAD_URL =
  "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink";
const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";

export function getOAuthConfig() {
  const clientId = (process.env.GOOGLE_CLIENT_ID || "").trim();
  const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || "").trim();
  const redirectUri = (process.env.GOOGLE_REDIRECT_URI || "").trim();

  if (!clientId || !clientSecret || !redirectUri) {
    const err = new Error(
      "OAuth do Google Drive não configurado (defina GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET e GOOGLE_REDIRECT_URI).",
    );
    err.status = 503;
    throw err;
  }
  return { clientId, clientSecret, redirectUri };
}

export function buildDriveAuthUrl(state) {
  const { clientId, redirectUri } = getOAuthConfig();
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: DRIVE_SCOPE,
    access_type: "offline",
    prompt: "consent",
    state,
  });
  return `${OAUTH_AUTH_URL}?${params.toString()}`;
}

export async function exchangeCodeForTokens(code) {
  const { clientId, clientSecret, redirectUri } = getOAuthConfig();
  const body = new URLSearchParams({
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri,
    grant_type: "authorization_code",
  });

  const response = await fetch(OAUTH_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const data = await response.json().catch(() => ({}));
  console.log(response);
  
  if (!response.ok || !data.access_token) {
    const detail = [data.error, data.error_description]
      .filter(Boolean)
      .join(": ");
    console.error("Google OAuth token exchange failed:", {
      status: response.status,
      error: data.error,
      error_description: data.error_description,
      redirectUri,
    });
    const err = new Error(detail || "Falha ao autenticar com o Google");
    err.status = 502;
    throw err;
  }

  return {
    access_token: data.access_token,
    refresh_token: data.refresh_token || "",
    expiry_date: Date.now() + Number(data.expires_in || 3600) * 1000,
  };
}

export async function refreshAccessToken(refreshToken) {
  const { clientId, clientSecret } = getOAuthConfig();
  const body = new URLSearchParams({
    refresh_token: refreshToken,
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: "refresh_token",
  });

  const response = await fetch(OAUTH_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.access_token) {
    const err = new Error(
      data.error_description ||
        data.error ||
        "Sessão do Google Drive expirada. Conecte novamente.",
    );
    err.status = 401;
    throw err;
  }

  return {
    access_token: data.access_token,
    refresh_token: data.refresh_token || refreshToken,
    expiry_date: Date.now() + Number(data.expires_in || 3600) * 1000,
  };
}

export async function ensureValidAccessToken(req, res) {
  const stored = readDriveTokenFromRequest(req);
  if (!stored || (!stored.access_token && !stored.refresh_token)) {
    const err = new Error("Conecte sua conta do Google Drive primeiro.");
    err.status = 401;
    throw err;
  }

  const isExpiring =
    !stored.access_token ||
    !stored.expiry_date ||
    Date.now() > stored.expiry_date - 60_000;

  if (!isExpiring) {
    return stored.access_token;
  }

  if (!stored.refresh_token) {
    const err = new Error("Token expirado. Reconecte sua conta do Google Drive.");
    err.status = 401;
    throw err;
  }

  const refreshed = await refreshAccessToken(stored.refresh_token);
  setDriveTokenCookie(res, refreshed);
  return refreshed.access_token;
}

export async function listDriveFolders(accessToken) {
  const q = encodeURIComponent(
    "mimeType = 'application/vnd.google-apps.folder' and trashed = false",
  );
  const url = `${DRIVE_FILES_URL}?q=${q}&fields=files(id,name)&orderBy=name&pageSize=50`;
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(
      data?.error?.message || `Falha ao listar pastas (HTTP ${response.status})`,
    );
    err.status = response.status === 401 ? 401 : 502;
    throw err;
  }
  return Array.isArray(data.files) ? data.files : [];
}

function buildMultipartRelatedBody(metadata, buffer, contentType, boundary) {
  const pre = Buffer.from(
    `--${boundary}\r\n` +
      "Content-Type: application/json; charset=UTF-8\r\n\r\n" +
      `${JSON.stringify(metadata)}\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: ${contentType}\r\n\r\n`,
    "utf8",
  );
  const post = Buffer.from(`\r\n--${boundary}--`, "utf8");
  return Buffer.concat([pre, buffer, post]);
}

export async function setPublicReadPermission(accessToken, fileId) {
  const url = `${DRIVE_FILES_URL}/${encodeURIComponent(fileId)}/permissions`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      role: "reader",
      type: "anyone",
    }),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const err = new Error(
      data?.error?.message ||
        `Falha ao aplicar permissão pública (HTTP ${response.status})`,
    );
    err.status = 502;
    throw err;
  }
}

export async function uploadPngToDrive({
  accessToken,
  buffer,
  fileName = "rimuhub-card.png",
  folderId = "",
  makePublic = true,
}) {
  const metadata = { name: fileName };
  if (folderId && String(folderId).trim()) {
    metadata.parents = [String(folderId).trim()];
  }

  const boundary = `rimuhub_${Date.now().toString(16)}`;
  const body = buildMultipartRelatedBody(
    metadata,
    buffer,
    "image/png",
    boundary,
  );

  const response = await fetch(DRIVE_UPLOAD_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": `multipart/related; boundary=${boundary}`,
    },
    body,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.id) {
    const err = new Error(
      data?.error?.message ||
        `Falha no upload para o Google Drive (HTTP ${response.status})`,
    );
    err.status = response.status === 401 ? 401 : 502;
    throw err;
  }

  if (makePublic) {
    await setPublicReadPermission(accessToken, data.id);
  }

  const fileId = data.id;
  const shareUrl = `https://drive.google.com/file/d/${fileId}/view?usp=sharing`;
  const imageUrl = `https://drive.google.com/thumbnail?id=${fileId}&sz=w1000`;

  return { fileId, shareUrl, imageUrl };
}
