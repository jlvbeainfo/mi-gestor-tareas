---
status: "To do"
empresa: "Path"
project: "2026"
due: Link
Foldergoogle_task_id: "Desc"
adjuntos: []
descripcion: ""
---

# Tarea

> [!abstract]+ 📊 Gestión de Tarea
> **🏢 Empresa:** `=this.empresa` | **📁 Proyecto:** `=this.project`
> **📅 Vencimiento:** `$= const dueRaw = dv.current().due; let dateVisual = "Sin fecha"; let dateMachine = null; if (dueRaw) { if (dueRaw.toFormat) { dateVisual = dueRaw.toFormat("dd-MM-yyyy HH:mm"); dateMachine = dueRaw.toFormat("yyyy-MM-dd'T'HH:mm"); } else { dateVisual = String(dueRaw).replace("T", " "); dateMachine = String(dueRaw); } } const span = dv.el("span", dateVisual, {attr: {style: "cursor: pointer; color: var(--text-accent); font-weight: bold;"}}); span.onclick = () => { const i = document.createElement("input"); span.replaceWith(i); const fp = window.flatpickr(i, { enableTime: true, dateFormat: "Y-m-d\\TH:i", altInput: true, altFormat: "d-m-Y H:i", time_24hr: true, defaultDate: dateMachine, locale: { firstDayOfWeek: 1, weekdays: { shorthand: ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"], longhand: ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"] }, months: { shorthand: ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"], longhand: ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"] } }, onClose: async (sel, dateStr, inst) => { inst.destroy(); if(dateStr && dateStr !== dateMachine) { await app.fileManager.processFrontMatter(app.vault.getAbstractFileByPath(dv.current().file.path), fm => fm.due = dateStr); fetch("https://n8n.eainfospa.cl/webhook/syncgtask", { method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({ taskName: dv.current().file.name, dueDate: dateStr, googleTaskId: dv.current().google_task_id, action: "update" }) }); new Notice("✅ Vencimiento actualizado"); return; } i.replaceWith(span); } }); setTimeout(() => fp.open(), 50); };`
> **📎 Adjuntos:** `=this.adjuntos`
> 
> ---
> **🛠 Controles de Tarea:**
> ```dataviewjs
> const file = app.vault.getAbstractFileByPath(dv.current().file.path);
> let realStatus = dv.current().status;
> const empresa = dv.current().empresa || "General";
> const proyecto = dv.current().project;
> 
> const ui = dv.container;
> ui.style.display = "flex";
> ui.style.flexWrap = "wrap";
> ui.style.gap = "10px";
> ui.style.alignItems = "center";
> 
> // --- SELECTOR DE ESTADO ---
> const select = document.createElement('select');
> const estados = ["To do", "En Curso", "Atrasada", "Completada"];
> estados.forEach(est => {
>     const opt = document.createElement('option');
>     opt.value = est;
>     opt.text = est;
>     if (est === realStatus) opt.selected = true;
>     select.appendChild(opt);
> });
> select.onchange = async () => {
>     const nuevoEstado = select.value;
>     const subtasks = dv.pages().where(p => p.parent_task === dv.current().file.name);
>     const hasPending = subtasks.some(st => st.status !== "Completada");
>     if (nuevoEstado === "Completada" && hasPending) {
>         new Notice("\u274C No puedes completar la tarea si hay subtareas pendientes.");
>         select.value = realStatus;
>         return;
>     }
>     await app.fileManager.processFrontMatter(file, (fm) => { fm.status = nuevoEstado; });
>     const payload = {
>         taskName: dv.current().file.name,
>         status: nuevoEstado,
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
>         new Notice("\u2705 Google Calendar actualizado");
>     } catch (e) { console.error(e); }
> };
> ui.appendChild(select);
> 
> // --- BOTÓN ADJUNTAR ---
> const btnAttach = document.createElement('button');
> btnAttach.innerText = "📎 Adjuntar";
> btnAttach.onclick = () => {
>     const input = document.createElement('input');
>     input.type = 'file';
>     input.multiple = true;
>     input.onchange = async () => {
>         const fecha = window.moment().format("DD-MM-YYYY");
>         const nombreCarpeta = dv.current().file.name + " - " + fecha;
>         const rutaBaseArchivos = `Trabajo/Proyectos/${empresa}/${proyecto}/Archivos`;
>         const rutaArchivos = `${rutaBaseArchivos}/${nombreCarpeta}`;
>         
>         const asegurarCarpeta = async (ruta) => {
>             if (!app.vault.getAbstractFileByPath(ruta)) {
>                 await app.vault.createFolder(ruta);
>             }
>         };
>         
>         for (const f of input.files) {
>             const reader = new FileReader();
>             reader.onload = async (e) => {
>                 const arrayBuffer = e.target.result;
>                 const destPath = `${rutaArchivos}/${f.name}`;
>                 try {
>                     // Aseguramos que existan las carpetas justo antes de guardar
>                     await asegurarCarpeta("Trabajo");
>                     await asegurarCarpeta("Trabajo/Proyectos");
>                     await asegurarCarpeta(`Trabajo/Proyectos/${empresa}`);
>                     await asegurarCarpeta(`Trabajo/Proyectos/${empresa}/${proyecto}`);
>                     await asegurarCarpeta(rutaBaseArchivos);
>                     await asegurarCarpeta(rutaArchivos);
>                     
>                     // Guardar el archivo en la bóveda
>                     await app.vault.createBinary(destPath, arrayBuffer);
>                     // Añadir el enlace al frontmatter
>                     await app.fileManager.processFrontMatter(file, (fm) => {
>                         if (!fm.adjuntos) fm.adjuntos = [];
>                         fm.adjuntos.push(`[[${f.name}]]`);
>                     });
>                     new Notice(`\u2705 ${f.name} adjuntado`);
>                 } catch (err) {
>                     new Notice("\u274C El archivo ya existe o la ruta es incorrecta");
>                 }
>             };
>             reader.readAsArrayBuffer(f);
>         }
>     };
>     input.click();
> };
> ui.appendChild(btnAttach);
> 
> // --- BOTÓN ELIMINAR (Papelera) ---
> const btnDelete = document.createElement('button');
> btnDelete.innerText = "🗑";
> btnDelete.style.color = "var(--text-error)";
> btnDelete.onclick = async () => {
>     if (!confirm("¿Eliminar tarea?")) return;
>     const payload = { googleTaskId: dv.current().google_task_id, action: "delete" };
>     try {
>         await requestUrl({
>             url: "https://n8n.eainfospa.cl/webhook/syncgtask",
>             method: 'POST',
>             contentType: 'application/json',
>             body: JSON.stringify(payload)
>         });
>         new Notice("🗑 Eliminada de Calendar");
>         setTimeout(async () => { await app.vault.trash(file, true); }, 300);
>     } catch (e) { new Notice("\u274C Error"); }
> };
> ui.appendChild(btnDelete);
> 
> // --- ENLACE A GOOGLE CALENDAR ---
> const gId = dv.current().google_task_id;
> if (gId) {
>     const btnCalendar = document.createElement('a');
>     btnCalendar.href = `https://calendar.google.com/calendar/u/0/r/search?q=${encodeURIComponent(dv.current().file.name)}`;
>     btnCalendar.innerText = "📌 Ver en Google Calendar";
>     btnCalendar.target = "_blank";
>     btnCalendar.style.display = "inline-block";
>     btnCalendar.style.marginLeft = "auto";
>     btnCalendar.style.padding = "5px 10px";
>     btnCalendar.style.backgroundColor = "var(--interactive-accent)";
>     btnCalendar.style.color = "var(--text-on-accent)";
>     btnCalendar.style.textDecoration = "none";
>     btnCalendar.style.borderRadius = "4px";
>     ui.appendChild(btnCalendar);
> }
> ```
> 
> ---
> ---
> ```dataviewjs
> const ui = dv.container;
> const descText = dv.current().descripcion || "(Sin descripción. Haz clic en Editar para añadir una...)";
> 
> const headerDiv = ui.createEl("div");
> headerDiv.style.display = "flex";
> headerDiv.style.justifyContent = "space-between";
> headerDiv.style.alignItems = "center";
> headerDiv.style.marginBottom = "10px";
> 
> const title = headerDiv.createEl("h3", { text: "🗒 Descripción" });
> title.style.margin = "0";
> 
> const btnEdit = headerDiv.createEl("button", { text: "\u270F Editar" });
> btnEdit.style.fontSize = "0.8em";
> btnEdit.style.padding = "4px 10px";
> 
> const displayDiv = ui.createEl("div");
> const textP = displayDiv.createEl("div");
> textP.style.marginTop = "5px";
> const { MarkdownRenderer } = require("obsidian");
> MarkdownRenderer.renderMarkdown(descText, textP, dv.current().file.path, dv.component);
> 
> const editDiv = ui.createEl("div");
> editDiv.style.display = "none";
> editDiv.style.flexDirection = "column";
> editDiv.style.gap = "8px";
> 
> // --- BARRA DE HERRAMIENTAS DE DESCRIPCIÓN ---
> const dToolbar = editDiv.createEl("div");
> dToolbar.style.display = "flex";
> dToolbar.style.flexWrap = "wrap";
> dToolbar.style.gap = "5px";
> 
> const textarea = editDiv.createEl("textarea");
> textarea.value = dv.current().descripcion || "";
> textarea.style.width = "100%";
> textarea.style.minHeight = "120px";
> textarea.style.padding = "10px";
> textarea.style.backgroundColor = "var(--background-modifier-form-field)";
> textarea.style.border = "1px solid var(--background-modifier-border)";
> textarea.style.borderRadius = "5px";
> 
> const insertDText = (before, after = "") => {
>     const start = textarea.selectionStart; const end = textarea.selectionEnd;
>     const sel = textarea.value.substring(start, end);
>     textarea.value = textarea.value.substring(0, start) + before + sel + after + textarea.value.substring(end);
>     textarea.focus(); textarea.setSelectionRange(start + before.length, start + before.length + sel.length);
> };
> 
> textarea.addEventListener("paste", (e) => {
>     const text = e.clipboardData.getData("text/plain");
>     if(text.includes("\	")){
>         e.preventDefault();
>         const rows = text.replace(/\r/g, "").trim().split("\n");
>         let md = "\n" + rows.map((r,i) => "| " + r.split("\t").join(" | ") + " |\n" + (i===0 ? "| " + r.split("\t").map(()=>"---").join(" | ") + " |\n" : "")).join("");
>         insertDText(md);
>     }
> });
> 
> const createDBtn = (htmlIcon, title, onClick) => {
>     const b = document.createElement('button');
>     b.innerHTML = htmlIcon; 
>     b.title = title;
>     b.style.cursor = "pointer";>     b.style.padding = "4px 8px";
>     b.style.backgroundColor = "var(--background-secondary)";
>     b.style.border = "1px solid var(--background-modifier-border)";
>     b.style.borderRadius = "4px";
>     b.onclick = onClick;
>     return b;
> };
> 
> const showTableGenD = (tBar, insertFn) => {
>     if(document.getElementById('t-gen-d')) return;
>     const c = document.createElement('div'); c.id = 't-gen-d';
>     c.style.cssText = 'display:flex;flex-direction:column;gap:5px;padding:10px;border:1px solid var(--background-modifier-border);border-radius:4px;margin-bottom:5px;background:var(--background-secondary);width:100%';
>     const ctrl = document.createElement('div'); ctrl.style.cssText = 'display:flex;gap:5px';
>     let r = 2, cols = 2;
>     const btn = (t, fn, bg) => { const b = document.createElement('button'); b.innerText = t; b.onclick = fn; if(bg) {b.style.background=bg; b.style.color='white';} return b; };
>     const tCont = document.createElement('div'); tCont.style.overflowX = 'auto';
>     const draw = () => {
>         tCont.innerHTML = ''; const t = document.createElement('table'); t.style.width = '100%';
>         for(let i=0; i<r; i++){
>             const tr = document.createElement('tr');
>             for(let j=0; j<cols; j++){
>                 const td = document.createElement(i===0?'th':'td'); td.style.border='1px solid var(--background-modifier-border)';
>                 const inp = document.createElement('input'); inp.style.width='100%'; inp.style.background='transparent'; inp.style.border='none';
>                 inp.dataset.r=i; inp.dataset.c=j; if(i===0) inp.placeholder='Col '+(j+1);
>                 td.appendChild(inp); tr.appendChild(td);
>             }
>             t.appendChild(tr);
>         }
>         tCont.appendChild(t);
>     };
>     ctrl.append(btn('+ Fila', () => {r++; draw();}), btn('+ Col', () => {cols++; draw();}), btn('✅ Insertar', () => {
>         let md = '\n';
>         for(let i=0; i<r; i++){
>             let rt = '|';
>             for(let j=0; j<cols; j++) rt += ' ' + (c.querySelector('input[data-r="'+i+'"][data-c="'+j+'"]').value.trim() || ' ') + ' |';
>             md += rt + '\n' + (i===0 ? '|' + Array(cols).fill(' --- |').join('') + '\n' : '');
>         }
>         insertFn(md); c.remove();
>     }, 'var(--interactive-accent)'), btn('❌', () => c.remove()));
>     c.append(ctrl, tCont); draw(); tBar.parentNode.insertBefore(c, tBar.nextSibling);
> };
     const btnCancel = document.createElement('button'); btnCancel.innerText = '✖';
