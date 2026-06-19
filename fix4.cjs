const fs = require('fs');

let text = fs.readFileSync('src/main.ts', 'utf-8');

// 1. Delete button logic
const oldDeleteBtn = `> // --- BOTÓN ELIMINAR (Papelera) ---
> const btnDelete = document.createElement('button');
> btnDelete.innerText = "🗑️";
> btnDelete.style.color = "var(--text-error)";
> btnDelete.onclick = async () => {
>     if (!confirm("¿Eliminar tarea?")) return;
>     const payload = { googleTaskId: dv.current().google_task_id, action: "delete" };`;

const newDeleteBtn = `> // --- BOTÓN ELIMINAR (Papelera) ---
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
>     const payload = { googleTaskId: dv.current().google_task_id, action: "delete" };`;

text = text.replace(oldDeleteBtn, newDeleteBtn);


// 2. Fix UI in main.ts
const uiOld = `> const btnEditC = document.createElement('button');
> btnEditC.innerText = "✏️ Editar";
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
>btnAddC.onclick = async () => {
>    if (!input.value.trim()) return;
>    const notaActual = app.vault.getAbstractFileByPath(dv.current().file.path);
>    let contenido = await app.vault.read(notaActual);
>    const lines = contenido.split("\\n");
>    
>    if (editingDate) {
>        // ------------------------------------
>        // MODO EDICIÓN: Busca y reemplaza el bloque
>        // ------------------------------------
>        let startIdx = -1;
>        for(let i=0; i<lines.length; i++) {
>            if(lines[i].includes("🗣️ Comentario el " + editingDate)) {
>                startIdx = i; break;
>            }
>        }
>        
>        if(startIdx !== -1) {
>            let endIdx = startIdx + 1;
>            while(endIdx < lines.length && lines[endIdx].trim().startsWith(">") && !lines[endIdx].includes("🗣️")) {
>                endIdx++;
>            }
>            
>            lines.splice(startIdx, endIdx - startIdx);
>            
>            const formatted = input.value.split("\\n").map(l => "> " + l).join("\\n");
>            const newCommentStr = "> 🗣️ Comentario el " + editingDate + "\\n" + formatted;
>            lines.splice(startIdx, 0, ...newCommentStr.split("\\n"));
>            
>            await app.vault.modify(notaActual, lines.join("\\n"));
>            new Notice("✅ Comentario actualizado correctamente");
>            
>            input.value = "";
>            editingDate = null;
>            btnAddC.innerText = "➕ Agregar Comentario";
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
>            // ¡CLAVE! Comillas invertidas escapadas (\`\`\`) para no romper VS Code
>            if(foundHeader && lines[i].trim().startsWith("> \${bt3}")) {
>                backtickCount++;
>                if (backtickCount === 2) { 
>                    insertIdx = i; 
>                    break;
>                }
>            }
>        }
>        
>        const timestamp = window.moment().format("YYYY-MM-DD HH:mm");
>        const formatted = input.value.split("\\n").map(l => "> " + l).join("\\n");
>        // Añadimos una línea en blanco con ">" para separarlo estéticamente
>        const newCommentStr = ">\\n> 🗣️ Comentario el " + timestamp + "\\n" + formatted;
>        
>        lines.splice(insertIdx + 1, 0, newCommentStr);
>        await app.vault.modify(notaActual, lines.join("\\n"));
>        
>        new Notice("✅ Comentario agregado");
>        input.value = "";
>    }
>};
> 
> btnEditC.onclick = async () => {
>     const notaActual = app.vault.getAbstractFileByPath(dv.current().file.path);
>     const lines = (await app.vault.read(notaActual)).split("\\n");
>     
>     selectComment.innerHTML = '<option value="">Elige comentario...</option>';
>     let count = 0;
>     
>     lines.forEach(l => {
>         if(l.includes("🗣️ Comentario el")) {
>             const d = l.split("el ")[1].trim();
>             const opt = document.createElement("option");
>             opt.value = d; opt.text = d;
>             selectComment.appendChild(opt);
>             count++;
>         }
>     });
>     
>     if(count === 0) {
>         new Notice("⚠️ No hay comentarios registrados para editar.");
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
>     const lines = (await app.vault.read(notaActual)).split("\\n");
>     let textArr = [];
>     let capture = false;
>     
>     for(let i=0; i<lines.length; i++){
>         if(lines[i].includes("🗣️ Comentario el " + editingDate)) {
>             capture = true; continue;
>         }
>         if(capture) {
>             if(lines[i].includes("🗣️") || !lines[i].trim().startsWith(">")) break;
>             // Quita el "> " del inicio para que puedas editar el texto limpio
>             textArr.push(lines[i].replace(/^>\\s?/, ""));
>         }
>     }
>     
>     input.value = textArr.join("\\n").trim();
> };
> 
> btnCancelEdit.onclick = () => {
>     editingDate = null;
>     input.value = "";
>     btnAddC.innerText = "➕ Agregar Comentario";
>     selectComment.style.display = "none";
>     btnCancelEdit.style.display = "none";
>     selectComment.value = "";
> };
> 
> btnRow.appendChild(btnAddC);
> btnRow.appendChild(btnEditC);
> btnRow.appendChild(selectComment);
> btnRow.appendChild(btnCancelEdit);
> ui.appendChild(btnRow);
> \${bt3}`;

