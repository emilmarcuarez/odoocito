(() => {
  const modelMetadataCacheMap = new Map();
  const moduleMetadataCacheMap = new Map();
  const modulePendingPromisesMap = new Map();
  let cachedSessionDetails = null;

  async function resolveModulesMetadataBatch(moduleNamesList) {
    if (!Array.isArray(moduleNamesList) || moduleNamesList.length === 0) {
      return new Map();
    }
    const sanitizedNamesList = Array.from(new Set(moduleNamesList.map((nameToken) => String(nameToken || "").trim()).filter(Boolean)));
    const missingModuleNames = sanitizedNamesList.filter((moduleName) => !moduleMetadataCacheMap.has(moduleName));
    if (missingModuleNames.length > 0) {
      try {
        const matchingModuleRecords = await executeJsonRpcCall(
          "ir.module.module",
          "search_read",
          [[["name", "in", missingModuleNames]]],
          { fields: ["name", "author", "license", "website", "state"], limit: missingModuleNames.length }
        );
        if (Array.isArray(matchingModuleRecords)) {
          matchingModuleRecords.forEach((moduleRecord) => {
            const authorText = moduleRecord.author || "";
            const licenseCode = moduleRecord.license || "";
            let resolvedCategory = "CUSTOM";
            const isOdooAuthor = authorText.toLowerCase().includes("odoo");
            const isEnterpriseLicense = licenseCode.toUpperCase().includes("OEEL");
            if (isOdooAuthor && isEnterpriseLicense) {
              resolvedCategory = "ENTERPRISE";
            } else if (isOdooAuthor) {
              resolvedCategory = "COMMUNITY";
            } else if (moduleRecord.name.startsWith("studio_") || moduleRecord.name === "web_studio" || moduleRecord.name.startsWith("x_")) {
              resolvedCategory = "STUDIO";
            } else {
              resolvedCategory = "CUSTOM";
            }
            moduleMetadataCacheMap.set(moduleRecord.name, {
              moduleName: moduleRecord.name,
              category: resolvedCategory,
              author: authorText || "Desconocido",
              license: licenseCode || "No especificada"
            });
          });
        }
      } catch (batchModuleLookupError) {
      }

      missingModuleNames.forEach((moduleName) => {
        if (!moduleMetadataCacheMap.has(moduleName)) {
          moduleMetadataCacheMap.set(moduleName, {
            moduleName: moduleName,
            category: moduleName.startsWith("studio_") || moduleName === "web_studio" ? "STUDIO" : "CUSTOM",
            author: "Desconocido",
            license: "No especificada"
          });
        }
      });
    }

    const resultMap = new Map();
    sanitizedNamesList.forEach((moduleName) => {
      if (moduleMetadataCacheMap.has(moduleName)) {
        resultMap.set(moduleName, moduleMetadataCacheMap.get(moduleName));
      }
    });
    return resultMap;
  }

  async function resolveModuleMetadataFromDatabase(moduleTechnicalName) {
    if (!moduleTechnicalName) {
      return {
        moduleName: "",
        category: "CUSTOM",
        author: "Desconocido",
        license: "No especificada"
      };
    }
    const batchResultMap = await resolveModulesMetadataBatch([moduleTechnicalName]);
    if (batchResultMap.has(moduleTechnicalName)) {
      return batchResultMap.get(moduleTechnicalName);
    }
    return {
      moduleName: moduleTechnicalName,
      category: moduleTechnicalName.startsWith("studio_") || moduleTechnicalName === "web_studio" ? "STUDIO" : "CUSTOM",
      author: "Desconocido",
      license: "No especificada"
    };
  }

  function determineRelativeRepositoryPath(moduleTechnicalName, targetModelName, targetFileType, resolvedCategory) {
    const sanitizedModelName = targetModelName ? targetModelName.replace(/\./g, "_") : "model_definition";

    if (resolvedCategory === "STUDIO") {
      return "database: ir.model.fields / ir.ui.view (Odoo Studio UI)";
    }
    if (resolvedCategory === "ENTERPRISE") {
      if (targetFileType === "view") {
        return `enterprise/${moduleTechnicalName}/views/${sanitizedModelName}_views.xml`;
      }
      return `enterprise/${moduleTechnicalName}/models/${sanitizedModelName}.py`;
    }
    if (resolvedCategory === "COMMUNITY") {
      if (targetFileType === "view") {
        return `addons/${moduleTechnicalName}/views/${sanitizedModelName}_views.xml`;
      }
      return `addons/${moduleTechnicalName}/models/${sanitizedModelName}.py`;
    }
    if (targetFileType === "view") {
      return `custom_addons/${moduleTechnicalName}/views/${sanitizedModelName}_views.xml`;
    }
    return `custom_addons/${moduleTechnicalName}/models/${sanitizedModelName}.py`;
  }

  function getOdooGlobalObject() {
    return window.odoo || null;
  }

  function extractDatabaseName(sessionDetails, activeOwlServices) {
    function unwrapDatabaseCandidate(rawCandidate) {
      if (!rawCandidate) {
        return "";
      }
      if (typeof rawCandidate === "string") {
        const trimmedCandidate = rawCandidate.trim();
        if (trimmedCandidate && !trimmedCandidate.toLowerCase().includes("object")) {
          return trimmedCandidate;
        }
        return "";
      }
      if (typeof rawCandidate === "object") {
        const candidatePropertyKeys = ["name", "db", "dbname", "database", "database_name", "label", "string"];
        for (const candidatePropertyKey of candidatePropertyKeys) {
          const propertyValue = rawCandidate[candidatePropertyKey];
          if (typeof propertyValue === "string" && propertyValue.trim()) {
            const trimmedPropertyValue = propertyValue.trim();
            if (!trimmedPropertyValue.toLowerCase().includes("object")) {
              return trimmedPropertyValue;
            }
          }
        }
      }
      return "";
    }

    const globalOdooObject = getOdooGlobalObject();
    let candidateDatabase = unwrapDatabaseCandidate(sessionDetails?.db) ||
      unwrapDatabaseCandidate(sessionDetails?.bundle_params?.db) ||
      unwrapDatabaseCandidate(globalOdooObject?.__session_info__?.db) ||
      unwrapDatabaseCandidate(globalOdooObject?.session_info?.db) ||
      unwrapDatabaseCandidate(window.__session_info__?.db) ||
      unwrapDatabaseCandidate(activeOwlServices?.user?.db);

    if (!candidateDatabase && document.cookie) {
      const documentCookiesList = document.cookie.split(";");
      for (const cookieItem of documentCookiesList) {
        const trimmedCookie = cookieItem.trim();
        if (trimmedCookie.startsWith("selected_db=") || trimmedCookie.startsWith("last_used_database=")) {
          const cookieRawValue = decodeURIComponent(trimmedCookie.split("=")[1] || "").trim().replace(/['"]/g, "");
          if (cookieRawValue && !cookieRawValue.toLowerCase().includes("object")) {
            candidateDatabase = cookieRawValue;
            break;
          }
        }
      }
    }

    if (!candidateDatabase) {
      const hostnameString = window.location.hostname;
      if (hostnameString.includes(".odoo.com")) {
        candidateDatabase = hostnameString.split(".")[0];
      }
    }

    if (candidateDatabase && !candidateDatabase.toLowerCase().includes("object")) {
      return candidateDatabase;
    }

    return "Instancia detectada";
  }

  async function resolveFullSessionInformation() {
    if (cachedSessionDetails && cachedSessionDetails.uid && Number(cachedSessionDetails.uid) > 0) {
      return cachedSessionDetails;
    }

    const globalOdoo = getOdooGlobalObject();
    const candidateSession = globalOdoo?.__session_info__ || globalOdoo?.session_info || window.__session_info__;
    if (candidateSession && candidateSession.uid && Number(candidateSession.uid) > 0) {
      cachedSessionDetails = candidateSession;
      return cachedSessionDetails;
    }

    const sessionScriptElement = document.getElementById("session_info") || 
      document.querySelector("script[type='application/json']#session_info") ||
      document.querySelector("script[id='session_info']");

    if (sessionScriptElement && sessionScriptElement.textContent) {
      try {
        const parsedScriptData = JSON.parse(sessionScriptElement.textContent);
        if (parsedScriptData && parsedScriptData.uid && Number(parsedScriptData.uid) > 0) {
          cachedSessionDetails = parsedScriptData;
          return cachedSessionDetails;
        }
      } catch (jsonParsingException) {
      }
    }

    const owlServices = getActiveOwlServices();
    if (owlServices?.user) {
      const candidateOwlUserId = owlServices.user.userId || owlServices.user.id;
      if (candidateOwlUserId && Number(candidateOwlUserId) > 0) {
        const userDatabaseName = typeof owlServices.user.db === "string"
          ? owlServices.user.db
          : (owlServices.user.db?.name || owlServices.user.db?.db || "");
        const owlSessionStub = {
          uid: Number(candidateOwlUserId),
          name: owlServices.user.name || owlServices.user.userName || "Usuario Odoo",
          username: owlServices.user.userName || owlServices.user.name || "",
          is_system: Boolean(owlServices.user.isSystem || owlServices.user.isAdmin),
          is_admin: Boolean(owlServices.user.isAdmin || owlServices.user.isSystem),
          user_context: owlServices.user.context || {},
          db: userDatabaseName
        };
        cachedSessionDetails = owlSessionStub;
        return cachedSessionDetails;
      }
    }

    if (owlServices?.rpc && typeof owlServices.rpc === "function") {
      try {
        const timeoutPromise = new Promise((resolveTimeout, rejectTimeout) => {
          setTimeout(() => rejectTimeout(new Error("Timeout session RPC")), 6000);
        });
        const rpcSessionResult = await Promise.race([
          owlServices.rpc("/web/session/get_session_info"),
          timeoutPromise
        ]);
        if (rpcSessionResult && rpcSessionResult.uid && Number(rpcSessionResult.uid) > 0) {
          cachedSessionDetails = rpcSessionResult;
          return cachedSessionDetails;
        }
      } catch (sessionRpcError) {
      }
    }

    try {
      const abortController = new AbortController();
      const abortTimeoutIdentifier = setTimeout(() => {
        abortController.abort();
      }, 6000);

      const sessionResponse = await fetch("/web/session/get_session_info", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest"
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          method: "call",
          params: {},
          id: Math.floor(Math.random() * 1000000)
        }),
        signal: abortController.signal
      });
      clearTimeout(abortTimeoutIdentifier);

      const responseJsonData = await sessionResponse.json();
      if (responseJsonData && responseJsonData.result && responseJsonData.result.uid && Number(responseJsonData.result.uid) > 0) {
        cachedSessionDetails = responseJsonData.result;
        return cachedSessionDetails;
      }
    } catch (sessionFetchException) {
    }

    let fallbackUserIdentifier = 0;
    const avatarImageElements = document.querySelectorAll("img.o_user_avatar, .o_user_menu img, [data-menu='user'] img, .oe_topbar_avatar");
    for (const avatarElement of avatarImageElements) {
      const avatarSourceUrl = avatarElement.getAttribute("src") || "";
      const matchedUserId = avatarSourceUrl.match(/(?:res\.users[\/=]|id=)(\d+)/);
      if (matchedUserId && matchedUserId[1]) {
        const parsedNumericId = Number(matchedUserId[1]);
        if (!isNaN(parsedNumericId) && parsedNumericId > 0) {
          fallbackUserIdentifier = parsedNumericId;
          break;
        }
      }
    }

    let fallbackUserName = "Usuario Odoo";
    const userMenuElement = document.querySelector(".o_user_menu .oe_topbar_name, .o_user_menu .dropdown-toggle, [data-menu='user'] span, .o_user_menu span");
    if (userMenuElement && userMenuElement.textContent) {
      const candidateName = userMenuElement.textContent.trim();
      if (candidateName && candidateName.toLowerCase() !== "usuario odoo") {
        fallbackUserName = candidateName;
      }
    }

    const transientFallbackSession = {
      uid: fallbackUserIdentifier || (candidateSession?.uid ? Number(candidateSession.uid) : 0),
      name: fallbackUserName !== "Usuario Odoo" ? fallbackUserName : (candidateSession?.name || "Usuario Odoo"),
      db: candidateSession?.db || "",
      user_context: candidateSession?.user_context || {},
      is_system: fallbackUserIdentifier === 1 || fallbackUserIdentifier === 2,
      is_admin: fallbackUserIdentifier === 1 || fallbackUserIdentifier === 2
    };

    if (transientFallbackSession.uid > 0) {
      cachedSessionDetails = transientFallbackSession;
      return cachedSessionDetails;
    }

    return transientFallbackSession;
  }

  function getActiveOwlServices() {
    const globalOdoo = getOdooGlobalObject();
    if (globalOdoo?.__WOWL_DEBUG__?.root?.env?.services) {
      return globalOdoo.__WOWL_DEBUG__.root.env.services;
    }
    if (globalOdoo?.__DEBUG__?.services) {
      return globalOdoo.__DEBUG__.services;
    }
    if (window.odoo?.__DEBUG__?.services) {
      return window.odoo.__DEBUG__.services;
    }
    if (window.__DEBUG__?.services) {
      return window.__DEBUG__.services;
    }
    const candidateContainers = document.querySelectorAll(
      ".o_web_client, .o_action_manager, .o_main_navbar, .o_navbar, .o_view_controller, .o_content, body > div, .o_control_panel, [class*='o_']"
    );
    for (const containerElement of candidateContainers) {
      if (containerElement.__owl__?.component?.env?.services) {
        return containerElement.__owl__.component.env.services;
      }
      if (containerElement.__owl__?.root?.env?.services) {
        return containerElement.__owl__.root.env.services;
      }
      if (containerElement.__owl__?.env?.services) {
        return containerElement.__owl__.env.services;
      }
    }
    return null;
  }

  function extractUrlHashParameters() {
    const rawHashString = window.location.hash.startsWith("#")
      ? window.location.hash.substring(1)
      : window.location.hash;
    const extractedParameters = {};
    const queryParameterString = rawHashString.includes("?")
      ? rawHashString.split("?")[1]
      : (rawHashString.includes("&") ? rawHashString : "");
    if (queryParameterString) {
      const searchUrlParameters = new URLSearchParams(queryParameterString);
      for (const [parameterKey, parameterValue] of searchUrlParameters.entries()) {
        extractedParameters[parameterKey] = parameterValue;
      }
    }
    const combinedRoutingPath = window.location.pathname + "/" + rawHashString;
    const recordIdentifierMatches = combinedRoutingPath.match(/(?:action-\d+|[\w\.-]+)\/(\d+)(?:[?&#/]|$)/);
    if (recordIdentifierMatches && recordIdentifierMatches[1]) {
      extractedParameters.id = recordIdentifierMatches[1];
    }
    const actionIdentifierMatches = combinedRoutingPath.match(/action-(\d+)/);
    if (actionIdentifierMatches && actionIdentifierMatches[1]) {
      extractedParameters.action = actionIdentifierMatches[1];
    }
    return extractedParameters;
  }

  async function executeJsonRpcCall(targetModel, targetMethod, methodArguments, methodKeywordArguments) {
    const owlServices = getActiveOwlServices();
    if (owlServices?.orm?.call && typeof owlServices.orm.call === "function") {
      try {
        const directOrmResult = await owlServices.orm.call(
          targetModel,
          targetMethod,
          methodArguments || [],
          methodKeywordArguments || {}
        );
        return directOrmResult;
      } catch (nativeOrmException) {
        const extractedMessage = nativeOrmException?.data?.message ||
          nativeOrmException?.message ||
          nativeOrmException?.data?.name ||
          (typeof nativeOrmException === "string" ? nativeOrmException : JSON.stringify(nativeOrmException));
        throw new Error(extractedMessage);
      }
    }

    if (owlServices?.rpc && typeof owlServices.rpc === "function") {
      try {
        const directRpcResult = await owlServices.rpc("/web/dataset/call_kw", {
          model: targetModel,
          method: targetMethod,
          args: methodArguments || [],
          kwargs: methodKeywordArguments || {}
        });
        return directRpcResult;
      } catch (owlRpcException) {
        const extractedMessage = owlRpcException?.data?.message ||
          owlRpcException?.message ||
          owlRpcException?.data?.name ||
          (typeof owlRpcException === "string" ? owlRpcException : JSON.stringify(owlRpcException));
        throw new Error(extractedMessage);
      }
    }

    const sessionDetails = await resolveFullSessionInformation();
    const requestPayload = {
      jsonrpc: "2.0",
      method: "call",
      params: {
        model: targetModel,
        method: targetMethod,
        args: methodArguments || [],
        kwargs: methodKeywordArguments || {}
      },
      id: Math.floor(Math.random() * 1000000)
    };

    const requestHeaders = {
      "Content-Type": "application/json",
      "X-Requested-With": "XMLHttpRequest"
    };

    if (sessionDetails?.csrf_token) {
      requestHeaders["X-CSRF-Token"] = sessionDetails.csrf_token;
    }

    const abortController = new AbortController();
    const abortTimeoutIdentifier = setTimeout(() => {
      abortController.abort();
    }, 60000);

    try {
      const responseResult = await fetch("/web/dataset/call_kw", {
        method: "POST",
        headers: requestHeaders,
        body: JSON.stringify(requestPayload),
        signal: abortController.signal
      });
      clearTimeout(abortTimeoutIdentifier);

      const responseText = await responseResult.text();
      let jsonResponseObject = null;
      try {
        jsonResponseObject = JSON.parse(responseText);
      } catch (parseError) {
        if (responseText.trim().startsWith("<")) {
          throw new Error("Odoo respondio con una pagina HTML en lugar de JSON (posible sesion expirada o redireccion al login).");
        }
        throw new Error(`Respuesta no valida del servidor Odoo: ${responseText.substring(0, 150)}`);
      }

      if (jsonResponseObject.error) {
        const errorDetails = jsonResponseObject.error.data || {};
        const errorMessageText = errorDetails.message || jsonResponseObject.error.message || "Error RPC devuelto por Odoo";
        throw new Error(errorMessageText);
      }
      return jsonResponseObject.result;
    } catch (networkRpcError) {
      clearTimeout(abortTimeoutIdentifier);
      throw networkRpcError;
    }
  }

  function inspectDomForActiveRecord() {
    let detectedModelName = null;
    let detectedRecordId = null;
    let detectedLiveData = {};
    let detectedViewType = null;

    const hasFormDomElements = Boolean(
      document.querySelector(".o_form_view, .o_form_renderer, .o_form_sheet, .o_form_sheet_bg, .o_form_statusbar, [class*='o_form_']") ||
      document.querySelector(".o_view_controller.o_form_view") ||
      document.querySelector(".o_field_widget:not(.o_field_x2many .o_field_widget):not(.o_list_renderer .o_field_widget)") ||
      document.querySelector(".o-mail-Chatter, .o_Chatter, .o_mail_thread")
    );

    const hasTopLevelListView = Boolean(
      document.querySelector(".o_list_view:not(.o_field_x2many .o_list_view)") ||
      document.querySelector(".o_kanban_view:not(.o_field_x2many .o_kanban_view)") ||
      document.querySelector(".o_view_controller.o_list_view, .o_view_controller.o_kanban_view")
    );

    const activeOwlServices = getActiveOwlServices();
    const controllerReference = activeOwlServices?.action?.currentController || null;
    if (controllerReference) {
      const controllerRoot = controllerReference.model?.root || controllerReference.props?.record || null;
      const controllerType = controllerRoot?.type || controllerReference.props?.type || controllerReference.viewType || null;

      const candidateModel = controllerReference.props?.resModel
        || controllerRoot?.resModel
        || controllerReference.action?.res_model
        || null;
      if (candidateModel) {
        detectedModelName = candidateModel;
      }

      if (controllerRoot?.data && typeof controllerRoot.data === "object") {
        detectedLiveData = Object.assign({}, controllerRoot.data, detectedLiveData);
      }

      const candidateRecordId = controllerReference.props?.resId
        || controllerRoot?.resId
        || controllerReference.action?.res_id
        || null;
      if (candidateRecordId && !isNaN(Number(candidateRecordId)) && Number(candidateRecordId) > 0) {
        detectedRecordId = Number(candidateRecordId);
      }

      if (controllerType === "record" || hasFormDomElements) {
        detectedViewType = "form";
      } else if (controllerType === "list" || hasTopLevelListView) {
        detectedViewType = "list";
      }
    }

    if (hasFormDomElements || detectedViewType === "form") {
      detectedViewType = "form";

      if (!detectedRecordId || !detectedModelName || Object.keys(detectedLiveData).length === 0) {
        const fieldWidgetsList = document.querySelectorAll(
          ".o_field_widget:not(.o_field_x2many .o_field_widget):not(.o_list_renderer .o_field_widget)"
        );
        for (const fieldWidgetElement of fieldWidgetsList) {
          const widgetComponent = fieldWidgetElement.__owl__?.component;
          const widgetRecord = widgetComponent?.props?.record || widgetComponent?.model?.root || widgetComponent?.record;
          if (widgetRecord) {
            if (!detectedModelName && widgetRecord.resModel) {
              detectedModelName = widgetRecord.resModel;
            }
            if (!detectedRecordId && widgetRecord.resId && !isNaN(Number(widgetRecord.resId)) && Number(widgetRecord.resId) > 0) {
              detectedRecordId = Number(widgetRecord.resId);
            }
            if (widgetRecord.data && typeof widgetRecord.data === "object") {
              detectedLiveData = Object.assign({}, widgetRecord.data, detectedLiveData);
            }
            if (detectedModelName && detectedRecordId) {
              break;
            }
          }
        }
      }

      if (!detectedRecordId || !detectedModelName) {
        const formContainersList = document.querySelectorAll(
          ".o_form_view, .o_form_renderer, .o_form_sheet, .o_view_controller.o_form_view"
        );
        for (const formContainerElement of formContainersList) {
          const formComponent = formContainerElement.__owl__?.component;
          const candidateRecord = formComponent?.props?.record || formComponent?.model?.root || formComponent?.record;
          if (candidateRecord) {
            if (!detectedModelName && candidateRecord.resModel) {
              detectedModelName = candidateRecord.resModel;
            }
            if (!detectedRecordId && candidateRecord.resId && !isNaN(Number(candidateRecord.resId)) && Number(candidateRecord.resId) > 0) {
              detectedRecordId = Number(candidateRecord.resId);
            }
            if (candidateRecord.data && typeof candidateRecord.data === "object") {
              detectedLiveData = Object.assign({}, candidateRecord.data, detectedLiveData);
            }
            if (detectedModelName && detectedRecordId) {
              break;
            }
          }
        }
      }

      if (!detectedRecordId || !detectedModelName) {
        const chatterElement = document.querySelector(".o-mail-Chatter, .o_Chatter, .o_mail_thread");
        if (chatterElement) {
          const chatterComponent = chatterElement.__owl__?.component;
          if (chatterComponent) {
            const chatterModel = chatterComponent.props?.threadModel || chatterComponent.props?.resModel;
            const chatterId = chatterComponent.props?.threadId || chatterComponent.props?.resId;
            if (!detectedModelName && chatterModel) {
              detectedModelName = chatterModel;
            }
            if (!detectedRecordId && chatterId && !isNaN(Number(chatterId)) && Number(chatterId) > 0) {
              detectedRecordId = Number(chatterId);
            }
          }
        }
      }

      if (!detectedRecordId || !detectedModelName) {
        const attributeElement = document.querySelector("[data-res-id], [data-id]");
        if (attributeElement) {
          const rawAttributeIdentifier = attributeElement.getAttribute("data-res-id") || attributeElement.getAttribute("data-id");
          if (!detectedRecordId && rawAttributeIdentifier && !isNaN(Number(rawAttributeIdentifier)) && Number(rawAttributeIdentifier) > 0) {
            detectedRecordId = Number(rawAttributeIdentifier);
          }
          const rawAttributeModel = attributeElement.getAttribute("data-res-model") || attributeElement.getAttribute("data-model");
          if (!detectedModelName && rawAttributeModel) {
            detectedModelName = rawAttributeModel;
          }
        }
      }

      if (!detectedRecordId && window.location.pathname.includes("/odoo/")) {
        const pathnameMatches = window.location.pathname.match(/\/odoo\/(?:.+?\/)?(\d+)(?:[/?#]|$)/);
        if (pathnameMatches && pathnameMatches[1]) {
          const parsedNumericCandidate = Number(pathnameMatches[1]);
          if (!isNaN(parsedNumericCandidate) && parsedNumericCandidate > 0) {
            detectedRecordId = parsedNumericCandidate;
          }
        }
      }

      if (!detectedRecordId || !detectedModelName) {
        const hashParameters = extractUrlHashParameters();
        const hashCandidateId = hashParameters.id || hashParameters.res_id || hashParameters.active_id;
        if (!detectedRecordId && hashCandidateId && !isNaN(Number(hashCandidateId)) && Number(hashCandidateId) > 0) {
          detectedRecordId = Number(hashCandidateId);
        }
        if (!detectedModelName && hashParameters.model) {
          detectedModelName = hashParameters.model;
        }
      }
    } else if (hasTopLevelListView || detectedViewType === "list") {
      detectedRecordId = null;
      detectedViewType = "list";
      if (!detectedModelName) {
        const rowElement = document.querySelector(".o_list_renderer tr.o_data_row, .o_kanban_renderer .o_kanban_record");
        const rowComponent = rowElement?.__owl__?.component;
        const rowRecord = rowComponent?.props?.record;
        if (rowRecord?.resModel) {
          detectedModelName = rowRecord.resModel;
        }
      }
      if (!detectedModelName) {
        const hashParameters = extractUrlHashParameters();
        detectedModelName = hashParameters.model || null;
      }
    }

    return {
      modelName: detectedModelName,
      recordId: detectedRecordId,
      liveData: detectedLiveData,
      viewType: detectedViewType || (hasFormDomElements ? "form" : (hasTopLevelListView ? "list" : null))
    };
  }

  function inspectDomForActiveModel() {
    const activeRecordInspection = inspectDomForActiveRecord();
    return activeRecordInspection.modelName || null;
  }

  async function detectActiveOdooEnvironment() {
    try {
      const sessionDetails = await resolveFullSessionInformation();
      const activeOwlServices = getActiveOwlServices();
      const hashParameters = extractUrlHashParameters();
      const globalOdoo = getOdooGlobalObject();

      const serverVersionString = sessionDetails?.server_version || (globalOdoo?.info?.server_version) || "Desconocida";
      const serverVersionInfoArray = sessionDetails?.server_version_info || [];
      let isEnterpriseEdition = Boolean(
        serverVersionString.includes("+e") || 
        serverVersionString.toLowerCase().includes("enterprise") ||
        serverVersionInfoArray.some((infoItem) => String(infoItem).toLowerCase() === "e") ||
        sessionDetails?.bundle_params?.is_enterprise ||
        Boolean(globalOdoo?.__session_info__?.is_enterprise)
      );

      if (!isEnterpriseEdition) {
        try {
          const enterpriseModuleCount = await executeJsonRpcCall(
            "ir.module.module",
            "search_count",
            [[["name", "=", "web_enterprise"], ["state", "=", "installed"]]]
          );
          if (enterpriseModuleCount && enterpriseModuleCount > 0) {
            isEnterpriseEdition = true;
          }
        } catch (enterpriseLookupError) {
        }
      }

      let currentActionIdentifier = hashParameters.action || null;
      let currentModelName = hashParameters.model || null;
      let currentViewTypeName = hashParameters.view_type || null;
      let currentActiveRecordId = hashParameters.id || null;
      let currentMenuIdentifier = hashParameters.menu_id || null;
      if (!currentMenuIdentifier && activeOwlServices?.menu) {
        try {
          const currentAppObject = typeof activeOwlServices.menu.getCurrentApp === "function" ? activeOwlServices.menu.getCurrentApp() : null;
          if (currentAppObject?.id) {
            currentMenuIdentifier = currentAppObject.id;
          } else if (activeOwlServices.menu.currentMenuId) {
            currentMenuIdentifier = activeOwlServices.menu.currentMenuId;
          }
        } catch (menuLookupException) {
        }
      }
      let detectedClientActionDetails = null;

      if (activeOwlServices?.action?.currentController) {
        const controllerReference = activeOwlServices.action.currentController;
        if (controllerReference.action) {
          currentActionIdentifier = currentActionIdentifier || controllerReference.action.id;
          currentModelName = currentModelName || controllerReference.action.res_model;
        }
        if (controllerReference.view) {
          currentViewTypeName = currentViewTypeName || controllerReference.view.type;
        }
        if (controllerReference.props?.resModel) {
          currentModelName = currentModelName || controllerReference.props.resModel;
        }
        if (controllerReference.props?.resId) {
          currentActiveRecordId = currentActiveRecordId || controllerReference.props.resId;
        }
        if (controllerReference.model?.root) {
          currentModelName = currentModelName || controllerReference.model.root.resModel;
          currentActiveRecordId = currentActiveRecordId || controllerReference.model.root.resId;
        }
      }

      const domRecordSnapshot = inspectDomForActiveRecord();
      if (domRecordSnapshot.modelName) {
        currentModelName = currentModelName || domRecordSnapshot.modelName;
      }
      if (domRecordSnapshot.recordId) {
        currentActiveRecordId = currentActiveRecordId || domRecordSnapshot.recordId;
      }

      if (!currentModelName && window.location.pathname.startsWith("/odoo/")) {
        const pathSegments = window.location.pathname.split("/").filter(Boolean);
        if (pathSegments.length >= 2) {
          const actionPathSlug = pathSegments[1];
          try {
            const matchingPathActions = await executeJsonRpcCall(
              "ir.actions.act_window",
              "search_read",
              [[["path", "=", actionPathSlug]]],
              { fields: ["id", "name", "res_model", "view_mode"], limit: 1 }
            );
            if (matchingPathActions && matchingPathActions.length > 0) {
              currentModelName = matchingPathActions[0].res_model;
              currentActionIdentifier = currentActionIdentifier || matchingPathActions[0].id;
              currentViewTypeName = currentViewTypeName || matchingPathActions[0].view_mode.split(",")[0];
            }
          } catch (pathResolutionError) {
          }
        }
      }

      if (!currentActiveRecordId) {
        const urlSearchParameters = new URLSearchParams(window.location.search);
        const urlCandidateId = urlSearchParameters.get("id") || urlSearchParameters.get("res_id") || urlSearchParameters.get("active_id");
        if (urlCandidateId && !isNaN(Number(urlCandidateId))) {
          currentActiveRecordId = Number(urlCandidateId);
          if (!currentViewTypeName) {
            currentViewTypeName = "form";
          }
        }
      }

      if (!currentActiveRecordId && window.location.pathname.includes("/odoo/")) {
        const modernPathMatches = window.location.pathname.match(/\/odoo\/(?:.+?\/)?(\d+)(?:[/?#]|$)/);
        if (modernPathMatches && modernPathMatches[1]) {
          const numericRecordCandidate = Number(modernPathMatches[1]);
          if (!isNaN(numericRecordCandidate)) {
            currentActiveRecordId = numericRecordCandidate;
            if (!currentViewTypeName) {
              currentViewTypeName = "form";
            }
          }
        }
      }

      if (currentActionIdentifier && (!currentModelName || !currentViewTypeName)) {
        try {
          const numericActionId = Number(currentActionIdentifier);
          if (!isNaN(numericActionId)) {
            const actionRecords = await executeJsonRpcCall(
              "ir.actions.actions",
              "search_read",
              [[["id", "=", numericActionId]]],
              { fields: ["name", "type", "help"], limit: 1 }
            );

            if (actionRecords && actionRecords.length > 0) {
              const baseAction = actionRecords[0];
              if (baseAction.type === "ir.actions.act_window") {
                const windowActions = await executeJsonRpcCall(
                  "ir.actions.act_window",
                  "search_read",
                  [[["id", "=", numericActionId]]],
                  { fields: ["name", "res_model", "view_mode", "domain", "context"], limit: 1 }
                );
                if (windowActions && windowActions.length > 0) {
                  currentModelName = currentModelName || windowActions[0].res_model;
                  currentViewTypeName = currentViewTypeName || windowActions[0].view_mode.split(",")[0];
                }
              } else if (baseAction.type === "ir.actions.client") {
                const clientActions = await executeJsonRpcCall(
                  "ir.actions.client",
                  "search_read",
                  [[["id", "=", numericActionId]]],
                  { fields: ["name", "tag", "res_model", "params"], limit: 1 }
                );
                if (clientActions && clientActions.length > 0) {
                  detectedClientActionDetails = {
                    actionId: baseAction.id,
                    actionName: clientActions[0].name,
                    clientTag: clientActions[0].tag,
                    resModel: clientActions[0].res_model || null
                  };
                  if (clientActions[0].res_model) {
                    currentModelName = currentModelName || clientActions[0].res_model;
                  }
                }
              }
            }
          }
        } catch (actionFetchException) {
          detectedClientActionDetails = null;
        }
      }

      const urlSearchParameters = new URLSearchParams(window.location.search);
      const debugUrlParameter = urlSearchParameters.get("debug") || globalOdoo?.debug || "";

      const hasOdooIndicators = Boolean(
        sessionDetails?.db || 
        globalOdoo || 
        currentActionIdentifier || 
        currentModelName || 
        document.querySelector(".o_action_manager") || 
        document.querySelector(".o_web_client") ||
        document.querySelector(".o_navbar") ||
        document.getElementById("session_info") ||
        window.location.pathname.startsWith("/odoo") ||
        window.location.pathname.startsWith("/web")
      );

      function unwrapUserNameCandidate(rawUserCandidate) {
        if (!rawUserCandidate) {
          return "";
        }
        if (typeof rawUserCandidate === "string") {
          const trimmedCandidate = rawUserCandidate.trim();
          if (trimmedCandidate && !trimmedCandidate.toLowerCase().includes("object")) {
            return trimmedCandidate;
          }
          return "";
        }
        if (Array.isArray(rawUserCandidate) && rawUserCandidate.length > 1 && typeof rawUserCandidate[1] === "string") {
          const trimmedArrayItem = rawUserCandidate[1].trim();
          if (trimmedArrayItem && !trimmedArrayItem.toLowerCase().includes("object")) {
            return trimmedArrayItem;
          }
        }
        if (typeof rawUserCandidate === "object") {
          const userPropertyKeys = ["name", "userName", "display_name", "partner_display_name", "login"];
          for (const propertyKey of userPropertyKeys) {
            const propertyValue = rawUserCandidate[propertyKey];
            if (typeof propertyValue === "string" && propertyValue.trim()) {
              const trimmedPropertyValue = propertyValue.trim();
              if (!trimmedPropertyValue.toLowerCase().includes("object")) {
                return trimmedPropertyValue;
              }
            }
          }
        }
        return "";
      }

      const resolvedDatabaseName = extractDatabaseName(sessionDetails, activeOwlServices);
      let resolvedUserName = unwrapUserNameCandidate(activeOwlServices?.user?.name) ||
        unwrapUserNameCandidate(activeOwlServices?.user?.userName) ||
        unwrapUserNameCandidate(sessionDetails?.partner_display_name) ||
        unwrapUserNameCandidate(sessionDetails?.name) ||
        unwrapUserNameCandidate(sessionDetails?.username) ||
        "Usuario Odoo";

      let resolvedUserIdentifier = 0;
      const rawUidCandidate = activeOwlServices?.user?.userId || activeOwlServices?.user?.id || sessionDetails?.uid;
      if (rawUidCandidate) {
        const parsedNumericUid = Number(typeof rawUidCandidate === "object" ? (rawUidCandidate.id || rawUidCandidate.userId) : rawUidCandidate);
        if (!isNaN(parsedNumericUid) && parsedNumericUid > 0) {
          resolvedUserIdentifier = parsedNumericUid;
        }
      }

      if (resolvedUserIdentifier === 0) {
        const avatarImageElements = document.querySelectorAll("img.o_user_avatar, .o_user_menu img, [data-menu='user'] img, .oe_topbar_avatar");
        for (const avatarElement of avatarImageElements) {
          const avatarSourceUrl = avatarElement.getAttribute("src") || "";
          const matchedUserId = avatarSourceUrl.match(/(?:res\.users[\/=]|id=)(\d+)/);
          if (matchedUserId && matchedUserId[1]) {
            const parsedNumericId = Number(matchedUserId[1]);
            if (!isNaN(parsedNumericId) && parsedNumericId > 0) {
              resolvedUserIdentifier = parsedNumericId;
              break;
            }
          }
        }
      }

      if (resolvedUserName === "Usuario Odoo" || !resolvedUserName) {
        const userMenuElement = document.querySelector(".o_user_menu .oe_topbar_name, .o_user_menu .dropdown-toggle, [data-menu='user'] span, .o_user_menu span");
        if (userMenuElement && userMenuElement.textContent) {
          const candidateDomUserName = userMenuElement.textContent.trim();
          if (candidateDomUserName && candidateDomUserName.toLowerCase() !== "usuario odoo") {
            resolvedUserName = candidateDomUserName;
          }
        }
      }

      if (resolvedUserIdentifier > 0 && resolvedUserName === "Usuario Odoo") {
        try {
          const userDirectRecords = await executeJsonRpcCall(
            "res.users",
            "read",
            [[resolvedUserIdentifier]],
            { fields: ["name", "login"] }
          );
          if (Array.isArray(userDirectRecords) && userDirectRecords.length > 0 && userDirectRecords[0].name) {
            resolvedUserName = userDirectRecords[0].name;
          }
        } catch (directUserFetchError) {
        }
      }

      const resolvedIsAdmin = Boolean(
        activeOwlServices?.user?.isSystem || 
        activeOwlServices?.user?.isAdmin || 
        sessionDetails?.is_system || 
        sessionDetails?.is_admin ||
        resolvedUserIdentifier === 1 ||
        resolvedUserIdentifier === 2
      );

      if (resolvedUserIdentifier > 0 && cachedSessionDetails) {
        cachedSessionDetails.uid = resolvedUserIdentifier;
        if (resolvedUserName && resolvedUserName !== "Usuario Odoo") {
          cachedSessionDetails.name = resolvedUserName;
        }
        cachedSessionDetails.is_admin = resolvedIsAdmin;
        cachedSessionDetails.is_system = resolvedIsAdmin;
      }

      return {
        isOdooDetected: hasOdooIndicators,
        databaseName: resolvedDatabaseName,
        serverVersion: serverVersionString,
        isEnterprise: isEnterpriseEdition,
        editionLabel: isEnterpriseEdition ? "Enterprise" : "Community",
        userName: resolvedUserName,
        userIdentifier: resolvedUserIdentifier,
        isSystemAdministrator: resolvedIsAdmin,
        debugModeState: debugUrlParameter,
        activeActionIdentifier: currentActionIdentifier,
        activeModelName: currentModelName,
        activeViewType: currentViewTypeName,
        activeRecordIdentifier: currentActiveRecordId,
        activeRecordId: currentActiveRecordId,
        activeMenuIdentifier: currentMenuIdentifier,
        detectedClientAction: detectedClientActionDetails,
        userContextDictionary: sessionDetails?.user_context || {}
      };
    } catch (unexpectedDetectionError) {
      return {
        isOdooDetected: Boolean(window.odoo || document.querySelector(".o_web_client") || document.getElementById("session_info")),
        databaseName: "Error al detectar BD",
        serverVersion: "Desconocida",
        isEnterprise: false,
        editionLabel: "Community",
        userName: "Usuario Odoo",
        userIdentifier: 0,
        isSystemAdministrator: false,
        debugModeState: "",
        activeActionIdentifier: null,
        activeModelName: null,
        activeViewType: null,
        activeRecordIdentifier: null,
        activeRecordId: null,
        activeMenuIdentifier: null,
        detectedClientAction: null,
        userContextDictionary: {}
      };
    }
  }

  async function fetchIrModelDataByViewIds(viewIdsList) {
    const viewXmlDataMap = new Map();
    if (!Array.isArray(viewIdsList) || viewIdsList.length === 0) {
      return viewXmlDataMap;
    }
    const uniqueViewIds = Array.from(new Set(viewIdsList.filter((viewIdItem) => Number.isInteger(Number(viewIdItem)) && Number(viewIdItem) > 0).map((viewIdItem) => Number(viewIdItem))));
    const batchChunkSize = 200;
    for (let chunkStartIndex = 0; chunkStartIndex < uniqueViewIds.length; chunkStartIndex += batchChunkSize) {
      const currentChunkIds = uniqueViewIds.slice(chunkStartIndex, chunkStartIndex + batchChunkSize);
      try {
        const xmlRecordsBatch = await executeJsonRpcCall(
          "ir.model.data",
          "search_read",
          [[["model", "=", "ir.ui.view"], ["res_id", "in", currentChunkIds]]],
          { fields: ["res_id", "module", "name", "complete_name"], limit: false }
        );
        if (Array.isArray(xmlRecordsBatch)) {
          xmlRecordsBatch.forEach((xmlRecordItem) => {
            if (!viewXmlDataMap.has(xmlRecordItem.res_id)) {
              const resolvedModuleName = xmlRecordItem.module || "custom";
              const resolvedCompleteName = xmlRecordItem.complete_name || `${resolvedModuleName}.${xmlRecordItem.name}`;
              viewXmlDataMap.set(xmlRecordItem.res_id, {
                moduleName: resolvedModuleName,
                xmlIdentifier: resolvedCompleteName
              });
            }
          });
        }
      } catch (chunkLookupError) {
      }
    }
    return viewXmlDataMap;
  }

  async function inspectActiveViewHierarchy(targetModelName, targetViewTypeName) {
    if (!targetModelName) {
      return null;
    }

    try {
      const viewDomainFilter = [
        ["model", "=", targetModelName]
      ];
      if (targetViewTypeName) {
        if (targetViewTypeName === "tree" || targetViewTypeName === "list") {
          viewDomainFilter.push(["type", "in", ["tree", "list"]]);
        } else {
          viewDomainFilter.push(["type", "=", targetViewTypeName]);
        }
      }

      const foundViewsList = await executeJsonRpcCall(
        "ir.ui.view",
        "search_read",
        [viewDomainFilter],
        {
          fields: ["id", "name", "type", "mode", "active", "model", "arch_base", "arch_db", "inherit_id", "key", "priority", "write_date"],
          order: "priority asc, id asc",
          limit: false
        }
      );

      const baseRootViews = foundViewsList.filter((viewCandidate) => !viewCandidate.inherit_id);
      const inheritedExtensionViews = foundViewsList.filter((viewCandidate) => Boolean(viewCandidate.inherit_id));
      const allViewIdsList = foundViewsList.map((viewCandidate) => viewCandidate.id);
      const viewXmlDataMap = await fetchIrModelDataByViewIds(allViewIdsList);

      const primaryRootView = baseRootViews[0] || null;
      const primaryRootXmlEntry = primaryRootView ? viewXmlDataMap.get(primaryRootView.id) : null;
      const primaryRootModule = primaryRootXmlEntry?.moduleName || "base";
      const primaryRootXmlIdentifier = primaryRootXmlEntry?.xmlIdentifier || primaryRootView?.key || "no_root_key";

      const moduleNamesToResolve = inheritedExtensionViews.map((extensionView) => {
        const xmlEntry = viewXmlDataMap.get(extensionView.id);
        return xmlEntry?.moduleName || "custom";
      });
      if (primaryRootView) {
        moduleNamesToResolve.push(primaryRootModule);
      }
      const modulesMetadataMap = await resolveModulesMetadataBatch(moduleNamesToResolve);

      const enrichedInheritedViews = inheritedExtensionViews.map((extensionView) => {
        const xmlEntry = viewXmlDataMap.get(extensionView.id);
        const resolvedModule = xmlEntry?.moduleName || "custom";
        const resolvedXmlIdentifier = xmlEntry?.xmlIdentifier || extensionView.key || "no_xml_id";
        const moduleMetadata = modulesMetadataMap.get(resolvedModule) || {
          category: resolvedModule.startsWith("studio_") || resolvedModule === "web_studio" ? "STUDIO" : "CUSTOM",
          author: "Desconocido",
          license: "No especificada"
        };
        const calculatedCategory = moduleMetadata.category;
        const calculatedRelativePath = determineRelativeRepositoryPath(resolvedModule, targetModelName, "view", calculatedCategory);

        return {
          id: extensionView.id,
          name: extensionView.name,
          type: extensionView.type,
          mode: extensionView.mode || "extension",
          active: extensionView.active !== false,
          modelName: extensionView.model || targetModelName,
          key: extensionView.key,
          priority: extensionView.priority,
          moduleName: resolvedModule,
          moduleAuthor: moduleMetadata.author,
          moduleLicense: moduleMetadata.license,
          editionCategory: calculatedCategory,
          xmlIdentifier: resolvedXmlIdentifier,
          relativeRepositoryPath: calculatedRelativePath,
          parentViewIdentifier: extensionView.inherit_id[0],
          parentViewName: extensionView.inherit_id[1],
          architectureXmlSnippet: extensionView.arch_base || extensionView.arch_db || "",
          isStudioGenerated: calculatedCategory === "STUDIO" || resolvedXmlIdentifier.startsWith("studio_customization")
        };
      });

      const rootModuleMetadata = primaryRootView
        ? (modulesMetadataMap.get(primaryRootModule) || { category: "COMMUNITY", author: "Odoo S.A.", license: "LGPL-3" })
        : { category: "COMMUNITY", author: "Odoo S.A.", license: "LGPL-3" };

      return {
        modelName: targetModelName,
        viewType: targetViewTypeName,
        rootView: primaryRootView ? {
          id: primaryRootView.id,
          name: primaryRootView.name,
          type: primaryRootView.type,
          mode: primaryRootView.mode || "primary",
          active: primaryRootView.active !== false,
          modelName: primaryRootView.model || targetModelName,
          moduleName: primaryRootModule,
          moduleAuthor: rootModuleMetadata.author,
          moduleLicense: rootModuleMetadata.license,
          editionCategory: rootModuleMetadata.category,
          xmlIdentifier: primaryRootXmlIdentifier,
          relativeRepositoryPath: determineRelativeRepositoryPath(primaryRootModule, targetModelName, "view", rootModuleMetadata.category),
          architectureXmlSnippet: primaryRootView.arch_base || primaryRootView.arch_db || ""
        } : null,
        inheritedViewsList: enrichedInheritedViews
      };
    } catch (viewHierarchyInspectionError) {
      return {
        inspectionError: viewHierarchyInspectionError.message
      };
    }
  }

  async function createInheritedViewInDatabase(viewCreationPayload) {
    const targetViewName = viewCreationPayload?.name;
    const targetModelName = viewCreationPayload?.modelName;
    const targetParentViewId = viewCreationPayload?.parentViewId;
    const targetInheritanceMode = viewCreationPayload?.mode || "extension";
    const targetPriorityValue = parseInt(viewCreationPayload?.priority, 10) || 16;
    const isTargetViewActive = viewCreationPayload?.active !== false;
    const targetArchitectureXml = viewCreationPayload?.arch;
    const targetViewType = viewCreationPayload?.type || false;
    const targetKeyIdentifier = viewCreationPayload?.key || false;
    const targetExternalXmlId = viewCreationPayload?.xmlId || null;

    if (!targetViewName || !targetModelName || !targetArchitectureXml) {
      return {
        isSuccessful: false,
        errorMessage: "El nombre de la vista, el modelo y la arquitectura XML son obligatorios."
      };
    }

    try {
      const viewRecordPayload = {
        name: targetViewName,
        model: targetModelName,
        inherit_id: targetParentViewId ? parseInt(targetParentViewId, 10) : false,
        mode: targetInheritanceMode,
        priority: targetPriorityValue,
        active: isTargetViewActive,
        arch: targetArchitectureXml
      };

      if (targetViewType) {
        viewRecordPayload.type = targetViewType;
      }
      if (targetKeyIdentifier) {
        viewRecordPayload.key = targetKeyIdentifier;
      }
      if (Array.isArray(viewCreationPayload?.groupIds) && viewCreationPayload.groupIds.length > 0) {
        viewRecordPayload.groups_id = [[6, 0, viewCreationPayload.groupIds.map((candidateGroupId) => parseInt(candidateGroupId, 10))]];
      }

      const createdViewRecordId = await executeJsonRpcCall(
        "ir.ui.view",
        "create",
        [viewRecordPayload]
      );

      let createdExternalXmlId = null;
      if (targetExternalXmlId && createdViewRecordId) {
        try {
          let moduleNamespace = "__custom__";
          let recordIdentifier = targetExternalXmlId;
          if (targetExternalXmlId.includes(".")) {
            const externalIdentifierTokens = targetExternalXmlId.split(".");
            moduleNamespace = externalIdentifierTokens[0];
            recordIdentifier = externalIdentifierTokens.slice(1).join(".");
          }
          await executeJsonRpcCall(
            "ir.model.data",
            "create",
            [{
              module: moduleNamespace,
              name: recordIdentifier,
              model: "ir.ui.view",
              res_id: createdViewRecordId,
              noupdate: true
            }]
          );
          createdExternalXmlId = `${moduleNamespace}.${recordIdentifier}`;
        } catch (externalDataCreationError) {
        }
      }

      return {
        isSuccessful: true,
        createdViewId: createdViewRecordId,
        xmlId: createdExternalXmlId || `${targetViewName}_${createdViewRecordId}`,
        message: `Vista heredada creada exitosamente con ID ${createdViewRecordId}.`
      };
    } catch (viewCreationError) {
      const extractedErrorMessage = viewCreationError?.data?.message || viewCreationError?.message || "Error al crear la vista en Odoo.";
      const extractedDebugDetails = viewCreationError?.data?.arguments || viewCreationError?.data?.debug || null;
      return {
        isSuccessful: false,
        errorMessage: extractedErrorMessage,
        errorDetails: extractedDebugDetails
      };
    }
  }

  async function fetchViewAccessAndChildrenData(targetParentViewId, targetModelName) {
    let assignedSecurityGroups = [];
    let allAvailableSecurityGroups = [];
    let modelAccessRights = [];
    let inheritedChildrenViews = [];

    if (targetParentViewId) {
      try {
        const viewReadResult = await executeJsonRpcCall(
          "ir.ui.view",
          "read",
          [[parseInt(targetParentViewId, 10)]],
          { fields: ["groups_id", "name", "model"] }
        );
        if (Array.isArray(viewReadResult) && viewReadResult.length > 0) {
          const rawGroupIds = viewReadResult[0].groups_id || [];
          if (Array.isArray(rawGroupIds) && rawGroupIds.length > 0) {
            const groupRecords = await executeJsonRpcCall(
              "res.groups",
              "search_read",
              [[["id", "in", rawGroupIds]]],
              { fields: ["id", "name", "full_name"], order: "name asc" }
            );
            if (Array.isArray(groupRecords)) {
              assignedSecurityGroups = groupRecords;
            }
          }
        }
      } catch (viewGroupsReadError) {
      }

      try {
        const childViews = await executeJsonRpcCall(
          "ir.ui.view",
          "search_read",
          [[["inherit_id", "=", parseInt(targetParentViewId, 10)]]],
          {
            fields: ["id", "name", "model", "type", "mode", "priority", "active", "key", "arch_base", "arch_db", "write_date"],
            order: "priority asc, id asc",
            limit: false,
            context: { active_test: false }
          }
        );
        if (Array.isArray(childViews)) {
          const childViewIds = childViews.map((childItem) => childItem.id);
          const childXmlDataMap = await fetchIrModelDataByViewIds(childViewIds);
          inheritedChildrenViews = childViews.map((childViewItem) => {
            const matchedXmlData = childXmlDataMap.get(childViewItem.id);
            return Object.assign({}, childViewItem, {
              modelName: childViewItem.model || targetModelName,
              moduleName: matchedXmlData?.moduleName || "custom",
              xmlIdentifier: matchedXmlData?.xmlIdentifier || childViewItem.key || null,
              architectureXmlSnippet: childViewItem.arch_base || childViewItem.arch_db || ""
            });
          });
        }
      } catch (childViewsSearchError) {
      }
    }

    try {
      const groupsList = await executeJsonRpcCall(
        "res.groups",
        "search_read",
        [[]],
        { fields: ["id", "name", "full_name"], order: "name asc", limit: false }
      );
      if (Array.isArray(groupsList)) {
        allAvailableSecurityGroups = groupsList;
      }
    } catch (groupsQueryError) {
    }

    if (targetModelName) {
      try {
        const accessRecords = await executeJsonRpcCall(
          "ir.model.access",
          "search_read",
          [[["model_id.model", "=", targetModelName]]],
          { fields: ["id", "name", "group_id", "perm_read", "perm_write", "perm_create", "perm_unlink"], order: "name asc", limit: false }
        );
        if (Array.isArray(accessRecords)) {
          modelAccessRights = accessRecords;
        }
      } catch (modelAccessQueryError) {
      }
    }

    return {
      assignedSecurityGroups: assignedSecurityGroups,
      allAvailableSecurityGroups: allAvailableSecurityGroups,
      modelAccessRights: modelAccessRights,
      inheritedChildrenViews: inheritedChildrenViews
    };
  }

  async function createModelAccessRightInDatabase(accessCreationPayload) {
    const targetAccessName = accessCreationPayload?.name?.trim();
    const targetModelName = accessCreationPayload?.modelName?.trim();
    const targetGroupId = accessCreationPayload?.groupId ? parseInt(accessCreationPayload.groupId, 10) : false;
    const permissionRead = Boolean(accessCreationPayload?.permRead);
    const permissionWrite = Boolean(accessCreationPayload?.permWrite);
    const permissionCreate = Boolean(accessCreationPayload?.permCreate);
    const permissionUnlink = Boolean(accessCreationPayload?.permUnlink);

    if (!targetAccessName || !targetModelName) {
      return {
        isSuccessful: false,
        errorMessage: "El nombre de la regla y el modelo destino son obligatorios."
      };
    }

    try {
      const matchingModelRecords = await executeJsonRpcCall(
        "ir.model",
        "search_read",
        [[["model", "=", targetModelName]]],
        { fields: ["id"], limit: 1 }
      );

      if (!matchingModelRecords || matchingModelRecords.length === 0) {
        return {
          isSuccessful: false,
          errorMessage: `No se encontro el registro ir.model para el modelo [${targetModelName}].`
        };
      }

      const registeredModelId = matchingModelRecords[0].id;
      const createdAccessId = await executeJsonRpcCall(
        "ir.model.access",
        "create",
        [{
          name: targetAccessName,
          model_id: registeredModelId,
          group_id: targetGroupId,
          perm_read: permissionRead,
          perm_write: permissionWrite,
          perm_create: permissionCreate,
          perm_unlink: permissionUnlink
        }]
      );

      return {
        isSuccessful: true,
        createdAccessId: createdAccessId,
        message: `Regla de acceso creada exitosamente con ID ${createdAccessId}.`
      };
    } catch (accessCreationError) {
      return {
        isSuccessful: false,
        errorMessage: accessCreationError?.data?.message || accessCreationError?.message || "Error al crear la regla de acceso en Odoo."
      };
    }
  }

  async function assignSecurityGroupsToViewInDatabase(targetViewId, targetGroupIds) {
    if (!targetViewId || !Array.isArray(targetGroupIds)) {
      return { isSuccessful: false, errorMessage: "ID de vista y grupos requeridos." };
    }
    try {
      await executeJsonRpcCall(
        "ir.ui.view",
        "write",
        [[parseInt(targetViewId, 10)], { groups_id: [[6, 0, targetGroupIds.map((identifierNumber) => parseInt(identifierNumber, 10))]] }]
      );
      return { isSuccessful: true };
    } catch (assignGroupsError) {
      return { isSuccessful: false, errorMessage: assignGroupsError?.data?.message || assignGroupsError?.message || "Error al asignar grupos a la vista." };
    }
  }

  async function inspectFieldDeepMetadata(targetModelName, targetFieldName) {
    if (!targetFieldName) {
      return null;
    }

    let effectiveModel = targetModelName;
    if (!effectiveModel) {
      effectiveModel = inspectDomForActiveModel();
    }

    if (!effectiveModel) {
      try {
        const candidateFieldRecords = await executeJsonRpcCall(
          "ir.model.fields",
          "search_read",
          [[["name", "=", targetFieldName]]],
          { fields: ["model", "name", "field_description"], limit: 30 }
        );
        if (candidateFieldRecords && candidateFieldRecords.length > 0) {
          const currentUrlPath = window.location.pathname.toLowerCase();
          const matchedByPath = candidateFieldRecords.find((recordItem) => {
            const sanitizedModelToken = recordItem.model.replace(/\./g, "");
            return currentUrlPath.includes(sanitizedModelToken) || currentUrlPath.includes(recordItem.model.split(".")[0]);
          });
          effectiveModel = matchedByPath ? matchedByPath.model : candidateFieldRecords[0].model;
        }
      } catch (fallbackResolutionError) {
        effectiveModel = null;
      }
    }

    if (!effectiveModel) {
      return {
        fieldFound: false,
        modelName: null,
        fieldName: targetFieldName,
        inspectionError: "No se pudo determinar el modelo activo. Selecciona un modelo en el buscador."
      };
    }

    try {
      let fieldSearchRecords = await executeJsonRpcCall(
        "ir.model.fields",
        "search_read",
        [[["model", "=", effectiveModel], ["name", "=", targetFieldName]]],
        { limit: 1 }
      );

      if (!fieldSearchRecords || fieldSearchRecords.length === 0) {
        const globalFieldMatches = await executeJsonRpcCall(
          "ir.model.fields",
          "search_read",
          [[["name", "=", targetFieldName]]],
          { limit: 100 }
        );

        if (globalFieldMatches && globalFieldMatches.length > 0) {
          const directLineMatch = globalFieldMatches.find((candidateRecord) => {
            return effectiveModel && candidateRecord.model === `${effectiveModel}.line`;
          });
          const directLineUnderMatch = globalFieldMatches.find((candidateRecord) => {
            return effectiveModel && candidateRecord.model === `${effectiveModel}_line`;
          });
          const nonTemplateSubmodelMatch = globalFieldMatches.find((candidateRecord) => {
            return effectiveModel && 
              candidateRecord.model.startsWith(effectiveModel + ".") && 
              !candidateRecord.model.includes(".template.") &&
              !candidateRecord.model.includes(".option.");
          });
          const directSubmodelMatch = globalFieldMatches.find((candidateRecord) => {
            return effectiveModel && candidateRecord.model.startsWith(effectiveModel + ".");
          });
          const nonTemplateSamePrefixMatch = globalFieldMatches.find((candidateRecord) => {
            return effectiveModel && 
              candidateRecord.model.split(".")[0] === effectiveModel.split(".")[0] && 
              !candidateRecord.model.includes(".template.");
          });
          const samePrefixMatch = globalFieldMatches.find((candidateRecord) => {
            return effectiveModel && candidateRecord.model.split(".")[0] === effectiveModel.split(".")[0];
          });
          const urlMatch = globalFieldMatches.find((candidateRecord) => {
            const currentUrlString = window.location.href.toLowerCase();
            const sanitizedModelToken = candidateRecord.model.replace(/\./g, "");
            return currentUrlString.includes(sanitizedModelToken) || currentUrlString.includes(candidateRecord.model.split(".")[0]);
          });
          const bestMatchRecord = directLineMatch || directLineUnderMatch || nonTemplateSubmodelMatch || directSubmodelMatch || nonTemplateSamePrefixMatch || samePrefixMatch || urlMatch || globalFieldMatches[0];
          effectiveModel = bestMatchRecord.model;
          fieldSearchRecords = [bestMatchRecord];
        } else {
          let buttonViewCandidates = [];
          try {
            buttonViewCandidates = await executeJsonRpcCall(
              "ir.ui.view",
              "search_read",
              [[
                ["model", "=", effectiveModel],
                ["arch_db", "ilike", targetFieldName]
              ]],
              {
                fields: ["id", "name", "model", "type", "arch_db"],
                limit: 10
              }
            );
          } catch (viewLookupError) {
            buttonViewCandidates = [];
          }

          let matchingServerAction = null;
          try {
            let serverActionResults = [];
            try {
              serverActionResults = await executeJsonRpcCall(
                "ir.actions.server",
                "search_read",
                [[
                  ["model_id.model", "=", effectiveModel],
                  "|",
                  ["name", "=", targetFieldName],
                  ["code", "ilike", targetFieldName]
                ]],
                {
                  fields: ["id", "name", "code", "state", "usage"],
                  limit: 5
                }
              );
            } catch (serverActionModelIdError) {
              serverActionResults = await executeJsonRpcCall(
                "ir.actions.server",
                "search_read",
                [[
                  "|",
                  ["name", "=", targetFieldName],
                  ["code", "ilike", targetFieldName]
                ]],
                {
                  fields: ["id", "name", "code", "state", "usage"],
                  limit: 5
                }
              );
            }
            if (Array.isArray(serverActionResults) && serverActionResults.length > 0) {
              matchingServerAction = serverActionResults[0];
            }
          } catch (serverActionError) {
            matchingServerAction = null;
          }

          let isButtonMatchDetected = false;
          let detectedButtonLabel = null;
          let detectedButtonType = "object";
          let detectedButtonInvisible = null;
          let detectedButtonGroups = null;
          let detectedButtonConfirm = null;
          let detectedButtonContext = null;
          let matchingViewRecord = null;

          if (Array.isArray(buttonViewCandidates) && buttonViewCandidates.length > 0) {
            for (const viewRecord of buttonViewCandidates) {
              const rawViewArchitecture = viewRecord.arch_db || "";
              const buttonRegexPattern = new RegExp(`<button[^>]*name=["']${targetFieldName}["'][^>]*>`, "i");
              const buttonTagMatch = rawViewArchitecture.match(buttonRegexPattern);
              if (buttonTagMatch) {
                isButtonMatchDetected = true;
                matchingViewRecord = viewRecord;
                const fullButtonTag = buttonTagMatch[0];
                const stringAttributeMatch = fullButtonTag.match(/string=["']([^"']+)["']/i);
                if (stringAttributeMatch) {
                  detectedButtonLabel = stringAttributeMatch[1];
                }
                const typeAttributeMatch = fullButtonTag.match(/type=["']([^"']+)["']/i);
                if (typeAttributeMatch) {
                  detectedButtonType = typeAttributeMatch[1];
                }
                const invisibleAttributeMatch = fullButtonTag.match(/invisible=["']([^"']+)["']/i);
                if (invisibleAttributeMatch) {
                  detectedButtonInvisible = invisibleAttributeMatch[1];
                }
                const groupsAttributeMatch = fullButtonTag.match(/groups=["']([^"']+)["']/i);
                if (groupsAttributeMatch) {
                  detectedButtonGroups = groupsAttributeMatch[1];
                }
                const confirmAttributeMatch = fullButtonTag.match(/confirm=["']([^"']+)["']/i);
                if (confirmAttributeMatch) {
                  detectedButtonConfirm = confirmAttributeMatch[1];
                }
                const contextAttributeMatch = fullButtonTag.match(/context=["']([^"']+)["']/i);
                if (contextAttributeMatch) {
                  detectedButtonContext = contextAttributeMatch[1];
                }
                break;
              }
            }
          }

          if (isButtonMatchDetected || matchingServerAction || targetFieldName.startsWith("action_") || targetFieldName.startsWith("button_") || targetFieldName.startsWith("btn_")) {
            let buttonOriginModuleName = "base";
            if (matchingViewRecord?.id) {
              try {
                const viewXmlRecords = await executeJsonRpcCall(
                  "ir.model.data",
                  "search_read",
                  [[["model", "=", "ir.ui.view"], ["res_id", "=", matchingViewRecord.id]]],
                  { fields: ["module", "name"], limit: 10 }
                );
                if (Array.isArray(viewXmlRecords) && viewXmlRecords.length > 0 && viewXmlRecords[0].module) {
                  buttonOriginModuleName = viewXmlRecords[0].module;
                }
              } catch (viewXmlError) {
                buttonOriginModuleName = "base";
              }
            } else if (matchingServerAction?.id) {
              try {
                const actionXmlRecords = await executeJsonRpcCall(
                  "ir.model.data",
                  "search_read",
                  [[["model", "=", "ir.actions.server"], ["res_id", "=", matchingServerAction.id]]],
                  { fields: ["module", "name"], limit: 10 }
                );
                if (Array.isArray(actionXmlRecords) && actionXmlRecords.length > 0 && actionXmlRecords[0].module) {
                  buttonOriginModuleName = actionXmlRecords[0].module;
                }
              } catch (actionXmlError) {
                buttonOriginModuleName = "base";
              }
            }

            const buttonMetadata = await resolveModuleMetadataFromDatabase(buttonOriginModuleName);
            const buttonSourceCodePath = determineRelativeRepositoryPath(buttonOriginModuleName, effectiveModel, "model", buttonMetadata.category);
            const pythonImplementationCode = matchingServerAction?.code || `def ${targetFieldName}(self):\n    return True`;

            return {
              fieldFound: true,
              isButtonAction: true,
              fieldName: targetFieldName,
              fieldDescriptionLabel: detectedButtonLabel || matchingServerAction?.name || `Boton: ${targetFieldName}`,
              technicalType: `button (${detectedButtonType})`,
              modelName: effectiveModel,
              serverVersion: cachedSessionDetails?.server_version || null,
              relationTargetModel: null,
              relationTargetField: null,
              isRequiredAttribute: false,
              isReadonlyAttribute: false,
              isStoredInDatabase: false,
              isCopiedOnDuplicate: false,
              relatedFieldDefinition: null,
              dependsFieldList: [],
              computeMethodName: targetFieldName,
              helpDocumentationText: detectedButtonConfirm ? `Confirmacion requerida: "${detectedButtonConfirm}"` : "Accion ejecutada mediante boton de interfaz.",
              domainFilterDefinition: detectedButtonInvisible ? `invisible="${detectedButtonInvisible}"` : "",
              onDeleteBehavior: "",
              primaryOriginModule: buttonOriginModuleName,
              allDeclaringModules: [buttonOriginModuleName],
              editionCategory: buttonMetadata.category,
              primaryOriginModuleAuthor: buttonMetadata.author,
              primaryOriginModuleLicense: buttonMetadata.license,
              relativeSourceCodePath: buttonSourceCodePath,
              inheritanceModuleChain: [{
                moduleName: buttonOriginModuleName,
                category: buttonMetadata.category,
                author: buttonMetadata.author,
                license: buttonMetadata.license,
                relativeRepositoryPath: buttonSourceCodePath
              }],
              hasEnterpriseOverride: buttonMetadata.category === "ENTERPRISE",
              hasCustomOverride: buttonMetadata.category === "CUSTOM" || buttonMetadata.category === "STUDIO",
              isCustomOrStudio: buttonMetadata.category === "CUSTOM" || buttonMetadata.category === "STUDIO",
              activeRecordCurrentValue: detectedButtonLabel || targetFieldName,
              automatedActionsList: [],
              databaseServerActionsList: matchingServerAction ? [matchingServerAction] : [],
              databaseConstraintsList: [],
              pythonCodeImplementation: pythonImplementationCode,
              downstreamComputeFieldsList: [],
              crossModelDependentFieldsList: [],
              causalImpactRoute: {
                sourceFieldName: targetFieldName,
                sourceFieldDescription: detectedButtonLabel || targetFieldName,
                level1Fields: [],
                level2Fields: [],
                level3Fields: [],
                crossModelFields: []
              },
              buttonType: detectedButtonType,
              buttonInvisibleCondition: detectedButtonInvisible,
              buttonGroups: detectedButtonGroups,
              buttonConfirmMessage: detectedButtonConfirm,
              buttonContext: detectedButtonContext
            };
          }

          return {
            fieldFound: false,
            modelName: effectiveModel,
            fieldName: targetFieldName,
            inspectionError: `El campo o boton [${targetFieldName}] no existe en [${effectiveModel}] ni en vistas registradas.`
          };
        }
      }

      let irModelFieldRecords = [];
      let runtimeFieldsDictionary = {};
      let irModelFieldsByNameMap = new Map();

      if (modelMetadataCacheMap.has(effectiveModel)) {
        const cachedModelBundle = modelMetadataCacheMap.get(effectiveModel);
        runtimeFieldsDictionary = cachedModelBundle.runtimeFieldsDictionary;
        irModelFieldRecords = cachedModelBundle.irModelFieldRecords;
        irModelFieldsByNameMap = cachedModelBundle.irModelFieldsByNameMap;
      } else {
        try {
          runtimeFieldsDictionary = await executeJsonRpcCall(
            effectiveModel,
            "fields_get",
            [],
            { attributes: ["type", "string", "depends", "related", "store", "readonly", "required", "relation", "help", "selection"] }
          );
        } catch (fieldsGetWithAttributesError) {
          try {
            runtimeFieldsDictionary = await executeJsonRpcCall(
              effectiveModel,
              "fields_get",
              []
            );
          } catch (fieldsGetFallbackError) {
            runtimeFieldsDictionary = {};
          }
        }

        const activeOwlServices = getActiveOwlServices();
        if (!runtimeFieldsDictionary || Object.keys(runtimeFieldsDictionary).length === 0) {
          if (activeOwlServices?.action?.currentController?.model?.root?.fields) {
            runtimeFieldsDictionary = activeOwlServices.action.currentController.model.root.fields;
          }
        }

        if (activeOwlServices?.action?.currentController?.model?.root?.data) {
          const rootDataRecords = activeOwlServices.action.currentController.model.root.data;
          const rootFieldsDictionary = activeOwlServices.action.currentController.model.root.fields || {};
          for (const fieldPropertyName of Object.keys(rootFieldsDictionary)) {
            const rootFieldDefinition = rootFieldsDictionary[fieldPropertyName];
            if (rootFieldDefinition?.relation === effectiveModel && rootDataRecords[fieldPropertyName]?.fields) {
              runtimeFieldsDictionary = { ...rootDataRecords[fieldPropertyName].fields, ...runtimeFieldsDictionary };
            }
          }
        }

        try {
          irModelFieldRecords = await executeJsonRpcCall(
            "ir.model.fields",
            "search_read",
            [[["model", "=", effectiveModel]]],
            {
              fields: [
                "name",
                "field_description",
                "ttype",
                "compute",
                "depends",
                "related",
                "store",
                "readonly",
                "modules",
                "relation",
                "relation_field"
              ]
            }
          );
          if (irModelFieldRecords && Array.isArray(irModelFieldRecords)) {
            irModelFieldRecords.forEach((irFieldRecord) => {
              if (irFieldRecord && irFieldRecord.name) {
                irModelFieldsByNameMap.set(irFieldRecord.name, irFieldRecord);
              }
            });
          }
        } catch (irFieldsLookupError) {
          irModelFieldsByNameMap = new Map();
        }

        modelMetadataCacheMap.set(effectiveModel, {
          runtimeFieldsDictionary: runtimeFieldsDictionary,
          irModelFieldRecords: irModelFieldRecords,
          irModelFieldsByNameMap: irModelFieldsByNameMap
        });
      }

      const discoveredModelModulesSet = new Set();
      if (Array.isArray(irModelFieldRecords)) {
        irModelFieldRecords.forEach((irFieldItem) => {
          if (irFieldItem && irFieldItem.modules && typeof irFieldItem.modules === "string") {
            irFieldItem.modules.split(",").forEach((tokenPiece) => {
              const cleanedToken = tokenPiece.trim();
              if (cleanedToken) {
                discoveredModelModulesSet.add(cleanedToken);
              }
            });
          }
        });
      }

      const modelDomainPrefix = effectiveModel.split(".")[0];
      try {
        const domainInstalledModuleRecords = await executeJsonRpcCall(
          "ir.module.module",
          "search_read",
          [[
            ["state", "=", "installed"],
            "|",
            ["name", "=", modelDomainPrefix],
            ["name", "=like", `${modelDomainPrefix}_%`]
          ]],
          { fields: ["name", "author", "license", "website", "state"], limit: 100 }
        );
        if (Array.isArray(domainInstalledModuleRecords)) {
          domainInstalledModuleRecords.forEach((moduleRecordItem) => {
            if (moduleRecordItem && moduleRecordItem.name) {
              discoveredModelModulesSet.add(moduleRecordItem.name);
            }
          });
        }
      } catch (domainModuleLookupError) {
      }

      try {
        const modelDataRecords = await executeJsonRpcCall(
          "ir.model.data",
          "search_read",
          [[
            ["model", "=", "ir.model"],
            ["name", "=", `model_${effectiveModel.replace(/\./g, "_")}`]
          ]],
          { fields: ["module"], limit: 50 }
        );
        if (Array.isArray(modelDataRecords)) {
          modelDataRecords.forEach((dataRecordItem) => {
            if (dataRecordItem && dataRecordItem.module) {
              discoveredModelModulesSet.add(dataRecordItem.module);
            }
          });
        }
      } catch (modelDataLookupError) {
      }

      let fullIrModelFieldRecord = fieldSearchRecords[0] || {};
      if (fullIrModelFieldRecord.id) {
        try {
          let allFieldColumnNames = [];
          try {
            const irModelFieldsDefinition = await executeJsonRpcCall("ir.model.fields", "fields_get", [], {});
            if (irModelFieldsDefinition && typeof irModelFieldsDefinition === "object") {
              allFieldColumnNames = Object.keys(irModelFieldsDefinition);
            }
          } catch (fieldsGetException) {
            allFieldColumnNames = [];
          }

          let directFullRecordResult = null;
          if (allFieldColumnNames.length > 0) {
            try {
              directFullRecordResult = await executeJsonRpcCall(
                "ir.model.fields",
                "read",
                [[fullIrModelFieldRecord.id]],
                { fields: allFieldColumnNames }
              );
            } catch (allAttributesReadException) {
              directFullRecordResult = null;
            }
          }

          if (!directFullRecordResult || !Array.isArray(directFullRecordResult) || directFullRecordResult.length === 0) {
            directFullRecordResult = await executeJsonRpcCall(
              "ir.model.fields",
              "read",
              [[fullIrModelFieldRecord.id]],
              {}
            );
          }

          if (Array.isArray(directFullRecordResult) && directFullRecordResult.length > 0) {
            fullIrModelFieldRecord = Object.assign({}, fullIrModelFieldRecord, directFullRecordResult[0]);
          }
        } catch (fullRecordReadException) {
        }
      }

      const fieldRecordData = fullIrModelFieldRecord;
      let fieldDirectModules = fieldRecordData.modules 
        ? fieldRecordData.modules.split(",").map((tokenString) => tokenString.trim()).filter(Boolean) 
        : [];

      let xmlCreatorModule = null;
      if (fieldRecordData.id) {
        try {
          const fieldXmlRecords = await executeJsonRpcCall(
            "ir.model.data",
            "search_read",
            [[["model", "=", "ir.model.fields"], ["res_id", "=", fieldRecordData.id]]],
            { fields: ["module", "name"], order: "id asc" }
          );
          if (Array.isArray(fieldXmlRecords) && fieldXmlRecords.length > 0) {
            xmlCreatorModule = fieldXmlRecords[0].module;
            fieldXmlRecords.forEach((xmlRecord) => {
              if (xmlRecord && xmlRecord.module) {
                fieldDirectModules.push(xmlRecord.module);
              }
            });
          }
        } catch (fieldXmlLookupError) {
        }
      }

      const declaringModuleList = Array.from(new Set(
        [
          ...(xmlCreatorModule ? [xmlCreatorModule] : []),
          ...fieldDirectModules
        ].filter(Boolean)
      ));
      if (declaringModuleList.length === 0) {
        declaringModuleList.push(modelDomainPrefix || "base");
      }

      await resolveModulesMetadataBatch(declaringModuleList);
      const inspectedFieldModuleChain = declaringModuleList.map((moduleTechnicalName) => {
        const moduleMetadataItem = moduleMetadataCacheMap.get(moduleTechnicalName) || {
          moduleName: moduleTechnicalName,
          category: "CUSTOM",
          author: "Desconocido",
          license: "No especificada"
        };
        return {
          moduleName: moduleTechnicalName,
          category: moduleMetadataItem.category,
          author: moduleMetadataItem.author,
          license: moduleMetadataItem.license,
          relativeRepositoryPath: determineRelativeRepositoryPath(moduleTechnicalName, effectiveModel, "model", moduleMetadataItem.category)
        };
      });

      const primaryOriginModuleName = xmlCreatorModule || declaringModuleList[0] || "base";
      const primaryOriginMetadata = inspectedFieldModuleChain.find((chainItem) => chainItem.moduleName === primaryOriginModuleName) || await resolveModuleMetadataFromDatabase(primaryOriginModuleName);
      const detectedCategory = primaryOriginMetadata.category;
      const relativeSourcePath = determineRelativeRepositoryPath(primaryOriginModuleName, effectiveModel, "model", detectedCategory);
      const hasEnterpriseOverride = inspectedFieldModuleChain.some((chainItem) => chainItem.category === "ENTERPRISE");
      const hasCustomOverride = inspectedFieldModuleChain.some((chainItem) => chainItem.category === "CUSTOM" || chainItem.category === "STUDIO");

      const targetRuntimeField = runtimeFieldsDictionary ? runtimeFieldsDictionary[targetFieldName] : null;

      let resolvedSelectionOptions = [];
      if (targetRuntimeField && Array.isArray(targetRuntimeField.selection)) {
        resolvedSelectionOptions = targetRuntimeField.selection.map((optionItem) => {
          if (Array.isArray(optionItem)) {
            return {
              value: String(optionItem[0]),
              label: String(optionItem[1] !== undefined ? optionItem[1] : optionItem[0])
            };
          }
          return {
            value: String(optionItem),
            label: String(optionItem)
          };
        });
      } else if (fullIrModelFieldRecord.selection) {
        const rawSelectionString = String(fullIrModelFieldRecord.selection).trim();
        try {
          const parsedOptions = JSON.parse(rawSelectionString.replace(/'/g, '"'));
          if (Array.isArray(parsedOptions)) {
            resolvedSelectionOptions = parsedOptions.map((optionItem) => {
              if (Array.isArray(optionItem)) {
                return {
                  value: String(optionItem[0]),
                  label: String(optionItem[1] !== undefined ? optionItem[1] : optionItem[0])
                };
              }
              return {
                value: String(optionItem),
                label: String(optionItem)
              };
            });
          }
        } catch (selectionParseException) {
          const tupleMatches = rawSelectionString.matchAll(/\(\s*['"]([^'"]+)['"]\s*,\s*['"]([^'"]+)['"]\s*\)/g);
          for (const matchItem of tupleMatches) {
            resolvedSelectionOptions.push({
              value: matchItem[1],
              label: matchItem[2]
            });
          }
        }
      }

      const rawTableAttributesList = [];
      const excludedInternalKeys = new Set(["__last_update"]);
      const allFieldAttributeKeys = Object.keys(fullIrModelFieldRecord).sort();
      for (const attributeKeyName of allFieldAttributeKeys) {
        if (excludedInternalKeys.has(attributeKeyName)) {
          continue;
        }
        const attributeRawValue = fullIrModelFieldRecord[attributeKeyName];
        let attributeDisplayValue = "";
        let attributeValueType = typeof attributeRawValue;

        if (attributeRawValue === null || attributeRawValue === undefined) {
          attributeDisplayValue = "—";
          attributeValueType = "null";
        } else if (typeof attributeRawValue === "boolean") {
          attributeDisplayValue = attributeRawValue ? "True" : "False";
          attributeValueType = "boolean";
        } else if (Array.isArray(attributeRawValue)) {
          if (attributeRawValue.length === 2 && typeof attributeRawValue[0] === "number" && typeof attributeRawValue[1] === "string") {
            attributeDisplayValue = `[${attributeRawValue[0]}] ${attributeRawValue[1]}`;
            attributeValueType = "many2one";
          } else {
            attributeDisplayValue = JSON.stringify(attributeRawValue);
            attributeValueType = "array";
          }
        } else if (typeof attributeRawValue === "object") {
          attributeDisplayValue = JSON.stringify(attributeRawValue);
          attributeValueType = "object";
        } else {
          attributeDisplayValue = String(attributeRawValue);
          attributeValueType = "string";
        }

        rawTableAttributesList.push({
          attributeName: attributeKeyName,
          rawValue: attributeRawValue,
          displayValue: attributeDisplayValue,
          valueType: attributeValueType
        });
      }

      let activeRecordCurrentValue = "N/A";
      const activeOwlServices = getActiveOwlServices();
      if (activeOwlServices?.action?.currentController?.model?.root?.data) {
        const rootRecordData = activeOwlServices.action.currentController.model.root.data;
        if (targetFieldName in rootRecordData) {
          activeRecordCurrentValue = rootRecordData[targetFieldName];
        }
      }

      let downstreamComputeFieldsList = [];
      let crossModelDependentFieldsList = [];
      let visitedFieldNamesSet = new Set([targetFieldName]);
      let stagedLevelItems = [];

      try {
        const forwardTriggersMap = new Map();
        const allModelFieldNames = new Set([
          ...Object.keys(runtimeFieldsDictionary || {}),
          ...irModelFieldsByNameMap.keys()
        ]);

        allModelFieldNames.forEach((candidateFieldName) => {
          const runtimeFieldDefinition = runtimeFieldsDictionary ? runtimeFieldsDictionary[candidateFieldName] : null;
          const irFieldRecord = irModelFieldsByNameMap.get(candidateFieldName);
          const fieldDependenciesSet = new Set();

          if (runtimeFieldDefinition?.depends) {
            const rawDepends = runtimeFieldDefinition.depends;
            let tokensArray = [];
            if (typeof rawDepends === "string") {
              tokensArray = rawDepends.split(",").map((tokenString) => tokenString.trim());
            } else if (Array.isArray(rawDepends) || typeof rawDepends === "object") {
              tokensArray = Object.values(rawDepends).map((tokenString) => String(tokenString).trim());
            }
            tokensArray.forEach((tokenString) => {
              if (tokenString) {
                fieldDependenciesSet.add(tokenString);
              }
            });
          }

          if (irFieldRecord?.depends && typeof irFieldRecord.depends === "string") {
            const databaseTokens = irFieldRecord.depends.split(",").map((tokenString) => tokenString.trim());
            databaseTokens.forEach((tokenString) => {
              if (tokenString) {
                fieldDependenciesSet.add(tokenString);
              }
            });
          }

          let relatedDefinition = runtimeFieldDefinition?.related || irFieldRecord?.related || null;
          if (typeof relatedDefinition === "object" && Array.isArray(relatedDefinition)) {
            relatedDefinition = relatedDefinition.join(".");
          }
          if (relatedDefinition && typeof relatedDefinition === "string") {
            const relatedTokens = relatedDefinition.split(".").map((tokenString) => tokenString.trim());
            relatedTokens.forEach((tokenString) => {
              if (tokenString) {
                fieldDependenciesSet.add(tokenString);
              }
            });
          }

          fieldDependenciesSet.forEach((depFieldName) => {
            if (depFieldName !== candidateFieldName) {
              const rootFieldName = depFieldName.includes(".") ? depFieldName.split(".")[0].trim() : depFieldName;
              const leafFieldName = depFieldName.includes(".") ? depFieldName.split(".").pop().trim() : depFieldName;
              
              if (!forwardTriggersMap.has(depFieldName)) {
                forwardTriggersMap.set(depFieldName, new Set());
              }
              forwardTriggersMap.get(depFieldName).add(candidateFieldName);

              if (rootFieldName && !forwardTriggersMap.has(rootFieldName)) {
                forwardTriggersMap.set(rootFieldName, new Set());
              }
              if (rootFieldName) {
                forwardTriggersMap.get(rootFieldName).add(candidateFieldName);
              }

              if (leafFieldName && !forwardTriggersMap.has(leafFieldName)) {
                forwardTriggersMap.set(leafFieldName, new Set());
              }
              if (leafFieldName) {
                forwardTriggersMap.get(leafFieldName).add(candidateFieldName);
              }
            }
          });
        });

        visitedFieldNamesSet = new Set([targetFieldName]);
        stagedLevelItems = [];

        const level1FieldsSet = forwardTriggersMap.get(targetFieldName) || new Set();
        const level1Array = Array.from(level1FieldsSet);
        level1Array.forEach((fieldName) => {
          if (!visitedFieldNamesSet.has(fieldName)) {
            visitedFieldNamesSet.add(fieldName);
            stagedLevelItems.push({
              fieldName: fieldName,
              executionLevel: 1,
              triggeredByField: targetFieldName,
              cascadePhaseName: "NIVEL 1 - DISPARO DIRECTO"
            });
          }
        });

        const level2CandidatesSet = new Set();
        level1Array.forEach((parentFieldName) => {
          const childTargetsSet = forwardTriggersMap.get(parentFieldName) || new Set();
          childTargetsSet.forEach((childFieldName) => {
            if (!visitedFieldNamesSet.has(childFieldName)) {
              visitedFieldNamesSet.add(childFieldName);
              stagedLevelItems.push({
                fieldName: childFieldName,
                executionLevel: 2,
                triggeredByField: parentFieldName,
                cascadePhaseName: `NIVEL 2 - CASCADA POR [${parentFieldName}]`
              });
              level2CandidatesSet.add(childFieldName);
            }
          });
        });

        level2CandidatesSet.forEach((parentFieldName) => {
          const childTargetsSet = forwardTriggersMap.get(parentFieldName) || new Set();
          childTargetsSet.forEach((childFieldName) => {
            if (!visitedFieldNamesSet.has(childFieldName)) {
              visitedFieldNamesSet.add(childFieldName);
              stagedLevelItems.push({
                fieldName: childFieldName,
                executionLevel: 3,
                triggeredByField: parentFieldName,
                cascadePhaseName: `NIVEL 3 - CASCADA PROFUNDA POR [${parentFieldName}]`
              });
            }
          });
        });

        const allStagedModuleNames = new Set();
        stagedLevelItems.forEach((stagedItem) => {
          const fieldRecord = irModelFieldsByNameMap.get(stagedItem.fieldName);
          if (fieldRecord?.modules) {
            fieldRecord.modules.split(",").map((tokenPiece) => tokenPiece.trim()).filter(Boolean).forEach((moduleToken) => {
              allStagedModuleNames.add(moduleToken);
            });
          }
        });
        await resolveModulesMetadataBatch(Array.from(allStagedModuleNames));

        let sequentialExecutionCounter = 1;
        downstreamComputeFieldsList = await Promise.all(
          stagedLevelItems.map(async (stagedItem) => {
            const fieldName = stagedItem.fieldName;
            const irFieldRecord = irModelFieldsByNameMap.get(fieldName);
            const runtimeFieldDefinition = runtimeFieldsDictionary ? runtimeFieldsDictionary[fieldName] : null;

            const resolvedComputeMethodName = irFieldRecord?.compute || `_compute_${fieldName}`;
            const fieldDescription = irFieldRecord?.field_description || runtimeFieldDefinition?.string || fieldName;
            const technicalType = runtimeFieldDefinition?.type || irFieldRecord?.ttype || "char";
            const isStoredInDatabase = Boolean(runtimeFieldDefinition?.store ?? irFieldRecord?.store);
            const isReadonly = Boolean(runtimeFieldDefinition?.readonly ?? irFieldRecord?.readonly);
            const relationTargetModel = runtimeFieldDefinition?.relation || irFieldRecord?.relation || null;

            let declaredDependsTokens = [];
            if (runtimeFieldDefinition?.depends) {
              const rawDepends = runtimeFieldDefinition.depends;
              if (typeof rawDepends === "string") {
                declaredDependsTokens = rawDepends.split(",").map((tokenString) => tokenString.trim());
              } else if (Array.isArray(rawDepends) || typeof rawDepends === "object") {
                declaredDependsTokens = Object.values(rawDepends).map((tokenString) => String(tokenString).trim());
              }
            } else if (irFieldRecord?.depends) {
              declaredDependsTokens = irFieldRecord.depends.split(",").map((tokenString) => tokenString.trim());
            } else {
              declaredDependsTokens = [stagedItem.triggeredByField];
            }

            let fieldDirectModules = irFieldRecord?.modules
              ? irFieldRecord.modules.split(",").map((tokenString) => tokenString.trim()).filter(Boolean)
              : [];
            if (fieldDirectModules.length === 0) {
              fieldDirectModules = [modelDomainPrefix || "base"];
            }

            const moduleTokens = Array.from(new Set(fieldDirectModules));

            const inheritanceModuleChain = moduleTokens.map((moduleTechnicalName) => {
              const moduleMetadata = moduleMetadataCacheMap.get(moduleTechnicalName) || {
                moduleName: moduleTechnicalName,
                category: "CUSTOM",
                author: "Desconocido",
                license: "No especificada"
              };
              return {
                moduleName: moduleTechnicalName,
                category: moduleMetadata.category,
                author: moduleMetadata.author,
                license: moduleMetadata.license,
                relativeRepositoryPath: determineRelativeRepositoryPath(moduleTechnicalName, effectiveModel, "model", moduleMetadata.category)
              };
            });

            const primaryModule = moduleTokens[0] || "base";
            const primaryMetadata = inheritanceModuleChain[0] || { category: "CUSTOM", author: "Desconocido", license: "No especificada" };
            const latestModule = moduleTokens[moduleTokens.length - 1] || primaryModule;
            const latestMetadata = inheritanceModuleChain[inheritanceModuleChain.length - 1] || primaryMetadata;
            const effectiveCategory = primaryMetadata.category;
            const hasEnterpriseOverride = inheritanceModuleChain.some((chainItem) => chainItem.category === "ENTERPRISE");
            const hasCustomOverride = inheritanceModuleChain.some((chainItem) => chainItem.category === "CUSTOM" || chainItem.category === "STUDIO");

            const assignedExecutionOrder = sequentialExecutionCounter;
            sequentialExecutionCounter += 1;

            const formattedDependsArguments = declaredDependsTokens.map((depToken) => `'${depToken}'`).join(', ');
            let dynamicPythonCode = "";
            const rawComputePayload = irFieldRecord?.compute || runtimeFieldDefinition?.compute || "";
            const isComputeFieldLiteralCode = typeof rawComputePayload === "string" && (rawComputePayload.includes("\n") || rawComputePayload.includes("for ") || rawComputePayload.includes("self"));

            if (isComputeFieldLiteralCode) {
              dynamicPythonCode = rawComputePayload;
            } else if (runtimeFieldDefinition?.related || irFieldRecord?.related) {
              const relatedPathString = runtimeFieldDefinition?.related || irFieldRecord?.related;
              dynamicPythonCode = `${fieldName} = fields.${technicalType}(string='${fieldDescription}', related='${relatedPathString}', store=${isStoredInDatabase})`;
            }

            return {
              fieldName: fieldName,
              fieldDescription: fieldDescription,
              technicalType: technicalType,
              relationTargetModel: relationTargetModel,
              computeMethodName: resolvedComputeMethodName,
              hasExplicitCompute: Boolean(irFieldRecord?.compute || runtimeFieldDefinition?.compute),
              isRelatedField: Boolean(runtimeFieldDefinition?.related || irFieldRecord?.related),
              relatedDefinition: runtimeFieldDefinition?.related || irFieldRecord?.related || null,
              dependsFieldList: declaredDependsTokens,
              dependsRawString: declaredDependsTokens.join(", "),
              isStoredInDatabase: isStoredInDatabase,
              isReadonly: isReadonly,
              declaringModules: moduleTokens,
              primaryOriginModule: primaryModule,
              latestOverridingModule: latestModule,
              editionCategory: effectiveCategory,
              authorName: latestMetadata.author,
              licenseType: latestMetadata.license,
              inheritanceModuleChain: inheritanceModuleChain,
              hasEnterpriseOverride: hasEnterpriseOverride,
              hasCustomOverride: hasCustomOverride,
              relativeSourceCodePath: latestMetadata.relativeRepositoryPath || determineRelativeRepositoryPath(primaryModule, effectiveModel, "model", primaryMetadata.category),
              executionOrder: assignedExecutionOrder,
              executionLevel: stagedItem.executionLevel,
              triggeredByField: stagedItem.triggeredByField,
              cascadePhaseName: stagedItem.cascadePhaseName,
              pythonCodeImplementation: dynamicPythonCode
            };
          })
        );
      } catch (downstreamQueryError) {
        downstreamComputeFieldsList = [];
        stagedLevelItems = [];
      }

      crossModelDependentFieldsList = [];

      let declaredDependsTokens = [];
      if (targetRuntimeField?.depends) {
        const rawDepends = targetRuntimeField.depends;
        if (typeof rawDepends === "string") {
          declaredDependsTokens = rawDepends.split(",").map((tokenString) => tokenString.trim());
        } else if (Array.isArray(rawDepends) || typeof rawDepends === "object") {
          declaredDependsTokens = Object.values(rawDepends).map((tokenString) => String(tokenString).trim());
        }
      } else if (fieldRecordData?.depends) {
        declaredDependsTokens = fieldRecordData.depends.split(",").map((tokenString) => tokenString.trim());
      }

      const resolvedRelatedDefinition = targetRuntimeField?.related || fieldRecordData.related || null;
      const resolvedComputeMethodName = fieldRecordData.compute || targetRuntimeField?.compute || (declaredDependsTokens.length > 0 ? `_compute_${targetFieldName}` : null);

      return {
        fieldFound: true,
        fieldName: fullIrModelFieldRecord.name || fieldRecordData.name || targetFieldName,
        fieldDescriptionLabel: fullIrModelFieldRecord.field_description || fieldRecordData.field_description || targetRuntimeField?.string || targetFieldName,
        technicalType: fullIrModelFieldRecord.ttype || fieldRecordData.ttype || targetRuntimeField?.type || "char",
        modelName: effectiveModel,
        serverVersion: cachedSessionDetails?.server_version || null,
        relationTargetModel: fullIrModelFieldRecord.relation || fieldRecordData.relation || targetRuntimeField?.relation || null,
        relationTargetField: fullIrModelFieldRecord.relation_field || fieldRecordData.relation_field || null,
        isRequiredAttribute: Boolean(targetRuntimeField?.required ?? fullIrModelFieldRecord.required ?? fieldRecordData.required),
        isReadonlyAttribute: Boolean(targetRuntimeField?.readonly ?? fullIrModelFieldRecord.readonly ?? fieldRecordData.readonly),
        isStoredInDatabase: Boolean(targetRuntimeField?.store ?? fullIrModelFieldRecord.store ?? fieldRecordData.store),
        isCopiedOnDuplicate: Boolean(fullIrModelFieldRecord.copied ?? fieldRecordData.copied),
        isIndexed: Boolean(fullIrModelFieldRecord.index ?? fieldRecordData.index),
        relatedFieldDefinition: resolvedRelatedDefinition,
        dependsFieldList: declaredDependsTokens,
        computeMethodName: resolvedComputeMethodName,
        helpDocumentationText: fullIrModelFieldRecord.help || fieldRecordData.help || "",
        domainFilterDefinition: fullIrModelFieldRecord.domain || fieldRecordData.domain || "",
        onDeleteBehavior: fullIrModelFieldRecord.on_delete || fieldRecordData.ondelete || "",
        primaryOriginModule: primaryOriginModuleName,
        allDeclaringModules: declaringModuleList,
        editionCategory: detectedCategory,
        primaryOriginModuleAuthor: primaryOriginMetadata.author,
        primaryOriginModuleLicense: primaryOriginMetadata.license,
        relativeSourceCodePath: relativeSourcePath,
        inheritanceModuleChain: inspectedFieldModuleChain,
        hasEnterpriseOverride: hasEnterpriseOverride,
        hasCustomOverride: hasCustomOverride,
        isCustomOrStudio: detectedCategory === "STUDIO" || targetFieldName.startsWith("x_"),
        activeRecordCurrentValue: activeRecordCurrentValue,
        selectionOptions: resolvedSelectionOptions,
        rawTableAttributesList: rawTableAttributesList,
        downstreamComputeFieldsList: downstreamComputeFieldsList,
        causalImpactRoute: {
          sourceFieldName: targetFieldName,
          sourceFieldDescription: fullIrModelFieldRecord.field_description || targetFieldName,
          level1Fields: stagedLevelItems.filter((itemRecord) => itemRecord.executionLevel === 1).map((itemRecord) => itemRecord.fieldName),
          level2Fields: stagedLevelItems.filter((itemRecord) => itemRecord.executionLevel === 2).map((itemRecord) => itemRecord.fieldName),
          level3Fields: stagedLevelItems.filter((itemRecord) => itemRecord.executionLevel === 3).map((itemRecord) => itemRecord.fieldName),
          crossModelFields: []
        }
      };
    } catch (fieldDeepInspectionError) {
      return {
        fieldFound: false,
        inspectionError: fieldDeepInspectionError.message
      };
    }
  }

  async function queryMenuRecordSafely(domainFilter) {
    const normalizedDomain = Array.isArray(domainFilter) && Array.isArray(domainFilter[0]) && Array.isArray(domainFilter[0][0])
      ? domainFilter[0]
      : (Array.isArray(domainFilter) ? domainFilter : []);
    try {
      const primaryResults = await executeJsonRpcCall(
        "ir.ui.menu",
        "search_read",
        [normalizedDomain],
        { fields: ["id", "name", "parent_id", "action", "sequence", "display_name"], limit: 1 }
      );
      if (primaryResults && primaryResults.length > 0) {
        return primaryResults[0];
      }
    } catch (primaryQueryError) {
      try {
        const minimalResults = await executeJsonRpcCall(
          "ir.ui.menu",
          "search_read",
          [normalizedDomain],
          { fields: ["id", "name", "action"], limit: 1 }
        );
        if (minimalResults && minimalResults.length > 0) {
          return minimalResults[0];
        }
      } catch (minimalQueryError) {
        return null;
      }
    }
    return null;
  }

  async function inspectActiveMenuHierarchy(targetMenuIdentifier, targetActionIdentifier, targetModelFallback, targetMenuXmlId, targetMenuLabel) {
    let resolvedMenuRecord = null;
    let resolvedActionRecord = null;
    let breadcrumbChain = [];
    let detectedMenuId = targetMenuIdentifier;

    try {
      const activeOwlServices = getActiveOwlServices();
      if (activeOwlServices?.menu) {
        const allLoadedMenus = typeof activeOwlServices.menu.getAll === "function" 
          ? activeOwlServices.menu.getAll() 
          : [];

        if (Array.isArray(allLoadedMenus) && allLoadedMenus.length > 0) {
          let matchedOwlMenu = null;

          if (detectedMenuId) {
            const numericMenuId = Number(detectedMenuId);
            matchedOwlMenu = allLoadedMenus.find((menuItem) => menuItem.id === numericMenuId);
          }

          if (!matchedOwlMenu && targetMenuXmlId) {
            matchedOwlMenu = allLoadedMenus.find((menuItem) => menuItem.xmlid === targetMenuXmlId);
          }

          if (!matchedOwlMenu && targetActionIdentifier) {
            const numericActionId = Number(targetActionIdentifier);
            matchedOwlMenu = allLoadedMenus.find((menuItem) => {
              return menuItem.actionID === numericActionId || 
                (typeof menuItem.action === "string" && menuItem.action.endsWith(`,${numericActionId}`));
            });
          }

          if (!matchedOwlMenu && targetMenuLabel) {
            matchedOwlMenu = allLoadedMenus.find((menuItem) => {
              return menuItem.name === targetMenuLabel || menuItem.displayName === targetMenuLabel;
            });
          }

          if (!matchedOwlMenu && targetModelFallback) {
            matchedOwlMenu = allLoadedMenus.find((menuItem) => {
              return (typeof menuItem.action === "string" && menuItem.action.includes(targetModelFallback)) ||
                (menuItem.resModel === targetModelFallback);
            });
          }

          if (!matchedOwlMenu && typeof activeOwlServices.menu.getCurrentApp === "function") {
            matchedOwlMenu = activeOwlServices.menu.getCurrentApp();
          }

          if (matchedOwlMenu) {
            let traversalCursor = matchedOwlMenu;
            const visitedIdentifiers = new Set();
            while (traversalCursor && !visitedIdentifiers.has(traversalCursor.id)) {
              visitedIdentifiers.add(traversalCursor.id);
              breadcrumbChain.unshift({
                id: traversalCursor.id,
                name: traversalCursor.name,
                displayName: traversalCursor.displayName || traversalCursor.name
              });

              const parentIdentifier = Array.isArray(traversalCursor.parent_id) 
                ? traversalCursor.parent_id[0] 
                : traversalCursor.parent_id;

              if (parentIdentifier && parentIdentifier > 0) {
                traversalCursor = allLoadedMenus.find((menuItem) => menuItem.id === parentIdentifier);
              } else {
                traversalCursor = null;
              }
            }

            const menuXmlIdentifier = matchedOwlMenu.xmlid || "no_xml_id";
            let declaringModuleName = "custom";
            if (menuXmlIdentifier.includes(".")) {
              declaringModuleName = menuXmlIdentifier.split(".")[0];
            }

            const moduleMetadata = await resolveModuleMetadataFromDatabase(declaringModuleName);
            const resolvedActionIdentifier = matchedOwlMenu.actionID || 
              (typeof matchedOwlMenu.action === "string" && matchedOwlMenu.action.includes(",") ? matchedOwlMenu.action.split(",")[1] : null);

            let actionDetailsObject = null;
            if (resolvedActionIdentifier) {
              try {
                const numericActionId = Number(resolvedActionIdentifier);
                if (!isNaN(numericActionId)) {
                  const actionRecords = await executeJsonRpcCall(
                    "ir.actions.act_window",
                    "search_read",
                    [[["id", "=", numericActionId]]],
                    {
                      fields: ["id", "name", "res_model", "view_mode", "domain", "context", "search_view_id", "target"],
                      limit: 1
                    }
                  );
                  if (Array.isArray(actionRecords) && actionRecords.length > 0) {
                    const actionRecord = actionRecords[0];
                    actionDetailsObject = {
                      id: actionRecord.id,
                      actionId: actionRecord.id,
                      name: actionRecord.name,
                      actionName: actionRecord.name,
                      resModel: actionRecord.res_model,
                      viewMode: actionRecord.view_mode,
                      domainFilter: actionRecord.domain || "",
                      domainExpression: actionRecord.domain || "",
                      contextDictionary: actionRecord.context || "",
                      contextExpression: actionRecord.context || "",
                      targetMode: actionRecord.target || "current",
                      targetWindow: actionRecord.target || "current"
                    };
                  }
                }
              } catch (actionFetchError) {
                actionDetailsObject = null;
              }
            }

            return {
              menuId: matchedOwlMenu.id,
              menuIdentifier: matchedOwlMenu.id,
              name: matchedOwlMenu.name,
              menuLabelName: matchedOwlMenu.name,
              displayName: matchedOwlMenu.displayName || matchedOwlMenu.name,
              sequence: matchedOwlMenu.sequence || 10,
              moduleName: declaringModuleName,
              menuOriginModule: declaringModuleName,
              moduleAuthor: moduleMetadata.author,
              moduleLicense: moduleMetadata.license,
              editionCategory: moduleMetadata.category,
              menuEditionCategory: moduleMetadata.category,
              xmlIdentifier: menuXmlIdentifier,
              menuXmlIdentifier: menuXmlIdentifier,
              relativeRepositoryPath: determineRelativeRepositoryPath(declaringModuleName, targetModelFallback, "view", moduleMetadata.category),
              breadcrumbTrail: breadcrumbChain,
              breadcrumbChain: breadcrumbChain,
              actionDetails: actionDetailsObject
            };
          }
        }
      }

      if (!detectedMenuId && targetMenuXmlId) {
        try {
          const xmlIdParts = targetMenuXmlId.split(".");
          if (xmlIdParts.length === 2) {
            const xmlRecords = await executeJsonRpcCall(
              "ir.model.data",
              "search_read",
              [[["model", "=", "ir.ui.menu"], ["module", "=", xmlIdParts[0]], ["name", "=", xmlIdParts[1]]]],
              { fields: ["res_id"], limit: 1 }
            );
            if (xmlRecords && xmlRecords.length > 0) {
              detectedMenuId = xmlRecords[0].res_id;
            }
          }
        } catch (xmlLookupError) {
        }
      }

      if (!detectedMenuId && targetMenuLabel) {
        resolvedMenuRecord = await queryMenuRecordSafely([["name", "=", targetMenuLabel]]);
        if (resolvedMenuRecord) {
          detectedMenuId = resolvedMenuRecord.id;
        }
      }

      if (!detectedMenuId && targetActionIdentifier) {
        const numericActionId = Number(targetActionIdentifier);
        if (!isNaN(numericActionId)) {
          resolvedMenuRecord = await queryMenuRecordSafely([["action", "ilike", `ir.actions.act_window,${numericActionId}`]]);
          if (resolvedMenuRecord) {
            detectedMenuId = resolvedMenuRecord.id;
          }
        }
      }

      if (!detectedMenuId && targetModelFallback) {
        try {
          const matchingWindowActions = await executeJsonRpcCall(
            "ir.actions.act_window",
            "search_read",
            [[["res_model", "=", targetModelFallback]]],
            { fields: ["id"], limit: 1 }
          );
          if (matchingWindowActions && matchingWindowActions.length > 0) {
            resolvedMenuRecord = await queryMenuRecordSafely([["action", "ilike", `ir.actions.act_window,${matchingWindowActions[0].id}`]]);
            if (resolvedMenuRecord) {
              detectedMenuId = resolvedMenuRecord.id;
            }
          }
        } catch (modelMenuSearchError) {
        }
      }

      if (detectedMenuId && !resolvedMenuRecord) {
        const numericId = Number(detectedMenuId);
        if (!isNaN(numericId)) {
          resolvedMenuRecord = await queryMenuRecordSafely([["id", "=", numericId]]);
        }
      }

      if (resolvedMenuRecord) {
        let currentMenuCursor = resolvedMenuRecord;
        const visitedIds = new Set();
        while (currentMenuCursor && !visitedIds.has(currentMenuCursor.id)) {
          visitedIds.add(currentMenuCursor.id);
          breadcrumbChain.unshift({
            id: currentMenuCursor.id,
            name: currentMenuCursor.name,
            displayName: currentMenuCursor.display_name || currentMenuCursor.name
          });

          if (currentMenuCursor.parent_id) {
            const parentIdentifier = Array.isArray(currentMenuCursor.parent_id) ? currentMenuCursor.parent_id[0] : currentMenuCursor.parent_id;
            currentMenuCursor = await queryMenuRecordSafely([[["id", "=", parentIdentifier]]]);
          } else {
            currentMenuCursor = null;
          }
        }

        let resolvedActionId = targetActionIdentifier;
        if (!resolvedActionId && resolvedMenuRecord.action) {
          const actionString = String(resolvedMenuRecord.action);
          resolvedActionId = actionString.includes(",") ? actionString.split(",")[1] : actionString;
        }

        if (resolvedActionId) {
          try {
            const numericActionId = Number(resolvedActionId);
            if (!isNaN(numericActionId)) {
              const actionRecords = await executeJsonRpcCall(
                "ir.actions.act_window",
                "search_read",
                [[["id", "=", numericActionId]]],
                {
                  fields: ["id", "name", "res_model", "view_mode", "domain", "context", "search_view_id", "target"],
                  limit: 1
                }
              );
              if (actionRecords && actionRecords.length > 0) {
                resolvedActionRecord = actionRecords[0];
              }
            }
          } catch (actionQueryError) {
            resolvedActionRecord = null;
          }
        }

        let menuXmlIdentifier = "no_xml_id";
        let declaringModuleName = "custom";
        try {
          const modelDataRecords = await executeJsonRpcCall(
            "ir.model.data",
            "search_read",
            [[["model", "=", "ir.ui.menu"], ["res_id", "=", resolvedMenuRecord.id]]],
            { fields: ["module", "name"], limit: 1 }
          );
          if (modelDataRecords && modelDataRecords.length > 0) {
            declaringModuleName = modelDataRecords[0].module;
            menuXmlIdentifier = `${modelDataRecords[0].module}.${modelDataRecords[0].name}`;
          }
        } catch (menuXmlError) {
        }

        const moduleMetadata = await resolveModuleMetadataFromDatabase(declaringModuleName);

        return {
          menuId: resolvedMenuRecord.id,
          menuIdentifier: resolvedMenuRecord.id,
          name: resolvedMenuRecord.name,
          menuLabelName: resolvedMenuRecord.name,
          displayName: resolvedMenuRecord.display_name || resolvedMenuRecord.name,
          sequence: resolvedMenuRecord.sequence || 10,
          moduleName: declaringModuleName,
          menuOriginModule: declaringModuleName,
          moduleAuthor: moduleMetadata.author,
          moduleLicense: moduleMetadata.license,
          editionCategory: moduleMetadata.category,
          menuEditionCategory: moduleMetadata.category,
          xmlIdentifier: menuXmlIdentifier,
          menuXmlIdentifier: menuXmlIdentifier,
          relativeRepositoryPath: determineRelativeRepositoryPath(declaringModuleName, targetModelFallback, "view", moduleMetadata.category),
          breadcrumbTrail: breadcrumbChain,
          breadcrumbChain: breadcrumbChain,
          actionDetails: resolvedActionRecord ? {
            id: resolvedActionRecord.id,
            actionId: resolvedActionRecord.id,
            name: resolvedActionRecord.name,
            actionName: resolvedActionRecord.name,
            resModel: resolvedActionRecord.res_model,
            viewMode: resolvedActionRecord.view_mode,
            domainFilter: resolvedActionRecord.domain || "",
            domainExpression: resolvedActionRecord.domain || "",
            contextDictionary: resolvedActionRecord.context || "",
            contextExpression: resolvedActionRecord.context || "",
            targetMode: resolvedActionRecord.target || "current",
            targetWindow: resolvedActionRecord.target || "current"
          } : null
        };
      }

      return {
        hasMenuData: false,
        errorMessage: "No se encontro ningun menu asociado a la pantalla actual."
      };
    } catch (unexpectedMenuError) {
      return {
        hasMenuData: false,
        errorMessage: unexpectedMenuError?.message || "Error al inspeccionar menu activo",
        inspectionError: unexpectedMenuError?.message || "Error al inspeccionar menu activo"
      };
    }
  }

  async function searchAvailableModels(modelSearchQuery) {
    try {
      const searchDomain = [];
      if (modelSearchQuery) {
        searchDomain.push(["model", "ilike", modelSearchQuery]);
      }
      const matchingModels = await executeJsonRpcCall(
        "ir.model",
        "search_read",
        [searchDomain],
        { fields: ["model", "name", "modules"], order: "model asc" }
      );
      return matchingModels;
    } catch (modelQueryException) {
      return [];
    }
  }

  async function searchModelFields(targetModelName, fieldSearchQuery) {
    try {
      const searchDomain = [["model", "=", targetModelName]];
      if (fieldSearchQuery) {
        searchDomain.push(["name", "ilike", fieldSearchQuery]);
      }
      const matchingFields = await executeJsonRpcCall(
        "ir.model.fields",
        "search_read",
        [searchDomain],
        { fields: ["name", "field_description", "ttype", "store"], order: "name asc" }
      );
      return matchingFields;
    } catch (fieldsQueryException) {
      return [];
    }
  }

  function toggleOdooDebugMode(targetDebugLevel) {
    const currentUrlObject = new URL(window.location.href);
    if (!targetDebugLevel || targetDebugLevel === "disabled") {
      currentUrlObject.searchParams.delete("debug");
    } else {
      currentUrlObject.searchParams.set("debug", targetDebugLevel);
    }
    window.location.href = currentUrlObject.toString();
  }

  const cachedModelFieldsMap = new Map();

  async function inspectActiveRecordFullData(targetModelName, targetRecordId) {
    const domRecordSnapshot = inspectDomForActiveRecord();
    let effectiveModel = targetModelName || domRecordSnapshot.modelName;
    let effectiveRecordId = targetRecordId ? Number(targetRecordId) : domRecordSnapshot.recordId;

    if (!effectiveModel) {
      const environmentSnapshot = await detectActiveOdooEnvironment();
      effectiveModel = effectiveModel || environmentSnapshot?.activeModelName;
      if (domRecordSnapshot.viewType === "form" || !domRecordSnapshot.viewType) {
        effectiveRecordId = effectiveRecordId || (environmentSnapshot?.activeRecordId ? Number(environmentSnapshot.activeRecordId) : null) || (environmentSnapshot?.activeRecordIdentifier ? Number(environmentSnapshot.activeRecordIdentifier) : null);
      }
    }

    if (!effectiveRecordId && (!domRecordSnapshot.viewType || domRecordSnapshot.viewType === "form") && window.location.pathname.includes("/odoo/")) {
      const fallbackMatches = window.location.pathname.match(/\/odoo\/(?:.+?\/)?(\d+)(?:[/?#]|$)/);
      if (fallbackMatches && fallbackMatches[1]) {
        const parsedCandidate = Number(fallbackMatches[1]);
        if (!isNaN(parsedCandidate) && parsedCandidate > 0) {
          effectiveRecordId = parsedCandidate;
        }
      }
    }

    if (!effectiveModel && window.location.pathname.startsWith("/odoo/")) {
      const pathSegments = window.location.pathname.split("/").filter(Boolean);
      if (pathSegments.length >= 2) {
        const actionPathSlug = pathSegments[1];
        try {
          const matchingWindowActions = await executeJsonRpcCall(
            "ir.actions.act_window",
            "search_read",
            [[["path", "=", actionPathSlug]]],
            { fields: ["res_model"], limit: 1 }
          );
          if (matchingWindowActions && matchingWindowActions.length > 0 && matchingWindowActions[0].res_model) {
            effectiveModel = matchingWindowActions[0].res_model;
          }
        } catch (actionPathResolutionError) {
        }

        if (!effectiveModel && actionPathSlug.startsWith("action-")) {
          const numericActionIdentifier = Number(actionPathSlug.replace("action-", ""));
          if (!isNaN(numericActionIdentifier)) {
            try {
              const directWindowActions = await executeJsonRpcCall(
                "ir.actions.act_window",
                "search_read",
                [[["id", "=", numericActionIdentifier]]],
                { fields: ["res_model"], limit: 1 }
              );
              if (directWindowActions && directWindowActions.length > 0 && directWindowActions[0].res_model) {
                effectiveModel = directWindowActions[0].res_model;
              }
            } catch (directActionResolutionError) {
            }
          }
        }

        if (!effectiveModel) {
          try {
            const matchingModelDefinitions = await executeJsonRpcCall(
              "ir.model",
              "search_read",
              [[["model", "=", actionPathSlug]]],
              { fields: ["model"], limit: 1 }
            );
            if (matchingModelDefinitions && matchingModelDefinitions.length > 0) {
              effectiveModel = matchingModelDefinitions[0].model;
            }
          } catch (modelDefinitionResolutionError) {
            effectiveModel = null;
          }
        }
      }
    }

    if (!effectiveModel) {
      return {
        recordFound: false,
        errorMessage: "No se detecto ningun modelo activo en la pantalla."
      };
    }

    let fieldsSpecification = cachedModelFieldsMap.get(effectiveModel) || null;
    if (!fieldsSpecification || Object.keys(fieldsSpecification).length === 0) {
      const activeOwlServices = getActiveOwlServices();
      const currentController = activeOwlServices?.action?.currentController;
      const owlFieldsCandidate = currentController?.model?.root?.fields
        || currentController?.model?.config?.fields
        || currentController?.fields
        || currentController?.props?.fields;
      if (owlFieldsCandidate && typeof owlFieldsCandidate === "object" && Object.keys(owlFieldsCandidate).length > 0) {
        const sanitizedFieldsMap = {};
        for (const [candidateFieldName, candidateFieldEntry] of Object.entries(owlFieldsCandidate)) {
          if (!candidateFieldEntry || typeof candidateFieldEntry !== "object") {
            continue;
          }
          sanitizedFieldsMap[candidateFieldName] = {
            type: candidateFieldEntry.type || "char",
            string: candidateFieldEntry.string || candidateFieldEntry.label || candidateFieldName,
            relation: candidateFieldEntry.relation || null,
            relation_field: candidateFieldEntry.relation_field || null,
            store: candidateFieldEntry.store !== false,
            readonly: Boolean(candidateFieldEntry.readonly),
            required: Boolean(candidateFieldEntry.required),
            help: typeof candidateFieldEntry.help === "string" ? candidateFieldEntry.help : "",
            domain: typeof candidateFieldEntry.domain === "string" ? candidateFieldEntry.domain : (Array.isArray(candidateFieldEntry.domain) ? JSON.stringify(candidateFieldEntry.domain) : ""),
            selection: Array.isArray(candidateFieldEntry.selection) ? candidateFieldEntry.selection : null
          };
        }
        fieldsSpecification = sanitizedFieldsMap;
        cachedModelFieldsMap.set(effectiveModel, fieldsSpecification);
      }
    }

    if (!fieldsSpecification || Object.keys(fieldsSpecification).length === 0) {
      try {
        const timeoutPromise = new Promise((resolveTimeout) => setTimeout(() => resolveTimeout({}), 1800));
        const fieldsGetPromise = executeJsonRpcCall(
          effectiveModel,
          "fields_get",
          [],
          {
            attributes: [
              "type",
              "string",
              "domain",
              "relation",
              "relation_field",
              "store",
              "readonly",
              "required",
              "help",
              "selection",
              "depends"
            ]
          }
        );
        fieldsSpecification = await Promise.race([fieldsGetPromise, timeoutPromise]);
        if (fieldsSpecification && typeof fieldsSpecification === "object" && Object.keys(fieldsSpecification).length > 0) {
          cachedModelFieldsMap.set(effectiveModel, fieldsSpecification);
        }
      } catch (fieldsGetException) {
        fieldsSpecification = {};
      }
    }

    let activeRecordValues = {};
    if (domRecordSnapshot && domRecordSnapshot.liveData) {
      for (const fieldKeyName of Object.keys(domRecordSnapshot.liveData)) {
        let liveFieldValue = domRecordSnapshot.liveData[fieldKeyName];
        if (liveFieldValue && typeof liveFieldValue === "object") {
          if (liveFieldValue.id !== undefined && (liveFieldValue.display_name !== undefined || liveFieldValue.name !== undefined)) {
            liveFieldValue = [liveFieldValue.id, liveFieldValue.display_name || liveFieldValue.name];
          } else if (liveFieldValue.records && Array.isArray(liveFieldValue.records)) {
            liveFieldValue = liveFieldValue.records.map((childRecordItem) => {
              return childRecordItem.resId || childRecordItem.id;
            }).filter((childRecordIdentifier) => Boolean(childRecordIdentifier));
          } else if (liveFieldValue.resIds && Array.isArray(liveFieldValue.resIds)) {
            liveFieldValue = liveFieldValue.resIds;
          } else if (liveFieldValue.currentIds && Array.isArray(liveFieldValue.currentIds)) {
            liveFieldValue = liveFieldValue.currentIds;
          } else if (typeof liveFieldValue.toFormat === "function") {
            liveFieldValue = liveFieldValue.toFormat("yyyy-MM-dd HH:mm:ss");
          }
        }
        activeRecordValues[fieldKeyName] = liveFieldValue;
      }
    }

    let recordMetadata = {
      xmlIdentifier: effectiveRecordId ? `Sin XML ID (Registro transaccional #${effectiveRecordId})` : `Vista Lista (${effectiveModel})`,
      noupdate: false,
      creatorUserName: effectiveRecordId ? "Desconocido" : "—",
      creatorUserId: null,
      createdDate: null,
      lastModifierUserName: effectiveRecordId ? "Desconocido" : "—",
      lastModifierUserId: null,
      lastModifiedDate: null
    };

    if (effectiveRecordId) {
      const allReadableFieldNames = Object.keys(fieldsSpecification || {}).filter((candidateFieldName) => {
        const fieldSpecificationEntry = fieldsSpecification[candidateFieldName];
        return fieldSpecificationEntry && fieldSpecificationEntry.type !== "binary";
      });

      const readPromise = (async () => {
        if (allReadableFieldNames.length === 0) {
          return;
        }
        try {
          const timeoutPromise = new Promise((resolveTimeout) => setTimeout(() => resolveTimeout(null), 3000));
          const directReadPromise = executeJsonRpcCall(
            effectiveModel,
            "read",
            [[effectiveRecordId]],
            { fields: allReadableFieldNames }
          );
          const batchReadResults = await Promise.race([directReadPromise, timeoutPromise]);
          if (batchReadResults && batchReadResults.length > 0) {
            activeRecordValues = Object.assign({}, activeRecordValues, batchReadResults[0]);
          }
        } catch (allFieldsReadException) {
          try {
            const fallbackStoredFieldNames = Object.keys(fieldsSpecification || {}).filter((candidateFieldName) => {
              const fieldSpecificationEntry = fieldsSpecification[candidateFieldName];
              return fieldSpecificationEntry && fieldSpecificationEntry.type !== "binary" && fieldSpecificationEntry.store !== false;
            });
            const directStoredReadPromise = executeJsonRpcCall(
              effectiveModel,
              "read",
              [[effectiveRecordId]],
              { fields: fallbackStoredFieldNames }
            );
            const fallbackReadResults = await directStoredReadPromise;
            if (fallbackReadResults && fallbackReadResults.length > 0) {
              activeRecordValues = Object.assign({}, activeRecordValues, fallbackReadResults[0]);
            }
          } catch (storedReadException) {
          }
        }
      })();

      const externalXmlPromise = (async () => {
        try {
          const timeoutPromise = new Promise((resolveTimeout) => setTimeout(() => resolveTimeout(null), 1200));
          const directXmlPromise = executeJsonRpcCall(
            "ir.model.data",
            "search_read",
            [[["model", "=", effectiveModel], ["res_id", "=", effectiveRecordId]]],
            { fields: ["name", "module", "complete_name", "noupdate"], limit: 1 }
          );
          const externalXmlRecords = await Promise.race([directXmlPromise, timeoutPromise]);
          if (externalXmlRecords && externalXmlRecords.length > 0) {
            recordMetadata.xmlIdentifier = externalXmlRecords[0].complete_name || `${externalXmlRecords[0].module}.${externalXmlRecords[0].name}`;
            recordMetadata.noupdate = Boolean(externalXmlRecords[0].noupdate);
          }
        } catch (xmlLookupException) {
        }
      })();

      await Promise.all([readPromise, externalXmlPromise]);

      if (activeRecordValues.create_uid) {
        recordMetadata.creatorUserId = Array.isArray(activeRecordValues.create_uid) ? activeRecordValues.create_uid[0] : activeRecordValues.create_uid;
        recordMetadata.creatorUserName = Array.isArray(activeRecordValues.create_uid) ? activeRecordValues.create_uid[1] : String(activeRecordValues.create_uid);
      }
      if (activeRecordValues.create_date) {
        recordMetadata.createdDate = activeRecordValues.create_date;
      }
      if (activeRecordValues.write_uid) {
        recordMetadata.lastModifierUserId = Array.isArray(activeRecordValues.write_uid) ? activeRecordValues.write_uid[0] : activeRecordValues.write_uid;
        recordMetadata.lastModifierUserName = Array.isArray(activeRecordValues.write_uid) ? activeRecordValues.write_uid[1] : String(activeRecordValues.write_uid);
      }
      if (activeRecordValues.write_date) {
        recordMetadata.lastModifiedDate = activeRecordValues.write_date;
      }

      const missingUserIdsList = [];
      if (recordMetadata.creatorUserId && (!recordMetadata.creatorUserName || recordMetadata.creatorUserName === String(recordMetadata.creatorUserId))) {
        missingUserIdsList.push(recordMetadata.creatorUserId);
      }
      if (recordMetadata.lastModifierUserId && (!recordMetadata.lastModifierUserName || recordMetadata.lastModifierUserName === String(recordMetadata.lastModifierUserId))) {
        if (!missingUserIdsList.includes(recordMetadata.lastModifierUserId)) {
          missingUserIdsList.push(recordMetadata.lastModifierUserId);
        }
      }

      if (missingUserIdsList.length > 0) {
        try {
          const timeoutPromise = new Promise((resolveTimeout) => setTimeout(() => resolveTimeout([]), 800));
          const directUserPromise = executeJsonRpcCall(
            "res.users",
            "read",
            [missingUserIdsList],
            { fields: ["id", "name", "display_name"] }
          );
          const userRecords = await Promise.race([directUserPromise, timeoutPromise]);
          if (Array.isArray(userRecords)) {
            userRecords.forEach((userRecordItem) => {
              const matchedUserName = userRecordItem.name || userRecordItem.display_name;
              if (userRecordItem.id === recordMetadata.creatorUserId) {
                recordMetadata.creatorUserName = matchedUserName;
              }
              if (userRecordItem.id === recordMetadata.lastModifierUserId) {
                recordMetadata.lastModifierUserName = matchedUserName;
              }
            });
          }
        } catch (userResolutionError) {
        }
      }
    }

    const fieldNamesList = Object.keys(fieldsSpecification || {}).sort();
    const detailedFieldsList = fieldNamesList.map((fieldName) => {
      const fieldDefinition = fieldsSpecification[fieldName] || {};
      const rawCurrentValue = activeRecordValues[fieldName];
      
      let formattedDisplayValue = "";
      let isValueEmpty = false;

      if (rawCurrentValue === null || rawCurrentValue === undefined || rawCurrentValue === false) {
        if (fieldDefinition.type === "boolean") {
          formattedDisplayValue = "False";
        } else {
          formattedDisplayValue = "—";
          isValueEmpty = true;
        }
      } else if (fieldDefinition.type === "boolean") {
        formattedDisplayValue = "True";
      } else if (fieldDefinition.type === "many2one") {
        if (Array.isArray(rawCurrentValue)) {
          formattedDisplayValue = `[${rawCurrentValue[0]}] ${rawCurrentValue[1] || ""}`;
        } else if (typeof rawCurrentValue === "object") {
          formattedDisplayValue = `[${rawCurrentValue.id || ""}] ${rawCurrentValue.display_name || rawCurrentValue.name || ""}`;
        } else {
          formattedDisplayValue = `[${rawCurrentValue}]`;
        }
      } else if ((fieldDefinition.type === "one2many" || fieldDefinition.type === "many2many") && Array.isArray(rawCurrentValue)) {
        formattedDisplayValue = `${rawCurrentValue.length} registro(s) vinculado(s)`;
        if (rawCurrentValue.length === 0) {
          isValueEmpty = true;
        }
      } else if (typeof rawCurrentValue === "number") {
        formattedDisplayValue = String(rawCurrentValue);
      } else if (typeof rawCurrentValue === "object") {
        formattedDisplayValue = JSON.stringify(rawCurrentValue);
      } else {
        formattedDisplayValue = String(rawCurrentValue);
      }

      let domainFormattedString = "";
      const rawFieldDomain = fieldDefinition.domain;
      if (rawFieldDomain) {
        if (typeof rawFieldDomain === "string") {
          domainFormattedString = rawFieldDomain;
        } else {
          try {
            domainFormattedString = JSON.stringify(rawFieldDomain);
          } catch (domainSerializationException) {
            domainFormattedString = String(rawFieldDomain);
          }
        }
      }

      let extractedChildIds = [];
      if (fieldDefinition.type === "one2many" || fieldDefinition.type === "many2many") {
        if (Array.isArray(rawCurrentValue)) {
          extractedChildIds = rawCurrentValue.map((childItem) => {
            return typeof childItem === "object" ? (childItem.id || childItem.resId) : Number(childItem);
          }).filter((numericChildId) => !isNaN(numericChildId) && numericChildId > 0);
        }
      }

      let sanitizedRawValue = rawCurrentValue;
      if (sanitizedRawValue !== null && sanitizedRawValue !== undefined) {
        const rawCurrentValueType = typeof sanitizedRawValue;
        if (rawCurrentValueType === "function" || rawCurrentValueType === "symbol") {
          sanitizedRawValue = null;
        } else if (rawCurrentValueType === "object") {
          if (typeof sanitizedRawValue.toFormat === "function") {
            sanitizedRawValue = sanitizedRawValue.toFormat("yyyy-MM-dd HH:mm:ss");
          } else if (typeof sanitizedRawValue.toISO === "function") {
            sanitizedRawValue = sanitizedRawValue.toISO();
          } else if (sanitizedRawValue instanceof Date) {
            sanitizedRawValue = sanitizedRawValue.toISOString();
          } else if (Array.isArray(sanitizedRawValue)) {
            sanitizedRawValue = sanitizedRawValue.map((childElement) => {
              if (childElement === null || childElement === undefined) {
                return null;
              }
              if (typeof childElement === "object") {
                return childElement.id || childElement.resId || String(childElement);
              }
              return childElement;
            });
          } else if (sanitizedRawValue.id !== undefined && (sanitizedRawValue.display_name !== undefined || sanitizedRawValue.name !== undefined)) {
            sanitizedRawValue = [sanitizedRawValue.id, sanitizedRawValue.display_name || sanitizedRawValue.name];
          } else {
            try {
              sanitizedRawValue = JSON.parse(JSON.stringify(sanitizedRawValue));
            } catch (serializationException) {
              sanitizedRawValue = String(sanitizedRawValue);
            }
          }
        }
      }

      let sanitizedSelectionOptions = null;
      if (Array.isArray(fieldDefinition.selection)) {
        sanitizedSelectionOptions = fieldDefinition.selection.map((optionItem) => {
          if (Array.isArray(optionItem)) {
            return [String(optionItem[0]), String(optionItem[1] || optionItem[0])];
          }
          return [String(optionItem), String(optionItem)];
        });
      }

      const isFieldComputed = Boolean(
        !fieldDefinition.store ||
        fieldDefinition.compute ||
        (Array.isArray(fieldDefinition.depends) && fieldDefinition.depends.length > 0)
      );

      return {
        fieldName: fieldName,
        fieldDescription: fieldDefinition.string || fieldName,
        technicalType: fieldDefinition.type || "char",
        relationModel: fieldDefinition.relation || null,
        relationField: fieldDefinition.relation_field || null,
        domainExpression: domainFormattedString,
        hasDomain: Boolean(domainFormattedString && domainFormattedString !== "[]"),
        isStored: Boolean(fieldDefinition.store),
        isComputed: isFieldComputed,
        isReadonly: Boolean(fieldDefinition.readonly),
        isRequired: Boolean(fieldDefinition.required),
        selectionOptions: sanitizedSelectionOptions,
        helpText: fieldDefinition.help || "",
        rawValue: sanitizedRawValue,
        displayValue: formattedDisplayValue,
        isEmpty: isValueEmpty,
        childRecordIds: extractedChildIds
      };
    });

    const childRelationalModelsList = [];
    const parentRelationalModelsList = [];

    detailedFieldsList.forEach((fieldItem) => {
      if ((fieldItem.technicalType === "one2many" || fieldItem.technicalType === "many2many") && fieldItem.childRecordIds.length > 0) {
        childRelationalModelsList.push({
          fieldName: fieldItem.fieldName,
          fieldDescription: fieldItem.fieldDescription,
          relationModel: fieldItem.relationModel,
          relationType: fieldItem.technicalType,
          recordsCount: fieldItem.childRecordIds.length,
          childRecordIds: fieldItem.childRecordIds
        });
      } else if (fieldItem.technicalType === "many2one" && Array.isArray(fieldItem.rawValue) && fieldItem.rawValue[0]) {
        parentRelationalModelsList.push({
          fieldName: fieldItem.fieldName,
          fieldDescription: fieldItem.fieldDescription,
          relationModel: fieldItem.relationModel,
          relationType: "many2one",
          targetRecordId: fieldItem.rawValue[0],
          displayValue: fieldItem.rawValue[1] || `Registro #${fieldItem.rawValue[0]}`
        });
      }
    });

    return {
      recordFound: true,
      modelName: effectiveModel,
      recordId: effectiveRecordId,
      recordMetadata: recordMetadata,
      fieldsCount: detailedFieldsList.length,
      detailedFieldsList: detailedFieldsList,
      childRelationalModels: childRelationalModelsList,
      parentRelationalModels: parentRelationalModelsList
    };
  }

  async function fetchRelatedModelRecords(relatedModelName, relatedRecordIds, requestedFieldNames) {
    if (!relatedModelName || !relatedRecordIds || relatedRecordIds.length === 0) {
      return {
        columns: [],
        records: []
      };
    }

    const sanitizedRecordIds = relatedRecordIds.map((recordItem) => {
      return typeof recordItem === "object" ? (recordItem.id || recordItem.resId) : Number(recordItem);
    }).filter((numericRecordId) => !isNaN(numericRecordId) && numericRecordId > 0);

    if (sanitizedRecordIds.length === 0) {
      return {
        columns: [],
        records: []
      };
    }

    let childFieldsSpecification = {};
    try {
      childFieldsSpecification = await executeJsonRpcCall(
        relatedModelName,
        "fields_get",
        [],
        { attributes: ["string", "type", "store", "relation"] }
      );
    } catch (childFieldsGetException) {
      childFieldsSpecification = {};
    }

    const priorityCandidateNames = [
      "sequence",
      "name",
      "display_name",
      "product_id",
      "product_template_id",
      "product_uom_qty",
      "qty_delivered",
      "qty_invoiced",
      "quantity",
      "qty_done",
      "product_qty",
      "product_uom",
      "uom_id",
      "price_unit",
      "discount",
      "tax_id",
      "price_subtotal",
      "price_total",
      "price_tax",
      "state",
      "status",
      "order_id",
      "move_id",
      "picking_id",
      "account_id",
      "partner_id",
      "user_id",
      "company_id",
      "currency_id",
      "date",
      "date_order",
      "date_deadline",
      "create_date",
      "write_date"
    ];

    const selectedColumnNames = ["id"];
    for (const priorityCandidate of priorityCandidateNames) {
      if (childFieldsSpecification[priorityCandidate] && !selectedColumnNames.includes(priorityCandidate)) {
        selectedColumnNames.push(priorityCandidate);
      }
    }

    const allChildFieldNames = Object.keys(childFieldsSpecification).sort();
    for (const candidateFieldName of allChildFieldNames) {
      const fieldSpecificationEntry = childFieldsSpecification[candidateFieldName];
      if (!selectedColumnNames.includes(candidateFieldName) && fieldSpecificationEntry && fieldSpecificationEntry.type !== "binary") {
        selectedColumnNames.push(candidateFieldName);
      }
    }

    const finalColumnDefinitions = selectedColumnNames.map((columnFieldName) => {
      const fieldSpec = childFieldsSpecification[columnFieldName] || {};
      return {
        fieldName: columnFieldName,
        label: fieldSpec.string || columnFieldName,
        technicalType: fieldSpec.type || "char",
        relationModel: fieldSpec.relation || null
      };
    });

    let rawChildRecords = [];
    try {
      rawChildRecords = await executeJsonRpcCall(
        relatedModelName,
        "read",
        [sanitizedRecordIds],
        { fields: selectedColumnNames }
      );
    } catch (readAllFieldsException) {
      try {
        const storedColumnNames = selectedColumnNames.filter((candidateColumn) => {
          const spec = childFieldsSpecification[candidateColumn];
          return spec && spec.store !== false;
        });
        rawChildRecords = await executeJsonRpcCall(
          relatedModelName,
          "read",
          [sanitizedRecordIds],
          { fields: storedColumnNames }
        );
      } catch (readStoredException) {
        rawChildRecords = [];
      }
    }

    const formattedChildRecords = (rawChildRecords || []).map((rawRecordRow) => {
      const formattedRow = { id: rawRecordRow.id };
      for (const columnDefinition of finalColumnDefinitions) {
        const rawColumnValue = rawRecordRow[columnDefinition.fieldName];
        let formattedCellText = "";
        if (rawColumnValue === null || rawColumnValue === undefined || rawColumnValue === false) {
          if (columnDefinition.technicalType === "boolean") {
            formattedCellText = "False";
          } else {
            formattedCellText = "—";
          }
        } else if (columnDefinition.technicalType === "boolean") {
          formattedCellText = "True";
        } else if (columnDefinition.technicalType === "many2one" && Array.isArray(rawColumnValue)) {
          formattedCellText = `[${rawColumnValue[0]}] ${rawColumnValue[1] || ""}`;
        } else if ((columnDefinition.technicalType === "one2many" || columnDefinition.technicalType === "many2many") && Array.isArray(rawColumnValue)) {
          formattedCellText = rawColumnValue.length > 0 ? `[${rawColumnValue.join(", ")}]` : "—";
        } else if (typeof rawColumnValue === "number") {
          formattedCellText = String(rawColumnValue);
        } else if (typeof rawColumnValue === "object") {
          formattedCellText = JSON.stringify(rawColumnValue);
        } else {
          formattedCellText = String(rawColumnValue);
        }
        formattedRow[columnDefinition.fieldName] = formattedCellText;
      }
      return formattedRow;
    });

    return {
      columns: finalColumnDefinitions,
      records: formattedChildRecords,
      totalCount: sanitizedRecordIds.length,
      modelName: relatedModelName
    };
  }

  async function fetchModelActionsCatalog(targetModelName) {
    if (!targetModelName) {
      return {
        modelName: "",
        automations: [],
        serverActions: [],
        cronActions: [],
        recordRules: [],
        constraints: []
      };
    }

    const [
      automationOutcome,
      serverActionOutcome,
      cronOutcome,
      ruleOutcome,
      constraintOutcome
    ] = await Promise.allSettled([
      (async () => {
        try {
          const matchingAutomations = await executeJsonRpcCall(
            "base.automation",
            "search_read",
            [[["model_id.model", "=", targetModelName]]],
            { fields: ["id", "name", "trigger", "active"] }
          );
          return Array.isArray(matchingAutomations) ? matchingAutomations : [];
        } catch (automationError) {
          return [];
        }
      })(),
      (async () => {
        try {
          const matchingServerActions = await executeJsonRpcCall(
            "ir.actions.server",
            "search_read",
            [[["model_id.model", "=", targetModelName]]],
            { fields: ["id", "name", "state", "code", "usage"] }
          );
          return Array.isArray(matchingServerActions) ? matchingServerActions : [];
        } catch (serverActionError) {
          return [];
        }
      })(),
      (async () => {
        try {
          let matchingCronActions = [];
          try {
            matchingCronActions = await executeJsonRpcCall(
              "ir.cron",
              "search_read",
              [[["model_id.model", "=", targetModelName]]],
              { fields: ["id", "name", "interval_number", "interval_type", "active", "nextcall"] }
            );
          } catch (cronRelationalError) {
            matchingCronActions = await executeJsonRpcCall(
              "ir.cron",
              "search_read",
              [[["model_name", "=", targetModelName]]],
              { fields: ["id", "name", "interval_number", "interval_type", "active", "nextcall"] }
            );
          }
          return Array.isArray(matchingCronActions) ? matchingCronActions : [];
        } catch (cronError) {
          return [];
        }
      })(),
      (async () => {
        try {
          const matchingRules = await executeJsonRpcCall(
            "ir.rule",
            "search_read",
            [[["model_id.model", "=", targetModelName]]],
            { fields: ["id", "name", "active", "domain_force", "perm_read", "perm_write", "perm_create", "perm_unlink"] }
          );
          return Array.isArray(matchingRules) ? matchingRules : [];
        } catch (ruleError) {
          return [];
        }
      })(),
      (async () => {
        try {
          let matchingConstraints = [];
          try {
            matchingConstraints = await executeJsonRpcCall(
              "ir.model.constraint",
              "search_read",
              [[["model.model", "=", targetModelName]]],
              { fields: ["id", "name", "module", "type", "message"] }
            );
          } catch (constraintModelModelError) {
            matchingConstraints = await executeJsonRpcCall(
              "ir.model.constraint",
              "search_read",
              [[["model", "=", targetModelName]]],
              { fields: ["id", "name", "module", "type", "message"] }
            );
          }
          return Array.isArray(matchingConstraints) ? matchingConstraints : [];
        } catch (constraintError) {
          return [];
        }
      })()
    ]);

    const resolvedAutomations = automationOutcome.status === "fulfilled" ? automationOutcome.value : [];
    const resolvedServerActions = serverActionOutcome.status === "fulfilled" ? serverActionOutcome.value : [];
    const resolvedCronActions = cronOutcome.status === "fulfilled" ? cronOutcome.value : [];
    const resolvedRecordRules = ruleOutcome.status === "fulfilled" ? ruleOutcome.value : [];
    const resolvedConstraints = constraintOutcome.status === "fulfilled" ? constraintOutcome.value : [];

    return {
      modelName: targetModelName,
      automations: resolvedAutomations,
      serverActions: resolvedServerActions,
      cronActions: resolvedCronActions,
      recordRules: resolvedRecordRules,
      constraints: resolvedConstraints
    };
  }

  async function executeDirectOrmCall(targetModelName, targetMethodName, positionalArgumentsList, keywordArgumentsObject) {
    const startTimeStamp = performance.now();
    try {
      const sanitizedModelName = String(targetModelName || "").trim();
      const sanitizedMethodName = String(targetMethodName || "").trim();
      const sanitizedPositionalArgs = Array.isArray(positionalArgumentsList) ? positionalArgumentsList : [];
      const sanitizedKeywordArgs = (keywordArgumentsObject && typeof keywordArgumentsObject === "object" && !Array.isArray(keywordArgumentsObject)) ? keywordArgumentsObject : {};

      let effectivePositionalArgs = sanitizedPositionalArgs;
      let bulkMatchedCount = null;

      if (sanitizedMethodName === "write" && sanitizedPositionalArgs.length >= 2 && Array.isArray(sanitizedPositionalArgs[0])) {
        const firstArgumentArray = sanitizedPositionalArgs[0];
        const isDomainArgument = firstArgumentArray.length === 0 || Array.isArray(firstArgumentArray[0]);
        if (isDomainArgument) {
          const matchingRecordIds = await executeJsonRpcCall(sanitizedModelName, "search", [firstArgumentArray], {});
          bulkMatchedCount = Array.isArray(matchingRecordIds) ? matchingRecordIds.length : 0;
          effectivePositionalArgs = [matchingRecordIds, sanitizedPositionalArgs[1]];
        }
      } else if (sanitizedMethodName === "unlink" && sanitizedPositionalArgs.length >= 1 && Array.isArray(sanitizedPositionalArgs[0])) {
        const firstArgumentArray = sanitizedPositionalArgs[0];
        const isDomainArgument = firstArgumentArray.length === 0 || Array.isArray(firstArgumentArray[0]);
        if (isDomainArgument) {
          const matchingRecordIds = await executeJsonRpcCall(sanitizedModelName, "search", [firstArgumentArray], {});
          bulkMatchedCount = Array.isArray(matchingRecordIds) ? matchingRecordIds.length : 0;
          effectivePositionalArgs = [matchingRecordIds];
        }
      }

      const callResponseResult = await executeJsonRpcCall(
        sanitizedModelName,
        sanitizedMethodName,
        effectivePositionalArgs,
        sanitizedKeywordArgs
      );
      const endTimeStamp = performance.now();
      const elapsedMilliseconds = Math.round(endTimeStamp - startTimeStamp);

      return {
        isSuccessful: true,
        modelName: sanitizedModelName,
        methodName: sanitizedMethodName,
        executionDurationMs: elapsedMilliseconds,
        responseResult: bulkMatchedCount !== null ? {
          operationSuccess: callResponseResult,
          affectedRecordsCount: bulkMatchedCount,
          affectedRecordIds: effectivePositionalArgs[0]
        } : callResponseResult
      };
    } catch (ormCallException) {
      const endTimeStamp = performance.now();
      const elapsedMilliseconds = Math.round(endTimeStamp - startTimeStamp);
      return {
        isSuccessful: false,
        modelName: targetModelName,
        methodName: targetMethodName,
        executionDurationMs: elapsedMilliseconds,
        errorMessage: ormCallException?.message || "Error al ejecutar operacion ORM en servidor Odoo",
        errorDetails: ormCallException?.data || null
      };
    }
  }

  const trackedOwlComponentsRegistry = new Map();
  let owlUniqueTokenCounter = 0;
  let activeOwlPickerState = null;

  function safeSerializeValue(rawValue, currentDepth = 0, ancestorStackSet = new Set(), parentContainerObject = null, propertyKeyIdentifier = null) {
    if (rawValue === null || rawValue === undefined) {
      return rawValue;
    }
    const primitiveType = typeof rawValue;
    if (primitiveType === "string" || primitiveType === "number" || primitiveType === "boolean") {
      return rawValue;
    }
    if (primitiveType === "function") {
      let functionSource = "";
      try {
        functionSource = Function.prototype.toString.call(rawValue).trim();
      } catch (inspectException) {
        functionSource = String(rawValue);
      }
      let functionName = rawValue.name || "";
      let isBoundFunction = false;
      if (functionName.startsWith("bound ")) {
        isBoundFunction = true;
        functionName = functionName.replace(/^bound\s+/, "");
      }
      if ((isBoundFunction || functionSource.includes("[native code]")) && parentContainerObject && typeof parentContainerObject === "object") {
        const targetMethodName = propertyKeyIdentifier || functionName;
        if (targetMethodName) {
          let prototypeSearchCursor = Object.getPrototypeOf(parentContainerObject);
          const visitedPrototypesSet = new Set();
          while (prototypeSearchCursor && prototypeSearchCursor !== Object.prototype && !visitedPrototypesSet.has(prototypeSearchCursor)) {
            visitedPrototypesSet.add(prototypeSearchCursor);
            try {
              const prototypePropertyDescriptor = Object.getOwnPropertyDescriptor(prototypeSearchCursor, targetMethodName);
              if (prototypePropertyDescriptor && typeof prototypePropertyDescriptor.value === "function") {
                const recoveredSourceCode = Function.prototype.toString.call(prototypePropertyDescriptor.value).trim();
                if (recoveredSourceCode && !recoveredSourceCode.includes("[native code]")) {
                  functionSource = recoveredSourceCode;
                  break;
                }
              }
            } catch (prototypeDescriptorException) {
            }
            prototypeSearchCursor = Object.getPrototypeOf(prototypeSearchCursor);
          }
        }
      }
      const isArrowFunction = !functionSource.startsWith("function") && !functionSource.startsWith("async function") && functionSource.includes("=>");
      const isAsyncFunction = functionSource.startsWith("async") || rawValue.constructor?.name === "AsyncFunction";
      let parameterList = "";
      try {
        const parameterMatch = functionSource.match(/^(?:async\s*)?(?:function\s*[a-zA-Z0-9_$]*|[a-zA-Z0-9_$]+)?\s*(?:\(([^)]*)\)|([a-zA-Z0-9_$]+)\s*=>)/);
        if (parameterMatch) {
          parameterList = (parameterMatch[1] || parameterMatch[2] || "").replace(/\s+/g, " ").trim();
        }
      } catch (matchException) {
      }

      let bodySnippet = "";
      const isNativeOrBoundFunction = isBoundFunction || functionSource.includes("[native code]");
      if (!isNativeOrBoundFunction) {
        try {
          const bodyMatch = functionSource.match(/\{([\s\S]*)\}$/);
          if (bodyMatch) {
            bodySnippet = bodyMatch[1].replace(/\s+/g, " ").trim();
            if (bodySnippet.length > 80) {
              bodySnippet = `${bodySnippet.slice(0, 80)}...`;
            }
          }
        } catch (bodyMatchException) {
        }
      }

      const ownFunctionProperties = {};
      const ownPropertyNames = Object.getOwnPropertyNames(rawValue);
      for (const propName of ownPropertyNames) {
        if (propName !== "length" && propName !== "name" && propName !== "prototype" && propName !== "arguments" && propName !== "caller") {
          try {
            ownFunctionProperties[propName] = safeSerializeValue(rawValue[propName], currentDepth + 1, ancestorStackSet);
          } catch (readPropException) {
          }
        }
      }

      const serializedFunctionResult = {
        __isFunction__: true,
        __className__: "Function",
        name: functionName,
        isArrow: isArrowFunction,
        isBound: isBoundFunction,
        isNative: functionSource.includes("[native code]"),
        length: typeof rawValue.length === "number" ? rawValue.length : 0,
        isAsync: isAsyncFunction,
        parameters: parameterList,
        bodySnippet: isNativeOrBoundFunction ? "" : bodySnippet,
        sourceCode: isNativeOrBoundFunction ? null : functionSource
      };

      if (Object.keys(ownFunctionProperties).length > 0) {
        serializedFunctionResult.properties = ownFunctionProperties;
      }

      return serializedFunctionResult;
    }
    if (primitiveType === "symbol") {
      return String(rawValue);
    }
    if (primitiveType === "bigint") {
      return `${String(rawValue)}n`;
    }
    if (rawValue instanceof Date) {
      return rawValue.toISOString();
    }
    if (rawValue instanceof RegExp) {
      return rawValue.toString();
    }
    if (rawValue instanceof Promise || (typeof rawValue.then === "function" && typeof rawValue.catch === "function")) {
      return "[Promise]";
    }
    if (typeof window !== "undefined" && (rawValue === window || rawValue?.window === rawValue)) {
      return "[Window]";
    }
    if (typeof document !== "undefined" && (rawValue === document || rawValue?.nodeType === 9)) {
      return "[Document]";
    }
    if (rawValue && typeof rawValue.nodeType === "number") {
      if (rawValue.nodeType === 1) {
        const classIdentifier = rawValue.className && typeof rawValue.className === "string" ? `.${rawValue.className.trim().replace(/\s+/g, ".")}` : "";
        const elementIdentifier = rawValue.id ? `#${rawValue.id}` : "";
        return `<${rawValue.tagName.toLowerCase()}${elementIdentifier}${classIdentifier}>`;
      }
      if (rawValue.nodeType === 3) {
        return "[TextNode]";
      }
      if (rawValue.nodeType === 8) {
        return "[CommentNode]";
      }
      return `[Node: ${rawValue.nodeName}]`;
    }
    if (rawValue instanceof Event || (rawValue && typeof rawValue.type === "string" && rawValue.target !== undefined)) {
      return `[Event: ${rawValue.type}]`;
    }
    if (rawValue && rawValue.__owl__ && rawValue.constructor && rawValue.constructor.name && rawValue.constructor.name !== "Object") {
      return `[Component: <${rawValue.constructor.name}>]`;
    }
    if (rawValue.constructor && (rawValue.constructor.name === "RelationalModel" || rawValue.constructor.name === "Model") && currentDepth > 0) {
      return {
        __className__: rawValue.constructor.name,
        resModel: rawValue.resModel || rawValue.root?.resModel || "unknown",
        isDirty: Boolean(rawValue.isDirty)
      };
    }
    if (currentDepth >= 4) {
      return Array.isArray(rawValue) ? `[Array(${rawValue.length})]` : `[${rawValue.constructor?.name || 'Object'}]`;
    }
    if (ancestorStackSet.has(rawValue)) {
      return "[CircularReference]";
    }
    ancestorStackSet.add(rawValue);

    try {
      if (Array.isArray(rawValue)) {
        if (rawValue.length > 100) {
          const slicedElements = rawValue.slice(0, 100).map((arrayElement) => {
            return safeSerializeValue(arrayElement, currentDepth + 1, ancestorStackSet);
          });
          slicedElements.push(`[... ${rawValue.length - 100} elementos adicionales]`);
          return slicedElements;
        }
        return rawValue.map((arrayElement) => {
          return safeSerializeValue(arrayElement, currentDepth + 1, ancestorStackSet);
        });
      }

      if (rawValue instanceof Map) {
        if (rawValue.size === 0) {
          return "Map(0){}";
        }
        const serializedMapResult = { __className__: "Map", __size__: rawValue.size };
        for (const [mapKeyEntry, mapValueEntry] of rawValue.entries()) {
          serializedMapResult[String(mapKeyEntry)] = safeSerializeValue(mapValueEntry, currentDepth + 1, ancestorStackSet);
        }
        return serializedMapResult;
      }

      if (rawValue instanceof Set) {
        if (rawValue.size === 0) {
          return "Set(0){}";
        }
        const setElementsList = [];
        for (const setItemEntry of rawValue.values()) {
          setElementsList.push(safeSerializeValue(setItemEntry, currentDepth + 1, ancestorStackSet));
        }
        return {
          __className__: "Set",
          __size__: rawValue.size,
          values: setElementsList
        };
      }

      const serializedObjectResult = {};
      const constructorName = rawValue.constructor?.name;
      if (constructorName && constructorName !== "Object" && constructorName !== "Array") {
        serializedObjectResult.__className__ = constructorName;
      }

      const ownPropertyNames = Object.getOwnPropertyNames(rawValue);
      for (const propertyKeyName of ownPropertyNames) {
        if (propertyKeyName === "__super_inspector_id__") {
          continue;
        }
        let isGetterAccessor = false;
        try {
          const propertyDescriptor = Object.getOwnPropertyDescriptor(rawValue, propertyKeyName);
          if (propertyDescriptor && typeof propertyDescriptor.get === "function") {
            isGetterAccessor = true;
          }
        } catch (descriptorException) {
        }
        if (isGetterAccessor) {
          let getterEvaluatedSuccessfully = false;
          let evaluatedGetterValue;
          try {
            evaluatedGetterValue = rawValue[propertyKeyName];
            getterEvaluatedSuccessfully = true;
          } catch (getterEvaluationException) {
          }
          if (getterEvaluatedSuccessfully) {
            serializedObjectResult[propertyKeyName] = safeSerializeValue(
              evaluatedGetterValue,
              currentDepth + 1,
              ancestorStackSet,
              rawValue,
              propertyKeyName
            );
          } else {
            serializedObjectResult[propertyKeyName] = {
              __isGetter__: true,
              getterKey: propertyKeyName,
              displayValue: "(...)"
            };
          }
          continue;
        }
        try {
          const rawPropertyValue = rawValue[propertyKeyName];
          serializedObjectResult[propertyKeyName] = safeSerializeValue(rawPropertyValue, currentDepth + 1, ancestorStackSet, rawValue, propertyKeyName);
        } catch (readPropertyException) {
          serializedObjectResult[propertyKeyName] = "[InaccessibleProperty]";
        }
      }

      if (currentDepth === 0 && rawValue.constructor && rawValue.constructor !== Object && rawValue.constructor !== Array) {
        let prototypeCursor = Object.getPrototypeOf(rawValue);
        let prototypeLevelCounter = 0;
        const visitedPrototypesSet = new Set();
        while (
          prototypeCursor &&
          prototypeCursor !== Object.prototype &&
          prototypeCursor !== Function.prototype &&
          prototypeCursor !== Array.prototype &&
          prototypeLevelCounter < 2 &&
          !visitedPrototypesSet.has(prototypeCursor)
        ) {
          visitedPrototypesSet.add(prototypeCursor);
          try {
            const prototypeKeysList = Object.getOwnPropertyNames(prototypeCursor);
            for (const protoKeyName of prototypeKeysList) {
              if (protoKeyName !== "constructor" && !protoKeyName.startsWith("__") && !(protoKeyName in serializedObjectResult)) {
                const prototypeDescriptor = Object.getOwnPropertyDescriptor(prototypeCursor, protoKeyName);
                if (prototypeDescriptor && typeof prototypeDescriptor.get === "function") {
                  serializedObjectResult[protoKeyName] = {
                    __isGetter__: true,
                    getterKey: protoKeyName,
                    displayValue: "(...)"
                  };
                }
              }
            }
          } catch (prototypeScanException) {
          }
          prototypeCursor = Object.getPrototypeOf(prototypeCursor);
          prototypeLevelCounter += 1;
        }
      }

      const topLevelPrototype = Object.getPrototypeOf(rawValue);
      if (
        topLevelPrototype &&
        topLevelPrototype !== Object.prototype &&
        topLevelPrototype.constructor &&
        topLevelPrototype.constructor.name &&
        topLevelPrototype.constructor.name !== "Object"
      ) {
        serializedObjectResult["[[Prototype]]"] = topLevelPrototype.constructor.name;
      }

      return serializedObjectResult;
    } finally {
      ancestorStackSet.delete(rawValue);
    }
  }

  function categorizeOwlComponent(componentInstance) {
    const constructorName = componentInstance.constructor?.name || "";
    const templateName = componentInstance.constructor?.template || "";
    const lowerConstructorName = constructorName.toLowerCase();
    const lowerTemplateName = templateName.toLowerCase();

    if (
      lowerConstructorName.includes("pos") ||
      lowerTemplateName.includes("point_of_sale") ||
      lowerConstructorName.includes("productscreen") ||
      lowerConstructorName.includes("orderwidget") ||
      lowerConstructorName.includes("ticket") ||
      lowerConstructorName.includes("numpad") ||
      lowerConstructorName.includes("paymentscreen") ||
      lowerConstructorName.includes("actionpad")
    ) {
      return "POS";
    }
    if (lowerConstructorName.includes("controller") || lowerConstructorName.endsWith("view") || lowerTemplateName.includes("controller") || lowerTemplateName.includes("view")) {
      return "CONTROLLER";
    }
    if (lowerConstructorName.includes("renderer") || lowerTemplateName.includes("renderer")) {
      return "RENDERER";
    }
    if (lowerConstructorName.includes("field") || lowerTemplateName.includes("field") || lowerConstructorName.includes("widget")) {
      return "FIELD";
    }
    if (lowerConstructorName.includes("chatter") || lowerConstructorName.includes("thread") || lowerConstructorName.includes("message") || lowerConstructorName.includes("composer") || lowerTemplateName.includes("mail")) {
      return "MAIL";
    }
    if (lowerConstructorName.includes("navbar") || lowerConstructorName.includes("menu") || lowerConstructorName.includes("dropdown") || lowerTemplateName.includes("navbar")) {
      return "NAVIGATION";
    }
    if (lowerConstructorName.includes("spreadsheet") || lowerTemplateName.includes("spreadsheet")) {
      return "SPREADSHEET";
    }
    if (lowerConstructorName.includes("barcode") || lowerTemplateName.includes("barcode")) {
      return "BARCODE";
    }
    if (lowerConstructorName.includes("app") || lowerConstructorName.includes("webclient") || lowerConstructorName.includes("root")) {
      return "APP";
    }
    return "COMPONENT";
  }

  function isRealOwlComponent(candidateInstance) {
    if (!candidateInstance || typeof candidateInstance !== "object") {
      return false;
    }
    if (candidateInstance instanceof Node) {
      return false;
    }
    const constructorName = candidateInstance.constructor?.name || "";
    if (constructorName === "Object" || constructorName === "ComponentNode" || constructorName === "FiberNode" || constructorName === "VNode" || constructorName === "BlockDOM" || constructorName === "Array") {
      return false;
    }
    return Boolean(
      candidateInstance.__owl__ ||
      candidateInstance.props !== undefined ||
      candidateInstance.state !== undefined ||
      candidateInstance.env !== undefined ||
      typeof candidateInstance.setup === "function" ||
      typeof candidateInstance.render === "function" ||
      candidateInstance.template !== undefined ||
      candidateInstance.constructor?.template !== undefined
    );
  }

  function resolveComponentFromNode(candidateNode) {
    if (!candidateNode || typeof candidateNode !== "object") {
      return null;
    }
    if (isRealOwlComponent(candidateNode)) {
      return candidateNode;
    }
    if (isRealOwlComponent(candidateNode.component)) {
      return candidateNode.component;
    }
    if (isRealOwlComponent(candidateNode.__owl__?.component)) {
      return candidateNode.__owl__.component;
    }
    if (isRealOwlComponent(candidateNode.fiber?.component)) {
      return candidateNode.fiber.component;
    }
    if (isRealOwlComponent(candidateNode.bdom?.component)) {
      return candidateNode.bdom.component;
    }
    if (isRealOwlComponent(candidateNode.owner?.component)) {
      return candidateNode.owner.component;
    }
    if (isRealOwlComponent(candidateNode.owner)) {
      return candidateNode.owner;
    }
    if (isRealOwlComponent(candidateNode.__owl__)) {
      return candidateNode.__owl__;
    }
    return null;
  }

  function findRealParentComponent(componentInstance, candidateDomElement = null) {
    let currentAncestorNode = componentInstance.__owl__?.parent || componentInstance.parent || null;
    const visitedParentNodesSet = new Set();
    while (currentAncestorNode && typeof currentAncestorNode === "object" && !visitedParentNodesSet.has(currentAncestorNode)) {
      visitedParentNodesSet.add(currentAncestorNode);
      const resolvedParentComponent = resolveComponentFromNode(currentAncestorNode);
      if (resolvedParentComponent && resolvedParentComponent !== componentInstance) {
        return resolvedParentComponent;
      }
      currentAncestorNode = currentAncestorNode.parent || currentAncestorNode.__owl__?.parent || null;
    }

    const resolvedDomElement = candidateDomElement || findDomElementForComponent(componentInstance);
    if (resolvedDomElement instanceof HTMLElement && resolvedDomElement.isConnected) {
      let domCursor = resolvedDomElement.parentElement;
      while (domCursor && domCursor !== document.body && domCursor !== document.documentElement) {
        if (domCursor.__owl__) {
          const candidateParent = resolveComponentFromNode(domCursor.__owl__) ||
                                  resolveComponentFromNode(domCursor.__owl__.component) ||
                                  resolveComponentFromNode(domCursor.__owl__.fiber) ||
                                  resolveComponentFromNode(domCursor.__owl__.bdom);
          if (candidateParent && candidateParent !== componentInstance) {
            return candidateParent;
          }
        }
        domCursor = domCursor.parentElement;
      }
    }

    return null;
  }

  function findRealChildComponents(componentInstance) {
    const collectedChildrenList = [];
    const collectedChildrenSet = new Set();
    const visitedNodesSet = new Set();

    function scanSubTreeForComponents(currentNode) {
      if (!currentNode || typeof currentNode !== "object" || visitedNodesSet.has(currentNode)) {
        return;
      }
      visitedNodesSet.add(currentNode);

      const resolvedComponent = resolveComponentFromNode(currentNode);
      if (resolvedComponent && resolvedComponent !== componentInstance) {
        if (!collectedChildrenSet.has(resolvedComponent)) {
          collectedChildrenSet.add(resolvedComponent);
          collectedChildrenList.push(resolvedComponent);
        }
        return;
      }

      if (currentNode instanceof Node) {
        return;
      }

      const rawChildrenCollection = currentNode.__owl__?.children || currentNode.children || null;
      if (Array.isArray(rawChildrenCollection)) {
        for (const childEntry of rawChildrenCollection) {
          scanSubTreeForComponents(childEntry);
        }
      } else if (rawChildrenCollection instanceof Map) {
        for (const mapChildEntry of rawChildrenCollection.values()) {
          scanSubTreeForComponents(mapChildEntry);
        }
      } else if (rawChildrenCollection && typeof rawChildrenCollection === "object") {
        for (const childKey of Object.keys(rawChildrenCollection)) {
          scanSubTreeForComponents(rawChildrenCollection[childKey]);
        }
      }
    }

    const startingNode = componentInstance.__owl__ || componentInstance;
    scanSubTreeForComponents(startingNode);
    return collectedChildrenList;
  }

  function findDomElementForComponent(componentInstance, preindexedDomMap = null) {
    if (componentInstance.el instanceof HTMLElement && componentInstance.el.isConnected) {
      return componentInstance.el;
    }
    const owlMetadata = componentInstance.__owl__;
    if (owlMetadata) {
      if (owlMetadata.bdom?.el instanceof HTMLElement && owlMetadata.bdom.el.isConnected) {
        return owlMetadata.bdom.el;
      }
      if (owlMetadata.vnode?.el instanceof HTMLElement && owlMetadata.vnode.el.isConnected) {
        return owlMetadata.vnode.el;
      }
      if (owlMetadata.root?.el instanceof HTMLElement && owlMetadata.root.el.isConnected) {
        return owlMetadata.root.el;
      }
      if (owlMetadata.fiber?.el instanceof HTMLElement && owlMetadata.fiber.el.isConnected) {
        return owlMetadata.fiber.el;
      }
    }
    if (preindexedDomMap && preindexedDomMap.has(componentInstance)) {
      const mappedDomElement = preindexedDomMap.get(componentInstance);
      if (mappedDomElement instanceof HTMLElement && mappedDomElement.isConnected) {
        return mappedDomElement;
      }
    }
    return null;
  }

  let owlGlobalPersistentSequence = 0;

  function getOrAssignComponentStableId(componentInstance) {
    if (!componentInstance.__super_inspector_id__) {
      owlGlobalPersistentSequence += 1;
      componentInstance.__super_inspector_id__ = `owl_node_${owlGlobalPersistentSequence}`;
    }
    return componentInstance.__super_inspector_id__;
  }

  function extractDomSelectorForComponent(componentInstance, candidateDomElement) {
    const targetElement = candidateDomElement || findDomElementForComponent(componentInstance);
    if (!targetElement || !(targetElement instanceof HTMLElement)) {
      return "Componente Lógico (Sin DOM directo)";
    }
    const tagString = targetElement.tagName.toLowerCase();
    const classList = Array.from(targetElement.classList).filter((classNameString) => {
      return !classNameString.startsWith("odoo-inspector-");
    });
    const classString = classList.length > 0 ? `.${classList.slice(0, 3).join(".")}` : "";
    return `${tagString}${classString}`;
  }

  function findOwlRootComponents() {
    const rootCandidatesList = [];
    const globalOdooObject = getOdooGlobalObject();

    if (globalOdooObject?.__WOWL_DEBUG__?.root) {
      const resolvedRoot = resolveComponentFromNode(globalOdooObject.__WOWL_DEBUG__.root);
      if (resolvedRoot) {
        rootCandidatesList.push(resolvedRoot);
      }
    }
    if (window.__OWL_DEVTOOLS__?.root) {
      const resolvedRoot = resolveComponentFromNode(window.__OWL_DEVTOOLS__.root);
      if (resolvedRoot && !rootCandidatesList.includes(resolvedRoot)) {
        rootCandidatesList.push(resolvedRoot);
      }
    }
    if (globalOdooObject?.__DEBUG__?.root) {
      const resolvedRoot = resolveComponentFromNode(globalOdooObject.__DEBUG__.root);
      if (resolvedRoot && !rootCandidatesList.includes(resolvedRoot)) {
        rootCandidatesList.push(resolvedRoot);
      }
    }

    const standardRootSelectors = [
      ".o_web_client",
      ".pos",
      ".point-of-sale",
      "#wrapwrap",
      ".o_action_manager"
    ];
    for (const selectorPattern of standardRootSelectors) {
      const matchedElement = document.querySelector(selectorPattern);
      if (matchedElement?.__owl__) {
        const resolvedComponent = resolveComponentFromNode(matchedElement.__owl__) || resolveComponentFromNode(matchedElement.__owl__.component);
        if (resolvedComponent && !rootCandidatesList.includes(resolvedComponent)) {
          rootCandidatesList.push(resolvedComponent);
        }
      }
    }

    const portalElements = document.querySelectorAll(".o_dialog, .modal, .o_popover, .o_notification_manager");
    for (const portalElement of portalElements) {
      if (portalElement.__owl__) {
        const resolvedComponent = resolveComponentFromNode(portalElement.__owl__) || resolveComponentFromNode(portalElement.__owl__.component);
        if (resolvedComponent && !rootCandidatesList.includes(resolvedComponent)) {
          rootCandidatesList.push(resolvedComponent);
        }
      }
    }

    return rootCandidatesList;
  }

  function discoverAllOwlComponents() {
    const discoveredComponentsMap = new Map();
    const componentToDomElementMap = new Map();

    function registerDiscoveredComponent(componentInstance, candidateDomElement = null) {
      const resolvedComponent = resolveComponentFromNode(componentInstance);
      if (!resolvedComponent) {
        return;
      }
      if (discoveredComponentsMap.has(resolvedComponent)) {
        if (candidateDomElement && !componentToDomElementMap.has(resolvedComponent)) {
          componentToDomElementMap.set(resolvedComponent, candidateDomElement);
          const existingEntry = discoveredComponentsMap.get(resolvedComponent);
          if (existingEntry && !existingEntry.domElement) {
            existingEntry.domElement = candidateDomElement;
          }
        }
        return;
      }
      const resolvedDomElement = candidateDomElement || findDomElementForComponent(resolvedComponent, componentToDomElementMap);
      if (resolvedDomElement) {
        componentToDomElementMap.set(resolvedComponent, resolvedDomElement);
      }
      discoveredComponentsMap.set(resolvedComponent, {
        componentInstance: resolvedComponent,
        domElement: resolvedDomElement
      });
    }

    const inspectorContainer = document.getElementById("odoo-super-inspector-container");
    const allDomElementsCollection = document.body ? document.body.getElementsByTagName("*") : [];
    const totalElementsCount = allDomElementsCollection.length;

    for (let elementIndex = 0; elementIndex < totalElementsCount; elementIndex += 1) {
      const candidateDomElement = allDomElementsCollection[elementIndex];
      if (inspectorContainer && inspectorContainer.contains(candidateDomElement)) {
        continue;
      }
      if (candidateDomElement.id && (candidateDomElement.id.startsWith("odoo-super-inspector") || candidateDomElement.id.startsWith("odoo-owl-picker-"))) {
        continue;
      }
      const owlData = candidateDomElement.__owl__;
      if (owlData) {
        const resolvedComponent = resolveComponentFromNode(owlData) ||
                                   resolveComponentFromNode(owlData.component) ||
                                   resolveComponentFromNode(owlData.fiber) ||
                                   resolveComponentFromNode(owlData.bdom);
        if (resolvedComponent) {
          registerDiscoveredComponent(resolvedComponent, candidateDomElement);
        }
      }
    }

    const rootCandidatesList = findOwlRootComponents();
    if (rootCandidatesList.length > 0) {
      const componentTraversalQueue = [...rootCandidatesList];
      const visitedComponentsSet = new Set(rootCandidatesList);

      while (componentTraversalQueue.length > 0) {
        const currentComponent = componentTraversalQueue.shift();
        registerDiscoveredComponent(currentComponent, null);

        const childComponentsList = findRealChildComponents(currentComponent);
        for (const childComponent of childComponentsList) {
          if (!visitedComponentsSet.has(childComponent)) {
            visitedComponentsSet.add(childComponent);
            componentTraversalQueue.push(childComponent);
          }
        }
      }
    }

    return discoveredComponentsMap;
  }

  function extractFullOwlComponentTree() {
    trackedOwlComponentsRegistry.clear();
    const discoveredMap = discoverAllOwlComponents();
    const componentToIdentifierMap = new Map();

    for (const [componentInstance, componentEntry] of discoveredMap.entries()) {
      const uniqueIdentifier = getOrAssignComponentStableId(componentInstance);
      componentToIdentifierMap.set(componentInstance, uniqueIdentifier);
      trackedOwlComponentsRegistry.set(uniqueIdentifier, componentEntry);
    }

    const flatNodeList = [];
    const flatNodeMap = new Map();
    const rootComponentIdentifiersList = [];

    for (const [componentInstance, componentEntry] of discoveredMap.entries()) {
      const nodeIdentifier = componentToIdentifierMap.get(componentInstance);
      const parentInstance = findRealParentComponent(componentInstance, componentEntry.domElement);
      const parentIdentifier = parentInstance && componentToIdentifierMap.has(parentInstance)
        ? componentToIdentifierMap.get(parentInstance)
        : null;

      if (!parentIdentifier) {
        rootComponentIdentifiersList.push(nodeIdentifier);
      }

      const rawProps = componentInstance.props || {};
      const rawState = componentInstance.state || {};
      const componentCategory = categorizeOwlComponent(componentInstance);
      const constructorName = componentInstance.constructor?.name || componentInstance.name || "AnonymousComponent";
      const templateName = componentInstance.constructor?.template || null;
      const componentKey = componentInstance.props?.key || componentInstance.__owl__?.key || componentInstance.key || null;
      const resolvedDomElement = componentEntry.domElement || findDomElementForComponent(componentInstance);
      const domSelectorText = extractDomSelectorForComponent(componentInstance, resolvedDomElement);

      const treeNodeData = {
        id: nodeIdentifier,
        name: constructorName,
        key: componentKey,
        template: templateName,
        category: componentCategory,
        parentId: parentIdentifier,
        domSelector: domSelectorText,
        hasDomNode: Boolean(resolvedDomElement && resolvedDomElement.isConnected),
        propsKeys: Object.keys(rawProps),
        stateKeys: Object.keys(rawState),
        servicesCount: componentInstance.env?.services ? Object.keys(componentInstance.env.services).length : 0
      };
      flatNodeList.push(treeNodeData);
      flatNodeMap.set(nodeIdentifier, treeNodeData);
    }

    const idToChildrenMap = new Map();
    flatNodeList.forEach((nodeItem) => {
      idToChildrenMap.set(nodeItem.id, []);
    });
    flatNodeList.forEach((nodeItem) => {
      if (nodeItem.parentId && idToChildrenMap.has(nodeItem.parentId)) {
        idToChildrenMap.get(nodeItem.parentId).push(nodeItem.id);
      }
    });

    const orderedTreeNodesList = [];
    const visitedTreeSet = new Set();

    function traverseTreeRecursively(targetNodeId, currentDepthLevel) {
      if (visitedTreeSet.has(targetNodeId)) {
        return;
      }
      visitedTreeSet.add(targetNodeId);
      const targetNode = flatNodeMap.get(targetNodeId);
      if (!targetNode) {
        return;
      }
      const childrenIds = idToChildrenMap.get(targetNodeId) || [];
      orderedTreeNodesList.push({
        ...targetNode,
        depth: currentDepthLevel,
        childrenCount: childrenIds.length
      });
      childrenIds.forEach((childId) => {
        traverseTreeRecursively(childId, currentDepthLevel + 1);
      });
    }

    rootComponentIdentifiersList.forEach((rootNodeId) => {
      traverseTreeRecursively(rootNodeId, 0);
    });

    flatNodeList.forEach((remainingNode) => {
      if (!visitedTreeSet.has(remainingNode.id)) {
        traverseTreeRecursively(remainingNode.id, 0);
      }
    });

    const isPosEnvironmentDetected = flatNodeList.some((nodeItem) => nodeItem.category === "POS") ||
      Boolean(window.posmodel || window.pos || document.querySelector(".pos, .point-of-sale"));

    let detectedAppLabel = "Aplicacion Web Odoo";
    if (isPosEnvironmentDetected) {
      detectedAppLabel = "Punto de Venta (Point of Sale)";
    } else if (flatNodeList.some((nodeItem) => nodeItem.category === "SPREADSHEET")) {
      detectedAppLabel = "Hoja de Calculo (Spreadsheet)";
    } else if (flatNodeList.some((nodeItem) => nodeItem.category === "BARCODE")) {
      detectedAppLabel = "Modulo de Codigos de Barra";
    }

    return {
      totalComponentsCount: orderedTreeNodesList.length,
      isPosActive: isPosEnvironmentDetected,
      applicationTypeLabel: detectedAppLabel,
      rootIds: rootComponentIdentifiersList,
      nodes: orderedTreeNodesList
    };
  }

  function stopOwlElementPicker() {
    if (!activeOwlPickerState) {
      return;
    }
    if (activeOwlPickerState.animationFrameToken) {
      cancelAnimationFrame(activeOwlPickerState.animationFrameToken);
    }
    window.removeEventListener("mousemove", activeOwlPickerState.onMouseMoveHandler, true);
    window.removeEventListener("click", activeOwlPickerState.onClickHandler, true);
    window.removeEventListener("keydown", activeOwlPickerState.onKeyDownHandler, true);

    const overlayBox = document.getElementById("odoo-owl-picker-overlay-box");
    if (overlayBox) {
      overlayBox.remove();
    }
    const tooltipBadge = document.getElementById("odoo-owl-picker-tooltip-badge");
    if (tooltipBadge) {
      tooltipBadge.remove();
    }
    const floatingBar = document.getElementById("odoo-owl-picker-floating-bar");
    if (floatingBar) {
      floatingBar.remove();
    }
    activeOwlPickerState = null;
  }

  function startOwlElementPicker(onComponentPickedCallback) {
    stopOwlElementPicker();

    function isDarkThemeCurrentlyActive() {
      const storedPreference = localStorage.getItem("odoo_inspector_theme_preference");
      if (storedPreference === "light") {
        return false;
      }
      if (storedPreference === "dark") {
        return true;
      }
      const inspectorContainer = document.getElementById("odoo-super-inspector-container");
      if (inspectorContainer?.classList.contains("odoo-theme-light")) {
        return false;
      }
      if (inspectorContainer?.classList.contains("odoo-theme-dark")) {
        return true;
      }
      return document.body.classList.contains("o_dark_mode") ||
        document.documentElement.getAttribute("data-color-scheme") === "dark" ||
        window.matchMedia("(prefers-color-scheme: dark)").matches;
    }

    const isDarkActive = isDarkThemeCurrentlyActive();

    let overlayBox = document.getElementById("odoo-owl-picker-overlay-box");
    if (!overlayBox) {
      overlayBox = document.createElement("div");
      overlayBox.id = "odoo-owl-picker-overlay-box";
      overlayBox.style.position = "fixed";
      overlayBox.style.pointerEvents = "none";
      overlayBox.style.zIndex = "2147483645";
      overlayBox.style.borderRadius = "4px";
      overlayBox.style.transition = "all 0.05s ease-out";
      overlayBox.style.display = "none";
      document.body.appendChild(overlayBox);
    }
    overlayBox.style.border = isDarkActive ? "2px solid #875A7B" : "2px solid #714B67";
    overlayBox.style.backgroundColor = isDarkActive ? "rgba(113, 75, 103, 0.18)" : "rgba(113, 75, 103, 0.14)";
    overlayBox.style.boxShadow = isDarkActive ? "0 0 12px rgba(113, 75, 103, 0.45)" : "0 0 10px rgba(113, 75, 103, 0.25)";

    let tooltipBadge = document.getElementById("odoo-owl-picker-tooltip-badge");
    if (!tooltipBadge) {
      tooltipBadge = document.createElement("div");
      tooltipBadge.id = "odoo-owl-picker-tooltip-badge";
      tooltipBadge.style.position = "fixed";
      tooltipBadge.style.pointerEvents = "none";
      tooltipBadge.style.zIndex = "2147483646";
      tooltipBadge.style.fontFamily = "'JetBrains Mono', monospace";
      tooltipBadge.style.fontSize = "11px";
      tooltipBadge.style.fontWeight = "700";
      tooltipBadge.style.padding = "6px 12px";
      tooltipBadge.style.borderRadius = "6px";
      tooltipBadge.style.display = "none";
      document.body.appendChild(tooltipBadge);
    }
    tooltipBadge.style.backgroundColor = isDarkActive ? "#0d0e12" : "#ffffff";
    tooltipBadge.style.color = isDarkActive ? "#ffffff" : "#0f172a";
    tooltipBadge.style.border = isDarkActive ? "1.5px solid #875A7B" : "1.5px solid #714B67";
    tooltipBadge.style.boxShadow = isDarkActive ? "0 6px 20px rgba(0, 0, 0, 0.75), 0 0 8px rgba(113, 75, 103, 0.25)" : "0 6px 20px rgba(0, 0, 0, 0.12), 0 0 8px rgba(113, 75, 103, 0.15)";

    let floatingBar = document.getElementById("odoo-owl-picker-floating-bar");
    if (!floatingBar) {
      floatingBar = document.createElement("div");
      floatingBar.id = "odoo-owl-picker-floating-bar";
      floatingBar.style.position = "fixed";
      floatingBar.style.top = "12px";
      floatingBar.style.left = "50%";
      floatingBar.style.transform = "translateX(-50%)";
      floatingBar.style.zIndex = "2147483647";
      floatingBar.style.borderRadius = "8px";
      floatingBar.style.padding = "8px 18px";
      floatingBar.style.display = "flex";
      floatingBar.style.alignItems = "center";
      floatingBar.style.gap = "12px";
      floatingBar.style.fontFamily = "'JetBrains Mono', monospace";
      floatingBar.style.fontSize = "11px";
      floatingBar.style.pointerEvents = "auto";
      document.body.appendChild(floatingBar);
    }
    floatingBar.style.backgroundColor = isDarkActive ? "#0d0e12" : "#ffffff";
    floatingBar.style.color = isDarkActive ? "#f1f5f9" : "#0f172a";
    floatingBar.style.border = isDarkActive ? "1.5px solid #875A7B" : "1.5px solid #714B67";
    floatingBar.style.boxShadow = isDarkActive ? "0 8px 24px rgba(0, 0, 0, 0.7), 0 0 10px rgba(113, 75, 103, 0.3)" : "0 8px 24px rgba(0, 0, 0, 0.1), 0 0 10px rgba(113, 75, 103, 0.15)";
    const dotColor = isDarkActive ? "#875A7B" : "#714B67";
    const dotShadow = isDarkActive ? "0 0 8px rgba(135, 90, 123, 0.6)" : "0 0 8px rgba(113, 75, 103, 0.5)";
    const barTitleColor = isDarkActive ? "#D4A5C7" : "#714B67";
    const barTextColor = isDarkActive ? "#cbd5e1" : "#475569";
    const cancelBackground = isDarkActive ? "rgba(239, 68, 68, 0.2)" : "rgba(239, 68, 68, 0.1)";
    const cancelTextColor = isDarkActive ? "#fca5a5" : "#dc2626";
    floatingBar.innerHTML = `
      <span style="display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: ${dotColor}; box-shadow: ${dotShadow};"></span>
      <span style="font-weight: 800; color: ${barTitleColor};">MODO INSPECTOR OWL ACTIVO</span>
      <span style="color: ${barTextColor};">Apunta y haz clic sobre cualquier elemento o area para inspeccionarlo</span>
      <button id="odoo-owl-picker-cancel-button" type="button" style="background: ${cancelBackground}; border: 1px solid #ef4444; color: ${cancelTextColor}; font-weight: 700; padding: 4px 10px; border-radius: 4px; cursor: pointer; font-size: 10px;">CANCELAR [ESC]</button>
    `;

    const cancelButton = floatingBar.querySelector("#odoo-owl-picker-cancel-button");
    cancelButton?.addEventListener("click", (clickEvent) => {
      clickEvent.preventDefault();
      clickEvent.stopPropagation();
      stopOwlElementPicker();
      if (typeof onComponentPickedCallback === "function") {
        onComponentPickedCallback({
          picked: false,
          cancelled: true
        });
      }
    });

    const discoveredComponentsMap = discoverAllOwlComponents();
    for (const [componentInstance, componentEntry] of discoveredComponentsMap.entries()) {
      const stableIdentifier = getOrAssignComponentStableId(componentInstance);
      trackedOwlComponentsRegistry.set(stableIdentifier, componentEntry);
    }

    const domElementToComponentMap = new Map();
    for (const [componentInstance, componentEntry] of discoveredComponentsMap.entries()) {
      const candidateDomElement = componentEntry.domElement || findDomElementForComponent(componentInstance);
      if (candidateDomElement instanceof HTMLElement && candidateDomElement.isConnected) {
        domElementToComponentMap.set(candidateDomElement, componentInstance);
      }
    }

    let currentHoveredComponent = null;
    let currentHoveredDomElement = null;
    let pickerAnimationFrameToken = null;

    const onMouseMoveHandler = (mouseEvent) => {
      if (pickerAnimationFrameToken) {
        cancelAnimationFrame(pickerAnimationFrameToken);
      }
      pickerAnimationFrameToken = requestAnimationFrame(() => {
        const rawTarget = document.elementFromPoint(mouseEvent.clientX, mouseEvent.clientY) || mouseEvent.target;
        if (!rawTarget || rawTarget.closest("#odoo-super-inspector-container") || rawTarget.id?.startsWith("odoo-owl-picker-") || rawTarget.closest("#odoo-owl-picker-floating-bar")) {
          return;
        }

        let bestMatchingComponent = null;
        let bestMatchingDomElement = null;
        let elementCursor = rawTarget;
        while (elementCursor && elementCursor !== document.body && elementCursor !== document.documentElement) {
          if (domElementToComponentMap.has(elementCursor)) {
            bestMatchingComponent = domElementToComponentMap.get(elementCursor);
            bestMatchingDomElement = elementCursor;
            break;
          }
          const owlData = elementCursor.__owl__;
          if (owlData) {
            const candidateComponent = resolveComponentFromNode(owlData) ||
                                       resolveComponentFromNode(owlData.component) ||
                                       resolveComponentFromNode(owlData.fiber) ||
                                       resolveComponentFromNode(owlData.bdom);
            if (candidateComponent) {
              bestMatchingComponent = candidateComponent;
              bestMatchingDomElement = elementCursor;
              break;
            }
          }
          elementCursor = elementCursor.parentElement;
        }

        if (bestMatchingComponent && bestMatchingDomElement) {
          if (currentHoveredComponent === bestMatchingComponent && currentHoveredDomElement === bestMatchingDomElement) {
            return;
          }
          currentHoveredComponent = bestMatchingComponent;
          currentHoveredDomElement = bestMatchingDomElement;

          const boundingBox = currentHoveredDomElement.getBoundingClientRect();
          overlayBox.style.top = `${boundingBox.top}px`;
          overlayBox.style.left = `${boundingBox.left}px`;
          overlayBox.style.width = `${boundingBox.width}px`;
          overlayBox.style.height = `${boundingBox.height}px`;
          overlayBox.style.display = "block";

          const componentConstructorName = currentHoveredComponent.constructor?.name || "Component";
          const componentKey = currentHoveredComponent.props?.key || currentHoveredComponent.__owl__?.key || null;
          const keyLabel = componentKey ? ` key="${componentKey}"` : "";
          const parentComponent = findRealParentComponent(currentHoveredComponent, currentHoveredDomElement);
          const parentLabel = parentComponent ? ` (${parentComponent.constructor?.name || "Component"})` : "";

          const activeThemeIsDark = isDarkThemeCurrentlyActive();
          overlayBox.style.border = activeThemeIsDark ? "2px solid #875A7B" : "2px solid #714B67";
          overlayBox.style.backgroundColor = activeThemeIsDark ? "rgba(113, 75, 103, 0.18)" : "rgba(113, 75, 103, 0.14)";
          overlayBox.style.boxShadow = activeThemeIsDark ? "0 0 12px rgba(113, 75, 103, 0.45)" : "0 0 10px rgba(113, 75, 103, 0.25)";
          tooltipBadge.style.backgroundColor = activeThemeIsDark ? "#0d0e12" : "#ffffff";
          tooltipBadge.style.border = activeThemeIsDark ? "1.5px solid #875A7B" : "1.5px solid #714B67";
          tooltipBadge.style.color = activeThemeIsDark ? "#ffffff" : "#0f172a";

          const badgeTitleColor = activeThemeIsDark ? "#D4A5C7" : "#714B67";
          const badgeParentColor = activeThemeIsDark ? "#94a3b8" : "#64748b";
          const badgeActionColor = activeThemeIsDark ? "#BA85AC" : "#875A7B";
          tooltipBadge.innerHTML = `<span style="color: ${badgeTitleColor}; font-weight: 700;">&lt;${componentConstructorName}${keyLabel}&gt;</span><span style="color: ${badgeParentColor}; font-weight: normal;">${parentLabel}</span> <span style="color: ${badgeActionColor}; font-size: 10px; font-weight: 600;">[Clic para inspeccionar]</span>`;

          let badgeTop = boundingBox.top - 34;
          if (badgeTop < 10) {
            badgeTop = boundingBox.bottom + 8;
          }
          let badgeLeft = boundingBox.left;
          if (badgeLeft + 320 > window.innerWidth) {
            badgeLeft = window.innerWidth - 330;
          }
          if (badgeLeft < 10) {
            badgeLeft = 10;
          }

          tooltipBadge.style.top = `${badgeTop}px`;
          tooltipBadge.style.left = `${badgeLeft}px`;
          tooltipBadge.style.display = "block";
        } else {
          overlayBox.style.display = "none";
          tooltipBadge.style.display = "none";
          currentHoveredComponent = null;
          currentHoveredDomElement = null;
        }
      });
    };

    const onClickHandler = (clickEvent) => {
      const clickTarget = clickEvent.target;
      if (clickTarget && (clickTarget.closest("#odoo-super-inspector-container") || clickTarget.closest("#odoo-owl-picker-floating-bar"))) {
        return;
      }

      clickEvent.preventDefault();
      clickEvent.stopPropagation();
      clickEvent.stopImmediatePropagation();

      if (currentHoveredComponent) {
        const pickedComponentInstance = currentHoveredComponent;
        const componentStableId = getOrAssignComponentStableId(pickedComponentInstance);
        trackedOwlComponentsRegistry.set(componentStableId, {
          componentInstance: pickedComponentInstance,
          domElement: currentHoveredDomElement || findDomElementForComponent(pickedComponentInstance)
        });
        stopOwlElementPicker();
        if (typeof onComponentPickedCallback === "function") {
          onComponentPickedCallback({
            picked: true,
            componentId: componentStableId,
            componentName: pickedComponentInstance.constructor?.name || "Component"
          });
        }
      } else {
        stopOwlElementPicker();
        if (typeof onComponentPickedCallback === "function") {
          onComponentPickedCallback({
            picked: false,
            cancelled: true
          });
        }
      }
    };

    const onKeyDownHandler = (keyboardEvent) => {
      if (keyboardEvent.key === "Escape") {
        keyboardEvent.preventDefault();
        stopOwlElementPicker();
        if (typeof onComponentPickedCallback === "function") {
          onComponentPickedCallback({
            picked: false,
            cancelled: true
          });
        }
      }
    };

    activeOwlPickerState = {
      onMouseMoveHandler: onMouseMoveHandler,
      onClickHandler: onClickHandler,
      onKeyDownHandler: onKeyDownHandler,
      animationFrameToken: pickerAnimationFrameToken
    };

    window.addEventListener("mousemove", onMouseMoveHandler, true);
    window.addEventListener("click", onClickHandler, true);
    window.addEventListener("keydown", onKeyDownHandler, true);
  }

  function compareKeys(firstKey, secondKey) {
    const isSymbolFirst = typeof firstKey === "symbol";
    const isSymbolSecond = typeof secondKey === "symbol";

    if (isSymbolFirst && !isSymbolSecond) {
      return 1;
    } else if (!isSymbolFirst && isSymbolSecond) {
      return -1;
    } else {
      return String(firstKey).localeCompare(String(secondKey), undefined, { numeric: true });
    }
  }

  const owlDevtoolsSerializer = {
    serializeItem(targetValue, asConstructorName = false) {
      if (typeof targetValue === "object") {
        if (targetValue === null) {
          return "null";
        }
        if (asConstructorName) {
          return targetValue.constructor?.name || "Object";
        }
        if (Array.isArray(targetValue)) {
          return "Array(" + targetValue.length + ")";
        }
        return "{...}";
      } else if (typeof targetValue === "undefined") {
        return "undefined";
      } else if (typeof targetValue === "string") {
        return JSON.stringify(targetValue);
      } else if (typeof targetValue === "function") {
        if (asConstructorName) {
          return targetValue.constructor?.name || "Function";
        }
        const functionString = targetValue.toString();
        if (functionString.startsWith("class")) {
          return "class " + (targetValue.name || "");
        } else {
          const regexCurlyBraces = /\{(?![^()]*\))(.*?)\}(?![^{}]*\})/s;
          return functionString.replace(regexCurlyBraces, "{...}");
        }
      } else {
        let valueAsString = String(targetValue);
        if (asConstructorName && valueAsString.length > 10) {
          valueAsString = valueAsString.substring(0, 8) + "...";
        }
        return valueAsString;
      }
    },
    array(targetArray) {
      const arrayResults = [];
      let accumulatedLength = 0;
      for (const arrayItem of targetArray) {
        if (accumulatedLength > 25) {
          arrayResults.push("...");
          break;
        }
        const serializedElement = this.serializeItem(arrayItem);
        accumulatedLength += serializedElement.length;
        arrayResults.push(serializedElement);
      }
      return "[" + arrayResults.join(", ") + "]";
    },
    object(targetObject) {
      const objectResults = [];
      let accumulatedLength = 0;
      if (targetObject instanceof String) {
        objectResults[0] = `'${targetObject.toString()}'`;
      } else if (Array.isArray(targetObject)) {
        return `${targetObject.constructor?.name || "Array"} ${this.array([...targetObject])}`;
      } else if (targetObject instanceof Number) {
        objectResults[0] = targetObject.toString();
      } else {
        for (const ownKey of Reflect.ownKeys(targetObject)) {
          if (accumulatedLength > 25) {
            objectResults.push("...");
            break;
          }
          let propertyElement;
          const descriptor = Object.getOwnPropertyDescriptor(targetObject, ownKey);
          if (descriptor && descriptor.hasOwnProperty("get")) {
            propertyElement = ownKey.toString() + ": (...)";
          } else {
            propertyElement = ownKey.toString() + ": " + this.serializeItem(targetObject[ownKey]);
          }
          accumulatedLength += propertyElement.length;
          objectResults.push(propertyElement);
        }
        for (const symbolKey of Object.getOwnPropertySymbols(targetObject)) {
          if (accumulatedLength > 25) {
            objectResults.push("...");
            break;
          }
          const propertyElement = symbolKey.toString() + ": " + this.serializeItem(targetObject[symbolKey]);
          accumulatedLength += propertyElement.length;
          objectResults.push(propertyElement);
        }
      }
      if (targetObject.constructor && targetObject.constructor.name !== "Object") {
        return targetObject.constructor.name + " {" + objectResults.join(", ") + "}";
      }
      return "{" + objectResults.join(", ") + "}";
    },
    map(targetMap) {
      const mapResults = [];
      let accumulatedLength = 0;
      for (const [mapKey, mapValue] of targetMap.entries()) {
        if (accumulatedLength > 25) {
          mapResults.push("...");
          break;
        }
        const entryElement = this.serializeItem(mapKey, true) + " => " + this.serializeItem(mapValue, true);
        accumulatedLength += entryElement.length;
        mapResults.push(entryElement);
      }
      return "Map(" + targetMap.size + "){" + mapResults.join(", ") + "}";
    },
    ["map entry"](targetEntry) {
      return "{" + this.serializeItem(targetEntry[0], true) + " => " + this.serializeItem(targetEntry[1], true) + "}";
    },
    set(targetSet) {
      const setResults = [];
      let accumulatedLength = 0;
      for (const setValue of targetSet) {
        if (accumulatedLength > 25) {
          setResults.push("...");
          break;
        }
        const elementString = this.serializeItem(setValue, false);
        accumulatedLength += elementString.length;
        setResults.push(elementString);
      }
      return "Set(" + targetSet.size + "){" + setResults.join(", ") + "}";
    },
    serializeContent(targetItem, contentType) {
      if (this[contentType]) {
        return this[contentType](targetItem);
      }
      return this.serializeItem(targetItem);
    }
  };

  function serializeObjectChild(parentObject, pathKeyDescriptor, currentDepth, objectType, parentPath) {
    let resolvedChildObject;
    const childNode = {
      name: "",
      depth: currentDepth,
      toggled: false,
      objectType: objectType,
      hasChildren: false,
      path: parentPath.concat([pathKeyDescriptor]),
      children: []
    };

    switch (pathKeyDescriptor.type) {
      case "prototype":
        childNode.name = "[[Prototype]]";
        childNode.contentType = "object";
        childNode.content = owlDevtoolsSerializer.serializeItem(Object.getPrototypeOf(parentObject), true);
        childNode.hasChildren = true;
        break;
      case "set entries":
      case "map entries":
        childNode.name = "[[Entries]]";
        childNode.content = "";
        childNode.contentType = "array";
        childNode.hasChildren = true;
        break;
      case "set value":
        childNode.name = "value";
        resolvedChildObject = parentObject;
        break;
      case "map key":
        childNode.name = "key";
        resolvedChildObject = parentObject[0];
        break;
      case "map value":
        childNode.name = "value";
        resolvedChildObject = parentObject[1];
        break;
      case "getter":
        childNode.name = pathKeyDescriptor.value;
        resolvedChildObject = parentObject[pathKeyDescriptor.value];
        break;
      case "prototype getter":
      case "set entry":
      case "map entry":
      case "item":
        if (Object.getOwnPropertyDescriptor(parentObject, pathKeyDescriptor.value)?.hasOwnProperty("get")) {
          childNode.name = "get " + pathKeyDescriptor.value;
          resolvedChildObject = Object.getOwnPropertyDescriptor(parentObject, pathKeyDescriptor.value).get;
        } else {
          childNode.name = pathKeyDescriptor.value;
          if (typeof pathKeyDescriptor.value === "symbol") {
            childNode.name = pathKeyDescriptor.value.toString();
            resolvedChildObject = parentObject[pathKeyDescriptor.value];
            childNode.path[childNode.path.length - 1].symbolIndex = Object.getOwnPropertySymbols(parentObject).findIndex((symbolItem) => symbolItem === pathKeyDescriptor.value);
            childNode.path[childNode.path.length - 1].value = pathKeyDescriptor.value.toString();
          } else if (pathKeyDescriptor.hasOwnProperty("symbolIndex")) {
            resolvedChildObject = parentObject[Object.getOwnPropertySymbols(parentObject)[pathKeyDescriptor.symbolIndex]];
          } else {
            resolvedChildObject = parentObject[pathKeyDescriptor.value];
          }
        }
        if (pathKeyDescriptor.type === "map entry") {
          childNode.contentType = "array";
          childNode.hasChildren = resolvedChildObject.length > 0;
          childNode.content = owlDevtoolsSerializer.serializeContent(resolvedChildObject, pathKeyDescriptor.type);
        }
        break;
    }

    if (!childNode.contentType) {
      if (resolvedChildObject === null) {
        childNode.content = "null";
        childNode.contentType = "object";
        childNode.hasChildren = false;
      } else if (resolvedChildObject === undefined) {
        childNode.content = "undefined";
        childNode.contentType = "undefined";
        childNode.hasChildren = false;
      } else {
        const toRawFunction = window.__OWL_DEVTOOLS__?.toRaw || window.owl?.toRaw;
        const rawUnwrapped = toRawFunction ? toRawFunction(resolvedChildObject) : resolvedChildObject;
        switch (true) {
          case rawUnwrapped instanceof Map:
            childNode.contentType = "map";
            childNode.hasChildren = true;
            break;
          case rawUnwrapped instanceof Set:
            childNode.contentType = "set";
            childNode.hasChildren = true;
            break;
          case Array.isArray(rawUnwrapped):
            childNode.contentType = "array";
            childNode.hasChildren = rawUnwrapped.length > 0;
            break;
          case typeof rawUnwrapped === "function":
            childNode.contentType = "function";
            childNode.hasChildren = true;
            break;
          case typeof rawUnwrapped === "object":
            childNode.contentType = "object";
            childNode.hasChildren = Object.keys(rawUnwrapped).length > 0 || Object.getOwnPropertySymbols(rawUnwrapped).length > 0 || rawUnwrapped.constructor?.name !== "Object";
            break;
          default:
            childNode.contentType = typeof rawUnwrapped;
            childNode.hasChildren = false;
        }
        if (pathKeyDescriptor.type === "set entry") {
          childNode.content = owlDevtoolsSerializer.serializeItem(rawUnwrapped, true);
        } else {
          childNode.content = owlDevtoolsSerializer.serializeContent(rawUnwrapped, childNode.contentType);
        }
      }
    }

    return childNode;
  }

  function resolveTargetObjectFromPath(componentInstance, pathSegments) {
    let targetCursor = componentInstance;
    if (!pathSegments || pathSegments.length === 0) {
      return targetCursor;
    }
    for (const segmentDescriptor of pathSegments) {
      if (!targetCursor) {
        break;
      }
      const segmentType = segmentDescriptor.type;
      const segmentValue = segmentDescriptor.value;

      switch (segmentType) {
        case "section":
          if (segmentValue === "props") {
            targetCursor = targetCursor.props || {};
          } else if (segmentValue === "env") {
            targetCursor = targetCursor.env || {};
          } else if (segmentValue === "observedState") {
            targetCursor = targetCursor.state || targetCursor;
          } else if (segmentValue === "hooks") {
            targetCursor = targetCursor.__owl__ || {};
          } else if (segmentValue === "instance") {
            targetCursor = targetCursor;
          }
          break;
        case "prototype":
          targetCursor = Object.getPrototypeOf(targetCursor);
          break;
        case "set entries":
        case "map entries":
          targetCursor = [...targetCursor];
          break;
        case "set value":
          break;
        case "map key":
          targetCursor = targetCursor[0];
          break;
        case "map value":
          targetCursor = targetCursor[1];
          break;
        case "getter":
          try {
            targetCursor = Object.getOwnPropertyDescriptor(targetCursor, segmentValue).get.call(targetCursor);
          } catch (getterException) {
            targetCursor = "Exception: " + String(getterException);
          }
          break;
        case "prototype getter":
        case "set entry":
        case "map entry":
        case "item":
          if (segmentDescriptor.hasOwnProperty("symbolIndex") && segmentDescriptor.symbolIndex >= 0) {
            const symbolKey = Object.getOwnPropertySymbols(targetCursor)[segmentDescriptor.symbolIndex];
            if (symbolKey) {
              targetCursor = targetCursor[symbolKey];
            }
          } else if (Object.getOwnPropertyDescriptor(targetCursor, segmentValue)?.hasOwnProperty("get")) {
            try {
              targetCursor = Object.getOwnPropertyDescriptor(targetCursor, segmentValue).get.call(targetCursor);
            } catch (getterReadException) {
              targetCursor = "Exception: " + String(getterReadException);
            }
          } else {
            try {
              targetCursor = targetCursor[segmentValue];
            } catch (itemReadException) {
              targetCursor = "Exception: " + String(itemReadException);
            }
          }
          break;
      }
      if (targetCursor && typeof targetCursor === "object") {
        const toRawFunction = window.__OWL_DEVTOOLS__?.toRaw || window.owl?.toRaw;
        const rawUnwrapped = toRawFunction ? toRawFunction(targetCursor) : targetCursor;
        targetCursor = rawUnwrapped;
      }
    }
    return targetCursor;
  }

  function loadOwlObjectChildren(targetComponentId, pathSegments, currentDepth, contentType, objectType) {
    let componentRegistration = trackedOwlComponentsRegistry.get(targetComponentId);
    if (!componentRegistration) {
      for (const candidateEntry of trackedOwlComponentsRegistry.values()) {
        if (candidateEntry?.componentInstance?.__super_inspector_id__ === targetComponentId) {
          componentRegistration = candidateEntry;
          break;
        }
      }
    }
    if (!componentRegistration) {
      return { success: false, children: [], error: "Componente no encontrado" };
    }

    const componentInstance = componentRegistration.componentInstance;
    const targetObject = resolveTargetObjectFromPath(componentInstance, pathSegments);
    if (!targetObject) {
      return { success: true, children: [] };
    }

    const generatedChildren = [];
    const nextDepth = (currentDepth || 0) + 1;
    const lastKeyDescriptor = pathSegments.at(-1);

    if (lastKeyDescriptor && lastKeyDescriptor.type && lastKeyDescriptor.type.includes("entry")) {
      if (lastKeyDescriptor.type === "map entry") {
        const mapKeyNode = serializeObjectChild(targetObject, { type: "map key", childIndex: 0 }, nextDepth, objectType, pathSegments);
        generatedChildren.push(mapKeyNode);
        const mapValueNode = serializeObjectChild(targetObject, { type: "map value", childIndex: 1 }, nextDepth, objectType, pathSegments);
        generatedChildren.push(mapValueNode);
      } else if (lastKeyDescriptor.type === "set entry") {
        const setValueNode = serializeObjectChild(targetObject, { type: "set value", childIndex: 0 }, nextDepth, objectType, pathSegments);
        generatedChildren.push(setValueNode);
      }
      return { success: true, children: generatedChildren };
    }

    if (contentType === "array" || Array.isArray(targetObject)) {
      const isEntriesArray = lastKeyDescriptor && lastKeyDescriptor.type && lastKeyDescriptor.type.includes("entries");
      const arrayLength = targetObject.length;
      for (let elementIndex = 0; elementIndex < arrayLength; elementIndex += 1) {
        const childKeyDescriptor = isEntriesArray
          ? { type: lastKeyDescriptor.type.replace("entries", "entry"), value: elementIndex, childIndex: generatedChildren.length }
          : { type: "item", value: elementIndex, childIndex: generatedChildren.length };
        const childNode = serializeObjectChild(targetObject, childKeyDescriptor, nextDepth, objectType, pathSegments);
        if (childNode) {
          generatedChildren.push(childNode);
        }
      }
    } else if (contentType === "set" || contentType === "map" || targetObject instanceof Set || targetObject instanceof Map) {
      const isMapObject = contentType === "map" || targetObject instanceof Map;
      const entriesDescriptor = {
        type: (isMapObject ? "map" : "set") + " entries",
        value: "[[Entries]]",
        childIndex: generatedChildren.length
      };
      const entriesNode = serializeObjectChild(targetObject, entriesDescriptor, nextDepth, objectType, pathSegments);
      if (entriesNode) {
        generatedChildren.push(entriesNode);
      }
      Reflect.ownKeys(targetObject).sort(compareKeys).forEach((keyName) => {
        const childNode = serializeObjectChild(targetObject, { type: "item", value: keyName, childIndex: generatedChildren.length }, nextDepth, objectType, pathSegments);
        if (childNode) {
          generatedChildren.push(childNode);
        }
      });
    } else if (contentType === "object" || contentType === "function" || typeof targetObject === "object" || typeof targetObject === "function") {
      Reflect.ownKeys(targetObject).sort(compareKeys).forEach((keyName) => {
        if (keyName === "__super_inspector_id__") {
          return;
        }
        const descriptor = Object.getOwnPropertyDescriptor(targetObject, keyName);
        if (keyName !== "__proto__" && descriptor && descriptor.hasOwnProperty("get")) {
          const getterNode = {
            name: keyName,
            depth: nextDepth,
            toggled: false,
            objectType: objectType,
            path: [...pathSegments, { type: "getter", value: keyName, childIndex: generatedChildren.length }],
            contentType: "getter",
            content: "(...)",
            hasChildren: false,
            children: []
          };
          generatedChildren.push(getterNode);
          return;
        }
        const childNode = serializeObjectChild(targetObject, { type: "item", value: keyName, childIndex: generatedChildren.length }, nextDepth, objectType, pathSegments);
        if (childNode) {
          generatedChildren.push(childNode);
        }
      });
    }

    let prototypeCursor = Object.getPrototypeOf(targetObject);
    while (prototypeCursor && prototypeCursor !== Object.prototype && prototypeCursor !== Function.prototype) {
      Reflect.ownKeys(prototypeCursor).forEach((protoKey) => {
        if (protoKey !== "__proto__" && protoKey !== "constructor") {
          const descriptor = Object.getOwnPropertyDescriptor(prototypeCursor, protoKey);
          if (descriptor && descriptor.hasOwnProperty("get")) {
            const getterNode = {
              name: protoKey,
              depth: nextDepth,
              toggled: false,
              objectType: objectType,
              path: [...pathSegments, { type: "prototype getter", value: protoKey, childIndex: generatedChildren.length }],
              contentType: "getter",
              content: "(...)",
              hasChildren: false,
              children: []
            };
            generatedChildren.push(getterNode);
          }
        }
      });
      prototypeCursor = Object.getPrototypeOf(prototypeCursor);
    }

    if (targetObject && Object.getPrototypeOf(targetObject)) {
      const prototypeNode = serializeObjectChild(
        targetObject,
        { type: "prototype", childIndex: generatedChildren.length },
        nextDepth,
        objectType,
        pathSegments
      );
      if (prototypeNode) {
        generatedChildren.push(prototypeNode);
      }
    }

    return { success: true, children: generatedChildren };
  }

  function loadOwlGetterContent(targetComponentId, getterNode) {
    let componentRegistration = trackedOwlComponentsRegistry.get(targetComponentId);
    if (!componentRegistration) {
      for (const candidateEntry of trackedOwlComponentsRegistry.values()) {
        if (candidateEntry?.componentInstance?.__super_inspector_id__ === targetComponentId) {
          componentRegistration = candidateEntry;
          break;
        }
      }
    }
    if (!componentRegistration) {
      return { success: false, error: "Componente no encontrado" };
    }

    const componentInstance = componentRegistration.componentInstance;
    const evaluatedValue = resolveTargetObjectFromPath(componentInstance, getterNode.path);

    if (evaluatedValue === null || evaluatedValue === undefined) {
      getterNode.content = evaluatedValue === null ? "null" : "undefined";
      getterNode.contentType = evaluatedValue === null ? "object" : "undefined";
      getterNode.hasChildren = false;
    } else {
      const toRawFunction = window.__OWL_DEVTOOLS__?.toRaw || window.owl?.toRaw;
      const rawUnwrapped = toRawFunction ? toRawFunction(evaluatedValue) : evaluatedValue;
      switch (true) {
        case rawUnwrapped instanceof Map:
          getterNode.contentType = "map";
          getterNode.hasChildren = rawUnwrapped.size > 0;
          break;
        case rawUnwrapped instanceof Set:
          getterNode.contentType = "set";
          getterNode.hasChildren = rawUnwrapped.size > 0;
          break;
        case Array.isArray(rawUnwrapped):
          getterNode.contentType = "array";
          getterNode.hasChildren = rawUnwrapped.length > 0;
          break;
        case typeof rawUnwrapped === "function":
          getterNode.contentType = "function";
          getterNode.hasChildren = Reflect.ownKeys(rawUnwrapped).length > 0;
          break;
        case typeof rawUnwrapped === "object":
          getterNode.contentType = "object";
          getterNode.hasChildren = Reflect.ownKeys(rawUnwrapped).length > 0;
          break;
        default:
          getterNode.contentType = typeof rawUnwrapped;
          getterNode.hasChildren = false;
      }
      getterNode.content = owlDevtoolsSerializer.serializeContent(rawUnwrapped, getterNode.contentType);
    }
    return { success: true, getterNode: getterNode };
  }

  function extractOwlComponentDetails(uniqueComponentId) {
    let componentRegistration = trackedOwlComponentsRegistry.get(uniqueComponentId);
    if (!componentRegistration) {
      for (const candidateEntry of trackedOwlComponentsRegistry.values()) {
        if (candidateEntry?.componentInstance?.__super_inspector_id__ === uniqueComponentId) {
          componentRegistration = candidateEntry;
          break;
        }
      }
    }
    if (!componentRegistration) {
      const allDomElementsCollection = document.body ? document.body.getElementsByTagName("*") : [];
      const totalElementsCount = allDomElementsCollection.length;
      for (let elementIndex = 0; elementIndex < totalElementsCount; elementIndex += 1) {
        const candidateDomElement = allDomElementsCollection[elementIndex];
        const owlData = candidateDomElement.__owl__;
        if (owlData) {
          const resolvedComponent = resolveComponentFromNode(owlData) ||
                                     resolveComponentFromNode(owlData.component) ||
                                     resolveComponentFromNode(owlData.fiber) ||
                                     resolveComponentFromNode(owlData.bdom);
          if (resolvedComponent && resolvedComponent.__super_inspector_id__ === uniqueComponentId) {
            componentRegistration = {
              componentInstance: resolvedComponent,
              domElement: candidateDomElement
            };
            trackedOwlComponentsRegistry.set(uniqueComponentId, componentRegistration);
            break;
          }
        }
      }
    }
    if (!componentRegistration) {
      return {
        found: false,
        id: uniqueComponentId,
        name: "Componente Desmontado",
        template: null,
        key: null,
        category: "COMPONENT",
        parentName: "—",
        childrenNames: [],
        domSelector: "Desmontado del DOM",
        props: { toggled: true, children: [] },
        env: { toggled: false, children: [] },
        instance: { toggled: true, children: [] },
        hooks: { toggled: true, children: [] },
        observedState: { toggled: true, children: [] },
        state: {},
        instanceProperties: { toggled: true, children: [] },
        extraProperties: {},
        recordData: null,
        services: [],
        methods: [],
        getters: [],
        ancestorsChain: [],
        areaContext: { controller: null, renderer: null, activeModel: null },
        errorMessage: "Este componente fue desmontado del DOM o la vista cambió."
      };
    }

    const targetComponentInstance = componentRegistration.componentInstance;
    const constructorName = targetComponentInstance.constructor?.name || targetComponentInstance.name || "AnonymousComponent";
    const templateName = targetComponentInstance.constructor?.template || targetComponentInstance.template || null;
    const componentKey = targetComponentInstance.props?.key || targetComponentInstance.__owl__?.key || targetComponentInstance.key || null;
    const componentCategory = categorizeOwlComponent(targetComponentInstance);

    const propsPath = [{ type: "section", value: "props" }];
    const serializedPropsChildren = [];
    Reflect.ownKeys(targetComponentInstance.props || {}).sort(compareKeys).forEach((keyName) => {
      const propertyChild = serializeObjectChild(
        targetComponentInstance.props,
        { type: "item", value: keyName, childIndex: serializedPropsChildren.length },
        0,
        "props",
        propsPath
      );
      if (propertyChild) {
        serializedPropsChildren.push(propertyChild);
      }
    });

    const instancePath = [{ type: "section", value: "instance" }];
    const serializedInstanceChildren = [];
    Reflect.ownKeys(targetComponentInstance).sort(compareKeys).forEach((keyName) => {
      if (!["env", "props", "__super_inspector_id__"].includes(keyName)) {
        const instanceChild = serializeObjectChild(
          targetComponentInstance,
          { type: "item", value: keyName, childIndex: serializedInstanceChildren.length },
          0,
          "instance",
          instancePath
        );
        if (instanceChild) {
          serializedInstanceChildren.push(instanceChild);
        }
      }
    });

    let instancePrototypeCursor = Object.getPrototypeOf(targetComponentInstance);
    while (instancePrototypeCursor && instancePrototypeCursor !== Object.prototype) {
      Reflect.ownKeys(instancePrototypeCursor).forEach((protoKey) => {
        if (protoKey !== "__proto__" && protoKey !== "constructor") {
          const descriptor = Object.getOwnPropertyDescriptor(instancePrototypeCursor, protoKey);
          if (descriptor && descriptor.hasOwnProperty("get")) {
            const getterChild = {
              name: protoKey,
              depth: 0,
              toggled: false,
              objectType: "instance",
              path: [...instancePath, { type: "prototype getter", value: protoKey, childIndex: serializedInstanceChildren.length }],
              contentType: "getter",
              content: "(...)",
              hasChildren: false,
              children: []
            };
            serializedInstanceChildren.push(getterChild);
          }
        }
      });
      instancePrototypeCursor = Object.getPrototypeOf(instancePrototypeCursor);
    }

    const instancePrototypeChild = serializeObjectChild(
      targetComponentInstance,
      { type: "prototype", childIndex: serializedInstanceChildren.length },
      0,
      "instance",
      instancePath
    );
    if (instancePrototypeChild) {
      serializedInstanceChildren.push(instancePrototypeChild);
    }

    const envPath = [{ type: "section", value: "env" }];
    const serializedEnvChildren = [];
    if (targetComponentInstance.env) {
      Reflect.ownKeys(targetComponentInstance.env).sort(compareKeys).forEach((keyName) => {
        const envChild = serializeObjectChild(
          targetComponentInstance.env,
          { type: "item", value: keyName, childIndex: serializedEnvChildren.length },
          0,
          "env",
          envPath
        );
        if (envChild) {
          serializedEnvChildren.push(envChild);
        }
      });
      let envPrototypeCursor = Object.getPrototypeOf(targetComponentInstance.env);
      while (envPrototypeCursor && envPrototypeCursor !== Object.prototype) {
        Reflect.ownKeys(envPrototypeCursor).forEach((protoKey) => {
          if (protoKey !== "__proto__" && protoKey !== "constructor") {
            const descriptor = Object.getOwnPropertyDescriptor(envPrototypeCursor, protoKey);
            if (descriptor && descriptor.hasOwnProperty("get")) {
              const getterChild = {
                name: protoKey,
                depth: 0,
                toggled: false,
                objectType: "env",
                path: [...envPath, { type: "prototype getter", value: protoKey, childIndex: serializedEnvChildren.length }],
                contentType: "getter",
                content: "(...)",
                hasChildren: false,
                children: []
              };
              serializedEnvChildren.push(getterChild);
            }
          }
        });
        envPrototypeCursor = Object.getPrototypeOf(envPrototypeCursor);
      }
      const envPrototypeChild = serializeObjectChild(
        targetComponentInstance.env,
        { type: "prototype", childIndex: serializedEnvChildren.length },
        0,
        "env",
        envPath
      );
      if (envPrototypeChild) {
        serializedEnvChildren.push(envPrototypeChild);
      }
    }

    const hooksPath = [{ type: "section", value: "hooks" }];
    const serializedHooksChildren = [];
    const lifecycleHooksList = [
      "mounted",
      "patched",
      "willDestroy",
      "willPatch",
      "willStart",
      "willUnmount",
      "willUpdateProps"
    ];
    if (targetComponentInstance.__owl__) {
      Reflect.ownKeys(targetComponentInstance.__owl__).sort(compareKeys).forEach((keyName) => {
        if (lifecycleHooksList.includes(keyName)) {
          const hookChild = serializeObjectChild(
            targetComponentInstance.__owl__,
            { type: "item", value: keyName, childIndex: serializedHooksChildren.length },
            0,
            "hook",
            hooksPath
          );
          if (hookChild) {
            serializedHooksChildren.push(hookChild);
          }
        }
      });
    }

    const statePath = [{ type: "section", value: "observedState" }];
    const serializedStateChildren = [];
    const activeStateTarget = targetComponentInstance.state || null;
    if (activeStateTarget && typeof activeStateTarget === "object") {
      Reflect.ownKeys(activeStateTarget).sort(compareKeys).forEach((keyName) => {
        const stateChild = serializeObjectChild(
          activeStateTarget,
          { type: "item", value: keyName, childIndex: serializedStateChildren.length },
          0,
          "observedState",
          statePath
        );
        if (stateChild) {
          serializedStateChildren.push(stateChild);
        }
      });
    }

    const resolvedDomElement = componentRegistration.domElement || findDomElementForComponent(targetComponentInstance);
    const domSelectorText = extractDomSelectorForComponent(targetComponentInstance, resolvedDomElement);

    const parentComponent = findRealParentComponent(targetComponentInstance, resolvedDomElement);
    const parentName = parentComponent ? (parentComponent.constructor?.name || parentComponent.name || "Component") : null;

    const directChildren = findRealChildComponents(targetComponentInstance);
    const childrenNamesList = directChildren.map((childInstance) => childInstance.constructor?.name || "Component");

    const ancestorsChainList = [];
    const visitedAncestorsSet = new Set();
    let ancestorWalkCursor = parentComponent;
    while (ancestorWalkCursor && typeof ancestorWalkCursor === "object" && !visitedAncestorsSet.has(ancestorWalkCursor)) {
      visitedAncestorsSet.add(ancestorWalkCursor);
      ancestorsChainList.unshift({
        id: getOrAssignComponentStableId(ancestorWalkCursor),
        name: ancestorWalkCursor.constructor?.name || "Component",
        category: categorizeOwlComponent(ancestorWalkCursor),
        template: ancestorWalkCursor.constructor?.template || ancestorWalkCursor.template || null
      });
      ancestorWalkCursor = findRealParentComponent(ancestorWalkCursor, findDomElementForComponent(ancestorWalkCursor));
    }

    let enclosingControllerName = null;
    let enclosingRendererName = null;
    let enclosingModelName = null;

    for (const ancestorEntry of ancestorsChainList) {
      if (ancestorEntry.category === "CONTROLLER" || ancestorEntry.name.includes("Controller") || ancestorEntry.name.includes("Action")) {
        enclosingControllerName = ancestorEntry.name;
      }
      if (ancestorEntry.category === "RENDERER" || ancestorEntry.name.includes("Renderer") || ancestorEntry.name.includes("View")) {
        enclosingRendererName = ancestorEntry.name;
      }
    }
    if (componentCategory === "CONTROLLER") {
      enclosingControllerName = constructorName;
    }
    if (componentCategory === "RENDERER") {
      enclosingRendererName = constructorName;
    }

    if (targetComponentInstance.model?.root?.resModel) {
      enclosingModelName = targetComponentInstance.model.root.resModel;
    } else if (targetComponentInstance.props?.record?.resModel) {
      enclosingModelName = targetComponentInstance.props.record.resModel;
    } else if (targetComponentInstance.props?.model?.resModel) {
      enclosingModelName = targetComponentInstance.props.model.resModel;
    }

    return {
      found: true,
      id: uniqueComponentId,
      name: constructorName,
      template: templateName,
      key: componentKey,
      category: componentCategory,
      parentName: parentName,
      childrenNames: childrenNamesList,
      domSelector: domSelectorText,
      props: { toggled: true, children: serializedPropsChildren },
      env: { toggled: false, children: serializedEnvChildren },
      instance: { toggled: true, children: serializedInstanceChildren },
      hooks: { toggled: true, children: serializedHooksChildren },
      observedState: { toggled: true, children: serializedStateChildren },
      state: activeStateTarget || {},
      extraProperties: {},
      recordData: null,
      instanceProperties: { toggled: true, children: serializedInstanceChildren },
      services: [],
      methods: [],
      getters: [],
      ancestorsChain: ancestorsChainList,
      areaContext: {
        controller: enclosingControllerName,
        renderer: enclosingRendererName,
        activeModel: enclosingModelName
      }
    };
  }

  function evaluateOwlComponentGetter(targetComponentId, sectionKey, getterPropertyPath) {
    let componentRegistration = trackedOwlComponentsRegistry.get(targetComponentId);
    if (!componentRegistration) {
      for (const candidateEntry of trackedOwlComponentsRegistry.values()) {
        if (candidateEntry?.componentInstance?.__super_inspector_id__ === targetComponentId) {
          componentRegistration = candidateEntry;
          break;
        }
      }
    }
    if (!componentRegistration) {
      return {
        success: false,
        error: "Componente no encontrado en el registro"
      };
    }

    const targetComponentInstance = componentRegistration.componentInstance;
    let currentTarget = targetComponentInstance;

    if (sectionKey === "props" && targetComponentInstance.props) {
      currentTarget = targetComponentInstance.props;
    } else if (sectionKey === "env" && targetComponentInstance.env) {
      currentTarget = targetComponentInstance.env;
    } else if (sectionKey === "observedState") {
      currentTarget = targetComponentInstance.state || targetComponentInstance;
    } else if (sectionKey === "hooks" && targetComponentInstance.__owl__?.hooks) {
      currentTarget = targetComponentInstance.__owl__.hooks;
    }

    let propertySegments = [];
    if (Array.isArray(getterPropertyPath)) {
      propertySegments = getterPropertyPath;
    } else if (typeof getterPropertyPath === "string") {
      if (getterPropertyPath.startsWith("[")) {
        try {
          propertySegments = JSON.parse(getterPropertyPath);
        } catch (jsonParseException) {
          propertySegments = getterPropertyPath.split(".").filter(Boolean);
        }
      } else {
        propertySegments = getterPropertyPath.split(".").filter(Boolean);
      }
    }

    const cleanPropertySegments = propertySegments.map((segmentItem) => {
      return String(segmentItem).replace(/^\(get\)\s*/, "").trim();
    });

    for (let segmentIndex = 0; segmentIndex < cleanPropertySegments.length - 1; segmentIndex++) {
      const currentSegment = cleanPropertySegments[segmentIndex];
      if (currentTarget == null) {
        return {
          success: false,
          error: `No se puede leer la propiedad '${currentSegment}' de ${currentTarget}`
        };
      }
      currentTarget = currentTarget[currentSegment];
    }

    if (currentTarget == null) {
      return {
        success: false,
        error: "El contenedor intermedio es nulo o indefinido"
      };
    }

    const finalPropertyKey = cleanPropertySegments[cleanPropertySegments.length - 1];
    try {
      const evaluatedValue = currentTarget[finalPropertyKey];
      return {
        success: true,
        value: safeSerializeValue(evaluatedValue, 0)
      };
    } catch (evaluationException) {
      return {
        success: false,
        error: evaluationException?.message || String(evaluationException)
      };
    }
  }

  function extractPosRuntimeData() {
    const globalOdooObject = getOdooGlobalObject();
    const owlServices = getActiveOwlServices();
    let posInstance = window.posmodel || window.pos || owlServices?.pos || null;

    if (!posInstance) {
      const posContainerElement = document.querySelector(".pos, .point-of-sale");
      if (posContainerElement?.__owl__?.component?.env?.services?.pos) {
        posInstance = posContainerElement.__owl__.component.env.services.pos;
      } else if (posContainerElement?.__owl__?.component?.env?.pos) {
        posInstance = posContainerElement.__owl__.component.env.pos;
      }
    }

    if (!posInstance) {
      return {
        isPosDetected: false,
        message: "No se detecto ninguna sesion activa del Punto de Venta en esta pestaña."
      };
    }

    const activeOrderInstance = typeof posInstance.get_order === "function" ? posInstance.get_order() : (posInstance.selectedOrder || null);
    const cashierData = typeof posInstance.get_cashier === "function" ? posInstance.get_cashier() : (posInstance.cashier || null);
    const configData = posInstance.config || {};
    const sessionData = posInstance.pos_session || posInstance.session || {};

    let orderDetails = null;
    if (activeOrderInstance) {
      const orderLinesList = [];
      const rawLines = typeof activeOrderInstance.get_orderlines === "function" ? activeOrderInstance.get_orderlines() : (activeOrderInstance.lines || []);
      for (const singleLine of rawLines) {
        const productInstance = typeof singleLine.get_product === "function" ? singleLine.get_product() : singleLine.product_id;
        const productName = productInstance?.display_name || productInstance?.name || "Producto sin nombre";
        const quantityNumber = typeof singleLine.get_quantity === "function" ? singleLine.get_quantity() : (singleLine.qty || 1);
        const unitPriceNumber = typeof singleLine.get_unit_price === "function" ? singleLine.get_unit_price() : (singleLine.price_unit || 0);
        const discountNumber = typeof singleLine.get_discount === "function" ? singleLine.get_discount() : (singleLine.discount || 0);
        const subtotalNumber = typeof singleLine.get_price_without_tax === "function" ? singleLine.get_price_without_tax() : (singleLine.price_subtotal || 0);
        const totalNumber = typeof singleLine.get_price_with_tax === "function" ? singleLine.get_price_with_tax() : (singleLine.price_subtotal_incl || 0);
        const customerNoteText = typeof singleLine.get_customer_note === "function" ? singleLine.get_customer_note() : (singleLine.customer_note || "");

        orderLinesList.push({
          productName: productName,
          quantity: quantityNumber,
          unitPrice: unitPriceNumber,
          discount: discountNumber,
          priceSubtotal: subtotalNumber,
          priceTotal: totalNumber,
          customerNote: customerNoteText
        });
      }

      const clientPartner = typeof activeOrderInstance.get_partner === "function" ? activeOrderInstance.get_partner() : (activeOrderInstance.partner || null);
      const totalWithoutTaxNumber = typeof activeOrderInstance.get_total_without_tax === "function" ? activeOrderInstance.get_total_without_tax() : 0;
      const totalTaxNumber = typeof activeOrderInstance.get_total_tax === "function" ? activeOrderInstance.get_total_tax() : 0;
      const totalWithTaxNumber = typeof activeOrderInstance.get_total_with_tax === "function" ? activeOrderInstance.get_total_with_tax() : 0;

      orderDetails = {
        name: typeof activeOrderInstance.get_name === "function" ? activeOrderInstance.get_name() : (activeOrderInstance.name || "Pedido Activo"),
        lines: orderLinesList,
        clientName: clientPartner?.name || "Cliente General (Sin seleccionar)",
        clientEmail: clientPartner?.email || "—",
        clientPhone: clientPartner?.phone || "—",
        clientVat: clientPartner?.vat || "—",
        totalWithoutTax: totalWithoutTaxNumber,
        totalTax: totalTaxNumber,
        totalWithTax: totalWithTaxNumber
      };
    }

    let cachedProductsCount = 0;
    if (posInstance.db?.product_by_id) {
      cachedProductsCount = Object.keys(posInstance.db.product_by_id).length;
    } else if (posInstance.models?.["product.product"]) {
      cachedProductsCount = Array.isArray(posInstance.models["product.product"]) ? posInstance.models["product.product"].length : 0;
    }

    let cachedPartnersCount = 0;
    if (posInstance.db?.partner_by_id) {
      cachedPartnersCount = Object.keys(posInstance.db.partner_by_id).length;
    }

    const paymentMethodsList = [];
    const rawPaymentMethods = posInstance.payment_methods || [];
    for (const paymentMethodItem of rawPaymentMethods) {
      paymentMethodsList.push({
        id: paymentMethodItem.id,
        name: paymentMethodItem.name,
        isCash: Boolean(paymentMethodItem.is_cash_count)
      });
    }

    return {
      isPosDetected: true,
      configName: configData.name || "TPV",
      sessionName: sessionData.name || "Sesión TPV",
      cashierName: cashierData?.name || "Cajero no identificado",
      currencySymbol: posInstance.currency?.symbol || "$",
      currentOrder: orderDetails,
      cachedProductsCount: cachedProductsCount,
      cachedPartnersCount: cachedPartnersCount,
      paymentMethods: paymentMethodsList,
      posConfigDetails: safeSerializeValue(configData)
    };
  }

  let activeHighlightTimer = null;
  let activeHighlightFadeTimer = null;

  function highlightOwlDomComponent(uniqueComponentId, shouldScrollIntoView = true) {
    clearTimeout(activeHighlightTimer);
    clearTimeout(activeHighlightFadeTimer);

    let componentRegistration = trackedOwlComponentsRegistry.get(uniqueComponentId);
    if (!componentRegistration) {
      for (const candidateEntry of trackedOwlComponentsRegistry.values()) {
        if (candidateEntry?.componentInstance?.__super_inspector_id__ === uniqueComponentId) {
          componentRegistration = candidateEntry;
          break;
        }
      }
    }
    if (!componentRegistration) {
      const allDomElementsCollection = document.body ? document.body.getElementsByTagName("*") : [];
      const totalElementsCount = allDomElementsCollection.length;
      for (let elementIndex = 0; elementIndex < totalElementsCount; elementIndex += 1) {
        const candidateDomElement = allDomElementsCollection[elementIndex];
        const owlData = candidateDomElement.__owl__;
        if (owlData) {
          const resolvedComponent = resolveComponentFromNode(owlData) ||
                                     resolveComponentFromNode(owlData.component) ||
                                     resolveComponentFromNode(owlData.fiber) ||
                                     resolveComponentFromNode(owlData.bdom);
          if (resolvedComponent && resolvedComponent.__super_inspector_id__ === uniqueComponentId) {
            componentRegistration = {
              componentInstance: resolvedComponent,
              domElement: candidateDomElement
            };
            trackedOwlComponentsRegistry.set(uniqueComponentId, componentRegistration);
            break;
          }
        }
      }
    }
    if (!componentRegistration) {
      return false;
    }
    const targetElement = componentRegistration.domElement || findDomElementForComponent(componentRegistration.componentInstance);
    if (!targetElement || !(targetElement instanceof HTMLElement) || !targetElement.isConnected) {
      return false;
    }

    const viewportWidth = window.innerWidth || document.documentElement.clientWidth;
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
    let initialBoundingRect = targetElement.getBoundingClientRect();
    const isAlreadyFullyVisible = (
      initialBoundingRect.top >= 0 &&
      initialBoundingRect.left >= 0 &&
      initialBoundingRect.bottom <= viewportHeight &&
      initialBoundingRect.right <= viewportWidth &&
      initialBoundingRect.width > 0 &&
      initialBoundingRect.height > 0
    );

    if (shouldScrollIntoView && !isAlreadyFullyVisible) {
      targetElement.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "auto" });
      initialBoundingRect = targetElement.getBoundingClientRect();
    }

    let existingPulseBox = document.getElementById("odoo-owl-highlight-pulse-box");
    if (!existingPulseBox) {
      existingPulseBox = document.createElement("div");
      existingPulseBox.id = "odoo-owl-highlight-pulse-box";
      document.body.appendChild(existingPulseBox);
    }

    const isDarkModeActive = (
      document.body.classList.contains("o_dark_mode") ||
      document.documentElement.getAttribute("data-color-scheme") === "dark" ||
      localStorage.getItem("odoo_inspector_theme_preference") === "dark" ||
      window.matchMedia("(prefers-color-scheme: dark)").matches
    );

    existingPulseBox.style.position = "fixed";
    existingPulseBox.style.top = `${initialBoundingRect.top}px`;
    existingPulseBox.style.left = `${initialBoundingRect.left}px`;
    existingPulseBox.style.width = `${initialBoundingRect.width}px`;
    existingPulseBox.style.height = `${initialBoundingRect.height}px`;
    existingPulseBox.style.border = isDarkModeActive ? "2px solid #BA85AC" : "2px solid #714B67";
    existingPulseBox.style.backgroundColor = isDarkModeActive ? "rgba(186, 133, 172, 0.22)" : "rgba(113, 75, 103, 0.16)";
    existingPulseBox.style.boxShadow = isDarkModeActive ? "0 0 16px rgba(186, 133, 172, 0.55)" : "0 0 14px rgba(113, 75, 103, 0.35)";
    existingPulseBox.style.zIndex = "2147483640";
    existingPulseBox.style.pointerEvents = "none";
    existingPulseBox.style.borderRadius = "5px";
    existingPulseBox.style.transition = "opacity 0.25s ease";
    existingPulseBox.style.opacity = "1";
    existingPulseBox.style.display = "block";

    activeHighlightTimer = setTimeout(() => {
      existingPulseBox.style.opacity = "0";
      activeHighlightFadeTimer = setTimeout(() => {
        existingPulseBox.remove();
      }, 300);
    }, 2200);

    return true;
  }

  let isBridgeDisabled = Boolean(window.__ODOO_SUPER_INSPECTOR_BRIDGE_DISABLED__);
  let activeActionDomObserver = null;
  let isNavigationListenersAttached = false;
  let lastDispatchedNavigationSignature = "";
  let navigationChangeDebounceTimer = null;

  function disableBridgeRuntime() {
    isBridgeDisabled = true;
    window.__ODOO_SUPER_INSPECTOR_BRIDGE_DISABLED__ = true;
    if (navigationChangeDebounceTimer) {
      clearTimeout(navigationChangeDebounceTimer);
      navigationChangeDebounceTimer = null;
    }
    try {
      stopOwlElementPicker();
    } catch (stopPickerException) {
    }
    if (activeActionDomObserver) {
      activeActionDomObserver.disconnect();
      activeActionDomObserver = null;
    }
    window.removeEventListener("popstate", scheduleNavigationChangeNotification);
    window.removeEventListener("hashchange", scheduleNavigationChangeNotification);
    isNavigationListenersAttached = false;
  }

  function enableBridgeRuntime() {
    isBridgeDisabled = false;
    window.__ODOO_SUPER_INSPECTOR_BRIDGE_DISABLED__ = false;
    attachNavigationObservers();
    window.postMessage({
      direction: "ODOO_BRIDGE_READY"
    }, "*");
  }

  window.addEventListener("message", async (incomingWindowMessageEvent) => {
    if (incomingWindowMessageEvent.source !== window) {
      return;
    }
    const incomingDataPayload = incomingWindowMessageEvent.data;
    if (!incomingDataPayload || incomingDataPayload.direction !== "CONTENT_TO_ODOO_BRIDGE") {
      return;
    }

    const requestedActionType = incomingDataPayload.actionType;
    if (requestedActionType === "DISABLE_BRIDGE") {
      disableBridgeRuntime();
      return;
    }
    if (requestedActionType === "ENABLE_BRIDGE") {
      enableBridgeRuntime();
      return;
    }
    if (isBridgeDisabled || window.__ODOO_SUPER_INSPECTOR_BRIDGE_DISABLED__) {
      return;
    }

    const requestCorrelationIdentifier = incomingDataPayload.correlationId;

    function postResponseToContentScript(correlationIdentifier, payloadData, errorMessage = null) {
      let serializedString = null;
      try {
        serializedString = JSON.stringify(payloadData);
      } catch (serializationException) {
        serializedString = null;
      }
      try {
        window.postMessage({
          direction: "ODOO_BRIDGE_TO_CONTENT",
          correlationId: correlationIdentifier,
          serializedPayloadString: serializedString,
          resultPayload: serializedString ? null : payloadData,
          errorMessage: errorMessage
        }, "*");
      } catch (postCloneException) {
        window.postMessage({
          direction: "ODOO_BRIDGE_TO_CONTENT",
          correlationId: correlationIdentifier,
          serializedPayloadString: serializedString,
          resultPayload: null,
          errorMessage: errorMessage || (serializedString ? null : postCloneException?.message)
        }, "*");
      }
    }

    try {
      if (requestedActionType === "DETECT_INSTANCE") {
        const environmentSummary = await detectActiveOdooEnvironment();
        postResponseToContentScript(requestCorrelationIdentifier, environmentSummary);
        return;
      }

      if (requestedActionType === "INSPECT_FIELD") {
        const fieldInspectionResult = await inspectFieldDeepMetadata(
          incomingDataPayload.targetModelName,
          incomingDataPayload.targetFieldName
        );
        postResponseToContentScript(requestCorrelationIdentifier, fieldInspectionResult);
        return;
      }

      if (requestedActionType === "INSPECT_ACTIVE_RECORD") {
        try {
          const activeRecordInspectionResult = await inspectActiveRecordFullData(
            incomingDataPayload.targetModelName,
            incomingDataPayload.targetRecordId
          );
          let sanitizedResultPayload = activeRecordInspectionResult;
          try {
            sanitizedResultPayload = JSON.parse(JSON.stringify(activeRecordInspectionResult));
          } catch (jsonSanitizationException) {
          }
          postResponseToContentScript(requestCorrelationIdentifier, sanitizedResultPayload);
        } catch (activeRecordInspectionException) {
          postResponseToContentScript(
            requestCorrelationIdentifier,
            {
              recordFound: false,
              errorMessage: activeRecordInspectionException?.message ? `Error al inspeccionar registro: ${activeRecordInspectionException.message}` : "No se pudieron obtener los datos del registro activo."
            },
            activeRecordInspectionException?.message || null
          );
        }
        return;
      }

      if (requestedActionType === "INSPECT_RELATED_RECORDS") {
        const relatedRecordsResult = await fetchRelatedModelRecords(
          incomingDataPayload.relatedModelName,
          incomingDataPayload.relatedRecordIds,
          incomingDataPayload.requestedFieldNames
        );
        postResponseToContentScript(requestCorrelationIdentifier, relatedRecordsResult);
        return;
      }

      if (requestedActionType === "INSPECT_VIEWS") {
        const viewsInspectionResult = await inspectActiveViewHierarchy(
          incomingDataPayload.targetModelName,
          incomingDataPayload.targetViewTypeName
        );
        postResponseToContentScript(requestCorrelationIdentifier, viewsInspectionResult);
        return;
      }

      if (requestedActionType === "CREATE_INHERITED_VIEW") {
        const viewCreationOutcome = await createInheritedViewInDatabase(incomingDataPayload);
        postResponseToContentScript(requestCorrelationIdentifier, viewCreationOutcome);
        return;
      }

      if (requestedActionType === "FETCH_VIEW_ACCESS_AND_CHILDREN") {
        const accessAndChildrenResult = await fetchViewAccessAndChildrenData(
          incomingDataPayload.targetParentViewId,
          incomingDataPayload.targetModelName
        );
        postResponseToContentScript(requestCorrelationIdentifier, accessAndChildrenResult);
        return;
      }

      if (requestedActionType === "CREATE_MODEL_ACCESS_RIGHT") {
        const accessCreationOutcome = await createModelAccessRightInDatabase(incomingDataPayload);
        postResponseToContentScript(requestCorrelationIdentifier, accessCreationOutcome);
        return;
      }

      if (requestedActionType === "ASSIGN_VIEW_SECURITY_GROUPS") {
        const assignOutcome = await assignSecurityGroupsToViewInDatabase(
          incomingDataPayload.targetViewId,
          incomingDataPayload.targetGroupIds
        );
        postResponseToContentScript(requestCorrelationIdentifier, assignOutcome);
        return;
      }

      if (requestedActionType === "INSPECT_MENU") {
        const menuInspectionResult = await inspectActiveMenuHierarchy(
          incomingDataPayload.targetMenuId,
          incomingDataPayload.targetActionId,
          incomingDataPayload.targetModelName,
          incomingDataPayload.targetMenuXmlId,
          incomingDataPayload.targetMenuLabel
        );
        postResponseToContentScript(requestCorrelationIdentifier, menuInspectionResult);
        return;
      }

      if (requestedActionType === "SEARCH_MODELS") {
        const matchedModels = await searchAvailableModels(incomingDataPayload.searchQuery);
        postResponseToContentScript(requestCorrelationIdentifier, matchedModels);
        return;
      }

      if (requestedActionType === "SEARCH_FIELDS") {
        const matchedFields = await searchModelFields(
          incomingDataPayload.targetModelName,
          incomingDataPayload.searchQuery
        );
        postResponseToContentScript(requestCorrelationIdentifier, matchedFields);
        return;
      }

      if (requestedActionType === "FETCH_MODEL_ACTIONS") {
        const actionsCatalogResult = await fetchModelActionsCatalog(incomingDataPayload.targetModelName);
        postResponseToContentScript(requestCorrelationIdentifier, actionsCatalogResult);
        return;
      }

      if (requestedActionType === "EXECUTE_ORM_METHOD") {
        const directExecutionResult = await executeDirectOrmCall(
          incomingDataPayload.targetModelName,
          incomingDataPayload.targetMethodName,
          incomingDataPayload.positionalArguments,
          incomingDataPayload.keywordArguments
        );
        postResponseToContentScript(requestCorrelationIdentifier, directExecutionResult);
        return;
      }

      if (requestedActionType === "SWITCH_DEBUG_MODE") {
        toggleOdooDebugMode(incomingDataPayload.targetDebugLevel);
        return;
      }

      if (requestedActionType === "INSPECT_OWL_TREE") {
        const owlTreeResult = extractFullOwlComponentTree();
        postResponseToContentScript(requestCorrelationIdentifier, owlTreeResult);
        return;
      }

      if (requestedActionType === "INSPECT_OWL_COMPONENT") {
        try {
          const componentDetailsResult = extractOwlComponentDetails(incomingDataPayload.targetComponentId);
          postResponseToContentScript(requestCorrelationIdentifier, componentDetailsResult);
        } catch (extractComponentException) {
          postResponseToContentScript(requestCorrelationIdentifier, {
            found: false,
            errorMessage: extractComponentException.message
          });
        }
        return;
      }

      if (requestedActionType === "LOAD_OWL_OBJECT_CHILDREN") {
        try {
          const loadedChildrenResult = loadOwlObjectChildren(
            incomingDataPayload.targetComponentId,
            incomingDataPayload.pathSegments,
            incomingDataPayload.currentDepth,
            incomingDataPayload.contentType,
            incomingDataPayload.objectType
          );
          postResponseToContentScript(requestCorrelationIdentifier, loadedChildrenResult);
        } catch (loadChildrenException) {
          postResponseToContentScript(requestCorrelationIdentifier, {
            success: false,
            children: [],
            error: loadChildrenException?.message || String(loadChildrenException)
          });
        }
        return;
      }

      if (requestedActionType === "LOAD_OWL_GETTER_CONTENT") {
        try {
          const loadedGetterResult = loadOwlGetterContent(
            incomingDataPayload.targetComponentId,
            incomingDataPayload.getterNode
          );
          postResponseToContentScript(requestCorrelationIdentifier, loadedGetterResult);
        } catch (loadGetterException) {
          postResponseToContentScript(requestCorrelationIdentifier, {
            success: false,
            error: loadGetterException?.message || String(loadGetterException)
          });
        }
        return;
      }

      if (requestedActionType === "EVALUATE_OWL_GETTER") {
        const evaluationOutcome = evaluateOwlComponentGetter(
          incomingDataPayload.targetComponentId,
          incomingDataPayload.sectionKey,
          incomingDataPayload.getterPropertyPath
        );
        postResponseToContentScript(requestCorrelationIdentifier, evaluationOutcome);
        return;
      }

      if (requestedActionType === "INSPECT_POS_STATE") {
        const posStateResult = extractPosRuntimeData();
        postResponseToContentScript(requestCorrelationIdentifier, posStateResult);
        return;
      }

      if (requestedActionType === "HIGHLIGHT_OWL_COMPONENT") {
        const highlightOutcome = highlightOwlDomComponent(
          incomingDataPayload.targetComponentId,
          incomingDataPayload.shouldScrollIntoView !== false
        );
        postResponseToContentScript(requestCorrelationIdentifier, { success: highlightOutcome });
        return;
      }

      if (requestedActionType === "START_OWL_ELEMENT_PICKER") {
        startOwlElementPicker((pickedComponentResult) => {
          window.postMessage({
            direction: "ODOO_BRIDGE_TO_CONTENT",
            isEventNotification: true,
            eventType: "OWL_COMPONENT_PICKED",
            payload: pickedComponentResult
          }, "*");
        });
        postResponseToContentScript(requestCorrelationIdentifier, { success: true });
        return;
      }

      if (requestedActionType === "STOP_OWL_ELEMENT_PICKER") {
        stopOwlElementPicker();
        postResponseToContentScript(requestCorrelationIdentifier, { success: true });
        return;
      }
    } catch (unhandledBridgeException) {
      postResponseToContentScript(
        requestCorrelationIdentifier,
        null,
        unhandledBridgeException?.message || "Error procesando solicitud en puente Odoo"
      );
    }
  });

  async function checkAndDispatchNavigationChange() {
    if (isBridgeDisabled || window.__ODOO_SUPER_INSPECTOR_BRIDGE_DISABLED__) {
      return;
    }
    try {
      const freshEnvironmentDetails = await detectActiveOdooEnvironment();
      if (!freshEnvironmentDetails || !freshEnvironmentDetails.isOdooDetected) {
        return;
      }
      const activeSignature = `${freshEnvironmentDetails.activeModelName || ""}|${freshEnvironmentDetails.activeRecordId || ""}|${freshEnvironmentDetails.activeActionIdentifier || ""}|${freshEnvironmentDetails.activeViewType || ""}|${freshEnvironmentDetails.activeMenuIdentifier || ""}`;
      if (activeSignature !== lastDispatchedNavigationSignature) {
        lastDispatchedNavigationSignature = activeSignature;
        window.postMessage({
          direction: "ODOO_BRIDGE_TO_CONTENT",
          isEventNotification: true,
          eventType: "ODOO_NAVIGATION_CHANGED",
          payload: freshEnvironmentDetails
        }, "*");
      }
    } catch (navigationDetectionError) {
    }
  }

  function scheduleNavigationChangeNotification() {
    if (isBridgeDisabled || window.__ODOO_SUPER_INSPECTOR_BRIDGE_DISABLED__) {
      return;
    }
    if (navigationChangeDebounceTimer) {
      clearTimeout(navigationChangeDebounceTimer);
    }
    navigationChangeDebounceTimer = setTimeout(() => {
      checkAndDispatchNavigationChange();
    }, 200);
  }

  function attachNavigationObservers() {
    if (isNavigationListenersAttached || isBridgeDisabled || window.__ODOO_SUPER_INSPECTOR_BRIDGE_DISABLED__) {
      return;
    }
    isNavigationListenersAttached = true;

    window.addEventListener("popstate", scheduleNavigationChangeNotification);
    window.addEventListener("hashchange", scheduleNavigationChangeNotification);

    try {
      const activeOwlServices = getActiveOwlServices();
      if (activeOwlServices?.action?.bus) {
        activeOwlServices.action.bus.addEventListener("ACTION_MANAGER:UPDATE", scheduleNavigationChangeNotification);
        activeOwlServices.action.bus.addEventListener("ACTION_MANAGER:UI-UPDATED", scheduleNavigationChangeNotification);
      }
    } catch (busAttachmentError) {
    }

    const domActionContainer = document.querySelector(".o_action_manager") || document.body;
    if (domActionContainer && typeof MutationObserver !== "undefined") {
      activeActionDomObserver = new MutationObserver(() => {
        scheduleNavigationChangeNotification();
      });
      activeActionDomObserver.observe(domActionContainer, {
        childList: true,
        subtree: false
      });
    }
  }

  function initializeNavigationChangeObserver() {
    if (!window.__ODOO_SUPER_INSPECTOR_HISTORY_PATCHED__) {
      window.__ODOO_SUPER_INSPECTOR_HISTORY_PATCHED__ = true;

      const originalHistoryPushState = window.history.pushState;
      if (typeof originalHistoryPushState === "function") {
        window.history.pushState = function(...historyArguments) {
          const executionResult = originalHistoryPushState.apply(this, historyArguments);
          if (!window.__ODOO_SUPER_INSPECTOR_BRIDGE_DISABLED__) {
            scheduleNavigationChangeNotification();
          }
          return executionResult;
        };
      }

      const originalHistoryReplaceState = window.history.replaceState;
      if (typeof originalHistoryReplaceState === "function") {
        window.history.replaceState = function(...historyArguments) {
          const executionResult = originalHistoryReplaceState.apply(this, historyArguments);
          if (!window.__ODOO_SUPER_INSPECTOR_BRIDGE_DISABLED__) {
            scheduleNavigationChangeNotification();
          }
          return executionResult;
        };
      }
    }

    attachNavigationObservers();
  }

  if (!isBridgeDisabled) {
    initializeNavigationChangeObserver();
    window.__ODOO_SUPER_INSPECTOR_BRIDGE_READY__ = true;
    window.postMessage({
      direction: "ODOO_BRIDGE_READY"
    }, "*");
  }
})();
