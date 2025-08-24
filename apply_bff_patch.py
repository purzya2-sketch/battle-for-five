#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Battle For Four: automated patcher for TriviaGame.jsx
Applies:
  - Stable client id + seat-claim with synced names
  - Buzzer restricted to own seat in online
  - Host-driven next-round reset; non-host sends request
  - Auto random category & question on room start
Creates a .bak backup next to the original file.
"""

import re, sys, os, shutil

def read(path):
    with open(path, "r", encoding="utf-8") as f:
        return f.read()

def write(path, s):
    with open(path, "w", encoding="utf-8") as f:
        f.write(s)

def ensure_backup(path):
    bak = path + ".bak"
    if not os.path.exists(bak):
        shutil.copy2(path, bak)
    return bak

def insert_before(s, anchor, addition):
    i = s.find(anchor)
    if i == -1:
        return s, False
    return s[:i] + addition + s[i:], True

def insert_after(s, anchor, addition):
    i = s.find(anchor)
    if i == -1:
        return s, False
    j = i + len(anchor)
    return s[:j] + addition + s[j:], True

def main():
    # pick target path
    try_paths = ["src/TriviaGame.jsx", "TriviaGame.jsx"]
    target = None
    for p in try_paths:
        if os.path.exists(p):
            target = p
            break
    if not target:
        print("ERROR: Could not find src/TriviaGame.jsx or TriviaGame.jsx", file=sys.stderr)
        sys.exit(2)

    code = read(target)
    ensure_backup(target)

    changed = []

    # 1) stable client id helper before BRAND marker
    brand_anchor = "/* =================== BRAND =================== */"
    helper = """
// === stable client id ===
function getMyClientId() {
  try {
    const k = 'bf4_my_uid_v1';
    let v = localStorage.getItem(k);
    if (!v) {
      v = (crypto?.randomUUID ? crypto.randomUUID() : String(Date.now()));
      localStorage.setItem(k, v);
    }
    return v;
  } catch {
    return String(Date.now());
  }
}
"""
    if "function getMyClientId()" not in code:
        code, ok = insert_before(code, brand_anchor, helper)
        if ok: changed.append("add:getMyClientId")

    # 2) myClientId + mySeat states after roomId state
    room_state_anchor = 'const [roomId, setRoomId] = useState("")'
    seat_states = """
const myClientId = useMemo(() => getMyClientId(), []);
const [mySeat, setMySeat] = useState(null); // 1 | 2 | null
"""
    if "const [mySeat, setMySeat]" not in code and room_state_anchor in code:
        code, ok = insert_after(code, room_state_anchor + ";", "\n" + seat_states)
        if ok: changed.append("add:myClientId+mySeat")

    # 3) createRoom payload: host uid + players + setMySeat + chooseInitialCategoryQuestion()
    pat = r"await set\(ref\(db,\s*`rooms/\$\{code\}`\)\s*,\s*\{([\s\S]*?)\}\s*\);"
    m = re.search(pat, code)
    if m and "players:" not in m.group(0):
        payload = m.group(1)
        payload2 = re.sub(r"host:\s*'host'", "host: myClientId", payload)
        payload2 = payload2.replace("host: myClientId,",
            "host: myClientId,\n    players: { p1: { uid: myClientId, name: (profile?.name || playerNames[1] || 'Игрок 1') }, p2: { uid: null, name: '' } } ,")
        code = code[:m.start(1)] + payload2 + code[m.end(1):]
        # add setMySeat and chooseInitialCategoryQuestion call
        full_block = m.group(0)
        full_block2 = re.sub(r"\);\s*$", ");\n\n  setMySeat(1);\n  chooseInitialCategoryQuestion();\n", full_block, flags=re.M)
        code = code.replace(full_block, full_block2)
        changed.append("mod:createRoom(players+host+autoCat)")

    # 4) onValue seat-claim + names sync + host next-round
    onv_anchor = "const off = onValue(r, (snap) => {"
    if onv_anchor in code and "==== seat claim ====" not in code:
        insertion = """
    // ==== seat claim ====
    if (needsRoom) {
      const p1 = data.players?.p1;
      const p2 = data.players?.p2;

      if (!mySeat) {
        if (!p1?.uid) {
          update(ref(db, `rooms/${roomId}/players/p1`), {
            uid: myClientId,
            name: profile?.name || playerNames[1] || (lang === 'he' ? 'שחקן 1' : 'Игрок 1')
          });
          setMySeat(1);
        } else if (p1?.uid === myClientId) {
          setMySeat(1);
        } else if (!p2?.uid) {
          update(ref(db, `rooms/${roomId}/players/p2`), {
            uid: myClientId,
            name: profile?.name || playerNames[2] || (lang === 'he' ? 'שחקן 2' : 'Игрок 2')
          });
          setMySeat(2);
        } else if (p2?.uid === myClientId) {
          setMySeat(2);
        } else {
          setMySeat(null);
        }
      }

      const n1 = p1?.name || (lang === 'he' ? 'שחקן 1' : 'Игрок 1');
      const n2 = p2?.name || (lang === 'he' ? 'שחקן 2' : 'Игрок 2');
      setPlayerNames(prev => (prev[1] !== n1 || prev[2] !== n2) ? ({1: n1, 2: n2}) : prev);
    }

    // host: next-round request
    if (needsRoom && isHost && data._nextRoundRequest) {
      update(ref(db, `rooms/${roomId}`), { _nextRoundRequest: null });
      setTimeout(() => { try { resetForNewRound(); } catch {} }, 0);
    }

    // host auto-pick if missing
    if (needsRoom && isHost) {
      const noCat = (typeof data.selectedCategory !== 'number');
      const noIdx = !Number.isInteger(data.currentQuestionIndex);
      if (noCat || noIdx) {
        setTimeout(() => { try { chooseInitialCategoryQuestion(); } catch {} }, 0);
      }
    }
