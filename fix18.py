import os

with open('src/TaskModal.ts', 'r', encoding='utf-8') as f:
    content = f.read()

bad_str = """constructor(app: App, estructura: Record<string, string[]>, onSubmit: (name: string, due: string, project: string, empresa: string, googleTaskId: string | null) => void, prefilled?: { empresa: string, project: string }, isSubtask: boolean = false) {
        this.isSubtask = isSubtask;
        super(app);"""

good_str = """constructor(app: App, estructura: Record<string, string[]>, onSubmit: (name: string, due: string, project: string, empresa: string, googleTaskId: string | null) => void, prefilled?: { empresa: string, project: string }, isSubtask: boolean = false) {
        super(app);
        this.isSubtask = isSubtask;"""

content = content.replace(bad_str, good_str)

with open('src/TaskModal.ts', 'w', encoding='utf-8') as f:
    f.write(content)

print("Super fixed")
