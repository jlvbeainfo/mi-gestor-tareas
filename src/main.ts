import { Plugin, TFolder, Notice, TFile, requestUrl, Modal, App } from "obsidian";
import { TaskModal } from "./TaskModal";
import flatpickr from "flatpickr";

export default class MyTaskPlugin extends Plugin {
    async onload() {
        (window as any).flatpickr = flatpickr;
        
        this.addRibbonIcon('folder-plus', 'Crear Proyecto Nuevo', () => {
            (this.app as any).commands.executeCommandById('mi-gestor-tareas:crear-proyecto-nuevo');
        });

        this.addCommand({
            id: "crear-tarea-proyecto-actual",
            name: "Crear Tarea para este Proyecto",
            callback: async () => {
                const activeFile = this.app.workspace.getActiveFile();
                if (!activeFile) {
                    new Notice("⚠️ Abre una nota de proyecto primero.");
                    return;
                }
                const cache = this.app.metadataCache.getFileCache(activeFile);
                const fm = cache?.frontmatter;
                if (!fm || (!fm.proyecto && !fm.project) || !fm.empresa) {
                    new Notice("❌ Esta nota no parece ser un proyecto válido.");
                    return;
                }
                const estructura = this.obtenerEstructura();
                const projectName = fm.proyecto || fm.project;
                const modal = new TaskModal(this.app, estructura, async (name, due, project, empresa, googleTaskId) => {
                    await this.createTaskFile(name, due, project, empresa, googleTaskId);
                }, { empresa: fm.empresa, project: projectName });
                modal.open();
            },
        });
        this.addCommand({
            id: "crear-proyecto-nuevo",
            name: "Crear Proyecto Nuevo",
            callback: () => {
                const estructura = this.obtenerEstructura();
                const appRef = this.app;
                
                class ProjectModal extends Modal {
                    estructura: Record<string, string[]>;
                    constructor(app: App, estructura: Record<string, string[]>) {
                        super(app);
                        this.estructura = estructura;
                    }
                    onOpen() {
                        const { contentEl } = this;
                        contentEl.createEl("h2", { text: "Crear Proyecto Nuevo" });
                        
                        let selEmpresa = contentEl.createEl("select");
                        selEmpresa.style.width = "100%"; selEmpresa.style.marginBottom = "10px";
                        let optE = selEmpresa.createEl("option", { text: "Elegir Empresa..." }); optE.value = "";
                        Object.keys(this.estructura).forEach(e => {
                            let opt = selEmpresa.createEl("option", { text: e }); opt.value = e;
                        });
                        let optNuevaE = selEmpresa.createEl("option", { text: "➕ Nueva Empresa..." }); optNuevaE.value = "_nueva_";
                        
                        let inEmpresa = contentEl.createEl("input"); inEmpresa.type = "text"; inEmpresa.placeholder = "Nombre nueva empresa...";
                        inEmpresa.style.width = "100%"; inEmpresa.style.marginBottom = "10px"; inEmpresa.style.display = "none";
                        
                        selEmpresa.onchange = () => {
                            inEmpresa.style.display = (selEmpresa.value === "_nueva_") ? "block" : "none";
                        };
                        
                        let inProyecto = contentEl.createEl("input"); inProyecto.type = "text"; inProyecto.placeholder = "Nombre del Proyecto...";
                        inProyecto.style.width = "100%"; inProyecto.style.marginBottom = "15px";
                        
                        let btn = contentEl.createEl("button", { text: "Crear Proyecto" });
                        btn.style.backgroundColor = "var(--interactive-accent)"; btn.style.color = "var(--text-on-accent)";
                        
                        btn.onclick = async () => {
                            btn.disabled = true;
                            btn.innerText = "Creando...";
                            let empresa = selEmpresa.value === "_nueva_" ? inEmpresa.value.trim() : selEmpresa.value;
                            let proyecto = inProyecto.value.trim();
                            if(!empresa || !proyecto) { new Notice("⚠️ Faltan datos"); return; }
                            
                            const rutaEmpresa = `Trabajo/Proyectos/${empresa}`;
                            const rutaProyecto = `${rutaEmpresa}/${proyecto}`;
                            const rutaArchivos = `${rutaProyecto}/Archivos`;
                            const rutaDashboard = `${rutaProyecto}/${proyecto}.md`;
                            
                            const asegurar = async (p: string) => { if(!appRef.vault.getAbstractFileByPath(p)) await appRef.vault.createFolder(p); };
                            await asegurar("Trabajo"); await asegurar("Trabajo/Proyectos");
                            await asegurar(rutaEmpresa); await asegurar(rutaProyecto); await asegurar(rutaArchivos);
                            
                            if (!appRef.vault.getAbstractFileByPath(rutaDashboard)) {
                                const plantilla = `---
tipo: dashboard
proyecto: "${proyecto}"
empresa: "${empresa}"
resumen: ""
---
# 📁 Panel de Proyecto: ${proyecto}

\`\`\`dataviewjs
const ui = dv.container;
const descText = dv.current().resumen || "(Sin resumen. Haz clic en Editar para añadir uno...)";

const headerDiv = ui.createEl("div");
headerDiv.style.display = "flex"; headerDiv.style.justifyContent = "space-between"; headerDiv.style.alignItems = "center"; headerDiv.style.marginBottom = "5px";

const title = headerDiv.createEl("h3", { text: "ℹ️ Resumen" }); title.style.margin = "0";

const btnsGroup = headerDiv.createEl("div");
btnsGroup.style.display = "flex"; btnsGroup.style.gap = "5px";

const btnEdit = btnsGroup.createEl("button", { text: "✏️ Editar" }); btnEdit.style.fontSize = "0.8em"; btnEdit.style.padding = "4px 10px";
const btnDelProj = btnsGroup.createEl("button", { text: "🗑️ Eliminar Proyecto" }); btnDelProj.style.fontSize = "0.8em"; btnDelProj.style.padding = "4px 10px"; btnDelProj.style.backgroundColor = "var(--background-modifier-error)"; btnDelProj.style.color = "white";

btnDelProj.onclick = async () => {
    if(confirm("¿Estás seguro de que quieres eliminar TODO el proyecto '" + dv.current().proyecto + "' y todas sus tareas?")) {
        const folder = app.vault.getAbstractFileByPath("Trabajo/Proyectos/" + dv.current().empresa + "/" + dv.current().proyecto);
        if(folder) {
            await app.vault.trash(folder, true);
        } else {
            console.error("Carpeta no encontrada");
        }
    }
};

const displayDiv = ui.createEl("div");
const textP = displayDiv.createEl("div"); textP.style.marginTop = "5px";
const { MarkdownRenderer } = require("obsidian");
MarkdownRenderer.renderMarkdown(descText, textP, dv.current().file.path, dv.component);

const editDiv = ui.createEl("div"); editDiv.style.display = "none"; editDiv.style.flexDirection = "column"; editDiv.style.gap = "8px";
const textarea = editDiv.createEl("textarea");
textarea.value = dv.current().resumen || "";
textarea.style.width = "100%"; textarea.style.minHeight = "80px"; textarea.style.padding = "10px";
textarea.style.backgroundColor = "var(--background-modifier-form-field)"; textarea.style.border = "1px solid var(--background-modifier-border)"; textarea.style.borderRadius = "5px";

const btnRow = editDiv.createEl("div"); btnRow.style.display = "flex"; btnRow.style.gap = "5px";
const btnSave = btnRow.createEl("button", { text: "💾 Guardar" }); btnSave.style.backgroundColor = "var(--interactive-accent)"; btnSave.style.color = "var(--text-on-accent)";
const btnCancel = btnRow.createEl("button", { text: "✖ Cancelar" });

btnEdit.onclick = () => { displayDiv.style.display = "none"; btnEdit.style.display = "none"; editDiv.style.display = "flex"; };
btnCancel.onclick = () => { displayDiv.style.display = "block"; btnEdit.style.display = "block"; editDiv.style.display = "none"; };
btnSave.onclick = async () => {
    await app.fileManager.processFrontMatter(app.vault.getAbstractFileByPath(dv.current().file.path), (fm) => { fm.resumen = textarea.value; });
    new Notice("✅ Resumen guardado");
};
\`\`\`

## 📋 Tareas del Proyecto
\`\`\`dataviewjs
const btn = dv.el('button', '➕ Agregar Tarea');
btn.style.padding = "4px 10px"; btn.style.cursor = "pointer"; btn.style.backgroundColor = "var(--interactive-accent)"; btn.style.color = "var(--text-on-accent)"; btn.style.border = "none"; btn.style.borderRadius = "4px"; btn.style.marginBottom = "10px";
btn.onclick = () => { app.commands.executeCommandById('mi-gestor-tareas:crear-tarea-proyecto-actual'); };
\`\`\`

\`\`\`dataviewjs
const allTasks = dv.pages('"Trabajo/Proyectos"');
const projTasks = allTasks.where(p => p.project === "${proyecto}" && p.file.name !== "${proyecto}" && !p.parent_task);

dv.table(
    ["Tarea", "Estado", "Vencimiento", "Subtareas"],
    projTasks.map(t => {
        const subCount = allTasks.where(s => s.parent_task === t.file.name).length;
        const subText = subCount > 0 ? \`**\${subCount}**\` : " ";
        const venci = t.due ? moment(t.due.toString()).format("DD-MM-YYYY HH:mm") : "Sin fecha";
        return [t.file.link, t.status || "-", venci, subText];
    })
);
\`\`\`

## 💬 Comentarios y Bitácora
\`\`\`dataviewjs
const ui = dv.container;
const toolbar = document.createElement('div');
toolbar.style.display = "flex"; toolbar.style.flexWrap = "wrap"; toolbar.style.gap = "4px"; toolbar.style.marginBottom = "8px";

const input = document.createElement('textarea');
input.placeholder = "Escribe un comentario o arrastra datos..."; input.style.width = "100%"; input.style.minHeight = "100px"; input.style.padding = "12px"; input.style.borderRadius = "6px"; input.style.border = "1px solid var(--background-modifier-border)"; input.style.backgroundColor = "var(--background-modifier-form-field)";

const insertText = (before, after = "") => {
    const start = input.selectionStart; const end = input.selectionEnd; const sel = input.value.substring(start, end); const text = before + sel + after;
    input.value = input.value.substring(0, start) + text + input.value.substring(end);
    input.focus(); input.setSelectionRange(start + before.length, start + before.length + sel.length);
};

input.addEventListener("paste", (e) => {
    const text = e.clipboardData.getData("text/plain");
    if(text.includes("\\t")){
        e.preventDefault();
        const rows = text.replace(/\\r/g, "").trim().split("\\n");
        let md = "\\n\\n";
        rows.forEach((r, i) => { md += "| " + r.split("\\t").join(" | ") + " |\\n"; if(i === 0) md += "|" + r.split("\\t").map(()=>"---").join("|") + "|\\n"; });
        insertText(md + "\\n");
    }
});

const createBtn = (htmlIcon, title, fn) => {
    const b = document.createElement('button'); b.innerHTML = htmlIcon; b.title = title; b.style.cursor = "pointer"; b.style.padding = "4px 8px"; b.style.border = "1px solid var(--background-modifier-border)"; b.style.borderRadius = "4px"; b.style.backgroundColor = "var(--background-secondary)"; b.onclick = fn; return b;
};

toolbar.appendChild(createBtn("<b>B</b>", "Negrita", () => insertText("**", "**")));
toolbar.appendChild(createBtn("<i>I</i>", "Cursiva", () => insertText("*", "*")));
toolbar.appendChild(createBtn("H2", "Título 2", () => insertText("## ", "")));
toolbar.appendChild(createBtn("❝", "Cita", () => insertText("> ", "")));
toolbar.appendChild(createBtn("•", "Lista", () => insertText("- ", "")));
toolbar.appendChild(createBtn("☑", "Tarea", () => insertText("- [ ] ", "")));

const btnRow = document.createElement('div'); btnRow.style.display = "flex"; btnRow.style.marginTop = "8px"; btnRow.style.gap = "8px"; btnRow.style.alignItems = "center";
const btnAdd = document.createElement('button'); btnAdd.innerText = "➕ Agregar Comentario"; btnAdd.style.cursor = "pointer"; btnAdd.style.backgroundColor = "var(--interactive-accent)"; btnAdd.style.color = "var(--text-on-accent)"; btnAdd.style.border = "none"; btnAdd.style.borderRadius = "4px"; btnAdd.style.padding = "6px 16px";
const btnCancel = document.createElement('button'); btnCancel.innerText = "✖"; btnCancel.title = "Cancelar Edición"; btnCancel.style.display = "none"; btnCancel.style.cursor = "pointer"; btnCancel.style.padding = "6px 10px"; btnCancel.style.backgroundColor = "var(--background-modifier-error)"; btnCancel.style.color = "white"; btnCancel.style.border = "none"; btnCancel.style.borderRadius = "4px";

let editDate = null;
btnAdd.onclick = async () => {
    if (!input.value.trim()) return;
    const nota = app.vault.getAbstractFileByPath(dv.current().file.path);
    let contenido = await app.vault.read(nota);
    const lines = contenido.split("\\n");
    if (editDate) {
        let startIdx = -1;
        for(let i=0; i<lines.length; i++) { if(lines[i].includes("🗣️ Comentario el " + editDate)) { startIdx = i; break; } }
        if(startIdx !== -1) {
            let endIdx = startIdx + 1;
            while(endIdx < lines.length && lines[endIdx].trim().startsWith(">") && !lines[endIdx].includes("🗣️")) endIdx++;
            lines.splice(startIdx, endIdx - startIdx);
            const formatted = input.value.split("\\n").map((l) => "> " + l).join("\\n");
            const btnHtml = "<button class='edit-comment-btn-custom' data-date='" + editDate + "' style='float: right; font-size: 0.8em; cursor: pointer; background-color: transparent; border: 1px solid var(--text-muted); color: var(--text-muted); border-radius: 4px; padding: 2px 6px;'>✏️ Editar</button>";
            const newCommentStr = "> 🗣️ Comentario el " + editDate + " " + btnHtml + "\\n" + formatted;
            lines.splice(startIdx, 0, ...newCommentStr.split("\\n"));
            await app.vault.modify(nota, lines.join("\\n"));
            new Notice("✅ Comentario actualizado");
            input.value = ""; editDate = null; btnAdd.innerText = "➕ Agregar Comentario"; btnCancel.style.display = "none";
        }
    } else {
        const time = window.moment().format("YYYY-MM-DD HH:mm");
        const formatted = input.value.split("\\n").map((l) => "> " + l).join("\\n");
        const btnHtml = "<button class='edit-comment-btn-custom' data-date='" + time + "' style='float: right; font-size: 0.8em; cursor: pointer; background-color: transparent; border: 1px solid var(--text-muted); color: var(--text-muted); border-radius: 4px; padding: 2px 6px;'>✏️ Editar</button>";
        const comment = "\\n>\\n> 🗣️ Comentario el " + time + " " + btnHtml + "\\n" + formatted + "\\n";
        const regex = /(## 💬 Comentarios y Bitácora\\n\`\`\`dataviewjs[\\s\\S]*?\`\`\`\\n)/;
        const nuevoContenido = contenido.replace(regex, "$1" + comment);
        await app.vault.modify(nota, nuevoContenido);
        new Notice("✅ Comentario añadido"); input.value = ""; 
    }
};

btnCancel.onclick = () => { editDate = null; input.value = ""; btnAdd.innerText = "➕ Agregar Comentario"; btnCancel.style.display = "none"; };
btnRow.appendChild(btnAdd); btnRow.appendChild(btnCancel); ui.appendChild(toolbar); ui.appendChild(input); ui.appendChild(btnRow);

setTimeout(() => {
    const view = ui.closest('.markdown-reading-view') || document;
    const btns = view.querySelectorAll('.edit-comment-btn-custom');
    btns.forEach((b) => {
        b.onclick = async () => {
            editDate = b.getAttribute('data-date');
            btnAdd.innerText = "💾 Guardar Edición"; btnCancel.style.display = "block";
            const nota = app.vault.getAbstractFileByPath(dv.current().file.path);
            const lns = (await app.vault.read(nota)).split("\\n");
            let textArr = []; let capture = false;
            for(let i=0; i<lns.length; i++){
                if(lns[i].includes("🗣️ Comentario el " + editDate)) { capture = true; continue; }
                if(capture) {
                    if(lns[i].includes("🗣️") || !lns[i].trim().startsWith(">")) break;
                    let txt = lns[i].replace(/^>\\s?/, "");
                    if (txt.includes("<button")) txt = txt.replace(/<button.*<\\/button>/, "").trim();
                    if (txt) textArr.push(txt);
                }
            }
            input.value = textArr.join("\\n").trim();
            input.focus(); input.scrollIntoView({ behavior: 'smooth', block: 'center' });
        };
    });
}, 1000);
\`\`\`
`;
                                await appRef.vault.create(rutaDashboard, plantilla);
                                new Notice(`📁 Proyecto creado: ${proyecto}`);
                                
                                const newFile = appRef.vault.getAbstractFileByPath(rutaDashboard);
                                if (newFile) {
                                    appRef.workspace.getLeaf(true).openFile(newFile as any);
                                }
                            } else {
                                new Notice("⚠️ El proyecto ya existe.");
                            }
                            this.close();
                        };
                    }
                }
                
                new ProjectModal(this.app, estructura).open();
            }
        });

        this.addCommand({
            id: "crear-tarea-con-hora",
            name: "Crear Nueva Tarea (Proyecto)",
            callback: async () => {
                const estructura = this.obtenerEstructura();
                new TaskModal(this.app, estructura, async (name, due, project, empresa, googleTaskId) => {
                    await this.createTaskFile(name, due, project, empresa, googleTaskId);
                }).open();
            },
        });

        this.addCommand({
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
                const modal = new TaskModal(this.app, estructura, async (name, due, project, empresa, googleTaskId) => {
                    await this.createTaskFile(name, due, project, empresa, googleTaskId, activeFile.basename);
                }, { empresa: fm.empresa, project: fm.project }, true, fm.google_task_id || null);
                modal.open();
            },
        });
    }

    obtenerEstructura(): Record<string, string[]> {
        const baseFolder = this.app.vault.getAbstractFileByPath("Trabajo/Proyectos");
        const estructura: Record<string, string[]> = {};

        if (baseFolder instanceof TFolder) {
            const carpetasEmpresa = baseFolder.children.filter(f => f instanceof TFolder) as TFolder[];
            for (const empresa of carpetasEmpresa) {
                const proyectosDeEstaEmpresa: string[] = [];
                const carpetasProyecto = empresa.children.filter(f => f instanceof TFolder);
                for (const proyecto of carpetasProyecto) {
                    if (proyecto.name !== "Archivos") {
                        proyectosDeEstaEmpresa.push(proyecto.name);
                    }
                }
                estructura[empresa.name] = proyectosDeEstaEmpresa;
            }
        }
        return estructura;
    }

    async adjuntarArchivo(rutaDesdeDataview?: string) {
        let activeFile: TFile | null = null;
        if (rutaDesdeDataview) {
            const file = this.app.vault.getAbstractFileByPath(rutaDesdeDataview);
            if (file instanceof TFile) activeFile = file;
        } else {
            const current = this.app.workspace.getActiveFile();
            if (current instanceof TFile) activeFile = current;
        }

        if (!activeFile) {
            new Notice("⚠️ Abre una nota de tarea primero.");
            return;
        }

        const cache = this.app.metadataCache.getFileCache(activeFile);
        const frontmatter = cache?.frontmatter;
        if (!frontmatter || !frontmatter.empresa || !frontmatter.project) {
            new Notice("❌ Esta nota no es una tarea válida.");
            return;
        }

        const archivosRaiz = `Trabajo/Proyectos/${frontmatter.empresa}/${frontmatter.project}/Archivos`;
        const fecha = window.moment().format("DD-MM-YYYY");
        const carpetaTareaPath = `${archivosRaiz}/${activeFile.basename} - ${fecha}`;
        const input = document.createElement('input');
        input.type = 'file';
        input.multiple = true;
        input.style.display = 'none';
        document.body.appendChild(input);

        input.onchange = async (e: Event) => {
            const target = e.target as HTMLInputElement;
            if (!target.files || target.files.length === 0) {
                document.body.removeChild(input);
                return;
            }
            const rutas = ["Trabajo", "Trabajo/Proyectos", `Trabajo/Proyectos/${frontmatter.empresa}`, `Trabajo/Proyectos/${frontmatter.empresa}/${frontmatter.project}`, archivosRaiz, carpetaTareaPath];
            try {
                for (const path of rutas) {
                    const existing = this.app.vault.getAbstractFileByPath(path);
                    if (!existing) await this.app.vault.createFolder(path);
                }
            } catch (error) {
                document.body.removeChild(input);
                return;
            }

            for (let i = 0; i < target.files.length; i++) {
                const file = target.files[i];
                if (!file) continue;
                try {
                    const arrayBuffer = await file.arrayBuffer();
                    const filePath = `${carpetaTareaPath}/${file.name}`;
                    await this.app.vault.createBinary(filePath, arrayBuffer);
                    const enlaceAdjunto = `\n- 📎 **Archivo adjunto:** [[${file.name}]]`;
                    await this.app.vault.append(activeFile, enlaceAdjunto);
                    new Notice(`✅ Guardado: ${file.name}`);
                } catch (err) {
                    new Notice(`❌ Error en ${file.name}`);
                }
            }
            document.body.removeChild(input);
        };
        input.click();
    }

    async createTaskFile(name: string, due: string, project: string, empresa: string, googleTaskId: string | null, parentTask: string | null = null) {
        const projectPath = `Trabajo/Proyectos/${empresa}/${project}`;
        const rutasBasicas = ["Trabajo", "Trabajo/Proyectos", `Trabajo/Proyectos/${empresa}`, projectPath];

        for (const path of rutasBasicas) {
            if (!(this.app.vault.getAbstractFileByPath(path) instanceof TFolder)) {
                await this.app.vault.createFolder(path);
            }
        }

        const sanitizedFileName = name.replace(/[<>:"\/\\|?*]/g, '-');
        const filePath = `${projectPath}/${sanitizedFileName}.md`;

        const parentField = parentTask ? `parent_task: "${parentTask}"\n` : "";

        const bt3 = "```";
        const content = `---
status: "To do"
empresa: "${empresa}"
project: "${project}"
due: ${due}
${parentField}google_task_id: "${googleTaskId || ""}"
adjuntos: []
descripcion: ""
---

# ${name}

> [!abstract]+ 📊 Gestión de Tarea
> **🏢 Empresa:** \`=this.empresa\` | **📁 Proyecto:** \`=this.project\`
> **📅 Vencimiento:** \`$= const dueRaw = dv.current().due; let dateVisual = "Sin fecha"; let dateMachine = null; if (dueRaw) { if (dueRaw.toFormat) { dateVisual = dueRaw.toFormat("dd-MM-yyyy HH:mm"); dateMachine = dueRaw.toFormat("yyyy-MM-dd'T'HH:mm"); } else { dateVisual = String(dueRaw).replace("T", " "); dateMachine = String(dueRaw); } } const span = dv.el("span", dateVisual, {attr: {style: "cursor: pointer; color: var(--text-accent); font-weight: bold;"}}); span.onclick = () => { const i = document.createElement("input"); span.replaceWith(i); const fp = window.flatpickr(i, { enableTime: true, dateFormat: "Y-m-d\\\\TH:i", altInput: true, altFormat: "d-m-Y H:i", time_24hr: true, onOpen: function(sel, dateStr, inst) { setTimeout(() => { inst.calendarContainer.tabIndex = 0; inst.calendarContainer.focus(); }, 10); }, onReady: function(sel, dStr, inst) { inst.calendarContainer.addEventListener('keydown', e => e.stopPropagation()); }, defaultDate: dateMachine, locale: { firstDayOfWeek: 1, weekdays: { shorthand: ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"], longhand: ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"] }, months: { shorthand: ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"], longhand: ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"] } }, onClose: async (sel, dateStr, inst) => { inst.destroy(); if(dateStr && dateStr !== dateMachine) { await app.fileManager.processFrontMatter(app.vault.getAbstractFileByPath(dv.current().file.path), fm => fm.due = dateStr); fetch("https://n8n.eainfospa.cl/webhook/syncgtask", { method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({ taskName: dv.current().file.name, project: dv.current().project, status: dv.current().status, dueDate: dateStr, googleTaskId: dv.current().google_task_id, action: "update" }) }); new Notice("✅ Vencimiento actualizado"); return; } i.replaceWith(span); } }); setTimeout(() => fp.open(), 50); };\`
> **📎 Adjuntos:** \`=this.adjuntos\`
> 
> ---
> **🛠 Controles de Tarea:**
> ${bt3}dataviewjs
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
>         new Notice("❌ No puedes completar la tarea si hay subtareas pendientes.");
>         select.value = realStatus;
>         return;
>     }
>     await app.fileManager.processFrontMatter(file, (fm) => { fm.status = nuevoEstado; });
>     let currentDue = dv.current().due;
>     if (currentDue && currentDue.toFormat) currentDue = currentDue.toFormat("yyyy-MM-dd'T'HH:mm");
>     else if (currentDue) currentDue = String(currentDue);
>     const payload = {
>         taskName: dv.current().file.name,
>         project: dv.current().project,
>         status: nuevoEstado,
>         dueDate: currentDue,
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
>         new Notice("✅ Enviado a Calendario");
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
>         const rutaBaseArchivos = \`Trabajo/Proyectos/\${empresa}/\${proyecto}/Archivos\`;
>         const rutaArchivos = \`\${rutaBaseArchivos}/\${nombreCarpeta}\`;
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
>                 const destPath = \`\${rutaArchivos}/\${f.name}\`;
>                 try {
>                     // Aseguramos que existan las carpetas justo antes de guardar
>                     await asegurarCarpeta("Trabajo");
>                     await asegurarCarpeta("Trabajo/Proyectos");
>                     await asegurarCarpeta(\`Trabajo/Proyectos/\${empresa}\`);
>                     await asegurarCarpeta(\`Trabajo/Proyectos/\${empresa}/\${proyecto}\`);
>                     await asegurarCarpeta(rutaBaseArchivos);
>                     await asegurarCarpeta(rutaArchivos);
>                     
>                     // Guardar el archivo en la bóveda
>                     await app.vault.createBinary(destPath, arrayBuffer);
>                     // Añadir el enlace al frontmatter
>                     await app.fileManager.processFrontMatter(file, (fm) => {
>                         if (!fm.adjuntos) fm.adjuntos = [];
>                         fm.adjuntos.push(\`[[\${f.name}]]\`);
>                     });
>                     new Notice(\`✅ \${f.name} adjuntado\`);
>                 } catch (err) {
>                     new Notice("❌ El archivo ya existe o la ruta es incorrecta");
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
> btnDelete.innerText = "🗑️";
> btnDelete.style.color = "var(--text-error)";
> btnDelete.onclick = async () => {
>     const subtasks = dv.pages().where(p => p.parent_task === dv.current().file.name);
>     if (subtasks.length > 0) {
>         new Notice("❌ No puedes eliminar esta tarea porque tiene subtareas.");
>         return;
>     }
>     if (!confirm("¿Eliminar tarea?")) return;
>     const payload = { googleTaskId: dv.current().google_task_id, action: "delete" };
>     try {
>         await requestUrl({
>             url: "https://n8n.eainfospa.cl/webhook/syncgtask",
>             method: 'POST',
>             contentType: 'application/json',
>             body: JSON.stringify(payload)
>         });
>         new Notice("🗑️ Eliminada de Tasks");
>         setTimeout(async () => { await app.vault.trash(file, true); }, 300);
>     } catch (e) {
>         new Notice("❌ Error de red con n8n. Se eliminará solo localmente.");
>         setTimeout(async () => { await app.vault.trash(file, true); }, 300);
>     }
> };
> ui.appendChild(btnDelete);
> 
> // --- ENLACE A GOOGLE CALENDAR ---
> const gId = dv.current().google_task_id;
> if (gId) {
>     const btnCalendar = document.createElement('a');
>     btnCalendar.href = "https://calendar.google.com/calendar/u/0/r/eventedit/" + gId;
>     btnCalendar.innerText = "📅 Ver en Google Calendar";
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
> ${bt3}
> 
> ---
> ---
> ${bt3}dataviewjs
> const ui = dv.container;
> const descText = dv.current().descripcion || "(Sin descripción. Haz clic en Editar para añadir una...)";
> 
> const headerDiv = ui.createEl("div");
> headerDiv.style.display = "flex";
> headerDiv.style.justifyContent = "space-between";
> headerDiv.style.alignItems = "center";
> headerDiv.style.marginBottom = "10px";
> 
> const title = headerDiv.createEl("h3", { text: "🗒️ Descripción" });
> title.style.margin = "0";
> 
> const btnEdit = headerDiv.createEl("button", { text: "✏️ Editar" });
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
>     if(text.includes("\\t")){
>         e.preventDefault();
>         const rows = text.trim().split(/\\r?\\n/);
>         let md = "\\n" + rows.map((r,i) => "| " + r.split("\\t").join(" | ") + " |\\n" + (i===0 ? "| " + r.split("\\t").map(()=>"---").join(" | ") + " |\\n" : "")).join("");
>         insertDText(md);
>     }
> });
> 
> const showTableGenD = (tBar, insertFn) => {
>     if(document.getElementById("t-gen-d")) return;
>     const c = document.createElement("div"); c.id = "t-gen-d";
>     c.style.cssText = "display:flex;flex-direction:column;gap:5px;padding:10px;border:1px solid var(--background-modifier-border);border-radius:4px;margin-bottom:5px;background:var(--background-secondary);width:100%";
>     const ctrl = document.createElement("div"); ctrl.style.cssText = "display:flex;gap:5px";
>     let r = 2, cols = 2;
>     const btn = (t, fn, bg) => { const b = document.createElement("button"); b.innerText = t; b.onclick = fn; if(bg) {b.style.background=bg; b.style.color="white";} return b; };
>     const tCont = document.createElement("div"); tCont.style.overflowX = "auto";
>     const draw = () => {
>         tCont.innerHTML = ""; const t = document.createElement("table"); t.style.width = "100%";
>         for(let i=0; i<r; i++){
>             const tr = document.createElement("tr");
>             for(let j=0; j<cols; j++){
>                 const td = document.createElement(i===0?"th":"td"); td.style.border="1px solid var(--background-modifier-border)";
>                 const inp = document.createElement("input"); inp.style.width="100%"; inp.style.background="transparent"; inp.style.border="none";
>                 inp.dataset.r=i; inp.dataset.c=j; if(i===0) inp.placeholder="Col "+(j+1);
>                 td.appendChild(inp); tr.appendChild(td);
>             }
>             t.appendChild(tr);
>         }
>         tCont.appendChild(t);
>     };
>     ctrl.append(btn("+ Fila", () => {r++; draw();}), btn("+ Col", () => {cols++; draw();}), btn("✅ Insertar", () => {
>         let md = "\\n\\n";
>         for(let i=0; i<r; i++){
>             let rt = "|";
>             for(let j=0; j<cols; j++) rt += " " + (c.querySelector('input[data-r="'+i+'"][data-c="'+j+'"]').value.trim() || " ") + " |";
>             md += rt + "\\n" + (i===0 ? "|" + Array(cols).fill(" --- |").join("") + "\\n" : "");
>         }
>         insertFn(md); c.remove();
>     }, "var(--interactive-accent)"), btn("❌", () => c.remove()));
>     c.append(ctrl, tCont); draw(); tBar.parentNode.insertBefore(c, tBar.nextSibling);
> };
> 
> const createDBtn = (htmlIcon, title, onClick) => {
>     const b = document.createElement('button');
>     b.innerHTML = htmlIcon; 
>     b.title = title;
>     b.style.cursor = "pointer";
>     b.style.padding = "4px 8px";
>     b.style.backgroundColor = "var(--background-secondary)";
>     b.style.border = "1px solid var(--background-modifier-border)";
>     b.style.borderRadius = "4px";
>     b.onclick = onClick;
>     return b;
> };
> 
> dToolbar.appendChild(createDBtn("<b>B</b>", "Negrita", () => insertDText("**", "**")));
> dToolbar.appendChild(createDBtn("<i>I</i>", "Cursiva", () => insertDText("*", "*")));
> dToolbar.appendChild(createDBtn("<s>S</s>", "Tachado", () => insertDText("~~", "~~")));
> dToolbar.appendChild(createDBtn("<u>H</u>", "Resaltado", () => insertDText("==", "==")));
> dToolbar.appendChild(createDBtn("&lt;/&gt;", "Código", () => insertDText("\`", "\`")));
> dToolbar.appendChild(createDBtn("❝", "Cita", () => insertDText("> ", "")));
> dToolbar.appendChild(createDBtn("•", "Lista", () => insertDText("- ", "")));
> dToolbar.appendChild(createDBtn("☑", "Checklist", () => insertDText("- [ ] ", "")));
> dToolbar.appendChild(createDBtn("▦", "Tabla", () => showTableGenD(dToolbar, insertDText)));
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
>     btnCancel.innerText = "✖";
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
>             folderPath = \`Trabajo/Proyectos/\${empresa}/\${proyecto}/Archivos/\${subCarpeta}\`;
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
>                         await asegurarCarpeta(\`Trabajo/Proyectos/\${empresa}\`);
>                         await asegurarCarpeta(\`Trabajo/Proyectos/\${empresa}/\${proyecto}\`);
>                         await asegurarCarpeta(\`Trabajo/Proyectos/\${empresa}/\${proyecto}/Archivos\`);
>                         await asegurarCarpeta(folderPath);
>                     }
>                     await app.vault.createBinary(destPath, arrayBuffer);
>                     insertDText("[[" + f.name + "]] ");
>                     new Notice("✅ " + f.name + " guardado en Archivos");
>                 } catch (err) {
>                     insertDText("[[" + f.name + "]] ");
>                     new Notice("⚠️ El archivo ya existe, pero ha sido enlazado.");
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
> ${bt3}
> ---
> 
> ## 🗂️ Subtareas
> ${bt3}dataviewjs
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
> ${bt3}
> 
> ---
> 
> ## 💬 Comentarios
> ${bt3}dataviewjs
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
>     if(text.includes("\\t")){
>         e.preventDefault();
>         const rows = text.trim().split(/\\r?\\n/);
>         let md = "\\n" + rows.map((r,i) => "| " + r.split("\\t").join(" | ") + " |\\n" + (i===0 ? "| " + r.split("\\t").map(()=>"---").join(" | ") + " |\\n" : "")).join("");
>         insertText(md);
>     }
> });
> 
> const showTableGenC = (tBar, insertFn) => {
>     if(document.getElementById("t-gen-c")) return;
>     const c = document.createElement("div"); c.id = "t-gen-c";
>     c.style.cssText = "display:flex;flex-direction:column;gap:5px;padding:10px;border:1px solid var(--background-modifier-border);border-radius:4px;margin-bottom:5px;background:var(--background-secondary);width:100%";
>     const ctrl = document.createElement("div"); ctrl.style.cssText = "display:flex;gap:5px";
>     let r = 2, cols = 2;
>     const btn = (t, fn, bg) => { const b = document.createElement("button"); b.innerText = t; b.onclick = fn; if(bg) {b.style.background=bg; b.style.color="white";} return b; };
>     const tCont = document.createElement("div"); tCont.style.overflowX = "auto";
>     const draw = () => {
>         tCont.innerHTML = ""; const t = document.createElement("table"); t.style.width = "100%";
>         for(let i=0; i<r; i++){
>             const tr = document.createElement("tr");
>             for(let j=0; j<cols; j++){
>                 const td = document.createElement(i===0?"th":"td"); td.style.border="1px solid var(--background-modifier-border)";
>                 const inp = document.createElement("input"); inp.style.width="100%"; inp.style.background="transparent"; inp.style.border="none";
>                 inp.dataset.r=i; inp.dataset.c=j; if(i===0) inp.placeholder="Col "+(j+1);
>                 td.appendChild(inp); tr.appendChild(td);
>             }
>             t.appendChild(tr);
>         }
>         tCont.appendChild(t);
>     };
>     ctrl.append(btn("+ Fila", () => {r++; draw();}), btn("+ Col", () => {cols++; draw();}), btn("✅ Insertar", () => {
>         let md = "\\n\\n";
>         for(let i=0; i<r; i++){
>             let rt = "|";
>             for(let j=0; j<cols; j++) rt += " " + (c.querySelector('input[data-r="'+i+'"][data-c="'+j+'"]').value.trim() || " ") + " |";
>             md += rt + "\\n" + (i===0 ? "|" + Array(cols).fill(" --- |").join("") + "\\n" : "");
>         }
>         insertFn(md); c.remove();
>     }, "var(--interactive-accent)"), btn("❌", () => c.remove()));
>     c.append(ctrl, tCont); draw(); tBar.parentNode.insertBefore(c, tBar.nextSibling);
> };
> 
> const createBtn = (htmlIcon, title, onClick) => {
>     const b = document.createElement('button');
>     b.innerHTML = htmlIcon; 
>     b.title = title;
>     b.style.cursor = "pointer";
>     b.style.padding = "4px 8px";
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
> toolbar.appendChild(createBtn("&lt;/&gt;", "Código", () => insertText("\`", "\`")));
> toolbar.appendChild(createBtn("❝", "Cita", () => insertText("> ", "")));
> toolbar.appendChild(createBtn("•", "Lista", () => insertText("- ", "")));
> toolbar.appendChild(createBtn("☑", "Checklist", () => insertText("- [ ] ", "")));
> toolbar.appendChild(createBtn("▦", "Tabla", () => showTableGenC(toolbar, insertText)));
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
>     btnCancel.innerText = "✖";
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
>             folderPath = \`Trabajo/Proyectos/\${empresa}/\${proyecto}/Archivos/\${subCarpeta}\`;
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
>                         await asegurarCarpeta(\`Trabajo/Proyectos/\${empresa}\`);
>                         await asegurarCarpeta(\`Trabajo/Proyectos/\${empresa}/\${proyecto}\`);
>                         await asegurarCarpeta(\`Trabajo/Proyectos/\${empresa}/\${proyecto}/Archivos\`);
>                         await asegurarCarpeta(folderPath);
>                     }
>                     await app.vault.createBinary(destPath, arrayBuffer);
>                     insertText("[[" + f.name + "]] ");
>                     new Notice("✅ " + f.name + " guardado en Archivos");
>                 } catch (err) {
>                     insertText("[[" + f.name + "]] ");
>                     new Notice("⚠️ El archivo ya existe, pero ha sido enlazado.");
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
> btnAddC.innerText = "➕ Agregar Comentario";
> btnAddC.style.cursor = "pointer";
> btnAddC.style.backgroundColor = "var(--interactive-accent)";
> btnAddC.style.color = "var(--text-on-accent)";
> btnAddC.style.border = "none";
> btnAddC.style.borderRadius = "4px";
> btnAddC.style.padding = "6px 16px";
> 
> const btnCancelEdit = document.createElement('button');
> btnCancelEdit.innerText = "✖";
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
> btnAddC.onclick = async () => {
>     if (!input.value.trim()) return;
>     const notaActual = app.vault.getAbstractFileByPath(dv.current().file.path);
>     let contenido = await app.vault.read(notaActual);
>     const lines = contenido.split("\\n");
>     
>     if (editingDate) {
>         // ------------------------------------
>         // MODO EDICIÓN: Busca y reemplaza el bloque
>         // ------------------------------------
>         let startIdx = -1;
>         for(let i=0; i<lines.length; i++) {
>             if(lines[i].includes("🗣️ Comentario el " + editingDate)) {
>                 startIdx = i; break;
>             }
>         }
>         
>         if(startIdx !== -1) {
>             let endIdx = startIdx + 1;
>             while(endIdx < lines.length && lines[endIdx].trim().startsWith(">") && !lines[endIdx].includes("🗣️")) {
>                 endIdx++;
>             }
>             
>             lines.splice(startIdx, endIdx - startIdx);
>             
>             const formatted = input.value.split("\\n").map(l => "> " + l).join("\\n");
>             const btnHtml = \`<button class="edit-comment-btn-custom" data-date="\${editingDate}" style="float: right; font-size: 0.8em; cursor: pointer; background-color: transparent; border: 1px solid var(--text-muted); color: var(--text-muted); border-radius: 4px; padding: 2px 6px;">✏️ Editar</button>\`;
>             const newCommentStr = "> 🗣️ Comentario el " + editingDate + " " + btnHtml + "\\n" + formatted;
>             lines.splice(startIdx, 0, ...newCommentStr.split("\\n"));
>             
>             await app.vault.modify(notaActual, lines.join("\\n"));
>             new Notice("✅ Comentario actualizado correctamente");
>             
>             input.value = "";
>             editingDate = null;
>             btnAddC.innerText = "➕ Agregar Comentario";
>             btnCancelEdit.style.display = "none";
>         }
>     } else {
>         // ------------------------------------
>         // MODO NUEVO: Lo inyecta AL FINAL del script
>         // ------------------------------------
>        let insertIdx = lines.length - 1;
>         let foundHeader = false;
>        let backtickCount = 0;
>         
>         for(let i=0; i<lines.length; i++){
>             if(lines[i].includes("## 💬 Comentarios")) {
>                 foundHeader = true;
>                 continue;
>             }
>             // ¡CLAVE! Comillas invertidas escapadas (\`\`\`) para no romper VS Code
>             if(foundHeader && lines[i].trim().startsWith("> ${bt3}")) {
>                 backtickCount++;
>                 if (backtickCount === 2) { 
>                     insertIdx = i; 
>                     break;
>                 }
>             }
>         }
>         
>         const timestamp = window.moment().format("YYYY-MM-DD HH:mm");
>         const formatted = input.value.split("\\n").map(l => "> " + l).join("\\n");
>         const btnHtml = \`<button class="edit-comment-btn-custom" data-date="\${timestamp}" style="float: right; font-size: 0.8em; cursor: pointer; background-color: transparent; border: 1px solid var(--text-muted); color: var(--text-muted); border-radius: 4px; padding: 2px 6px;">✏️ Editar</button>\`;
>         const newCommentStr = ">\\n> 🗣️ Comentario el " + timestamp + " " + btnHtml + "\\n" + formatted;
>         
>         lines.splice(insertIdx + 1, 0, newCommentStr);
>         await app.vault.modify(notaActual, lines.join("\\n"));
>         
>         new Notice("✅ Comentario agregado");
>         input.value = "";
>     }
> };
> 
> btnCancelEdit.onclick = () => {
>     editingDate = null;
>     input.value = "";
>     btnAddC.innerText = "➕ Agregar Comentario";
>     btnCancelEdit.style.display = "none";
> };
> 
> btnRow.appendChild(btnAddC);
> btnRow.appendChild(btnCancelEdit);
> ui.appendChild(btnRow);
>
> setTimeout(() => {
>     const view = ui.closest('.markdown-reading-view') || document;
>     const btns = view.querySelectorAll('.edit-comment-btn-custom');
>     btns.forEach(b => {
>         b.onclick = async () => {
>             editingDate = b.getAttribute('data-date');
>             btnAddC.innerText = "💾 Guardar Edición";
>             btnCancelEdit.style.display = "block";
>             
>             const notaActual = app.vault.getAbstractFileByPath(dv.current().file.path);
>             const lns = (await app.vault.read(notaActual)).split("\\n");
>             let textArr = []; let capture = false;
>             for(let i=0; i<lns.length; i++){
>                 if(lns[i].includes("🗣️ Comentario el " + editingDate)) { capture = true; continue; }
>                 if(capture) {
>                     if(lns[i].includes("🗣️") || !lns[i].trim().startsWith(">")) break;
>                     let txt = lns[i].replace(/^>\\s?/, "");
>                     if (txt.includes("<button")) {
>                         txt = txt.replace(/<button.*<\\/button>/, "").trim();
>                     }
>                     if (txt) textArr.push(txt);
>                 }
>             }
>             input.value = textArr.join("\\n").trim();
>             input.focus();
>             input.scrollIntoView({ behavior: 'smooth', block: 'center' });
>         };
>     });
> }, 1000);
> ${bt3}
`;

        try {
            await this.app.vault.create(filePath, content);
            new Notice(`✅ Tarea creada: ${name}`);
        } catch (e: any) {
            new Notice(`❌ Error al crear la nota: ${e.message}`);
            console.error("Error al crear la nota:", e);
        }
    }

    async pullUpdatesFromN8n() {
        try {
            new Notice("🔄 Buscando actualizaciones en Google Tasks...");
            const response = await requestUrl({
                url: "https://n8n.eainfospa.cl/webhook/pull-gtasks",
                method: "GET"
            });
            
            let tasksFromGoogle = [];
            try {
                tasksFromGoogle = JSON.parse(response.text);
                if (!Array.isArray(tasksFromGoogle)) {
                    if (tasksFromGoogle && typeof tasksFromGoogle === 'object') {
                        // If n8n returned a single object, wrap it in an array
                        tasksFromGoogle = [tasksFromGoogle];
                    } else {
                        new Notice("❌ Error: n8n no devolvió una lista de tareas.");
                        return;
                    }
                }
            } catch(e) {
                new Notice("❌ Error: La respuesta de n8n no es un JSON válido.");
                return;
            }
            
            const files = this.app.vault.getMarkdownFiles();
            let updatedCount = 0;
            
            for (const file of files) {
                const cache = this.app.metadataCache.getFileCache(file);
                const gId = cache?.frontmatter?.google_task_id;
                
                if (gId) {
                    const gTask = tasksFromGoogle.find((t: any) => t.id === gId);
                    
                    if (gTask) {
                        if (gTask.deleted) {
                            await this.app.vault.trash(file, true);
                            updatedCount++;
                            continue;
                        }
                        
                        let needsUpdate = false;
                        await this.app.fileManager.processFrontMatter(file, (fm) => {
                            if (gTask.status === "completed" && fm.status !== "Completada") {
                                fm.status = "Completada";
                                needsUpdate = true;
                            } else if (gTask.status === "needsAction" && fm.status === "Completada") {
                                fm.status = "To do";
                                needsUpdate = true;
                            }
                            
                            if (gTask.due) {
                                // Google Tasks API NO soporta horas, siempre devuelve 00:00:00.000Z
                                // Comparamos solo la fecha (YYYY-MM-DD) para no sobreescribir la hora local
                                const gDateOnly = gTask.due.substring(0, 10);
                                const localDateOnly = fm.due ? fm.due.substring(0, 10) : "";
                                
                                if (localDateOnly !== gDateOnly) {
                                    fm.due = gDateOnly + "T00:00"; // Se cambió la fecha en Google, reseteamos a 00:00
                                    needsUpdate = true;
                                }
                            }
                        });
                        
                        if (needsUpdate) updatedCount++;
                    }
                }
            }
            
            if (updatedCount > 0) {
                new Notice(`✅ Sincronización completa. ${updatedCount} tareas actualizadas.`);
            } else {
                new Notice("✅ Todo está al día.");
            }
            
        } catch (e) {
            console.error(e);
            new Notice("❌ Error de red al intentar sincronizar con n8n.");
        }
    }
}