const fs = require('fs');

let text = fs.readFileSync('src/main.ts', 'utf-8');

// Fix newlines for tables in main.ts
text = text.replace(/let md = "\\\\n";/g, 'let md = "\\\\n\\\\n";');

// Remove select dropdown and edit button
text = text.replace(/const btnEditC = document\.createElement\('button'\);[\s\S]*?selectComment\.style\.maxWidth = "200px";/, "");
text = text.replace(/btnRow\.appendChild\(btnEditC\);\s*btnRow\.appendChild\(selectComment\);/, "");

// Replace insertion logic to add inline button
text = text.replace(/const newCommentStr = "> \\\[!quote\\\] 🗣️ Comentario el " \+ timestamp \+ "\\\\n" \+ formatted;/g,
\`const btnHtml = "<button class='edit-comment-btn-custom' data-date='" + timestamp + "' style='float: right; font-size: 0.8em; cursor: pointer; background-color: transparent; border: 1px solid var(--text-muted); color: var(--text-muted); border-radius: 4px; padding: 2px 6px;'>✏️ Editar</button>";
       const newCommentStr = ">\\\\n> 🗣️ Comentario el " + timestamp + " " + btnHtml + "\\\\n" + formatted;\`);

// Replace edit mode string building
text = text.replace(/const newCommentStr = "> \\\[!quote\\\] 🗣️ Comentario el " \+ editingDate \+ "\\\\n" \+ formatted;/g,
\`const btnHtml = "<button class='edit-comment-btn-custom' data-date='" + editingDate + "' style='float: right; font-size: 0.8em; cursor: pointer; background-color: transparent; border: 1px solid var(--text-muted); color: var(--text-muted); border-radius: 4px; padding: 2px 6px;'>✏️ Editar</button>";
           const newCommentStr = "> 🗣️ Comentario el " + editingDate + " " + btnHtml + "\\\\n" + formatted;\`);

// Replace edit logic and selectComment logic with inline listener
let uiEnd = text.indexOf('btnRow.appendChild(btnCancelEdit);\\nui.appendChild(btnRow);');
let scriptEnd = text.indexOf('${bt3}', uiEnd);

let newListener = \`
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
            let textArr = []; let capture = false;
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
\`;

text = text.substring(0, uiEnd + 'btnRow.appendChild(btnCancelEdit);\\nui.appendChild(btnRow);'.length) + '\\n' + newListener + '\\n' + text.substring(scriptEnd);

// Replace any remaining btnEditC.onclick or selectComment.onchange
text = text.replace(/btnEditC\.onclick = async \(\) => \{[\s\S]*?\};/g, "");
text = text.replace(/selectComment\.onchange = async \(\) => \{[\s\S]*?\};/g, "");

// Remove [!quote] globally
text = text.replace(/\[!quote\] /g, "");

fs.writeFileSync('src/main.ts', text, 'utf-8');
