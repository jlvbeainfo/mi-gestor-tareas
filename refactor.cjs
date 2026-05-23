const fs = require('fs');
const path = './src/main.ts';
let code = fs.readFileSync(path, 'utf8');

const cmdStr = `
        this.addCommand({
            id: 'sincronizar-plantilla-tareas',
            name: 'Sincronizar tareas con la plantilla actual',
            callback: async () => {
                await this.sincronizarTareas();
            }
        });
`;
code = code.replace(/this\.addCommand\(\{\s*id: "crear-subtarea-tarea-actual"/, cmdStr + '        this.addCommand({\n            id: "crear-subtarea-tarea-actual"');

const startMarker = "const bt3 = \"```\";\n        const content = `";
const endMarker = "`;\n\n        try {\n            await this.app.vault.create(filePath, content);";

const startIdx = code.indexOf(startMarker);
const endIdx = code.indexOf(endMarker);

if (startIdx !== -1 && endIdx !== -1) {
    const templateContent = code.substring(startIdx + startMarker.length, endIdx);
    
    const replaceStr = "const content = this.generarPlantillaTarea(name, empresa, project, due, googleTaskId, parentField);";
    code = code.substring(0, startIdx) + replaceStr + code.substring(endIdx + 2);

    const lastBraceIdx = code.lastIndexOf("}");
    
    const newMethods = `

    async sincronizarTareas() {
        const files = this.app.vault.getMarkdownFiles().filter(f => f.path.startsWith("Trabajo/Proyectos") && !f.name.includes("Dashboard"));
        let procesadas = 0;
        
        for (const file of files) {
            const content = await this.app.vault.read(file);
            const marker = "> [!abstract]+ 📊 Gestión de Tarea";
            if (!content.includes(marker)) continue;

            const lines = content.split("\\n");
            const startIdx = lines.findIndex(l => l.includes(marker));
            
            const commentsIdx = lines.findIndex((l, i) => i > startIdx && l.includes("> ## 💬 Comentarios"));
            if (commentsIdx === -1) continue;
            
            const endIdx = lines.findIndex((l, i) => i > commentsIdx && l.trim() === "> \`\`\`");
            if (endIdx === -1) continue;

            const newTemplate = this.generarPlantillaTarea(file.basename, null, null, null, null, null, true);
            const newLines = newTemplate.split("\\n");
            const abstractIdx = newLines.findIndex(l => l.includes(marker));
            const newTemplateBody = newLines.slice(abstractIdx);

            lines.splice(startIdx, endIdx - startIdx + 1, ...newTemplateBody);
            
            await this.app.vault.modify(file, lines.join("\\n"));
            procesadas++;
        }
        
        new Notice(\`✅ Sincronización completada: \${procesadas} tareas actualizadas.\`);
    }

    generarPlantillaTarea(name: string, empresa: string, project: string, due: string, googleTaskId: string, parentField: string, isSync: boolean = false): string {
        const bt3 = "\`\`\`";
        return \`${templateContent}\`;
    }
`;
    
    code = code.substring(0, lastBraceIdx) + newMethods + "\n}";
    
    fs.writeFileSync(path, code);
    console.log("Refactoring complete");
} else {
    console.log("Could not find markers");
}
