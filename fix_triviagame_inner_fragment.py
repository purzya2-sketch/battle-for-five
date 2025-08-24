import os, re, shutil, datetime

TARGET = os.path.join("src", "TriviaGame.jsx")

def backup(path):
    ts = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
    bak = f"{path}.bak.{ts}"
    shutil.copy2(path, bak)
    return bak

def read_text(path):
    for enc in ("utf-8", "utf-8-sig", "cp1251"):
        try:
            with open(path, "r", encoding=enc, errors="replace") as f:
                return f.read(), enc
        except Exception:
            pass
    raise RuntimeError("Не удалось прочитать файл")

def write_text(path, text, enc):
    with open(path, "w", encoding=enc, newline="") as f:
        f.write(text)

def to_jsx_comment_line(m):
    inner = m.group(1).strip()
    return "{/* " + inner + " */}"

def fix_comments_inside_render(src):
    # Между 'return ( <>' и ближайшим '</> );' переводим /* ... */ → JSX-комментарии
    start = re.search(r"return\s*\(\s*<>\s*", src)
    end   = re.search(r"\n\s*</>\s*\)\s*;\s*\n\};", src)
    if not start or not end or end.start() <= start.end():
        return src, False
    head, body, tail = src[:start.end()], src[start.end():end.start()], src[end.start():]
    fixed = re.sub(r"/\*([^\n]*?)\*/", to_jsx_comment_line, body)
    return head + fixed + tail, fixed != body

def remove_temp_style_off(src):
    # Удаляем сломанную строку-комментарий, если осталась
    s1, n1 = re.subn(r"^[ \t]*\{\s*/\*\s*TEMP:.*?$", "", src, flags=re.MULTILINE)
    s2, n2 = re.subn(r"^[ \t]*/\*\s*TEMP:.*?$", "", s1, flags=re.MULTILINE)
    return s2, (n1 or n2)

def remove_inner_fragment_before_audio(src):
    """
    После комментария 'Audio + styles' иногда стоит лишний '<>'.
    Превращаем '...Audio + styles... \\n\\s*<>\\n\\s*<audio' → просто '<audio'.
    """
    pattern = re.compile(
        r"(\{\s*/\*\s*Audio\s*\+\s*styles.*?\*/\s*)(?:<>\s*)\n\s*(?=<audio)",
        flags=re.DOTALL | re.IGNORECASE
    )
    new_src, n = pattern.subn(r"\1", src)
    # дополнительный безопасный случай: если просто есть строка с единственным '<>' перед <audio>
    new_src2, n2 = re.subn(r"\n[ \t]*<>\s*\n([ \t]*<audio)", r"\n\1", new_src)
    return new_src2, (n or n2)

def ensure_single_close_fragment(src):
    """
    Перед маркером ORIENTATION обеспечиваем ровно:
        </>
      );
    };
    - если нет — вставим;
    - если есть старое '</div>)' — починим;
    - если закрытий два — оставим одно.
    """
    # якорь начала «не-JSX» части
    mark = re.search(r"\n[ \t]*/\*\s*=== ORIENTATION \+ PIN WRAPPER.*?\*/", src)
    if not mark:
        mark = re.search(r"\nconst\s+ACCESS_KEY\s*=", src)
        if not mark:
            return src, False

    before, after = src[:mark.start()], src[mark.start():]

    # починить древний вариант с </div>)
    before, n_old = re.subn(r"(</style>\s*)</div>\s*\)\s*;\s*\n\};?", r"\1\n    </>\n  );\n};", before)

    # убрать лишние подряд '</>' в самом конце JSX
    before = re.sub(r"(</>)\s*(</>)+", r"\1", before)

    # если нет закрытия фрагмента — добавить
    if not re.search(r"</>\s*\)\s*;\s*\n\};\s*$", before):
        before = before.rstrip() + "\n    </>\n  );\n};\n"

    return before + after, True

def main():
    if not os.path.exists(TARGET):
        print(f"[ОШИБКА] Нет файла: {TARGET}")
        return

    text, enc = read_text(TARGET)
    bak = backup(TARGET)
    print("[OK] Бэкап:", bak)

    changed = False

    text, did = remove_inner_fragment_before_audio(text)
    print("[PATCH] Удалён лишний '<>' перед <audio>:", "да" if did else "не найден")
    changed |= did

    text, did = remove_temp_style_off(text)
    print("[PATCH] Удалён 'TEMP: style off':", "да" if did else "не было")

    text, did = fix_comments_inside_render(text)
    print("[PATCH] Комментарии внутри JSX → JSX-комментарии:", "исправлены" if did else "не требовалось")
    changed |= did

    text, did = ensure_single_close_fragment(text)
    print("[PATCH] Закрытие фрагмента перед ORIENTATION:", "в норме" if did else "не требовалось")
    changed |= did

    if changed:
        write_text(TARGET, text, enc)
        print("[OK] Файл обновлён:", TARGET)
    else:
        print("[OK] Изменений не потребовалось")

if __name__ == "__main__":
    main()
