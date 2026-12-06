
/*
=========================================================
 IVFORGE — TELEGRAM AUTHENTICATION
=========================================================

 Главный экран приложения и система входа.

 Функции:
 1. Разрешаем доступ только внутри Telegram.
 2. Получаем оригинальные Telegram initData.
 3. Проверяем существующую сессию IVFORGE.
 4. При необходимости выполняем новый вход.
 5. Сохраняем токен через Telegram SecureStorage.
 6. Показываем Welcome Screen после авторизации.
 7. Блокируем обычный браузер.

 ВАЖНО:
 - initDataUnsafe не используется.
 - Telegram Bot Token отсутствует в браузере.
 - Supabase Secret Key отсутствует в браузере.
 - Токен сессии не записывается в localStorage.
*/


import { useEffect, useState } from "react";


// ======================================================
// 1. НАСТРОЙКИ SUPABASE
// ======================================================

// Публичный адрес нашего проекта Supabase
const SUPABASE_URL =
  "https://marhmsnekygjdyopdifa.supabase.co";

// Публичный ключ Supabase.
// Его можно использовать в клиентском приложении.
const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_nZwmsuyGGHBj_ucweLTTpA_kOTg8Lb0";


// ======================================================
// 2. НАСТРОЙКИ ПРИЛОЖЕНИЯ
// ======================================================

// Название ключа для защищённого хранения сессии
const SESSION_STORAGE_KEY = "ivforge_session_token";

// Ключ сохранения выбранного языка интерфейса
const LANGUAGE_STORAGE_KEY = "ivforge.language";


// ======================================================
// 3. ТИПЫ ДАННЫХ
// ======================================================

// Доступные языки IVFORGE
type Language = "ru" | "en";

// Состояния приложения
type AppStatus =
  | "checking"
  | "ready"
  | "blocked"
  | "error";

// Профиль авторизованного пользователя
interface AppUser {
  id: string;
  telegram_id: string;
  username: string | null;
  first_name: string;
  last_name: string | null;
  photo_url: string | null;
  language_code: string | null;
  is_premium: boolean;
  app_language: Language;
}

// Результат успешной авторизации
interface AuthResult {
  user: AppUser;
  sessionToken: string;
  expiresAt: string;
  secureStorageAvailable: boolean;
}

// Интерфейс Telegram SecureStorage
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

// Интерфейс Telegram Mini App
interface TelegramWebApp {
  initData: string;

  ready: () => void;
  expand: () => void;

  SecureStorage?: TelegramSecureStorage;
}

// Расширяем тип Window для Telegram SDK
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
// 5. РАБОТА С TELEGRAM SECURE STORAGE
// ======================================================

