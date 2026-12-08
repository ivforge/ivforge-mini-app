

/*
=========================================================
 IVFORGE — ГЛАВНАЯ СТРАНИЦА ЛИЧНОГО КАБИНЕТА
=========================================================

 Состав:
 1. Двусторонняя карточка кошелька.
 2. Горизонтальный быстрый доступ.
 3. Нижняя навигация.

 В верхней части нет отдельного профиля.
 Персональные данные находятся на обратной
 стороне цифровой карты IVFORGE.

 Пока не реализованы:
 - настоящие финансовые балансы;
 - финансовые операции;
 - функционал инвестиций;
 - полноценный экран профиля.
*/


import { useEffect, useState } from "react";

// Подключаем компоненты личного кабинета.
import WalletFlipCard from "../components/WalletFlipCard";
import AdminPanel from "../components/AdminPanel";
import Investments from "../components/Investments";

// Функция проверки административных прав вызывается сервером.
import {
  checkWalletAdminAccess,
  type WalletAdminRole,
} from "../walletApi";


// ======================================================
// 1. ТИПЫ ДАННЫХ
// ======================================================

// Доступные разделы кабинета
type DashboardTab =
  | "home"
  | "wallet"
  | "investments"
  | "profile";

// Доступные языки
type Language = "ru" | "en";

// Профиль пользователя из Supabase
export interface DashboardUser {
  id: string;
  telegram_id: string;
  member_number: string;
  username: string | null;
  first_name: string;
  last_name: string | null;
  language_code: string | null;
  is_premium: boolean;
  app_language: Language;
}


// ======================================================
// 2. ПРОПСЫ ГЛАВНОЙ СТРАНИЦЫ
// ======================================================

interface DashboardProps {
  user: DashboardUser;
  language: Language;

  // Токен действующей сессии IVFORGE.
  sessionToken?: string;
}


// ======================================================
// 3. ИКОНКИ НИЖНЕЙ НАВИГАЦИИ
// ======================================================

function NavigationIcon({
  type
}: {
  type: DashboardTab;
}) {

  const common = {
    width: 25,
    height: 25,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const
  };

  switch (type) {

    // Главная
    case "home":
      return (
        <svg {...common}>
          <path d="m3 10 9-7 9 7" />
          <path d="M5 9v12h14V9" />
          <path d="M9 21v-7h6v7" />
        </svg>
      );

    // Кошелёк
    case "wallet":
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="15" rx="3" />
          <path d="M3 9h18" />
          <path d="M16 14h2" />
          <path d="M7 5V3h10v2" />
        </svg>
      );

    // Инвестиции
    case "investments":
      return (
        <svg {...common}>
          <path d="M3 3v18h18" />
          <path d="m7 14 4-4 3 3 6-7" />
          <path d="M15 6h5v5" />
        </svg>
      );

    // Профиль
    case "profile":
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c0-4 3-7 8-7s8 3 8 7" />
        </svg>
      );
  }
}


// ======================================================
// 4. ИКОНКИ БЫСТРОГО ДОСТУПА
// ======================================================

function QuickAccessIcon({
  type
}: {
  type: "wallet" | "investments";
}) {

  // Иконка кошелька
  if (type === "wallet") {

    return (
      <svg
        width="30"
        height="30"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="3" y="5" width="18" height="15" rx="3" />
        <path d="M3 9h18" />
        <path d="M16 14h2" />
        <path d="M7 5V3h10v2" />
      </svg>
    );
  }

  // Иконка инвестиций
  return (
    <svg
      width="30"
      height="30"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 3v18h18" />
      <path d="m7 14 4-4 3 3 6-7" />
      <path d="M15 6h5v5" />
    </svg>
  );
}


// ======================================================
// 5. СТРЕЛКА БЫСТРОГО ДОСТУПА
// ======================================================

function AccessArrow() {

  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}


// ======================================================
// 6. ПЕРЕВОДЫ ИНТЕРФЕЙСА
// ======================================================

const TEXTS = {

  ru: {
    quickAccess: "БЫСТРЫЙ ДОСТУП",

    wallet: "Кошелёк",
    investments: "Инвестиции",

    homeTab: "Главная",
    walletTab: "Кошелёк",
    investmentsTab: "Инвестиции",
    profileTab: "Профиль",

    comingSoon: "Раздел готовится к запуску.",
    returnHome: "Вернуться на главную"
  },

  en: {
    quickAccess: "QUICK ACCESS",

    wallet: "Wallet",
    investments: "Investments",

    homeTab: "Home",
    walletTab: "Wallet",
    investmentsTab: "Investments",
    profileTab: "Profile",

    comingSoon: "This section is coming soon.",
    returnHome: "Return to home"
  }

};


