# Checklist de Mudanças — rimuhub

- [x] Migrar o projeto para Express.js com rotas REST (`/items`, `/api/settings`, `/changelog`) e views EJS modularizadas (`head`, `sidebar`, `topbar`).
- [x] Persistir credenciais (`rimuhub_sheet_id` e `rimuhub_sheetdb_key`) exclusivamente em cookies `HttpOnly`, removendo `localStorage` do front-end.
- [x] Centralizar leitura do Google Sheets (`gviz`) e CRUD do SheetDB no back-end (`src/services/*`).
- [x] Restaurar `views/settings.ejs` com ação de salvar e limpar configurações (`DELETE /api/settings`).
- [x] Restaurar `#editModal` em `views/index.ejs` sem handlers inline.
- [x] Remover `required` de `#addImage` em `views/add.ejs` e migrar `public/js/page/add.js` para `GET /api/settings`.
- [x] Sanitizar interpolações HTML e URLs em `public/js/app.js` contra XSS e corrigir `#copyLinkBtn`.
- [x] Conectar `changelog.model.js`, `changelog.controller.js`, `changelog.routes.js` e `views/changelog.ejs`.
- [x] Padronizar erros HTTP em `items.controller.js` e `sheetDb.service.js`.
- [x] Corrigir cores invertidas de `.settings-status.connected` e `.disconnected` em `public/css/page/settings.css`.
- [x] Adicionar Mini-Canva (`#cardCanvas`) em `/add` com troca de fonte em tempo real, extração de ícone (`GET /items/favicon?url=`) e exportação PNG (`#btnExportPng`).
- [x] Implementar OAuth 2.0 do Google Drive (`src/services/drive.service.js`, `/api/drive/*`, `POST /items/upload-drive`) com tokens em cookie `HttpOnly` criptografado (AES-256-GCM), listagem de pastas, aviso de leitura pública (`anyoneWithLink`) e preenchimento automático de `#addImage`.
- [ ] Futuro: transformar o Changelog em uma lista de tarefas persistida em aba dedicada no Google Sheets com subtarefas.