>     btnCancel.onclick = () => pContainer.remove();
>     pContainer.appendChild(document.createTextNode('Filas:')); pContainer.appendChild(iRows);
>     pContainer.appendChild(document.createTextNode('Cols:')); pContainer.appendChild(iCols);
>     pContainer.appendChild(btnOk); pContainer.appendChild(btnCancel);
>     toolbar.parentNode.insertBefore(pContainer, toolbar.nextSibling);
> };> dToolbar.appendChild(createDBtn("<b>B</b>", "Negrita", () => insertDText("**", "**")));
> dToolbar.appendChild(createDBtn("<i>I</i>", "Cursiva", () => insertDText("*", "*")));
> dToolbar.appendChild(createDBtn("<s>S</s>", "Tachado", () => insertDText("~~", "~~")));
> dToolbar.appendChild(createDBtn("<u>H</u>", "Resaltado", () => insertDText("==", "==")));
> dToolbar.appendChild(createDBtn("&lt;/&gt;", "Código", () => insertDText("`", "`")));
> dToolbar.appendChild(createDBtn("\u275D", "Cita", () => insertDText("> ", "")));
> dToolbar.appendChild(createDBtn("\u2022", "Lista", () => insertDText("- ", "")));
> dToolbar.appendChild(createDBtn("\u2611", "Checklist", () => insertDText("- [ ] ", "")));
> dToolbar.appendChild(createDBtn("\u25A6", "Tabla", () => showTableGenD(dToolbar, insertDText)));
> 
> const btnLinkD = createDBtn("🔗", "Enlace URL", () => {
>     if (document.getElementById('link-prompt-d-ui')) return;
>     const pContainer = document.createElement("div");
>     pContainer.id = 'link-prompt-d-ui';
>     pContainer.style.display = "flex";
>     pContainer.style.gap = "5px";
>     pContainer.style.width = "100%";
>     pContainer.style.marginBottom = "5px";
>     const iUrl = document.createElement("input");
>     iUrl.placeholder = "URL (https://...)";
>     iUrl.style.flex = "1";
>     const iText = document.createElement("input");
>     iText.placeholder = "Texto a mostrar";
>     iText.style.flex = "1";
>     const btnOk = document.createElement("button");
>     btnOk.innerText = "Insertar";
>     btnOk.onclick = () => {
>         if(iUrl.value) insertDText("[" + (iText.value || "Enlace") + "](" + iUrl.value + ")");
>         pContainer.remove();
>     };
>     const btnCancel = document.createElement("button");
>     btnCancel.innerText = "\u2716";
>     btnCancel.onclick = () => pContainer.remove();
>     pContainer.appendChild(iUrl); pContainer.appendChild(iText); pContainer.appendChild(btnOk); pContainer.appendChild(btnCancel);
>     dToolbar.parentNode.insertBefore(pContainer, textarea);
> });
> dToolbar.appendChild(btnLinkD);
> 
> const btnAttachD = createDBtn("📎", "Adjuntar Archivo al Proyecto", () => {
>     const fileInput = document.createElement('input');
>     fileInput.type = 'file';
>     fileInput.multiple = true;
>     fileInput.onchange = async () => {
>         const empresa = dv.current().empresa || "General";
>         const proyecto = dv.current().proyecto || dv.current().project;
>         const fecha = window.moment().format("DD-MM-YYYY");
>         const subCarpeta = dv.current().file.name + " - " + fecha;
>         let folderPath = "Trabajo/Proyectos";
>         if (proyecto) {
>             folderPath = `Trabajo/Proyectos/${empresa}/${proyecto}/Archivos/${subCarpeta}`;
>         }
>         const asegurarCarpeta = async (ruta) => {
>             if (!app.vault.getAbstractFileByPath(ruta)) {
>                 await app.vault.createFolder(ruta);
>             }
>         };
>         for (const f of fileInput.files) {
>             const reader = new FileReader();
>             reader.onload = async (e) => {
>                 const arrayBuffer = e.target.result;
>                 const destPath = folderPath + '/' + f.name;
>                 try {
>                     if (proyecto) {
>                         await asegurarCarpeta("Trabajo");
>                         await asegurarCarpeta("Trabajo/Proyectos");
>                         await asegurarCarpeta(`Trabajo/Proyectos/${empresa}`);
>                         await asegurarCarpeta(`Trabajo/Proyectos/${empresa}/${proyecto}`);
>                         await asegurarCarpeta(`Trabajo/Proyectos/${empresa}/${proyecto}/Archivos`);
>                         await asegurarCarpeta(folderPath);
>                     }
>                     await app.vault.createBinary(destPath, arrayBuffer);
>                     insertDText("[[" + f.name + "]] ");
>                     new Notice("\u2705 " + f.name + " guardado en Archivos");
>                 } catch (err) {
>                     insertDText("[[" + f.name + "]] ");
>                     new Notice("\u26A0 El archivo ya existe, pero ha sido enlazado.");
>                 }
>             };
>             reader.readAsArrayBuffer(f);
>         }
>     };
>     fileInput.click();
> });
> dToolbar.appendChild(btnAttachD);
> 
> const btnSave = document.createElement("button");
> btnSave.innerText = "💾 Guardar";
> btnSave.style.marginLeft = "auto";
> btnSave.style.backgroundColor = "var(--interactive-accent)";
> btnSave.style.color = "var(--text-on-accent)";
> btnSave.style.border = "none";
> btnSave.style.padding = "4px 12px";
> btnSave.style.borderRadius = "4px";
> btnSave.style.cursor = "pointer";
> dToolbar.appendChild(btnSave);
> 
> btnEdit.onclick = () => {
>     displayDiv.style.display = "none";
>     editDiv.style.display = "flex";
> };
> 
> btnSave.onclick = async () => {
>     const newVal = textarea.value;
>     await app.fileManager.processFrontMatter(app.vault.getAbstractFileByPath(dv.current().file.path), fm => fm.descripcion = newVal);
>     textP.innerHTML = "";
>     MarkdownRenderer.renderMarkdown(newVal || "(Sin descripción)", textP, dv.current().file.path, dv.component);
>     editDiv.style.display = "none";
>     displayDiv.style.display = "block";
> };
> ```
> ---
> 
> ## 🗂️ Subtareas
> ```dataviewjs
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
>         text.innerHTML = '<a class="internal-link" data-href="' + st.file.name + '" href="' + st.file.name + '">' + st.file.name + '</a> - <b>' + st.status + '</b>';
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
> btnAdd.innerText = "\u2795 Crear Subtarea Nueva";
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
> ```
> 
> ---
> 
> ## 💬 Comentarios
> ```dataviewjs
> const ui = dv.container;
> 
> // --- BARRA DE HERRAMIENTAS AVANZADA ---
> const toolbar = document.createElement('div');
> toolbar.style.display = "flex";
> toolbar.style.flexWrap = "wrap"; 
> toolbar.style.gap = "5px";
> toolbar.style.marginBottom = "8px";
> 
> const input = document.createElement('textarea');
> input.placeholder = "Escribe un nuevo comentario...";
> input.style.width = "100%";
> input.style.minHeight = "80px";
> input.style.marginBottom = "10px";
> input.style.padding = "10px";
> input.style.backgroundColor = "var(--background-modifier-form-field)";
> input.style.border = "1px solid var(--background-modifier-border)";
> input.style.borderRadius = "5px";
> 
> const insertText = (before, after = "") => {
>     const start = input.selectionStart;
>     const end = input.selectionEnd;
>     const selectedText = input.value.substring(start, end);
>     const newText = before + selectedText + after;
>     input.value = input.value.substring(0, start) + newText + input.value.substring(end);
>     input.focus();
>     input.setSelectionRange(start + before.length, start + before.length + selectedText.length);
> };
> 
> input.addEventListener("paste", (e) => {
>     const text = e.clipboardData.getData("text/plain");
>     if(text.includes("\	")){
>         e.preventDefault();
>         const rows = text.replace(/\r/g, "").trim().split("\n");
>         let md = "\n" + rows.map((r,i) => "| " + r.split("\t").join(" | ") + " |\n" + (i===0 ? "| " + r.split("\t").map(()=>"---").join(" | ") + " |\n" : "")).join("");
>         insertText(md);
>     }
> });
> 
> const createBtn = (htmlIcon, title, onClick) => {
>     const b = document.createElement('button');
>     b.innerHTML = htmlIcon; 
>     b.title = title;
>     b.style.cursor = "pointer";\nconst showTableGenC = (tBar, insertFn) => {
>     if(document.getElementById('t-gen-c')) return;
>     const c = document.createElement('div'); c.id = 't-gen-c';
>     c.style.cssText = 'display:flex;flex-direction:column;gap:5px;padding:10px;border:1px solid var(--background-modifier-border);border-radius:4px;margin-bottom:5px;background:var(--background-secondary);width:100%';
>     const ctrl = document.createElement('div'); ctrl.style.cssText = 'display:flex;gap:5px';
>     let r = 2, cols = 2;
>     const btn = (t, fn, bg) => { const b = document.createElement('button'); b.innerText = t; b.onclick = fn; if(bg) {b.style.background=bg; b.style.color='white';} return b; };
>     const tCont = document.createElement('div'); tCont.style.overflowX = 'auto';
>     const draw = () => {
>         tCont.innerHTML = ''; const t = document.createElement('table'); t.style.width = '100%';
>         for(let i=0; i<r; i++){
>             const tr = document.createElement('tr');
>             for(let j=0; j<cols; j++){
>                 const td = document.createElement(i===0?'th':'td'); td.style.border='1px solid var(--background-modifier-border)';
>                 const inp = document.createElement('input'); inp.style.width='100%'; inp.style.background='transparent'; inp.style.border='none';
>                 inp.dataset.r=i; inp.dataset.c=j; if(i===0) inp.placeholder='Col '+(j+1);
>                 td.appendChild(inp); tr.appendChild(td);
>             }
>             t.appendChild(tr);
>         }
>         tCont.appendChild(t);
>     };
>     ctrl.append(btn('+ Fila', () => {r++; draw();}), btn('+ Col', () => {cols++; draw();}), btn('✅ Insertar', () => {
>         let md = '\n';
>         for(let i=0; i<r; i++){
>             let rt = '|';
>             for(let j=0; j<cols; j++) rt += ' ' + (c.querySelector('input[data-r="'+i+'"][data-c="'+j+'"]').value.trim() || ' ') + ' |';
>             md += rt + '\n' + (i===0 ? '|' + Array(cols).fill(' --- |').join('') + '\n' : '');
>         }
>         insertFn(md); c.remove();
>     }, 'var(--interactive-accent)'), btn('❌', () => c.remove()));
>     c.append(ctrl, tCont); draw(); tBar.parentNode.insertBefore(c, tBar.nextSibling);
> };
     const btnCancel = document.createElement('button'); btnCancel.innerText = '✖';
>     btnCancel.onclick = () => pContainer.remove();
>     pContainer.appendChild(document.createTextNode('Filas:')); pContainer.appendChild(iRows);
>     pContainer.appendChild(document.createTextNode('Cols:')); pContainer.appendChild(iCols);
>     pContainer.appendChild(btnOk); pContainer.appendChild(btnCancel);
>     toolbar.parentNode.insertBefore(pContainer, toolbar.nextSibling);
> };>     b.style.padding = "4px 8px";
>     b.style.backgroundColor = "var(--background-secondary)";
>     b.style.border = "1px solid var(--background-modifier-border)";
>     b.style.borderRadius = "4px";
>     b.onclick = onClick;
>     return b;
> };
> 
> toolbar.appendChild(createBtn("<b>B</b>", "Negrita", () => insertText("**", "**")));
> toolbar.appendChild(createBtn("<i>I</i>", "Cursiva", () => insertText("*", "*")));
> toolbar.appendChild(createBtn("<s>S</s>", "Tachado", () => insertText("~~", "~~")));
> toolbar.appendChild(createBtn("<u>H</u>", "Resaltado", () => insertText("==", "==")));
> toolbar.appendChild(createBtn("&lt;/&gt;", "Código", () => insertText("`", "`")));
> toolbar.appendChild(createBtn("\u275D", "Cita", () => insertText("> ", "")));
> toolbar.appendChild(createBtn("\u2022", "Lista", () => insertText("- ", "")));
> toolbar.appendChild(createBtn("\u2611", "Checklist", () => insertText("- [ ] ", "")));
> toolbar.appendChild(createBtn("\u25A6", "Tabla", () => showTableGenC(toolbar, insertText)));
> 
> const btnLink = createBtn("🔗", "Enlace URL", () => {
>     if (document.getElementById('link-prompt-ui')) return;
>     const pContainer = document.createElement("div");
>     pContainer.id = 'link-prompt-ui';
>     pContainer.style.display = "flex";
>     pContainer.style.gap = "5px";
>     pContainer.style.width = "100%";
>     pContainer.style.marginBottom = "5px";
>     const iUrl = document.createElement("input");
>     iUrl.placeholder = "URL (https://...)";
>     iUrl.style.flex = "1";
>     const iText = document.createElement("input");
>     iText.placeholder = "Texto a mostrar";
>     iText.style.flex = "1";
>     const btnOk = document.createElement("button");
>     btnOk.innerText = "Insertar";
>     btnOk.onclick = () => {
>         if(iUrl.value) insertText("[" + (iText.value || "Enlace") + "](" + iUrl.value + ")");
>         pContainer.remove();
>     };
>     const btnCancel = document.createElement("button");
>     btnCancel.innerText = "\u2716";
>     btnCancel.onclick = () => pContainer.remove();
>     pContainer.appendChild(iUrl); pContainer.appendChild(iText); pContainer.appendChild(btnOk); pContainer.appendChild(btnCancel);
>     toolbar.parentNode.insertBefore(pContainer, input);
> });
> toolbar.appendChild(btnLink);
> 
> const btnAttach = createBtn("📎", "Adjuntar Archivo al Proyecto", () => {
>     const fileInput = document.createElement('input');
>     fileInput.type = 'file';
>     fileInput.multiple = true;
>     fileInput.onchange = async () => {
>         const empresa = dv.current().empresa || "General";
>         const proyecto = dv.current().proyecto || dv.current().project;
>         const fecha = window.moment().format("DD-MM-YYYY");
>         const subCarpeta = dv.current().file.name + " - " + fecha;
>         let folderPath = "Trabajo/Proyectos";
>         if (proyecto) {
>             folderPath = `Trabajo/Proyectos/${empresa}/${proyecto}/Archivos/${subCarpeta}`;
>         }
>         const asegurarCarpeta = async (ruta) => {
>             if (!app.vault.getAbstractFileByPath(ruta)) {
>                 await app.vault.createFolder(ruta);
>             }
>         };
>         for (const f of fileInput.files) {
>             const reader = new FileReader();
>             reader.onload = async (e) => {
>                 const arrayBuffer = e.target.result;
>                 const destPath = folderPath + '/' + f.name;
>                 try {
>                     if (proyecto) {
>                         await asegurarCarpeta("Trabajo");
>                         await asegurarCarpeta("Trabajo/Proyectos");
>                         await asegurarCarpeta(`Trabajo/Proyectos/${empresa}`);
>                         await asegurarCarpeta(`Trabajo/Proyectos/${empresa}/${proyecto}`);
>                         await asegurarCarpeta(`Trabajo/Proyectos/${empresa}/${proyecto}/Archivos`);
>                         await asegurarCarpeta(folderPath);
>                     }
>                     await app.vault.createBinary(destPath, arrayBuffer);
>                     insertText("[[" + f.name + "]] ");
>                     new Notice("\u2705 " + f.name + " guardado en Archivos");
>                 } catch (err) {
>                     insertText("[[" + f.name + "]] ");
>                     new Notice("\u26A0 El archivo ya existe, pero ha sido enlazado.");
>                 }
>             };
>             reader.readAsArrayBuffer(f);
>         }
>     };
>     fileInput.click();
> });
> toolbar.appendChild(btnAttach);
> 
> ui.appendChild(toolbar);
> ui.appendChild(input);
> 
> // --- SISTEMA AVANZADO DE AGREGAR Y EDITAR COMENTARIOS ---
> const btnRow = document.createElement('div');
> btnRow.style.display = "flex";
> btnRow.style.gap = "8px";
> btnRow.style.alignItems = "center";
> 
> const btnAddC = document.createElement('button');
> btnAddC.innerText = "\u2795 Agregar Comentario";
> btnAddC.style.cursor = "pointer";
> btnAddC.style.backgroundColor = "var(--interactive-accent)";
> btnAddC.style.color = "var(--text-on-accent)";
> btnAddC.style.border = "none";
> btnAddC.style.borderRadius = "4px";
> btnAddC.style.padding = "6px 16px";
> 
> const btnEditC = document.createElement('button');
> btnEditC.innerText = "\u270F Editar";
> btnEditC.title = "Editar un comentario existente";
> btnEditC.style.cursor = "pointer";
> btnEditC.style.padding = "6px 12px";
> 
> const selectComment = document.createElement("select");
> selectComment.style.display = "none";
> selectComment.style.padding = "5px";
> selectComment.style.borderRadius = "4px";
> selectComment.style.maxWidth = "200px";
> 
> const btnCancelEdit = document.createElement('button');
> btnCancelEdit.innerText = "\u2716";
> btnCancelEdit.title = "Cancelar Edición";
> btnCancelEdit.style.display = "none";
> btnCancelEdit.style.cursor = "pointer";
> btnCancelEdit.style.padding = "6px 10px";
> btnCancelEdit.style.backgroundColor = "var(--background-modifier-error)";
> btnCancelEdit.style.color = "white";
> btnCancelEdit.style.border = "none";
> btnCancelEdit.style.borderRadius = "4px";
> 
> let editingDate = null;
>
>btnAddC.onclick = async () => {
>    if (!input.value.trim()) return;
>    const notaActual = app.vault.getAbstractFileByPath(dv.current().file.path);
>    let contenido = await app.vault.read(notaActual);
>    const lines = contenido.split("\n");
>    
>    if (editingDate) {
>        // ------------------------------------
>        // MODO EDICIÓN: Busca y reemplaza el bloque
>        // ------------------------------------
>        let startIdx = -1;
>        for(let i=0; i<lines.length; i++) {
>            if(lines[i].includes("[!quote] 🗣 Comentario el " + editingDate)) {
>                startIdx = i; break;
>            }
>        }
>        
>        if(startIdx !== -1) {
>            let endIdx = startIdx + 1;
>            while(endIdx < lines.length && lines[endIdx].trim().startsWith(">") && !lines[endIdx].includes("[!quote] 🗣")) {
>                endIdx++;
>            }
>            
>            lines.splice(startIdx, endIdx - startIdx);
>            
>            const formatted = input.value.split("\n").map(l => "> " + l).join("\n");
>            const newCommentStr = "> [!quote] 🗣 Comentario el " + editingDate + "
" + formatted;
>            lines.splice(startIdx, 0, ...newCommentStr.split("\n"));
>            
>            await app.vault.modify(notaActual, lines.join("\n"));
>            new Notice("\u2705 Comentario actualizado correctamente");
>            
>            input.value = "";
>            editingDate = null;
>            btnAddC.innerText = "\u2795 Agregar Comentario";
>            selectComment.style.display = "none";
>            btnCancelEdit.style.display = "none";
>            selectComment.innerHTML = "";
>        }
>    } else {
>        // ------------------------------------
>        // MODO NUEVO: Lo inyecta AL FINAL del script
>        // ------------------------------------
>       let insertIdx = lines.length - 1;
>        let foundHeader = false;
>       let backtickCount = 0;
>        
>        for(let i=0; i<lines.length; i++){
>            if(lines[i].includes("## 💬 Comentarios")) {
>                foundHeader = true;
>                continue;
>            }
>            // ¡CLAVE! Comillas invertidas escapadas (```) para no romper VS Code
>            if(foundHeader && lines[i].trim().startsWith("> ```")) {
>                backtickCount++;
>                if (backtickCount === 2) { 
>                    insertIdx = i; 
>                    break;
>                }
>            }
>        }
>        
>        const timestamp = window.moment().format("YYYY-MM-DD HH:mm");
>        const formatted = input.value.split("\n").map(l => "> " + l).join("\n");
>        // Añadimos una línea en blanco con ">" para separarlo estéticamente
>        const newCommentStr = ">\
> [!quote] 🗣 Comentario el " + timestamp + "
" + formatted;
>        
>        lines.splice(insertIdx + 1, 0, newCommentStr);
>        await app.vault.modify(notaActual, lines.join("\n"));
>        
>        new Notice("\u2705 Comentario agregado");
>        input.value = "";
>    }
>};
> 
> btnEditC.onclick = async () => {
>     const notaActual = app.vault.getAbstractFileByPath(dv.current().file.path);
>     const lines = (await app.vault.read(notaActual)).split("\n");
>     
>     selectComment.innerHTML = '<option value="">Elige comentario...</option>';
>     let count = 0;
>     
>     lines.forEach(l => {
>         if(l.includes("[!quote] 🗣 Comentario el")) {
>             const d = l.split("el ")[1].trim();
>             const opt = document.createElement("option");
>             opt.value = d; opt.text = d;
>             selectComment.appendChild(opt);
>             count++;
>         }
>     });
>     
>     if(count === 0) {
>         new Notice("\u26A0 No hay comentarios registrados para editar.");
>         return;
>     }
>     
>     selectComment.style.display = "block";
>     btnCancelEdit.style.display = "block";
> };
> 
> selectComment.onchange = async () => {
>     if(!selectComment.value) return;
>     editingDate = selectComment.value;
>     btnAddC.innerText = "💾 Guardar Edición";
>     
>     const notaActual = app.vault.getAbstractFileByPath(dv.current().file.path);
>     const lines = (await app.vault.read(notaActual)).split("\n");
>     let textArr = [];
>     let capture = false;
>     
>     for(let i=0; i<lines.length; i++){
>         if(lines[i].includes("[!quote] 🗣 Comentario el " + editingDate)) {
>             capture = true; continue;
>         }
>         if(capture) {
>             if(lines[i].includes("[!quote] 🗣") || !lines[i].trim().startsWith(">")) break;
>             // Quita el "> " del inicio para que puedas editar el texto limpio
>             textArr.push(lines[i].replace(/^>\\s?/, ""));
>         }
>     }
>     
>     input.value = textArr.join("\n").trim();
> };
> 
> btnCancelEdit.onclick = () => {
>     editingDate = null;
>     input.value = "";
>     btnAddC.innerText = "\u2795 Agregar Comentario";
>     selectComment.style.display = "none";
>     btnCancelEdit.style.display = "none";
>     selectComment.value = "";
> };
> 
> btnRow.appendChild(btnAddC);
> btnRow.appendChild(btnEditC);
> btnRow.appendChild(selectComment);
> btnRow.appendChild(btnCancelEdit);
> ui.appendChild(btnRow)
> ```