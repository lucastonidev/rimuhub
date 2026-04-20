import theme from "./utils/theme.js";
import MenuMobile from "./utils/menuMobile.js";
import SheetParser from "./utils/sheetparser.js";
import UIManager from "./utils/uiManeger.js";
import Modal from "./utils/modal.js";
import SheetDB from "./utils/sheetdb.js";

const sheetParser = new SheetParser();
const sheetdb = new SheetDB();
const uiManager = new UIManager();
const appTheme = new theme();
const menuMobile = new MenuMobile();
const modal = new Modal();

class App {
  constructor() {
    this.config = {
      sheetId: null,
      sheetsUrl: null,
      SheetDBApiKey: null,
    };
    this.items = [];
    this.categories = [];
    this.activeCategory = "todos";
    this.editingId = null;
    appTheme.init();
    menuMobile.init();
  }

  convertDriveUrl(url) {
    if (!url) return "";
    const fileIdMatch = url.match(/\/file\/d\/([^/]+)/);
    if (fileIdMatch)
      return `https://lh3.googleusercontent.com/d/${fileIdMatch[1]}`;
    if (url.includes("drive.google.com/thumbnail")) return url;
    return url;
  }

  renderItems(items) {
    const grid = document.getElementById("cardsGrid");
    grid.innerHTML = "";
    if (!items || items.length === 0) {
      const emptyMessage = document.createElement("div");
      emptyMessage.className = "empty-message";
      emptyMessage.innerHTML = `
      <div class="empty-icon"><i class="fa-solid fa-box-open"></i></div>
      <h3>${this.items.length === 0 ? "Nenhum dado carregado" : "Nenhum resultado encontrado"}</h3>
      <p>${this.items.length === 0 ? "Configure a URL da planilha nas Configurações para começar" : "Tente buscar com outros termos ou mude a categoria"}</p>
      ${this.items.length === 0 ? '<button class="btn btn-primary"><i class="fa-solid fa-gear"></i> Configurar</button>' : ""}
      `;
      grid.append(emptyMessage);
      return;
    }

    grid.innerHTML = items
      .map((item) => {
        const data = {
          title: item.name || "Sem título",
          desc: item.description || "",
          img: item.image || "",
          cat: item.category || "",
          link: item.link || "#",
          id: item.id || "",
        };

        const card = document.createElement("article");
        card.className = "info-card";
        card.dataset.id = data.id;
        const imgHtml = data.img
          ? `<img src="${data.img}" alt="${data.title}" loading="lazy" width="300" height="170" onerror="this.parentElement.innerHTML='<div class="card-image-placeholder"><i class="fa-solid fa-image"></i></div>`
          : '<div class="card-image-placeholder"><i class="fa-solid fa-globe"></i></div>';

        const catBadge = data.cat
          ? `<div class="card-category-badge"><i class="fa-solid fa-tag"></i> ${data.cat}</div>`
          : "";

        card.innerHTML = `
      <div class="card-image">${imgHtml}${catBadge}</div>
      <div class="card-body">
        <h3 class="card-title">${data.title}</h3>
        <p class="card-description">${data.desc}</p>
      </div>
      <div class="card-footer">
        <a href="${data.link}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm"><i class="fa-solid fa-arrow-up-right-from-square"></i> Acessar</a>
        <div class="card-actions">
          <button class="card-action-btn card-action-edit" title="Editar" aria-label="Editar ${data.title}"><i class="fa-regular fa-pen-to-square"></i></button>
          <button class="card-action-btn card-action-delete" title="Excluir" aria-label="Excluir ${data.title}"><i class="fa-regular fa-trash-can"></i></button>
        </div>
      </div>
      `;
        card
          .querySelector(".card-action-edit")
          .addEventListener("click", () => {
            this.openEditModal(data.id);
          });
        card
          .querySelector(".card-action-delete")
          .addEventListener("click", () => {
            this.confirmDelete(data.id, data.title);
          });
        return card.outerHTML;
      })
      .join("");

    document.getElementById("itemCount").textContent =
      items.length + " " + (items.length === 1 ? "item" : "itens");
    this.addEventListenerFromEditModal();
  }

  renderCategories() {
    const list = document.getElementById("foldersList");
    if (!list) return;

    const catCounts = {};

    this.items.forEach((item) => {
      const category = item.categoria || item.category || "Sem categoria";
      catCounts[category] = (catCounts[category] || 0) + 1;
    });

    const sortedCategories = Object.keys(catCounts).sort();
    let html = "";

    html += `
    <button class="folder-chip ${this.activeCategory === "todos" ? "active" : ""}">
      <i class="fa-solid fa-layer-group"></i>
      Todos
      <span class="count">${this.items.length}</span>
    </button>
  `;

    sortedCategories.forEach((category) => {
      const isActive = this.activeCategory === category;
      const iconClass = isActive ? "fa-folder-open" : "fa-folder";

      html += `
      <button class="folder-chip ${isActive ? "active" : ""}">
        <i class="fa-solid ${iconClass}"></i>
        ${category}
        <span class="count">${catCounts[category]}</span>
      </button>
    `;
    });

    list.innerHTML = html;
  }

