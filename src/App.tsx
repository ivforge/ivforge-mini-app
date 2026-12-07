
/*
=========================================================
 IVFORGE — ГЛАВНЫЙ КОМПОНЕНТ ПРИЛОЖЕНИЯ
=========================================================

 Последовательность работы:

 1. Проверяем, что приложение открыто внутри Telegram.
 2. Получаем оригинальные данные Telegram.
 3. Проверяем существующую сессию IVFORGE.
 4. При необходимости создаём новую сессию.
 5. Показываем Welcome Screen при каждом запуске.
 6. После выбора языка открываем личный кабинет.

 Безопасность:
 - Не используем initDataUnsafe.
 - Не сохраняем токен в localStorage.
 - SecureStorage Telegram используется для токена.
 - При отсутствии SecureStorage токен остаётся в памяти.
 - Без подтверждённой сервером сессии кабинет не открывается.
*/


import { useEffect, useState } from "react";

// Главная страница личного кабинета
import Dashboard from "./pages/Dashboard";


// ======================================================
// 1. НАСТРОЙКИ SUPABASE
// ======================================================

// Публичный адрес проекта Supabase
const SUPABASE_URL =
  "https://marhmsnekygjdyopdifa.supabase.co";

// Публичный ключ Supabase.
// Секретные ключи сюда помещать запрещено.
const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_nZwmsuyGGHBj_ucweLTTpA_kOTg8Lb0";


// ======================================================
// 2. ОБЩИЕ НАСТРОЙКИ
// ======================================================

// Имя токена в защищённом хранилище Telegram
const SESSION_STORAGE_KEY = "ivforge_session_token";


// ======================================================
// 3. ТИПЫ ДАННЫХ
// ======================================================

// Поддерживаемые языки
type Language = "ru" | "en";

// Состояния авторизации
type AppStatus =
  | "checking"
  | "ready"
  | "blocked"
  | "error";

// Экраны приложения
type AppScreen =
  | "welcome"
  | "dashboard";

// Профиль пользователя IVFORGE
interface AppUser {
  id: string;
  telegram_id: string;

  // Уникальный номер участника
  member_number: string;

  username: string | null;
  first_name: string;
  last_name: string | null;
  language_code: string | null;
  is_premium: boolean;
  app_language: Language;
}

// Результат авторизации
interface AuthResult {
  user: AppUser;
  sessionToken: string;
  expiresAt: string;
}

// Telegram SecureStorage
interface TelegramSecureStorage {
  getItem(
    key: string,
    callback: (
      error: unknown,
      value?: string | null,
      canRestore?: boolean
    ) => void
  ): void;

  setItem(
    key: string,
    value: string,
    callback: (
      error: unknown,
      stored?: boolean
    ) => void
  ): void;

  removeItem(
    key: string,
    callback: (
      error: unknown,
      removed?: boolean
    ) => void
  ): void;
}

// Telegram WebApp SDK
interface TelegramWebApp {
  initData: string;
  ready: () => void;
  expand: () => void;
  SecureStorage?: TelegramSecureStorage;
}

// Подключаем типы Telegram к браузерному Window
declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebApp;
    };
  }
}


// ======================================================
// 4. ПОЛУЧЕНИЕ TELEGRAM WEB APP
// ======================================================

function getTelegramApp(): TelegramWebApp | null {

  // Получаем официальный объект Telegram WebApp
  return window.Telegram?.WebApp ?? null;
}


// ======================================================
// 5. ПРОВЕРКА ДОСТУПНОСТИ SECURE STORAGE
// ======================================================

function hasSecureStorage(
  telegram: TelegramWebApp
): boolean {

  const storage = telegram.SecureStorage;

  return Boolean(
    storage &&
    typeof storage.getItem === "function" &&
    typeof storage.setItem === "function" &&
    typeof storage.removeItem === "function"
  );
}


// ======================================================
// 6. ЧТЕНИЕ ТОКЕНА ИЗ SECURE STORAGE
// ======================================================

function readSecureSession(
  storage: TelegramSecureStorage
): Promise<string | null> {

  return new Promise((resolve) => {

    try {

      storage.getItem(
        SESSION_STORAGE_KEY,
        (error, value) => {

          if (
            error ||
            typeof value !== "string" ||
            !/^[0-9a-f]{64}$/i.test(value)
          ) {
            resolve(null);
            return;
          }

          resolve(value);
        }
      );

    } catch {
      resolve(null);
    }
  });
}


