import Theme from './utils/theme.js';
import MenuMobile from './utils/menuMobile.js';
import SheetParser from './utils/sheetParser.js';
import UIManager from './utils/uiManager.js';
import Modal from './utils/modal.js';
import SheetDb from './utils/sheetDb.js';

const sheetParser = new SheetParser();
const sheetDb = new SheetDb();
const uiManager = new UIManager();
const appTheme = new Theme();
const menuMobile = new MenuMobile();
const modal = new Modal();

class App {
  constructor() {
    this.config = {
      sheetId: null,
      sheetsUrl: null,
      sheetDbApiKey: null,
    };
    this.items = [];
    this.categories = [];
    this.activeCategory = 'todos';
  }

  convertDriveUrl(url) {
    if (!url) return '';
    const match = url.match(/\/file\/d\/([^/]+)/);
    if (match) return `https://lh3.googleusercontent.com/d/${match[1]}`;
    if (url.includes('drive.google.com/thumbnail')) return url;
    return url;
  }

  buildCardImageHtml(imageUrl, title) {
    if (!imageUrl) {
      return '<div class="card-image-placeholder"><i class="fa-solid fa-globe"></i></div>';
    }
    return `<img src="${imageUrl}" alt="${title}" loading="lazy" width="300" height="170" onerror="this.parentElement.innerHTML='<div class=\'card-image-placeholder\'><i class=\'fa-solid fa-image\'></i></div>'">`;
  }

  buildCardHtml(item) {
    const title = item.name || 'Sem título';
    const description = item.description || '';
    const imageUrl = item.image || '';
    const category = item.category || '';
    const link = item.link || '#';
    const id = item.id || '';

    const imageHtml = this.buildCardImageHtml(imageUrl, title);
    const categoryBadge = category
      ? `<div class="card-category-badge"><i class="fa-solid fa-tag"></i> ${category}</div>`
      : '';

    return `
      <article class="info-card" data-id="${id}">
        <div class="card-image">${imageHtml}${categoryBadge}</div>
        <div class="card-body">
          <h3 class="card-title">${title}</h3>
          <p class="card-desc">${description}</p>
        </div>
        <div class="card-footer">
          <a href="${link}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">
            <i class="fa-solid fa-arrow-up-right-from-square"></i> Acessar
          </a>
          <div class="card-actions">
            <button class="card-action-btn card-action-edit" title="Editar" aria-label="Editar ${title}">
              <i class="fa-regular fa-pen-to-square"></i>
            </button>
            <button class="card-action-btn card-action-delete" title="Excluir" aria-label="Excluir ${title}">
              <i class="fa-regular fa-trash-can"></i>
            </button>
          </div>
        </div>
      </article>
    `;
  }

  buildEmptyStateHtml() {
    const hasItems = this.items.length > 0;
    return `
      <div class="empty-state" style="grid-column:1/-1">
        <div class="empty-icon"><i class="fa-solid fa-box-open"></i></div>
        <h3>${hasItems ? 'Nenhum resultado encontrado' : 'Nenhum dado carregado'}</h3>
        <p>${hasItems ? 'Tente buscar com outros termos ou mude a categoria' : 'Configure a URL da planilha nas Configurações para começar'}</p>
      </div>
    `;
  }

  renderItems(items) {
    const grid = document.getElementById('cardsGrid');

    if (!items || items.length === 0) {
      grid.innerHTML = this.buildEmptyStateHtml();
      return;
    }

    grid.innerHTML = items.map((item) => this.buildCardHtml(item)).join('');
    document.getElementById('itemCount').textContent =
      `${items.length} ${items.length === 1 ? 'item' : 'itens'}`;
  }

  renderCategories() {
    const list = document.getElementById('foldersList');
    if (!list) return;

    const categoryCounts = {};
    this.items.forEach((item) => {
      const category = item.categoria || item.category || 'Sem categoria';
      categoryCounts[category] = (categoryCounts[category] || 0) + 1;
    });

    const sortedCategories = Object.keys(categoryCounts).sort();

    const allChip = `
      <button class="folder-chip ${this.activeCategory === 'todos' ? 'active' : ''}">
        <i class="fa-solid fa-layer-group"></i>
        Todos
        <span class="count">${this.items.length}</span>
      </button>
    `;

    const categoryChips = sortedCategories.map((category) => {
      const isActive = this.activeCategory === category;
      return `
        <button class="folder-chip ${isActive ? 'active' : ''}">
          <i class="fa-solid ${isActive ? 'fa-folder-open' : 'fa-folder'}"></i>
          ${category}
          <span class="count">${categoryCounts[category]}</span>
        </button>
      `;
    }).join('');

    list.innerHTML = allChip + categoryChips;
  }

