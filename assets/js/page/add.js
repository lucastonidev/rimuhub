import theme from "../utils/theme.js";
import MenuMobile from "../utils/menuMobile.js";
import UIManager from "../utils/uiManeger.js";
import SheetParser from "../utils/sheetparser.js";
import SheetDB from "../utils/sheetdb.js";

const sheetParser = new SheetParser();
const sheetDB = new SheetDB();
const appTheme = new theme();
const uiManager = new UIManager();
const menuMobile = new MenuMobile();

class AddPage {
  constructor() {
    this.data = { categories: [] };
    this.config = JSON.parse(localStorage.getItem("RIMUHUB_CONFIG")) || {};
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

  async loadData(sheetId) {
    try {
      this.data = await sheetParser.loadFromGoogleSheets(sheetId);
    } catch (error) {
      console.error(error);
      uiManager.toast("Erro", "Falha ao carregar dados da planilha", "error");
      this.data = { categories: [] }; // Garante que a estrutura não quebre o resto do app
    }
  }

  renderCategorySelect(select) {
    if (!select) select = document.getElementById("addCategory");
    if (this.data.categories.length === 0) {
      select.innerHTML =
        '<option value="">Sem categorias — crie uma abaixo</option>';
      document.getElementById("newCatRow").style.display = "flex";
      document.getElementById("newCatBtn").innerHTML =
        '<i class="fa-solid fa-folder-plus"></i> Nova';
    } else {
      select.innerHTML = '<option value="">Selecione uma categoria</option>';
      this.data.categories.forEach((cat) => {
        const option = document.createElement("option");
        option.value = cat;
        option.textContent = cat;
        select.appendChild(option);
      });
    }
  }

  loadCategories() {
    const select = document.getElementById("addCategory");
    if (this.data.categories.length === 0) {
      uiManager.toast(
        "Nenhuma categoria encontrada",
        "Não foi possível encontrar categorias no Google Sheets. Verifique se a coluna de categorias está preenchida.",
        "error",
      );
      return;
    }
    this.renderCategorySelect(select);
  }

  handleImageInput(val) {
    const chk = document.getElementById("previewToggle");
    if (chk.checked && val) {
      this.updatePreviewImage(val);
    }
  }

  togglePreview(show) {
    const container = document.getElementById("imagePreviewContainer");
    if (show) {
      const url = document.getElementById("addImage").value;
      if (url) {
        this.updatePreviewImage(url);
        container.classList.add("visible");
      } else {
        container.classList.remove("visible");
        uiManager.toast(
          "Sem imagem",
          "Insira um link de imagem primeiro",
          "error",
        );
        document.getElementById("previewToggle").checked = false;
      }
    } else {
      container.classList.remove("visible");
    }
  }

  updatePreviewImage(url) {
    const img = document.getElementById("imagePreviewImg");
    const container = document.getElementById("imagePreviewContainer");
    const converted = this.convertDriveUrl(url);
    img.src = converted;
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
    const data = {
      id: `inf_${Date.now()}`,
      titulo: document.getElementById("addTitle").value.trim(),
      imagem: document.getElementById("addImage").value.trim(),
      descricao: document.getElementById("addDesc").value.trim(),
      categoria: document.getElementById("addCategory").value,
      link: document.getElementById("addLink").value.trim(),
    };

    sheetDB.addItem(this.config.RIMUHUB_SHEETDB_KEY, data).then((res) => {
      if (res.success) {
        uiManager.toast(
          "Item adicionado",
          "O item foi adicionado com sucesso ao Google Sheets.",
        );
        document.getElementById("addForm").reset();
        this.togglePreview(false);
      } else {
        uiManager.toast(
          "Erro ao adicionar item",
          "Ocorreu um erro ao adicionar o item: " + res.error,
          "error",
        );
      }
    });
  }

  eventListeners() {
    document.getElementById("newCatBtn").addEventListener("click", (e) => {
      document.getElementById("newCatRow").classList.toggle("hidden");
    });

    document.getElementById("newCatRow").addEventListener("click", (e) => {
      if (e.target.classList.contains("btn-create")) {
        const newCatInput = document.getElementById("newCatInput");
        const newCatName = newCatInput.value.trim();
        if (newCatName === "") {
          uiManager.toast(
            "Nome inválido",
            "O nome da categoria não pode ser vazio.",
            "error",
          );
          return;
        }

        if (this.data.categories.includes(newCatName)) {
          uiManager.toast(
            "Categoria já existe",
            "Já existe uma categoria com esse nome.",
            "error",
          );
          return;
        }

        this.data.categories.push(newCatName);
        this.renderCategorySelect();
        uiManager.toast(
          "Categoria criada",
          "A nova categoria foi criada com sucesso.",
          "success",
        );
        newCatInput.value = "";
        document.getElementById("newCatRow").classList.add("hidden");
      }

      if (e.target.classList.contains("btn-cancel")) {
        document.getElementById("newCatRow").classList.add("hidden");
      }

      e.stopPropagation();
    });

    document.getElementById("previewToggle").addEventListener("change", (e) => {
      this.togglePreview(e.target.checked);
    });

    document.getElementById("addForm").addEventListener("submit", (e) => {
      e.preventDefault();
      this.handleSubmit();
    });

    document.getElementById("addClearBtn").addEventListener("click", (e) => {
      e.preventDefault();
      document.getElementById("addForm").reset();
    });
  }

  async init() {
    if (this.config.RIMUHUB_ID) {
      await this.loadData(this.config.RIMUHUB_ID);
      uiManager.toast(
        "Configurações carregadas",
        "Dados do Google Sheets foram carregados com sucesso.",
      );
      this.loadCategories();
      return;
    }

    this.toast(
      "Configurações Não Encontradas",
      "Não foi possível encontrar as configurações do Google Sheets.",
      "error",
    );
  }
}

const app = new AddPage();
app.init().then(() => app.eventListeners());