// ======================================================
// 7. СОХРАНЕНИЕ ТОКЕНА В SECURE STORAGE
// ======================================================

function writeSecureSession(
  storage: TelegramSecureStorage,
  token: string
): Promise<boolean> {

  return new Promise((resolve) => {

    try {

      storage.setItem(
        SESSION_STORAGE_KEY,
        token,
        (error, stored) => {

          resolve(!error && stored === true);
        }
      );

    } catch {
      resolve(false);
    }
  });
}


// ======================================================
// 8. УДАЛЕНИЕ ТОКЕНА ИЗ SECURE STORAGE
// ======================================================

function removeSecureSession(
  storage: TelegramSecureStorage
): Promise<void> {

  return new Promise((resolve) => {

    try {

      storage.removeItem(
        SESSION_STORAGE_KEY,
        () => resolve()
      );

    } catch {
      resolve();
    }
  });
}


// ======================================================
// 9. ОБРАБОТКА ОТВЕТА SUPABASE
// ======================================================

async function readServerResponse(
  response: Response
): Promise<Record<string, unknown>> {

  try {

    const result = await response.json();

    if (
      result &&
      typeof result === "object"
    ) {
      return result as Record<string, unknown>;
    }

    return {};

  } catch {
    return {};
  }
}


// ======================================================
// 10. ПРОВЕРКА ПРОФИЛЯ
// ======================================================

function isValidUser(value: unknown): value is AppUser {

  if (!value || typeof value !== "object") {
    return false;
  }

  const user = value as Record<string, unknown>;

  return (
    typeof user.id === "string" &&
    typeof user.telegram_id === "string" &&
    typeof user.member_number === "string" &&
    /^\d+$/.test(user.member_number) &&
    typeof user.first_name === "string" &&
    (
      user.app_language === "ru" ||
      user.app_language === "en"
    )
  );
}


// ======================================================
// 11. ВЫЗОВ SUPABASE EDGE FUNCTION
// ======================================================

async function callSupabaseFunction(
  functionName: string,
  body: Record<string, unknown>,
  sessionToken?: string
): Promise<{
  response: Response;
  data: Record<string, unknown>;
}> {

  // Формируем HTTP-заголовки
  const headers: Record<string, string> = {

    // Публичный ключ проекта
    apikey: SUPABASE_PUBLISHABLE_KEY,

    // Формат запроса
    "Content-Type": "application/json"

  };

  /*
   * При проверке существующей сессии
   * передаём собственный токен IVFORGE.
   */

  if (sessionToken) {

    headers.Authorization = `Bearer ${sessionToken}`;
  }

  // Отправляем запрос серверной функции
  const response = await fetch(
    `${SUPABASE_URL}/functions/v1/${functionName}`,
    {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      cache: "no-store"
    }
  );

  // Получаем ответ сервера
  const data = await readServerResponse(response);

  return {
    response,
    data
  };
}


// ======================================================
// 12. ПРОВЕРКА СУЩЕСТВУЮЩЕЙ СЕССИИ
// ======================================================

async function validateExistingSession(
  token: string
): Promise<AuthResult | null> {

  // Проверяем токен на сервере
  const result = await callSupabaseFunction(
    "telegram-session",
    {
      action: "validate"
    },
    token
  );

  // Если сессия недействительна, потребуется новый вход
  if (
    result.response.status === 401 ||
    result.response.status === 403
  ) {
    return null;
  }

  // Другие ошибки не игнорируем
  if (!result.response.ok) {
    throw new Error("SESSION_SERVER_UNAVAILABLE");
  }

  const session = result.data.session;
  const user = result.data.user;

  // Проверяем структуру ответа
  if (
    result.data.success !== true ||
    !session ||
    typeof session !== "object" ||
    !isValidUser(user)
  ) {
    throw new Error("INVALID_SESSION_RESPONSE");
  }

  const sessionData = session as Record<string, unknown>;

  if (
    sessionData.valid !== true ||
    typeof sessionData.expires_at !== "string"
  ) {
    throw new Error("INVALID_SESSION_RESPONSE");
  }

  return {
    user,
    sessionToken: token,
    expiresAt: sessionData.expires_at
  };
}


// ======================================================
// 13. ПЕРВИЧНАЯ АВТОРИЗАЦИЯ TELEGRAM
// ======================================================