// Читаем токен из защищённого хранилища Telegram
function readSecureSession(
  storage: TelegramSecureStorage
): Promise<string | null> {

  return new Promise((resolve) => {

    try {

      storage.getItem(
        SESSION_STORAGE_KEY,
        (error, value) => {

          if (error || typeof value !== "string") {
            resolve(null);
            return;
          }

          // Проверяем формат токена
          if (!/^[0-9a-f]{64}$/i.test(value)) {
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


// Сохраняем токен в защищённом хранилище Telegram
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


// Удаляем сохранённый токен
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
// 6. ОБРАБОТКА ОТВЕТОВ СЕРВЕРА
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


// Проверяем полученный профиль пользователя
function isValidUser(value: unknown): value is AppUser {

  if (!value || typeof value !== "object") {
    return false;
  }

  const user = value as Record<string, unknown>;

  return (
    typeof user.id === "string" &&
    typeof user.telegram_id === "string" &&
    typeof user.first_name === "string" &&
    (
      user.app_language === "ru" ||
      user.app_language === "en"
    )
  );
}


// ======================================================
// 7. ВЫЗОВ СЕРВЕРНОЙ ФУНКЦИИ
// ======================================================

async function callSupabaseFunction(
  functionName: string,
  body: Record<string, unknown>,
  sessionToken?: string
): Promise<{
  response: Response;
  data: Record<string, unknown>;
}> {

  const headers: Record<string, string> = {

    // Публичный ключ проекта
    apikey: SUPABASE_PUBLISHABLE_KEY,

    // Формат отправляемых данных
    "Content-Type": "application/json"
  };

  // При проверке существующей сессии передаём токен IVFORGE
  if (sessionToken) {

    headers.Authorization = `Bearer ${sessionToken}`;
  }

  // Выполняем серверный запрос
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
// 8. ПРОВЕРКА СОХРАНЁННОЙ СЕССИИ
// ======================================================

async function validateExistingSession(
  token: string
): Promise<AuthResult | null> {

  const result = await callSupabaseFunction(
    "telegram-session",
    {
      action: "validate"
    },
    token
  );

  // Если сессия отсутствует, отозвана или истекла
  if (
    result.response.status === 401 ||
    result.response.status === 403
  ) {
    return null;
  }

  // Остальные ошибки требуют отдельной обработки
  if (!result.response.ok) {
    throw new Error("SESSION_SERVER_UNAVAILABLE");
  }

  // Проверяем ответ сервера
  const session = result.data.session;
  const user = result.data.user;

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
    expiresAt: sessionData.expires_at,
    secureStorageAvailable: true
  };
}


// ======================================================
// 9. НОВАЯ АВТОРИЗАЦИЯ TELEGRAM
// ======================================================

async function createTelegramSession(
  telegram: TelegramWebApp
): Promise<AuthResult> {

  /*
   * Передаём только оригинальный initData.
   *
   * Не используем initDataUnsafe.
   * Не передаём Telegram ID вручную.
   * Сервер самостоятельно проверяет подпись Telegram.
   */

  if (
    typeof telegram.initData !== "string" ||
    telegram.initData.length === 0
  ) {
    throw new Error("TELEGRAM_DATA_MISSING");
  }

  const result = await callSupabaseFunction(
    "telegram-auth",
    {
      initData: telegram.initData
    }
  );

  // Telegram initData уже использовался
  if (result.response.status === 409) {
    throw new Error("TELEGRAM_DATA_ALREADY_USED");
  }

  // Ошибка проверки Telegram
  if (
    result.response.status === 401 ||
    result.response.status === 403
  ) {
    throw new Error("TELEGRAM_AUTH_REJECTED");
  }

  // Другие серверные ошибки
  if (!result.response.ok) {
    throw new Error("AUTH_SERVER_UNAVAILABLE");
  }

  // Проверяем структуру ответа
  const session = result.data.session;
  const user = result.data.user;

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
    expiresAt: sessionData.expires_at,
    secureStorageAvailable: false
  };
}


// ======================================================
// 10. ОСНОВНАЯ АВТОРИЗАЦИЯ IVFORGE
// ======================================================

async function authenticateTelegram(
  telegram: TelegramWebApp
): Promise<AuthResult> {

  /*
   * Сначала пробуем получить существующую сессию
   * из защищённого хранилища Telegram.
   */

  const secureStorage = telegram.SecureStorage;

  if (secureStorage?.getItem) {

    const savedToken = await readSecureSession(
      secureStorage
    );

    // Если токен существует, проверяем его на сервере
    if (savedToken) {

      const existingSession =
        await validateExistingSession(savedToken);

      // Возвращаем действующую сессию
      if (existingSession) {
        return existingSession;
      }

      // Удаляем недействительную сессию
      await removeSecureSession(secureStorage);
    }
  }

  /*
   * Если сохранённой сессии нет,
   * выполняем новую авторизацию Telegram.
   */

  const newSession = await createTelegramSession(
    telegram
  );

  // Сохраняем токен только в SecureStorage Telegram
  if (secureStorage?.setItem) {

    const savedSuccessfully = await writeSecureSession(
      secureStorage,
      newSession.sessionToken
    );

    newSession.secureStorageAvailable = savedSuccessfully;
  }

  /*
   * Если SecureStorage недоступен,
   * токен остаётся только в памяти приложения.
   * В localStorage он не записывается.
   */

  return newSession;
}


// ======================================================
// 11. ПОЛУЧЕНИЕ СОХРАНЁННОГО ЯЗЫКА
// ======================================================

function getSavedLanguage(): Language | null {

  try {

    const language = localStorage.getItem(
      LANGUAGE_STORAGE_KEY
    );

    if (language === "ru" || language === "en") {
      return language;
    }

    return null;

  } catch {
    return null;
  }
}


// ======================================================
// 12. ПЕРЕВОД ТЕХНИЧЕСКИХ ОШИБОК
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
      return "Не удалось проверить сохранённую сессию. Проверьте соединение и повторите попытку.";

    case "AUTH_SERVER_UNAVAILABLE":
      return "Сервер авторизации временно недоступен.";

    default:
      return "Не удалось выполнить вход в IVFORGE. Попробуйте ещё раз.";
  }
}


// ======================================================
// 13. SVG-ФЛАГ РОССИИ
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
// 14. SVG-ФЛАГ ВЕЛИКОБРИТАНИИ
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
// 15. ГЛАВНЫЙ КОМПОНЕНТ
// ======================================================

function App() {

  // Состояние приложения
  const [status, setStatus] = useState<AppStatus>(
    "checking"
  );

  // Данные авторизованного пользователя и его сессии
  const [authData, setAuthData] =
    useState<AuthResult | null>(null);

  // Текущий язык интерфейса
  const [selectedLanguage, setSelectedLanguage] =
    useState<Language>(
      getSavedLanguage() ?? "ru"
    );

  // Сообщение ошибки
  const [errorMessage, setErrorMessage] =
    useState<string>("");

  // Счётчик для повторной попытки входа
  const [retryCounter, setRetryCounter] =
    useState<number>(0);


  // ====================================================
  // 16. ЗАПУСК АВТОРИЗАЦИИ ПРИ ОТКРЫТИИ ПРИЛОЖЕНИЯ
  // ====================================================

  useEffect(() => {

    let isMounted = true;

    async function initializeApplication() {

      setStatus("checking");
      setErrorMessage("");

      // Получаем официальный Telegram WebApp
      const telegram = getTelegramApp();

      /*
       * Без Telegram WebApp или оригинального initData
       * не показываем Welcome Screen.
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

      // Сообщаем Telegram, что приложение загрузилось
      try {
        telegram.ready();
        telegram.expand();
      } catch {
        // Авторизация всё равно выполняется сервером
      }

      try {

        // Выполняем серверную авторизацию
        const result = await authenticateTelegram(
          telegram
        );

        if (!isMounted) {
          return;
        }

        // Сохраняем авторизованные данные в памяти
        setAuthData(result);

        // Если пользователь ещё не выбирал язык,
        // берём его из серверного профиля
        const savedLanguage = getSavedLanguage();

        if (
          !savedLanguage &&
          (
            result.user.app_language === "ru" ||
            result.user.app_language === "en"
          )
        ) {
          setSelectedLanguage(
            result.user.app_language
          );
        }

        // Разрешаем отображение Welcome Screen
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
  // 17. ВЫБОР ЯЗЫКА
  // ====================================================

  function selectLanguage(language: Language) {

    // Сохраняем выбранный язык на устройстве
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


  // ====================================================
  // 18. ПОВТОРНАЯ ПОПЫТКА АВТОРИЗАЦИИ
  // ====================================================

  function retryAuthentication() {

    setAuthData(null);
    setRetryCounter((previous) => previous + 1);
  }


  // ====================================================
  // 19. ЭКРАН ПРОВЕРКИ АВТОРИЗАЦИИ
  // ====================================================

  if (status === "checking") {

    return (
      <main className="welcome-screen">

        <img
          className="welcome-logo"
          src={`${import.meta.env.BASE_URL}ivforge-original-logo.webp`}
          alt="IVFORGE"
        />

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
  // 20. БЛОКИРОВКА ОБЫЧНОГО БРАУЗЕРА
  // ====================================================

  if (status === "blocked") {

    return (
      <main className="welcome-screen">

        <img
          className="welcome-logo"
          src={`${import.meta.env.BASE_URL}ivforge-original-logo.webp`}
          alt="IVFORGE"
        />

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
  // 21. ОШИБКА АВТОРИЗАЦИИ
  // ====================================================

  if (status === "error") {

    return (
      <main className="welcome-screen">

        <img
          className="welcome-logo"
          src={`${import.meta.env.BASE_URL}ivforge-original-logo.webp`}
          alt="IVFORGE"
        />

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
  // 22. ОСНОВНОЙ WELCOME SCREEN
  // ====================================================

  /*
   * Эта часть выполняется только после успешной
   * серверной авторизации Telegram.
   *
   * Личный кабинет пока не подключаем.
   */

  return (

    <main
      className="welcome-screen"
      aria-label={
        authData
          ? `IVFORGE — ${authData.user.first_name}`
          : "IVFORGE"
      }
    >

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


// ======================================================
// 23. ЭКСПОРТ ПРИЛОЖЕНИЯ
// ======================================================

export default App;
