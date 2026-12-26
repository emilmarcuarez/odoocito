# Odoocito - Extension de Inspeccion Profunda y Desarrollo para Odoo ERP

**Odoocito** es una extension de nivel profesional para el desarrollo, auditoria e ingenieria inversa en Odoo ERP. Funciona de manera universal en todas las versiones modernas de Odoo (**14.0, 15.0, 16.0, 17.0, 18.0, 19.0 y v20+**), tanto en ediciones **Community** como **Enterprise**, asi como en despliegues con **Odoo Studio**.

Proporciona a desarrolladores, consultores tecnicos y arquitectos una suite completa de herramientas integradas en el navegador: inspeccion visual de campos, analisis del ciclo de vida y trazabilidad de ejecucion, arbol jerarquico de vistas con creacion de vistas heredadas y gestion de permisos ACL en vivo, inspeccion reactiva de componentes OWL y PoS, catalogo de automatizaciones y una consola Shell ORM interactiva con persistencia local.

> **Instalacion Oficial (Mozilla Firefox):** Puedes instalar Odoocito directamente desde [Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/odoo-super-inspector/). **Hasta el momento, la extension esta disponible unicamente para Mozilla Firefox.**

---

## Modulos y Funcionalidades Principales

### 1. Panel Lateral Reactivo (Viewport Docked)
- **Interfaz Fluida y Minimalista:** Se integra directamente en la ventana de Odoo ocupando el 25% del ancho de la pantalla (o expandible a pantalla completa en sus herramientas modales).
- **Tema Claro y Tema Oscuro:** Alternancia instantanea con persistencia visual y contraste optimizado.
- **Atajo Rapido de Teclado:** Abrir o cerrar en cualquier momento con `Alt + O`. Al presionar la tecla `c` o `C` fuera de campos de texto, el panel se cierra de inmediato.
- **Boton Flotante Odoocito:** Acceso circular rapido en pantalla con el logotipo oficial, arrastrable y configurable (activar/desactivar desde la configuracion del popup).

### 2. Inspector de Campos en Tiempo Real (Hover & Click)
- **Modo Crosshair:** Al activar la inspeccion, el cursor detecta cualquier widget o celda de la interfaz de Odoo y lo resalta con un marco perimetral indicando su nombre tecnico.
- **Ficha Tecnica Exhaustiva:**
  - Nombre tecnico, etiqueta en espanol/ingles y modelo contenedor.
  - Tipo de dato ORM (`Char`, `Integer`, `Float`, `Boolean`, `Selection`, `Many2one`, `One2many`, `Many2many`, `Monetary`, `Html`, `Binary`, `Date`, `Datetime`).
  - Atributos y banderas de configuracion: `store`, `readonly`, `required`, `copy`, `index`, `tracking`, campos calculados (`compute`), metodos inversos (`inverse`) y definiciones relacionadas (`related`).
  - Dominio dinamico (`domain`) y contexto evaluado.
  - Valor real actual almacenado en el registro en pantalla.
- **Clasificacion de Origen del Modulo:**
  - Badges explicitos que indican si el campo proviene del nucleo **Community** (`CORE`), **Enterprise** (`ENTERPRISE`), personalizaciones de interfaz con **Odoo Studio** (`STUDIO`) o modulos propios del cliente (`CUSTOM`).
  - Ruta relativa exacta del archivo en el repositorio para navegar directamente en tu editor de codigo (VS Code, PyCharm, etc.).

