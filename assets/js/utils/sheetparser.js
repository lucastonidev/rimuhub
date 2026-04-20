class SheetParser {
  constructor() {
    this.data = {
      sheetsUrl: "",
      sheetId: "",
      items: [],
      categories: [],
    };
  }

  parserCategories(data) {
    const categories = new Set();
    data.forEach((row) => {
      const category = row.c[4]?.v;
      if (category && category != "categoria") {
        categories.add(category);
      }
    });
    this.data.categories = Array.from(categories);
  }

  parserItems(data) {
    const items = [];
    data.shift();
    data.forEach((row) => {
      const item = {
        id: row.c[0]?.v || "",
        name: row.c[1]?.v || "",
        image: row.c[2]?.v || "",
        description: row.c[3]?.v || "",
        category: row.c[4]?.v || "",
        link: row.c[5]?.v || ""
      };
      if (item.name) items.push(item);
    });
    this.data.items = items;
  }

  parseData(data) {
    const table = data.table;
    const rows = table.rows;
    this.parserCategories(rows);
    this.parserItems(rows);
  }

  async loadSheet() {
    try {
      const response = await fetch(this.data.sheetsUrl);
      const text = await response.text();
      const jsonText = text.substring(47, text.length - 2);
      const data = JSON.parse(jsonText);
      this.parseData(data);
    } catch (error) {
      console.error("Error loading sheet:", error);
    }
  }

  async loadFromGoogleSheets(id) {
    this.data.sheetId = id;
    this.data.sheetsUrl = `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:json`;
    await this.loadSheet();
    return await this.data;
  }
}

export default SheetParser;
