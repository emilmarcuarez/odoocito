const EducationalGuidesRegistry = {
  getMenuTechnicalGuide: () => {
    return {
      title: "Guia de Administracion y Creacion de Menus",
      odooBackendPath: "Ajustes > Tecnico > Interfaz de usuario > Elementos de menu",
      description: "Los menus en Odoo organizan la jerarquia de navegacion y disparan acciones de ventana hacia los modelos.",
      xmlSnippet: `<menuitem id="menu_custom_section"
          name="Nombre Visible del Menu"
          parent="nombre_modulo_origen.menu_padre_identificador"
          action="nombre_modulo_origen.action_identificador"
          sequence="15"
          groups="base.group_user"/>`,
      steps: [
        "1. Localizar el identificador XML del menu padre para anidar correctamente la nueva opcion.",
        "2. Definir la accion de ventana vinculada (ir.actions.act_window) indicando el modelo destino y las vistas permitidas.",
        "3. Asignar el orden numerico mediante el atributo sequence (menor valor indica posicion prioritaria).",
        "4. Restringir la visibilidad asignando grupos de seguridad tecnicos en el atributo groups."
      ]
    };
  },

  getViewInheritanceGuide: () => {
    return {
      title: "Guia de Herencia y Creacion de Vistas",
      odooBackendPath: "Ajustes > Tecnico > Interfaz de usuario > Vistas",
      description: "Las vistas heredadas permiten inyectar campos y modificar comportamientos sin alterar el codigo original del nucleo.",
      xmlSnippet: `<record id="view_modelo_form_inherit_modulo" model="ir.ui.view">
    <field name="name">modelo.form.inherit.modulo</field>
    <field name="model">nombre.del.modelo</field>
    <field name="inherit_id" ref="modulo_original.view_original_id"/>
    <field name="priority">16</field>
    <field name="arch" type="xml">
        <xpath expr="//field[@name='campo_de_referencia']" position="after">
            <field name="nuevo_campo_personalizado" invisible="condicion == False"/>
        </xpath>
    </field>
</record>`,
      xpathPositions: [
        "position='after': Inserta el nodo inmediatamente posterior al elemento referenciado.",
        "position='before': Inserta el nodo inmediatamente anterior al elemento referenciado.",
        "position='inside': Agrega el nodo como ultimo hijo dentro del elemento contenedor (ej. pagina de notebook o group).",
        "position='replace': Sustituye completamente el elemento existente.",
        "position='attributes': Altera modificadores del nodo original sin mover su estructura (invisible, readonly, required)."
      ]
    };
  },

  getFieldDevelopmentGuide: () => {
    return {
      title: "Guia de Desarrollo de Campos y Logica ORM",
      pythonSnippet: `calculated_total_amount = fields.Float(
    string="Importe Calculado",
    compute="_compute_calculated_total_amount",
    store=True,
    readonly=True
)

@api.depends("line_ids.price_subtotal", "tax_rate_percentage")
def _compute_calculated_total_amount(self):
    for active_record_entry in self:
        aggregated_sum = sum(active_record_entry.line_ids.mapped("price_subtotal"))
        active_record_entry.calculated_total_amount = aggregated_sum * (1.0 + active_record_entry.tax_rate_percentage / 100.0)

@api.constrains("calculated_total_amount")
def _check_calculated_total_amount(self):
    for active_record_entry in self:
        if active_record_entry.calculated_total_amount < 0.0:
            raise ValidationError("El importe total calculado no puede ser un valor negativo.")`
    };
  }
};