  filterCards() {
    const query = (document.getElementById('searchInput')?.value || '').toLowerCase();
    const itemCountEl = document.getElementById('itemCount');

    const filtered = this.items.filter((item) => {
      const category = item.categoria || item.category || 'Sem categoria';
      const title = (item.titulo || item.name || '').toLowerCase();
      const description = (item.descricao || item.description || '').toLowerCase();

      const matchesCategory = this.activeCategory === 'todos' || category === this.activeCategory;
      const matchesSearch = !query || title.includes(query) || description.includes(query);

      return matchesCategory && matchesSearch;
    });

    if (itemCountEl) {
      itemCountEl.textContent = `${filtered.length} ${filtered.length === 1 ? 'item' : 'itens'}`;
    }

    this.renderItems(filtered);
  }

  setCategory(category) {
    this.activeCategory = category;
    this.renderCategories();
    this.filterCards();
  }

  async loadData() {
    if (!this.config.sheetId) return;
    try {
      const data = await sheetParser.loadFromGoogleSheets(this.config.sheetId);
      this.categories = data.categories || [];
      this.items = data.items || [];
      this.setCategory('todos');
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      uiManager.toast('Erro', 'Falha ao carregar dados da planilha', 'error');
    }
  }

  updateShareUrl() {
    if (!this.config.sheetId) return;
    const baseUrl = window.location.href.split('?')[0];
    document.getElementById('shareUrlInput').value = `${baseUrl}?id=${this.config.sheetId}`;
  }

  generateShareLink() {
    const input = document.getElementById('shareUrlInput');
    if (!input.value || input.value.includes('Configurações')) {
      uiManager.toast('Configure primeiro', 'Salve a URL da planilha nas Configurações', 'error');
      return;
    }
    navigator.clipboard
      .writeText(input.value)
      .then(() => uiManager.toast('Link copiado!', 'Cole em qualquer lugar para compartilhar'))
      .catch(() => {
        input.select();
        document.execCommand('copy');
        uiManager.toast('Link copiado!', 'Use Ctrl+V para colar o link');
      });
  }

  loadConfig() {
    const localConfig = JSON.parse(localStorage.getItem('RIMUHUB_CONFIG')) || {};
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');

    if (id) {
      this.config.sheetId = id;
      this.config.sheetsUrl = `https://docs.google.com/spreadsheets/d/${id}/edit`;
      return;
    }

    if (localConfig.RIMUHUB_ID) {
      this.config.sheetId = localConfig.RIMUHUB_ID;
      this.config.sheetsUrl = `https://docs.google.com/spreadsheets/d/${localConfig.RIMUHUB_ID}/edit`;
      this.config.sheetDbApiKey = localConfig.RIMUHUB_SHEETDB_KEY || null;
    }
  }

  registerCardGridEvents() {
    const grid = document.getElementById('cardsGrid');
    if (!grid) return;

    grid.addEventListener('click', (e) => {
      const editBtn = e.target.closest('.card-action-edit');
      const deleteBtn = e.target.closest('.card-action-delete');

      if (editBtn) {
        const id = editBtn.closest('.info-card').dataset.id;
        modal.openEditModal(id, { items: this.items, categories: this.categories });
      }

      if (deleteBtn) {
        const id = deleteBtn.closest('.info-card').dataset.id;
        sheetDb.deleteItem(this.config.sheetDbApiKey, id).then(() => {
          this.loadData();
          uiManager.toast('Item excluído', 'O item foi removido com sucesso');
        });
      }
    });
  }

  registerModalEvents() {
    document.getElementById('cancelEditBtn').addEventListener('click', () => modal.closeEditModal());
    document.getElementById('closeEditBtn').addEventListener('click', () => modal.closeEditModal());
    document.getElementById('saveEditBtn').addEventListener('click', () => {
      modal.saveEdit(this.config.sheetDbApiKey, (url) => this.convertDriveUrl(url))
        .then((saved) => { if (saved) this.loadData(); });
    });
  }

  registerToolbarEvents() {
    document.getElementById('copyLinkBtn').addEventListener('click', () => this.generateShareLink());
    document.getElementById('refreshBtn').addEventListener('click', () => this.loadData());

    document.getElementById('foldersList').addEventListener('click', (e) => {
      const chip = e.target.closest('.folder-chip');
      if (!chip) return;
      const label = chip.textContent.trim();
      const category = label.toLowerCase().startsWith('todos')
        ? 'todos'
        : label.replace(/\d+/, '').trim();
      this.setCategory(category);
    });

    document.getElementById('searchInput').addEventListener('input', () => this.filterCards());
  }

  async init() {
    appTheme.init();
    menuMobile.init();
    this.loadConfig();
    this.renderCategories();
    this.renderItems([]);
    this.registerCardGridEvents();
    this.registerModalEvents();
    this.registerToolbarEvents();
    this.updateShareUrl();
    await this.loadData();
  }
}

const app = new App();
app.init();
