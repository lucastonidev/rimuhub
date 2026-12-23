export function convertDriveUrl(url = "") {
  const value = String(url).trim();
  if (!value) return "";
  const match = value.match(/\/file\/d\/([^/]+)/);
  if (match) return `https://lh3.googleusercontent.com/d/${match[1]}`;
  return value;
}

export function normalizeItemPayload(raw = {}) {
  return {
    id: String(raw.id || `inf_${Date.now()}`).trim(),
    titulo: String(raw.titulo ?? raw.name ?? "").trim(),
    imagem: convertDriveUrl(raw.imagem ?? raw.image ?? ""),
    descricao: String(raw.descricao ?? raw.description ?? "").trim(),
    categoria: String(raw.categoria ?? raw.category ?? "").trim(),
    link: String(raw.link ?? raw.url ?? "").trim(),
  };
}

export function parseGvizTable(gvizJson) {
  const rows = gvizJson?.table?.rows ?? [];
  const categoriesSet = new Set();
  const items = [];

  rows.slice(1).forEach((row) => {
    const cells = row?.c ?? [];
    const item = {
      id: String(cells[0]?.v ?? "").trim(),
      name: String(cells[1]?.v ?? "").trim(),
      image: String(cells[2]?.v ?? "").trim(),
      description: String(cells[3]?.v ?? "").trim(),
      category: String(cells[4]?.v ?? "").trim(),
      link: String(cells[5]?.v ?? "").trim(),
    };

    if (item.name) {
      items.push(item);
      if (item.category) categoriesSet.add(item.category);
    }
  });

  return {
    items,
    categories: Array.from(categoriesSet).sort((a, b) =>
      a.localeCompare(b, "pt-BR"),
    ),
  };
}
