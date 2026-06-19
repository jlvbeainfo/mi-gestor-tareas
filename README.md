# Mi Gestor de Tareas (Custom Obsidian Plugin)

Este es un plugin personalizado para Obsidian diseñado específicamente para automatizar la gestión de proyectos, tareas y archivos adjuntos, integrándose de forma directa con **n8n** y **Google Calendar**.

## 🚀 Características Principales

### 1. Gestión de Proyectos y Jerarquía Automática
- **Creación de Proyectos:** Permite crear nuevos proyectos asignados a "Empresas".
- **Estructura Automática:** Genera automáticamente la jerarquía de carpetas necesaria en la bóveda: `Trabajo/Proyectos/<Empresa>/<Proyecto>/Archivos/`.
- **Dashboards de Proyecto:** Crea automáticamente una nota "Dashboard" para cada proyecto, la cual muestra un resumen, controles interactivos, e inyecta listas dinámicas (usando DataviewJS) para visualizar tareas pendientes y completadas de ese proyecto específico.

### 2. Creación de Tareas Interactivas
- **Modal de Tareas:** Un formulario visual integrado en Obsidian (activable mediante comando) para crear tareas.
- **Subtareas:** Soporte para jerarquía de subtareas nativas, impidiendo que una tarea principal sea marcada como completada si tiene dependencias pendientes.
- **Botones Inyectados:** Las notas de tareas se crean usando plantillas complejas de DataviewJS. ¡La nota en sí misma se convierte en una mini-aplicación interactiva!

### 3. Controles Integrados en cada Nota (DataviewJS)
Cada nota de tarea incluye:
- **Selector de Fechas (Flatpickr):** Permite cambiar visualmente la fecha y hora de vencimiento de la tarea, con un calendario interactivo inyectado directamente en el panel de lectura.
- **Selector de Estado:** Desplegable dinámico (`To do`, `En Curso`, `Atrasada`, `Completada`).
- **Gestión de Archivos Adjuntos:** Botón "📎 Adjuntar" que abre el explorador de archivos del sistema, guarda el archivo en una subcarpeta jerárquica temporalizada (`Archivos/<Nombre de Tarea> - DD-MM-YYYY/`) y vincula el adjunto al *frontmatter* de la nota de forma limpia.
- **Sistema de Comentarios:** Input y botón para inyectar comentarios con fecha y hora en formato `quote` sin necesidad de entrar al modo de edición de la nota.

### 4. Sincronización Directa con Google Calendar (Vía n8n)
- **Ejecución de Webhooks:** Al crear, editar el estado, eliminar o modificar la fecha de una tarea, el código Javascript dispara automáticamente webhooks (HTTP POST) hacia n8n enviando todo el contexto de la nota.
- **Payload Completo:** Envía `taskName`, `project`, `status` y `dueDate` consolidado para asegurar sincronía.
- **ID Persistente:** Captura el ID de evento que devuelve la creación de n8n y lo almacena silenciosamente en el *frontmatter* (`google_task_id`), garantizando la correcta vinculación para operaciones futuras como borrar o actualizar color.
- **Enlace a Evento:** Inyecta un botón en la nota que redirige directamente a la edición del evento en Google Calendar.

## 🛠 Dependencias

Para que toda la lógica de interfaz de usuario inyectada funcione correctamente, es **obligatorio** tener instalado y activado el plugin de la comunidad **Dataview** (con JavaScript habilitado).

## 💻 Entorno de Desarrollo

Para compilar el plugin tras realizar cambios en el código (`src/main.ts`, `src/TaskModal.ts`):

\`\`\`bash
npm run build
\`\`\`
