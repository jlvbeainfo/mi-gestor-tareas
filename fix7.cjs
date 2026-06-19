const fs = require('fs');

let mainTs = fs.readFileSync('src/main.ts', 'utf-8');

// 1. Add "Crear Proyecto Nuevo" command in main.ts
const newCommand = `
        this.addCommand({
            id: "crear-proyecto-nuevo",
            name: "Crear Proyecto Nuevo",
            callback: () => {
                const estructura = this.obtenerEstructura();
                
                // Create a dynamic modal class for Project creation
                class ProjectModal extends obsidian.Modal {
                    constructor(app, estructura) {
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
                            let empresa = selEmpresa.value === "_nueva_" ? inEmpresa.value.trim() : selEmpresa.value;
                            let proyecto = inProyecto.value.trim();
                            if(!empresa || !proyecto) { new obsidian.Notice("⚠️ Faltan datos"); return; }
                            
                            const rutaEmpresa = \`Trabajo/Proyectos/\${empresa}\`;
                            const rutaProyecto = \`\${rutaEmpresa}/\${proyecto}\`;
                            const rutaArchivos = \`\${rutaProyecto}/Archivos\`;
                            const rutaDashboard = \`\${rutaProyecto}/\${proyecto}.md\`;
                            
                            const asegurar = async (p) => { if(!app.vault.getAbstractFileByPath(p)) await app.vault.createFolder(p); };
                            await asegurar("Trabajo"); await asegurar("Trabajo/Proyectos");
                            await asegurar(rutaEmpresa); await asegurar(rutaProyecto); await asegurar(rutaArchivos);
                            
                            if (!app.vault.getAbstractFileByPath(rutaDashboard)) {
                                const plantilla = \`---
tipo: dashboard
proyecto: "\${proyecto}"
empresa: "\${empresa}"
resumen: ""
---
# 📁 Panel de Proyecto: \${proyecto}

\\\`\\\`\\\`dataviewjs
const ui = dv.container;
const descText = dv.current().resumen || "(Sin resumen. Haz clic en Editar para añadir uno...)";

const headerDiv = ui.createEl("div");
headerDiv.style.display = "flex"; headerDiv.style.justifyContent = "space-between"; headerDiv.style.alignItems = "center"; headerDiv.style.marginBottom = "5px";

const title = headerDiv.createEl("h3", { text: "ℹ️ Resumen" }); title.style.margin = "0";
const btnEdit = headerDiv.createEl("button", { text: "✏️ Editar" }); btnEdit.style.fontSize = "0.8em"; btnEdit.style.padding = "4px 10px";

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
    await app.fileManager.processFrontMatter(app.vault.getAbstractFileByPath(dv.current().file.path), fm => { fm.resumen = textarea.value; });
    new obsidian.Notice("✅ Resumen guardado");
};
\\\`\\\`\\\`

## 📋 Tareas del Proyecto
\\\`\\\`\\\`dataview
TABLE status as Estado, due as Vencimiento
WHERE project = "\${proyecto}" AND file.name != "\${proyecto}"
\\\`\\\`\\\`

## 💬 Comentarios y Bitácora
\\\`\\\`\\\`dataviewjs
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
    if(text.includes("\\\\t")){
        e.preventDefault();
        const rows = text.replace(/\\\\r/g, "").trim().split("\\\\n");
        let md = "\\\\n\\\\n";
        rows.forEach((r, i) => { md += "| " + r.split("\\\\t").join(" | ") + " |\\\\n"; if(i === 0) md += "|" + r.split("\\\\t").map(()=>"---").join("|") + "|\\\\n"; });
        insertText(md + "\\\\n");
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
    const lines = contenido.split("\\\\n");
    if (editDate) {
        let startIdx = -1;
        for(let i=0; i<lines.length; i++) { if(lines[i].includes("🗣️ Comentario el " + editDate)) { startIdx = i; break; } }
        if(startIdx !== -1) {
            let endIdx = startIdx + 1;
            while(endIdx < lines.length && lines[endIdx].trim().startsWith(">") && !lines[endIdx].includes("🗣️")) endIdx++;
            lines.splice(startIdx, endIdx - startIdx);
            const formatted = input.value.split("\\\\n").map(l => "> " + l).join("\\\\n");
            const btnHtml = "<button class='edit-comment-btn-custom' data-date='" + editDate + "' style='float: right; font-size: 0.8em; cursor: pointer; background-color: transparent; border: 1px solid var(--text-muted); color: var(--text-muted); border-radius: 4px; padding: 2px 6px;'>✏️ Editar</button>";
            const newCommentStr = "> 🗣️ Comentario el " + editDate + " " + btnHtml + "\\\\n" + formatted;
            lines.splice(startIdx, 0, ...newCommentStr.split("\\\\n"));
            await app.vault.modify(nota, lines.join("\\\\n"));
            new obsidian.Notice("✅ Comentario actualizado");
            input.value = ""; editDate = null; btnAdd.innerText = "➕ Agregar Comentario"; btnCancel.style.display = "none";
        }
    } else {
        const time = window.moment().format("YYYY-MM-DD HH:mm");
        const formatted = input.value.split("\\\\n").map(l => "> " + l).join("\\\\n");
        const btnHtml = "<button class='edit-comment-btn-custom' data-date='" + time + "' style='float: right; font-size: 0.8em; cursor: pointer; background-color: transparent; border: 1px solid var(--text-muted); color: var(--text-muted); border-radius: 4px; padding: 2px 6px;'>✏️ Editar</button>";
        const comment = "\\\\n>\\\\n> 🗣️ Comentario el " + time + " " + btnHtml + "\\\\n" + formatted + "\\\\n";
        const regex = /(## 💬 Comentarios y Bitácora\\\\n\\\`\\\`\\\`dataviewjs[\\\\s\\\\S]*?\\\`\\\`\\\`\\\\n)/;
        const nuevoContenido = contenido.replace(regex, "$1" + comment);
        await app.vault.modify(nota, nuevoContenido);
        new obsidian.Notice("✅ Comentario añadido"); input.value = ""; 
    }
};

btnCancel.onclick = () => { editDate = null; input.value = ""; btnAdd.innerText = "➕ Agregar Comentario"; btnCancel.style.display = "none"; };
btnRow.appendChild(btnAdd); btnRow.appendChild(btnCancel); ui.appendChild(toolbar); ui.appendChild(input); ui.appendChild(btnRow);

setTimeout(() => {
    const view = ui.closest('.markdown-reading-view') || document;
    const btns = view.querySelectorAll('.edit-comment-btn-custom');
    btns.forEach(b => {
        b.onclick = async () => {
            editDate = b.getAttribute('data-date');
            btnAdd.innerText = "💾 Guardar Edición"; btnCancel.style.display = "block";
            const nota = app.vault.getAbstractFileByPath(dv.current().file.path);
            const lns = (await app.vault.read(nota)).split("\\\\n");
            let textArr = []; let capture = false;
            for(let i=0; i<lns.length; i++){
                if(lns[i].includes("🗣️ Comentario el " + editDate)) { capture = true; continue; }
                if(capture) {
                    if(lns[i].includes("🗣️") || !lns[i].trim().startsWith(">")) break;
                    let txt = lns[i].replace(/^>\\\\s?/, "");
                    if (txt.includes("<button")) txt = txt.replace(/<button.*<\\\\/button>/, "").trim();
                    if (txt) textArr.push(txt);
                }
            }
            input.value = textArr.join("\\\\n").trim();
            input.focus(); input.scrollIntoView({ behavior: 'smooth', block: 'center' });
        };
    });
}, 1000);
\\\`\\\`\\\`
\`;
                                await app.vault.create(rutaDashboard, plantilla);
                                new obsidian.Notice(\`📁 Proyecto creado: \${proyecto}\`);
                                
                                // Open the new file
                                const newFile = app.vault.getAbstractFileByPath(rutaDashboard);
                                if (newFile) {
                                    app.workspace.getLeaf(true).openFile(newFile);
                                }
                            } else {
                                new obsidian.Notice("⚠️ El proyecto ya existe.");
                            }
                            this.close();
                        };
                    }
                }
                
                new ProjectModal(this.app, estructura).open();
            }
        });
`;

