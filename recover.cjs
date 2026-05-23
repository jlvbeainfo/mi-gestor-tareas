const fs = require('fs');

const bottom = fs.readFileSync('src/main_bottom.ts', 'utf8')
    .split('\n')
    .map(l => l.replace(/^\d+:\s?/, ''))
    .join('\n');

const top = fs.readFileSync('src/main_top.ts', 'utf8');

let data = top + bottom;

data = data.replace('const content = `---', 'const bt3 = "```";\n        const content = `---');
data = data.replaceAll('> \\`\\`\\`dataviewjs', '> ${bt3}dataviewjs');
data = data.replaceAll('> \\`\\`\\`', '> ${bt3}');
data = data.replace('lines[i].includes("\\`\\`\\`")', 'lines[i].includes("```")');

fs.writeFileSync('src/main.ts', data);
console.log('Recovery applied successfully.');
