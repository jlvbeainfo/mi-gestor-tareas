import { App, Modal, Setting, requestUrl, Notice } from "obsidian";
import flatpickr from "flatpickr";

export class TaskModal extends Modal {
    result: { name: string, due: string, project: string, empresa: string };
    onSubmit: (name: string, due: string, project: string, empresa: string, googleTaskId: string | null) => void;
    estructura: Record<string, string[]>;
    projectDataListEl: HTMLElement;

    prefilled?: { empresa: string, project: string };
    isSubtask: boolean;
    parentGoogleTaskId: string | null;

    constructor(app: App, estructura: Record<string, string[]>, onSubmit: (name: string, due: string, project: string, empresa: string, googleTaskId: string | null) => void, prefilled?: { empresa: string, project: string }, isSubtask: boolean = false, parentGoogleTaskId: string | null = null) {
        super(app);
        this.isSubtask = isSubtask;
        this.parentGoogleTaskId = parentGoogleTaskId;
        this.estructura = estructura;
        this.onSubmit = onSubmit;
        this.prefilled = prefilled;
        this.result = { name: "", due: "", project: "", empresa: "" };
        if (prefilled) {
            this.result.empresa = prefilled.empresa;
            this.result.project = prefilled.project;
        }
    }

    async syncTaskWithN8n(taskName: string, projectName: string, dueDate: string, parentTaskId: string | null = null) {
        const webhookUrl = "https://n8n.eainfospa.cl/webhook/syncgtask";

        const payload = {
            taskName: taskName,
            project: projectName,
            dueDate: dueDate,
            googleTaskId: null,
            parentTaskId: parentTaskId
        };

        try {
            const response = await requestUrl({
                url: webhookUrl,
                method: 'POST',
                contentType: 'application/json',
                body: JSON.stringify(payload)
            });

            console.log("Status Code:", response.status);
            console.log("Cuerpo Recibido:", response.text);

            try {
                const data = JSON.parse(response.text);
                return data.id || null;
            } catch (e) {
                console.error("Fallo al parsear la respuesta de n8n. ¿Es un JSON válido?", response.text);
                return null;
            }

        } catch (error) {
            console.error("❌ Error de comunicación con el servidor:", error);
            return null;
        }
    }