### 3. Motor de Trazabilidad del Ciclo de Vida y Cronologia de Metodos
- **Orden Cronologico Exacto de Ejecucion:**
  1. **Entrada de Datos en Interfaz Web (OWL):** Captura de eventos en el componente de campo y sincronizacion del estado reactivo.
  2. **Peticion JSON-RPC:** Serializacion de argumentos hacia la ruta `/web/dataset/call_kw` del servidor Odoo.
  3. **Evaluacion en Memoria Virtual (`@api.onchange`):** Disparo de metodos reactivos sobre pseudo-registros `NewId` en RAM.
  4. **Recalculo Reactivo en Cascada (`@api.depends`):** Invalidacion de cache del ORM y evaluacion secuencial de metodos `_compute_*` dependientes.
  5. **Propagacion Inversa (`_inverse_*` / `related`):** Enrutamiento de modificaciones hacia modelos vinculados.
  6. **Persistencia en Servidor (`write` / `create`):** Ejecucion de la sentencia SQL `UPDATE` o `INSERT` en PostgreSQL.
  7. **Validacion de Reglas de Negocio (`@api.constrains`):** Comprobacion de validaciones logicas en Python.
  8. **Restricciones Fisicas de Base de Datos:** Validacion de llaves foraneas y `_sql_constraints` en PostgreSQL.
  9. **Automatizaciones y Disparadores (`base.automation`):** Notificaciones, webhooks o acciones automatizadas secundarias.
- **Inspector de Dependencias:** Muestra el listado de campos observados por `@api.depends` y la lista de campos posteriores que reaccionan cuando este campo cambia.

### 4. Gestor de Vistas y Creador de Vistas Heredadas (`ir.ui.view`)
- **Arbol Jerarquico de Vistas:** Muestra la vista raiz base y todas las vistas que heredan de ella en orden de prioridad y secuencia.
- **Deteccion de Edicion:** Diferenciacion visual entre vistas de Community, Enterprise y Studio, con filtros de categoria y conteo estadistico en vivo.
- **Copiado de XML:** Extracto directo del codigo XML de arquitectura de cualquier vista de la cadena para pegarlo en tu modulo.
- **Asistente Integral de Creacion de Vistas Heredadas:**
  - **Pestana Arquitectura:**
    - Editor de codigo XML con plantilla XPath recomendada lista para usar.
    - Configuracion de Tipo de Vista (`form`, `tree/list`, `kanban`, `search`, `qweb`, `pivot`, `graph`).
    - Modo de Herencia (`extension` para modificar la vista existente o `primary` para crear una variante derivada independiente).
    - Asignacion de Secuencia / Prioridad, nombre tecnico y estado activo.
  - **Pestana Permisos de Acceso:**
    - Visualizacion de grupos de seguridad vinculados a la vista (`ir.ui.view.groups_id`).
    - Asignacion y desvinculacion interactiva de grupos de seguridad (`res.groups`) en tiempo real mediante llamadas ORM seguras.
    - Tabla completa de reglas de acceso del modelo (`ir.model.access`) con permisos de lectura (`perm_read`), escritura (`perm_write`), creacion (`perm_create`) y eliminacion (`perm_unlink`).
    - Formulario integrado para crear nuevas reglas ACL en la base de datos sin salir de la vista.
  - **Pestana Vistas Heredadas (Hijas):**
    - Tabla con todas las vistas secundarias que extienden a la vista seleccionada.
    - Boton **"HEREDAR"** por cada fila para encadenar de forma instantanea una nueva herencia a partir de cualquiera de las vistas hijas.

### 5. Debugger de Datos del Registro Activo
- **Inspeccion Total sin Limites:** Carga y despliega la totalidad de los campos del registro activo en la tabla sin truncamientos ni limites artificiales.
- **Navegacion Relacional Bidireccional:**
  - Deteccion automatica de modelos vinculados mediante relaciones `One2many`, `Many2one` y `Many2many`.
  - Navegacion fluida hacia registros hijos o registros padre mediante migas de pan (Breadcrumbs) navegables.
- **Filtros Dinamicos:** Filtrado en tiempo real por nombre de campo, valor o categoria (`almacenados`, `computados`, `relacionales`).

