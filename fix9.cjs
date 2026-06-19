const fs = require('fs');
let mainTs = fs.readFileSync('src/main.ts', 'utf-8');

const ribbonCode = `    async onload() {
        (window as any).flatpickr = flatpickr;
        
        this.addRibbonIcon('folder-plus', 'Crear Proyecto Nuevo', () => {
            (this.app as any).commands.executeCommandById('mi-gestor-tareas:crear-proyecto-nuevo');
        });
`;

mainTs = mainTs.replace(/    async onload\(\) \{\r?\n\s*\(window as any\)\.flatpickr = flatpickr;\r?\n\s*/, ribbonCode);

fs.writeFileSync('src/main.ts', mainTs, 'utf-8');
console.log("Ribbon Icon added successfully");
