
/*
=========================================================
 IVFORGE — ДВУСТОРОННЯЯ КАРТА КОШЕЛЬКА
=========================================================

 Лицевая сторона:
 - Заголовок МОЙ КОШЕЛЁК.
 - Один глаз в правом верхнем углу.
 - Крупный баланс выбранного актива.
 - Два ряда карточек активов.

 Обратная сторона:
 - Логотип IVFORGE.
 - DIGITAL MEMBER CARD.
 - Чип карты.
 - Имя и фамилия.
 - Telegram username.
 - Номер участника.
 - Статус.

 Визуальный стиль:
 - Чёрный фон.
 - Графитовые поверхности.
 - Белая типографика.
 - Салатовые акценты.
 - Без фоновых свечений и градиентов.
*/


import { useState } from "react";


// ======================================================
// 1. ДАННЫЕ ПОЛЬЗОВАТЕЛЯ
// ======================================================

export interface WalletCardUser {
  first_name: string;
  last_name: string | null;
  username: string | null;
  member_number: string;
}


// ======================================================
// 2. ТИП АКТИВА
// ======================================================

interface Asset {
  id: string;
  title: string;
  subtitle?: string;
  displayUnit: string;
}


// ======================================================
// 3. ОСНОВНЫЕ БАЛАНСЫ
// ======================================================

const MAIN_ASSETS: Asset[] = [
  {
    id: "IVF",
    title: "IVF",
    subtitle: "Мемкоин",
    displayUnit: "IVF"
  },
  {
    id: "RUB",
    title: "RUB",
    subtitle: "Рубли",
    displayUnit: "RUB"
  },
  {
    id: "USD",
    title: "USD",
    subtitle: "Доллары",
    displayUnit: "USD"
  },
  {
    id: "EUR",
    title: "EUR",
    subtitle: "Евро",
    displayUnit: "EUR"
  },
  {
    id: "BONUS",
    title: "БОНУСЫ",
    subtitle: "Бонусы",
    displayUnit: "БОНУСОВ"
  }
];


// ======================================================
// 4. КРИПТОВАЛЮТЫ
// ======================================================

const CRYPTO_ASSETS: Asset[] = [
  {
    id: "USDT",
    title: "USDT",
    displayUnit: "USDT"
  },
  {
    id: "GRAMM",
    title: "GRAMM",
    displayUnit: "GRAMM"
  },
  {
    id: "BTC",
    title: "BTC",
    displayUnit: "BTC"
  },
  {
    id: "SOL",
    title: "SOL",
    displayUnit: "SOL"
  },
  {
    id: "ETH",
    title: "ETH",
    displayUnit: "ETH"
  }
];


// ======================================================
// 5. ИКОНКИ АКТИВОВ
// ======================================================

