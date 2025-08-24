// StartScreen.jsx
import { useEffect, useState } from 'react';
import { Play, UserPlus, Users } from 'lucide-react';

export default function StartScreen({ onQuickPlay, onCreateLocal, onCreateGroup }) {
  const [name, setName] = useState('');

  // подтягиваем сохранённое имя
  useEffect(() => {
    const saved = localStorage.getItem('playerProfile');
    if (saved) {
      try {
        const { displayName } = JSON.parse(saved);
        setName(displayName || '');
      } catch { /* ignore */ }
    }
  }, []);

  // локальная "регистрация"
  const saveName = () => {
    const existing = localStorage.getItem('playerProfile');
    let playerId;
    if (existing) {
      try { playerId = JSON.parse(existing).playerId; } catch {}
    }
    if (!playerId) {
      playerId = (crypto?.randomUUID?.() || `P_${Math.random().toString(36).slice(2, 10)}`);
    }
    localStorage.setItem('playerProfile', JSON.stringify({
      playerId,
      displayName: (name || 'Игрок').trim(),
      createdAt: Date.now()
    }));
  };

  return (
    <div
      className="start-compact min-h-[100svh] w-full
                 bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 text-white
                 px-3 py-2 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]
                 flex items-start justify-center overflow-hidden"
    >
      {/* Карточка контента */}
      <div
        className="section w-full max-w-xl bg-white/10 backdrop-blur-md border border-white/20
                   rounded-2xl p-4 sm:p-6 text-white
                   flex flex-col gap-3 max-h-[78svh] min-h-0"
      >
        {/* Блок имени */}
        <div>
          <div className="mb-2 font-semibold">Ваше имя</div>
          <div className="flex gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Например, Софья"
              className="name-input flex-1 px-4 py-2 rounded-xl
                         bg-white/95 text-gray-900 placeholder-gray-500 caret-gray-900
                         outline-none focus:ring-2 focus:ring-fuchsia-300"
            />
            <button
              onClick={saveName}
              className="save-btn px-4 h-10 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 font-semibold"
            >
              Сохранить
            </button>
          </div>
          <div className="text-xs mt-2 text-white/80">
            Имя сохраняется локально и используется в игре.
          </div>
        </div>

        {/* Режимы игры */}
        <section className="rounded-2xl bg-white/10 backdrop-blur p-3 flex-1 min-h-0">
          <h2 className="title text-lg font-semibold mb-2">🎮 Выберите режим</h2>

          {/* внутри — собственная прокрутка, чтобы всё влазило в landscape */}
          <div className="overflow-y-auto h-full pr-1 space-y-2">
            <div className="mode-grid grid sm:grid-cols-3 gap-3">
              <button
                onClick={() => onQuickPlay?.()}
                className="mode-btn flex items-center justify-center gap-2 px-5 py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 font-semibold"
              >
                <Play className="h-5 w-5" />
                Быстрая
              </button>

              <button
                onClick={() => onCreateLocal?.()}
                className="mode-btn flex items-center justify-center gap-2 px-5 py-4 rounded-2xl bg-sky-600 hover:bg-sky-500 font-semibold"
              >
                <UserPlus className="h-5 w-5" />
                Локальная
              </button>

              <button
                onClick={() => onCreateGroup?.()} // заглушка до онлайна
                className="mode-btn flex items-center justify-center gap-2 px-5 py-4 rounded-2xl bg-violet-600 hover:bg-violet-500 font-semibold"
                title="Групповая игра (онлайн позже)"
              >
                <Users className="h-5 w-5" />
                Групповая
              </button>
            </div>

            <div className="text-white/80 text-sm">
              «Быстрая» — вы против бота. «Локальная» — вдвоём на одном устройстве.
              «Групповая» появится после подключения онлайна.
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