"""
        code, ok = insert_after(code, onv_anchor + "\n", insertion)
        if ok: changed.append("add:onValue(seat+names+nextRound+autoCat)")

    # 5) saveProfileName propagate to room
    if "rooms/${roomId}/players/" not in code:
        save_pat = r"(const saveProfileName = useCallback\(\(\) => \{)([\s\S]*?)(\}\s*,\s*\[profile\?\.\sid,\s*profileName,\s*lang\]\);)"
        m = re.search(save_pat, code)
        if m:
            body = m.group(2)
            extra = """
  if (needsRoom && roomId && mySeat) {
    const key = mySeat === 1 ? 'p1' : 'p2';
    update(ref(db, `rooms/${roomId}/players/${key}`), { name: clean }).catch(() => {});
  }
"""
            new_body = body + extra
            code = code[:m.start(2)] + new_body + code[m.end(2):]
            changed.append("mod:saveProfileName->room")

    # 6) Restrict canBuzzFor to own seat
    if "online: own seat only" not in code:
        code = re.sub(r"(const canBuzzFor = useCallback\(\(player\)\s*=>\s*\{)",
                      r"""\1
    // online: own seat only
    if (needsRoom) {
      if (!mySeat || player !== mySeat) return false;
    }
""", code, count=1)
        changed.append("mod:canBuzzFor")

    # 7) Hide other player's buzzer in online
    code = code.replace(
        '              <div className="mt-1 flex justify-center">',
        "              <div className={`mt-1 flex justify-center ${needsRoom && mySeat !== 1 ? 'hidden' : ''}`}>"
    )
    code = code.replace(
        '    <div className="mt-1 mb-3 flex justify-center">',
        "    <div className={`mt-1 mb-3 flex justify-center ${needsRoom && mySeat !== 2 ? 'hidden' : ''}`}>"
    )
    changed.append("mod:hide-other-buzzer")

    # 8) Next round: non-host requests host
    code = code.replace(
        'onClick={resetForNewRound}',
        'onClick={() => { if (needsRoom && roomId && !isHost) { update(ref(db, `rooms/${roomId}`), { _nextRoundRequest: Date.now() }).catch(() => {}); } else { resetForNewRound(); } }}'
    )
    changed.append("mod:nextRoundRequest")

    # 9) Auto random category helper (chooseInitialCategoryQuestion) before spinCategory
    if "const chooseInitialCategoryQuestion = useCallback(" not in code:
        spin_def = "const spinCategory = useCallback(() => {"
        helper2 = """

// Choose random category & first question, sync to room
const chooseInitialCategoryQuestion = useCallback(() => {
  const cat = baseCategories[Math.floor(Math.random() * baseCategories.length)];
  const idx = pickUniqueIndex(cat.id);
  setSelectedCategory(cat.id);
  setCurrentQuestionIndex(idx);
  setSpinHighlight(null);
  setIsSpinning(false);
  setSpinDone(true);
  resetTypingLocks();
  setShowFeedback({ type: 'category_chosen', catId: cat.id });
  setTimeout(() => setShowFeedback(null), 1500);
  pushRoom({ selectedCategory: cat.id, currentQuestionIndex: idx, buzzedPlayer: null });
}, [pickUniqueIndex, resetTypingLocks]);
"""
        code, ok = insert_before(code, spin_def, helper2)
        if ok: changed.append("add:chooseInitialCategoryQuestion")

    # Write back
    write(target, code)
    print("Patched:", target)
    print("Changed parts:", ", ".join(changed))

if __name__ == "__main__":
    main()