if (!mainTs.includes('id: "crear-proyecto-nuevo"')) {
    mainTs = mainTs.replace('this.addCommand({', newCommand + '\n        this.addCommand({');
    fs.writeFileSync('src/main.ts', mainTs, 'utf-8');
    console.log("Added Create Project command to main.ts");
}

// 2. Modify TaskModal.ts to use the editable summary template
let tm = fs.readFileSync('src/TaskModal.ts', 'utf-8');

const oldSummary = `> [!info] Resumen
> Escribe aquí los detalles generales.`;

const newSummary = `resumen: ""
---
# 📁 Panel de Proyecto: \${proyecto}

\\\`\\\`\\\`dataviewjs
const ui = dv.container;
const descText = dv.current().resumen || "(Sin resumen. Haz clic en Editar para añadir uno...)";

const headerDiv = ui.createEl("div");
headerDiv.style.display = "flex"; headerDiv.style.justifyContent = "space-between"; headerDiv.style.alignItems = "center"; headerDiv.style.marginBottom = "5px";

const title = headerDiv.createEl("h3", { text: "ℹ️ Resumen" }); title.style.margin = "0";
const btnEdit = headerDiv.createEl("button", { text: "✏️ Editar" }); btnEdit.style.fontSize = "0.8em"; btnEdit.style.padding = "4px 10px";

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
    await app.fileManager.processFrontMatter(app.vault.getAbstractFileByPath(dv.current().file.path), fm => { fm.resumen = textarea.value; });
    new Notice("✅ Resumen guardado");
};
\\\`\\\`\\\``;

// The current `plantillaDashboard` ends the frontmatter at line 192, and has the summary at 195.
// We'll replace the frontmatter end and summary.
if (tm.includes('> [!info] Resumen')) {
    tm = tm.replace(/---\r?\n# 📁 Panel de Proyecto: \$\{proyecto\}\r?\n\r?\n> \[!info\] Resumen\r?\n> Escribe aquí los detalles generales\./, newSummary);
    fs.writeFileSync('src/TaskModal.ts', tm, 'utf-8');
    console.log("Updated TaskModal.ts summary to be editable.");
} else {
    console.log("Summary already updated in TaskModal.ts or not found");
}

console.log("Fixes applied successfully.");
