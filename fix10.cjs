const fs = require('fs');

let mainTs = fs.readFileSync('src/main.ts', 'utf-8');
let taskModalTs = fs.readFileSync('src/TaskModal.ts', 'utf-8');

const newCommand = `        this.addCommand({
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
        });\n`;

if (!mainTs.includes('crear-tarea-proyecto-actual')) {
    mainTs = mainTs.replace('this.addCommand({', newCommand + '        this.addCommand({');
}

const btnCode = `\\\`\\\`\\\`dataviewjs
const btn = dv.el('button', '➕ Agregar Tarea');
btn.style.padding = "4px 10px"; btn.style.cursor = "pointer"; btn.style.backgroundColor = "var(--interactive-accent)"; btn.style.color = "var(--text-on-accent)"; btn.style.border = "none"; btn.style.borderRadius = "4px"; btn.style.marginBottom = "10px";
btn.onclick = () => { app.commands.executeCommandById('mi-gestor-tareas:crear-tarea-proyecto-actual'); };
\\\`\\\`\\\`

\\\`\\\`\\\`dataview`;

mainTs = mainTs.replace(/## 📋 Tareas del Proyecto\r?\n\\\`\\\`\\\`dataview/, '## 📋 Tareas del Proyecto\n' + btnCode);
taskModalTs = taskModalTs.replace(/## 📋 Tareas del Proyecto\r?\n\\\`\\\`\\\`dataview/, '## 📋 Tareas del Proyecto\n' + btnCode);

fs.writeFileSync('src/main.ts', mainTs, 'utf-8');
fs.writeFileSync('src/TaskModal.ts', taskModalTs, 'utf-8');

console.log("Updated files");
