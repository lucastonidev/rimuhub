import SheetDb from "./sheetDb.js";
import UIManager from "./uiManager.js";

const sheetDb = new SheetDb();
const uiManager = new UIManager();

class Modal {
  constructor() {
    this.editingId = null;
  }

  openEditModal(id, { items, categories }) {
    const item = items.find((i) => i.id === id);
    if (!item) return;

    this.editingId = id;

    const title = item.name || "";
    const description = item.description || "";
    const image = item.image || "";
    const category = item.category || "";
    const link = item.link || "";

    const categoryOptions = categories
      .map(
        (c) =>
          `<option value="${c}" ${c === category ? "selected" : ""}>${c}</option>`,
      )
      .join("");

    document.getElementById("editModalBody").innerHTML = `
      <div class="form-group">
        <label class="form-label">Título</label>
        <input class="form-input" type="text" id="editTitle" value="${title}">
      </div>
      <div class="form-group">
        <label class="form-label">Imagem (Google Drive)</label>
        <input class="form-input" type="text" id="editImage" value="${image}">
      </div>
      <div class="form-group">
        <label class="form-label">Descrição</label>
        <textarea class="form-textarea" id="editDesc" rows="3">${description}</textarea>
      </div>
      <div class="form-group">
        <label class="form-label">Categoria</label>
        <select class="form-select" id="editCategory">
          <option value="">Sem categoria</option>
          ${categoryOptions}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Link</label>
        <input class="form-input" type="url" id="editLink" value="${link}">
      </div>
    `;

    document.getElementById("editModal").classList.add("open");
  }

  closeEditModal() {
    document.getElementById("editModal").classList.remove("open");
    this.editingId = null;
  }

  async saveEdit(apiKey) {
    const title = document.getElementById("editTitle").value.trim();

    if (!title) {
      uiManager.toast(
        "Título obrigatório",
        "Preencha o campo de título",
        "error",
      );
      return false;
    }

    const updatedItem = {
      titulo: title,
      descricao: document.getElementById("editDesc").value.trim(),
      imagem: document.getElementById("editImage").value.trim(),
      categoria: document.getElementById("editCategory").value,
      link: document.getElementById("editLink").value.trim(),
    };

    const res = await sheetDb.updateItem(apiKey, this.editingId, updatedItem);
    if (!res.success) {
      uiManager.toast(
        "Erro ao salvar",
        res.error || "Verifique a configuração do SheetDB",
        "error",
      );
      return false;
    }

    uiManager.toast("Salvo!", `"${title}" foi atualizado`);
    this.closeEditModal();
    return true;
  }
}

export default Modal;