function AssetIcon({
  id,
  size = 27
}: {
  id: string;
  size?: number;
}) {

  const common = {
    width: size,
    height: size,
    viewBox: "0 0 40 40",
    xmlns: "http://www.w3.org/2000/svg",
    "aria-hidden": true as const
  };

  switch (id) {

    // Фирменная иконка IVF — монеты
    case "IVF":
      return (
        <svg {...common} fill="none" stroke="currentColor"
          strokeWidth="2.4" strokeLinecap="round">
          <ellipse cx="20" cy="11" rx="14" ry="6" />
          <path d="M6 11v9c0 3 6 6 14 6s14-3 14-6v-9" />
          <path d="M6 20v9c0 3 6 6 14 6s14-3 14-6v-9" />
        </svg>
      );

    // Российский рубль
    case "RUB":
      return (
        <svg {...common} fill="none" stroke="currentColor"
          strokeWidth="2">
          <circle cx="20" cy="20" r="15" />
          <text x="20" y="26" textAnchor="middle"
            fontSize="21" fontWeight="600"
            fill="currentColor" stroke="none">₽</text>
        </svg>
      );

    // Американский доллар
    case "USD":
      return (
        <svg {...common} fill="none" stroke="currentColor"
          strokeWidth="2">
          <circle cx="20" cy="20" r="15" />
          <text x="20" y="27" textAnchor="middle"
            fontSize="22" fontWeight="600"
            fill="currentColor" stroke="none">$</text>
        </svg>
      );

    // Евро
    case "EUR":
      return (
        <svg {...common} fill="none" stroke="currentColor"
          strokeWidth="2">
          <circle cx="20" cy="20" r="15" />
          <text x="20" y="27" textAnchor="middle"
            fontSize="22" fontWeight="600"
            fill="currentColor" stroke="none">€</text>
        </svg>
      );

    // Бонусы
    case "BONUS":
      return (
        <svg {...common} fill="none" stroke="currentColor"
          strokeWidth="2" strokeLinecap="round"
          strokeLinejoin="round">
          <rect x="5" y="16" width="30" height="19" rx="3" />
          <path d="M20 16v19M4 13h32v7H4z" />
          <path d="M20 13C10 13 9 10 10 7c1-3 6-2 10 6Z" />
          <path d="M20 13c10 0 11-3 10-6-1-3-6-2-10 6Z" />
        </svg>
      );

    // USDT
    case "USDT":
      return (
        <svg {...common}>
          <circle cx="20" cy="20" r="19" fill="#26A17B" />
          <path
            d="M9 10h22v4H22v3c5 .3 9 1.1 9 2.1 0 1.4-5 2.2-11 2.2s-11-.8-11-2.2c0-1 4-1.8 9-2.1v-3H9Zm5 10c2 .5 4 .7 6 .7s4-.2 6-.7v4c0 2-3 3-6 3s-6-1-6-3Z"
            fill="#ffffff"
          />
        </svg>
      );

    // TON / GRAMM
    case "GRAMM":
      return (
        <svg {...common} fill="none" stroke="#0098EA"
          strokeWidth="3" strokeLinejoin="round">
          <path d="M7 9h26L20 34Z" />
          <path d="M7 9 20 34 22 9" />
          <path d="M33 9 22 9" />
        </svg>
      );

    // Bitcoin
    case "BTC":
      return (
        <svg {...common}>
          <text x="20" y="31" textAnchor="middle"
            fill="#F7931A" fontSize="36"
            fontWeight="700">₿</text>
        </svg>
      );

    // Solana
    case "SOL":
      return (
        <svg {...common}>
          <path d="M8 8h27l-5 6H3Z" fill="#14F195" />
          <path d="M8 17h27l-5 6H3Z" fill="#70E0CE" />
          <path d="M8 26h27l-5 6H3Z" fill="#9945FF" />
        </svg>
      );

    // Ethereum
    case "ETH":
      return (
        <svg {...common}>
          <path d="M20 2 7 21l13-6Z" fill="#AEB5C2" />
          <path d="m20 2 13 19-13-6Z" fill="#758091" />
          <path d="m7 24 13 14V19Z" fill="#AEB5C2" />
          <path d="m33 24-13 14V19Z" fill="#758091" />
        </svg>
      );

    default:
      return null;
  }
}


// ======================================================
// 6. ИКОНКА ГЛАЗА
// ======================================================

function EyeIcon({ hidden = false }: { hidden?: boolean }) {

  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {hidden && <path d="M3 3l18 18" />}
    </svg>
  );
}


// ======================================================
// 7. ЧИП БАНКОВСКОЙ КАРТЫ
// ======================================================

function CardChip() {

  return (
    <svg
      viewBox="0 0 54 42"
      width="48"
      height="38"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect x="1" y="1" width="52" height="40"
        rx="6" fill="#C5C5C5" stroke="#888888" />

      <path
        d="M18 1V41M36 1V41M1 14H53M1 28H53"
        stroke="#737373"
        strokeWidth="1.2"
      />

      <path
        d="M18 14H36V28H18Z"
        stroke="#737373"
        strokeWidth="1.2"
      />
    </svg>
  );
}


// ======================================================
// 8. НОМЕР УЧАСТНИКА
// ======================================================

function formatMemberNumber(value: string): string {

  // Извлекаем числовую часть номера
  const digits = value.replace(/\D/g, "");

  if (!digits) {
    return "IVF-000000";
  }

  return `IVF-${digits.padStart(6, "0")}`;
}


// ======================================================
// 9. КОМПОНЕНТ ДВУСТОРОННЕЙ КАРТЫ
// ======================================================

interface WalletFlipCardProps {
  user: WalletCardUser;
  language: "ru" | "en";
}

