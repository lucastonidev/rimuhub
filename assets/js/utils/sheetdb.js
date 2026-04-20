class SheetDB {
  constructor() {
    this.urlApiKey = "https://sheetdb.io/api/v1/";
  }

  buildURL(apiKey) {
    return `${this.urlApiKey}${apiKey}`;
  }

  async addItem(apiKey, data) {
    const url = this.buildURL(apiKey);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ data }),
      });

      if (!response.ok) {
        throw new Error(`Erro HTTP: ${response.status}`);
      }

      const result = await response.json();
      console.log(result);

      return { success: true, data: result };
    } catch (error) {
      console.error("Erro ao adicionar item:", error);
      return { success: false, error: error.message };
    }
  }

  async updateItem(apiKey, id, data) {
    try {
      console.log(data);

      const url = `${this.buildURL(apiKey)}/id/${id}`;
      const response = await fetch(url, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ data }),
      });

      if (!response.ok) {
        throw new Error(`Erro HTTP: ${response.status}`);
      }

      const result = await response.json();
      console.log(result);

      return { success: true, data: result };
    } catch (error) {
      console.error("Erro ao atualizar item:", error);
      return { success: false, error: error.message };
    }
  }

  async deleteItem(apiKey, id) {
    try {
      const url = `${this.buildURL(apiKey)}/id/${id}`;
      const response = await fetch(url, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        }
      });

      if (!response.ok) {
        throw new Error(`Erro HTTP: ${response.status}`);
      }

      const result = await response.json();
      console.log(result);

      return { success: true, data: result };
    } catch (error) {
      console.error("Erro ao atualizar item:", error);
      return { success: false, error: error.message };
    }
  }
}
export default SheetDB;
