const ElementHighlighter = {
  highlightBoxElement: null,
  highlightBadgeElement: null,
  isHoverInspectionActive: false,
  onFieldSelectedCallback: null,

  initializeHighlightElements: () => {
    if (ElementHighlighter.highlightBoxElement && document.body.contains(ElementHighlighter.highlightBoxElement)) {
      return;
    }

    let boxElement = document.getElementById("odoo-inspector-element-highlight-box");
    if (!boxElement) {
      boxElement = document.createElement("div");
      boxElement.id = "odoo-inspector-element-highlight-box";
    }

    let badgeElement = document.getElementById("odoo-inspector-element-highlight-badge");
    if (!badgeElement) {
      badgeElement = document.createElement("div");
      badgeElement.id = "odoo-inspector-element-highlight-badge";
      boxElement.appendChild(badgeElement);
    }

    boxElement.style.position = "absolute";
    boxElement.style.pointerEvents = "none";
    boxElement.style.border = "2px solid #875A7B";
    boxElement.style.backgroundColor = "rgba(135, 90, 123, 0.2)";
    boxElement.style.boxShadow = "0 0 16px rgba(113, 75, 103, 0.55), inset 0 0 8px rgba(135, 90, 123, 0.25)";
    boxElement.style.zIndex = "2147483635";
    boxElement.style.boxSizing = "border-box";
    boxElement.style.borderRadius = "4px";

    badgeElement.style.position = "absolute";
    badgeElement.style.backgroundColor = "#14161e";
    badgeElement.style.color = "#ffffff";
    badgeElement.style.border = "1.5px solid #875A7B";
    badgeElement.style.fontFamily = "'Montserrat', 'JetBrains Mono', -apple-system, sans-serif";
    badgeElement.style.fontSize = "11px";
    badgeElement.style.fontWeight = "700";
    badgeElement.style.padding = "3px 9px";
    badgeElement.style.borderRadius = "4px";
    badgeElement.style.whiteSpace = "nowrap";
    badgeElement.style.letterSpacing = "0.02em";
    badgeElement.style.boxShadow = "0 4px 14px rgba(0, 0, 0, 0.45)";
    badgeElement.style.pointerEvents = "none";
    badgeElement.style.zIndex = "2147483636";

    if (!document.body.contains(boxElement)) {
      document.body.appendChild(boxElement);
    }

    ElementHighlighter.highlightBoxElement = boxElement;
    ElementHighlighter.highlightBadgeElement = badgeElement;
  },

  sanitizeFieldNameToken: (rawFieldNameToken) => {
    if (!rawFieldNameToken) {
      return null;
    }
    const cleanToken = rawFieldNameToken.trim();
    if (cleanToken.startsWith("o_field_input_")) {
      return cleanToken.replace("o_field_input_", "").replace(/_\d+$/, "");
    }
    return cleanToken.replace(/_\d+$/, "");
  },

  findClosestOdooFieldElement: (targetDomNode) => {
    let currentElement = targetDomNode;
    if (currentElement && currentElement.nodeType !== Node.ELEMENT_NODE) {
      currentElement = currentElement.parentElement;
    }
    if (!currentElement || currentElement.nodeType !== Node.ELEMENT_NODE) {
      return null;
    }

    if (
      currentElement.id === "odoo-inspector-element-highlight-box" ||
      currentElement.id === "odoo-inspector-element-highlight-badge" ||
      currentElement.closest("#odoo-inspector-element-highlight-box")
    ) {
      return null;
    }

    const inspectorContainer = document.getElementById("odoo-super-inspector-container");
    if (inspectorContainer && inspectorContainer.contains(currentElement)) {
      return null;
    }

    const floatingToggleButton = document.getElementById("odoo-super-inspector-floating-toggle");
    if (floatingToggleButton && floatingToggleButton.contains(currentElement)) {
      return null;
    }

    const matchedMenuElement = currentElement.closest(
      "[data-menu-id], [data-menu-xmlid], header.o_navbar a, header.o_navbar button, header.o_navbar .dropdown-item, .o_main_navbar a, .o_main_navbar button, .o_menu_brand, .o_nav_entry, .breadcrumb-item, .o_breadcrumb_item, nav.o_main_navbar [role='menuitem']"
    );

    if (matchedMenuElement && !matchedMenuElement.closest("#odoo-super-inspector-container")) {
      const menuIdentifier = matchedMenuElement.getAttribute("data-menu-id") || 
        matchedMenuElement.getAttribute("data-id") || 
        null;
      const menuXmlIdentifier = matchedMenuElement.getAttribute("data-menu-xmlid") || null;
      const actionIdentifier = matchedMenuElement.getAttribute("data-action-id") || 
        matchedMenuElement.getAttribute("data-action-model") || 
        null;
      const menuTextLines = matchedMenuElement.textContent.trim().split("\n");
      const menuLabel = menuTextLines[0].trim() || "Menú";

      return {
        targetType: "menu",
        domElement: matchedMenuElement,
        menuIdentifier: menuIdentifier,
        menuXmlIdentifier: menuXmlIdentifier,
        actionIdentifier: actionIdentifier,
        menuLabel: menuLabel
      };
    }

    const matchedFieldContainer = currentElement.closest(
      "[name], [data-name], [data-field], .o_field_widget, .o_cell, .o_data_cell, .o_field_cell, label[for], input, select, textarea, [class*='o_field_']"
    );

    if (matchedFieldContainer) {
      let detectedName = matchedFieldContainer.getAttribute("name") ||
        matchedFieldContainer.getAttribute("data-name") ||
        matchedFieldContainer.getAttribute("data-field") ||
        null;

      if (!detectedName && matchedFieldContainer.tagName.toLowerCase() === "label") {
        detectedName = matchedFieldContainer.getAttribute("for");
      }

      if (!detectedName && matchedFieldContainer.id) {
        detectedName = matchedFieldContainer.id;
      }

      if (!detectedName && matchedFieldContainer.__owl__?.component?.props) {
        detectedName = matchedFieldContainer.__owl__.component.props.name || 
          matchedFieldContainer.__owl__.component.props.fieldName;
      }

      if (!detectedName) {
        const childWithAttribute = matchedFieldContainer.querySelector("[name], [data-name], input, select, textarea");
        if (childWithAttribute) {
          detectedName = childWithAttribute.getAttribute("name") || 
            childWithAttribute.getAttribute("data-name") || 
            childWithAttribute.id;
        }
      }

      if (detectedName) {
        const sanitizedCandidate = ElementHighlighter.sanitizeFieldNameToken(detectedName);
        const isOdooUiClassToken = /^o_(form|list|kanban|field|cell|data|input|row|group|notebook|page|table|view|content|loading|main|header|navbar|menu)/.test(sanitizedCandidate);
        if (sanitizedCandidate && !isOdooUiClassToken && sanitizedCandidate.length > 1) {
          let detectedModel = null;

          const directModelElement = matchedFieldContainer.closest("[data-model], [data-res-model]");
          if (directModelElement) {
            detectedModel = directModelElement.getAttribute("data-model") || directModelElement.getAttribute("data-res-model");
          }

          if (!detectedModel) {
            const directTableElement = matchedFieldContainer.closest("table, .o_list_table, .o_list_renderer, .o_table_renderer");
            if (directTableElement) {
              const tableOwlComponent = directTableElement.__owl__?.component;
              if (tableOwlComponent) {
                detectedModel = tableOwlComponent.props?.list?.resModel ||
                  tableOwlComponent.list?.resModel ||
                  tableOwlComponent.props?.record?.resModel ||
                  tableOwlComponent.props?.resModel;
              }
            }
          }

          if (!detectedModel) {
            const tableRowElement = matchedFieldContainer.closest("tr.o_data_row, tr[data-id], .o_data_row, thead tr, tbody tr");
            if (tableRowElement?.__owl__?.component?.props?.record?.resModel) {
              detectedModel = tableRowElement.__owl__.component.props.record.resModel;
            } else if (tableRowElement?.__owl__?.component?.props?.list?.resModel) {
              detectedModel = tableRowElement.__owl__.component.props.list.resModel;
            }
          }

          if (!detectedModel) {
            const subfieldContainer = matchedFieldContainer.closest(".o_field_x2many, .o_field_one2many, .o_field_many2many, .o_x2m_control_panel");
            if (subfieldContainer) {
              const subComponent = subfieldContainer.__owl__?.component;
              if (subComponent) {
                detectedModel = subComponent.props?.list?.resModel ||
                  subComponent.list?.resModel ||
                  subComponent.props?.record?.resModel ||
                  subComponent.props?.resModel;
                if (!detectedModel && subComponent.props?.name && subComponent.props?.record?.fields) {
                  const subfieldName = subComponent.props.name;
                  detectedModel = subComponent.props.record.fields[subfieldName]?.relation;
                }
              }
              if (!detectedModel) {
                const subfieldName = subfieldContainer.getAttribute("name") || subfieldContainer.getAttribute("data-name");
                const formViewElement = document.querySelector(".o_form_view");
                const formRecordFields = formViewElement?.__owl__?.component?.props?.record?.fields;
                if (formRecordFields && subfieldName && formRecordFields[subfieldName]?.relation) {
                  detectedModel = formRecordFields[subfieldName].relation;
                }
              }
            }
          }

          if (!detectedModel) {
            let currentTraversalElement = matchedFieldContainer;
            while (currentTraversalElement && currentTraversalElement !== document.body) {
              if (currentTraversalElement.getAttribute) {
                const attributeModel = currentTraversalElement.getAttribute("data-model");
                if (attributeModel) {
                  detectedModel = attributeModel;
                  break;
                }
              }
              const owlComponent = currentTraversalElement.__owl__?.component;
              if (owlComponent) {
                detectedModel = owlComponent.props?.list?.resModel ||
                  owlComponent.props?.record?.resModel ||
                  owlComponent.props?.resModel ||
                  owlComponent.model?.resModel ||
                  owlComponent.model?.root?.resModel ||
                  owlComponent.env?.searchModel?.resModel;
                if (detectedModel) {
                  break;
                }
              }
              currentTraversalElement = currentTraversalElement.parentElement;
            }
          }

          if (!detectedModel) {
            const globalFormContainer = document.querySelector(".o_form_view, .o_view_controller, .o_list_view, .o_kanban_view");
            if (globalFormContainer?.__owl__?.component) {
              const globalComponent = globalFormContainer.__owl__.component;
              detectedModel = globalComponent.props?.list?.resModel ||
                globalComponent.props?.record?.resModel ||
                globalComponent.props?.resModel ||
                globalComponent.model?.resModel ||
                globalComponent.model?.root?.resModel ||
                globalComponent.env?.searchModel?.resModel;
            }
          }

          const isButtonElement = matchedFieldContainer.tagName.toLowerCase() === "button" ||
            matchedFieldContainer.getAttribute("type") === "object" ||
            matchedFieldContainer.getAttribute("type") === "action" ||
            matchedFieldContainer.getAttribute("role") === "button";

          return {
            targetType: isButtonElement ? "button" : "field",
            domElement: matchedFieldContainer,
            fieldName: sanitizedCandidate,
            modelName: detectedModel
          };
        }
      }
    }

    const fallbackInteractiveElement = currentElement.closest("button, a, input, select, textarea, [role='button'], tr, td, .o_card");
    if (fallbackInteractiveElement) {
      const fallbackIdentity = fallbackInteractiveElement.getAttribute("name") ||
        fallbackInteractiveElement.getAttribute("data-name") ||
        fallbackInteractiveElement.getAttribute("data-id") ||
        fallbackInteractiveElement.getAttribute("title");
      if (fallbackIdentity) {
        const sanitizedCandidate = ElementHighlighter.sanitizeFieldNameToken(fallbackIdentity);
        const isOdooUiClassToken = /^o_(form|list|kanban|field|cell|data|input|row|group|notebook|page|table|view|content|loading|main|header|navbar|menu)/.test(sanitizedCandidate);
        if (sanitizedCandidate && !isOdooUiClassToken && sanitizedCandidate.length > 1) {
          return {
            targetType: "field",
            domElement: fallbackInteractiveElement,
            fieldName: sanitizedCandidate,
            modelName: null
          };
        }
      }
    }

    return null;
  },

  handlePointerMove: (pointerEvent) => {
    if (!ElementHighlighter.isHoverInspectionActive) {
      return;
    }

    const inspectionDetectionResult = ElementHighlighter.findClosestOdooFieldElement(pointerEvent.target);
    if (!inspectionDetectionResult) {
      ElementHighlighter.clearHighlight();
      return;
    }

    const targetElement = inspectionDetectionResult.domElement;
    const clientBoundingRectangle = targetElement.getBoundingClientRect();

    if (clientBoundingRectangle.width === 0 && clientBoundingRectangle.height === 0) {
      ElementHighlighter.clearHighlight();
      return;
    }

    const boxNode = ElementHighlighter.highlightBoxElement;
    const badgeNode = ElementHighlighter.highlightBadgeElement;

    if (!boxNode || !badgeNode) {
      return;
    }

    boxNode.style.display = "block";
    boxNode.style.top = `${clientBoundingRectangle.top + window.scrollY}px`;
    boxNode.style.left = `${clientBoundingRectangle.left + window.scrollX}px`;
    boxNode.style.width = `${clientBoundingRectangle.width}px`;
    boxNode.style.height = `${clientBoundingRectangle.height}px`;

    if (clientBoundingRectangle.top < 34) {
      badgeNode.style.top = `${clientBoundingRectangle.height + 4}px`;
      badgeNode.style.bottom = "auto";
    } else {
      badgeNode.style.top = "-26px";
      badgeNode.style.bottom = "auto";
    }

    if (inspectionDetectionResult.targetType === "menu") {
      badgeNode.textContent = `MENÚ: ${inspectionDetectionResult.menuLabel}`;
    } else if (inspectionDetectionResult.targetType === "button") {
      badgeNode.textContent = `BOTÓN: ${inspectionDetectionResult.fieldName}`;
    } else {
      const targetFieldName = inspectionDetectionResult.fieldName;
      const targetModelName = inspectionDetectionResult.modelName;
      badgeNode.textContent = targetModelName
        ? `${targetModelName} : ${targetFieldName}`
        : `CAMPO: ${targetFieldName}`;
    }
  },

  handleClickCapture: (mouseClickEvent) => {
    if (!ElementHighlighter.isHoverInspectionActive) {
      return;
    }

    const inspectionDetectionResult = ElementHighlighter.findClosestOdooFieldElement(mouseClickEvent.target);
    if (inspectionDetectionResult) {
      mouseClickEvent.preventDefault();
      mouseClickEvent.stopPropagation();

      ElementHighlighter.stopHoverInspection();

      if (ElementHighlighter.onFieldSelectedCallback) {
        ElementHighlighter.onFieldSelectedCallback(inspectionDetectionResult);
      }
    }
  },

  startHoverInspection: (fieldSelectedNotificationHandler) => {
    ElementHighlighter.initializeHighlightElements();
    ElementHighlighter.isHoverInspectionActive = true;
    ElementHighlighter.onFieldSelectedCallback = fieldSelectedNotificationHandler;

    document.body.classList.add("odoo-inspecting-active");
    document.addEventListener("pointermove", ElementHighlighter.handlePointerMove, true);
    document.addEventListener("click", ElementHighlighter.handleClickCapture, true);
  },

  stopHoverInspection: () => {
    ElementHighlighter.isHoverInspectionActive = false;
    document.body.classList.remove("odoo-inspecting-active");
    document.removeEventListener("pointermove", ElementHighlighter.handlePointerMove, true);
    document.removeEventListener("click", ElementHighlighter.handleClickCapture, true);
    ElementHighlighter.clearHighlight();
  },

  clearHighlight: () => {
    if (ElementHighlighter.highlightBoxElement) {
      ElementHighlighter.highlightBoxElement.style.display = "none";
    }
  }
};
