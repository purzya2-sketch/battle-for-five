import os, re, shutil, datetime

# путь к файлу — поправь, если у тебя другой
TARGET = os.path.join("src", "TriviaGame.jsx")

def read_text(path):
    # максимально терпим к кодировке
    for enc in ("utf-8", "utf-8-sig", "cp1251"):
        try:
            with open(path, "r", encoding=enc, errors="replace") as f:
                return f.read(), enc
        except Exception:
            continue
    raise RuntimeError("Не удалось прочитать файл в известных кодировках")

def write_text(path, text, enc="utf-8"):
    with open(path, "w", encoding=enc, newline="") as f:
        f.write(text)

def backup(path):
    ts = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
    bak = f"{path}.bak.{ts}"
    shutil.copy2(path, bak)
    return bak

def insert_return_wrapper(src):
    """
    После блока:
        const hudHint = ...
        const hudKind = ...
        const hudIdle = ...
    вставляем:
        // --- render ---
        return (
          <>
    , если рядом ещё нет return (
    """
    pat = r"(const\s+hudHint\s*=\s*hudState\.text;\s*const\s+hudKind\s*=\s*hudState\.kind;\s*const\s+hudIdle\s*=\s*!!hudState\.idle;\s*)"
    m = re.search(pat, src, flags=re.DOTALL)
    if not m:
        return src, False

    # если сразу после уже есть return( — пропускаем
    tail = src[m.end(): m.end()+400]
    if re.search(r"\breturn\s*\(", tail):
        return src, False

    inject = "\n  // --- render ---\n  return (\n    <>\n"
    new_src = src[:m.end()] + inject + src[m.end():]
    return new_src, True

def remove_broken_temp_comment(src):
    """
    Удаляем строку-вставку с недозакрытым JSX-комментарием:
      {/* TEMP: style off
    """
    new_src, n = re.subn(r"^[ \t]*\{\s*/\*\s*TEMP:.*?$", "", src, flags=re.MULTILINE)
    return new_src, (n > 0)

def fix_tail_close(src):
    """
    Заменяем хвост:
        </style>

        </div>
        );
      };
    на:
        </style>

            </>
          );
        };
    """
    pat = r"(</style>\s*)(?:</div>\s*\)\s*;\s*\n\};)"
    repl = r"\1\n    </>\n  );\n};"
    new_src, n = re.subn(pat, repl, src)
    return new_src, (n > 0)

def main():
    if not os.path.exists(TARGET):
        print(f"[ОШИБКА] Файл не найден: {TARGET}")
        return

    text, enc = read_text(TARGET)
    bak = backup(TARGET)
    print(f"[OK] Резервная копия: {bak}")

    changed = False

    text, did = insert_return_wrapper(text)
    print(f"[PATCH] Вставка return(...) + фрагмент: {'СДЕЛАНО' if did else 'не требовалась'}")
    changed |= did

    text, did = remove_broken_temp_comment(text)
    print(f"[PATCH] Удаление сломанной строки '{{/* TEMP: style off': {'СДЕЛАНО' if did else 'не найдено'}")
    changed |= did

    text, did = fix_tail_close(text)
    print(f"[PATCH] Замена хвоста на </> ... );: {'СДЕЛАНО' if did else 'не требовалась'}")
    changed |= did

    if not changed:
        print("[INFO] Изменений не потребовалось. Возможно, правки уже внесены.")
    else:
        write_text(TARGET, text, enc)
        print(f"[OK] Файл обновлён: {TARGET}")

if __name__ == "__main__":
    main()
