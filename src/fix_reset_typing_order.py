# -*- coding: utf-8 -*-
# Переносит resetTypingLocks выше, сразу после объявлений typingStarted/firstBuzzAt/botTyped
import re, os, io, sys

def read(p): 
    with io.open(p, "r", encoding="utf-8") as f: 
        return f.read()
def write(p, s):
    with io.open(p, "w", encoding="utf-8") as f:
        f.write(s)

PAT_RESET = r"(const\s+resetTypingLocks\s*=\s*useCallback\(\s*\(\)\s*=>\s*\{[\s\S]*?\}\s*,\s*\[[^\]]*\]\s*\);\s*)"

def find_line_end(s, start):
    i = s.find("\n", start)
    return len(s) if i == -1 else i + 1

def main():
    for path in ["src/TriviaGame.jsx", "TriviaGame.jsx"]:
        if os.path.exists(path):
            target = path
            break
    else:
        print("ERROR: TriviaGame.jsx not found")
        sys.exit(2)

    code = read(target)
    orig = code

    m_reset = re.search(PAT_RESET, code)
    if not m_reset:
        print("WARN: resetTypingLocks не найден — ничего не делаю")
        print("OK:", target); return

    # найдём место сразу ПОСЛЕ объявлений typingStarted / firstBuzzAt / botTyped
    anchors = []
    for key in ["const [typingStarted", "const [firstBuzzAt", "const [botTyped"]:
        i = code.find(key)
        if i != -1:
            anchors.append(find_line_end(code, i))
    if not anchors:
        print("WARN: якоря состояний ввода не найдены — ничего не делаю")
        print("OK:", target); return

    insert_pos = max(anchors)  # после последней строки из трёх

    reset_start, reset_end, reset_block = m_reset.start(), m_reset.end(), m_reset.group(1)

    # если reset уже выше нужного места — пропускаем
    if reset_start <= insert_pos:
        print("OK:", target)
        print("Nothing to move (resetTypingLocks уже выше)"); return

    # вырезаем и вставляем
    code = code[:reset_start] + code[reset_end:]
    code = code[:insert_pos] + "\n" + reset_block + code[insert_pos:]

    if code != orig:
        write(target, code)
        print("OK:", target)
        print("Moved: resetTypingLocks -> after typingStarted/firstBuzzAt/botTyped")
    else:
        print("OK: изменений не требуется", target)

if __name__ == "__main__":
    main()