export default function WalletFlipCard({
  user,
  language
}: WalletFlipCardProps) {

  // По умолчанию выбран наш мемкоин IVF
  const [selectedAsset, setSelectedAsset] = useState<Asset>(
    MAIN_ASSETS[0]
  );

  // Состояние переворота карты
  const [isFlipped, setIsFlipped] = useState(false);


  // Имя владельца карты
  const fullName = [
    user.first_name,
    user.last_name
  ]
    .filter(Boolean)
    .join(" ");


  // Telegram username
  const username = user.username
    ? `@${user.username}`
    : "Telegram username отсутствует";


  // Уникальный номер участника
  const memberNumber = formatMemberNumber(
    user.member_number
  );


  // Переключение выбранного актива
  function selectAsset(asset: Asset) {

    setSelectedAsset(asset);

    // При выборе актива показываем лицевую сторону
    setIsFlipped(false);
  }


  // Переворот между кошельком и картой
  function toggleCard() {

    setIsFlipped((previous) => !previous);
  }


  // ====================================================
  // 10. ОТОБРАЖЕНИЕ ДВУСТОРОННЕЙ КАРТЫ
  // ====================================================

  return (

    <section
      className="wallet-flip-section"
      aria-label="Кошелёк IVFORGE"
    >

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

            {/* Заголовок и единственная кнопка глаза */}
            <div className="wallet-heading">

              <div className="wallet-heading-title">
                {language === "ru"
                  ? "МОЙ КОШЕЛЁК"
                  : "MY WALLET"}
              </div>

              <button
                type="button"
                className="wallet-eye-button"
                onClick={toggleCard}
                aria-label={
                  language === "ru"
                    ? "Открыть карту участника"
                    : "Open member card"
                }
                tabIndex={isFlipped ? -1 : 0}
              >
                <EyeIcon />
              </button>

            </div>


            {/* Крупный баланс выбранного актива */}
            <div className="wallet-main-balance">

              <div className="wallet-main-icon">
                <AssetIcon
                  id={selectedAsset.id}
                  size={48}
                />
              </div>

              <div className="wallet-balance-value">
                0 {selectedAsset.displayUnit}
              </div>

            </div>


            {/* Первый ряд — основные балансы */}
            <div className="wallet-assets-group">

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
                      <AssetIcon
                        id={asset.id}
                        size={27}
                      />
                    </span>

                    <span className="wallet-asset-title">
                      {asset.title}
                    </span>

                    <span className="wallet-asset-subtitle">
                      {asset.subtitle}
                    </span>

                  </button>

                ))}

              </div>

            </div>


            {/* Второй ряд — криптовалюты */}
            <div className="wallet-assets-group wallet-crypto-group">

              <div className="wallet-assets-grid">

                {CRYPTO_ASSETS.map((asset) => (

                  <button
                    key={asset.id}
                    type="button"
                    className={`wallet-asset-card crypto-asset-card ${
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
                      <AssetIcon
                        id={asset.id}
                        size={29}
                      />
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

            <div className="ivforge-member-card">


              {/* Логотип и название карты */}
              <div className="member-card-header">

                <div className="member-card-brand">
                  <span>IV</span><strong>FORGE</strong>
                </div>

                <div className="member-card-type">
                  DIGITAL MEMBER CARD
                </div>

              </div>


              {/* Чип карты */}
              <div className="member-card-chip">
                <CardChip />
              </div>


              {/* Имя и username владельца */}
              <div className="member-card-details">

                <div className="member-card-name">
                  {fullName || "IVFORGE MEMBER"}
                </div>

                <div className="member-card-username">
                  {username}
                </div>

              </div>


              {/* Номер и статус участника */}
              <div className="member-card-footer">

                <div className="member-card-number-block">

                  <div className="member-card-number-label">
                    {language === "ru"
                      ? "НОМЕР УЧАСТНИКА"
                      : "MEMBER NUMBER"}
                  </div>

                  <div className="member-card-number">
                    {memberNumber}
                  </div>

                </div>

                <div className="member-card-divider" />

                <div className="member-card-status">

                  <div className="member-card-status-label">
                    {language === "ru"
                      ? "СТАТУС"
                      : "STATUS"}
                  </div>

                  <div className="member-card-status-value">

                    <span className="member-card-crown">
                      ♛
                    </span>

                    {language === "ru"
                      ? "Участник экосистемы"
                      : "Ecosystem Member"}

                  </div>

                </div>

              </div>


              {/* Кнопка возврата к кошельку */}
              <button
                type="button"
                className="wallet-eye-button member-card-return"
                onClick={toggleCard}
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

      </div>

    </section>
  );
}
