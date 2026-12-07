
/*
=========================================================
 IVFORGE — ДВУСТОРОННЯЯ КАРТА КОШЕЛЬКА
=========================================================

 Лицевая сторона:
 - Общий баланс выбранного актива.
 - Пять основных балансов.
 - Пять криптовалютных активов.
 - Кнопка переворота карты.

 Обратная сторона:
 - Персональная карта участника IVFORGE.
 - Имя и фамилия.
 - Telegram username.
 - Уникальный номер участника.
 - Статус участника.

 Дизайн:
 - Чёрный фон.
 - Графитовые поверхности.
 - Белая типографика.
 - Неоново-салатовые акценты.
 - Без фоновых свечений и градиентов.

 Все балансы пока демонстрационные.
 Подключение настоящих балансов выполним отдельно.
*/

import { useState } from "react";


// ======================================================
// 1. ТИП ДАННЫХ ПОЛЬЗОВАТЕЛЯ
// ======================================================

export interface WalletCardUser {
  // Имя пользователя Telegram
  first_name: string;

  // Фамилия пользователя Telegram
  last_name: string | null;

  // Telegram username без символа @
  username: string | null;

  // Уникальный номер участника из базы IVFORGE
  member_number: string;
}


// ======================================================
// 2. ТИП АКТИВА
// ======================================================

interface Asset {
  id: string;
  title: string;
  balanceLabel: string;
  symbol: string;
}


// ======================================================
// 3. СПИСОК ОСНОВНЫХ БАЛАНСОВ
// ======================================================

const MAIN_ASSETS: Asset[] = [
  {
    id: "IVF",
    title: "IVF",
    balanceLabel: "IVF",
    symbol: "IV"
  },
  {
    id: "RUB",
    title: "RUB",
    balanceLabel: "RUB",
    symbol: "₽"
  },
  {
    id: "USD",
    title: "USD",
    balanceLabel: "USD",
    symbol: "$"
  },
  {
    id: "EUR",
    title: "EUR",
    balanceLabel: "EUR",
    symbol: "€"
  },
  {
    id: "BONUS",
    title: "Бонусы",
    balanceLabel: "БОНУСОВ",
    symbol: "+"
  }
];


// ======================================================
// 4. СПИСОК КРИПТОВАЛЮТ
// ======================================================

const CRYPTO_ASSETS: Asset[] = [
  {
    id: "USDT",
    title: "USDT",
    balanceLabel: "USDT",
    symbol: "₮"
  },
  {
    id: "GRAMM",
    title: "GRAMM",
    balanceLabel: "GRAMM",
    symbol: "G"
  },
  {
    id: "BTC",
    title: "BTC",
    balanceLabel: "BTC",
    symbol: "₿"
  },
  {
    id: "SOL",
    title: "SOL",
    balanceLabel: "SOL",
    symbol: "◎"
  },
  {
    id: "ETH",
    title: "ETH",
    balanceLabel: "ETH",
    symbol: "Ξ"
  }
];


// ======================================================
// 5. ИКОНКА ГЛАЗА
// ======================================================

function EyeIcon({ hidden = false }: { hidden?: boolean }) {

  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >

      {/* Основной контур глаза */}
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />

      {/* Зрачок */}
      <circle cx="12" cy="12" r="3" />

      {/* Линия скрытия баланса */}
      {hidden && (
        <path d="M3 3l18 18" />
      )}

    </svg>
  );
}


// ======================================================
// 6. ИКОНКА ЧИПА БАНКОВСКОЙ КАРТЫ
// ======================================================

function CardChip() {

  return (
    <svg
      viewBox="0 0 54 42"
      width="54"
      height="42"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="52"
        height="40"
        rx="7"
        fill="#AEB49F"
        stroke="#737A65"
        strokeWidth="1.5"
      />

      <path
        d="M18 1V41M36 1V41M1 14H53M1 28H53"
        stroke="#747C65"
        strokeWidth="1.3"
      />

      <path
        d="M18 14H36V28H18Z"
        stroke="#747C65"
        strokeWidth="1.3"
      />
    </svg>
  );
}


