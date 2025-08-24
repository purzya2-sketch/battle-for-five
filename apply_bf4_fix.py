# apply_bf4_fix.py
# Запуск:  python apply_bf4_fix.py    (из корня проекта, где package.json)
import re, sys, os, shutil, datetime
from pathlib import Path

ROOT = Path(".").resolve()

# Кандидаты на путь к файлу
CANDIDATES = [
    ROOT / "src" / "TriviaGame.jsx",
    ROOT / "src" / "components" / "TriviaGame.jsx",
    ROOT / "src" / "pages" / "TriviaGame.jsx",
    ROOT / "TriviaGame.jsx",
]

SIGNATURES = [
    "export default ProtectedApp",
    "const TriviaGame",
    "function ProtectedApp",
]

def find_file():
    # 1) Явные кандидаты
    for p in CANDIDATES:
        if p.exists():
            return p
    # 2) Поиск по проекту
    hits = []
    for p in ROOT.rglob("*.jsx"):
        try:
            txt = p.read_text(encoding="utf-8", errors="ignore")
            if any(sig in txt for sig in SIGNATURES):
                hits.append(p)
        except Exception:
            pass
    hits.sort(key=lambda x: (0 if "src" in x.parts else 1, len(str(x))))
    return hits[0] if hits else None

def backup_file(path: Path) -> Path:
    ts = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
    bak = path.with_suffix(path.suffix + f".bak.{ts}")
    shutil.copy2(path, bak)
    return bak

def subn(pat, repl, text, flags=0, label=""):
    rx = re.compile(pat, flags)
    new, n = rx.subn(repl, text)
    print(f"[{label}] замен: {n}")
    return new, n

def insert_after(anchor_rx, insertion, text, label=""):
    rx = re.compile(anchor_rx, re.MULTILINE)
    m = rx.search(text)
    if not m:
        print(f"[{label}] место вставки не найдено")
        return text, 0
    end = m.end()
    print(f"[{label}] вставка после якоря")
    return text[:end] + insertion + text[end:], 1

def replace_second_user_icon(text):
    its = list(re.finditer(r'User\\s+className="text-red-300"', text))
    if len(its) >= 2:
        i = its[1]
        seg = text[i.start():i.end()].replace("text-red-300", "text-blue-300")
        out = text[:i.start()] + seg + text[i.end():]
        print("[P2 icon] замен: 1 (второй User)")
        return out, 1
    print("[P2 icon] замен: 0 (второй User не найден)")
    return text, 0

