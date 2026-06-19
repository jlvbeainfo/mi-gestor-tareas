const fs = require('fs');
let tm = fs.readFileSync('src/TaskModal.ts', 'utf-8');

tm = tm.replace('onOpen: function(selectedDates, dateStr, instance) { setTimeout(() => { instance.calendarContainer.tabIndex = -1; instance.calendarContainer.focus(); }, 10); },\\n', '');
tm = tm.replace('onOpen: function(selectedDates, dateStr, instance) { setTimeout(() => { instance.calendarContainer.tabIndex = -1; instance.calendarContainer.focus(); }, 10); },\\r\\n', '');
tm = tm.replace('onOpen: function(selectedDates, dateStr, instance) { setTimeout(() => { instance.calendarContainer.tabIndex = -1; instance.calendarContainer.focus(); }, 10); },', '');

const onOpenOld = `onOpen: (selectedDates, dateStr, instance) => {
                    if (instance.calendarContainer) {
                        // 2. Lo enviamos por encima del modal visualmente
                        instance.calendarContainer.style.zIndex = "999999";

                        // 3. EL ESCUDO: Evita que el Modal de Obsidian intercepte los clics del calendario
                        const stopProp = (e: Event) => e.stopPropagation();
                        instance.calendarContainer.addEventListener('mousedown', stopProp);
                        instance.calendarContainer.addEventListener('click', stopProp);
                        instance.calendarContainer.addEventListener('pointerdown', stopProp);
                    }
                }`;

const onOpenNew = `onOpen: (selectedDates, dateStr, instance) => {
                    if (instance.calendarContainer) {
                        // 2. Lo enviamos por encima del modal visualmente
                        instance.calendarContainer.style.zIndex = "999999";

                        // 3. EL ESCUDO: Evita que el Modal de Obsidian intercepte los clics del calendario
                        const stopProp = (e: Event) => e.stopPropagation();
                        instance.calendarContainer.addEventListener('mousedown', stopProp);
                        instance.calendarContainer.addEventListener('click', stopProp);
                        instance.calendarContainer.addEventListener('pointerdown', stopProp);
                        
                        setTimeout(() => { instance.calendarContainer.tabIndex = -1; instance.calendarContainer.focus(); }, 10);
                    }
                }`;

// Also try replacing without explicit newlines if needed, but since it's just a block we can use regex
tm = tm.replace(/onOpen: \(selectedDates, dateStr, instance\) => \{[\s\S]*?pointerdown', stopProp\);\s*\}\s*\}/, onOpenNew);

fs.writeFileSync('src/TaskModal.ts', tm, 'utf-8');
console.log("TaskModal.ts fixed");
