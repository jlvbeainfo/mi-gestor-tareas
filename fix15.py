import os

old_str = """const title = headerDiv.createEl("h3", { text: "ℹ️ Resumen" }); title.style.margin = "0";
const btnEdit = headerDiv.createEl("button", { text: "✏️ Editar" }); btnEdit.style.fontSize = "0.8em"; btnEdit.style.padding = "4px 10px";"""

new_str = """const title = headerDiv.createEl("h3", { text: "ℹ️ Resumen" }); title.style.margin = "0";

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
};"""

for filepath in ['src/main.ts', 'src/TaskModal.ts']:
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    
    content = content.replace(old_str, new_str)
    
    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)

print("Updated template with delete button")