// ======================================================
// 7. ФОРМАТИРОВАНИЕ НОМЕРА УЧАСТНИКА
// ======================================================

function formatMemberNumber(value: string): string {

  /*
   * Номер приходит из Supabase.
   *
   * Пример:
   * В базе: 371
   * На карте: IVF-000371
   */

  const digits = value.replace(/\D/g, "");

  if (!digits) {
    return "IVF-000000";
  }

  return `IVF-${digits.padStart(6, "0")}`;
}


// ======================================================
// 8. ОСНОВНОЙ КОМПОНЕНТ
// ======================================================

interface WalletFlipCardProps {
  user: WalletCardUser;
  language: "ru" | "en";
}

export default function WalletFlipCard({
  user,
  language
}: WalletFlipCardProps) {

  // Выбранный актив
  const [selectedAsset, setSelectedAsset] = useState<Asset>(
    MAIN_ASSETS[0]
  );

  // Состояние переворота карты
  const [isFlipped, setIsFlipped] = useState(false);

  // Состояние скрытия баланса
  const [balanceHidden, setBalanceHidden] = useState(false);

  // Полное имя пользователя
  const fullName = [
    user.first_name,
    user.last_name
  ]
    .filter(Boolean)
    .join(" ");

  // Telegram username
  const telegramUsername = user.username
    ? `@${user.username}`
    : "Telegram username не указан";

  // Уникальный номер участника
  const formattedMemberNumber = formatMemberNumber(
    user.member_number
  );

  // Функция переключения актива
  function selectAsset(asset: Asset) {
    setSelectedAsset(asset);

    // При выборе актива возвращаемся к кошельку
    setIsFlipped(false);
  }

  // Функция переворота карты
  function flipCard() {
    setIsFlipped((previous) => !previous);
  }


  // ====================================================
  // 9. ОТОБРАЖЕНИЕ КАРТЫ
  // ====================================================

  return (

    <section
      className="wallet-flip-section"
      aria-label="Кошелёк IVFORGE"
    >

      {/* Контейнер 3D-переворота */}
      <div
        className={`wallet-flip-container ${
          isFlipped ? "is-flipped" : ""
        }`}
      >

        <div className="wallet-flip-inner">


          {/* ==========================================
              ЛИЦЕВАЯ СТОРОНА — КОШЕЛЁК
          ========================================== */}

          <div
            className="wallet-flip-face wallet-flip-front"
            aria-hidden={isFlipped}
          >

            {/* Заголовок кошелька */}
            <div className="wallet-heading">

              <div className="wallet-heading-title">
                {language === "ru"
                  ? "МОЙ КОШЕЛЁК"
                  : "MY WALLET"}
              </div>

              {/* Кнопка переворота карты */}
              <button
                type="button"
                className="wallet-eye-button"
                onClick={flipCard}
                aria-label={
                  language === "ru"
                    ? "Открыть персональную карту"
                    : "Open member card"
                }
                tabIndex={isFlipped ? -1 : 0}
              >
                <EyeIcon />
              </button>

            </div>


            {/* Верхний блок выбранного баланса */}
            <div className="wallet-main-balance">

              <div className="wallet-balance-name">
                {selectedAsset.title}
              </div>

              <div className="wallet-balance-value">

                {balanceHidden
                  ? "••••••"
                  : selectedAsset.id === "BONUS"
                    ? `0 ${selectedAsset.balanceLabel}`
                    : `0 ${selectedAsset.balanceLabel}`}

              </div>

              <button
                type="button"
                className="wallet-balance-visibility"
                onClick={() => setBalanceHidden(
                  (previous) => !previous
                )}
                aria-label={
                  balanceHidden
                    ? "Показать баланс"
                    : "Скрыть баланс"
                }
              >
                <EyeIcon hidden={balanceHidden} />
              </button>

            </div>


            {/* Основные балансы */}
            <div className="wallet-assets-group">

              <div className="wallet-assets-label">
                {language === "ru"
                  ? "ОСНОВНЫЕ БАЛАНСЫ"
                  : "MAIN BALANCES"}
              </div>

              <div className="wallet-assets-grid">

                {MAIN_ASSETS.map((asset) => (

                  <button
                    key={asset.id}
                    type="button"
                    className={`wallet-asset-card ${
                      selectedAsset.id === asset.id
                        ? "active"
                        : ""
                    }`}
                    onClick={() => selectAsset(asset)}
                    aria-pressed={
                      selectedAsset.id === asset.id
                    }
                  >

                    <span className="wallet-asset-symbol">
                      {asset.symbol}
                    </span>

                    <span className="wallet-asset-title">
                      {asset.title}
                    </span>

                  </button>

                ))}

              </div>

            </div>


            {/* Криптовалютные балансы */}
            <div className="wallet-assets-group">

              <div className="wallet-assets-label">
                {language === "ru"
                  ? "КРИПТОВАЛЮТЫ"
                  : "CRYPTO ASSETS"}
              </div>

              <div className="wallet-assets-grid">

                {CRYPTO_ASSETS.map((asset) => (

                  <button
                    key={asset.id}
                    type="button"
                    className={`wallet-asset-card ${
                      selectedAsset.id === asset.id
                        ? "active"
                        : ""
                    }`}
                    onClick={() => selectAsset(asset)}
                    aria-pressed={
                      selectedAsset.id === asset.id
                    }
                  >

                    <span className="wallet-asset-symbol">
                      {asset.symbol}
                    </span>

                    <span className="wallet-asset-title">
                      {asset.title}
                    </span>

                  </button>

                ))}

              </div>

            </div>

          </div>


          {/* ==========================================
              ОБРАТНАЯ СТОРОНА — КАРТА УЧАСТНИКА
          ========================================== */}

          <div
            className="wallet-flip-face wallet-flip-back"
            aria-hidden={!isFlipped}
          >

            {/* Персональная карта IVFORGE */}
            <div className="ivforge-member-card">

              {/* Верхняя часть карты */}
              <div className="member-card-header">

                <div className="member-card-brand">
                  IVFORGE
                </div>

                <div className="member-card-type">
                  DIGITAL MEMBER CARD
                </div>

              </div>


              {/* Чип карты */}
              <div className="member-card-chip">
                <CardChip />
              </div>


              {/* Данные владельца */}
              <div className="member-card-details">

                <div className="member-card-name-label">
                  {language === "ru"
                    ? "ВЛАДЕЛЕЦ КАРТЫ"
                    : "CARD HOLDER"}
                </div>

                <div className="member-card-name">
                  {fullName || "IVFORGE MEMBER"}
                </div>

                <div className="member-card-username">
                  {telegramUsername}
                </div>

              </div>


              {/* Нижняя часть карты */}
              <div className="member-card-footer">

                <div className="member-card-number-block">

                  <div className="member-card-number-label">
                    {language === "ru"
                      ? "НОМЕР УЧАСТНИКА"
                      : "MEMBER NUMBER"}
                  </div>

                  <div className="member-card-number">
                    {formattedMemberNumber}
                  </div>

                </div>

                <div className="member-card-status">

                  <div className="member-card-status-label">
                    {language === "ru"
                      ? "СТАТУС"
                      : "STATUS"}
                  </div>

                  <div className="member-card-status-value">
                    {language === "ru"
                      ? "Участник экосистемы"
                      : "Ecosystem Member"}
                  </div>

                </div>

              </div>

            </div>


            {/* Кнопка возврата к кошельку */}
            <button
              type="button"
              className="wallet-eye-button member-card-return"
              onClick={flipCard}
              aria-label={
                language === "ru"
                  ? "Вернуться к кошельку"
                  : "Return to wallet"
              }
              tabIndex={isFlipped ? 0 : -1}
            >
              <EyeIcon hidden />
            </button>

          </div>

        </div>

      </div>

    </section>
  );
}
