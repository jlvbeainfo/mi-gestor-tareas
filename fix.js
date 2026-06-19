const fs = require('fs');

function fixMainTs() {
    let text = fs.readFileSync('src/main.ts', 'utf-8');
    
    // Fix table generator newlines
    text = text.replace(/let md = "\\\\n";/g, 'let md = "\\\\n\\\\n";');
    
    // Replace the edit button UI in main.ts
    const newBtnUi = `const btnCancelEdit = document.createElement('button');
btnCancelEdit.innerText = "✖";
btnCancelEdit.title = "Cancelar Edición";
btnCancelEdit.style.display = "none";
btnCancelEdit.style.cursor = "pointer";
btnCancelEdit.style.padding = "6px 10px";
btnCancelEdit.style.backgroundColor = "var(--background-modifier-error)";
btnCancelEdit.style.color = "white";
btnCancelEdit.style.border = "none";
btnCancelEdit.style.borderRadius = "4px";

let editingDate = null;

btnAddC.onclick = async () => {
    if (!input.value.trim()) return;
    const notaActual = app.vault.getAbstractFileByPath(dv.current().file.path);
    let contenido = await app.vault.read(notaActual);
    const lines = contenido.split("\\\\n");
    
    if (editingDate) {
        let startIdx = -1;
        for(let i=0; i<lines.length; i++) {
            if(lines[i].includes("🗣️ Comentario el " + editingDate)) {
                startIdx = i; break;
            }
        }
        
        if(startIdx !== -1) {
            let endIdx = startIdx + 1;
            while(endIdx < lines.length && lines[endIdx].trim().startsWith(">") && !lines[endIdx].includes("🗣️")) {
                endIdx++;
            }
            
            lines.splice(startIdx, endIdx - startIdx);
            
            const formatted = input.value.split("\\\\n").map(l => "> " + l).join("\\\\n");
            const btnHtml = '<button class="edit-comment-btn-custom" data-date="' + editingDate + '" style="float: right; font-size: 0.8em; cursor: pointer; background-color: transparent; border: 1px solid var(--text-muted); color: var(--text-muted); border-radius: 4px; padding: 2px 6px;">✏️ Editar</button>';
            const newCommentStr = "> 🗣️ Comentario el " + editingDate + " " + btnHtml + "\\\\n" + formatted;
            lines.splice(startIdx, 0, ...newCommentStr.split("\\\\n"));
            
            await app.vault.modify(notaActual, lines.join("\\\\n"));
            new Notice("✅ Comentario actualizado correctamente");
            
            input.value = "";
            editingDate = null;
            btnAddC.innerText = "➕ Agregar Comentario";
            btnCancelEdit.style.display = "none";
        }
    } else {
       let insertIdx = lines.length - 1;
        let foundHeader = false;
       let backtickCount = 0;
        
        for(let i=0; i<lines.length; i++){
            if(lines[i].includes("## 💬 Comentarios")) {
                foundHeader = true;
                continue;
            }
            if(foundHeader && lines[i].trim().startsWith("> \${bt3}")) {
                backtickCount++;
                if (backtickCount === 2) { 
                    insertIdx = i; 
                    break;
                }
            }
        }
        
        const timestamp = window.moment().format("YYYY-MM-DD HH:mm");
        const formatted = input.value.split("\\\\n").map(l => "> " + l).join("\\\\n");
        const btnHtml = '<button class="edit-comment-btn-custom" data-date="' + timestamp + '" style="float: right; font-size: 0.8em; cursor: pointer; background-color: transparent; border: 1px solid var(--text-muted); color: var(--text-muted); border-radius: 4px; padding: 2px 6px;">✏️ Editar</button>';
        const newCommentStr = ">\\\\n> 🗣️ Comentario el " + timestamp + " " + btnHtml + "\\\\n" + formatted;
        
        lines.splice(insertIdx + 1, 0, newCommentStr);
        await app.vault.modify(notaActual, lines.join("\\\\n"));
        
        new Notice("✅ Comentario agregado");
        input.value = "";
    }
};

btnCancelEdit.onclick = () => {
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
            const lns = (await app.vault.read(notaActual)).split("\\\\n");
            let textArr = [];
            let capture = false;
            for(let i=0; i<lns.length; i++){
                if(lns[i].includes("🗣️ Comentario el " + editingDate)) { capture = true; continue; }
                if(capture) {
                    if(lns[i].includes("🗣️") || !lns[i].trim().startsWith(">")) break;
                    let txt = lns[i].replace(/^>\\\\s?/, "");
                    if (txt.includes("<button")) {
                        txt = txt.replace(/<button.*<\\/button>/, "").trim();
                    }
                    if (txt) textArr.push(txt);
                }
            }
            input.value = textArr.join("\\\\n").trim();
            input.focus();
            input.scrollIntoView({ behavior: 'smooth', block: 'center' });
        };
    });
}, 1000);

\${bt3}`;
    
    text = text.replace(/const btnEditC = document\.createElement\('button'\);[\s\S]*?\$\{bt3\}/, newBtnUi);
    
    // remove [!quote]
    text = text.replace(/\[!quote\] /g, "");

    fs.writeFileSync('src/main.ts', text, 'utf-8');
}

