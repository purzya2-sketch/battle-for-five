import React, { useState, useEffect, useRef, useCallback, useMemo, useLayoutEffect } from 'react';
// Иконки
import {
  User,
  Volume2,
  VolumeX,
  Shuffle,
  Info,
  BarChart2,
  Home,
  Keyboard,
  Timer,
  Trophy,
  Target,
} from 'lucide-react';

import { questions as questionsRaw } from './localQuestions';
import PlayerStats from './PlayerStats';
import { usePlayerStats } from './usePlayerStats';
import { db, auth, authReady, ref, onValue, update, set } from "./firebase";

// NOTE: патч добавляет автосейв, оверлеи и мобильную панель ответа

/* =================== I18N =================== */
const i18n = {
  ru: {
    clickToPlay: 'Нажми, чтобы играть',
    questionPlaceholder: 'Здесь появится вопрос',
    round: 'Раунд',
    rules: 'Правила',
    stats: 'Статистика',
    nextQuestion: 'Новый вопрос',
    catSwitch: 'Выбираем категорию…',
    catNew: 'Новая категория: {c}',
    statsTitle: 'Статистика',
    statsCorrect: '✅ Верные ответы',
    statsWrong: '❌ Неверные ответы',
    statsWins: '🏆 Победы',
    statsPts: '⭐ Очки',
    statsTip: 'Подсказка: очки копятся за правильные ответы и победы.',
    reset: 'Сбросить',
    newGame: 'Новая игра',
    chooseCategory: 'Выбрать категорию',
    choosing: 'Выбираем...',
    changeHint: 'Нажмите для смены',
    player: 'Игрок',
    wantAnswer: 'Хочу ответить!',
    answering: 'Отвечает…',
    secondChance: 'Второй шанс…',
    answerPlaceholder: 'Введите ваш ответ…',
    answerBtn: 'Ответить',
    correctShort: ' Правильно!',
    wrongShort: ' Неправильно!',
    rightAnswer: 'Правильный ответ: {a}',
    nextPlayer: 'Игрок, ваш ход!',
    timeout: ' Время вышло! Ход переходит к другому игроку.',
    timeoutFirst: ' Время вышло! Игрок, ваш ход!',
    draw: 'Ничья! 🤝',
    finalScore: 'Итоговый счёт: {s1} — {s2}',
    winner: '🎉 Игрок {p} победил! 🎉',
    newGameBtn: '🔄 Новая игра',
    close: 'Закрыть',
    names: 'Имена игроков',
    cancel: 'Отмена',
    save: 'Сохранить',
    yourName: 'Ваше имя',
    modesTitle: 'Выберите режим',
    cat: {
      general: 'Общие вопросы',
      history: 'История',
      geography: 'География',
      modern_music: 'Современная музыка',
      literature: 'Литература',
      cinema: 'Кино',
    },
    modeHints: {
      quick: '🟢 Быстрая: вы + бот',
      local: '🔵 Локальная: 2 игрока на одном устройстве',
      group: '🟣 Групповая: игра с друзьями по приглашениям',
      random: '🟡 Случайная: сервер подбирает партнера',
    },
    quick: 'Быстрая',
    local: 'Локальная',
    group: 'Групповая',
    random: 'Случайная',
     idleHint: 'Нажмите 1/2, чтобы ответить первым',
  },
  he: {
    clickToPlay: 'לחצו כדי לשחק',
    round: 'סיבוב',
    rules: 'חוקים',
    stats: 'סטטיסטיקה',
    statsTitle: 'סטטיסטיקה',
    catSwitch: 'מחליפים קטגוריה…',
    catNew: 'חדשה: {c}',
    statsCorrect: '✅ תשובות נכונות',
    statsWrong: '❌ תשובות שגויות',
    statsWins: '🏆 ניצחונות',
    statsPts: '⭐ נקודות',
    statsTip: 'טיפ: נקודות נצברות עבור תשובות נכונות וניצחונות.',
    reset: 'איפוס',
    newGame: 'משחק חדש',
    chooseCategory: 'בחר קטגוריה',
    choosing: 'בוחר...',
    nextQuestion: 'שאלה חדשה',
    changeHint: 'לחץ כדי לשנות',
    player: 'שחקן',
    wantAnswer: 'אני רוצה לענות!',
    answering: 'עונה…',
    secondChance: 'הזדמנות שנייה…',
    answerPlaceholder: 'הקלד/י תשובה…',
    answerBtn: 'לענות',
    correctShort: ' נכון! שחקן {p}, שים/י אסימון.',
    wrongShort: ' לא נכון!',
    rightAnswer: 'התשובה הנכונה: {a}',
    nextPlayer: 'שחקן {p}, תורך!',
    timeout: ' תם הזמן! התור עובר לשחקן השני.',
    timeoutFirst: ' תם הזמן! שחקן {p}, תורך!',
    draw: 'תיקו! 🤝',
    finalScore: 'תוצאה סופית: {s1} — {s2}',
    winner: '🎉 שחקן {p} ניצח! 🎉',
    newGameBtn: '🔄 משחק חדש',
    close: 'סגור',
    questionPlaceholder: 'כאן תופיע השאלה',
    names: 'שמות שחקנים',
    cancel: 'בטל',
    save: 'שמור',
    yourName: 'השם שלך',
    modesTitle: 'בחרו מצב',
    cat: {
      general: 'שאלות כלליות',
      history: 'היסטוריה',
      geography: 'גאוגרפיה',
      modern_music: 'מוזיקה עכשווית',
      literature: 'ספרות',
      cinema: 'קולנוע',
    },
    modeHints: {
      quick: '🟢 מהיר: אתם + בוט',
      local: '🔵 מקומי: 2 שחקנים באותו מכשיר',
      group: '🟣 קבוצתי: עם חברים בהזמנה',
      random: '🟡 אקראי: השרת מוצא יריב',
    },
    quick: 'מהיר',
    local: 'מקומי',
    group: 'קבוצתי',
    random: 'אקראי',
    idleHint: 'לחצו 1/2 כדי לענות ראשונים',
  },
};
const format = (s, vars = {}) => s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? '') + '');
const getBotLabel = (lng) => (lng === 'he' ? '🤖 בוט' : '🤖 Бот');
// === viewport fix: --svh (реальная высота) и --kb-inset (клавиатура) ===
const useMobileViewportFix = () => {
  useEffect(() => {
    const apply = () => {
      const vv = window.visualViewport;
      const vh = vv?.height ?? window.innerHeight;
      const kb = Math.max(0, window.innerHeight - vh);
      document.documentElement.style.setProperty('--svh', `${vh}px`);
      document.documentElement.style.setProperty('--kb-inset', `${kb}px`);
    };
    apply();
    window.addEventListener('resize', apply);
    window.visualViewport?.addEventListener('resize', apply);
    return () => {
      window.removeEventListener('resize', apply);
      window.visualViewport?.removeEventListener('resize', apply);
    };
  }, []);
};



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
/* =================== BRAND =================== */
const Logo = () => (
  <img
    src="/logo-battle-for-5-stack.svg"
    alt="Battle For 5"
    className="mx-auto w-[min(92vw,1100px)] h-auto drop-shadow-xl"
    draggable="false"
  />
);


const LogoHeader = () => (
  <img
    src="/logo-horizontal-v2.svg"
    alt="Battle For Five"
    className="select-none h-10 sm:h-12 md:h-14 w-auto"
    style={{ objectFit: 'contain' }}
    draggable="false"
  />
);
const SHOW_GAME_LOGO = false; // включите true, когда захотите вернуть логотип в игре


/* =================== CONSTS =================== */
const categoryKeyById = {
  0: 'general',
  1: 'history',
  2: 'geography',
  3: 'modern_music',
  4: 'literature',
  5: 'cinema',
};
const baseCategories = [
  { id: 0, color: 'from-amber-400 to-yellow-500', icon: '❓' },
  { id: 1, color: 'from-red-500 to-red-600', icon: '📚' },
  { id: 2, color: 'from-green-500 to-green-600', icon: '🌍' },
  { id: 3, color: 'from-purple-500 to-purple-600', icon: '🎵' },
  { id: 4, color: 'from-blue-500 to-blue-600', icon: '📖' },
  { id: 5, color: 'from-orange-500 to-orange-600', icon: '🎬' },
];

// helpers (ОДИН раз)
const makeEmptyBoard = () =>
  Array.from({ length: COLS }, () => Array(ROWS).fill(null));

const normalizeBoard = (raw) => {
  if (!raw) return makeEmptyBoard();

  return Array.from({ length: COLS }, (_, c) => {
    const colRaw = raw[c] ?? raw[String(c)] ?? null;

    // фиксированная длина столбца
    const out = Array(ROWS).fill(null);

    if (Array.isArray(colRaw)) {
      for (let r = 0; r < ROWS; r++) out[r] = colRaw[r] ?? null;
    } else if (colRaw && typeof colRaw === 'object') {
      // сохраняем ИСХОДНЫЕ индексы ("6":2 -> out[6] = 2)
      for (const k of Object.keys(colRaw)) {
        const idx = Number(k);
        if (Number.isInteger(idx) && idx >= 0 && idx < ROWS) out[idx] = colRaw[k];
      }
    }
    return out;
  });
};


const ROWS = 8;       // высота
const COLS = 10;      // ширина
const WIN_LENGTH = 5; // теперь «5 в ряд»
const ANSWER_TIME = 15;
const NEXT_Q_DELAY = 1500;
const BUZZ_WINDOW_MS = 2000;   // окно для второго игрока после первого баззера
const BOT_DROP_DELAY_MS = 2000; // задержка броска фишки ботом после правильного ответа

/* =================== Helpers =================== */
const normalize = (s) =>
  (s ?? '')
    .toString()
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[""«»„]/g, '"')
    .replace(/[\u2013\u2014–—-]/g, '-')
    .replace(/[^a-z\u0590-\u05FFа-я0-9" \-]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const isCorrect = (user, correct) => {
  const a = normalize(user);
  const b = normalize(correct);
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.length >= 4 && b.includes(a)) return true;
  if (b.length >= 4 && a.includes(b)) return true;
  return false;
};


const MobileFooterHUD = ({ hint, kind = 'info', onHome, muted, toggleMute, onRules }) => (
  <div
    className="fixed bottom-0 inset-x-0 z-40 pointer-events-none"
    style={{ transform: 'translateY(calc(-1 * var(--kb-inset, 0px)))' }}
  >
    <div className="mx-auto max-w-5xl px-2 pb-[calc(env(safe-area-inset-bottom,0px)+8px)] pointer-events-auto">
      <div
        className={[
          'rounded-2xl shadow-lg backdrop-blur-md border',
          kind === 'success' ? 'bg-emerald-500/20 border-emerald-400/30' :
          kind === 'warn'    ? 'bg-amber-500/20 border-amber-400/30'   :
          kind === 'danger'  ? 'bg-rose-500/20 border-rose-400/30'     :
                               'bg-gradient-to-r from-fuchsia-500/20 via-violet-500/20 to-sky-500/20 border-white/15'
        ].join(' ')}
      >
        <div className="flex items-center gap-2 px-3 py-2">
        <button
  onClick={(e) => {
    e.stopPropagation();
    console.log('[HUD] home click');
    if (typeof onHome === 'function') {
      onHome();
    } else {
      console.warn('[HUD] onHome is undefined');
    }
  }}
  className="p-2 rounded-lg bg-white/10 hover:bg-white/20 active:scale-95 pointer-events-auto"
>
  <Home className="w-5 h-5" />
</button>


          <button onClick={toggleMute} className="p-2 rounded-lg bg-white/10 hover:bg-white/20 active:scale-95">{muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}</button>

          <div className="flex-1 text-center">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-white/15 border border-white/20 text-sm sm:text-base">
              <span className="inline-block w-2 h-2 rounded-full bg-white/70 animate-pulse" />
              <span className="truncate">{hint}</span>
            </span>
          </div>

          <button onClick={onRules} className="p-2 rounded-lg bg-white/10 hover:bg-white/20 active:scale-95"><Info className="w-5 h-5" /></button>
        </div>
      </div>
    </div>
  </div>
);

// === ВЫПЛЫВАЮЩАЯ КЛАВИАТУРА (RU/HE) ===
const CustomKeyboardFloating = ({
  
  visible,
  lang = 'ru',                 // 'ru' | 'he'
  onClose,
  onInput,
  onBackspace,
  onSpace,
  onSubmit,
  onToggleLang,                  // если хочешь вручную переключать раскладку
}) => {
   const boxRef = useRef(null);

 // когда клавиатура видима — меряем её высоту и пишем в --kb-custom
 useLayoutEffect(() => {
   if (!visible) {
     document.documentElement.style.setProperty('--kb-custom', '0px');
     return;
   }
   const apply = () => {
     const h = boxRef.current?.offsetHeight || 0;
    document.documentElement.style.setProperty('--kb-custom', `${h}px`);
   };
   apply();
  window.addEventListener('resize', apply);
  return () => window.removeEventListener('resize', apply);
 }, [visible]);
  // компактные ряды кнопок — только нужные символы
  const LAYOUTS = {
  ru: [
    ['1','2','3','4','5','6','7','8','9','0'],
    ['Й','Ц','У','К','Е','Н','Г','Ш','Щ','З'],
    ['Х','Ъ','Ф','Ы','В','А','П','Р','О','Л'],
    ['Д','Ж','Э','Я','Ч','С','М','И','Т','Ь'],
    ['Б','Ю']
  ],
  he: [
    ['1','2','3','4','5','6','7','8','9','0'],
    ['ק','ר','א','ט','ו','ן','ם','פ'],
    ['ש','ד','ג','כ','ע','י','ח','ל'],
    ['ז','ס','ב','ה','נ','מ','צ','ת'],
    ['ץ','ך','ף']
  ]
};


  const rows = LAYOUTS[lang] || LAYOUTS.ru;

  return (
    <div
      className="fixed inset-0 z-[60] pointer-events-none"
      aria-hidden={!visible}
    >
      {/* полупрозрачный фон */}
      <div
        className={`absolute inset-0 bg-black/40 transition-opacity duration-200 ${visible ? 'opacity-100 pointer-events-auto' : 'opacity-0'}`}
        onClick={onClose}
      />

      {/* сам ящик с клавишами */}
      <div
  ref={boxRef}
  className={[
    "absolute bottom-0 inset-x-0 transition-transform duration-300 pointer-events-auto",
      "bg-transparent backdrop-blur-md border-t border-white/10",

    "pt-1 pb-[calc(env(safe-area-inset-bottom,0px)+4px)] shadow-lg"
  ].join(' ')}
  style={{ transform: visible ? 'translateY(0)' : 'translateY(110%)' }}
>

        {/* хедер с «ручкой», язык и действия */}
        <div className="flex items-center justify-center px-3 pb-1">
  <div className="w-10 h-1 rounded-full bg-white/20" />
</div>


        {/* ряды клавиш */}
        <div className="px-2 space-y-1">
          {rows.map((row, i) => (
            <div key={i} className="flex justify-center gap-1">
              {row.map((k) => (
                <button
  key={k}
  onClick={() => onInput(k)}
  className="flex-1 max-w-[9%] px-1.5 py-1.5 rounded-lg bg-indigo-500/80 hover:bg-indigo-500 active:scale-95 text-white text-sm sm:text-base"
>
  {k}
</button>

              ))}
            </div>
          ))}
          {/* служебные клавиши */}
          <div className="flex items-center justify-between pt-1 px-2 gap-2">
  {/* слева */}
  <div className="flex gap-1">
    <button onClick={onBackspace} className="px-2 py-1.5 rounded-lg bg-rose-500/80 text-white text-sm">⌫</button>
    <button onClick={onSpace} className="px-3 py-1.5 rounded-lg bg-white/15 text-white text-sm">Пробел</button>
  </div>

  {/* центр */}
  <button onClick={onSubmit} className="px-3 py-1.5 rounded-lg bg-emerald-600/85 text-white font-medium">
    ⏎ Отправить
  </button>

  {/* справа */}
  <div className="flex gap-1">
    {onToggleLang && (
      <button onClick={onToggleLang} className="px-2 py-1.5 rounded-lg bg-white/10 text-white text-sm" title="Сменить раскладку">
        {lang === 'he' ? 'АБ' : 'אב'}
      </button>
    )}
    <button onClick={onClose} className="px-2 py-1.5 rounded-lg bg-white/10 text-white text-sm">Свернуть</button>
  </div>
</div>

        </div>
      </div>
    </div>
  );
};

