const fs = require('fs');

function cleanTS(content) {
    let text = content;
    text = text.replace(/\(fm: any\)/g, "(fm)");
    text = text.replace(/\(before: string, after = ""\)/g, "(before, after = \"\")");
    text = text.replace(/\(e: any\)/g, "(e)");
    text = text.replace(/\(r: string, i: number\)/g, "(r, i)");
    text = text.replace(/\(htmlIcon: string, title: string, fn: any\)/g, "(htmlIcon, title, fn)");
    text = text.replace(/let editDate: string \| null = null;/g, "let editDate = null;");
    text = text.replace(/\(l: string\)/g, "(l)");
    text = text.replace(/\(b: any\)/g, "(b)");
    text = text.replace(/let textArr: string\[\] = \[\];/g, "let textArr = [];");
    return text;
}

// 1. main.ts
let mainTs = fs.readFileSync('src/main.ts', 'utf-8');
mainTs = cleanTS(mainTs);
fs.writeFileSync('src/main.ts', mainTs, 'utf-8');
console.log("Fixed main.ts");

// 2. TaskModal.ts
let taskModalTs = fs.readFileSync('src/TaskModal.ts', 'utf-8');
taskModalTs = cleanTS(taskModalTs);
fs.writeFileSync('src/TaskModal.ts', taskModalTs, 'utf-8');
console.log("Fixed TaskModal.ts");
