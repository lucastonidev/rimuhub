import SheetDB from "./sheetdb.js";
import UIManager from "./uiManeger.js";

const sheetDB = new SheetDB();
const uiManager = new UIManager();

class Modal {
  constructor() {
    this.sheetdbUrl = "https://sheetdb.io/api/v1";
  }

  openEditModal(id, data) {
    const item = data.items.find((i) => i.id === id);
    if (!item) return;
    

    const title = item.titulo || item.name || "";
    const desc = item.descricao || item.description || "";
    const img = item.imagem || item.image || "";
    const cat = item.categoria || item.category || "";
    const link = item.link || item.url || "";

    const catOptions = data.categories
      .map(
        (c) =>
          `<option value="${c}" ${c === cat ? "selected" : ""}>${c}</option>`,
      )
      .join("");

    document.getElementById("editModalBody").innerHTML = `
    <div class="form-group">
      <label class="form-label">Título</label>
      <input class="form-input" type="text" id="editTitle" value="${title}">
    </div>
    <div class="form-group">
      <label class="form-label">Imagem (Google Drive)</label>
      <input class="form-input" type="text" id="editImage" value="${img}">
    </div>
    <div class="form-group">
      <label class="form-label">Descrição</label>
      <textarea class="form-textarea" id="editDesc" rows="3">${desc}</textarea>
    </div>
    <div class="form-group">
      <label class="form-label">Categoria</label>
      <select class="form-select" id="editCategory"><option value="">Sem categoria</option>${catOptions}</select>
    </div>
    <div class="form-group">
      <label class="form-label">Link</label>
      <input class="form-input" type="url" id="editLink" value="${link}">
    </div>`;

    document.getElementById("editModal").classList.add("open");
  }

  closeEditModal() {
    document.getElementById("editModal").classList.remove("open");
    this.editingId = null;
  }

  async saveEdit(data) {
    try {
      const title = data.editTitle || "";
      const desc = data.editDesc || data.description || "";
      const img = data.editImage || data.image || "";
      const cat = data.editCategory || data.category || "";
      const link = data.editLink || data.url || "";

      if (!title) {
        uiManager.toast("Título é obrigatório", "Preencha o campo de título", "error");
        return;
      }

      const updatedItem = {
        titulo: title,
        descricao: desc,
        imagem: img,
        categoria: cat,
        link: link,
      };

      if (data.editingId) {
        await sheetDB.updateItem(
          data.SheetDBApiKey,
          data.editingId,
          updatedItem
        );
        uiManager.toast("Salvo!", `"${title}" foi atualizado`);
      }

      this.closeEditModal();
      return true;
    } catch (e) {
      uiManager.toast("Erro ao salvar", "Verifique a configuração do SheetDB", "error");
    }
  }

  async deleteItem(id, title) {
    if (!this.sheetdbUrl) {
      uiManager.toast("SheetDB não configurado", "Configure nas Configurações", "error");
      return;
    }
    if (!confirm(`Excluir "${title}"?nEssa ação não pode ser desfeita.`))
      return;

    try {
      const res = await fetch(`${this.sheetdbUrl}/id/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        toast("Excluído!", '"' + title + '" foi removido');
        await loadData();
      } else {
        throw new Error();
      }
    } catch {
      toast("Erro ao excluir", "Verifique a configuração do SheetDB", "error");
    }
  }
}

export default Modal;
