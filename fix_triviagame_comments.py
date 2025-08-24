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
            continue
    raise RuntimeError("Не удалось прочитать файл")

def write_text(path, text, enc):
    with open(path, "w", encoding=enc, newline="") as f:
        f.write(text)

def to_jsx_comment(s):
    # заменяем однострочные C-комментарии на JSX-комментарии
    def _one_line(m):
        inner = m.group(1).strip()
        return "{/* " + inner + " */}"
    # только однострочные (без перевода строки внутри)
    return re.sub(r"/\*([^\n]*?)\*/", _one_line, s)

def fix_comments_inside_render(src):
    """
    Ищем участок между 'return ( <>' и последующим '</> );' — это и есть JSX-рендер.
    В нём переводим любые '/* ... */' в JSX-формат.
    """
    start_m = re.search(r"return\s*\(\s*<>\s*", src)
    end_m   = re.search(r"\n\s*</>\s*\)\s*;\s*\n\};", src)
    if not start_m or not end_m or end_m.start() <= start_m.end():
        return src, False

    head = src[:start_m.end()]
    body = src[start_m.end():end_m.start()]
    tail = src[end_m.start():]

    fixed_body = to_jsx_comment(body)
    changed = (fixed_body != body)
    return head + fixed_body + tail, changed

def main():
    if not os.path.exists(TARGET):
        print(f"[ОШИБКА] Файл не найден: {TARGET}")
        return
    text, enc = read_text(TARGET)
    bak = backup(TARGET)
    print(f"[OK] Резервная копия: {bak}")

    changed_any = False

    # 1) точечная правка ROOM-GATE (на всякий случай)
    new_text, n1 = re.subn(
        r"\n[ \t]*/\*\s*ROOM-GATE:(.*?)\*/",
        r"\n{/* ROOM-GATE:\1*/}",
        text,
        flags=re.DOTALL
    )
    if n1:
        print("[PATCH] ROOM-GATE комментарий переведён в JSX-формат")
        changed_any = True
    else:
        print("[INFO] ROOM-GATE комментарий не найден (возможно, уже исправлен)")

    # 2) общая чистка внутри render-фрагмента
    new_text2, changed = fix_comments_inside_render(new_text)
    if changed:
        print("[PATCH] Преобразованы C-комментарии внутри return(...) в JSX-комментарии")
        changed_any = True
    else:
        print("[INFO] Дополнительных C-комментариев внутри JSX не найдено")

    if changed_any:
        write_text(TARGET, new_text2, enc)
        print(f"[OK] Обновлено: {TARGET}")
    else:
        print("[OK] Изменений не потребовалось")

if __name__ == "__main__":
    main()