// ======================================================
// 7. ГЛАВНЫЙ КОМПОНЕНТ
// ======================================================

export default function Dashboard({
  user,
  language,
  sessionToken
}: DashboardProps) {

  // Активный раздел кабинета.
  const [activeTab, setActiveTab] =
    useState<DashboardTab>("home");

  // Административная панель открывается внутри раздела «Профиль».
  const [showAdminPanel, setShowAdminPanel] = useState(false);

  // Роль не берётся из профиля или Telegram-клиента.
  // Она появляется только после ответа защищённой Edge Function.
  const [adminRole, setAdminRole] =
    useState<WalletAdminRole | null>(null);

  const [adminAccessLoading, setAdminAccessLoading] =
    useState(false);

  // Тексты выбранного языка.
  const text = TEXTS[language];

  // Проверяем право видеть административный пункт только при входе
  // в профиль. Само API повторно проверяет права при каждом действии.
  useEffect(() => {
    if (activeTab !== "profile") {
      return;
    }

    let cancelled = false;

    setAdminRole(null);

    if (!sessionToken) {
      setAdminAccessLoading(false);
      return () => {
        cancelled = true;
      };
    }

    setAdminAccessLoading(true);

    checkWalletAdminAccess(sessionToken)
      .then((access) => {
        if (!cancelled) {
          setAdminRole(
            access.is_admin &&
              (access.role === "owner" || access.role === "admin")
              ? access.role
              : null,
          );
        }
      })
      .catch(() => {
        // Если проверка не удалась, административный пункт скрыт.
        if (!cancelled) {
          setAdminRole(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setAdminAccessLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeTab, sessionToken]);


  // ====================================================
  // 8. ПЕРЕХОД МЕЖДУ РАЗДЕЛАМИ
  // ====================================================

  function navigateTo(tab: DashboardTab) {

    setActiveTab(tab);

    // При уходе из профиля закрываем административную панель.
    if (tab !== "profile") {
      setShowAdminPanel(false);
    }

    // Возвращаем страницу в начало
    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }


  // ====================================================
  // 9. ДАННЫЕ ДЛЯ КАРТОЧКИ
  // ====================================================

  const walletUser = {
    first_name: user.first_name,
    last_name: user.last_name,
    username: user.username,
    member_number: String(user.member_number)
  };


  // ====================================================
  // 10. ОСНОВНАЯ СТРАНИЦА
  // ====================================================

  function renderPage() {

    // -----------------------------------------------
    // ГЛАВНАЯ
    // -----------------------------------------------

    if (activeTab === "home") {

      return (
        <div className="dashboard-home">

          {/* Двусторонний кошелёк IVFORGE */}
          <WalletFlipCard
            user={walletUser}
            language={language}
            sessionToken={sessionToken}
          />

          {/* Быстрый доступ */}
          <section className="dashboard-quick-access">

            <h2 className="dashboard-section-title">
              <span className="dashboard-title-marker" />
              {text.quickAccess}
            </h2>

            <div className="quick-access-grid">

              {/* Кошелёк */}
              <button
                type="button"
                className="quick-access-card"
                onClick={() => navigateTo("wallet")}
              >

                <span className="quick-access-icon">
                  <QuickAccessIcon type="wallet" />
                </span>

                <span className="quick-access-title">
                  {text.wallet}
                </span>

                <span className="quick-access-arrow">
                  <AccessArrow />
                </span>

              </button>


              {/* Инвестиции */}
              <button
                type="button"
                className="quick-access-card"
                onClick={() => navigateTo("investments")}
              >

                <span className="quick-access-icon">
                  <QuickAccessIcon type="investments" />
                </span>

                <span className="quick-access-title">
                  {text.investments}
                </span>

                <span className="quick-access-arrow">
                  <AccessArrow />
                </span>

              </button>

            </div>

          </section>

        </div>
      );
    }


    // -----------------------------------------------
    // ОТДЕЛЬНЫЙ РАЗДЕЛ КОШЕЛЬКА
    // -----------------------------------------------

    if (activeTab === "wallet") {

      return (
        <div className="dashboard-secondary-page">

          <WalletFlipCard
            user={walletUser}
            language={language}
            sessionToken={sessionToken}
            showDetails
          />

        </div>
      );
    }


    // -----------------------------------------------
    // РАЗДЕЛ ИНВЕСТИЦИЙ
    // -----------------------------------------------

    if (activeTab === "investments") {
      return (
        <div className="dashboard-secondary-page">
          <Investments
            language={language}
            sessionToken={sessionToken}
          />
        </div>
      );
    }


    // -----------------------------------------------
    // -----------------------------------------------
    // АДМИНИСТРАТИВНАЯ ПАНЕЛЬ
    // Она остаётся внутри вкладки «Профиль» и не добавляет
    // новую кнопку в нижнюю навигацию.
    // -----------------------------------------------

    if (showAdminPanel && adminRole && sessionToken) {
      return (
        <div className="dashboard-secondary-page">
          <AdminPanel
            sessionToken={sessionToken}
            role={adminRole}
            language={language}
            onBack={() => setShowAdminPanel(false)}
          />
        </div>
      );
    }

    // -----------------------------------------------
    // ПРОФИЛЬ
    // Административная кнопка отображается только после
    // положительного ответа сервера для owner/admin.
    // -----------------------------------------------

    return (
      <div className="dashboard-secondary-page">

        <h1 className="dashboard-page-title">
          {text.profileTab}
        </h1>

        {adminRole && sessionToken && (
          <button
            type="button"
            onClick={() => setShowAdminPanel(true)}
            aria-label={language === "ru" ? "Открыть администрирование" : "Open administration"}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              gap: "14px",
              padding: "16px",
              marginBottom: "14px",
              textAlign: "left",
              color: "#EEF2ED",
              background: "#111512",
              border: "1px solid #394439",
              borderRadius: "16px",
              cursor: "pointer",
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: "44px",
                height: "44px",
                flex: "0 0 44px",
                display: "grid",
                placeItems: "center",
                color: "#B5F34D",
                background: "#19231A",
                border: "1px solid #344B31",
                borderRadius: "12px",
              }}
            >
              <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3 19 6v5c0 4.7-2.8 8-7 10-4.2-2-7-5.3-7-10V6l7-3Z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </span>

            <span style={{ flex: 1, minWidth: 0 }}>
              <strong style={{ display: "block", fontSize: "14px", fontWeight: 750 }}>
                {language === "ru" ? "Администрирование" : "Administration"}
              </strong>
              <span style={{ display: "block", marginTop: "5px", color: "#98A399", fontSize: "12px" }}>
                {language === "ru" ? "Управление экосистемой IVFORGE" : "IVFORGE ecosystem management"}
              </span>
            </span>

            <span
              style={{
                color: "#B5F34D",
                border: "1px solid #536A3E",
                background: "#18231A",
                borderRadius: "999px",
                padding: "6px 9px",
                fontSize: "10px",
                fontWeight: 800,
                letterSpacing: ".06em",
              }}
            >
              {adminRole.toUpperCase()}
            </span>
          </button>
        )}

        {/* ЛИЧНЫЕ ДАННЫЕ */}
        <section
          aria-labelledby="profile-details-title"
          style={{
            width: "100%",
            boxSizing: "border-box",
            padding: "18px",
            marginBottom: "14px",
            color: "#EEF2ED",
            background: "#090B09",
            border: "1px solid #292D29",
            borderRadius: "18px",
          }}
        >
          <h2
            id="profile-details-title"
            style={{
              margin: "0 0 16px",
              color: "#F1F4EF",
              fontSize: "16px",
              fontWeight: 750,
            }}
          >
            {language === "ru" ? "Личные данные" : "Personal details"}
          </h2>

          <div style={{ display: "grid", gap: "14px" }}>
            <div>
              <div style={{ color: "#8E9890", fontSize: "11px", marginBottom: "5px" }}>
                {language === "ru" ? "ИМЯ И ФАМИЛИЯ" : "FULL NAME"}
              </div>
              <div style={{ color: "#F1F4EF", fontSize: "15px", fontWeight: 650, overflowWrap: "anywhere" }}>
                {[user.first_name, user.last_name].filter(Boolean).join(" ") || "—"}
              </div>
            </div>

            <div style={{ height: "1px", background: "#252A25" }} />

            <div>
              <div style={{ color: "#8E9890", fontSize: "11px", marginBottom: "5px" }}>
                TELEGRAM ID
              </div>
              <div style={{ color: "#F1F4EF", fontSize: "15px", fontWeight: 650, fontVariantNumeric: "tabular-nums", overflowWrap: "anywhere" }}>
                {user.telegram_id}
              </div>
            </div>

            <div style={{ height: "1px", background: "#252A25" }} />

            <div>
              <div style={{ color: "#8E9890", fontSize: "11px", marginBottom: "5px" }}>
                {language === "ru" ? "НОМЕР УЧАСТНИКА IVFORGE" : "IVFORGE MEMBER NUMBER"}
              </div>
              <div style={{ color: "#B5F34D", fontSize: "17px", fontWeight: 800, letterSpacing: ".04em", fontVariantNumeric: "tabular-nums" }}>
                {String(user.member_number).padStart(6, "0")}
              </div>
            </div>
          </div>
        </section>

        {/* ПОДДЕРЖКА */}
        <section
          aria-labelledby="profile-support-title"
          style={{
            width: "100%",
            boxSizing: "border-box",
            padding: "18px",
            color: "#EEF2ED",
            background: "#090B09",
            border: "1px solid #292D29",
            borderRadius: "18px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "14px" }}>
            <span
              aria-hidden="true"
              style={{
                width: "42px",
                height: "42px",
                flex: "0 0 42px",
                display: "grid",
                placeItems: "center",
                color: "#B5F34D",
                background: "#19231A",
                border: "1px solid #344B31",
                borderRadius: "12px",
              }}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 13v-2a8 8 0 0 1 16 0v2" />
                <path d="M4 13h3v6H6a2 2 0 0 1-2-2v-4Z" />
                <path d="M20 13h-3v6h1a2 2 0 0 0 2-2v-4Z" />
                <path d="M17 19c-.8 1.2-2.2 2-4 2h-1" />
              </svg>
            </span>
            <div style={{ minWidth: 0 }}>
              <h2 id="profile-support-title" style={{ margin: 0, color: "#F1F4EF", fontSize: "15px", fontWeight: 750 }}>
                {language === "ru" ? "Поддержка" : "Support"}
              </h2>
              <p style={{ margin: "4px 0 0", color: "#98A399", fontSize: "12px", lineHeight: 1.4 }}>
                {language === "ru" ? "Помощь по вопросам работы IVFORGE" : "Help with IVFORGE questions"}
              </p>
            </div>
          </div>

          <a
            href="https://t.me/ivforge"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              width: "100%",
              minHeight: "48px",
              boxSizing: "border-box",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "9px",
              padding: "12px 16px",
              color: "#10150D",
              background: "#B5F34D",
              border: "1px solid #B5F34D",
              borderRadius: "12px",
              fontSize: "14px",
              fontWeight: 800,
              textDecoration: "none",
              cursor: "pointer",
            }}
          >
            <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M21.7 4.4 18.5 19.5c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L6 13.1l-4.9-1.5c-1.1-.3-1.1-1.1.2-1.6L20.4 2.7c.9-.3 1.7.2 1.3 1.7Z" />
            </svg>
            {language === "ru" ? "Связаться с администратором" : "Contact administrator"}
          </a>
        </section>

        {/* При проверке доступа кнопка не показывается даже временно. */}
        {adminAccessLoading && null}

      </div>
    );
  }


  // ====================================================
  // 11. ОСНОВНАЯ СТРУКТУРА КАБИНЕТА
  // ====================================================

  return (

    <div className="dashboard-shell">

      {/* Основное содержимое */}
      <main className="dashboard-main">

        {renderPage()}

      </main>


      {/* Нижняя навигация */}
      <nav
        className="dashboard-bottom-navigation"
        aria-label={
          language === "ru"
            ? "Основная навигация"
            : "Main navigation"
        }
      >

        {/* Главная */}
        <button
          type="button"
          className={`navigation-item ${
            activeTab === "home" ? "active" : ""
          }`}
          onClick={() => navigateTo("home")}
          aria-current={
            activeTab === "home"
              ? "page"
              : undefined
          }
        >

          <NavigationIcon type="home" />

          <span>{text.homeTab}</span>

        </button>


        {/* Кошелёк */}
        <button
          type="button"
          className={`navigation-item ${
            activeTab === "wallet" ? "active" : ""
          }`}
          onClick={() => navigateTo("wallet")}
          aria-current={
            activeTab === "wallet"
              ? "page"
              : undefined
          }
        >

          <NavigationIcon type="wallet" />

          <span>{text.walletTab}</span>

        </button>


        {/* Инвестиции */}
        <button
          type="button"
          className={`navigation-item ${
            activeTab === "investments" ? "active" : ""
          }`}
          onClick={() => navigateTo("investments")}
          aria-current={
            activeTab === "investments"
              ? "page"
              : undefined
          }
        >

          <NavigationIcon type="investments" />

          <span>{text.investmentsTab}</span>

        </button>


        {/* Профиль */}
        <button
          type="button"
          className={`navigation-item ${
            activeTab === "profile" ? "active" : ""
          }`}
          onClick={() => navigateTo("profile")}
          aria-current={
            activeTab === "profile"
              ? "page"
              : undefined
          }
        >

          <NavigationIcon type="profile" />

          <span>{text.profileTab}</span>

        </button>

      </nav>

    </div>
  );
}
