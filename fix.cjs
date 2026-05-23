const fs = require('fs');
let data = fs.readFileSync('src/main.ts', 'utf8');

data = data.replace('const content = `---', 'const bt3 = "```";\n        const content = `---');
data = data.replaceAll('> \\`\\`\\`dataviewjs', '> ${bt3}dataviewjs');
data = data.replaceAll('> \\`\\`\\`', '> ${bt3}');
data = data.replace('lines[i].includes("\\`\\`\\`")', 'lines[i].includes("```")');

fs.writeFileSync('src/main.ts', data);
console.log("Fix applied!");
