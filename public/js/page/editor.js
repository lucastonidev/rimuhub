import UIManager from "../utils/uiManager.js";

const uiManager = new UIManager();

const DEFAULT_LEFT_BG = "#121319";
const DEFAULT_RIGHT_BG = "#070a0f";
const HANDLE_RADIUS = 7;

class MiniCanvaEditor {
  constructor() {
    this.canvas = document.getElementById("cardCanvas");
    this.ctx = this.canvas?.getContext("2d");

    this.leftBg = DEFAULT_LEFT_BG;
    this.rightBg = DEFAULT_RIGHT_BG;
    this.iconSize = 190;
    this.iconPos = { x: 148, y: 200 };
    this.iconImage = null;

    this.textLayers = [
      {
        id: "title_default",
        text: "OPEN SLUM",
        font: "'Cormorant Garamond', Georgia, serif",
        size: 54,
        color: "#f5f7fa",
        uppercase: true,
        weight: 500,
        x: 548,
        y: 268,
      },
    ];
    this.selectedElement = { type: "text", id: "title_default" };
    this.selectedTextId = "title_default";
    this.contextTarget = null;

    this.config = {
      hasDriveAuth: false,
      driveFolderId: "",
    };

    this.dragging = null;
    this.dragOffset = { x: 0, y: 0 };
    this.hitBoxes = { icon: null, texts: {} };
    this.resizeHandle = null;
  }

  drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  getSelectedText() {
    return this.textLayers.find((l) => l.id === this.selectedTextId) || null;
  }