/* =================== GAME =================== */


const TriviaGame = () => {
  const [lang, setLang] = useState(() => localStorage.getItem('bf4_lang') || 'ru');
  const t = useCallback(
    (key, vars) => {
      const parts = key.split('.');
      let cur = i18n[lang];
      parts.forEach((p) => (cur = cur?.[p]));
      if (typeof cur !== 'string') return key;
      return format(cur, vars);
    },
    [lang]
  );
useMobileViewportFix();

  // вопросник: поддержка ru/he
  const questions =
    questionsRaw && (questionsRaw.ru || questionsRaw.he)
      ? questionsRaw[lang] || questionsRaw.ru || questionsRaw
      : questionsRaw;

  // уровень сложности (храним в localStorage)
  const [level, setLevel] = useState(() => localStorage.getItem('bf4_level') || 'beginner');
  useEffect(() => { localStorage.setItem('bf4_level', level); }, [level]);

  // пул вопросов категории с учётом формата файла и выбранного уровня
  const getCategoryPool = useCallback((catId) => {
    const cat = questions?.[catId];
    if (!cat) return [];
    if (Array.isArray(cat)) return cat;                               // старый формат: массив без уровней
    if (cat?.[level] && Array.isArray(cat[level])) return cat[level]; // новый формат: beginner/advanced
    return [...(cat?.beginner || []), ...(cat?.advanced || [])];      // fallback: склейка
  }, [questions, level]);

  // учёт уже заданных вопросов в текущем раунде (по категориям)
  const [usedQuestions, setUsedQuestions] = useState({}); // { [catId]: number[] }
  const resetUsedQuestions = useCallback(() => setUsedQuestions({}), []);
// Глобальный реестр вопросов, заданных в этом раунде (по тексту)
const askedThisRoundRef = useRef(new Set());
const clearAskedThisRound = useCallback(() => {
  askedThisRoundRef.current = new Set();
}, []);
// Кто уже пытался ответить на ЭТОМ вопросе (сбрасывается при смене вопроса)
const attemptedThisQRef = useRef(new Set()); // values: 1 | 2

// Жёсткая блокировка любых новых нажатий до следующего вопроса
const lockBuzzRef = useRef(false);



  // выбрать случайный ИНДЕКС вопроса в категории без повторов в текущем раунде
  const pickUniqueIndex = useCallback((catId) => {
  const pool = getCategoryPool(catId);
  if (!pool.length) return 0;

  const usedArr = usedQuestions[catId] || [];
  const usedSet = new Set(usedArr);

  // 1) кандидаты, которых ещё не задавали в этом раунде (глобально)
  const notAsked = [];
  for (let i = 0; i < pool.length; i++) {
    if (usedSet.has(i)) continue;
    const key = normalize(pool[i]?.question || JSON.stringify(pool[i]));
    if (!askedThisRoundRef.current.has(key)) notAsked.push(i);
  }

  let candidates = notAsked;

  // 2) если вдруг всё уже спрашивали — хотя бы избегаем повторов по индексу категории
  if (candidates.length === 0) {
    for (let i = 0; i < pool.length; i++) if (!usedSet.has(i)) candidates.push(i);
  }

  // 3) и это закончилось — начинаем новый круг внутри категории
  if (candidates.length === 0) {
    candidates = [...Array(pool.length).keys()];
    setUsedQuestions(prev => ({ ...prev, [catId]: [] }));
  }
const idx = candidates[Math.floor(Math.random() * candidates.length)];
  const pickedKey = normalize(pool[idx]?.question || JSON.stringify(pool[idx]));


  askedThisRoundRef.current.add(pickedKey);
  setUsedQuestions(prev => ({ ...prev, [catId]: [ ...(prev[catId] || []), idx ] }));

  return idx;
}, [getCategoryPool, usedQuestions]);


  // Режим игры
  
  const [gameMode, setGameMode] = useState(null); // 'quick' | 'local' | 'group' | 'random' | null
  const needsRoom = gameMode === 'group' || gameMode === 'random';



  const [selectedCategory, setSelectedCategory] = useState(null);
  const [categorySelectionMode, setCategorySelectionMode] = useState(true); // true — главная, false — игровая
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinHighlight, setSpinHighlight] = useState(null);
  const [spinDone, setSpinDone] = useState(false);

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const categoryQuestions = selectedCategory != null ? getCategoryPool(selectedCategory) : [];
  const currentQuestion = categoryQuestions[currentQuestionIndex] || { question: '', answer: '' };
// как только в UI установился конкретный вопрос — пометим его,
// чтобы не выбирать этот же вопрос повторно в текущем раунде
useEffect(() => {
  if (selectedCategory == null) return;
  const q = categoryQuestions[currentQuestionIndex];
  if (!q) return;

  const key = normalize(q.question || JSON.stringify(q));
  askedThisRoundRef.current.add(key);
  

  // синхронизируем локальный список "использованных индексов" для этой категории
  setUsedQuestions(prev => {
    const arr = prev[selectedCategory] || [];
    if (arr.includes(currentQuestionIndex)) return prev;
    return { ...prev, [selectedCategory]: [...arr, currentQuestionIndex] };
  });
}, [selectedCategory, currentQuestionIndex, categoryQuestions]);

  const [showAnswer, setShowAnswer] = useState(false);
  const [revealAnswer, setRevealAnswer] = useState(null);
  const [answerForQText, setAnswerForQText] = useState(null); // текст вопроса, для которого показываем ответ

  const [playerAnswer, setPlayerAnswer] = useState('');
// --- экранная клавиатура ---
const [kbVisible, setKbVisible] = useState(false);
const KB_HEIGHT = 340; // если твоя клавиатура выше/ниже — поменяй число

const [kbLang, setKbLang] = useState(lang === 'he' ? 'he' : 'ru');
useEffect(() => { setKbLang(lang === 'he' ? 'he' : 'ru'); }, [lang]);

const openKB = useCallback(() => setKbVisible(true), []);
const closeKB = useCallback(() => setKbVisible(false), []);
const toggleKBLang = useCallback(() => setKbLang(v => (v === 'he' ? 'ru' : 'he')), []);

const [buzzedPlayer, setBuzzedPlayer] = useState(null);
const [secondChance, setSecondChance] = useState(null);
const answeringPlayer = buzzedPlayer || secondChance;
const [buzzQueue, setBuzzQueue] = useState([]);
const [firstBuzzAt, setFirstBuzzAt] = useState(null);
const [typingStarted, setTypingStarted] = useState(false);
const [botTyped, setBotTyped] = useState('');

const resetTypingLocks = useCallback(() => {
  setTypingStarted(false);
  setFirstBuzzAt(null);
  setBotTyped('');
}, []);


const [roomId, setRoomId] = useState("");

const myClientId = useMemo(() => getMyClientId(), []);
const [mySeat, setMySeat] = useState(null); // 1 | 2 | null

const [playerName, setPlayerName] = useState("");
const [connected, setConnected] = useState(false);
// DEBUG: какой экран сейчас рендерится (без риска "before initialization")
useEffect(() => {
  console.log('[render] onHome =', categorySelectionMode, { gameMode, connected, roomId });
}, [categorySelectionMode, gameMode, connected, roomId]);

const [players, setPlayers] = useState({});
const [myNum, setMyNum] = useState(null);
// выйти из комнаты и разорвать подписку на onValue
const leaveRoom = useCallback(() => {
  if (!roomId) return;
  setConnected(false);
  setIsHost(false);
  setRoomId(''); // смена roomId отключит useEffect(onValue)
}, [roomId]);

// ты используешь setGameStarted в onValue
const [gameStarted, setGameStarted] = useState(false);
// Вернуться на главный экран
const backHome = useCallback(() => {
  console.log('[HUD] home click');
  console.log('[backHome] start');

  // 1) если были в онлайне — корректно отвяжемся
  try { leaveRoom(); } catch (e) { console.warn('[backHome] leaveRoom error', e); }

  // 2) ключевой сброс режимов/экранов
  setGameMode(null);              // чтобы гейт онлайна не перехватывал рендер
  setCategorySelectionMode(true); // показать Главную

  // 3) мягкий сброс UI/игры
  setGameStarted(false);
  setRoomId('');
  setSelectedCategory(null);
  setIsSpinning(false);
  setSpinHighlight(null);
  setSpinDone(false);

  setCurrentQuestionIndex(0);
  setShowAnswer(false);
  setRevealAnswer(null);
  setAnswerForQText(null);
  setPlayerAnswer('');

  setBuzzedPlayer(null);
  setSecondChance(null);
  setBuzzQueue([]);
  lockBuzzRef.current = false;
  attemptedThisQRef.current = new Set();

  clearAskedThisRound();
  resetUsedQuestions();

  // диагностика
  console.log('[state after-sync]', {
    categorySelectionMode, gameMode, connected, roomId
  });
  setTimeout(() => {
    console.log('[state after-100ms]', {
      categorySelectionMode, gameMode, connected, roomId
    });
  }, 100);

  console.log('[backHome] done');
}, [leaveRoom, clearAskedThisRound, resetUsedQuestions]);

// UI для онлайна
const [roomInput, setRoomInput] = useState('');
const [isHost, setIsHost] = useState(false);
const hostRejoinSentRef = useRef(false);
const lastNextRoundAtRef = useRef(0);
const lastHostRejoinAtRef = useRef(0);

const genRoomCode = () => Math.random().toString(36).slice(2, 8).toUpperCase();

const roomRef = useMemo(() => (roomId ? ref(db, `rooms/${roomId}`) : null), [roomId]);
// безопасно записать патч в комнату
const pushRoom = (patch) => {
  if (roomRef) update(roomRef, { ...patch, _ts: Date.now() });
};
// создать комнату
const createRoom = useCallback(async () => {
  
  const code = genRoomCode();
  setRoomId(code);
  setIsHost(true);

  const emptyBoard = Array(COLS).fill(null).map(() => Array(ROWS).fill(null));
  await set(ref(db, `rooms/${code}`), {
  createdAt: Date.now(),
  host: myClientId,
  players: { p1: { uid: myClientId, name: (playerNames[1] || (lang === 'he' ? 'שחקן 1' : 'Игрок 1')) }, p2: { uid: null, name: '' } },
  scores: { player1: 0, player2: 0 },
  level: level,                // <-- В КОРНЕ, не внутри scores
  board: emptyBoard,
  currentPlayer: 1,
  selectedCategory: null,
  currentQuestionIndex: null,  // <-- null, чтобы хост выбрал первый вопрос
  buzzedPlayer: null,
  gameOver: false,
  winner: null,
  _ts: Date.now(),
});


  // отметим вход хоста
  try { update(ref(db, `rooms/${code}`), { _hostRejoinAt: Date.now() }); } catch {}


  setConnected(true);
  setCategorySelectionMode(false);
}, [setCategorySelectionMode]);

// войти в комнату
const joinRoom = useCallback(async () => {
  const code = roomInput.trim().toUpperCase();
  if (!code) return;
  
  setIsHost(false);
  setRoomId(code);
  setConnected(true); // пропускаем гейт; данные подтянет listener
  setCategorySelectionMode(false);
}, [roomInput, setCategorySelectionMode]);

/* =================== профиль/имена =================== */
const defaultNames = lang === 'he'
  ? { 1: 'שחקן 1', 2: 'שחקן 2' }
  : { 1: 'Игрок 1', 2: 'Игрок 2' };

/* имена, которыми подписаны карточки игроков */
/* имена, которыми подписаны карточки игроков */
const [playerNames, setPlayerNames] = useState(() => ({
  1: localStorage.getItem('bf4_p1') || defaultNames[1],
  2: defaultNames[2], // всегда по умолчанию; не читаем bf4_p2
}));

/* профиль — единственный источник имени с главной формы */
function readProfile() {
  const fallback = lang === 'he' ? 'שחקן' : 'Игрок';
  const storedP1 = (localStorage.getItem('bf4_p1') || '').trim();
  try {
    const p = JSON.parse(localStorage.getItem('playerProfile') || '{}');
    return {
      id: p.playerId || (crypto?.randomUUID ? crypto.randomUUID() : String(Date.now())),
      name: storedP1 || p.displayName || fallback,
      isBot: false,
    };
  } catch {
    return {
      id: (crypto?.randomUUID ? crypto.randomUUID() : String(Date.now())),
      name: storedP1 || fallback,
      isBot: false,
    };
  }
}

const [profile, setProfile] = useState(() => readProfile());
const [profileName, setProfileName] = useState(() => profile.name);

/* если профиль получил имя, а у игрока 1 ещё дефолт — подтянем */
useEffect(() => {
  const def1ru = 'Игрок 1';
  const def1he = 'שחקן 1';
  const isDef = playerNames[1] === def1ru || playerNames[1] === def1he || !playerNames[1];
  const clean = (profile?.name || '').trim();
  if (clean && isDef) {
    setPlayerNames(prev => ({ ...prev, 1: clean }));
    localStorage.setItem('bf4_p1', clean);
  }
}, [profile?.name]); 

/* сохранить имя с главной формы — с учётом моего места (seat) */
const saveProfileName = useCallback(() => {
  const clean =
    (profileName || '').trim() ||
    (lang === 'he' ? 'שחקן' : 'Игрок');

  const next = {
    playerId:
      profile?.id ||
      (crypto?.randomUUID ? crypto.randomUUID() : String(Date.now())),
    displayName: clean,
  };

  // локально обновляем профиль
  localStorage.setItem('playerProfile', JSON.stringify(next));
  setProfile({ id: next.playerId, name: clean, isBot: false });

  // офлайн/локал — как и раньше считаем, что это имя игрока 1
  if (!needsRoom) {
    localStorage.setItem('bf4_p1', clean);
    setPlayerNames((prev) => ({ ...prev, 1: clean }));
    return;
  }

  // онлайн: пишем имя в свой слот (p1/p2) и отправляем в комнату
  const seat = mySeat === 2 ? 2 : 1; // если seat ещё не определился — считаем p1
  setPlayerNames((prev) => ({ ...prev, [seat]: clean }));

  try {
    if (roomId && seat) {
      const key = seat === 2 ? 'p2' : 'p1';
      update(ref(db, `rooms/${roomId}/players/${key}`), { name: clean }).catch(() => {});
    }
  } catch {}

  // важно: НЕ перезаписываем bf4_p1, если я сижу на месте 2 — иначе с гостевого устройства вы
  // случайно затрёте локальное имя хозяина
  if (seat === 1) {
    localStorage.setItem('bf4_p1', clean);
  }
}, [profile?.id, profileName, lang, needsRoom, mySeat, roomId]);


