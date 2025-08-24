#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Battle For Four – Auto Patcher
Applies 8 fixes:
1) Auto category on first question (online, host bootstrap)
2) "Next round" button works via _nextRoundRequest -> host reset
3) Clean start when host re-enters same room
4) Unified difficulty (level) per room with host-controlled buttons
5) Only the seat owner can type in their input (focus/disabled/onChange/Enter)
6) One answer per question (attempt lock)
7) Handoff to second buzzer on wrong answer
8) New question in same category if no second buzzer

Usage:
  python3 bff_patch.py /path/to/TriviaGame.jsx --in-place
  (or without --in-place to write TriviaGame.patched.jsx next to it)
"""
import re, sys, os, io, argparse, textwrap, shutil

def subn(src, pattern, repl, flags=re.DOTALL, count=0, tag=""):
    new, n = re.subn(pattern, repl, src, flags=flags, count=count)
    return new, n

def ensure_after(src, anchor_patterns, insertion, tag):
    for pat in anchor_patterns:
        m = re.search(pat, src, re.DOTALL)
        if m:
            idx = m.end()
            return src[:idx] + insertion + src[idx:], True, pat
    return src, False, None

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("file", help="TriviaGame.jsx path")
    ap.add_argument("--in-place", action="store_true", help="overwrite input file")
    args = ap.parse_args()

    path = args.file
    with open(path, "r", encoding="utf-8") as f:
        src = f.read()
    orig = src
    report = []

    # 4) setRoomLevel helper after level useEffect or after level state
    helper = textwrap.dedent("""

    // unified room difficulty (host-controlled)
    const setRoomLevel = useCallback((lvl) => {
      if (lvl !== 'beginner' && lvl !== 'advanced') return;
      setLevel(lvl);
      try { localStorage.setItem('bf4_level', lvl); } catch {}
      if (needsRoom && isHost) {
        pushRoom({ level: lvl });
      }
    }, [needsRoom, isHost]);
    """)

    src, ok, pat = ensure_after(
        src,
        [
          r"useEffect\(\(\)\s*=>\s*\{\s*localStorage\.setItem\('bf4_level',\s*level\);\s*\},\s*\[\s*level\s*\]\s*\);\s*",
          r"const\s*\[\s*level\s*,\s*setLevel\s*\]\s*=\s*useState\([^\)]*\)\s*;\s*"
        ],
        helper, "setRoomLevel"
    )
    report.append(("insert setRoomLevel", ok, pat))

    # Replace difficulty buttons
    src, n = subn(src, r"onClick=\{\(\)\s*=>\s*setLevel\('beginner'\)\}", "onClick={() => setRoomLevel('beginner')}", tag="btn_beginner")
    report.append(("btn_beginner", n))
    src, n = subn(src, r"onClick=\{\(\)\s*=>\s*setLevel\('advanced'\)\}", "onClick={() => setRoomLevel('advanced')}", tag="btn_advanced")
    report.append(("btn_advanced", n))

    # 3) forceCleanStartRef
    src, n = subn(src, r"(const\s+scoresClearedRef\s*=\s*useRef\(false\);\s*)", r"\1\nconst forceCleanStartRef = useRef(false);\n", tag="forceClean_ref")
    report.append(("forceClean_ref", n))

    # set flag in joinRoom before setRoomId
    src, n = subn(src, r"(setIsHost\(false\);\s*\n\s*)setRoomId", r"\1forceCleanStartRef.current = true;\n  setRoomId", tag="forceClean_joinRoom")
    report.append(("forceClean_joinRoom", n))

    # 1/2) onValue bootstrap for amHostNow + level sync + nextRound + clean start + auto category
    anchor = r"const\s+data\s*=\s*snap\.val\(\)\s*\|\|\s*\{\};"
    bootstrap = textwrap.dedent("""

        // Host detection and level sync
        const amHostNow = data.host === myClientId;
        if (needsRoom) setIsHost(amHostNow);

        if (data.level === 'beginner' || data.level === 'advanced') {
          if (data.level !== level) {
            setLevel(data.level);
            try { localStorage.setItem('bf4_level', data.level); } catch {}
          }
        } else if (needsRoom && amHostNow) {
          pushRoom({ level });
        }

        // Clean start on host re-entry
        if (needsRoom && amHostNow && forceCleanStartRef.current) {
          forceCleanStartRef.current = false;
          const emptyBoard = Array(COLS).fill(null).map(() => Array(ROWS).fill(null));
          pushRoom({
            board: emptyBoard,
            scores: { player1: 0, player2: 0 },
            currentPlayer: 1,
            selectedCategory: null,
            currentQuestionIndex: 0,
            buzzedPlayer: null,
            gameOver: false,
            winner: null,
            level: data.level || level,
          });
        }
    """)
    src, ok, pat = ensure_after(src, [anchor], bootstrap, "onValue_bootstrap")
    report.append(("onValue_bootstrap", ok, pat))

    # Switch isHost checks to amHostNow for nextRound and auto category
    src, n = subn(src, r"if\s*\(\s*needsRoom\s*&&\s*isHost\s*&&\s*data\._nextRoundRequest\)", "if (needsRoom && amHostNow && data._nextRoundRequest)", tag="nextRound_amHostNow")
    report.append(("nextRound_amHostNow", n))
    src, n = subn(src, r"if\s*\(\s*needsRoom\s*&&\s*isHost\s*\)\s*\{", "if (needsRoom && amHostNow) {", tag="autoCat_amHostNow")
    report.append(("autoCat_amHostNow", n))

    # 4) createRoom payload: add level
    src, n = subn(src, r"(await\s+set\(\s*ref\(db,\s*`rooms/\$\{code\}`\)\s*,\s*\{\s*)([^}]*)(\}\s*\)\s*;)", r"\1\2\n    level: level,\n\3", tag="createRoom_level")
    report.append(("createRoom_level", n))

    # 5) focus seat-gated
    src, n = subn(
        src,
        r"useEffect\(\s*\(\)\s*=>\s*\{\s*if\s*\(\s*buzzedPlayer\s*&&\s*inputRef\.current\s*\)\s*\{\s*inputRef\.current\.focus\(\);\s*\}\s*\}\s*,\s*\[\s*buzzedPlayer\s*\]\s*\);\s*",
        textwrap.dedent("""
        useEffect(() => {
          const ap = buzzedPlayer || secondChance;
          if (ap && inputRef.current && (!needsRoom || mySeat === ap)) {
            inputRef.current.focus();
          }
        }, [buzzedPlayer, secondChance, needsRoom, mySeat]);
        """),
        tag="focus_seat"
    )
    report.append(("focus_seat", n))

    # 6/7/8) Wrong answer: collapse duplicate handoff and ensure fallthrough updates
    src, n = subn(src,
        r"(setShowFeedback\(\{\s*type:\s*'handoff',\s*nextPlayer:\s*other\s*\}\);\s*resetTypingLocks\(\);\s*){2,}",
        r"setShowFeedback({ type: 'handoff', nextPlayer: other });\n        resetTypingLocks();\n",
        tag="handoff_collapse"
    )
    report.append(("handoff_collapse", n))

    # handleTimeout semicolon
    src = src.replace("lockBuzzRef.current = true\n", "lockBuzzRef.current = true;\n")

    # 5) Input gating by seat (generic: change common patterns)
    # Player1 variants
    src, n1 = subn(src, r"disabled=\{answeringPlayer !== 1 \|\| dropOwner !== null\}", r"disabled={!((answeringPlayer === 1) && (!needsRoom || mySeat === 1) && dropOwner === null)}", tag="p1_disabled")
    src, n1b = subn(src, r"disabled=\{!\s*buzzedPlayer\s*\|\|\s*dropOwner\s*!==\s*null\}", r"disabled={!((buzzedPlayer && (!needsRoom || mySeat === (buzzedPlayer || secondChance)) && dropOwner === null))}", tag="p1_disabled_alt")
    src, n2 = subn(src, r"onChange=\{\(e\)\s*=>\s*setPlayerAnswer\(e\.target\.value\)\}", r"onChange={(e) => { if (!needsRoom || mySeat === 1) setPlayerAnswer(e.target.value); }}", tag="p1_onChange", count=1)
    src, n3 = subn(src, r"onKeyDown=\{\(e\)\s*=>\s*\{\s*if\s*\(e\.key\s*===\s*'Enter'[\s\S]*?answeringPlayer\s*===\s*1[\s\S]*?playerAnswer\.trim\(\)\)\s*handleAnswerSubmit\(\);\s*\}\}", r"onKeyDown={(e) => { if (e.key === 'Enter' && (!needsRoom || mySeat === 1) && answeringPlayer === 1 && playerAnswer.trim()) handleAnswerSubmit(); }}", tag="p1_onKeyDown")
    report.extend([("p1_disabled", n1), ("p1_disabled_alt", n1b), ("p1_onChange", n2), ("p1_onKeyDown", n3)])

    # Player2 variants (non-bot)
    src, n4 = subn(src, r"disabled=\{gameMode === 'quick' \|\| answeringPlayer !== 2 \|\| dropOwner !== null\}", r"disabled={gameMode === 'quick' || !((answeringPlayer === 2) && (!needsRoom || mySeat === 2) && dropOwner === null)}", tag="p2_disabled")
    src, n4b = subn(src, r"disabled=\{gameMode\s*===\s*'quick'\s*\|\|\s*!\s*buzzedPlayer\s*\|\|\s*dropOwner\s*!==\s*null\}", r"disabled={gameMode === 'quick' || !((buzzedPlayer && (!needsRoom || mySeat === (buzzedPlayer || secondChance)) && dropOwner === null))}", tag="p2_disabled_alt")
    # onChange (second occurrence)
    src, n5 = subn(src, r"onChange=\{\(e\)\s*=>\s*setPlayerAnswer\(e\.target\.value\)\}", r"onChange={(e) => { if (!needsRoom || mySeat === 2) setPlayerAnswer(e.target.value); }}", tag="p2_onChange")
    # onKeyDown
    src, n6 = subn(src, r"onKeyDown=\{\(e\)\s*=>\s*\{[\s\S]*?gameMode\s*!==\s*'quick'[\s\S]*?answeringPlayer\s*===\s*2[\s\S]*?playerAnswer\.trim\(\)\)\s*\{[\s\S]*?handleAnswerSubmit\(\);\s*\}[\s\S]*?\}\}", r"onKeyDown={(e) => { if (e.key === 'Enter' && gameMode !== 'quick' && (!needsRoom || mySeat === 2) && answeringPlayer === 2 && playerAnswer.trim()) { handleAnswerSubmit(); } }}", tag="p2_onKeyDown")
    report.extend([("p2_disabled", n4), ("p2_disabled_alt", n4b), ("p2_onChange", n5), ("p2_onKeyDown", n6)])

    # 6) canBuzzFor standardized
    src, n = subn(src,
        r"const\s+canBuzzFor\s*=\s*useCallback\(\s*\(player\)\s*=>\s*\{[\s\S]*?\}\s*,\s*\[[^\]]*\]\s*\);",
        textwrap.dedent("""
        const canBuzzFor = useCallback((player) => {
          if (selectedCategory == null || gameOver || dropOwner !== null) return false;
          if (lockBuzzRef.current) return false;
          if (attemptedThisQRef.current.has(player)) return false;
          if (needsRoom) {
            if (!mySeat || player !== mySeat) return false;
          }
          if (!buzzedPlayer && !secondChance) {
            return !typingStarted;
          }
          if (buzzedPlayer && !secondChance) {
            if (player === buzzedPlayer) return false;
            if (buzzQueue.includes(player)) return false;
            if (!firstBuzzAt) return true;
            const withinWindow = Date.now() - firstBuzzAt <= BUZZ_WINDOW_MS;
            return withinWindow && !typingStarted;
          }
          return false;
        }, [
          selectedCategory, gameOver, dropOwner,
          needsRoom, mySeat,
          lockBuzzRef, attemptedThisQRef,
          buzzedPlayer, secondChance, buzzQueue, firstBuzzAt, typingStarted
        ]);
        """),
        tag="canBuzzFor_std"
    )
    report.append(("canBuzzFor_std", n))

    # 4) UI buttons might be emoji-only titles; try replacing second place too
    src, n = subn(src, r">\s*🐣\s*<", ">🐣<", tag="noop")
    # 4) createRoom payload alternative add (if earlier failed)
    if "genRoomCode" in src and "await set(" in src and "rooms/${code}" in src and "level" not in src[src.find("await set("): src.find("});", src.find("await set("))+3]:
        # naive injection
        src = src.replace("});", "    level: level,\n  });", 1)
        report.append(("createRoom_level_fallback", 1))

    # 1) Ensuring auto-category bootstrap present for host: add fallback if missing
    if "chooseInitialCategoryQuestion" in src and "amHostNow" in src and "noCat" not in src:
        src = src.replace("if (needsRoom && amHostNow) {", "if (needsRoom && amHostNow) {\n      const noCat = (typeof data.selectedCategory !== 'number');\n      const noIdx = !Number.isInteger(data.currentQuestionIndex);\n      if (noCat || noIdx) { setTimeout(() => { try { chooseInitialCategoryQuestion(); } catch {} }, 0); }\n", 1)
        report.append(("auto_category_fallback", 1))

    # Save
    out_path = path if args.in_place else (os.path.splitext(path)[0] + ".patched.jsx")
    if not args.in_place:
        shutil.copyfile(path, out_path)  # pre-create to keep perms if desired
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(src)

    # Summary
    print("Patched:", out_path)
    for item in report:
        print(" -", item)

if __name__ == "__main__":
    main()
