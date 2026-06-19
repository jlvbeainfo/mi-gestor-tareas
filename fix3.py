import sys

def main():
    try:
        with open("src/main.ts", "r", encoding="utf-8") as f:
            content = f.read()

        # Update table generator newlines
        content = content.replace('let md = "\\n";', 'let md = "\\n\\n";')

        # Remove [!quote] 
        content = content.replace("[!quote] ", "")

        # Target specific blocks in main.ts
        ui_logic_to_replace = """const btnEditC = document.createElement('button');
btnEditC.innerText = "✏️ Editar";
btnEditC.title = "Editar un comentario existente";
btnEditC.style.cursor = "pointer";
btnEditC.style.padding = "6px 12px";

const selectComment = document.createElement("select");
selectComment.style.display = "none";
selectComment.style.padding = "5px";
selectComment.style.borderRadius = "4px";
selectComment.style.maxWidth = "200px";

const btnCancelEdit = document.createElement('button');
btnCancelEdit.innerText = "✖";
btnCancelEdit.title = "Cancelar Edición";
btnCancelEdit.style.display = "none";
btnCancelEdit.style.cursor = "pointer";
btnCancelEdit.style.padding = "6px 10px";
btnCancelEdit.style.backgroundColor = "var(--background-modifier-error)";
btnCancelEdit.style.color = "white";
btnCancelEdit.style.border = "none";
btnCancelEdit.style.borderRadius = "4px";

let editingDate = null;"""

        new_ui_logic = """const btnCancelEdit = document.createElement('button');
btnCancelEdit.innerText = "✖";
btnCancelEdit.title = "Cancelar Edición";
btnCancelEdit.style.display = "none";
btnCancelEdit.style.cursor = "pointer";
btnCancelEdit.style.padding = "6px 10px";
btnCancelEdit.style.backgroundColor = "var(--background-modifier-error)";
btnCancelEdit.style.color = "white";
btnCancelEdit.style.border = "none";
btnCancelEdit.style.borderRadius = "4px";

let editingDate = null;"""

        content = content.replace(ui_logic_to_replace, new_ui_logic)

        edit_save_block = """            const formatted = input.value.split("\\n").map(l => "> " + l).join("\\n");
            const newCommentStr = "> 🗣️ Comentario el " + editingDate + "\\n" + formatted;
            lines.splice(startIdx, 0, ...newCommentStr.split("\\n"));
            
            await app.vault.modify(notaActual, lines.join("\\n"));
            new Notice("✅ Comentario actualizado correctamente");
            
            input.value = "";
            editingDate = null;
            btnAddC.innerText = "➕ Agregar Comentario";
            selectComment.style.display = "none";
            btnCancelEdit.style.display = "none";
            selectComment.innerHTML = "";"""
            
        new_edit_save_block = """            const formatted = input.value.split("\\n").map(l => "> " + l).join("\\n");
            const btnHtml = "<button class='edit-comment-btn-custom' data-date='" + editingDate + "' style='float: right; font-size: 0.8em; cursor: pointer; background-color: transparent; border: 1px solid var(--text-muted); color: var(--text-muted); border-radius: 4px; padding: 2px 6px;'>✏️ Editar</button>";
            const newCommentStr = "> 🗣️ Comentario el " + editingDate + " " + btnHtml + "\\n" + formatted;
            lines.splice(startIdx, 0, ...newCommentStr.split("\\n"));
            
            await app.vault.modify(notaActual, lines.join("\\n"));
            new Notice("✅ Comentario actualizado correctamente");
            
            input.value = "";
            editingDate = null;
            btnAddC.innerText = "➕ Agregar Comentario";
            btnCancelEdit.style.display = "none";"""

        content = content.replace(edit_save_block, new_edit_save_block)

        new_insert_block = """        const timestamp = window.moment().format("YYYY-MM-DD HH:mm");
        const formatted = input.value.split("\\n").map(l => "> " + l).join("\\n");
        // Añadimos una línea en blanco con ">" para separarlo estéticamente
        const newCommentStr = ">\\n> 🗣️ Comentario el " + timestamp + "\\n" + formatted;"""
        
        new_new_insert_block = """        const timestamp = window.moment().format("YYYY-MM-DD HH:mm");
        const formatted = input.value.split("\\n").map(l => "> " + l).join("\\n");
        const btnHtml = "<button class='edit-comment-btn-custom' data-date='" + timestamp + "' style='float: right; font-size: 0.8em; cursor: pointer; background-color: transparent; border: 1px solid var(--text-muted); color: var(--text-muted); border-radius: 4px; padding: 2px 6px;'>✏️ Editar</button>";
        const newCommentStr = ">\\n> 🗣️ Comentario el " + timestamp + " " + btnHtml + "\\n" + formatted;"""

        content = content.replace(new_insert_block, new_new_insert_block)

        listeners_block = """btnEditC.onclick = async () => {
    const notaActual = app.vault.getAbstractFileByPath(dv.current().file.path);
    const lines = (await app.vault.read(notaActual)).split("\\n");
    
    selectComment.innerHTML = '<option value="">Elige comentario...</option>';
    let count = 0;
    
    lines.forEach(l => {
        if(l.includes("🗣️ Comentario el")) {
            const d = l.split("el ")[1].trim();
            const opt = document.createElement("option");
            opt.value = d; opt.text = d;
            selectComment.appendChild(opt);
            count++;
        }
    });
    
    if(count === 0) {
        new Notice("⚠️ No hay comentarios registrados para editar.");
        return;
    }
    
    selectComment.style.display = "block";
    btnCancelEdit.style.display = "block";
};

selectComment.onchange = async () => {
    if(!selectComment.value) return;
    editingDate = selectComment.value;
    btnAddC.innerText = "💾 Guardar Edición";
    
    const notaActual = app.vault.getAbstractFileByPath(dv.current().file.path);
    const lines = (await app.vault.read(notaActual)).split("\\n");
    let textArr = [];
    let capture = false;
    
    for(let i=0; i<lines.length; i++){
        if(lines[i].includes("🗣️ Comentario el " + editingDate)) {
            capture = true; continue;
        }
        if(capture) {
            if(lines[i].includes("🗣️") || !lines[i].trim().startsWith(">")) break;
            // Quita el "> " del inicio para que puedas editar el texto limpio
            textArr.push(lines[i].replace(/^>\\s?/, ""));
        }
    }
    
    input.value = textArr.join("\\n").trim();
};

btnCancelEdit.onclick = () => {
    editingDate = null;
    input.value = "";
    btnAddC.innerText = "➕ Agregar Comentario";
    selectComment.style.display = "none";
    btnCancelEdit.style.display = "none";
    selectComment.value = "";
};

btnRow.appendChild(btnAddC);
btnRow.appendChild(btnEditC);
btnRow.appendChild(selectComment);
btnRow.appendChild(btnCancelEdit);
ui.appendChild(btnRow);"""

        new_listeners_block = """btnCancelEdit.onclick = () => {
    editingDate = null;
    input.value = "";
    btnAddC.innerText = "➕ Agregar Comentario";
    btnCancelEdit.style.display = "none";
};

btnRow.appendChild(btnAddC);
btnRow.appendChild(btnCancelEdit);
ui.appendChild(btnRow);

setTimeout(() => {
    const view = ui.closest('.markdown-reading-view') || document;
    const btns = view.querySelectorAll('.edit-comment-btn-custom');
    btns.forEach(b => {
        b.onclick = async () => {
            editingDate = b.getAttribute('data-date');
            btnAddC.innerText = "💾 Guardar Edición";
            btnCancelEdit.style.display = "block";
            
            const notaActual = app.vault.getAbstractFileByPath(dv.current().file.path);
            const lns = (await app.vault.read(notaActual)).split("\\n");
            let textArr = []; let capture = false;
            for(let i=0; i<lns.length; i++){
                if(lns[i].includes("🗣️ Comentario el " + editingDate)) { capture = true; continue; }
                if(capture) {
                    if(lns[i].includes("🗣️") || !lns[i].trim().startsWith(">")) break;
                    let txt = lns[i].replace(/^>\\s?/, "");
                    if (txt.includes("<button")) {
                        txt = txt.replace(/<button.*<\\/button>/, "").trim();
                    }
                    if (txt) textArr.push(txt);
                }
            }
            input.value = textArr.join("\\n").trim();
            input.focus();
            input.scrollIntoView({ behavior: 'smooth', block: 'center' });
        };
    });
}, 1000);"""

        content = content.replace(listeners_block, new_listeners_block)

        with open("src/main.ts", "w", encoding="utf-8") as f:
            f.write(content)

        print("main.ts updated!")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    main()
