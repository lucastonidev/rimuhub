import crypto from "node:crypto";

const COOKIE_NAMES = {
  sheetId: "rimuhub_sheet_id",
  sheetDbKey: "rimuhub_sheetdb_key",
  driveToken: "rimuhub_drive_token",
  driveFolderId: "rimuhub_drive_folder_id",
  driveOauthState: "rimuhub_drive_oauth_state",
};

const MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 dias
const OAUTH_STATE_MAX_AGE = 60 * 10; // 10 minutos

function getEncryptionKey() {
  const secret =
    process.env.COOKIE_SECRET ||
    process.env.GOOGLE_CLIENT_SECRET ||
    "rimuhub-dev-secret-change-in-production";
  return crypto.createHash("sha256").update(secret).digest();
}

function encryptPayload(data) {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const plaintext = JSON.stringify(data);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return [
    iv.toString("base64url"),
    tag.toString("base64url"),
    encrypted.toString("base64url"),
  ].join(".");
}

function decryptPayload(token) {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const key = getEncryptionKey();
    const iv = Buffer.from(parts[0], "base64url");
    const tag = Buffer.from(parts[1], "base64url");
    const encrypted = Buffer.from(parts[2], "base64url");
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]).toString("utf8");
    return JSON.parse(decrypted);
  } catch {
    return null;
  }
}

export function parseCookies(cookieHeader = "") {
  return cookieHeader
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .reduce((acc, pair) => {
      const idx = pair.indexOf("=");
      if (idx === -1) return acc;
      const key = pair.slice(0, idx).trim();
      const val = pair.slice(idx + 1).trim();
      try {
        acc[key] = decodeURIComponent(val);
      } catch {
        acc[key] = val;
      }
      return acc;
    }, {});
}

function buildCookieString(name, value, { maxAge = MAX_AGE_SECONDS } = {}) {
  const isProd =
    process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAge}`,
  ];
  if (isProd) parts.push("Secure");
  return parts.join("; ");
}

function appendCookies(res, headers) {
  if (!headers.length) return;
  const existing = res.getHeader("Set-Cookie");
  const prev = Array.isArray(existing)
    ? existing
    : existing
      ? [existing]
      : [];
  res.setHeader("Set-Cookie", [...prev, ...headers]);
}

export function setConfigCookies(res, { sheetId, sheetDbKey, driveFolderId }) {
  const headers = [];

  if (typeof sheetId === "string") {
    const cleanId = sheetId.trim();
    headers.push(
      cleanId
        ? buildCookieString(COOKIE_NAMES.sheetId, cleanId)
        : buildCookieString(COOKIE_NAMES.sheetId, "", { maxAge: 0 }),
    );
  }

  if (typeof sheetDbKey === "string") {
    const cleanKey = sheetDbKey.trim();
    headers.push(
      cleanKey
        ? buildCookieString(COOKIE_NAMES.sheetDbKey, cleanKey)
        : buildCookieString(COOKIE_NAMES.sheetDbKey, "", { maxAge: 0 }),
    );
  }

  if (typeof driveFolderId === "string") {
    const cleanFolder = driveFolderId.trim();
    headers.push(
      cleanFolder
        ? buildCookieString(COOKIE_NAMES.driveFolderId, cleanFolder)
        : buildCookieString(COOKIE_NAMES.driveFolderId, "", { maxAge: 0 }),
    );
  }

  appendCookies(res, headers);
}

export function clearConfigCookies(res) {
  res.setHeader("Set-Cookie", [
    buildCookieString(COOKIE_NAMES.sheetId, "", { maxAge: 0 }),
    buildCookieString(COOKIE_NAMES.sheetDbKey, "", { maxAge: 0 }),
    buildCookieString(COOKIE_NAMES.driveFolderId, "", { maxAge: 0 }),
    buildCookieString(COOKIE_NAMES.driveToken, "", { maxAge: 0 }),
    buildCookieString(COOKIE_NAMES.driveOauthState, "", { maxAge: 0 }),
  ]);
}

export function readConfigFromRequest(req) {
  const cookies = parseCookies(req.headers.cookie || "");
  return {
    sheetId: cookies[COOKIE_NAMES.sheetId] || "",
    sheetDbKey: cookies[COOKIE_NAMES.sheetDbKey] || "",
    driveFolderId: cookies[COOKIE_NAMES.driveFolderId] || "",
  };
}

export function setDriveTokenCookie(res, tokenData) {
  const encrypted = encryptPayload(tokenData);
  appendCookies(res, [buildCookieString(COOKIE_NAMES.driveToken, encrypted)]);
}

export function readDriveTokenFromRequest(req) {
  const cookies = parseCookies(req.headers.cookie || "");
  return decryptPayload(cookies[COOKIE_NAMES.driveToken]);
}

export function clearDriveTokenCookie(res) {
  appendCookies(res, [
    buildCookieString(COOKIE_NAMES.driveToken, "", { maxAge: 0 }),
  ]);
}

export function setOauthStateCookie(res, state) {
  appendCookies(res, [
    buildCookieString(COOKIE_NAMES.driveOauthState, state, {
      maxAge: OAUTH_STATE_MAX_AGE,
    }),
  ]);
}

export function readOauthStateFromRequest(req) {
  const cookies = parseCookies(req.headers.cookie || "");
  return cookies[COOKIE_NAMES.driveOauthState] || "";
}

export function clearOauthStateCookie(res) {
  appendCookies(res, [
    buildCookieString(COOKIE_NAMES.driveOauthState, "", { maxAge: 0 }),
  ]);
}
