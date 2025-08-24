# apply_bf4_fix_v2.py
# Запуск: python apply_bf4_fix_v2.py  (из корня проекта, где package.json)
import sys, os, re, shutil, datetime
from pathlib import Path

ROOT = Path(".").resolve()

def find_trivia_file():
    # Пробуем типичные пути; если нет — ищем по проекту
    candidates = [
        ROOT / "src" / "TriviaGame.jsx",
        ROOT / "src" / "components" / "TriviaGame.jsx",
        ROOT / "src" / "pages" / "TriviaGame.jsx",
        ROOT / "TriviaGame.jsx",
    ]
    for p in candidates:
        if p.exists():
            return p
    hits = []
    for p in ROOT.rglob("*.jsx"):
        try:
            t = p.read_text(encoding="utf-8", errors="ignore")
            if "const TriviaGame" in t or "export default ProtectedApp" in t:
                hits.append(p)
        except Exception:
            pass
    hits.sort(key=lambda x: (0 if "src" in x.parts else 1, len(str(x))))
    return hits[0] if hits else None

def backup(path: Path) -> Path:
    ts = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
    bak = path.with_suffix(path.suffix + f".bak.{ts}")
    shutil.copy2(path, bak)
    return bak

def replace_simple(text, old, new, label):
    n = text.count(old)
    if n:
        text = text.replace(old, new)
    print(f"[{label}] замен: {n}")
    return text, n

def regex_sub(text, pat, repl, label, flags=0):
    rx = re.compile(pat, flags)
    new, n = rx.subn(repl, text)
    print(f"[{label}] замен: {n}")
    return new, n

def ensure_is_host_now(text):
    # Вставляем сразу после 'const data = snap.val() || {};'
    anchor = "const data = snap.val() || {};"
    if "const isHostNow =" in text:
        print("[isHostNow] уже есть")
        return text, 0
    i = text.find(anchor)
    if i == -1:
        print("[isHostNow] якорь не найден")
        return text, 0
    insert_pos = i + len(anchor)
    block = (
        "\n\n    // === определяем хоста по данным комнаты (важно при повторном входе) ===\n"
        "    const isHostNow = !needsRoom || (data.host === myClientId);\n"
        "    if (isHostNow !== isHost) setIsHost(isHostNow);\n"
    )
    text = text[:insert_pos] + block + text[insert_pos:]
    print("[isHostNow] вставлен 1 блок")
    return text, 1

def ensure_next_round_block(text):
    # Если уже есть обработка data._nextRoundRequest — ничего не делаем
    if "data._nextRoundRequest" in text:
        # Попробуем сделать апдейт старой формы (isHost -> isHostNow)
        text, _ = regex_sub(
            text,
            r"if\s*\(\s*needsRoom\s*&&\s*isHost\s*&&\s*data\._nextRoundRequest\s*\)\s*\{",
            "if (needsRoom && isHostNow && data._nextRoundRequest) {",
            "nextRound.oldGuardToNow",
            flags=re.MULTILINE,
        )
        return text, 0

    # Иначе вставим новый блок сразу после isHostNow (или после якоря)
    anchor = "if (isHostNow !== isHost) setIsHost(isHostNow);"
    i = text.find(anchor)
    if i == -1:
        # fallback: после const data...
        anchor2 = "const data = snap.val() || {};"
        j = text.find(anchor2)
        if j == -1:
            print("[nextRound] не нашёл место для вставки")
            return text, 0
        i = j + len(anchor2)
    else:
        i = i + len(anchor)

    block = (
        "\n\n    // host: обработка «Следующего раунда» (по таймстемпу + антидубль)\n"
        "    if (needsRoom && isHostNow &&\n"
        "        typeof data._nextRoundRequest === 'number' &&\n"
        "        data._nextRoundRequest !== lastNextRoundAtRef.current) {\n"
        "      lastNextRoundAtRef.current = data._nextRoundRequest;\n"
        "      resetForNewRound();\n"
        "      update(ref(db, `rooms/${roomId}`), { _nextRoundRequest: null }).catch(() => {});\n"
        "    }\n"
    )
    text = text[:i] + block + text[i:]
    print("[nextRound] вставлен 1 блок")
    return text, 1

