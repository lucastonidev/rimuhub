class SheetDb {
  constructor() {
    this.baseUrl = 'https://sheetdb.io/api/v1/';
  }

  buildUrl(apiKey) {
    return `${this.baseUrl}${apiKey}`;
  }

  async addItem(apiKey, data) {
    try {
      const response = await fetch(this.buildUrl(apiKey), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data }),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return { success: true, data: await response.json() };
    } catch (error) {
      console.error('Erro ao adicionar item:', error);
      return { success: false, error: error.message };
    }
  }

  async updateItem(apiKey, id, data) {
    try {
      const response = await fetch(`${this.buildUrl(apiKey)}/id/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data }),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return { success: true, data: await response.json() };
    } catch (error) {
      console.error('Erro ao atualizar item:', error);
      return { success: false, error: error.message };
    }
  }

  async deleteItem(apiKey, id) {
    try {
      const response = await fetch(`${this.buildUrl(apiKey)}/id/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return { success: true, data: await response.json() };
    } catch (error) {
      console.error('Erro ao excluir item:', error);
      return { success: false, error: error.message };
    }
  }
}

export default SheetDb;
