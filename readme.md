# RimuHub

<div align="center">
  <img src="./assets/img/rimuhub-banner.png" alt="Logo do RimuHub" width="100%" style="object-fit: cover;">
  <p>Organize links, ferramentas, referências e sites úteis em uma coleção visual alimentada por Google Sheets.</p>
</div>

## Descrição

O **RimuHub** é uma aplicação web leve feita para guardar sites úteis, referências, ferramentas, links e anotações de forma organizada. O projeto usa o **Google Sheets** como fonte pública de leitura dos dados e o **SheetDB** como camada de API para criar, editar e excluir registros. O Google permite publicar planilhas na Web, e dependendo do fluxo usado também pode ser necessário compartilhar o arquivo para acesso por link e leitura pública dos dados. [cite:44][cite:52][cite:58]

A interface é dividida em três áreas principais: **Configurações**, **Adicionar Informação** e **Visualizar**. A aplicação lê as linhas da planilha, transforma cada linha em um item, agrupa os itens por categoria e exibe tudo em formato de cards, fazendo a planilha funcionar como um pequeno banco de dados visual para links e referências. [cite:44]

## Logo

A identidade do projeto pode ser representada pelo nome **RimuHub**, unindo a ideia de informação com armazenamento organizado.

```text
  [ Rimu ]     +    [ Hub ]
  um Apelido      central de informação
```

### Significado visual sugerido