const uiNew = `> const btnCancelEdit = document.createElement('button');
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
>btnAddC.onclick = async () => {
>    if (!input.value.trim()) return;
>    const notaActual = app.vault.getAbstractFileByPath(dv.current().file.path);
>    let contenido = await app.vault.read(notaActual);
>    const lines = contenido.split("\\n");
>    
>    if (editingDate) {
>        // ------------------------------------
>        // MODO EDICIÓN: Busca y reemplaza el bloque
>        // ------------------------------------
>        let startIdx = -1;
>        for(let i=0; i<lines.length; i++) {
>            if(lines[i].includes("🗣️ Comentario el " + editingDate)) {
>                startIdx = i; break;
>            }
>        }
>        
>        if(startIdx !== -1) {
>            let endIdx = startIdx + 1;
>            while(endIdx < lines.length && lines[endIdx].trim().startsWith(">") && !lines[endIdx].includes("🗣️")) {
>                endIdx++;
>            }
>            
>            lines.splice(startIdx, endIdx - startIdx);
>            
>            const formatted = input.value.split("\\n").map(l => "> " + l).join("\\n");
>            const btnHtml = "<button class='edit-comment-btn-custom' data-date='" + editingDate + "' style='float: right; font-size: 0.8em; cursor: pointer; background-color: transparent; border: 1px solid var(--text-muted); color: var(--text-muted); border-radius: 4px; padding: 2px 6px;'>✏️ Editar</button>";
>            const newCommentStr = "> 🗣️ Comentario el " + editingDate + " " + btnHtml + "\\n" + formatted;
>            lines.splice(startIdx, 0, ...newCommentStr.split("\\n"));
>            
>            await app.vault.modify(notaActual, lines.join("\\n"));
>            new Notice("✅ Comentario actualizado correctamente");
>            
>            input.value = "";
>            editingDate = null;
>            btnAddC.innerText = "➕ Agregar Comentario";
>            btnCancelEdit.style.display = "none";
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
>            // ¡CLAVE! Comillas invertidas escapadas (\`\`\`) para no romper VS Code
>            if(foundHeader && lines[i].trim().startsWith("> \${bt3}")) {
>                backtickCount++;
>                if (backtickCount === 2) { 
>                    insertIdx = i; 
>                    break;
>                }
>            }
>        }
>        
>        const timestamp = window.moment().format("YYYY-MM-DD HH:mm");
>        const formatted = input.value.split("\\n").map(l => "> " + l).join("\\n");
>        const btnHtml = "<button class='edit-comment-btn-custom' data-date='" + timestamp + "' style='float: right; font-size: 0.8em; cursor: pointer; background-color: transparent; border: 1px solid var(--text-muted); color: var(--text-muted); border-radius: 4px; padding: 2px 6px;'>✏️ Editar</button>";
>        const newCommentStr = ">\\n> 🗣️ Comentario el " + timestamp + " " + btnHtml + "\\n" + formatted;
>        
>        lines.splice(insertIdx + 1, 0, newCommentStr);
>        await app.vault.modify(notaActual, lines.join("\\n"));
>        
>        new Notice("✅ Comentario agregado");
>        input.value = "";
>    }
>};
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
> \${bt3}`;

text = text.replace(uiOld, uiNew);

// Make sure that md = \\n\\n is applied for the tables in main.ts
text = text.replace(/let md = "\\\\n";/g, 'let md = "\\\\n\\\\n";');

fs.writeFileSync('src/main.ts', text, 'utf-8');