// подписка на состояние комнаты
const resetForNewRound = useCallback(() => {
  clearAllTimers();

  // 1) Локально обнуляем очки
  setScores({ player1: 0, player2: 0 });
  setBoard(makeEmptyBoard()); // очистить доску локально

  attemptedThisQRef.current.clear();
  lockBuzzRef.current = false;
  setFirstBuzzAt(null);
  setTypingStarted(false);

  // 2) Если это онлайн-матч и вы ХОСТ — сбрасываем состояние комнаты в Firebase
  if (needsRoom && roomRef && isHost) {
    const emptyBoard = Array(COLS).fill(null).map(() => Array(ROWS).fill(null));
    pushRoom({
      board: emptyBoard,
      scores: { player1: 0, player2: 0 },
      currentPlayer: 1,
      selectedCategory: null,
      currentQuestionIndex: null,
      buzzedPlayer: null,
      gameOver: false,
      winner: null
    });
  }

  // отметим, что в этом матче уже обнулили счёт
  scoresClearedRef.current = true;

  // остальной локальный сброс
  setCurrentPlayer(1);
  setGameOver(false);
  setWinner(null);
  setWinningLine([]);

  setCurrentQuestionIndex(0);
  setBuzzedPlayer(null);
  setSecondChance(null);
  setPlayerAnswer('');
  setDropOwner(null);
  setShowFeedback(null);
  setShowAnswer(false);
  setRevealAnswer(null);
  setAnswerForQText(null);

  setBuzzQueue([]);
  setNoBuzzStreak(0);

  setSelectedCategory(null);
  setSpinHighlight(null);
  setSpinDone(false);
  setIsSpinning(false);

  setRound(r => r + 1);
  matchStartedRef.current = false;
  resetTypingLocks();
  resetUsedQuestions();
  clearAskedThisRound();
}, [needsRoom, roomRef, isHost, resetTypingLocks, resetUsedQuestions]);
// стартуем авто-выбор ТОЛЬКО когда уже НЕ на главной
useEffect(() => {
  if (!categorySelectionMode && selectedCategory == null) {
    const randomId = Math.floor(Math.random() * baseCategories.length);
    setSelectedCategory(randomId);
    setCurrentQuestionIndex(pickUniqueIndex(randomId));
  }
}, [categorySelectionMode, selectedCategory, pickUniqueIndex]);




  const chooseInitialCategoryQuestion = useCallback(() => {
  // Берём только те категории, где реально есть вопросы (учитываем язык и level)
  const available = baseCategories
    .map(c => c.id)
    .filter(id => getCategoryPool(id).length > 0);

  if (!available.length) {
    // Нет вопросов ни в одной категории — просто выходим
    return;
  }

  const catId = available[Math.floor(Math.random() * available.length)];
  const idx = pickUniqueIndex(catId);

  setSelectedCategory(catId);
  setCurrentQuestionIndex(idx);
  setSpinHighlight(null);
  setIsSpinning(false);
  setSpinDone(true);
  resetTypingLocks();

  setShowFeedback({ type: 'category_chosen', catId });
  setTimeout(() => setShowFeedback(null), 1500);

  pushRoom({ selectedCategory: catId, currentQuestionIndex: idx, buzzedPlayer: null });
}, [getCategoryPool, pickUniqueIndex, resetTypingLocks]);


useEffect(() => {
  if (!roomId) return;
// имена игроков + профиль ДОЛЖНЫ быть объявлены до useEffect с onValue
  const r = ref(db, `rooms/${roomId}`); // локальная стабильная ссылка
  const off = onValue(r, (snap) => {
    // ВАЖНО: сначала читаем data
    const data = snap.val() || {};

    // === определяем хоста по данным комнаты (важно при повторном входе) ===
    const isHostNow = !needsRoom || (data.host === myClientId);
    if (isHostNow !== isHost) setIsHost(isHostNow);


    // кто хост? (создатель комнаты)
// важно: без этого при повторном входе creator не станет isHost=true
if (needsRoom) {
  const amHost = data.host === myClientId;
  if (amHost !== isHost) setIsHost(amHost);
}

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


   // host: запрос «Следующий раунд» (таймстемп + антидубль)
if (needsRoom && isHost &&
    typeof data._nextRoundRequest === 'number' &&
    data._nextRoundRequest !== lastNextRoundAtRef.current) {
  lastNextRoundAtRef.current = data._nextRoundRequest;
  resetForNewRound(); // сброс комнаты в БД (делает хост)
  update(ref(db, `rooms/${roomId}`), { _nextRoundRequest: null }).catch(() => {});
}

// host: повторный вход хоста = полный сброс
if (needsRoom && isHostNow && typeof data._hostRejoinAt === 'number' &&
    data._hostRejoinAt !== lastHostRejoinAtRef.current) {
  lastHostRejoinAtRef.current = data._hostRejoinAt;
  resetForNewRound();
}

// host: автовыбор категории/вопроса если их нет
    if (needsRoom && isHostNow) {
      const noCat = (typeof data.selectedCategory !== 'number');
      const noIdx = !Number.isInteger(data.currentQuestionIndex);
      if (noCat || noIdx) {
        setTimeout(() => { try { chooseInitialCategoryQuestion(); } catch {} }, 0);
      }
    }

    // ==== обычная синхронизация полей комнаты ====
    if (data.board) setBoard(normalizeBoard(data.board));
    if (data.scores) setScores(data.scores);
    if (typeof data.currentPlayer === 'number') setCurrentPlayer(data.currentPlayer);
    if (data.buzzedPlayer === 1 || data.buzzedPlayer === 2 || data.buzzedPlayer === null) {
      setBuzzedPlayer(data.buzzedPlayer);
    }
    if (typeof data.selectedCategory === 'number' || data.selectedCategory === null) {
      setSelectedCategory(data.selectedCategory);
    }
    if (Number.isInteger(data.currentQuestionIndex)) {
      setCurrentQuestionIndex(data.currentQuestionIndex);
    }
    if (typeof data.level === 'string' && data.level !== level) setLevel(data.level);

    if (typeof data.gameOver === 'boolean') setGameOver(data.gameOver);
    if ('winner' in data) setWinner(data.winner);
  });

  return () => off();
}, [roomId, needsRoom, isHost, mySeat, myClientId, playerNames, lang, resetForNewRound, chooseInitialCategoryQuestion]);

// Хост при входе/повторном входе в комнату помечает это в БД — триггер для полного сброса
useEffect(() => {
  if (needsRoom && isHost && roomId && !hostRejoinSentRef.current) {
    hostRejoinSentRef.current = true;
    update(ref(db, `rooms/${roomId}`), { _hostRejoinAt: Date.now() }).catch(() => {});
  }
}, [needsRoom, isHost, roomId]);


// сбрасывает “замки печати” и окно второго нажатия
const [dropOwner, setDropOwner] = useState(null);
const [scores, setScores] = useState({ player1: 0, player2: 0 });
const [board, setBoard] = useState(
  Array(COLS).fill(null).map(() => Array(ROWS).fill(null))
);

useEffect(() => {
  setBoard(Array(COLS).fill(null).map(() => Array(ROWS).fill(null)));
}, []);

const [currentPlayer, setCurrentPlayer] = useState(1);
const [timer, setTimer] = useState(ANSWER_TIME);
const [gameOver, setGameOver] = useState(false);
const [winner, setWinner] = useState(null);

const [soundEnabled, setSoundEnabled] = useState(true);
const [winningLine, setWinningLine] = useState([]);
const [showFeedback, setShowFeedback] = useState(null);
const [round, setRound] = useState(1);
const [lastMove, setLastMove] = useState(null);
const [dropAnim, setDropAnim] = useState(null);
const [showRules, setShowRules] = useState(false);
// Показывать ли полный текст вопроса (оверлей)
const [showFullQ, setShowFullQ] = useState(false);



  const [autoSpinNextRound, setAutoSpinNextRound] = useState(false); // авто-спин, если бот выиграл прошлый раунд

  useEffect(() => {
  if (gameMode === 'quick') {
    setPlayerNames((prev) => ({ ...prev, 2: getBotLabel(lang) }));
  }
}, [lang, gameMode]);
// под клавиатуру (visualViewport) — двигаем нижний отступ
useEffect(() => {
  const vv = window.visualViewport;
  if (!vv) return;
  const onResize = () => {
    const inset = Math.max(0, vv.height + vv.offsetTop - window.innerHeight);
    document.documentElement.style.setProperty('--kb-inset', inset + 'px');
  };
  vv.addEventListener('resize', onResize);
  vv.addEventListener('scroll', onResize);
  onResize();
  return () => {
    vv.removeEventListener('resize', onResize);
    vv.removeEventListener('scroll', onResize);
    document.documentElement.style.removeProperty('--kb-inset');
  };
}, []);

  // Esc закрывает модалку правил
useEffect(() => {
  const onKey = (e) => { if (e.key === 'Escape') setShowRules(false); };
  if (showRules) window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey);
}, [showRules]);

  const [openStatsFor, setOpenStatsFor] = useState(null);
const [noBuzzStreak, setNoBuzzStreak] = useState(0);


  // таймеры/ссылки
  const nextQTimerRef = useRef(null);
  const timerRef = useRef(null);
  const buzzWaitRef = useRef(null);
  const botBuzzTimer = useRef(null);
  const botActionTimerRef = useRef(null);
  const scoresClearedRef = useRef(false);

  

  // звуки / DOM refs
  const dropSound = useRef(null);
  const correctSound = useRef(null);
  const wrongSound = useRef(null);
  const buzzSound = useRef(null);
  const gridRef = useRef(null);
  const inputRef = useRef(null);
   const dropAnimSafeRef = useRef(null); // таймер-фолбэк для очистки dropAnim