  render({ showSelection = true } = {}) {
    if (!this.canvas || !this.ctx) return;
    const ctx = this.ctx;
    const w = this.canvas.width; // 800
    const h = this.canvas.height; // 400
    const splitX = Math.round(w * 0.37);

    ctx.clearRect(0, 0, w, h);

    // Fundo direito
    ctx.fillStyle = this.rightBg;
    ctx.fillRect(0, 0, w, h);

    // Painel esquerdo com cantos direitos arredondados
    this.drawRoundedRect(ctx, -20, 0, splitX + 20, h, 24);
    ctx.fillStyle = this.leftBg;
    ctx.fill();

    // Ícone no painel esquerdo
    const size = this.iconSize;
    const ix = this.iconPos.x - size / 2;
    const iy = this.iconPos.y - size / 2;
    this.hitBoxes.icon = { x: ix, y: iy, w: size, h: size };

    if (this.iconImage) {
      ctx.save();
      this.drawRoundedRect(ctx, ix, iy, size, size, Math.round(size * 0.14));
      ctx.clip();
      const imgRatio = this.iconImage.width / this.iconImage.height;
      let drawW = size;
      let drawH = size;
      let dx = ix;
      let dy = iy;
      if (imgRatio > 1) {
        drawH = size / imgRatio;
        dy = iy + (size - drawH) / 2;
      } else if (imgRatio < 1) {
        drawW = size * imgRatio;
        dx = ix + (size - drawW) / 2;
      }
      ctx.drawImage(this.iconImage, dx, dy, drawW, drawH);
      ctx.restore();
    }

    // === LOGO FIXA [R] RimuHub ===
    const rightCenterX = splitX + (w - splitX) / 2;
    const logoY = 166;
    const badgeSize = 76;
    const gap = 22;

    ctx.font = `700 50px 'DM Sans', 'Inter', sans-serif`;
    const brandWidth = ctx.measureText("RimuHub").width;
    const logoTotalW = badgeSize + gap + brandWidth;
    const logoStartX = rightCenterX - logoTotalW / 2;

    this.drawRoundedRect(
      ctx,
      logoStartX,
      logoY - badgeSize / 2,
      badgeSize,
      badgeSize,
      14,
    );
    ctx.fillStyle = "#12151c";
    ctx.fill();

    ctx.fillStyle = "#f5f7fa";
    ctx.font = `400 52px 'Langar', cursive`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("R", logoStartX + badgeSize / 2, logoY + 2);

    ctx.fillStyle = "#f5f7fa";
    ctx.font = `700 50px 'DM Sans', 'Inter', sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("RimuHub", logoStartX + badgeSize + gap, logoY + 1);

    // === CAMADAS DE TEXTO EDITÁVEIS ===
    this.hitBoxes.texts = {};
    this.textLayers.forEach((layer) => {
      const displayText = layer.uppercase
        ? String(layer.text || "").toUpperCase()
        : String(layer.text || "");
      ctx.font = `${layer.weight || 600} ${layer.size}px ${layer.font}`;
      ctx.fillStyle = layer.color;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(displayText, layer.x, layer.y);

      const metrics = ctx.measureText(displayText || " ");
      const boxW = Math.max(metrics.width + 20, 80);
      const boxH = layer.size + 16;
      this.hitBoxes.texts[layer.id] = {
        x: layer.x - boxW / 2,
        y: layer.y - boxH / 2,
        w: boxW,
        h: boxH,
      };
    });

    // === CAIXA DE SELEÇÃO + ALÇA DE REDIMENSIONAMENTO (não sai no PNG) ===
    this.resizeHandle = null;
    if (showSelection && this.selectedElement) {
      let box = null;
      if (this.selectedElement.type === "icon" && this.iconImage) {
        box = this.hitBoxes.icon;
      } else if (this.selectedElement.type === "text") {
        box = this.hitBoxes.texts[this.selectedElement.id];
      }

      if (box) {
        ctx.save();
        ctx.strokeStyle = "#7c3aed";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(box.x, box.y, box.w, box.h);
        ctx.setLineDash([]);

        const hx = box.x + box.w;
        const hy = box.y + box.h;
        this.resizeHandle = { x: hx, y: hy };

        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#7c3aed";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(hx, hy, HANDLE_RADIUS, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  syncTextControls() {
    const layer = this.getSelectedText();
    const input = document.getElementById("selectedTextInput");
    const fontSelect = document.getElementById("canvasFontSelect");
    const sizeInput = document.getElementById("titleSizeInput");
    const sizeVal = document.getElementById("titleSizeValue");
    const colorInput = document.getElementById("textColorInput");
    const upperCheck = document.getElementById("uppercaseCheckbox");

    if (!layer) {
      if (input) input.value = "";
      return;
    }
    if (input) input.value = layer.text;
    if (fontSelect) fontSelect.value = layer.font;
    if (sizeInput) sizeInput.value = String(layer.size);
    if (sizeVal) sizeVal.textContent = `${layer.size}px`;
    if (colorInput) colorInput.value = layer.color;
    if (upperCheck) upperCheck.checked = Boolean(layer.uppercase);
  }

  addTextLayer({ text, size, weight, font, uppercase }) {
    const id = `txt_${Date.now()}`;
    const offset = (this.textLayers.length % 4) * 32;
    this.textLayers.push({
      id,
      text,
      font: font || "'Cormorant Garamond', Georgia, serif",
      size: size || 42,
      color: "#f5f7fa",
      uppercase: Boolean(uppercase),
      weight: weight || 600,
      x: 548,
      y: Math.min(350, 268 + offset),
    });
    this.selectedTextId = id;
    this.selectedElement = { type: "text", id };
    this.syncTextControls();
    this.render();
  }

  getCanvasCoords(event) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  isInside(point, box) {
    return (
      box &&
      point.x >= box.x &&
      point.x <= box.x + box.w &&
      point.y >= box.y &&
      point.y <= box.y + box.h
    );
  }

  isNearHandle(point) {
    if (!this.resizeHandle) return false;
    const dx = point.x - this.resizeHandle.x;
    const dy = point.y - this.resizeHandle.y;
    return Math.hypot(dx, dy) <= HANDLE_RADIUS + 8;
  }

  hitTest(point) {
    for (let i = this.textLayers.length - 1; i >= 0; i -= 1) {
      const layer = this.textLayers[i];
      if (this.isInside(point, this.hitBoxes.texts[layer.id])) {
        return { type: "text", id: layer.id };
      }
    }
    if (this.iconImage && this.isInside(point, this.hitBoxes.icon)) {
      return { type: "icon" };
    }
    return null;
  }

  openInlineEditor(layer) {
    const editorEl = document.getElementById("inlineCanvasEditor");
    if (!editorEl || !layer || !this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = rect.width / this.canvas.width;
    const scaleY = rect.height / this.canvas.height;

    editorEl.value = layer.text;
    editorEl.style.left = `${layer.x * scaleX}px`;
    editorEl.style.top = `${layer.y * scaleY}px`;
    editorEl.style.fontFamily = layer.font;
    editorEl.style.fontSize = `${Math.max(16, Math.round(layer.size * scaleY * 0.85))}px`;
    editorEl.style.color = layer.color;
    editorEl.classList.remove("hidden");
    editorEl.focus();
    editorEl.select();

    const commit = () => {
      layer.text = editorEl.value;
      editorEl.classList.add("hidden");
      this.syncTextControls();
      this.render();
    };
    const cancel = () => {
      editorEl.classList.add("hidden");
    };

    editorEl.onkeydown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        commit();
      } else if (e.key === "Escape") {
        e.preventDefault();
        cancel();
      }
    };
    editorEl.onblur = commit;
  }

  hideContextMenu() {
    document.getElementById("canvasContextMenu")?.classList.add("hidden");
    this.contextTarget = null;
  }

  showContextMenu(clientX, clientY, target) {
    const menu = document.getElementById("canvasContextMenu");
    if (!menu) return;
    this.contextTarget = target;
    const isText = target.type === "text";
    menu.querySelector('[data-action="edit"]')?.classList.toggle("hidden", !isText);
    menu.querySelector('[data-action="duplicate"]')?.classList.toggle("hidden", !isText);

    menu.style.left = `${Math.min(clientX, window.innerWidth - 190)}px`;
    menu.style.top = `${Math.min(clientY, window.innerHeight - 160)}px`;
    menu.classList.remove("hidden");
  }

  handleContextAction(action) {
    const target = this.contextTarget;
    this.hideContextMenu();
    if (!target) return;

    if (action === "delete") {
      if (target.type === "icon") {
        this.iconImage = null;
        this.selectedElement = null;
        document
          .querySelectorAll("#iconsGrid .icon-option")
          .forEach((el) => el.classList.remove("active"));
        uiManager.toast("Ícone removido", "Você pode adicionar outro em Ícones ou Uploads");
      } else if (target.type === "text") {
        this.textLayers = this.textLayers.filter((l) => l.id !== target.id);
        this.selectedTextId = this.textLayers[0]?.id || null;
        this.selectedElement = this.selectedTextId
          ? { type: "text", id: this.selectedTextId }
          : null;
        this.syncTextControls();
      }
      this.render();
      return;
    }

    if (action === "center") {
      if (target.type === "icon") {
        this.iconPos = { x: 148, y: 200 };
      } else if (target.type === "text") {
        const layer = this.textLayers.find((l) => l.id === target.id);
        if (layer) {
          layer.x = 548;
          layer.y = 268;
        }
      }
      this.render();
      return;
    }

    if (action === "edit" && target.type === "text") {
      const layer = this.textLayers.find((l) => l.id === target.id);
      if (layer) this.openInlineEditor(layer);
      return;
    }

    if (action === "duplicate" && target.type === "text") {
      const layer = this.textLayers.find((l) => l.id === target.id);
      if (layer) {
        this.addTextLayer({
          text: layer.text,
          size: layer.size,
          weight: layer.weight,
          font: layer.font,
          uppercase: layer.uppercase,
        });
      }
    }
  }

  loadImageViaProxy(rawUrl) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Não foi possível carregar este ícone"));
      img.src = `/items/icon-proxy?url=${encodeURIComponent(rawUrl)}`;
    });
  }

  async searchIcons() {
    const rawUrl = document.getElementById("siteUrlInput")?.value.trim();
    const grid = document.getElementById("iconsGrid");
    if (!rawUrl) {
      uiManager.toast("Informe a URL", "Digite a URL do site primeiro", "error");
      return;
    }

    if (grid) grid.innerHTML = '<span class="icons-empty">Buscando ícones...</span>';

    try {
      const res = await fetch(`/items/favicons?url=${encodeURIComponent(rawUrl)}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

      const icons = data.icons || [];
      if (!icons.length) {
        if (grid) {
          grid.innerHTML = '<span class="icons-empty">Nenhum ícone encontrado. Use Uploads.</span>';
        }
        return;
      }

      if (grid) {
        grid.innerHTML = "";
        icons.forEach((icon, index) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "icon-option";
          btn.title = icon.label || icon.source;
          const img = document.createElement("img");
          img.loading = "lazy";
          img.src = `/items/icon-proxy?url=${encodeURIComponent(icon.url)}`;
          img.alt = icon.label || "Ícone";
          img.onerror = () => btn.remove();
          btn.appendChild(img);

          btn.addEventListener("click", async () => {
            try {
              const loaded = await this.loadImageViaProxy(icon.url);
              this.iconImage = loaded;
              this.selectedElement = { type: "icon" };
              grid.querySelectorAll(".icon-option").forEach((el) => el.classList.remove("active"));
              btn.classList.add("active");
              this.render();
            } catch (err) {
              uiManager.toast("Erro", err.message, "error");
            }
          });

          grid.appendChild(btn);
          if (index === 0) {
            this.loadImageViaProxy(icon.url)
              .then((loaded) => {
                if (!this.iconImage) {
                  this.iconImage = loaded;
                  this.selectedElement = { type: "icon" };
                  btn.classList.add("active");
                  this.render();
                }
              })
              .catch(() => {});
          }
        });
      }
    } catch (error) {
      if (grid) grid.innerHTML = '<span class="icons-empty">Falha ao buscar ícones.</span>';
      uiManager.toast("Erro", error.message || "Falha ao buscar ícones", "error");
    }
  }

  handleLocalFile(file) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      uiManager.toast("Arquivo inválido", "Escolha PNG, JPG, SVG ou WEBP", "error");
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      this.iconImage = img;
      this.selectedElement = { type: "icon" };
      document
        .querySelectorAll("#iconsGrid .icon-option")
        .forEach((el) => el.classList.remove("active"));
      this.render();
      URL.revokeObjectURL(url);
      uiManager.toast("Imagem carregada", "Arraste ou redimensione direto no canvas");
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      uiManager.toast("Erro", "Não foi possível ler a imagem", "error");
    };
    img.src = url;
  }

  getSafeFileName() {
    const raw =
      document.getElementById("docNameInput")?.value.trim() ||
      this.getSelectedText()?.text ||
      "rimuhub-capa";
    return (
      raw
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "rimuhub-capa"
    );
  }

  exportPng() {
    if (!this.canvas) return;
    this.render({ showSelection: false });
    this.canvas.toBlob((blob) => {
      this.render({ showSelection: true });
      if (!blob) {
        uiManager.toast("Erro", "Falha ao gerar PNG", "error");
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${this.getSafeFileName()}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      uiManager.toast("PNG baixado", "Capa salva no seu computador");
    }, "image/png");
  }

  uploadAndRedirect() {
    if (!this.config.hasDriveAuth) {
      this.openPanel("panel-drive");
      uiManager.toast(
        "Conecte o Google Drive",
        "Conecte sua conta no painel Drive para exportar",
        "error",
      );
      return;
    }

    const btn = document.getElementById("btnUploadDrive");
    if (btn) btn.disabled = true;
    uiManager.toast("Exportando...", "Enviando capa para o Google Drive");

    this.render({ showSelection: false });
    this.canvas.toBlob(async (blob) => {
      this.render({ showSelection: true });
      try {
        if (!blob) throw new Error("Falha ao gerar PNG");
        const manualFolder = document.getElementById("driveFolderId")?.value.trim();
        const selectFolder = document.getElementById("driveFolderSelect")?.value.trim();
        const folderId = manualFolder || selectFolder || "";

        const headers = {
          "Content-Type": "image/png",
          "X-File-Name": `${this.getSafeFileName()}.png`,
        };
        if (folderId) headers["X-Drive-Folder-Id"] = folderId;

        const res = await fetch("/items/upload-drive", {
          method: "POST",
          headers,
          body: blob,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

        const redirectParams = new URLSearchParams();
        if (data.shareUrl) redirectParams.set("image", data.shareUrl);
        const primaryTitle = this.textLayers[0]?.text?.trim();
        if (primaryTitle) redirectParams.set("title", primaryTitle);
        const siteUrl = document.getElementById("siteUrlInput")?.value.trim();
        if (siteUrl) redirectParams.set("link", siteUrl);

        window.location.href = `/add?${redirectParams.toString()}`;
      } catch (error) {
        uiManager.toast(
          "Erro ao exportar",
          error.message || "Falha no upload para o Drive",
          "error",
        );
        if (btn) btn.disabled = false;
      }
    }, "image/png");
  }

  openPanel(panelId) {
    const drawer = document.getElementById("mcDrawer");
    drawer?.classList.remove("collapsed");
    document.querySelectorAll(".mc-rail-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.panel === panelId);
    });
    document.querySelectorAll(".mc-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === panelId);
    });
  }

  updateDriveUI(connected) {
    const statusEl = document.getElementById("driveAuthStatus");
    const connectBtn = document.getElementById("btnConnectDrive");
    const disconnectBtn = document.getElementById("btnDisconnectDrive");
    if (statusEl) {
      statusEl.classList.toggle("connected", connected);
      statusEl.classList.toggle("disconnected", !connected);
      statusEl.innerHTML = connected
        ? '<i class="fa-solid fa-circle-check"></i> Drive conectado'
        : '<i class="fa-solid fa-circle-xmark"></i> Drive desconectado';
    }
    if (connectBtn) {
      connectBtn.innerHTML = connected
        ? '<i class="fa-brands fa-google-drive"></i> Reconectar'
        : '<i class="fa-brands fa-google-drive"></i> Conectar Drive';
    }
    disconnectBtn?.classList.toggle("hidden", !connected);
  }

  async loadDriveStatus() {
    try {
      const res = await fetch("/api/settings");
      if (res.ok) {
        const data = await res.json();
        this.config.hasDriveAuth = Boolean(data.hasDriveAuth);
        this.config.driveFolderId = data.driveFolderId || "";
      }
    } catch (err) {
      console.error("Erro ao consultar status do Drive:", err);
    }

    this.updateDriveUI(this.config.hasDriveAuth);
    const manualInput = document.getElementById("driveFolderId");
    if (manualInput && this.config.driveFolderId) {
      manualInput.value = this.config.driveFolderId;
    }

    if (!this.config.hasDriveAuth) return;
    try {
      const res = await fetch("/api/drive/folders");
      if (!res.ok) return;
      const data = await res.json();
      const select = document.getElementById("driveFolderSelect");
      if (!select) return;
      select.innerHTML = '<option value="">Raiz do Drive (padrão)</option>';
      (data.folders || []).forEach((folder) => {
        const opt = document.createElement("option");
        opt.value = folder.id;
        opt.textContent = folder.name;
        if (folder.id === data.selectedFolderId) opt.selected = true;
        select.appendChild(opt);
      });
    } catch (err) {
      console.error("Erro ao listar pastas:", err);
    }
  }

  registerDrawerResizer() {
    const resizer = document.getElementById("drawerResizer");
    const drawer = document.getElementById("mcDrawer");
    if (!resizer || !drawer) return;

    let resizing = false;
    resizer.addEventListener("pointerdown", (e) => {
      resizing = true;
      resizer.classList.add("resizing");
      resizer.setPointerCapture(e.pointerId);
    });
    resizer.addEventListener("pointermove", (e) => {
      if (!resizing) return;
      drawer.classList.remove("collapsed");
      const newWidth = Math.max(220, Math.min(480, e.clientX - 72));
      drawer.style.width = `${newWidth}px`;
    });
    resizer.addEventListener("pointerup", () => {
      resizing = false;
      resizer.classList.remove("resizing");
    });
  }

  registerEvents() {
    this.registerDrawerResizer();

    document.querySelectorAll(".mc-rail-btn").forEach((btn) => {
      btn.addEventListener("click", () => this.openPanel(btn.dataset.panel));
    });

    document.getElementById("btnToggleDrawer")?.addEventListener("click", () => {
      document.getElementById("mcDrawer")?.classList.toggle("collapsed");
    });

    // Context menu
    document.querySelectorAll("#canvasContextMenu .mc-ctx-item").forEach((btn) => {
      btn.addEventListener("click", () => this.handleContextAction(btn.dataset.action));
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest("#canvasContextMenu")) this.hideContextMenu();
    });

    // Ícones
    document.getElementById("btnSearchIcons")?.addEventListener("click", () => this.searchIcons());
    document.getElementById("siteUrlInput")?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        this.searchIcons();
      }
    });
    document.getElementById("iconSizeInput")?.addEventListener("input", (e) => {
      this.iconSize = Number(e.target.value);
      document.getElementById("iconSizeValue").textContent = `${this.iconSize}px`;
      this.render();
    });
    document.getElementById("btnClearIcon")?.addEventListener("click", () => {
      this.iconImage = null;
      this.selectedElement = null;
      document
        .querySelectorAll("#iconsGrid .icon-option")
        .forEach((el) => el.classList.remove("active"));
      this.render();
    });

    // Uploads
    document.getElementById("iconFileInput")?.addEventListener("change", (e) => {
      this.handleLocalFile(e.target.files?.[0]);
      e.target.value = "";
    });

    // Texto
    document.getElementById("btnAddTitleLayer")?.addEventListener("click", () => {
      this.addTextLayer({
        text: "Novo título",
        size: 46,
        weight: 600,
        uppercase: true,
      });
    });
    document.getElementById("btnPresetTitle")?.addEventListener("click", () => {
      this.addTextLayer({
        text: "Título",
        size: 54,
        weight: 600,
        font: "'Cormorant Garamond', Georgia, serif",
        uppercase: true,
      });
    });
    document.getElementById("btnPresetSubtitle")?.addEventListener("click", () => {
      this.addTextLayer({
        text: "Subtítulo",
        size: 26,
        weight: 500,
        font: "'DM Sans', 'Inter', sans-serif",
        uppercase: false,
      });
    });

    document.getElementById("selectedTextInput")?.addEventListener("input", (e) => {
      const layer = this.getSelectedText();
      if (!layer) return;
      layer.text = e.target.value;
      this.render();
    });
    document.getElementById("canvasFontSelect")?.addEventListener("change", (e) => {
      const layer = this.getSelectedText();
      if (!layer) return;
      layer.font = e.target.value;
      this.render();
    });
    document.getElementById("titleSizeInput")?.addEventListener("input", (e) => {
      const layer = this.getSelectedText();
      if (!layer) return;
      layer.size = Number(e.target.value);
      document.getElementById("titleSizeValue").textContent = `${layer.size}px`;
      this.render();
    });
    document.getElementById("textColorInput")?.addEventListener("input", (e) => {
      const layer = this.getSelectedText();
      if (!layer) return;
      layer.color = e.target.value;
      this.render();
    });
    document.getElementById("uppercaseCheckbox")?.addEventListener("change", (e) => {
      const layer = this.getSelectedText();
      if (!layer) return;
      layer.uppercase = e.target.checked;
      this.render();
    });
    document.getElementById("btnDeleteTextLayer")?.addEventListener("click", () => {
      if (!this.selectedTextId) return;
      this.textLayers = this.textLayers.filter((l) => l.id !== this.selectedTextId);
      this.selectedTextId = this.textLayers[0]?.id || null;
      this.selectedElement = this.selectedTextId
        ? { type: "text", id: this.selectedTextId }
        : null;
      this.syncTextControls();
      this.render();
    });

    // Estilo
    document.getElementById("leftBgInput")?.addEventListener("input", (e) => {
      this.leftBg = e.target.value;
      this.render();
    });
    document.getElementById("rightBgInput")?.addEventListener("input", (e) => {
      this.rightBg = e.target.value;
      this.render();
    });
    document.getElementById("btnResetLayout")?.addEventListener("click", () => {
      this.leftBg = DEFAULT_LEFT_BG;
      this.rightBg = DEFAULT_RIGHT_BG;
      this.iconSize = 190;
      this.iconPos = { x: 148, y: 200 };
      this.textLayers = [
        {
          id: "title_default",
          text: "OPEN SLUM",
          font: "'Cormorant Garamond', Georgia, serif",
          size: 54,
          color: "#f5f7fa",
          uppercase: true,
          weight: 500,
          x: 548,
          y: 268,
        },
      ];
      this.selectedTextId = "title_default";
      this.selectedElement = { type: "text", id: "title_default" };
      document.getElementById("leftBgInput").value = this.leftBg;
      document.getElementById("rightBgInput").value = this.rightBg;
      document.getElementById("iconSizeInput").value = String(this.iconSize);
      document.getElementById("iconSizeValue").textContent = `${this.iconSize}px`;
      this.syncTextControls();
      this.render();
    });

    // Header actions
    document.getElementById("btnExportPng")?.addEventListener("click", () => this.exportPng());
    document.getElementById("btnUploadDrive")?.addEventListener("click", () => this.uploadAndRedirect());
    document.getElementById("btnDisconnectDrive")?.addEventListener("click", async () => {
      const res = await fetch("/api/drive/auth", { method: "DELETE" });
      if (res.ok) {
        this.config.hasDriveAuth = false;
        this.updateDriveUI(false);
        uiManager.toast("Drive desconectado", "Tokens removidos");
      }
    });

    // Zoom
    document.getElementById("zoomRange")?.addEventListener("input", (e) => {
      const val = Number(e.target.value);
      document.getElementById("zoomValue").textContent = `${val}%`;
      const box = document.getElementById("mcCanvasBox");
      if (box) box.style.transform = `scale(${val / 100})`;
    });

    // Drag, Resize e seleção no canvas
    this.canvas?.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      this.hideContextMenu();
      const p = this.getCanvasCoords(e);

      // 1) Clicou na alça de redimensionamento?
      if (this.selectedElement && this.isNearHandle(p)) {
        this.dragging = { mode: "resize", target: this.selectedElement, startY: p.y, startX: p.x };
        if (this.selectedElement.type === "icon") {
          this.dragging.startSize = this.iconSize;
        } else {
          const layer = this.textLayers.find((l) => l.id === this.selectedElement.id);
          this.dragging.startSize = layer?.size || 46;
        }
        this.canvas.setPointerCapture(e.pointerId);
        return;
      }

      // 2) Clicou em um elemento?
      const hit = this.hitTest(p);
      this.selectedElement = hit;
      if (!hit) {
        this.render();
        return;
      }

      if (hit.type === "text") {
        this.selectedTextId = hit.id;
        this.syncTextControls();
        const layer = this.textLayers.find((l) => l.id === hit.id);
        this.dragging = { mode: "move", target: hit };
        this.dragOffset = { x: p.x - layer.x, y: p.y - layer.y };
      } else if (hit.type === "icon") {
        this.dragging = { mode: "move", target: hit };
        this.dragOffset = { x: p.x - this.iconPos.x, y: p.y - this.iconPos.y };
      }
      this.render();
      this.canvas.setPointerCapture(e.pointerId);
    });

    this.canvas?.addEventListener("pointermove", (e) => {
      const p = this.getCanvasCoords(e);
      if (!this.dragging) {
        if (this.selectedElement && this.isNearHandle(p)) {
          this.canvas.style.cursor = "nwse-resize";
        } else {
          this.canvas.style.cursor = this.hitTest(p) ? "grab" : "default";
        }
        return;
      }

      if (this.dragging.mode === "resize") {
        const delta = Math.round(((p.x - this.dragging.startX) + (p.y - this.dragging.startY)) * 0.5);
        if (this.dragging.target.type === "icon") {
          this.iconSize = Math.max(48, Math.min(300, this.dragging.startSize + delta));
          document.getElementById("iconSizeInput").value = String(this.iconSize);
          document.getElementById("iconSizeValue").textContent = `${this.iconSize}px`;
        } else {
          const layer = this.textLayers.find((l) => l.id === this.dragging.target.id);
          if (layer) {
            layer.size = Math.max(18, Math.min(110, this.dragging.startSize + Math.round(delta * 0.45)));
            this.syncTextControls();
          }
        }
        this.render();
        return;
      }

      if (this.dragging.target.type === "icon") {
        this.iconPos.x = p.x - this.dragOffset.x;
        this.iconPos.y = p.y - this.dragOffset.y;
      } else if (this.dragging.target.type === "text") {
        const layer = this.textLayers.find((l) => l.id === this.dragging.target.id);
        if (layer) {
          layer.x = p.x - this.dragOffset.x;
          layer.y = p.y - this.dragOffset.y;
        }
      }
      this.render();
    });

    this.canvas?.addEventListener("pointerup", () => {
      this.dragging = null;
    });

    // Duplo clique no texto para editar inline
    this.canvas?.addEventListener("dblclick", (e) => {
      const p = this.getCanvasCoords(e);
      const hit = this.hitTest(p);
      if (hit && hit.type === "text") {
        const layer = this.textLayers.find((l) => l.id === hit.id);
        if (layer) {
          this.selectedTextId = layer.id;
          this.selectedElement = hit;
          this.openInlineEditor(layer);
        }
      }
    });

    // Botão direito no canvas -> menu de contexto
    this.canvas?.addEventListener("contextmenu", (e) => {
      const p = this.getCanvasCoords(e);
      const hit = this.hitTest(p);
      if (!hit) return;
      e.preventDefault();
      this.selectedElement = hit;
      if (hit.type === "text") {
        this.selectedTextId = hit.id;
        this.syncTextControls();
      }
      this.render();
      this.showContextMenu(e.clientX, e.clientY, hit);
    });
  }

  async init() {
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => this.render());
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get("drive") === "connected") {
      uiManager.toast("Drive conectado", "Pronto para exportar sua capa");
    } else if (params.get("driveError")) {
      uiManager.toast("Erro no Google Drive", params.get("driveError"), "error");
    }
    if (params.get("url")) {
      const input = document.getElementById("siteUrlInput");
      if (input) input.value = params.get("url");
    }
    if (params.get("title")) {
      this.textLayers[0].text = params.get("title");
      const docInput = document.getElementById("docNameInput");
      if (docInput) docInput.value = params.get("title");
    }

    this.syncTextControls();
    this.render();
    await this.loadDriveStatus();
    this.registerEvents();
  }
}

const editor = new MiniCanvaEditor();
editor.init();
