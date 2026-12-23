import { parseGvizTable } from "../models/item.model.js";

export function buildSheetGvizUrl(sheetId) {
  const cleanId = String(sheetId || "").trim();
  if (!cleanId) {
    const err = new Error("ID da planilha não informado");
    err.status = 400;
    throw err;
  }
  return `https://docs.google.com/spreadsheets/d/${encodeURIComponent(cleanId)}/gviz/tq?tqx=out:json`;
}

export async function fetchSheetCatalog(sheetId) {
  const url = buildSheetGvizUrl(sheetId);
  const response = await fetch(url);
  if (!response.ok) {
    const err = new Error(
      `Falha ao consultar Google Sheets (HTTP ${response.status})`,
    );
    err.status = 502;
    throw err;
  }

  const text = await response.text();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1) {
    const err = new Error(
      "Resposta inválida do Google Sheets (verifique se a planilha está pública)",
    );
    err.status = 502;
    throw err;
  }

  const json = JSON.parse(text.slice(start, end + 1));
  return parseGvizTable(json);
}
