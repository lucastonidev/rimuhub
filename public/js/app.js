import Theme from "./utils/theme.js";
import MenuMobile from "./utils/menuMobile.js";
import SheetParser from "./utils/sheetParser.js";
import UIManager from "./utils/uiManager.js";
import Modal from "./utils/modal.js";
import SheetDb from "./utils/sheetDb.js";

const sheetParser = new SheetParser();
const sheetDb = new SheetDb();
const uiManager = new UIManager();
const appTheme = new Theme();
const menuMobile = new MenuMobile();
const modal = new Modal();

class App {
  constructor() {
    this.config = {
      sharedSheetId: "",
      hasSheetId: false,
      hasSheetDbKey: false,
    };
    this.items = [];
    this.filteredItems = [];
    this.renderedCount = 0;
    this.batchSize = 12;
    this.imageObserver = null;
    this.sentinelObserver = null;
    this.categories = [];
    this.activeCategory = "todos";
  }

  escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  sanitizeUrl(url, fallback = "") {
    const raw = String(url ?? "").trim();
    if (!raw) return fallback;
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.href;
      }
    } catch {
      return fallback;
    }
    return fallback;
  }

  buildCardImageHtml(imageUrl, title) {
    const safeImg = this.sanitizeUrl(imageUrl);
    if (!safeImg) {
      return '<div class="card-image-placeholder"><i class="fa-solid fa-globe"></i></div>';
    }
    const safeTitle = this.escapeHtml(title);
    return `<img data-src="${this.escapeHtml(safeImg)}" alt="${safeTitle}" width="300" height="170" class="lazy-card-img">`;
  }

  observeLazyImages(container) {
    if (!container) return;
    if (!this.imageObserver) {
      this.imageObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const img = entry.target;
            const realSrc = img.dataset.src;
            if (realSrc) {
              img.src = realSrc;
              img.removeAttribute("data-src");
              img.onerror = () => {
                const parent = img.parentElement;
                if (parent) {
                  parent.innerHTML =
                    '<div class="card-image-placeholder"><i class="fa-solid fa-image"></i></div>';
                }
              };
            }
            this.imageObserver.unobserve(img);
          });
        },
        { rootMargin: "150px 0px" },
      );
    }
    container
      .querySelectorAll("img[data-src]")
      .forEach((img) => this.imageObserver.observe(img));
  }

  buildCardHtml(item) {
    const title = this.escapeHtml(item.name || "Sem título");
    const description = this.escapeHtml(item.description || "");
    const imageUrl = item.image || "";
    const category = this.escapeHtml(item.category || "");
    const link = this.escapeHtml(this.sanitizeUrl(item.link, "#"));
    const id = this.escapeHtml(item.id || "");

    const imageHtml = this.buildCardImageHtml(imageUrl, item.name || "Sem título");
    const categoryBadge = category
      ? `<div class="card-category-badge"><i class="fa-solid fa-tag"></i> ${category}</div>`
      : "";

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
        <h3>${hasItems ? "Nenhum resultado encontrado" : "Nenhum dado carregado"}</h3>
        <p>${hasItems ? "Tente buscar com outros termos ou mude a categoria" : "Configure a URL da planilha nas Configurações para começar"}</p>
      </div>
    `;
  }

  appendNextBatch() {
    const grid = document.getElementById("cardsGrid");
    if (!grid) return;

    document.getElementById("cardsSentinel")?.remove();

    const nextSlice = this.filteredItems.slice(
      this.renderedCount,
      this.renderedCount + this.batchSize,
    );
    if (nextSlice.length === 0) return;

    const temp = document.createElement("div");
    temp.innerHTML = nextSlice.map((item) => this.buildCardHtml(item)).join("");
    while (temp.firstElementChild) {
      grid.appendChild(temp.firstElementChild);
    }
    this.renderedCount += nextSlice.length;
    this.observeLazyImages(grid);

    if (this.renderedCount < this.filteredItems.length) {
      const sentinel = document.createElement("div");
      sentinel.id = "cardsSentinel";
      sentinel.style.cssText = "grid-column:1/-1;height:24px;";
      grid.appendChild(sentinel);

      if (this.sentinelObserver) this.sentinelObserver.disconnect();
      this.sentinelObserver = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            this.sentinelObserver.disconnect();
            this.appendNextBatch();
          }
        },
        { rootMargin: "200px 0px" },
      );
      this.sentinelObserver.observe(sentinel);
    }
  }

  renderItems(items) {
    const grid = document.getElementById("cardsGrid");
    if (!grid) return;

    if (this.sentinelObserver) this.sentinelObserver.disconnect();
    this.filteredItems = items || [];
    this.renderedCount = 0;

    if (this.filteredItems.length === 0) {
      grid.innerHTML = this.buildEmptyStateHtml();
      return;
    }

    grid.innerHTML = "";
    const countEl = document.getElementById("itemCount");
    if (countEl) {
      countEl.textContent = `${this.filteredItems.length} ${this.filteredItems.length === 1 ? "item" : "itens"}`;
    }
    this.appendNextBatch();
  }

  renderCategories() {
    const list = document.getElementById("foldersList");
    if (!list) return;

    const categoryCounts = {};
    this.items.forEach((item) => {
      const category = item.category || "Sem categoria";
      categoryCounts[category] = (categoryCounts[category] || 0) + 1;
    });

    const sortedCategories = Object.keys(categoryCounts).sort((a, b) =>
      a.localeCompare(b, "pt-BR"),
    );

    const allChip = `
      <button class="folder-chip ${this.activeCategory === "todos" ? "active" : ""}">
        <i class="fa-solid fa-layer-group"></i>
        Todos
        <span class="count">${this.items.length}</span>
      </button>
    `;

    const categoryChips = sortedCategories
      .map((category) => {
        const isActive = this.activeCategory === category;
        const safeCategory = this.escapeHtml(category);
        return `
        <button class="folder-chip ${isActive ? "active" : ""}" data-category="${safeCategory}">
          <i class="fa-solid ${isActive ? "fa-folder-open" : "fa-folder"}"></i>
          ${safeCategory}
          <span class="count">${categoryCounts[category]}</span>
        </button>
      `;
      })
      .join("");

    list.innerHTML = allChip + categoryChips;
  }

  filterCards() {
    const query = (
      document.getElementById("searchInput")?.value || ""
    ).toLowerCase();
    const itemCountEl = document.getElementById("itemCount");

    const filtered = this.items.filter((item) => {
      const category = item.category || "Sem categoria";
      const title = (item.name || "").toLowerCase();
      const description = (item.description || "").toLowerCase();
      const matchesCategory =
        this.activeCategory === "todos" || category === this.activeCategory;
      const matchesSearch =
        !query || title.includes(query) || description.includes(query);
      return matchesCategory && matchesSearch;
    });

    if (itemCountEl) {
      itemCountEl.textContent = `${filtered.length} ${filtered.length === 1 ? "item" : "itens"}`;
    }

    this.renderItems(filtered);
  }

  setCategory(category) {
    this.activeCategory = category;
    this.renderCategories();
    this.filterCards();
  }

  async loadData() {
    if (!this.config.sharedSheetId && !this.config.hasSheetId) return;
    try {
      const data = await sheetParser.loadFromGoogleSheets(
        this.config.sharedSheetId,
      );
      this.categories = data.categories || [];
      this.items = data.items || [];
      this.setCategory("todos");
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
      uiManager.toast(
        "Erro",
        error.message || "Falha ao carregar dados da planilha",
        "error",
      );
    }
  }

  async copyTextToClipboard(text) {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const temp = document.createElement("textarea");
    temp.value = text;
    temp.setAttribute("readonly", "");
    temp.style.position = "fixed";
    temp.style.opacity = "0";
    document.body.appendChild(temp);
    temp.select();
    document.execCommand("copy");
    temp.remove();
  }

  async resolveShareUrl() {
    const baseUrl = `${window.location.origin}/`;
    if (this.config.sharedSheetId) {
      return `${baseUrl}?id=${encodeURIComponent(this.config.sharedSheetId)}`;
    }
    if (!this.config.hasSheetId) return "";
    const res = await fetch("/api/settings/share-link");
    if (!res.ok) return "";
    const data = await res.json().catch(() => ({}));
    return data.shareUrl || "";
  }

  async updateShareUrl() {
    const input = document.getElementById("shareUrlInput");
    if (!input) return;
    const shareUrl = await this.resolveShareUrl().catch(() => "");
    if (shareUrl) input.value = shareUrl;
  }

  async generateShareLink() {
    if (!this.config.sharedSheetId && !this.config.hasSheetId) {
      uiManager.toast(
        "Configure primeiro",
        "Salve a URL da planilha nas Configurações",
        "error",
      );
      return;
    }

    try {
      const urlToCopy = await this.resolveShareUrl();
      if (!urlToCopy) {
        uiManager.toast(
          "Link indisponível",
          "Configure o ID da planilha nas Configurações",
          "error",
        );
        return;
      }
      await this.copyTextToClipboard(urlToCopy);
      uiManager.toast(
        "Link copiado!",
        "Qualquer pessoa com esse link pode visualizar a coleção",
      );
    } catch (error) {
      console.error("Erro ao copiar link de compartilhamento:", error);
      uiManager.toast(
        "Erro ao copiar",
        "Não foi possível copiar o link agora",
        "error",
      );
    }
  }

  async loadConfig() {
    const params = new URLSearchParams(window.location.search);
    this.config.sharedSheetId = params.get("id") || "";

    try {
      const res = await fetch("/api/settings");
      if (res.ok) {
        const status = await res.json();
        this.config.hasSheetId = Boolean(status.hasSheetId);
        this.config.hasSheetDbKey = Boolean(status.hasSheetDbKey);
      }
    } catch (error) {
      console.error("Erro ao verificar configuração no cookie:", error);
    }
  }

  registerCardGridEvents() {
    const grid = document.getElementById("cardsGrid");
    if (!grid) return;

    grid.addEventListener("click", (e) => {
      const editBtn = e.target.closest(".card-action-edit");
      const deleteBtn = e.target.closest(".card-action-delete");

      if (editBtn) {
        const id = editBtn.closest(".info-card")?.dataset.id;
        if (!id) return;
        modal.openEditModal(id, {
          items: this.items,
          categories: this.categories,
        });
      }

      if (deleteBtn) {
        const id = deleteBtn.closest(".info-card")?.dataset.id;
        if (!id) return;

        if (!this.config.hasSheetDbKey) {
          uiManager.toast(
            "Configure o SheetDB",
            "Salve a chave nas Configurações antes de excluir",
            "error",
          );
          return;
        }

        sheetDb.deleteItem(null, id).then((res) => {
          if (!res.success) {
            uiManager.toast(
              "Erro ao excluir",
              res.error || "Falha ao remover item",
              "error",
            );
            return;
          }
          this.loadData();
          uiManager.toast("Item excluído", "O item foi removido com sucesso");
        });
      }
    });
  }

  registerModalEvents() {
    document
      .getElementById("cancelEditBtn")
      ?.addEventListener("click", () => modal.closeEditModal());
    document
      .getElementById("closeEditBtn")
      ?.addEventListener("click", () => modal.closeEditModal());
    document.getElementById("saveEditBtn")?.addEventListener("click", () => {
      if (!this.config.hasSheetDbKey) {
        uiManager.toast(
          "Configure o SheetDB",
          "Salve a chave nas Configurações antes de editar",
          "error",
        );
        return;
      }
      modal.saveEdit(null).then((saved) => {
        if (saved) this.loadData();
      });
    });
  }

  registerToolbarEvents() {
    document
      .getElementById("copyLinkBtn")
      ?.addEventListener("click", () => this.generateShareLink());
    document
      .getElementById("refreshBtn")
      ?.addEventListener("click", () => this.loadData());

    document.getElementById("foldersList")?.addEventListener("click", (e) => {
      const chip = e.target.closest(".folder-chip");
      if (!chip) return;
      if (chip.dataset.category !== undefined) {
        this.setCategory(chip.dataset.category);
        return;
      }
      this.setCategory("todos");
    });

    document
      .getElementById("searchInput")
      ?.addEventListener("input", () => this.filterCards());
  }

  async init() {
    appTheme.init();
    menuMobile.init();
    await this.loadConfig();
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
