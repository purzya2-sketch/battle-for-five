import React, { useState, useEffect, useRef, useCallback } from 'react';
import { User, Trophy, Brain, Clock, Volume2, VolumeX, RotateCcw, Play } from 'lucide-react';
import StartScreen from './StartScreen';

// 4 фишки (красная, синяя, жёлтая, зелёная)
const FourChipsIcon = ({ className = "h-7 w-auto" }) => (
  <svg viewBox="0 0 96 28" className={className} aria-hidden="true">
    {/* RED */}
    <g transform="translate(0,0)">
      <circle cx="14" cy="14" r="11" fill="#ef4444" stroke="#b91c1c" strokeWidth="2"/>
      <circle cx="10" cy="10" r="5.5" fill="#fff" opacity=".25"/>
    </g>
    {/* BLUE */}
    <g transform="translate(24,0)">
      <circle cx="14" cy="14" r="11" fill="#3b82f6" stroke="#1d4ed8" strokeWidth="2"/>
      <circle cx="10" cy="10" r="5.5" fill="#fff" opacity=".25"/>
    </g>
    {/* YELLOW */}
    <g transform="translate(48,0)">
      <circle cx="14" cy="14" r="11" fill="#f59e0b" stroke="#b45309" strokeWidth="2"/>
      <circle cx="10" cy="10" r="5.5" fill="#fff" opacity=".25"/>
    </g>
    {/* GREEN */}
    <g transform="translate(72,0)">
      <circle cx="14" cy="14" r="11" fill="#22c55e" stroke="#15803d" strokeWidth="2"/>
      <circle cx="10" cy="10" r="5.5" fill="#fff" opacity=".25"/>
    </g>
  </svg>
);

// Categories
const categories = [
  { id: 1, name: 'История', color: 'from-red-500 to-red-600', icon: '📚' },
  { id: 2, name: 'География', color: 'from-green-500 to-green-600', icon: '🌍' },
  { id: 3, name: 'Современная музыка', color: 'from-purple-500 to-purple-600', icon: '🎵' },
  { id: 4, name: 'Литература', color: 'from-blue-500 to-blue-600', icon: '📖' },
  { id: 5, name: 'Кино', color: 'from-orange-500 to-orange-600', icon: '🎬' }
];

// Questions by categories
const questions = {
  1: [
    { question: "В каком году началась Вторая мировая война?", answer: "1939" },
    { question: "Кто был первым президентом США?", answer: "Джордж Вашингтон" },
    { question: "В каком году пала Берлинская стена?", answer: "1989" },
    { question: "Кто основал Московское княжество?", answer: "Даниил Александрович" },
    { question: "В каком году произошла Октябрьская революция?", answer: "1917" }
  ],
  2: [
    { question: "Какая река является самой длинной в мире?", answer: "Нил" },
    { question: "Столица Франции?", answer: "Париж" },
    { question: "Самая высокая гора в мире?", answer: "Эверест" },
    { question: "В какой стране находится Мачу-Пикчу?", answer: "Перу" },
    { question: "Столица Австралии?", answer: "Канберра" }
  ],
  3: [
    { question: "Кто исполнитель песни 'Shape of You'?", answer: "Ed Sheeran" },
    { question: "Какой музыкальный жанр популяризовал BTS?", answer: "K-pop" },
    { question: "Кто исполнил хит 'Blinding Lights'?", answer: "The Weeknd" },
    { question: "Какая группа исполнила 'Bohemian Rhapsody'?", answer: "Queen" },
    { question: "Кто автор песни 'Imagine'?", answer: "John Lennon" }
  ],
  4: [
    { question: "Кто автор романа 'Война и мир'?", answer: "Лев Толстой" },
    { question: "Главный герой 'Преступления и наказания'?", answer: "Родион Раскольников" },
    { question: "Кто написал 'Мастер и Маргарита'?", answer: "Михаил Булгаков" },
    { question: "Автор 'Евгения Онегина'?", answer: "Александр Пушкин" },
    { question: "Кто написал 'Анна Каренина'?", answer: "Лев Толстой" }
  ],
  5: [
    { question: "Кто режиссёр фильма 'Титаник'?", answer: "Джеймс Кэмерон" },
    { question: "В каком фильме звучит фраза 'Я вернусь'?", answer: "Терминатор" },
    { question: "Кто сыграл Джека Воробья?", answer: "Джонни Депп" },
    { question: "Режиссёр трилогии 'Властелин колец'?", answer: "Питер Джексон" },
    { question: "В каком году вышел первый фильм 'Звёздные войны'?", answer: "1977" }
  ],
};