async function createTelegramSession(
  telegram: TelegramWebApp
): Promise<AuthResult> {

  /*
   * Используем только оригинальный initData.
   * Данные initDataUnsafe не используются.
   */

  if (
    typeof telegram.initData !== "string" ||
    telegram.initData.length === 0
  ) {
    throw new Error("TELEGRAM_DATA_MISSING");
  }

  // Отправляем данные Telegram на сервер
  const result = await callSupabaseFunction(
    "telegram-auth",
    {
      initData: telegram.initData
    }
  );

  // Отклоняем повторно использованные данные
  if (result.response.status === 409) {
    throw new Error("TELEGRAM_DATA_ALREADY_USED");
  }

  // Отклоняем неподтверждённую авторизацию
  if (
    result.response.status === 401 ||
    result.response.status === 403
  ) {
    throw new Error("TELEGRAM_AUTH_REJECTED");
  }

  // Обрабатываем ошибки сервера
  if (!result.response.ok) {
    throw new Error("AUTH_SERVER_UNAVAILABLE");
  }

  const session = result.data.session;
  const user = result.data.user;

  // Проверяем структуру ответа
  if (
    result.data.success !== true ||
    !session ||
    typeof session !== "object" ||
    !isValidUser(user)
  ) {
    throw new Error("INVALID_AUTH_RESPONSE");
  }

  const sessionData = session as Record<string, unknown>;

  if (
    typeof sessionData.token !== "string" ||
    !/^[0-9a-f]{64}$/i.test(sessionData.token) ||
    typeof sessionData.expires_at !== "string"
  ) {
    throw new Error("INVALID_SESSION_RESPONSE");
  }

  return {
    user,
    sessionToken: sessionData.token,
    expiresAt: sessionData.expires_at
  };
}


// ======================================================
// 14. ОБЩИЙ ПРОЦЕСС АВТОРИЗАЦИИ
// ======================================================

async function authenticateTelegram(
  telegram: TelegramWebApp
): Promise<AuthResult> {

  /*
   * Сначала пробуем восстановить существующую сессию
   * из защищённого хранилища Telegram.
   */

  if (hasSecureStorage(telegram)) {

    const storage = telegram.SecureStorage!;

    // Получаем ранее сохранённый токен
    const savedToken = await readSecureSession(storage);

    if (savedToken) {

      // Проверяем его действительность на сервере
      const existingSession =
        await validateExistingSession(savedToken);

      // Возвращаем существующую сессию
      if (existingSession) {
        return existingSession;
      }

      // Удаляем недействительный токен
      await removeSecureSession(storage);
    }
  }

  /*
   * Если сохранённой сессии нет,
   * выполняем полноценную авторизацию Telegram.
   */

  const newSession = await createTelegramSession(
    telegram
  );

  // Сохраняем токен в SecureStorage, если он доступен
  if (hasSecureStorage(telegram)) {

    await writeSecureSession(
      telegram.SecureStorage!,
      newSession.sessionToken
    );
  }

  /*
   * Если защищённое хранилище недоступно,
   * токен остаётся только в памяти приложения.
   * В localStorage он не записывается.
   */

  return newSession;
}


// ======================================================
// 15. ПЕРЕВОД ТЕХНИЧЕСКИХ ОШИБОК
// ======================================================

function getErrorMessage(error: unknown): string {

  const code =
    error instanceof Error
      ? error.message
      : "UNKNOWN_ERROR";

  switch (code) {

    case "TELEGRAM_DATA_ALREADY_USED":

      return "Данные входа уже использованы. Закройте IVFORGE и откройте приложение заново через Telegram.";

    case "TELEGRAM_AUTH_REJECTED":

      return "Telegram не подтвердил данные авторизации.";

    case "TELEGRAM_DATA_MISSING":

      return "Не удалось получить данные Telegram.";

    case "SESSION_SERVER_UNAVAILABLE":

      return "Не удалось проверить существующую сессию. Проверьте соединение и повторите попытку.";

    case "AUTH_SERVER_UNAVAILABLE":

      return "Сервер авторизации временно недоступен.";

    default:

      return "Не удалось выполнить вход в IVFORGE. Попробуйте ещё раз.";
  }
}


// ======================================================
// 16. SVG-ФЛАГ РОССИИ
// ======================================================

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


// ======================================================
// 17. SVG-ФЛАГ ВЕЛИКОБРИТАНИИ
// ======================================================

