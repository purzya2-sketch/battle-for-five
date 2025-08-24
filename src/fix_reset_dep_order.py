# -*- coding: utf-8 -*-
# Поднимает resetForNewRound/chooseInitialCategoryQuestion выше useEffect(onValue)
import re, os, sys, io

def read(p): 
    with io.open(p, "r", encoding="utf-8") as f: 
        return f.read()
def write(p, s): 
    with io.open(p, "w", encoding="utf-8") as f: 
        f.write(s)

def main():
    # ищем файл
    for path in ["src/TriviaGame.jsx", "TriviaGame.jsx"]:
        if os.path.exists(path):
            target = path
            break
    else:
        print("ERROR: TriviaGame.jsx not found")
        sys.exit(2)

    code = read(target)
    orig = code

    # --- блоки, которые надо поднять ---
    pat_reset = r"(const\s+resetForNewRound\s*=\s*useCallback\(\s*\(\)\s*=>\s*\{[\s\S]*?\}\s*,\s*\[[^\]]*\]\s*\);\s*)"
    pat_choose = r"(const\s+chooseInitialCategoryQuestion\s*=\s*useCallback\(\s*\(\)\s*=>\s*\{[\s\S]*?\}\s*,\s*\[[^\]]*\]\s*\);\s*)"

    m_reset = re.search(pat_reset, code)
    m_choose = re.search(pat_choose, code)

    if not m_reset or not m_choose:
        print("WARN: не нашёл один из блоков (reset/choose) — ничего не меняю")
        print("OK:", target)
        return

    # якорь: начало useEffect с onValue (подписка на комнату)
    anchors = [
        "useEffect(() => {\n  if (!roomId) return;",
        "useEffect(() => {\r\n  if (!roomId) return;",
    ]
    idx_anchor = -1
    for a in anchors:
        idx_anchor = code.find(a)
        if idx_anchor != -1:
            break
    if idx_anchor == -1:
        print("WARN: не нашёл якорь useEffect(onValue) — ничего не меняю")
        print("OK:", target)
        return

    # если reset/choose уже выше — пропустим
    moved = []
    # вырезаем снизу вверх, чтобы индексы не поплыли
    blocks = []
    if m_reset:
        blocks.append(("reset", m_reset.start(), m_reset.end(), m_reset.group(1)))
    if m_choose:
        blocks.append(("choose", m_choose.start(), m_choose.end(), m_choose.group(1)))
    blocks.sort(key=lambda x: x[1], reverse=True)

    for name, s, e, chunk in blocks:
        if s > idx_anchor:
            code = code[:s] + code[e:]   # вырезать
            moved.append(name)

    # вставка перед якорем (в исходном порядке: сначала reset, потом choose)
    add_chunks = []
    if "reset" in moved:
        add_chunks.append(re.search(pat_reset, orig).group(1))
    if "choose" in moved:
        add_chunks.append(re.search(pat_choose, orig).group(1))

    if add_chunks:
        code = code[:idx_anchor] + "".join(add_chunks) + "\n" + code[idx_anchor:]

    if code != orig:
        write(target, code)
        print("OK:", target)
        print("Moved:", ", ".join(moved))
    else:
        print("OK: изменений не требуется", target)

if __name__ == "__main__":
    main()
