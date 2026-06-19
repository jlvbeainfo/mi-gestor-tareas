import os

with open('src/main.ts', 'r', encoding='utf-8') as f:
    content = f.read()

bad_str = """                        btn.onclick = async () => {
                            let empresa = selEmpresa.value === "_nueva_" ? inEmpresa.value.trim() : selEmpresa.value;
                            let proyecto = inProyecto.value.trim();"""

good_str = """                        btn.onclick = async () => {
                            btn.disabled = true;
                            btn.innerText = "Creando...";
                            let empresa = selEmpresa.value === "_nueva_" ? inEmpresa.value.trim() : selEmpresa.value;
                            let proyecto = inProyecto.value.trim();"""

content = content.replace(bad_str, good_str)

with open('src/main.ts', 'w', encoding='utf-8') as f:
    f.write(content)

print("Double click prevention added")
