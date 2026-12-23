import crypto from "node:crypto";
import {
  setOauthStateCookie,
  readOauthStateFromRequest,
  clearOauthStateCookie,
  setDriveTokenCookie,
  clearDriveTokenCookie,
  readDriveTokenFromRequest,
  readConfigFromRequest,
  setConfigCookies,
} from "../config/cookies.config.js";
import {
  buildDriveAuthUrl,
  exchangeCodeForTokens,
  ensureValidAccessToken,
  listDriveFolders,
} from "../services/drive.service.js";

export function startDriveAuth(req, res, next) {
  try {
    const state = crypto.randomBytes(16).toString("hex");
    setOauthStateCookie(res, state);
    const url = buildDriveAuthUrl(state);
    res.redirect(url);
  } catch (err) {
    next(err);
  }
}

export async function handleDriveCallback(req, res) {
  const { code, state, error } = req.query;
  const savedState = readOauthStateFromRequest(req);
  clearOauthStateCookie(res);

  if (error) {
    return res.redirect(`/editor?driveError=${encodeURIComponent(String(error))}`);
  }
  if (!code || !state || !savedState || state !== savedState) {
    return res.redirect(
      `/editor?driveError=${encodeURIComponent("Estado OAuth inválido")}`,
    );
  }

  try {
    const tokens = await exchangeCodeForTokens(String(code));
    const previous = readDriveTokenFromRequest(req);
    setDriveTokenCookie(res, {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token || previous?.refresh_token || "",
      expiry_date: tokens.expiry_date,
    });
    return res.redirect("/editor?drive=connected");
  } catch (err) {
    console.error("Erro no callback OAuth Drive:", err);
    return res.redirect(
      `/editor?driveError=${encodeURIComponent(err.message || "Falha ao conectar Drive")}`,
    );
  }
}

export async function getDriveFolders(req, res, next) {
  try {
    const accessToken = await ensureValidAccessToken(req, res);
    const folders = await listDriveFolders(accessToken);
    const { driveFolderId } = readConfigFromRequest(req);
    res.json({ folders, selectedFolderId: driveFolderId || "" });
  } catch (err) {
    next(err);
  }
}

export function disconnectDrive(req, res) {
  clearDriveTokenCookie(res);
  setConfigCookies(res, { driveFolderId: "" });
  res.json({ success: true, hasDriveAuth: false });
}
