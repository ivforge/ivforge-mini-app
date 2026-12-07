
/*
=========================================================
 IVFORGE — ГЛАВНАЯ СТРАНИЦА ЛИЧНОГО КАБИНЕТА
=========================================================

 Состав главной:
 1. Двусторонняя карточка кошелька IVFORGE.
 2. Быстрый доступ к кошельку.
 3. Быстрый доступ к инвестициям.
 4. Нижняя навигация.

 В верхней части страницы нет отдельного профиля.
 Все персональные данные находятся на обратной
 стороне цифровой карты IVFORGE.

 Пока не реализованы:
 - финансовые операции;
 - настоящие балансы;
 - функционал инвестиций;
 - отдельный экран настроек профиля.
*/


import { useState } from "react";

// Подключаем нашу двустороннюю карту кошелька
import WalletFlipCard from "../components/WalletFlipCard";


// ======================================================
// 1. ТИПЫ ДАННЫХ
// ======================================================

// Доступные разделы кабинета
type DashboardTab =
  | "home"
  | "wallet"
  | "investments"
  | "profile";

// Поддерживаемые языки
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
}


// ======================================================
// 3. ИКОНКИ НИЖНЕЙ НАВИГАЦИИ
// ======================================================

function NavigationIcon({
  type
}: {
  type: DashboardTab;
}) {

  const commonProps = {
    width: 23,
    height: 23,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const
  };

  switch (type) {

    case "home":
      return (
        <svg {...commonProps}>
          <path d="m3 10 9-7 9 7" />
          <path d="M5 9v12h14V9" />
          <path d="M9 21v-7h6v7" />
        </svg>
      );

    case "wallet":
      return (
        <svg {...commonProps}>
          <rect x="3" y="5" width="18" height="15" rx="3" />
          <path d="M3 9h18" />
          <path d="M16 14h2" />
          <path d="M7 5V3h10v2" />
        </svg>
      );

    case "investments":
      return (
        <svg {...commonProps}>
          <path d="M3 3v18h18" />
          <path d="m7 14 4-4 3 3 6-7" />
          <path d="M15 6h5v5" />
        </svg>
      );

    case "profile":
      return (
        <svg {...commonProps}>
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

  if (type === "wallet") {

    return (
      <svg
        width="30"
        height="30"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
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

  return (
    <svg
      width="30"
      height="30"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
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
// 5. ТЕКСТЫ ИНТЕРФЕЙСА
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

    walletTitle: "МОЙ КОШЕЛЁК",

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

    walletTitle: "MY WALLET",

    comingSoon: "This section is coming soon.",
    returnHome: "Return to home"
  }

};


// ======================================================
// 6. ГЛАВНЫЙ КОМПОНЕНТ
// ======================================================

export default function Dashboard({
  user,
  language
}: DashboardProps) {

  // Выбранный раздел кабинета
  const [activeTab, setActiveTab] =
    useState<DashboardTab>("home");

  // Тексты выбранного языка
  const text = TEXTS[language];


  // ====================================================
  // 7. ПЕРЕХОД МЕЖДУ РАЗДЕЛАМИ
  // ====================================================

  function navigateTo(tab: DashboardTab) {

    // Запоминаем выбранный раздел в текущем сеансе
    setActiveTab(tab);

    // При каждом переходе начинаем с верхней части страницы
    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }


  // ====================================================
  // 8. СОДЕРЖИМОЕ СТРАНИЦЫ
  // ====================================================

  function renderPage() {

    // Главная страница
    if (activeTab === "home") {

      return (
        <div className="dashboard-home">

          {/* Двусторонняя карточка кошелька */}
          <WalletFlipCard
            user={{
              first_name: user.first_name,
              last_name: user.last_name,
              username: user.username,
              member_number: String(user.member_number)
            }}
            language={language}
          />

          {/* Быстрый доступ */}
          <section className="dashboard-quick-access">

            <h2 className="dashboard-section-title">
              {text.quickAccess}
            </h2>

            <div className="quick-access-grid">

              {/* Переход в кошелёк */}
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

              </button>


              {/* Переход в инвестиции */}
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

              </button>

            </div>

          </section>

        </div>
      );
    }


    // Отдельная страница кошелька
    if (activeTab === "wallet") {

      return (
        <div className="dashboard-secondary-page">

          <h1 className="dashboard-page-title">
            {text.wallet}
          </h1>

          <WalletFlipCard
            user={{
              first_name: user.first_name,
              last_name: user.last_name,
              username: user.username,
              member_number: String(user.member_number)
            }}
            language={language}
          />

        </div>
      );
    }


    // Временная страница инвестиций
    if (activeTab === "investments") {

      return (
        <div className="dashboard-secondary-page">

          <h1 className="dashboard-page-title">
            {text.investments}
          </h1>

          <div className="dashboard-placeholder">
            <QuickAccessIcon type="investments" />

            <p>{text.comingSoon}</p>

          </div>

        </div>
      );
    }


    // Временная страница профиля
    return (
      <div className="dashboard-secondary-page">

        <h1 className="dashboard-page-title">
          {text.profileTab}
        </h1>

        <div className="dashboard-placeholder">
          <NavigationIcon type="profile" />

          <p>{text.comingSoon}</p>

        </div>

      </div>
    );
  }


  // ====================================================
  // 9. ГЛАВНАЯ СТРУКТУРА КАБИНЕТА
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
