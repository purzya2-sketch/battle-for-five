
// usePlayerStats.js
// Reusable scoring & stats hook for a 2‑player trivia game.
// Stores stats in localStorage so each player can open their stats any time.

import { useMemo, useRef, useState } from 'react';

const STORAGE_PREFIX = 'trivia:stats:';

// --- Tuning knobs (can be tweaked without touching the rest) ---
export const SCORING = Object.freeze({
  BASE_CORRECT: 10,          // базовые очки за правильный ответ
  TIME_BONUS_PER_SEC: 0.2,   // бонус за каждую оставшуюся секунду
  STREAK_BONUS_STEP: 3,      // +3 очка за каждое звено серии (со второго)
  WRONG_PENALTY: 5,          // штраф за неправильный ответ
  WIN_BONUS: 25,             // бонус победителя партии
  FLOOR_ZERO: true           // не уходим в минус по очкам
});

// Стоимость подсказок (пример — вы можете менять в UI)
export const HINT_COSTS = Object.freeze({
  fiftyFifty: 30,       // 50/50
  extraTime10s: 20,     // +10 секунд
  revealFirstLetter: 15 // первая буква
});

const nowISO = () => new Date().toISOString();

export function createEmptyStats() {
  return {
    gamesPlayed: 0,
    gamesWon: 0,
    correct: 0,
    incorrect: 0,
    points: 0,
    streak: 0,
    bestStreak: 0,
    lastPlayedAt: null
  };
}

function keyFor(playerId) {
  return STORAGE_PREFIX + playerId;
}

function loadStats(playerId) {
  try {
    const raw = localStorage.getItem(keyFor(playerId));
    if (!raw) return createEmptyStats();
    const parsed = JSON.parse(raw);
    return { ...createEmptyStats(), ...parsed };
  } catch (_) {
    return createEmptyStats();
  }
}

function saveStats(playerId, stats) {
  localStorage.setItem(keyFor(playerId), JSON.stringify(stats));
}

function clampFloorZero(points) {
  return SCORING.FLOOR_ZERO ? Math.max(0, points) : points;
}

function applyCorrect(stats, secondsLeft = 0) {
  const timeBonus = Math.round(secondsLeft * SCORING.TIME_BONUS_PER_SEC);
  const streakBonus = Math.max(0, stats.streak) * SCORING.STREAK_BONUS_STEP; // first correct has streak=0 bonus
  const gained = SCORING.BASE_CORRECT + timeBonus + streakBonus;

  const newStreak = stats.streak + 1;
  const bestStreak = Math.max(stats.bestStreak, newStreak);

  return {
    ...stats,
    correct: stats.correct + 1,
    points: clampFloorZero(stats.points + gained),
    streak: newStreak,
    bestStreak,
    lastPlayedAt: nowISO()
  };
}

function applyWrong(stats) {
  const lost = SCORING.WRONG_PENALTY;
  return {
    ...stats,
    incorrect: stats.incorrect + 1,
    points: clampFloorZero(stats.points - lost),
    streak: 0,
    lastPlayedAt: nowISO()
  };
}

function applyGameStart(stats) {
  return {
    ...stats,
    gamesPlayed: stats.gamesPlayed + 1,
    lastPlayedAt: nowISO()
  };
}

function applyGameEndWinner(stats) {
  return {
    ...stats,
    gamesWon: stats.gamesWon + 1,
    points: clampFloorZero(stats.points + SCORING.WIN_BONUS),
    lastPlayedAt: nowISO()
  };
}

function accuracyOf(stats) {
  const total = stats.correct + stats.incorrect;
  return total === 0 ? 0 : +( (stats.correct / total) * 100 ).toFixed(1);
}

export function usePlayerStats(playerIds = ['player1', 'player2']) {
  // Local in‑memory shadow to minimize re-renders; we still persist each change.
  const initial = useMemo(() => {
    const obj = {};
    for (const id of playerIds) obj[id] = loadStats(id);
    return obj;
  }, [playerIds.join('|')]);

  const statsRef = useRef(initial);
  const [, force] = useState(0);
  const refresh = () => force(x => x + 1);

  function getStats(playerId) {
    return statsRef.current[playerId] || createEmptyStats();
  }

  function setStats(playerId, next) {
    statsRef.current[playerId] = next;
    saveStats(playerId, next);
    refresh();
  }

  // --- Public API ---
  function gameStart() {
    for (const id of playerIds) {
      setStats(id, applyGameStart(getStats(id)));
    }
  }

  function gameEnd(winnerId) {
    if (winnerId && playerIds.includes(winnerId)) {
      setStats(winnerId, applyGameEndWinner(getStats(winnerId)));
    }
  }

  function answer(playerId, { isCorrect, secondsLeft = 0 }) {
    const current = getStats(playerId);
    const next = isCorrect ? applyCorrect(current, secondsLeft) : applyWrong(current);
    setStats(playerId, next);
    return next;
  }

  function spendPoints(playerId, cost) {
    const current = getStats(playerId);
    if (current.points < cost) return { ok: false, stats: current };
    const next = { ...current, points: current.points - cost };
    setStats(playerId, next);
    return { ok: true, stats: next };
  }

  function canAfford(playerId, cost) {
    return getStats(playerId).points >= cost;
  }

  function resetPlayer(playerId) {
    const fresh = createEmptyStats();
    setStats(playerId, fresh);
    return fresh;
  }

  function resetAll() {
    for (const id of playerIds) {
      resetPlayer(id);
    }
  }

  // Derived snapshots for easy rendering
  const snapshot = {};
  for (const id of playerIds) {
    const s = getStats(id);
    snapshot[id] = {
      ...s,
      accuracyPct: accuracyOf(s)
    };
  }

  return {
    stats: snapshot,
    getStats,
    answer,
    gameStart,
    gameEnd,
    spendPoints,
    canAfford,
    resetPlayer,
    resetAll
  };
}
