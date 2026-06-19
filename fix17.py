import os

# Update TaskModal.ts
with open('src/TaskModal.ts', 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace(
    'prefilled?: { empresa: string, project: string };',
    'prefilled?: { empresa: string, project: string };\n    isSubtask: boolean;'
)

content = content.replace(
    'constructor(app: App, estructura: Record<string, string[]>, onSubmit: (name: string, due: string, project: string, empresa: string, googleTaskId: string | null) => void, prefilled?: { empresa: string, project: string }) {',
    'constructor(app: App, estructura: Record<string, string[]>, onSubmit: (name: string, due: string, project: string, empresa: string, googleTaskId: string | null) => void, prefilled?: { empresa: string, project: string }, isSubtask: boolean = false) {\n        this.isSubtask = isSubtask;'
)

content = content.replace(
    'contentEl.createEl("h1", { text: this.prefilled ? "Crear Nueva Subtarea" : "Nueva Tarea de Proyecto" });',
    'contentEl.createEl("h1", { text: this.isSubtask ? "Crear Nueva Subtarea" : "Nueva Tarea de Proyecto" });'
)

# Wait! The button to create the task says "Crear Subtarea" right now. Let's fix that too.
# In TaskModal.ts:
# new Setting(contentEl).addButton((btn) => btn.setButtonText(this.prefilled ? "Crear Subtarea" : "Crear Tarea") ...
content = content.replace(
    'btn.setButtonText(this.prefilled ? "Crear Subtarea" : "Crear Tarea")',
    'btn.setButtonText(this.isSubtask ? "Crear Subtarea" : "Crear Tarea")'
)

with open('src/TaskModal.ts', 'w', encoding='utf-8') as f:
    f.write(content)

# Update main.ts
with open('src/main.ts', 'r', encoding='utf-8') as f:
    content2 = f.read()

# Locate the `crear-subtarea-tarea-actual` command's TaskModal instantiation
old_call = """                const modal = new TaskModal(this.app, estructura, async (name, due, project, empresa, googleTaskId) => {
                    await this.createTaskFile(name, due, project, empresa, googleTaskId, activeFile.basename);
                }, { empresa: fm.empresa, project: fm.project });"""

new_call = """                const modal = new TaskModal(this.app, estructura, async (name, due, project, empresa, googleTaskId) => {
                    await this.createTaskFile(name, due, project, empresa, googleTaskId, activeFile.basename);
                }, { empresa: fm.empresa, project: fm.project }, true);"""

content2 = content2.replace(old_call, new_call)

with open('src/main.ts', 'w', encoding='utf-8') as f:
    f.write(content2)

print("Modal title fixed")
