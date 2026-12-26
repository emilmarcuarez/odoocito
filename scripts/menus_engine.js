const MenusEngine = {
  formatMenuHierarchyData: (menuRawData) => {
    if (!menuRawData || menuRawData.menuInspectionError || menuRawData.inspectionError || menuRawData.hasMenuData === false) {
      return {
        hasMenuData: false,
        errorMessage: menuRawData ? (menuRawData.menuInspectionError || menuRawData.inspectionError || menuRawData.errorMessage) : "Sin datos de menu disponibles"
      };
    }

    const actionDataRecord = menuRawData.actionDetails;
    const rawBreadcrumbChain = menuRawData.breadcrumbChain || menuRawData.breadcrumbTrail || [];
    const formattedBreadcrumbs = rawBreadcrumbChain.map((breadcrumbEntry) => {
      if (typeof breadcrumbEntry === "string") {
        return breadcrumbEntry;
      }
      return breadcrumbEntry.displayName || breadcrumbEntry.name || String(breadcrumbEntry.id || "");
    }).filter(Boolean);

    const resolvedMenuId = menuRawData.menuIdentifier || menuRawData.menuId;
    const resolvedMenuLabel = menuRawData.menuLabelName || menuRawData.displayName || menuRawData.name || "Elemento de menú";
    const resolvedXmlId = menuRawData.menuXmlIdentifier || menuRawData.xmlIdentifier || "no_xml_id";
    const resolvedModule = menuRawData.menuOriginModule || menuRawData.moduleName || "custom";
    const resolvedCategory = menuRawData.menuEditionCategory || menuRawData.editionCategory || "COMMUNITY";

    return {
      hasMenuData: Boolean(resolvedMenuId || actionDataRecord || (resolvedMenuLabel && resolvedMenuLabel !== "Sin menu seleccionado")),
      menuIdentifier: resolvedMenuId,
      menuLabel: resolvedMenuLabel,
      breadcrumbChain: formattedBreadcrumbs,
      xmlIdentifier: resolvedXmlId,
      originModule: resolvedModule,
      editionCategory: resolvedCategory,
      securityGroupCount: menuRawData.menuSecurityGroupIds ? menuRawData.menuSecurityGroupIds.length : 0,
      action: actionDataRecord ? {
        id: actionDataRecord.actionId || actionDataRecord.id,
        name: actionDataRecord.actionName || actionDataRecord.name,
        resModel: actionDataRecord.resModel,
        viewMode: actionDataRecord.viewMode,
        domainExpression: actionDataRecord.domainExpression || actionDataRecord.domainFilter || "",
        contextExpression: actionDataRecord.contextExpression || actionDataRecord.contextDictionary || "",
        targetWindow: actionDataRecord.targetWindow || actionDataRecord.targetMode || "current"
      } : null,
      odooTechnicalMenuPath: "Ajustes > Tecnico > Interfaz de usuario > Elementos de menu"
    };
  },

  generateMenuXmlTemplate: (menuNameLabel, parentXmlIdentifier, actionXmlIdentifier) => {
    const sanitizedIdentifier = String(menuNameLabel || "menu").toLowerCase().replace(/[^a-z0-9]/g, "_");
    return `<menuitem id="menu_${sanitizedIdentifier}_root"
    name="${menuNameLabel}"
    parent="${parentXmlIdentifier || 'base.menu_custom'}"
    action="${actionXmlIdentifier || 'action_custom_id'}"
    sequence="10"
    groups="base.group_user"/>`;
  }
};
