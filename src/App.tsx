
/*
 * IVFORGE — Welcome Screen.
 *
 * Реализовано:
 * 1. Оригинальный логотип IVFORGE.
 * 2. Два языка: русский и английский.
 * 3. Векторные флаги SVG.
 * 4. Сохранение выбранного языка.
 * 5. Активное оформление выбранной кнопки.
 *
 * Первый язык по умолчанию — русский.
 */

import { useState } from "react";

// Допустимые языки приложения
type Language = "ru" | "en";

// Название параметра для сохранения языка
const LANGUAGE_STORAGE_KEY = "ivforge.language";

/*
 * Получаем сохранённый язык.
 * Если пользователь ещё не делал выбор,
 * по умолчанию устанавливаем русский.
 */
function getSavedLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);

    if (saved === "ru" || saved === "en") {
      return saved;
    }

    return "ru";
  } catch {
    return "ru";
  }
}

// Флаг Российской Федерации
function RussianFlag() {
  return (
    <svg
      viewBox="0 0 60 40"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="60" height="40" fill="#ffffff" />
      <rect y="13.33" width="60" height="13.34" fill="#0039a6" />
      <rect y="26.67" width="60" height="13.33" fill="#d52b1e" />
    </svg>
  );
}

// Флаг Великобритании
function UnitedKingdomFlag() {
  return (
    <svg
      viewBox="0 0 60 40"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        {/* Ограничиваем изображение границами флага */}
        <clipPath id="uk-flag-clip">
          <rect width="60" height="40" rx="2" />
        </clipPath>
      </defs>

      <g clipPath="url(#uk-flag-clip)">
        {/* Синий фон */}
        <rect width="60" height="40" fill="#012169" />

        {/* Белые диагональные полосы */}
        <path
          d="M0 0 L60 40 M60 0 L0 40"
          stroke="#ffffff"
          strokeWidth="10"
        />

        {/* Красные диагональные полосы */}
        <path
          d="M0 0 L60 40 M60 0 L0 40"
          stroke="#c8102e"
          strokeWidth="4"
        />

        {/* Белый центральный крест */}
        <path
          d="M30 0 V40 M0 20 H60"
          stroke="#ffffff"
          strokeWidth="16"
        />

        {/* Красный центральный крест */}
        <path
          d="M30 0 V40 M0 20 H60"
          stroke="#c8102e"
          strokeWidth="8"
        />
      </g>
    </svg>
  );
}

// Главный экран приветствия
function App() {
  // Определяем язык при открытии приложения
  const [selectedLanguage, setSelectedLanguage] =
    useState<Language>(getSavedLanguage);

  // Сохраняем выбранный язык
  function selectLanguage(language: Language) {
    try {
      localStorage.setItem(
        LANGUAGE_STORAGE_KEY,
        language
      );
    } catch {
      // Продолжаем работу, даже если хранилище недоступно
    }

    setSelectedLanguage(language);
  }

  return (
    <main className="welcome-screen">

      {/* Оригинальный логотип IVFORGE */}
      <div className="welcome-brand">
        <img
          className="welcome-logo"
          src={`${import.meta.env.BASE_URL}ivforge-original-logo.webp`}
          alt="IVFORGE Digital Group"
        />
      </div>

      {/* Блок выбора языка */}
      <div className="language-options">

        {/* Русская версия */}
        <div className="language-option">

          <button
            type="button"
            className={`language-button ${
              selectedLanguage === "ru" ? "selected" : ""
            }`}
            onClick={() => selectLanguage("ru")}
            aria-pressed={selectedLanguage === "ru"}
            aria-label="Выбрать русскую версию"
          >
            <span className="language-button-content">

              <span className="language-flag">
                <RussianFlag />
              </span>

              <span className="language-divider" />

              <span className="language-button-title">
                RU версия
              </span>

            </span>
          </button>

          <p className="language-caption">
            Русская версия
          </p>

        </div>

        {/* Английская версия */}
        <div className="language-option">

          <button
            type="button"
            className={`language-button ${
              selectedLanguage === "en" ? "selected" : ""
            }`}
            onClick={() => selectLanguage("en")}
            aria-pressed={selectedLanguage === "en"}
            aria-label="Choose English version"
          >
            <span className="language-button-content">

              <span className="language-flag">
                <UnitedKingdomFlag />
              </span>

              <span className="language-divider" />

              <span className="language-button-title">
                EN version
              </span>

            </span>
          </button>

          <p className="language-caption">
            English version
          </p>

        </div>

      </div>

    </main>
  );
}

// Экспорт главного компонента
export default App;
