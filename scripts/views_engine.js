const ViewsEngine = {
  formatInheritanceTree: (viewHierarchyData) => {
    if (!viewHierarchyData || viewHierarchyData.inspectionError) {
      return {
        hasViews: false,
        errorMessage: viewHierarchyData ? viewHierarchyData.inspectionError : "Sin datos de vistas disponibles"
      };
    }

    const rootViewElement = viewHierarchyData.rootView;
    const inheritedViewsList = viewHierarchyData.inheritedViewsList || [];

    const studioViewsCount = inheritedViewsList.filter((viewItem) => viewItem.isStudioGenerated).length;
    const customViewsCount = inheritedViewsList.filter((viewItem) => viewItem.editionCategory === "CUSTOM").length;
    const enterpriseViewsCount = inheritedViewsList.filter((viewItem) => viewItem.editionCategory === "ENTERPRISE").length;
    const communityViewsCount = inheritedViewsList.filter((viewItem) => viewItem.editionCategory === "COMMUNITY").length;

    return {
      hasViews: Boolean(rootViewElement || inheritedViewsList.length > 0),
      rootView: rootViewElement,
      inheritedViews: inheritedViewsList,
      summaryStatistics: {
        totalInheritedViews: inheritedViewsList.length,
        studioCount: studioViewsCount,
        customCount: customViewsCount,
        enterpriseCount: enterpriseViewsCount,
        communityCount: communityViewsCount
      }
    };
  },

  generateInheritanceInstructionSummary: (targetModelName, rootViewRecord) => {
    const parentViewXmlReference = rootViewRecord?.xmlIdentifier || "modulo_base.identificador_vista_padre";
    const recommendedXmlTemplate = `<record id="view_${targetModelName.replace(/\./g, "_")}_inherit_custom" model="ir.ui.view">
    <field name="name">${targetModelName}.form.inherit.custom</field>
    <field name="model">${targetModelName}</field>
    <field name="inherit_id" ref="${parentViewXmlReference}"/>
    <field name="priority">20</field>
    <field name="arch" type="xml">
        <xpath expr="//sheet" position="inside">
            <field name="custom_field_placeholder"/>
        </xpath>
    </field>
</record>`;

    return {
      suggestedXmlSnippet: recommendedXmlTemplate,
      odooTechnicalMenuPath: "Ajustes > Tecnico > Interfaz de usuario > Vistas",
      modelTarget: targetModelName
    };
  }
};