### 6. Inspector de Componentes OWL y Punto de Venta (PoS)
- **Arbol Jerarquico de Componentes OWL:** Visualiza en tiempo real la estructura de componentes OWL (`owl.Component`) montados en la pagina.
- **Detalle Reactivo de Componente:**
  - Inspeccion de propiedades recibidas (`props`).
  - Estado reactivo interno (`state`).
  - Servicios de entorno disponibles (`env`: `rpc`, `notification`, `action`, `orm`, etc.).
  - Evaluacion en caliente de getters computados.
  - Plantilla XML de renderizado del componente.
- **Selector en Pantalla (Pick Component):** Permite hacer clic sobre cualquier elemento visual de la aplicacion de Odoo o del Punto de Venta (PoS) para seleccionarlo directamente en el arbol de componentes.

### 7. Catalogo de Acciones y Automatizaciones
- Consulta en vivo de:
  - Acciones de Servidor (`ir.actions.server`).
  - Reglas de Automatizacion (`base.automation`).
  - Acciones Planificadas / Tareas Cron (`ir.cron`).
  - Reglas de Registro de Seguridad (`ir.rule`).
- Selector reactivo contextual entre el modelo principal y los modelos relacionados detectados.
- Modal con visor de codigo Python y dominios de filtrado.

### 8. Consola Shell ORM Interactiva (`>_`)
- **Ejecucion Directa en el Backend:** Ejecuta llamadas ORM (`search_read`, `read`, `write`, `create`, `unlink`, `fields_get` o metodos de negocio personalizados) utilizando la sesion activa del usuario en Odoo.
- **Persistencia en LocalStorage:** El historial de ejecuciones, los ultimos argumentos y modelos utilizados se conservan automaticamente al recargar la pagina.
- **Selector de Modelo Contextual Dinamico:** Lista desplegable que incluye el modelo de la vista actual y todos los modelos relacionados (`Many2one`, `One2many`, `Many2many`) detectados en vivo.
- **Modal Expandible:** Permite ampliar la consola a una vista espaciosa con barra de desplazamiento para analizar resultados JSON de gran volumen.
- **Atajos de Teclado:** Ejecucion mediante `Ctrl + Enter` y boton dedicado para limpiar el historial.

### 9. Instancias Bloqueadas (Exclusiones con Aislamiento Total)
- **Gestion desde el Popup:** Permite agregar o quitar URLs y dominios excluidos (ej. `https://ejemplo.odoo.com`, `ejemplo.odoo.com`, `*.ejemplo.com` o `localhost:8069`), ademas de un boton rapido para bloquear o desbloquear la pestana actual en un clic.
- **Huella Cero en Sitios Bloqueados:** Cuando una pestana coincide con una regla de exclusion, Odoocito no inyecta CSS, no carga el script puente (`odoo_runtime_bridge.js`), no crea elementos en el DOM, no escucha atajos de teclado (`Alt+O`) y no realiza ninguna llamada RPC.
- **Desactivacion y Reactivacion en Vivo:** Agregar o quitar una regla mientras una pestana esta abierta apaga o reactiva la extension al instante mediante `storage.onChanged`, mostrando el indicador `OFF` en el icono de la barra del navegador.

---

## Estructura del Proyecto

```text
odoocito/
├── background\
│   └── service_worker.js         # Service Worker para atajos de teclado e inyeccion
├── icons\
│   ├── icon-16.png               # Iconos de barra y extension
│   ├── icon-32.png
│   ├── icon-48.png
│   ├── icon-128.png
│   ├── logo_store_512.png
│   └── logo_odoocito.png         # Logotipo maestro oficial de Odoocito
├── scripts\
│   ├── blocked_instances_manager.js # Gestion y coincidencia de instancias bloqueadas
│   ├── educational_guides.js     # Snippets educativos y plantillas de codigo
│   ├── element_highlighter.js    # Motor de resaltado visual e inspeccion hover
│   ├── extension_orchestrator.js # Coordinador de eventos y puente de mensajeria
│   ├── menus_engine.js           # Analisis y trazado de rutas de menus y acciones
│   ├── odoo_runtime_bridge.js    # Inyeccion en contexto de pagina (WebClient, OWL, ORM RPC)
│   └── views_engine.js           # Generacion y jerarquia del arbol de vistas
├── ui\
│   ├── dark_theme.css            # Estilos del tema oscuro y tema claro
│   ├── inspector_ui_renderer.js  # Renderizador integral de la interfaz de Odoocito
│   ├── popup.html                # Popup de control rapido
│   ├── popup.js                  # Logica de activacion y conmutador de modo debug
│   └── white_theme.css           # Estilos complementarios
├── manifest.json                 # Descriptor Manifest V3 para Mozilla Firefox
├── odoocito.zip                  # Archivo comprimido listo para distribucion o carga
└── README.md                     # Documentacion tecnica del proyecto
```

