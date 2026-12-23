import Theme from "../utils/theme.js";
import MenuMobile from "../utils/menuMobile.js";
import UIManager from "../utils/uiManager.js";

const appTheme = new Theme();
const menuMobile = new MenuMobile();
const uiManager = new UIManager();

class Settings {
  constructor() {
    this.status = {
      hasSheetId: false,
      hasSheetDbKey: false,
    };
    appTheme.init();
    menuMobile.init();
    this.loadStatus();
    this.registerEvents();
  }

  setStatus(elementId, connected) {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.classList.toggle("connected", connected);
    el.classList.toggle("disconnected", !connected);
    el.innerHTML = connected
      ? '<i class="fa-solid fa-circle-check"></i> Salvo no cookie'
      : '<i class="fa-solid fa-circle-xmark"></i> Não configurado';
  }

  async loadStatus() {
    try {
      const res = await fetch("/api/settings");
      if (!res.ok) return;
      this.status = await res.json();
      this.setStatus("sheetsStatus", Boolean(this.status.hasSheetId));
      this.setStatus("sheetdbStatus", Boolean(this.status.hasSheetDbKey));
      await this.loadShareLink();
    } catch (error) {
      console.error("Erro ao consultar status das configurações:", error);
    }
  }

  async loadShareLink() {
    const input = document.getElementById("shareUrlPreview");
    if (!input) return;
    if (!this.status.hasSheetId) {
      input.value = "";
      return;
    }
    try {
      const res = await fetch("/api/settings/share-link");
      if (!res.ok) {
        input.value = "";
        return;
      }
      const data = await res.json();
      input.value = data.shareUrl || "";
    } catch {
      input.value = "";
    }
  }

  async saveConfig(payload, successMsg) {
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

      this.status = data;
      this.setStatus("sheetsStatus", Boolean(data.hasSheetId));
      this.setStatus("sheetdbStatus", Boolean(data.hasSheetDbKey));
      if (payload.sheetsUrl) {
        const sheetsInput = document.getElementById("sheetsUrl");
        if (sheetsInput) sheetsInput.value = "";
      }
      if (payload.sheetDbKey) {
        const keyInput = document.getElementById("sheetdbKey");
        if (keyInput) keyInput.value = "";
      }
      await this.loadShareLink();
      uiManager.toast("Salvo!", successMsg);
    } catch (error) {
      console.error(error);
      uiManager.toast(
        "Erro ao salvar",
        error.message || "Falha ao gravar cookie",
        "error",
      );
    }
  }

  async clearConfig() {
    try {
      const res = await fetch("/api/settings", { method: "DELETE" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      this.status = { hasSheetId: false, hasSheetDbKey: false };
      this.setStatus("sheetsStatus", false);
      this.setStatus("sheetdbStatus", false);
      const sheetsInput = document.getElementById("sheetsUrl");
      const keyInput = document.getElementById("sheetdbKey");
      if (sheetsInput) sheetsInput.value = "";
      if (keyInput) keyInput.value = "";
      const shareInput = document.getElementById("shareUrlPreview");
      if (shareInput) shareInput.value = "";
      uiManager.toast(
        "Configurações limpas",
        "Cookies HttpOnly removidos com sucesso",
      );
    } catch (error) {
      console.error(error);
      uiManager.toast(
        "Erro ao limpar",
        error.message || "Falha ao remover cookies",
        "error",
      );
    }
  }

  registerEvents() {
    document
      .getElementById("btnSaveSheetsUrl")
      ?.addEventListener("click", (e) => {
        e.preventDefault();
        const sheetsUrl = document.getElementById("sheetsUrl").value.trim();
        if (!sheetsUrl) {
          uiManager.toast(
            "URL vazia",
            "Informe a URL ou ID da planilha",
            "error",
          );
          return;
        }
        this.saveConfig(
          { sheetsUrl },
          "URL da planilha salva no cookie HttpOnly",
        );
      });

    document
      .getElementById("btnSaveSheetDBKey")
      ?.addEventListener("click", (e) => {
        e.preventDefault();
        const sheetDbKey = document.getElementById("sheetdbKey").value.trim();
        if (!sheetDbKey) {
          uiManager.toast(
            "Chave vazia",
            "Informe a API key ou URL do SheetDB",
            "error",
          );
          return;
        }
        this.saveConfig(
          { sheetDbKey },
          "Chave do SheetDB salva no cookie HttpOnly",
        );
      });

    document
      .getElementById("btnClearSettings")
      ?.addEventListener("click", (e) => {
        e.preventDefault();
        this.clearConfig();
      });

    document
      .getElementById("btnCopyShareLink")
      ?.addEventListener("click", async (e) => {
        e.preventDefault();
        const input = document.getElementById("shareUrlPreview");
        if (!input?.value) {
          uiManager.toast(
            "Sem link",
            "Salve a URL da planilha primeiro",
            "error",
          );
          return;
        }
        try {
          if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(input.value);
          } else {
            input.select();
            document.execCommand("copy");
          }
          uiManager.toast(
            "Link copiado!",
            "Compartilhe apenas com visualização da planilha",
          );
        } catch {
          uiManager.toast(
            "Erro ao copiar",
            "Copie o link manualmente do campo acima",
            "error",
          );
        }
      });
  }
}

new Settings();
