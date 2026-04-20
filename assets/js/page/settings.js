import theme from "../utils/theme.js";
import MenuMobile from "../utils/menuMobile.js";
const appTheme = new theme();
const menuMobile = new MenuMobile();

class Settings {
  constructor() {
    this.rimuhubconfig = {
      RIMUHUB_ID: null,
      RIMUHUB_SHEETDB_KEY: null,
    };
    this.loadConfig();
    this.events();
    menuMobile.init();
    appTheme.init();
  }

  loadConfig() {
    const config = localStorage.getItem("RIMUHUB_CONFIG") || "{}";
    const sheetsUrlStatus = document.getElementById("sheetsStatus");
    const sheetdbStatus = document.getElementById("sheetdbStatus");
    this.rimuhubconfig = JSON.parse(config);
    if (this.rimuhubconfig.RIMUHUB_ID) {
      sheetsUrlStatus.classList.remove("disconnected");
      sheetsUrlStatus.classList.add("connected");
      sheetsUrlStatus.innerHTML =
        '<i class="fa-solid fa-circle-check"></i> URL da planilha salva';
    }

    if (this.rimuhubconfig.RIMUHUB_SHEETDB_KEY) {
      sheetdbStatus.classList.remove("disconnected");
      sheetdbStatus.classList.add("connected");
      sheetdbStatus.innerHTML =
        '<i class="fa-solid fa-circle-check"></i> Chave SheetDB salva';
    }
  }

  saveConfig() {
    localStorage.setItem("RIMUHUB_CONFIG", JSON.stringify(this.rimuhubconfig));
  }

  formatUrl(url) {
    return url.trim().split("/")[5];
  }

  events() {
    document
      .getElementById("btnSaveSheetsUrl")
      .addEventListener("click", (e) => {
        e.preventDefault();
        const urlInput = document.getElementById("sheetsUrl");
        const url = urlInput.value.trim();
        if (url) {
          const sheetId = this.formatUrl(url);
          if (sheetId) {
            this.rimuhubconfig.RIMUHUB_ID = sheetId;
            this.saveConfig();
            document
              .getElementById("sheetsStatus")
              .classList.remove("disconnected");
            document.getElementById("sheetsStatus").classList.add("connected");
            document.getElementById("sheetsStatus").innerHTML =
              '<i class="fa-solid fa-circle-check"></i> URL da planilha salva';
          }
        }
      });
    document
      .getElementById("btnSaveSheetDBKey")
      .addEventListener("click", (e) => {
        e.preventDefault();
        const urlInput = document.getElementById("sheetdbKey");
        const url = urlInput.value.trim();
        if (url) {
          const sheetdbkey = this.formatUrl(url) || url;
          if (sheetdbkey) {
            this.rimuhubconfig.RIMUHUB_SHEETDB_KEY = sheetdbkey;
            this.saveConfig();
            document
              .getElementById("sheetdbStatus")
              .classList.remove("disconnected");
            document.getElementById("sheetdbStatus").classList.add("connected");
            document.getElementById("sheetdbStatus").innerHTML =
              '<i class="fa-solid fa-circle-check"></i> Chave SheetDB salva';
          }
        }
      });
  }
}

new Settings();
