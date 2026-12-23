class SheetParser {
  constructor() {
    this.data = {
      sheetId: "",
      items: [],
      categories: [],
    };
  }

  async loadFromGoogleSheets(sharedId = "") {
    const query = sharedId ? `?sheetId=${encodeURIComponent(sharedId)}` : "";
    try {
      const response = await fetch(`/items${query}`);
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload.error || `HTTP ${response.status}`);
      }
      this.data = {
        sheetId: sharedId,
        items: Array.isArray(payload.items) ? payload.items : [],
        categories: Array.isArray(payload.categories) ? payload.categories : [],
      };
    } catch (error) {
      console.error("Erro ao carregar itens pelo back-end:", error);
      throw error;
    }
    return this.data;
  }
}

export default SheetParser;
