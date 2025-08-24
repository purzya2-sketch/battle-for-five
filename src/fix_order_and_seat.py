# -*- coding: utf-8 -*-
import io, os, sys, shutil, re

def read(p): 
    with io.open(p, 'r', encoding='utf-8') as f: 
        return f.read()

def write(p, s):
    with io.open(p, 'w', encoding='utf-8') as f:
        f.write(s)

def backup(p):
    b = p + '.bak'
    if not os.path.exists(b):
        shutil.copy2(p, b)
    return b

def find_first(s, *alts):
    for a in alts:
        i = s.find(a)
        if i != -1: return i
    return -1

def main():
    # 1) находим файл
    cand = ['src/TriviaGame.jsx', 'TriviaGame.jsx']
    target = next((p for p in cand if os.path.exists(p)), None)
    if not target:
        print('Не нашёл src/TriviaGame.jsx', file=sys.stderr)
        sys.exit(2)

    code = read(target)
    backup(target)
    changed = []

    # 2) перенести блок "профиль/имена" ВЫШЕ эффекта onValue
    prof_start = find_first(
        code,
        '/* =================== профиль/имена =================== */',
        '/* =================== профиль'
    )
    prof_end = -1
    if prof_start != -1:
        # конец берём перед комментом "sounds unlock" (идёт сразу после блока профиля у вас)
        prof_end = code.find('\n  // sounds unlock', prof_start)
        if prof_end == -1:
            # запасной якорь: следующий большой раздел
            prof_end = code.find('\n  // stats', prof_start)
        if prof_end != -1:
            prof_block = code[prof_start:prof_end]
            # вырезаем
            code = code[:prof_start] + code[prof_end:]
            # вставляем ПЕРЕД эффектом подписки onValue
            anchor = find_first(code, '// подписка на состояние комнаты')
            if anchor == -1:
                # запасной якорь — начало эффекта onValue
                anchor = code.find('useEffect(() => {\n  if (!roomId) return;')
            if anchor != -1:
                code = code[:anchor] + prof_block + '\n' + code[anchor:]
                changed.append('moved:profile/names before onValue')
            else:
                # если не нашли куда вставить — откатываем вырезание
                code = code[:prof_start] + prof_block + code[prof_start:]
        # если prof_end не найден — ничего не делаем

    # 3) заменить блок // ==== seat claim ==== на корректный
    seat_start = code.find('// ==== seat claim ====')
    if seat_start != -1:
        # конец — перед следующим крупным комментом host:
        seat_end = code.find('\n\n    // host:', seat_start)
        if seat_end == -1:
            seat_end = code.find('\n    // host:', seat_start)
        if seat_end == -1:
            seat_end = code.find('\n    // host', seat_start)
        if seat_end != -1:
            new_seat = """
    // ==== seat claim ====
    if (needsRoom) {
      const p1 = data.players?.p1 || {};
      const p2 = data.players?.p2 || {};

      if (!mySeat) {
        if (!p1.uid) {
          update(ref(db, `rooms/${roomId}/players/p1`), {
            uid: myClientId,
            name: (profile?.name || playerNames[1] || (lang === 'he' ? 'שחקן 1' : 'Игрок 1'))
          }).catch(() => {});
          setMySeat(1);
        } else if (p1.uid === myClientId) {
          setMySeat(1);
        } else if (!p2.uid) {
          update(ref(db, `rooms/${roomId}/players/p2`), {
            uid: myClientId,
            name: (profile?.name || playerNames[2] || (lang === 'he' ? 'שחקן 2' : 'Игрок 2'))
          }).catch(() => {});
          setMySeat(2);
        } else if (p2.uid === myClientId) {
          setMySeat(2);
        } else {
          // оба места заняты другими
          setMySeat(null);
        }
      }

      const n1 = p1.name || (lang === 'he' ? 'שחקן 1' : 'Игрок 1');
      const n2 = p2.name || (lang === 'he' ? 'שחקן 2' : 'Игрок 2');
      setPlayerNames(prev => (prev[1] !== n1 || prev[2] !== n2) ? ({ 1: n1, 2: n2 }) : prev);
    }
"""
            code = code[:seat_start] + new_seat + code[seat_end:]
            changed.append('fixed:seat-claim block')

    write(target, code)
    print('OK:', target)
    if changed:
      print('Changed:', ', '.join(changed))
    else:
      print('Nothing changed (может, уже всё на месте?)')

if __name__ == '__main__':
    main()
