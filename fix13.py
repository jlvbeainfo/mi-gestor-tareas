import os

# Update TaskModal.ts
with open('src/TaskModal.ts', 'r', encoding='utf-8') as f:
    content = f.read()

old_table = r"""\`\`\`dataview
TABLE status as Estado, due as Vencimiento
WHERE project = "${proyecto}" AND file.name != "${proyecto}"
\`\`\`"""

new_table = r"""\`\`\`dataviewjs
const allTasks = dv.pages('"Trabajo/Proyectos"');
const projTasks = allTasks.where(p => p.project === "${proyecto}" && p.file.name !== "${proyecto}" && !p.parent_task);

dv.table(
    ["Tarea", "Estado", "Vencimiento", "Subtareas"],
    projTasks.map(t => {
        const subCount = allTasks.where(s => s.parent_task === t.file.name).length;
        const subText = subCount > 0 ? `**${subCount}**` : "-";
        const venci = t.due ? moment(t.due.toString()).format("DD-MM-YYYY HH:mm") : "Sin fecha";
        return [t.file.link, t.status || "-", venci, subText];
    })
);
\`\`\`"""

# Replace `**${subCount}**` with escaped template variables since it's inside another template literal!
# Wait! In a JS template string, ${subCount} will be evaluated WHEN THE PROJECT IS CREATED!
# So we need to escape the internal ${...} in the JS string being written to the file:
new_table_escaped = r"""\`\`\`dataviewjs
const allTasks = dv.pages('"Trabajo/Proyectos"');
const projTasks = allTasks.where(p => p.project === "${proyecto}" && p.file.name !== "${proyecto}" && !p.parent_task);

dv.table(
    ["Tarea", "Estado", "Vencimiento", "Subtareas"],
    projTasks.map(t => {
        const subCount = allTasks.where(s => s.parent_task === t.file.name).length;
        const subText = subCount > 0 ? `**\${subCount}**` : "-";
        const venci = t.due ? moment(t.due.toString()).format("DD-MM-YYYY HH:mm") : "Sin fecha";
        return [t.file.link, t.status || "-", venci, subText];
    })
);
\`\`\`"""

content = content.replace(old_table, new_table_escaped)
with open('src/TaskModal.ts', 'w', encoding='utf-8') as f:
    f.write(content)
print("Updated TaskModal")

# Update main.ts
with open('src/main.ts', 'r', encoding='utf-8') as f:
    content2 = f.read()

content2 = content2.replace(old_table, new_table_escaped)
with open('src/main.ts', 'w', encoding='utf-8') as f:
    f.write(content2)
print("Updated main")
