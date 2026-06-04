import Theme from '../utils/theme.js';
import MenuMobile from '../utils/menuMobile.js';
import UIManager from '../utils/uiManager.js';
import SheetParser from '../utils/sheetParser.js';
import SheetDb from '../utils/sheetDb.js';

const sheetParser = new SheetParser();
const sheetDb = new SheetDb();
const appTheme = new Theme();
const uiManager = new UIManager();
const menuMobile = new MenuMobile();

class AddPage {
  constructor() {
    this.data = { categories: [] };
    this.config = JSON.parse(localStorage.getItem('RIMUHUB_CONFIG')) || {};
    appTheme.init();
    menuMobile.init();
  }

  convertDriveUrl(url) {
    if (!url) return '';
    const match = url.match(/\/file\/d\/([^/]+)/);
    if (match) return `https://lh3.googleusercontent.com/d/${match[1]}`;
    if (url.includes('drive.google.com/thumbnail')) return url;
    return url;
  }

  async loadData(sheetId) {
    try {
      this.data = await sheetParser.loadFromGoogleSheets(sheetId);
    } catch (error) {
      console.error(error);
      uiManager.toast('Erro', 'Falha ao carregar dados da planilha', 'error');
      this.data = { categories: [] };
    }
  }

  renderCategorySelect(select) {
    const el = select || document.getElementById('addCategory');
    if (this.data.categories.length === 0) {
      el.innerHTML = '<option value="">Sem categorias — crie uma abaixo</option>';
      document.getElementById('newCatRow').style.display = 'flex';
      document.getElementById('newCatBtn').innerHTML = '<i class="fa-solid fa-folder-plus"></i> Nova';
    } else {
      el.innerHTML = '<option value="">Selecione uma categoria</option>';
      this.data.categories.forEach((cat) => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        el.appendChild(option);
      });
    }
  }

  loadCategories() {
    if (this.data.categories.length === 0) {
      uiManager.toast('Nenhuma categoria encontrada', 'Verifique se a coluna de categorias está preenchida.', 'error');
      return;
    }
    this.renderCategorySelect(document.getElementById('addCategory'));
  }

  togglePreview(show) {
    const container = document.getElementById('imagePreviewContainer');
    if (!show) {
      container.classList.remove('visible');
      return;
    }
    const url = document.getElementById('addImage').value;
    if (!url) {
      container.classList.remove('visible');
      uiManager.toast('Sem imagem', 'Insira um link de imagem primeiro', 'error');
      document.getElementById('previewToggle').checked = false;
      return;
    }
    this.updatePreviewImage(url);
  }

  updatePreviewImage(url) {
    const img = document.getElementById('imagePreviewImg');
    const container = document.getElementById('imagePreviewContainer');
    img.src = this.convertDriveUrl(url);
    container.classList.add('visible');
    img.onerror = () => {
      container.classList.remove('visible');
      uiManager.toast('Imagem inválida', 'Não foi possível carregar a imagem', 'error');
    };
  }

  handleSubmit() {
    const data = {
      id: `inf_${Date.now()}`,
      titulo: document.getElementById('addTitle').value.trim(),
      imagem: this.convertDriveUrl(document.getElementById('addImage').value.trim()),
      descricao: document.getElementById('addDesc').value.trim(),
      categoria: document.getElementById('addCategory').value,
      link: document.getElementById('addLink').value.trim(),
    };

    sheetDb.addItem(this.config.RIMUHUB_SHEETDB_KEY, data).then((res) => {
      if (res.success) {
        uiManager.toast('Item adicionado', 'O item foi adicionado com sucesso ao Google Sheets.');
        document.getElementById('addForm').reset();
        this.togglePreview(false);
      } else {
        uiManager.toast('Erro ao adicionar item', 'Ocorreu um erro: ' + res.error, 'error');
      }
    });
  }

  registerEvents() {
    document.getElementById('newCatBtn').addEventListener('click', () => {
      document.getElementById('newCatRow').classList.toggle('hidden');
    });

    document.getElementById('newCatRow').addEventListener('click', (e) => {
      if (e.target.classList.contains('btn-create')) {
        const input = document.getElementById('newCatInput');
        const name = input.value.trim();
        if (!name) {
          uiManager.toast('Nome inválido', 'O nome da categoria não pode ser vazio.', 'error');
          return;
        }
        if (this.data.categories.includes(name)) {
          uiManager.toast('Categoria já existe', 'Já existe uma categoria com esse nome.', 'error');
          return;
        }
        this.data.categories.push(name);
        this.renderCategorySelect();
        uiManager.toast('Categoria criada', 'A nova categoria foi criada com sucesso.');
        input.value = '';
        document.getElementById('newCatRow').classList.add('hidden');
      }
      if (e.target.classList.contains('btn-cancel')) {
        document.getElementById('newCatRow').classList.add('hidden');
      }
      e.stopPropagation();
    });

    document.getElementById('previewToggle').addEventListener('change', (e) => {
      this.togglePreview(e.target.checked);
    });

    document.getElementById('addForm').addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleSubmit();
    });

    document.getElementById('addClearBtn').addEventListener('click', (e) => {
      e.preventDefault();
      document.getElementById('addForm').reset();
    });
  }

  async init() {
    if (!this.config.RIMUHUB_ID) {
      uiManager.toast('Configurações não encontradas', 'Configure o Google Sheets nas Configurações.', 'error');
      return;
    }
    await this.loadData(this.config.RIMUHUB_ID);
    uiManager.toast('Configurações carregadas', 'Dados do Google Sheets carregados com sucesso.');
    this.loadCategories();
  }
}

const app = new AddPage();
app.init().then(() => app.registerEvents());