def main():
    try:
        print(f"[cwd] {ROOT}")
        print("[info] Python OK, запускаюсь...")
        if not (ROOT / "package.json").exists():
            print("[-] Не вижу package.json. Запусти из корня проекта.")
            sys.exit(1)

        target = find_file()
        if not target:
            print("[-] Не нашла TriviaGame.jsx. Скажи, где он лежит (путь).")
            sys.exit(1)

        print(f"[+] Файл: {target.relative_to(ROOT)}")
        original = target.read_text(encoding="utf-8", errors="replace")
        bak = backup_file(target)
        print(f"[+] Бэкап: {bak.name}")

        text = original

        # 1) createRoom: level из scores → в корень
        text, _ = subn(
            r"scores:\\s*\\{\\s*player1:\\s*0,\\s*[\\r\\n\\t ]*level:\\s*level,\\s*player2:\\s*0\\s*\\},",
            "scores: { player1: 0, player2: 0 },\\n    level: level,",
            text, flags=re.MULTILINE, label="createRoom.level"
        )

        # 2) onValue: вставить isHostNow после const data = snap.val() || {};
        if "const isHostNow =" not in text:
            insertion = (
                "\\n\\n    // === определяем хоста по данным комнаты (важно при повторном входе) ===\\n"
                "    const isHostNow = !needsRoom || (data.host === myClientId);\\n"
                "    if (isHostNow !== isHost) setIsHost(isHostNow);\\n"
            )
            text, _ = insert_after(
                r"const\\s+data\\s*=\\s*snap\\.val\\(\\)\\s*\\|\\|\\s*\\{\\s*\\};",
                insertion, text, label="onValue.isHostNow"
            )
        else:
            print("[onValue.isHostNow] уже есть")

        # 3) «Следующий раунд»: если старый блок есть — заменить; если нет — добавить сразу после isHostNow
        pat_next_old = re.compile(
            r"(?P<i>^[ \\t]*)if\\s*\\(\\s*needsRoom\\s*&&\\s*isHost\\s*&&\\s*data\\._nextRoundRequest\\s*\\)\\s*\\{[\\s\\S]*?\\n(?P=i)\\}",
            re.MULTILINE
        )
        def repl_next(m):
            i = m.group("i")
            return (
                f"{i}if (needsRoom && isHostNow &&\\n"
                f"{i}    typeof data._nextRoundRequest === 'number' &&\\n"
                f"{i}    data._nextRoundRequest !== lastNextRoundAtRef.current) {{\\n"
                f"{i}  lastNextRoundAtRef.current = data._nextRoundRequest;\\n"
                f"{i}  resetForNewRound();\\n"
                f"{i}  update(ref(db, `rooms/${{roomId}}`), {{ _nextRoundRequest: null }}).catch(() => {{}});\\n"
                f"{i}}}"
            )
        text, replaced_old = pat_next_old.subn(repl_next, text)
        print(f"[nextRound.replaceOld] замен: {replaced_old}")

        if replaced_old == 0 and "data._nextRoundRequest" not in text:
            block = (
                "\\n\\n    // host: обработка «Следующего раунда» (по таймстемпу + антидубль)\\n"
                "    if (needsRoom && isHostNow &&\\n"
                "        typeof data._nextRoundRequest === 'number' &&\\n"
                "        data._nextRoundRequest !== lastNextRoundAtRef.current) {\\n"
                "      lastNextRoundAtRef.current = data._nextRoundRequest;\\n"
                "      resetForNewRound();\\n"
                "      update(ref(db, `rooms/${roomId}`), { _nextRoundRequest: null }).catch(() => {});\\n"
                "    }\\n"
            )
            text, _ = insert_after(
                r"if\\s*\\(isHostNow\\s*!==\\s*isHost\\)\\s*setIsHost\\(isHostNow\\);\\s*",
                block, text, label="nextRound.insertNew"
            )

        # 4) _hostRejoinAt: главный блок → isHostNow
        text, _ = subn(
            r"\\bif\\s*\\(\\s*needsRoom\\s*&&\\s*isHost\\s*&&\\s*typeof\\s+data\\._hostRejoinAt\\s*===\\s*'number'",
            "if (needsRoom && isHostNow && typeof data._hostRejoinAt === 'number'",
            text, flags=re.MULTILINE, label="hostRejoinAt.mainToNow"
        )
        # 4a) удалить дублирующий блок «обработка повторного входа хоста»
        text, _ = subn(
            r"^[ \\t]*//\\s*host:\\s*обработка повторного входа хоста[^\\n]*\\n[ \\t]*if\\s*\\([^\\)]*data\\._hostRejoinAt[^\\)]*\\)\\s*\\{[\\s\\S]*?\\n[ \\t]*\\}\\s*\\n?",
            "", text, flags=re.MULTILINE, label="hostRejoinAt.removeDuplicate"
        )

        # 5) Автовыбор категории/вопроса: использовать isHostNow
        text, _ = subn(
            r"(//\\s*host:\\s*автовыбор категории/вопроса если их нет\\s*\\n[ \\t]*)if\\s*\\(\\s*needsRoom\\s*&&\\s*isHost\\s*\\)\\s*\\{",
            r"\\1if (needsRoom && isHostNow) {",
            text, flags=re.MULTILINE, label="autoCategory.isHostNow"
        )

        # 6) Сбросы: currentQuestionIndex: 0 → null (когда selectedCategory: null рядом)
        text, _ = subn(
            r"(pushRoom\\(\\{\\s*[\\s\\S]*?selectedCategory:\\s*null,\\s*[\\s\\S]*?currentQuestionIndex:\\s*)0",
            r"\\1null",
            text, flags=re.MULTILINE, label="resets.indexToNull"
        )

        # 7) Иконка второго игрока (синяя)
        text, _ = replace_second_user_icon(text)

        if text == original:
            print("[-] Изменений по факту нет (возможно, всё уже применено или контекст другой).")
            sys.exit(0)

        target.write_text(text, encoding="utf-8", newline="\\n")
        print(f"[+] Изменения записаны в {target.relative_to(ROOT)}")

        print("\\nПроверь в приложении:")
        print("• Хост заходит заново в ту же комнату → сброс + автом. первая категория/вопрос.")
        print("• Гость жмёт «Следующий раунд» → сброс у всех, поле _nextRoundRequest очищается.")
        print("• Переключение уровня (🐣/🧠) видно всем (level в корне комнаты).")
    except Exception as e:
        print(f"[EXCEPTION] {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()
