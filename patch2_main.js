const fs = require('fs');
const path = 'd:/Documentos/ObsFolder/ObsFolder/.obsidian/plugins/mi-gestor-tareas/src/main.ts';
let code = fs.readFileSync(path, 'utf8');

// 1. Add command
code = code.replace(
`        this.addCommand({
            id: "adjuntar-archivo-tarea",
            name: "Adjuntar archivo a esta tarea",
            callback: () => this.adjuntarArchivo(),
        });`,
`        this.addCommand({
            id: "adjuntar-archivo-tarea",
            name: "Adjuntar archivo a esta tarea",
            callback: () => this.adjuntarArchivo(),
        });

        this.addCommand({
            id: "crear-subtarea-tarea-actual",
            name: "Crear Subtarea para esta Tarea",
            callback: async () => {
                const activeFile = this.app.workspace.getActiveFile();
                if (!activeFile) {
                    new Notice("⚠️ Abre una nota de tarea primero.");
                    return;
                }
                const cache = this.app.metadataCache.getFileCache(activeFile);
                const fm = cache?.frontmatter;
                if (!fm || !fm.project || !fm.empresa) {
                    new Notice("❌ Esta nota no parece ser una tarea válida.");
                    return;
                }
                const estructura = this.obtenerEstructura();
                const modal = new (require("./TaskModal").TaskModal)(this.app, estructura, async (name, due, project, empresa, googleTaskId) => {
                    await this.createTaskFile(name, due, project, empresa, googleTaskId, activeFile.basename);
                });
                modal.result.project = fm.project;
                modal.result.empresa = fm.empresa;
                modal.open();
            },
        });`);

// 2. createTaskFile signature
code = code.replace(
`async createTaskFile(name: string, due: string, project: string, empresa: string, googleTaskId: string | null) {`,
`async createTaskFile(name: string, due: string, project: string, empresa: string, googleTaskId: string | null, parentTask: string | null = null) {`);

// 3. Frontmatter parent_task
code = code.replace(
`        const content = \`---
status: "To do"
empresa: "\${empresa}"
project: "\${project}"
due: \${due}
google_task_id: "\${googleTaskId || ""}"
adjuntos: []
subtasks: []
---\``,
`        const parentField = parentTask ? \`parent_task: "\${parentTask}"\\n\` : "";
        const content = \`---
status: "To do"
empresa: "\${empresa}"
project: "\${project}"
due: \${due}
\${parentField}google_task_id: "\${googleTaskId || ""}"
adjuntos: []
---\``);

// 4. Clickable Due Date
code = code.replace(
`> **📅 Vencimiento:** \\\`=this.due\\\``,
`> **📅 Vencimiento:** \\\`$= const d = dv.current().due; const span = dv.el("span", d || "Sin fecha", {attr: {style: "cursor: pointer; color: var(--text-accent); font-weight: bold;"}}); span.onclick = () => { const i = document.createElement("input"); i.type = "datetime-local"; i.value = d; span.replaceWith(i); i.onchange = async () => { await app.fileManager.processFrontMatter(app.vault.getAbstractFileByPath(dv.current().file.path), fm => fm.due = i.value); fetch("https://n8n.eainfospa.cl/webhook/syncgtask", { method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({taskName: dv.current().file.name, dueDate: i.value, googleTaskId: dv.current().google_task_id, action: "update"})}); new Notice("✅ Vencimiento actualizado"); }; }\\\``);

// 5. Remove old "Modificar Vencimiento" button
code = code.replace(
`> // --- BOTÓN MODIFICAR VENCIMIENTO ---
> const dateInput = document.createElement('input');
> dateInput.type = 'datetime-local';
> dateInput.title = "Modificar Vencimiento";
> dateInput.style.padding = "4px";
> dateInput.style.borderRadius = "4px";
> dateInput.style.border = "1px solid var(--background-modifier-border)";
> dateInput.style.backgroundColor = "var(--background-secondary)";
> if (dv.current().due) dateInput.value = dv.current().due;
> dateInput.onchange = async () => {
>     const newDate = dateInput.value;
>     await app.fileManager.processFrontMatter(file, (fm) => { fm.due = newDate; });
>     const payload = {
>         taskName: dv.current().file.name,
>         dueDate: newDate,
>         googleTaskId: dv.current().google_task_id,
>         action: "update" 
>     };
>     try {
>         await requestUrl({
>             url: "https://n8n.eainfospa.cl/webhook/syncgtask",
>             method: 'POST',
>             contentType: 'application/json',
>             body: JSON.stringify(payload)
>         });
>         new Notice("✅ Vencimiento y Google Calendar actualizados");
>     } catch (e) { console.error(e); }
> };
> ui.appendChild(dateInput);
> 
`,
``);

// 6. Fix Status Completion Check
code = code.replace(
`>     const subtasks = dv.current().subtasks || [];
>     const hasPending = subtasks.some(st => !st.done);`,
`>     const subtasks = dv.pages().where(p => p.parent_task === dv.current().file.name);
>     const hasPending = subtasks.some(st => st.status !== "Completada");`);

// 7. Update Google Calendar Link
code = code.replace(
`btnCalendar.href = \\\`https://calendar.google.com/calendar/u/0/r/eventedit/\\\${gId}\\\`;`,
`btnCalendar.href = \\\`https://calendar.google.com/calendar/u/0/r/search?q=\\\${encodeURIComponent(dv.current().file.name)}\\\`;`);

