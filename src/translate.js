// src/translate.js

// Простая декодировка HTML‑сущностей из OpenTDB (&quot;, &amp; и т.п.)
export function decodeHtml(str = "") {
  const txt = document.createElement("textarea");
  txt.innerHTML = str;
  return txt.value;
}

// Перевод одной строки на русский (через публичный LibreTranslate)
// Важно: для продакшна используй собственный инстанс/ключ.
export async function translateText(q, target = "ru") {
  try {
    const res = await fetch("https://libretranslate.com/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ q, source: "auto", target, format: "text" })
    });
    if (!res.ok) throw new Error("translate failed");
    const data = await res.json();
    return data.translatedText || q;
  } catch {
    // Фолбэк: вернём исходный текст, чтобы игра не ломалась
    return q;
  }
}

// Перевод массива строк с ограничением параллелизма, чтобы не упираться в лимиты
export async function translateMany(strings, target = "ru", parallel = 3) {
  const results = new Array(strings.length);
  let i = 0;
  async function worker() {
    while (i < strings.length) {
      const idx = i++;
      results[idx] = await translateText(strings[idx], target);
    }
  }
  await Promise.all(Array.from({ length: parallel }, worker));
  return results;
}