- **Rimu** começo de um apelido que usei por muito tempo na internet.
- **Hub** É uma central de informação, onde irá armazenar sites, ferramentas que as pessoas criam e fazem seu propio acervo.
- O ícone é um R, com a fonte [Langar](https://fonts.google.com/specimen/Langar).

## Funcionalidades principais

- Configurar a URL do Google Sheets como fonte de leitura.
- Configurar a URL da API do SheetDB para criar, editar e excluir registros.
- Adicionar título, imagem, descrição, categoria e link para cada item.
- Converter links de imagem do Google Drive para formato incorporável.
- Exibir os itens agrupados por categoria em formato de cards.
- Compartilhar a coleção usando uma URL com `?id=ID_DA_PLANILHA`.

## Como usar

### 1. Acesse a página de configurações

Vá para a página **Configurações** e preencha os dois campos principais:

- **URL do Google Sheets**: usada para ler e exibir os dados da planilha.
- **URL da API do SheetDB**: usada para criar, editar e excluir registros.

### 2. Adicione a URL da planilha

Cole a URL do Google Sheets no primeiro campo. A aplicação extrai automaticamente o ID da planilha e utiliza esse ID para ler os dados. [cite:44]

Exemplo:

```text
https://docs.google.com/spreadsheets/d/SEU_ID_DA_PLANILHA/edit
```

### 3. Adicione a URL do SheetDB

Cole a URL da API do SheetDB no segundo campo.

Exemplo:

```text
https://sheetdb.io/api/v1/seu_id_da_api
```

### 4. Adicione informações

Na página **Adicionar Informação**, preencha:

- **Título**
- **Imagem**; pode ser um link do Google Drive
- **Descrição**
- **Categoria**
- **Link**

Depois de salvar, o item é enviado para a planilha por meio do SheetDB.

### 5. Visualize e gerencie os itens

Na página **Visualizar**, você pode:

- Navegar por todos os itens salvos
- Filtrar por categoria
- Pesquisar por título ou descrição
- Abrir o link externo
- Editar um item
- Excluir um item
- Copiar um link compartilhável da coleção

## Como configurar o Google Sheets

Para o sistema funcionar corretamente, a planilha deve ser preparada como uma fonte pública de dados estruturados. O Google oferece a opção **Publicar na Web** em **Arquivo > Compartilhar > Publicar na Web**. [cite:44]

### Colunas obrigatórias

Crie uma planilha com a primeira linha contendo estes nomes de coluna:

```text
id | title | imageUrl | description | category | link
```

### Significado das colunas

- `id`: identificador único do item
- `title`: nome do item
- `imageUrl`: URL pública da imagem
- `description`: descrição curta
- `category`: categoria do item
- `link`: URL de destino

Se preferir, é possível adaptar para nomes em português, mas manter os nomes em inglês ajuda a seguir uma padronização de código mais limpa e consistente.

### Passo a passo para publicar a planilha

1. Abra a planilha no Google Sheets.
2. Clique em **Arquivo > Compartilhar > Publicar na Web**. [cite:44]
3. Escolha se deseja publicar a planilha inteira ou uma aba específica. [cite:44]
4. Verifique também as configurações de compartilhamento em **Compartilhar** e, se necessário para o fluxo da aplicação, defina o acesso como **qualquer pessoa com o link**. [cite:52][cite:58]
5. Teste o acesso em uma janela anônima do navegador para confirmar que a leitura pública está funcionando.

### Observação técnica importante

Em alguns cenários, publicar a planilha na Web não é suficiente sozinho para o acesso pelo endpoint público usado por integrações. Dependendo da forma como os dados são consumidos, pode ser necessário também deixar o arquivo acessível para qualquer pessoa com o link. [cite:44][cite:52][cite:58]

Por isso, se o documento tiver várias abas, evite misturar informações públicas e privadas na mesma planilha.

## Aviso importante sobre privacidade

> **Não armazene informações confidenciais, pessoais, financeiras, senhas, tokens, chaves de API ou dados sensíveis neste projeto.**

Este sistema foi pensado para funcionar com uma planilha que pode ficar pública na Web ou acessível por link. O próprio Google alerta para ter cuidado ao publicar informações particulares ou confidenciais, porque o conteúdo pode ficar visível para outras pessoas conforme a configuração de publicação e compartilhamento. [cite:44][cite:52][cite:58]

Mesmo quando existem recursos de proteção e restrições no Google Drive e no Google Sheets, isso não deve ser tratado como segurança absoluta para dados sensíveis. O compartilhamento de planilhas públicas deve ser feito com responsabilidade. [cite:50][cite:53][cite:56]

### Nunca salve neste projeto

- Senhas
- Tokens de acesso
- Chaves de API privadas
- Dados bancários
- Informações jurídicas
- Informações médicas
- Documentos internos da empresa
- Dados pessoais sensíveis
- Relatórios confidenciais

### Pode usar com mais segurança para

- Sites úteis
- Ferramentas públicas
- Links de estudo
- Catálogos de referência
- Listas de recursos
- Coleções de bookmarks
- Materiais públicos

## Política recomendada de uso

Use o RimuHub apenas para conteúdos que possam ser compartilhados publicamente sem risco. Se houver necessidade de trabalhar com informações privadas, o ideal é usar outro backend com autenticação, controle de acesso e proteção adequada dos dados. [cite:50][cite:53][cite:56]

## Exemplo de linha na planilha

```text
inf_001 | Figma | https://exemplo.com/figma.png | Ferramenta de design de interfaces | Design | https://figma.com
```
o link de uma planilha de exemplo: [Planilha](https://docs.google.com/spreadsheets/d/17uFUc0_PJYCzF84sn29mg8-Yf26euCHiL3k3vrBc6V8/edit?usp=drive_link)

## Fluxo do projeto

1. Configurar a URL da planilha.
2. Configurar a URL do SheetDB.
3. Adicionar itens pelo formulário.
4. Ler e agrupar os itens por categoria.
5. Visualizar, editar, excluir e compartilhar a coleção.

## Mini-Canva, Exportação PNG e Upload OAuth no Google Drive

Na página `/add`, o editor **Mini-Canva** (`#cardCanvas`) gera capas automaticamente com:

- Layout padrão (`R RimuHub`, bloco de ícone à esquerda e título com quebra automática à direita).
- Seletor de fonte em tempo real (`DM Sans`, `Inter`, `Georgia`, `Monospace`).
- Extração de ícone sem erro de CORS via `GET /items/favicon?url=...`.
- Exportação local em PNG (`#btnExportPng`).
- Upload direto para o Google Drive via OAuth 2.0 (escopo `drive.file`) com permissão de leitura pública via link (`anyoneWithLink`), preenchendo automaticamente `#addImage`.

### Variáveis de ambiente (Vercel / local)

```env
GOOGLE_CLIENT_ID=seu_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=seu_client_secret
GOOGLE_REDIRECT_URI=https://seu-dominio.vercel.app/api/drive/callback
COOKIE_SECRET=chave_aleatoria_para_criptografar_cookies_oauth
```

### Persistência stateless

Os tokens OAuth (`access_token`, `refresh_token`, `expiry_date`) são armazenados em um cookie `HttpOnly` criptografado com **AES-256-GCM** (`rimuhub_drive_token`), compatível com funções serverless na Vercel sem depender de estado em memória. O front-end nunca recebe esses tokens.

> **Atenção:** o upload pelo botão **Enviar PNG para o Drive** aplica permissão `anyoneWithLink` (leitura pública via link) ao PNG enviado, para que a imagem carregue nos cards.

## Observações finais

O RimuHub é uma solução prática para criar um gerenciador visual de links usando ferramentas simples de manter e acessíveis até para quem não quer montar um backend próprio. O principal cuidado é lembrar que a facilidade de usar Google Sheets como base pública traz uma limitação importante de privacidade, então ele deve ser usado somente com informações que podem ser expostas sem risco. [cite:44][cite:50][cite:53]
