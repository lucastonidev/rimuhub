import Theme from "../utils/theme.js";
import MenuMobile from "../utils/menuMobile.js";
import UIManager from "../utils/uiManager.js";
import SheetParser from "../utils/sheetParser.js";
import SheetDb from "../utils/sheetDb.js";

const sheetParser = new SheetParser();
const sheetDb = new SheetDb();
const appTheme = new Theme();
const uiManager = new UIManager();
const menuMobile = new MenuMobile();

class AddPage {
  constructor() {
    this.data = { categories: [] };
    this.config = {
      hasSheetId: false,
      hasSheetDbKey: false,
    };
    appTheme.init();
    menuMobile.init();
  }

  async loadData() {
    try {
      this.data = await sheetParser.loadFromGoogleSheets("");
    } catch (error) {
      console.error(error);
      uiManager.toast(
        "Erro",
        error.message || "Falha ao carregar dados da planilha",
        "error",
      );
      this.data = { categories: [] };
    }
  }

  renderCategorySelect(select) {
    const el = select || document.getElementById("addCategory");
    if (!el) return;

    if (this.data.categories.length === 0) {
      el.innerHTML =
        '<option value="">Sem categorias — crie uma abaixo</option>';
      document.getElementById("newCatRow")?.classList.remove("hidden");
    } else {
      el.innerHTML = '<option value="">Selecione uma categoria</option>';
      this.data.categories.forEach((cat) => {
        const option = document.createElement("option");
        option.value = cat;
        option.textContent = cat;
        el.appendChild(option);
      });
    }
  }

  togglePreview(show) {
    const container = document.getElementById("imagePreviewContainer");
    if (!container) return;
    if (!show) {
      container.classList.remove("visible");
      return;
    }
    const url = document.getElementById("addImage").value.trim();
    if (!url) {
      container.classList.remove("visible");
      uiManager.toast(
        "Sem imagem",
        "Insira um link de imagem primeiro",
        "error",
      );
      document.getElementById("previewToggle").checked = false;
      return;
    }
    const img = document.getElementById("imagePreviewImg");
    img.src = url;
    container.classList.add("visible");
    img.onerror = () => {
      container.classList.remove("visible");
      uiManager.toast(
        "Imagem inválida",
        "Não foi possível carregar a imagem",
        "error",
      );
    };
  }

  handleSubmit() {
    if (!this.config.hasSheetDbKey) {
      uiManager.toast(
        "Configure o SheetDB",
        "Salve a chave nas Configurações antes de adicionar",
        "error",
      );
      return;
    }

    const payload = {
      id: `inf_${Date.now()}`,
      titulo: document.getElementById("addTitle").value.trim(),
      imagem: document.getElementById("addImage").value.trim(),
      descricao: document.getElementById("addDesc").value.trim(),
      categoria: document.getElementById("addCategory").value,
      link: document.getElementById("addLink").value.trim(),
    };

    sheetDb.addItem(null, payload).then((res) => {
      if (res.success) {
        uiManager.toast(
          "Item adicionado",
          "O item foi adicionado com sucesso.",
        );
        document.getElementById("addForm").reset();
        this.togglePreview(false);
      } else {
        uiManager.toast(
          "Erro ao adicionar item",
          res.error || "Falha no back-end",
          "error",
        );
      }
    });
  }

  syncEditorLink() {
    const btn = document.getElementById("openEditorBtn");
    if (!btn) return;
    const params = new URLSearchParams();
    const title = document.getElementById("addTitle")?.value.trim();
    const url = document.getElementById("addLink")?.value.trim();
    if (title) params.set("title", title);
    if (url) params.set("url", url);
    const qs = params.toString();
    btn.href = qs ? `/editor?${qs}` : "/editor";
  }

  applyQueryPrefill() {
    const params = new URLSearchParams(window.location.search);
    const image = params.get("image");
    const title = params.get("title");
    const link = params.get("link");

    if (image) {
      const imgInput = document.getElementById("addImage");
      if (imgInput) imgInput.value = image;
      uiManager.toast(
        "Capa recebida do Editor",
        "Link do Google Drive preenchido no campo Imagem",
      );
    }
    if (title) {
      const titleInput = document.getElementById("addTitle");
      if (titleInput && !titleInput.value) titleInput.value = title;
    }
    if (link) {
      const linkInput = document.getElementById("addLink");
      if (linkInput && !linkInput.value) linkInput.value = link;
    }
    this.syncEditorLink();
  }

  registerEvents() {
    document
      .getElementById("addTitle")
      ?.addEventListener("input", () => this.syncEditorLink());
    document
      .getElementById("addLink")
      ?.addEventListener("input", () => this.syncEditorLink());

    document.getElementById("newCatBtn")?.addEventListener("click", () => {
      document.getElementById("newCatRow")?.classList.toggle("hidden");
    });

    document.getElementById("newCatRow")?.addEventListener("click", (e) => {
      if (e.target.closest(".btn-create")) {
        const input = document.getElementById("newCatInput");
        const name = input.value.trim();
        if (!name) {
          uiManager.toast(
            "Nome inválido",
            "O nome da categoria não pode ser vazio.",
            "error",
          );
          return;
        }
        if (this.data.categories.includes(name)) {
          uiManager.toast(
            "Categoria já existe",
            "Já existe uma categoria com esse nome.",
            "error",
          );
          return;
        }
        this.data.categories.push(name);
        this.renderCategorySelect();
        uiManager.toast(
          "Categoria criada",
          "A nova categoria foi criada com sucesso.",
        );
        input.value = "";
        document.getElementById("newCatRow").classList.add("hidden");
      }
      if (e.target.closest(".btn-cancel")) {
        document.getElementById("newCatRow").classList.add("hidden");
      }
    });

    document
      .getElementById("previewToggle")
      ?.addEventListener("change", (e) => {
        this.togglePreview(e.target.checked);
      });

    document.getElementById("addForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      this.handleSubmit();
    });

    document.getElementById("addClearBtn")?.addEventListener("click", (e) => {
      e.preventDefault();
      document.getElementById("addForm").reset();
      this.togglePreview(false);
    });
  }

  async init() {
    this.applyQueryPrefill();

    try {
      const res = await fetch("/api/settings");
      if (res.ok) {
        const status = await res.json();
        this.config.hasSheetId = Boolean(status.hasSheetId);
        this.config.hasSheetDbKey = Boolean(status.hasSheetDbKey);
      }
    } catch (error) {
      console.error("Erro ao consultar configurações:", error);
    }

    if (!this.config.hasSheetId) {
      uiManager.toast(
        "Configurações não encontradas",
        "Configure o Google Sheets nas Configurações.",
        "error",
      );
      this.renderCategorySelect();
      return;
    }
    await this.loadData();
    this.renderCategorySelect();
  }
}

const app = new AddPage();
app.init().then(() => app.registerEvents());
