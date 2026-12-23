class SheetDb {
  constructor() {
    this.baseUrl = "/items";
  }

  async addItem(_apiKey, data) {
    try {
      const response = await fetch(this.baseUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(payload.error || `HTTP ${response.status}`);
      return { success: true, data: payload };
    } catch (error) {
      console.error("Erro ao adicionar item:", error);
      return { success: false, error: error.message };
    }
  }

  async updateItem(_apiKey, id, data) {
    try {
      const response = await fetch(
        `${this.baseUrl}/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        },
      );
      const payload = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(payload.error || `HTTP ${response.status}`);
      return { success: true, data: payload };
    } catch (error) {
      console.error("Erro ao atualizar item:", error);
      return { success: false, error: error.message };
    }
  }

  async deleteItem(_apiKey, id) {
    try {
      const response = await fetch(
        `${this.baseUrl}/${encodeURIComponent(id)}`,
        {
          method: "DELETE",
        },
      );
      const payload = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(payload.error || `HTTP ${response.status}`);
      return { success: true, data: payload };
    } catch (error) {
      console.error("Erro ao excluir item:", error);
      return { success: false, error: error.message };
    }
  }
}

export default SheetDb;
