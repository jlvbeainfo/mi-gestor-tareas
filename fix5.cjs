const fs = require('fs');

// 1. styles.css
let css = fs.readFileSync('styles.css', 'utf-8');
if (!css.includes('.markdown-reading-view table')) {
    css += `
/* FORZAR LINEAS EN TABLAS */
.markdown-reading-view table,
.markdown-preview-view table,
.markdown-source-view table {
    border-collapse: collapse !important;
}
.markdown-reading-view th, 
.markdown-reading-view td,
.markdown-preview-view th, 
.markdown-preview-view td {
    border: 1px solid var(--background-modifier-border) !important;
    padding: 6px 13px !important;
}
`;
    fs.writeFileSync('styles.css', css, 'utf-8');
}

// 2. TaskModal.ts
let tm = fs.readFileSync('src/TaskModal.ts', 'utf-8');
if (!tm.includes('onOpen: function(selectedDates, dateStr, instance) {')) {
    tm = tm.replace('time_24hr: true,', `time_24hr: true,\n                onOpen: function(selectedDates, dateStr, instance) { setTimeout(() => { instance.calendarContainer.tabIndex = -1; instance.calendarContainer.focus(); }, 10); },`);
    fs.writeFileSync('src/TaskModal.ts', tm, 'utf-8');
}

// 3. main.ts
let main = fs.readFileSync('src/main.ts', 'utf-8');
if (!main.includes('onOpen: function(sel, dateStr, inst)')) {
    main = main.replace('time_24hr: true,', `time_24hr: true, onOpen: function(sel, dateStr, inst) { setTimeout(() => { inst.calendarContainer.tabIndex = -1; inst.calendarContainer.focus(); }, 10); },`);
    fs.writeFileSync('src/main.ts', main, 'utf-8');
}

console.log("Fixes applied successfully.");
