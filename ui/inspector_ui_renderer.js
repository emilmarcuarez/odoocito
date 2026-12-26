const InspectorUiRenderer = {
  odooLogoSvg: `<svg class="odoo-logo-glyph" width="48" height="15" viewBox="0 0 621 196" fill="none" xmlns="http://www.w3.org/2000/svg">
    <g fill-rule="nonzero">
      <path d="M546,196 C504.579,196 471,162.421 471,121 C471,79.579 504.579,46 546,46 C587.421,46 621,79.579 621,121 C621,162.421 587.421,196 546,196 Z M546,165 C570.3,165 590,145.3 590,121 C590,96.7 570.3,77 546,77 C521.7,77 502,96.7 502,121 C502,145.3 521.7,165 546,165 Z M389,196 C347.579,196 314,162.421 314,121 C314,79.579 347.579,46 389,46 C430.421,46 464,79.579 464,121 C464,162.421 430.421,196 389,196 Z M389,165 C413.3,165 433,145.3 433,121 C433,96.7 413.3,77 389,77 C364.7,77 345,96.7 345,121 C345,145.3 364.7,165 389,165 Z M307,120 C307,161.935 273.408,196 231.991,196 C190.575,196 157,162.005 157,120.07 C157,78.134 187.5,46 231.991,46 C248.433,46 263.638,49.496 275.998,58.58 L276,15.09 C276,6.756 283.27,0 291.5,0 C299.728,0 307,6.762 307,15.09 L307,120 Z M232,165 C256.3,165 276,145.3 276,121 C276,96.7 256.3,77 232,77 C207.7,77 188,96.7 188,121 C188,145.3 207.7,165 232,165 Z" fill="currentColor"></path>
      <path d="M75,196 C33.579,196 0,162.421 0,121 C0,79.579 33.579,46 75,46 C116.421,46 150,79.579 150,121 C150,162.421 116.421,196 75,196 Z M75,165 C99.3,165 119,145.3 119,121 C119,96.7 99.3,77 75,77 C50.7,77 31,96.7 31,121 C31,145.3 50.7,165 75,165 Z" fill="#714B67"></path>
    </g>
  </svg>`,

  odooLogoWhiteSvg: `<svg class="odoo-logo-glyph" width="36" height="11" viewBox="0 0 621 196" fill="none" xmlns="http://www.w3.org/2000/svg">
    <g fill-rule="nonzero" fill="#ffffff">
      <path d="M546,196 C504.579,196 471,162.421 471,121 C471,79.579 504.579,46 546,46 C587.421,46 621,79.579 621,121 C621,162.421 587.421,196 546,196 Z M546,165 C570.3,165 590,145.3 590,121 C590,96.7 570.3,77 546,77 C521.7,77 502,96.7 502,121 C502,145.3 521.7,165 546,165 Z M389,196 C347.579,196 314,162.421 314,121 C314,79.579 347.579,46 389,46 C430.421,46 464,79.579 464,121 C464,162.421 430.421,196 389,196 Z M389,165 C413.3,165 433,145.3 433,121 C433,96.7 413.3,77 389,77 C364.7,77 345,96.7 345,121 C345,145.3 364.7,165 389,165 Z M307,120 C307,161.935 273.408,196 231.991,196 C190.575,196 157,162.005 157,120.07 C157,78.134 187.5,46 231.991,46 C248.433,46 263.638,49.496 275.998,58.58 L276,15.09 C276,6.756 283.27,0 291.5,0 C299.728,0 307,6.762 307,15.09 L307,120 Z M232,165 C256.3,165 276,145.3 276,121 C276,96.7 256.3,77 232,77 C207.7,77 188,96.7 188,121 C188,145.3 207.7,165 232,165 Z"></path>
      <path d="M75,196 C33.579,196 0,162.421 0,121 C0,79.579 33.579,46 75,46 C116.421,46 150,79.579 150,121 C150,162.421 116.421,196 75,196 Z M75,165 C99.3,165 119,145.3 119,121 C119,96.7 99.3,77 75,77 C50.7,77 31,96.7 31,121 C31,145.3 50.7,165 75,165 Z"></path>
    </g>
  </svg>`,

  escapeHtmlEntities: (rawString) => {
    if (!rawString) {
      return "";
    }
    return String(rawString)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  },

  copyTextToClipboard: async (targetTextToCopy, feedbackButtonElement, successLabelText = "COPIADO!") => {
    try {
      await navigator.clipboard.writeText(targetTextToCopy);
      if (feedbackButtonElement) {
        const originalButtonLabel = feedbackButtonElement.textContent;
        feedbackButtonElement.textContent = successLabelText;
        setTimeout(() => {
          feedbackButtonElement.textContent = originalButtonLabel;
        }, 1500);
      }
    } catch (clipboardException) {
      const fallbackTextArea = document.createElement("textarea");
      fallbackTextArea.value = targetTextToCopy;
      document.body.appendChild(fallbackTextArea);
      fallbackTextArea.select();
      document.execCommand("copy");
      document.body.removeChild(fallbackTextArea);
      if (feedbackButtonElement) {
        const originalButtonLabel = feedbackButtonElement.textContent;
        feedbackButtonElement.textContent = successLabelText;
        setTimeout(() => {
          feedbackButtonElement.textContent = originalButtonLabel;
        }, 1500);
      }
    }
  },

  createMainPanelDomElement: (onTabSwitchCallback, onCloseCallback, onToggleInspectCallback) => {
    const existingContainer = document.getElementById("odoo-super-inspector-container");
    if (existingContainer) {
      existingContainer.remove();
    }

    const panelContainer = document.createElement("div");
    panelContainer.id = "odoo-super-inspector-container";
    panelContainer.classList.add("inspector-panel-hidden");

    const initialThemePreference = localStorage.getItem("odoo_inspector_theme_preference") || "dark";
    if (initialThemePreference === "light") {
      panelContainer.classList.add("odoo-theme-light");
    } else {
      panelContainer.classList.add("odoo-theme-dark");
    }

    panelContainer.innerHTML = `
      <div class="odoo-inspector-header">
        <div class="odoo-inspector-header-left" style="display: flex; flex-direction: row; align-items: center; gap: 10px;">
          <img src="${chrome.runtime?.getURL ? chrome.runtime.getURL('icons/logo_odoocito.png') : ''}" alt="Odoocito" style="width: 56px; height: 45px; object-fit: contain; flex-shrink: 0;" />
          <div style="display: flex; flex-direction: column; justify-content: center; gap: 2px;">
            <div id="odoo-inspector-header-database-title" style="font-size: 13px; color: var(--text-main); font-weight: 700; line-height: 1.2;">Detectando instancia...</div>
            <div class="odoo-inspector-subtitle" id="odoo-inspector-header-subtitle" style="font-size: 11px; color: var(--text-muted); line-height: 1.2;"></div>
          </div>
        </div>
        <div class="odoo-inspector-header-actions">
          <button type="button" class="odoo-inspector-theme-toggle" id="odoo-inspector-theme-toggle" title="Alternar Modo Claro / Oscuro">
            <span class="odoo-inspector-theme-icon odoo-theme-icon-moon">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
              </svg>
            </span>
            <span class="odoo-inspector-theme-icon odoo-theme-icon-sun">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="5"></circle>
                <line x1="12" y1="1" x2="12" y2="3"></line>
                <line x1="12" y1="21" x2="12" y2="23"></line>
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
                <line x1="1" y1="12" x2="3" y2="12"></line>
                <line x1="21" y1="12" x2="23" y2="12"></line>
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
              </svg>
            </span>
          </button>
          <button type="button" class="odoo-inspector-btn" id="odoo-inspector-btn-crosshair">INSPECCIONAR</button>
          <button type="button" class="odoo-inspector-btn" id="odoo-inspector-btn-close">CERRAR <span class="odoo-inspector-kbd-pill">ESC</span></button>
        </div>
      </div>
      <div class="odoo-inspector-main-body">
        <nav class="odoo-inspector-nav-rail">
          <button type="button" class="odoo-inspector-nav-tab tab-active" data-tab-name="instance" title="Instancia de Odoo">
            <span class="odoo-inspector-tab-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="2" y="2" width="20" height="8" rx="2" ry="2"></rect>
                <rect x="2" y="14" width="20" height="8" rx="2" ry="2"></rect>
                <line x1="6" y1="6" x2="6.01" y2="6"></line>
                <line x1="6" y1="18" x2="6.01" y2="18"></line>
              </svg>
            </span>
            <span class="odoo-inspector-tab-label">INSTANCIA</span>
          </button>

          <button type="button" class="odoo-inspector-nav-tab" data-tab-name="field" title="Inspeccion de Campo">
            <span class="odoo-inspector-tab-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="16 18 22 12 16 6"></polyline>
                <polyline points="8 6 2 12 8 18"></polyline>
              </svg>
            </span>
            <span class="odoo-inspector-tab-label">CAMPO</span>
          </button>

          <button type="button" class="odoo-inspector-nav-tab" data-tab-name="record" title="Debug y Datos en Vivo del Registro">
            <span class="odoo-inspector-tab-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <ellipse cx="12" cy="14" rx="6" ry="7"></ellipse>
                <line x1="12" y1="7" x2="12" y2="4"></line>
                <line x1="8" y1="5" x2="6" y2="3"></line>
                <line x1="16" y1="5" x2="18" y2="3"></line>
                <line x1="4" y1="11" x2="7" y2="12"></line>
                <line x1="20" y1="11" x2="17" y2="12"></line>
                <line x1="4" y1="16" x2="7" y2="15"></line>
                <line x1="20" y1="16" x2="17" y2="15"></line>
              </svg>
            </span>
            <span class="odoo-inspector-tab-label">REGISTRO</span>
          </button>

          <button type="button" class="odoo-inspector-nav-tab" data-tab-name="actions" title="Automatizaciones, Servidor y Tareas Programadas">
            <span class="odoo-inspector-tab-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
              </svg>
            </span>
            <span class="odoo-inspector-tab-label">ACCIONES</span>
          </button>

          <button type="button" class="odoo-inspector-nav-tab" data-tab-name="shell" title="Consola / Shell ORM Interactiva">
            <span class="odoo-inspector-tab-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="4 17 10 11 4 5"></polyline>
                <line x1="12" y1="19" x2="20" y2="19"></line>
              </svg>
            </span>
            <span class="odoo-inspector-tab-label">SHELL</span>
          </button>

          <button type="button" class="odoo-inspector-nav-tab" data-tab-name="owl" title="Componentes OWL, Estado Reactivo y Punto de Venta">
            <span class="odoo-inspector-tab-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="2"></circle>
                <path d="M12 2v4m0 12v4M2 12h4m12 0h4"></path>
                <path d="m4.93 4.93 2.83 2.83m8.48 8.48 2.83 2.83M4.93 19.07l2.83-2.83m8.48-8.48 2.83-2.83"></path>
              </svg>
            </span>
            <span class="odoo-inspector-tab-label">OWL</span>
          </button>

          <button type="button" class="odoo-inspector-nav-tab" data-tab-name="views" title="Jerarquia de Vistas">
            <span class="odoo-inspector-tab-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
                <polyline points="2 17 12 22 22 17"></polyline>
                <polyline points="2 12 12 17 22 12"></polyline>
              </svg>
            </span>
            <span class="odoo-inspector-tab-label">VISTAS</span>
          </button>

          <button type="button" class="odoo-inspector-nav-tab" data-tab-name="menus" title="Estructura de Menus">
            <span class="odoo-inspector-tab-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="3" y1="12" x2="21" y2="12"></line>
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <line x1="3" y1="18" x2="21" y2="18"></line>
              </svg>
            </span>
            <span class="odoo-inspector-tab-label">MENUS</span>
          </button>

          <button type="button" class="odoo-inspector-nav-tab" data-tab-name="guides" title="Guias y Buenas Practicas">
            <span class="odoo-inspector-tab-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
              </svg>
            </span>
            <span class="odoo-inspector-tab-label">GUIAS</span>
          </button>
        </nav>
        <div class="odoo-inspector-content-area" id="odoo-inspector-content-viewport">
        </div>
      </div>
      <div class="odoo-inspector-resize-handle" id="odoo-inspector-resize-handle" title="Arrastra para redimensionar (Doble clic para alternar tamaño)"></div>
    `;

    const storedPanelWidth = localStorage.getItem("odoo_inspector_panel_width");
    if (storedPanelWidth) {
      const parsedPanelWidth = parseInt(storedPanelWidth, 10);
      if (!isNaN(parsedPanelWidth) && parsedPanelWidth >= 360) {
        panelContainer.style.width = `${parsedPanelWidth}px`;
      } else {
        panelContainer.style.width = "560px";
      }
    } else {
      panelContainer.style.width = "560px";
    }

    document.body.appendChild(panelContainer);

    const resizeHandleElement = panelContainer.querySelector("#odoo-inspector-resize-handle");
    if (resizeHandleElement) {
      let isDraggingResizeHandle = false;
      let dragStartClientX = 0;
      let panelInitialRenderedWidth = 0;

      const onPointerMoveResizeHandler = (pointerMoveEvent) => {
        if (!isDraggingResizeHandle) {
          return;
        }
        pointerMoveEvent.preventDefault();
        const horizontalMovementDelta = dragStartClientX - pointerMoveEvent.clientX;
        const prospectiveWidth = panelInitialRenderedWidth + horizontalMovementDelta;
        const maximumAllowedWidth = Math.min(window.innerWidth - 30, 1500);
        const minimumAllowedWidth = 360;
        const constrainedWidth = Math.max(minimumAllowedWidth, Math.min(prospectiveWidth, maximumAllowedWidth));
        panelContainer.style.width = `${constrainedWidth}px`;
      };

      const onPointerUpResizeHandler = () => {
        if (!isDraggingResizeHandle) {
          return;
        }
        isDraggingResizeHandle = false;
        panelContainer.classList.remove("is-resizing");
        document.body.style.removeProperty("cursor");
        document.body.style.removeProperty("user-select");
        window.removeEventListener("pointermove", onPointerMoveResizeHandler);
        window.removeEventListener("pointerup", onPointerUpResizeHandler);
        const finalizedNumericWidth = parseInt(panelContainer.style.width, 10);
        if (!isNaN(finalizedNumericWidth)) {
          localStorage.setItem("odoo_inspector_panel_width", String(finalizedNumericWidth));
        }
      };

      resizeHandleElement.addEventListener("pointerdown", (pointerDownEvent) => {
        pointerDownEvent.preventDefault();
        isDraggingResizeHandle = true;
        dragStartClientX = pointerDownEvent.clientX;
        panelInitialRenderedWidth = panelContainer.getBoundingClientRect().width;
        panelContainer.classList.add("is-resizing");
        document.body.style.cursor = "ew-resize";
        document.body.style.userSelect = "none";
        window.addEventListener("pointermove", onPointerMoveResizeHandler);
        window.addEventListener("pointerup", onPointerUpResizeHandler);
      });

      resizeHandleElement.addEventListener("dblclick", () => {
        const currentActiveWidth = panelContainer.getBoundingClientRect().width;
        const compactDefaultWidth = 560;
        const expandedSpaciousWidth = 880;
        const determinedTargetWidth = currentActiveWidth > 700 ? compactDefaultWidth : expandedSpaciousWidth;
        panelContainer.style.width = `${determinedTargetWidth}px`;
        localStorage.setItem("odoo_inspector_panel_width", String(determinedTargetWidth));
      });
    }

    const closeButtonElement = panelContainer.querySelector("#odoo-inspector-btn-close");
    if (closeButtonElement) {
      closeButtonElement.addEventListener("click", (clickEvent) => {
        clickEvent.preventDefault();
        clickEvent.stopPropagation();
        onCloseCallback();
      });
    }

    const crosshairButtonElement = panelContainer.querySelector("#odoo-inspector-btn-crosshair");
    if (crosshairButtonElement) {
      crosshairButtonElement.addEventListener("click", () => {
        onToggleInspectCallback();
      });
    }

    const themeToggleButton = panelContainer.querySelector("#odoo-inspector-theme-toggle");
    if (themeToggleButton) {
      themeToggleButton.addEventListener("click", () => {
        const isCurrentThemeLight = panelContainer.classList.contains("odoo-theme-light");
        if (isCurrentThemeLight) {
          panelContainer.classList.remove("odoo-theme-light");
          panelContainer.classList.add("odoo-theme-dark");
          localStorage.setItem("odoo_inspector_theme_preference", "dark");
        } else {
          panelContainer.classList.remove("odoo-theme-dark");
          panelContainer.classList.add("odoo-theme-light");
          localStorage.setItem("odoo_inspector_theme_preference", "light");
        }
      });
    }

    const tabButtonCollection = panelContainer.querySelectorAll(".odoo-inspector-nav-tab");
    tabButtonCollection.forEach((tabButton) => {
      tabButton.addEventListener("click", () => {
        tabButtonCollection.forEach((buttonCandidate) => buttonCandidate.classList.remove("tab-active"));
        tabButton.classList.add("tab-active");
        const selectedTabName = tabButton.getAttribute("data-tab-name");
        onTabSwitchCallback(selectedTabName);
      });
    });

    return panelContainer;
  },

  createFloatingToggleButtonElement: (onToggleClickCallback) => {
    const existingButton = document.getElementById("odoo-super-inspector-floating-toggle");
    if (existingButton) {
      existingButton.remove();
    }

    const floatingButton = document.createElement("button");
    floatingButton.id = "odoo-super-inspector-floating-toggle";
    floatingButton.type = "button";
    floatingButton.title = "Abrir Odoocito (Alt+O)";
    const iconImageUrl = chrome.runtime?.getURL ? chrome.runtime.getURL("icons/icon-48.png") : "";
    if (iconImageUrl) {
      floatingButton.innerHTML = `<img src="${iconImageUrl}" alt="Odoocito" style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover; display: block; pointer-events: none; transform: scale(1.08);" />`;
    } else {
      floatingButton.innerHTML = InspectorUiRenderer.odooLogoWhiteSvg;
    }
    floatingButton.addEventListener("click", onToggleClickCallback);
    document.body.appendChild(floatingButton);
    return floatingButton;
  },

  openCodeWizardModal: (wizardDetails) => {
    const existingModal = document.getElementById("odoo-inspector-code-wizard-modal");
    if (existingModal) {
      existingModal.remove();
    }

    const modalBackdrop = document.createElement("div");
    modalBackdrop.id = "odoo-inspector-code-wizard-modal";

    const inspectorContainer = document.getElementById("odoo-super-inspector-container");
    const isLightThemeActive = inspectorContainer?.classList.contains("odoo-theme-light");
    if (isLightThemeActive) {
      modalBackdrop.classList.add("odoo-theme-light");
    } else {
      modalBackdrop.classList.add("odoo-theme-dark");
    }

    const dialogBackgroundColor = isLightThemeActive ? "#ffffff" : "#14161e";
    const headerFooterBackgroundColor = isLightThemeActive ? "#ffffff" : "#16181f";
    const bodyBackgroundColor = isLightThemeActive ? "#f8fafc" : "#111317";
    const cardBackgroundColor = isLightThemeActive ? "#ffffff" : "#181a22";
    const snippetBackgroundColor = isLightThemeActive ? "#ffffff" : "#0d0e12";
    const snippetTextColor = isLightThemeActive ? "#0f172a" : "#f1f5f9";
    const borderColor = isLightThemeActive ? "#e2e8f0" : "#262934";
    const textMainColor = isLightThemeActive ? "#0f172a" : "#f1f5f9";

    const sanitizedCode = InspectorUiRenderer.escapeHtmlEntities(wizardDetails.codeContent || "# Sin codigo disponible");

    modalBackdrop.innerHTML = `
      <div class="odoo-inspector-modal-dialog" style="background-color: ${dialogBackgroundColor} !important; border-color: ${borderColor} !important; color: ${textMainColor} !important; opacity: 1 !important;">
        <div class="odoo-inspector-modal-header" style="background-color: ${headerFooterBackgroundColor} !important; border-color: ${borderColor} !important;">
          <div>
            <div class="odoo-inspector-modal-title" style="display: flex; align-items: center; gap: 8px;">
              <img src="${chrome.runtime?.getURL ? chrome.runtime.getURL('icons/icon-32.png') : ''}" alt="Odoocito" style="width: 20px; height: 20px; border-radius: 4px; object-fit: contain;" />
              <span>WIZARD: ${wizardDetails.title || "CODIGO FUENTE"}</span>
            </div>
            <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">
              ${wizardDetails.subtitle || "Inspeccion de logica tecnica"}
            </div>
          </div>
          <button type="button" class="odoo-inspector-btn odoo-inspector-btn-close" id="odoo-modal-btn-close-header" style="font-size: 11px; padding: 6px 14px; font-weight: 700; cursor: pointer;">CERRAR (ESC)</button>
        </div>

        <div class="odoo-inspector-modal-body" style="background-color: ${bodyBackgroundColor} !important;">
          <div class="odoo-inspector-card" style="margin-bottom: 14px; background-color: ${cardBackgroundColor} !important; border-color: ${borderColor} !important;">
            <div class="odoo-inspector-grid">
              <div>
                <div class="odoo-inspector-prop-label">CATEGORIA DE CODIGO</div>
                <div><span class="odoo-inspector-badge">${wizardDetails.editionCategory || "CUSTOM"}</span></div>
              </div>
              <div>
                <div class="odoo-inspector-prop-label">ESTADO DE CODIGO</div>
                <div class="odoo-inspector-prop-value" style="color: var(--text-highlight);">${wizardDetails.codeContent && (wizardDetails.codeContent.includes("for ") || wizardDetails.codeContent.includes("def ")) ? "LOGICA EN BASE DE DATOS" : "DECLARACION ORM (SERVIDOR)"}</div>
              </div>
            </div>
            <div class="odoo-inspector-prop-label" style="margin-top: 10px;">UBICACION EXACTA EN ARCHIVO</div>
            <div class="odoo-inspector-path-box" style="background-color: ${isLightThemeActive ? "#f1f5f9" : "#111317"} !important; border-color: ${borderColor} !important;">
              <span>${wizardDetails.fileLocation || "No especificada"}</span>
              <button type="button" class="odoo-inspector-copy-btn" id="odoo-modal-copy-path-btn">COPIAR RUTA</button>
            </div>
          </div>

          ${wizardDetails.description ? `
            <div style="font-size: 12px; color: ${textMainColor}; margin-bottom: 12px; line-height: 1.5; padding: 10px; background-color: ${cardBackgroundColor}; border-left: 2px solid var(--odoo-brand-purple); border-radius: 4px; border: 1px solid ${borderColor};">
              ${wizardDetails.description}
            </div>
          ` : ""}

          <div class="odoo-inspector-prop-label">${wizardDetails.codeContent && (wizardDetails.codeContent.includes("for ") || wizardDetails.codeContent.includes("def ")) ? "CODIGO FUENTE EN BASE DE DATOS" : "DECLARACION TECNICA ORM"}</div>
          <div class="odoo-inspector-code-block-wrapper" style="background-color: ${snippetBackgroundColor} !important;">
            <pre class="odoo-inspector-code-snippet" style="max-height: 400px; background-color: ${snippetBackgroundColor} !important; color: ${snippetTextColor} !important; border-color: ${borderColor} !important;"><code>${sanitizedCode}</code></pre>
          </div>
        </div>

        <div class="odoo-inspector-modal-footer" style="background-color: ${headerFooterBackgroundColor} !important; border-color: ${borderColor} !important;">
          <button type="button" class="odoo-inspector-btn odoo-inspector-btn-primary odoo-modal-primary-btn" id="odoo-modal-copy-code-btn" style="padding: 7px 18px; font-size: 11px; font-weight: 800; cursor: pointer;">COPIAR DEFINICION</button>
          <button type="button" class="odoo-inspector-btn odoo-inspector-btn-close" id="odoo-modal-btn-close-footer" style="padding: 7px 18px; font-size: 11px; font-weight: 700; cursor: pointer;">CERRAR</button>
        </div>
      </div>
    `;

    document.body.appendChild(modalBackdrop);

    const closeModalFunction = () => {
      modalBackdrop.remove();
      document.removeEventListener("keydown", escapeKeyHandler);
    };

    const escapeKeyHandler = (keyboardEvent) => {
      if (keyboardEvent.key === "Escape" || keyboardEvent.key === "Esc") {
        closeModalFunction();
      }
    };

    document.addEventListener("keydown", escapeKeyHandler);

    modalBackdrop.addEventListener("click", (clickEvent) => {
      if (clickEvent.target === modalBackdrop) {
        closeModalFunction();
      }
    });

    document.getElementById("odoo-modal-btn-close-header")?.addEventListener("click", closeModalFunction);
    document.getElementById("odoo-modal-btn-close-footer")?.addEventListener("click", closeModalFunction);

    const copyPathButton = document.getElementById("odoo-modal-copy-path-btn");
    copyPathButton?.addEventListener("click", () => {
      InspectorUiRenderer.copyTextToClipboard(wizardDetails.fileLocation || "", copyPathButton, "RUTA COPIADA!");
    });

    const copyCodeButton = document.getElementById("odoo-modal-copy-code-btn");
    copyCodeButton?.addEventListener("click", () => {
      InspectorUiRenderer.copyTextToClipboard(wizardDetails.codeContent || "", copyCodeButton, "CODIGO COPIADO!");
    });
  },

  renderInstanceTab: (instanceData, onDebugSwitchCallback, onManualModelSelectCallback, onToggleFloatingCallback, isFloatingVisible) => {
    const viewportContainer = document.getElementById("odoo-inspector-content-viewport");
    if (!viewportContainer) {
      return;
    }

    if (!instanceData || !instanceData.isOdooDetected) {
      viewportContainer.innerHTML = `
        <div class="odoo-inspector-card">
          <div class="odoo-inspector-prop-label">ESTADO DE DETECCION</div>
          <div class="odoo-inspector-prop-value">Detectando instancia o comunicando con el servidor de Odoo...</div>
        </div>
      `;
      return;
    }

    const editionBadgeClass = instanceData.isEnterprise ? "odoo-inspector-badge-enterprise" : "odoo-inspector-badge-core";

    viewportContainer.innerHTML = `
      <div class="odoo-inspector-section">
        <div class="odoo-inspector-section-title">DETALLES DEL SISTEMA</div>
        <div class="odoo-inspector-card">
          <div class="odoo-inspector-grid">
            <div>
              <div class="odoo-inspector-prop-label">BASE DE DATOS</div>
              <div class="odoo-inspector-prop-value">${instanceData.databaseName}</div>
            </div>
            <div>
              <div class="odoo-inspector-prop-label">EDICION</div>
              <div><span class="odoo-inspector-badge ${editionBadgeClass}">${instanceData.editionLabel}</span></div>
            </div>
            <div>
              <div class="odoo-inspector-prop-label">VERSION SERVIDOR</div>
              <div class="odoo-inspector-prop-value">${instanceData.serverVersion}</div>
            </div>
            <div>
              <div class="odoo-inspector-prop-label">MODO DEBUG</div>
              <div class="odoo-inspector-prop-value">${instanceData.debugModeState ? instanceData.debugModeState : "Desactivado"}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="odoo-inspector-section">
        <div class="odoo-inspector-section-title">USUARIO AUTENTICADO</div>
        <div class="odoo-inspector-card">
          <div class="odoo-inspector-grid">
            <div>
              <div class="odoo-inspector-prop-label">NOMBRE DE USUARIO</div>
              <div class="odoo-inspector-prop-value">${instanceData.userName}</div>
            </div>
            <div>
              <div class="odoo-inspector-prop-label">UID / ID USUARIO</div>
              <div class="odoo-inspector-prop-value">${instanceData.userIdentifier}</div>
            </div>
            <div>
              <div class="odoo-inspector-prop-label">ROL DE ADMINISTRADOR</div>
              <div class="odoo-inspector-prop-value">${instanceData.isSystemAdministrator ? "SI (Superusuario/Admin)" : "NO"}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="odoo-inspector-section">
        <div class="odoo-inspector-section-title">ESTADO DE LA PANTALLA ACTUAL</div>
        <div class="odoo-inspector-card">
          <div class="odoo-inspector-grid">
            <div>
              <div class="odoo-inspector-prop-label">MODELO ACTIVO</div>
              <div class="odoo-inspector-prop-value">${instanceData.activeModelName || "No detectado (Vista Especial)"}</div>
            </div>
            <div>
              <div class="odoo-inspector-prop-label">TIPO DE VISTA</div>
              <div class="odoo-inspector-prop-value">${instanceData.activeViewType || "dashboard / cliente"}</div>
            </div>
            <div>
              <div class="odoo-inspector-prop-label">ID REGISTRO ACTIVO</div>
              <div class="odoo-inspector-prop-value">${instanceData.activeRecordIdentifier || "Nuevo o lista"}</div>
            </div>
            <div>
              <div class="odoo-inspector-prop-label">ID ACCION ACTUAL</div>
              <div class="odoo-inspector-prop-value">${instanceData.activeActionIdentifier || "No detectado"}</div>
            </div>
          </div>
        </div>
      </div>

      ${instanceData.detectedClientAction ? `
        <div class="odoo-inspector-section">
          <div class="odoo-inspector-section-title">ACCION DE CLIENTE / DASHBOARD ACTIVO</div>
          <div class="odoo-inspector-card">
            <div class="odoo-inspector-prop-label">NOMBRE DE ACCION</div>
            <div class="odoo-inspector-prop-value" style="font-size: 13px; font-weight: 700; color: var(--text-main); margin-bottom: 6px;">
              ${instanceData.detectedClientAction.actionName} (ID: ${instanceData.detectedClientAction.actionId})
            </div>
            <div class="odoo-inspector-prop-label">TAG DE COMPONENTE OWL</div>
            <div class="odoo-inspector-path-box"><span>${instanceData.detectedClientAction.clientTag || "No especificado"}</span></div>
          </div>
        </div>
      ` : ""}

      <div class="odoo-inspector-section">
        <div class="odoo-inspector-section-title">CAMBIO RAPIDO DE MODO DEBUG</div>
        <div class="odoo-inspector-card">
          <div style="display: flex; flex-wrap: wrap; gap: 8px;">
            <button type="button" class="odoo-inspector-btn" id="odoo-debug-btn-normal">DEBUG (1)</button>
            <button type="button" class="odoo-inspector-btn" id="odoo-debug-btn-assets">DEBUG CON ASSETS</button>
            <button type="button" class="odoo-inspector-btn" id="odoo-debug-btn-tests">DEBUG CON TESTS</button>
            <button type="button" class="odoo-inspector-btn" id="odoo-debug-btn-disable">DESACTIVAR DEBUG</button>
          </div>
        </div>
      </div>

      <div class="odoo-inspector-section">
        <div class="odoo-inspector-section-title">ACCESO DIRECTO EN PANTALLA</div>
        <div class="odoo-inspector-card">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap;">
            <div style="flex: 1; min-width: 200px;">
              <div style="font-weight: 700; font-size: 13px; color: var(--text-main);">BOTON FLOTANTE DE ACCESO</div>
              <div style="font-size: 11px; color: var(--text-muted); margin-top: 3px; line-height: 1.4;">Controla la visibilidad del boton circular de acceso rapido en Odoo.</div>
            </div>
            <button type="button" class="odoo-inspector-btn" id="odoo-toggle-floating-btn" style="flex-shrink: 0; padding: 7px 16px; font-weight: 700;">
              ${isFloatingVisible ? "OCULTAR BOTON" : "MOSTRAR BOTON"}
            </button>
          </div>
        </div>
      </div>
    `;

    document.getElementById("odoo-debug-btn-normal")?.addEventListener("click", () => onDebugSwitchCallback("1"));
    document.getElementById("odoo-debug-btn-assets")?.addEventListener("click", () => onDebugSwitchCallback("assets"));
    document.getElementById("odoo-debug-btn-tests")?.addEventListener("click", () => onDebugSwitchCallback("tests"));
    document.getElementById("odoo-debug-btn-disable")?.addEventListener("click", () => onDebugSwitchCallback("disabled"));
    document.getElementById("odoo-toggle-floating-btn")?.addEventListener("click", () => {
      if (onToggleFloatingCallback) {
        onToggleFloatingCallback();
      }
    });
  },

  renderFieldLoadingState: (targetFieldName, targetModelName) => {
    const viewportContainer = document.getElementById("odoo-inspector-content-viewport");
    if (!viewportContainer) {
      return;
    }
    viewportContainer.innerHTML = `
      <div class="odoo-inspector-section">
        <div class="odoo-inspector-section-title">INSPECCIONANDO CAMPO EN TIEMPO REAL</div>
        <div class="odoo-inspector-card" style="border-left: 3px solid var(--odoo-brand-purple);">
          <div class="odoo-inspector-spinner-wrapper">
            <div class="odoo-inspector-spinner"></div>
            <div>
              <div style="font-size: 13px; font-weight: 700; color: var(--text-main);">Analizando campo...</div>
              <div style="font-size: 11px; color: var(--text-muted);">
                Consultando metadatos, dependencias y herencia en Odoo.
              </div>
            </div>
          </div>
          <div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--border-color);">
            <div class="odoo-inspector-prop-label">CAMPO SELECCIONADO</div>
            <div style="font-size: 15px; font-weight: 700; color: var(--text-main); margin-bottom: 6px;">${InspectorUiRenderer.escapeHtmlEntities(targetFieldName || "Detectando campo...")}</div>
            <div class="odoo-inspector-prop-label">MODELO ACTIVO</div>
            <div style="font-size: 13px; font-weight: 600; color: var(--text-main); margin-bottom: 8px;">${InspectorUiRenderer.escapeHtmlEntities(targetModelName || "Detectando modelo...")}</div>
            <div style="font-size: 11px; color: var(--text-muted);">
              Analizando grafo de dependencias reactivas (@api.depends), campos computados y jerarquia de herencia...
            </div>
          </div>
        </div>
      </div>
    `;
  },

  renderFieldTab: (fieldMetadata, onSelectTraceTabCallback, onSearchModelOrFieldCallback, onReturnToRecordCallback, originRecordMetadata) => {
    const viewportContainer = document.getElementById("odoo-inspector-content-viewport");
    if (!viewportContainer) {
      return;
    }

    const backToRecordButtonHtml = originRecordMetadata && typeof onReturnToRecordCallback === "function" ? `
      <div style="margin-bottom: 12px;">
        <button type="button" id="odoo-field-back-to-record-btn" class="odoo-inspector-btn" style="display: inline-flex; align-items: center; gap: 6px; font-weight: 700; font-size: 11px; padding: 6px 12px; background: var(--odoo-brand-purple, #714B67); color: #ffffff;">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <line x1="19" y1="12" x2="5" y2="12"></line>
            <polyline points="12 19 5 12 12 5"></polyline>
          </svg>
          VOLVER AL REGISTRO (${originRecordMetadata.modelName} #${originRecordMetadata.recordId})
        </button>
      </div>
    ` : "";

    if (!fieldMetadata || !fieldMetadata.fieldFound) {
      viewportContainer.innerHTML = `
        ${backToRecordButtonHtml}
        ${fieldMetadata?.inspectionError ? `
          <div class="odoo-inspector-section">
            <div class="odoo-inspector-card" style="border-left: 3px solid #ef4444;">
              <div class="odoo-inspector-prop-label" style="color: #ef4444;">AVISO DE INSPECCION</div>
              <div style="font-weight: 700; font-size: 13px; color: var(--text-main); margin-bottom: 4px;">
                ${fieldMetadata.fieldName ? `Campo [${InspectorUiRenderer.escapeHtmlEntities(fieldMetadata.fieldName)}]` : "Campo no encontrado"}
              </div>
              <div style="font-size: 11px; color: var(--text-muted);">
                ${InspectorUiRenderer.escapeHtmlEntities(fieldMetadata.inspectionError)}
              </div>
            </div>
          </div>
        ` : ""}
        <div class="odoo-inspector-section">
          <div class="odoo-inspector-section-title">BUSCADOR DIRECTO DE MODELOS Y CAMPOS</div>
          <div class="odoo-inspector-card">
            <div style="font-size: 11px; color: var(--text-muted); margin-bottom: 8px;">
              Escribe el nombre de cualquier modelo para buscar e inspeccionar sus campos:
            </div>
            <input type="text" class="odoo-inspector-search-input" id="odoo-model-search-box" placeholder="Buscar modelo (ej. sale.order, res.partner)..."/>
            <div class="odoo-inspector-search-results" id="odoo-model-search-results" style="display: none;"></div>
          </div>
        </div>

        <div class="odoo-inspector-card">
          <div class="odoo-inspector-prop-label">INSPECCION INTERACTIVA EN PANTALLA</div>
          <div class="odoo-inspector-prop-value" style="margin-bottom: 12px;">
            Haz clic en el boton superior <strong>INSPECCIONAR</strong> y luego toca cualquier elemento en pantalla.
          </div>
          <button type="button" class="odoo-inspector-btn odoo-inspector-btn-primary" id="odoo-inspector-card-inspect-trigger">
            ACTIVAR INSPECTOR DE CAMPOS
          </button>
        </div>
      `;

      document.getElementById("odoo-inspector-card-inspect-trigger")?.addEventListener("click", () => {
        const headerCrosshairButton = document.getElementById("odoo-inspector-btn-crosshair");
        headerCrosshairButton?.click();
      });

      const modelSearchBox = document.getElementById("odoo-model-search-box");
      const modelResultsContainer = document.getElementById("odoo-model-search-results");

      if (modelSearchBox && modelResultsContainer) {
        modelSearchBox.addEventListener("input", async () => {
          const typedText = modelSearchBox.value.trim();
          if (typedText.length < 2) {
            modelResultsContainer.style.display = "none";
            return;
          }
          const foundModels = await onSearchModelOrFieldCallback("search_models", typedText);
          if (foundModels && foundModels.length > 0) {
            modelResultsContainer.style.display = "block";
            modelResultsContainer.innerHTML = foundModels.map((modelRecord) => `
              <div class="odoo-inspector-search-item" data-model-name="${modelRecord.model}">
                <div><strong>${modelRecord.model}</strong> (${modelRecord.name})</div>
                <span class="odoo-inspector-badge">${modelRecord.modules || "core"}</span>
              </div>
            `).join("");

            modelResultsContainer.querySelectorAll(".odoo-inspector-search-item").forEach((itemNode) => {
              itemNode.addEventListener("click", async () => {
                const chosenModel = itemNode.getAttribute("data-model-name");
                modelSearchBox.value = chosenModel;
                const fieldsList = await onSearchModelOrFieldCallback("search_fields", chosenModel);
                if (fieldsList && fieldsList.length > 0) {
                  modelResultsContainer.innerHTML = fieldsList.map((fieldCandidate) => `
                    <div class="odoo-inspector-search-item" data-field-name="${fieldCandidate.name}" data-model-name="${chosenModel}">
                      <div><strong>${fieldCandidate.name}</strong> - ${fieldCandidate.field_description || ""}</div>
                      <span class="odoo-inspector-badge">${fieldCandidate.ttype}</span>
                    </div>
                  `).join("");

                  modelResultsContainer.querySelectorAll(".odoo-inspector-search-item").forEach((fieldNode) => {
                    fieldNode.addEventListener("click", () => {
                      const selectedField = fieldNode.getAttribute("data-field-name");
                      onSearchModelOrFieldCallback("inspect_selected", {
                        modelName: chosenModel,
                        fieldName: selectedField
                      });
                    });
                  });
                }
              });
            });
          } else {
            modelResultsContainer.style.display = "none";
          }
        });
      }

      document.getElementById("odoo-field-back-to-record-btn")?.addEventListener("click", () => {
        if (typeof onReturnToRecordCallback === "function") {
          onReturnToRecordCallback();
        }
      });

      return;
    }

    let editionBadgeClass = "odoo-inspector-badge-core";
    if (fieldMetadata.editionCategory === "ENTERPRISE") {
      editionBadgeClass = "odoo-inspector-badge-enterprise";
    } else if (fieldMetadata.editionCategory === "STUDIO") {
      editionBadgeClass = "odoo-inspector-badge-studio";
    } else if (fieldMetadata.editionCategory === "CUSTOM") {
      editionBadgeClass = "odoo-inspector-badge-custom";
    }

    let selectionOptionsHtml = "";
    if (fieldMetadata.selectionOptions && fieldMetadata.selectionOptions.length > 0) {
      selectionOptionsHtml = `
        <div class="odoo-inspector-section">
          <div class="odoo-inspector-section-title">OPCIONES DE SELECCION (SELECTION - ${fieldMetadata.selectionOptions.length} OPCIONES)</div>
          <div class="odoo-inspector-card" style="padding: 0; overflow: hidden;">
            <div style="max-height: 240px; overflow-y: auto;">
              <table style="width: 100%; border-collapse: collapse; font-size: 11px; text-align: left;">
                <thead>
                  <tr style="background: rgba(0, 0, 0, 0.2); border-bottom: 1px solid var(--border-color); color: var(--text-muted);">
                    <th style="padding: 8px 12px; font-weight: 700; width: 40px;">#</th>
                    <th style="padding: 8px 12px; font-weight: 700;">CLAVE EN BASE DE DATOS (KEY)</th>
                    <th style="padding: 8px 12px; font-weight: 700;">ETIQUETA VISIBLE (LABEL)</th>
                    <th style="padding: 8px 12px; font-weight: 700; width: 70px; text-align: right;">ACCION</th>
                  </tr>
                </thead>
                <tbody>
                  ${fieldMetadata.selectionOptions.map((selectionOptionItem, selectionIndexNumber) => `
                    <tr style="border-bottom: 1px solid var(--border-color);">
                      <td style="padding: 7px 12px; color: var(--text-muted); font-family: monospace;">${selectionIndexNumber + 1}</td>
                      <td style="padding: 7px 12px; font-family: monospace; font-weight: 700; color: var(--text-highlight, #BA85AC); word-break: break-all;">
                        ${InspectorUiRenderer.escapeHtmlEntities(selectionOptionItem.value)}
                      </td>
                      <td style="padding: 7px 12px; color: var(--text-main); font-weight: 600;">
                        ${InspectorUiRenderer.escapeHtmlEntities(selectionOptionItem.label)}
                      </td>
                      <td style="padding: 7px 12px; text-align: right;">
                        <button type="button" class="odoo-inspector-copy-btn odoo-field-copy-key-btn" data-copy-target="${InspectorUiRenderer.escapeHtmlEntities(selectionOptionItem.value)}" style="padding: 2px 6px; font-size: 10px;">COPIAR</button>
                      </td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
    }

    let tableAttributesHtml = "";
    const rawTableAttributes = Array.isArray(fieldMetadata.rawTableAttributesList) ? fieldMetadata.rawTableAttributesList : [];
    if (rawTableAttributes.length > 0) {
      tableAttributesHtml = `
        <div class="odoo-inspector-section">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <div class="odoo-inspector-section-title" style="margin-bottom: 0;">
              TODOS LOS ATRIBUTOS REGISTRADOS EN LA TABLA (ir.model.fields - ${rawTableAttributes.length} COLUMNAS)
            </div>
          </div>
          <div style="margin-bottom: 8px;">
            <input type="text" id="odoo-field-attribute-filter" class="odoo-inspector-search-input" placeholder="Filtrar columna o valor de ir.model.fields..." style="width: 100%; box-sizing: border-box;" />
          </div>
          <div class="odoo-inspector-card" style="padding: 0; overflow: hidden;">
            <div style="max-height: 450px; overflow-y: auto;">
              <table style="width: 100%; border-collapse: collapse; font-size: 11px; text-align: left;">
                <thead>
                  <tr style="background: rgba(0, 0, 0, 0.2); border-bottom: 1px solid var(--border-color); color: var(--text-muted); position: sticky; top: 0; z-index: 1;">
                    <th style="padding: 8px 12px; font-weight: 700; width: 180px;">COLUMNA / ATRIBUTO</th>
                    <th style="padding: 8px 12px; font-weight: 700;">VALOR EN BASE DE DATOS</th>
                    <th style="padding: 8px 12px; font-weight: 700; width: 70px; text-align: right;">ACCION</th>
                  </tr>
                </thead>
                <tbody id="odoo-field-attributes-tbody">
                  ${rawTableAttributes.map((attributeRecordItem) => {
                    const attributeNameLower = attributeRecordItem.attributeName.toLowerCase();
                    const attributeDisplayValueLower = String(attributeRecordItem.displayValue || "").toLowerCase();
                    let valueHighlightColor = "var(--text-main)";
                    if (attributeRecordItem.valueType === "boolean") {
                      valueHighlightColor = attributeRecordItem.rawValue ? "#22c55e" : "#ef4444";
                    } else if (attributeRecordItem.valueType === "many2one") {
                      valueHighlightColor = "var(--odoo-brand-purple, #875A7B)";
                    } else if (attributeRecordItem.valueType === "null") {
                      valueHighlightColor = "var(--text-muted)";
                    }
                    return `
                      <tr class="odoo-field-attribute-row" data-attribute-name="${attributeNameLower}" data-attribute-value="${attributeDisplayValueLower}" style="border-bottom: 1px solid var(--border-color);">
                        <td style="padding: 6px 12px; font-family: monospace; font-weight: 700; color: var(--text-main); vertical-align: top;">
                          ${attributeRecordItem.attributeName}
                        </td>
                        <td style="padding: 6px 12px; font-family: monospace; color: ${valueHighlightColor}; word-break: break-word; vertical-align: top;">
                          ${InspectorUiRenderer.escapeHtmlEntities(attributeRecordItem.displayValue)}
                        </td>
                        <td style="padding: 6px 12px; text-align: right; vertical-align: top;">
                          <button type="button" class="odoo-inspector-copy-btn odoo-field-copy-attr-val-btn" data-copy-target="${InspectorUiRenderer.escapeHtmlEntities(attributeRecordItem.displayValue)}" style="padding: 2px 6px; font-size: 10px;">COPIAR</button>
                        </td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
    }

    const activeCurrentValueDisplay = fieldMetadata.activeRecordCurrentValue !== undefined && fieldMetadata.activeRecordCurrentValue !== null
      ? (typeof fieldMetadata.activeRecordCurrentValue === "object"
          ? JSON.stringify(fieldMetadata.activeRecordCurrentValue, null, 2)
          : String(fieldMetadata.activeRecordCurrentValue))
      : "N/A";

    viewportContainer.innerHTML = `
      ${backToRecordButtonHtml}
      <div class="odoo-inspector-section">
        <div class="odoo-inspector-section-title">${fieldMetadata.isButtonAction ? "FICHA TECNICA DEL BOTON / ACCION" : "FICHA TECNICA DEL CAMPO"}</div>
        <div class="odoo-inspector-card">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; margin-bottom: 10px;">
            <div style="flex: 1; min-width: 0;">
              <div style="font-size: 15px; font-weight: 700; color: var(--text-main); word-break: break-word; overflow-wrap: anywhere; line-height: 1.35;">${fieldMetadata.fieldName}</div>
              <div style="font-size: 11px; color: var(--text-muted); word-break: break-word; overflow-wrap: anywhere; line-height: 1.35;">${fieldMetadata.fieldDescriptionLabel || "Sin etiqueta"}</div>
            </div>
            <span class="odoo-inspector-badge ${editionBadgeClass}" style="flex-shrink: 0; white-space: nowrap;">${fieldMetadata.editionCategory}</span>
          </div>

          <div class="odoo-inspector-grid">
            <div>
              <div class="odoo-inspector-prop-label">TIPO TECNICO</div>
              <div class="odoo-inspector-prop-value">${fieldMetadata.technicalType}</div>
            </div>
            <div>
              <div class="odoo-inspector-prop-label">MODELO CONTENEDOR</div>
              <div class="odoo-inspector-prop-value">${fieldMetadata.modelName}</div>
            </div>
            ${fieldMetadata.isButtonAction ? `
              <div>
                <div class="odoo-inspector-prop-label">CONDICION INVISIBLE</div>
                <div class="odoo-inspector-prop-value" style="font-family: monospace; font-size: 11px;">${fieldMetadata.buttonInvisibleCondition || "Visible siempre"}</div>
              </div>
              <div>
                <div class="odoo-inspector-prop-label">GRUPOS DE SEGURIDAD</div>
                <div class="odoo-inspector-prop-value">${fieldMetadata.buttonGroups || "Sin restriccion"}</div>
              </div>
              <div>
                <div class="odoo-inspector-prop-label">CONFIRMACION</div>
                <div class="odoo-inspector-prop-value">${fieldMetadata.buttonConfirmMessage || "Ninguna"}</div>
              </div>
              <div>
                <div class="odoo-inspector-prop-label">CONTEXTO XML</div>
                <div class="odoo-inspector-prop-value" style="font-family: monospace; font-size: 11px;">${fieldMetadata.buttonContext || "Ninguno"}</div>
              </div>
            ` : `
              <div>
                <div class="odoo-inspector-prop-label">ALMACENADO EN BD</div>
                <div class="odoo-inspector-prop-value">${fieldMetadata.isStoredInDatabase ? "SI (store=True)" : "NO (store=False / Volatil)"}</div>
              </div>
              <div>
                <div class="odoo-inspector-prop-label">SOLO LECTURA</div>
                <div class="odoo-inspector-prop-value">${fieldMetadata.isReadonlyAttribute ? "SI (readonly=True)" : "NO"}</div>
              </div>
              <div>
                <div class="odoo-inspector-prop-label">OBLIGATORIO</div>
                <div class="odoo-inspector-prop-value">${fieldMetadata.isRequiredAttribute ? "SI (required=True)" : "NO"}</div>
              </div>
              <div>
                <div class="odoo-inspector-prop-label">COPIADO AL DUPLICAR</div>
                <div class="odoo-inspector-prop-value">${fieldMetadata.isCopiedOnDuplicate ? "SI (copy=True)" : "NO (copy=False)"}</div>
              </div>
              <div>
                <div class="odoo-inspector-prop-label">INDEXADO EN BD</div>
                <div class="odoo-inspector-prop-value">${fieldMetadata.isIndexed ? "SI (index=True)" : "NO"}</div>
              </div>
              ${fieldMetadata.relationTargetModel ? `
                <div>
                  <div class="odoo-inspector-prop-label">MODELO DESTINO (COMODEL)</div>
                  <div class="odoo-inspector-prop-value">${fieldMetadata.relationTargetModel}</div>
                </div>
              ` : ""}
              ${fieldMetadata.relationTargetField ? `
                <div>
                  <div class="odoo-inspector-prop-label">CAMPO INVERSO</div>
                  <div class="odoo-inspector-prop-value">${fieldMetadata.relationTargetField}</div>
                </div>
              ` : ""}
              ${fieldMetadata.relatedFieldDefinition ? `
                <div>
                  <div class="odoo-inspector-prop-label">CAMPO RELACIONADO (RELATED)</div>
                  <div class="odoo-inspector-prop-value">${fieldMetadata.relatedFieldDefinition}</div>
                </div>
              ` : ""}
            `}
          </div>
        </div>
      </div>

      <div class="odoo-inspector-section">
        <div class="odoo-inspector-section-title">ORIGEN Y RUTA EN CODIGO FUENTE</div>
        <div class="odoo-inspector-card">
          <div class="odoo-inspector-grid" style="margin-bottom: 8px;">
            <div>
              <div class="odoo-inspector-prop-label">SUBMODULO DECLARANTE</div>
              <div class="odoo-inspector-prop-value" style="color: var(--text-main); font-weight: 700;">${fieldMetadata.primaryOriginModule}</div>
            </div>
            <div>
              <div class="odoo-inspector-prop-label">CATEGORIA DE REPOSITORIO</div>
              <div><span class="odoo-inspector-badge ${editionBadgeClass}">${fieldMetadata.editionCategory}</span></div>
            </div>
          </div>
          <div class="odoo-inspector-grid" style="margin-bottom: 8px;">
            <div>
              <div class="odoo-inspector-prop-label">AUTOR (BASE DE DATOS)</div>
              <div class="odoo-inspector-prop-value">${fieldMetadata.primaryOriginModuleAuthor || "Desconocido"}</div>
            </div>
            <div>
              <div class="odoo-inspector-prop-label">LICENCIA REGISTRADA</div>
              <div class="odoo-inspector-prop-value" style="color: var(--text-muted);">${fieldMetadata.primaryOriginModuleLicense || "No especificada"}</div>
            </div>
          </div>
          <div class="odoo-inspector-prop-label">MODULOS DECLARANTES REGISTRADOS EN BD (ir.model.fields)</div>
          <div style="display: flex; gap: 6px; align-items: center; flex-wrap: wrap; margin-bottom: 8px;">
            ${fieldMetadata.inheritanceModuleChain && fieldMetadata.inheritanceModuleChain.length > 0 ? fieldMetadata.inheritanceModuleChain.map((chainItem) => `
              <span class="odoo-inspector-badge" style="background: ${
                chainItem.category === 'ENTERPRISE' ? '#714B67' :
                chainItem.category === 'COMMUNITY' ? '#334155' :
                chainItem.category === 'STUDIO' ? '#d97706' : '#2b394f'
              }; color: #ffffff; font-weight: 600;">
                ${chainItem.moduleName} (${chainItem.category})
              </span>
            `).join("") : `
              <div class="odoo-inspector-prop-value" style="margin-bottom: 8px;">${fieldMetadata.allDeclaringModules ? fieldMetadata.allDeclaringModules.join(", ") : fieldMetadata.primaryOriginModule}</div>
            `}
          </div>
          <div class="odoo-inspector-prop-label">ESTRUCTURA DE ARCHIVO CONVENCIONAL EN MODULO</div>
          <div class="odoo-inspector-path-box">
            <span>${fieldMetadata.relativeSourceCodePath}</span>
            <button type="button" class="odoo-inspector-copy-btn" id="odoo-field-copy-path-btn">COPIAR RUTA</button>
          </div>
        </div>
      </div>

      ${selectionOptionsHtml}

      ${tableAttributesHtml}

      <div class="odoo-inspector-section">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
          <div class="odoo-inspector-section-title" style="margin-bottom: 0;">VALOR ACTUAL EN PANTALLA</div>
          <button type="button" class="odoo-inspector-copy-btn" id="odoo-field-copy-value-btn" data-copy-target="${InspectorUiRenderer.escapeHtmlEntities(activeCurrentValueDisplay)}">COPIAR VALOR</button>
        </div>
        <div class="odoo-inspector-card">
          <div class="odoo-inspector-path-box" style="white-space: pre-wrap; word-break: break-word; font-family: monospace; font-size: 11px;">
            <span>${InspectorUiRenderer.escapeHtmlEntities(activeCurrentValueDisplay)}</span>
          </div>
        </div>
      </div>
    `;

    document.getElementById("odoo-field-copy-path-btn")?.addEventListener("click", () => {
      const copyButton = document.getElementById("odoo-field-copy-path-btn");
      InspectorUiRenderer.copyTextToClipboard(fieldMetadata.relativeSourceCodePath, copyButton);
    });

    document.getElementById("odoo-field-back-to-record-btn")?.addEventListener("click", () => {
      if (typeof onReturnToRecordCallback === "function") {
        onReturnToRecordCallback();
      }
    });

    document.getElementById("odoo-field-copy-value-btn")?.addEventListener("click", (clickEvent) => {
      const copyButton = clickEvent.currentTarget;
      const targetText = copyButton.getAttribute("data-copy-target") || "";
      InspectorUiRenderer.copyTextToClipboard(targetText, copyButton);
    });

    viewportContainer.querySelectorAll(".odoo-field-copy-key-btn").forEach((copyKeyButton) => {
      copyKeyButton.addEventListener("click", (clickEvent) => {
        const targetButton = clickEvent.currentTarget;
        const targetText = targetButton.getAttribute("data-copy-target") || "";
        InspectorUiRenderer.copyTextToClipboard(targetText, targetButton);
      });
    });

    viewportContainer.querySelectorAll(".odoo-field-copy-attr-val-btn").forEach((copyAttrButton) => {
      copyAttrButton.addEventListener("click", (clickEvent) => {
        const targetButton = clickEvent.currentTarget;
        const targetText = targetButton.getAttribute("data-copy-target") || "";
        InspectorUiRenderer.copyTextToClipboard(targetText, targetButton);
      });
    });

    const attributeFilterInputElement = document.getElementById("odoo-field-attribute-filter");
    if (attributeFilterInputElement) {
      attributeFilterInputElement.addEventListener("input", () => {
        const searchFilterQuery = attributeFilterInputElement.value.trim().toLowerCase();
        const attributeRowElements = viewportContainer.querySelectorAll(".odoo-field-attribute-row");
        attributeRowElements.forEach((rowElement) => {
          const rowAttributeName = rowElement.getAttribute("data-attribute-name") || "";
          const rowAttributeValue = rowElement.getAttribute("data-attribute-value") || "";
          if (!searchFilterQuery || rowAttributeName.includes(searchFilterQuery) || rowAttributeValue.includes(searchFilterQuery)) {
            rowElement.style.display = "";
          } else {
            rowElement.style.display = "none";
          }
        });
      });
    }
  },

  renderRecordDebugTab: (activeRecordState, onSelectRecordCallback, onSelectFieldCallback, onFetchChildRecordsCallback, onBreadcrumbNavigateCallback, onRefreshRecordCallback) => {
    const viewportContainer = document.getElementById("odoo-inspector-content-viewport");
    if (!viewportContainer) {
      return;
    }

    if (!activeRecordState) {
      viewportContainer.innerHTML = `
        <div class="odoo-inspector-card" style="text-align: center; padding: 40px 20px;">
          <div class="odoo-inspector-spinner" style="margin: 0 auto 16px;"></div>
          <div class="odoo-inspector-prop-label">CARGANDO DATOS EN VIVO</div>
          <div class="odoo-inspector-prop-value" style="color: var(--text-muted); margin-top: 6px;">
            Consultando campos, valores y metadatos del registro activo...
          </div>
        </div>
      `;
      return;
    }

    if (!activeRecordState.recordFound) {
      viewportContainer.innerHTML = `
        <div class="odoo-inspector-card" style="text-align: center; padding: 30px 20px;">
          <div class="odoo-inspector-prop-label">REGISTRO NO DETECTADO</div>
          <div class="odoo-inspector-prop-value" style="color: var(--text-muted); margin-top: 6px; font-size: 13px;">
            ${activeRecordState.errorMessage || "Abre un formulario en Odoo para inspeccionar los valores y dominios en vivo de cualquier registro."}
          </div>
          <div style="margin-top: 14px;">
            <button type="button" class="odoo-inspector-btn" id="odoo-record-reload-empty-btn" title="Recargar valores en vivo">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 4px;">
                <polyline points="23 4 23 10 17 10"></polyline>
                <polyline points="1 20 1 14 7 14"></polyline>
                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
              </svg>
              RECARGAR
            </button>
          </div>
        </div>
      `;
      document.getElementById("odoo-record-reload-empty-btn")?.addEventListener("click", () => {
        if (typeof onRefreshRecordCallback === "function") {
          onRefreshRecordCallback();
        }
      });
      return;
    }

    const navigationBreadcrumbs = activeRecordState.navigationBreadcrumbs || [];
    const fieldsList = activeRecordState.detailedFieldsList || [];
    const childRelationalModels = activeRecordState.childRelationalModels || [];
    const parentRelationalModels = activeRecordState.parentRelationalModels || [];

    let breadcrumbsHtml = "";
    if (navigationBreadcrumbs.length > 0) {
      const previousNavigationRecord = navigationBreadcrumbs[navigationBreadcrumbs.length - 1];
      breadcrumbsHtml = `
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 14px; padding: 8px 12px; background: var(--card-bg); border: 1px solid var(--border-color); border-radius: 8px; flex-wrap: wrap;">
          <button type="button" id="odoo-record-back-history-btn" class="odoo-inspector-btn" style="display: inline-flex; align-items: center; gap: 6px; font-weight: 700; font-size: 11px; padding: 6px 12px; background: var(--odoo-brand-purple, #714B67); color: #ffffff;">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
            VOLVER A ${previousNavigationRecord.modelName} #${previousNavigationRecord.recordId}
          </button>
          <div style="display: flex; align-items: center; gap: 6px; font-size: 11px; font-family: monospace; overflow-x: auto;">
            ${navigationBreadcrumbs.map((breadcrumbEntry, breadcrumbIndex) => {
              return `
                <button type="button" class="odoo-record-breadcrumb-btn" data-breadcrumb-index="${breadcrumbIndex}" style="background: none; border: none; color: var(--brand-purple); cursor: pointer; padding: 2px 6px; border-radius: 4px; font-family: inherit; font-size: inherit; text-decoration: underline;">
                  ${breadcrumbEntry.modelName} #${breadcrumbEntry.recordId}
                </button>
                <span style="color: var(--text-muted);">></span>
              `;
            }).join("")}
            <span style="font-weight: 700; color: var(--text-main); padding: 2px 6px;">
              ${activeRecordState.modelName} #${activeRecordState.recordId}
            </span>
          </div>
        </div>
      `;
    }

    viewportContainer.innerHTML = `
      ${breadcrumbsHtml}

      <div class="odoo-inspector-section">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
          <div class="odoo-inspector-section-title" style="margin-bottom: 0;">METADATOS DEL REGISTRO (DEBUG)</div>
          <button type="button" class="odoo-inspector-btn" id="odoo-record-reload-data-btn" title="Recargar valores en vivo">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 4px;">
              <polyline points="23 4 23 10 17 10"></polyline>
              <polyline points="1 20 1 14 7 14"></polyline>
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
            </svg>
            RECARGAR
          </button>
        </div>

        <div class="odoo-inspector-card">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
            <div style="font-size: 15px; font-weight: 800; font-family: monospace; color: var(--text-main);">
              ${activeRecordState.modelName} <span style="color: var(--brand-purple);">${activeRecordState.recordId ? `#${activeRecordState.recordId}` : "(Vista Lista)"}</span>
            </div>
            <div style="display: flex; gap: 6px;">
              <span class="odoo-inspector-badge odoo-inspector-badge-core">${activeRecordState.fieldsCount} CAMPOS</span>
              ${activeRecordState.recordMetadata.noupdate ? `<span class="odoo-inspector-badge odoo-inspector-badge-enterprise">NOUPDATE</span>` : ""}
            </div>
          </div>

          <div class="odoo-inspector-prop-label">ID EXTERNO (XML ID)</div>
          <div class="odoo-inspector-path-box" style="margin-bottom: 10px;">
            <span style="font-family: monospace; font-size: 11px;">${activeRecordState.recordMetadata.xmlIdentifier}</span>
            <button type="button" class="odoo-inspector-copy-btn" id="odoo-copy-xml-identifier-btn" data-copy-target="${activeRecordState.recordMetadata.xmlIdentifier}">COPIAR XML ID</button>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 8px;">
            <div>
              <div class="odoo-inspector-prop-label">CREADO POR</div>
              <div style="font-size: 12px; color: var(--text-main); font-weight: 600;">
                ${activeRecordState.recordMetadata.creatorUserName}
              </div>
              <div style="font-size: 10px; color: var(--text-muted); font-family: monospace; margin-top: 2px;">
                ${activeRecordState.recordMetadata.createdDate || "—"}
              </div>
            </div>
            <div>
              <div class="odoo-inspector-prop-label">ULTIMA MODIFICACION</div>
              <div style="font-size: 12px; color: var(--text-main); font-weight: 600;">
                ${activeRecordState.recordMetadata.lastModifierUserName}
              </div>
              <div style="font-size: 10px; color: var(--text-muted); font-family: monospace; margin-top: 2px;">
                ${activeRecordState.recordMetadata.lastModifiedDate || "—"}
              </div>
            </div>
          </div>
        </div>
      </div>

      ${(childRelationalModels.length > 0 || parentRelationalModels.length > 0) ? `
        <div class="odoo-inspector-section">
          <div class="odoo-inspector-section-title" style="display: flex; justify-content: space-between; align-items: center;">
            <span>MODELOS INVOLUCRADOS EN ESTE REGISTRO</span>
            <span style="font-size: 10px; font-weight: normal; color: var(--text-muted);">
              ${childRelationalModels.length} Relaciones One2many/Many2many &bull; ${parentRelationalModels.length} Relaciones Many2one
            </span>
          </div>

          ${childRelationalModels.length > 0 ? `
            <div style="margin-bottom: 12px;">
              <div class="odoo-inspector-prop-label" style="margin-bottom: 6px; color: var(--odoo-brand-purple, #714B67); font-weight: 800;">
                REGISTROS RELACIONADOS (ONE2MANY / MANY2MANY)
              </div>
              <div style="display: flex; flex-direction: column; gap: 8px;">
                ${childRelationalModels.map((childRelationalItem) => {
                  return `
                    <div class="odoo-inspector-card" style="padding: 10px 14px; border-left: 3px solid var(--odoo-brand-purple, #714B67);">
                      <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;">
                        <div>
                          <div style="display: flex; align-items: center; gap: 8px;">
                            <span style="font-family: monospace; font-weight: 700; font-size: 13px; color: var(--text-main);">
                              ${childRelationalItem.fieldName}
                            </span>
                            <span class="odoo-inspector-badge odoo-inspector-badge-core" style="font-size: 9px;">
                              ${childRelationalItem.relationModel}
                            </span>
                            <span class="odoo-inspector-badge odoo-inspector-badge-enterprise" style="font-size: 9px;">
                              ${childRelationalItem.recordsCount} REGISTROS
                            </span>
                          </div>
                          <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">
                            ${childRelationalItem.fieldDescription}
                          </div>
                        </div>
                        <button type="button" class="odoo-inspector-btn odoo-open-child-table-wizard-btn" 
                                data-child-model="${childRelationalItem.relationModel}" 
                                data-child-label="${InspectorUiRenderer.escapeHtmlEntities(childRelationalItem.fieldDescription)}" 
                                data-child-field-name="${childRelationalItem.fieldName}" 
                                style="font-size: 11px; padding: 5px 12px; font-weight: 700; display: inline-flex; align-items: center; gap: 6px;">
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                            <line x1="3" y1="9" x2="21" y2="9"></line>
                            <line x1="3" y1="15" x2="21" y2="15"></line>
                            <line x1="9" y1="3" x2="9" y2="21"></line>
                            <line x1="15" y1="3" x2="15" y2="21"></line>
                          </svg>
                          ABRIR TABLA COMPLETA
                        </button>
                      </div>
                    </div>
                  `;
                }).join("")}
              </div>
            </div>
          ` : ''}

          ${parentRelationalModels.length > 0 ? `
            <div>
              <div class="odoo-inspector-prop-label" style="margin-bottom: 6px; color: var(--text-muted); font-weight: 800;">
                RELACIONES MANY2ONE
              </div>
              <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 8px;">
                ${parentRelationalModels.map((parentRelationalItem, parentItemIndex) => {
                  const rawDisplayValue = parentRelationalItem.displayValue || "";
                  const exceedsDisplayThreshold = rawDisplayValue.length > 14;
                  return `
                    <div class="odoo-inspector-card" style="padding: 10px 12px;">
                      <div style="margin-bottom: 4px;">
                        <div style="font-family: monospace; font-size: 11px; font-weight: 700; color: var(--text-main); word-break: break-all; line-height: 1.35; margin-bottom: 3px;">
                          ${parentRelationalItem.fieldName}
                        </div>
                        <div>
                          <span class="odoo-inspector-badge odoo-inspector-badge-core" style="font-size: 9px; display: inline-block;">
                            ${parentRelationalItem.relationModel}
                          </span>
                        </div>
                      </div>
                      <div style="font-size: 10px; color: var(--text-muted); margin-bottom: 6px;">
                        ${parentRelationalItem.fieldDescription}
                      </div>
                      <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px; margin-top: 6px; padding-top: 6px; border-top: 1px solid var(--border-color);">
                        <div style="flex: 1; min-width: 0;">
                          ${exceedsDisplayThreshold ? `
                            <div id="odoo-parent-val-collapsed-${parentItemIndex}" style="font-size: 11px; font-family: monospace; color: var(--text-highlight); word-break: break-all;">
                              <span>${InspectorUiRenderer.escapeHtmlEntities(rawDisplayValue.slice(0, 13))}</span>
                              <button type="button" class="odoo-parent-val-toggle-btn" data-parent-index="${parentItemIndex}" style="background: none; border: none; color: var(--brand-purple); font-size: 10px; font-weight: 700; cursor: pointer; padding: 0 2px; text-decoration: underline;">ver mas</button>
                            </div>
                            <div id="odoo-parent-val-expanded-${parentItemIndex}" style="display: none; font-size: 11px; font-family: monospace; color: var(--text-highlight); word-break: break-word; line-height: 1.3;">
                              <span>${InspectorUiRenderer.escapeHtmlEntities(rawDisplayValue)}</span>
                              <button type="button" class="odoo-parent-val-toggle-btn" data-parent-index="${parentItemIndex}" style="background: none; border: none; color: var(--brand-purple); font-size: 10px; font-weight: 700; cursor: pointer; padding: 0 2px; text-decoration: underline;">ver menos</button>
                            </div>
                          ` : `
                            <div style="font-size: 11px; font-family: monospace; color: var(--text-highlight); word-break: break-word;" title="${InspectorUiRenderer.escapeHtmlEntities(rawDisplayValue)}">
                              ${InspectorUiRenderer.escapeHtmlEntities(rawDisplayValue)}
                            </div>
                          `}
                        </div>
                        <button type="button" class="odoo-inspector-btn odoo-record-inspect-m2o-btn" 
                                data-target-model="${parentRelationalItem.relationModel}" 
                                data-target-id="${parentRelationalItem.targetRecordId}" 
                                style="font-size: 10px; padding: 2px 7px; flex-shrink: 0;">
                          INSPECCIONAR
                        </button>
                      </div>
                    </div>
                  `;
                }).join("")}
              </div>
            </div>
          ` : ''}

        </div>
      ` : ''}

      <div class="odoo-inspector-section">
        <div style="margin-bottom: 10px;">
          <input type="text" id="odoo-record-fields-search-input" class="odoo-inspector-search-input" placeholder="Buscar campo, etiqueta, valor o dominio..." style="width: 100%; box-sizing: border-box;" />
        </div>
        <div style="display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 12px;">
          <button type="button" class="odoo-level-filter-btn active" data-record-filter-category="ALL">TODOS (${activeRecordState.fieldsCount})</button>
          <button type="button" class="odoo-level-filter-btn" data-record-filter-category="WITH_VALUE">CON VALOR</button>
          <button type="button" class="odoo-level-filter-btn" data-record-filter-category="RELATIONAL">RELACIONALES</button>
          <button type="button" class="odoo-level-filter-btn" data-record-filter-category="DOMAIN">CON DOMINIO</button>
          <button type="button" class="odoo-level-filter-btn" data-record-filter-category="STORED">ALMACENADOS</button>
          <button type="button" class="odoo-level-filter-btn" data-record-filter-category="COMPUTED">COMPUTADOS</button>
          <button type="button" class="odoo-level-filter-btn" data-record-filter-category="READONLY">SOLO LECTURA</button>
        </div>
      </div>

      <div class="odoo-inspector-section">
        <div class="odoo-inspector-section-title" id="odoo-record-fields-counter-title">CAMPOS DEL MODELO (${activeRecordState.fieldsCount})</div>
        <div id="odoo-record-fields-cards-container" style="display: flex; flex-direction: column; gap: 10px;">
          ${fieldsList.map((fieldItem, fieldIndexNumber) => {
            const isRelationalField = ["many2one", "one2many", "many2many"].includes(fieldItem.technicalType);
            return `
              <div class="odoo-inspector-card odoo-record-field-row" 
                   data-field-index="${fieldIndexNumber}"
                   data-field-name="${fieldItem.fieldName.toLowerCase()}"
                   data-field-label="${(fieldItem.fieldDescription || '').toLowerCase()}"
                   data-field-value="${(fieldItem.displayValue || '').toLowerCase()}"
                   data-field-domain="${(fieldItem.domainExpression || '').toLowerCase()}"
                   data-has-value="${fieldItem.isEmpty ? 'false' : 'true'}"
                   data-is-relational="${isRelationalField ? 'true' : 'false'}"
                   data-has-domain="${fieldItem.hasDomain ? 'true' : 'false'}"
                   data-is-stored="${fieldItem.isStored ? 'true' : 'false'}"
                   data-is-computed="${fieldItem.isComputed ? 'true' : 'false'}"
                   data-is-readonly="${fieldItem.isReadonly ? 'true' : 'false'}">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; margin-bottom: 6px;">
                  <div style="flex: 1; min-width: 0;">
                    <div style="font-family: monospace; font-weight: 700; font-size: 13px; color: var(--text-main); display: flex; align-items: center; gap: 6px; flex-wrap: wrap; word-break: break-word; overflow-wrap: anywhere; line-height: 1.35;">
                      <span style="word-break: break-word; overflow-wrap: anywhere;">${fieldItem.fieldName}</span>
                      <button type="button" class="odoo-inspector-copy-btn odoo-record-copy-name-btn" data-copy-target="${fieldItem.fieldName}" title="Copiar nombre tecnico" style="flex-shrink: 0;">COPIAR</button>
                    </div>
                    <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px; word-break: break-word; overflow-wrap: anywhere; line-height: 1.35;">${fieldItem.fieldDescription}</div>
                  </div>
                  <div style="display: flex; gap: 4px; flex-wrap: wrap; justify-content: flex-end; flex-shrink: 0;">
                    <span class="odoo-inspector-badge odoo-inspector-badge-core" style="white-space: nowrap;">${fieldItem.technicalType}</span>
                    <span class="odoo-inspector-badge ${fieldItem.isStored ? 'odoo-inspector-badge-core' : 'odoo-inspector-badge-custom'}" style="white-space: nowrap;">${fieldItem.isStored ? 'STORE' : 'COMPUTE'}</span>
                    ${fieldItem.isReadonly ? `<span class="odoo-inspector-badge odoo-inspector-badge-custom" style="white-space: nowrap;">READONLY</span>` : ''}
                    ${fieldItem.isRequired ? `<span class="odoo-inspector-badge odoo-inspector-badge-enterprise" style="white-space: nowrap;">REQUIRED</span>` : ''}
                  </div>
                </div>

                ${fieldItem.hasDomain ? `
                  <div style="margin-top: 8px; margin-bottom: 8px;">
                    <div class="odoo-inspector-prop-label" style="display: flex; justify-content: space-between; align-items: center;">
                      <span>DOMINIO DEL CAMPO (domain)</span>
                      <button type="button" class="odoo-inspector-copy-btn odoo-record-copy-domain-btn" data-copy-target="${InspectorUiRenderer.escapeHtmlEntities(fieldItem.domainExpression)}">COPIAR DOMINIO</button>
                    </div>
                    <div style="background: rgba(59, 130, 246, 0.08); border-left: 3px solid #3b82f6; border-radius: 4px; padding: 6px 10px; font-family: monospace; font-size: 11px; color: var(--text-main); word-break: break-all; margin-top: 3px;">
                      ${InspectorUiRenderer.escapeHtmlEntities(fieldItem.domainExpression)}
                    </div>
                  </div>
                ` : ''}

                <div style="margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--border-color);">
                  <div class="odoo-inspector-prop-label">VALOR ACTUAL EN VIVO</div>
                  <div style="font-family: monospace; font-size: 12px; color: ${fieldItem.isEmpty ? 'var(--text-muted)' : 'var(--text-main)'}; font-weight: ${fieldItem.isEmpty ? 'normal' : '600'}; word-break: break-word; line-height: 1.4; margin-top: 5px; margin-bottom: 8px; padding: 6px 10px; background: rgba(0, 0, 0, 0.12); border-radius: 4px; border: 1px solid var(--border-color);">
                    ${InspectorUiRenderer.escapeHtmlEntities(fieldItem.displayValue)}
                  </div>
                  ${(!fieldItem.isEmpty || (fieldItem.technicalType === "many2one" && Array.isArray(fieldItem.rawValue) && fieldItem.rawValue[0]) || ((fieldItem.technicalType === "one2many" || fieldItem.technicalType === "many2many") && fieldItem.childRecordIds.length > 0)) ? `
                    <div style="display: flex; flex-direction: column; gap: 6px; margin-top: 6px;">
                      ${!fieldItem.isEmpty ? `
                        <button type="button" class="odoo-inspector-copy-btn odoo-record-copy-val-btn" data-copy-target="${InspectorUiRenderer.escapeHtmlEntities(fieldItem.displayValue)}" style="width: 100%; text-align: center; justify-content: center; padding: 6px 10px; font-size: 11px;">
                          COPIAR VALOR
                        </button>
                      ` : ''}
                      ${fieldItem.technicalType === "many2one" && Array.isArray(fieldItem.rawValue) && fieldItem.rawValue[0] ? `
                        <button type="button" class="odoo-inspector-btn odoo-record-inspect-m2o-btn" data-target-model="${fieldItem.relationModel}" data-target-id="${fieldItem.rawValue[0]}" style="width: 100%; font-size: 11px; padding: 6px 10px; text-align: center; justify-content: center; font-weight: 700;">
                          INSPECCIONAR [${fieldItem.relationModel} #${fieldItem.rawValue[0]}]
                        </button>
                      ` : ''}
                      ${(fieldItem.technicalType === "one2many" || fieldItem.technicalType === "many2many") && fieldItem.childRecordIds.length > 0 ? `
                        <button type="button" class="odoo-inspector-btn odoo-record-open-modal-table-btn" data-child-model="${fieldItem.relationModel}" data-child-label="${InspectorUiRenderer.escapeHtmlEntities(fieldItem.fieldDescription)}" data-field-index="${fieldIndexNumber}" style="width: 100%; font-size: 11px; padding: 6px 10px; font-weight: 700; text-align: center; justify-content: center; background: var(--odoo-brand-purple, #714B67); color: #ffffff;">
                          TABLA COMPLETA
                        </button>
                        <button type="button" class="odoo-inspector-btn odoo-record-expand-children-btn" data-field-index="${fieldIndexNumber}" style="width: 100%; font-size: 11px; padding: 6px 10px; text-align: center; justify-content: center;">
                          DESGLOSAR REGISTROS (${fieldItem.childRecordIds.length})
                        </button>
                      ` : ''}
                    </div>
                  ` : ''}
                </div>

                ${(fieldItem.technicalType === "one2many" || fieldItem.technicalType === "many2many") && fieldItem.childRecordIds.length > 0 ? `
                  <div class="odoo-record-child-accordion" id="odoo-record-child-accordion-${fieldIndexNumber}" style="display: none; margin-top: 10px; padding-top: 8px; border-top: 1px dashed var(--border-color);">
                    <div class="odoo-inspector-prop-label" style="margin-bottom: 6px;">
                      REGISTROS RELACIONADOS (${(fieldItem.technicalType || 'one2many').toUpperCase()}) EN [${fieldItem.relationModel}] (${fieldItem.childRecordIds.length})
                    </div>
                    <div class="odoo-record-children-list-container" id="odoo-record-children-list-${fieldIndexNumber}" style="display: flex; flex-direction: column; gap: 4px;">
                      <div style="font-size: 11px; color: var(--text-muted);">Cargando registros relacionados...</div>
                    </div>
                  </div>
                ` : ''}

                <div style="display: flex; justify-content: flex-end; margin-top: 8px;">
                  <button type="button" class="odoo-record-inspect-field-btn" data-field-name="${fieldItem.fieldName}" data-model-name="${activeRecordState.modelName}" style="background: none; border: none; font-size: 10px; color: var(--brand-purple); cursor: pointer; text-decoration: underline; padding: 0;">
                    Ver Arquitectura del Campo ->
                  </button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;

    document.getElementById("odoo-copy-xml-identifier-btn")?.addEventListener("click", (clickEvent) => {
      const copyButton = clickEvent.currentTarget;
      const targetText = copyButton.getAttribute("data-copy-target");
      InspectorUiRenderer.copyTextToClipboard(targetText, copyButton);
    });

    document.getElementById("odoo-record-reload-data-btn")?.addEventListener("click", () => {
      if (typeof onRefreshRecordCallback === "function") {
        onRefreshRecordCallback();
      }
    });

    viewportContainer.querySelectorAll(".odoo-record-breadcrumb-btn").forEach((breadcrumbButton) => {
      breadcrumbButton.addEventListener("click", () => {
        const targetBreadcrumbIndex = Number(breadcrumbButton.getAttribute("data-breadcrumb-index"));
        if (typeof onBreadcrumbNavigateCallback === "function") {
          onBreadcrumbNavigateCallback(targetBreadcrumbIndex);
        }
      });
    });

    document.getElementById("odoo-record-back-history-btn")?.addEventListener("click", () => {
      if (typeof onBreadcrumbNavigateCallback === "function" && navigationBreadcrumbs.length > 0) {
        onBreadcrumbNavigateCallback(navigationBreadcrumbs.length - 1);
      }
    });

    viewportContainer.querySelectorAll(".odoo-parent-val-toggle-btn").forEach((toggleButton) => {
      toggleButton.addEventListener("click", () => {
        const parentIndexString = toggleButton.getAttribute("data-parent-index");
        const collapsedElement = document.getElementById(`odoo-parent-val-collapsed-${parentIndexString}`);
        const expandedElement = document.getElementById(`odoo-parent-val-expanded-${parentIndexString}`);
        if (collapsedElement && expandedElement) {
          if (collapsedElement.style.display !== "none") {
            collapsedElement.style.display = "none";
            expandedElement.style.display = "block";
          } else {
            collapsedElement.style.display = "block";
            expandedElement.style.display = "none";
          }
        }
      });
    });

    viewportContainer.querySelectorAll(".odoo-record-copy-name-btn, .odoo-record-copy-domain-btn, .odoo-record-copy-val-btn").forEach((copyButton) => {
      copyButton.addEventListener("click", (clickEvent) => {
        const buttonElement = clickEvent.currentTarget;
        const targetCopyText = buttonElement.getAttribute("data-copy-target");
        InspectorUiRenderer.copyTextToClipboard(targetCopyText, buttonElement);
      });
    });

    viewportContainer.querySelectorAll(".odoo-record-inspect-m2o-btn").forEach((inspectButton) => {
      inspectButton.addEventListener("click", () => {
        const targetModelName = inspectButton.getAttribute("data-target-model");
        const targetRecordId = Number(inspectButton.getAttribute("data-target-id"));
        if (targetModelName && targetRecordId && typeof onSelectRecordCallback === "function") {
          onSelectRecordCallback(targetModelName, targetRecordId);
        }
      });
    });

    viewportContainer.querySelectorAll(".odoo-record-inspect-field-btn").forEach((inspectFieldButton) => {
      inspectFieldButton.addEventListener("click", () => {
        const targetFieldName = inspectFieldButton.getAttribute("data-field-name");
        const targetModelName = inspectFieldButton.getAttribute("data-model-name");
        if (targetFieldName && typeof onSelectFieldCallback === "function") {
          onSelectFieldCallback(targetFieldName, targetModelName);
        }
      });
    });

    viewportContainer.querySelectorAll(".odoo-open-child-table-wizard-btn, .odoo-record-open-modal-table-btn").forEach((openTableButton) => {
      openTableButton.addEventListener("click", async () => {
        const childModelName = openTableButton.getAttribute("data-child-model");
        const childLabel = openTableButton.getAttribute("data-child-label") || childModelName;
        const fieldName = openTableButton.getAttribute("data-child-field-name");

        let targetChildIds = [];
        if (fieldName) {
          const matchingField = fieldsList.find((fieldCandidate) => fieldCandidate.fieldName === fieldName);
          if (matchingField && Array.isArray(matchingField.childRecordIds)) {
            targetChildIds = matchingField.childRecordIds;
          }
        }
        if (targetChildIds.length === 0) {
          const targetFieldIndex = openTableButton.getAttribute("data-field-index");
          if (targetFieldIndex !== null && targetFieldIndex !== undefined) {
            const matchingField = fieldsList[Number(targetFieldIndex)];
            if (matchingField && Array.isArray(matchingField.childRecordIds)) {
              targetChildIds = matchingField.childRecordIds;
            }
          }
        }

        if (childModelName && targetChildIds.length > 0 && typeof onFetchChildRecordsCallback === "function") {
          const originalButtonHtml = openTableButton.innerHTML;
          openTableButton.textContent = "CARGANDO TODAS LAS COLUMNAS...";
          openTableButton.disabled = true;

          try {
            const childRecordsResponse = await onFetchChildRecordsCallback(childModelName, targetChildIds);
            InspectorUiRenderer.openChildRecordsTableModal(childModelName, childLabel, childRecordsResponse, onSelectRecordCallback);
          } finally {
            openTableButton.innerHTML = originalButtonHtml;
            openTableButton.disabled = false;
          }
        }
      });
    });

    viewportContainer.querySelectorAll(".odoo-record-expand-children-btn").forEach((expandButton) => {
      expandButton.addEventListener("click", async () => {
        const targetFieldIndex = Number(expandButton.getAttribute("data-field-index"));
        const targetFieldItem = fieldsList[targetFieldIndex];
        const accordionElement = document.getElementById(`odoo-record-child-accordion-${targetFieldIndex}`);
        const containerElement = document.getElementById(`odoo-record-children-list-${targetFieldIndex}`);
        if (!accordionElement || !containerElement || !targetFieldItem) {
          return;
        }

        const isCurrentlyOpen = accordionElement.style.display !== "none";
        if (isCurrentlyOpen) {
          accordionElement.style.display = "none";
          expandButton.textContent = `DESGLOSAR REGISTROS (${targetFieldItem.childRecordIds.length})`;
          return;
        }

        accordionElement.style.display = "block";
        expandButton.textContent = "OCULTAR REGISTROS";

        if (typeof onFetchChildRecordsCallback === "function") {
          const childRecordsResponse = await onFetchChildRecordsCallback(
            targetFieldItem.relationModel,
            targetFieldItem.childRecordIds
          );

          const childTableColumns = Array.isArray(childRecordsResponse?.columns)
            ? childRecordsResponse.columns
            : [
                { fieldName: "id", label: "ID" },
                { fieldName: "name", label: "Nombre / Descripcion" }
              ];

          const childTableRows = Array.isArray(childRecordsResponse?.records)
            ? childRecordsResponse.records
            : (Array.isArray(childRecordsResponse) ? childRecordsResponse : []);

          if (childTableRows && childTableRows.length > 0) {
            containerElement.innerHTML = `
              <div class="odoo-record-child-table-container" style="overflow-x: auto; max-height: 360px; overflow-y: auto; border: 1px solid var(--border-color); border-radius: 6px; background: var(--bg-primary);">
                <table style="width: 100%; border-collapse: collapse; font-size: 11px; text-align: left;">
                  <thead style="position: sticky; top: 0; background: var(--header-bg); z-index: 2; border-bottom: 2px solid var(--border-color);">
                    <tr>
                      <th style="padding: 6px 8px; color: var(--text-muted); font-size: 10px; font-weight: 700; text-transform: uppercase; white-space: nowrap; width: 60px;">ACCION</th>
                      ${childTableColumns.map((columnItem) => {
                        return `<th style="padding: 6px 8px; color: var(--text-muted); font-size: 10px; font-weight: 700; text-transform: uppercase; white-space: nowrap;">${InspectorUiRenderer.escapeHtmlEntities(columnItem.label)}</th>`;
                      }).join("")}
                    </tr>
                  </thead>
                  <tbody>
                    ${childTableRows.map((rowItem) => {
                      const rowRecordId = rowItem.id;
                      return `
                        <tr style="border-bottom: 1px solid var(--border-color); transition: background 0.15s ease;" onmouseover="this.style.background='var(--card-bg)'" onmouseout="this.style.background='transparent'">
                          <td style="padding: 4px 8px; white-space: nowrap;">
                            <button type="button" class="odoo-inspector-btn odoo-record-child-select-btn" data-child-model="${targetFieldItem.relationModel}" data-child-id="${rowRecordId}" style="font-size: 10px; padding: 2px 6px;">
                              INSPECCIONAR
                            </button>
                          </td>
                          ${childTableColumns.map((columnItem) => {
                            const rawCellText = rowItem[columnItem.fieldName] !== undefined ? String(rowItem[columnItem.fieldName]) : "—";
                            return `<td style="padding: 4px 8px; white-space: nowrap; font-family: monospace; color: var(--text-main); max-width: 200px; overflow: hidden; text-overflow: ellipsis;" title="${InspectorUiRenderer.escapeHtmlEntities(rawCellText)}">${InspectorUiRenderer.escapeHtmlEntities(rawCellText)}</td>`;
                          }).join("")}
                        </tr>
                      `;
                    }).join("")}
                  </tbody>
                </table>
              </div>
            `;

            containerElement.querySelectorAll(".odoo-record-child-select-btn").forEach((childSelectBtn) => {
              childSelectBtn.addEventListener("click", () => {
                const childModel = childSelectBtn.getAttribute("data-child-model");
                const childId = Number(childSelectBtn.getAttribute("data-child-id"));
                if (childModel && childId && typeof onSelectRecordCallback === "function") {
                  onSelectRecordCallback(childModel, childId);
                }
              });
            });
          } else {
            containerElement.innerHTML = `<div style="font-size: 11px; color: var(--text-muted); padding: 8px;">No se pudieron leer los registros relacionados.</div>`;
          }
        }
      });
    });

    const searchInput = document.getElementById("odoo-record-fields-search-input");
    const filterCategoryButtons = viewportContainer.querySelectorAll("[data-record-filter-category]");
    const fieldCardsList = viewportContainer.querySelectorAll(".odoo-record-field-row");
    const counterTitle = document.getElementById("odoo-record-fields-counter-title");

    let currentSearchTerm = "";
    let currentFilterCategory = "ALL";

    function applyRecordFieldsFilter() {
      let visibleCount = 0;
      fieldCardsList.forEach((cardElement) => {
        const fieldName = cardElement.getAttribute("data-field-name") || "";
        const fieldLabel = cardElement.getAttribute("data-field-label") || "";
        const fieldValue = cardElement.getAttribute("data-field-value") || "";
        const fieldDomain = cardElement.getAttribute("data-field-domain") || "";
        const hasValue = cardElement.getAttribute("data-has-value") === "true";
        const isRelational = cardElement.getAttribute("data-is-relational") === "true";
        const hasDomain = cardElement.getAttribute("data-has-domain") === "true";
        const isStored = cardElement.getAttribute("data-is-stored") === "true";
        const isComputed = cardElement.getAttribute("data-is-computed") === "true" || !isStored;
        const isReadonly = cardElement.getAttribute("data-is-readonly") === "true";

        let matchesSearch = true;
        if (currentSearchTerm) {
          matchesSearch = fieldName.includes(currentSearchTerm) ||
            fieldLabel.includes(currentSearchTerm) ||
            fieldValue.includes(currentSearchTerm) ||
            fieldDomain.includes(currentSearchTerm);
        }

        let matchesCategory = true;
        if (currentFilterCategory === "WITH_VALUE") {
          matchesCategory = hasValue;
        } else if (currentFilterCategory === "RELATIONAL") {
          matchesCategory = isRelational;
        } else if (currentFilterCategory === "DOMAIN") {
          matchesCategory = hasDomain;
        } else if (currentFilterCategory === "STORED") {
          matchesCategory = isStored;
        } else if (currentFilterCategory === "COMPUTED") {
          matchesCategory = isComputed;
        } else if (currentFilterCategory === "READONLY") {
          matchesCategory = isReadonly;
        }

        if (matchesSearch && matchesCategory) {
          cardElement.style.display = "block";
          visibleCount += 1;
        } else {
          cardElement.style.display = "none";
        }
      });

      if (counterTitle) {
        counterTitle.textContent = `CAMPOS DEL MODELO (${visibleCount} de ${fieldsList.length})`;
      }
    }

    searchInput?.addEventListener("input", (inputEvent) => {
      currentSearchTerm = inputEvent.target.value.toLowerCase().trim();
      applyRecordFieldsFilter();
    });

    filterCategoryButtons.forEach((categoryButton) => {
      categoryButton.addEventListener("click", () => {
        filterCategoryButtons.forEach((btnCandidate) => btnCandidate.classList.remove("active"));
        categoryButton.classList.add("active");
        currentFilterCategory = categoryButton.getAttribute("data-record-filter-category");
        applyRecordFieldsFilter();
      });
    });
  },

  openInheritedViewDetailModal: (viewDetailDescriptor, onInheritViewCallback) => {
    const existingDetailModal = document.getElementById("odoo-inherited-view-detail-modal");
    if (existingDetailModal) {
      existingDetailModal.remove();
    }

    const inspectorContainer = document.getElementById("odoo-super-inspector-container");
    const isLightThemeActive = Boolean(inspectorContainer?.classList.contains("odoo-theme-light"));
    const dialogBackgroundColor = isLightThemeActive ? "#ffffff" : "#14161e";
    const headerFooterBackgroundColor = isLightThemeActive ? "#f8fafc" : "#1a1d29";
    const bodyBackgroundColor = isLightThemeActive ? "#f8fafc" : "#111317";
    const cardBackgroundColor = isLightThemeActive ? "#ffffff" : "#181a22";
    const snippetBackgroundColor = isLightThemeActive ? "#ffffff" : "#0b0c12";
    const snippetTextColor = isLightThemeActive ? "#0f172a" : "#f1f5f9";
    const borderColor = isLightThemeActive ? "#e2e8f0" : "#2e3448";
    const textColorPrimary = isLightThemeActive ? "#111827" : "#f3f4f6";
    const textColorMuted = isLightThemeActive ? "#4b5563" : "#9ca3af";

    const viewIdValue = viewDetailDescriptor?.id || "-";
    const viewNameValue = viewDetailDescriptor?.name || "Vista heredada";
    const viewModelValue = viewDetailDescriptor?.modelName || viewDetailDescriptor?.model || "-";
    const viewTypeValue = viewDetailDescriptor?.type || viewDetailDescriptor?.viewType || "-";
    const viewModeValue = viewDetailDescriptor?.mode || "extension";
    const viewPriorityValue = viewDetailDescriptor?.priority ?? 16;
    const isViewActive = viewDetailDescriptor?.active !== false;
    const viewModuleValue = viewDetailDescriptor?.moduleName || "custom";
    const viewXmlIdValue = viewDetailDescriptor?.xmlIdentifier || viewDetailDescriptor?.xmlId || viewDetailDescriptor?.key || "-";
    const rawArchitectureXml = viewDetailDescriptor?.architectureXmlSnippet || viewDetailDescriptor?.arch_base || viewDetailDescriptor?.arch_db || "";
    const escapedArchitectureXml = InspectorUiRenderer.escapeHtmlEntities(rawArchitectureXml || "Sin arquitectura XML disponible para esta vista.");

    const detailModalOverlay = document.createElement("div");
    detailModalOverlay.id = "odoo-inherited-view-detail-modal";
    detailModalOverlay.className = "odoo-inspector-modal-backdrop";
    detailModalOverlay.classList.add(isLightThemeActive ? "odoo-theme-light" : "odoo-theme-dark");
    detailModalOverlay.style.cssText = "position: fixed; inset: 0; z-index: 2147483647; background: rgba(10, 11, 16, 0.82); backdrop-filter: blur(8px); display: flex; align-items: center; justify-content: center; padding: 20px; box-sizing: border-box;";

    detailModalOverlay.innerHTML = `
      <div class="odoo-inspector-modal-dialog" style="width: 880px; max-width: 96vw; max-height: 90vh; background: ${dialogBackgroundColor} !important; border: 1px solid ${borderColor} !important; border-top: 4px solid var(--odoo-brand-purple, #714B67) !important; border-radius: 12px; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 24px 64px rgba(0,0,0,0.88); font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
        <div style="padding: 16px 22px; border-bottom: 1px solid ${borderColor}; display: flex; justify-content: space-between; align-items: center; gap: 12px; background: ${headerFooterBackgroundColor};">
          <div style="min-width: 0;">
            <div style="font-size: 15px; font-weight: 800; color: ${textColorPrimary}; word-break: break-word;">
              ${InspectorUiRenderer.escapeHtmlEntities(viewNameValue)}
              <span style="font-size: 11px; font-family: monospace; color: ${textColorMuted}; font-weight: 600; margin-left: 6px;">#${InspectorUiRenderer.escapeHtmlEntities(String(viewIdValue))}</span>
            </div>
            <div style="font-size: 11px; color: ${textColorMuted}; margin-top: 2px;">Detalle completo de vista heredada (ir.ui.view)</div>
          </div>
          <button type="button" id="odoo-inherited-detail-close-x-btn" style="background: none; border: none; font-size: 20px; color: ${textColorMuted}; cursor: pointer; padding: 4px 8px; line-height: 1; flex-shrink: 0;">&#10005;</button>
        </div>

        <div style="flex: 1; overflow-y: auto; padding: 18px 22px; background: ${bodyBackgroundColor};">
          <div style="background: ${cardBackgroundColor}; border: 1px solid ${borderColor}; border-radius: 8px; padding: 14px; margin-bottom: 14px;">
            <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-bottom: 12px;">
              <div>
                <div class="odoo-inspector-prop-label">MODELO</div>
                <div style="font-size: 12px; font-family: monospace; font-weight: 700; color: ${textColorPrimary}; word-break: break-word;">${InspectorUiRenderer.escapeHtmlEntities(viewModelValue)}</div>
              </div>
              <div>
                <div class="odoo-inspector-prop-label">TIPO / MODO</div>
                <div style="font-size: 12px; font-weight: 700; color: var(--odoo-brand-purple, #714B67);">${InspectorUiRenderer.escapeHtmlEntities(viewTypeValue)} / ${InspectorUiRenderer.escapeHtmlEntities(viewModeValue)}</div>
              </div>
              <div>
                <div class="odoo-inspector-prop-label">PRIORIDAD / ESTADO</div>
                <div style="font-size: 12px; font-weight: 700; color: ${textColorPrimary};">
                  ${InspectorUiRenderer.escapeHtmlEntities(String(viewPriorityValue))}
                  <span style="margin-left: 6px; padding: 2px 6px; font-size: 10px; border-radius: 4px; background: ${isViewActive ? 'rgba(16, 185, 129, 0.16)' : 'rgba(239, 68, 68, 0.16)'}; color: ${isViewActive ? '#10b981' : '#ef4444'};">${isViewActive ? 'ACTIVA' : 'INACTIVA'}</span>
                </div>
              </div>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 2fr; gap: 12px;">
              <div>
                <div class="odoo-inspector-prop-label">MODULO</div>
                <div style="font-size: 12px; font-weight: 700; color: ${textColorPrimary}; word-break: break-word;">${InspectorUiRenderer.escapeHtmlEntities(viewModuleValue)}</div>
              </div>
              <div>
                <div class="odoo-inspector-prop-label">XML ID</div>
                <div class="odoo-inspector-path-box" style="background: ${snippetBackgroundColor}; border-color: ${borderColor};">
                  <span style="word-break: break-all;">${InspectorUiRenderer.escapeHtmlEntities(viewXmlIdValue)}</span>
                  <button type="button" class="odoo-inspector-copy-btn" id="odoo-inherited-detail-copy-xmlid-btn">COPIAR XML ID</button>
                </div>
              </div>
            </div>
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
            <div class="odoo-inspector-prop-label" style="margin-bottom: 0;">ARQUITECTURA XML</div>
            <button type="button" class="odoo-inspector-copy-btn" id="odoo-inherited-detail-copy-xml-btn">COPIAR XML</button>
          </div>
          <div class="odoo-inspector-code-block-wrapper" style="background: ${snippetBackgroundColor}; border-radius: 6px;">
            <pre class="odoo-inspector-code-snippet" style="max-height: 360px; overflow: auto; margin: 0; background: ${snippetBackgroundColor} !important; color: ${snippetTextColor} !important; border-color: ${borderColor} !important;"><code>${escapedArchitectureXml}</code></pre>
          </div>
        </div>

        <div style="padding: 14px 22px; border-top: 1px solid ${borderColor}; background: ${headerFooterBackgroundColor}; display: flex; justify-content: flex-end; align-items: center; gap: 10px;">
          ${typeof onInheritViewCallback === "function" ? `
            <button type="button" id="odoo-inherited-detail-inherit-btn" class="odoo-inspector-copy-btn" style="padding: 8px 16px; font-size: 12px; font-weight: 700; background: var(--odoo-brand-purple, #714B67); color: #ffffff; border: none; border-radius: 6px; cursor: pointer;">
              HEREDAR ESTA VISTA
            </button>
          ` : ""}
          <button type="button" id="odoo-inherited-detail-close-btn" class="odoo-inspector-btn" style="padding: 8px 16px; font-size: 12px; font-weight: 700; cursor: pointer;">
            CERRAR (ESC)
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(detailModalOverlay);

    const closeDetailModal = () => {
      document.removeEventListener("keydown", escapeDetailModalHandler, true);
      detailModalOverlay.remove();
    };

    const escapeDetailModalHandler = (keyboardEvent) => {
      if (keyboardEvent.key === "Escape" || keyboardEvent.key === "Esc") {
        keyboardEvent.preventDefault();
        keyboardEvent.stopPropagation();
        closeDetailModal();
      }
    };

    document.addEventListener("keydown", escapeDetailModalHandler, true);

    detailModalOverlay.addEventListener("click", (clickEvent) => {
      if (clickEvent.target === detailModalOverlay) {
        closeDetailModal();
      }
    });

    detailModalOverlay.querySelector("#odoo-inherited-detail-close-x-btn")?.addEventListener("click", closeDetailModal);
    detailModalOverlay.querySelector("#odoo-inherited-detail-close-btn")?.addEventListener("click", closeDetailModal);

    const copyXmlIdButton = detailModalOverlay.querySelector("#odoo-inherited-detail-copy-xmlid-btn");
    copyXmlIdButton?.addEventListener("click", () => {
      InspectorUiRenderer.copyTextToClipboard(viewXmlIdValue, copyXmlIdButton, "COPIADO!");
    });

    const copyXmlButton = detailModalOverlay.querySelector("#odoo-inherited-detail-copy-xml-btn");
    copyXmlButton?.addEventListener("click", () => {
      InspectorUiRenderer.copyTextToClipboard(rawArchitectureXml, copyXmlButton, "XML COPIADO!");
    });

    detailModalOverlay.querySelector("#odoo-inherited-detail-inherit-btn")?.addEventListener("click", () => {
      closeDetailModal();
      if (typeof onInheritViewCallback === "function") {
        onInheritViewCallback(viewDetailDescriptor);
      }
    });
  },

  openCreateInheritedViewModal: (parentViewDescriptor, onCreateInheritedViewCallback, viewActionsContext) => {
    const existingModalElement = document.getElementById("odoo-create-inherited-view-modal-overlay");
    if (existingModalElement) {
      existingModalElement.remove();
    }

    const inspectorContainer = document.getElementById("odoo-super-inspector-container");
    const isLightThemeActive = Boolean(inspectorContainer?.classList.contains("odoo-theme-light"));
    const dialogBackgroundColor = isLightThemeActive ? "#ffffff" : "#14161e";
    const headerFooterBackgroundColor = isLightThemeActive ? "#f8fafc" : "#1a1d29";
    const borderColor = isLightThemeActive ? "#e2e8f0" : "#2e3448";
    const textColorPrimary = isLightThemeActive ? "#111827" : "#f3f4f6";
    const textColorMuted = isLightThemeActive ? "#4b5563" : "#9ca3af";
    const inputBackgroundColor = isLightThemeActive ? "#ffffff" : "#1e212b";
    const optionBackgroundColor = isLightThemeActive ? "#ffffff" : "#181a22";
    const optionTextColor = isLightThemeActive ? "#111827" : "#f1f5f9";
    const readOnlyBackgroundColor = isLightThemeActive ? "rgba(0, 0, 0, 0.05)" : "rgba(255, 255, 255, 0.02)";

    const modalOverlayElement = document.createElement("div");
    modalOverlayElement.id = "odoo-create-inherited-view-modal-overlay";
    modalOverlayElement.className = "odoo-inspector-modal-backdrop";
    modalOverlayElement.classList.add(isLightThemeActive ? "odoo-theme-light" : "odoo-theme-dark");
    modalOverlayElement.style.cssText = "position: fixed; inset: 0; z-index: 2147483644; background: rgba(10, 11, 16, 0.78); backdrop-filter: blur(8px); display: flex; align-items: center; justify-content: center; padding: 20px; box-sizing: border-box;";

    const parentViewId = parentViewDescriptor?.id || null;
    const parentViewName = parentViewDescriptor?.name || "vista.origen";
    const parentViewModel = parentViewDescriptor?.modelName || parentViewDescriptor?.model || "res.config.settings";
    const parentViewType = parentViewDescriptor?.type || parentViewDescriptor?.viewType || "form";
    const parentXmlId = parentViewDescriptor?.xmlIdentifier || parentViewDescriptor?.xmlId || parentViewName;

    const defaultSuggestedViewName = `${parentViewName}.inherit.custom`;
    const defaultStarterXml = `<data>
  <xpath expr="//sheet" position="inside">
    
  </xpath>
</data>`;

    const selectedSecurityGroupIds = new Set();
    let availableSecurityGroupsList = [];
    let modelAccessRightsList = [];
    let inheritedChildrenViewsList = [];
    let currentInheritedPageNumber = 1;
    let inheritedViewsPageSize = 10;

    modalOverlayElement.innerHTML = `
      <div class="odoo-inspector-modal-dialog" style="width: 920px; max-width: 96vw; max-height: 92vh; background: ${dialogBackgroundColor} !important; border: 1px solid ${borderColor} !important; border-top: 4px solid var(--odoo-brand-purple, #714B67) !important; border-radius: 12px; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 24px 64px rgba(0,0,0,0.85); font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
        <div style="padding: 16px 24px; border-bottom: 1px solid ${borderColor}; display: flex; justify-content: space-between; align-items: center; background: ${headerFooterBackgroundColor};">
          <div style="font-size: 17px; font-weight: 800; color: ${textColorPrimary}; letter-spacing: 0.02em;">
            Crear Vistas que heredan de esta
          </div>
          <button type="button" id="odoo-create-view-close-x-btn" style="background: none; border: none; font-size: 20px; color: ${textColorMuted}; cursor: pointer; padding: 4px 8px; line-height: 1;">
            ✕
          </button>
        </div>

        <div style="flex: 1; overflow-y: auto; padding: 20px 24px; background: ${dialogBackgroundColor};">
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px;">
            <div style="display: flex; flex-direction: column; gap: 12px;">
              <div>
                <label style="font-size: 12px; font-weight: 700; color: ${textColorMuted}; display: flex; align-items: center; gap: 4px; margin-bottom: 4px;">
                  Ver tipo <span style="color: var(--odoo-brand-purple, #714B67); cursor: help;" title="Tipo de vista">?</span>
                </label>
                <select id="odoo-create-view-type-select" class="odoo-inspector-search-input" style="width: 100%; box-sizing: border-box; padding: 7px 10px; font-size: 13px; cursor: pointer; background-color: ${inputBackgroundColor} !important; color: ${textColorPrimary} !important; color-scheme: ${isLightThemeActive ? 'light' : 'dark'} !important; border: 1px solid ${borderColor}; border-radius: 6px;">
                  <option value="form" style="background-color: ${optionBackgroundColor} !important; color: ${optionTextColor} !important;" ${parentViewType === 'form' ? 'selected' : ''}>Formulario</option>
                  <option value="tree" style="background-color: ${optionBackgroundColor} !important; color: ${optionTextColor} !important;" ${parentViewType === 'tree' || parentViewType === 'list' ? 'selected' : ''}>Lista / Arbol</option>
                  <option value="kanban" style="background-color: ${optionBackgroundColor} !important; color: ${optionTextColor} !important;" ${parentViewType === 'kanban' ? 'selected' : ''}>Kanban</option>
                  <option value="search" style="background-color: ${optionBackgroundColor} !important; color: ${optionTextColor} !important;" ${parentViewType === 'search' ? 'selected' : ''}>Busqueda</option>
                  <option value="qweb" style="background-color: ${optionBackgroundColor} !important; color: ${optionTextColor} !important;" ${parentViewType === 'qweb' ? 'selected' : ''}>QWeb</option>
                  <option value="pivot" style="background-color: ${optionBackgroundColor} !important; color: ${optionTextColor} !important;" ${parentViewType === 'pivot' ? 'selected' : ''}>Pivote</option>
                  <option value="graph" style="background-color: ${optionBackgroundColor} !important; color: ${optionTextColor} !important;" ${parentViewType === 'graph' ? 'selected' : ''}>Grafico</option>
                </select>
              </div>

              <div>
                <label style="font-size: 12px; font-weight: 700; color: ${textColorMuted}; display: flex; align-items: center; gap: 4px; margin-bottom: 4px;">
                  Ver nombre <span style="color: var(--odoo-brand-purple, #714B67); cursor: help;" title="Nombre tecnico de la vista">?</span>
                </label>
                <input type="text" id="odoo-create-view-name-input" value="${InspectorUiRenderer.escapeHtmlEntities(defaultSuggestedViewName)}" class="odoo-inspector-search-input" style="width: 100%; box-sizing: border-box; padding: 7px 10px; font-size: 13px; background: ${inputBackgroundColor}; color: ${textColorPrimary};" required />
              </div>

              <div>
                <label style="font-size: 12px; font-weight: 700; color: ${textColorMuted}; display: flex; align-items: center; gap: 4px; margin-bottom: 4px;">
                  Clave <span style="color: var(--odoo-brand-purple, #714B67); cursor: help;" title="Clave de identificacion">?</span>
                </label>
                <input type="text" id="odoo-create-view-key-input" placeholder="Opcional..." class="odoo-inspector-search-input" style="width: 100%; box-sizing: border-box; padding: 7px 10px; font-size: 13px; background: ${inputBackgroundColor}; color: ${textColorPrimary};" />
              </div>

              <div>
                <label style="font-size: 12px; font-weight: 700; color: ${textColorMuted}; display: flex; align-items: center; gap: 4px; margin-bottom: 4px;">
                  Visibilidad <span style="color: var(--odoo-brand-purple, #714B67); cursor: help;" title="Visibilidad o grupos">?</span>
                </label>
                <input type="text" id="odoo-create-view-visibility-input" placeholder="Opcional..." class="odoo-inspector-search-input" style="width: 100%; box-sizing: border-box; padding: 7px 10px; font-size: 13px; background: ${inputBackgroundColor}; color: ${textColorPrimary};" />
              </div>

              <div>
                <label style="font-size: 12px; font-weight: 700; color: ${textColorMuted}; display: flex; align-items: center; gap: 4px; margin-bottom: 4px;">
                  Modelo de la vista <span style="color: var(--odoo-brand-purple, #714B67); cursor: help;" title="Modelo ORM">?</span>
                </label>
                <input type="text" id="odoo-create-view-model-input" value="${parentViewModel}" readonly class="odoo-inspector-search-input" style="width: 100%; box-sizing: border-box; padding: 7px 10px; font-size: 13px; background: ${readOnlyBackgroundColor}; font-weight: 700; color: ${textColorPrimary};" />
              </div>

              <div>
                <label style="font-size: 12px; font-weight: 700; color: ${textColorMuted}; display: flex; align-items: center; gap: 4px; margin-bottom: 4px;">
                  Secuencia <span style="color: var(--odoo-brand-purple, #714B67); cursor: help;" title="Prioridad de ejecucion">?</span>
                </label>
                <input type="number" id="odoo-create-view-priority-input" value="16" class="odoo-inspector-search-input" style="width: 100%; box-sizing: border-box; padding: 7px 10px; font-size: 13px; background: ${inputBackgroundColor}; color: ${textColorPrimary};" />
              </div>

              <div style="display: flex; align-items: center; gap: 10px; margin-top: 4px;">
                <label style="font-size: 12px; font-weight: 700; color: ${textColorMuted}; display: flex; align-items: center; gap: 4px;">
                  Activo <span style="color: var(--odoo-brand-purple, #714B67); cursor: help;" title="Estado activo">?</span>
                </label>
                <input type="checkbox" id="odoo-create-view-active-input" checked style="width: 18px; height: 18px; cursor: pointer; accent-color: var(--odoo-brand-purple, #714B67);" />
              </div>
            </div>

            <div style="display: flex; flex-direction: column; gap: 12px;">
              <div>
                <label style="font-size: 12px; font-weight: 700; color: ${textColorMuted}; display: flex; align-items: center; gap: 4px; margin-bottom: 4px;">
                  Vista heredada <span style="color: var(--odoo-brand-purple, #714B67); cursor: help;" title="Vista base / original">?</span>
                </label>
                <input type="text" id="odoo-create-view-inherit-parent-input" value="${InspectorUiRenderer.escapeHtmlEntities(parentXmlId)}" readonly class="odoo-inspector-search-input" style="width: 100%; box-sizing: border-box; padding: 7px 10px; font-size: 13px; background: ${readOnlyBackgroundColor}; font-weight: 700; color: ${textColorPrimary};" />
              </div>

              <div>
                <label style="font-size: 12px; font-weight: 700; color: ${textColorMuted}; display: flex; align-items: center; gap: 4px; margin-bottom: 4px;">
                  Modo de herencia de la vista <span style="color: var(--odoo-brand-purple, #714B67); cursor: help;" title="Modo de herencia">?</span>
                </label>
                <select id="odoo-create-view-mode-select" class="odoo-inspector-search-input" style="width: 100%; box-sizing: border-box; padding: 7px 10px; font-size: 13px; cursor: pointer; background-color: ${inputBackgroundColor} !important; color: ${textColorPrimary} !important; color-scheme: ${isLightThemeActive ? 'light' : 'dark'} !important; border: 1px solid ${borderColor}; border-radius: 6px;">
                  <option value="extension" style="background-color: ${optionBackgroundColor} !important; color: ${optionTextColor} !important;" selected>Vista de extension</option>
                  <option value="primary" style="background-color: ${optionBackgroundColor} !important; color: ${optionTextColor} !important;">Vista primaria</option>
                </select>
              </div>

              <div>
                <label style="font-size: 12px; font-weight: 700; color: ${textColorMuted}; display: flex; align-items: center; gap: 4px; margin-bottom: 4px;">
                  Datos del modelo <span style="color: var(--odoo-brand-purple, #714B67); cursor: help;" title="Datos auxiliares">?</span>
                </label>
                <input type="text" id="odoo-create-view-model-data-input" placeholder="Opcional..." class="odoo-inspector-search-input" style="width: 100%; box-sizing: border-box; padding: 7px 10px; font-size: 13px; background: ${inputBackgroundColor}; color: ${textColorPrimary};" />
              </div>

              <div>
                <label style="font-size: 12px; font-weight: 700; color: ${textColorMuted}; display: flex; align-items: center; gap: 4px; margin-bottom: 4px;">
                  ID externo <span style="color: var(--odoo-brand-purple, #714B67); cursor: help;" title="Identificador unico xml_id">?</span>
                </label>
                <input type="text" id="odoo-create-view-xmlid-input" placeholder="ej: mi_modulo.res_config_settings_view_form_inherit" class="odoo-inspector-search-input" style="width: 100%; box-sizing: border-box; padding: 7px 10px; font-size: 13px; font-family: monospace; background: ${inputBackgroundColor}; color: ${textColorPrimary};" />
              </div>
            </div>
          </div>

          <div style="background: rgba(14, 165, 233, 0.12); border-left: 4px solid #0284c7; padding: 12px 16px; border-radius: 6px; margin-bottom: 14px; font-size: 12px; line-height: 1.5; color: ${textColorPrimary};">
            <div style="font-weight: 700; margin-bottom: 2px;">Tenga en cuenta que no recomendamos editar la arquitectura de una vista estandar, los cambios se sobrescribiran con las actualizaciones del modulo.</div>
            <div>Recomendamos que aplique las modificaciones a las vistas estandar mediante vistas heredadas o personalizaciones con la aplicacion Studio de Odoo.</div>
          </div>

          <div id="odoo-create-view-error-container" style="display: none; background: rgba(239, 68, 68, 0.12); border: 1px solid #ef4444; border-radius: 6px; padding: 10px 14px; margin-bottom: 14px; font-family: 'JetBrains Mono', monospace; font-size: 11px; color: #ef4444; line-height: 1.5; white-space: pre-wrap;"></div>

          <div style="border-bottom: 2px solid ${borderColor}; display: flex; gap: 20px; margin-bottom: 12px;">
            <button type="button" class="odoo-create-view-tab-btn" data-create-tab="architecture" style="padding: 8px 12px; font-size: 13px; font-weight: 700; background: none; border: none; border-bottom: 2px solid var(--odoo-brand-purple, #714B67); color: var(--odoo-brand-purple, #714B67); cursor: pointer; margin-bottom: -2px;">
              Arquitectura
            </button>
            <button type="button" class="odoo-create-view-tab-btn" data-create-tab="access" style="padding: 8px 12px; font-size: 13px; font-weight: 600; background: none; border: none; border-bottom: 2px solid transparent; color: ${textColorMuted}; cursor: pointer; margin-bottom: -2px;">
              Permisos de acceso
            </button>
            <button type="button" class="odoo-create-view-tab-btn" data-create-tab="inherited" style="padding: 8px 12px; font-size: 13px; font-weight: 600; background: none; border: none; border-bottom: 2px solid transparent; color: ${textColorMuted}; cursor: pointer; margin-bottom: -2px;">
              Vistas heredadas
            </button>
          </div>

          <div id="odoo-create-view-tab-content-architecture">
            <div style="position: relative; border: 1px solid ${borderColor}; border-radius: 6px; overflow: hidden; background: var(--code-bg, #0b0c10);">
              <textarea id="odoo-create-view-arch-textarea" rows="12" spellcheck="false" style="width: 100%; box-sizing: border-box; border: none; background: transparent; color: #f3f4f6; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 12px; line-height: 1.5; padding: 12px 16px; resize: vertical; outline: none;">${InspectorUiRenderer.escapeHtmlEntities(defaultStarterXml)}</textarea>
            </div>
          </div>

          <div id="odoo-create-view-tab-content-access" style="display: none; padding-top: 4px;">
            <div style="margin-bottom: 16px; padding: 12px 14px; background: rgba(113, 75, 103, 0.08); border: 1px solid rgba(113, 75, 103, 0.2); border-radius: 8px;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                <div style="font-size: 12px; font-weight: 700; color: ${textColorPrimary}; display: flex; align-items: center; gap: 6px;">
                  <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: var(--odoo-brand-purple, #714B67);"></span>
                  GRUPOS CON ACCESO A ESTA VISTA (groups_id)
                </div>
              </div>
              <div style="font-size: 11px; color: ${textColorMuted}; margin-bottom: 10px; line-height: 1.4;">
                Restringe la visibilidad de esta vista a usuarios que pertenezcan a los grupos seleccionados. Si no se selecciona ningun grupo, la vista sera accesible para todos los usuarios con permiso en el modelo.
              </div>
              <div id="odoo-create-view-assigned-groups-container" style="display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; min-height: 28px;">
                <span style="font-size: 11px; color: ${textColorMuted}; font-style: italic;">Sin restriccion de grupos (Publico para el modelo)</span>
              </div>
              <div style="display: flex; gap: 8px; align-items: center;">
                <select id="odoo-create-view-group-select" class="odoo-inspector-search-input" style="flex: 1; padding: 6px 10px; font-size: 12px; border-radius: 6px; background-color: ${inputBackgroundColor} !important; color: ${textColorPrimary} !important; border: 1px solid ${borderColor};">
                  <option value="">Cargando grupos disponibles...</option>
                </select>
                <button type="button" id="odoo-create-view-add-group-btn" class="odoo-inspector-btn" style="padding: 6px 14px; font-size: 11px; font-weight: 700;">+ Asignar a la Vista</button>
              </div>
            </div>

            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; flex-wrap: wrap; gap: 8px;">
              <div>
                <div style="font-size: 12px; font-weight: 700; color: ${textColorPrimary}; display: flex; align-items: center; gap: 6px;">
                  <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #0284c7;"></span>
                  PERMISOS DE ACCESO AL MODELO (${parentViewModel} - ir.model.access)
                </div>
                <div style="font-size: 11px; color: ${textColorMuted}; margin-top: 2px;">
                  Matriz de permisos ACL (Lectura, Escritura, Creacion, Eliminacion) registradas en Odoo para este modelo.
                </div>
              </div>
              <button type="button" id="odoo-toggle-create-acl-form-btn" class="odoo-inspector-copy-btn" style="padding: 5px 12px; font-size: 11px; font-weight: 700; background: var(--odoo-brand-purple, #714B67); color: #ffffff; border: none; border-radius: 6px; cursor: pointer;">
                + Crear Permiso de Acceso
              </button>
            </div>

            <div id="odoo-create-acl-form-box" style="display: none; padding: 14px; background: rgba(0, 0, 0, 0.25); border: 1px solid var(--odoo-brand-purple, #714B67); border-radius: 8px; margin-bottom: 14px;">
              <div style="font-size: 12px; font-weight: 700; color: ${textColorPrimary}; margin-bottom: 10px;">
                NUEVA REGLA DE ACCESO (ir.model.access)
              </div>
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 10px;">
                <div>
                  <label style="font-size: 11px; font-weight: 700; color: ${textColorMuted}; display: block; margin-bottom: 4px;">Nombre de regla</label>
                  <input type="text" id="odoo-new-acl-name-input" value="access_${parentViewModel.replace(/\./g, '_')}_custom" class="odoo-inspector-search-input" style="width: 100%; box-sizing: border-box; padding: 6px 8px; font-size: 12px; background: ${inputBackgroundColor}; color: ${textColorPrimary}; border: 1px solid ${borderColor}; border-radius: 4px;" />
                </div>
                <div>
                  <label style="font-size: 11px; font-weight: 700; color: ${textColorMuted}; display: block; margin-bottom: 4px;">Grupo de seguridad</label>
                  <select id="odoo-new-acl-group-select" class="odoo-inspector-search-input" style="width: 100%; box-sizing: border-box; padding: 6px 8px; font-size: 12px; background-color: ${inputBackgroundColor} !important; color: ${textColorPrimary} !important; border: 1px solid ${borderColor}; border-radius: 4px;">
                    <option value="">Acceso Global (Todos los usuarios)</option>
                  </select>
                </div>
              </div>
              <div style="display: flex; gap: 16px; align-items: center; margin-bottom: 12px; padding: 8px 12px; background: rgba(255,255,255,0.02); border-radius: 6px; flex-wrap: wrap;">
                <label style="display: flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 700; color: ${textColorPrimary}; cursor: pointer;">
                  <input type="checkbox" id="odoo-new-acl-perm-read" checked style="accent-color: var(--odoo-brand-purple, #714B67);" /> Leer (Read)
                </label>
                <label style="display: flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 700; color: ${textColorPrimary}; cursor: pointer;">
                  <input type="checkbox" id="odoo-new-acl-perm-write" checked style="accent-color: var(--odoo-brand-purple, #714B67);" /> Escribir (Write)
                </label>
                <label style="display: flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 700; color: ${textColorPrimary}; cursor: pointer;">
                  <input type="checkbox" id="odoo-new-acl-perm-create" checked style="accent-color: var(--odoo-brand-purple, #714B67);" /> Crear (Create)
                </label>
                <label style="display: flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 700; color: ${textColorPrimary}; cursor: pointer;">
                  <input type="checkbox" id="odoo-new-acl-perm-unlink" style="accent-color: var(--odoo-brand-purple, #714B67);" /> Eliminar (Unlink)
                </label>
              </div>
              <div id="odoo-create-acl-status-message" style="display: none; font-size: 11px; margin-bottom: 10px; padding: 6px 10px; border-radius: 4px;"></div>
              <div style="display: flex; gap: 8px;">
                <button type="button" id="odoo-save-new-acl-btn" class="odoo-inspector-copy-btn" style="padding: 6px 14px; font-size: 11px; font-weight: 700; background: #059669; color: #ffffff; border: none; border-radius: 4px; cursor: pointer;">Guardar Regla</button>
                <button type="button" id="odoo-cancel-new-acl-btn" class="odoo-inspector-btn" style="padding: 6px 12px; font-size: 11px;">Cancelar</button>
              </div>
            </div>

            <div style="max-height: 240px; overflow-y: auto; border: 1px solid ${borderColor}; border-radius: 6px;">
              <table style="width: 100%; border-collapse: collapse; font-size: 11px; text-align: left;">
                <thead>
                  <tr style="background: rgba(0,0,0,0.2); border-bottom: 1px solid ${borderColor}; color: ${textColorMuted}; position: sticky; top: 0; z-index: 1;">
                    <th style="padding: 6px 10px; font-weight: 700;">NOMBRE DE REGLA</th>
                    <th style="padding: 6px 10px; font-weight: 700;">GRUPO ASOCIADO</th>
                    <th style="padding: 6px 10px; font-weight: 700; text-align: center; width: 45px;">LEER</th>
                    <th style="padding: 6px 10px; font-weight: 700; text-align: center; width: 45px;">ESC</th>
                    <th style="padding: 6px 10px; font-weight: 700; text-align: center; width: 45px;">CRE</th>
                    <th style="padding: 6px 10px; font-weight: 700; text-align: center; width: 45px;">ELI</th>
                  </tr>
                </thead>
                <tbody id="odoo-create-view-access-tbody">
                  <tr>
                    <td colspan="6" style="padding: 16px; text-align: center; color: ${textColorMuted};">Cargando permisos de acceso...</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div id="odoo-create-view-tab-content-inherited" style="display: none; padding-top: 4px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; flex-wrap: wrap; gap: 8px;">
              <div>
                <div style="font-size: 12px; font-weight: 700; color: ${textColorPrimary}; display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                  <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: var(--odoo-brand-purple, #714B67);"></span>
                  VISTAS QUE HEREDAN DE ESTA (${parentViewName})
                  <span id="odoo-inherited-views-total-badge" style="font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 10px; background: rgba(113, 75, 103, 0.2); color: var(--odoo-accent-lilac-soft, #cbd5e1); border: 1px solid rgba(113, 75, 103, 0.45);">0 vistas</span>
                </div>
                <div style="font-size: 11px; color: ${textColorMuted}; margin-top: 2px;">
                  Haz clic en cualquier fila para ver el detalle y el XML completo. Sin limite de registros.
                </div>
              </div>
              <button type="button" id="odoo-inherited-tab-create-another-btn" class="odoo-inspector-copy-btn" style="padding: 5px 12px; font-size: 11px; font-weight: 700; background: var(--odoo-brand-purple, #714B67); color: #ffffff; border: none; border-radius: 6px; cursor: pointer;">
                + Crear Nueva Vista Heredada
              </button>
            </div>
            <div style="overflow-x: auto; border: 1px solid ${borderColor}; border-radius: 6px;">
              <table style="width: 100%; border-collapse: collapse; font-size: 11px; text-align: left; table-layout: auto;">
                <thead>
                  <tr style="border-bottom: 1px solid ${borderColor}; color: ${textColorMuted};">
                    <th style="padding: 8px 10px; font-weight: 700; width: 52px; background: ${headerFooterBackgroundColor}; white-space: nowrap;">ID</th>
                    <th style="padding: 8px 10px; font-weight: 700; min-width: 160px; background: ${headerFooterBackgroundColor};">NOMBRE DE VISTA</th>
                    <th style="padding: 8px 10px; font-weight: 700; width: 62px; background: ${headerFooterBackgroundColor}; white-space: nowrap;">TIPO</th>
                    <th style="padding: 8px 10px; font-weight: 700; width: 76px; background: ${headerFooterBackgroundColor}; white-space: nowrap;">MODO</th>
                    <th style="padding: 8px 10px; font-weight: 700; width: 52px; text-align: center; background: ${headerFooterBackgroundColor}; white-space: nowrap;">PRIOR</th>
                    <th style="padding: 8px 10px; font-weight: 700; width: 58px; text-align: center; background: ${headerFooterBackgroundColor}; white-space: nowrap;">ACTIVO</th>
                    <th style="padding: 8px 10px; font-weight: 700; min-width: 170px; background: ${headerFooterBackgroundColor};">XML ID / MODULO</th>
                    <th style="padding: 8px 10px; font-weight: 700; text-align: right; white-space: nowrap; background: ${headerFooterBackgroundColor};">ACCION</th>
                  </tr>
                </thead>
                <tbody id="odoo-create-view-inherited-tbody">
                  <tr>
                    <td colspan="8" style="padding: 16px; text-align: center; color: ${textColorMuted};">Cargando vistas heredadas...</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div id="odoo-create-view-inherited-pagination" style="display: none; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 10px; padding: 8px 10px; border: 1px solid ${borderColor}; border-radius: 6px; background: ${headerFooterBackgroundColor}; font-size: 11px; color: ${textColorMuted};"></div>
          </div>
        </div>

        <div style="padding: 14px 24px; border-top: 1px solid ${borderColor}; background: ${headerFooterBackgroundColor}; display: flex; justify-content: flex-start; align-items: center; gap: 10px;">
          <button type="button" id="odoo-create-view-save-close-btn" class="odoo-inspector-copy-btn" style="padding: 8px 18px; font-size: 12px; font-weight: 700; background: var(--odoo-brand-purple, #714B67); color: #ffffff; border: none; border-radius: 6px; cursor: pointer;">
            Guardar y cerrar
          </button>
          <button type="button" id="odoo-create-view-save-new-btn" class="odoo-inspector-copy-btn" style="padding: 8px 18px; font-size: 12px; font-weight: 700; background: #4b5563; color: #ffffff; border: none; border-radius: 6px; cursor: pointer;">
            Guardar y crear nuevo
          </button>
          <button type="button" id="odoo-create-view-discard-btn" class="odoo-inspector-btn" style="padding: 8px 16px; font-size: 12px;">
            Descartar
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(modalOverlayElement);

    const closeModal = () => {
      document.removeEventListener("keydown", escapeModalHandler);
      modalOverlayElement.remove();
    };

    const escapeModalHandler = (keyboardEvent) => {
      if (keyboardEvent.key === "Escape" || keyboardEvent.key === "Esc") {
        if (document.getElementById("odoo-inherited-view-detail-modal")) {
          return;
        }
        keyboardEvent.stopPropagation();
        closeModal();
      }
    };

    document.addEventListener("keydown", escapeModalHandler);

    modalOverlayElement.querySelector("#odoo-create-view-close-x-btn")?.addEventListener("click", closeModal);
    modalOverlayElement.querySelector("#odoo-create-view-discard-btn")?.addEventListener("click", closeModal);

    modalOverlayElement.addEventListener("click", (clickEvent) => {
      if (clickEvent.target === modalOverlayElement) {
        closeModal();
      }
    });

    const errorContainer = modalOverlayElement.querySelector("#odoo-create-view-error-container");
    const nameInputElement = modalOverlayElement.querySelector("#odoo-create-view-name-input");
    const typeSelectElement = modalOverlayElement.querySelector("#odoo-create-view-type-select");
    const keyInputElement = modalOverlayElement.querySelector("#odoo-create-view-key-input");
    const modelInputElement = modalOverlayElement.querySelector("#odoo-create-view-model-input");
    const priorityInputElement = modalOverlayElement.querySelector("#odoo-create-view-priority-input");
    const activeCheckboxElement = modalOverlayElement.querySelector("#odoo-create-view-active-input");
    const modeSelectElement = modalOverlayElement.querySelector("#odoo-create-view-mode-select");
    const xmlIdInputElement = modalOverlayElement.querySelector("#odoo-create-view-xmlid-input");
    const archTextareaElement = modalOverlayElement.querySelector("#odoo-create-view-arch-textarea");

    const renderAssignedGroupsBadges = () => {
      const assignedContainer = modalOverlayElement.querySelector("#odoo-create-view-assigned-groups-container");
      if (!assignedContainer) {
        return;
      }
      if (selectedSecurityGroupIds.size === 0) {
        assignedContainer.innerHTML = `<span style="font-size: 11px; color: ${textColorMuted}; font-style: italic;">Sin restriccion de grupos (Publico para el modelo)</span>`;
        return;
      }
      assignedContainer.innerHTML = Array.from(selectedSecurityGroupIds).map((groupIdNumber) => {
        const matchedGroup = availableSecurityGroupsList.find((candidateGroup) => candidateGroup.id === groupIdNumber);
        const groupDisplayLabel = matchedGroup ? (matchedGroup.full_name || matchedGroup.name) : `Grupo #${groupIdNumber}`;
        return `
          <span style="display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px; font-size: 11px; font-weight: 700; background: rgba(113, 75, 103, 0.2); color: var(--odoo-brand-purple, #714B67); border: 1px solid var(--odoo-brand-purple, #714B67); border-radius: 4px;">
            ${InspectorUiRenderer.escapeHtmlEntities(groupDisplayLabel)}
            <button type="button" class="odoo-remove-group-btn" data-remove-group-id="${groupIdNumber}" style="background: none; border: none; color: inherit; cursor: pointer; padding: 0 2px; font-size: 12px; font-weight: 700; line-height: 1;">✕</button>
          </span>
        `;
      }).join("");

      assignedContainer.querySelectorAll(".odoo-remove-group-btn").forEach((removeBtn) => {
        removeBtn.addEventListener("click", () => {
          const idToRemove = Number(removeBtn.getAttribute("data-remove-group-id"));
          selectedSecurityGroupIds.delete(idToRemove);
          renderAssignedGroupsBadges();
        });
      });
    };

    const renderAccessRightsTable = () => {
      const accessTbody = modalOverlayElement.querySelector("#odoo-create-view-access-tbody");
      if (!accessTbody) {
        return;
      }
      if (modelAccessRightsList.length === 0) {
        accessTbody.innerHTML = `<tr><td colspan="6" style="padding: 16px; text-align: center; color: ${textColorMuted};">No se registraron reglas ir.model.access explicitas para este modelo.</td></tr>`;
        return;
      }
      accessTbody.innerHTML = modelAccessRightsList.map((accessRecord) => {
        const groupLabel = Array.isArray(accessRecord.group_id) ? accessRecord.group_id[1] : (accessRecord.group_id ? String(accessRecord.group_id) : "Acceso Global (Todos)");
        const renderBadge = (permValue) => permValue 
          ? `<span style="display: inline-block; padding: 2px 6px; font-size: 10px; font-weight: 700; background: rgba(16, 185, 129, 0.15); color: #10b981; border-radius: 3px;">SI</span>`
          : `<span style="display: inline-block; padding: 2px 6px; font-size: 10px; font-weight: 700; background: rgba(239, 68, 68, 0.15); color: #ef4444; border-radius: 3px;">NO</span>`;
        return `
          <tr style="border-bottom: 1px solid ${borderColor};">
            <td style="padding: 6px 10px; font-family: monospace; font-weight: 700; color: ${textColorPrimary};">${InspectorUiRenderer.escapeHtmlEntities(accessRecord.name)}</td>
            <td style="padding: 6px 10px; color: ${textColorPrimary};">${InspectorUiRenderer.escapeHtmlEntities(groupLabel)}</td>
            <td style="padding: 6px 10px; text-align: center;">${renderBadge(accessRecord.perm_read)}</td>
            <td style="padding: 6px 10px; text-align: center;">${renderBadge(accessRecord.perm_write)}</td>
            <td style="padding: 6px 10px; text-align: center;">${renderBadge(accessRecord.perm_create)}</td>
            <td style="padding: 6px 10px; text-align: center;">${renderBadge(accessRecord.perm_unlink)}</td>
          </tr>
        `;
      }).join("");
    };

    const openChildViewInheritanceForm = (selectedChildView) => {
      if (!selectedChildView) {
        return;
      }
      closeModal();
      InspectorUiRenderer.openCreateInheritedViewModal({
        id: selectedChildView.id,
        name: selectedChildView.name,
        modelName: selectedChildView.modelName || parentViewModel,
        type: selectedChildView.type || parentViewType,
        xmlIdentifier: selectedChildView.xmlIdentifier || selectedChildView.name
      }, onCreateInheritedViewCallback, viewActionsContext);
    };

    const renderInheritedViewsTable = () => {
      const inheritedTbody = modalOverlayElement.querySelector("#odoo-create-view-inherited-tbody");
      const totalBadgeElement = modalOverlayElement.querySelector("#odoo-inherited-views-total-badge");
      const paginationBarElement = modalOverlayElement.querySelector("#odoo-create-view-inherited-pagination");
      if (!inheritedTbody) {
        return;
      }

      const totalViewsCount = inheritedChildrenViewsList.length;
      if (totalBadgeElement) {
        totalBadgeElement.textContent = `${totalViewsCount} ${totalViewsCount === 1 ? "vista" : "vistas"}`;
      }

      if (totalViewsCount === 0) {
        inheritedTbody.innerHTML = `<tr><td colspan="8" style="padding: 16px; text-align: center; color: ${textColorMuted};">Actualmente ninguna otra vista hereda de esta. Haz clic en "+ Crear Nueva Vista Heredada" para crear una.</td></tr>`;
        if (paginationBarElement) {
          paginationBarElement.style.display = "none";
          paginationBarElement.innerHTML = "";
        }
        return;
      }

      const totalPagesCount = Math.max(1, Math.ceil(totalViewsCount / inheritedViewsPageSize));
      if (currentInheritedPageNumber > totalPagesCount) {
        currentInheritedPageNumber = totalPagesCount;
      }
      if (currentInheritedPageNumber < 1) {
        currentInheritedPageNumber = 1;
      }

      const pageStartIndex = (currentInheritedPageNumber - 1) * inheritedViewsPageSize;
      const pageEndIndex = Math.min(pageStartIndex + inheritedViewsPageSize, totalViewsCount);
      const visibleChildrenSlice = inheritedChildrenViewsList.slice(pageStartIndex, pageEndIndex);

      inheritedTbody.innerHTML = visibleChildrenSlice.map((childViewItem, sliceOffsetIndex) => {
        const globalChildIndex = pageStartIndex + sliceOffsetIndex;
        const xmlOrModuleLabel = childViewItem.xmlIdentifier || childViewItem.moduleName || "-";
        return `
          <tr class="odoo-inherited-view-row" data-child-index="${globalChildIndex}" style="border-bottom: 1px solid ${borderColor};" title="Haz clic para ver el detalle y el XML">
            <td style="padding: 7px 10px; font-family: monospace; color: ${textColorMuted}; white-space: nowrap;">${childViewItem.id}</td>
            <td style="padding: 7px 10px; font-weight: 700; color: ${textColorPrimary}; word-break: break-word;">${InspectorUiRenderer.escapeHtmlEntities(childViewItem.name)}</td>
            <td style="padding: 7px 10px; font-family: monospace; color: var(--odoo-brand-purple, #714B67); white-space: nowrap;">${InspectorUiRenderer.escapeHtmlEntities(childViewItem.type || "-")}</td>
            <td style="padding: 7px 10px; color: ${textColorMuted}; white-space: nowrap;">${InspectorUiRenderer.escapeHtmlEntities(childViewItem.mode || "extension")}</td>
            <td style="padding: 7px 10px; text-align: center; color: ${textColorMuted}; white-space: nowrap;">${childViewItem.priority ?? 16}</td>
            <td style="padding: 7px 10px; text-align: center; white-space: nowrap;">${childViewItem.active !== false ? '<span style="color: #10b981; font-weight: 700;">SI</span>' : '<span style="color: #ef4444; font-weight: 700;">NO</span>'}</td>
            <td style="padding: 7px 10px; font-family: monospace; color: ${textColorMuted}; font-size: 10px; word-break: break-word;">${InspectorUiRenderer.escapeHtmlEntities(xmlOrModuleLabel)}</td>
            <td style="padding: 7px 10px; text-align: right; white-space: nowrap;">
              <div style="display: inline-flex; align-items: center; gap: 5px;">
                <button type="button" class="odoo-inspector-btn odoo-view-child-detail-btn" data-child-index="${globalChildIndex}" style="padding: 2px 7px; font-size: 9.5px; font-weight: 700; cursor: pointer;">
                  VER
                </button>
                <button type="button" class="odoo-inspector-copy-btn odoo-chain-inherit-btn" data-child-index="${globalChildIndex}" style="padding: 2px 7px; font-size: 9.5px; font-weight: 700; background: var(--odoo-brand-purple, #714B67); color: #ffffff; border: none; border-radius: 4px; cursor: pointer;">
                  HEREDAR
                </button>
              </div>
            </td>
          </tr>
        `;
      }).join("");

      const openChildDetailByIndex = (targetChildIndex) => {
        const selectedChildView = inheritedChildrenViewsList[targetChildIndex];
        if (!selectedChildView) {
          return;
        }
        InspectorUiRenderer.openInheritedViewDetailModal(selectedChildView, openChildViewInheritanceForm);
      };

      inheritedTbody.querySelectorAll(".odoo-inherited-view-row").forEach((rowElement) => {
        rowElement.addEventListener("click", () => {
          const targetChildIndex = Number(rowElement.getAttribute("data-child-index"));
          openChildDetailByIndex(targetChildIndex);
        });
      });

      inheritedTbody.querySelectorAll(".odoo-view-child-detail-btn").forEach((viewDetailButton) => {
        viewDetailButton.addEventListener("click", (clickEvent) => {
          clickEvent.stopPropagation();
          const targetChildIndex = Number(viewDetailButton.getAttribute("data-child-index"));
          openChildDetailByIndex(targetChildIndex);
        });
      });

      inheritedTbody.querySelectorAll(".odoo-chain-inherit-btn").forEach((chainBtn) => {
        chainBtn.addEventListener("click", (clickEvent) => {
          clickEvent.stopPropagation();
          const targetChildIndex = Number(chainBtn.getAttribute("data-child-index"));
          openChildViewInheritanceForm(inheritedChildrenViewsList[targetChildIndex]);
        });
      });

      if (!paginationBarElement) {
        return;
      }

      paginationBarElement.style.display = "flex";
      paginationBarElement.innerHTML = `
        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
          <span>Mostrando <strong style="color: ${textColorPrimary};">${pageStartIndex + 1}-${pageEndIndex}</strong> de <strong style="color: ${textColorPrimary};">${totalViewsCount}</strong></span>
          <select id="odoo-inherited-page-size-select" style="padding: 3px 6px; font-size: 11px; background: ${inputBackgroundColor}; color: ${textColorPrimary}; border: 1px solid ${borderColor}; border-radius: 4px; cursor: pointer;">
            <option value="10" ${inheritedViewsPageSize === 10 ? "selected" : ""}>10 / pag</option>
            <option value="25" ${inheritedViewsPageSize === 25 ? "selected" : ""}>25 / pag</option>
            <option value="50" ${inheritedViewsPageSize === 50 ? "selected" : ""}>50 / pag</option>
            <option value="100" ${inheritedViewsPageSize === 100 ? "selected" : ""}>100 / pag</option>
          </select>
        </div>
        <div style="display: flex; align-items: center; gap: 4px;">
          <button type="button" class="odoo-inspector-btn" id="odoo-inherited-page-first" ${currentInheritedPageNumber <= 1 ? "disabled" : ""} style="padding: 3px 8px; font-size: 11px; cursor: pointer;">&laquo;</button>
          <button type="button" class="odoo-inspector-btn" id="odoo-inherited-page-prev" ${currentInheritedPageNumber <= 1 ? "disabled" : ""} style="padding: 3px 8px; font-size: 11px; cursor: pointer;">Anterior</button>
          <span style="padding: 0 6px; font-weight: 700; color: ${textColorPrimary};">Pagina ${currentInheritedPageNumber} / ${totalPagesCount}</span>
          <button type="button" class="odoo-inspector-btn" id="odoo-inherited-page-next" ${currentInheritedPageNumber >= totalPagesCount ? "disabled" : ""} style="padding: 3px 8px; font-size: 11px; cursor: pointer;">Siguiente</button>
          <button type="button" class="odoo-inspector-btn" id="odoo-inherited-page-last" ${currentInheritedPageNumber >= totalPagesCount ? "disabled" : ""} style="padding: 3px 8px; font-size: 11px; cursor: pointer;">&raquo;</button>
        </div>
      `;

      paginationBarElement.querySelector("#odoo-inherited-page-size-select")?.addEventListener("change", (changeEvent) => {
        inheritedViewsPageSize = Number(changeEvent.target.value) || 10;
        currentInheritedPageNumber = 1;
        renderInheritedViewsTable();
      });

      paginationBarElement.querySelector("#odoo-inherited-page-first")?.addEventListener("click", () => {
        currentInheritedPageNumber = 1;
        renderInheritedViewsTable();
      });
      paginationBarElement.querySelector("#odoo-inherited-page-prev")?.addEventListener("click", () => {
        currentInheritedPageNumber = Math.max(1, currentInheritedPageNumber - 1);
        renderInheritedViewsTable();
      });
      paginationBarElement.querySelector("#odoo-inherited-page-next")?.addEventListener("click", () => {
        currentInheritedPageNumber = Math.min(totalPagesCount, currentInheritedPageNumber + 1);
        renderInheritedViewsTable();
      });
      paginationBarElement.querySelector("#odoo-inherited-page-last")?.addEventListener("click", () => {
        currentInheritedPageNumber = totalPagesCount;
        renderInheritedViewsTable();
      });
    };

    const loadAccessAndInheritedData = async () => {
      if (!viewActionsContext?.fetchViewAccessAndChildren) {
        return;
      }
      try {
        const accessAndChildrenBundle = await viewActionsContext.fetchViewAccessAndChildren(parentViewId, parentViewModel);
        if (accessAndChildrenBundle) {
          availableSecurityGroupsList = accessAndChildrenBundle.allAvailableSecurityGroups || [];
          modelAccessRightsList = accessAndChildrenBundle.modelAccessRights || [];
          inheritedChildrenViewsList = accessAndChildrenBundle.inheritedChildrenViews || [];

          if (Array.isArray(accessAndChildrenBundle.assignedSecurityGroups)) {
            accessAndChildrenBundle.assignedSecurityGroups.forEach((groupItem) => {
              if (groupItem && groupItem.id) {
                selectedSecurityGroupIds.add(groupItem.id);
              }
            });
            renderAssignedGroupsBadges();
          }

          const groupSelectElement = modalOverlayElement.querySelector("#odoo-create-view-group-select");
          const aclGroupSelectElement = modalOverlayElement.querySelector("#odoo-new-acl-group-select");

          if (groupSelectElement) {
            groupSelectElement.innerHTML = `<option value="">-- Seleccionar grupo de seguridad --</option>` +
              availableSecurityGroupsList.map((groupRecord) => {
                const groupLabel = groupRecord.full_name || groupRecord.name;
                return `<option value="${groupRecord.id}">${InspectorUiRenderer.escapeHtmlEntities(groupLabel)}</option>`;
              }).join("");
          }

          if (aclGroupSelectElement) {
            aclGroupSelectElement.innerHTML = `<option value="">Acceso Global (Todos los usuarios)</option>` +
              availableSecurityGroupsList.map((groupRecord) => {
                const groupLabel = groupRecord.full_name || groupRecord.name;
                return `<option value="${groupRecord.id}">${InspectorUiRenderer.escapeHtmlEntities(groupLabel)}</option>`;
              }).join("");
          }

          renderAccessRightsTable();
          renderInheritedViewsTable();
        }
      } catch (dataFetchError) {
      }
    };

    modalOverlayElement.querySelector("#odoo-create-view-add-group-btn")?.addEventListener("click", () => {
      const groupSelect = modalOverlayElement.querySelector("#odoo-create-view-group-select");
      const selectedValue = groupSelect?.value;
      if (selectedValue) {
        selectedSecurityGroupIds.add(Number(selectedValue));
        renderAssignedGroupsBadges();
      }
    });

    modalOverlayElement.querySelector("#odoo-toggle-create-acl-form-btn")?.addEventListener("click", () => {
      const aclFormBox = modalOverlayElement.querySelector("#odoo-create-acl-form-box");
      if (aclFormBox) {
        aclFormBox.style.display = aclFormBox.style.display === "none" ? "block" : "none";
      }
    });

    modalOverlayElement.querySelector("#odoo-cancel-new-acl-btn")?.addEventListener("click", () => {
      const aclFormBox = modalOverlayElement.querySelector("#odoo-create-acl-form-box");
      if (aclFormBox) {
        aclFormBox.style.display = "none";
      }
    });

    modalOverlayElement.querySelector("#odoo-save-new-acl-btn")?.addEventListener("click", async () => {
      const aclNameInput = modalOverlayElement.querySelector("#odoo-new-acl-name-input");
      const aclGroupSelect = modalOverlayElement.querySelector("#odoo-new-acl-group-select");
      const readCheckbox = modalOverlayElement.querySelector("#odoo-new-acl-perm-read");
      const writeCheckbox = modalOverlayElement.querySelector("#odoo-new-acl-perm-write");
      const createCheckbox = modalOverlayElement.querySelector("#odoo-new-acl-perm-create");
      const unlinkCheckbox = modalOverlayElement.querySelector("#odoo-new-acl-perm-unlink");
      const statusMessage = modalOverlayElement.querySelector("#odoo-create-acl-status-message");

      const accessName = aclNameInput?.value.trim();
      const groupId = aclGroupSelect?.value ? Number(aclGroupSelect.value) : false;
      const permRead = Boolean(readCheckbox?.checked);
      const permWrite = Boolean(writeCheckbox?.checked);
      const permCreate = Boolean(createCheckbox?.checked);
      const permUnlink = Boolean(unlinkCheckbox?.checked);

      if (!accessName) {
        if (statusMessage) {
          statusMessage.style.display = "block";
          statusMessage.style.background = "rgba(239, 68, 68, 0.15)";
          statusMessage.style.color = "#ef4444";
          statusMessage.textContent = "El nombre de la regla es obligatorio.";
        }
        return;
      }

      if (!viewActionsContext?.createModelAccessRight) {
        return;
      }

      const saveBtn = modalOverlayElement.querySelector("#odoo-save-new-acl-btn");
      if (saveBtn) saveBtn.textContent = "Guardando...";

      try {
        const creationOutcome = await viewActionsContext.createModelAccessRight({
          name: accessName,
          modelName: parentViewModel,
          groupId: groupId,
          permRead: permRead,
          permWrite: permWrite,
          permCreate: permCreate,
          permUnlink: permUnlink
        });

        if (saveBtn) saveBtn.textContent = "Guardar Regla";

        if (creationOutcome?.isSuccessful) {
          if (statusMessage) {
            statusMessage.style.display = "block";
            statusMessage.style.background = "rgba(16, 185, 129, 0.15)";
            statusMessage.style.color = "#10b981";
            statusMessage.textContent = `Regla creada exitosamente con ID ${creationOutcome.createdAccessId}.`;
          }
          await loadAccessAndInheritedData();
          setTimeout(() => {
            const aclFormBox = modalOverlayElement.querySelector("#odoo-create-acl-form-box");
            if (aclFormBox) aclFormBox.style.display = "none";
            if (statusMessage) statusMessage.style.display = "none";
          }, 1500);
        } else {
          if (statusMessage) {
            statusMessage.style.display = "block";
            statusMessage.style.background = "rgba(239, 68, 68, 0.15)";
            statusMessage.style.color = "#ef4444";
            statusMessage.textContent = creationOutcome?.errorMessage || "Error al crear la regla de acceso.";
          }
        }
      } catch (aclCreationError) {
        if (saveBtn) saveBtn.textContent = "Guardar Regla";
        if (statusMessage) {
          statusMessage.style.display = "block";
          statusMessage.style.background = "rgba(239, 68, 68, 0.15)";
          statusMessage.style.color = "#ef4444";
          statusMessage.textContent = aclCreationError?.message || "Excepcion al crear la regla.";
        }
      }
    });

    modalOverlayElement.querySelector("#odoo-inherited-tab-create-another-btn")?.addEventListener("click", () => {
      const archTabBtn = modalOverlayElement.querySelector("[data-create-tab='architecture']");
      if (archTabBtn) {
        archTabBtn.click();
      }
      if (nameInputElement) {
        nameInputElement.value = `${parentViewName}.inherit.${Date.now()}`;
        nameInputElement.focus();
      }
    });

    loadAccessAndInheritedData();

    modalOverlayElement.querySelectorAll(".odoo-create-view-tab-btn").forEach((tabBtn) => {
      tabBtn.addEventListener("click", () => {
        const tabIdentifier = tabBtn.getAttribute("data-create-tab");
        modalOverlayElement.querySelectorAll(".odoo-create-view-tab-btn").forEach((otherTabBtn) => {
          otherTabBtn.style.borderBottomColor = "transparent";
          otherTabBtn.style.color = textColorMuted;
        });
        tabBtn.style.borderBottomColor = "var(--odoo-brand-purple, #714B67)";
        tabBtn.style.color = "var(--odoo-brand-purple, #714B67)";

        const archContent = modalOverlayElement.querySelector("#odoo-create-view-tab-content-architecture");
        const accessContent = modalOverlayElement.querySelector("#odoo-create-view-tab-content-access");
        const inheritedContent = modalOverlayElement.querySelector("#odoo-create-view-tab-content-inherited");

        if (archContent) archContent.style.display = tabIdentifier === "architecture" ? "block" : "none";
        if (accessContent) accessContent.style.display = tabIdentifier === "access" ? "block" : "none";
        if (inheritedContent) inheritedContent.style.display = tabIdentifier === "inherited" ? "block" : "none";
      });
    });

    const executeSaveView = async (shouldCloseAfterSave) => {
      const enteredViewName = nameInputElement?.value.trim();
      const enteredModelName = modelInputElement?.value.trim();
      const enteredArchXml = archTextareaElement?.value.trim();

      if (!enteredViewName || !enteredModelName || !enteredArchXml) {
        if (errorContainer) {
          errorContainer.style.display = "block";
          errorContainer.textContent = "El nombre de la vista, el modelo y la arquitectura XML son obligatorios.";
        }
        return;
      }

      if (errorContainer) {
        errorContainer.style.display = "none";
      }

      const savePayload = {
        name: enteredViewName,
        modelName: enteredModelName,
        parentViewId: parentViewId,
        type: typeSelectElement?.value || parentViewType,
        key: keyInputElement?.value.trim() || false,
        priority: parseInt(priorityInputElement?.value, 10) || 16,
        active: Boolean(activeCheckboxElement?.checked),
        mode: modeSelectElement?.value || "extension",
        xmlId: xmlIdInputElement?.value.trim() || null,
        arch: enteredArchXml,
        groupIds: Array.from(selectedSecurityGroupIds)
      };

      const saveCloseBtn = modalOverlayElement.querySelector("#odoo-create-view-save-close-btn");
      const saveNewBtn = modalOverlayElement.querySelector("#odoo-create-view-save-new-btn");
      const originalSaveCloseText = saveCloseBtn?.textContent;
      const originalSaveNewText = saveNewBtn?.textContent;

      if (saveCloseBtn) saveCloseBtn.textContent = "Guardando...";
      if (saveNewBtn) saveNewBtn.textContent = "Guardando...";

      try {
        const creationResult = await onCreateInheritedViewCallback(savePayload);
        if (creationResult?.isSuccessful) {
          if (shouldCloseAfterSave) {
            closeModal();
          } else {
            if (saveCloseBtn) saveCloseBtn.textContent = originalSaveCloseText;
            if (saveNewBtn) saveNewBtn.textContent = originalSaveNewText;
            if (nameInputElement) nameInputElement.value = `${parentViewName}.inherit.${Date.now()}`;
            if (archTextareaElement) archTextareaElement.value = defaultStarterXml;
            if (errorContainer) {
              errorContainer.style.display = "block";
              errorContainer.style.background = "rgba(16, 185, 129, 0.12)";
              errorContainer.style.borderColor = "#10b981";
              errorContainer.style.color = "#10b981";
              errorContainer.textContent = `Vista creada con exito (ID: ${creationResult.createdViewId}). Puedes crear otra a continuacion.`;
            }
            await loadAccessAndInheritedData();
          }
        } else {
          if (saveCloseBtn) saveCloseBtn.textContent = originalSaveCloseText;
          if (saveNewBtn) saveNewBtn.textContent = originalSaveNewText;
          if (errorContainer) {
            errorContainer.style.display = "block";
            errorContainer.style.background = "rgba(239, 68, 68, 0.12)";
            errorContainer.style.borderColor = "#ef4444";
            errorContainer.style.color = "#ef4444";
            errorContainer.textContent = creationResult?.errorMessage || "Error al crear la vista en Odoo.";
            if (creationResult?.errorDetails) {
              errorContainer.textContent += "\n" + (typeof creationResult.errorDetails === "object" ? JSON.stringify(creationResult.errorDetails, null, 2) : String(creationResult.errorDetails));
            }
          }
        }
      } catch (saveException) {
        if (saveCloseBtn) saveCloseBtn.textContent = originalSaveCloseText;
        if (saveNewBtn) saveNewBtn.textContent = originalSaveNewText;
        if (errorContainer) {
          errorContainer.style.display = "block";
          errorContainer.style.background = "rgba(239, 68, 68, 0.12)";
          errorContainer.style.borderColor = "#ef4444";
          errorContainer.style.color = "#ef4444";
          errorContainer.textContent = saveException?.message || "Excepcion al guardar la vista.";
        }
      }
    };

    modalOverlayElement.querySelector("#odoo-create-view-save-close-btn")?.addEventListener("click", () => {
      executeSaveView(true);
    });

    modalOverlayElement.querySelector("#odoo-create-view-save-new-btn")?.addEventListener("click", () => {
      executeSaveView(false);
    });
  },

  renderViewsTab: (viewsData, activeModelName, onCreateInheritedViewCallback, onRefreshViewsCallback, viewActionsContext) => {
    const viewportContainer = document.getElementById("odoo-inspector-content-viewport");
    if (!viewportContainer) {
      return;
    }

    const formattedViewsSummary = ViewsEngine.formatInheritanceTree(viewsData);

    if (!formattedViewsSummary.hasViews) {
      viewportContainer.innerHTML = `
        <div class="odoo-inspector-card">
          <div class="odoo-inspector-prop-label">ARBOL DE VISTAS</div>
          <div class="odoo-inspector-prop-value">${formattedViewsSummary.errorMessage || "No se detectaron vistas activas para el modelo actual."}</div>
        </div>
      `;
      return;
    }

    const rootViewElement = formattedViewsSummary.rootView;
    const inheritedViewsList = formattedViewsSummary.inheritedViews;
    const statistics = formattedViewsSummary.summaryStatistics;
    const guideSummary = ViewsEngine.generateInheritanceInstructionSummary(activeModelName || "modelo.objetivo", rootViewElement);

    viewportContainer.innerHTML = `
      <div class="odoo-inspector-section">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; flex-wrap: wrap; gap: 8px;">
          <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <div class="odoo-inspector-section-title" style="margin-bottom: 0;">RESUMEN DE HERENCIA DE VISTAS</div>
            <button type="button" class="odoo-inspector-btn" id="odoo-views-refresh-btn" style="padding: 3px 8px; font-size: 10px; font-weight: 700; display: inline-flex; align-items: center; gap: 4px;">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="23 4 23 10 17 10"></polyline>
                <polyline points="1 20 1 14 7 14"></polyline>
                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
              </svg>
              ACTUALIZAR
            </button>
            <button type="button" class="odoo-inspector-copy-btn" id="odoo-views-create-inherited-global-btn" style="padding: 4px 10px; font-size: 11px; font-weight: 700; background: var(--odoo-brand-purple, #714B67); color: #ffffff; border: none; border-radius: 5px;">
              + CREAR VISTA HEREDADA
            </button>
          </div>
          <button type="button" class="odoo-views-clear-filter-btn" id="odoo-views-clear-filter-btn" style="display: none;">
            BORRAR FILTRO
          </button>
        </div>
        <div class="odoo-inspector-grid" style="gap: 10px; margin-bottom: 14px;">
          <div class="odoo-view-filter-btn is-active" data-view-filter-type="ALL" title="Mostrar todas las vistas heredadas">
            <div class="odoo-inspector-prop-label">TOTAL VISTAS HEREDADAS</div>
            <div class="odoo-view-filter-value">${statistics.totalInheritedViews}</div>
          </div>
          <div class="odoo-view-filter-btn" data-view-filter-type="STUDIO" title="Filtrar por vistas de Studio">
            <div class="odoo-inspector-prop-label">VISTAS DE STUDIO</div>
            <div class="odoo-view-filter-value">${statistics.studioCount}</div>
          </div>
          <div class="odoo-view-filter-btn" data-view-filter-type="ENTERPRISE" title="Filtrar por vistas Enterprise">
            <div class="odoo-inspector-prop-label">VISTAS ENTERPRISE</div>
            <div class="odoo-view-filter-value">${statistics.enterpriseCount}</div>
          </div>
          <div class="odoo-view-filter-btn" data-view-filter-type="COMMUNITY" title="Filtrar por vistas Community">
            <div class="odoo-inspector-prop-label">VISTAS COMMUNITY</div>
            <div class="odoo-view-filter-value">${statistics.communityCount}</div>
          </div>
        </div>
      </div>

      ${rootViewElement ? `
        <div class="odoo-inspector-section" id="odoo-root-view-section">
          <div class="odoo-inspector-section-title">VISTA RAIZ PRINCIPAL</div>
          <div class="odoo-inspector-card">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; flex-wrap: wrap; gap: 8px;">
              <div style="font-weight: 700; font-size: 13px; color: var(--text-main);">${rootViewElement.name}</div>
              <div style="display: flex; align-items: center; gap: 8px;">
                <button type="button" class="odoo-inspector-copy-btn odoo-view-create-inherit-btn" data-view-target="root" style="padding: 3px 8px; font-size: 10px; font-weight: 700; background: var(--odoo-brand-purple, #714B67); color: #ffffff; border: none; border-radius: 4px;">
                  HEREDAR ESTA VISTA
                </button>
                <span class="odoo-inspector-badge odoo-inspector-badge-core">${rootViewElement.editionCategory}</span>
              </div>
            </div>
            <div class="odoo-inspector-prop-label">SUBMODULO</div>
            <div class="odoo-inspector-prop-value" style="color: var(--text-main); font-weight: 700;">${rootViewElement.moduleName}</div>
            <div class="odoo-inspector-prop-label" style="margin-top: 6px;">IDENTIFICADOR XML (xml_id)</div>
            <div class="odoo-inspector-path-box"><span>${rootViewElement.xmlIdentifier}</span></div>
            <div class="odoo-inspector-prop-label" style="margin-top: 6px;">UBICACION EN REPOSITORIO</div>
            <div class="odoo-inspector-path-box">
              <span>${rootViewElement.relativeRepositoryPath}</span>
              <button type="button" class="odoo-inspector-copy-btn" data-copy-target="${rootViewElement.relativeRepositoryPath}">COPIAR RUTA</button>
            </div>
            ${rootViewElement.architectureXmlSnippet ? `
              <div class="odoo-inspector-prop-label" style="margin-top: 8px;">EXTRACTO ARQUITECTURA XML (RAIZ)</div>
              <div class="odoo-inspector-code-block-wrapper">
                <div style="display: flex; justify-content: flex-end; margin-bottom: 4px;">
                  <button type="button" class="odoo-root-view-copy-xml odoo-inspector-copy-btn" id="odoo-root-view-copy-xml">COPIAR XML</button>
                </div>
                <pre class="odoo-inspector-code-snippet"><code>${InspectorUiRenderer.escapeHtmlEntities(rootViewElement.architectureXmlSnippet)}</code></pre>
              </div>
            ` : ""}
          </div>
        </div>
      ` : ""}

      <div class="odoo-inspector-section" id="odoo-inherited-views-chain-section">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
          <div class="odoo-inspector-section-title" style="margin-bottom: 0;">CADENA CRONOLOGICA DE VISTAS HEREDADAS</div>
          <span class="odoo-views-filter-indicator" id="odoo-views-filter-indicator" style="display: none;"></span>
        </div>
        <div id="odoo-inherited-views-cards-container">
          ${inheritedViewsList.map((inheritedViewItem, sequenceIndex) => {
            const calculatedCategory = inheritedViewItem.isStudioGenerated
              ? "STUDIO"
              : (inheritedViewItem.editionCategory === "ENTERPRISE"
                  ? "ENTERPRISE"
                  : ((inheritedViewItem.editionCategory === "COMMUNITY" || inheritedViewItem.editionCategory === "CORE")
                      ? "COMMUNITY"
                      : inheritedViewItem.editionCategory));

            return `
            <div class="odoo-inspector-card odoo-inherited-view-card" data-view-category="${calculatedCategory}">
              <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 6px; flex-wrap: wrap; gap: 8px;">
                <div>
                  <div style="font-weight: 700; font-size: 12px; color: var(--text-main);">${sequenceIndex + 1}. ${inheritedViewItem.name}</div>
                  <div style="font-size: 10px; color: var(--text-muted);">
                    Prioridad: ${inheritedViewItem.priority} | Submodulo: <strong style="color: var(--text-main);">${inheritedViewItem.moduleName}</strong>
                    ${inheritedViewItem.moduleAuthor ? ` | Autor: ${inheritedViewItem.moduleAuthor}` : ""}
                    ${inheritedViewItem.moduleLicense ? ` (${inheritedViewItem.moduleLicense})` : ""}
                  </div>
                </div>
                <div style="display: flex; align-items: center; gap: 6px;">
                  <button type="button" class="odoo-inspector-btn odoo-view-open-detail-btn" data-inherited-index="${sequenceIndex}" style="padding: 2px 7px; font-size: 9.5px; font-weight: 700; cursor: pointer;">
                    VER
                  </button>
                  <button type="button" class="odoo-inspector-copy-btn odoo-view-create-inherit-btn" data-view-target="inherited" data-inherited-index="${sequenceIndex}" style="padding: 2px 7px; font-size: 9.5px; font-weight: 700; background: var(--odoo-brand-purple, #714B67); color: #ffffff; border: none; border-radius: 4px;">
                    HEREDAR
                  </button>
                  <span class="odoo-inspector-badge ${inheritedViewItem.isStudioGenerated ? 'odoo-inspector-badge-studio' : (inheritedViewItem.editionCategory === 'ENTERPRISE' ? 'odoo-inspector-badge-enterprise' : 'odoo-inspector-badge-core')}">
                    ${inheritedViewItem.isStudioGenerated ? "STUDIO" : inheritedViewItem.editionCategory}
                  </span>
                </div>
              </div>
              <div class="odoo-inspector-prop-label">XML ID</div>
              <div class="odoo-inspector-path-box"><span>${inheritedViewItem.xmlIdentifier}</span></div>
              <div class="odoo-inspector-prop-label" style="margin-top: 6px;">UBICACION EN REPOSITORIO</div>
              <div class="odoo-inspector-path-box">
                <span>${inheritedViewItem.relativeRepositoryPath}</span>
                <button type="button" class="odoo-inspector-copy-btn" data-copy-target="${inheritedViewItem.relativeRepositoryPath}">COPIAR RUTA</button>
              </div>
              ${inheritedViewItem.architectureXmlSnippet ? `
                <div class="odoo-inspector-prop-label" style="margin-top: 8px;">EXTRACTO ARQUITECTURA XML</div>
                <div class="odoo-inspector-code-block-wrapper">
                  <div style="display: flex; justify-content: flex-end; margin-bottom: 4px;">
                    <button type="button" class="odoo-inspector-copy-btn" data-copy-xml-index="${sequenceIndex}">COPIAR XML</button>
                  </div>
                  <pre class="odoo-inspector-code-snippet"><code>${InspectorUiRenderer.escapeHtmlEntities(inheritedViewItem.architectureXmlSnippet)}</code></pre>
                </div>
              ` : ""}
            </div>
            `;
          }).join("")}
          <div id="odoo-views-empty-filter" class="odoo-inspector-card" style="display: none; text-align: center; padding: 22px 16px;">
            <div class="odoo-inspector-prop-label" style="margin-bottom: 6px;">SIN VISTAS EN ESTA CATEGORIA</div>
            <div id="odoo-views-empty-message" style="font-size: 12px; color: var(--text-muted); margin-bottom: 12px;">No se encontraron vistas heredadas registradas para el filtro seleccionado.</div>
            <button type="button" class="odoo-inspector-copy-btn" id="odoo-views-empty-clear-btn" style="margin: 0 auto; display: inline-flex;">BORRAR FILTRO</button>
          </div>
        </div>
        <div id="odoo-main-views-pagination" style="display: none; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 10px; padding: 8px 10px; border: 1px solid var(--border-color); border-radius: 6px; background: var(--card-bg); font-size: 11px; color: var(--text-muted);"></div>
      </div>

      <div class="odoo-inspector-section">
        <div class="odoo-inspector-guide-box">
          <div class="odoo-inspector-guide-header">DONDE EDITAR O CREAR VISTAS EN ODOO</div>
          <div class="odoo-inspector-guide-path">${guideSummary.odooTechnicalMenuPath}</div>
          <div class="odoo-inspector-prop-label">PLANTILLA RECOMENDADA PARA HEREDAR ESTA VISTA EN XML</div>
          <div class="odoo-inspector-code-snippet">${InspectorUiRenderer.escapeHtmlEntities(guideSummary.suggestedXmlSnippet)}</div>
        </div>
      </div>
    `;

    const clearFilterButton = document.getElementById("odoo-views-clear-filter-btn");
    const filterIndicatorElement = document.getElementById("odoo-views-filter-indicator");
    const emptyFilterContainer = document.getElementById("odoo-views-empty-filter");
    const emptyFilterMessage = document.getElementById("odoo-views-empty-message");
    const emptyFilterClearButton = document.getElementById("odoo-views-empty-clear-btn");
    const rootViewSection = document.getElementById("odoo-root-view-section");
    const mainViewsPaginationBar = document.getElementById("odoo-main-views-pagination");
    const filterOptionCards = viewportContainer.querySelectorAll(".odoo-view-filter-btn");
    const inheritedViewCards = Array.from(viewportContainer.querySelectorAll(".odoo-inherited-view-card"));

    let currentMainViewsPage = 1;
    let mainViewsPageSize = 10;
    let currentActiveCategoryFilter = "ALL";

    const renderMainViewsPageAndControls = () => {
      const matchedCardsList = inheritedViewCards.filter((cardElement) => {
        const cardCategory = cardElement.getAttribute("data-view-category");
        return currentActiveCategoryFilter === "ALL" || cardCategory === currentActiveCategoryFilter;
      });

      const visibleViewsCount = matchedCardsList.length;
      const totalPagesCount = Math.max(1, Math.ceil(visibleViewsCount / mainViewsPageSize));
      if (currentMainViewsPage > totalPagesCount) {
        currentMainViewsPage = totalPagesCount;
      }
      if (currentMainViewsPage < 1) {
        currentMainViewsPage = 1;
      }

      const pageStartIndex = (currentMainViewsPage - 1) * mainViewsPageSize;
      const pageEndIndex = Math.min(pageStartIndex + mainViewsPageSize, visibleViewsCount);
      const visibleCardsSet = new Set(matchedCardsList.slice(pageStartIndex, pageEndIndex));

      inheritedViewCards.forEach((cardElement) => {
        cardElement.style.display = visibleCardsSet.has(cardElement) ? "" : "none";
      });

      if (rootViewSection) {
        if (currentActiveCategoryFilter === "ALL") {
          rootViewSection.style.display = "";
        } else {
          const rootCategory = rootViewElement ? (rootViewElement.editionCategory === "CORE" ? "COMMUNITY" : rootViewElement.editionCategory) : "";
          rootViewSection.style.display = rootCategory === currentActiveCategoryFilter ? "" : "none";
        }
      }

      const isFilterActive = currentActiveCategoryFilter !== "ALL";

      if (clearFilterButton) {
        clearFilterButton.style.display = isFilterActive ? "inline-flex" : "none";
      }

      if (filterIndicatorElement) {
        if (isFilterActive) {
          filterIndicatorElement.textContent = `Filtro: ${currentActiveCategoryFilter} (${visibleViewsCount} de ${inheritedViewsList.length})`;
          filterIndicatorElement.style.display = "inline-flex";
        } else {
          filterIndicatorElement.style.display = "none";
        }
      }

      if (emptyFilterContainer) {
        if (visibleViewsCount === 0 && isFilterActive) {
          if (emptyFilterMessage) {
            emptyFilterMessage.textContent = `No se encontraron vistas heredadas registradas bajo la categoria ${currentActiveCategoryFilter}.`;
          }
          emptyFilterContainer.style.display = "block";
        } else {
          emptyFilterContainer.style.display = "none";
        }
      }

      filterOptionCards.forEach((buttonElement) => {
        const optionFilterType = buttonElement.getAttribute("data-view-filter-type");
        if (optionFilterType === currentActiveCategoryFilter) {
          buttonElement.classList.add("is-active");
        } else {
          buttonElement.classList.remove("is-active");
        }
      });

      if (!mainViewsPaginationBar) {
        return;
      }

      if (visibleViewsCount === 0) {
        mainViewsPaginationBar.style.display = "none";
        mainViewsPaginationBar.innerHTML = "";
        return;
      }

      mainViewsPaginationBar.style.display = "flex";
      mainViewsPaginationBar.innerHTML = `
        <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
          <span>Mostrando <strong style="color: var(--text-main);">${pageStartIndex + 1}-${pageEndIndex}</strong> de <strong style="color: var(--text-main);">${visibleViewsCount}</strong></span>
          <select id="odoo-main-views-page-size-select" style="padding: 2px 6px; font-size: 10px; background: var(--panel-bg); color: var(--text-main); border: 1px solid var(--border-color); border-radius: 4px; cursor: pointer;">
            <option value="10" ${mainViewsPageSize === 10 ? "selected" : ""}>10 / pag</option>
            <option value="25" ${mainViewsPageSize === 25 ? "selected" : ""}>25 / pag</option>
            <option value="50" ${mainViewsPageSize === 50 ? "selected" : ""}>50 / pag</option>
            <option value="100" ${mainViewsPageSize === 100 ? "selected" : ""}>100 / pag</option>
          </select>
        </div>
        <div style="display: flex; align-items: center; gap: 4px;">
          <button type="button" class="odoo-inspector-btn" id="odoo-main-views-page-first" ${currentMainViewsPage <= 1 ? "disabled" : ""} style="padding: 2px 7px; font-size: 10px; cursor: pointer;">&laquo;</button>
          <button type="button" class="odoo-inspector-btn" id="odoo-main-views-page-prev" ${currentMainViewsPage <= 1 ? "disabled" : ""} style="padding: 2px 7px; font-size: 10px; cursor: pointer;">Anterior</button>
          <span style="padding: 0 5px; font-weight: 700; color: var(--text-main);">${currentMainViewsPage} / ${totalPagesCount}</span>
          <button type="button" class="odoo-inspector-btn" id="odoo-main-views-page-next" ${currentMainViewsPage >= totalPagesCount ? "disabled" : ""} style="padding: 2px 7px; font-size: 10px; cursor: pointer;">Siguiente</button>
          <button type="button" class="odoo-inspector-btn" id="odoo-main-views-page-last" ${currentMainViewsPage >= totalPagesCount ? "disabled" : ""} style="padding: 2px 7px; font-size: 10px; cursor: pointer;">&raquo;</button>
        </div>
      `;

      mainViewsPaginationBar.querySelector("#odoo-main-views-page-size-select")?.addEventListener("change", (changeEvent) => {
        mainViewsPageSize = Number(changeEvent.target.value) || 10;
        currentMainViewsPage = 1;
        renderMainViewsPageAndControls();
      });

      mainViewsPaginationBar.querySelector("#odoo-main-views-page-first")?.addEventListener("click", () => {
        currentMainViewsPage = 1;
        renderMainViewsPageAndControls();
      });
      mainViewsPaginationBar.querySelector("#odoo-main-views-page-prev")?.addEventListener("click", () => {
        currentMainViewsPage = Math.max(1, currentMainViewsPage - 1);
        renderMainViewsPageAndControls();
      });
      mainViewsPaginationBar.querySelector("#odoo-main-views-page-next")?.addEventListener("click", () => {
        currentMainViewsPage = Math.min(totalPagesCount, currentMainViewsPage + 1);
        renderMainViewsPageAndControls();
      });
      mainViewsPaginationBar.querySelector("#odoo-main-views-page-last")?.addEventListener("click", () => {
        currentMainViewsPage = totalPagesCount;
        renderMainViewsPageAndControls();
      });
    };

    const applyViewCategoryFilter = (targetFilterCategory) => {
      currentActiveCategoryFilter = targetFilterCategory;
      currentMainViewsPage = 1;
      renderMainViewsPageAndControls();
    };

    renderMainViewsPageAndControls();

    filterOptionCards.forEach((buttonElement) => {
      buttonElement.addEventListener("click", () => {
        const selectedFilterType = buttonElement.getAttribute("data-view-filter-type");
        const currentlyActiveCard = viewportContainer.querySelector(".odoo-view-filter-btn.is-active");
        const currentlyActiveType = currentlyActiveCard ? currentlyActiveCard.getAttribute("data-view-filter-type") : "ALL";

        if (currentlyActiveType === selectedFilterType && selectedFilterType !== "ALL") {
          applyViewCategoryFilter("ALL");
        } else {
          applyViewCategoryFilter(selectedFilterType);
        }
      });
    });

    if (clearFilterButton) {
      clearFilterButton.addEventListener("click", () => {
        applyViewCategoryFilter("ALL");
      });
    }

    if (emptyFilterClearButton) {
      emptyFilterClearButton.addEventListener("click", () => {
        applyViewCategoryFilter("ALL");
      });
    }

    viewportContainer.querySelectorAll("[data-copy-target]").forEach((buttonElement) => {
      buttonElement.addEventListener("click", () => {
        const textToCopy = buttonElement.getAttribute("data-copy-target");
        InspectorUiRenderer.copyTextToClipboard(textToCopy, buttonElement);
      });
    });

    viewportContainer.querySelectorAll("[data-copy-xml-index]").forEach((buttonElement) => {
      buttonElement.addEventListener("click", () => {
        const xmlIndex = Number(buttonElement.getAttribute("data-copy-xml-index"));
        const targetViewItem = inheritedViewsList[xmlIndex];
        if (targetViewItem?.architectureXmlSnippet) {
          InspectorUiRenderer.copyTextToClipboard(targetViewItem.architectureXmlSnippet, buttonElement, "XML COPIADO!");
        }
      });
    });

    document.getElementById("odoo-root-view-copy-xml")?.addEventListener("click", () => {
      const rootCopyButton = document.getElementById("odoo-root-view-copy-xml");
      if (rootViewElement?.architectureXmlSnippet) {
        InspectorUiRenderer.copyTextToClipboard(rootViewElement.architectureXmlSnippet, rootCopyButton, "XML COPIADO!");
      }
    });

    document.getElementById("odoo-views-refresh-btn")?.addEventListener("click", () => {
      if (typeof onRefreshViewsCallback === "function") {
        onRefreshViewsCallback();
      }
    });

    document.getElementById("odoo-views-create-inherited-global-btn")?.addEventListener("click", () => {
      const targetDescriptor = rootViewElement ? {
        id: rootViewElement.id,
        name: rootViewElement.name,
        modelName: activeModelName,
        type: rootViewElement.viewType || "form",
        xmlIdentifier: rootViewElement.xmlIdentifier
      } : {
        id: null,
        name: `${activeModelName}.view.custom`,
        modelName: activeModelName,
        type: "form",
        xmlIdentifier: `${activeModelName}.view.custom`
      };
      InspectorUiRenderer.openCreateInheritedViewModal(targetDescriptor, onCreateInheritedViewCallback, viewActionsContext);
    });

    viewportContainer.querySelectorAll(".odoo-view-open-detail-btn").forEach((detailButton) => {
      detailButton.addEventListener("click", () => {
        const indexNumber = Number(detailButton.getAttribute("data-inherited-index"));
        const inheritedItem = inheritedViewsList[indexNumber];
        if (!inheritedItem) {
          return;
        }
        InspectorUiRenderer.openInheritedViewDetailModal(inheritedItem, (targetViewItem) => {
          InspectorUiRenderer.openCreateInheritedViewModal({
            id: targetViewItem.id,
            name: targetViewItem.name,
            modelName: targetViewItem.modelName || activeModelName,
            type: targetViewItem.type || "form",
            xmlIdentifier: targetViewItem.xmlIdentifier
          }, onCreateInheritedViewCallback, viewActionsContext);
        });
      });
    });

    viewportContainer.querySelectorAll(".odoo-view-create-inherit-btn").forEach((inheritButton) => {
      inheritButton.addEventListener("click", () => {
        const targetType = inheritButton.getAttribute("data-view-target");
        let selectedDescriptor = null;
        if (targetType === "root" && rootViewElement) {
          selectedDescriptor = {
            id: rootViewElement.id,
            name: rootViewElement.name,
            modelName: activeModelName,
            type: rootViewElement.viewType || "form",
            xmlIdentifier: rootViewElement.xmlIdentifier
          };
        } else if (targetType === "inherited") {
          const indexNumber = Number(inheritButton.getAttribute("data-inherited-index"));
          const inheritedItem = inheritedViewsList[indexNumber];
          if (inheritedItem) {
            selectedDescriptor = {
              id: inheritedItem.id,
              name: inheritedItem.name,
              modelName: activeModelName,
              type: inheritedItem.type || "form",
              xmlIdentifier: inheritedItem.xmlIdentifier
            };
          }
        }
        if (selectedDescriptor) {
          InspectorUiRenderer.openCreateInheritedViewModal(selectedDescriptor, onCreateInheritedViewCallback, viewActionsContext);
        }
      });
    });
  },

  renderMenusTab: (menuData) => {
    const viewportContainer = document.getElementById("odoo-inspector-content-viewport");
    if (!viewportContainer) {
      return;
    }

    if (menuData === null) {
      viewportContainer.innerHTML = `
        <div class="odoo-inspector-card" style="text-align: center; padding: 40px 20px;">
          <div class="odoo-inspector-spinner" style="margin: 0 auto 16px;"></div>
          <div class="odoo-inspector-prop-label">CARGANDO JERARQUIA DE MENUS</div>
          <div class="odoo-inspector-prop-value" style="color: var(--text-muted); margin-top: 6px;">
            Consultando elemento de menu y accion asociada...
          </div>
        </div>
      `;
      return;
    }

    const formattedMenuData = MenusEngine.formatMenuHierarchyData(menuData);

    if (!formattedMenuData.hasMenuData) {
      viewportContainer.innerHTML = `
        <div class="odoo-inspector-card">
          <div class="odoo-inspector-prop-label">INFORMACION DE MENU</div>
          <div class="odoo-inspector-prop-value">${formattedMenuData.errorMessage || "No se ha seleccionado ningun elemento de menu todavia."}</div>
        </div>
      `;
      return;
    }

    const menuXmlTemplate = MenusEngine.generateMenuXmlTemplate(
      formattedMenuData.menuLabel,
      formattedMenuData.xmlIdentifier,
      formattedMenuData.action?.id ? `action_${formattedMenuData.action.id}` : null
    );

    viewportContainer.innerHTML = `
      <div class="odoo-inspector-section">
        <div class="odoo-inspector-section-title">ELEMENTO DE MENU ACTIVO</div>
        <div class="odoo-inspector-card">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
            <div style="font-weight: 700; font-size: 14px; color: var(--text-main);">${formattedMenuData.menuLabel}</div>
            <span class="odoo-inspector-badge">${formattedMenuData.editionCategory}</span>
          </div>
          <div class="odoo-inspector-prop-label">MIGAS DE PAN (BREADCRUMB)</div>
          <div class="odoo-inspector-path-box"><span>${formattedMenuData.breadcrumbChain.join(" / ") || "Raiz"}</span></div>
          <div class="odoo-inspector-grid" style="margin-top: 10px;">
            <div>
              <div class="odoo-inspector-prop-label">ID BASE DE DATOS</div>
              <div class="odoo-inspector-prop-value">${formattedMenuData.menuIdentifier || "N/A"}</div>
            </div>
            <div>
              <div class="odoo-inspector-prop-label">IDENTIFICADOR XML</div>
              <div class="odoo-inspector-prop-value">${formattedMenuData.xmlIdentifier}</div>
            </div>
          </div>
        </div>
      </div>

      ${formattedMenuData.action ? `
        <div class="odoo-inspector-section">
          <div class="odoo-inspector-section-title">ACCION DE VENTANA VINCULADA (ir.actions.act_window)</div>
          <div class="odoo-inspector-card">
            <div style="font-weight: 700; font-size: 13px; color: var(--text-main); margin-bottom: 6px;">${formattedMenuData.action.name}</div>
            <div class="odoo-inspector-grid">
              <div>
                <div class="odoo-inspector-prop-label">MODELO OBJETIVO (res_model)</div>
                <div class="odoo-inspector-prop-value">${formattedMenuData.action.resModel}</div>
              </div>
              <div>
                <div class="odoo-inspector-prop-label">MODOS DE VISTA</div>
                <div class="odoo-inspector-prop-value">${formattedMenuData.action.viewMode}</div>
              </div>
            </div>
            <div class="odoo-inspector-prop-label" style="margin-top: 8px;">DOMINIO DE FILTRO</div>
            <div class="odoo-inspector-path-box"><span>${formattedMenuData.action.domainExpression}</span></div>
            <div class="odoo-inspector-prop-label" style="margin-top: 8px;">CONTEXTO PREDETERMINADO</div>
            <div class="odoo-inspector-path-box"><span>${formattedMenuData.action.contextExpression}</span></div>
          </div>
        </div>
      ` : ""}

      <div class="odoo-inspector-section">
        <div class="odoo-inspector-guide-box">
          <div class="odoo-inspector-guide-header">DONDE EDITAR MENUS EN ODOO</div>
          <div class="odoo-inspector-guide-path">${formattedMenuData.odooTechnicalMenuPath}</div>
          <div class="odoo-inspector-prop-label">DEFINICION EN CODIGO XML PARA AGREGAR O EXTENDER ESTE MENU</div>
          <div class="odoo-inspector-code-snippet">${InspectorUiRenderer.escapeHtmlEntities(menuXmlTemplate)}</div>
        </div>
      </div>
    `;
  },

  renderGuidesTab: () => {
    const viewportContainer = document.getElementById("odoo-inspector-content-viewport");
    if (!viewportContainer) {
      return;
    }

    const menuGuide = EducationalGuidesRegistry.getMenuTechnicalGuide();
    const viewGuide = EducationalGuidesRegistry.getViewInheritanceGuide();
    const fieldGuide = EducationalGuidesRegistry.getFieldDevelopmentGuide();

    viewportContainer.innerHTML = `
      <div class="odoo-inspector-section">
        <div class="odoo-inspector-guide-box">
          <div class="odoo-inspector-guide-header">${menuGuide.title}</div>
          <div class="odoo-inspector-guide-path">Ruta Odoo: ${menuGuide.odooBackendPath}</div>
          <div style="font-size: 11px; color: var(--text-highlight); margin-bottom: 8px;">${menuGuide.description}</div>
          <div class="odoo-inspector-code-snippet">${InspectorUiRenderer.escapeHtmlEntities(menuGuide.xmlSnippet)}</div>
          <div style="margin-top: 8px;">
            ${menuGuide.steps.map((stepSentence) => `<div style="font-size: 11px; margin-bottom: 4px; color: var(--text-muted);">${stepSentence}</div>`).join("")}
          </div>
        </div>
      </div>

      <div class="odoo-inspector-section">
        <div class="odoo-inspector-guide-box">
          <div class="odoo-inspector-guide-header">${viewGuide.title}</div>
          <div class="odoo-inspector-guide-path">Ruta Odoo: ${viewGuide.odooBackendPath}</div>
          <div style="font-size: 11px; color: var(--text-highlight); margin-bottom: 8px;">${viewGuide.description}</div>
          <div class="odoo-inspector-code-snippet">${InspectorUiRenderer.escapeHtmlEntities(viewGuide.xmlSnippet)}</div>
          <div style="margin-top: 8px;">
            ${viewGuide.xpathPositions.map((positionRule) => `<div style="font-size: 11px; margin-bottom: 4px; color: var(--text-muted);">${positionRule}</div>`).join("")}
          </div>
        </div>
      </div>

      <div class="odoo-inspector-section">
        <div class="odoo-inspector-guide-box">
          <div class="odoo-inspector-guide-header">${fieldGuide.title}</div>
          <div class="odoo-inspector-code-snippet">${InspectorUiRenderer.escapeHtmlEntities(fieldGuide.pythonSnippet)}</div>
        </div>
      </div>
    `;
  },

  updateHeaderInstanceInfo: (databaseName, editionVersionText) => {
    const databaseTitleElement = document.getElementById("odoo-inspector-header-database-title");
    if (databaseTitleElement && databaseName) {
      databaseTitleElement.textContent = databaseName;
    }
    const subtitleElement = document.getElementById("odoo-inspector-header-subtitle");
    if (subtitleElement) {
      subtitleElement.textContent = editionVersionText || "";
    }
  },

  updateHeaderSubtitle: (subtitleText) => {
    const subtitleElement = document.getElementById("odoo-inspector-header-subtitle");
    if (subtitleElement) {
      subtitleElement.textContent = subtitleText;
    }
  },

  setCrosshairButtonState: (isInspectingActive) => {
    const crosshairButton = document.getElementById("odoo-inspector-btn-crosshair");
    if (!crosshairButton) {
      return;
    }
    if (isInspectingActive) {
      crosshairButton.classList.add("odoo-inspector-btn-active");
      crosshairButton.textContent = "CANCELAR INSPECCION";
    } else {
      crosshairButton.classList.remove("odoo-inspector-btn-active");
      crosshairButton.textContent = "INSPECCIONAR";
    }
  },

  setCrosshairButtonVisibility: (shouldBeVisible) => {
    const crosshairButton = document.getElementById("odoo-inspector-btn-crosshair");
    if (!crosshairButton) {
      return;
    }
    crosshairButton.style.display = shouldBeVisible ? "" : "none";
  },

  openChildRecordsTableModal: (childModelName, fieldLabel, childRecordsResponse, onSelectRecordCallback) => {
    const existingModal = document.getElementById("odoo-child-records-table-modal");
    if (existingModal) {
      existingModal.remove();
    }

    const modalBackdrop = document.createElement("div");
    modalBackdrop.id = "odoo-child-records-table-modal";
    modalBackdrop.className = "odoo-inspector-modal-backdrop";

    const isLightThemeActive = document.getElementById("odoo-super-inspector-container")?.classList.contains("odoo-theme-light");
    if (isLightThemeActive) {
      modalBackdrop.classList.add("odoo-theme-light");
    } else {
      modalBackdrop.classList.add("odoo-theme-dark");
    }

    const tableColumns = Array.isArray(childRecordsResponse?.columns) && childRecordsResponse.columns.length > 0
      ? childRecordsResponse.columns
      : [
          { fieldName: "id", label: "ID", technicalType: "integer" }
        ];

    const tableRows = Array.isArray(childRecordsResponse?.records)
      ? childRecordsResponse.records
      : [];

    const dialogBackgroundColor = isLightThemeActive ? "#ffffff" : "#14161e";
    const headerFooterBackgroundColor = isLightThemeActive ? "#ffffff" : "#16181f";
    const bodyBackgroundColor = isLightThemeActive ? "#f8fafc" : "#0f1117";
    const cardBackgroundColor = isLightThemeActive ? "#ffffff" : "#181a22";
    const borderColor = isLightThemeActive ? "#e2e8f0" : "#262934";
    const textMainColor = isLightThemeActive ? "#0f172a" : "#f1f5f9";
    const textMutedColor = isLightThemeActive ? "#64748b" : "#94a3b8";

    modalBackdrop.innerHTML = `
      <div class="odoo-inspector-modal-dialog" style="width: 96vw; max-width: 1750px; height: 92vh; max-height: 940px; display: flex; flex-direction: column; background-color: ${dialogBackgroundColor} !important; border: 1px solid ${borderColor} !important; border-top: 4px solid var(--odoo-brand-purple, #714B67) !important; border-radius: 12px; box-shadow: 0 24px 64px rgba(0, 0, 0, 0.85); overflow: hidden; opacity: 1 !important;">
        
        <div style="padding: 14px 20px; background-color: ${headerFooterBackgroundColor} !important; border-bottom: 1px solid ${borderColor} !important; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
          <div>
            <div style="font-size: 15px; font-weight: 800; color: ${textMainColor}; font-family: monospace; display: flex; align-items: center; gap: 8px;">
              <span>TABLA COMPLETA:</span>
              <span style="color: var(--odoo-brand-purple, #714B67);">${childModelName}</span>
              <span style="font-size: 13px; font-weight: 600; color: ${textMutedColor};">(${fieldLabel})</span>
            </div>
            <div style="font-size: 11px; color: ${textMutedColor}; margin-top: 3px;">
              Visualizacion exhaustiva de todos los campos con scroll bidireccional y columna de inspeccion fija
            </div>
          </div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <span class="odoo-inspector-badge odoo-inspector-badge-core">${tableRows.length} REGISTROS</span>
            <span class="odoo-inspector-badge odoo-inspector-badge-enterprise">${tableColumns.length} COLUMNAS</span>
            <button type="button" class="odoo-inspector-btn odoo-inspector-btn-primary odoo-modal-primary-btn" id="odoo-child-modal-copy-csv-btn" style="font-size: 11px; padding: 6px 14px; font-weight: 800; cursor: pointer;">
              COPIAR CSV
            </button>
            <button type="button" class="odoo-inspector-btn odoo-inspector-btn-close" id="odoo-child-modal-close-header-btn" style="font-size: 11px; padding: 6px 14px; font-weight: 700; cursor: pointer;">
              CERRAR (ESC)
            </button>
          </div>
        </div>

        <div style="padding: 10px 20px; background-color: ${cardBackgroundColor} !important; border-bottom: 1px solid ${borderColor} !important; display: flex; align-items: center; justify-content: space-between; gap: 14px;">
          <input type="text" id="odoo-child-modal-search-input" class="odoo-inspector-search-input" placeholder="Filtrar filas por cualquier valor o texto en tiempo real..." style="flex: 1; box-sizing: border-box; padding: 7px 12px; font-size: 12px; border-radius: 6px;" />
          <div id="odoo-child-modal-counter-indicator" style="font-size: 12px; color: ${textMutedColor}; font-family: monospace; white-space: nowrap;">
            Mostrando ${tableRows.length} de ${tableRows.length} filas
          </div>
        </div>

        <div id="odoo-child-modal-table-container" style="flex: 1; overflow-x: auto; overflow-y: auto; background-color: ${bodyBackgroundColor} !important; position: relative;">
          <table style="width: max-content; min-width: 100%; border-collapse: separate; border-spacing: 0; font-size: 11px; text-align: left;">
            <thead style="position: sticky; top: 0; z-index: 20; background-color: ${headerFooterBackgroundColor} !important; box-shadow: 0 2px 6px rgba(0,0,0,0.15);">
              <tr>
                <th style="position: sticky; left: 0; z-index: 25; background-color: ${headerFooterBackgroundColor} !important; padding: 10px 14px; color: ${textMutedColor}; font-size: 10px; font-weight: 800; text-transform: uppercase; border-bottom: 2px solid ${borderColor}; border-right: 2px solid ${borderColor}; white-space: nowrap; width: 100px; text-align: center;">
                  ACCION
                </th>
                ${tableColumns.map((columnSpecification) => {
                  return `
                    <th style="padding: 10px 14px; border-bottom: 2px solid ${borderColor}; border-right: 1px solid ${borderColor}; white-space: nowrap;">
                      <div style="font-family: monospace; font-weight: 700; font-size: 11px; color: ${textMainColor};">${columnSpecification.fieldName}</div>
                      <div style="font-size: 10px; color: ${textMutedColor}; font-weight: normal; margin-top: 2px;">${InspectorUiRenderer.escapeHtmlEntities(columnSpecification.label)}</div>
                      <span class="odoo-inspector-badge odoo-inspector-badge-core" style="font-size: 9px; padding: 1px 5px; margin-top: 3px; display: inline-block;">${columnSpecification.technicalType}</span>
                    </th>
                  `;
                }).join("")}
              </tr>
            </thead>
            <tbody id="odoo-child-modal-table-tbody">
              ${tableRows.map((tableRowRecord, rowIndexNumber) => {
                const rowIdentifier = tableRowRecord.id;
                const rowSearchString = Object.values(tableRowRecord).join(" ").toLowerCase();
                return `
                  <tr class="odoo-child-modal-table-row" data-row-index="${rowIndexNumber}" data-row-search="${InspectorUiRenderer.escapeHtmlEntities(rowSearchString)}" style="border-bottom: 1px solid ${borderColor};">
                    <td style="position: sticky; left: 0; z-index: 10; background-color: ${cardBackgroundColor} !important; padding: 6px 12px; border-bottom: 1px solid ${borderColor}; border-right: 2px solid ${borderColor}; text-align: center; white-space: nowrap;">
                      <button type="button" class="odoo-inspector-btn odoo-inspector-btn-primary odoo-child-modal-inspect-row-btn" data-record-id="${rowIdentifier}" style="font-size: 10px; padding: 4px 10px; font-weight: 800; cursor: pointer;">
                        INSPECCIONAR
                      </button>
                    </td>
                    ${tableColumns.map((columnSpecification) => {
                      const cellRawValue = tableRowRecord[columnSpecification.fieldName] !== undefined ? String(tableRowRecord[columnSpecification.fieldName]) : "—";
                      return `
                        <td style="padding: 6px 14px; border-bottom: 1px solid ${borderColor}; border-right: 1px solid ${borderColor}; white-space: nowrap; font-family: monospace; font-size: 11px; color: ${textMainColor}; max-width: 280px; overflow: hidden; text-overflow: ellipsis;" title="${InspectorUiRenderer.escapeHtmlEntities(cellRawValue)}">
                          ${InspectorUiRenderer.escapeHtmlEntities(cellRawValue)}
                        </td>
                      `;
                    }).join("")}
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>

        <div style="padding: 10px 20px; background-color: ${headerFooterBackgroundColor} !important; border-top: 1px solid ${borderColor} !important; display: flex; justify-content: space-between; align-items: center;">
          <div style="font-size: 11px; color: ${textMutedColor};">
            Desplazamiento bidireccional activo. Las columnas y la fila de encabezados permanecen fijas al navegar.
          </div>
          <button type="button" class="odoo-inspector-btn odoo-inspector-btn-close" id="odoo-child-modal-close-footer-btn" style="padding: 7px 18px; font-size: 11px; font-weight: 700; cursor: pointer;">
            CERRAR
          </button>
        </div>

      </div>
    `;

    document.body.appendChild(modalBackdrop);

    const closeModalFunction = () => {
      modalBackdrop.remove();
      document.removeEventListener("keydown", escapeKeyHandler);
    };

    const escapeKeyHandler = (keyboardEvent) => {
      if (keyboardEvent.key === "Escape" || keyboardEvent.key === "Esc") {
        closeModalFunction();
      }
    };

    document.addEventListener("keydown", escapeKeyHandler);

    modalBackdrop.addEventListener("click", (clickEvent) => {
      if (clickEvent.target === modalBackdrop) {
        closeModalFunction();
      }
    });

    document.getElementById("odoo-child-modal-close-header-btn")?.addEventListener("click", closeModalFunction);
    document.getElementById("odoo-child-modal-close-footer-btn")?.addEventListener("click", closeModalFunction);

    modalBackdrop.querySelectorAll(".odoo-child-modal-inspect-row-btn").forEach((inspectRowButton) => {
      inspectRowButton.addEventListener("click", () => {
        const selectedChildId = Number(inspectRowButton.getAttribute("data-record-id"));
        if (selectedChildId && typeof onSelectRecordCallback === "function") {
          closeModalFunction();
          onSelectRecordCallback(childModelName, selectedChildId);
        }
      });
    });

    const searchInput = document.getElementById("odoo-child-modal-search-input");
    const counterIndicator = document.getElementById("odoo-child-modal-counter-indicator");
    const tableRowsElements = modalBackdrop.querySelectorAll(".odoo-child-modal-table-row");

    searchInput?.addEventListener("input", (inputEvent) => {
      const filterQuery = inputEvent.target.value.toLowerCase().trim();
      let matchedRowsCount = 0;
      tableRowsElements.forEach((rowElement) => {
        const rowSearchData = rowElement.getAttribute("data-row-search") || "";
        if (!filterQuery || rowSearchData.includes(filterQuery)) {
          rowElement.style.display = "";
          matchedRowsCount += 1;
        } else {
          rowElement.style.display = "none";
        }
      });
      if (counterIndicator) {
        counterIndicator.textContent = `Mostrando ${matchedRowsCount} de ${tableRows.length} filas`;
      }
    });

    const copyCsvButton = document.getElementById("odoo-child-modal-copy-csv-btn");
    copyCsvButton?.addEventListener("click", () => {
      const csvHeaderLine = tableColumns.map((columnSpecification) => `"${columnSpecification.fieldName.replace(/"/g, '""')}"`).join(",");
      const csvDataLines = tableRows.map((tableRowRecord) => {
        return tableColumns.map((columnSpecification) => {
          const formattedCellValue = tableRowRecord[columnSpecification.fieldName] !== undefined ? String(tableRowRecord[columnSpecification.fieldName]) : "";
          return `"${formattedCellValue.replace(/"/g, '""')}"`;
        }).join(",");
      });
      const completeCsvText = [csvHeaderLine, ...csvDataLines].join("\n");
      InspectorUiRenderer.copyTextToClipboard(completeCsvText, copyCsvButton, "CSV COPIADO!");
    });
  },

  renderActionsTab: (actionsData, availableModelsList, selectedModelName, selectedCategoryName, selectedGroupByField, onSelectModelCallback, onSelectCategoryCallback, onSelectGroupByCallback, onOpenActionModalCallback) => {
    const viewportContainer = document.getElementById("odoo-inspector-content-viewport");
    if (!viewportContainer) {
      return;
    }

    if (!actionsData) {
      viewportContainer.innerHTML = `
        <div class="odoo-inspector-card" style="text-align: center; padding: 40px 20px;">
          <div class="odoo-inspector-spinner" style="margin: 0 auto 16px;"></div>
          <div class="odoo-inspector-prop-label">CONSULTANDO REGLAS Y ACCIONES</div>
          <div class="odoo-inspector-prop-value" style="color: var(--text-muted); margin-top: 6px;">
            Consultando reglas de automatizacion, acciones de servidor y crons del modelo [${selectedModelName || "activo"}]...
          </div>
        </div>
      `;
      return;
    }

    const automationsList = Array.isArray(actionsData.automations) ? actionsData.automations : [];
    const serverActionsList = Array.isArray(actionsData.serverActions) ? actionsData.serverActions : [];
    const cronActionsList = Array.isArray(actionsData.cronActions) ? actionsData.cronActions : [];
    const recordRulesList = Array.isArray(actionsData.recordRules) ? actionsData.recordRules : [];
    const constraintsList = Array.isArray(actionsData.constraints) ? actionsData.constraints : [];

    const automationsCount = automationsList.length;
    const serverActionsCount = serverActionsList.length;
    const cronActionsCount = cronActionsList.length;
    const recordRulesCount = recordRulesList.length;
    const constraintsCount = constraintsList.length;
    const totalCount = automationsCount + serverActionsCount + cronActionsCount + recordRulesCount + constraintsCount;

    let displayedItems = [];
    if (selectedCategoryName === "automation") {
      displayedItems = automationsList.map((itemRecord) => ({ ...itemRecord, categoryKey: "automation", categoryLabel: "AUTOMATIZACION" }));
    } else if (selectedCategoryName === "server") {
      displayedItems = serverActionsList.map((itemRecord) => ({ ...itemRecord, categoryKey: "server", categoryLabel: "ACCION SERVIDOR" }));
    } else if (selectedCategoryName === "cron") {
      displayedItems = cronActionsList.map((itemRecord) => ({ ...itemRecord, categoryKey: "cron", categoryLabel: "CRON PROGRAMADO" }));
    } else if (selectedCategoryName === "rule") {
      displayedItems = recordRulesList.map((itemRecord) => ({ ...itemRecord, categoryKey: "rule", categoryLabel: "REGLA SEGURIDAD" }));
    } else if (selectedCategoryName === "constraint") {
      displayedItems = constraintsList.map((itemRecord) => ({ ...itemRecord, categoryKey: "constraint", categoryLabel: "RESTRICCION" }));
    } else {
      displayedItems = [
        ...automationsList.map((itemRecord) => ({ ...itemRecord, categoryKey: "automation", categoryLabel: "AUTOMATIZACION" })),
        ...serverActionsList.map((itemRecord) => ({ ...itemRecord, categoryKey: "server", categoryLabel: "ACCION SERVIDOR" })),
        ...cronActionsList.map((itemRecord) => ({ ...itemRecord, categoryKey: "cron", categoryLabel: "CRON PROGRAMADO" })),
        ...recordRulesList.map((itemRecord) => ({ ...itemRecord, categoryKey: "rule", categoryLabel: "REGLA SEGURIDAD" })),
        ...constraintsList.map((itemRecord) => ({ ...itemRecord, categoryKey: "constraint", categoryLabel: "RESTRICCION" }))
      ];
    }

    const dynamicFieldNamesSet = new Set();
    displayedItems.forEach((actionItem) => {
      Object.keys(actionItem).forEach((fieldName) => {
        if (fieldName !== "categoryKey" && fieldName !== "categoryLabel" && fieldName !== "code") {
          dynamicFieldNamesSet.add(fieldName);
        }
      });
    });
    const dynamicGroupingFieldsList = Array.from(dynamicFieldNamesSet).sort();

    const groupByOptions = [
      `<option value="" ${!selectedGroupByField ? "selected" : ""}>Sin agrupar</option>`,
      `<option value="categoryLabel" ${selectedGroupByField === "categoryLabel" ? "selected" : ""}>Tipo de Regla (Categoría)</option>`,
      ...dynamicGroupingFieldsList.map((fieldName) => {
        const isSelected = selectedGroupByField === fieldName;
        return `<option value="${fieldName}" ${isSelected ? "selected" : ""}>${fieldName}</option>`;
      })
    ].join("");

    const formatGroupDisplayValue = (rawItemValue) => {
      if (rawItemValue === null || rawItemValue === undefined || rawItemValue === false) {
        return "Sin valor / False";
      }
      if (rawItemValue === true) {
        return "True (Verdadero)";
      }
      if (Array.isArray(rawItemValue)) {
        if (rawItemValue.length === 2 && (typeof rawItemValue[0] === "number" || typeof rawItemValue[0] === "string")) {
          return String(rawItemValue[1]);
        }
        return `[${rawItemValue.join(", ")}]`;
      }
      if (typeof rawItemValue === "object") {
        return JSON.stringify(rawItemValue);
      }
      return String(rawItemValue);
    };

    const groupedItemsMap = new Map();
    if (selectedGroupByField) {
      displayedItems.forEach((actionItem, originalActionIndex) => {
        const rawGroupValue = actionItem[selectedGroupByField];
        const formattedGroupKey = formatGroupDisplayValue(rawGroupValue);
        if (!groupedItemsMap.has(formattedGroupKey)) {
          groupedItemsMap.set(formattedGroupKey, []);
        }
        groupedItemsMap.get(formattedGroupKey).push({ actionItem, originalActionIndex });
      });
    }

    const renderActionCardHtml = (actionItem, actionIndex) => {
      const badgeBackground = actionItem.categoryKey === 'automation' ? '#875A7B' :
        (actionItem.categoryKey === 'server' ? '#714B67' :
        (actionItem.categoryKey === 'cron' ? '#d97706' :
        (actionItem.categoryKey === 'rule' ? '#059669' : '#dc2626')));

      const hasPythonCode = Boolean(actionItem.code && typeof actionItem.code === 'string' && actionItem.code.trim().length > 0);

      let detailSummary = "";
      if (actionItem.categoryKey === 'automation') {
        detailSummary = `Disparador: [${actionItem.trigger || 'N/A'}] ${actionItem.filter_domain ? `• Filtro: ${actionItem.filter_domain}` : ''}`;
      } else if (actionItem.categoryKey === 'server') {
        detailSummary = `Estado: [${actionItem.state || 'code'}] ${hasPythonCode ? '• Bloque de código Python presente' : ''}`;
      } else if (actionItem.categoryKey === 'cron') {
        detailSummary = `Frecuencia: cada ${actionItem.interval_number || 1} ${actionItem.interval_type || 'dias'} • Proxima: ${actionItem.nextcall || 'Inmediata'}`;
      } else if (actionItem.categoryKey === 'rule') {
        detailSummary = `Filtro de seguridad: ${actionItem.domain_force || 'Global'}`;
      } else if (actionItem.categoryKey === 'constraint') {
        detailSummary = `Modulo: [${actionItem.module || 'N/A'}] • Mensaje: ${actionItem.message || 'Sin mensaje'}`;
      }

      return `
        <div class="odoo-inspector-card odoo-action-list-card" data-action-index="${actionIndex}" data-action-search="${InspectorUiRenderer.escapeHtmlEntities((actionItem.name + ' ' + detailSummary + ' ' + (actionItem.code || '')).toLowerCase())}" style="padding: 12px 14px; cursor: pointer; transition: transform 0.15s ease, border-color 0.15s ease;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; margin-bottom: 6px;">
            <div style="flex: 1; min-width: 0; font-weight: 700; font-size: 13px; color: var(--text-main); word-break: break-word; overflow-wrap: anywhere; line-height: 1.35;">
              ${InspectorUiRenderer.escapeHtmlEntities(actionItem.name || "Sin nombre")}
            </div>
            <div style="display: flex; gap: 4px; align-items: center; flex-shrink: 0; margin-left: 6px;">
              <span class="odoo-inspector-badge" style="background: ${badgeBackground}; color: #ffffff; font-weight: 700; white-space: nowrap;">
                ${actionItem.categoryLabel}
              </span>
              ${hasPythonCode ? `<span class="odoo-inspector-badge" style="background: #10b981; color: #ffffff; font-weight: 700; white-space: nowrap;">PYTHON CODE</span>` : ''}
            </div>
          </div>
          <div style="font-size: 11px; color: var(--text-muted); margin-bottom: 8px; font-family: monospace; word-break: break-word; overflow-wrap: anywhere; line-height: 1.35;">
            ${InspectorUiRenderer.escapeHtmlEntities(detailSummary)}
          </div>
          <div style="display: flex; justify-content: flex-end;">
            <button type="button" class="odoo-action-inspect-btn odoo-inspector-copy-btn" data-action-index="${actionIndex}">
              ${hasPythonCode ? 'VER CODIGO Y DETALLE' : 'VER DETALLE'}
            </button>
          </div>
        </div>
      `;
    };

    let renderedCardsHtml = "";
    if (displayedItems.length === 0) {
      renderedCardsHtml = `
        <div class="odoo-inspector-card" style="text-align: center; padding: 30px 20px;">
          <div class="odoo-inspector-prop-label">SIN REGLAS REGISTRADAS</div>
          <div class="odoo-inspector-prop-value" style="color: var(--text-muted); margin-top: 4px;">
            No se encontraron reglas en la base de datos de tipo [${selectedCategoryName}] para el modelo [${selectedModelName}].
          </div>
        </div>
      `;
    } else if (selectedGroupByField && groupedItemsMap.size > 0) {
      const groupedBlocksList = [];
      groupedItemsMap.forEach((groupEntries, groupTitleName) => {
        const groupCardsHtml = groupEntries.map((groupEntry) => renderActionCardHtml(groupEntry.actionItem, groupEntry.originalActionIndex)).join("");
        groupedBlocksList.push(`
          <div class="odoo-actions-group-section" style="margin-bottom: 14px;">
            <div class="odoo-actions-group-header" style="display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; background: var(--header-bg, #1e2029); border: 1px solid var(--border-color); border-left: 4px solid var(--odoo-brand-purple, #714B67); border-radius: 6px; margin-bottom: 8px;">
              <div style="font-weight: 700; font-size: 12px; color: var(--text-main); font-family: monospace;">
                <span style="color: var(--text-muted); font-weight: 600;">${selectedGroupByField}:</span> ${InspectorUiRenderer.escapeHtmlEntities(groupTitleName)}
              </div>
              <span class="odoo-inspector-badge" style="background: var(--odoo-brand-purple, #714B67); color: #ffffff; font-weight: 700;">
                ${groupEntries.length} ${groupEntries.length === 1 ? "registro" : "registros"}
              </span>
            </div>
            <div style="display: flex; flex-direction: column; gap: 8px; padding-left: 8px;">
              ${groupCardsHtml}
            </div>
          </div>
        `);
      });
      renderedCardsHtml = groupedBlocksList.join("");
    } else {
      renderedCardsHtml = displayedItems.map((actionItem, actionIndex) => renderActionCardHtml(actionItem, actionIndex)).join("");
    }

    const modelsOptions = (availableModelsList || []).map((modelDescriptor) => {
      const isCurrentSelected = modelDescriptor.modelName === selectedModelName;
      return `<option value="${modelDescriptor.modelName}" ${isCurrentSelected ? "selected" : ""}>${modelDescriptor.label || modelDescriptor.modelName}</option>`;
    }).join("");

    viewportContainer.innerHTML = `
      <div class="odoo-inspector-section" style="margin-bottom: 12px;">
        <div class="odoo-inspector-card" style="padding: 12px 16px;">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
            <div style="flex: 1; min-width: 240px;">
              <div class="odoo-inspector-prop-label">MODELO AUDITADO Y RELACIONES ORM</div>
              <select id="odoo-actions-model-selector" class="odoo-inspector-search-input" style="margin-top: 4px; padding: 6px 10px; cursor: pointer; font-family: monospace; font-size: 12px; font-weight: 700;">
                ${modelsOptions}
              </select>
            </div>
            <div style="text-align: right;">
              <div class="odoo-inspector-prop-label">TOTAL REGLAS EN BD</div>
              <div style="font-size: 16px; font-weight: 800; color: var(--odoo-brand-purple, #714B67); margin-top: 2px;">
                ${totalCount} detectadas
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="odoo-inspector-section" style="margin-bottom: 12px;">
        <div style="display: flex; gap: 6px; overflow-x: auto; padding-bottom: 4px;">
          <button type="button" class="odoo-inspector-filter-pill" data-category-key="all" style="padding: 4px 10px; font-size: 11px; border-radius: 6px; font-weight: 700; cursor: pointer; border: 1px solid var(--border-color); background: ${selectedCategoryName === 'all' ? 'var(--odoo-brand-purple, #714B67)' : 'var(--card-bg)'}; color: #ffffff;">
            TODAS (${totalCount})
          </button>
          <button type="button" class="odoo-inspector-filter-pill" data-category-key="automation" style="padding: 4px 10px; font-size: 11px; border-radius: 6px; font-weight: 700; cursor: pointer; border: 1px solid var(--border-color); background: ${selectedCategoryName === 'automation' ? 'var(--odoo-brand-purple, #714B67)' : 'var(--card-bg)'}; color: #ffffff;">
            AUTOMATIZACIONES (${automationsCount})
          </button>
          <button type="button" class="odoo-inspector-filter-pill" data-category-key="server" style="padding: 4px 10px; font-size: 11px; border-radius: 6px; font-weight: 700; cursor: pointer; border: 1px solid var(--border-color); background: ${selectedCategoryName === 'server' ? 'var(--odoo-brand-purple, #714B67)' : 'var(--card-bg)'}; color: #ffffff;">
            ACCIONES SERVIDOR (${serverActionsCount})
          </button>
          <button type="button" class="odoo-inspector-filter-pill" data-category-key="cron" style="padding: 4px 10px; font-size: 11px; border-radius: 6px; font-weight: 700; cursor: pointer; border: 1px solid var(--border-color); background: ${selectedCategoryName === 'cron' ? 'var(--odoo-brand-purple, #714B67)' : 'var(--card-bg)'}; color: #ffffff;">
            CRONS (${cronActionsCount})
          </button>
          <button type="button" class="odoo-inspector-filter-pill" data-category-key="rule" style="padding: 4px 10px; font-size: 11px; border-radius: 6px; font-weight: 700; cursor: pointer; border: 1px solid var(--border-color); background: ${selectedCategoryName === 'rule' ? 'var(--odoo-brand-purple, #714B67)' : 'var(--card-bg)'}; color: #ffffff;">
            SEGURIDAD (${recordRulesCount})
          </button>
          <button type="button" class="odoo-inspector-filter-pill" data-category-key="constraint" style="padding: 4px 10px; font-size: 11px; border-radius: 6px; font-weight: 700; cursor: pointer; border: 1px solid var(--border-color); background: ${selectedCategoryName === 'constraint' ? 'var(--odoo-brand-purple, #714B67)' : 'var(--card-bg)'}; color: #ffffff;">
            RESTRICCIONES (${constraintsCount})
          </button>
        </div>
      </div>

      <div class="odoo-inspector-section" style="margin-bottom: 12px; display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
        <input type="text" id="odoo-actions-search-filter" class="odoo-inspector-search-input" placeholder="Filtrar por nombre, codigo, disparador..." style="flex: 1; min-width: 200px; box-sizing: border-box; padding: 8px 12px; font-size: 12px;"/>
        <div style="display: flex; align-items: center; gap: 6px; flex-shrink: 0;">
          <span class="odoo-inspector-prop-label" style="margin: 0; white-space: nowrap; font-size: 10px;">AGRUPAR POR:</span>
          <select id="odoo-actions-group-by-selector" class="odoo-inspector-search-input" style="padding: 7px 10px; cursor: pointer; font-family: monospace; font-size: 11px; font-weight: 600; min-width: 140px;">
            ${groupByOptions}
          </select>
        </div>
      </div>

      <div id="odoo-actions-cards-container" style="display: flex; flex-direction: column; gap: 8px;">
        ${renderedCardsHtml}
      </div>
    `;

    document.getElementById("odoo-actions-model-selector")?.addEventListener("change", (changeEvent) => {
      onSelectModelCallback(changeEvent.target.value);
    });

    document.getElementById("odoo-actions-group-by-selector")?.addEventListener("change", (changeEvent) => {
      onSelectGroupByCallback(changeEvent.target.value);
    });

    document.querySelectorAll(".odoo-inspector-filter-pill").forEach((pillElement) => {
      pillElement.addEventListener("click", () => {
        const selectedCategoryKey = pillElement.getAttribute("data-category-key");
        onSelectCategoryCallback(selectedCategoryKey);
      });
    });

    document.getElementById("odoo-actions-search-filter")?.addEventListener("input", (inputEvent) => {
      const filterQuery = inputEvent.target.value.toLowerCase().trim();
      document.querySelectorAll(".odoo-action-list-card").forEach((cardElement) => {
        const cardSearchData = cardElement.getAttribute("data-action-search") || "";
        cardElement.style.display = (!filterQuery || cardSearchData.includes(filterQuery)) ? "" : "none";
      });
      document.querySelectorAll(".odoo-actions-group-section").forEach((groupSectionElement) => {
        const visibleCardsInGroup = groupSectionElement.querySelectorAll(".odoo-action-list-card:not([style*='display: none'])");
        groupSectionElement.style.display = visibleCardsInGroup.length > 0 ? "" : "none";
      });
    });

    document.querySelectorAll(".odoo-action-list-card").forEach((cardElement) => {
      cardElement.addEventListener("click", () => {
        const actionIndex = Number(cardElement.getAttribute("data-action-index"));
        const targetActionRecord = displayedItems[actionIndex];
        if (targetActionRecord) {
          onOpenActionModalCallback(targetActionRecord, targetActionRecord.categoryKey);
        }
      });
    });
  },

  openActionDetailModal: (actionRecord, actionCategory) => {
    const existingModal = document.getElementById("odoo-action-detail-modal");
    if (existingModal) {
      existingModal.remove();
    }

    const modalBackdrop = document.createElement("div");
    modalBackdrop.id = "odoo-action-detail-modal";
    modalBackdrop.className = "odoo-inspector-modal-backdrop";

    const isLightThemeActive = document.getElementById("odoo-super-inspector-container")?.classList.contains("odoo-theme-light");
    if (isLightThemeActive) {
      modalBackdrop.classList.add("odoo-theme-light");
    } else {
      modalBackdrop.classList.add("odoo-theme-dark");
    }

    const dialogBackgroundColor = isLightThemeActive ? "#ffffff" : "#13151f";
    const headerFooterBackgroundColor = isLightThemeActive ? "#ffffff" : "#171a26";
    const borderColor = isLightThemeActive ? "#e2e8f0" : "#2d3345";
    const textMainColor = isLightThemeActive ? "#0f172a" : "#ffffff";
    const textMutedColor = isLightThemeActive ? "#64748b" : "#94a3b8";

    const fieldLabelColor = isLightThemeActive ? "#714B67" : "#D4A5C7";
    const fieldValueColor = isLightThemeActive ? "#0f172a" : "#f8fafc";
    const falseValueColor = isLightThemeActive ? "#64748b" : "#94a3b8";
    const cardItemBackgroundColor = isLightThemeActive ? "#ffffff" : "#1a1d29";
    const cardItemBorderColor = isLightThemeActive ? "#e2e8f0" : "#2e3448";
    const cardLeftAccentColor = isLightThemeActive ? "#714B67" : "#875A7B";
    const codeBlockBackgroundColor = isLightThemeActive ? "#f8fafc" : "#0b0c12";
    const codeBlockBorderColor = isLightThemeActive ? "#cbd5e1" : "#2d3345";
    const codeBlockTextColor = isLightThemeActive ? "#0f172a" : "#f1f5f9";

    const rawPythonCode = typeof actionRecord?.code === "string" ? actionRecord.code : "";
    const hasPythonCode = rawPythonCode.trim().length > 0;

    const badgeBackground = actionCategory === 'automation' ? '#875A7B' :
      (actionCategory === 'server' ? '#714B67' :
      (actionCategory === 'cron' ? '#d97706' :
      (actionCategory === 'rule' ? '#059669' : '#dc2626')));

    const excludedInternalKeys = new Set(["categoryKey", "categoryLabel", "code"]);
    const allAvailableFieldNames = Object.keys(actionRecord).filter((fieldName) => !excludedInternalKeys.has(fieldName)).sort((firstName, secondName) => {
      if (firstName === "id") return -1;
      if (secondName === "id") return 1;
      if (firstName === "name") return -1;
      if (secondName === "name") return 1;
      return firstName.localeCompare(secondName);
    });

    const formatDetailFieldValue = (rawFieldValue) => {
      if (rawFieldValue === null || rawFieldValue === undefined || rawFieldValue === false) {
        return `<span style="color: ${falseValueColor}; font-style: italic; font-weight: 500;">False</span>`;
      }
      if (rawFieldValue === true) {
        return `<span style="color: #34d399; font-weight: 800;">True</span>`;
      }
      if (Array.isArray(rawFieldValue)) {
        if (rawFieldValue.length === 2 && (typeof rawFieldValue[0] === "number" || typeof rawFieldValue[0] === "string")) {
          return `<span style="color: ${fieldLabelColor}; font-weight: 800;">[#${rawFieldValue[0]}]</span> <span style="color: ${fieldValueColor}; font-weight: 600;">${InspectorUiRenderer.escapeHtmlEntities(String(rawFieldValue[1]))}</span>`;
        }
        if (rawFieldValue.length === 0) {
          return `<span style="color: ${falseValueColor};">[] (Vacio)</span>`;
        }
        const joinedElements = rawFieldValue.map((elementItem) => typeof elementItem === "object" ? JSON.stringify(elementItem) : String(elementItem)).join(", ");
        return `<span style="color: ${fieldValueColor};">[${InspectorUiRenderer.escapeHtmlEntities(joinedElements)}]</span> <span class="odoo-inspector-badge" style="font-size: 9px; padding: 1px 6px; background: #714B67; color: #ffffff; font-weight: 700;">${rawFieldValue.length} elementos</span>`;
      }
      if (typeof rawFieldValue === "object") {
        return `<pre style="margin: 0; font-size: 11px; font-family: monospace; white-space: pre-wrap; color: ${fieldValueColor}; background: #0f111a; padding: 6px; border-radius: 4px;">${InspectorUiRenderer.escapeHtmlEntities(JSON.stringify(rawFieldValue, null, 2))}</pre>`;
      }
      const stringValue = String(rawFieldValue);
      return `<span style="color: ${fieldValueColor}; font-weight: 600;">${InspectorUiRenderer.escapeHtmlEntities(stringValue)}</span>`;
    };

    modalBackdrop.innerHTML = `
      <div class="odoo-inspector-modal-dialog" style="width: 90vw; max-width: 960px; max-height: 88vh; display: flex; flex-direction: column; background-color: ${dialogBackgroundColor} !important; border: 1px solid ${borderColor} !important; border-top: 4px solid var(--odoo-brand-purple, #714B67) !important; border-radius: 12px; box-shadow: 0 24px 64px rgba(0, 0, 0, 0.85); overflow: hidden; opacity: 1 !important;">
        
        <div style="padding: 14px 20px; background-color: ${headerFooterBackgroundColor} !important; border-bottom: 1px solid ${borderColor} !important; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
          <div style="flex: 1; min-width: 0;">
            <div style="font-size: 15px; font-weight: 800; color: ${textMainColor}; font-family: monospace; display: flex; align-items: center; gap: 8px; word-break: break-word; overflow-wrap: anywhere; line-height: 1.35;">
              <span style="word-break: break-word; overflow-wrap: anywhere;">${InspectorUiRenderer.escapeHtmlEntities(actionRecord.name || "Detalle de Regla")}</span>
            </div>
            <div style="font-size: 11px; color: ${textMutedColor}; margin-top: 3px; word-break: break-word; overflow-wrap: anywhere;">
              Registro autentico en base de datos PostgreSQL • ID #${actionRecord.id || "N/A"} • ${allAvailableFieldNames.length} campos devueltos
            </div>
          </div>
          <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
            <span class="odoo-inspector-badge" style="background: ${badgeBackground}; color: #ffffff; font-weight: 700; white-space: nowrap;">
              ${actionCategory.toUpperCase()}
            </span>
            <button type="button" id="odoo-action-modal-close-btn" class="odoo-inspector-btn odoo-inspector-btn-close" style="padding: 6px 14px; font-size: 11px; font-weight: 700; white-space: nowrap; cursor: pointer;">CERRAR (ESC)</button>
          </div>
        </div>

        <div style="padding: 16px 20px; overflow-y: auto; flex: 1;">
          <div style="margin-bottom: 14px; display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;">
            <div class="odoo-inspector-prop-label" style="font-size: 12px; font-weight: 800; color: ${textMainColor};">
              TODOS LOS CAMPOS DE LA BASE DE DATOS (${allAvailableFieldNames.length})
            </div>
            <input type="text" id="odoo-action-modal-fields-filter" class="odoo-inspector-search-input" placeholder="Buscar campo o valor..." style="width: 240px; padding: 6px 10px; font-size: 11px;"/>
          </div>

          <div id="odoo-action-modal-fields-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 8px; margin-bottom: 18px;">
            ${allAvailableFieldNames.map((fieldName) => {
              const rawFieldValue = actionRecord[fieldName];
              const formattedHtmlValue = formatDetailFieldValue(rawFieldValue);
              const textSearchValue = (fieldName + " " + (typeof rawFieldValue === "object" ? JSON.stringify(rawFieldValue) : String(rawFieldValue))).toLowerCase();
              return `
                <div class="odoo-inspector-card odoo-action-modal-field-item" data-field-search="${InspectorUiRenderer.escapeHtmlEntities(textSearchValue)}" style="padding: 10px 14px; margin: 0; display: flex; flex-direction: column; gap: 6px; background-color: ${cardItemBackgroundColor} !important; border: 1px solid ${cardItemBorderColor} !important; border-left: 4px solid ${cardLeftAccentColor} !important; border-radius: 8px;">
                  <div class="odoo-inspector-prop-label" style="font-family: monospace; font-size: 11px; color: ${fieldLabelColor} !important; font-weight: 800; word-break: break-all; letter-spacing: 0.03em;">
                    ${fieldName}
                  </div>
                  <div class="odoo-inspector-prop-value" style="font-family: monospace; font-size: 12px; color: ${fieldValueColor}; word-break: break-all; max-height: 80px; overflow-y: auto; line-height: 1.4;">
                    ${formattedHtmlValue}
                  </div>
                </div>
              `;
            }).join("")}
          </div>

          ${hasPythonCode ? `
            <div style="margin-top: 10px;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                <div class="odoo-inspector-prop-label" style="font-size: 11px; font-weight: 700;">CODIGO PYTHON EJECUTADO (EN BASE DE DATOS)</div>
                <button type="button" class="odoo-inspector-copy-btn" id="odoo-action-modal-copy-code-btn">COPIAR CODIGO</button>
              </div>
              <pre style="background: ${codeBlockBackgroundColor}; border: 1px solid ${codeBlockBorderColor}; padding: 12px; border-radius: 8px; font-family: 'JetBrains Mono', monospace; font-size: 12px; line-height: 1.5; color: ${codeBlockTextColor}; overflow-x: auto; max-height: 380px;"><code>${InspectorUiRenderer.escapeHtmlEntities(rawPythonCode)}</code></pre>
            </div>
          ` : `
            <div class="odoo-inspector-card" style="text-align: center; padding: 14px; border-left: 3px solid var(--odoo-brand-purple, #714B67); margin-top: 10px;">
              <div class="odoo-inspector-prop-label">SIN BLOQUE DE CODIGO PYTHON</div>
              <div class="odoo-inspector-prop-value" style="color: var(--text-muted); margin-top: 4px; font-size: 11px;">
                Esta regla u operacion ejecuta logica nativa de parámetros del ORM sin scripts Python arbitrarios almacenados.
              </div>
            </div>
          `}
        </div>

        <div style="padding: 10px 20px; background-color: ${headerFooterBackgroundColor} !important; border-top: 1px solid ${borderColor} !important; display: flex; justify-content: flex-end;">
          <button type="button" id="odoo-action-modal-footer-close-btn" class="odoo-inspector-btn odoo-inspector-btn-close" style="padding: 7px 18px; font-size: 11px; font-weight: 700; cursor: pointer;">CERRAR</button>
        </div>

      </div>
    `;

    document.body.appendChild(modalBackdrop);

    const closeModalFunction = () => {
      modalBackdrop.remove();
      document.removeEventListener("keydown", handleEscapeKey);
    };

    const handleEscapeKey = (keyboardEvent) => {
      if (keyboardEvent.key === "Escape") {
        closeModalFunction();
      }
    };

    document.addEventListener("keydown", handleEscapeKey);
    document.getElementById("odoo-action-modal-close-btn")?.addEventListener("click", closeModalFunction);
    document.getElementById("odoo-action-modal-footer-close-btn")?.addEventListener("click", closeModalFunction);
    modalBackdrop.addEventListener("click", (backdropClickEvent) => {
      if (backdropClickEvent.target === modalBackdrop) {
        closeModalFunction();
      }
    });

    document.getElementById("odoo-action-modal-fields-filter")?.addEventListener("input", (filterEvent) => {
      const query = filterEvent.target.value.toLowerCase().trim();
      document.querySelectorAll(".odoo-action-modal-field-item").forEach((itemElement) => {
        const searchData = itemElement.getAttribute("data-field-search") || "";
        itemElement.style.display = (!query || searchData.includes(query)) ? "" : "none";
      });
    });

    const copyCodeButton = document.getElementById("odoo-action-modal-copy-code-btn");
    copyCodeButton?.addEventListener("click", () => {
      InspectorUiRenderer.copyTextToClipboard(rawPythonCode, copyCodeButton, "CODIGO COPIADO!");
    });
  },

  showConfirmDialog: (confirmationDetails) => {
    return new Promise((resolveConfirmation) => {
      const existingModal = document.getElementById("odoo-inspector-confirmation-modal");
      if (existingModal) {
        existingModal.remove();
      }

      const modalBackdrop = document.createElement("div");
      modalBackdrop.id = "odoo-inspector-confirmation-modal";
      modalBackdrop.className = "odoo-inspector-modal-backdrop";

      const isLightThemeActive = document.getElementById("odoo-super-inspector-container")?.classList.contains("odoo-theme-light");
      if (isLightThemeActive) {
        modalBackdrop.classList.add("odoo-theme-light");
      } else {
        modalBackdrop.classList.add("odoo-theme-dark");
      }

      const dialogBackgroundColor = isLightThemeActive ? "#ffffff" : "#13151f";
      const headerFooterBackgroundColor = isLightThemeActive ? "#f8fafc" : "#171a26";
      const borderColor = isLightThemeActive ? "#e2e8f0" : "#2d3345";
      const textMainColor = isLightThemeActive ? "#0f172a" : "#f1f5f9";
      const textMutedColor = isLightThemeActive ? "#64748b" : "#94a3b8";
      const cardBackgroundColor = isLightThemeActive ? "#fef2f2" : "#1c1417";
      const cardBorderColor = isLightThemeActive ? "#fecaca" : "#4a1d24";
      const warningAccentColor = "#ef4444";

      const modalTitle = confirmationDetails?.title || "CONFIRMACION DE ACCION";
      const targetModel = confirmationDetails?.modelName || "desconocido";
      const targetMethod = confirmationDetails?.methodName || "desconocido";
      const customMessage = confirmationDetails?.message || "¿Deseas continuar con esta operacion?";
      const actionScope = confirmationDetails?.scopeLabel || "TODOS LOS REGISTROS ([])";

      modalBackdrop.innerHTML = `
        <div class="odoo-inspector-modal-dialog" style="width: 90vw; max-width: 520px; background-color: ${dialogBackgroundColor} !important; border: 1px solid ${borderColor} !important; border-top: 4px solid ${warningAccentColor} !important; border-radius: 12px; box-shadow: 0 24px 64px rgba(0, 0, 0, 0.85); overflow: hidden; opacity: 1 !important; display: flex; flex-direction: column;">
          
          <div style="padding: 16px 20px; background-color: ${headerFooterBackgroundColor} !important; border-bottom: 1px solid ${borderColor} !important; display: flex; justify-content: space-between; align-items: center; gap: 12px;">
            <div style="display: flex; align-items: center; gap: 10px;">
              <div style="width: 32px; height: 32px; border-radius: 8px; background: rgba(239, 68, 68, 0.15); border: 1px solid rgba(239, 68, 68, 0.3); display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${warningAccentColor}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path>
                  <line x1="12" y1="9" x2="12" y2="13"></line>
                  <line x1="12" y1="17" x2="12.01" y2="17"></line>
                </svg>
              </div>
              <div>
                <div style="font-size: 13px; font-weight: 800; color: ${warningAccentColor}; letter-spacing: 0.04em;">${InspectorUiRenderer.escapeHtmlEntities(modalTitle)}</div>
                <div style="font-size: 11px; color: ${textMutedColor}; margin-top: 2px;">Operacion critica con impacto masivo</div>
              </div>
            </div>
            <button type="button" id="odoo-confirm-dialog-close-icon-btn" class="odoo-inspector-btn odoo-inspector-btn-close" style="padding: 4px 10px; font-size: 11px; font-weight: 700; cursor: pointer;">
              ESC
            </button>
          </div>

          <div style="padding: 20px; display: flex; flex-direction: column; gap: 14px;">
            
            <div style="padding: 12px 14px; background-color: ${cardBackgroundColor}; border: 1px solid ${cardBorderColor}; border-radius: 8px; display: flex; flex-direction: column; gap: 8px;">
              <div style="display: flex; justify-content: space-between; align-items: center; font-size: 11px;">
                <span style="color: ${textMutedColor}; font-weight: 700;">MODELO DESTINO:</span>
                <span style="font-family: 'JetBrains Mono', monospace; font-weight: 800; color: var(--odoo-brand-purple, #714B67);">${InspectorUiRenderer.escapeHtmlEntities(targetModel)}</span>
              </div>
              <div style="display: flex; justify-content: space-between; align-items: center; font-size: 11px;">
                <span style="color: ${textMutedColor}; font-weight: 700;">METODO ORM:</span>
                <span style="font-family: 'JetBrains Mono', monospace; font-weight: 800; color: ${warningAccentColor};">${InspectorUiRenderer.escapeHtmlEntities(targetMethod)}</span>
              </div>
              <div style="display: flex; justify-content: space-between; align-items: center; font-size: 11px;">
                <span style="color: ${textMutedColor}; font-weight: 700;">ALCANCE:</span>
                <span class="odoo-inspector-badge" style="background: rgba(239, 68, 68, 0.2); color: #f87171; border: 1px solid #ef4444; font-weight: 800; font-size: 10px; padding: 2px 8px;">${InspectorUiRenderer.escapeHtmlEntities(actionScope)}</span>
              </div>
            </div>

            <div style="font-size: 12px; color: ${textMainColor}; line-height: 1.6;">
              ${InspectorUiRenderer.escapeHtmlEntities(customMessage)}
            </div>

          </div>

          <div style="padding: 14px 20px; background-color: ${headerFooterBackgroundColor} !important; border-top: 1px solid ${borderColor} !important; display: flex; justify-content: flex-end; align-items: center; gap: 10px;">
            <button type="button" id="odoo-confirm-dialog-cancel-btn" class="odoo-inspector-btn odoo-inspector-btn-close" style="padding: 8px 18px; font-size: 11px; font-weight: 700; cursor: pointer;">
              CANCELAR
            </button>
            <button type="button" id="odoo-confirm-dialog-proceed-btn" class="odoo-inspector-btn odoo-inspector-btn-primary odoo-modal-primary-btn" style="padding: 8px 20px; font-size: 11px; font-weight: 800; cursor: pointer; background: #dc2626 !important; border-color: #ef4444 !important; color: #ffffff !important;">
              CONFIRMAR Y EJECUTAR
            </button>
          </div>

        </div>
      `;

      document.body.appendChild(modalBackdrop);

      const cleanupAndResolve = (userConfirmationOutcome) => {
        document.removeEventListener("keydown", handleDialogKeydown);
        modalBackdrop.remove();
        resolveConfirmation(userConfirmationOutcome);
      };

      const handleDialogKeydown = (keyboardEvent) => {
        if (keyboardEvent.key === "Escape" || keyboardEvent.key === "Esc") {
          cleanupAndResolve(false);
        }
      };

      document.addEventListener("keydown", handleDialogKeydown);

      modalBackdrop.addEventListener("click", (backdropClickEvent) => {
        if (backdropClickEvent.target === modalBackdrop) {
          cleanupAndResolve(false);
        }
      });

      document.getElementById("odoo-confirm-dialog-close-icon-btn")?.addEventListener("click", () => cleanupAndResolve(false));
      document.getElementById("odoo-confirm-dialog-cancel-btn")?.addEventListener("click", () => cleanupAndResolve(false));
      document.getElementById("odoo-confirm-dialog-proceed-btn")?.addEventListener("click", () => cleanupAndResolve(true));
    });
  },

  parsePythonCommandString: (rawCommandText) => {
    const sanitizedCommandText = String(rawCommandText || "").trim();
    if (!sanitizedCommandText) {
      return null;
    }

    const chainedSearchWriteMatch = sanitizedCommandText.match(/^(?:self\.)?env\[['"]([^'"]+)['"]\]\.search\(([\s\S]*?)\)\.write\(([\s\S]*)\)$/);
    if (chainedSearchWriteMatch) {
      const extractedModelName = chainedSearchWriteMatch[1];
      const rawDomainSegment = chainedSearchWriteMatch[2].trim();
      const rawValuesSegment = chainedSearchWriteMatch[3].trim();

      let parsedDomain = [];
      if (rawDomainSegment) {
        const jsonNormalizedDomain = rawDomainSegment
          .replace(/\(/g, "[")
          .replace(/\)/g, "]")
          .replace(/'/g, '"')
          .replace(/\bTrue\b/g, "true")
          .replace(/\bFalse\b/g, "false")
          .replace(/\bNone\b/g, "null");
        try {
          parsedDomain = JSON.parse(jsonNormalizedDomain);
        } catch (domainParseException) {
          parsedDomain = [rawDomainSegment];
        }
      }

      let parsedValues = {};
      if (rawValuesSegment) {
        const jsonNormalizedValues = rawValuesSegment
          .replace(/\(/g, "[")
          .replace(/\)/g, "]")
          .replace(/'/g, '"')
          .replace(/\bTrue\b/g, "true")
          .replace(/\bFalse\b/g, "false")
          .replace(/\bNone\b/g, "null");
        try {
          parsedValues = JSON.parse(jsonNormalizedValues);
        } catch (valuesParseException) {
          parsedValues = {};
        }
      }

      return {
        modelName: extractedModelName,
        methodName: "write",
        isChainedSearchWrite: true,
        searchDomain: parsedDomain,
        writeValues: parsedValues,
        positionalArguments: [parsedDomain, parsedValues],
        keywordArguments: {}
      };
    }

    const chainedSearchUnlinkMatch = sanitizedCommandText.match(/^(?:self\.)?env\[['"]([^'"]+)['"]\]\.search\(([\s\S]*?)\)\.unlink\(\)$/);
    if (chainedSearchUnlinkMatch) {
      const extractedModelName = chainedSearchUnlinkMatch[1];
      const rawDomainSegment = chainedSearchUnlinkMatch[2].trim();

      let parsedDomain = [];
      if (rawDomainSegment) {
        const jsonNormalizedDomain = rawDomainSegment
          .replace(/\(/g, "[")
          .replace(/\)/g, "]")
          .replace(/'/g, '"')
          .replace(/\bTrue\b/g, "true")
          .replace(/\bFalse\b/g, "false")
          .replace(/\bNone\b/g, "null");
        try {
          parsedDomain = JSON.parse(jsonNormalizedDomain);
        } catch (domainParseException) {
          parsedDomain = [rawDomainSegment];
        }
      }

      return {
        modelName: extractedModelName,
        methodName: "unlink",
        isChainedSearchUnlink: true,
        searchDomain: parsedDomain,
        positionalArguments: [parsedDomain],
        keywordArguments: {}
      };
    }

    const matchedPattern = sanitizedCommandText.match(/^(?:self\.)?env\[['"]([^'"]+)['"]\](?:\.browse\(([^)]*)\))?\.([a-zA-Z0-9_]+)\(([\s\S]*)\)$/);
    if (!matchedPattern) {
      return null;
    }

    const extractedModelName = matchedPattern[1];
    const rawBrowseSegment = matchedPattern[2];
    const extractedMethodName = matchedPattern[3];
    const rawArgumentsSegment = matchedPattern[4].trim();

    const positionalArgumentsList = [];
    const keywordArgumentsObject = {};

    if (rawBrowseSegment) {
      const cleanedBrowseText = rawBrowseSegment.trim();
      let parsedBrowseIds = [];
      try {
        const jsonNormalizedIds = cleanedBrowseText.replace(/\(/g, "[").replace(/\)/g, "]");
        parsedBrowseIds = JSON.parse(jsonNormalizedIds);
      } catch (browseParseException) {
        const numericCandidate = Number(cleanedBrowseText);
        parsedBrowseIds = !isNaN(numericCandidate) ? [numericCandidate] : [cleanedBrowseText];
      }
      if (!Array.isArray(parsedBrowseIds)) {
        parsedBrowseIds = [parsedBrowseIds];
      }
      positionalArgumentsList.push(parsedBrowseIds);
    }

    if (rawArgumentsSegment) {
      const rawTokens = [];
      let currentDepth = 0;
      let currentToken = "";
      let isInsideQuotes = false;
      let quoteCharacter = "";

      for (let characterIndex = 0; characterIndex < rawArgumentsSegment.length; characterIndex++) {
        const currentCharacter = rawArgumentsSegment[characterIndex];
        if ((currentCharacter === '"' || currentCharacter === "'") && (characterIndex === 0 || rawArgumentsSegment[characterIndex - 1] !== "\\")) {
          if (!isInsideQuotes) {
            isInsideQuotes = true;
            quoteCharacter = currentCharacter;
          } else if (quoteCharacter === currentCharacter) {
            isInsideQuotes = false;
          }
        }

        if (!isInsideQuotes) {
          if (currentCharacter === "[" || currentCharacter === "{" || currentCharacter === "(") {
            currentDepth++;
          } else if (currentCharacter === "]" || currentCharacter === "}" || currentCharacter === ")") {
            currentDepth--;
          } else if (currentCharacter === "," && currentDepth === 0) {
            rawTokens.push(currentToken.trim());
            currentToken = "";
            continue;
          }
        }
        currentToken += currentCharacter;
      }
      if (currentToken.trim()) {
        rawTokens.push(currentToken.trim());
      }

      rawTokens.forEach((tokenString) => {
        const equalIndex = tokenString.indexOf("=");
        const isKeywordArgument = equalIndex > 0 && !tokenString.includes("==") && !tokenString.startsWith("[") && !tokenString.startsWith("{");

        if (isKeywordArgument) {
          const keywordKey = tokenString.slice(0, equalIndex).trim();
          const rawKeywordValue = tokenString.slice(equalIndex + 1).trim();
          const jsonFormattedValue = rawKeywordValue
            .replace(/\(/g, "[")
            .replace(/\)/g, "]")
            .replace(/'/g, '"')
            .replace(/\bTrue\b/g, "true")
            .replace(/\bFalse\b/g, "false")
            .replace(/\bNone\b/g, "null");
          try {
            keywordArgumentsObject[keywordKey] = JSON.parse(jsonFormattedValue);
          } catch (keywordParseException) {
            keywordArgumentsObject[keywordKey] = rawKeywordValue;
          }
        } else {
          const jsonFormattedPositional = tokenString
            .replace(/\(/g, "[")
            .replace(/\)/g, "]")
            .replace(/'/g, '"')
            .replace(/\bTrue\b/g, "true")
            .replace(/\bFalse\b/g, "false")
            .replace(/\bNone\b/g, "null");
          try {
            positionalArgumentsList.push(JSON.parse(jsonFormattedPositional));
          } catch (positionalParseException) {
            positionalArgumentsList.push(tokenString);
          }
        }
      });
    }

    return {
      modelName: extractedModelName,
      methodName: extractedMethodName,
      positionalArguments: positionalArgumentsList,
      keywordArguments: keywordArgumentsObject
    };
  },

  openShellGuideModal: (activeRecordId, availableModelsList, onApplyExampleCallback) => {
    let modalBackdrop = document.getElementById("odoo-shell-guide-modal");
    if (!modalBackdrop) {
      modalBackdrop = document.createElement("div");
      modalBackdrop.id = "odoo-shell-guide-modal";
      modalBackdrop.className = "odoo-inspector-modal-backdrop";
      document.body.appendChild(modalBackdrop);
    } else {
      modalBackdrop.className = "odoo-inspector-modal-backdrop";
    }

    const inspectorContainer = document.getElementById("odoo-super-inspector-container");
    const isLightThemeActive = Boolean(inspectorContainer?.classList.contains("odoo-theme-light"));

    if (isLightThemeActive) {
      modalBackdrop.classList.add("odoo-theme-light");
    } else {
      modalBackdrop.classList.remove("odoo-theme-light");
    }

    const dialogBackgroundColor = isLightThemeActive ? "#ffffff" : "#14161e";
    const headerFooterBackgroundColor = isLightThemeActive ? "#f8fafc" : "#1a1d29";
    const borderColor = isLightThemeActive ? "#e2e8f0" : "#2e3448";
    const cardBackgroundColor = isLightThemeActive ? "#f1f5f9" : "#1a1d29";
    const codeBackgroundColor = isLightThemeActive ? "#0f172a" : "#0b0c12";
    const codeTextColor = isLightThemeActive ? "#714B67" : "#BA85AC";
    const safeActiveId = activeRecordId || 1;

    const primaryModelEntry = (availableModelsList || []).find((modelItem) => modelItem.isPrimary);
    const childModelEntry = (availableModelsList || []).find((modelItem) => modelItem.isChild);
    const currentPrimaryModel = primaryModelEntry ? primaryModelEntry.modelName : "sale.order";
    const currentChildModel = childModelEntry ? childModelEntry.modelName : "sale.order.line";

    const guideExamplesCatalog = [
      {
        title: "1. search_read - Consulta de Registros por Dominio",
        category: "LECTURA POR FILTROS",
        description: "Obtiene una lista de registros que cumplan las condiciones del dominio sin limites artificiales. Devuelve los campos indicados.",
        pythonCode: `env['${currentPrimaryModel}'].search_read([('state', '=', 'sale')], ['name', 'partner_id', 'amount_total'])`,
        modelName: currentPrimaryModel,
        methodName: "search_read",
        positionalArguments: [[["state", "=", "sale"]], ["name", "partner_id", "amount_total"]],
        keywordArguments: {}
      },
      {
        title: "2. search_read en Registros Relacionados (One2many)",
        category: "RELACION ONE2MANY / MANY2MANY",
        description: "Consulta los registros relacionados One2many vinculados al registro activo usando el ID del registro que tienes en pantalla.",
        pythonCode: `env['${currentChildModel}'].search_read([('order_id', '=', ${safeActiveId})], ['product_id', 'product_uom_qty', 'price_unit', 'price_subtotal'])`,
        modelName: currentChildModel,
        methodName: "search_read",
        positionalArguments: [[["order_id", "=", safeActiveId]], ["product_id", "product_uom_qty", "price_unit", "price_subtotal"]],
        keywordArguments: {}
      },
      {
        title: "3. read - Lectura Directa de un Registro por ID",
        category: "LECTURA DIRECTA",
        description: "Lee los valores de los campos de un ID conocido. Acepta una lista con los IDs exactos a inspeccionar.",
        pythonCode: `env['${currentPrimaryModel}'].browse([${safeActiveId}]).read(['name', 'partner_id', 'date_order', 'amount_total', 'state'])`,
        modelName: currentPrimaryModel,
        methodName: "read",
        positionalArguments: [[safeActiveId], ["name", "partner_id", "date_order", "amount_total", "state"]],
        keywordArguments: {}
      },
      {
        title: "4. write - Modificacion de un Registro Especifico",
        category: "ESCRITURA DIRECTA",
        description: "Actualiza uno o varios campos del registro activo. Los cambios se persisten inmediatamente en la base de datos.",
        pythonCode: `env['${currentPrimaryModel}'].browse([${safeActiveId}]).write({'client_order_ref': 'REF-MANUAL-2026', 'note': 'Actualizado desde Shell'})`,
        modelName: currentPrimaryModel,
        methodName: "write",
        positionalArguments: [[safeActiveId], { client_order_ref: "REF-MANUAL-2026", note: "Actualizado desde Shell" }],
        keywordArguments: {}
      },
      {
        title: "5. write Masivo - Actualizar un Campo en Todo el Modelo o por Dominio",
        category: "ESCRITURA MASIVA",
        description: "Modifica un campo en todos los registros que cumplan un filtro (o en todo el modelo usando [[]]). La extension busca los IDs correspondientes y aplica el write en una sola operacion.",
        pythonCode: `env['${currentPrimaryModel}'].search([('state', '=', 'draft')]).write({'note': 'Aprobado Masivamente'})`,
        modelName: currentPrimaryModel,
        methodName: "write",
        positionalArguments: [[["state", "=", "draft"]], { note: "Aprobado Masivamente" }],
        keywordArguments: {}
      },
      {
        title: "6. create - Creacion de un Nuevo Registro",
        category: "CREACION",
        description: "Inserta un nuevo registro en el modelo. Recibe una lista con el diccionario de valores.",
        pythonCode: `env['res.partner'].create({'name': 'Nuevo Cliente Prueba', 'is_company': True, 'email': 'prueba@cliente.com'})`,
        modelName: "res.partner",
        methodName: "create",
        positionalArguments: [[{ name: "Nuevo Cliente Prueba", is_company: true, email: "prueba@cliente.com" }]],
        keywordArguments: {}
      },
      {
        title: "7. unlink - Eliminacion de Registros",
        category: "ELIMINACION",
        description: "Elimina de forma permanente los registros indicados por su lista de IDs o por dominio de busqueda.",
        pythonCode: `env['${currentChildModel}'].browse([${safeActiveId}]).unlink()`,
        modelName: currentChildModel,
        methodName: "unlink",
        positionalArguments: [[safeActiveId]],
        keywordArguments: {}
      },
      {
        title: "8. fields_get - Inspeccion de Metadatos de Campos",
        category: "METADATOS ORM",
        description: "Devuelve la definicion tecnica completa de todos los campos del modelo (etiqueta, tipo, relaciones, almacenamiento).",
        pythonCode: `env['${currentPrimaryModel}'].fields_get(attributes=['string', 'type', 'relation', 'store'])`,
        modelName: currentPrimaryModel,
        methodName: "fields_get",
        positionalArguments: [],
        keywordArguments: { attributes: ["string", "type", "relation", "store"] }
      },
      {
        title: "9. action_confirm - Ejecucion de Accion de Negocio",
        category: "METODO DE NEGOCIO",
        description: "Dispara la logica de confirmacion nativa de Odoo sobre el registro activo.",
        pythonCode: `env['${currentPrimaryModel}'].browse([${safeActiveId}]).action_confirm()`,
        modelName: currentPrimaryModel,
        methodName: "action_confirm",
        positionalArguments: [[safeActiveId]],
        keywordArguments: {}
      }
    ];

    modalBackdrop.innerHTML = `
      <div class="odoo-inspector-modal-dialog" style="width: 92vw; max-width: 980px; max-height: 90vh; display: flex; flex-direction: column; background-color: ${dialogBackgroundColor} !important; border: 1px solid ${borderColor} !important; border-top: 4px solid var(--odoo-brand-purple, #714B67) !important; border-radius: 12px; box-shadow: 0 24px 64px rgba(0, 0, 0, 0.85); overflow: hidden; opacity: 1 !important;">
        
        <div style="padding: 14px 20px; background-color: ${headerFooterBackgroundColor} !important; border-bottom: 1px solid ${borderColor} !important; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
          <div>
            <div style="font-size: 14px; font-weight: 800; color: var(--text-highlight); letter-spacing: 0.03em;">GUIA DE USO Y EJEMPLOS DEL SHELL ORM</div>
            <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">Aprende a ejecutar consultas, lecturas, escrituras y metodos en Odoo mediante JSON-RPC sin errores.</div>
          </div>
          <button type="button" id="odoo-shell-guide-modal-close-btn" class="odoo-inspector-btn odoo-inspector-btn-close" style="padding: 6px 14px; font-size: 11px; font-weight: 700; cursor: pointer;">
            CERRAR (ESC)
          </button>
        </div>

        <div style="padding: 18px 22px; overflow-y: auto; flex: 1; display: flex; flex-direction: column; gap: 16px;">
          
          <div style="padding: 14px 16px; background-color: ${cardBackgroundColor}; border: 1px solid ${borderColor}; border-left: 4px solid var(--odoo-brand-purple, #714B67); border-radius: 8px;">
            <div style="font-size: 12px; font-weight: 800; color: var(--text-highlight); margin-bottom: 6px;">
              COMO HACER UN WRITE MASIVO A TODOS LOS REGISTROS DE UN MODELO
            </div>
            <div style="font-size: 11px; color: var(--text-main); line-height: 1.6;">
              <div>Para modificar un campo en <strong>todos los registros</strong> de un modelo o en un conjunto filtrado, dispones de dos modalidades:</div>
              <div style="margin-top: 6px; padding: 8px 10px; background: rgba(0, 0, 0, 0.2); border-radius: 6px;">
                <div><strong>1. Desde la Barra Python Directa:</strong></div>
                <div style="font-family: 'JetBrains Mono', monospace; color: ${codeTextColor}; margin-top: 2px;">env['modelo'].search([]).write({'campo': 'nuevo_valor'})</div>
                <div style="color: var(--text-muted); font-size: 10px; margin-top: 2px;">El dominio vacío <code>[]</code> selecciona todos los registros del modelo. También puedes usar filtros: <code>env['sale.order'].search([('state', '=', 'draft')]).write({'note': 'Aprobado'})</code></div>
              </div>
              <div style="margin-top: 6px; padding: 8px 10px; background: rgba(0, 0, 0, 0.2); border-radius: 6px;">
                <div><strong>2. Mediante Formulario JSON-RPC (Método write):</strong></div>
                <div>En <strong>ARGS POSICIONALES</strong> ingresa el dominio de selección o la lista de IDs como primer elemento:</div>
                <div style="font-family: 'JetBrains Mono', monospace; color: ${codeTextColor}; margin-top: 2px;">[[ ], {"campo": "nuevo_valor"}]</div>
                <div style="color: var(--text-muted); font-size: 10px; margin-top: 2px;">La extensión resolverá automáticamente los IDs de todos los registros que cumplan el dominio y ejecutará el write correspondiente.</div>
              </div>
            </div>
          </div>

          <div style="padding: 14px 16px; background-color: ${cardBackgroundColor}; border: 1px solid ${borderColor}; border-left: 4px solid #ef4444; border-radius: 8px;">
            <div style="font-size: 12px; font-weight: 800; color: #ef4444; margin-bottom: 6px;">
              POR QUE OCURRE EL ERROR: 'int' object is not subscriptable
            </div>
            <div style="font-size: 11px; color: var(--text-main); line-height: 1.6;">
              <div>Este error ocurre cuando en <strong>search_read</strong> se ingresan argumentos como <code>[[19]]</code>.</div>
              <div style="margin-top: 4px;"><strong>Causa:</strong> <code>search_read</code> espera obligatoriamente un <strong>dominio</strong> de busqueda compuesto por tuplas con formato <code>[('campo', 'operador', valor)]</code>. Al recibir el numero <code>19</code>, Odoo intenta acceder a <code>19[0]</code> para leer el nombre del campo, lo cual no es valido en Python.</div>
              <div style="margin-top: 6px; padding: 8px 10px; background: rgba(0, 0, 0, 0.2); border-radius: 6px;">
                <div>Si deseas leer el registro con ID 19 usa el metodo <strong>read</strong> con args: <code>[[19]]</code></div>
                <div style="margin-top: 2px;">Si deseas buscar por ID con <strong>search_read</strong> usa args: <code>[[["id", "=", 19]]]</code></div>
              </div>
            </div>
          </div>

          <div>
            <div style="font-size: 12px; font-weight: 800; color: var(--text-highlight); margin-bottom: 10px; letter-spacing: 0.03em;">
              CATALOGO DE EJEMPLOS PRACTICOS (HAZ CLIC PARA CARGAR EN EL SHELL)
            </div>
            <div style="display: flex; flex-direction: column; gap: 12px;">
              ${guideExamplesCatalog.map((exampleItem, exampleIndex) => {
                return `
                  <div class="odoo-inspector-card" style="padding: 14px 16px; margin: 0; background-color: ${cardBackgroundColor}; border: 1px solid ${borderColor}; border-radius: 8px;">
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; margin-bottom: 8px; flex-wrap: wrap;">
                      <div>
                        <span class="odoo-inspector-badge" style="font-size: 9px; padding: 2px 7px; background: var(--odoo-brand-purple, #714B67); color: #ffffff; font-weight: 800; margin-right: 6px;">
                          ${exampleItem.category}
                        </span>
                        <span style="font-size: 12px; font-weight: 800; color: var(--text-highlight);">
                          ${exampleItem.title}
                        </span>
                      </div>
                      <button type="button" class="odoo-inspector-copy-btn odoo-shell-apply-guide-example-btn" data-guide-index="${exampleIndex}" style="padding: 5px 12px; font-size: 11px; font-weight: 800; background: var(--odoo-brand-purple, #714B67); color: #ffffff; border: none; cursor: pointer; border-radius: 6px;">
                        CARGAR EN CONSOLA
                      </button>
                    </div>

                    <div style="font-size: 11px; color: var(--text-muted); line-height: 1.5; margin-bottom: 10px;">
                      ${exampleItem.description}
                    </div>

                    <div style="display: flex; flex-direction: column; gap: 6px;">
                      <div>
                        <div style="font-size: 10px; font-weight: 700; color: var(--text-muted); margin-bottom: 2px;">SINTAXIS PYTHON (ODOO SHELL):</div>
                        <pre style="margin: 0; padding: 8px 10px; background: ${codeBackgroundColor}; border-radius: 6px; font-family: 'JetBrains Mono', monospace; font-size: 11px; color: ${codeTextColor}; overflow-x: auto; border: 1px solid ${borderColor};"><code>${InspectorUiRenderer.escapeHtmlEntities(exampleItem.pythonCode)}</code></pre>
                      </div>

                      <div style="display: flex; gap: 10px; flex-wrap: wrap; margin-top: 4px;">
                        <div style="flex: 1; min-width: 220px;">
                          <div style="font-size: 10px; font-weight: 700; color: var(--text-muted); margin-bottom: 2px;">ARGS POSICIONALES (JSON):</div>
                          <pre style="margin: 0; padding: 6px 10px; background: ${codeBackgroundColor}; border-radius: 6px; font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--text-main); overflow-x: auto; border: 1px solid ${borderColor};"><code>${InspectorUiRenderer.escapeHtmlEntities(JSON.stringify(exampleItem.positionalArguments))}</code></pre>
                        </div>
                        <div style="flex: 1; min-width: 180px;">
                          <div style="font-size: 10px; font-weight: 700; color: var(--text-muted); margin-bottom: 2px;">KWARGS CON CLAVE (JSON):</div>
                          <pre style="margin: 0; padding: 6px 10px; background: ${codeBackgroundColor}; border-radius: 6px; font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--text-main); overflow-x: auto; border: 1px solid ${borderColor};"><code>${InspectorUiRenderer.escapeHtmlEntities(JSON.stringify(exampleItem.keywordArguments))}</code></pre>
                        </div>
                      </div>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        </div>

        <div style="padding: 12px 20px; background-color: ${headerFooterBackgroundColor} !important; border-top: 1px solid ${borderColor} !important; display: flex; justify-content: flex-end; align-items: center;">
          <button type="button" id="odoo-shell-guide-modal-footer-close-btn" class="odoo-inspector-btn odoo-inspector-btn-close" style="padding: 7px 18px; font-size: 11px; font-weight: 700; cursor: pointer;">
            CERRAR GUIA
          </button>
        </div>
      </div>
    `;

    const closeModalFunction = () => {
      modalBackdrop.style.display = "none";
      document.removeEventListener("keydown", handleEscapeKey);
    };

    const handleEscapeKey = (keyboardEvent) => {
      if (keyboardEvent.key === "Escape" || keyboardEvent.key === "Esc") {
        closeModalFunction();
      }
    };

    modalBackdrop.style.display = "flex";
    document.addEventListener("keydown", handleEscapeKey);

    document.getElementById("odoo-shell-guide-modal-close-btn")?.addEventListener("click", closeModalFunction);
    document.getElementById("odoo-shell-guide-modal-footer-close-btn")?.addEventListener("click", closeModalFunction);
    modalBackdrop.addEventListener("click", (backdropClickEvent) => {
      if (backdropClickEvent.target === modalBackdrop) {
        closeModalFunction();
      }
    });

    document.querySelectorAll(".odoo-shell-apply-guide-example-btn").forEach((applyButton) => {
      applyButton.addEventListener("click", () => {
        const exampleIndex = Number(applyButton.getAttribute("data-guide-index"));
        const selectedExample = guideExamplesCatalog[exampleIndex];
        if (selectedExample && typeof onApplyExampleCallback === "function") {
          onApplyExampleCallback(
            selectedExample.modelName,
            selectedExample.methodName,
            selectedExample.positionalArguments,
            selectedExample.keywordArguments,
            selectedExample.pythonCode
          );
        }
        closeModalFunction();
      });
    });
  },

  renderShellTab: (shellState, availableModelsList, activeRecordId, onSelectModelCallback, onExecuteCallCallback, onClearConsoleCallback) => {
    const viewportContainer = document.getElementById("odoo-inspector-content-viewport");
    if (!viewportContainer) {
      return;
    }

    const currentModelName = shellState?.selectedModelName || (availableModelsList && availableModelsList.length > 0 ? availableModelsList[0].modelName : "sale.order");
    const currentMethodName = shellState?.selectedMethodName || "search_read";
    const currentArgsText = shellState?.positionalArgsString !== undefined ? shellState.positionalArgsString : "[[]]";
    const currentKwargsText = shellState?.keywordArgsString !== undefined ? shellState.keywordArgsString : "{}";
    const executionHistoryList = Array.isArray(shellState?.executionHistoryList) ? shellState.executionHistoryList : [];
    const isExecutionInProgress = Boolean(shellState?.isExecutionInProgress);

    const modelsDatalistOptions = (availableModelsList || []).map((modelDescriptor) => {
      return `<option value="${modelDescriptor.modelName}">${modelDescriptor.label || modelDescriptor.modelName}</option>`;
    }).join("");

    viewportContainer.innerHTML = `
      <div class="odoo-inspector-section" style="margin-bottom: 12px;">
        <div class="odoo-inspector-card" style="padding: 12px 16px;">
          <div class="odoo-inspector-prop-label" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
            <span>COMANDO PYTHON DIRECTO (ESTILO ODOO SHELL)</span>
            <span style="font-size: 10px; color: var(--text-muted); font-family: monospace;">ej: env['res.partner'].search([('city', '=', 'Madrid')])</span>
          </div>
          <div style="display: flex; gap: 8px;">
            <input type="text" id="odoo-shell-python-command-input" class="odoo-inspector-search-input" placeholder="Escribe comando Python: env['res.partner'].search([('city', '=', 'Madrid')]) o env['sale.order'].browse(19).read()" style="flex: 1; padding: 7px 12px; font-family: 'JetBrains Mono', monospace; font-size: 12px; font-weight: 600;"/>
            <button type="button" id="odoo-shell-parse-python-btn" class="odoo-inspector-copy-btn" ${isExecutionInProgress ? 'disabled' : ''} style="padding: 7px 14px; font-size: 11px; font-weight: 700; background: var(--odoo-brand-purple, #714B67); color: #ffffff; border: none; cursor: ${isExecutionInProgress ? 'not-allowed' : 'pointer'}; opacity: ${isExecutionInProgress ? '0.6' : '1'}; border-radius: 6px; white-space: nowrap;">
              EJECUTAR PYTHON
            </button>
          </div>
        </div>
      </div>

      <div class="odoo-inspector-section" style="margin-bottom: 12px;">
        <div class="odoo-inspector-card" style="padding: 12px 16px;">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
            <div style="flex: 1; min-width: 220px;">
              <div class="odoo-inspector-prop-label">MODELO ORM OBJETIVO</div>
              <input list="odoo-shell-models-datalist" id="odoo-shell-model-input" class="odoo-inspector-search-input" value="${currentModelName}" placeholder="Escribe o selecciona modelo (ej: sale.order, sale.order.line)..." style="margin-top: 4px; padding: 6px 10px; font-family: monospace; font-size: 12px; font-weight: 700; width: 100%; box-sizing: border-box;"/>
              <datalist id="odoo-shell-models-datalist">
                ${modelsDatalistOptions}
              </datalist>
            </div>
            <div>
              <div class="odoo-inspector-prop-label">METODO ORM</div>
              <div style="display: flex; gap: 6px; margin-top: 4px;">
                <select id="odoo-shell-method-selector" class="odoo-inspector-search-input" style="padding: 6px 10px; cursor: pointer; font-family: monospace; font-size: 12px; font-weight: 700;">
                  <option value="search_read" ${currentMethodName === 'search_read' ? 'selected' : ''}>search_read</option>
                  <option value="search" ${currentMethodName === 'search' ? 'selected' : ''}>search</option>
                  <option value="read" ${currentMethodName === 'read' ? 'selected' : ''}>read</option>
                  <option value="write" ${currentMethodName === 'write' ? 'selected' : ''}>write</option>
                  <option value="create" ${currentMethodName === 'create' ? 'selected' : ''}>create</option>
                  <option value="unlink" ${currentMethodName === 'unlink' ? 'selected' : ''}>unlink</option>
                  <option value="fields_get" ${currentMethodName === 'fields_get' ? 'selected' : ''}>fields_get</option>
                  <option value="name_search" ${currentMethodName === 'name_search' ? 'selected' : ''}>name_search</option>
                  <option value="custom" ${!['search_read', 'search', 'read', 'write', 'create', 'unlink', 'fields_get', 'name_search'].includes(currentMethodName) ? 'selected' : ''}>[Metodo personalizado...]</option>
                </select>
                <input type="text" id="odoo-shell-custom-method-input" class="odoo-inspector-search-input" placeholder="Nombre metodo..." value="${currentMethodName}" style="display: ${!['search_read', 'search', 'read', 'write', 'create', 'unlink', 'fields_get', 'name_search'].includes(currentMethodName) ? 'block' : 'none'}; padding: 6px 10px; font-family: monospace; font-size: 12px; font-weight: 700; width: 140px;"/>
              </div>
            </div>
            <div style="align-self: flex-end; display: flex; gap: 8px; flex-wrap: wrap;">
              <button type="button" id="odoo-shell-open-guide-btn" class="odoo-inspector-copy-btn" style="padding: 7px 14px; font-size: 11px; font-weight: 700; background: var(--odoo-brand-purple, #714B67); color: #ffffff; border: none; cursor: pointer; border-radius: 6px;">
                GUIA Y EJEMPLOS
              </button>
              <button type="button" id="odoo-shell-clear-console-btn" class="odoo-inspector-btn" style="padding: 7px 12px; font-size: 11px;">
                LIMPIAR CONSOLA
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="odoo-inspector-section" style="margin-bottom: 12px;">
        <div class="odoo-inspector-prop-label" style="margin-bottom: 6px;">COMANDOS RAPIDOS (PLANTILLAS)</div>
        <div style="display: flex; gap: 6px; overflow-x: auto; padding-bottom: 4px;">
          <button type="button" class="odoo-inspector-filter-pill odoo-shell-snippet-btn" data-snippet-type="search_read" style="padding: 5px 10px; font-size: 11px; border-radius: 6px; font-weight: 700; cursor: pointer; border: 1px solid var(--border-color); background: var(--card-bg); color: var(--text-main);">
            search_read
          </button>
          <button type="button" class="odoo-inspector-filter-pill odoo-shell-snippet-btn" data-snippet-type="read" style="padding: 5px 10px; font-size: 11px; border-radius: 6px; font-weight: 700; cursor: pointer; border: 1px solid var(--border-color); background: var(--card-bg); color: var(--text-main);">
            read
          </button>
          <button type="button" class="odoo-inspector-filter-pill odoo-shell-snippet-btn" data-snippet-type="write" style="padding: 5px 10px; font-size: 11px; border-radius: 6px; font-weight: 700; cursor: pointer; border: 1px solid var(--border-color); background: var(--card-bg); color: var(--text-main);">
            write
          </button>
          <button type="button" class="odoo-inspector-filter-pill odoo-shell-snippet-btn" data-snippet-type="create" style="padding: 5px 10px; font-size: 11px; border-radius: 6px; font-weight: 700; cursor: pointer; border: 1px solid var(--border-color); background: var(--card-bg); color: var(--text-main);">
            create
          </button>
          <button type="button" class="odoo-inspector-filter-pill odoo-shell-snippet-btn" data-snippet-type="unlink" style="padding: 5px 10px; font-size: 11px; border-radius: 6px; font-weight: 700; cursor: pointer; border: 1px solid var(--border-color); background: var(--card-bg); color: var(--text-main);">
            unlink
          </button>
          <button type="button" class="odoo-inspector-filter-pill odoo-shell-snippet-btn" data-snippet-type="fields_get" style="padding: 5px 10px; font-size: 11px; border-radius: 6px; font-weight: 700; cursor: pointer; border: 1px solid var(--border-color); background: var(--card-bg); color: var(--text-main);">
            fields_get
          </button>
          <button type="button" class="odoo-inspector-filter-pill odoo-shell-snippet-btn" data-snippet-type="confirm" style="padding: 5px 10px; font-size: 11px; border-radius: 6px; font-weight: 700; cursor: pointer; border: 1px solid var(--border-color); background: var(--card-bg); color: var(--text-main);">
            action_confirm
          </button>
        </div>
      </div>

      <div class="odoo-inspector-section" style="margin-bottom: 12px;">
        <div style="display: flex; gap: 10px; flex-wrap: wrap;">
          <div style="flex: 1; min-width: 250px;">
            <div class="odoo-inspector-prop-label" style="display: flex; justify-content: space-between; margin-bottom: 4px;">
              <span>ARGS POSICIONALES (ARRAY JSON)</span>
              <span id="odoo-shell-args-error-badge" style="color: #ef4444; font-size: 10px; display: none;">JSON invalido</span>
            </div>
            <textarea id="odoo-shell-args-input" class="odoo-inspector-search-input" rows="3" style="width: 100%; box-sizing: border-box; padding: 8px 10px; font-family: 'JetBrains Mono', monospace; font-size: 12px; line-height: 1.4; resize: vertical;">${InspectorUiRenderer.escapeHtmlEntities(currentArgsText)}</textarea>
          </div>
          <div style="flex: 1; min-width: 250px;">
            <div class="odoo-inspector-prop-label" style="display: flex; justify-content: space-between; margin-bottom: 4px;">
              <span>KWARGS CON CLAVE (OBJETO JSON)</span>
              <span id="odoo-shell-kwargs-error-badge" style="color: #ef4444; font-size: 10px; display: none;">JSON invalido</span>
            </div>
            <textarea id="odoo-shell-kwargs-input" class="odoo-inspector-search-input" rows="3" style="width: 100%; box-sizing: border-box; padding: 8px 10px; font-family: 'JetBrains Mono', monospace; font-size: 12px; line-height: 1.4; resize: vertical;">${InspectorUiRenderer.escapeHtmlEntities(currentKwargsText)}</textarea>
          </div>
        </div>
      </div>

      <div class="odoo-inspector-section" style="margin-bottom: 14px; display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;">
        <div style="font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--text-muted);" id="odoo-shell-preview-call-text">
          env['${currentModelName}'].${currentMethodName}(...)
        </div>
        <button type="button" id="odoo-shell-execute-call-btn" class="odoo-inspector-copy-btn" ${isExecutionInProgress ? 'disabled' : ''} style="padding: 8px 18px; font-size: 12px; font-weight: 800; background: var(--odoo-brand-purple, #714B67); color: #ffffff; border: none; cursor: ${isExecutionInProgress ? 'not-allowed' : 'pointer'}; opacity: ${isExecutionInProgress ? '0.6' : '1'}; border-radius: 6px; display: flex; align-items: center; gap: 8px;">
          ${isExecutionInProgress ? `<div class="odoo-inspector-spinner" style="width: 14px; height: 14px; border-width: 2px;"></div> EJECUTANDO...` : `EJECUTAR EN ORM (Ctrl + Enter)`}
        </button>
      </div>

      <div class="odoo-inspector-section">
        <div class="odoo-inspector-prop-label" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
          <div style="display: flex; align-items: center; gap: 8px;">
            <span>TERMINAL DE SALIDA (${executionHistoryList.length} OPERACIONES)</span>
            <button type="button" id="odoo-shell-expand-terminal-btn" class="odoo-inspector-btn" style="padding: 2px 8px; font-size: 10px; font-weight: 700; display: inline-flex; align-items: center; gap: 4px; cursor: pointer;" title="Ver consola en ventana expandida con scroll libre">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="15 3 21 3 21 9"></polyline>
                <polyline points="9 21 3 21 3 15"></polyline>
                <line x1="21" y1="3" x2="14" y2="10"></line>
                <line x1="3" y1="21" x2="10" y2="14"></line>
              </svg>
              EXPANDIR CONSOLA
            </button>
          </div>
          <span style="font-size: 10px; color: var(--text-muted); font-family: monospace;">JSON-RPC 2.0 / PostgreSQL</span>
        </div>
        <div id="odoo-shell-terminal-viewport" style="display: flex; flex-direction: column; gap: 10px; min-height: 280px; max-height: 520px; overflow-y: auto; background: var(--code-bg, #0b0c12); border: 1px solid var(--border-color); border-radius: 8px; padding: 14px; box-sizing: border-box;">
          ${executionHistoryList.length === 0 ? `
            <div style="color: var(--text-muted); font-family: 'JetBrains Mono', monospace; font-size: 12px; line-height: 1.6; padding: 20px 10px; text-align: center;">
              <div style="font-weight: 700; color: var(--text-main); margin-bottom: 4px;">CONSOLA ORM EN VIVO</div>
              <div>Escribe una llamada o selecciona un comando rapido y pulsa Ejecutar en ORM.</div>
              <div style="font-size: 11px; margin-top: 8px; color: var(--text-muted);">Las consultas se ejecutan directamente en tu base de datos Odoo con tu usuario activo.</div>
            </div>
          ` : executionHistoryList.map((historyItem, historyIndex) => {
            const isSuccess = historyItem.isSuccessful;
            const badgeBackground = isSuccess ? '#10b981' : '#ef4444';
            const badgeLabel = isSuccess ? `EXITO (${historyItem.executionDurationMs || 0} ms)` : `ERROR (${historyItem.executionDurationMs || 0} ms)`;
            const formattedResultJson = historyItem.responseResult !== undefined ? JSON.stringify(historyItem.responseResult, null, 2) : "";
            const recordsCountBadge = Array.isArray(historyItem.responseResult) ? `<span class="odoo-inspector-badge" style="background: var(--odoo-brand-purple, #714B67); color: #ffffff; font-size: 9px; padding: 1px 6px;">${historyItem.responseResult.length} registros</span>` : "";

            return `
              <div class="odoo-inspector-card odoo-shell-history-block" style="padding: 12px 14px; margin: 0; background: var(--card-bg, #14161e); border-left: 4px solid ${badgeBackground};">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; margin-bottom: 8px; flex-wrap: wrap;">
                  <div>
                    <span style="font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--text-muted); font-weight: 700;">[${historyItem.timestamp || "00:00:00"}]</span>
                    <span style="font-family: 'JetBrains Mono', monospace; font-size: 12px; color: var(--text-main); font-weight: 800; margin-left: 6px;">env['${historyItem.modelName}'].${historyItem.methodName}(...)</span>
                  </div>
                  <div style="display: flex; align-items: center; gap: 6px;">
                    ${recordsCountBadge}
                    <span class="odoo-inspector-badge" style="background: ${badgeBackground}; color: #ffffff; font-weight: 700;">
                      ${badgeLabel}
                    </span>
                    <button type="button" class="odoo-inspector-copy-btn odoo-shell-copy-output-btn" data-history-index="${historyIndex}">
                      COPIAR
                    </button>
                  </div>
                </div>

                ${isSuccess ? `
                  <pre style="margin: 0; padding: 10px; background: var(--code-bg, #0b0c10); border: 1px solid var(--border-color); border-radius: 6px; font-family: 'JetBrains Mono', monospace; font-size: 11px; line-height: 1.45; color: var(--text-main); overflow-x: auto; max-height: 260px;"><code>${InspectorUiRenderer.escapeHtmlEntities(formattedResultJson)}</code></pre>
                ` : `
                  <div style="padding: 10px; background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.3); border-radius: 6px; color: #ef4444; font-family: 'JetBrains Mono', monospace; font-size: 11px; line-height: 1.5; overflow-x: auto;">
                    <div style="font-weight: 700; margin-bottom: 4px;">${InspectorUiRenderer.escapeHtmlEntities(historyItem.errorMessage || "Error en llamada ORM")}</div>
                    ${historyItem.errorDetails ? `<pre style="margin: 0; font-size: 10px; white-space: pre-wrap; color: var(--text-muted);">${InspectorUiRenderer.escapeHtmlEntities(typeof historyItem.errorDetails === 'object' ? JSON.stringify(historyItem.errorDetails, null, 2) : String(historyItem.errorDetails))}</pre>` : ""}
                  </div>
                `}
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;

    const modelInputElement = document.getElementById("odoo-shell-model-input");
    const methodSelectorElement = document.getElementById("odoo-shell-method-selector");
    const customMethodInputElement = document.getElementById("odoo-shell-custom-method-input");
    const argsInputElement = document.getElementById("odoo-shell-args-input");
    const kwargsInputElement = document.getElementById("odoo-shell-kwargs-input");
    const previewCallElement = document.getElementById("odoo-shell-preview-call-text");
    const executeButtonElement = document.getElementById("odoo-shell-execute-call-btn");
    const clearButtonElement = document.getElementById("odoo-shell-clear-console-btn");
    const argsErrorBadge = document.getElementById("odoo-shell-args-error-badge");
    const kwargsErrorBadge = document.getElementById("odoo-shell-kwargs-error-badge");
    const pythonCommandInputElement = document.getElementById("odoo-shell-python-command-input");
    const parsePythonButtonElement = document.getElementById("odoo-shell-parse-python-btn");

    const getEffectiveMethodName = () => {
      if (methodSelectorElement.value === "custom") {
        return customMethodInputElement.value.trim() || "custom_method";
      }
      return methodSelectorElement.value;
    };

    const updatePreviewCall = () => {
      const activeModel = modelInputElement.value.trim() || "sale.order";
      const activeMethod = getEffectiveMethodName();
      if (previewCallElement) {
        previewCallElement.textContent = `env['${activeModel}'].${activeMethod}(...)`;
      }
    };

    modelInputElement?.addEventListener("change", () => {
      updatePreviewCall();
      onSelectModelCallback(modelInputElement.value.trim());
    });
    modelInputElement?.addEventListener("input", updatePreviewCall);

    methodSelectorElement?.addEventListener("change", () => {
      if (methodSelectorElement.value === "custom") {
        customMethodInputElement.style.display = "block";
      } else {
        customMethodInputElement.style.display = "none";
      }
      updatePreviewCall();
    });

    customMethodInputElement?.addEventListener("input", updatePreviewCall);

    document.querySelectorAll(".odoo-shell-snippet-btn").forEach((snippetButton) => {
      snippetButton.addEventListener("click", () => {
        const snippetType = snippetButton.getAttribute("data-snippet-type");
        const safeActiveId = activeRecordId || 1;

        if (snippetType === "search_read") {
          methodSelectorElement.value = "search_read";
          customMethodInputElement.style.display = "none";
          argsInputElement.value = "[[]]";
          kwargsInputElement.value = "{}";
        } else if (snippetType === "read") {
          methodSelectorElement.value = "read";
          customMethodInputElement.style.display = "none";
          argsInputElement.value = `[[${safeActiveId}]]`;
          kwargsInputElement.value = "{}";
        } else if (snippetType === "write") {
          methodSelectorElement.value = "write";
          customMethodInputElement.style.display = "none";
          argsInputElement.value = `[[${safeActiveId}], {}]`;
          kwargsInputElement.value = "{}";
        } else if (snippetType === "create") {
          methodSelectorElement.value = "create";
          customMethodInputElement.style.display = "none";
          argsInputElement.value = `[{}]`;
          kwargsInputElement.value = "{}";
        } else if (snippetType === "unlink") {
          methodSelectorElement.value = "unlink";
          customMethodInputElement.style.display = "none";
          argsInputElement.value = `[[${safeActiveId}]]`;
          kwargsInputElement.value = "{}";
        } else if (snippetType === "fields_get") {
          methodSelectorElement.value = "fields_get";
          customMethodInputElement.style.display = "none";
          argsInputElement.value = "[]";
          kwargsInputElement.value = '{"attributes": ["string", "type", "relation", "store"]}';
        } else if (snippetType === "confirm") {
          methodSelectorElement.value = "custom";
          customMethodInputElement.style.display = "block";
          customMethodInputElement.value = "action_confirm";
          argsInputElement.value = `[[${safeActiveId}]]`;
          kwargsInputElement.value = "{}";
        }
        updatePreviewCall();
      });
    });

    const triggerExecution = async () => {
      if (isExecutionInProgress) {
        return;
      }

      let isInputValid = true;
      let parsedArgs = [];
      let parsedKwargs = {};

      try {
        parsedArgs = JSON.parse(argsInputElement.value.trim() || "[]");
        if (!Array.isArray(parsedArgs)) {
          parsedArgs = [parsedArgs];
        }
        if (argsErrorBadge) {
          argsErrorBadge.style.display = "none";
        }
      } catch (argsParseException) {
        if (argsErrorBadge) {
          argsErrorBadge.style.display = "inline";
        }
        isInputValid = false;
      }

      try {
        parsedKwargs = JSON.parse(kwargsInputElement.value.trim() || "{}");
        if (typeof parsedKwargs !== "object" || Array.isArray(parsedKwargs)) {
          parsedKwargs = {};
        }
        if (kwargsErrorBadge) {
          kwargsErrorBadge.style.display = "none";
        }
      } catch (kwargsParseException) {
        if (kwargsErrorBadge) {
          kwargsErrorBadge.style.display = "inline";
        }
        isInputValid = false;
      }

      if (!isInputValid) {
        return;
      }

      const effectiveModel = modelInputElement.value.trim() || "sale.order";
      const effectiveMethod = getEffectiveMethodName();

      if ((effectiveMethod === "write" || effectiveMethod === "unlink") && Array.isArray(parsedArgs) && parsedArgs.length >= 1) {
        const firstArgument = parsedArgs[0];
        const isEmptyDomainArray = Array.isArray(firstArgument) && (
          firstArgument.length === 0 ||
          (firstArgument.length === 1 && Array.isArray(firstArgument[0]) && firstArgument[0].length === 0)
        );

        if (isEmptyDomainArray) {
          const actionVerb = effectiveMethod === "write" ? "modificara" : "eliminara";
          const confirmedByUser = await InspectorUiRenderer.showConfirmDialog({
            title: "CONFIRMACION DE ACCION MASIVA",
            modelName: effectiveModel,
            methodName: effectiveMethod,
            scopeLabel: "TODOS LOS REGISTROS ([])",
            message: `Has establecido un dominio vacio []. Esta operacion ${actionVerb} de forma irreversible TODOS los registros existentes en la tabla del modelo '${effectiveModel}'. ¿Deseas confirmar la ejecucion en Odoo?`
          });
          if (!confirmedByUser) {
            return;
          }
        }
      }

      onExecuteCallCallback(
        effectiveModel,
        effectiveMethod,
        parsedArgs,
        parsedKwargs,
        argsInputElement.value,
        kwargsInputElement.value
      );
    };

    const executePythonCommandDirectly = () => {
      if (isExecutionInProgress) {
        return;
      }
      const rawPythonText = pythonCommandInputElement?.value?.trim();
      if (!rawPythonText) {
        return;
      }
      const parsedCommandOutcome = InspectorUiRenderer.parsePythonCommandString(rawPythonText);
      if (!parsedCommandOutcome) {
        alert("Sintaxis no reconocida. Usa formato: env['modelo'].metodo(args) o self.env['modelo'].metodo(args)");
        return;
      }

      modelInputElement.value = parsedCommandOutcome.modelName;
      onSelectModelCallback(parsedCommandOutcome.modelName);

      const standardMethodOptions = ["search_read", "search", "read", "write", "create", "unlink", "fields_get", "name_search"];
      if (standardMethodOptions.includes(parsedCommandOutcome.methodName)) {
        methodSelectorElement.value = parsedCommandOutcome.methodName;
        customMethodInputElement.style.display = "none";
      } else {
        methodSelectorElement.value = "custom";
        customMethodInputElement.style.display = "block";
        customMethodInputElement.value = parsedCommandOutcome.methodName;
      }

      argsInputElement.value = JSON.stringify(parsedCommandOutcome.positionalArguments);
      kwargsInputElement.value = JSON.stringify(parsedCommandOutcome.keywordArguments);
      updatePreviewCall();
      triggerExecution();
    };

    const openGuideButtonElement = document.getElementById("odoo-shell-open-guide-btn");
    openGuideButtonElement?.addEventListener("click", () => {
      InspectorUiRenderer.openShellGuideModal(
        activeRecordId,
        availableModelsList,
        (selectedModelName, selectedMethodName, positionalArgsList, keywordArgsObject, rawPythonSyntax) => {
          modelInputElement.value = selectedModelName;
          onSelectModelCallback(selectedModelName);

          const standardMethodOptions = ["search_read", "search", "read", "write", "create", "unlink", "fields_get", "name_search"];
          if (standardMethodOptions.includes(selectedMethodName)) {
            methodSelectorElement.value = selectedMethodName;
            customMethodInputElement.style.display = "none";
          } else {
            methodSelectorElement.value = "custom";
            customMethodInputElement.style.display = "block";
            customMethodInputElement.value = selectedMethodName;
          }

          argsInputElement.value = JSON.stringify(positionalArgsList);
          kwargsInputElement.value = JSON.stringify(keywordArgsObject);
          if (pythonCommandInputElement && rawPythonSyntax) {
            pythonCommandInputElement.value = rawPythonSyntax;
          }
          updatePreviewCall();
        }
      );
    });

    executeButtonElement?.addEventListener("click", triggerExecution);
    clearButtonElement?.addEventListener("click", onClearConsoleCallback);
    parsePythonButtonElement?.addEventListener("click", executePythonCommandDirectly);

    pythonCommandInputElement?.addEventListener("keydown", (keyboardEvent) => {
      if (keyboardEvent.key === "Enter") {
        keyboardEvent.preventDefault();
        executePythonCommandDirectly();
      }
    });

    const handleKeydownShortcut = (keyboardEvent) => {
      if ((keyboardEvent.ctrlKey || keyboardEvent.metaKey) && keyboardEvent.key === "Enter") {
        keyboardEvent.preventDefault();
        triggerExecution();
      }
    };

    argsInputElement?.addEventListener("keydown", handleKeydownShortcut);
    kwargsInputElement?.addEventListener("keydown", handleKeydownShortcut);

    document.querySelectorAll(".odoo-shell-copy-output-btn").forEach((copyButton) => {
      copyButton.addEventListener("click", () => {
        const targetIndex = Number(copyButton.getAttribute("data-history-index"));
        const targetHistoryEntry = executionHistoryList[targetIndex];
        if (targetHistoryEntry) {
          const textToCopy = targetHistoryEntry.isSuccessful
            ? JSON.stringify(targetHistoryEntry.responseResult, null, 2)
            : targetHistoryEntry.errorMessage;
          InspectorUiRenderer.copyTextToClipboard(textToCopy, copyButton, "COPIADO!");
        }
      });
    });

    document.getElementById("odoo-shell-expand-terminal-btn")?.addEventListener("click", () => {
      InspectorUiRenderer.openExpandedConsoleModal(executionHistoryList, onClearConsoleCallback);
    });

    document.getElementById("odoo-shell-terminal-viewport")?.addEventListener("dblclick", () => {
      InspectorUiRenderer.openExpandedConsoleModal(executionHistoryList, onClearConsoleCallback);
    });
  },

  openExpandedConsoleModal: (executionHistoryList, onClearConsoleCallback) => {
    const existingModalElement = document.getElementById("odoo-expanded-console-modal-overlay");
    if (existingModalElement) {
      existingModalElement.remove();
    }

    const inspectorContainer = document.getElementById("odoo-super-inspector-container");
    const isLightThemeActive = Boolean(inspectorContainer?.classList.contains("odoo-theme-light"));
    const dialogBackgroundColor = isLightThemeActive ? "#ffffff" : "#14161e";
    const headerFooterBackgroundColor = isLightThemeActive ? "#f8fafc" : "#1a1d29";
    const borderColor = isLightThemeActive ? "#e2e8f0" : "#2e3448";
    const textColorPrimary = isLightThemeActive ? "#111827" : "#f3f4f6";
    const textColorMuted = isLightThemeActive ? "#4b5563" : "#9ca3af";

    const modalOverlayElement = document.createElement("div");
    modalOverlayElement.id = "odoo-expanded-console-modal-overlay";
    modalOverlayElement.className = "odoo-inspector-modal-backdrop";
    modalOverlayElement.classList.add(isLightThemeActive ? "odoo-theme-light" : "odoo-theme-dark");
    modalOverlayElement.style.cssText = "position: fixed; inset: 0; z-index: 2147483647; background: rgba(10, 11, 16, 0.78); backdrop-filter: blur(8px); display: flex; align-items: center; justify-content: center; padding: 20px; box-sizing: border-box;";

    const historyItemsCount = Array.isArray(executionHistoryList) ? executionHistoryList.length : 0;

    modalOverlayElement.innerHTML = `
      <div class="odoo-inspector-modal-dialog" style="width: 95vw; max-width: 1300px; height: 90vh; background: ${dialogBackgroundColor} !important; border: 1px solid ${borderColor} !important; border-top: 4px solid var(--odoo-brand-purple, #714B67) !important; border-radius: 12px; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 24px 64px rgba(0,0,0,0.85); font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
        <div style="padding: 14px 20px; background: ${headerFooterBackgroundColor}; border-bottom: 1px solid ${borderColor}; display: flex; justify-content: space-between; align-items: center;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <div style="font-size: 14px; font-weight: 800; color: ${textColorPrimary}; letter-spacing: 0.03em;">
              CONSOLA ORM EN VIVO (VISTA EXPANDIDA)
            </div>
            <span class="odoo-inspector-badge" style="background: var(--odoo-brand-purple, #714B67); color: #ffffff; font-size: 10px; font-weight: 700;">
              ${historyItemsCount} OPERACIONES
            </span>
          </div>
          <div style="display: flex; align-items: center; gap: 10px;">
            <button type="button" id="odoo-expanded-console-copy-all-btn" class="odoo-inspector-copy-btn" style="padding: 6px 12px; font-size: 11px;">
              COPIAR TODO
            </button>
            <button type="button" id="odoo-expanded-console-clear-btn" class="odoo-inspector-btn" style="padding: 6px 12px; font-size: 11px;">
              LIMPIAR
            </button>
            <button type="button" id="odoo-expanded-console-close-btn" class="odoo-inspector-btn" style="padding: 6px 12px; font-size: 11px; font-weight: 700;">
              ✕ CERRAR (ESC)
            </button>
          </div>
        </div>

        <div id="odoo-expanded-console-content" style="flex: 1; overflow-y: auto; overflow-x: auto; padding: 20px; display: flex; flex-direction: column; gap: 12px; background: var(--code-bg, #0b0c12);">
          ${historyItemsCount === 0 ? `
            <div style="color: ${textColorMuted}; font-family: 'JetBrains Mono', monospace; font-size: 13px; text-align: center; padding: 60px 20px;">
              No hay operaciones registradas en el historial de la consola.
            </div>
          ` : executionHistoryList.map((historyItem, historyIndex) => {
            const isSuccess = historyItem.isSuccessful;
            const badgeBackground = isSuccess ? '#10b981' : '#ef4444';
            const badgeLabel = isSuccess ? `EXITO (${historyItem.executionDurationMs || 0} ms)` : `ERROR (${historyItem.executionDurationMs || 0} ms)`;
            const formattedResultJson = historyItem.responseResult !== undefined ? JSON.stringify(historyItem.responseResult, null, 2) : "";
            const recordsCountBadge = Array.isArray(historyItem.responseResult) ? `<span class="odoo-inspector-badge" style="background: var(--odoo-brand-purple, #714B67); color: #ffffff; font-size: 10px; padding: 2px 8px;">${historyItem.responseResult.length} registros</span>` : "";

            return `
              <div class="odoo-inspector-card" style="padding: 14px 16px; margin: 0; background: var(--card-bg, #14161e); border-left: 4px solid ${badgeBackground};">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; flex-wrap: wrap; gap: 8px;">
                  <div>
                    <span style="font-family: 'JetBrains Mono', monospace; font-size: 11px; color: ${textColorMuted}; font-weight: 700;">[${historyItem.timestamp || "00:00:00"}]</span>
                    <span style="font-family: 'JetBrains Mono', monospace; font-size: 13px; color: var(--text-main); font-weight: 800; margin-left: 8px;">env['${historyItem.modelName}'].${historyItem.methodName}(...)</span>
                  </div>
                  <div style="display: flex; align-items: center; gap: 8px;">
                    ${recordsCountBadge}
                    <span class="odoo-inspector-badge" style="background: ${badgeBackground}; color: #ffffff; font-weight: 700;">
                      ${badgeLabel}
                    </span>
                    <button type="button" class="odoo-inspector-copy-btn odoo-expanded-item-copy-btn" data-modal-item-index="${historyIndex}">
                      COPIAR BLOQUE
                    </button>
                  </div>
                </div>

                ${isSuccess ? `
                  <pre style="margin: 0; padding: 12px 14px; background: var(--code-bg, #0b0c10); border: 1px solid ${borderColor}; border-radius: 6px; font-family: 'JetBrains Mono', monospace; font-size: 12px; line-height: 1.5; color: #f3f4f6; overflow-x: auto; max-height: 480px;"><code>${InspectorUiRenderer.escapeHtmlEntities(formattedResultJson)}</code></pre>
                ` : `
                  <div style="padding: 12px 14px; background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.3); border-radius: 6px; color: #ef4444; font-family: 'JetBrains Mono', monospace; font-size: 12px; line-height: 1.5; overflow-x: auto;">
                    <div style="font-weight: 700; margin-bottom: 6px;">${InspectorUiRenderer.escapeHtmlEntities(historyItem.errorMessage || "Error en llamada ORM")}</div>
                    ${historyItem.errorDetails ? `<pre style="margin: 0; font-size: 11px; white-space: pre-wrap; color: ${textColorMuted};">${InspectorUiRenderer.escapeHtmlEntities(typeof historyItem.errorDetails === 'object' ? JSON.stringify(historyItem.errorDetails, null, 2) : String(historyItem.errorDetails))}</pre>` : ""}
                  </div>
                `}
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;

    document.body.appendChild(modalOverlayElement);

    const closeModalFunction = () => {
      document.removeEventListener("keydown", escapeKeyHandler);
      modalOverlayElement.remove();
    };

    const escapeKeyHandler = (keyboardEvent) => {
      if (keyboardEvent.key === "Escape" || keyboardEvent.key === "Esc") {
        keyboardEvent.stopPropagation();
        closeModalFunction();
      }
    };

    document.addEventListener("keydown", escapeKeyHandler);

    modalOverlayElement.querySelector("#odoo-expanded-console-close-btn")?.addEventListener("click", closeModalFunction);

    modalOverlayElement.addEventListener("click", (mouseClickEvent) => {
      if (mouseClickEvent.target === modalOverlayElement) {
        closeModalFunction();
      }
    });

    modalOverlayElement.querySelectorAll(".odoo-expanded-item-copy-btn").forEach((itemCopyButton) => {
      itemCopyButton.addEventListener("click", () => {
        const itemIndex = Number(itemCopyButton.getAttribute("data-modal-item-index"));
        const targetItem = executionHistoryList[itemIndex];
        if (targetItem) {
          const rawContent = targetItem.responseResult !== undefined ? JSON.stringify(targetItem.responseResult, null, 2) : (targetItem.errorMessage || "");
          navigator.clipboard.writeText(rawContent).then(() => {
            const originalLabel = itemCopyButton.textContent;
            itemCopyButton.textContent = "COPIADO";
            setTimeout(() => {
              itemCopyButton.textContent = originalLabel;
            }, 1500);
          });
        }
      });
    });

    modalOverlayElement.querySelector("#odoo-expanded-console-copy-all-btn")?.addEventListener("click", () => {
      const fullTextToCopy = executionHistoryList.map((item) => {
        const itemHeader = `[${item.timestamp}] env['${item.modelName}'].${item.methodName}(...)`;
        const itemBody = item.responseResult !== undefined ? JSON.stringify(item.responseResult, null, 2) : (item.errorMessage || "");
        return `${itemHeader}\n${itemBody}\n`;
      }).join("\n---\n\n");
      navigator.clipboard.writeText(fullTextToCopy).then(() => {
        const copyAllBtn = modalOverlayElement.querySelector("#odoo-expanded-console-copy-all-btn");
        if (copyAllBtn) {
          copyAllBtn.textContent = "COPIADO";
          setTimeout(() => {
            copyAllBtn.textContent = "COPIAR TODO";
          }, 1500);
        }
      });
    });

    modalOverlayElement.querySelector("#odoo-expanded-console-clear-btn")?.addEventListener("click", () => {
      if (typeof onClearConsoleCallback === "function") {
        onClearConsoleCallback();
      }
      closeModalFunction();
    });
  },

  formatDataForClipboard: (rawDataObject) => {
    if (!rawDataObject) {
      return "{}";
    }
    if (Array.isArray(rawDataObject.children)) {
      const flattenedData = {};
      for (const singleChild of rawDataObject.children) {
        flattenedData[singleChild.name] = singleChild.content || singleChild.contentType;
      }
      return JSON.stringify(flattenedData, null, 2);
    }
    return JSON.stringify(rawDataObject, (keyName, keyValue) => {
      if (keyValue && typeof keyValue === "object" && keyValue.__isFunction__) {
        return keyValue.sourceCode || `function ${keyValue.name || "anonymous"}() {}`;
      }
      return keyValue;
    }, 2);
  },

  buildInteractiveTreeHtml: (
    dataValue,
    rootKeyName = null,
    currentDepthLevel = 0,
    isInitialRootLevel = true,
    componentId = null,
    sectionKey = null,
    currentPathSegments = []
  ) => {
    if (dataValue === null) {
      const nullValueHtml = `<span class="odoo-owl-tree-val-null" style="color: #94a3b8; font-style: italic;">null</span>`;
      if (rootKeyName === null) {
        return nullValueHtml;
      }
      return `
        <div class="odoo-owl-node-row" style="display: flex; align-items: baseline; gap: 4px; padding: 1px 0; font-family: 'JetBrains Mono', monospace; font-size: 11px; line-height: 1.5;">
          <span style="width: 14px; display: inline-block;"></span>
          <span class="odoo-owl-node-key" style="color: #BA85AC; font-weight: 600;">${InspectorUiRenderer.escapeHtmlEntities(rootKeyName)}</span><span style="color: var(--text-muted); margin-right: 4px;">:</span>
          ${nullValueHtml}
        </div>
      `;
    }

    if (dataValue === undefined) {
      const undefinedValueHtml = `<span class="odoo-owl-tree-val-undefined" style="color: #64748b; font-style: italic;">undefined</span>`;
      if (rootKeyName === null) {
        return undefinedValueHtml;
      }
      return `
        <div class="odoo-owl-node-row" style="display: flex; align-items: baseline; gap: 4px; padding: 1px 0; font-family: 'JetBrains Mono', monospace; font-size: 11px; line-height: 1.5;">
          <span style="width: 14px; display: inline-block;"></span>
          <span class="odoo-owl-node-key" style="color: #BA85AC; font-weight: 600;">${InspectorUiRenderer.escapeHtmlEntities(rootKeyName)}</span><span style="color: var(--text-muted); margin-right: 4px;">:</span>
          ${undefinedValueHtml}
        </div>
      `;
    }

    const isGetterObject = Boolean(dataValue && typeof dataValue === "object" && dataValue.__isGetter__);
    const isGetterString = dataValue === "(...)";
    if (isGetterObject || isGetterString) {
      const pathJsonString = JSON.stringify(currentPathSegments);
      const getterButtonHtml = `
        <button type="button"
          class="odoo-owl-interactive-getter-btn"
          data-component-id="${InspectorUiRenderer.escapeHtmlEntities(componentId || '')}"
          data-section-key="${InspectorUiRenderer.escapeHtmlEntities(sectionKey || '')}"
          data-getter-path="${InspectorUiRenderer.escapeHtmlEntities(pathJsonString)}"
          data-depth-level="${currentDepthLevel}"
          title="Invocar getter de propiedad (...)"
          style="background: rgba(113, 75, 103, 0.18); border: 1px dashed #875A7B; color: #D4A5C7; font-family: 'JetBrains Mono', monospace; font-size: 11px; font-weight: 700; padding: 0 5px; border-radius: 3px; cursor: pointer; transition: all 0.15s ease; vertical-align: baseline; line-height: 1.3;">
          (...)
        </button>
      `;

      if (rootKeyName === null) {
        return getterButtonHtml;
      }

      const keyLabelColor = rootKeyName.startsWith("(get)") ? "#f59e0b" : (rootKeyName === "[[Prototype]]" ? "#94a3b8" : "#BA85AC");
      return `
        <div class="odoo-owl-node-row" style="display: flex; align-items: baseline; gap: 4px; padding: 1px 0; font-family: 'JetBrains Mono', monospace; font-size: 11px; line-height: 1.5;">
          <span style="width: 14px; display: inline-block;"></span>
          <span class="odoo-owl-node-key" style="color: ${keyLabelColor}; font-weight: 600;">${InspectorUiRenderer.escapeHtmlEntities(rootKeyName)}</span><span style="color: var(--text-muted); margin-right: 4px;">:</span>
          ${getterButtonHtml}
        </div>
      `;
    }

    if (dataValue && typeof dataValue === "object" && dataValue.__isFunction__) {
      const functionName = dataValue.name ? InspectorUiRenderer.escapeHtmlEntities(dataValue.name) : "";
      const parameterText = dataValue.parameters ? InspectorUiRenderer.escapeHtmlEntities(dataValue.parameters) : "...args";
      const asyncPrefix = dataValue.isAsync ? "async " : "";
      const isNativeOrBound = Boolean(dataValue.isBound || dataValue.isNative || (dataValue.sourceCode && dataValue.sourceCode.includes("[native code]")));
      const fullSourceCode = isNativeOrBound ? null : (dataValue.sourceCode || (functionName ? `function ${functionName}(${parameterText}) { ... }` : `(${parameterText}) => { ... }`));

      let bodySnippet = "";
      if (fullSourceCode) {
        const braceIndex = fullSourceCode.indexOf("{");
        if (braceIndex !== -1) {
          const afterBraceText = fullSourceCode.slice(braceIndex + 1).replace(/\s+/g, " ").trim();
          if (afterBraceText && !afterBraceText.startsWith("[native code]")) {
            bodySnippet = afterBraceText.slice(0, 75);
            if (afterBraceText.length > 75) {
              bodySnippet += "...";
            }
          }
        }
      }

      let functionSignature = "";
      if (dataValue.isBound) {
        functionSignature = `ƒ bound ${functionName || "anonymous"}()`;
      } else if (dataValue.isArrow) {
        functionSignature = `${asyncPrefix}(${parameterText})=>{...}`;
      } else if (functionName && functionName !== "anonymous") {
        functionSignature = `${asyncPrefix}function ${functionName}(${dataValue.parameters ? parameterText : ''}) {...}`;
      } else {
        functionSignature = `${asyncPrefix}function(${dataValue.parameters ? parameterText : ''}) {...}`;
      }

      const functionHeaderPreview = `
        <span class="odoo-owl-tree-val-fn" style="color: #BA85AC; font-style: italic;">${functionSignature}</span>
        ${bodySnippet ? `<span class="odoo-owl-node-preview" style="color: #64748b; font-size: 10px; font-family: monospace; margin-left: 6px;">${InspectorUiRenderer.escapeHtmlEntities(bodySnippet)}</span>` : ""}
      `;

      const propertiesHtml = dataValue.properties ? Object.keys(dataValue.properties).map((propKeyName) => {
        const nextPathSegments = [...currentPathSegments, propKeyName];
        return InspectorUiRenderer.buildInteractiveTreeHtml(
          dataValue.properties[propKeyName],
          propKeyName,
          currentDepthLevel + 1,
          false,
          componentId,
          sectionKey,
          nextPathSegments
        );
      }).join("") : "";

      const boundFunctionMetadataHtml = dataValue.isBound ? `
        <div style="display: flex; align-items: baseline; gap: 4px;">
          <span class="odoo-owl-node-key" style="color: #BA85AC; font-weight: 600;">[[BoundFunction]]</span><span style="color: var(--text-muted); margin-right: 4px;">:</span>
          <span class="odoo-owl-tree-val-bool" style="color: #fbbf24; font-weight: 600;">true</span>
        </div>
      ` : "";

      const sourceCodeBlockHtml = (fullSourceCode && !isNativeOrBound) ? `
        <div style="margin-top: 4px; padding: 6px 10px; background: rgba(0, 0, 0, 0.35); border: 1px solid var(--border-color); border-radius: 6px; display: flex; flex-direction: column; gap: 4px;" onclick="event.stopPropagation();">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-size: 10px; color: var(--text-muted); font-weight: 700;">CODIGO FUENTE COMPLETO</span>
            <button type="button" class="odoo-inspector-copy-btn odoo-owl-copy-function-btn" data-function-code="${InspectorUiRenderer.escapeHtmlEntities(fullSourceCode)}" style="font-size: 9px; padding: 2px 7px;">COPIAR CODIGO</button>
          </div>
          <pre style="margin: 0; padding: 6px 8px; background: #07080b; border-radius: 4px; font-family: 'JetBrains Mono', monospace; font-size: 10px; color: #f1f5f9; overflow-x: auto; max-height: 220px; line-height: 1.45; white-space: pre-wrap; word-break: break-all;"><code>${InspectorUiRenderer.escapeHtmlEntities(fullSourceCode)}</code></pre>
        </div>
      ` : "";

      return `
        <div class="odoo-owl-node-row odoo-owl-node-expandable" style="display: flex; flex-direction: column; padding: 1px 0; font-family: 'JetBrains Mono', monospace; font-size: 11px; line-height: 1.5;">
          <div class="odoo-owl-node-header" style="display: flex; align-items: baseline; gap: 4px; cursor: pointer; user-select: none;">
            <span class="odoo-owl-node-caret" style="width: 14px; display: inline-block; color: #BA85AC; font-size: 10px; font-weight: 800;">▶</span>
            ${rootKeyName !== null ? `<span class="odoo-owl-node-key" style="color: #BA85AC; font-weight: 600;">${InspectorUiRenderer.escapeHtmlEntities(rootKeyName)}</span><span style="color: var(--text-muted); margin-right: 4px;">:</span>` : ""}
            ${functionHeaderPreview}
          </div>
          <div class="odoo-owl-node-children" style="display: none; flex-direction: column; padding-left: 16px; border-left: 1px dotted rgba(255, 255, 255, 0.15); margin-left: 5px; margin-top: 3px; gap: 3px;">
            <div style="display: flex; align-items: baseline; gap: 4px;">
              <span class="odoo-owl-node-key" style="color: #BA85AC; font-weight: 600;">name</span><span style="color: var(--text-muted); margin-right: 4px;">:</span>
              <span class="odoo-owl-tree-val-str" style="color: #34d399;">"${functionName || 'anonymous'}"</span>
            </div>
            <div style="display: flex; align-items: baseline; gap: 4px;">
              <span class="odoo-owl-node-key" style="color: #BA85AC; font-weight: 600;">length</span><span style="color: var(--text-muted); margin-right: 4px;">:</span>
              <span class="odoo-owl-tree-val-num" style="color: #e2e8f0; font-weight: 600;">${dataValue.length || 0}</span>
            </div>
            ${boundFunctionMetadataHtml}
            <div style="display: flex; align-items: baseline; gap: 4px;">
              <span class="odoo-owl-node-key" style="color: #BA85AC; font-weight: 600;">isAsync</span><span style="color: var(--text-muted); margin-right: 4px;">:</span>
              <span class="odoo-owl-tree-val-bool" style="color: #fbbf24; font-weight: 600;">${Boolean(dataValue.isAsync)}</span>
            </div>
            <div style="display: flex; align-items: baseline; gap: 4px;">
              <span class="odoo-owl-node-key" style="color: #94a3b8; font-weight: 600;">[[Prototype]]</span><span style="color: var(--text-muted); margin-right: 4px;">:</span>
              <span class="odoo-owl-tree-val-fn" style="color: #BA85AC; font-style: italic;">Function</span>
            </div>
            ${sourceCodeBlockHtml}
            ${propertiesHtml}
          </div>
        </div>
      `;
    }

    const primitiveType = typeof dataValue;
    if (primitiveType === "boolean" || primitiveType === "number" || primitiveType === "string") {
      let formattedPrimitiveHtml = "";
      if (primitiveType === "boolean") {
        formattedPrimitiveHtml = `<span class="odoo-owl-tree-val-bool" style="color: #fbbf24; font-weight: 600;">${dataValue}</span>`;
      } else if (primitiveType === "number") {
        formattedPrimitiveHtml = `<span class="odoo-owl-tree-val-num" style="color: #e2e8f0; font-weight: 600;">${dataValue}</span>`;
      } else if (dataValue === "Set(0){}" || dataValue === "Map(0){}") {
        formattedPrimitiveHtml = `<span style="color: #94a3b8; font-family: monospace;">${InspectorUiRenderer.escapeHtmlEntities(dataValue)}</span>`;
      } else if (
        dataValue.startsWith("function ") ||
        dataValue.startsWith("async function ") ||
        /^\s*(?:async\s*)?(?:\([^)]*\)|[a-zA-Z_$][a-zA-Z0-9_$]*)\s*=>/.test(dataValue)
      ) {
        if (dataValue.includes("[native code]")) {
          const functionNameMatch = dataValue.match(/function\s*([a-zA-Z0-9_$]*)\s*\(/);
          const matchedFunctionName = functionNameMatch ? functionNameMatch[1] : "";
          const nativeSignature = matchedFunctionName ? `ƒ ${matchedFunctionName}() { [native code] }` : `ƒ () { [native code] }`;
          formattedPrimitiveHtml = `<span class="odoo-owl-tree-val-fn" style="color: #BA85AC; font-style: italic;">${InspectorUiRenderer.escapeHtmlEntities(nativeSignature)}</span>`;
        } else {
          const fullSourceCode = dataValue;
          let functionSignature = rootKeyName ? `function ${InspectorUiRenderer.escapeHtmlEntities(rootKeyName)}() {...}` : "function() {...}";
          if (dataValue.includes("=>")) {
            const arrowIndex = dataValue.indexOf("=>");
            const signaturePart = dataValue.slice(0, arrowIndex + 2).trim();
            if (signaturePart.length <= 40) {
              functionSignature = `${signaturePart} {...}`;
            }
          }
          return `
            <div class="odoo-owl-node-row odoo-owl-node-expandable" style="display: flex; flex-direction: column; padding: 1px 0; font-family: 'JetBrains Mono', monospace; font-size: 11px; line-height: 1.5;">
              <div class="odoo-owl-node-header" style="display: flex; align-items: baseline; gap: 4px; cursor: pointer; user-select: none;">
                <span class="odoo-owl-node-caret" style="width: 14px; display: inline-block; color: #BA85AC; font-size: 10px; font-weight: 800;">▶</span>
                ${rootKeyName !== null ? `<span class="odoo-owl-node-key" style="color: #BA85AC; font-weight: 600;">${InspectorUiRenderer.escapeHtmlEntities(rootKeyName)}</span><span style="color: var(--text-muted); margin-right: 4px;">:</span>` : ""}
                <span class="odoo-owl-tree-val-fn" style="color: #BA85AC; font-style: italic;">${functionSignature}</span>
              </div>
              <div class="odoo-owl-node-children" style="display: none; flex-direction: column; padding-left: 16px; border-left: 1px dotted rgba(255, 255, 255, 0.15); margin-left: 5px; margin-top: 3px;">
                <div style="padding: 6px 10px; background: rgba(0, 0, 0, 0.35); border: 1px solid var(--border-color); border-radius: 6px; display: flex; flex-direction: column; gap: 4px;" onclick="event.stopPropagation();">
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-size: 10px; color: var(--text-muted); font-weight: 700;">CODIGO FUENTE</span>
                    <button type="button" class="odoo-inspector-copy-btn odoo-owl-copy-function-btn" data-function-code="${InspectorUiRenderer.escapeHtmlEntities(fullSourceCode)}" style="font-size: 9px; padding: 2px 7px;">COPIAR CODIGO</button>
                  </div>
                  <pre style="margin: 0; padding: 6px 8px; background: #07080b; border-radius: 4px; font-family: 'JetBrains Mono', monospace; font-size: 10px; color: #f1f5f9; overflow-x: auto; max-height: 200px; line-height: 1.45; white-space: pre-wrap; word-break: break-all;"><code>${InspectorUiRenderer.escapeHtmlEntities(fullSourceCode)}</code></pre>
                </div>
              </div>
            </div>
          `;
        }
      } else if (dataValue.startsWith("[Function:")) {
        formattedPrimitiveHtml = `<span class="odoo-owl-tree-val-fn" style="color: #BA85AC; font-style: italic;">ƒ ${InspectorUiRenderer.escapeHtmlEntities(dataValue.replace(/^\[Function:\s*/, "").replace(/\]$/, ""))}</span>`;
      } else if (dataValue === "[CircularReference]") {
        formattedPrimitiveHtml = `<span class="odoo-owl-tree-val-circ" style="color: #f87171; font-style: italic;">[Circular]</span>`;
      } else if (dataValue === "[InaccessibleProperty]") {
        formattedPrimitiveHtml = `<span class="odoo-owl-tree-val-inacc" style="color: #ef4444; font-style: italic;">[Inaccessible]</span>`;
      } else if (dataValue === "[Promise]") {
        formattedPrimitiveHtml = `<span class="odoo-owl-tree-val-promise" style="color: #D4A5C7; font-style: italic;">[Promise]</span>`;
      } else if (dataValue.startsWith("[Component: ")) {
        formattedPrimitiveHtml = `<span class="odoo-owl-tree-val-component" style="color: #818cf8; font-weight: 700;">${InspectorUiRenderer.escapeHtmlEntities(dataValue)}</span>`;
      } else if (dataValue.startsWith("<") && dataValue.endsWith(">")) {
        formattedPrimitiveHtml = `<span class="odoo-owl-tree-val-dom" style="color: #f472b6; font-family: monospace;">${InspectorUiRenderer.escapeHtmlEntities(dataValue)}</span>`;
      } else if (rootKeyName === "[[Prototype]]") {
        formattedPrimitiveHtml = `<span class="odoo-owl-tree-val-proto" style="color: #BA85AC; font-weight: 600;">${InspectorUiRenderer.escapeHtmlEntities(dataValue)}</span>`;
      } else {
        formattedPrimitiveHtml = `<span class="odoo-owl-tree-val-str" style="color: #34d399;">"${InspectorUiRenderer.escapeHtmlEntities(dataValue)}"</span>`;
      }

      if (rootKeyName === null) {
        return formattedPrimitiveHtml;
      }

      const keyLabelColor = rootKeyName === "[[Prototype]]" ? "#94a3b8" : "#BA85AC";
      return `
        <div class="odoo-owl-node-row" style="display: flex; align-items: baseline; gap: 4px; padding: 1px 0; font-family: 'JetBrains Mono', monospace; font-size: 11px; line-height: 1.5;">
          <span style="width: 14px; display: inline-block;"></span>
          <span class="odoo-owl-node-key" style="color: ${keyLabelColor}; font-weight: 600;">${InspectorUiRenderer.escapeHtmlEntities(rootKeyName)}</span><span style="color: var(--text-muted); margin-right: 4px;">:</span>
          ${formattedPrimitiveHtml}
        </div>
      `;
    }

    if (Array.isArray(dataValue)) {
      const arrayItemCount = dataValue.length;
      if (arrayItemCount === 0) {
        const emptyArrayHtml = `<span style="color: #94a3b8; font-size: 11px;">Array(0) []</span>`;
        if (rootKeyName === null) {
          return emptyArrayHtml;
        }
        return `
          <div class="odoo-owl-node-row" style="display: flex; align-items: baseline; gap: 4px; padding: 1px 0; font-family: 'JetBrains Mono', monospace; font-size: 11px; line-height: 1.5;">
            <span style="width: 14px; display: inline-block;"></span>
            <span class="odoo-owl-node-key" style="color: #BA85AC; font-weight: 600;">${InspectorUiRenderer.escapeHtmlEntities(rootKeyName)}</span><span style="color: var(--text-muted); margin-right: 4px;">:</span>
            ${emptyArrayHtml}
          </div>
        `;
      }

      const isDefaultExpanded = currentDepthLevel < 1;
      const arrayChildrenHtml = dataValue.map((elementItem, elementIndex) => {
        const nextPathSegments = [...currentPathSegments, String(elementIndex)];
        return InspectorUiRenderer.buildInteractiveTreeHtml(
          elementItem,
          String(elementIndex),
          currentDepthLevel + 1,
          false,
          componentId,
          sectionKey,
          nextPathSegments
        );
      }).join("");

      return `
        <div class="odoo-owl-node-row odoo-owl-node-expandable" style="display: flex; flex-direction: column; padding: 1px 0; font-family: 'JetBrains Mono', monospace; font-size: 11px; line-height: 1.5;">
          <div class="odoo-owl-node-header" style="display: flex; align-items: baseline; gap: 4px; cursor: pointer; user-select: none;">
            <span class="odoo-owl-node-caret" style="width: 14px; display: inline-block; color: #BA85AC; font-size: 10px; font-weight: 800;">${isDefaultExpanded ? "▼" : "▶"}</span>
            ${rootKeyName !== null ? `<span class="odoo-owl-node-key" style="color: #BA85AC; font-weight: 600;">${InspectorUiRenderer.escapeHtmlEntities(rootKeyName)}</span><span style="color: var(--text-muted); margin-right: 4px;">:</span>` : ""}
            <span class="odoo-owl-node-preview" style="color: #94a3b8; font-size: 11px;">Array(${arrayItemCount})</span>
          </div>
          <div class="odoo-owl-node-children" style="display: ${isDefaultExpanded ? 'flex' : 'none'}; flex-direction: column; padding-left: 16px; border-left: 1px dotted rgba(255, 255, 255, 0.15); margin-left: 5px;">
            ${arrayChildrenHtml}
          </div>
        </div>
      `;
    }

    if (primitiveType === "object") {
      if (dataValue.__className__ === "Map") {
        const mapSize = dataValue.__size__ || 0;
        const mapPropertyKeys = Object.keys(dataValue).filter((keyCandidate) => !keyCandidate.startsWith("__"));
        if (mapSize === 0 || mapPropertyKeys.length === 0) {
          const emptyMapHtml = `<span style="color: #94a3b8; font-family: monospace;">Map(0){}</span>`;
          if (rootKeyName === null) {
            return emptyMapHtml;
          }
          return `
            <div class="odoo-owl-node-row" style="display: flex; align-items: baseline; gap: 4px; padding: 1px 0; font-family: 'JetBrains Mono', monospace; font-size: 11px; line-height: 1.5;">
              <span style="width: 14px; display: inline-block;"></span>
              <span class="odoo-owl-node-key" style="color: #BA85AC; font-weight: 600;">${InspectorUiRenderer.escapeHtmlEntities(rootKeyName)}</span><span style="color: var(--text-muted); margin-right: 4px;">:</span>
              ${emptyMapHtml}
            </div>
          `;
        }
        const mapChildrenHtml = mapPropertyKeys.map((mapKeyName) => {
          const nextPathSegments = [...currentPathSegments, mapKeyName];
          return InspectorUiRenderer.buildInteractiveTreeHtml(
            dataValue[mapKeyName],
            mapKeyName,
            currentDepthLevel + 1,
            false,
            componentId,
            sectionKey,
            nextPathSegments
          );
        }).join("");
        return `
          <div class="odoo-owl-node-row odoo-owl-node-expandable" style="display: flex; flex-direction: column; padding: 1px 0; font-family: 'JetBrains Mono', monospace; font-size: 11px; line-height: 1.5;">
            <div class="odoo-owl-node-header" style="display: flex; align-items: baseline; gap: 4px; cursor: pointer; user-select: none;">
              <span class="odoo-owl-node-caret" style="width: 14px; display: inline-block; color: #BA85AC; font-size: 10px; font-weight: 800;">▶</span>
              ${rootKeyName !== null ? `<span class="odoo-owl-node-key" style="color: #BA85AC; font-weight: 600;">${InspectorUiRenderer.escapeHtmlEntities(rootKeyName)}</span><span style="color: var(--text-muted); margin-right: 4px;">:</span>` : ""}
              <span style="color: #94a3b8; font-family: monospace;">Map(${mapSize})</span>
            </div>
            <div class="odoo-owl-node-children" style="display: none; flex-direction: column; padding-left: 16px; border-left: 1px dotted rgba(255, 255, 255, 0.15); margin-left: 5px;">
              ${mapChildrenHtml}
            </div>
          </div>
        `;
      }

      if (dataValue.__className__ === "Set") {
        const setSize = dataValue.__size__ || 0;
        const setValuesList = dataValue.values || [];
        if (setSize === 0) {
          const emptySetHtml = `<span style="color: #94a3b8; font-family: monospace;">Set(0){}</span>`;
          if (rootKeyName === null) {
            return emptySetHtml;
          }
          return `
            <div class="odoo-owl-node-row" style="display: flex; align-items: baseline; gap: 4px; padding: 1px 0; font-family: 'JetBrains Mono', monospace; font-size: 11px; line-height: 1.5;">
              <span style="width: 14px; display: inline-block;"></span>
              <span class="odoo-owl-node-key" style="color: #BA85AC; font-weight: 600;">${InspectorUiRenderer.escapeHtmlEntities(rootKeyName)}</span><span style="color: var(--text-muted); margin-right: 4px;">:</span>
              ${emptySetHtml}
            </div>
          `;
        }
        const setChildrenHtml = setValuesList.map((setItemValue, setItemIndex) => {
          const nextPathSegments = [...currentPathSegments, String(setItemIndex)];
          return InspectorUiRenderer.buildInteractiveTreeHtml(
            setItemValue,
            String(setItemIndex),
            currentDepthLevel + 1,
            false,
            componentId,
            sectionKey,
            nextPathSegments
          );
        }).join("");
        return `
          <div class="odoo-owl-node-row odoo-owl-node-expandable" style="display: flex; flex-direction: column; padding: 1px 0; font-family: 'JetBrains Mono', monospace; font-size: 11px; line-height: 1.5;">
            <div class="odoo-owl-node-header" style="display: flex; align-items: baseline; gap: 4px; cursor: pointer; user-select: none;">
              <span class="odoo-owl-node-caret" style="width: 14px; display: inline-block; color: #BA85AC; font-size: 10px; font-weight: 800;">▶</span>
              ${rootKeyName !== null ? `<span class="odoo-owl-node-key" style="color: #BA85AC; font-weight: 600;">${InspectorUiRenderer.escapeHtmlEntities(rootKeyName)}</span><span style="color: var(--text-muted); margin-right: 4px;">:</span>` : ""}
              <span style="color: #94a3b8; font-family: monospace;">Set(${setSize})</span>
            </div>
            <div class="odoo-owl-node-children" style="display: none; flex-direction: column; padding-left: 16px; border-left: 1px dotted rgba(255, 255, 255, 0.15); margin-left: 5px;">
              ${setChildrenHtml}
            </div>
          </div>
        `;
      }

      const classNameText = dataValue.__className__ || "Object";
      const objectPropertyKeys = Object.keys(dataValue).filter((keyCandidate) => {
        return !keyCandidate.startsWith("__");
      });

      if (objectPropertyKeys.length === 0) {
        const emptyObjectHtml = `<span style="color: #94a3b8; font-size: 11px;">${classNameText !== "Object" ? classNameText + " " : ""}{}</span>`;
        if (rootKeyName === null) {
          return emptyObjectHtml;
        }
        return `
          <div class="odoo-owl-node-row" style="display: flex; align-items: baseline; gap: 4px; padding: 1px 0; font-family: 'JetBrains Mono', monospace; font-size: 11px; line-height: 1.5;">
            <span style="width: 14px; display: inline-block;"></span>
            <span class="odoo-owl-node-key" style="color: #BA85AC; font-weight: 600;">${InspectorUiRenderer.escapeHtmlEntities(rootKeyName)}</span><span style="color: var(--text-muted); margin-right: 4px;">:</span>
            ${emptyObjectHtml}
          </div>
        `;
      }

      const samplePropertyKeys = objectPropertyKeys.filter((keyItem) => keyItem !== "[[Prototype]]").slice(0, 2);
      const previewItemsList = samplePropertyKeys.map((sampleKeyName) => {
        const samplePropertyValue = dataValue[sampleKeyName];
        let valRepresentation = "";
        if (samplePropertyValue === null) {
          valRepresentation = "null";
        } else if (samplePropertyValue === undefined) {
          valRepresentation = "undefined";
        } else if (samplePropertyValue === "(...)" || (samplePropertyValue && typeof samplePropertyValue === "object" && samplePropertyValue.__isGetter__)) {
          valRepresentation = "(...)";
        } else if (typeof samplePropertyValue === "string") {
          const trimmedString = samplePropertyValue.length > 20 ? `${samplePropertyValue.slice(0, 20)}...` : samplePropertyValue;
          valRepresentation = `"${InspectorUiRenderer.escapeHtmlEntities(trimmedString)}"`;
        } else if (typeof samplePropertyValue === "number" || typeof samplePropertyValue === "boolean") {
          valRepresentation = String(samplePropertyValue);
        } else if (Array.isArray(samplePropertyValue)) {
          valRepresentation = `[...]`;
        } else if (typeof samplePropertyValue === "object") {
          if (samplePropertyValue.__isFunction__) {
            valRepresentation = "ƒ";
          } else {
            valRepresentation = "{...}";
          }
        } else {
          valRepresentation = String(samplePropertyValue);
        }
        return `${InspectorUiRenderer.escapeHtmlEntities(sampleKeyName)}: ${valRepresentation}`;
      });
      const hasMoreProperties = objectPropertyKeys.length > 2;
      const previewText = `{${previewItemsList.join(", ")}${hasMoreProperties ? ", ..." : ""}}`;

      const isDefaultExpanded = isInitialRootLevel || currentDepthLevel < 1;
      const objectChildrenHtml = objectPropertyKeys.map((propertyKeyName) => {
        const nextPathSegments = [...currentPathSegments, propertyKeyName];
        return InspectorUiRenderer.buildInteractiveTreeHtml(
          dataValue[propertyKeyName],
          propertyKeyName,
          currentDepthLevel + 1,
          false,
          componentId,
          sectionKey,
          nextPathSegments
        );
      }).join("");

      if (isInitialRootLevel && rootKeyName === null) {
        return `
          <div class="odoo-owl-tree-root-container" style="display: flex; flex-direction: column; gap: 1px;">
            ${objectChildrenHtml}
          </div>
        `;
      }

      const keyLabelColor = rootKeyName === "[[Prototype]]" ? "#94a3b8" : "#BA85AC";
      return `
        <div class="odoo-owl-node-row odoo-owl-node-expandable" style="display: flex; flex-direction: column; padding: 1px 0; font-family: 'JetBrains Mono', monospace; font-size: 11px; line-height: 1.5;">
          <div class="odoo-owl-node-header" style="display: flex; align-items: baseline; gap: 4px; cursor: pointer; user-select: none;">
            <span class="odoo-owl-node-caret" style="width: 14px; display: inline-block; color: #BA85AC; font-size: 10px; font-weight: 800;">${isDefaultExpanded ? "▼" : "▶"}</span>
            ${rootKeyName !== null ? `<span class="odoo-owl-node-key" style="color: ${keyLabelColor}; font-weight: 600;">${InspectorUiRenderer.escapeHtmlEntities(rootKeyName)}</span><span style="color: var(--text-muted); margin-right: 4px;">:</span>` : ""}
            ${classNameText !== "Object" ? `<span class="odoo-owl-node-class" style="color: #e2e8f0; font-weight: 700; margin-right: 4px;">${InspectorUiRenderer.escapeHtmlEntities(classNameText)}</span>` : ""}
            <span class="odoo-owl-node-preview" style="color: #64748b; font-size: 10px;">${previewText}</span>
          </div>
          <div class="odoo-owl-node-children" style="display: ${isDefaultExpanded ? 'flex' : 'none'}; flex-direction: column; padding-left: 16px; border-left: 1px dotted rgba(255, 255, 255, 0.15); margin-left: 5px;">
            ${objectChildrenHtml}
          </div>
        </div>
      `;
    }

    return String(dataValue);
  },

  formatSyntaxHighlightedJson: (rawValue, emptyPlaceholderText = "Sin datos disponibles", customMaxHeight = "none") => {
    if (rawValue === undefined || rawValue === null) {
      return `<div style="padding: 8px 12px; background: var(--code-bg, #0b0c10); border: 1px solid var(--border-color); border-radius: 6px; font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--text-muted); font-style: italic;">${InspectorUiRenderer.escapeHtmlEntities(emptyPlaceholderText)}</div>`;
    }
    const jsonString = typeof rawValue === "string" ? rawValue : JSON.stringify(rawValue, null, 2);
    if (!jsonString || jsonString === "{}" || jsonString === "[]") {
      return `<div style="padding: 8px 12px; background: var(--code-bg, #0b0c10); border: 1px solid var(--border-color); border-radius: 6px; font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--text-muted); font-style: italic;">${InspectorUiRenderer.escapeHtmlEntities(emptyPlaceholderText)}</div>`;
    }
    const escapedJson = InspectorUiRenderer.escapeHtmlEntities(jsonString);
    const highlightedHtml = escapedJson.replace(
      /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g,
      (matchedToken) => {
        let tokenColor = "#BA85AC";
        if (/^"/.test(matchedToken)) {
          if (/:$/.test(matchedToken)) {
            tokenColor = "var(--odoo-brand-purple, #714B67)";
          } else {
            tokenColor = "#34d399";
          }
        } else if (/true|false/.test(matchedToken)) {
          tokenColor = "#fbbf24";
        } else if (/null/.test(matchedToken)) {
          tokenColor = "#94a3b8";
        }
        return `<span style="color: ${tokenColor};">${matchedToken}</span>`;
      }
    );
    const heightStyleString = customMaxHeight && customMaxHeight !== "none" ? `max-height: ${customMaxHeight}; overflow-y: auto;` : `max-height: none; overflow-y: visible;`;
    return `<pre style="margin: 0; padding: 10px 12px; background: var(--code-bg, #0b0c10); border: 1px solid var(--border-color); border-radius: 6px; font-family: 'JetBrains Mono', monospace; font-size: 11px; line-height: 1.45; color: var(--text-main); overflow-x: auto; ${heightStyleString}"><code>${highlightedHtml}</code></pre>`;
  },

  renderOwlObjectTreeElementHtml: (treeNodeItem, targetComponentId) => {
    if (!treeNodeItem) {
      return "";
    }

    const currentDepthLevel = treeNodeItem.depth || 0;
    const indentationRemUnits = (currentDepthLevel * 1.25) + 0.35;
    const hasChildNodes = Boolean(treeNodeItem.hasChildren);
    const isCurrentlyToggled = Boolean(treeNodeItem.toggled);
    const nodeContentType = treeNodeItem.contentType || "object";
    const nodeRawContent = treeNodeItem.content || "";
    const nodePropertyName = String(treeNodeItem.name || "");
    const serializedPathAttribute = encodeURIComponent(JSON.stringify(treeNodeItem.path || []));
    const isPrototypeNode = Array.isArray(treeNodeItem.path) && treeNodeItem.path.some((pathDescriptor) => pathDescriptor?.type === "prototype");

    let keyColorCode = "#BA85AC";
    let keyFontStyle = "normal";
    let keyFontWeight = "600";
    if (nodePropertyName === "[[Prototype]]" || nodePropertyName === "[[Entries]]") {
      keyColorCode = "#94a3b8";
      keyFontStyle = "italic";
      keyFontWeight = "500";
    } else if (nodePropertyName.startsWith("get ")) {
      keyColorCode = "#fbbf24";
      keyFontWeight = "600";
    } else if (isPrototypeNode) {
      keyColorCode = "#94a3b8";
      keyFontWeight = "500";
    }

    let valueContentHtml = "";
    if (nodeContentType === "getter") {
      valueContentHtml = `
        <button type="button" class="odoo-owl-getter-load-btn" data-component-id="${targetComponentId}" style="background: none; border: none; padding: 0 3px; color: #fbbf24; font-family: inherit; font-size: 11px; cursor: pointer; text-decoration: underline dotted; font-weight: 600;" title="Clic para evaluar getter">(...)</button>
      `;
    } else {
      let valueColorCode = "var(--text-main)";
      let valueFontStyle = "normal";
      let valueFontWeight = "400";
      switch (nodeContentType) {
        case "string":
          valueColorCode = "#34d399";
          break;
        case "number":
          valueColorCode = "#60a5fa";
          break;
        case "boolean":
          valueColorCode = "#f472b6";
          valueFontWeight = "700";
          break;
        case "null":
        case "undefined":
          valueColorCode = "#94a3b8";
          valueFontStyle = "italic";
          break;
        case "function":
          valueColorCode = "#a78bfa";
          valueFontStyle = "italic";
          break;
        case "object":
        case "array":
        case "map":
        case "set":
          valueColorCode = isPrototypeNode ? "#a8a29e" : "#c084fc";
          break;
        default:
          valueColorCode = "var(--text-main)";
      }
      valueContentHtml = `
        <span class="odoo-owl-object-content" style="color: ${valueColorCode}; font-style: ${valueFontStyle}; font-weight: ${valueFontWeight}; font-family: 'JetBrains Mono', monospace; word-break: break-all;">${InspectorUiRenderer.escapeHtmlEntities(nodeRawContent)}</span>
      `;
    }

    const renderedChildrenHtml = (isCurrentlyToggled && Array.isArray(treeNodeItem.children) && treeNodeItem.children.length > 0)
      ? treeNodeItem.children.map((singleChildNode) => {
          return InspectorUiRenderer.renderOwlObjectTreeElementHtml(singleChildNode, targetComponentId);
        }).join("")
      : "";

    return `
      <div class="odoo-owl-tree-node-wrapper">
        <div class="odoo-owl-object-line ${isPrototypeNode ? 'odoo-owl-prototype-dimmed' : ''}"
             data-component-id="${targetComponentId}"
             data-node-path="${serializedPathAttribute}"
             data-node-depth="${currentDepthLevel}"
             data-node-content-type="${nodeContentType}"
             data-node-object-type="${treeNodeItem.objectType || ''}"
             data-has-children="${hasChildNodes ? 'true' : 'false'}"
             data-is-loaded="${(treeNodeItem.children && treeNodeItem.children.length > 0) ? 'true' : 'false'}"
             data-is-toggled="${isCurrentlyToggled ? 'true' : 'false'}"
             style="padding: 2px 6px; padding-left: ${indentationRemUnits}rem; display: flex; align-items: baseline; line-height: 20px; font-family: 'JetBrains Mono', monospace; font-size: 11px; border-radius: 4px; transition: background 0.15s ease; user-select: text; cursor: ${hasChildNodes ? 'pointer' : 'default'};">
          <span class="odoo-owl-tree-caret" style="display: inline-flex; align-items: center; justify-content: center; width: 14px; height: 14px; flex-shrink: 0; margin-right: 4px; font-size: 9px; color: var(--text-muted); visibility: ${hasChildNodes ? 'visible' : 'hidden'}; user-select: none;">
            ${isCurrentlyToggled ? '▼' : '▶'}
          </span>
          <span class="odoo-owl-object-key" style="color: ${keyColorCode}; font-style: ${keyFontStyle}; font-weight: ${keyFontWeight}; margin-right: ${(nodeRawContent.length > 0 || nodeContentType === 'getter') ? '4px' : '0'}; flex-shrink: 0;">
            ${InspectorUiRenderer.escapeHtmlEntities(nodePropertyName)}
          </span>
          ${(nodeRawContent.length > 0 || nodeContentType === 'getter') ? `<span style="color: var(--text-muted); margin-right: 6px; flex-shrink: 0;">:</span>` : ''}
          ${valueContentHtml}
        </div>
        <div class="odoo-owl-tree-node-children" style="display: ${isCurrentlyToggled ? 'block' : 'none'};">
          ${renderedChildrenHtml}
        </div>
      </div>
    `;
  },

  generateOwlDetailsHtml: (selectedDetail, selectedTreeNode) => {
    const categoryColorsMap = {
      APP: "#714B67",
      CONTROLLER: "#875A7B",
      RENDERER: "#0d9488",
      FIELD: "#d97706",
      POS: "#059669",
      MAIL: "#e11d48",
      NAVIGATION: "#6366f1",
      SPREADSHEET: "#10b981",
      BARCODE: "#f59e0b",
      COMPONENT: "#475569"
    };

    if (!selectedDetail) {
      return `
        <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 260px; color: var(--text-muted); font-family: monospace; font-size: 12px; gap: 8px;">
          <div style="font-weight: 700; color: var(--text-main);">SELECCIONA UN COMPONENTE DEL ARBOL O USA EL INSPECTOR VISUAL</div>
          <div style="font-size: 11px;">Haz clic en cualquier nodo o pulsa "INSPECCIONAR AREA EN PANTALLA" para apuntar directamente con el cursor.</div>
        </div>
      `;
    }

    const resolvedComponentName = selectedDetail.name || selectedTreeNode?.name || "Componente OWL";
    const resolvedComponentCategory = selectedDetail.category || selectedTreeNode?.category || "COMPONENT";
    const resolvedTemplateName = selectedDetail.template || selectedTreeNode?.template || null;
    const resolvedDomSelector = selectedDetail.domSelector || selectedTreeNode?.domSelector || "Componente Lógico (Sin DOM directo)";
    const selectedComponentId = selectedDetail.id || selectedTreeNode?.id || "";

    const propsChildrenList = Array.isArray(selectedDetail.props?.children)
      ? selectedDetail.props.children
      : (selectedDetail.props && typeof selectedDetail.props === "object"
          ? Object.keys(selectedDetail.props).map((propertyKey, propertyIndex) => ({
              name: propertyKey,
              depth: 0,
              toggled: false,
              objectType: "props",
              path: [{ type: "section", value: "props" }, { type: "item", value: propertyKey, childIndex: propertyIndex }],
              contentType: typeof selectedDetail.props[propertyKey],
              content: String(selectedDetail.props[propertyKey]),
              hasChildren: typeof selectedDetail.props[propertyKey] === "object" && selectedDetail.props[propertyKey] !== null,
              children: []
            }))
          : []);

    const observedStateChildrenList = Array.isArray(selectedDetail.observedState?.children)
      ? selectedDetail.observedState.children
      : (selectedDetail.state && typeof selectedDetail.state === "object"
          ? Object.keys(selectedDetail.state).map((propertyKey, propertyIndex) => ({
              name: propertyKey,
              depth: 0,
              toggled: false,
              objectType: "observedState",
              path: [{ type: "section", value: "observedState" }, { type: "item", value: propertyKey, childIndex: propertyIndex }],
              contentType: typeof selectedDetail.state[propertyKey],
              content: String(selectedDetail.state[propertyKey]),
              hasChildren: typeof selectedDetail.state[propertyKey] === "object" && selectedDetail.state[propertyKey] !== null,
              children: []
            }))
          : []);

    const instanceChildrenList = Array.isArray(selectedDetail.instance?.children)
      ? selectedDetail.instance.children
      : (selectedDetail.instanceProperties?.children
          ? selectedDetail.instanceProperties.children
          : []);

    const envChildrenList = Array.isArray(selectedDetail.env?.children)
      ? selectedDetail.env.children
      : [];

    const hooksChildrenList = Array.isArray(selectedDetail.hooks?.children)
      ? selectedDetail.hooks.children
      : [];

    return `
      ${(selectedDetail.found === false || selectedDetail.isSuccessful === false || selectedDetail.errorMessage) ? `
        <div style="padding: 10px 16px; background: rgba(239, 68, 68, 0.12); border-bottom: 1px solid rgba(239, 68, 68, 0.3); display: flex; align-items: center; gap: 8px;">
          <span class="odoo-inspector-badge" style="background: #ef4444; color: #ffffff; font-size: 10px; font-weight: 800;">AVISO</span>
          <span style="font-size: 11px; color: var(--text-muted);">${InspectorUiRenderer.escapeHtmlEntities(selectedDetail.errorMessage || "Este componente ya no se encuentra activo en el DOM actual.")}</span>
        </div>
      ` : ''}

      <div style="padding: 12px 16px; background: rgba(0, 0, 0, 0.2); border-bottom: 1px solid var(--border-color); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
        <div>
          <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <span class="odoo-inspector-badge" style="background: ${categoryColorsMap[resolvedComponentCategory] || '#475569'}; color: #ffffff; font-weight: 800; font-size: 10px; padding: 2px 7px;">${resolvedComponentCategory}</span>
            <span style="font-family: 'JetBrains Mono', monospace; font-size: 15px; font-weight: 800;">
              <span style="color: #BA85AC;">&lt;</span><span style="color: var(--text-main);">${InspectorUiRenderer.escapeHtmlEntities(resolvedComponentName)}</span>${selectedDetail.key ? `<span style="color: #fbbf24; font-size: 12px; font-weight: 600;"> key="${InspectorUiRenderer.escapeHtmlEntities(String(selectedDetail.key))}"</span>` : ''}<span style="color: #BA85AC;">&gt;</span>
            </span>
          </div>
        </div>
        <div style="display: flex; gap: 6px; align-items: center; flex-wrap: wrap;">
          <button type="button" id="odoo-owl-expand-all-btn" class="odoo-owl-section-btn" style="height: 26px; padding: 0 10px;">
            EXPANDIR TODO
          </button>
          <button type="button" id="odoo-owl-collapse-all-btn" class="odoo-owl-section-btn" style="height: 26px; padding: 0 10px;">
            COLAPSAR TODO
          </button>
          <button type="button" id="odoo-owl-highlight-dom-btn" class="odoo-owl-section-btn odoo-owl-section-btn-primary" style="height: 26px; padding: 0 12px; gap: 6px;">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="22" y1="12" x2="18" y2="12"></line>
              <line x1="6" y1="12" x2="2" y2="12"></line>
              <line x1="12" y1="6" x2="12" y2="2"></line>
              <line x1="12" y1="22" x2="12" y2="18"></line>
            </svg>
            RESALTAR EN PANTALLA
          </button>
          <button type="button" id="odoo-owl-copy-json-btn" class="odoo-owl-section-btn odoo-owl-section-btn-primary" style="height: 26px; padding: 0 10px;">
            COPIAR JSON
          </button>
        </div>
      </div>

      <div style="padding: 16px 18px; display: flex; flex-direction: column; gap: 14px;">
        
        <div style="padding: 12px 14px; background: rgba(0, 0, 0, 0.16); border: 1px solid var(--border-color); border-radius: 8px; display: flex; flex-direction: column; gap: 8px;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <div class="odoo-inspector-prop-label" style="margin: 0;">CONTEXTO DE AREA Y JERARQUIA (OWL DEVTOOLS)</div>
            <span style="font-size: 10px; color: var(--text-muted); font-family: monospace;">${(selectedDetail.ancestorsChain || []).length} niveles superiores</span>
          </div>

          <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 4px; font-size: 11px;">
            ${(selectedDetail.ancestorsChain || []).map((ancestorNode) => {
              return `
                <button type="button" class="odoo-owl-ancestor-pill" data-ancestor-id="${ancestorNode.id}" style="padding: 3px 8px; background: rgba(255, 255, 255, 0.05); border: 1px solid var(--border-color); border-radius: 4px; color: var(--text-main); font-family: 'JetBrains Mono', monospace; font-size: 10px; cursor: pointer; display: flex; align-items: center; gap: 4px; transition: all 0.15s ease;" title="Clic para inspeccionar este componente antecesor y localizarlo en la jerarquia">
                  <span style="color: #BA85AC;">&lt;${InspectorUiRenderer.escapeHtmlEntities(ancestorNode.name)}&gt;</span>
                </button>
                <span style="color: var(--text-muted); font-size: 10px;">&gt;</span>
              `;
            }).join("")}
            <span style="padding: 3px 9px; background: var(--odoo-brand-purple, #714B67); border-radius: 4px; color: #ffffff; font-family: 'JetBrains Mono', monospace; font-size: 10px; font-weight: 700;">
              &lt;${InspectorUiRenderer.escapeHtmlEntities(resolvedComponentName)}&gt;
            </span>
          </div>

          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 8px; font-size: 11px; margin-top: 4px; padding-top: 8px; border-top: 1px solid var(--border-color);">
            <div>
              <span style="color: var(--text-muted);">Controlador Envolvente:</span>
              <div style="font-family: monospace; font-weight: 700; color: #BA85AC; margin-top: 2px;">
                ${selectedDetail.areaContext?.controller ? `&lt;${InspectorUiRenderer.escapeHtmlEntities(selectedDetail.areaContext.controller)}&gt;` : "Ninguno (Global/Autónomo)"}
              </div>
            </div>
            <div>
              <span style="color: var(--text-muted);">Renderer Envolvente:</span>
              <div style="font-family: monospace; font-weight: 700; color: #0d9488; margin-top: 2px;">
                ${selectedDetail.areaContext?.renderer ? `&lt;${InspectorUiRenderer.escapeHtmlEntities(selectedDetail.areaContext.renderer)}&gt;` : "Ninguno (Directo)"}
              </div>
            </div>
            <div>
              <span style="color: var(--text-muted);">Modelo Activo:</span>
              <div style="font-family: monospace; font-weight: 700; color: #fbbf24; margin-top: 2px;">
                ${selectedDetail.areaContext?.activeModel ? InspectorUiRenderer.escapeHtmlEntities(selectedDetail.areaContext.activeModel) : "Sin modelo asignado"}
              </div>
            </div>
            <div>
              <span style="color: var(--text-muted);">Plantilla QWeb:</span>
              <div style="font-family: monospace; font-weight: 700; color: var(--odoo-brand-purple, #875A7B); margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                ${resolvedTemplateName ? InspectorUiRenderer.escapeHtmlEntities(resolvedTemplateName) : "Sin plantilla declarada"}
              </div>
            </div>
            <div style="grid-column: 1 / -1;">
              <span style="color: var(--text-muted);">Selector DOM:</span>
              <div style="font-family: monospace; font-size: 10px; color: var(--text-main); margin-top: 2px; background: rgba(0,0,0,0.25); padding: 4px 6px; border-radius: 4px; overflow-x: auto;">
                ${InspectorUiRenderer.escapeHtmlEntities(resolvedDomSelector)}
              </div>
            </div>
          </div>
        </div>

        <div class="odoo-inspector-accordion-section odoo-owl-data-section" data-section-name="props" style="border: 1px solid var(--border-color); border-radius: 8px; overflow: hidden; background: rgba(0, 0, 0, 0.1);">
          <div class="odoo-owl-accordion-header" style="padding: 10px 14px; background: rgba(0, 0, 0, 0.2); display: flex; justify-content: space-between; align-items: center; cursor: pointer; user-select: none;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <span style="color: #BA85AC; font-weight: 800; font-family: monospace; font-size: 13px;">props</span>
              <span style="font-size: 11px; color: var(--text-muted);">(Propiedades Recibidas)</span>
              <span class="odoo-inspector-badge" style="background: rgba(113, 75, 103, 0.2); color: #D4A5C7; font-size: 9px; font-weight: 700; border: 1px solid rgba(135, 90, 123, 0.35);">${propsChildrenList.length} propiedades</span>
            </div>
            <div style="display: flex; align-items: center; gap: 6px;">
              <button type="button" class="odoo-owl-section-btn odoo-owl-tree-expand-section-btn">EXPANDIR</button>
              <button type="button" class="odoo-owl-section-btn odoo-owl-tree-collapse-section-btn">COLAPSAR</button>
              <button type="button" class="odoo-owl-section-btn odoo-owl-section-btn-primary odoo-owl-copy-section-btn" data-copy-target="${InspectorUiRenderer.escapeHtmlEntities(InspectorUiRenderer.formatDataForClipboard(selectedDetail.props))}">COPIAR</button>
              <span class="odoo-owl-accordion-arrow" style="font-size: 11px; color: var(--text-muted); margin-left: 4px;">▼</span>
            </div>
          </div>
          <div class="odoo-owl-accordion-body" style="padding: 10px 12px; display: flex; flex-direction: column; gap: 2px; background: var(--code-bg, #0b0c10); max-height: 520px; overflow-y: auto;">
            ${propsChildrenList.length > 0
              ? propsChildrenList.map((singleChildNode) => InspectorUiRenderer.renderOwlObjectTreeElementHtml(singleChildNode, selectedComponentId)).join("")
              : `<div style="font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--text-muted); font-style: italic; padding: 4px 6px;">Sin props recibidas (objeto vacio)</div>`
            }
          </div>
        </div>

        <div class="odoo-inspector-accordion-section odoo-owl-data-section" data-section-name="observedState" style="border: 1px solid var(--border-color); border-radius: 8px; overflow: hidden; background: rgba(0, 0, 0, 0.1);">
          <div class="odoo-owl-accordion-header" style="padding: 10px 14px; background: rgba(0, 0, 0, 0.2); display: flex; justify-content: space-between; align-items: center; cursor: pointer; user-select: none;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <span style="color: #f59e0b; font-weight: 800; font-family: monospace; font-size: 13px;">observed state</span>
              <span style="font-size: 11px; color: var(--text-muted);">(Estado Reactivo y Observables)</span>
              <span class="odoo-inspector-badge" style="background: rgba(245, 158, 11, 0.15); color: #f59e0b; font-size: 9px; font-weight: 700; border: 1px solid rgba(245, 158, 11, 0.3);">${observedStateChildrenList.length} propiedades</span>
            </div>
            <div style="display: flex; align-items: center; gap: 6px;">
              <button type="button" class="odoo-owl-section-btn odoo-owl-tree-expand-section-btn">EXPANDIR</button>
              <button type="button" class="odoo-owl-section-btn odoo-owl-tree-collapse-section-btn">COLAPSAR</button>
              <button type="button" class="odoo-owl-section-btn odoo-owl-section-btn-primary odoo-owl-copy-section-btn" data-copy-target="${InspectorUiRenderer.escapeHtmlEntities(InspectorUiRenderer.formatDataForClipboard(selectedDetail.observedState))}">COPIAR</button>
              <span class="odoo-owl-accordion-arrow" style="font-size: 11px; color: var(--text-muted); margin-left: 4px;">▼</span>
            </div>
          </div>
          <div class="odoo-owl-accordion-body" style="padding: 10px 12px; display: flex; flex-direction: column; gap: 2px; background: var(--code-bg, #0b0c10); max-height: 520px; overflow-y: auto;">
            ${observedStateChildrenList.length > 0
              ? observedStateChildrenList.map((singleChildNode) => InspectorUiRenderer.renderOwlObjectTreeElementHtml(singleChildNode, selectedComponentId)).join("")
              : `<div style="font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--text-muted); font-style: italic; padding: 4px 6px;">Sin estado reactivo observado disponible</div>`
            }
          </div>
        </div>

        <div class="odoo-inspector-accordion-section odoo-owl-data-section" data-section-name="instance" style="border: 1px solid var(--border-color); border-radius: 8px; overflow: hidden; background: rgba(0, 0, 0, 0.1);">
          <div class="odoo-owl-accordion-header" style="padding: 10px 14px; background: rgba(0, 0, 0, 0.2); display: flex; justify-content: space-between; align-items: center; cursor: pointer; user-select: none;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <span style="color: #BA85AC; font-weight: 800; font-family: monospace; font-size: 13px;">instance</span>
              <span style="font-size: 11px; color: var(--text-muted);">(Miembros, Servicios, Referencias y Prototipo)</span>
              <span class="odoo-inspector-badge" style="background: rgba(113, 75, 103, 0.2); color: #D4A5C7; font-size: 9px; font-weight: 700; border: 1px solid rgba(135, 90, 123, 0.35);">${instanceChildrenList.length} miembros</span>
            </div>
            <div style="display: flex; align-items: center; gap: 6px;">
              <button type="button" class="odoo-owl-section-btn odoo-owl-tree-expand-section-btn">EXPANDIR</button>
              <button type="button" class="odoo-owl-section-btn odoo-owl-tree-collapse-section-btn">COLAPSAR</button>
              <button type="button" class="odoo-owl-section-btn odoo-owl-section-btn-primary odoo-owl-copy-section-btn" data-copy-target="${InspectorUiRenderer.escapeHtmlEntities(InspectorUiRenderer.formatDataForClipboard(selectedDetail.instance))}">COPIAR</button>
              <span class="odoo-owl-accordion-arrow" style="font-size: 11px; color: var(--text-muted); margin-left: 4px;">▼</span>
            </div>
          </div>
          <div class="odoo-owl-accordion-body" style="padding: 10px 12px; display: flex; flex-direction: column; gap: 2px; background: var(--code-bg, #0b0c10); max-height: 520px; overflow-y: auto;">
            ${instanceChildrenList.length > 0
              ? instanceChildrenList.map((singleChildNode) => InspectorUiRenderer.renderOwlObjectTreeElementHtml(singleChildNode, selectedComponentId)).join("")
              : `<div style="font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--text-muted); font-style: italic; padding: 4px 6px;">Sin miembros de instancia disponibles</div>`
            }
          </div>
        </div>

        <div class="odoo-inspector-accordion-section odoo-owl-data-section" data-section-name="env" style="border: 1px solid var(--border-color); border-radius: 8px; overflow: hidden; background: rgba(0, 0, 0, 0.1);">
          <div class="odoo-owl-accordion-header" style="padding: 10px 14px; background: rgba(0, 0, 0, 0.2); display: flex; justify-content: space-between; align-items: center; cursor: pointer; user-select: none;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <span style="color: #34d399; font-weight: 800; font-family: monospace; font-size: 13px;">env</span>
              <span style="font-size: 11px; color: var(--text-muted);">(Entorno, Modelos, Config y Servicios)</span>
              <span class="odoo-inspector-badge" style="background: rgba(52, 211, 153, 0.15); color: #34d399; font-size: 9px; font-weight: 700; border: 1px solid rgba(52, 211, 153, 0.3);">${envChildrenList.length} propiedades</span>
            </div>
            <div style="display: flex; align-items: center; gap: 6px;">
              <button type="button" class="odoo-owl-section-btn odoo-owl-tree-expand-section-btn">EXPANDIR</button>
              <button type="button" class="odoo-owl-section-btn odoo-owl-tree-collapse-section-btn">COLAPSAR</button>
              <button type="button" class="odoo-owl-section-btn odoo-owl-section-btn-primary odoo-owl-copy-section-btn" data-copy-target="${InspectorUiRenderer.escapeHtmlEntities(InspectorUiRenderer.formatDataForClipboard(selectedDetail.env))}">COPIAR</button>
              <span class="odoo-owl-accordion-arrow" style="font-size: 11px; color: var(--text-muted); margin-left: 4px;">▼</span>
            </div>
          </div>
          <div class="odoo-owl-accordion-body" style="padding: 10px 12px; display: flex; flex-direction: column; gap: 2px; background: var(--code-bg, #0b0c10); max-height: 520px; overflow-y: auto;">
            ${envChildrenList.length > 0
              ? envChildrenList.map((singleChildNode) => InspectorUiRenderer.renderOwlObjectTreeElementHtml(singleChildNode, selectedComponentId)).join("")
              : `<div style="font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--text-muted); font-style: italic; padding: 4px 6px;">Entorno no disponible o vacio</div>`
            }
          </div>
        </div>

        <div class="odoo-inspector-accordion-section odoo-owl-data-section" data-section-name="hooks" style="border: 1px solid var(--border-color); border-radius: 8px; overflow: hidden; background: rgba(0, 0, 0, 0.1);">
          <div class="odoo-owl-accordion-header" style="padding: 10px 14px; background: rgba(0, 0, 0, 0.2); display: flex; justify-content: space-between; align-items: center; cursor: pointer; user-select: none;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <span style="color: #D4A5C7; font-weight: 800; font-family: monospace; font-size: 13px;">hooks</span>
              <span style="font-size: 11px; color: var(--text-muted);">(Ciclo de Vida y Suscripciones Reactivas)</span>
              <span class="odoo-inspector-badge" style="background: rgba(113, 75, 103, 0.2); color: #D4A5C7; font-size: 9px; font-weight: 700; border: 1px solid rgba(135, 90, 123, 0.35);">${hooksChildrenList.length} hooks</span>
            </div>
            <div style="display: flex; align-items: center; gap: 6px;">
              <button type="button" class="odoo-owl-section-btn odoo-owl-tree-expand-section-btn">EXPANDIR</button>
              <button type="button" class="odoo-owl-section-btn odoo-owl-tree-collapse-section-btn">COLAPSAR</button>
              <button type="button" class="odoo-owl-section-btn odoo-owl-section-btn-primary odoo-owl-copy-section-btn" data-copy-target="${InspectorUiRenderer.escapeHtmlEntities(InspectorUiRenderer.formatDataForClipboard(selectedDetail.hooks))}">COPIAR</button>
              <span class="odoo-owl-accordion-arrow" style="font-size: 11px; color: var(--text-muted); margin-left: 4px;">▼</span>
            </div>
          </div>
          <div class="odoo-owl-accordion-body" style="padding: 10px 12px; display: flex; flex-direction: column; gap: 2px; background: var(--code-bg, #0b0c10); max-height: 520px; overflow-y: auto;">
            ${hooksChildrenList.length > 0
              ? hooksChildrenList.map((singleChildNode) => InspectorUiRenderer.renderOwlObjectTreeElementHtml(singleChildNode, selectedComponentId)).join("")
              : `<div style="font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--text-muted); font-style: italic; padding: 4px 6px;">Sin hooks de ciclo de vida registrados en esta instancia</div>`
            }
          </div>
        </div>

      </div>
    `;
  },

  bindOwlDetailsEvents: (
    detailsContainerElement,
    selectedComponentId,
    selectedDetail,
    onHighlightComponentCallback,
    onSelectComponentCallback,
    onEvaluateGetterCallback,
    onLoadObjectChildrenCallback,
    onLoadGetterContentCallback
  ) => {
    if (!detailsContainerElement) {
      return;
    }

    detailsContainerElement.querySelectorAll(".odoo-owl-ancestor-pill").forEach((ancestorPill) => {
      ancestorPill.addEventListener("click", () => {
        const clickedAncestorId = ancestorPill.getAttribute("data-ancestor-id");
        if (clickedAncestorId && typeof onSelectComponentCallback === "function") {
          onSelectComponentCallback(clickedAncestorId);
        }
      });
    });

    detailsContainerElement.querySelector("#odoo-owl-expand-all-btn")?.addEventListener("click", () => {
      detailsContainerElement.querySelectorAll(".odoo-inspector-accordion-section").forEach((accordionSection) => {
        const accordionBody = accordionSection.querySelector(".odoo-owl-accordion-body");
        const arrowElement = accordionSection.querySelector(".odoo-owl-accordion-arrow");
        if (accordionBody) {
          accordionBody.style.display = "flex";
        }
        if (arrowElement) {
          arrowElement.textContent = "▼";
        }
      });
      detailsContainerElement.querySelectorAll(".odoo-owl-tree-node-children").forEach((childrenBlock) => {
        childrenBlock.style.display = "block";
      });
      detailsContainerElement.querySelectorAll(".odoo-owl-tree-caret").forEach((caretSpan) => {
        if (caretSpan.style.visibility !== "hidden") {
          caretSpan.textContent = "▼";
        }
      });
    });

    detailsContainerElement.querySelector("#odoo-owl-collapse-all-btn")?.addEventListener("click", () => {
      detailsContainerElement.querySelectorAll(".odoo-inspector-accordion-section").forEach((accordionSection) => {
        const accordionBody = accordionSection.querySelector(".odoo-owl-accordion-body");
        const arrowElement = accordionSection.querySelector(".odoo-owl-accordion-arrow");
        if (accordionBody) {
          accordionBody.style.display = "none";
        }
        if (arrowElement) {
          arrowElement.textContent = "▶";
        }
      });
      detailsContainerElement.querySelectorAll(".odoo-owl-tree-node-children").forEach((childrenBlock) => {
        childrenBlock.style.display = "none";
      });
      detailsContainerElement.querySelectorAll(".odoo-owl-tree-caret").forEach((caretSpan) => {
        if (caretSpan.style.visibility !== "hidden") {
          caretSpan.textContent = "▶";
        }
      });
    });

    detailsContainerElement.querySelectorAll(".odoo-owl-accordion-header").forEach((accordionHeader) => {
      accordionHeader.addEventListener("click", (clickEvent) => {
        if (clickEvent.target.closest("button")) {
          return;
        }
        const accordionBody = accordionHeader.nextElementSibling;
        const arrowElement = accordionHeader.querySelector(".odoo-owl-accordion-arrow");
        if (accordionBody) {
          const isCurrentlyHidden = accordionBody.style.display === "none";
          accordionBody.style.display = isCurrentlyHidden ? "flex" : "none";
          if (arrowElement) {
            arrowElement.textContent = isCurrentlyHidden ? "▼" : "▶";
          }
        }
      });
    });

    detailsContainerElement.querySelectorAll(".odoo-owl-tree-expand-section-btn").forEach((expandSectionBtn) => {
      expandSectionBtn.addEventListener("click", (clickEvent) => {
        clickEvent.stopPropagation();
        const sectionContainer = expandSectionBtn.closest(".odoo-owl-data-section");
        if (sectionContainer) {
          const accordionBody = sectionContainer.querySelector(".odoo-owl-accordion-body");
          const arrowElement = sectionContainer.querySelector(".odoo-owl-accordion-arrow");
          if (accordionBody) {
            accordionBody.style.display = "flex";
          }
          if (arrowElement) {
            arrowElement.textContent = "▼";
          }
          sectionContainer.querySelectorAll(".odoo-owl-tree-node-children").forEach((childrenBlock) => {
            childrenBlock.style.display = "block";
          });
          sectionContainer.querySelectorAll(".odoo-owl-tree-caret").forEach((caretSpan) => {
            if (caretSpan.style.visibility !== "hidden") {
              caretSpan.textContent = "▼";
            }
          });
        }
      });
    });

    detailsContainerElement.querySelectorAll(".odoo-owl-tree-collapse-section-btn").forEach((collapseSectionBtn) => {
      collapseSectionBtn.addEventListener("click", (clickEvent) => {
        clickEvent.stopPropagation();
        const sectionContainer = collapseSectionBtn.closest(".odoo-owl-data-section");
        if (sectionContainer) {
          sectionContainer.querySelectorAll(".odoo-owl-tree-node-children").forEach((childrenBlock) => {
            childrenBlock.style.display = "none";
          });
          sectionContainer.querySelectorAll(".odoo-owl-tree-caret").forEach((caretSpan) => {
            if (caretSpan.style.visibility !== "hidden") {
              caretSpan.textContent = "▶";
            }
          });
        }
      });
    });

    detailsContainerElement.querySelector("#odoo-owl-highlight-dom-btn")?.addEventListener("click", () => {
      if (selectedComponentId && typeof onHighlightComponentCallback === "function") {
        onHighlightComponentCallback(selectedComponentId, true);
      }
    });

    const copyJsonButton = detailsContainerElement.querySelector("#odoo-owl-copy-json-btn");
    copyJsonButton?.addEventListener("click", () => {
      if (selectedDetail) {
        const fullJsonString = InspectorUiRenderer.formatDataForClipboard(selectedDetail);
        InspectorUiRenderer.copyTextToClipboard(fullJsonString, copyJsonButton, "JSON COPIADO!");
      }
    });

    detailsContainerElement.querySelectorAll(".odoo-owl-copy-section-btn").forEach((sectionCopyButton) => {
      sectionCopyButton.addEventListener("click", () => {
        const targetText = sectionCopyButton.getAttribute("data-copy-target");
        if (targetText) {
          InspectorUiRenderer.copyTextToClipboard(targetText, sectionCopyButton, "COPIADO!");
        }
      });
    });

    detailsContainerElement.addEventListener("click", async (clickEvent) => {
      const getterButton = clickEvent.target.closest(".odoo-owl-getter-load-btn");
      if (getterButton) {
        clickEvent.preventDefault();
        clickEvent.stopPropagation();

        const targetComponentIdentifier = getterButton.getAttribute("data-component-id");
        const objectLineElement = getterButton.closest(".odoo-owl-object-line");
        if (!objectLineElement) {
          return;
        }

        const serializedPath = objectLineElement.getAttribute("data-node-path");
        const depthLevelNumber = parseInt(objectLineElement.getAttribute("data-node-depth") || "0", 10);
        const objectTypeString = objectLineElement.getAttribute("data-node-object-type") || "";
        const propertyName = objectLineElement.querySelector(".odoo-owl-object-key")?.textContent?.trim() || "";

        let parsedPathSegments = [];
        try {
          parsedPathSegments = JSON.parse(decodeURIComponent(serializedPath || "[]"));
        } catch (pathParseException) {
          parsedPathSegments = [];
        }

        const getterNodePayload = {
          name: propertyName,
          depth: depthLevelNumber,
          toggled: false,
          objectType: objectTypeString,
          path: parsedPathSegments,
          contentType: "getter",
          content: "(...)",
          hasChildren: false,
          children: []
        };

        getterButton.disabled = true;
        getterButton.textContent = "(...)⏳";
        getterButton.style.opacity = "0.7";

        try {
          let getterEvaluationOutcome = null;
          if (typeof onLoadGetterContentCallback === "function") {
            getterEvaluationOutcome = await onLoadGetterContentCallback(targetComponentIdentifier, getterNodePayload);
          } else if (typeof onEvaluateGetterCallback === "function") {
            getterEvaluationOutcome = await onEvaluateGetterCallback(targetComponentIdentifier, getterNodePayload);
          }

          if (getterEvaluationOutcome && getterEvaluationOutcome.success && getterEvaluationOutcome.getterNode) {
            const updatedNode = getterEvaluationOutcome.getterNode;
            objectLineElement.setAttribute("data-node-content-type", updatedNode.contentType);
            objectLineElement.setAttribute("data-has-children", updatedNode.hasChildren ? "true" : "false");

            const caretSpan = objectLineElement.querySelector(".odoo-owl-tree-caret");
            if (caretSpan) {
              caretSpan.style.visibility = updatedNode.hasChildren ? "visible" : "hidden";
              if (updatedNode.hasChildren) {
                objectLineElement.style.cursor = "pointer";
              }
            }

            let evaluatedColor = "var(--text-main)";
            let evaluatedFontStyle = "normal";
            let evaluatedFontWeight = "400";
            switch (updatedNode.contentType) {
              case "string":
                evaluatedColor = "#34d399";
                break;
              case "number":
                evaluatedColor = "#60a5fa";
                break;
              case "boolean":
                evaluatedColor = "#f472b6";
                evaluatedFontWeight = "700";
                break;
              case "null":
              case "undefined":
                evaluatedColor = "#94a3b8";
                evaluatedFontStyle = "italic";
                break;
              case "function":
                evaluatedColor = "#a78bfa";
                evaluatedFontStyle = "italic";
                break;
              case "object":
              case "array":
              case "map":
              case "set":
                evaluatedColor = "#c084fc";
                break;
            }

            const evaluatedSpan = document.createElement("span");
            evaluatedSpan.className = "odoo-owl-object-content";
            evaluatedSpan.style.color = evaluatedColor;
            evaluatedSpan.style.fontStyle = evaluatedFontStyle;
            evaluatedSpan.style.fontWeight = evaluatedFontWeight;
            evaluatedSpan.style.fontFamily = "'JetBrains Mono', monospace";
            evaluatedSpan.style.wordBreak = "break-all";
            evaluatedSpan.textContent = updatedNode.content || "";

            getterButton.replaceWith(evaluatedSpan);
          } else {
            getterButton.disabled = false;
            getterButton.textContent = `[Error: ${getterEvaluationOutcome?.error || 'Falló evaluación'}]`;
            getterButton.style.color = "#ef4444";
          }
        } catch (getterExecutionException) {
          getterButton.disabled = false;
          getterButton.textContent = `[Error: ${getterExecutionException?.message || 'Error'}]`;
          getterButton.style.color = "#ef4444";
        }
        return;
      }

      const objectLine = clickEvent.target.closest(".odoo-owl-object-line");
      if (!objectLine) {
        return;
      }

      if (window.getSelection().toString().length > 0) {
        return;
      }

      const hasChildrenFlag = objectLine.getAttribute("data-has-children") === "true";
      if (!hasChildrenFlag) {
        return;
      }

      clickEvent.preventDefault();
      clickEvent.stopPropagation();

      const treeNodeWrapper = objectLine.closest(".odoo-owl-tree-node-wrapper");
      const childrenContainer = treeNodeWrapper?.querySelector(":scope > .odoo-owl-tree-node-children");
      const caretElement = objectLine.querySelector(".odoo-owl-tree-caret");
      if (!childrenContainer) {
        return;
      }

      const isCurrentlyExpanded = childrenContainer.style.display !== "none";
      if (isCurrentlyExpanded) {
        childrenContainer.style.display = "none";
        if (caretElement) {
          caretElement.textContent = "▶";
        }
        objectLine.setAttribute("data-is-toggled", "false");
        return;
      }

      const isAlreadyLoaded = objectLine.getAttribute("data-is-loaded") === "true";
      if (isAlreadyLoaded) {
        childrenContainer.style.display = "block";
        if (caretElement) {
          caretElement.textContent = "▼";
        }
        objectLine.setAttribute("data-is-toggled", "true");
        return;
      }

      const targetComponentIdentifier = objectLine.getAttribute("data-component-id");
      const depthLevelNumber = parseInt(objectLine.getAttribute("data-node-depth") || "0", 10);
      const contentTypeString = objectLine.getAttribute("data-node-content-type") || "object";
      const objectTypeString = objectLine.getAttribute("data-node-object-type") || "";
      const serializedPathString = objectLine.getAttribute("data-node-path");

      let pathSegmentsList = [];
      try {
        pathSegmentsList = JSON.parse(decodeURIComponent(serializedPathString || "[]"));
      } catch (pathParseException) {
        pathSegmentsList = [];
      }

      if (caretElement) {
        caretElement.textContent = "⏳";
      }

      try {
        let loadedChildrenResponse = null;
        if (typeof onLoadObjectChildrenCallback === "function") {
          loadedChildrenResponse = await onLoadObjectChildrenCallback(
            targetComponentIdentifier,
            pathSegmentsList,
            depthLevelNumber,
            contentTypeString,
            objectTypeString
          );
        }

        if (loadedChildrenResponse && loadedChildrenResponse.success && Array.isArray(loadedChildrenResponse.children)) {
          if (loadedChildrenResponse.children.length > 0) {
            childrenContainer.innerHTML = loadedChildrenResponse.children.map((childNode) => {
              return InspectorUiRenderer.renderOwlObjectTreeElementHtml(childNode, targetComponentIdentifier);
            }).join("");
          } else {
            const emptyIndentationRem = ((depthLevelNumber + 1) * 1.25) + 0.35;
            childrenContainer.innerHTML = `
              <div style="padding: 2px 6px; padding-left: ${emptyIndentationRem}rem; font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--text-muted); font-style: italic;">
                (vacío)
              </div>
            `;
          }
          objectLine.setAttribute("data-is-loaded", "true");
          childrenContainer.style.display = "block";
          if (caretElement) {
            caretElement.textContent = "▼";
          }
          objectLine.setAttribute("data-is-toggled", "true");
        } else {
          if (caretElement) {
            caretElement.textContent = "▶";
          }
        }
      } catch (loadChildrenError) {
        if (caretElement) {
          caretElement.textContent = "▶";
        }
      }
    });
  },

  updateOwlSelectedComponent: (
    selectedComponentId,
    selectedComponentDetail,
    allTreeNodesList,
    onHighlightComponentCallback,
    onSelectComponentCallback,
    onEvaluateGetterCallback,
    onLoadObjectChildrenCallback,
    onLoadGetterContentCallback
  ) => {
    const viewportContainer = document.getElementById("odoo-inspector-content-viewport");
    if (!viewportContainer) {
      return;
    }

    const treeScrollContainer = document.getElementById("odoo-owl-tree-scroll-container");
    if (treeScrollContainer) {
      const previouslySelectedNode = treeScrollContainer.querySelector(".odoo-owl-tree-node-item.odoo-owl-tree-node-selected");
      if (previouslySelectedNode) {
        previouslySelectedNode.classList.remove("odoo-owl-tree-node-selected");
        previouslySelectedNode.style.background = "transparent";
        previouslySelectedNode.style.borderColor = "transparent";
        previouslySelectedNode.style.boxShadow = "none";
        const previousNameSpan = previouslySelectedNode.querySelector(".odoo-owl-node-name-label");
        if (previousNameSpan) {
          previousNameSpan.style.fontWeight = "600";
          previousNameSpan.style.color = "var(--text-main)";
        }
      }

      const newlySelectedNode = treeScrollContainer.querySelector(`.odoo-owl-tree-node-item[data-node-id="${selectedComponentId}"]`);
      if (newlySelectedNode) {
        newlySelectedNode.classList.add("odoo-owl-tree-node-selected");
        newlySelectedNode.style.background = "rgba(113, 75, 103, 0.22)";
        newlySelectedNode.style.borderColor = "#875A7B";
        newlySelectedNode.style.boxShadow = "0 0 10px rgba(113, 75, 103, 0.45)";
        const nextNameSpan = newlySelectedNode.querySelector(".odoo-owl-node-name-label");
        if (nextNameSpan) {
          nextNameSpan.style.fontWeight = "800";
          nextNameSpan.style.color = "#ffffff";
        }

        const containerBoundingRect = treeScrollContainer.getBoundingClientRect();
        const nodeBoundingRect = newlySelectedNode.getBoundingClientRect();
        const isAlreadyVisibleInTree = (
          nodeBoundingRect.top >= containerBoundingRect.top &&
          nodeBoundingRect.bottom <= containerBoundingRect.bottom
        );
        if (!isAlreadyVisibleInTree) {
          const relativeOffsetTop = newlySelectedNode.offsetTop - treeScrollContainer.offsetTop;
          treeScrollContainer.scrollTop = relativeOffsetTop - (treeScrollContainer.clientHeight / 2) + (newlySelectedNode.clientHeight / 2);
        }
      }
    }

    const detailsContainerElement = document.getElementById("odoo-owl-details-container");
    if (detailsContainerElement) {
      const selectedTreeNode = (Array.isArray(allTreeNodesList) ? allTreeNodesList : []).find((nodeCandidate) => nodeCandidate.id === selectedComponentId) || null;
      detailsContainerElement.innerHTML = InspectorUiRenderer.generateOwlDetailsHtml(selectedComponentDetail, selectedTreeNode);
      InspectorUiRenderer.bindOwlDetailsEvents(
        detailsContainerElement,
        selectedComponentId,
        selectedComponentDetail,
        onHighlightComponentCallback,
        onSelectComponentCallback,
        onEvaluateGetterCallback,
        onLoadObjectChildrenCallback,
        onLoadGetterContentCallback
      );
    }
  },

  renderOwlTabLoading: () => {
    const viewportContainer = document.getElementById("odoo-inspector-content-viewport");
    if (!viewportContainer) {
      return;
    }
    viewportContainer.innerHTML = `
      <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 360px; color: var(--text-muted); font-family: 'JetBrains Mono', monospace; font-size: 12px; gap: 12px;">
        <div class="odoo-inspector-spinner" style="width: 24px; height: 24px; border-width: 3px;"></div>
        <div style="font-weight: 700; color: var(--text-main);">ANALIZANDO COMPONENTES OWL EN VIVO</div>
        <div style="font-size: 11px;">Inspeccionando arbol de componentes, estado reactivo, props y Punto de Venta...</div>
      </div>
    `;
  },

  renderOwlTab: (
    owlState,
    onSelectComponentCallback,
    onRefreshOwlCallback,
    onHighlightComponentCallback,
    onSwitchSubTabCallback,
    onStartPickerCallback,
    onEvaluateGetterCallback,
    onLoadObjectChildrenCallback,
    onLoadGetterContentCallback
  ) => {
    const viewportContainer = document.getElementById("odoo-inspector-content-viewport");
    if (!viewportContainer) {
      return;
    }

    const treeData = owlState?.treeData || { totalComponentsCount: 0, isPosActive: false, applicationTypeLabel: "Aplicacion Web Odoo", nodes: [] };
    const allTreeNodesList = Array.isArray(treeData.nodes) ? treeData.nodes : [];
    const selectedComponentId = owlState?.selectedComponentId || (allTreeNodesList.length > 0 ? allTreeNodesList[0].id : null);
    const selectedDetail = owlState?.selectedComponentDetail || null;
    const selectedTreeNode = allTreeNodesList.find((candidateNode) => candidateNode.id === selectedComponentId) || null;
    const resolvedComponentName = selectedDetail?.name || selectedTreeNode?.name || "Componente OWL";
    const resolvedComponentCategory = selectedDetail?.category || selectedTreeNode?.category || "COMPONENT";
    const resolvedTemplateName = selectedDetail?.template || selectedTreeNode?.template || null;
    const resolvedDomSelector = selectedDetail?.domSelector || selectedTreeNode?.domSelector || "Componente Lógico (Sin DOM directo)";
    const posData = owlState?.posData || { isPosDetected: false };
    const activeSubTab = owlState?.activeSubTab || "tree";
    const isTreeInitiallyCollapsed = localStorage.getItem("odoo_owl_tree_collapsed") === "true";
    const resolvedObservedStateObject = (selectedDetail?.observedState && Object.keys(selectedDetail.observedState).length > 0)
      ? selectedDetail.observedState
      : (selectedDetail?.state && Object.keys(selectedDetail.state).length > 0 ? { state: selectedDetail.state } : {});
    const resolvedInstanceObject = selectedDetail?.instance || selectedDetail?.instanceProperties || {};

    const categoryColorsMap = {
      APP: "#714B67",
      CONTROLLER: "#875A7B",
      RENDERER: "#0d9488",
      FIELD: "#d97706",
      POS: "#059669",
      MAIL: "#e11d48",
      NAVIGATION: "#6366f1",
      SPREADSHEET: "#10b981",
      BARCODE: "#f59e0b",
      COMPONENT: "#475569"
    };

    const isPosSessionRunning = Boolean(treeData.isPosActive || posData.isPosDetected);

    viewportContainer.innerHTML = `
      <div class="odoo-inspector-section" style="margin-bottom: 12px;">
        <div class="odoo-inspector-card" style="padding: 14px 16px;">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
            <div>
              <div style="font-size: 14px; font-weight: 800; color: var(--text-main); font-family: monospace; display: flex; align-items: center; gap: 8px;">
                <span>INSPECTOR OWL DEVTOOLS EN VIVO</span>
                <span class="odoo-inspector-badge odoo-inspector-badge-core">${treeData.totalComponentsCount} COMPONENTES</span>
                ${isPosSessionRunning ? `<span class="odoo-inspector-badge" style="background: #059669; color: #ffffff; font-weight: 800;">PUNTO DE VENTA ACTIVO</span>` : ''}
              </div>
              <div style="font-size: 11px; color: var(--text-muted); margin-top: 3px;">
                Entorno: <strong>${InspectorUiRenderer.escapeHtmlEntities(treeData.applicationTypeLabel)}</strong>. Jerarquia completa de componentes, props sin limites, estado observado y seleccion visual en pantalla.
              </div>
            </div>
            <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
              <button type="button" id="odoo-owl-start-picker-btn" class="odoo-owl-picker-trigger-btn">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="22" y1="12" x2="18" y2="12"></line>
                  <line x1="6" y1="12" x2="2" y2="12"></line>
                  <line x1="12" y1="6" x2="12" y2="2"></line>
                  <line x1="12" y1="22" x2="12" y2="18"></line>
                </svg>
                <span>INSPECCIONAR AREA EN PANTALLA</span>
              </button>
              <button type="button" id="odoo-owl-refresh-btn" class="odoo-inspector-btn odoo-inspector-btn-primary" style="padding: 7px 14px; font-size: 11px; font-weight: 700; cursor: pointer;">
                RECARGAR OWL
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="odoo-inspector-section" style="margin-bottom: 12px;">
        <div style="display: flex; gap: 6px; overflow-x: auto; padding-bottom: 4px;">
          <button type="button" class="odoo-inspector-filter-pill odoo-owl-subtab-pill" data-owl-subtab="tree" style="padding: 5px 12px; font-size: 11px; border-radius: 6px; font-weight: 700; cursor: pointer; border: 1px solid var(--border-color); background: ${activeSubTab === 'tree' ? 'var(--odoo-brand-purple, #714B67)' : 'var(--card-bg)'}; color: #ffffff;">
            ARBOL DE COMPONENTES (${treeData.totalComponentsCount})
          </button>
          ${isPosSessionRunning ? `
            <button type="button" class="odoo-inspector-filter-pill odoo-owl-subtab-pill" data-owl-subtab="pos" style="padding: 5px 12px; font-size: 11px; border-radius: 6px; font-weight: 700; cursor: pointer; border: 1px solid var(--border-color); background: ${activeSubTab === 'pos' ? '#059669' : 'var(--card-bg)'}; color: #ffffff;">
              PUNTO DE VENTA (POS STORE)
            </button>
          ` : ''}
          <button type="button" class="odoo-inspector-filter-pill odoo-owl-subtab-pill" data-owl-subtab="services" style="padding: 5px 12px; font-size: 11px; border-radius: 6px; font-weight: 700; cursor: pointer; border: 1px solid var(--border-color); background: ${activeSubTab === 'services' ? 'var(--odoo-brand-purple, #714B67)' : 'var(--card-bg)'}; color: #ffffff;">
            SERVICIOS OWL (ENV.SERVICES)
          </button>
        </div>
      </div>

      ${activeSubTab === "tree" ? `
        <div class="odoo-inspector-card" style="padding: 0; overflow: hidden; margin-bottom: 14px; border: 1px solid var(--border-color); border-radius: 8px;">
          <div id="odoo-owl-tree-toggle-header" style="padding: 10px 14px; background: rgba(0, 0, 0, 0.22); border-bottom: 1px solid var(--border-color); display: flex; justify-content: space-between; align-items: center; cursor: pointer; user-select: none;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <span id="odoo-owl-tree-toggle-arrow" style="font-size: 13px; color: #BA85AC; font-weight: 800; transition: transform 0.15s ease;">${isTreeInitiallyCollapsed ? '▶' : '▼'}</span>
              <span style="font-size: 12px; font-weight: 800; color: var(--text-main); font-family: monospace;">JERARQUIA DE COMPONENTES OWL (&lt;TAG /&gt;)</span>
              <span id="odoo-owl-tree-counter" class="odoo-inspector-badge odoo-inspector-badge-core">${allTreeNodesList.length} nodos</span>
              <span id="odoo-owl-tree-state-hint" style="font-size: 10px; color: var(--text-muted);">(Clic para alternar)</span>
            </div>
            <div style="display: flex; gap: 6px; align-items: center;" onclick="event.stopPropagation();">
              <button type="button" id="odoo-owl-focus-selected-btn" class="odoo-owl-focus-btn">
                LOCALIZAR EN JERARQUIA
              </button>
            </div>
          </div>

          <div id="odoo-owl-tree-collapsible-body" style="display: ${isTreeInitiallyCollapsed ? 'none' : 'flex'}; flex-direction: column;">
            <div style="padding: 8px 12px; border-bottom: 1px solid var(--border-color); display: flex; gap: 8px; flex-wrap: wrap; align-items: center; background: rgba(0, 0, 0, 0.12);">
              <input type="text" id="odoo-owl-search-input" class="odoo-inspector-search-input" placeholder="Buscar en la jerarquia (tag, nombre, key, template)..." style="flex: 1; min-width: 200px; padding: 6px 10px; font-size: 11px;"/>
              <div style="display: flex; gap: 4px; overflow-x: auto; align-items: center;">
                <button type="button" class="odoo-inspector-filter-pill odoo-owl-category-pill" data-category="ALL" style="padding: 3px 7px; font-size: 10px; border-radius: 4px; font-weight: 700; cursor: pointer; background: var(--odoo-brand-purple, #714B67); color: #ffffff; border: 1px solid var(--border-color);">TODOS</button>
                <button type="button" class="odoo-inspector-filter-pill odoo-owl-category-pill" data-category="CONTROLLER" style="padding: 3px 7px; font-size: 10px; border-radius: 4px; font-weight: 700; cursor: pointer; background: var(--card-bg); color: var(--text-main); border: 1px solid var(--border-color);">CONTROLLERS</button>
                <button type="button" class="odoo-inspector-filter-pill odoo-owl-category-pill" data-category="RENDERER" style="padding: 3px 7px; font-size: 10px; border-radius: 4px; font-weight: 700; cursor: pointer; background: var(--card-bg); color: var(--text-main); border: 1px solid var(--border-color);">RENDERERS</button>
                <button type="button" class="odoo-inspector-filter-pill odoo-owl-category-pill" data-category="FIELD" style="padding: 3px 7px; font-size: 10px; border-radius: 4px; font-weight: 700; cursor: pointer; background: var(--card-bg); color: var(--text-main); border: 1px solid var(--border-color);">FIELDS</button>
                ${isPosSessionRunning ? `<button type="button" class="odoo-inspector-filter-pill odoo-owl-category-pill" data-category="POS" style="padding: 3px 7px; font-size: 10px; border-radius: 4px; font-weight: 700; cursor: pointer; background: var(--card-bg); color: var(--text-main); border: 1px solid var(--border-color);">POS</button>` : ''}
                <button type="button" class="odoo-inspector-filter-pill odoo-owl-category-pill" data-category="MAIL" style="padding: 3px 7px; font-size: 10px; border-radius: 4px; font-weight: 700; cursor: pointer; background: var(--card-bg); color: var(--text-main); border: 1px solid var(--border-color);">CHATTER</button>
              </div>
            </div>

            <div id="odoo-owl-tree-scroll-container" style="height: 250px; min-height: 140px; max-height: 520px; resize: vertical; overflow-y: auto; overflow-x: auto; padding: 6px 8px; display: flex; flex-direction: column; gap: 2px;">
              ${allTreeNodesList.map((nodeItem) => {
                const nodeDepth = nodeItem.depth || 0;
                const nodeIndentationPadding = nodeDepth * 14;
                const isNodeSelected = nodeItem.id === selectedComponentId;
                const nodeBadgeColor = categoryColorsMap[nodeItem.category] || "#475569";
                const nodeKeyAttributeString = nodeItem.key ? ` key="${InspectorUiRenderer.escapeHtmlEntities(String(nodeItem.key))}"` : '';
                return `
                  <div class="odoo-owl-tree-node-item ${isNodeSelected ? 'odoo-owl-tree-node-selected' : ''}" data-node-id="${nodeItem.id}" data-node-name="${InspectorUiRenderer.escapeHtmlEntities(nodeItem.name.toLowerCase())}" data-node-key="${InspectorUiRenderer.escapeHtmlEntities(String(nodeItem.key || '').toLowerCase())}" data-node-template="${InspectorUiRenderer.escapeHtmlEntities((nodeItem.template || '').toLowerCase())}" data-node-category="${nodeItem.category}" style="display: flex; align-items: center; justify-content: space-between; padding: 5px 8px; padding-left: ${nodeIndentationPadding + 8}px; border-radius: 6px; cursor: pointer; background: ${isNodeSelected ? 'rgba(113, 75, 103, 0.22)' : 'transparent'}; border: 1px solid ${isNodeSelected ? '#875A7B' : 'transparent'}; transition: all 0.2s ease; ${isNodeSelected ? 'box-shadow: 0 0 10px rgba(113, 75, 103, 0.45);' : ''}">
                    <div style="display: flex; align-items: center; gap: 8px; overflow: hidden; white-space: nowrap;">
                      <span style="font-family: monospace; font-size: 11px; color: var(--text-muted);">${nodeDepth > 0 ? '├─' : '●'}</span>
                      <span class="odoo-inspector-badge" style="background: ${nodeBadgeColor}; color: #ffffff; font-size: 9px; padding: 1px 6px; flex-shrink: 0; font-weight: 700;">${nodeItem.category}</span>
                      <span style="font-family: 'JetBrains Mono', monospace; font-size: 11px; white-space: nowrap;">
                        <span style="color: #BA85AC; font-weight: 700;">&lt;</span><span class="odoo-owl-node-name-label" style="font-weight: ${isNodeSelected ? '800' : '600'}; color: ${isNodeSelected ? '#ffffff' : 'var(--text-main)'};">${InspectorUiRenderer.escapeHtmlEntities(nodeItem.name)}</span>${nodeItem.key ? `<span style="color: #fbbf24; font-weight: 600;">${nodeKeyAttributeString}</span>` : ''}<span style="color: #BA85AC; font-weight: 700;">&gt;</span>
                      </span>
                      ${nodeItem.template ? `<span style="font-size: 10px; color: var(--text-muted); font-family: monospace; white-space: nowrap;">(${InspectorUiRenderer.escapeHtmlEntities(nodeItem.template)})</span>` : ''}
                    </div>
                    <div style="display: flex; align-items: center; gap: 6px; flex-shrink: 0; margin-left: 8px;">
                      ${nodeItem.hasDomNode ? `<span title="Elemento montado en pantalla" style="font-size: 9px; padding: 1px 5px; border-radius: 3px; background: rgba(16, 185, 129, 0.2); color: #10b981; font-family: monospace; font-weight: 700;">DOM</span>` : ''}
                      ${nodeItem.childrenCount > 0 ? `<span title="${nodeItem.childrenCount} subcomponentes" style="font-family: monospace; font-size: 10px; color: var(--text-muted); padding: 1px 5px; background: rgba(0,0,0,0.3); border-radius: 3px; border: 1px solid var(--border-color);">${nodeItem.childrenCount}</span>` : ''}
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        </div>

        <div id="odoo-owl-details-container" class="odoo-inspector-card" style="padding: 0; overflow: hidden; border: 1px solid var(--border-color); border-radius: 8px; margin-bottom: 24px;">
          ${InspectorUiRenderer.generateOwlDetailsHtml(selectedDetail, selectedTreeNode)}
        </div>
      ` : ''}
    `;

    const detailsContainerElement = document.getElementById("odoo-owl-details-container");
    if (detailsContainerElement) {
      InspectorUiRenderer.bindOwlDetailsEvents(
        detailsContainerElement,
        selectedComponentId,
        selectedDetail,
        onHighlightComponentCallback,
        onSelectComponentCallback,
        onEvaluateGetterCallback,
        onLoadObjectChildrenCallback,
        onLoadGetterContentCallback
      );
    }

    document.getElementById("odoo-owl-start-picker-btn")?.addEventListener("click", () => {
      if (typeof onStartPickerCallback === "function") {
        onStartPickerCallback();
      }
    });

    document.getElementById("odoo-owl-refresh-btn")?.addEventListener("click", () => {
      if (typeof onRefreshOwlCallback === "function") {
        onRefreshOwlCallback();
      }
    });

    viewportContainer.querySelectorAll(".odoo-owl-subtab-pill").forEach((subTabButton) => {
      subTabButton.addEventListener("click", () => {
        const targetSubTab = subTabButton.getAttribute("data-owl-subtab");
        if (typeof onSwitchSubTabCallback === "function") {
          onSwitchSubTabCallback(targetSubTab);
        }
      });
    });

    const scrollToSelectedTreeNode = (shouldForceExpand = true) => {
      if (!selectedComponentId) {
        return;
      }
      const treeBodyElement = document.getElementById("odoo-owl-tree-collapsible-body");
      const arrowIndicator = document.getElementById("odoo-owl-tree-toggle-arrow");
      if (shouldForceExpand && treeBodyElement && treeBodyElement.style.display === "none") {
        treeBodyElement.style.display = "flex";
        if (arrowIndicator) {
          arrowIndicator.textContent = "▼";
        }
        localStorage.setItem("odoo_owl_tree_collapsed", "false");
      }
      const targetTreeNode = viewportContainer.querySelector(`.odoo-owl-tree-node-item[data-node-id="${selectedComponentId}"]`);
      const treeScrollContainer = document.getElementById("odoo-owl-tree-scroll-container");
      if (targetTreeNode && treeScrollContainer) {
        const containerBoundingRect = treeScrollContainer.getBoundingClientRect();
        const nodeBoundingRect = targetTreeNode.getBoundingClientRect();
        const isAlreadyVisibleInTree = (
          nodeBoundingRect.top >= containerBoundingRect.top &&
          nodeBoundingRect.bottom <= containerBoundingRect.bottom
        );
        if (!isAlreadyVisibleInTree) {
          const relativeOffsetTop = targetTreeNode.offsetTop - treeScrollContainer.offsetTop;
          treeScrollContainer.scrollTop = relativeOffsetTop - (treeScrollContainer.clientHeight / 2) + (targetTreeNode.clientHeight / 2);
        }
        targetTreeNode.style.boxShadow = "0 0 12px rgba(113, 75, 103, 0.8)";
        targetTreeNode.style.borderColor = "#875A7B";
        setTimeout(() => {
          targetTreeNode.style.boxShadow = "0 0 8px rgba(113, 75, 103, 0.4)";
        }, 1500);
      }
    };

    setTimeout(() => {
      scrollToSelectedTreeNode(false);
    }, 60);

    const treeToggleHeader = document.getElementById("odoo-owl-tree-toggle-header");
    treeToggleHeader?.addEventListener("click", () => {
      const treeBodyElement = document.getElementById("odoo-owl-tree-collapsible-body");
      const arrowIndicator = document.getElementById("odoo-owl-tree-toggle-arrow");
      if (treeBodyElement) {
        const isCurrentlyHidden = treeBodyElement.style.display === "none";
        treeBodyElement.style.display = isCurrentlyHidden ? "flex" : "none";
        if (arrowIndicator) {
          arrowIndicator.textContent = isCurrentlyHidden ? "▼" : "▶";
        }
        localStorage.setItem("odoo_owl_tree_collapsed", String(!isCurrentlyHidden));
        if (isCurrentlyHidden) {
          scrollToSelectedTreeNode(false);
        }
      }
    });

    document.getElementById("odoo-owl-focus-selected-btn")?.addEventListener("click", (clickEvent) => {
      clickEvent.stopPropagation();
      scrollToSelectedTreeNode(true);
    });

    let treeHoverDebounceTimer = null;
    viewportContainer.querySelectorAll(".odoo-owl-tree-node-item").forEach((treeNodeElement) => {
      treeNodeElement.addEventListener("click", () => {
        const clickedNodeId = treeNodeElement.getAttribute("data-node-id");
        if (typeof onSelectComponentCallback === "function") {
          onSelectComponentCallback(clickedNodeId);
        }
      });

      treeNodeElement.addEventListener("mouseenter", () => {
        clearTimeout(treeHoverDebounceTimer);
        treeHoverDebounceTimer = setTimeout(() => {
          const hoveredNodeId = treeNodeElement.getAttribute("data-node-id");
          if (hoveredNodeId && typeof onHighlightComponentCallback === "function") {
            onHighlightComponentCallback(hoveredNodeId, false);
          }
        }, 160);
      });
    });

    viewportContainer.addEventListener("click", (clickEvent) => {
      const nodeHeaderElement = clickEvent.target.closest(".odoo-owl-node-header");
      if (!nodeHeaderElement) {
        return;
      }
      if (clickEvent.target.closest("button") || clickEvent.target.closest(".odoo-owl-interactive-getter-btn")) {
        return;
      }
      clickEvent.stopPropagation();
      const parentRow = nodeHeaderElement.closest(".odoo-owl-node-row");
      const childrenContainer = parentRow?.querySelector(":scope > .odoo-owl-node-children");
      const caretIndicator = nodeHeaderElement.querySelector(".odoo-owl-node-caret");
      if (childrenContainer && caretIndicator) {
        const isCurrentlyHidden = childrenContainer.style.display === "none";
        childrenContainer.style.display = isCurrentlyHidden ? "flex" : "none";
        caretIndicator.textContent = isCurrentlyHidden ? "▼" : "▶";
      }
    });

    viewportContainer.addEventListener("click", async (clickEvent) => {
      const getterButtonTarget = clickEvent.target.closest(".odoo-owl-interactive-getter-btn");
      if (!getterButtonTarget) {
        return;
      }
      clickEvent.preventDefault();
      clickEvent.stopPropagation();

      const targetComponentId = getterButtonTarget.getAttribute("data-component-id");
      const sectionKey = getterButtonTarget.getAttribute("data-section-key");
      const rawGetterPathString = getterButtonTarget.getAttribute("data-getter-path");
      const currentDepthLevel = parseInt(getterButtonTarget.getAttribute("data-depth-level") || "0", 10);

      let parsedPropertySegments = [];
      try {
        parsedPropertySegments = JSON.parse(rawGetterPathString || "[]");
      } catch (parsePathException) {
        parsedPropertySegments = (rawGetterPathString || "").split(".").filter(Boolean);
      }

      getterButtonTarget.disabled = true;
      getterButtonTarget.textContent = "(...)⏳";
      getterButtonTarget.style.opacity = "0.7";

      try {
        let evaluatedResult = null;
        if (typeof onEvaluateGetterCallback === "function") {
          evaluatedResult = await onEvaluateGetterCallback(targetComponentId, sectionKey, parsedPropertySegments);
        }

        if (evaluatedResult && evaluatedResult.success) {
          const replacementHtml = InspectorUiRenderer.buildInteractiveTreeHtml(
            evaluatedResult.value,
            null,
            currentDepthLevel,
            false,
            targetComponentId,
            sectionKey,
            parsedPropertySegments
          );

          const temporaryWrapper = document.createElement("span");
          temporaryWrapper.innerHTML = replacementHtml;
          temporaryWrapper.style.display = "inline-flex";
          temporaryWrapper.style.alignItems = "baseline";
          temporaryWrapper.style.transition = "background-color 0.4s ease";
          temporaryWrapper.style.backgroundColor = "rgba(113, 75, 103, 0.4)";
          temporaryWrapper.style.borderRadius = "3px";
          temporaryWrapper.style.padding = "0 3px";

          getterButtonTarget.replaceWith(temporaryWrapper);

          setTimeout(() => {
            temporaryWrapper.style.backgroundColor = "transparent";
          }, 450);
        } else {
          const errorDisplay = document.createElement("span");
          errorDisplay.style.color = "#ef4444";
          errorDisplay.style.fontSize = "10px";
          errorDisplay.style.fontStyle = "italic";
          errorDisplay.textContent = `[Error: ${evaluatedResult?.error || 'Falló la evaluación del getter'}]`;
          getterButtonTarget.replaceWith(errorDisplay);
        }
      } catch (invocationException) {
        getterButtonTarget.disabled = false;
        getterButtonTarget.textContent = "(...)";
        getterButtonTarget.style.opacity = "1";
      }
    });

    const searchInputElement = document.getElementById("odoo-owl-search-input");
    searchInputElement?.addEventListener("input", (inputEvent) => {
      const queryText = inputEvent.target.value.toLowerCase().trim();
      const treeNodeElements = viewportContainer.querySelectorAll(".odoo-owl-tree-node-item");
      let visibleNodesCount = 0;
      treeNodeElements.forEach((nodeElement) => {
        const nodeName = nodeElement.getAttribute("data-node-name") || "";
        const nodeKey = nodeElement.getAttribute("data-node-key") || "";
        const nodeTemplate = nodeElement.getAttribute("data-node-template") || "";
        const nodeCategory = (nodeElement.getAttribute("data-node-category") || "").toLowerCase();
        const matchesQuery = !queryText || nodeName.includes(queryText) || nodeKey.includes(queryText) || nodeTemplate.includes(queryText) || nodeCategory.includes(queryText);
        nodeElement.style.display = matchesQuery ? "flex" : "none";
        if (matchesQuery) {
          visibleNodesCount += 1;
        }
      });
      const counterElement = document.getElementById("odoo-owl-tree-counter");
      if (counterElement) {
        counterElement.textContent = `${visibleNodesCount} nodos`;
      }
    });

    viewportContainer.querySelectorAll(".odoo-owl-category-pill").forEach((categoryPill) => {
      categoryPill.addEventListener("click", () => {
        const selectedCategory = categoryPill.getAttribute("data-category");
        viewportContainer.querySelectorAll(".odoo-owl-category-pill").forEach((otherPill) => {
          otherPill.style.background = otherPill === categoryPill ? "var(--odoo-brand-purple, #714B67)" : "var(--card-bg)";
          otherPill.style.color = otherPill === categoryPill ? "#ffffff" : "var(--text-main)";
        });

        const treeNodeElements = viewportContainer.querySelectorAll(".odoo-owl-tree-node-item");
        let visibleCount = 0;
        treeNodeElements.forEach((nodeElement) => {
          const nodeCategory = nodeElement.getAttribute("data-node-category") || "";
          const matchesCategory = selectedCategory === "ALL" || nodeCategory === selectedCategory;
          nodeElement.style.display = matchesCategory ? "flex" : "none";
          if (matchesCategory) {
            visibleCount += 1;
          }
        });
        const counterElement = document.getElementById("odoo-owl-tree-counter");
        if (counterElement) {
          counterElement.textContent = `${visibleCount} nodos`;
        }
      });
    });
  }
};
