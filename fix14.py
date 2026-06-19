import os

with open('src/TaskModal.ts', 'r', encoding='utf-8') as f:
    content = f.read()

bad_line = 'const subText = subCount > 0 ? `**\${subCount}**` : "-";'
good_line = 'const subText = subCount > 0 ? \\`**\\${subCount}**\\` : "-";'

content = content.replace(bad_line, good_line)

with open('src/TaskModal.ts', 'w', encoding='utf-8') as f:
    f.write(content)

with open('src/main.ts', 'r', encoding='utf-8') as f:
    content2 = f.read()

content2 = content2.replace(bad_line, good_line)

with open('src/main.ts', 'w', encoding='utf-8') as f:
    f.write(content2)

print("Fixed backticks")
