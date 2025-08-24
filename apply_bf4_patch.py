# apply_bf4_patch.py
# Usage: python apply_bf4_patch.py
# Creates bf4-fix-host-next-round.python.patch (UTF-8 LF) and runs `git apply` on it.
import subprocess, sys, os

PATCH_NAME = "bf4-fix-host-next-round.python.patch"
PATCH_TEXT = r"""diff --git a/src/TriviaGame.jsx b/src/TriviaGame.jsx
--- a/src/TriviaGame.jsx
+++ b/src/TriviaGame.jsx
@@
   await set(ref(db, `rooms/${code}`), {
     createdAt: Date.now(),
     host: myClientId,
     players: { p1: { uid: myClientId, name: (playerNames[1] || (lang === 'he' ? 'שחקן 1' : 'Игрок 1')) }, p2: { uid: null, name: '' } } ,
-    scores: { player1: 0,
-    level: level, player2: 0 },
+    scores: { player1: 0, player2: 0 },
+    level: level,
     board: emptyBoard,
     currentPlayer: 1,
     selectedCategory: null,
     currentQuestionIndex: 0,
     buzzedPlayer: null,
@@
   const off = onValue(r, (snap) => {
     // ВАЖНО: сначала читаем data
     const data = snap.val() || {};
+
+    // === определяем хоста по данным комнаты (важно при повторном входе) ===
+    const isHostNow = !needsRoom || (data.host === myClientId);
+    if (isHostNow !== isHost) setIsHost(isHostNow);
@@
-    // host: обработка запроса следующего раунда
-    if (needsRoom && isHost && data._nextRoundRequest) {
-      update(ref(db, `rooms/${roomId}`), { _nextRoundRequest: null });
-      setTimeout(() => { try { resetForNewRound(); } catch {} }, 0);
-    }
+    // host: обработка «Следующего раунда» (таймстемп + антидубль)
+    if (needsRoom && isHostNow &&
+        typeof data._nextRoundRequest === 'number' &&
+        data._nextRoundRequest !== lastNextRoundAtRef.current) {
+      lastNextRoundAtRef.current = data._nextRoundRequest;
+      resetForNewRound();
+      update(ref(db, `rooms/${roomId}`), { _nextRoundRequest: null }).catch(() => {});
+    }
@@
-// host: повторный вход хоста = полный сброс
-if (needsRoom && isHost && typeof data._hostRejoinAt === 'number' &&
-    data._hostRejoinAt !== lastHostRejoinAtRef.current) {
-  lastHostRejoinAtRef.current = data._hostRejoinAt;
-  resetForNewRound();
-}
+// host: повторный вход хоста = полный сброс
+if (needsRoom && isHostNow && typeof data._hostRejoinAt === 'number' &&
+    data._hostRejoinAt !== lastHostRejoinAtRef.current) {
+  lastHostRejoinAtRef.current = data._hostRejoinAt;
+  resetForNewRound();
+}
@@
-    // host: обработка повторного входа хоста — полный сброс
-    if (needsRoom && isHost && data._hostRejoinAt && data._hostRejoinAt !== lastHostRejoinAtRef.current) {
-      lastHostRejoinAtRef.current = data._hostRejoinAt;
-      setTimeout(() => { try { resetForNewRound(); } catch {} }, 0);
-    }
+    // (удалён дублирующийся блок обработки _hostRejoinAt)
@@
-    // host: автовыбор категории/вопроса если их нет
-    if (needsRoom && isHost) {
+    // host: автовыбор категории/вопроса если их нет
+    if (needsRoom && isHostNow) {
       const noCat = (typeof data.selectedCategory !== 'number');
       const noIdx = !Number.isInteger(data.currentQuestionIndex);
       if (noCat || noIdx) {
         setTimeout(() => { try { chooseInitialCategoryQuestion(); } catch {} }, 0);
       }
     }
@@
-    pushRoom({
-      board: emptyBoard,
-      scores: { player1: 0, player2: 0 },
-      currentPlayer: 1,
-      selectedCategory: null,
-      currentQuestionIndex: 0,
-      buzzedPlayer: null,
-      gameOver: false,
-      winner: null
-    });
+    pushRoom({
+      board: emptyBoard,
+      scores: { player1: 0, player2: 0 },
+      currentPlayer: 1,
+      selectedCategory: null,
+      currentQuestionIndex: null,
+      buzzedPlayer: null,
+      gameOver: false,
+      winner: null
+    });
@@
-  if (needsRoom && roomRef && isHost) {
+  if (needsRoom && roomRef && isHost) {
     const emptyBoard = Array(COLS).fill(null).map(() => Array(ROWS).fill(null));
-    pushRoom({
-      board: emptyBoard,
-      scores: { player1: 0, player2: 0 },
-      currentPlayer: 1,
-      selectedCategory: null,
-      currentQuestionIndex: 0,
-      buzzedPlayer: null,
-      gameOver: false,
-      winner: null
-    });
+    pushRoom({
+      board: emptyBoard,
+      scores: { player1: 0, player2: 0 },
+      currentPlayer: 1,
+      selectedCategory: null,
+      currentQuestionIndex: null,
+      buzzedPlayer: null,
+      gameOver: false,
+      winner: null
+    });
   }
@@
-  <div className="flex items-center gap-2 min-w-0">
-    <User className="text-red-300 shrink-0" size={20} />
+  <div className="flex items-center gap-2 min-w-0">
+    <User className="text-blue-300 shrink-0" size={20} />
     <h3 className="text-base font-bold truncate">{playerNames[2]}</h3>
   </div>
"""

def main():
    # ensure we're in project root (has package.json)
    if not os.path.exists("package.json"):
        print("[-] package.json not found. Run from the project root.")
        sys.exit(1)
    # write patch in UTF-8 with LF
    with open(PATCH_NAME, "w", encoding="utf-8", newline="\n") as f:
        f.write(PATCH_TEXT)
    print(f"[+] Wrote {PATCH_NAME} ({len(PATCH_TEXT.splitlines())} lines)")
    # dry-run
    try:
        subprocess.check_call(["git", "apply", "--check", PATCH_NAME])
        print("[+] git apply --check passed")
    except subprocess.CalledProcessError as e:
        print("[-] git apply --check failed. Your local file may differ slightly.")
        print("    You can still open the patch and apply the edits manually.")
        sys.exit(e.returncode)
    # apply
    try:
        subprocess.check_call(["git", "apply", PATCH_NAME])
        print("[+] Patch applied successfully.")
    except subprocess.CalledProcessError as e:
        print("[-] git apply failed.")
        sys.exit(e.returncode)

if __name__ == "__main__":
    main()
