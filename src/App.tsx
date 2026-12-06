
/*
 * IVFORGE — экран приветствия.
 *
 * Здесь пользователь выбирает язык приложения.
 * Выбранный язык сохраняется в браузере,
 * чтобы не приходилось выбирать его повторно.
 */

import { useState } from "react";

// Допустимые языки интерфейса
type Language = "ru" | "en";

// Название параметра, под которым сохраняем язык
const LANGUAGE_STORAGE_KEY = "ivforge.language";

// Получаем ранее сохранённый язык
function getSavedLanguage(): Language | null {
  try {
    const savedLanguage = localStorage.getItem(LANGUAGE_STORAGE_KEY);

    // Проверяем, что сохранено допустимое значение
    if (savedLanguage === "ru" || savedLanguage === "en") {
      return savedLanguage;
    }

    return null;
  } catch {
    // Если браузер запрещает доступ к хранилищу,
    // приложение всё равно должно продолжать работать
    return null;
  }
}

function App() {
  // При запуске читаем ранее выбранный язык
  const [selectedLanguage, setSelectedLanguage] =
    useState<Language | null>(getSavedLanguage);

  // Сохраняем язык после нажатия кнопки
  function selectLanguage(language: Language) {
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // Даже без сохранения язык можно выбрать на текущий сеанс
    }

    setSelectedLanguage(language);
  }

  return (
    <main className="welcome-screen">
      {/* Оригинальный логотип IVFORGE из папки public */}
      <img
        className="welcome-logo"
        src={`${import.meta.env.BASE_URL}ivforge-original-logo.webp`}
        alt="IVFORGE"
      />

      {/* Выбор языка интерфейса */}
      <div className="language-options">

        {/* Русская версия */}
        <button
          className={`language-button ${
            selectedLanguage === "ru" ? "selected" : ""
          }`}
          type="button"
          onClick={() => selectLanguage("ru")}
          aria-pressed={selectedLanguage === "ru"}
        >
          <span className="language-button-title">
            <span className="language-flag" aria-hidden="true">🇷🇺</span>
            <span>RU версия</span>
          </span>

          <span className="language-caption">
            Русская версия
          </span>
        </button>

        {/* Английская версия */}
        <button
          className={`language-button ${
            selectedLanguage === "en" ? "selected" : ""
          }`}
          type="button"
          onClick={() => selectLanguage("en")}
          aria-pressed={selectedLanguage === "en"}
        >
          <span className="language-button-title">
            <span className="language-flag" aria-hidden="true">🇬🇧</span>
            <span>EN version</span>
          </span>

          <span className="language-caption">
            English version
          </span>
        </button>

      </div>
    </main>
  );
}

// Экспортируем экран для запуска в main.tsx
export default App;