def fix_host_rejoin(text):
    # isHost -> isHostNow в основном блоке
    text, n1 = regex_sub(
        text,
        r"\bif\s*\(\s*needsRoom\s*&&\s*isHost\s*&&\s*typeof\s+data\._hostRejoinAt\s*===\s*'number'",
        "if (needsRoom && isHostNow && typeof data._hostRejoinAt === 'number'",
        "hostRejoin.mainToNow",
        flags=re.MULTILINE,
    )
    # удалить возможный дубль "обработка повторного входа хоста"
    text, n2 = regex_sub(
        text,
        r"^[ \t]*//\s*host:\s*обработка повторного входа хоста[^\n]*\n[ \t]*if\s*\([^\)]*data\._hostRejoinAt[^\)]*\)\s*\{[\s\S]*?\n[ \t]*\}\s*\n?",
        "",
        "hostRejoin.removeDuplicate",
        flags=re.MULTILINE,
    )
    return text, (n1 + n2)

def fix_auto_category(text):
    # только в том месте, где есть подсказочный комментарий
    text, n = regex_sub(
        text,
        r"(//\s*host:\s*автовыбор категории/вопроса если их нет\s*\n[ \t]*)if\s*\(\s*needsRoom\s*&&\s*isHost\s*\)\s*\{",
        r"\1if (needsRoom && isHostNow) {",
        "autoCategory.isHostNow",
        flags=re.MULTILINE,
    )
    return text, n

def fix_resets_index(text):
    # currentQuestionIndex: 0 -> null, когда рядом selectedCategory: null
    text, n = regex_sub(
        text,
        r"(pushRoom\(\{\s*[\s\S]*?selectedCategory:\s*null,\s*[\s\S]*?currentQuestionIndex:\s*)0",
        r"\1null",
        "resets.indexToNull",
        flags=re.MULTILINE,
    )
    return text, n

def fix_p2_icon(text):
    its = list(re.finditer(r'User\s+className="text-red-300"', text))
    if len(its) >= 2:
        i = its[1]
        seg = text[i.start():i.end()].replace("text-red-300", "text-blue-300")
        text = text[:i.start()] + seg + text[i.end():]
        print("[P2 icon] замен: 1")
        return text, 1
    print("[P2 icon] замен: 0")
    return text, 0

def fix_create_room_level(text):
    # Если level уже вынесен — ничего
    if re.search(r"level:\s*level\s*,\s*\n\s*board:", text):
        print("[createRoom.level] уже вынесен")
        return text, 0
    # Попытка заменить вариант, где level внутри scores
    text, n = regex_sub(
        text,
        r"scores:\s*\{\s*player1:\s*0,\s*[\r\n\t ]*level:\s*level,\s*player2:\s*0\s*\},",
        "scores: { player1: 0, player2: 0 },\n    level: level,",
        "createRoom.level",
        flags=re.MULTILINE,
    )
    return text, n

def main():
    if not (ROOT / "package.json").exists():
        print("[-] Не вижу package.json. Запусти из корня проекта.")
        sys.exit(1)

    tg = find_trivia_file()
    if not tg:
        print("[-] Не нашла TriviaGame.jsx")
        sys.exit(1)

    print(f"[cwd] {ROOT}")
    print(f"[+] Файл: {tg.relative_to(ROOT)}")
    original = tg.read_text(encoding="utf-8", errors="replace")
    bak = backup(tg)
    print(f"[+] Бэкап: {bak.name}")

    text = original
    total = 0

    # Правки по шагам
    steps = [
        fix_create_room_level,
        ensure_is_host_now,
        ensure_next_round_block,
        fix_host_rejoin,
        fix_auto_category,
        fix_resets_index,
        fix_p2_icon,
    ]
    for fn in steps:
        text_before = text
        text, _ = fn(text)
        if text != text_before:
            total += 1

    if text == original:
        print("[-] Изменений по факту нет (возможно, всё уже применено).")
        sys.exit(0)

    tg.write_text(text, encoding="utf-8", newline="\n")
    print(f"[+] Изменения записаны в {tg.relative_to(ROOT)}")
    print("[done] Перезапусти dev-сервер и проверь поведение комнаты/раунда.")

if __name__ == "__main__":
    main()
