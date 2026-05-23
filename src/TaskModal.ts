import { App, Modal, Setting, requestUrl, Notice } from "obsidian";
import flatpickr from "flatpickr";

export class TaskModal extends Modal {
    result: { name: string, due: string, project: string, empresa: string };
    onSubmit: (name: string, due: string, project: string, empresa: string, googleTaskId: string | null) => void;
    estructura: Record<string, string[]>;
    projectDataListEl: HTMLElement;

    prefilled?: { empresa: string, project: string };

    constructor(app: App, estructura: Record<string, string[]>, onSubmit: (name: string, due: string, project: string, empresa: string, googleTaskId: string | null) => void, prefilled?: { empresa: string, project: string }) {
        super(app);
        this.estructura = estructura;
        this.onSubmit = onSubmit;
        this.prefilled = prefilled;
        this.result = { name: "", due: "", project: "", empresa: "" };
        if (prefilled) {
            this.result.empresa = prefilled.empresa;
            this.result.project = prefilled.project;
        }
    }

    async syncTaskWithN8n(taskName: string, projectName: string, dueDate: string) {
        const webhookUrl = "https://n8n.eainfospa.cl/webhook/syncgtask";

        const payload = {
            taskName: taskName,
            project: projectName,
            dueDate: dueDate,
            googleTaskId: null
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
        contentEl.createEl("h1", { text: this.prefilled ? "Crear Nueva Subtarea" : "Nueva Tarea de Proyecto" });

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
                        // 2. Lo enviamos por encima del modal visualmente
                        instance.calendarContainer.style.zIndex = "999999";

                        // 3. EL ESCUDO: Evita que el Modal de Obsidian intercepte los clics del calendario
                        const stopProp = (e: Event) => e.stopPropagation();
                        instance.calendarContainer.addEventListener('mousedown', stopProp);
                        instance.calendarContainer.addEventListener('click', stopProp);
                        instance.calendarContainer.addEventListener('pointerdown', stopProp);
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
            btn.setButtonText(this.prefilled ? "Crear Subtarea" : "Crear Tarea").setCta().onClick(async () => {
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
                        this.result.due
                    );
                }

                const empresa = this.result.empresa || "General";
                const proyecto = this.result.project;

                if (proyecto) {
                    const rutaBase = "Trabajo/Proyectos";
                    const rutaEmpresa = `${rutaBase}/${empresa}`;
                    const rutaProyecto = `${rutaEmpresa}/${proyecto}`;
                    const rutaArchivos = `${rutaProyecto}/Archivos`;
                    const nombreArchivo = `🏠 Dashboard ${proyecto}`;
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
---
# 📁 Panel de Proyecto: ${proyecto}

> [!info] Resumen
> Escribe aquí los detalles generales.

## 📋 Tareas del Proyecto
\`\`\`dataview
TABLE status as Estado, due as Vencimiento
WHERE project = "${proyecto}" AND file.name != "${proyecto}"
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
        let md = "\\n"; b.style.cursor = "pointer";
    b.style.border = "1px solid var(--background-modifier-border)";
    b.style.borderRadius = "4px"; b.style.backgroundColor = "var(--background-secondary)";
    b.onclick = fn; return b;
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