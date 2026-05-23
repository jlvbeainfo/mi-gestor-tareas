const x = { generarPlantillaTarea(r,l,s,e,d,C);try{await this.app.vault.create(k,M),new F.Notice(`\u2705 Tarea creada: ${r}`)}catch(w){new F.Notice("\u274C Error al crear la nota.")}}async sincronizarTareas(){let r=this.app.vault.getMarkdownFiles().filter(s=>s.path.startsWith("Trabajo/Proyectos")&&!s.name.includes("Dashboard")),e=0;for(let s of r){let l=await this.app.vault.read(s),d="> [!abstract]+ \u{1F4CA} Gesti\xF3n de Tarea";if(!l.includes(d))continue;let m=l.split(`
`),h=m.findIndex(w=>w.includes(d)),v=m.length-1;if(v===h)continue;let C=this.generarPlantillaTarea(s.basename,"","","","","",!0).split(`
`),S=C.findIndex(w=>w.includes(d)),M=C.slice(S);m.splice(h,v-h+1,...M),await this.app.vault.modify(s,m.join(`
`)),e++}new F.Notice(`\u2705 Sincronizaci\xF3n completada: ${e} tareas actualizadas.`)}generarPlantillaTarea(r,e,s,l,d,m,h=!1){return`---
${h?"...":`status: "To do"
empresa: "${e}"
project: "${s}"
due: ${l}
${m}google_task_id: "${d||""}"
adjuntos: []
descripcion: ""`}
---

# ${r}

> [!abstract]+ \u{1F4CA} Gesti\xF3n de Tarea
> **\u{1F3E2} Empresa:** \`=this.empresa\` | **\u{1F4C1} Proyecto:** \`=this.project\`
> **\u{1F4C5} Vencimiento:** \`$= const dueRaw = dv.current().due; let dateVisual = "Sin fecha"; let dateMachine = null; if (dueRaw) { if (dueRaw.toFormat) { dateVisual = dueRaw.toFormat("dd-MM-yyyy HH:mm"); dateMachine = dueRaw.toFormat("yyyy-MM-dd'T'HH:mm"); } else { dateVisual = String(dueRaw).replace("T", " "); dateMachine = String(dueRaw); } } const span = dv.el("span", dateVisual, {attr: {style: "cursor: pointer; color: var(--text-accent); font-weight: bold;"}}); span.onclick = () => { const i = document.createElement("input"); span.replaceWith(i); const fp = window.flatpickr(i, { enableTime: true, dateFormat: "Y-m-d\\\\TH:i", altInput: true, altFormat: "d-m-Y H:i", time_24hr: true, defaultDate: dateMachine, locale: { firstDayOfWeek: 1, weekdays: { shorthand: ["Dom", "Lun", "Mar", "Mi\xE9", "Jue", "Vie", "S\xE1b"], longhand: ["Domingo", "Lunes", "Martes", "Mi\xE9rcoles", "Jueves", "Viernes", "S\xE1bado"] }, months: { shorthand: ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"], longhand: ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"] } }, onClose: async (sel, dateStr, inst) => { inst.destroy(); if(dateStr && dateStr !== dateMachine) { await app.fileManager.processFrontMatter(app.vault.getAbstractFileByPath(dv.current().file.path), fm => fm.due = dateStr); fetch("https://n8n.eainfospa.cl/webhook/syncgtask", { method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({ taskName: dv.current().file.name, dueDate: dateStr, googleTaskId: dv.current().google_task_id, action: "update" }) }); new Notice("\u2705 Vencimiento actualizado"); return; } i.replaceWith(span); } }); setTimeout(() => fp.open(), 50); };\`
> **\u{1F4CE} Adjuntos:** \`=this.adjuntos\`
> 
> ---
> **\u{1F6E0} Controles de Tarea:**
> \`\`\`dataviewjs
> const file = app.vault.getAbstractFileByPath(dv.current().file.path);
> let realStatus = dv.current().status;
> const empresa = dv.current().empresa || "General";
> const proyecto = dv.current().project;
> 
> const ui = dv.container;
> ui.style.display = "flex";
> ui.style.flexWrap = "wrap";
> ui.style.gap = "10px";
> ui.style.alignItems = "center";
> 
> // --- SELECTOR DE ESTADO ---
> const select = document.createElement('select');
> const estados = ["To do", "En Curso", "Atrasada", "Completada"];
> estados.forEach(est => {
>     const opt = document.createElement('option');
>     opt.value = est;
>     opt.text = est;
>     if (est === realStatus) opt.selected = true;
>     select.appendChild(opt);
> });
> select.onchange = async () => {
>     const nuevoEstado = select.value;
>     const subtasks = dv.pages().where(p => p.parent_task === dv.current().file.name);
>     const hasPending = subtasks.some(st => st.status !== "Completada");
>     if (nuevoEstado === "Completada" && hasPending) {
>         new Notice("\\u274C No puedes completar la tarea si hay subtareas pendientes.");
>         select.value = realStatus;
>         return;
>     } };