    onOpen() {
        const { contentEl } = this;
        contentEl.createEl("h1", { text: this.isSubtask ? "Crear Nueva Subtarea" : "Nueva Tarea de Proyecto" });

        new Setting(contentEl).setName("Nombre de la Tarea").addText((text) =>
            text.onChange((value) => (this.result.name = value))
        );

        if (!this.prefilled) {
            const empresasList = Object.keys(this.estructura);

            new Setting(contentEl).setName("Empresa").addText((text) => {
                text.inputEl.setAttribute("list", "empresas-list");
                const dataList = contentEl.createEl("datalist", { attr: { id: "empresas-list" } });
                empresasList.forEach(emp => dataList.createEl("option", { attr: { value: emp } }));
                text.onChange((value) => {
                    this.result.empresa = value;
                    this.actualizarProyectos(value);
                });
            });

            new Setting(contentEl).setName("Proyecto").addText((text) => {
                text.inputEl.setAttribute("list", "projects-list");
                this.projectDataListEl = contentEl.createEl("datalist", { attr: { id: "projects-list" } });
                text.onChange((value) => (this.result.project = value));
            });
        }

        // Limpiamos los ajustes de overflow anteriores para no afectar otras ventanas
        contentEl.style.overflow = "";
        if (contentEl.parentElement) {
            contentEl.parentElement.style.overflow = "";
        }

        new Setting(contentEl).setName("Fecha y Hora").addText((text) => {
            text.setPlaceholder("Selecciona fecha y hora...");

            flatpickr(text.inputEl, {
                enableTime: true,
                dateFormat: "Y-m-d\\TH:i",
                altInput: true,
                altFormat: "d-m-Y H:i",
                time_24hr: true,
                minDate: "today",

                // MAGIA APLICADA AQUÍ:
                // 1. Quitamos 'appendTo' y 'static'. Ahora flota de forma natural sobre el cuerpo de Obsidian.

                onOpen: (selectedDates, dateStr, instance) => {
                    if (instance.calendarContainer) {
                        instance.calendarContainer.style.zIndex = "999999";
                        
                        // Permitimos que flatpickr reciba las teclas pero bloqueamos la propagación a Obsidian
                        const stopProp = (e: Event) => e.stopPropagation();
                        ['keydown', 'keyup', 'keypress'].forEach(evt => {
                            instance.calendarContainer.addEventListener(evt, stopProp);
                            if(instance.altInput) instance.altInput.addEventListener(evt, stopProp);
                            if(instance.input) instance.input.addEventListener(evt, stopProp);
                        });

                        // Bloquear Focus Trap de Obsidian
                        // Obsidian escucha 'focusin' en document para saber si el foco salió del modal
                        // Si el foco entra al calendario, detenemos el evento para que Obsidian no lo sepa
                        const hideFocus = (e: FocusEvent) => {
                            if (instance.calendarContainer && instance.calendarContainer.contains(e.target as Node)) {
                                e.stopImmediatePropagation();
                            }
                        };
                        document.addEventListener('focusin', hideFocus, { capture: true });
                        
                        // Guardamos la referencia para removerlo en onClose
                        (instance as any)._hideFocus = hideFocus;
                    }
                },
                onClose: (selectedDates, dateStr, instance) => {
                    if ((instance as any)._hideFocus) {
                        document.removeEventListener('focusin', (instance as any)._hideFocus, { capture: true });
                    }
                },

                locale: {
                    firstDayOfWeek: 1,
                    weekdays: {
                        shorthand: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'],
                        longhand: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
                    },
                    months: {
                        shorthand: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
                        longhand: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'],
                    }
                },
                onChange: (selectedDates, dateStr) => {
                    this.result.due = dateStr;
                    console.log("Fecha capturada:", this.result.due);
                }
            });
        });

        new Setting(contentEl).addButton((btn) =>
            btn.setButtonText(this.isSubtask ? "Crear Subtarea" : "Crear Tarea").setCta().onClick(async () => {
                if (!this.result.name) {
                    new Notice("⚠️ El nombre es obligatorio");
                    return;
                }

                const dateInput = contentEl.querySelector('input[type="datetime-local"]') as HTMLInputElement;
                if (dateInput && !dateInput.checkValidity()) {
                    new Notice("❌ Fecha inválida (ej. 31 en mes de 30 días)");
                    return;
                }

                btn.setButtonText(this.result.due ? "Sincronizando..." : "Creando...");
                btn.setDisabled(true);

                let googleTaskId: string | null = null;
                if (this.result.due) {
                    googleTaskId = await this.syncTaskWithN8n(
                        this.result.name,
                        this.result.project,
                        this.result.due,
                        this.parentGoogleTaskId
                    );
                }

                const empresa = this.result.empresa || "General";
                const proyecto = this.result.project;

                if (proyecto) {
                    const rutaBase = "Trabajo/Proyectos";
                    const rutaEmpresa = `${rutaBase}/${empresa}`;
                    const rutaProyecto = `${rutaEmpresa}/${proyecto}`;
                    const rutaArchivos = `${rutaProyecto}/Archivos`;
                    const nombreArchivo = `${proyecto}`;
                    const rutaDashboard = `${rutaProyecto}/${nombreArchivo}.md`;

                    const asegurarCarpeta = async (ruta: string) => {
                        if (!this.app.vault.getAbstractFileByPath(ruta)) {
                            await this.app.vault.createFolder(ruta);
                        }
                    };

                    try {
                        await asegurarCarpeta("Trabajo");
                        await asegurarCarpeta(rutaBase);
                        await asegurarCarpeta(rutaEmpresa);
                        await asegurarCarpeta(rutaProyecto);
                        await asegurarCarpeta(rutaArchivos);

                        if (!this.app.vault.getAbstractFileByPath(rutaDashboard)) {
                            const plantillaDashboard = `---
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
    await app.fileManager.processFrontMatter(app.vault.getAbstractFileByPath(dv.current().file.path), fm => { fm.resumen = textarea.value; });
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

// --- BARRA DE HERRAMIENTAS ESTILO OBSIDIAN ---
const toolbar = document.createElement('div');
toolbar.style.display = "flex";
toolbar.style.flexWrap = "wrap"; 
toolbar.style.gap = "4px";
toolbar.style.marginBottom = "8px";

const input = document.createElement('textarea');
input.placeholder = "Escribe un comentario o arrastra datos...";
input.style.width = "100%";
input.style.minHeight = "100px";
input.style.padding = "12px";
input.style.borderRadius = "6px";
input.style.border = "1px solid var(--background-modifier-border)";
input.style.backgroundColor = "var(--background-modifier-form-field)";

const insertText = (before, after = "") => {
    const start = input.selectionStart;
    const end = input.selectionEnd;
    const sel = input.value.substring(start, end);
    const text = before + sel + after;
    input.value = input.value.substring(0, start) + text + input.value.substring(end);
    input.focus();
    input.setSelectionRange(start + before.length, start + before.length + sel.length);
};

input.addEventListener("paste", (e) => {
    const text = e.clipboardData.getData("text/plain");
    if(text.includes("\\t")){
        e.preventDefault();
        const rows = text.replace(/\\r/g, "").trim().split("\\n");
        let md = "\\n\\n";
        rows.forEach((r, i) => {
            md += "| " + r.split("\\t").join(" | ") + " |\\n";
            if(i === 0) md += "|" + r.split("\\t").map(()=>"---").join("|") + "|\\n";
        });
        insertText(md + "\\n");
    }
});

const createBtn = (htmlIcon, title, fn) => {
    const b = document.createElement('button');
    b.innerHTML = htmlIcon; 
    b.title = title;
    b.style.cursor = "pointer";
    b.style.padding = "4px 8px";
    b.style.border = "1px solid var(--background-modifier-border)";
    b.style.borderRadius = "4px"; 
    b.style.backgroundColor = "var(--background-secondary)";
    b.onclick = fn; 
    return b;
};

// Botones de Formato
toolbar.appendChild(createBtn("<b>B</b>", "Negrita", () => insertText("**", "**")));
toolbar.appendChild(createBtn("<i>I</i>", "Cursiva", () => insertText("*", "*")));
toolbar.appendChild(createBtn("H1", "Título 1", () => insertText("# ", "")));
toolbar.appendChild(createBtn("H2", "Título 2", () => insertText("## ", "")));
toolbar.appendChild(createBtn("❝", "Cita", () => insertText("> ", "")));
toolbar.appendChild(createBtn("•", "Lista", () => insertText("- ", "")));
toolbar.appendChild(createBtn("☑", "Tarea", () => insertText("- [ ] ", "")));
toolbar.appendChild(createBtn("▦", "Tabla", () => showTableGenDsh(toolbar, insertText)));
const btnLink = createBtn("🔗", "Link", () => {
    if (document.getElementById('link-prompt-ui-dashboard')) return;
    const pContainer = document.createElement("div");
    pContainer.id = 'link-prompt-ui-dashboard';
    pContainer.style.display = "flex";
    pContainer.style.gap = "5px";
    pContainer.style.width = "100%";
    pContainer.style.marginBottom = "5px";
    const iUrl = document.createElement("input");
    iUrl.placeholder = "URL (https://...)";
    iUrl.style.flex = "1";
    const iText = document.createElement("input");
    iText.placeholder = "Texto a mostrar";
    iText.style.flex = "1";
    const btnOk = document.createElement("button");
    btnOk.innerText = "Insertar";
    btnOk.onclick = () => {
        if(iUrl.value) insertText("[" + (iText.value || "Enlace") + "](" + iUrl.value + ")");
        pContainer.remove();
    };
    const btnCancel = document.createElement("button");
    btnCancel.innerText = "✖";
    btnCancel.onclick = () => pContainer.remove();
    pContainer.appendChild(iUrl); pContainer.appendChild(iText); pContainer.appendChild(btnOk); pContainer.appendChild(btnCancel);
    toolbar.parentNode.insertBefore(pContainer, input);
});
toolbar.appendChild(btnLink);

// BOTÓN ADJUNTAR INTELIGENTE
const btnAttach = createBtn("📎", "Adjuntar Archivo", () => {
    const fileInput = document.createElement('input');
    fileInput.type = 'file'; fileInput.multiple = true;
    fileInput.onchange = async () => {
        const empresa = dv.current().empresa || "General";
        const proyecto = dv.current().proyecto || dv.current().project;
        const fecha = window.moment().format("DD-MM-YYYY");
        
        const nombreBase = (dv.current().tipo === "dashboard") ? proyecto : dv.current().file.name;
        const subCarpeta = nombreBase + " - " + fecha;
        const folderPath = \`Trabajo/Proyectos/\${empresa}/\${proyecto}/Archivos/\${subCarpeta}\`;
        
        const asegurar = async (p) => { if(!app.vault.getAbstractFileByPath(p)) await app.vault.createFolder(p); };
        await asegurar(\`Trabajo/Proyectos/\${empresa}/\${proyecto}/Archivos\`);
        await asegurar(folderPath);

        for (const f of fileInput.files) {
            const reader = new FileReader();
            reader.onload = async (e) => {
                const dest = folderPath + '/' + f.name;
                try {
                    await app.vault.createBinary(dest, e.target.result);
                    insertText("[[" + f.name + "]] "); 
                    new Notice("✅ Guardado en: " + subCarpeta);
                } catch (err) { insertText("[[" + f.name + "]] "); }
            };
            reader.readAsArrayBuffer(f);
        }
    };
    fileInput.click();
});
toolbar.appendChild(btnAttach);

ui.appendChild(toolbar); ui.appendChild(input);

const btnAdd = document.createElement('button');
btnAdd.innerText = "➕ Agregar Comentario";
btnAdd.style.marginTop = "10px"; btnAdd.style.backgroundColor = "var(--interactive-accent)";
btnAdd.style.color = "var(--text-on-accent)"; btnAdd.style.padding = "8px 16px";
btnAdd.style.borderRadius = "4px"; btnAdd.style.border = "none";

btnAdd.onclick = async () => {
    if (!input.value.trim()) return;
    const nota = app.vault.getAbstractFileByPath(dv.current().file.path);
    const time = window.moment().format("YYYY-MM-DD HH:mm");
    const comment = "\\n> [!quote] 🗣️ Comentario el " + time + "\\n> " + input.value.replace(/\\n/g, "\\n> ") + "\\n";
    const contenido = await app.vault.read(nota);
    const regex = /(## 💬 Comentarios y Bitácora\\n\`\`\`dataviewjs[\\s\\S]*?\`\`\`\\n)/;
    const nuevoContenido = contenido.replace(regex, "$1" + comment);
    await app.vault.modify(nota, nuevoContenido);
    new Notice("✅ Comentario añadido"); input.value = ""; 
};
ui.appendChild(btnAdd);
\`\`\`
`;
                            await this.app.vault.create(rutaDashboard, plantillaDashboard);
                            new Notice(`📁 Nota de Proyecto creada en: ${rutaEmpresa}`);
                        }
                    } catch (error) {
                        console.error("Error al construir el proyecto:", error);
                        new Notice("❌ Error al crear la nota del proyecto. ¿Existe la ruta?");
                    }
                }

                this.onSubmit(this.result.name, this.result.due, this.result.project, this.result.empresa, googleTaskId);

                setTimeout(() => {
                    this.close();
                }, 150);
            })
        );
    }

    actualizarProyectos(empresaSeleccionada: string) {
        this.projectDataListEl.empty();
        if (this.estructura[empresaSeleccionada]) {
            this.estructura[empresaSeleccionada].forEach(proj => {
                this.projectDataListEl.createEl("option", { attr: { value: proj } });
            });
        }
    }

    onClose() {
        this.contentEl.empty();
    }
}