function fixTaskModalTs() {
    let text = fs.readFileSync('src/TaskModal.ts', 'utf-8');
    
    // Fix table generator newlines
    text = text.replace(/let md = "\\\\n";/g, 'let md = "\\\\n\\\\n";');
    
    // Replace the edit button UI in TaskModal.ts
    const newBtnUi = `const btnCancel = document.createElement('button');
btnCancel.innerText = "✖"; btnCancel.style.display = "none"; btnCancel.style.backgroundColor = "var(--background-modifier-error)";
btnCancel.style.color = "white"; btnCancel.style.border = "none"; btnCancel.style.borderRadius = "4px"; btnCancel.style.padding = "6px 10px";

let editDate = null;

btnAdd.onclick = async () => {
    if (!input.value.trim()) return;
    const nota = app.vault.getAbstractFileByPath(dv.current().file.path);
    let contenido = await app.vault.read(nota);
    
    if (editDate) {
        const lines = contenido.split("\\\\n");
        let start = -1;
        for (let i=0; i<lines.length; i++) {
            if (lines[i].includes("> 🗣️ Comentario el " + editDate)) { start = i; break; }
        }
        if (start !== -1) {
            let end = start + 1;
            while(end < lines.length && lines[end].trim().startsWith(">") && !lines[end].includes("> 🗣️")) end++;
            lines.splice(start, end - start);
            const formatted = input.value.split("\\\\n").map(l => "> " + l).join("\\\\n");
            const btnHtml = '<button class="edit-comment-btn-custom" data-date="' + editDate + '" style="float: right; font-size: 0.8em; cursor: pointer; background-color: transparent; border: 1px solid var(--text-muted); color: var(--text-muted); border-radius: 4px; padding: 2px 6px;">✏️ Editar</button>';
            const newComm = "> 🗣️ Comentario el " + editDate + " " + btnHtml + "\\\\n" + formatted;
            lines.splice(start, 0, ...newComm.split("\\\\n"));
            await app.vault.modify(nota, lines.join("\\\\n"));
            new Notice("✅ Editado");
            input.value = ""; editDate = null; btnAdd.innerText = "➕ Agregar Comentario";
            btnCancel.style.display = "none";
        }
    } else {
        const time = window.moment().format("YYYY-MM-DD HH:mm");
        const formatted = input.value.split("\\\\n").map(l => "> " + l).join("\\\\n");
        const btnHtml = '<button class="edit-comment-btn-custom" data-date="' + time + '" style="float: right; font-size: 0.8em; cursor: pointer; background-color: transparent; border: 1px solid var(--text-muted); color: var(--text-muted); border-radius: 4px; padding: 2px 6px;">✏️ Editar</button>';
        const comment = "\\\\n>\\\\n> 🗣️ Comentario el " + time + " " + btnHtml + "\\\\n" + formatted + "\\\\n";
        const regex = /(## 💬 Comentarios y Bitácora\\\\n\\\`\\\`\\\`dataviewjs[\\\\s\\\\S]*?\\\`\\\`\\\`\\\\n)/;
        const nuevoContenido = contenido.replace(regex, "$1" + comment);
        await app.vault.modify(nota, nuevoContenido);
        new Notice("✅ Comentario añadido"); input.value = ""; 
    }
};

btnCancel.onclick = () => {
    editDate = null; input.value = ""; btnAdd.innerText = "➕ Agregar Comentario";
    btnCancel.style.display = "none";
};

const btnRow = document.createElement('div');
btnRow.style.display = "flex"; btnRow.style.gap = "8px"; btnRow.style.alignItems = "center"; btnRow.style.marginTop = "10px";
btnRow.appendChild(btnAdd); btnRow.appendChild(btnCancel);
ui.appendChild(btnRow);

setTimeout(() => {
    const view = ui.closest('.markdown-reading-view') || document;
    const btns = view.querySelectorAll('.edit-comment-btn-custom');
    btns.forEach(b => {
        b.onclick = async () => {
            editDate = b.getAttribute('data-date');
            btnAdd.innerText = "💾 Guardar Edición";
            btnCancel.style.display = "block";
            
            const nota = app.vault.getAbstractFileByPath(dv.current().file.path);
            const lns = (await app.vault.read(nota)).split("\\\\n");
            let textArr = []; let capture = false;
            for(let i=0; i<lns.length; i++){
                if(lns[i].includes("🗣️ Comentario el " + editDate)) { capture = true; continue; }
                if(capture) {
                    if(lns[i].includes("🗣️") || !lns[i].trim().startsWith(">")) break;
                    let txt = lns[i].replace(/^>\\\\s?/, "");
                    if (txt.includes("<button")) {
                        txt = txt.replace(/<button.*<\\/button>/, "").trim();
                    }
                    if (txt) textArr.push(txt);
                }
            }
            input.value = textArr.join("\\\\n").trim();
            input.focus();
            input.scrollIntoView({ behavior: 'smooth', block: 'center' });
        };
    });
}, 1000);

\`\`\``;
    
    text = text.replace(/btnAdd\.onclick = async \(\) => \{[\s\S]*?\`\`\`/g, newBtnUi);

    // remove [!quote]
    text = text.replace(/\[!quote\] /g, "");

    fs.writeFileSync('src/TaskModal.ts', text, 'utf-8');
}

fixMainTs();
fixTaskModalTs();
