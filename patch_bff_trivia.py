#!/usr/bin/env python3
import sys, re
from pathlib import Path
from difflib import unified_diff

def inject_after_category_selection(func_name: str, text: str) -> (str, bool):
    """
    Inside the handler (e.g., handleQuickPlay / handleCreateLocal),
    after setCategorySelectionMode(false); inject a call to chooseInitialCategoryQuestion()
    wrapped in a microtask setTimeout.
    """
    # Find function start
    pat_func = rf"(const\s+{func_name}\s*=\s*\(\)\s*=>\s*\{{)"
    m = re.search(pat_func, text)
    if not m:
        return text, False
    start = m.end()

    # We will search within this function for setCategorySelectionMode(false);
    # to avoid crossing into the next function, capture until the first closing "};"
    # (naive but robust enough for this usage)
    end_match = re.search(r"\n\}\s*;\s*\n", text[start:])
    if not end_match:
        return text, False
    end = start + end_match.start()
    body = text[start:end]

    # If already injected, skip
    already = "chooseInitialCategoryQuestion()" in body
    if already:
        return text, False

    # Inject after the first occurrence of setCategorySelectionMode(false);
    pat_sel = r"(setCategorySelectionMode\s*\(\s*false\s*\)\s*;\s*)"
    if not re.search(pat_sel, body):
        return text, False

    injection = (
        "  // авто: рандомная категория + первый вопрос\n"
        "  try { setTimeout(() => { chooseInitialCategoryQuestion(); }, 0); } catch:\n"
        "    pass\n"
    )
    # Note: the above 'try/catch' is JS-like, but we're injecting into JS. Replace with proper JS.
    injection = "  // авто: рандомная категория + первый вопрос\n  setTimeout(() => { try { chooseInitialCategoryQuestion(); } catch (e) {} }, 0);\n"

    body2, n = re.subn(pat_sel, r"\\1" + injection, body, count=1)
    if not n:
        return text, False

    new_text = text[:start] + body2 + text[end:]
    return new_text, True

def patch_file(path: Path):
    original = path.read_text(encoding="utf-8")
    text = original
    changes = []

    # 1) Delay drop after correct answer + lock owner
    pattern_drop_now = r"\bsetDropOwner\s*\(\s*currentAnsweringPlayer\s*\)\s*;"
    replacement_drop_delay = (
        "const owner = currentAnsweringPlayer;\n"
        "      // даём короткую паузу перед броском и жёстко фиксируем владельца броска\n"
        "      setTimeout(() => { setDropOwner(owner); }, 1800);"
    )
    text, n1 = re.subn(pattern_drop_now, replacement_drop_delay, text, count=1)
    if n1:
        changes.append("Delayed drop + fixed owner (correct answer branch)")

    # 1a) Prefer owner in correct feedback
    pattern_feedback_correct = r"(setShowFeedback\(\s*\{\s*type:\s*'correct'\s*,\s*player:\s*)currentAnsweringPlayer(\s*\}\s*\)\s*;)"
    text, n1a = re.subn(pattern_feedback_correct, r"\1owner\2", text, count=1)
    if n1a:
        changes.append("ShowFeedback.correct uses 'owner'")

    # 2) handleColumnClick: add seat/owner checks
    insert_after_guard = r"(if\s*\(buzzedPlayer\s*!==\s*null\s*\|\|\s*secondChance\s*!==\s*null\)\s*return\s*;\s*)"
    snippet_seat = (
        "\n  // ONLINE: бросать может только тот, кто заработал право (по месту)\n"
        "  if (needsRoom && mySeat && dropOwner && mySeat !== dropOwner) return;\n"
    )
    text, n2 = re.subn(insert_after_guard, r"\1" + snippet_seat, text, count=1)
    if n2:
        changes.append("Seat check in handleColumnClick")

    # 3) handleColumnClick: ensure owner is valid
    text, n3 = re.subn(r"(const\s+player\s*=\s*dropOwner\s*;\s*)", r"\1\n  // страховка от неверного владельца\n  if (player !== 1 && player !== 2) return;\n", text, count=1)
    if n3:
        changes.append("Owner validity check in handleColumnClick")

    # 4) UI tweak: Player 2 header icon blue
    text, n4 = re.subn(r'(<User className=")text-red-300(\s+shrink-0"\s*size=\{20\}\s*/>)', r'\\1text-blue-300\\2', text, count=1)
    if n4:
        changes.append("Player 2 icon color -> blue")

    # 5) Random initial category for QUICK + LOCAL modes
    text, ins1 = inject_after_category_selection("handleQuickPlay", text)
    if ins1:
        changes.append("Random category on quick start")
    text, ins2 = inject_after_category_selection("handleCreateLocal", text)
    if ins2:
        changes.append("Random category on local start")

    if not changes:
        return None, "No changes made (patterns not found)."

    backup = path.with_suffix(path.suffix + ".bak")
    backup.write_text(original, encoding="utf-8")

    path.write_text(text, encoding="utf-8")

    diff = ''.join(unified_diff(
        original.splitlines(True),
        text.splitlines(True),
        fromfile=str(path),
        tofile=str(path) + " (patched)"
    ))

    return diff, changes

def main():
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("src/TriviaGame.jsx")
    if not target.exists():
        print(f"[!] File not found: {target}")
        sys.exit(1)
    diff, changes = patch_file(target)
    if diff is None:
        print(changes)  # string message
        sys.exit(0)
    patch_path = target.with_suffix(".diff")
    patch_path.write_text(diff, encoding="utf-8")
    print("[OK] Patched:", target)
    print("[OK] Backup :", target.with_suffix(target.suffix + ".bak"))
    print("[OK] Diff   :", patch_path)
    print("[OK] Changes:", changes)

if __name__ == "__main__":
    main()
