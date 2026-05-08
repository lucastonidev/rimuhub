class SheetParser {
  constructor() {
    this.data = {
      sheetsUrl: '',
      sheetId: '',
      items: [],
      categories: [],
    };
  }

  parseCategories(rows) {
    const categories = new Set();
    rows.forEach((row) => {
      const category = row.c[4]?.v;
      if (category && category !== 'categoria') {
        categories.add(category);
      }
    });
    this.data.categories = Array.from(categories);
  }

  parseItems(rows) {
    const items = [];
    const dataRows = rows.slice(1);
    dataRows.forEach((row) => {
      const item = {
        id: row.c[0]?.v || '',
        name: row.c[1]?.v || '',
        image: row.c[2]?.v || '',
        description: row.c[3]?.v || '',
        category: row.c[4]?.v || '',
        link: row.c[5]?.v || '',
      };
      if (item.name) items.push(item);
    });
    this.data.items = items;
  }

  parseData(data) {
    const rows = data.table.rows;
    this.parseCategories(rows);
    this.parseItems(rows);
  }

  async fetchSheet() {
    const response = await fetch(this.data.sheetsUrl);
    const text = await response.text();
    const jsonText = text.substring(47, text.length - 2);
    return JSON.parse(jsonText);
  }

  async loadFromGoogleSheets(id) {
    this.data.sheetId = id;
    this.data.sheetsUrl = `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:json`;
    try {
      const data = await this.fetchSheet();
      this.parseData(data);
    } catch (error) {
      console.error('Error loading sheet:', error);
    }
    return this.data;
  }
}

export default SheetParser;