function UnitedKingdomFlag() {

  return (
    <svg
      viewBox="0 0 60 40"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <clipPath id="ivforge-uk-flag">
          <rect width="60" height="40" rx="2" />
        </clipPath>
      </defs>

      <g clipPath="url(#ivforge-uk-flag)">

        <rect width="60" height="40" fill="#012169" />

        <path
          d="M0 0 L60 40 M60 0 L0 40"
          stroke="#ffffff"
          strokeWidth="10"
        />

        <path
          d="M0 0 L60 40 M60 0 L0 40"
          stroke="#c8102e"
          strokeWidth="4"
        />

        <path
          d="M30 0 V40 M0 20 H60"
          stroke="#ffffff"
          strokeWidth="16"
        />

        <path
          d="M30 0 V40 M0 20 H60"
          stroke="#c8102e"
          strokeWidth="8"
        />

      </g>
    </svg>
  );
}


// ======================================================
// 18. ГЛАВНЫЙ КОМПОНЕНТ ПРИЛОЖЕНИЯ
// ======================================================

function App() {

  // Состояние авторизации
  const [status, setStatus] = useState<AppStatus>(
    "checking"
  );

  // Профиль и сессия авторизованного пользователя
  const [authData, setAuthData] =
    useState<AuthResult | null>(null);

  // Текущий язык. При каждом запуске начинаем с RU.
  const [selectedLanguage, setSelectedLanguage] =
    useState<Language>("ru");

  // Текущий экран приложения
  const [currentScreen, setCurrentScreen] =
    useState<AppScreen>("welcome");

  // Текст ошибки
  const [errorMessage, setErrorMessage] =
    useState("");

  // Счётчик повторной попытки
  const [retryCounter, setRetryCounter] =
    useState(0);


  // ====================================================
  // 19. АВТОМАТИЧЕСКАЯ АВТОРИЗАЦИЯ ПРИ ЗАПУСКЕ
  // ====================================================

  useEffect(() => {

    let isMounted = true;

    async function initializeApplication() {

      setStatus("checking");
      setErrorMessage("");

      // Получаем Telegram WebApp
      const telegram = getTelegramApp();

      /*
       * Без Telegram WebApp и оригинального initData
       * полноценный доступ к IVFORGE запрещён.
       */

      if (
        !telegram ||
        typeof telegram.initData !== "string" ||
        telegram.initData.length === 0
      ) {

        if (isMounted) {
          setStatus("blocked");
        }

        return;
      }

      // Сообщаем Telegram, что приложение готово
      try {

        telegram.ready();
        telegram.expand();

      } catch {
        // Серверная проверка авторизации всё равно выполняется
      }

      try {

        // Выполняем проверку или создаём сессию
        const result = await authenticateTelegram(telegram);

        if (!isMounted) {
          return;
        }

        // Сохраняем авторизованные данные в памяти
        setAuthData(result);

        /*
         * Каждый новый запуск начинается с Welcome Screen,
         * даже если сохранённая сессия действительна.
         *
         * Язык не загружаем из базы или localStorage.
         */

        setSelectedLanguage("ru");
        setCurrentScreen("welcome");

        // Авторизация завершена
        setStatus("ready");

      } catch (error) {

        if (!isMounted) {
          return;
        }

        setErrorMessage(
          getErrorMessage(error)
        );

        setStatus("error");
      }
    }

    initializeApplication();

    return () => {
      isMounted = false;
    };

  }, [retryCounter]);


  // ====================================================
  // 20. ВЫБОР ЯЗЫКА И ПЕРЕХОД В КАБИНЕТ
  // ====================================================

  function selectLanguage(language: Language) {

    /*
     * Язык применяется только к текущему запуску.
     * В Supabase и localStorage его не записываем.
     */

    setSelectedLanguage(language);

    // После выбора открываем личный кабинет
    setCurrentScreen("dashboard");
  }


  // ====================================================
  // 21. ПОВТОРНАЯ ПОПЫТКА АВТОРИЗАЦИИ
  // ====================================================

  function retryAuthentication() {

    setAuthData(null);
    setCurrentScreen("welcome");

    // Повторно запускаем проверку
    setRetryCounter((previous) => previous + 1);
  }


  // ====================================================
  // 22. ЭКРАН ПРОВЕРКИ АВТОРИЗАЦИИ
  // ====================================================

  if (status === "checking") {

    return (
      <main className="welcome-screen">

        <div className="welcome-brand">

          <img
            className="welcome-logo"
            src={`${import.meta.env.BASE_URL}ivforge-original-logo.webp`}
            alt="IVFORGE"
          />

        </div>

        <p style={{
          color: "#b6ff00",
          fontSize: "14px",
          textAlign: "center"
        }}>
          Проверяем авторизацию Telegram...
        </p>

      </main>
    );
  }


  // ====================================================
  // 23. БЛОКИРОВКА ОБЫЧНОГО БРАУЗЕРА
  // ====================================================

  if (status === "blocked") {

    return (
      <main className="welcome-screen">

        <div className="welcome-brand">

          <img
            className="welcome-logo"
            src={`${import.meta.env.BASE_URL}ivforge-original-logo.webp`}
            alt="IVFORGE"
          />

        </div>

        <div style={{
          width: "min(90%, 430px)",
          textAlign: "center"
        }}>

          <h2 style={{
            color: "#b6ff00",
            fontSize: "22px",
            marginBottom: "14px"
          }}>
            ДОСТУП ОГРАНИЧЕН
          </h2>

          <p style={{
            color: "#ffffff",
            fontSize: "15px",
            lineHeight: 1.6
          }}>
            IVFORGE доступен только внутри Telegram.
          </p>

          <p style={{
            color: "#969696",
            fontSize: "12px",
            marginTop: "10px",
            lineHeight: 1.5
          }}>
            Откройте IVFORGE через официального Telegram-бота.
          </p>

        </div>

      </main>
    );
  }


  // ====================================================
  // 24. ЭКРАН ОШИБКИ АВТОРИЗАЦИИ
  // ====================================================

  if (status === "error") {

    return (
      <main className="welcome-screen">

        <div className="welcome-brand">

          <img
            className="welcome-logo"
            src={`${import.meta.env.BASE_URL}ivforge-original-logo.webp`}
            alt="IVFORGE"
          />

        </div>

        <div style={{
          width: "min(90%, 430px)",
          textAlign: "center"
        }}>

          <h2 style={{
            color: "#b6ff00",
            fontSize: "20px",
            marginBottom: "14px"
          }}>
            ОШИБКА АВТОРИЗАЦИИ
          </h2>

          <p style={{
            color: "#ffffff",
            fontSize: "14px",
            lineHeight: 1.6
          }}>
            {errorMessage}
          </p>

          <button
            type="button"
            onClick={retryAuthentication}
            style={{
              marginTop: "24px",
              padding: "13px 28px",
              minHeight: "46px",
              borderRadius: "14px",
              border: "2px solid #b6ff00",
              background: "#b6ff00",
              color: "#000000",
              fontWeight: 700,
              fontSize: "14px",
              cursor: "pointer"
            }}
          >
            Повторить попытку
          </button>

        </div>

      </main>
    );
  }


  // ====================================================
  // 25. ЗАЩИТНАЯ ПРОВЕРКА ПОЛЬЗОВАТЕЛЯ
  // ====================================================

  /*
   * Даже при status=ready не открываем кабинет,
   * если сервер не вернул полноценный профиль.
   */

  if (!authData || !isValidUser(authData.user)) {

    return (
      <main className="welcome-screen">

        <h2 style={{
          color: "#b6ff00",
          fontSize: "20px"
        }}>
          ОШИБКА ПРОФИЛЯ
        </h2>

        <p style={{
          color: "#ffffff",
          fontSize: "14px",
          marginTop: "12px"
        }}>
          Не удалось получить данные пользователя IVFORGE.
        </p>

        <button
          type="button"
          onClick={retryAuthentication}
          style={{
            marginTop: "20px",
            padding: "13px 25px",
            borderRadius: "14px",
            border: "none",
            background: "#b6ff00",
            color: "#000000",
            fontWeight: 700,
            cursor: "pointer"
          }}
        >
          Повторить попытку
        </button>

      </main>
    );
  }


  // ====================================================
  // 26. ГЛАВНЫЙ WELCOME SCREEN
  // ====================================================

  /*
   * Welcome Screen показывается при каждом запуске.
   *
   * Язык по умолчанию — русский.
   * После выбора языка открывается Dashboard.
   */

  if (currentScreen === "welcome") {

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


        {/* Выбор языка */}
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


  // ====================================================
  // 27. ЛИЧНЫЙ КАБИНЕТ IVFORGE
  // ====================================================

  /*
   * Личный кабинет открывается только:
   * - после успешной проверки Telegram;
   * - после подтверждения серверной сессии;
   * - после выбора языка пользователем.
   */

 return (
  <Dashboard
    user={authData.user}
    language={selectedLanguage}
    sessionToken={authData.sessionToken}
  />
);
}


// ======================================================
// 28. ЭКСПОРТ ГЛАВНОГО КОМПОНЕНТА
// ======================================================

export default App;