---

## Como Instalar la Extension

> **Importante:** Hasta el momento, Odoocito esta disponible **unicamente para Mozilla Firefox**.

### Instalacion Oficial en Mozilla Firefox (Recomendada)
1. Ingresa a la pagina oficial en Firefox Add-ons:
   https://addons.mozilla.org/en-US/firefox/addon/odoo-super-inspector/
2. Haz clic en **"Add to Firefox"** (Agregar a Firefox).
3. Confirma los permisos solicitados y la extension quedara lista para usar.

### Instalacion Manual en Mozilla Firefox (Desarrollo / Pruebas)
1. Abre Mozilla Firefox e ingresa en la barra de direcciones:
   ```text
   about:debugging#/runtime/this-firefox
   ```
2. Haz clic en el boton **"Cargar complemento temporal..."** (Load Temporary Add-on).
3. Navega hasta la carpeta del repositorio clonado (`odoocito/`).
4. Selecciona el archivo **`manifest.json`** y presiona **Abrir** (o selecciona directamente el archivo **`odoocito.zip`**).
5. La extension quedara inmediatamente lista para su uso.

---

## Guia Rapida de Uso

1. **Inicia sesion** en tu instancia de Odoo (v14 a v20+).
2. **Abre Odoocito** mediante cualquiera de estas opciones:
   - Presiona el atajo de teclado: `Alt + O`.
   - Haz clic sobre el icono de **Odoocito** en la barra superior del navegador.
   - Haz clic en el boton flotante en la esquina inferior de Odoo.
3. **Inspecciona un campo:**
   - Haz clic en **"INSPECCIONAR"** en la cabecera.
   - Pasa el cursor por la pantalla para ver el resaltador visual.
   - Haz clic en cualquier campo para cargar su ficha tecnica y traza de ejecucion.
4. **Crea o modifica vistas heredadas:**
   - Ve a la pestana **"VISTAS"**.
   - Haz clic en **"+ CREAR VISTA HEREDADA"** o en el boton **"HEREDAR"** de cualquier vista de la lista.
   - Configura el XML, revisa los grupos y permisos de acceso, y guarda los cambios directamente en Odoo.
5. **Ejecuta metodos ORM:**
   - Ve a la pestana **"SHELL"** (`>_`).
   - Elige el metodo (`search_read`, `write`, etc.) o selecciona uno de los ejemplos preconfigurados.
   - Presiona `Ctrl + Enter` para ejecutar.

---

## Licencia y Contribuciones

Este proyecto se distribuye bajo la licencia **GNU Lesser General Public License v3.0 (LGPL-3.0)** (ver archivo [LICENSE](LICENSE)).

- Es **software de codigo abierto**: puedes usarlo, estudiarlo y proponer mejoras.
- **Atribucion y apertura obligatorias**: cualquier version modificada o redistribuida debe conservar los avisos de autoria y permanecer disponible como codigo abierto bajo la misma licencia LGPL-3.0 (no se permite empaquetar ni redistribuir modificaciones como software cerrado/propietario).
- **Comentarios y sugerencias**: si tienes ideas, reportes de errores o propuestas de mejora, abre un **Issue** o **Discussion** en el repositorio de GitHub.
