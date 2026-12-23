const CHANGELOG_ENTRIES = [
  {
    version: "v1.3.0",
    date: "2026-12-23",
    title: "Criação do editor de capa, e integração ao google drive",
    changes: [
      "Crição do mini-canva para facilitar na hora de criar o capa do item especifico.",
      "Agora se pode salvar a imagem automaticamente na pasta do seu google drive já ativando o campatilhar com todo mundo.",
      "Adicionado um lazy-loading para não sobrecarregar as chamadas das fotos do google drive.",
      "caso a imagem quebre ela cria uma imagem sinalizando não está disponivel.",
    ],
  },
  {
    version: "v1.2.0",
    date: "2026-12-21",
    title: "Integração completa com cookies HttpOnly e polimento",
    changes: [
      "Credenciais (Google Sheets ID e chave SheetDB) persistidas apenas em cookies HttpOnly.",
      "Modal de edição (#editModal) restaurado em views/index.ejs sem handlers inline.",
      "Página de configurações restaurada com ação de limpar cookies (DELETE /api/settings).",
      "Sanitização XSS na renderização dos cards e categorias.",
      "Changelog conectado ao fluxo MVC (model -> controller -> route -> view).",
    ],
  },
  {
    version: "v1.1.0",
    date: "2026-12-20",
    title: "Migração para Express + EJS",
    changes: [
      "Rotas REST para /items e /api/settings.",
      "Views modularizadas com partials de head, sidebar e topbar.",
      "Leitura do Google Sheets e escrita no SheetDB centralizadas no back-end.",
    ],
  },
];

export function getChangelogEntries() {
  return CHANGELOG_ENTRIES;
}
