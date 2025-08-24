# -*- coding: utf-8 -*-
# Прячет верхний топбар: удаляет блок <header> и меняет сетку на одну строку
import re, os, io, sys

def read(p): 
    with io.open(p, "r", encoding="utf-8") as f: 
        return f.read()
def write(p, s):
    with io.open(p, "w", encoding="utf-8") as f:
        f.write(s)

def main():
    # где лежит компонент
    tgt = "src/TriviaGame.jsx" if os.path.exists("src/TriviaGame.jsx") else "TriviaGame.jsx"
    if not os.path.exists(tgt):
        print("ERROR: TriviaGame.jsx not found"); sys.exit(2)

    code = read(tgt)
    changed = []

    # 1) убрать дополнительную строку сетки (auto,1fr -> 1fr)
    code2 = code.replace('grid grid-rows-[auto,1fr]', 'grid grid-rows-[1fr]')
    if code2 != code:
        code = code2; changed.append("grid-rows -> [1fr]")

    # 2) вырезать сам HEADER
    #   ищем {onHome && ( <header ... </header> )}
    pat_header = re.compile(r"\{\s*onHome\s*&&\s*\(\s*<header[\s\S]*?</header>\s*\)\s*\}", re.M)
    if pat_header.search(code):
        code = pat_header.sub("{/* topbar removed */}", code, count=1)
        changed.append("remove:<header>")

    if changed:
        write(tgt, code)
        print("OK:", tgt)
        print("Changed:", ", ".join(changed))
    else:
        print("OK: nothing to change")

if __name__ == "__main__":
    main()