useEffect(() => {
  return () => {
    if (dropAnimSafeRef.current) clearTimeout(dropAnimSafeRef.current);
  };
}, []);
  // профиль/имена
  
  // sounds unlock
  useEffect(() => {
    const unlock = () => {
      [buzzSound, wrongSound, correctSound, dropSound].forEach((ref) => {
        const el = ref.current;
        if (!el) return;
        const m = el.muted;
        el.muted = true;
        el.play().then(() => { el.pause(); el.currentTime = 0; el.muted = m; }).catch(() => {});
      });
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // stats
  const { stats, answer: statsAnswer, gameStart, gameEnd, resetPlayer } =
    usePlayerStats(['player1', 'player2']);
  const matchStartedRef = useRef(false);

  // старт партии
  useEffect(() => {
    if (selectedCategory != null && !matchStartedRef.current) {
      matchStartedRef.current = true;
      gameStart();
    }
  }, [selectedCategory, gameStart]);

  /* ------- SOUNDS ------- */
  const playCorrectSound = useCallback(() => soundEnabled && correctSound.current?.play().catch(() => {}), [soundEnabled]);
  const playWrongSound   = useCallback(() => soundEnabled && wrongSound.current?.play().catch(() => {}), [soundEnabled]);
  const playWinSound     = useCallback(() => {
    if (!soundEnabled || !correctSound.current) return;
    try {
      correctSound.current.currentTime = 0;
      correctSound.current.play().catch(() => {});
      setTimeout(() => { try { correctSound.current.currentTime = 0; correctSound.current.play().catch(() => {}); } catch {} }, 220);
      setTimeout(() => { try { correctSound.current.currentTime = 0; correctSound.current.play().catch(() => {}); } catch {} }, 440);
    } catch {}
  }, [soundEnabled]);

  /* ------- WIN CHECK ------- */
  const checkWinner = useCallback((boardArg, col, row, player) => {
    if (player === null) return { hasWinner: false, line: [] };
    const dirs = [
      { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 1, y: -1 }
    ];
    for (let { x, y } of dirs) {
      const line = [{ col, row }];
      let count = 1;
      let c = col + x, r = row + y;
      while (c >= 0 && c < COLS && r >= 0 && r < ROWS && boardArg[c][r] === player) { line.push({ col: c, row: r }); count++; c += x; r += y; }
      c = col - x; r = row - y;
      while (c >= 0 && c < COLS && r >= 0 && r < ROWS && boardArg[c][r] === player) { line.unshift({ col: c, row: r }); count++; c -= x; r -= y; }
      if (count >= WIN_LENGTH) return { hasWinner: true, line };
    }
    return { hasWinner: false, line: [] };
  }, []);

  /* ------- DROP ANIM ------- */
 const startDrop = (col, row, player) => {
  const wrap = gridRef.current;
  if (!wrap) return;

  const firstCell = wrap.querySelector('[data-cell]');
  const cellRect  = firstCell ? firstCell.getBoundingClientRect() : null;
  const cell = cellRect ? cellRect.width : 56;

  let gap = 8;
  const c00 = wrap.querySelector('[data-cell="0-0"]');
  const c10 = wrap.querySelector('[data-cell="1-0"]');
  if (c00 && c10) {
    const r0 = c00.getBoundingClientRect();
    const r1 = c10.getBoundingClientRect();
    gap = Math.max(0, Math.round(r1.left - r0.left - cell));
  }

  const left  = col * (cell + gap) + (cell - 44) / 2;
  const color = player === 1 ? '#ef4444' : '#3b82f6';

  // если раньше уже был фолбэк — очистим
  if (dropAnimSafeRef.current) {
    clearTimeout(dropAnimSafeRef.current);
    dropAnimSafeRef.current = null;
  }

  setDropAnim({ left, y: -cell, color });
  requestAnimationFrame(() => {
    setDropAnim({ left, y: row * (cell + gap), color });
    // страховка: уберём «летающую» фишку сами, если transitionend вдруг не сработает
    dropAnimSafeRef.current = setTimeout(() => {
      setDropAnim(null);
dropAnimSafeRef.current = null;
    }, 1200); // чуть больше, чем transition: 800ms
  });


  };

  /* ===== SMART BOT HELPERS ===== */
  const getDropRowIdx = (b, c) => (b?.[c] ? b[c].lastIndexOf(null) : -1);

  const cloneBoardWithMove = (b, c, r, player) => {
    const nb = b.map(col => col.slice());
    nb[c][r] = player;
    return nb;
  };

  const colsWithImmediateWin = (b, player) => {
    const res = [];
    for (let c = 0; c < COLS; c++) {
      const r = getDropRowIdx(b, c);
      if (r === -1) continue;
      const nb = cloneBoardWithMove(b, c, r, player);
      if (checkWinner(nb, c, r, player).hasWinner) res.push({ c, r });
    }
    return res;
  };

  const lineLenFrom = (b, c, r, player, dx, dy) => {
    let cnt = 1;
    let x = c + dx, y = r + dy;
    while (x >= 0 && x < COLS && y >= 0 && y < ROWS && b[x][y] === player) { cnt++; x += dx; y += dy; }
    x = c - dx; y = r - dy;
    while (x >= 0 && x < COLS && y >= 0 && y < ROWS && b[x][y] === player) { cnt++; x -= dx; y -= dy; }
    return cnt;
  };

  const scoreMove = (b, c, r, player) => {
    const center = (COLS - 1) / 2;
    let score = 0;
    score += 10 - Math.abs(c - center);
    const lines = [
      lineLenFrom(b, c, r, player, 1, 0),
      lineLenFrom(b, c, r, player, 0, 1),
      lineLenFrom(b, c, r, player, 1, 1),
      lineLenFrom(b, c, r, player, 1, -1),
    ];
    const maxLine = Math.max(...lines);
    score += (maxLine - 1) * 3;
    if (maxLine === 3) score += 6;
    return score;
  };

  const pickSmartColumn = (b, playerMe = 2, playerOpp = 1) => {
  const available = [];
  for (let c = 0; c < COLS; c++) if (getDropRowIdx(b, c) !== -1) available.push(c);
  if (!available.length) return null;

  // 1) выигрыш сейчас
  const myWins = colsWithImmediateWin(b, playerMe);
  if (myWins.length) return myWins[0].c;

  // 2) блок немедленной победы оппонента
  const oppWins = colsWithImmediateWin(b, playerOpp);
  if (oppWins.length) return oppWins[0].c;

  let best = null, bestScore = -Infinity;

  for (const c of available) {
    const r = getDropRowIdx(b, c);
    const nb = cloneBoardWithMove(b, c, r, playerMe);

    // если отдаём немедленный выигрыш оппоненту — сильный штраф
    const oppImmediate = colsWithImmediateWin(nb, playerOpp).length;
    if (oppImmediate > 0) {
      const scBad = -1000 - 100 * oppImmediate;
      if (scBad > bestScore) { bestScore = scBad; best = c; }
      continue;
    }

    // базовый скор (центр + длины линий)
    let sc = scoreMove(nb, c, r, playerMe);

    // 3) «минимакс на 1 шаг»: насколько сильный лучший ответ у оппонента
    let worstReply = 0;
    for (let oc = 0; oc < COLS; oc++) {
      const or = getDropRowIdx(nb, oc);
      if (or === -1) continue;
      const nnb = cloneBoardWithMove(nb, oc, or, playerOpp);
      // если оппонент сразу выигрывает — это ужас
      if (checkWinner(nnb, oc, or, playerOpp).hasWinner) {
        worstReply = Math.max(worstReply, 100);
        continue;
      }
      // иначе — оценим его позиционную силу
      worstReply = Math.max(worstReply, scoreMove(nnb, oc, or, playerOpp));
    }
    // штрафуем наш ход за самый сильный потенциальный ответ соперника
    sc -= worstReply * 0.6;

    if (sc > bestScore) { bestScore = sc; best = c; }
  }

  return best ?? available[Math.floor(Math.random() * available.length)];
};

// Универсальная очистка всех таймеров
function clearAllTimers() {
  clearInterval(timerRef.current);
  clearTimeout(buzzWaitRef.current);
  clearTimeout(nextQTimerRef.current);
  clearTimeout(botBuzzTimer.current);
  clearTimeout(botActionTimerRef.current);
}
const resetToHome = useCallback(() => {
  leaveRoom();                    // <— разорвали подписку на room
  // локально
  setScores({ player1: 0, player2: 0 });
  setBoard(makeEmptyBoard());     // <— очистили локальную доску
  clearAllTimers();

  // онлайн-комната: у хоста сброс всего состояния
  if (needsRoom && roomRef && isHost) {
    const emptyBoard = Array(COLS).fill(null).map(() => Array(ROWS).fill(null));
    pushRoom({
      board: emptyBoard,
      scores: { player1: 0, player2: 0 },
      currentPlayer: 1,
      selectedCategory: null,
      currentQuestionIndex: null,
      buzzedPlayer: null,
      gameOver: false,
      winner: null
    });
  }

  scoresClearedRef.current = false;

  setCurrentPlayer(1);
  setGameOver(false);
  setWinner(null);
  setWinningLine([]);

  setCurrentQuestionIndex(0);
  setBuzzedPlayer(null);
  setSecondChance(null);
  setPlayerAnswer('');
  setDropOwner(null);
  setShowFeedback(null);
  setShowAnswer(false);
  setRevealAnswer(null);
  setAnswerForQText(null);
  setLastMove(null);
  setDropAnim(null);
  setBuzzQueue([]);
  setNoBuzzStreak(0);
  resetTypingLocks();

  setSpinHighlight(null);
  setIsSpinning(false);

  matchStartedRef.current = false;
  setRound(1);

  setSelectedCategory(null);
  setCategorySelectionMode(true);
  setGameMode(null);

  resetUsedQuestions();
  clearAskedThisRound();
}, [needsRoom, roomRef, isHost, resetTypingLocks, resetUsedQuestions]);

  /* ------- SPINNER ------- */
  

// Choose random category & first question, sync to room
const spinCategory = useCallback(() => {
  if (isSpinning) return;
  if (gameOver) resetForNewRound();

  setIsSpinning(true);
  setSpinDone(false);
  setSelectedCategory(null);
  setShowAnswer(false);
  setRevealAnswer(null);
  setAnswerForQText(null); // ← добавили
  setBuzzQueue([]);
  setShowFeedback({ type: 'category_switch' });
  const emptyBoard = Array(COLS).fill(null).map(()=>Array(ROWS).fill(null));
pushRoom({
  board: emptyBoard,
  currentPlayer: 1,
  gameOver: false,
  winner: null,
  selectedCategory: null,
  currentQuestionIndex: null,
  buzzedPlayer: null
});

  resetTypingLocks();

  const start = Date.now();
  const totalMs = 5000;
  let i = Math.floor(Math.random() * baseCategories.length);

  const tick = () => {
    const elapsed = Date.now() - start;
    setSpinHighlight(i % baseCategories.length);
    i++;
    if (elapsed < totalMs) {
      const progress = elapsed / totalMs;
      const delay = 80 + Math.pow(progress, 2) * 220;
      setTimeout(tick, delay);
    } else {
      const finalIndex = (i - 1) % baseCategories.length;
let chosen = baseCategories[finalIndex];

// Если в выбранной категории нет вопросов — подберём любую доступную
if (getCategoryPool(chosen.id).length === 0) {
  const avail = baseCategories.filter(c => getCategoryPool(c.id).length > 0);
  if (avail.length) {
    chosen = avail[Math.floor(Math.random() * avail.length)];
  }
}

setSpinHighlight(null);
setIsSpinning(false);
setSpinDone(true);
setSelectedCategory(chosen.id);
setCategorySelectionMode(false); // выйти из режима выбора, перейти к игре


setShowFeedback({ type: 'category_chosen', catId: chosen.id });
setTimeout(() => setShowFeedback(null), 1800);

const idx = pickUniqueIndex(chosen.id);
setCurrentQuestionIndex(idx);
resetTypingLocks();
pushRoom({
  selectedCategory: chosen.id,
  currentQuestionIndex: idx,
  buzzedPlayer: null
});


    }
  };
  tick();
}, [isSpinning, gameOver, resetForNewRound, pickUniqueIndex, resetTypingLocks, getCategoryPool]);



  /* ------- авто-старт спиннера в 1-м раунде ------- */
  useEffect(() => {
  const amHost = !needsRoom || isHost; // офлайн — все «хосты», онлайн — только реальный хост
  if (amHost && !categorySelectionMode && selectedCategory == null && round === 1 && !isSpinning && !spinDone) {
    const t = setTimeout(() => { try { spinCategory(); } catch {} }, 0);
    return () => clearTimeout(t);
  }
}, [needsRoom, isHost, categorySelectionMode, selectedCategory, round, isSpinning, spinDone, spinCategory]);

  // Если вопрос сменился — прячем раскрытый текст
useEffect(() => {
  setShowFullQ(false);
}, [currentQuestionIndex, selectedCategory]);
// ДОБАВЬ СЮДА второй эффект:
useEffect(() => {
 // Пришёл новый вопрос/смена категории — чистим локальные очереди и замки.
 setBuzzQueue([]);
 setBuzzedPlayer(null);
 setSecondChance(null);
 resetTypingLocks();
}, [currentQuestionIndex, selectedCategory, resetTypingLocks]);
// Новый вопрос/категория — по 1 попытке на игрока и без жёсткого замка
useEffect(() => {
  attemptedThisQRef.current = new Set();
  lockBuzzRef.current = false;
}, [currentQuestionIndex, selectedCategory]);

// Если сменился вопрос/категория — убираем "correct" из нижнего HUD
useEffect(() => {
  if (showFeedback?.type === 'correct') setShowFeedback(null);
}, [currentQuestionIndex, selectedCategory]);


  // авто-выбор категории в новом раунде, если прошлый раунд выиграл бот (игрок 2 в quick)
useEffect(() => {
  if (!autoSpinNextRound) return;
  if (categorySelectionMode) return;
  if (selectedCategory != null) return;
  if (isSpinning || spinDone) return;
  const t = setTimeout(() => {
    setAutoSpinNextRound(false);
    try { spinCategory(); } catch {}
  }, 0);
  return () => clearTimeout(t);
}, [autoSpinNextRound, categorySelectionMode, selectedCategory, isSpinning, spinDone, spinCategory]);

  const resetP2HumanDefault = useCallback(() => {
  const dn = lang === 'he' ? 'שחקן 2' : 'Игрок 2';
  setPlayerNames(prev => ({ ...prev, 2: dn }));
  try { localStorage.removeItem('bf4_p2'); } catch {}
}, [lang]);

// один раз обнуляем очки, когда выходим с главной на экран игры
useEffect(() => {
  if (categorySelectionMode) {
    // вернулись на главную — в следующей партии снова обнулим
    scoresClearedRef.current = false;
    return;
  }
  if (!scoresClearedRef.current) {
    const zero = { player1: 0, player2: 0 };
    setScores(zero);
    // в онлайне — пушим нули в комнату, чтобы подписка не вернула старые
    if (needsRoom && roomRef && isHost) {
      pushRoom({ scores: zero });
    }
    scoresClearedRef.current = true;
  }
}, [categorySelectionMode, needsRoom, roomId, isHost]); // <-- roomId вместо roomRef

/* ------- РЕЖИМЫ ------- */
const handleQuickPlay = () => {
  leaveRoom();              // <— ВАЖНО: отвязаться от комнаты
  setScores({ player1: 0, player2: 0 });
  scoresClearedRef.current = true;

  setGameMode('quick');
  setPlayerNames(prev => ({ ...prev, 2: getBotLabel(lang) }));
  setCategorySelectionMode(false);
};

const handleCreateLocal = () => {
  leaveRoom();              // <— ВАЖНО: отвязаться от комнаты
  setScores({ player1: 0, player2: 0 });
  scoresClearedRef.current = true;

  setGameMode('local');
  resetP2HumanDefault();
  setCategorySelectionMode(false);
};

const handleCreateGroup = () => {
  setScores({ player1: 0, player2: 0 });
  scoresClearedRef.current = true;

  setGameMode('group');
  resetP2HumanDefault();
  setCategorySelectionMode(false);
};

const handleRandomMatch = () => {
  setScores({ player1: 0, player2: 0 });
  scoresClearedRef.current = true;

  setGameMode('random');
  resetP2HumanDefault();
  setCategorySelectionMode(false);
};

  /* ------- МОЖНО ЛИ ЖАТЬ БАЗЗЕР ЭТОМУ ИГРОКУ? ------- */
  const canBuzzFor = useCallback((player) => {
    // запрет, если вопрос закрыт или у игрока уже была попытка
    if (lockBuzzRef.current) return false;
    if (attemptedThisQRef.current.has(player)) return false;
    // online: own seat only
    if (needsRoom) {
      if (!mySeat || player !== mySeat) return false;
    }
if (lockBuzzRef.current) return false;                 // вопрос «закрыт» до следующего
if (attemptedThisQRef.current.has(player)) return false; // у этого игрока попытка уже была

    if (selectedCategory == null || gameOver || dropOwner !== null) return false;

    if (typingStarted) return false; // как только кто-то реально начал вводить — запрет

    if (!buzzedPlayer && !secondChance) return true;

    if (buzzedPlayer && !secondChance) {
      if (player === buzzedPlayer) return false;
      if (buzzQueue.includes(player)) return false;
      if (!firstBuzzAt) return true;
      const withinWindow = Date.now() - firstBuzzAt <= BUZZ_WINDOW_MS;
      return withinWindow && !typingStarted;
    }

    return false;
  }, [selectedCategory, gameOver, dropOwner, typingStarted, buzzedPlayer, secondChance, buzzQueue, firstBuzzAt]);

  /* ------- BUZZ ------- */
  const handleBuzz = useCallback((player) => {
    if (!canBuzzFor(player)) return;

    clearTimeout(buzzWaitRef.current);
    setNoBuzzStreak(0);

    setBuzzQueue((q) => {
      if (q.includes(player)) return q;
      const next = [...q, player].slice(0, 2);
      return next;
    });

    if (!buzzedPlayer && !secondChance) {
      setBuzzedPlayer(player);
      setFirstBuzzAt(Date.now());
    }
    if (!buzzedPlayer && !secondChance) {
  pushRoom({ buzzedPlayer: player });
}


    if (soundEnabled && buzzSound.current) {
      try {
        const el = buzzSound.current;
        el.pause(); el.currentTime = 0; el.load();
        el.play().catch(() => {});
      } catch {}
    }
  }, [canBuzzFor, buzzedPlayer, secondChance, soundEnabled]);

  /* ------- Переход к следующему вопросу ------- */
const advanceToNextQuestion = useCallback((nextCurrentPlayer) => {
  const newCurrentPlayer = nextCurrentPlayer ?? (currentPlayer === 1 ? 2 : 1);
  // общий локальный сброс
setShowAnswer(false);
setBuzzedPlayer(null);
setSecondChance(null);
setBuzzQueue([]);
setPlayerAnswer('');
setRevealAnswer(null);
setAnswerForQText(null);
 setDropOwner(null);
 setCurrentPlayer(newCurrentPlayer);
attemptedThisQRef.current.clear();
lockBuzzRef.current = false;
setFirstBuzzAt(null);
setTypingStarted(false);

// Онлайн: только хост выбирает индекс и пушит в комнату.
 if (needsRoom && !isHost) return;

 if (selectedCategory != null) {
  const idx = pickUniqueIndex(selectedCategory);
  setCurrentQuestionIndex(idx);
  pushRoom({ board, currentPlayer: newCurrentPlayer, currentQuestionIndex: idx, buzzedPlayer: null });
} else {
  setCurrentQuestionIndex(0);
 pushRoom({ board, currentPlayer: newCurrentPlayer, buzzedPlayer: null });
}
}, [board, selectedCategory, pickUniqueIndex, currentPlayer]);



  const advanceToNextQuestionWithDelay = useCallback((ms, feedbackObj, nextCurrentPlayer) => {
    clearTimeout(nextQTimerRef.current);
    setShowFeedback(feedbackObj || null);
    nextQTimerRef.current = setTimeout(() => {
      setShowFeedback(null);
      advanceToNextQuestion(nextCurrentPlayer);
    }, ms);
  }, [advanceToNextQuestion]);

  /* ------- ОТВЕТ ------- */
  const handleAnswerSubmit = useCallback((forcedAnswer) => {
   const isForced = typeof forcedAnswer !== 'undefined';
  const currentAnsweringPlayer = buzzedPlayer || secondChance;
 if (!currentAnsweringPlayer) return;
 // если этот игрок уже пытался на ЭТОМ вопросе — просто игнорим повторный сабмит
 if (attemptedThisQRef.current.has(currentAnsweringPlayer)) return;
 // помечаем ПЕРЕД проверкой ответа, чтобы двойной тап не прошёл
  attemptedThisQRef.current.add(currentAnsweringPlayer);
    clearInterval(timerRef.current);
// лок — блокируем ввод на время обработки
 lockBuzzRef.current = true;

    const userAnswer = (forcedAnswer ?? playerAnswer ?? '').trim();
    const correctAnswer = (currentQuestion.answer || '').trim();
    const pid = currentAnsweringPlayer === 1 ? 'player1' : 'player2';

    if (isCorrect(userAnswer, correctAnswer)) {
      lockBuzzRef.current = true;
      playCorrectSound();
     setScores(prev => {
  const next = {
    ...prev,
    [`player${currentAnsweringPlayer}`]: prev[`player${currentAnsweringPlayer}`] + 10
  };
  pushRoom({
    scores: next,
    buzzedPlayer: null // право ответа снято, дальше будет ход/бросок
  });
  return next;
});

      statsAnswer(pid, { isCorrect: true });
      setDropOwner(currentAnsweringPlayer);
      setShowAnswer(true);
      setShowFeedback({ type: 'correct', player: currentAnsweringPlayer });
      setRevealAnswer(correctAnswer);
      setAnswerForQText((currentQuestion.question || '').toString());

      setBuzzedPlayer(null);
      setSecondChance(null);
      setBuzzQueue([]);
      setNoBuzzStreak(0);

      if (isForced) setTimeout(() => setPlayerAnswer(''), 800);
      else setPlayerAnswer('');
    } else {
      playWrongSound();
      setScores(prev => {
  const next = {
    ...prev,
    [`player${currentAnsweringPlayer}`]: Math.max(0, prev[`player${currentAnsweringPlayer}`] - 5)
  };
  pushRoom({ scores: next });
  return next;
});

      statsAnswer(pid, { isCorrect: false });
      setRevealAnswer(null);

      const other = currentAnsweringPlayer === 1 ? 2 : 1;
      const otherBuzzed = buzzQueue.includes(other);

      if (buzzedPlayer && !secondChance && otherBuzzed) {
        setBuzzedPlayer(null);
        setSecondChance(other);
        setShowFeedback({ type: 'handoff', nextPlayer: other });
resetTypingLocks();
pushRoom({ buzzedPlayer: other });

        
      } else {
        setBuzzedPlayer(null);
 lockBuzzRef.current = true;
        const nextCur = currentAnsweringPlayer === 1 ? 2 : 1;
        advanceToNextQuestionWithDelay(NEXT_Q_DELAY, { type: 'no_second_buzz' }, nextCur);
      }

      if (isForced) setTimeout(() => setPlayerAnswer(''), 800);
      else setPlayerAnswer('');
    }
  }, [
    buzzedPlayer,
    secondChance,
    playerAnswer,
    currentQuestion,
    playCorrectSound,
    playWrongSound,
    statsAnswer,
    buzzQueue,
    advanceToNextQuestionWithDelay,
    resetTypingLocks
  ]);
/* ------- КЛИК ПО КОЛОНКЕ (бросок фишки) ------- */
const handleColumnClick = useCallback((colIndex) => {
  if (gameOver || selectedCategory == null) return;
  if (dropAnim) return;                            // пока летит предыдущая фишка — нельзя
  if (dropOwner === null) return;                  // нет права броска
  if (buzzedPlayer !== null || secondChance !== null) return;

  // находим САМУЮ НИЖНЮЮ свободную ячейку в колонке
  const rowIndex = getDropRowIdx(board, colIndex); // lastIndexOf(null) с защитой
  if (rowIndex < 0) return;

  const player = dropOwner;

  // анимация падения
  startDrop(colIndex, rowIndex, player);

  // иммутабельно собираем новую доску
  const newBoard = board.map((col, i) =>
    i === colIndex ? col.map((v, r) => (r === rowIndex ? player : v)) : col.slice()
  );

  setBoard(newBoard);
  // сразу синхронизируем с комнатой, чтобы onValue не «стёр» локальный ход
  pushRoom({ board: newBoard });

  setLastMove({ col: colIndex, row: rowIndex, t: Date.now() });

  // звук
  try {
    if (soundEnabled && dropSound.current) {
      dropSound.current.currentTime = 0;
      dropSound.current.play().catch(() => {});
    }
  } catch {}

  // проверка победы
  const { hasWinner, line } = checkWinner(newBoard, colIndex, rowIndex, player);
  if (hasWinner) {
    clearInterval(timerRef.current);
    setGameOver(true);
    setWinner(player);
    setWinningLine(line);
    playWinSound();

    setDropOwner(null);
    setShowAnswer(false);
    setRevealAnswer(null);
    setAnswerForQText(null);
    setBuzzQueue([]);

    gameEnd(player === 1 ? 'player1' : 'player2');

    pushRoom({ board: newBoard, gameOver: true, winner: player });
    return;
  }

  // проверка на ничью
  const full = newBoard.every(c => c.every(cell => cell !== null));
  if (full) {
    setGameOver(true);
    setWinner('draw');
    setDropOwner(null);
    setShowAnswer(false);
    setRevealAnswer(null);
    setAnswerForQText(null);
    setBuzzQueue([]);
    pushRoom({ board: newBoard, gameOver: true, winner: 'draw' });
    return;
  }

  // обычное окончание хода: право броска снимаем, передаём ход и задаём новый вопрос
  setDropOwner(null);
  const newCurrentPlayer = currentPlayer === 1 ? 2 : 1;
  setCurrentPlayer(newCurrentPlayer);
  setShowAnswer(false);
  setBuzzQueue([]);
  setNoBuzzStreak(0);

  if (selectedCategory != null) {
    const idx = pickUniqueIndex(selectedCategory);
    setCurrentQuestionIndex(idx);
    pushRoom({
      board: newBoard,
      currentPlayer: newCurrentPlayer,
      currentQuestionIndex: idx,
      buzzedPlayer: null
    });
  } else {
    pushRoom({
      board: newBoard,
      currentPlayer: newCurrentPlayer,
      buzzedPlayer: null
    });
  }

  setRevealAnswer(null);
  setAnswerForQText(null);
  resetTypingLocks();
}, [
  board, gameOver, selectedCategory, dropAnim, dropOwner,
  buzzedPlayer, secondChance, soundEnabled, checkWinner,
  playWinSound, gameEnd, currentPlayer, pickUniqueIndex, resetTypingLocks
]);


  /* ------- TIMEOUT ------- */
  const handleTimeout = useCallback(() => {
  const currentAnsweringPlayer = buzzedPlayer || secondChance;
  if (!currentAnsweringPlayer) return;
  // таймаут = использованная попытка
  attemptedThisQRef.current.add(currentAnsweringPlayer);

  if (buzzedPlayer && !secondChance) {
    const other = buzzedPlayer === 1 ? 2 : 1;
    const otherBuzzed = buzzQueue.includes(other);
    if (otherBuzzed) {
      setBuzzedPlayer(null);
      setSecondChance(other);
      setShowFeedback({ type: 'handoff', nextPlayer: other });
      resetTypingLocks();
      pushRoom({ buzzedPlayer: other });
    } else {
      const nextCur = currentAnsweringPlayer === 1 ? 2 : 1;
      advanceToNextQuestionWithDelay(NEXT_Q_DELAY, { type: 'timeout_nobuzz' }, nextCur);
    }
  } else {
    
    const nextCur = currentAnsweringPlayer === 1 ? 2 : 1;
    advanceToNextQuestionWithDelay(NEXT_Q_DELAY, { type: 'timeout' }, nextCur);
  }

  setPlayerAnswer('');
  setRevealAnswer(null);
  setShowAnswer(false);
  setAnswerForQText(null); // ← добавили
}, [buzzedPlayer, secondChance, buzzQueue, advanceToNextQuestionWithDelay, resetTypingLocks]);


  /* ------- TIMER ------- */
  useEffect(() => {
    if (!gameOver && (buzzedPlayer || secondChance) && selectedCategory != null) {
      setTimer(ANSWER_TIME);
      clearInterval(timerRef.current);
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
  }, [buzzedPlayer, secondChance, gameOver, selectedCategory, handleTimeout]);

  // как только человек начал печатать — блокируем баззеры
  useEffect(() => {
    if (!typingStarted && (buzzedPlayer || secondChance) === 1 && playerAnswer.trim().length > 0) {
      setTypingStarted(true);
    }
  }, [playerAnswer, buzzedPlayer, secondChance, typingStarted]);

  // как только бот «написал» хоть что-то — тоже блокируем баззеры
  useEffect(() => {
    if (!typingStarted && (buzzedPlayer || secondChance) === 2 && botTyped.trim().length > 0) {
      setTypingStarted(true);
    }
  }, [botTyped, buzzedPlayer, secondChance, typingStarted]);

  /* ------- 10 секунд на «кто нажмёт?» -> смена категории ------- */
  useEffect(() => {
    if (selectedCategory != null && !gameOver && dropOwner === null && !buzzedPlayer && !secondChance) {
      clearTimeout(buzzWaitRef.current);
      buzzWaitRef.current = setTimeout(() => {
        setBuzzQueue([]);
        setSpinDone(false);
        setShowFeedback({ type: 'category_switch' });
        resetTypingLocks();
        spinCategory();
      }, 10000);
    } else {
      clearTimeout(buzzWaitRef.current);
    }
    return () => clearTimeout(buzzWaitRef.current);
  }, [selectedCategory, gameOver, dropOwner, buzzedPlayer, secondChance, isSpinning, spinCategory, resetTypingLocks]);

  // при показе нового вопроса (сменился индекс) — если никто не отвечает, убедимся, что замки сняты
  useEffect(() => {
    if (selectedCategory != null && dropOwner === null && !buzzedPlayer && !secondChance) {
      resetTypingLocks();
    }
  }, [currentQuestionIndex, selectedCategory, dropOwner, buzzedPlayer, secondChance, resetTypingLocks]);
// Фокусируем инпут, когда кто-то нажал на кнопку
useEffect(() => {
  if (buzzedPlayer && inputRef.current) {
    inputRef.current.focus();
  }
}, [buzzedPlayer]);
// когда показали нашу клавиатуру — прокрутить активный инпут в видимую область
useEffect(() => {
 if (!kbVisible) return;
 const el = inputRef.current;
 if (!el) return;
 // на всякий случай обновим запас (если высота изменилась)
 try { el.style.scrollMarginBottom = 'calc(var(--kb-custom,0px) + var(--kb-inset,0px) + 96px)'; } catch {}
 el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
}, [kbVisible, answeringPlayer]);




  /* ------- ГОРЯЧИЕ КЛАВИШИ ------- */
  useEffect(() => {
    const h = (e) => {
      if (categorySelectionMode) return;
      if (selectedCategory == null || gameOver) return;
      if (e.key === '1' && canBuzzFor(1)) handleBuzz(1);
      else if (e.key === '2' && canBuzzFor(2)) handleBuzz(2);
      else if (e.key === 'Enter' && (buzzedPlayer || secondChance) && playerAnswer.trim()) handleAnswerSubmit();
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [categorySelectionMode, selectedCategory, gameOver, buzzedPlayer, secondChance, playerAnswer, handleBuzz, handleAnswerSubmit, canBuzzFor]);

  /* ------- БОТ: БУЗЗ и ОТВЕТ (только в quick) ------- */
  const BOT = {
  buzzChance: 0.7,
  buzzDelay: [400, 3200],
  answerDelay: [800, 4000],
  correctChance: 0.65, // было 0.55
  };
  const randMs = (min, max) => Math.floor(min + Math.random() * (max - min));

  // Бот пытается нажать
  useEffect(() => {
    if (gameMode !== 'quick') return;
    if (selectedCategory == null || gameOver) return;
    if (dropOwner !== null) return;

    clearTimeout(botBuzzTimer.current);

    if (Math.random() >= BOT.buzzChance) return;

    const delay = randMs(BOT.buzzDelay[0], BOT.buzzDelay[1]);
    botBuzzTimer.current = setTimeout(() => {
      if (canBuzzFor(2)) handleBuzz(2);
    }, delay);

    return () => clearTimeout(botBuzzTimer.current);
  }, [gameMode, selectedCategory, gameOver, dropOwner, canBuzzFor, handleBuzz, currentQuestionIndex]);

  // Если бот сейчас отвечает — он вводит ответ сам
  useEffect(() => {
    clearTimeout(botActionTimerRef.current);
    const answering = buzzedPlayer || secondChance;

    if (gameMode !== 'quick' || answering !== 2 || gameOver || selectedCategory == null) return;

    const delay = randMs(BOT.answerDelay[0], BOT.answerDelay[1]);

    botActionTimerRef.current = setTimeout(() => {
      const willBeCorrect = Math.random() < BOT.correctChance;
      const ans = willBeCorrect ? (currentQuestion.answer || '') : (lang === 'he' ? 'לא יודע' : 'не знаю');

      setBotTyped(ans);               // печатаем только в поле бота
      setTimeout(() => handleAnswerSubmit(ans), 600);
    }, delay);

    return () => clearTimeout(botActionTimerRef.current);
  }, [
    gameMode,
    buzzedPlayer,
    secondChance,
    selectedCategory,
    gameOver,
    currentQuestion,
    handleAnswerSubmit,
    lang
  ]);

  /* ------- авто-бросок фишки ботом после правильного ответа (умный + фолбэки) ------- */
useEffect(() => {
  if (gameMode !== 'quick' || dropOwner !== 2 || gameOver || selectedCategory == null) return;

  let cancelled = false;

  const tryDrop = () => {
    if (cancelled) return;

    // на всякий случай снимаем «замки»
    setBuzzedPlayer(null);
    setSecondChance(null);
    resetTypingLocks();

    // 1) умный выбор
    let c = pickSmartColumn(board, 2, 1);

    // 2) fallback — первый доступный столбец
    if (c == null) {
      for (let i = 0; i < COLS; i++) {
        if (board?.[i] && board[i].lastIndexOf(null) !== -1) { c = i; break; }
      }
    }

    // 3) совсем некуда — снимаем право броска, чтобы не «залипало»
    if (c == null) {
      setDropOwner(null);
      return;
    }

    try { handleColumnClick(c); } catch {}
  };

  // основной бросок + 2 страховочных повтора
  const t1 = setTimeout(tryDrop, BOT_DROP_DELAY_MS);
  const t2 = setTimeout(tryDrop, BOT_DROP_DELAY_MS + 1500);
  const t3 = setTimeout(tryDrop, BOT_DROP_DELAY_MS + 3000);

  return () => { cancelled = true; clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
}, [dropOwner, gameMode, board, gameOver, selectedCategory, handleColumnClick, resetTypingLocks]);




  const isWinningCell = (col, row) => winningLine.some(cell => cell.col === col && cell.row === row);
  const onHome = categorySelectionMode;
useEffect(() => {
  if (onHome && showFeedback !== null) {
    setShowFeedback(null);
  }
}, [onHome, showFeedback]);



  const timerPct = Math.max(0, Math.min(100, Math.round((timer / ANSWER_TIME) * 100)));
  const timerColor = timer <= 5 ? 'bg-red-500' : timer <= 9 ? 'bg-amber-400' : 'bg-yellow-400';

  const winnerName =
    winner && winner !== 'draw'
      ? (winner === 1 ? playerNames[1] : playerNames[2]) || (lang === 'he' ? 'שחקן' : 'Игрок')
      : '';

  const firstResponder = buzzQueue[0] || null;
  const secondResponder = buzzQueue[1] || null;
    // ▼▼▼ вставить сюда
  // === HUD: единый расчёт текста/цвета ===
const hudState = (() => {
  const nameOf = (n) =>
    (n === 1 ? playerNames[1] : playerNames[2]) || (lang === 'he' ? 'שחקן' : 'Игрок');
  const catNameById = (id) => i18n[lang].cat[categoryKeyById[id]];

  // 1) явные события
  if (showFeedback) {
    switch (showFeedback.type) {
      case 'category_switch':
        return { kind: 'info',    text: lang==='he' ? '🎲 מחליפים קטגוריה…' : '🎲 Выбираем категорию…' };
      case 'category_chosen':
        return { kind: 'info',    text: lang==='he' ? `🎯 קטגוריה: ${catNameById(showFeedback.catId)} ✨`
                                                    : `🎯 Новая: ${catNameById(showFeedback.catId)} ✨` };
      case 'correct':
        return { kind: 'success', text: lang==='he' ? '✅ נכון! הטילו אסימון ✨' : '✅ Правильно! Бросай фишку ✨' };
      case 'handoff':
        return { kind: 'info',    text: lang==='he' ? `➡️ תור: ${nameOf(showFeedback.nextPlayer)}`
                                                    : `➡️ Ход: ${nameOf(showFeedback.nextPlayer)}` };
      case 'no_second_buzz':
        return { kind: 'info',    text: lang==='he' ? '✨ שאלה חדשה' : '✨ Новый вопрос' };
      case 'timeout_nobuzz':
        return { kind: 'warn',    text: lang==='he' ? '⏱ אין לחיצות — שאלה חדשה ✨'
                                                    : '⏱ Нет нажатий — новый вопрос ✨' };
      case 'timeout':
        return { kind: 'warn',    text: lang==='he' ? '⏰ תם הזמן' : '⏰ Время вышло' };
      default:
        return { kind: 'info', text: i18n[lang].idleHint, idle: true };
    }
  }

  // 2) нет явного события — показываем статусы очереди баззеров
  if (buzzedPlayer || secondChance) {
    const who = buzzedPlayer || secondChance;
    return { kind: 'info', text: lang==='he' ? `✍️ עונה: ${nameOf(who)}` : `✍️ Отвечает: ${nameOf(who)}` };
  }
  if (firstResponder && secondResponder) {
    return {
      kind: 'info',
      text: lang==='he'
        ? `⚡ ראשון: ${nameOf(firstResponder)} • ⏭️ הבא: ${nameOf(secondResponder)}`
        : `⚡ Первым: ${nameOf(firstResponder)} • ⏭️ Далее: ${nameOf(secondResponder)}`
    };
  }
  if (firstResponder) {
    return {
      kind: 'info',
      text: lang==='he' ? `⚡ ראשון לחץ: ${nameOf(firstResponder)}` : `⚡ Первым нажал: ${nameOf(firstResponder)}`
    };
  }

  // 3) спокойный дефолт
  return { kind: 'info', text: i18n[lang].idleHint, idle: true };
})();






// подсказки HUD у тебя уже вычисляются выше:
const hudHint = hudState.text;
const hudKind = hudState.kind;
const hudIdle = !!hudState.idle;

// ГЕЙТ ПОДКЛЮЧЕНИЯ: показывать ТОЛЬКО для онлайн-режимов (group/random)
if (needsRoom && !connected) {
  return (
   <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 text-white">
  <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-white/10 backdrop-blur p-4 text-center shadow-xl">
    <h2 className="text-lg font-extrabold mb-3">
      {lang === 'he' ? '🎮 משחק אונליין' : '🎮 Онлайн-игра'}
    </h2>

    {/* Создать комнату */}
    <button
      onClick={() => { saveProfileName(); createRoom(); }}
      className="w-full px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 font-bold mb-3"
    >
      {lang === 'he' ? 'צור חדר' : 'Создать комнату'}
    </button>

    {/* Имя — отдельная строка, на всю ширину */}
    <label className="block text-left text-xs opacity-80 mb-1">
      {lang === 'he' ? 'השם שלך' : 'Ваше имя'}
    </label>
    <input
      value={profileName}
      onChange={(e) => setProfileName(e.target.value)}
      onBlur={saveProfileName}
      onKeyDown={(e) => { if (e.key === 'Enter') { saveProfileName(); } }}
      placeholder={lang === 'he' ? 'הכניסו שם…' : 'Введите имя…'}
      className="w-full px-3 py-2 rounded-lg bg-white text-gray-900 placeholder-gray-500 mb-3"
    />

    {/* Код + кнопка Войти — в одну строку */}
    <div className="flex gap-2">
      <input
        value={roomInput}
        onChange={(e) => setRoomInput(e.target.value)}
        placeholder={lang === 'he' ? 'קוד חדר…' : 'Код комнаты…'}
        className="flex-1 px-3 py-2 rounded-lg bg-white text-gray-900 placeholder-gray-500"
      />
      <button
        onClick={() => { saveProfileName(); joinRoom(); }}
        className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 font-bold"
      >
        {lang === 'he' ? 'הצטרף' : 'Войти'}
      </button>
    </div>

    <button
      onClick={() => { setGameMode(null); setCategorySelectionMode(true); }}
      className="mt-3 text-sm underline opacity-80"
    >
      {lang === 'he' ? 'חזרה' : 'Назад'}
    </button>
  </div>
</div>

  );
}

// обычный рендер ИГРЫ
return (
  <div
    className="grid grid-rows-[1fr] overflow-hidden bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 text-white p-2"
    dir={lang === 'he' ? 'rtl' : 'ltr'}
    lang={lang}
   style={{
  height: 'calc(var(--svh, 100svh) - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px))',
  // место снизу: наша кастомная клавиатура (когда открыта) + вырезы + СИСТЕМНАЯ клавиатура
  paddingBottom: `calc(${kbVisible ? KB_HEIGHT + 'px' : '0px'} + env(safe-area-inset-bottom,0px) + var(--kb-inset,0px))`,
  // если всплыла системная клавиатура — поднимем весь экран
  transform: 'translateY(calc(-1 * var(--kb-inset, 0px)))'
}}


  >
    {/* дальше твой большой JSX игры без изменений */}


     {/* HEADER — показываем ТОЛЬКО на главной */}
{categorySelectionMode && (
  <header className="relative grid grid-cols-[1fr,auto,1fr] items-center gap-3 max-w-7xl mx-auto">
        {/* ЛЕВО */}
        <div className="flex items-center gap-2 justify-start">
        {!onHome && showFeedback && (
            <div
              className={[
                "hidden sm:flex items-center gap-2 px-3 py-1 rounded-lg text-xs font-bold shadow",
                showFeedback.type === "correct"
                  ? "bg-green-500/90 border border-green-400"
                  : showFeedback.type.includes("wrong")
                  ? "bg-red-500/90 border border-red-400"
                  : showFeedback.type === "category_switch" || showFeedback.type === "category_chosen"
                  ? "bg-blue-500/90 border border-blue-400"
                  : "bg-yellow-500/90 border border-yellow-400",
              ].join(" ")}
            >
              {showFeedback.type === "correct" && (
                <span>✅ {format(t("correctShort"), { p: showFeedback.player }).replace(" поставьте фишку.", "")}</span>
              )}
              {showFeedback.type === "handoff" && (
                <span>➡️ {lang==='he' ? `עובר ל־${showFeedback.nextPlayer === 1 ? playerNames[1] : playerNames[2]}` : `Переходит к: ${showFeedback.nextPlayer === 1 ? playerNames[1] : playerNames[2]}`}</span>
              )}
             {showFeedback.type === "no_second_buzz" && <span>{i18n[lang].nextQuestion}</span>}
{showFeedback.type === "timeout_nobuzz" && <span>{i18n[lang].nextQuestion}</span>}
              {showFeedback.type === "category_switch" && <span>🎲 {t("catSwitch")}</span>}
              {showFeedback.type === "category_chosen" && (
                <span>🎯 {format(t("catNew"), { c: i18n[lang].cat[categoryKeyById[showFeedback.catId]] })}</span>
              )}
            </div>
          )}
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="p-2 rounded-lg bg-white/15 hover:bg-white/25 transition-colors"
            title={soundEnabled ? 'Mute' : 'Unmute'}
          >
            {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          {/* Сложность (перенесено влево) */}
<div className="flex items-center bg-white/15 rounded-lg p-1">
  <button
    onClick={() => { setLevel('beginner'); if (needsRoom && isHost && roomId) update(ref(db, `rooms/${roomId}`), { level: 'beginner' }).catch(()=>{}); }}
    className={`px-2 py-1 rounded-md text-xs font-bold ${level === 'beginner' ? 'bg-white/30' : 'hover:bg-white/20'}`}
    title={lang === 'he' ? 'מתחיל' : 'Новичок'}
  >🐣</button>
  <button
    onClick={() => { setLevel('advanced'); if (needsRoom && isHost && roomId) update(ref(db, `rooms/${roomId}`), { level: 'advanced' }).catch(()=>{}); }}
    className={`px-2 py-1 rounded-md text-xs font-bold ${level === 'advanced' ? 'bg-white/30' : 'hover:bg-white/20'}`}
    title={lang === 'he' ? 'מתקדם' : 'Продвинутый'}
  >🧠</button>
</div>

          <span className="text-xs sm:text-sm text-white/70">{t('round')} {round}</span>
        </div>

        {/* ЦЕНТР — логотип на игровом экране */}
        <div className="justify-self-center">
  {!onHome && SHOW_GAME_LOGO && <LogoHeader />}
</div>


        {/* ПРАВО */}
        <div className="flex items-center gap-2 justify-end">
          {!onHome && (
            <button onClick={backHome} className="p-2 rounded-lg bg-white/15 hover:bg-white/25 transition-colors" title="Home">
              <Home size={18} />
            </button>
          )}


          {/* Язык */}
          <div className="flex items-center bg-white/15 rounded-lg p-1">
            <button onClick={() => setLang('ru')} className={`px-2 py-1 rounded-md text-xs font-bold ${lang === 'ru' ? 'bg-white/30' : 'hover:bg-white/20'}`}>RU</button>
            <button onClick={() => setLang('he')} className={`px-2 py-1 rounded-md text-xs font-bold ${lang === 'he' ? 'bg-white/30' : 'hover:bg-white/20'}`}>HE</button>
          </div>
{needsRoom && roomId && (
  <span className="px-2 py-1 rounded-lg bg-white/12 border border-white/20 text-xs font-bold tracking-wide">
    Room: {roomId}
  </span>
)}

          
{/* Текущее имя (только отображение), без инпутов */}
{!onHome && (
  <div className="hidden sm:flex items-center gap-2 px-2 py-1 rounded-lg bg-white/12 border border-white/20">
    <User size={16} className="opacity-80" />
    <span className="max-w-[10rem] truncate font-semibold">
      {profile?.name || playerNames[1]}
    </span>
    <button
      onClick={backHome} // Возвращаем на главную, где можно сменить имя
      className="text-xs underline opacity-80 hover:opacity-100"
      title={lang === 'he' ? 'שנו שם' : 'Сменить имя'}
    >
      {lang === 'he' ? 'שינוי' : 'сменить'}
    </button>
  </div>
)}

          <button
            onClick={() => setShowRules(true)}
            className="hidden sm:flex items-center gap-2 px-3 py-2 bg-white/15 hover:bg-white/25 rounded-lg text-sm transition-colors"
            title={t('rules')}
          >
            <Info size={16} />
            {t('rules')}
          </button>

      
        </div>
      </header>
  )}

      {/* ГЛАВНАЯ */}
      {onHome && (
       <main className="max-w-7xl mx-auto min-h-0 overflow-auto grid grid-rows-[auto,auto,1fr] items-start justify-items-center gap-4">
          <div className="mt-1 animate-[softPulse_1800ms_ease-in-out_infinite]">
            <Logo big />
          </div>

          {/* Мини-панель */}
          <section className="w-full max-w-3xl rounded-2xl border border-white/10 bg-white/10 backdrop-blur-md p-4 sm:p-5 shadow-xl">
            <h3 className="text-center text-lg sm:text-xl font-extrabold mb-3">
              {lang === 'he' ? '🎮 בחרו מצב' : '🎮 ' + t('modesTitle')}
            </h3>

            {/* Поле имени */}
            <div className="grid sm:grid-cols-[1fr,auto] gap-2 mb-3">
              <div>
                <input
                  type="text"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  onBlur={saveProfileName}
                  onKeyDown={(e) => { if (e.key === 'Enter') saveProfileName(); }}
                  placeholder={lang === 'he' ? 'הכניסו שם…' : 'Введите имя…'}
className="w-full px-3 py-2 rounded-xl bg-white text-gray-900 placeholder-gray-500 border border-white/30 focus:outline-none focus:ring-2 focus:ring-yellow-400"
                />
              </div>
              <button
                onClick={saveProfileName}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 font-bold"
              >
                {lang === 'he' ? 'שמור' : t('save')}
              </button>
            </div>

            {/* Режимы */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button onClick={handleQuickPlay} title={i18n[lang].modeHints.quick} className="px-3 py-3 rounded-xl font-semibold bg-gradient-to-br from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 border border-white/20">
                <div className="text-2xl">🟢</div><div className="mt-1">{i18n[lang].quick}</div>
              </button>
              <button onClick={handleCreateLocal} title={i18n[lang].modeHints.local} className="px-3 py-3 rounded-xl font-semibold bg-gradient-to-br from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 border border-white/20">
                <div className="text-2xl">🔵</div><div className="mt-1">{i18n[lang].local}</div>
              </button>
              <button onClick={handleCreateGroup} title={i18n[lang].modeHints.group} className="px-3 py-3 rounded-xl font-semibold bg-gradient-to-br from-purple-500 to-fuchsia-600 hover:from-purple-600 hover:to-fuchsia-700 border border-white/20">
                <div className="text-2xl">🟣</div><div className="mt-1">{i18n[lang].group}</div>
              </button>
              <button onClick={handleRandomMatch} title={i18n[lang].modeHints.random} className="px-3 py-3 rounded-xl font-semibold bg-gradient-to-br from-amber-400 to-yellow-500 hover:from-amber-500 hover:to-yellow-600 border border-white/20">
                <div className="text-2xl">🟡</div><div className="mt-1">{i18n[lang].random}</div>
              </button>
            </div>
          </section>

          <div className="w-full" />
        </main>
      )}

      {/* ИГРА */}
    {!onHome && (
<main
  className="max-w-7xl mx-auto mt-0 sm:mt-2 min-h-0 overflow-auto px-2 sm:px-3"
  style={{
    // 88px — панель HUD; + высота кастомной клавиатуры по флагу; + системная; + вырезы
 paddingBottom: 'calc(88px + var(--kb-custom,0px) + var(--kb-inset,0px) + env(safe-area-inset-bottom,0px))'
  }}
>

 {/* Категории */}
<div className="shrink-0 w-full flex items-center justify-center pt-1 sm:pt-1.5 mb-2 overflow-visible">
  <div className="cat-compact grid grid-cols-7 gap-1 sm:gap-2 max-w-5xl w-full px-2 overflow-visible">
    {baseCategories.map((cat, i) => {
      const highlighted = spinHighlight === i;
      const nameKey = categoryKeyById[cat.id];
      const active = selectedCategory === cat.id;
      const dimOthers = spinDone && selectedCategory !== null && !active;
      return (
        <div
          key={cat.id}
          className={`cat-pill relative rounded-xl px-2 py-2.5 sm:px-3 sm:py-3.5 shadow-lg border transition-all bg-gradient-to-br ${cat.color}
                      ${highlighted ? 'ring-2 sm:ring-4 ring-yellow-300 scale-[1.03]' : 'ring-2 ring-transparent'}
                      ${dimOthers ? 'opacity-45 blur-[1px] saturate-75' : 'opacity-100'}
                      select-none`}
          title={i18n[lang].cat[nameKey]}
        >
          <div className="cat-icon text-xl sm:text-2xl leading-none -translate-y-[1px] text-center">{cat.icon}</div>
          <div className="cat-label hidden md:block font-bold text-[12px] sm:text-[13px] leading-tight text-center truncate">
            {i18n[lang].cat[nameKey]}
          </div>
          {active && <div className="absolute inset-0 rounded-xl ring-2 sm:ring-4 ring-yellow-300/80 pointer-events-none" />}
        </div>
      );
    })}

    {/* Плитка «Выбрать категорию» */}
    <button
      onClick={spinCategory}
      disabled={isSpinning || (selectedCategory != null && !gameOver)}
      className="cat-pill relative rounded-xl px-2 py-2.5 sm:px-3 sm:py-3.5 shadow-lg border transition-all
                 bg-white/10 hover:bg-white/20 ring-2 ring-transparent
                 disabled:opacity-60 disabled:cursor-not-allowed select-none"
      title={t('chooseCategory')}
    >
      <div className="cat-icon flex items-center justify-center text-xl sm:text-2xl leading-none -translate-y-[1px]">
        <Shuffle size={18} />
      </div>
      <div className="cat-label hidden md:block font-bold text-[12px] sm:text-[13px] leading-tight text-center truncate">
        {isSpinning ? t('choosing') : t('chooseCategory')}
      </div>
    </button>
  </div>
</div>


          {/* Сетка + вопрос */}
          <div className="grid grid-cols-12 gap-3">
            {/* PLAYER 1 */}
<div className={`relative col-span-12 sm:col-span-3 lg:col-span-2 rounded-xl p-3 border text-center min-w-0 overflow-hidden ring-inset
                ${currentPlayer === 1 && !buzzedPlayer && !secondChance && !dropOwner ? 'bg-red-600/30 border-red-400 ring-1 ring-red-400' : 'bg-red-600/20 border-red-500/30'}
                ${buzzedPlayer === 1 ? 'ring-2 ring-yellow-400' : ''}
                ${secondChance === 1 ? 'ring-2 ring-green-400' : ''}`}>

            
              {/* шапка карточки: имя + кнопка статистики */}
<div className="flex items-center justify-between mb-1">
  <div className="flex items-center gap-2 min-w-0">
    <User className="text-red-300 shrink-0" size={20} />
    <h3 className="text-base font-bold truncate">{playerNames[1]}</h3>
  </div>

  <button
    onClick={() => setOpenStatsFor('player1')}
    title={t('stats')}
    className="inline-flex items-center justify-center h-7 w-7
               rounded-md bg-white/15 hover:bg-white/25 border border-white/20"
  >
    <BarChart2 className="h-4 w-4" />
  </button>
</div>

{/* счёт — компактнее */}
<p className="text-xl font-extrabold mb-1">{scores.player1}</p>

              {/* Баззер */}
              <div className="scale-90">
              <div className={`mt-1 flex justify-center ${needsRoom && mySeat !== 1 ? 'hidden' : ''}`}>
                <button
                  onClick={() => handleBuzz(1)}
                  disabled={!canBuzzFor(1)}
                  aria-label={t('wantAnswer')}
                  title={t('wantAnswer')}
                  className="w-16 h-16 sm:w-18 sm:h-18 rounded-full
                             bg-gradient-to-b from-red-400 to-red-600
                             border-4 border-red-300 ring-2 ring-red-200
                             shadow-[0_6px_0_#7f1d1d] active:translate-y-0.5 active:shadow-[0_5px_0_#7f1d1d]
                             transition-all disabled:opacity-40 disabled:grayscale"
                >
                  <span className="sr-only">{t('wantAnswer')}</span>
                  <span className="block w-6 h-6 mx-auto rounded-full bg-white/40 shadow-inner"></span>
                </button>
              </div>
              {buzzedPlayer === 1 && <div className="mt-2 text-xs">{t('answering')}</div>}
              {secondChance === 1 && <div className="mt-2 text-xs">{t('secondChance')}</div>}

              {/* Таймер + поле ответа */}
              {answeringPlayer === 1 && (
                <div className="w-full h-2 rounded-full bg-white/20 overflow-hidden my-2">
                  <div className={`${timerColor} h-full transition-all duration-1000`} style={{ width: `${timerPct}%` }} />
                </div>
              )}
              <div className="mt-3 w-full">
                <div className="flex flex-col xl:flex-row gap-2 w-full">
                 
                 
                 
                 
               <input
  ref={answeringPlayer === 1 ? inputRef : null}
  type="text"
  value={playerAnswer}
  onChange={(e) => setPlayerAnswer(e.target.value)}
  onFocus={openKB}
  onClick={openKB}
  inputMode="none"
  readOnly
  className="w-full rounded-xl px-3 py-2 bg-white/10 border border-white/20"
  placeholder={t('answerPlaceholder')}
  style={{ scrollMarginBottom: 'calc(var(--kb-custom,0px) + var(--kb-inset,0px) + 96px)' }}
/>


                  <button
                    onClick={() => handleAnswerSubmit()}
                    disabled={answeringPlayer !== 1 || !playerAnswer.trim() || dropOwner !== null}
                    className="xl:w-auto w-full shrink-0 px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg text-sm disabled:opacity-50"
                  >
                    {t('answerBtn')}
                  </button>
                </div>
              </div>
            </div>
            </div>

            {/* CENTER */}
            <div className="col-span-12 sm:col-span-6 lg:col-span-8 min-w-0">
  <div className="h-full min-h-0 flex flex-col gap-2 overflow-hidden">

             {/* QUESTION */}
<div className="question-card shrink-0 rounded-xl border bg-white/10 p-3 sm:p-4 text-center">
  {/* фиксируем минимальную высоту, чтобы появление ответа не «толкало» сетку */}
  <div className="question-title text-xl sm:text-2xl font-bold min-h-[64px] sm:min-h-[76px] flex flex-col justify-center">
    {(selectedCategory != null && currentQuestion.question) ? (
      <>
        {/* ВОПРОС: одна строка с троеточием + раскрытие по клику */}
        <p
          className="text-sm sm:text-base font-semibold leading-snug truncate mx-auto max-w-[min(92vw,960px)] cursor-pointer"
          title={currentQuestion.question}
          onClick={() => setShowFullQ(true)}
        >
          {currentQuestion.question}
        </p>

        

        {/* ОТВЕТ: компактно, в одну строку с троеточием */}
        {showAnswer && answerForQText === (currentQuestion.question || '').toString() && (
          <div className="mt-1 flex items-center gap-2 justify-center text-[15px] sm:text-base overflow-hidden whitespace-nowrap">
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-500 text-white text-xs">✓</span>
            <span className="text-emerald-200 font-medium shrink-0">
              {lang === 'he' ? 'תשובה נכונה:' : 'Правильный ответ:'}
            </span>
            <span className="font-extrabold text-white truncate max-w-[min(85vw,820px)]">
              {(revealAnswer ?? '').toString().trim() || '—'}
            </span>
          </div>
        )}
      </>
    ) : (
      <p className="text-sm sm:text-base font-semibold tracking-wide">
        <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-pink-300 to-blue-300">
          {t('questionPlaceholder')}
        </span>
      </p>
    )}
  </div>
</div>
{showFullQ && selectedCategory != null && (
  <div className="fixed inset-x-2 top-2 z-[95] flex justify-center">
    <div
  className="max-w-[min(96vw,1100px)]
             rounded-2xl border border-white/15
             bg-gradient-to-r from-fuchsia-500/25 via-violet-500/25 to-sky-500/25
             text-white px-3 py-2 shadow-2xl backdrop-blur-md ring-1 ring-white/10"
>
      <div className="flex items-start gap-3">
        <div className="text-base sm:text-lg leading-snug whitespace-normal break-words">
          {currentQuestion.question}
        </div>
        <button
          onClick={() => setShowFullQ(false)}
          className="ml-2 shrink-0 rounded-md px-2 py-1 bg-white/15 hover:bg-white/25 border border-white/20 text-sm"
          aria-label={t('close')}
          title={t('close')}
        >
          ✕
        </button>
      </div>
    </div>
  </div>
)}



                {/* BOARD */}
                <div className="min-h-0 overflow-hidden flex items-center justify-center" 
              style={{
  maxWidth: '100%',
  maxHeight: '100%',
  '--cell': 'clamp(18px, min(5.2vh, 7vw), 44px)',
  '--gap':  'clamp(3px, 0.9vh, 8px)'
}}
>
                  <div
                    ref={gridRef}
                    className="relative bg-blue-800/80 backdrop-blur-sm rounded-xl shadow-2xl border border-blue-600/50 flex items-center justify-center p-2 overflow-visible"
                    style={{
                      width:  `calc(${COLS} * var(--cell) + ${(COLS - 1)} * var(--gap) + 16px)`,
                      height: `calc(${ROWS} * var(--cell) + ${(ROWS - 1)} * var(--gap) + 16px)`,
                    }}
                  >
                    {dropAnim && (
                      <div
                        className="pointer-events-none absolute z-50 will-change-transform"
                        style={{ left: dropAnim.left, top: 0, transform: `translateY(${dropAnim.y}px)`, transition: 'transform 800ms cubic-bezier(.2,1.2,.2,1)' }}
                       onTransitionEnd={() => {
  setDropAnim(null);
  if (dropAnimSafeRef.current) {
    clearTimeout(dropAnimSafeRef.current);
    dropAnimSafeRef.current = null;
  }
}}

                      >
                        <svg width={44} height={44} viewBox="0 0 56 56" className="drop-shadow-xl">
                          <defs>
                            <radialGradient id="g" cx="35%" cy="30%">
                              <stop offset="0%" stopColor="#fff" stopOpacity="0.85" />
                              <stop offset="60%" stopColor="#fff" stopOpacity="0.15" />
                              <stop offset="100%" stopColor="#000" stopOpacity="0.0" />
                            </radialGradient>
                          </defs>
                          <circle cx="28" cy="28" r="22" fill={dropAnim.color} stroke="rgba(0,0,0,.35)" strokeWidth="4" />
                          <circle cx="20" cy="18" r="12" fill="url(#g)" />
                        </svg>
                      </div>
                    )}

                    <div className="grid" style={{ gridTemplateColumns: `repeat(${COLS}, var(--cell))`, gap: 'var(--gap)' }}>
                      {[...Array(COLS)].map((_, colIndex) => (
                        <div
                          key={`col-${colIndex}`}
                          onClick={() => handleColumnClick(colIndex)}
                          className="flex flex-col"
                          style={{ gap: 'var(--gap)', height: `calc(${ROWS} * var(--cell) + ${(ROWS - 1)} * var(--gap))`, cursor: 'pointer' }}
                        >
                          {[...Array(ROWS)].map((__, rowIndex) => {
                            const cellValue = board[colIndex][rowIndex];
                            const isWinCell = gameOver && winner !== 'draw' && isWinningCell(colIndex, rowIndex);
                            const isNewPiece = cellValue != null && lastMove && lastMove.col === colIndex && lastMove.row === rowIndex;
                            return (
                              <div
                                key={`c${colIndex}-r${rowIndex}`}
                                data-cell={`${colIndex}-${rowIndex}`}
                                style={{ width: 'var(--cell)', height: 'var(--cell)', animation: isWinCell ? 'winGlow 600ms ease-out 1 forwards' : 'none' }}
                                className={`relative rounded-full border-2 flex items-center justify-center
                                  ${cellValue === 1 ? 'bg-red-500 border-red-300'
                                  : cellValue === 2 ? 'bg-blue-500 border-blue-300'
                                  : 'bg-transparent border-blue-400/70'} ${isNewPiece ? '' : ''}`}
                              >
                                {isWinCell && (
                                  <>
                                    <span className="absolute inset-0 rounded-full bg-yellow-400/30 blur-sm" />
                                    <span className="relative text-yellow-300 select-none" style={{ fontSize: 'calc(var(--cell) * 0.6)' }}>★</span>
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
              </div>
            </div>

            {/* PLAYER 2 */}
<div className={`relative col-span-12 sm:col-span-3 lg:col-span-2 rounded-xl p-3 border text-center min-w-0 overflow-hidden ring-inset
    ${currentPlayer === 2 && !buzzedPlayer && !secondChance && !dropOwner
      ? 'bg-blue-600/30 border-blue-400 ring-1 ring-blue-400'
      : 'bg-blue-600/20 border-blue-500/30'}
    ${buzzedPlayer === 2 ? 'ring-2 ring-yellow-400' : ''}
    ${secondChance === 2 ? 'ring-2 ring-green-400' : ''}`}
>


 

  {/* шапка карточки: имя + кнопка статистики */}
<div className="flex items-center justify-between mb-1">
  <div className="flex items-center gap-2 min-w-0">
    <User className="text-blue-300 shrink-0" size={20} />
    <h3 className="text-base font-bold truncate">{playerNames[2]}</h3>
  </div>

  <button
    onClick={() => setOpenStatsFor('player2')}
    title={t('stats')}
    className="inline-flex items-center justify-center h-7 w-7
               rounded-md bg-white/15 hover:bg-white/25 border border-white/20"
  >
    <BarChart2 className="h-4 w-4" />
  </button>
</div>

{/* счёт — компактнее */}
<p className="text-xl font-extrabold mb-1">{scores.player2}</p>


  {/* БАЗЗЕР: показываем ТОЛЬКО для человека (не для бота) */}
  <div className="scale-90">
  {gameMode !== 'quick' && (
    <div className={`mt-1 mb-3 flex justify-center ${needsRoom && mySeat !== 2 ? 'hidden' : ''}`}>
      <button
        onClick={() => handleBuzz(2)}
        disabled={!canBuzzFor(2)}
        aria-label={t('wantAnswer')}
        title={t('wantAnswer')}
        className="w-16 h-16 sm:w-18 sm:h-18 rounded-full
                   bg-gradient-to-b from-red-400 to-red-600
                   border-4 border-red-300 ring-2 ring-red-200
                   shadow-[0_6px_0_#7f1d1d] active:translate-y-0.5 active:shadow-[0_5px_0_#7f1d1d]
                   transition-all disabled:opacity-40 disabled:grayscale"
      >
        <span className="sr-only">{t('wantAnswer')}</span>
        <span className="block w-6 h-6 mx-auto rounded-full bg-white/40 shadow-inner"></span>
      </button>
  
    </div>
  )}

  {buzzedPlayer === 2 && <div className="mt-2 text-xs">{t('answering')}</div>}
  {secondChance === 2 && <div className="mt-2 text-xs">{t('secondChance')}</div>}

  {/* Таймер */}
  {answeringPlayer === 2 && (
    <div className="w-full h-2 rounded-full bg-white/20 overflow-hidden my-2">
      <div
        className={`${timerColor} h-full transition-all duration-1000`}
        style={{ width: `${timerPct}%` }}
      />
    </div>
  )}

  {/* Поле ответа: в quick оно всегда read-only (бот печатает сам) */}
  <div className="mt-3 w-full">
    <div className="flex flex-col xl:flex-row gap-2 w-full">
     <input
  ref={answeringPlayer === 2 ? inputRef : null}
  type="text"
  value={
    answeringPlayer === 2
      ? (gameMode === 'quick' ? (botTyped || '') : playerAnswer)
      : (gameMode === 'quick' ? (botTyped || '') : '')
  }
  onChange={(e) => setPlayerAnswer(e.target.value)}
  placeholder={t('answerPlaceholder')}
  disabled={gameMode === 'quick' || answeringPlayer !== 2 || dropOwner !== null}
  className="w-full min-w-0 px-3 py-2 rounded-lg bg-white/20 text-white placeholder-white/60 border border-white/30 focus:outline-none focus:ring-2 focus:ring-yellow-400 text-sm disabled:opacity-50"
  style={{ scrollMarginBottom: 'calc(var(--kb-custom,0px) + var(--kb-inset,0px) + 96px)' }}
  onKeyDown={(e) => {
    if (
      e.key === 'Enter' &&
      gameMode !== 'quick' &&
      answeringPlayer === 2 &&
      playerAnswer.trim()
    ) {
      handleAnswerSubmit();
    }
  }}
/>


      <button
        onClick={() => handleAnswerSubmit()}
        disabled={gameMode === 'quick' || answeringPlayer !== 2 || !playerAnswer.trim() || dropOwner !== null}
        className="xl:w-auto w-full shrink-0 px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg text-sm disabled:opacity-50"
                  >
        {t('answerBtn')}
      </button>
    </div>
  </div>
</div>

          </div>
          </div>
       </main>
      )}
      <CustomKeyboardFloating
  visible={kbVisible}
  lang={kbLang}
  onClose={closeKB}
  onToggleLang={toggleKBLang}
  onInput={(ch) => setPlayerAnswer(prev => prev + ch)}
  onBackspace={() => setPlayerAnswer(prev => prev.slice(0, -1))}
  onSpace={() => setPlayerAnswer(prev => (prev ? prev + ' ' : ''))}
  onSubmit={() => { handleAnswerSubmit(); closeKB(); }}
/>

  {/* HUD (bottom overlay) */}
      
{/* HUD (bottom overlay) — показываем ТОЛЬКО в игровом экране */}
{!onHome && (
  <MobileFooterHUD
    hint={hudHint}
    kind={hudKind}
    idle={hudIdle}
    onHome={backHome}
    muted={!soundEnabled}
    toggleMute={() => setSoundEnabled(v => !v)}
    onRules={() => setShowRules(true)}
  />
)}



      {/* FEEDBACK (mobile) */}
   {false && !onHome && showFeedback && (
        <div
          className={`fixed top-3 left-3 sm:hidden z-50 p-3 rounded-xl shadow-lg backdrop-blur-md border text-sm
    ${
      showFeedback.type === 'correct'
        ? 'bg-green-500/90 border-green-400'
        : showFeedback.type.includes('wrong')
        ? 'bg-red-500/90 border-red-400'
        : showFeedback.type.includes('timeout')
        ? 'bg-yellow-500/90 border-yellow-400'
        : 'bg-blue-500/90 border-blue-400'
    }`}
        >
          {showFeedback.type === 'correct' && (
            <div className="text-white font-bold">
              {format(t('correctShort'), { p: showFeedback.player })}
            </div>
          )}
          {showFeedback.type === 'handoff' && (
            <div className="text-white font-bold">
              {lang==='he' ? `עובר ל־${showFeedback.nextPlayer === 1 ? playerNames[1] : playerNames[2]}` : `Переходит к: ${showFeedback.nextPlayer === 1 ? playerNames[1] : playerNames[2]}`}
            </div>
          )}
          {showFeedback.type === 'no_second_buzz' && (
  <div className="text-white font-bold">{i18n[lang].nextQuestion}</div>
)}
{showFeedback.type === 'timeout_nobuzz' && (
  <div className="text-white font-bold">{i18n[lang].nextQuestion}</div>
)}

          {showFeedback.type === 'category_switch' && (
            <div className="text-white font-bold">
              {t('catSwitch')}
            </div>
          )}
        </div>
      )}

      {/* STATS MODAL */}
      {openStatsFor && (
        <PlayerStats
          open={!!openStatsFor}
          onClose={() => setOpenStatsFor(null)}
          onReset={() => resetPlayer(openStatsFor)}
          dir={lang === 'he' ? 'rtl' : 'ltr'}
          playerName={playerNames[openStatsFor === 'player1' ? 1 : 2]}
          stats={{
            correctAnswers: stats[openStatsFor]?.correct ?? 0,
            wrongAnswers:   stats[openStatsFor]?.incorrect ?? 0,
            gamesWon:       stats[openStatsFor]?.gamesWon ?? 0,
            totalPoints:    stats[openStatsFor]?.points ?? 0,
          }}
          labels={{
            title:  t('statsTitle'),
            close:  t('close'),
            reset:  t('reset'),
            correct: t('statsCorrect'),
            wrong:   t('statsWrong'),
            wins:    t('statsWins'),
            points:  t('statsPts'),
            tip:     t('statsTip'),
          }}
        />
      )}
{/* RULES MODAL (prettier + icons) */}
{showRules && (
  <div className="fixed inset-0 z-[115] flex items-center justify-center p-4">
    <div
      className="absolute inset-0 bg-black/60 animate-[backdropIn_200ms_ease-out]"
      onClick={() => setShowRules(false)}
    />
   <div
  dir={lang === 'he' ? 'rtl' : 'ltr'}
  className="relative w-full max-w-2xl max-h-[min(92svh,720px)]
             grid grid-rows-[1fr] rounded-3xl border border-white/20 bg-white/10 backdrop-blur-xl
             shadow-2xl overflow-hidden animate-[modalIn_220ms_cubic-bezier(.2,.9,.2,1)]"
>


      {/* header */}
      <div className="relative px-6 py-5">
        <div className="absolute inset-x-0 -top-16 h-44 bg-gradient-to-br from-fuchsia-500/40 via-pink-500/30 to-amber-400/30 blur-2xl" />
        <div className="relative flex items-center gap-3">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-white/20 border border-white/30 shadow-inner">
            <Info className="text-white" size={20} />
          </div>
          <div>
            <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              {t('rules')}
            </h3>
            <p className="text-white/80 text-xs sm:text-sm">
              {lang === 'he'
                ? 'כל מה שצריך לדעת כדי להתחיל'
                : 'Всё, что нужно знать, чтобы играть'}
            </p>
          </div>
          <button
            onClick={() => setShowRules(false)}
            className="ml-auto shrink-0 rounded-xl px-3 py-1.5 bg-white/15 hover:bg-white/25 border border-white/20 text-sm"
            aria-label={t('close')}
          >
            ✕
          </button>
        </div>
      </div>

      {/* body */}
      <div className="px-5 pb-5 overflow-y-auto">
        {/* info cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
          <div className="rounded-2xl bg-white/12 border border-white/20 p-4 shadow">
            <div className="flex items-center gap-2 mb-1">
              <Timer size={16} className="opacity-80" />
              <div className="text-xs uppercase tracking-wide text-white/70">
                {lang === 'he' ? 'טיימר' : 'Таймер'}
              </div>
            </div>
            <div className="text-2xl font-extrabold">15s</div>
            <div className="text-white/80 text-sm">{lang==='he'?'לענות לכל שאלה':'на ответ на вопрос'}</div>
          </div>

          <div className="rounded-2xl bg-white/12 border border-white/20 p-4 shadow">
            <div className="flex items-center gap-2 mb-1">
              <Trophy size={16} className="opacity-80" />
              <div className="text-xs uppercase tracking-wide text-white/70">
                {lang === 'he' ? 'נקודות' : 'Очки'}
              </div>
            </div>
            <div className="text-2xl font-extrabold">+10 / −5</div>
            <div className="text-white/80 text-sm">
              {lang==='he'?'נכון / שגוי':'за верный / за ошибку'}
            </div>
          </div>

          <div className="rounded-2xl bg-white/12 border border-white/20 p-4 shadow">
            <div className="flex items-center gap-2 mb-1">
              <Target size={16} className="opacity-80" />
              <div className="text-xs uppercase tracking-wide text-white/70">
                {lang === 'he' ? 'מטרה' : 'Цель'}
              </div>
            </div>
            <div className="text-2xl font-extrabold">5️⃣</div>
<div className="text-white/80 text-sm">
  {lang==='he' ? 'חיבור 5 אסימונים ברצף' : 'собрать 5 фишек в ряд'}
</div>

          </div>
        </div>

        {/* steps */}
        <div className="rounded-2xl bg-white/8 border border-white/15 p-4 sm:p-5">
          <ol className="space-y-2 text-sm leading-relaxed">
            <li className="flex items-start gap-2">
              <span className="inline-flex w-6 h-6 items-center justify-center rounded-full bg-white/20">1</span>
              <span>
                {lang==='he'
                  ? 'לחצו 1/2 כדי לבזז — הראשון עונה.'
                  : 'Жмите 1/2, чтобы «забаззить» — первым отвечает нажавший.'}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="inline-flex w-6 h-6 items-center justify-center rounded-full bg-white/20">2</span>
              <span>
                {lang==='he'
                  ? 'יש 15 שניות לענות. נכון: +10; שגוי: −5.'
                  : 'На ответ — 15 секунд. Верно: +10; ошибка: −5.'}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="inline-flex w-6 h-6 items-center justify-center rounded-full bg-white/20">3</span>
              <span>
                {lang==='he'
                  ? 'אם הראשון טועה והשני לחץ בזמן — התור עובר לשני.'
                  : 'Если первый ошибся и второй успел нажать — право ответа переходит второму.'}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="inline-flex w-6 h-6 items-center justify-center rounded-full bg-white/20">4</span>
              <span>
                {lang==='he'
                  ? 'תשובה נכונה נותנת זכות להפיל אסימון בלוח.'
                  : 'Правильный ответ даёт право бросить фишку на поле.'}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="inline-flex w-6 h-6 items-center justify-center rounded-full bg-white/20">5</span>
              <span>
                {lang==='he'
                  ? 'אם אין לחיצות — מחליפים קטגוריה אוטומטית.'
                  : 'Если никто не нажимает — категория меняется автоматически.'}
              </span>
            </li>
          </ol>

          {/* shortcuts */}
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/12 border border-white/20 text-xs font-semibold">
              <Keyboard size={14} className="opacity-80" />
              1 / 2 — {lang==='he'?'בזז':'базз'}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/12 border border-white/20 text-xs font-semibold">
              <Keyboard size={14} className="opacity-80" />
              Enter — {lang==='he'?'שליחה':'отправить ответ'}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/12 border border-white/20 text-xs font-semibold">
              <Keyboard size={14} className="opacity-80" />
              Esc — {t('close')}
            </span>
          </div>
        </div>

        {/* footer */}
        <div className="mt-5 flex justify-end gap-2">
          <button
            onClick={() => setShowRules(false)}
            className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25"
          >
            {t('close')}
          </button>
        </div>
      </div>
    </div>
  </div>
)}

      {/* WIN MODAL */}
      {gameOver && winner && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" />
          <div className="relative w-full max-w-xl bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6 text-center shadow-2xl">
            {winner === 'draw' ? (
              <>
                <div className="text-2xl font-extrabold mb-1">🤝 {t('draw')}</div>
                <div className="text-white/90">{format(t('finalScore'), { s1: scores.player1, s2: scores.player2 })}</div>
              </>
            ) : (
              <>
                <div className="text-3xl font-extrabold text-yellow-300 drop-shadow mb-2">
                  🎉 {lang === 'he' ? `כל הכבוד, ${winnerName}!` : `Поздравляем, ${winnerName}!`}
                </div>
                <div className="mt-2 text-emerald-200">
                  {lang === 'he' ? 'נקודות המנצח:' : 'Очки победителя:'}{' '}
                  <span className="text-white font-extrabold">
                    {winner === 1 ? scores.player1 : scores.player2}
                  </span>
                </div>
              </>
            )}

            <div className="mt-5 flex flex-wrap gap-2 justify-center">
              <button
  onClick={() => {
    if (needsRoom && roomId && !isHost) {
      update(ref(db, `rooms/${roomId}`), { _nextRoundRequest: Date.now() }).catch(() => {});
    } else {
      resetForNewRound();
    }
  }}
  className="px-4 py-2 rounded-lg bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 font-semibold"
>
  {lang === 'he' ? 'סיבוב הבא' : 'Следующий раунд'}
</button>


              <button onClick={backHome} className="px-4 py-2 rounded-lg bg-white/15 hover:bg-white/25">
                {t('newGameBtn')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Audio */}
      <audio ref={correctSound} preload="auto">
        <source src="/sounds/correct.mp3" type="audio/mpeg" />
        <source src="/sounds/correct.ogg" type="audio/ogg" />
      </audio>
      <audio ref={wrongSound} preload="auto">
        <source src="/sounds/wrong.mp3" type="audio/mpeg" />
        <source src="/sounds/wrong.ogg" type="audio/ogg" />
      </audio>
      <audio ref={dropSound} preload="auto">
        <source src="/sounds/drop.mp3" type="audio/mpeg" />
        <source src="/sounds/drop.ogg" type="audio/ogg" />
      </audio>
      <audio ref={buzzSound} preload="auto">
        <source src="/sounds/buzz.mp3" type="audio/mpeg" />
        <source src="/sounds/buzz.ogg" type="audio/ogg" />
      </audio>

      {/* extra styles */}
      <style>{`
  @keyframes softPulse {
    0%, 100% { transform: scale(1); filter: drop-shadow(0 0 0 rgba(255,255,255,0)); }
    50% { transform: scale(1.02); filter: drop-shadow(0 8px 18px rgba(255,255,255,0.15)); }
  }
    @keyframes modalIn {
  0% { opacity: 0; transform: translateY(6px) scale(.98); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes backdropIn {
  0% { opacity: 0; }
  100% { opacity: 1; }
}

  @keyframes winGlow {
    0%   { box-shadow: 0 0 0 rgba(250,204,21,0); transform: scale(1); }
    60%  { box-shadow: 0 0 18px rgba(250,204,21,.8); transform: scale(1.05); }
    100% { box-shadow: 0 0 10px rgba(250,204,21,.5); transform: scale(1.02); }
  }
  @keyframes answerGlow {
    0%, 100% { box-shadow: 0 0 0 rgba(16,185,129,0.0); }
    50%      { box-shadow: 0 0 18px rgba(16,185,129,0.35); }
  }
  .answerGlow { animation: answerGlow 1800ms ease-in-out infinite; }
`}</style>
    </div>
  );
};

/* === ORIENTATION + PIN WRAPPER (single copy) === */
const ACCESS_KEY = 'bff_access_ok_v3'; // новый ключ, чтобы не конфликтовать со старыми
const TEST_PIN = '24061982f';            // можешь сменить

function RotateOverlay() {
  return (
    <div className="fixed inset-0 z-[9999] bg-black/85 text-white flex flex-col items-center justify-center p-6 text-center">
      <div className="text-2xl font-bold mb-2">Rotate device</div>
      <div className="text-sm text-white/80">Game is available only in landscape.</div>
    </div>
  );
}

function usePortrait() {
  const [isPortrait, setIsPortrait] = useState(
    typeof window !== 'undefined' && window.matchMedia('(orientation: portrait)').matches
  );
  useEffect(() => {
    const mq = window.matchMedia('(orientation: portrait)');
    const onChange = () => setIsPortrait(mq.matches);
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else mq.addListener(onChange);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', onChange);
      else mq.removeListener(onChange);
    };
  }, []);
  return isPortrait;
}

function AccessGate({ onUnlock }) {
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');

  const onSubmit = (e) => {
    e.preventDefault();
    if (pin.trim() === TEST_PIN) {
      localStorage.setItem(ACCESS_KEY, '1');
      onUnlock();
    } else {
      setErr('Wrong code');
    }
  };

  return (
    <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/70 backdrop-blur">
      <div className="w-full max-w-sm bg-white rounded-2xl p-6 shadow-xl">
        <h2 className="text-xl font-bold mb-2">Access</h2>
        <p className="text-sm text-gray-500 mb-4">Enter test PIN.</p>
        <form onSubmit={onSubmit} className="space-y-3">
          <input
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="PIN"
            className="w-full border rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
            autoFocus
          />
          {err && <div className="text-red-600 text-sm">{err}</div>}
          <button type="submit" className="w-full px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold">
            Continue
          </button>
        </form>
      </div>
    </div>
  );
}
// === Orientation helpers (single copy)
function useIsPortrait() {
  const [isPortrait, setIsPortrait] = useState(
    typeof window !== 'undefined' && window.matchMedia('(orientation: portrait)').matches
  );
  useEffect(() => {
    const mq = window.matchMedia('(orientation: portrait)');
    const onChange = () => setIsPortrait(mq.matches);
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else mq.addListener(onChange);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', onChange);
      else mq.removeListener(onChange);
    };
  }, []);
  

  return isPortrait;
}


function RotateBlock() {
  return (
    <div className="fixed inset-0 z-[9999] bg-black/85 text-white flex flex-col items-center justify-center p-6 text-center">
      <div className="text-2xl font-bold mb-2">Rotate device</div>
      <div className="text-sm text-white/80">Game is available only in landscape.</div>
    </div>
  );
}

function ProtectedApp() {
  const isPortrait = useIsPortrait(); // defined above
  const [unlocked, setUnlocked] = useState(() => localStorage.getItem(ACCESS_KEY) === '1');

  if (isPortrait) return <RotateBlock />;                     // блокируем портрет
  if (!unlocked) return <AccessGate onUnlock={() => setUnlocked(true)} />; // PIN

  return <TriviaGame />;
}

export default ProtectedApp;                      // единственный default-экспорт

