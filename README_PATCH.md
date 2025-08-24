# Battle For Four multi-fix patcher

This script applies the latest fixes to `TriviaGame.jsx` automatically:

- Stable client id + seat claim with synced names in the room
- Only your own buzzer works in online modes
- Non-host can trigger next round by requesting the host
- Auto-random category & first question at room start

## How to use

From your project root (where `package.json` is), run:

```bash
python apply_bff_patch.py
# or explicitly:
# python3 apply_bff_patch.py
```

The script will look for `src/TriviaGame.jsx` first, otherwise `TriviaGame.jsx` in project root.
A backup will be created next to the file: `TriviaGame.jsx.bak`.

If you use git, you can inspect the changes:

```bash
git diff
```

If something goes wrong, restore from backup:

```bash
mv src/TriviaGame.jsx.bak src/TriviaGame.jsx
```

