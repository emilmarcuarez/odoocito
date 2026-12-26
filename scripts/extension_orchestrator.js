(() => {
  const browserApi = typeof browser !== "undefined" ? browser : chrome;

  const THEME_STYLESHEET_ELEMENT_ID = "odoo-super-inspector-theme-stylesheet";
  const INJECTED_DOM_ELEMENT_IDS = [
    "odoo-super-inspector-container",
    "odoo-super-inspector-floating-toggle",
    "odoo-inspector-element-highlight-box",
    "odoo-inspector-code-wizard-modal",
    "odoo-child-records-table-modal",
    "odoo-action-detail-modal",
    "odoo-inspector-confirmation-modal",
    "odoo-shell-guide-modal",
    "odoo-create-inherited-view-modal-overlay",
    "odoo-inherited-view-detail-modal",
    "odoo-expanded-console-modal-overlay"
  ];

  let isExtensionInitialized = false;
  let isCurrentInstanceBlocked = false;
  let activeKeydownEventHandler = null;
  let activeNavigationRefreshHandler = null;
  let isRuntimeListenersRegistered = false;

  let isInspectorOpenState = false;
  let activeCurrentTabName = "instance";
  let cachedInstanceData = null;
  let cachedFieldMetadata = null;
  let cachedViewsData = null;
  let cachedMenuData = null;
  let cachedRecordData = null;
  let isRecordInspectionInProgress = false;
  let isFieldInspectionInProgress = false;
  let activeFieldInspectionTarget = null;
  let recordNavigationBreadcrumbs = [];
  let previousRecordOriginForFieldTab = null;
  let currentActionsSelectedModel = null;
  let currentActionsFilterCategory = "all";
  let currentActionsGroupByField = "";
  let isActionsInspectionInProgress = false;
  const actionsCatalogByModelMap = new Map();

  let shellExecutionHistoryList = [];
  try {
    const storedShellHistoryJson = localStorage.getItem("odoo_super_inspector_shell_history");
    if (storedShellHistoryJson) {
      const parsedShellHistory = JSON.parse(storedShellHistoryJson);
      if (Array.isArray(parsedShellHistory)) {
        shellExecutionHistoryList = parsedShellHistory;
      }
    }
  } catch (storageLoadException) {
  }

  let currentShellSelectedModel = localStorage.getItem("odoo_super_inspector_shell_model") || null;
  let currentShellMethodName = localStorage.getItem("odoo_super_inspector_shell_method") || "search_read";
  let currentShellArgsText = localStorage.getItem("odoo_super_inspector_shell_args") || "[[]]";
  let currentShellKwargsText = localStorage.getItem("odoo_super_inspector_shell_kwargs") || "{}";
  let isShellExecutionInProgress = false;

  let cachedOwlTreeData = null;
  let cachedOwlComponentDetail = null;
  let selectedOwlComponentId = null;
  let cachedPosData = null;
  let activeOwlSubTab = "tree";
  let isOwlInspectionInProgress = false;

  const pendingRequestsMap = new Map();

  function generateRandomCorrelationToken() {
    return `token_${Date.now()}_${Math.floor(Math.random() * 1000000)}`;
  }

  let isBridgeReadyState = false;
  const bridgeReadyWaitersList = [];

  function markBridgeAsReady() {
    isBridgeReadyState = true;
    while (bridgeReadyWaitersList.length > 0) {
      const pendingWaiterResolver = bridgeReadyWaitersList.shift();
      pendingWaiterResolver(true);
    }
  }

  function ensureBridgeIsReady() {
    if (isBridgeReadyState) {
      return Promise.resolve(true);
    }
    return new Promise((waiterResolver) => {
      bridgeReadyWaitersList.push(waiterResolver);
      injectOdooRuntimeBridgeScript();
      setTimeout(() => {
        waiterResolver(false);
      }, 4000);
    });
  }

  function injectThemeStylesheet() {
    if (isCurrentInstanceBlocked || document.getElementById(THEME_STYLESHEET_ELEMENT_ID)) {
      return;
    }
    const themeLinkElement = document.createElement("link");
    themeLinkElement.id = THEME_STYLESHEET_ELEMENT_ID;
    themeLinkElement.rel = "stylesheet";
    themeLinkElement.href = browserApi.runtime.getURL("ui/dark_theme.css");
    (document.head || document.documentElement).appendChild(themeLinkElement);
  }

  function removeThemeStylesheet() {
    const existingThemeElement = document.getElementById(THEME_STYLESHEET_ELEMENT_ID);
    if (existingThemeElement) {
      existingThemeElement.remove();
    }
  }

  function injectOdooRuntimeBridgeScript(forceReinject = false) {
    if (isCurrentInstanceBlocked) {
      return;
    }
    const existingScriptElement = document.getElementById("odoo-runtime-bridge-injection");
    if (existingScriptElement) {
      if (forceReinject) {
        isBridgeReadyState = false;
        existingScriptElement.remove();
      } else {
        return;
      }
    }
    const bridgeScriptTag = document.createElement("script");
    bridgeScriptTag.id = "odoo-runtime-bridge-injection";
    bridgeScriptTag.src = browserApi.runtime.getURL("scripts/odoo_runtime_bridge.js");
    bridgeScriptTag.onload = () => {
      markBridgeAsReady();
    };
    (document.head || document.documentElement).appendChild(bridgeScriptTag);
  }

  async function dispatchBridgeRequest(actionTypeName, additionalPayloadProperties = {}) {
    if (isCurrentInstanceBlocked) {
      return null;
    }
    try {
      await ensureBridgeIsReady();
    } catch (bridgeReadyException) {
    }
    return new Promise((resolvePromise) => {
      const requestCorrelationIdentifier = generateRandomCorrelationToken();
      pendingRequestsMap.set(requestCorrelationIdentifier, resolvePromise);

      try {
        window.postMessage({
          direction: "CONTENT_TO_ODOO_BRIDGE",
          actionType: actionTypeName,
          correlationId: requestCorrelationIdentifier,
          ...additionalPayloadProperties
        }, "*");
      } catch (postMessageException) {
        pendingRequestsMap.delete(requestCorrelationIdentifier);
        resolvePromise({
          recordFound: false,
          errorMessage: postMessageException?.message || "Error al enviar mensaje al bridge."
        });
        return;
      }

      const requestTimeoutLimit = actionTypeName === "EXECUTE_ORM_METHOD" ? 180000 : 15000;
      setTimeout(() => {
        if (pendingRequestsMap.has(requestCorrelationIdentifier)) {
          const storedResolveFunction = pendingRequestsMap.get(requestCorrelationIdentifier);
          pendingRequestsMap.delete(requestCorrelationIdentifier);
          if (actionTypeName === "EXECUTE_ORM_METHOD") {
            storedResolveFunction({
              isSuccessful: false,
              modelName: additionalPayloadProperties?.targetModelName || "desconocido",
              methodName: additionalPayloadProperties?.targetMethodName || "desconocido",
              executionDurationMs: requestTimeoutLimit,
              errorMessage: "Tiempo de espera agotado (Timeout). La operacion supero el tiempo limite permitido de ejecucion."
            });
          } else {
            storedResolveFunction(null);
          }
        }
      }, requestTimeoutLimit);
    });
  }

  window.addEventListener("message", (incomingWindowMessage) => {
    if (isCurrentInstanceBlocked) {
      return;
    }
    if (incomingWindowMessage.source !== window) {
      return;
    }
    const incomingData = incomingWindowMessage.data;
    if (!incomingData) {
      return;
    }
    if (incomingData.direction === "ODOO_BRIDGE_READY") {
      markBridgeAsReady();
      return;
    }
    if (incomingData.direction !== "ODOO_BRIDGE_TO_CONTENT") {
      return;
    }

    if (incomingData.isEventNotification) {
      if (incomingData.eventType === "ODOO_NAVIGATION_CHANGED") {
        handleDynamicNavigationChanged(incomingData.payload);
        return;
      }
      if (incomingData.eventType === "OWL_COMPONENT_PICKED") {
        handleOwlComponentPickedFromScreen(incomingData.payload);
      }
      return;
    }

    const correlationToken = incomingData.correlationId;
    if (pendingRequestsMap.has(correlationToken)) {
      const pendingPromiseResolver = pendingRequestsMap.get(correlationToken);
      pendingRequestsMap.delete(correlationToken);

      let nativeCompartmentPayload = null;
      if (typeof incomingData.serializedPayloadString === "string") {
        try {
          nativeCompartmentPayload = JSON.parse(incomingData.serializedPayloadString);
        } catch (deserializationException) {
          nativeCompartmentPayload = null;
        }
      }
      if (!nativeCompartmentPayload && incomingData.resultPayload) {
        try {
          nativeCompartmentPayload = JSON.parse(JSON.stringify(incomingData.resultPayload));
        } catch (fallbackCloneException) {
          nativeCompartmentPayload = incomingData.resultPayload;
        }
      }
      if (!nativeCompartmentPayload && incomingData.errorMessage) {
        nativeCompartmentPayload = {
          isSuccessful: false,
          errorMessage: incomingData.errorMessage
        };
      }
      pendingPromiseResolver(nativeCompartmentPayload);
    }
  });

  function handleDynamicNavigationChanged(freshEnvironmentDetails) {
    if (isCurrentInstanceBlocked) {
      return;
    }
    if (!freshEnvironmentDetails || !freshEnvironmentDetails.isOdooDetected) {
      return;
    }

    if ((!freshEnvironmentDetails.userIdentifier || freshEnvironmentDetails.userIdentifier === 0) && cachedInstanceData?.userIdentifier && cachedInstanceData.userIdentifier > 0) {
      freshEnvironmentDetails.userIdentifier = cachedInstanceData.userIdentifier;
      freshEnvironmentDetails.userName = cachedInstanceData.userName;
      freshEnvironmentDetails.isSystemAdministrator = cachedInstanceData.isSystemAdministrator;
    }

    const previousModelName = cachedInstanceData?.activeModelName || null;
    const newModelName = freshEnvironmentDetails.activeModelName || null;
    const previousRecordId = cachedInstanceData?.activeRecordId || null;
    const newRecordId = freshEnvironmentDetails.activeRecordId || null;

    cachedInstanceData = freshEnvironmentDetails;

    const activeDatabaseName = freshEnvironmentDetails.databaseName || "Odoo";
    const serverEditionDescription = `${freshEnvironmentDetails.editionLabel || "Enterprise"} (${freshEnvironmentDetails.serverVersion || "18.0"})`;
    InspectorUiRenderer.updateHeaderInstanceInfo(activeDatabaseName, serverEditionDescription);

    const hasModelChanged = Boolean(newModelName && newModelName !== previousModelName);
    const hasRecordChanged = Boolean(newRecordId && newRecordId !== previousRecordId);

    if (hasModelChanged) {
      cachedViewsData = null;
      cachedMenuData = null;
      cachedRecordData = null;
      cachedFieldMetadata = null;
      recordNavigationBreadcrumbs = [];
      currentActionsSelectedModel = newModelName;
      currentShellSelectedModel = newModelName;

      dispatchBridgeRequest("INSPECT_VIEWS", {
        targetModelName: newModelName,
        targetViewTypeName: freshEnvironmentDetails.activeViewType || null
      }).then((viewsResult) => {
        cachedViewsData = viewsResult;
        if (activeCurrentTabName === "views") {
          renderCurrentActiveTab();
        }
      });

      dispatchBridgeRequest("INSPECT_MENU", {
        targetMenuId: freshEnvironmentDetails.activeMenuIdentifier || null,
        targetActionId: freshEnvironmentDetails.activeActionIdentifier || null,
        targetModelName: newModelName
      }).then((menuResult) => {
        cachedMenuData = menuResult;
        if (activeCurrentTabName === "menus") {
          renderCurrentActiveTab();
        }
      });
    }

    if (hasRecordChanged || (hasModelChanged && newRecordId)) {
      dispatchBridgeRequest("INSPECT_ACTIVE_RECORD", {
        targetModelName: newModelName,
        targetRecordId: newRecordId
      }).then((recordResult) => {
        if (recordResult && recordResult.recordFound) {
          cachedRecordData = Object.assign({}, recordResult, {
            navigationBreadcrumbs: [...recordNavigationBreadcrumbs]
          });
          if (activeCurrentTabName === "record") {
            renderCurrentActiveTab();
          }
        }
      });
    }

    if (isInspectorOpenState) {
      renderCurrentActiveTab();
    }
  }

  async function refreshActiveOdooEnvironment() {
    if (isCurrentInstanceBlocked) {
      return;
    }
    const previousAuthenticatedUserIdentifier = (cachedInstanceData?.userIdentifier && cachedInstanceData.userIdentifier > 0)
      ? cachedInstanceData.userIdentifier
      : 0;
    const previousAuthenticatedUserName = cachedInstanceData?.userName || "";
    const previousIsSystemAdministrator = Boolean(cachedInstanceData?.isSystemAdministrator);

    cachedInstanceData = await dispatchBridgeRequest("DETECT_INSTANCE");
    if (!cachedInstanceData || !cachedInstanceData.isOdooDetected) {
      injectOdooRuntimeBridgeScript(true);
      await new Promise((waitResolver) => setTimeout(waitResolver, 150));
      cachedInstanceData = await dispatchBridgeRequest("DETECT_INSTANCE");
    }

    if (cachedInstanceData && previousAuthenticatedUserIdentifier > 0 && (!cachedInstanceData.userIdentifier || cachedInstanceData.userIdentifier === 0)) {
      cachedInstanceData.userIdentifier = previousAuthenticatedUserIdentifier;
      if (previousAuthenticatedUserName && previousAuthenticatedUserName !== "Usuario Odoo") {
        cachedInstanceData.userName = previousAuthenticatedUserName;
      }
      cachedInstanceData.isSystemAdministrator = previousIsSystemAdministrator;
    }

    if (cachedInstanceData && cachedInstanceData.isOdooDetected) {
      const activeDatabaseName = cachedInstanceData.databaseName || "Odoo";
      const serverEditionDescription = `${cachedInstanceData.editionLabel || "Enterprise"} (${cachedInstanceData.serverVersion || "18.0"})`;
      InspectorUiRenderer.updateHeaderInstanceInfo(activeDatabaseName, serverEditionDescription);

      renderCurrentActiveTab();

      if (cachedInstanceData.activeModelName) {
        dispatchBridgeRequest("INSPECT_VIEWS", {
          targetModelName: cachedInstanceData.activeModelName,
          targetViewTypeName: cachedInstanceData.activeViewType
        }).then((viewsResult) => {
          cachedViewsData = viewsResult;
          if (activeCurrentTabName === "views") {
            renderCurrentActiveTab();
          }
        });
      }

      dispatchBridgeRequest("INSPECT_MENU", {
        targetMenuId: cachedInstanceData.activeMenuIdentifier,
        targetActionId: cachedInstanceData.activeActionIdentifier,
        targetModelName: cachedInstanceData.activeModelName
      }).then((menuResult) => {
        cachedMenuData = menuResult;
        if (activeCurrentTabName === "menus") {
          renderCurrentActiveTab();
        }
      });

      if (activeCurrentTabName !== "record" && cachedInstanceData.activeRecordId && !cachedRecordData) {
        dispatchBridgeRequest("INSPECT_ACTIVE_RECORD", {
          targetModelName: cachedInstanceData.activeModelName,
          targetRecordId: cachedInstanceData.activeRecordId
        }).then((recordResult) => {
          if (recordResult && recordResult.recordFound) {
            cachedRecordData = Object.assign({}, recordResult, {
              navigationBreadcrumbs: [...recordNavigationBreadcrumbs]
            });
          }
        });
      }
    } else {
      InspectorUiRenderer.updateHeaderInstanceInfo("Instancia de Odoo", "No detectada");
      renderCurrentActiveTab();
    }
  }

  function buildAvailableModelsList() {
    const availableModelsList = [];
    const registeredModelNamesSet = new Set();

    const primaryModelName = cachedRecordData?.modelName || cachedFieldMetadata?.modelName || cachedInstanceData?.activeModelName;
    if (primaryModelName) {
      availableModelsList.push({
        modelName: primaryModelName,
        label: `${primaryModelName} (Modelo Principal)`,
        isPrimary: true
      });
      registeredModelNamesSet.add(primaryModelName);
    }

    if (Array.isArray(cachedRecordData?.childRelationalModels)) {
      cachedRecordData.childRelationalModels.forEach((childItem) => {
        if (childItem?.relationModel && !registeredModelNamesSet.has(childItem.relationModel)) {
          registeredModelNamesSet.add(childItem.relationModel);
          availableModelsList.push({
            modelName: childItem.relationModel,
            label: `${childItem.relationModel} (${(childItem.relationType || "one2many").toUpperCase()}: ${childItem.fieldDescription || childItem.fieldName})`,
            isChild: true,
            childRecordIds: childItem.childRecordIds || [],
            fieldName: childItem.fieldName
          });
        }
      });
    }

    if (Array.isArray(cachedRecordData?.parentRelationalModels)) {
      cachedRecordData.parentRelationalModels.forEach((parentItem) => {
        if (parentItem?.relationModel && !registeredModelNamesSet.has(parentItem.relationModel)) {
          registeredModelNamesSet.add(parentItem.relationModel);
          availableModelsList.push({
            modelName: parentItem.relationModel,
            label: `${parentItem.relationModel} (MANY2ONE: ${parentItem.fieldDescription || parentItem.fieldName})`,
            isParent: true,
            targetRecordId: parentItem.targetRecordId
          });
        }
      });
    }

    if (availableModelsList.length === 0) {
      availableModelsList.push({
        modelName: "sale.order",
        label: "sale.order (Por defecto)"
      });
    }

    return availableModelsList;
  }

  async function renderActionsTabContent() {
    if (!cachedRecordData && cachedInstanceData?.activeModelName && !isRecordInspectionInProgress) {
      isRecordInspectionInProgress = true;
      dispatchBridgeRequest("INSPECT_ACTIVE_RECORD", {
        targetModelName: cachedInstanceData.activeModelName,
        targetRecordId: cachedInstanceData.activeRecordId || null
      }).then((recordResult) => {
        cachedRecordData = recordResult;
        if (activeCurrentTabName === "actions") {
          renderActionsTabContent();
        }
      }).finally(() => {
        isRecordInspectionInProgress = false;
      });
    }

    const availableModelsList = buildAvailableModelsList();
    const primaryActiveModel = cachedInstanceData?.activeModelName || cachedRecordData?.modelName;
    if (!currentActionsSelectedModel || (primaryActiveModel && !availableModelsList.some((modelItem) => modelItem.modelName === currentActionsSelectedModel))) {
      currentActionsSelectedModel = primaryActiveModel || (availableModelsList.length > 0 ? availableModelsList[0].modelName : null);
    }

    if (!currentActionsSelectedModel) {
      InspectorUiRenderer.renderActionsTab(
        { modelName: "", automations: [], serverActions: [], cronActions: [], recordRules: [], constraints: [] },
        availableModelsList,
        "",
        currentActionsFilterCategory,
        currentActionsGroupByField,
        (selectedModelName) => {
          currentActionsSelectedModel = selectedModelName;
          renderActionsTabContent();
        },
        (selectedCategoryKey) => {
          currentActionsFilterCategory = selectedCategoryKey;
          renderActionsTabContent();
        },
        (selectedGroupByFieldName) => {
          currentActionsGroupByField = selectedGroupByFieldName;
          renderActionsTabContent();
        },
        (targetActionRecord, actionCategory) => {
          InspectorUiRenderer.openActionDetailModal(targetActionRecord, actionCategory);
        }
      );
      return;
    }

    if (!actionsCatalogByModelMap.has(currentActionsSelectedModel)) {
      if (isActionsInspectionInProgress) {
        return;
      }
      isActionsInspectionInProgress = true;
      InspectorUiRenderer.renderActionsTab(
        null,
        availableModelsList,
        currentActionsSelectedModel,
        currentActionsFilterCategory,
        currentActionsGroupByField,
        (selectedModelName) => {
          currentActionsSelectedModel = selectedModelName;
          renderActionsTabContent();
        },
        (selectedCategoryKey) => {
          currentActionsFilterCategory = selectedCategoryKey;
          renderActionsTabContent();
        },
        (selectedGroupByFieldName) => {
          currentActionsGroupByField = selectedGroupByFieldName;
          renderActionsTabContent();
        },
        (targetActionRecord, actionCategory) => {
          InspectorUiRenderer.openActionDetailModal(targetActionRecord, actionCategory);
        }
      );

      try {
        const fetchedActionsCatalog = await dispatchBridgeRequest("FETCH_MODEL_ACTIONS", {
          targetModelName: currentActionsSelectedModel
        });
        actionsCatalogByModelMap.set(
          currentActionsSelectedModel,
          fetchedActionsCatalog || {
            modelName: currentActionsSelectedModel,
            automations: [],
            serverActions: [],
            cronActions: [],
            recordRules: [],
            constraints: []
          }
        );
      } catch (fetchActionsError) {
        actionsCatalogByModelMap.set(
          currentActionsSelectedModel,
          {
            modelName: currentActionsSelectedModel,
            automations: [],
            serverActions: [],
            cronActions: [],
            recordRules: [],
            constraints: []
          }
        );
      } finally {
        isActionsInspectionInProgress = false;
      }

      if (activeCurrentTabName === "actions") {
        renderActionsTabContent();
      }
      return;
    }

    const currentModelActionsData = actionsCatalogByModelMap.get(currentActionsSelectedModel);
    InspectorUiRenderer.renderActionsTab(
      currentModelActionsData,
      availableModelsList,
      currentActionsSelectedModel,
      currentActionsFilterCategory,
      currentActionsGroupByField,
      (selectedModelName) => {
        currentActionsSelectedModel = selectedModelName;
        renderActionsTabContent();
      },
      (selectedCategoryKey) => {
        currentActionsFilterCategory = selectedCategoryKey;
        renderActionsTabContent();
      },
      (selectedGroupByFieldName) => {
        currentActionsGroupByField = selectedGroupByFieldName;
        renderActionsTabContent();
      },
      (targetActionRecord, actionCategory) => {
        InspectorUiRenderer.openActionDetailModal(targetActionRecord, actionCategory);
      }
    );
  }

  function renderShellTabContent() {
    const availableModelsList = buildAvailableModelsList();
    if (!currentShellSelectedModel && availableModelsList.length > 0) {
      currentShellSelectedModel = availableModelsList[0].modelName;
    }

    const currentActiveRecordIdentifier = cachedRecordData?.recordId || cachedInstanceData?.activeRecordId || 1;

    InspectorUiRenderer.renderShellTab(
      {
        selectedModelName: currentShellSelectedModel,
        selectedMethodName: currentShellMethodName,
        positionalArgsString: currentShellArgsText,
        keywordArgsString: currentShellKwargsText,
        executionHistoryList: shellExecutionHistoryList,
        isExecutionInProgress: isShellExecutionInProgress
      },
      availableModelsList,
      currentActiveRecordIdentifier,
      (selectedModelName) => {
        currentShellSelectedModel = selectedModelName;
        renderShellTabContent();
      },
      async (targetModelName, targetMethodName, parsedArgsList, parsedKwargsObject, rawArgsText, rawKwargsText) => {
        if (isShellExecutionInProgress) {
          return;
        }
        currentShellSelectedModel = targetModelName;
        currentShellMethodName = targetMethodName;
        currentShellArgsText = rawArgsText;
        currentShellKwargsText = rawKwargsText;
        isShellExecutionInProgress = true;
        renderShellTabContent();

        try {
          const directExecutionResult = await dispatchBridgeRequest("EXECUTE_ORM_METHOD", {
            targetModelName: targetModelName,
            targetMethodName: targetMethodName,
            positionalArguments: parsedArgsList,
            keywordArguments: parsedKwargsObject
          });

          const currentExecutionTimestamp = new Date().toLocaleTimeString();
          if (directExecutionResult) {
            shellExecutionHistoryList.unshift({
              timestamp: currentExecutionTimestamp,
              ...directExecutionResult
            });
          } else {
            shellExecutionHistoryList.unshift({
              timestamp: currentExecutionTimestamp,
              isSuccessful: false,
              modelName: targetModelName,
              methodName: targetMethodName,
              executionDurationMs: 0,
              errorMessage: "No se recibio respuesta del servidor Odoo o se agoto el tiempo de espera."
            });
          }
        } catch (executionException) {
          shellExecutionHistoryList.unshift({
            timestamp: new Date().toLocaleTimeString(),
            isSuccessful: false,
            modelName: targetModelName,
            methodName: targetMethodName,
            executionDurationMs: 0,
            errorMessage: executionException?.message || "Error al procesar la ejecucion ORM."
          });
        } finally {
          isShellExecutionInProgress = false;
          try {
            localStorage.setItem("odoo_super_inspector_shell_history", JSON.stringify(shellExecutionHistoryList.slice(0, 50)));
            localStorage.setItem("odoo_super_inspector_shell_model", targetModelName);
            localStorage.setItem("odoo_super_inspector_shell_method", targetMethodName);
            localStorage.setItem("odoo_super_inspector_shell_args", currentShellArgsText);
            localStorage.setItem("odoo_super_inspector_shell_kwargs", currentShellKwargsText);
          } catch (storageSaveException) {
          }
        }

        if (activeCurrentTabName === "shell") {
          renderShellTabContent();
        }
      },
      () => {
        shellExecutionHistoryList = [];
        try {
          localStorage.removeItem("odoo_super_inspector_shell_history");
        } catch (storageClearException) {
        }
        renderShellTabContent();
      }
    );
  }

  async function loadOwlObjectChildrenHandler(targetComponentId, pathSegments, currentDepth, contentType, objectType) {
    return await dispatchBridgeRequest("LOAD_OWL_OBJECT_CHILDREN", {
      targetComponentId: targetComponentId,
      pathSegments: pathSegments,
      currentDepth: currentDepth,
      contentType: contentType,
      objectType: objectType
    });
  }

  async function loadOwlGetterContentHandler(targetComponentId, getterNode) {
    return await dispatchBridgeRequest("LOAD_OWL_GETTER_CONTENT", {
      targetComponentId: targetComponentId,
      getterNode: getterNode
    });
  }

  async function handleSelectOwlComponent(selectedComponentIdToInspect) {
    selectedOwlComponentId = selectedComponentIdToInspect;
    dispatchBridgeRequest("HIGHLIGHT_OWL_COMPONENT", {
      targetComponentId: selectedComponentIdToInspect,
      shouldScrollIntoView: true
    });
    const treeContainer = document.getElementById("odoo-owl-tree-scroll-container");
    const detailsContainer = document.getElementById("odoo-owl-details-container");
    if (treeContainer && detailsContainer && activeCurrentTabName === "owl") {
      InspectorUiRenderer.updateOwlSelectedComponent(
        selectedComponentIdToInspect,
        null,
        cachedOwlTreeData?.nodes || [],
        (componentIdToHighlight, shouldScroll) => {
          dispatchBridgeRequest("HIGHLIGHT_OWL_COMPONENT", {
            targetComponentId: componentIdToHighlight,
            shouldScrollIntoView: shouldScroll !== false
          });
        },
        async (clickedComponentId) => {
          await handleSelectOwlComponent(clickedComponentId);
        },
        async (targetComponentId, sectionKey, getterPropertyPath) => {
          return await dispatchBridgeRequest("EVALUATE_OWL_GETTER", {
            targetComponentId: targetComponentId,
            sectionKey: sectionKey,
            getterPropertyPath: getterPropertyPath
          });
        },
        loadOwlObjectChildrenHandler,
        loadOwlGetterContentHandler
      );
    }
    const componentDetails = await dispatchBridgeRequest("INSPECT_OWL_COMPONENT", {
      targetComponentId: selectedComponentIdToInspect
    }).catch(() => null);
    cachedOwlComponentDetail = componentDetails;
    if (activeCurrentTabName === "owl") {
      if (treeContainer && detailsContainer) {
        InspectorUiRenderer.updateOwlSelectedComponent(
          selectedComponentIdToInspect,
          componentDetails,
          cachedOwlTreeData?.nodes || [],
          (componentIdToHighlight, shouldScroll) => {
            dispatchBridgeRequest("HIGHLIGHT_OWL_COMPONENT", {
              targetComponentId: componentIdToHighlight,
              shouldScrollIntoView: shouldScroll !== false
            });
          },
          async (clickedComponentId) => {
            await handleSelectOwlComponent(clickedComponentId);
          },
          async (targetComponentId, sectionKey, getterPropertyPath) => {
            return await dispatchBridgeRequest("EVALUATE_OWL_GETTER", {
              targetComponentId: targetComponentId,
              sectionKey: sectionKey,
              getterPropertyPath: getterPropertyPath
            });
          },
          loadOwlObjectChildrenHandler,
          loadOwlGetterContentHandler
        );
      } else {
        renderOwlTabContent();
      }
    }
  }

  async function handleOwlComponentPickedFromScreen(pickedComponentPayload) {
    const inspectorContainer = document.getElementById("odoo-super-inspector-container");
    if (inspectorContainer) {
      inspectorContainer.style.display = "";
      inspectorContainer.style.opacity = "";
      inspectorContainer.style.pointerEvents = "";
    }

    if (!pickedComponentPayload || !pickedComponentPayload.picked || !pickedComponentPayload.componentId) {
      openInspectorPanel();
      return;
    }

    openInspectorPanel();
    switchTabProgrammatically("owl");
    activeOwlSubTab = "tree";
    selectedOwlComponentId = pickedComponentPayload.componentId;

    dispatchBridgeRequest("HIGHLIGHT_OWL_COMPONENT", {
      targetComponentId: pickedComponentPayload.componentId,
      shouldScrollIntoView: true
    });

    const isNodePresentInCachedTree = Boolean(
      cachedOwlTreeData?.nodes &&
      cachedOwlTreeData.nodes.some((nodeItem) => nodeItem.id === pickedComponentPayload.componentId)
    );

    if (!cachedOwlTreeData || !isNodePresentInCachedTree) {
      const [owlTreeResult, componentDetailsResult] = await Promise.all([
        dispatchBridgeRequest("INSPECT_OWL_TREE").catch(() => null),
        dispatchBridgeRequest("INSPECT_OWL_COMPONENT", {
          targetComponentId: pickedComponentPayload.componentId
        }).catch(() => null)
      ]);
      if (owlTreeResult) {
        cachedOwlTreeData = owlTreeResult;
      }
      cachedOwlComponentDetail = componentDetailsResult;
      if (activeCurrentTabName === "owl") {
        renderOwlTabContent();
      }
    } else {
      const treeContainer = document.getElementById("odoo-owl-tree-scroll-container");
      const detailsContainer = document.getElementById("odoo-owl-details-container");
      if (treeContainer && detailsContainer && activeCurrentTabName === "owl") {
        InspectorUiRenderer.updateOwlSelectedComponent(
          pickedComponentPayload.componentId,
          null,
          cachedOwlTreeData?.nodes || [],
          (componentIdToHighlight, shouldScroll) => {
            dispatchBridgeRequest("HIGHLIGHT_OWL_COMPONENT", {
              targetComponentId: componentIdToHighlight,
              shouldScrollIntoView: shouldScroll !== false
            });
          },
          async (clickedComponentId) => {
            await handleSelectOwlComponent(clickedComponentId);
          },
          async (targetComponentId, sectionKey, getterPropertyPath) => {
            return await dispatchBridgeRequest("EVALUATE_OWL_GETTER", {
              targetComponentId: targetComponentId,
              sectionKey: sectionKey,
              getterPropertyPath: getterPropertyPath
            });
          },
          loadOwlObjectChildrenHandler,
          loadOwlGetterContentHandler
        );
        const componentDetails = await dispatchBridgeRequest("INSPECT_OWL_COMPONENT", {
          targetComponentId: pickedComponentPayload.componentId
        }).catch(() => null);
        cachedOwlComponentDetail = componentDetails;
        InspectorUiRenderer.updateOwlSelectedComponent(
          pickedComponentPayload.componentId,
          componentDetails,
          cachedOwlTreeData?.nodes || [],
          (componentIdToHighlight, shouldScroll) => {
            dispatchBridgeRequest("HIGHLIGHT_OWL_COMPONENT", {
              targetComponentId: componentIdToHighlight,
              shouldScrollIntoView: shouldScroll !== false
            });
          },
          async (clickedComponentId) => {
            await handleSelectOwlComponent(clickedComponentId);
          },
          async (targetComponentId, sectionKey, getterPropertyPath) => {
            return await dispatchBridgeRequest("EVALUATE_OWL_GETTER", {
              targetComponentId: targetComponentId,
              sectionKey: sectionKey,
              getterPropertyPath: getterPropertyPath
            });
          },
          loadOwlObjectChildrenHandler,
          loadOwlGetterContentHandler
        );
      } else {
        const componentDetails = await dispatchBridgeRequest("INSPECT_OWL_COMPONENT", {
          targetComponentId: pickedComponentPayload.componentId
        }).catch(() => null);
        cachedOwlComponentDetail = componentDetails;
        if (activeCurrentTabName === "owl") {
          renderOwlTabContent();
        }
      }
    }
  }

  async function renderOwlTabContent() {
    if (!cachedOwlTreeData) {
      if (isOwlInspectionInProgress) {
        return;
      }
      isOwlInspectionInProgress = true;
      InspectorUiRenderer.renderOwlTabLoading();
      try {
        const [owlTreeResult, posStateResult] = await Promise.all([
          dispatchBridgeRequest("INSPECT_OWL_TREE"),
          dispatchBridgeRequest("INSPECT_POS_STATE")
        ]);
        cachedOwlTreeData = owlTreeResult || { totalComponentsCount: 0, nodes: [], isPosActive: false };
        cachedPosData = posStateResult || { isPosDetected: false };
        if (cachedOwlTreeData.nodes && cachedOwlTreeData.nodes.length > 0 && !selectedOwlComponentId) {
          selectedOwlComponentId = cachedOwlTreeData.nodes[0].id;
          try {
            const initialComponentDetails = await dispatchBridgeRequest("INSPECT_OWL_COMPONENT", {
              targetComponentId: selectedOwlComponentId
            });
            cachedOwlComponentDetail = initialComponentDetails;
          } catch (initialDetailException) {
            cachedOwlComponentDetail = null;
          }
        }
      } catch (fetchOwlException) {
        cachedOwlTreeData = { totalComponentsCount: 0, nodes: [], isPosActive: false };
      } finally {
        isOwlInspectionInProgress = false;
      }
    }

    InspectorUiRenderer.renderOwlTab(
      {
        treeData: cachedOwlTreeData,
        selectedComponentId: selectedOwlComponentId,
        selectedComponentDetail: cachedOwlComponentDetail,
        posData: cachedPosData,
        activeSubTab: activeOwlSubTab
      },
      async (selectedComponentIdToInspect) => {
        await handleSelectOwlComponent(selectedComponentIdToInspect);
      },
      async () => {
        cachedOwlTreeData = null;
        cachedOwlComponentDetail = null;
        selectedOwlComponentId = null;
        cachedPosData = null;
        renderOwlTabContent();
      },
      (componentIdToHighlight, shouldScrollPage = true) => {
        dispatchBridgeRequest("HIGHLIGHT_OWL_COMPONENT", {
          targetComponentId: componentIdToHighlight,
          shouldScrollIntoView: shouldScrollPage
        });
      },
      (selectedSubTabKey) => {
        activeOwlSubTab = selectedSubTabKey;
        renderOwlTabContent();
      },
      async () => {
        const inspectorContainer = document.getElementById("odoo-super-inspector-container");
        if (inspectorContainer) {
          inspectorContainer.style.display = "none";
        }
        await dispatchBridgeRequest("START_OWL_ELEMENT_PICKER");
      },
      async (targetComponentId, sectionKey, getterPropertyPath) => {
        return await dispatchBridgeRequest("EVALUATE_OWL_GETTER", {
          targetComponentId: targetComponentId,
          sectionKey: sectionKey,
          getterPropertyPath: getterPropertyPath
        });
      },
      loadOwlObjectChildrenHandler,
      loadOwlGetterContentHandler
    );
  }

  async function inspectTargetFieldWithSpinner(targetModelName, targetFieldName) {
    isFieldInspectionInProgress = true;
    activeFieldInspectionTarget = {
      fieldName: targetFieldName,
      modelName: targetModelName
    };
    cachedFieldMetadata = null;
    if (activeCurrentTabName === "field") {
      InspectorUiRenderer.renderFieldLoadingState(targetFieldName, targetModelName);
    }

    try {
      const inspectedFieldResult = await dispatchBridgeRequest("INSPECT_FIELD", {
        targetModelName: targetModelName,
        targetFieldName: targetFieldName
      });
      cachedFieldMetadata = inspectedFieldResult;
      if (cachedFieldMetadata && cachedFieldMetadata.modelName) {
        if (cachedInstanceData) {
          cachedInstanceData.activeModelName = cachedFieldMetadata.modelName;
        }
        dispatchBridgeRequest("INSPECT_VIEWS", {
          targetModelName: cachedFieldMetadata.modelName,
          targetViewTypeName: cachedInstanceData?.activeViewType || null
        }).then((viewsResult) => {
          cachedViewsData = viewsResult;
        });
        dispatchBridgeRequest("INSPECT_MENU", {
          targetMenuId: cachedInstanceData?.activeMenuIdentifier || null,
          targetActionId: cachedInstanceData?.activeActionIdentifier || null,
          targetModelName: cachedFieldMetadata.modelName
        }).then((menusResult) => {
          cachedMenuData = menusResult;
        });
      }
    } finally {
      isFieldInspectionInProgress = false;
      activeFieldInspectionTarget = null;
      if (activeCurrentTabName === "field") {
        renderCurrentActiveTab();
      }
    }
  }

  function renderCurrentActiveTab() {
    const isOwlTabActive = activeCurrentTabName === "owl";
    InspectorUiRenderer.setCrosshairButtonVisibility(!isOwlTabActive);
    if (isOwlTabActive && ElementHighlighter.isHoverInspectionActive) {
      ElementHighlighter.stopHoverInspection();
      InspectorUiRenderer.setCrosshairButtonState(false);
    }

    if (activeCurrentTabName === "instance") {
      InspectorUiRenderer.renderInstanceTab(
        cachedInstanceData,
        (targetDebugModeString) => {
          dispatchBridgeRequest("SWITCH_DEBUG_MODE", {
            targetDebugLevel: targetDebugModeString
          });
        },
        async (selectedManualModel) => {
          if (cachedInstanceData) {
            cachedInstanceData.activeModelName = selectedManualModel;
          }
          cachedViewsData = await dispatchBridgeRequest("INSPECT_VIEWS", {
            targetModelName: selectedManualModel,
            targetViewTypeName: null
          });
          switchTabProgrammatically("views");
        },
        async () => {
          const storageRecord = await browserApi.storage.local.get("odoo_inspector_show_floating_button");
          const currentlyVisible = storageRecord.odoo_inspector_show_floating_button !== false;
          const nextVisibility = !currentlyVisible;
          await browserApi.storage.local.set({
            odoo_inspector_show_floating_button: nextVisibility
          });
          applyFloatingButtonVisibility(nextVisibility);
          renderCurrentActiveTab();
        },
        document.getElementById("odoo-super-inspector-floating-toggle")?.style.display !== "none"
      );
    } else if (activeCurrentTabName === "field") {
      if (isFieldInspectionInProgress) {
        InspectorUiRenderer.renderFieldLoadingState(
          activeFieldInspectionTarget?.fieldName || "",
          activeFieldInspectionTarget?.modelName || null
        );
        return;
      }
      InspectorUiRenderer.renderFieldTab(
        cachedFieldMetadata,
        () => {
          switchTabProgrammatically("trace");
        },
        async (searchCommandType, commandPayload) => {
          if (searchCommandType === "search_models") {
            return await dispatchBridgeRequest("SEARCH_MODELS", {
              searchQuery: commandPayload
            });
          }
          if (searchCommandType === "search_fields") {
            return await dispatchBridgeRequest("SEARCH_FIELDS", {
              targetModelName: commandPayload,
              searchQuery: ""
            });
          }
          if (searchCommandType === "inspect_selected") {
            await inspectTargetFieldWithSpinner(commandPayload.modelName, commandPayload.fieldName);
          }
        },
        previousRecordOriginForFieldTab ? () => {
          const originTargetRecord = previousRecordOriginForFieldTab;
          previousRecordOriginForFieldTab = null;
          activeCurrentTabName = "record";
          const allTabButtons = document.querySelectorAll(".odoo-inspector-nav-tab");
          allTabButtons.forEach((tabButtonElement) => {
            if (tabButtonElement.getAttribute("data-tab-name") === "record") {
              tabButtonElement.classList.add("tab-active");
            } else {
              tabButtonElement.classList.remove("tab-active");
            }
          });
          if (cachedRecordData && cachedRecordData.modelName === originTargetRecord.modelName && cachedRecordData.recordId === originTargetRecord.recordId) {
            renderCurrentActiveTab();
          } else {
            isRecordInspectionInProgress = true;
            InspectorUiRenderer.renderRecordDebugTab(null);
            dispatchBridgeRequest("INSPECT_ACTIVE_RECORD", {
              targetModelName: originTargetRecord.modelName,
              targetRecordId: originTargetRecord.recordId
            }).then((recordResult) => {
              if (recordResult) {
                cachedRecordData = Object.assign({}, recordResult, {
                  navigationBreadcrumbs: [...recordNavigationBreadcrumbs]
                });
              } else {
                cachedRecordData = null;
              }
            }).finally(() => {
              isRecordInspectionInProgress = false;
              if (activeCurrentTabName === "record") {
                renderCurrentActiveTab();
              }
            });
          }
        } : null,
        previousRecordOriginForFieldTab
      );
    } else if (activeCurrentTabName === "record") {
      if (isRecordInspectionInProgress) {
        return;
      }

      if (!cachedRecordData) {
        isRecordInspectionInProgress = true;
        InspectorUiRenderer.renderRecordDebugTab(null);
        dispatchBridgeRequest("INSPECT_ACTIVE_RECORD", {
          targetModelName: null,
          targetRecordId: null
        }).then((recordResult) => {
          cachedRecordData = recordResult || {
            recordFound: false,
            errorMessage: "No se detecto ningun modelo o registro activo."
          };
          if (cachedRecordData) {
            cachedRecordData = Object.assign({}, cachedRecordData, {
              navigationBreadcrumbs: [...recordNavigationBreadcrumbs]
            });
            if (cachedRecordData.recordFound && cachedInstanceData) {
              cachedInstanceData.activeModelName = cachedRecordData.modelName;
              cachedInstanceData.activeRecordId = cachedRecordData.recordId;
            }
          }
        }).catch((fetchRecordException) => {
          cachedRecordData = {
            recordFound: false,
            errorMessage: fetchRecordException?.message ? `Error consultando datos: ${fetchRecordException.message}` : "Error consultando datos del registro activo."
          };
        }).finally(() => {
          isRecordInspectionInProgress = false;
          if (activeCurrentTabName === "record") {
            renderCurrentActiveTab();
          }
        });
        return;
      }

      InspectorUiRenderer.renderRecordDebugTab(
        cachedRecordData,
        async (targetModelName, targetRecordId) => {
          if (isRecordInspectionInProgress) {
            return;
          }
          if (cachedRecordData?.modelName && cachedRecordData?.recordId) {
            recordNavigationBreadcrumbs.push({
              modelName: cachedRecordData.modelName,
              recordId: cachedRecordData.recordId
            });
          }
          isRecordInspectionInProgress = true;
          InspectorUiRenderer.renderRecordDebugTab(null);
          try {
            const relatedRecordResult = await dispatchBridgeRequest("INSPECT_ACTIVE_RECORD", {
              targetModelName: targetModelName,
              targetRecordId: targetRecordId
            });
            if (relatedRecordResult) {
              cachedRecordData = Object.assign({}, relatedRecordResult, {
                navigationBreadcrumbs: [...recordNavigationBreadcrumbs]
              });
            } else {
              cachedRecordData = null;
            }
          } finally {
            isRecordInspectionInProgress = false;
          }
          renderCurrentActiveTab();
        },
        async (targetFieldName, targetModelName) => {
          if (cachedRecordData?.modelName && cachedRecordData?.recordId) {
            previousRecordOriginForFieldTab = {
              modelName: cachedRecordData.modelName,
              recordId: cachedRecordData.recordId
            };
          }
          switchTabProgrammatically("field");
          await inspectTargetFieldWithSpinner(
            targetModelName || cachedInstanceData?.activeModelName || null,
            targetFieldName
          );
        },
        async (relatedModelName, relatedRecordIds) => {
          return await dispatchBridgeRequest("INSPECT_RELATED_RECORDS", {
            relatedModelName: relatedModelName,
            relatedRecordIds: relatedRecordIds
          });
        },
        async (targetBreadcrumbIndex) => {
          if (isRecordInspectionInProgress) {
            return;
          }
          const targetBreadcrumb = recordNavigationBreadcrumbs[targetBreadcrumbIndex];
          recordNavigationBreadcrumbs = recordNavigationBreadcrumbs.slice(0, targetBreadcrumbIndex);
          if (targetBreadcrumb) {
            isRecordInspectionInProgress = true;
            InspectorUiRenderer.renderRecordDebugTab(null);
            try {
              const breadcrumbRecordResult = await dispatchBridgeRequest("INSPECT_ACTIVE_RECORD", {
                targetModelName: targetBreadcrumb.modelName,
                targetRecordId: targetBreadcrumb.recordId
              });
              if (breadcrumbRecordResult) {
                cachedRecordData = Object.assign({}, breadcrumbRecordResult, {
                  navigationBreadcrumbs: [...recordNavigationBreadcrumbs]
                });
              } else {
                cachedRecordData = null;
              }
            } finally {
              isRecordInspectionInProgress = false;
            }
            renderCurrentActiveTab();
          }
        },
        async () => {
          if (isRecordInspectionInProgress) {
            return;
          }
          isRecordInspectionInProgress = true;
          InspectorUiRenderer.renderRecordDebugTab(null);
          try {
            const targetModelToInspect = recordNavigationBreadcrumbs.length > 0 ? (cachedRecordData?.modelName || null) : null;
            const targetRecordIdToInspect = recordNavigationBreadcrumbs.length > 0 ? (cachedRecordData?.recordId || null) : null;

            const refreshedRecordResult = await dispatchBridgeRequest("INSPECT_ACTIVE_RECORD", {
              targetModelName: targetModelToInspect,
              targetRecordId: targetRecordIdToInspect
            });

            cachedRecordData = refreshedRecordResult || {
              recordFound: false,
              errorMessage: "No se pudo actualizar la informacion en vivo."
            };
            if (cachedRecordData) {
              cachedRecordData = Object.assign({}, cachedRecordData, {
                navigationBreadcrumbs: [...recordNavigationBreadcrumbs]
              });
              if (cachedRecordData.recordFound) {
                if (cachedInstanceData) {
                  cachedInstanceData.activeModelName = cachedRecordData.modelName;
                  cachedInstanceData.activeRecordId = cachedRecordData.recordId;
                }
              } else {
                if (cachedInstanceData) {
                  cachedInstanceData.activeRecordId = null;
                }
              }
            }
          } catch (reloadRecordException) {
            cachedRecordData = {
              recordFound: false,
              errorMessage: reloadRecordException?.message ? `Error al recargar: ${reloadRecordException.message}` : "Error al recargar el registro activo."
            };
          } finally {
            isRecordInspectionInProgress = false;
          }
          renderCurrentActiveTab();
        }
      );
    } else if (activeCurrentTabName === "actions") {
      renderActionsTabContent();
    } else if (activeCurrentTabName === "shell") {
      renderShellTabContent();
    } else if (activeCurrentTabName === "views") {
      const viewActionsContext = {
        fetchViewAccessAndChildren: async (targetParentViewId, targetModelName) => {
          return await dispatchBridgeRequest("FETCH_VIEW_ACCESS_AND_CHILDREN", {
            targetParentViewId: targetParentViewId,
            targetModelName: targetModelName
          });
        },
        createModelAccessRight: async (accessPayload) => {
          return await dispatchBridgeRequest("CREATE_MODEL_ACCESS_RIGHT", accessPayload);
        },
        assignViewSecurityGroups: async (targetViewId, targetGroupIds) => {
          return await dispatchBridgeRequest("ASSIGN_VIEW_SECURITY_GROUPS", {
            targetViewId: targetViewId,
            targetGroupIds: targetGroupIds
          });
        }
      };

      InspectorUiRenderer.renderViewsTab(
        cachedViewsData,
        cachedInstanceData?.activeModelName,
        async (viewCreationPayload) => {
          const creationResult = await dispatchBridgeRequest("CREATE_INHERITED_VIEW", viewCreationPayload);
          if (creationResult?.isSuccessful) {
            cachedViewsData = await dispatchBridgeRequest("INSPECT_VIEWS", {
              targetModelName: cachedInstanceData?.activeModelName || viewCreationPayload.modelName,
              targetViewTypeName: cachedInstanceData?.activeViewType || null
            });
            renderCurrentActiveTab();
          }
          return creationResult;
        },
        async () => {
          cachedViewsData = await dispatchBridgeRequest("INSPECT_VIEWS", {
            targetModelName: cachedInstanceData?.activeModelName,
            targetViewTypeName: cachedInstanceData?.activeViewType || null
          });
          renderCurrentActiveTab();
        },
        viewActionsContext
      );
    } else if (activeCurrentTabName === "menus") {
      if (!cachedMenuData && cachedInstanceData) {
        InspectorUiRenderer.renderMenusTab(null);
        dispatchBridgeRequest("INSPECT_MENU", {
          targetMenuId: cachedInstanceData.activeMenuIdentifier || null,
          targetActionId: cachedInstanceData.activeActionIdentifier || null,
          targetModelName: cachedInstanceData.activeModelName || null
        }).then((menuResult) => {
          cachedMenuData = menuResult || {
            hasMenuData: false,
            errorMessage: "No se encontro ningun menu asociado a la vista actual."
          };
          if (activeCurrentTabName === "menus") {
            InspectorUiRenderer.renderMenusTab(cachedMenuData);
          }
        }).catch((fetchMenuError) => {
          cachedMenuData = {
            hasMenuData: false,
            errorMessage: fetchMenuError?.message ? `Error al consultar menu: ${fetchMenuError.message}` : "No se pudo consultar el menu activo."
          };
          if (activeCurrentTabName === "menus") {
            InspectorUiRenderer.renderMenusTab(cachedMenuData);
          }
        });
      } else {
        InspectorUiRenderer.renderMenusTab(cachedMenuData);
      }
    } else if (activeCurrentTabName === "owl") {
      renderOwlTabContent();
    } else if (activeCurrentTabName === "guides") {
      InspectorUiRenderer.renderGuidesTab();
    }
  }

  function switchTabProgrammatically(targetTabName) {
    activeCurrentTabName = targetTabName;
    if (targetTabName === "record") {
      cachedRecordData = null;
      recordNavigationBreadcrumbs = [];
    }
    const allTabButtons = document.querySelectorAll(".odoo-inspector-nav-tab");
    allTabButtons.forEach((tabButtonElement) => {
      if (tabButtonElement.getAttribute("data-tab-name") === targetTabName) {
        tabButtonElement.classList.add("tab-active");
      } else {
        tabButtonElement.classList.remove("tab-active");
      }
    });
    renderCurrentActiveTab();
  }

  function openInspectorPanel() {
    if (isCurrentInstanceBlocked) {
      return;
    }
    const mainContainer = document.getElementById("odoo-super-inspector-container");
    if (!mainContainer) {
      return;
    }
    isInspectorOpenState = true;
    mainContainer.classList.remove("inspector-panel-hidden");
    mainContainer.style.transform = "";
    mainContainer.style.pointerEvents = "";
    refreshActiveOdooEnvironment();
  }

  function closeInspectorPanel() {
    const mainContainer = document.getElementById("odoo-super-inspector-container");
    if (!mainContainer) {
      return;
    }
    isInspectorOpenState = false;
    mainContainer.classList.add("inspector-panel-hidden");
    mainContainer.style.transform = "translateX(100%)";
    mainContainer.style.pointerEvents = "none";
    ElementHighlighter.stopHoverInspection();
    InspectorUiRenderer.setCrosshairButtonState(false);
  }

  function toggleInspectorPanel() {
    if (isCurrentInstanceBlocked) {
      return;
    }
    if (isInspectorOpenState) {
      closeInspectorPanel();
    } else {
      openInspectorPanel();
    }
  }

  function toggleHoverInspectionMode() {
    if (activeCurrentTabName === "owl") {
      return;
    }
    if (ElementHighlighter.isHoverInspectionActive) {
      ElementHighlighter.stopHoverInspection();
      InspectorUiRenderer.setCrosshairButtonState(false);
    } else {
      InspectorUiRenderer.setCrosshairButtonState(true);
      ElementHighlighter.startHoverInspection(async (inspectionResult) => {
        InspectorUiRenderer.setCrosshairButtonState(false);

        if (inspectionResult.targetType === "menu") {
          openInspectorPanel();
          switchTabProgrammatically("menus");
          InspectorUiRenderer.renderMenusTab(null);
          cachedMenuData = await dispatchBridgeRequest("INSPECT_MENU", {
            targetMenuId: inspectionResult.menuIdentifier,
            targetMenuXmlId: inspectionResult.menuXmlIdentifier,
            targetMenuLabel: inspectionResult.menuLabel,
            targetActionId: inspectionResult.actionIdentifier,
            targetModelName: cachedInstanceData?.activeModelName || null
          });
          if (cachedMenuData?.actionDetails?.resModel) {
            if (cachedInstanceData) {
              cachedInstanceData.activeModelName = cachedMenuData.actionDetails.resModel;
            }
            dispatchBridgeRequest("INSPECT_VIEWS", {
              targetModelName: cachedMenuData.actionDetails.resModel,
              targetViewTypeName: cachedMenuData.actionDetails.viewMode?.split(",")[0] || null
            }).then((viewsResult) => {
              cachedViewsData = viewsResult;
            });
          }
          renderCurrentActiveTab();
        } else {
          const inspectedFieldName = inspectionResult.fieldName;
          const detectedModelFromElement = inspectionResult.modelName;
          const resolvedModelName = detectedModelFromElement || cachedInstanceData?.activeModelName || null;

          openInspectorPanel();
          switchTabProgrammatically("field");
          await inspectTargetFieldWithSpinner(resolvedModelName, inspectedFieldName);
        }
      });
    }
  }

  function registerKeyboardInteractions() {
    if (activeKeydownEventHandler) {
      document.removeEventListener("keydown", activeKeydownEventHandler);
    }
    activeKeydownEventHandler = (keyboardEvent) => {
      const activeFocusedTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : "";
      const isUserTypingInTextInput = activeFocusedTag === "input" || activeFocusedTag === "textarea" || document.activeElement?.isContentEditable;
      const hasModifierKey = keyboardEvent.ctrlKey || keyboardEvent.altKey || keyboardEvent.metaKey;

      if (!isUserTypingInTextInput && !hasModifierKey && (keyboardEvent.key === "c" || keyboardEvent.key === "C")) {
        if (isInspectorOpenState) {
          keyboardEvent.preventDefault();
          closeInspectorPanel();
        }
      }

      if (keyboardEvent.key === "Escape" || keyboardEvent.key === "Esc") {
        if (isInspectorOpenState) {
          keyboardEvent.preventDefault();
          closeInspectorPanel();
        }
      }

      if (keyboardEvent.altKey && (keyboardEvent.key === "o" || keyboardEvent.key === "O")) {
        keyboardEvent.preventDefault();
        toggleInspectorPanel();
      }
    };
    document.addEventListener("keydown", activeKeydownEventHandler);
  }

  function applyFloatingButtonVisibility(shouldBeVisible) {
    const floatingButton = document.getElementById("odoo-super-inspector-floating-toggle");
    if (floatingButton) {
      floatingButton.style.display = shouldBeVisible ? "inline-flex" : "none";
    }
  }

  async function syncFloatingButtonPreference() {
    try {
      const storageRecord = await browserApi.storage.local.get("odoo_inspector_show_floating_button");
      const isVisibleSetting = storageRecord.odoo_inspector_show_floating_button !== false;
      applyFloatingButtonVisibility(isVisibleSetting);
    } catch (storageAccessError) {
      applyFloatingButtonVisibility(true);
    }
  }

  function resetCachedRuntimeState() {
    cachedInstanceData = null;
    cachedFieldMetadata = null;
    cachedViewsData = null;
    cachedMenuData = null;
    cachedRecordData = null;
    cachedOwlTreeData = null;
    cachedOwlComponentDetail = null;
    cachedPosData = null;
    selectedOwlComponentId = null;
    recordNavigationBreadcrumbs = [];
    previousRecordOriginForFieldTab = null;
    isFieldInspectionInProgress = false;
    activeFieldInspectionTarget = null;
    actionsCatalogByModelMap.clear();
  }

  function teardownExtensionFromPage() {
    isCurrentInstanceBlocked = true;
    isInspectorOpenState = false;
    isBridgeReadyState = false;

    if (typeof ElementHighlighter !== "undefined" && ElementHighlighter.isHoverInspectionActive) {
      ElementHighlighter.stopHoverInspection();
    }

    for (const [correlationToken, pendingResolver] of pendingRequestsMap.entries()) {
      pendingRequestsMap.delete(correlationToken);
      pendingResolver(null);
    }

    resetCachedRuntimeState();

    window.postMessage({
      direction: "CONTENT_TO_ODOO_BRIDGE",
      actionType: "DISABLE_BRIDGE"
    }, "*");

    const bridgeScriptElement = document.getElementById("odoo-runtime-bridge-injection");
    if (bridgeScriptElement) {
      bridgeScriptElement.remove();
    }

    for (const elementId of INJECTED_DOM_ELEMENT_IDS) {
      const injectedElement = document.getElementById(elementId);
      if (injectedElement) {
        injectedElement.remove();
      }
    }

    removeThemeStylesheet();

    if (activeKeydownEventHandler) {
      document.removeEventListener("keydown", activeKeydownEventHandler);
      activeKeydownEventHandler = null;
    }

    if (activeNavigationRefreshHandler) {
      window.removeEventListener("hashchange", activeNavigationRefreshHandler);
      window.removeEventListener("popstate", activeNavigationRefreshHandler);
      activeNavigationRefreshHandler = null;
    }

    isExtensionInitialized = false;
  }

  function activateExtensionOnPage() {
    if (isCurrentInstanceBlocked || isExtensionInitialized) {
      return;
    }
    isExtensionInitialized = true;

    injectThemeStylesheet();
    window.postMessage({
      direction: "CONTENT_TO_ODOO_BRIDGE",
      actionType: "ENABLE_BRIDGE"
    }, "*");
    injectOdooRuntimeBridgeScript();

    InspectorUiRenderer.createMainPanelDomElement(
      (selectedTabName) => {
        if (selectedTabName === "record" && recordNavigationBreadcrumbs.length === 0) {
          cachedRecordData = null;
        }
        activeCurrentTabName = selectedTabName;
        renderCurrentActiveTab();
      },
      () => {
        closeInspectorPanel();
      },
      () => {
        toggleHoverInspectionMode();
      }
    );
    InspectorUiRenderer.createFloatingToggleButtonElement(() => {
      toggleInspectorPanel();
    });
    syncFloatingButtonPreference();
    registerKeyboardInteractions();

    activeNavigationRefreshHandler = () => {
      refreshActiveOdooEnvironment();
    };
    window.addEventListener("hashchange", activeNavigationRefreshHandler);
    window.addEventListener("popstate", activeNavigationRefreshHandler);
  }

  function registerBrowserExtensionMessageListener() {
    if (isRuntimeListenersRegistered) {
      return;
    }
    isRuntimeListenersRegistered = true;

    browserApi.runtime.onMessage.addListener((incomingRuntimeMessage) => {
      if (isCurrentInstanceBlocked || !incomingRuntimeMessage) {
        return;
      }
      if (incomingRuntimeMessage.commandAction === "toggle_odoo_super_inspector") {
        toggleInspectorPanel();
      }
      if (incomingRuntimeMessage.commandAction === "set_floating_button_visibility") {
        applyFloatingButtonVisibility(incomingRuntimeMessage.isVisible);
      }
    });

    browserApi.storage.onChanged.addListener((storageChanges, storageAreaName) => {
      if (storageAreaName !== "local" || !storageChanges[BlockedInstancesManager.STORAGE_KEY]) {
        return;
      }
      const updatedBlockedEntries = BlockedInstancesManager.normalizeStoredEntries(
        storageChanges[BlockedInstancesManager.STORAGE_KEY].newValue
      );
      const shouldBeBlockedNow = BlockedInstancesManager.isUrlBlocked(
        window.location.href,
        updatedBlockedEntries
      );
      if (shouldBeBlockedNow) {
        teardownExtensionFromPage();
        return;
      }
      if (isCurrentInstanceBlocked) {
        isCurrentInstanceBlocked = false;
        activateExtensionOnPage();
      }
    });
  }

  async function initializeExtensionApplication() {
    registerBrowserExtensionMessageListener();
    const currentBlockStatus = await BlockedInstancesManager.isCurrentUrlBlockedAsync(window.location.href);
    isCurrentInstanceBlocked = currentBlockStatus.isBlocked;
    if (isCurrentInstanceBlocked) {
      return;
    }
    activateExtensionOnPage();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeExtensionApplication);
  } else {
    initializeExtensionApplication();
  }
})();
