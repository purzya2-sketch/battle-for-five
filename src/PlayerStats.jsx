import React from "react";

const Row = ({ label, value }) => (
  <div className="flex items-center justify-between py-1 text-sm sm:text-base">
    <span className="text-zinc-300/80">{label}</span>
    <span className="font-semibold text-white">{value}</span>
  </div>
);

export default function PlayerStats({
  open,
  onClose,
  onReset,
  playerName = "Player",
  stats = { correctAnswers: 0, wrongAnswers: 0, gamesWon: 0, totalPoints: 0 },
  labels = {
    title: "Statistics", close: "Close", reset: "Reset",
    correct: "✅ Correct", wrong: "❌ Wrong", wins: "🏆 Wins", points: "⭐ Points",
    tip: "Tip: points add up for correct answers and wins.",
  },
  dir = "ltr",
}) {
  if (!open) return null;

  // Нормализуем данные статистики для совместимости
  const normalizedStats = {
    correctAnswers: stats.correctAnswers ?? stats.correct ?? 0,
    wrongAnswers: stats.wrongAnswers ?? stats.incorrect ?? 0,
    gamesWon: stats.gamesWon ?? 0,
    totalPoints: stats.totalPoints ?? stats.points ?? 0,
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" dir={dir}>
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative w-[92vw] max-w-lg rounded-2xl border border-white/15 bg-white/10 backdrop-blur-xl shadow-2xl p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            <span role="img" aria-label="stats">📊</span>
            {labels.title} — {playerName}
          </h3>
          <div className="flex items-center gap-2">
            {onReset && (
              <button onClick={onReset} className="rounded-lg px-3 py-1 text-sm bg-white/20 hover:bg-white/30 text-white">
                {labels.reset}
              </button>
            )}
            <button onClick={onClose} className="rounded-lg px-3 py-1 text-sm bg-white/20 hover:bg-white/30 text-white">
              {labels.close}
            </button>
          </div>
        </div>

        <div className="divide-y divide-white/10">
          <Row label={labels.correct} value={normalizedStats.correctAnswers} />
          <Row label={labels.wrong}   value={normalizedStats.wrongAnswers} />
          <Row label={labels.wins}    value={normalizedStats.gamesWon} />
          <Row label={labels.points}  value={normalizedStats.totalPoints} />
        </div>

        {labels.tip && <p className="mt-4 text-xs text-white/70">{labels.tip}</p>}
      </div>
    </div>
  );
}