  filterCards() {
    const q = (
      document.getElementById("searchInput")?.value || ""
    ).toLowerCase();
    const itemCount = document.getElementById("itemCount");
    const filtered = [];

    this.items.forEach((item) => {
      const category = item.categoria || item.category || "Sem categoria";
      const title = (item.titulo || item.title || "").toLowerCase();
      const description = (
        item.descricao ||
        item.description ||
        ""
      ).toLowerCase();

      const sameCategory =
        this.activeCategory === "todos" || category === this.activeCategory;

      const containsSearch =
        q === "" || title.includes(q) || description.includes(q);

      if (!sameCategory) return;
      if (!containsSearch) return;

      filtered.push(item);
    });

    if (itemCount) {
      itemCount.textContent = `${filtered.length} ${
        filtered.length === 1 ? "item" : "itens"
      }`;
    }

    this.renderItems(filtered);
  }

  setCategory(cat) {
    this.activeCategory = cat;
    this.renderCategories();
    this.filterCards();
  }

  async loadData() {
    if (!this.config.sheetId) return;
    try {
      const data = await sheetParser.loadFromGoogleSheets(this.config.sheetId);
      this.categories = data.categories || [];
      this.items = data.items || [];
      this.setCategory("todos");
      this.renderItems(this.items);
    } catch (error) {
      console.error("Erro ao carregar dados da planilha:", error);
      this.toast("Erro", "Falha ao carregar dados da planilha", "error");
    }
  }

  updateShareUrl() {
    if (!this.config.sheetId) return;
    const baseUrl = window.location.href.split("?")[0];
    const shareUrl = `${baseUrl}?id=${this.config.sheetId}`;
    document.getElementById("shareUrlInput").value = shareUrl;
  }

  generateShareLink() {
    const input = document.getElementById("shareUrlInput");
    if (!input.value || input.value.includes("Configurações")) {
      uiManager.toast(
        "Configure primeiro",
        "Salve a URL da planilha nas Configurações",
        "error",
      );
      return;
    }
    navigator.clipboard
      .writeText(input.value)
      .then(() => {
        uiManager.toast(
          "Link copiado!",
          "Cole em qualquer lugar para compartilhar",
        );
      })
      .catch(() => {
        input.select();
        document.execCommand("copy");
        uiManager.toast("Link copiado!", "Use Ctrl+V para colar o link");
      });
  }

  checkUrlParam() {
    const localConfig =
      JSON.parse(localStorage.getItem("RIMUHUB_CONFIG")) || {};
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");
    if (id) {
      const url = `https://docs.google.com/spreadsheets/d/${id}/edit`;
      this.config.sheetId = id;
      this.config.sheetsUrl = url;
      this.updateShareUrl();
      this.loadData();
      return;
    }

    if (localConfig.RIMUHUB_ID) {
      this.config.sheetId = localConfig.RIMUHUB_ID;
      const url = `https://docs.google.com/spreadsheets/d/${localConfig.RIMUHUB_ID}/edit`;
      this.config.sheetsUrl = url;
      this.config.SheetDBApiKey = localConfig.RIMUHUB_SHEETDB_KEY || null;
      this.updateShareUrl();
      this.loadData();
    }
  }

  addEventListenerFromEditModal() {
    const cards = document.getElementById("cardsGrid");
    if (!cards) return;

    cards.querySelectorAll(".card-action-edit").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const id = e.currentTarget.closest(".info-card").dataset.id;
        this.editingId = id;
        modal.openEditModal(id, {
          items: this.items,
          categories: this.categories,
        });
      });
    });

    cards.querySelectorAll(".card-action-delete").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const id = e.currentTarget.closest(".info-card").dataset.id;
        sheetdb.deleteItem(this.config.SheetDBApiKey, id).then(() => {
          this.loadData();
          uiManager.toast("Item excluído", "O item foi removido com sucesso");
        });
      });
    });

    document.getElementById("cancelEditBtn").addEventListener("click", () => {
      modal.closeEditModal();
    });

    document.getElementById("closeEditBtn").addEventListener("click", () => {
      modal.closeEditModal();
    });

    document.getElementById("saveEditBtn").addEventListener("click", () => {
      const data = {
        editTitle: document.getElementById("editTitle").value,
        editImage: this.convertDriveUrl(
          document.getElementById("editImage").value,
        ),
        editDesc: document.getElementById("editDesc").value,
        editCategory: document.getElementById("editCategory").value,
        editLink: document.getElementById("editLink").value,
        editingId: this.editingId,
        SheetDBApiKey: this.config.SheetDBApiKey,
      };

      modal.saveEdit(data).then(() => {
        this.loadData();
      });
    });
  }

  addEventListener() {
    const copyLinkBtn = document.getElementById("copyLinkBtn");
    const refreshBtn = document.getElementById("refreshBtn");
    const foldersList = document.getElementById("foldersList");
    const searchInput = document.getElementById("searchInput");

    copyLinkBtn.addEventListener("click", () => this.generateShareLink());

    refreshBtn.addEventListener("click", () => this.loadData());

    foldersList.addEventListener("click", (e) => {
      if (e.target.closest(".folder-chip")) {
        const cat = e.target.closest(".folder-chip").textContent.trim();
        if (cat.toLowerCase().startsWith("todos")) {
          this.setCategory("todos");
          return;
        }
        this.setCategory(cat.replace(/\d+/, "").trim());
      }
    });

    searchInput.addEventListener("input", (e) => {
      if (e.target.value === "Buscar...") {
        e.target.value = "";
      }

      this.filterCards();
    });
  }

  async init() {
    this.checkUrlParam();
    this.renderCategories();
    this.renderItems();
    this.addEventListener();
  }
}

const app = new App();
app.init();
