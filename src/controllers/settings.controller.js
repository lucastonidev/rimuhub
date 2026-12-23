import {
  readConfigFromRequest,
  readDriveTokenFromRequest,
  setConfigCookies,
  clearConfigCookies,
} from "../config/cookies.config.js";

function extractSheetId(value = "") {
  const trimmed = String(value).trim();
  if (!trimmed) return "";
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : trimmed;
}

export function getSettingsStatus(req, res) {
  const { sheetId, sheetDbKey, driveFolderId } = readConfigFromRequest(req);
  const driveToken = readDriveTokenFromRequest(req);
  const hasDriveAuth = Boolean(
    driveToken && (driveToken.refresh_token || driveToken.access_token),
  );
  res.json({
    hasSheetId: Boolean(sheetId),
    hasSheetDbKey: Boolean(sheetDbKey),
    hasDriveAuth,
    driveFolderId: driveFolderId || "",
    sheetIdPreview: sheetId ? `${sheetId.slice(0, 6)}...` : null,
  });
}

export function saveSettings(req, res) {
  const rawSheetUrlOrId = req.body?.sheetsUrl ?? req.body?.sheetId;
  const rawSheetDbKey = req.body?.sheetDbKey ?? req.body?.RIMUHUB_SHEETDB_KEY;
  const rawDriveFolderId = req.body?.driveFolderId;

  const updates = {};
  if (rawSheetUrlOrId !== undefined) {
    updates.sheetId = extractSheetId(rawSheetUrlOrId);
  }
  if (rawSheetDbKey !== undefined) {
    updates.sheetDbKey = String(rawSheetDbKey).trim();
  }
  if (rawDriveFolderId !== undefined) {
    updates.driveFolderId = String(rawDriveFolderId).trim();
  }

  setConfigCookies(res, updates);

  const current = readConfigFromRequest(req);
  const driveToken = readDriveTokenFromRequest(req);
  const hasSheetId =
    updates.sheetId !== undefined
      ? Boolean(updates.sheetId)
      : Boolean(current.sheetId);
  const hasSheetDbKey =
    updates.sheetDbKey !== undefined
      ? Boolean(updates.sheetDbKey)
      : Boolean(current.sheetDbKey);
  const driveFolderId =
    updates.driveFolderId !== undefined
      ? updates.driveFolderId
      : current.driveFolderId;

  res.json({
    success: true,
    hasSheetId,
    hasSheetDbKey,
    hasDriveAuth: Boolean(
      driveToken && (driveToken.refresh_token || driveToken.access_token),
    ),
    driveFolderId: driveFolderId || "",
  });
}

export function getShareLink(req, res) {
  const { sheetId: cookieSheetId } = readConfigFromRequest(req);
  const querySheetId = extractSheetId(req.query.id || "");
  const activeSheetId = querySheetId || cookieSheetId;

  if (!activeSheetId) {
    return res.status(404).json({
      error: "Nenhuma planilha configurada para compartilhar",
    });
  }

  const proto = req.headers["x-forwarded-proto"] || req.protocol || "http";
  const host = req.headers["x-forwarded-host"] || req.get("host") || "";
  const origin = host ? `${proto}://${host}` : "";
  const shareUrl = `${origin}/?id=${encodeURIComponent(activeSheetId)}`;

  return res.json({
    sheetId: activeSheetId,
    shareUrl,
  });
}

export function clearSettings(req, res) {
  clearConfigCookies(res);
  res.json({
    success: true,
    hasSheetId: false,
    hasSheetDbKey: false,
    hasDriveAuth: false,
    driveFolderId: "",
  });
}