// 8. Update ## 🗂️ Subtareas block
const oldSubtasksBlock = `> ## 🗂️ Subtareas
> \\\`\\\`\\\`dataviewjs
> const ui = dv.container;
> ui.style.marginTop = "10px";
> 
> const file = app.vault.getAbstractFileByPath(dv.current().file.path);
> const subtasks = dv.current().subtasks || [];
> 
> const list = document.createElement('div');
> list.style.display = "flex";
> list.style.flexDirection = "column";
> list.style.gap = "8px";
> list.style.marginBottom = "15px";
> 
> subtasks.forEach((st, index) => {
>     const row = document.createElement('div');
>     row.style.display = "flex";
>     row.style.alignItems = "center";
>     row.style.gap = "10px";
>     
>     const cb = document.createElement('input');
>     cb.type = "checkbox";
>     cb.checked = st.done;
>     cb.style.width = "18px";
>     cb.style.height = "18px";
>     cb.style.cursor = "pointer";
>     
>     const text = document.createElement('span');
>     text.innerText = st.title;
>     text.style.fontSize = "1.1em";
>     if (st.done) {
>         text.style.textDecoration = "line-through";
>         text.style.opacity = "0.7";
>     }
>     
>     cb.onchange = async () => {
>         await app.fileManager.processFrontMatter(file, fm => {
>             if (!fm.subtasks) fm.subtasks = [];
>             fm.subtasks[index].done = cb.checked;
>         });
>     };
>     
>     row.appendChild(cb);
>     row.appendChild(text);
>     list.appendChild(row);
> });
> ui.appendChild(list);
> 
> const addContainer = document.createElement('div');
> addContainer.style.display = "flex";
> addContainer.style.gap = "10px";
> 
> const input = document.createElement('input');
> input.type = "text";
> input.placeholder = "Nueva subtarea...";
> input.style.flex = "1";
> input.style.padding = "8px";
> input.style.borderRadius = "5px";
> input.style.border = "1px solid var(--background-modifier-border)";
> 
> const btnAdd = document.createElement('button');
> btnAdd.innerText = "➕ Agregar";
> btnAdd.style.padding = "8px 16px";
> btnAdd.style.backgroundColor = "var(--interactive-accent)";
> btnAdd.style.color = "var(--text-on-accent)";
> btnAdd.style.border = "none";
> btnAdd.style.borderRadius = "5px";
> btnAdd.style.cursor = "pointer";
> 
> btnAdd.onclick = async () => {
>     if (!input.value.trim()) return;
>     await app.fileManager.processFrontMatter(file, fm => {
>         if (!fm.subtasks) fm.subtasks = [];
>         fm.subtasks.push({ title: input.value.trim(), done: false });
>     });
>     input.value = "";
> };
> 
> input.addEventListener("keypress", (e) => {
>     if (e.key === "Enter") btnAdd.click();
> });
> 
> addContainer.appendChild(input);
> addContainer.appendChild(btnAdd);
> ui.appendChild(addContainer);
> \\\`\\\`\\\``;

const newSubtasksBlock = `> ## 🗂️ Subtareas
> \\\`\\\`\\\`dataviewjs
> const ui = dv.container;
> ui.style.marginTop = "10px";
> 
> const subtasks = dv.pages().where(p => p.parent_task === dv.current().file.name);
> 
> if (subtasks.length > 0) {
>     const list = ui.createEl("div");
>     list.style.display = "flex";
>     list.style.flexDirection = "column";
>     list.style.gap = "8px";
>     list.style.marginBottom = "15px";
>     
>     for (let st of subtasks) {
>         const row = list.createEl("div");
>         row.style.display = "flex";
>         row.style.alignItems = "center";
>         row.style.gap = "10px";
>         
>         const text = row.createEl("span");
>         text.innerHTML = "[[" + st.file.name + "]] - <b>" + st.status + "</b>";
>         text.style.fontSize = "1.1em";
>         if (st.status === "Completada") {
>             text.style.textDecoration = "line-through";
>             text.style.opacity = "0.7";
>         }
>     }
> } else {
>     const p = ui.createEl("p", {text: "No hay subtareas registradas."});
>     p.style.fontStyle = "italic";
>     p.style.color = "var(--text-muted)";
> }
> 
> const btnAdd = document.createElement('button');
> btnAdd.innerText = "➕ Crear Subtarea Nueva";
> btnAdd.style.padding = "8px 16px";
> btnAdd.style.backgroundColor = "var(--interactive-accent)";
> btnAdd.style.color = "var(--text-on-accent)";
> btnAdd.style.border = "none";
> btnAdd.style.borderRadius = "5px";
> btnAdd.style.cursor = "pointer";
> btnAdd.style.marginTop = "10px";
> 
> btnAdd.onclick = () => {
>     app.commands.executeCommandById("mi-gestor-tareas:crear-subtarea-tarea-actual");
> };
> 
> ui.appendChild(btnAdd);
> \\\`\\\`\\\``;

code = code.replace(oldSubtasksBlock, newSubtasksBlock);

fs.writeFileSync(path, code);
console.log('Patch complete.');
