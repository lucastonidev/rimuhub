import Theme from '../utils/theme.js';
import MenuMobile from '../utils/menuMobile.js';

const appTheme = new Theme();
const menuMobile = new MenuMobile();

class Settings {
  constructor() {
    this.config = {
      RIMUHUB_ID: null,
      RIMUHUB_SHEETDB_KEY: null,
    };
    appTheme.init();
    menuMobile.init();
    this.loadConfig();
    this.registerEvents();
  }

  loadConfig() {
    const saved = JSON.parse(localStorage.getItem('RIMUHUB_CONFIG') || '{}');
    this.config = saved;

    if (saved.RIMUHUB_ID) {
      this.setStatus('sheetsStatus', true);
    }
    if (saved.RIMUHUB_SHEETDB_KEY) {
      this.setStatus('sheetdbStatus', true);
    }
  }

  saveConfig() {
    localStorage.setItem('RIMUHUB_CONFIG', JSON.stringify(this.config));
  }

  setStatus(elementId, connected) {
    const el = document.getElementById(elementId);
    if (!el) return;
    connected ? el.classList.add('connected') : el.classList.remove('connected');
    el.innerHTML = connected
      ? '<i class="fa-solid fa-circle-check"></i> Salvo'
      : '<i class="fa-solid fa-circle-xmark"></i> Não configurado';
  }

  extractSheetId(url) {
    return url.trim().split('/')[5] || null;
  }

  registerEvents() {
    document.getElementById('btnSaveSheetsUrl').addEventListener('click', (e) => {
      e.preventDefault();
      const url = document.getElementById('sheetsUrl').value.trim();
      if (!url) return;
      const sheetId = this.extractSheetId(url);
      if (sheetId) {
        this.config.RIMUHUB_ID = sheetId;
        this.saveConfig();
        this.setStatus('sheetsStatus', true);
      }
    });

    document.getElementById('btnSaveSheetDBKey').addEventListener('click', (e) => {
      e.preventDefault();
      const value = document.getElementById('sheetdbKey').value.trim();
      if (!value) return;
      this.config.RIMUHUB_SHEETDB_KEY = this.extractSheetId(value) || value;
      this.saveConfig();
      this.setStatus('sheetdbStatus', true);
    });
  }
}

new Settings();