const ROWS = 7;  // ← было 6, теперь 7×7
const COLS = 7;
const WIN_LENGTH = 4;

const TriviaGame = () => {
  const [gameStarted, setGameStarted] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(2);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [playerAnswer, setPlayerAnswer] = useState('');
  const [buzzedPlayer, setBuzzedPlayer] = useState(null);
  const [dropOwner, setDropOwner] = useState(null);
  const [scores, setScores] = useState({ player1: 0, player2: 0 });
  const [board, setBoard] = useState(Array(COLS).fill(null).map(() => Array(ROWS).fill(null)));
  const [currentPlayer, setCurrentPlayer] = useState(1);
  const [timer, setTimer] = useState(30);
  const [gameOver, setGameOver] = useState(false);
  const [winner, setWinner] = useState(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [winningLine, setWinningLine] = useState([]);
  const [showFeedback, setShowFeedback] = useState(null);
  const [round, setRound] = useState(1);
  const [answerReveal, setAnswerReveal] = useState(null);

  const timerRef = useRef(null);
  const inputRef = useRef(null);
  const correctSound = useRef(null);
  const wrongSound = useRef(null);

  // Local sound URLs
  const correctSoundUrl = '/sounds/correct.mp3';
  const wrongSoundUrl = '/sounds/wrong.mp3';

  const playCorrectSound = useCallback(() => {
    if (soundEnabled && correctSound.current) {
      correctSound.current.play().catch(() => {});
    }
  }, [soundEnabled]);

  const playWrongSound = useCallback(() => {
    if (soundEnabled && wrongSound.current) {
      wrongSound.current.play().catch(() => {});
    }
  }, [soundEnabled]);

  const playWinSound = useCallback(() => {
    if (soundEnabled && correctSound.current) {
      correctSound.current.play().catch(() => {});
      setTimeout(() => correctSound.current.play().catch(() => {}), 200);
      setTimeout(() => correctSound.current.play().catch(() => {}), 400);
    }
  }, [soundEnabled]);

  // Get current question
  const categoryQuestions = questions[selectedCategory] || [];
  const currentQuestion = categoryQuestions[currentQuestionIndex] || { question: 'Нет вопросов', answer: '' };

  // Timer effect
  useEffect(() => {
    if (!gameOver && buzzedPlayer && gameStarted) {
      setTimer(30);
      timerRef.current = setInterval(() => {
        setTimer((t) => {
          if (t <= 1) {
            clearInterval(timerRef.current);
            handleTimeout();
            return 0;
          }
          return t - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [buzzedPlayer, gameOver, gameStarted]);

  // Focus input when player buzzes
  useEffect(() => {
    if (buzzedPlayer && inputRef.current) {
      inputRef.current.focus();
    }
  }, [buzzedPlayer]);

  // Check for winner
  const checkWinner = useCallback((board, col, row, player) => {
    if (player === null) return { hasWinner: false, line: [] };
    const directions = [
      { x: 1, y: 0 }, // horizontal
      { x: 0, y: 1 }, // vertical
      { x: 1, y: 1 }, // diag /
      { x: 1, y: -1 } // diag \
    ];
    for (let { x, y } of directions) {
      const line = [{ col, row }];
      let count = 1;
      let c = col + x, r = row + y;
      while (c >= 0 && c < COLS && r >= 0 && r < ROWS && board[c][r] === player) {
        line.push({ col: c, row: r }); count++; c += x; r += y;
      }
      c = col - x; r = row - y;
      while (c >= 0 && c < COLS && r >= 0 && r < ROWS && board[c][r] === player) {
        line.unshift({ col: c, row: r }); count++; c -= x; r -= y;
      }
      if (count >= WIN_LENGTH) return { hasWinner: true, line };
    }
    return { hasWinner: false, line: [] };
  }, []);

  // Handle column click
  const handleColumnClick = useCallback((colIndex) => {
    if (gameOver || !gameStarted) return;
    if (dropOwner === null) return;
    if (buzzedPlayer !== null) return;

    const col = board[colIndex].slice();
    const rowIndex = col.lastIndexOf(null);
    if (rowIndex === -1) return;

    const owner = dropOwner;
    if (owner !== 1 && owner !== 2) return;
    col[rowIndex] = owner;

    const newBoard = board.slice();
    newBoard[colIndex] = col;
    setBoard(newBoard);

    const { hasWinner, line } = checkWinner(newBoard, colIndex, rowIndex, player);
    if (hasWinner) {
      setGameOver(true);
      setWinner(player);
      setWinningLine(line);
      playWinSound();
      setDropOwner(null);
    setAnswerReveal(null);
      return;
    }

    const isFull = newBoard.every(col => col.every(cell => cell !== null));
    if (isFull) {
      setGameOver(true);
      setWinner('draw');
      setDropOwner(null);
    setAnswerReveal(null);
      return;
    }

    setDropOwner(null);
    setAnswerReveal(null);
    setCurrentPlayer(owner === 1 ? 2 : 1);
    setCurrentQuestionIndex((idx) => {
      const arr = questions[selectedCategory] || [];
      return arr.length ? (idx + 1) % arr.length : 0;
    });
  }, [board, gameOver, gameStarted, dropOwner, buzzedPlayer, checkWinner, playWinSound, selectedCategory]);

  const handleBuzz = useCallback((player) => {
    if (buzzedPlayer === null && !gameOver && dropOwner === null && gameStarted) {
      setBuzzedPlayer(player);
      if (soundEnabled && correctSound.current) {
        const audio = correctSound.current.cloneNode();
        audio.volume = 0.3;
        audio.play().catch(() => {});
      }
    }
  }, [buzzedPlayer, gameOver, dropOwner, gameStarted, soundEnabled]);

  const handleAnswerSubmit = useCallback(() => {
    if (!buzzedPlayer) return;
    clearInterval(timerRef.current);

    const userAnswer = (playerAnswer || '').trim().toLowerCase();
    const correctAnswer = (currentQuestion.answer || '').trim().toLowerCase();

    if (userAnswer && correctAnswer && userAnswer === correctAnswer) {
      playCorrectSound();
      setScores((prev) => ({
        ...prev,
        [`player${buzzedPlayer}`]: prev[`player${buzzedPlayer}`] + 10
      }));
      // Показ правильного ответа под вопросом и короткая пауза
      setAnswerReveal(currentQuestion.answer);
      const owner = buzzedPlayer;
      setShowFeedback({ type: 'correct', player: owner });
      setBuzzedPlayer(null);
      setPlayerAnswer('');
      setTimeout(() => {
        setDropOwner(owner);
      }, 1800);
    } else {
      playWrongSound();
      setScores((prev) => ({
        ...prev,
        [`player${buzzedPlayer}`]: Math.max(0, prev[`player${buzzedPlayer}`] - 5)
      }));
      setCurrentPlayer(buzzedPlayer === 1 ? 2 : 1);
      setCurrentQuestionIndex((idx) => {
        const arr = questions[selectedCategory] || [];
        return arr.length ? (idx + 1) % arr.length : 0;
      });
      setShowFeedback({
        type: 'wrong',
        player: buzzedPlayer,
        correctAnswer: currentQuestion.answer
      });
    }
    setBuzzedPlayer(null);
    setPlayerAnswer('');
    setTimeout(() => setShowFeedback(null), 2500);
  }, [buzzedPlayer, playerAnswer, currentQuestion, playCorrectSound, playWrongSound, selectedCategory]);

  const handleTimeout = useCallback(() => {
    setShowFeedback({ type: 'timeout', player: buzzedPlayer });
    setBuzzedPlayer(null);
    setPlayerAnswer('');
    setCurrentPlayer((p) => (p === 1 ? 2 : 1));
    setTimeout(() => setShowFeedback(null), 2500);
  }, [buzzedPlayer]);

  const handleCategorySelect = useCallback((id) => {
    if (gameOver || !gameStarted) return;
    const arr = questions[id] || [];
    if (!arr.length) {
      setShowFeedback({ type: 'noQuestions' });
      setTimeout(() => setShowFeedback(null), 2000);
      return;
    }
    setSelectedCategory(id);
    setCurrentQuestionIndex(0);
    setBuzzedPlayer(null);
    setPlayerAnswer('');
    setDropOwner(null);
    setAnswerReveal(null);
  }, [gameOver, gameStarted]);

  const startGame = useCallback(() => {
    // Выбираем случайную категорию и вопрос
    const filled = Object.entries(questions)
      .filter(([, arr]) => Array.isArray(arr) && arr.length > 0)
      .map(([id]) => Number(id));
    const randomCat = filled[Math.floor(Math.random() * filled.length)];
    setSelectedCategory(randomCat);
    setCurrentQuestionIndex(Math.floor(Math.random() * (questions[randomCat] || []).length));
    setGameStarted(true);
  }, []);

  const resetGame = useCallback(() => {
    setBoard(Array(COLS).fill(null).map(() => Array(ROWS).fill(null)));
    setScores({ player1: 0, player2: 0 });
    setCurrentPlayer(1);
    setGameOver(false);
    setWinner(null);
    setWinningLine([]);
    setCurrentQuestionIndex(0);
    setBuzzedPlayer(null);
    setPlayerAnswer('');
    setDropOwner(null);
    setAnswerReveal(null);
    setShowFeedback(null);
    setRound(r => r + 1);
    setGameStarted(false);
    clearInterval(timerRef.current);
  }, []);


  const nextRound = useCallback(() => {
    // Сохраняем счёт, чистим поле/плашки/подсказки, стартуем новый раунд
    setBoard(Array(COLS).fill(null).map(() => Array(ROWS).fill(null)));
    setGameOver(false);
    setWinner(null);
    setWinningLine([]);
    setBuzzedPlayer(null);
    setPlayerAnswer('');
    setDropOwner(null);
    setAnswerReveal(null);
    setShowFeedback(null);
    setAnswerReveal(null);
    setRound(r => r + 1);

    const filled = Object.entries(questions)
      .filter(([, arr]) => Array.isArray(arr) && arr.length > 0)
      .map(([id]) => Number(id));
    const randomCat = filled[Math.floor(Math.random() * filled.length)];
    setSelectedCategory(randomCat);
    setCurrentQuestionIndex(Math.floor(Math.random() * (questions[randomCat] || []).length));
    setGameStarted(true);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e) => {
      if (!gameStarted || gameOver) return;
      if (e.key === '1' && !buzzedPlayer && dropOwner === null) handleBuzz(1);
      else if (e.key === '2' && !buzzedPlayer && dropOwner === null) handleBuzz(2);
      else if (e.key === 'Enter' && buzzedPlayer && playerAnswer.trim()) handleAnswerSubmit();
    };
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [gameStarted, gameOver, buzzedPlayer, dropOwner, playerAnswer, handleBuzz, handleAnswerSubmit]);

  const isWinningCell = (col, row) => winningLine.some(cell => cell.col === col && cell.row === row);

  // START SCREEN
  if (!gameStarted) {
  return <StartScreen onStart={startGame} />;
}

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 text-white">
      {/* Весь основной экран — в одной зоне без вертикального скролла */}
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-3 sm:py-4 h-screen box-border flex flex-col gap-3 overflow-hidden">

        {/* Верхняя панель */}
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="p-2 rounded-lg bg-white/15 hover:bg-white/25 transition-colors"
              title={soundEnabled ? "Выключить звук" : "Включить звук"}
            >
              {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </button>
            <span className="text-xs sm:text-sm text-white/70">Раунд {round}</span>
          </div>

          {/* Заголовок в капсуле */}
<div className="px-5 py-2 rounded-full bg-gradient-to-r from-pink-500 to-fuchsia-600 shadow-lg
                flex items-center gap-3 ring-4 ring-yellow-400/60">
  <FourChipsIcon className="h-7 w-auto" />
  <span className="text-white font-extrabold tracking-wide text-xl sm:text-2xl">
    BATTLE FOR FOUR
  </span>
  <span className="text-yellow-300 text-2xl sm:text-3xl">🏆</span>
</div>




          
              <button
                className="mt-3 mr-2 px-5 py-2 bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 rounded-xl text-white font-bold text-sm"
                onClick={nextRound}
              >
                ⏭ Следующий раунд
              </button>
<button
            onClick={resetGame}
            className="flex items-center gap-2 px-3 py-2 bg-white/15 hover:bg-white/25 rounded-lg text-sm transition-colors"
          >
            <RotateCcw size={16} />
            Новая игра
          </button>
        </header>

        {/* КАТЕГОРИИ — компактно в одну строку */}
        <div className="w-full">
          <div className="grid grid-cols-5 gap-2">
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => handleCategorySelect(cat.id)}
                className={`bg-gradient-to-br ${cat.color} rounded-lg p-3 sm:p-4 shadow-lg transition-all
                  ${selectedCategory === cat.id ? 'ring-4 ring-yellow-400 scale-[1.02]' : 'hover:scale-[1.02]'}
                  ${gameOver || dropOwner !== null ? 'opacity-60 cursor-not-allowed' : ''}
                `}
                disabled={gameOver || dropOwner !== null}
                title={cat.name}
              >
                <div className="text-2xl sm:text-3xl mb-1">{cat.icon}</div>
                <div className="font-bold text-[12px] sm:text-sm leading-tight">{cat.name}</div>
              </button>
            ))}
          </div>
        </div>

        {/* ОСНОВНАЯ СЕТКА: Игрок 1 — Центр (вопрос+поле+ответ) — Игрок 2 */}
        <div className="grid grid-cols-12 gap-3 flex-1 min-h-0">
          {/* Игрок 1 */}
          <div className={`col-span-12 sm:col-span-3 lg:col-span-2 rounded-xl p-4 border text-center
            ${currentPlayer === 1 && !buzzedPlayer && !dropOwner ? 'bg-red-600/30 border-red-400 ring-1 ring-red-400' : 'bg-red-600/20 border-red-500/30'}
            ${buzzedPlayer === 1 ? 'ring-2 ring-yellow-400' : ''}`}>
            <User className="text-red-300 mx-auto mb-1" size={28} />
            <h3 className="text-lg font-bold">Игрок 1</h3>
            <p className="text-2xl font-extrabold my-1">{scores.player1}</p>
            {!buzzedPlayer && !gameOver && dropOwner === null && (
              <button onClick={() => handleBuzz(1)} className="w-full bg-red-600 hover:bg-red-700 px-3 py-2 rounded-lg font-bold text-sm">
                Хочу ответить! 
              </button>
            )}
            {buzzedPlayer === 1 && <div className="text-xs text-red-200 mt-1 animate-pulse">Отвечает…</div>}
          </div>

          {/* Центр: вопрос + поле + ответ — фиксируем трёхрядную сетку */}
          <div className="col-span-12 sm:col-span-6 lg:col-span-8 min-h-0">
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 sm:p-4 h-full 
                            grid grid-rows-[auto,1fr,auto] border border-white/20 min-h-0 overflow-hidden">
              {/* Вопрос + таймер */}
              <div className="text-center mb-2">
                <div className="text-[13px] sm:text-sm font-semibold text-yellow-300">
                  Категория: {categories.find(c => c.id === selectedCategory)?.name}
                </div>
                <div className="bg-white/15 rounded-md px-3 py-2 mt-1">
                  <p className="text-lg sm:text-xl font-semibold leading-snug">{currentQuestion.question}</p>
                </div>
                <div className="flex justify-center items-center gap-2 text-white/80 mt-1 text-sm">
                {answerReveal && (
                  <div className="mt-2 text-white/90 text-[13px] sm:text-sm">
                    <span className="font-semibold">Правильный ответ:</span>{' '}
                    <span className="font-bold">{answerReveal}</span>
                  </div>
                )}
            
                  {dropOwner ? (
                    <span className="animate-pulse">Игрок {dropOwner}, выберите столбец</span>
                  ) : buzzedPlayer ? (
                    <span className={timer <= 10 ? 'text-red-400 animate-pulse' : ''}>
                      Игрок {buzzedPlayer} отвечает: {timer} c
                    </span>
                  ) : null /* ← убрали “Время на ответ: 30 c” */}
                </div>
              </div>

              {/* Игровое поле — центр, 7×7, уменьшенные фишки + анимация победы */}
<div
  className="min-h-0 overflow-hidden flex items-center justify-center"
  style={{
    '--cell': 'clamp(23px, 5vh, 36px)',   // ← размер фишки чуть меньше
    '--gap':  'clamp(5px, 0.9vh, 9px)',   // расстояние между фишками
  }}
>
  {/* Синий контейнер ровно по размеру сетки */}
  <div
    className="bg-blue-800/80 backdrop-blur-sm rounded-xl shadow-2xl border border-blue-600/50 flex items-center justify-center"
    style={{
      width:  `calc(${COLS} * var(--cell) + ${(COLS - 1)} * var(--gap))`,
      height: `calc(${ROWS} * var(--cell) + ${(ROWS - 1)} * var(--gap))`,
    }}
  >
    {/* keyframes для победной анимации */}
    <style>{`
      @keyframes winTwinkle {
        0%   { transform: scale(0.6) rotate(0deg);   opacity: 0; }
        50%  { transform: scale(1.15) rotate(12deg); opacity: 1; }
        100% { transform: scale(0.9)  rotate(0deg);  opacity: .85; }
      }
      @keyframes winGlow {
        0%   { box-shadow: 0 0 0 rgba(250,204,21,0); }
        100% { box-shadow: 0 0 18px rgba(250,204,21,.45); }
      }
    `}</style>

    {/* 7 колонок; клик по всей колонке */}
    <div
      className="grid"
      style={{
        gridTemplateColumns: `repeat(${COLS}, var(--cell))`,
        gap: 'var(--gap)',
      }}
    >
      {[...Array(COLS)].map((_, colIndex) => (
        <div
          key={`col-${colIndex}`}
          onClick={() => handleColumnClick(colIndex)}
          className="flex flex-col"
          style={{
            gap: 'var(--gap)',
            height: `calc(${ROWS} * var(--cell) + ${(ROWS - 1)} * var(--gap))`,
            cursor: 'pointer',
          }}
        >
          {[...Array(ROWS)].map((__, rowIndex) => {
            const cellValue = board[colIndex][rowIndex];

            // Подсветка ТОЛЬКО у победной четвёрки и ТОЛЬКО при победе
            const isWinCell =
              gameOver &&
              winner !== 'draw' &&
              winningLine?.some(c => c.col === colIndex && c.row === rowIndex);

            return (
              <div
                key={`c${colIndex}-r${rowIndex}`}
                style={{
                  width:  'var(--cell)',
                  height: 'var(--cell)',
                  animation: isWinCell ? 'winGlow 600ms ease-out 1 forwards' : 'none',
                }}
                className={`relative rounded-full border-2 flex items-center justify-center
                  ${
                    cellValue === 1 ? 'bg-red-500 border-red-300'
                  : cellValue === 2 ? 'bg-blue-500 border-blue-300'
                  : 'bg-transparent border-blue-400/70'
                  }`}
              >
                {isWinCell && (
                  <>
                    {/* мягкое свечение поверх фишки */}
                    <span className="absolute inset-0 rounded-full bg-yellow-400/30 blur-sm" />
                    {/* ⭐ с лёгким миганием/масштабом */}
                    <span
                      className="relative text-yellow-300 select-none"
                      style={{
                        fontSize: 'calc(var(--cell) * 0.6)',
                        animation: 'winTwinkle 900ms ease-in-out 2',
                      }}
                    >
                      ★
                    </span>
                  </>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  </div>
</div>

              {/* Ввод ответа — снизу, не наезжает */}
              <div className="mt-3">
                <div className="flex gap-2">
                  <input
                    ref={inputRef}
                    type="text"
                    value={playerAnswer}
                    onChange={(e) => setPlayerAnswer(e.target.value)}
                    placeholder="Введите ваш ответ…"
                    disabled={!buzzedPlayer || dropOwner !== null}
                    className="flex-1 px-3 py-2 rounded-lg bg-white/20 text-white placeholder-white/60 border border-white/30 focus:outline-none focus:ring-2 focus:ring-yellow-400 disabled:opacity-50 text-sm"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && buzzedPlayer && playerAnswer.trim()) {
                        handleAnswerSubmit();
                      }
                    }}
                  />
                  <button
                    onClick={handleAnswerSubmit}
                    disabled={!buzzedPlayer || !playerAnswer.trim() || dropOwner !== null}
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg.gray-500 text-white font-bold rounded-lg text-sm"
                  >
                    Ответить
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Игрок 2 */}
          <div className={`col-span-12 sm:col-span-3 lg:col-span-2 rounded-xl p-4 border text-center
            ${currentPlayer === 2 && !buzzedPlayer && !dropOwner ? 'bg-blue-600/30 border-blue-400 ring-1 ring-blue-400' : 'bg-blue-600/20 border-blue-500/30'}
            ${buzzedPlayer === 2 ? 'ring-2 ring-yellow-400' : ''}`}>
            <User className="text-blue-300 mx-auto mb-1" size={28} />
            <h3 className="text-lg font-bold">Игрок 2</h3>
            <p className="text-2xl font-extrabold my-1">{scores.player2}</p>
            {!buzzedPlayer && !gameOver && dropOwner === null && (
              <button onClick={() => handleBuzz(2)} className="w-full bg-blue-600 hover:bg-blue-700 px-3 py-2 rounded-lg font-bold text-sm">
                Хочу ответить! 
              </button>
            )}
            {buzzedPlayer === 2 && <div className="text-xs text-blue-200 mt-1 animate-pulse">Отвечает…</div>}
          </div>
        </div>

        {/* FEEDBACK / GAME OVER */}
        {showFeedback && (
          <div className={`fixed top-3 right-3 z-50 p-3 rounded-xl shadow-lg backdrop-blur-md border text-sm
            ${showFeedback.type === 'correct' ? 'bg-green-500/90 border-green-400'
            : showFeedback.type === 'wrong' ? 'bg-red-500/90 border-red-400'
            : showFeedback.type === 'timeout' ? 'bg-yellow-500/90 border-yellow-400'
            : 'bg-blue-500/90 border-blue-400'}`}>
            {showFeedback.type === 'correct' && <div className="text-white font-bold">✅ Правильно! Игрок {showFeedback.player}, выберите столбец.</div>}
            {showFeedback.type === 'wrong' && (
              <div className="text-white">
                <div className="font-bold">❌ Неправильно!</div>
                <div className="text-xs">Правильный ответ: {showFeedback.correctAnswer}</div>
              </div>
            )}
            {showFeedback.type === 'timeout' && <div className="text.white font-bold">⏰ Время вышло! Ход переходит к другому игроку.</div>}
            {showFeedback.type === 'noQuestions' && <div className="text-white font-bold">ℹ️ В этой категории пока нет вопросов.</div>}
          </div>
        )}

        {gameOver && (
          <div className="fixed inset-x-0 bottom-3 flex justify-center px-3">
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/20 max-w-xl w-full text-center">
              {winner === 'draw' ? (
                <>
                  <div className="text-yellow-300 text-2xl font-bold mb-2">Ничья! 🤝</div>
                  <p className="text-white/80">Поле заполнено, но никто не собрал 4 подряд</p>
                </>
              ) : (
                <>
                  <div className="text-yellow-300 text-2xl font-bold mb-2">🎉 Игрок {winner} победил! 🎉</div>
                  <p className="text-white/80">Итоговый счёт: {scores.player1} — {scores.player2}</p>
                </>
              )}
              <button
                className="mt-3 mr-2 px-5 py-2 bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 rounded-xl text-white font-bold text-sm"
                onClick={nextRound}
              >
                ⏭ Следующий раунд
              </button>
              <button
                className="mt-3 px-5 py-2 bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 rounded-xl text-white font-bold text-sm"
                onClick={resetGame}
              >
                🔄 Новая игра
              </button>
            </div>
          </div>
        )}

        {/* Аудио */}
        <audio ref={correctSound} preload="auto">
          <source src={correctSoundUrl} type="audio/mpeg" />
          <source src="/sounds/correct.ogg" type="audio/ogg" />
        </audio>
        <audio ref={wrongSound} preload="auto">
          <source src={wrongSoundUrl} type="audio/mpeg" />
          <source src="/sounds/wrong.ogg" type="audio/ogg" />
        </audio>
      </div>
    </div>
  );
};

export default TriviaGame;