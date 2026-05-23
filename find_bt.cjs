const fs = require('fs');
const lines = fs.readFileSync('src/main.ts', 'utf8').split('\n');
for(let i=150; i<lines.length; i++) {
    const l = lines[i];
    if (/(?<!\\)`/.test(l)) console.log((i+1) + ': ' + l);
}
