import { useEffect, useState } from "react";
import {
  getWalletAsset,
  getWalletBalances,
  getWalletHistory,
  createRubWithdrawal,
  createCryptoWithdrawal,
  type WalletAssetCode,
  type WalletCryptoAssetCode,
  type WalletCryptoNetwork,
  type WalletBalance,
  type WalletHistoryCursor,
  type WalletTransaction,
} from "../walletApi";

export interface WalletCardUser {
  first_name: string;
  last_name: string | null;
  username: string | null;
  member_number: string;
}

interface Asset {
  id: string;
  title: string;
  titleEn?: string;
  subtitle?: string;
  subtitleEn?: string;
}


type CryptoWithdrawalConfig = {
  network: WalletCryptoNetwork;
  networkLabel: string;
  addressPlaceholder: string;
  precision: number;
};

const CRYPTO_WITHDRAWAL_CONFIG: Record<WalletCryptoAssetCode, CryptoWithdrawalConfig> = {
  USDT: { network: "TRC20", networkLabel: "TRC20 (TRON)", addressPlaceholder: "T…", precision: 6 },
  GRAMM: { network: "TON", networkLabel: "TON", addressPlaceholder: "Адрес кошелька TON", precision: 9 },
  BTC: { network: "BITCOIN", networkLabel: "Bitcoin", addressPlaceholder: "bc1… / 1… / 3…", precision: 8 },
  SOL: { network: "SOLANA", networkLabel: "Solana", addressPlaceholder: "Адрес кошелька Solana", precision: 9 },
  ETH: { network: "ETHEREUM", networkLabel: "Ethereum", addressPlaceholder: "0x…", precision: 18 },
};

function isCryptoAssetCode(code: WalletAssetCode): code is WalletCryptoAssetCode {
  return code === "USDT" || code === "GRAMM" || code === "BTC" || code === "SOL" || code === "ETH";
}

function decimalToScaledInteger(value: unknown, precision: number): bigint | null {
  // Supabase/PostgREST can return NUMERIC values as either strings or numbers.
  // Normalize both shapes before using string methods.
  if (typeof value !== "string" && typeof value !== "number") return null;
  const normalized = String(value).trim().replace(/\s/g, "").replace(",", ".");
  if (!/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(normalized)) return null;
  const [whole, fraction = ""] = normalized.split(".");
  if (fraction.length > precision) return null;
  const scale = 10n ** BigInt(precision);
  return BigInt(whole) * scale + BigInt((fraction + "0".repeat(precision)).slice(0, precision) || "0");
}

function normalizeAmountInput(value: string, precision: number): string {
  const cleaned = value.replace(/[^0-9.,]/g, "").replace(",", ".");
  const parts = cleaned.split(".");
  const whole = (parts[0] ?? "").replace(/^0+(?=\d)/, "");
  if (parts.length === 1) return whole;
  return `${whole}.${parts.slice(1).join("").slice(0, precision)}`;
}

// Надёжный UUID для защиты от повторной отправки.
// Используем getRandomValues, чтобы не зависеть от поддержки randomUUID
// в конкретной версии Telegram WebView.
function createRequestIdempotencyKey(): string {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi || typeof cryptoApi.getRandomValues !== "function") {
    throw new Error("Не удалось создать защищённый ключ заявки. Обнови Telegram и открой приложение снова.");
  }

  const bytes = new Uint8Array(16);
  cryptoApi.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

// ======================================================
// 1. ОСНОВНЫЕ БАЛАНСЫ — RU / EN
// ======================================================

const MAIN_ASSETS: Asset[] = [
  {
    id: "IVF",
    title: "IVF",
    subtitle: "Мемкоин",
    subtitleEn: "Memecoin"
  },
  {
    id: "RUB",
    title: "RUB",
    subtitle: "Рубли",
    subtitleEn: "Rubles"
  },
  {
    id: "USD",
    title: "USD",
    subtitle: "Доллары",
    subtitleEn: "Dollars"
  },
  {
    id: "EUR",
    title: "EUR",
    subtitle: "Евро",
    subtitleEn: "Euro"
  },
  {
    id: "BONUS",
    title: "БОНУСЫ",
    titleEn: "BONUSES",
    subtitle: "Бонусы",
    subtitleEn: "Bonuses"
  }
];


// ======================================================
// 2. КРИПТОВАЛЮТЫ
// ======================================================

const CRYPTO_ASSETS: Asset[] = [
  { id: "USDT", title: "USDT" },
  { id: "GRAMM", title: "GRAMM" },
  { id: "BTC", title: "BTC" },
  { id: "SOL", title: "SOL" },
  { id: "ETH", title: "ETH" }
];


// ======================================================
// 3. ИКОНКИ АКТИВОВ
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

    case "IVF":
      return (
        <svg {...common} fill="none" stroke="currentColor"
          strokeWidth="2.4" strokeLinecap="round">
          <ellipse cx="20" cy="11" rx="14" ry="6" />
          <path d="M6 11v9c0 3 6 6 14 6s14-3 14-6v-9" />
          <path d="M6 20v9c0 3 6 6 14 6s14-3 14-6v-9" />
        </svg>
      );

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

    case "GRAMM":
      return (
        <svg {...common} fill="none" stroke="#0098EA"
          strokeWidth="3" strokeLinejoin="round">
          <path d="M7 9h26L20 34Z" />
          <path d="M7 9 20 34 22 9" />
          <path d="M33 9 22 9" />
        </svg>
      );

    case "BTC":
      return (
        <svg {...common}>
          <text x="20" y="31" textAnchor="middle"
            fill="#F7931A" fontSize="36"
            fontWeight="700">₿</text>
        </svg>
      );

    case "SOL":
      return (
        <svg {...common}>
          <path d="M8 8h27l-5 6H3Z" fill="#14F195" />
          <path d="M8 17h27l-5 6H3Z" fill="#70E0CE" />
          <path d="M8 26h27l-5 6H3Z" fill="#9945FF" />
        </svg>
      );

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
// 4. ИКОНКА ГЛАЗА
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
// 5. ЧИП БАНКОВСКОЙ КАРТЫ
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
// 6. НОМЕР УЧАСТНИКА
// ======================================================

function formatMemberNumber(value: string): string {

  const digits = value.replace(/\D/g, "");

  if (!digits) {
    return "IVF-000000";
  }

  return `IVF-${digits.padStart(6, "0")}`;
}


// ======================================================
// 7. ОСНОВНОЙ КОМПОНЕНТ
// ======================================================

interface WalletFlipCardProps {
  user: WalletCardUser;
  language: "ru" | "en";

  // Токен активной сессии IVFORGE.
  sessionToken?: string;

  // Подробная панель отображается только в разделе «Кошелёк».
  showDetails?: boolean;
}

// Форматирование сумм без добавления кода валюты к основному числу.
function formatAssetAmount(
  value: string,
  assetCode: string,
  language: "ru" | "en"
): string {
  const numberValue = Number(value);

  if (!Number.isFinite(numberValue)) {
    return value;
  }

  const fiatAssets = ["RUB", "USD", "EUR", "BONUS"];
  const maximumFractionDigits = fiatAssets.includes(assetCode)
    ? 2
    : assetCode === "IVF"
      ? 9
      : 8;

  return new Intl.NumberFormat(
    language === "ru" ? "ru-RU" : "en-US",
    {
      maximumFractionDigits,
      useGrouping: true,
    }
  ).format(numberValue);
}

function operationTitle(
  transaction: WalletTransaction,
  language: "ru" | "en"
): string {
  if (transaction.title) {
    return transaction.title;
  }

  const labels: Record<string, { ru: string; en: string }> = {
    top_up: { ru: "Пополнение", en: "Top up" },
    withdrawal: { ru: "Вывод", en: "Withdrawal" },
    purchase: { ru: "Покупка", en: "Purchase" },
    sale: { ru: "Продажа", en: "Sale" },
    stake: { ru: "Заморозка средств", en: "Funds frozen" },
    unstake: { ru: "Разморозка средств", en: "Funds unfrozen" },
    bonus_award: { ru: "Начисление бонусов", en: "Bonus awarded" },
    bonus_spend: { ru: "Использование бонусов", en: "Bonus spent" },
    bonus_exchange: { ru: "Обмен бонусов", en: "Bonus exchange" },
    transfer_in: { ru: "Входящий перевод", en: "Incoming transfer" },
    transfer_out: { ru: "Исходящий перевод", en: "Outgoing transfer" },
    adjustment: { ru: "Корректировка", en: "Adjustment" },
    refund: { ru: "Возврат", en: "Refund" },
  };

  return labels[transaction.operation_type]?.[language]
    ?? (language === "ru" ? "Операция" : "Transaction");
}

function transactionStatus(
  status: string,
  language: "ru" | "en"
): string {
  const labels: Record<string, { ru: string; en: string }> = {
    pending: { ru: "На рассмотрении", en: "Under review" },
    completed: { ru: "Выполнена", en: "Completed" },
    failed: { ru: "Ошибка", en: "Failed" },
    cancelled: { ru: "Отменена", en: "Cancelled" },
    rejected: { ru: "Отклонена", en: "Rejected" },
  };

  return labels[status]?.[language] ?? status;
}

function formatTransactionDate(
  value: string,
  language: "ru" | "en"
): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat(
    language === "ru" ? "ru-RU" : "en-US",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }
  ).format(date);
}

// ======================================================
// ПАНЕЛЬ ВЫБРАННОГО АКТИВА И ИСТОРИИ
// ======================================================

// Короткая дата в стиле референса: 07.12.2026.
function formatShortDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

// Иконка направления движения средств.
function TransactionDirectionIcon({
  incoming,
}: {
  incoming: boolean;
}) {
  return (
    <span
      className={`wd-transaction-icon ${incoming ? "incoming" : "outgoing"}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
        {incoming ? (
          <>
            <path d="M12 3v14" />
            <path d="m6 11 6 6 6-6" />
            <path d="M5 21h14" />
          </>
        ) : (
          <>
            <path d="M12 21V7" />
            <path d="m6 13 6-6 6 6" />
            <path d="M5 3h14" />
          </>
        )}
      </svg>
    </span>
  );
}

// Иконки действий над активом.
function WalletActionIcon({
  type,
}: {
  type: "buy" | "earn" | "topup" | "withdraw" | "spend" | "exchange";
}) {
  const common = {
    viewBox: "0 0 24 24",
    width: 23,
    height: 23,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  if (type === "buy") {
    return (
      <svg {...common}>
        <path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.5a2 2 0 0 0 1.9-1.4L21 8H7" />
        <circle cx="10" cy="20" r="1" />
        <circle cx="18" cy="20" r="1" />
        <path d="M12 10h5M14.5 7.5v5" />
      </svg>
    );
  }

  // Иконка будущего заработка — растущий график.
  if (type === "earn") {
    return (
      <svg {...common}>
        <path d="M3 20h18" />
        <path d="m5 15 5-5 4 3 6-7" />
        <path d="M14 6h6v6" />
      </svg>
    );
  }

  if (type === "topup" || type === "spend") {
    return (
      <svg {...common}>
        <path d="M12 3v13" />
        <path d="m6.5 10 5.5 6 5.5-6" />
        <path d="M4 20h16" />
      </svg>
    );
  }

  if (type === "withdraw") {
    return (
      <svg {...common}>
        <path d="M12 21V8" />
        <path d="m6.5 14 5.5-6 5.5 6" />
        <path d="M4 4h16" />
      </svg>
    );
  }

  return (
    <svg {...common}>
      <path d="M20 7h-8a4 4 0 0 0 0 8h8" />
      <path d="m16 3 4 4-4 4" />
      <path d="M4 17h8a4 4 0 0 0 0-8H4" />
      <path d="m8 13-4 4 4 4" />
    </svg>
  );
}

function WalletDetailsPanel({
  sessionToken,
  assetCode,
  language,
  onWalletUpdated,
}: {
  sessionToken?: string;
  assetCode: WalletAssetCode;
  language: "ru" | "en";
  onWalletUpdated?: () => void;
}) {
  const [assetBalance, setAssetBalance] = useState<WalletBalance | null>(null);
  const [recentTransactions, setRecentTransactions] = useState<WalletTransaction[]>([]);
  const [assetLoading, setAssetLoading] = useState(true);
  const [assetError, setAssetError] = useState<string | null>(null);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyDirection, setHistoryDirection] = useState<"all" | "incoming" | "outgoing">("all");
  const [historyPeriod, setHistoryPeriod] = useState<"today" | "week" | "month" | "all">("all");
  const [historyTransactions, setHistoryTransactions] = useState<WalletTransaction[]>([]);
  const [historyCursor, setHistoryCursor] = useState<WalletHistoryCursor | null>(null);
  const [historyHasMore, setHistoryHasMore] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [selectedTransaction, setSelectedTransaction] = useState<WalletTransaction | null>(null);
  const [recentDirection, setRecentDirection] = useState<"all" | "incoming" | "outgoing">("all");

  // Состояние модального окна и отправки реальной заявки на вывод RUB.
  const [withdrawModalOpen, setWithdrawModalOpen] = useState(false);
  const [withdrawMethod, setWithdrawMethod] = useState<"sbp" | "card" | "cash">("sbp");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawPhone, setWithdrawPhone] = useState("");
  const [withdrawBank, setWithdrawBank] = useState("");
  const [withdrawOtherBank, setWithdrawOtherBank] = useState("");
  const [withdrawCardNumber, setWithdrawCardNumber] = useState("");
  const [withdrawCardHolder, setWithdrawCardHolder] = useState("");
  const [withdrawFullName, setWithdrawFullName] = useState("");
  const [cryptoWalletAddress, setCryptoWalletAddress] = useState("");
  const [withdrawFormError, setWithdrawFormError] = useState<string | null>(null);
  const [withdrawFormNotice, setWithdrawFormNotice] = useState<string | null>(null);
  const [withdrawSubmitting, setWithdrawSubmitting] = useState(false);
  const [withdrawSuccessReference, setWithdrawSuccessReference] = useState<string | null>(null);
  const [withdrawIdempotency, setWithdrawIdempotency] = useState<{ fingerprint: string; key: string } | null>(null);

  const isEnglish = language === "en";
  const isBonus = assetCode === "BONUS";
  const isIVF = assetCode === "IVF";
  const isCryptoAsset = isCryptoAssetCode(assetCode);
  const cryptoConfig = isCryptoAsset ? CRYPTO_WITHDRAWAL_CONFIG[assetCode] : null;

  // Закрываем форму и очищаем введённые банковские реквизиты из состояния компонента.
  function closeWithdrawModal() {
    setWithdrawModalOpen(false);
    setWithdrawFormError(null);
    setWithdrawFormNotice(null);
    setWithdrawAmount("");
    setWithdrawPhone("");
    setWithdrawBank("");
    setWithdrawOtherBank("");
    setWithdrawCardNumber("");
    setWithdrawCardHolder("");
    setWithdrawFullName("");
    setCryptoWalletAddress("");
  }

  // Закрытие модального окна клавишей Escape.
  useEffect(() => {
    if (!withdrawModalOpen) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") closeWithdrawModal();
    }

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [withdrawModalOpen]);

  // Отправляем заявку на вывод RUB через защищённую Edge Function.
  // Ключ идемпотентности сохраняется при повторе того же запроса,
  // чтобы потерянный ответ сети не создал вторую заявку.
  async function handleWithdrawSubmit() {
    if (withdrawSubmitting) return;

    setWithdrawFormError(null);
    setWithdrawFormNotice(null);

    if (!sessionToken) {
      setWithdrawFormError(
        isEnglish
          ? "Your secure session is not available. Reopen the app."
          : "Защищённая сессия недоступна. Переоткрой приложение."
      );
      return;
    }

    const normalizedAmount = withdrawAmount.trim().replace(/\s/g, "").replace(",", ".");
    if (!/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(normalizedAmount)) {
      setWithdrawFormError(isEnglish ? "Enter a valid amount with up to 2 decimal places." : "Укажи корректную сумму, не более двух знаков после запятой.");
      return;
    }

    const amount = Number(normalizedAmount);
    const available = Number(assetBalance?.available_balance ?? "0");

    if (!Number.isFinite(amount) || amount <= 0) {
      setWithdrawFormError(isEnglish ? "Enter an amount greater than zero." : "Укажи сумму больше нуля.");
      return;
    }

    if (amount > available) {
      setWithdrawFormError(isEnglish ? "The amount exceeds the available balance." : "Сумма превышает доступный баланс.");
      return;
    }

    let recipient: Record<string, string>;

    if (withdrawMethod === "sbp") {
      const phoneDigits = withdrawPhone.replace(/\D/g, "");
      const bankName = withdrawBank === "other"
        ? withdrawOtherBank.trim()
        : ({
            sberbank: "Сбербанк",
            tbank: "Т-Банк",
            vtb: "ВТБ",
            alfabank: "Альфа-Банк",
          } as Record<string, string>)[withdrawBank] ?? "";

      if (phoneDigits.length !== 11 || !["7", "8"].includes(phoneDigits[0]) || !bankName || bankName.length > 80) {
        setWithdrawFormError(isEnglish ? "Enter a valid phone number and select a bank." : "Укажи корректный номер телефона и выбери банк.");
        return;
      }

      recipient = {
        phone: withdrawPhone,
        bank_name: bankName,
      };
    } else if (withdrawMethod === "card") {
      const cardDigits = withdrawCardNumber.replace(/\D/g, "");
      const cardholderParts = withdrawCardHolder.trim().split(/\s+/).filter(Boolean);

      // Проверка контрольной суммы номера карты (Luhn).
      let checksum = 0;
      let doubleDigit = false;
      for (let index = cardDigits.length - 1; index >= 0; index--) {
        let digit = Number(cardDigits[index]);
        if (doubleDigit) {
          digit *= 2;
          if (digit > 9) digit -= 9;
        }
        checksum += digit;
        doubleDigit = !doubleDigit;
      }

      if (cardDigits.length < 16 || cardDigits.length > 19 || checksum % 10 !== 0 || cardholderParts.length < 2 || cardholderParts.length > 3) {
        setWithdrawFormError(isEnglish ? "Check the card number and enter the cardholder's first and last name." : "Проверь номер карты и укажи имя и фамилию владельца.");
        return;
      }

      recipient = {
        card_number: withdrawCardNumber,
        cardholder_name: withdrawCardHolder.trim(),
      };
    } else {
      const nameParts = withdrawFullName.trim().split(/\s+/).filter(Boolean);
      const phoneDigits = withdrawPhone.replace(/\D/g, "");

      if (nameParts.length !== 3 || phoneDigits.length !== 11 || !["7", "8"].includes(phoneDigits[0])) {
        setWithdrawFormError(isEnglish ? "Enter your full name (three parts) and a valid phone number." : "Укажи фамилию, имя, отчество и корректный номер телефона.");
        return;
      }

      recipient = {
        full_name: withdrawFullName.trim(),
        phone: withdrawPhone,
        city: "Сыктывкар",
      };
    }

    const amountForServer = amount.toFixed(2);
    const fingerprint = JSON.stringify({
      asset_code: "RUB",
      amount: amountForServer,
      method: withdrawMethod,
      recipient,
    });

    let idempotencyKey = withdrawIdempotency?.key;
    if (!withdrawIdempotency || withdrawIdempotency.fingerprint !== fingerprint) {
      idempotencyKey = crypto.randomUUID();
      setWithdrawIdempotency({ fingerprint, key: idempotencyKey });
    }

    setWithdrawSubmitting(true);

    try {
      const result = await createRubWithdrawal(sessionToken, {
        asset_code: "RUB",
        amount: amountForServer,
        method: withdrawMethod,
        recipient,
        idempotency_key: idempotencyKey!,
      });

      const referenceCode = result.transaction.reference_code;
      setWithdrawSuccessReference(referenceCode);
      setWithdrawIdempotency(null);
      closeWithdrawModal();

      // Обновляем подробный баланс и последние операции.
      try {
        const refreshed = await getWalletAsset(sessionToken, assetCode);
        setAssetBalance(refreshed.balance);
        setRecentTransactions(refreshed.transactions);
      } catch (refreshError) {
        console.error("IVFORGE wallet refresh after withdrawal failed:", refreshError);
      }

      // Обновляем баланс на верхней карточке кошелька.
      onWalletUpdated?.();

      // Если пользователь находится на экране полной истории,
      // обновляем её с первой страницы.
      if (historyOpen) {
        setHistoryTransactions([]);
        setHistoryCursor(null);
        setHistoryHasMore(false);
        void loadHistory(true, historyDirection, historyPeriod);
      }
    } catch (error: unknown) {
      setWithdrawFormError(
        error instanceof Error
          ? error.message
          : (isEnglish ? "Could not submit the withdrawal request." : "Не удалось отправить заявку на вывод.")
      );
    } finally {
      setWithdrawSubmitting(false);
    }
  }

  // Отправляем заявку на вывод криптоактива в его фиксированной сети.
  // Обработчик сразу показывает состояние отправки, а все ошибки
  // перехватываются и отображаются пользователю внутри формы.
  async function handleCryptoWithdrawSubmit() {
    if (withdrawSubmitting) return;

    setWithdrawFormError(null);
    setWithdrawFormNotice(isEnglish ? "Checking request details…" : "Проверяем данные заявки…");
    setWithdrawSubmitting(true);

    try {
      if (!isCryptoAsset || !cryptoConfig) {
        throw new Error(isEnglish ? "Withdrawal is not available for this asset." : "Вывод для этого актива недоступен.");
      }

      if (!sessionToken) {
        throw new Error(
          isEnglish
            ? "Your secure session is not available. Reopen the app."
            : "Защищённая сессия недоступна. Переоткрой приложение."
        );
      }

      const normalizedAmount = withdrawAmount.trim().replace(/\s/g, "").replace(",", ".");
      const amountPattern = new RegExp(`^(?:0|[1-9]\\d{0,11})(?:\\.\\d{1,${cryptoConfig.precision}})?$`);
      if (!amountPattern.test(normalizedAmount)) {
        setWithdrawFormNotice(null);
        setWithdrawFormError(
          isEnglish
            ? `Enter a valid amount with up to ${cryptoConfig.precision} decimal places.`
            : `Укажи корректную сумму — не более ${cryptoConfig.precision} знаков после запятой.`
        );
        return;
      }

      const amountScaled = decimalToScaledInteger(normalizedAmount, cryptoConfig.precision);
      const availableScaled = decimalToScaledInteger(assetBalance?.available_balance ?? "0", cryptoConfig.precision);
      if (amountScaled === null || amountScaled <= 0n) {
        setWithdrawFormNotice(null);
        setWithdrawFormError(isEnglish ? "Enter an amount greater than zero." : "Укажи сумму больше нуля.");
        return;
      }
      if (availableScaled === null || amountScaled > availableScaled) {
        setWithdrawFormNotice(null);
        setWithdrawFormError(isEnglish ? "The amount exceeds the available balance." : "Сумма превышает доступный баланс.");
        return;
      }

      const walletAddress = String(cryptoWalletAddress ?? "").trim();
      if (!walletAddress || walletAddress.length > 128 || /[\u0000-\u001F\u007F]/.test(walletAddress)) {
        setWithdrawFormNotice(null);
        setWithdrawFormError(isEnglish ? "Enter a valid wallet address." : "Укажи корректный адрес кошелька.");
        return;
      }

      const fingerprint = JSON.stringify({
        asset_code: assetCode,
        amount: normalizedAmount,
        network: cryptoConfig.network,
        wallet_address: walletAddress,
      });

      let idempotencyKey = withdrawIdempotency?.key;
      if (!withdrawIdempotency || withdrawIdempotency.fingerprint !== fingerprint) {
        idempotencyKey = createRequestIdempotencyKey();
        setWithdrawIdempotency({ fingerprint, key: idempotencyKey });
      }

      setWithdrawFormNotice(isEnglish ? "Sending request securely…" : "Безопасно отправляем заявку на сервер…");
      const result = await createCryptoWithdrawal(sessionToken, {
        asset_code: assetCode,
        amount: normalizedAmount,
        network: cryptoConfig.network,
        wallet_address: walletAddress,
        idempotency_key: idempotencyKey!,
      });

      setWithdrawSuccessReference(result.transaction.reference_code);
      setWithdrawIdempotency(null);
      closeWithdrawModal();

      // Обновляем баланс и историю после подтверждённого ответа сервера.
      try {
        const refreshed = await getWalletAsset(sessionToken, assetCode);
        setAssetBalance(refreshed.balance);
        setRecentTransactions(refreshed.transactions);
      } catch (refreshError) {
        console.error("IVFORGE wallet refresh after crypto withdrawal failed:", refreshError);
      }

      onWalletUpdated?.();
      if (historyOpen) {
        setHistoryTransactions([]);
        setHistoryCursor(null);
        setHistoryHasMore(false);
        void loadHistory(true, historyDirection, historyPeriod);
      }
    } catch (error: unknown) {
      console.error("IVFORGE crypto withdrawal request failed:", error);
      setWithdrawFormNotice(null);
      setWithdrawFormError(
        error instanceof Error
          ? error.message
          : (isEnglish ? "Could not submit the withdrawal request." : "Не удалось отправить заявку на вывод.")
      );
    } finally {
      setWithdrawSubmitting(false);
    }
  }

  // Загружаем баланс выбранного актива и три последние операции.
  useEffect(() => {
    let isCurrent = true;

    setAssetBalance(null);
    setRecentTransactions([]);
    setAssetError(null);

    if (!sessionToken) {
      setAssetLoading(false);
      setAssetError(
        isEnglish
          ? "The secure session token was not provided."
          : "Не передан токен защищённой сессии."
      );

      return () => {
        isCurrent = false;
      };
    }

    setAssetLoading(true);

    getWalletAsset(sessionToken, assetCode)
      .then((result) => {
        if (!isCurrent) return;
        setAssetBalance(result.balance);
        setRecentTransactions(result.transactions);
      })
      .catch((error: unknown) => {
        if (!isCurrent) return;

        setAssetError(
          error instanceof Error
            ? error.message
            : (isEnglish
                ? "Could not load the asset."
                : "Не удалось загрузить актив.")
        );
      })
      .finally(() => {
        if (isCurrent) setAssetLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [sessionToken, assetCode, isEnglish]);

  // Загружаем первую страницу истории или следующую страницу.
  async function loadHistory(
    reset: boolean,
    direction: "all" | "incoming" | "outgoing" = historyDirection,
    period: "today" | "week" | "month" | "all" = historyPeriod
  ) {
    if (!sessionToken || historyLoading) return;

    setHistoryLoading(true);
    setHistoryError(null);

    try {
      const result = await getWalletHistory(sessionToken, {
        assetCode,
        direction,
        period,
        cursor: reset ? null : historyCursor,
      });

      setHistoryTransactions((previous) =>
        reset ? result.transactions : [...previous, ...result.transactions]
      );
      setHistoryCursor(result.pagination.next_cursor);
      setHistoryHasMore(result.pagination.has_more);
    } catch (error: unknown) {
      setHistoryError(
        error instanceof Error
          ? error.message
          : (isEnglish
              ? "Could not load operation history."
              : "Не удалось загрузить историю операций.")
      );
    } finally {
      setHistoryLoading(false);
    }
  }

  function openHistory() {
    setHistoryOpen(true);
    setSelectedTransaction(null);
    setHistoryTransactions([]);
    setHistoryCursor(null);
    setHistoryHasMore(false);
    void loadHistory(true);
  }

  function changeDirection(value: "all" | "incoming" | "outgoing") {
    setHistoryDirection(value);
    setHistoryTransactions([]);
    setHistoryCursor(null);
    setHistoryHasMore(false);
    void loadHistory(true, value, historyPeriod);
  }

  function changePeriod(value: "today" | "week" | "month" | "all") {
    setHistoryPeriod(value);
    setHistoryTransactions([]);
    setHistoryCursor(null);
    setHistoryHasMore(false);
    void loadHistory(true, historyDirection, value);
  }

  const assetTitles: Record<WalletAssetCode, { ru: string; en: string }> = {
    IVF: { ru: "Мемкоин IVFORGE", en: "IVFORGE Memecoin" },
    RUB: { ru: "Российский рубль", en: "Russian Ruble" },
    USD: { ru: "Доллар США", en: "US Dollar" },
    EUR: { ru: "Евро", en: "Euro" },
    BONUS: { ru: "Бонусы IVFORGE", en: "IVFORGE Bonuses" },
    USDT: { ru: "Tether", en: "Tether" },
    GRAMM: { ru: "GRAM", en: "GRAM" },
    BTC: { ru: "Bitcoin", en: "Bitcoin" },
    SOL: { ru: "Solana", en: "Solana" },
    ETH: { ru: "Ethereum", en: "Ethereum" },
  };

  const visibleRecentTransactions = recentTransactions.filter((transaction) => {
    if (recentDirection === "all") return true;
    return transaction.direction === recentDirection;
  });

  const mutedText = isEnglish ? {
    total: "Total amount",
    frozen: "Frozen",
    available: "Available to withdraw",
    operations: "ASSET ACTIONS",
    buy: "Buy",
    earn: "Earn",
    topup: "Top up",
    withdraw: "Withdraw",
    spend: "Spend",
    exchange: "Exchange to IVF",
    note: "Operations will be available after secure processing is launched.",
    history: "TRANSACTION HISTORY",
    all: "All",
    incoming: "Incoming",
    outgoing: "Outgoing",
    empty: "No transactions yet.",
    allHistory: "View all transactions",
    selected: "Asset selected",
    loading: "Updating…",
  } : {
    total: "Общая сумма",
    frozen: "Заморожено",
    available: "Доступно для вывода",
    operations: "ОПЕРАЦИИ С АКТИВОМ",
    buy: "Купить",
    earn: "Заработать",
    topup: "Пополнить",
    withdraw: "Вывести",
    spend: "Потратить",
    exchange: "Обменять на IVF",
    note: "Операции станут доступны после запуска безопасной серверной обработки.",
    history: "ИСТОРИЯ ОПЕРАЦИЙ",
    all: "Все",
    incoming: "Поступления",
    outgoing: "Списания",
    empty: "Операций пока нет.",
    allHistory: "Вся история операций",
    selected: "Актив выбран",
    loading: "Обновление…",
  };

  const balance = assetBalance;

  return (
    <section className="wallet-details-panel">
      <style>{`
        .wallet-details-panel {
          box-sizing: border-box;
          width: 100%;
          margin-top: 16px;
          padding: 18px;
          color: #F5F5F5;
          background: #050505;
          border: 1px solid #303030;
          border-radius: 20px;
        }
        .wallet-details-panel * { box-sizing: border-box; }
        .wd-asset-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          min-width: 0;
          margin-bottom: 15px;
        }
        .wd-asset-identity {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
        }
        .wd-asset-symbol {
          display: grid;
          place-items: center;
          width: 42px;
          height: 42px;
          flex: 0 0 42px;
          color: #B7F34D;
        }
        .wd-asset-name {
          min-width: 0;
          font-size: 21px;
          font-weight: 800;
          letter-spacing: -0.035em;
          line-height: 1.2;
        }
        .wd-asset-name small {
          color: #E5E5E5;
          font-size: 15px;
          font-weight: 500;
          letter-spacing: 0;
        }
        .wd-active-pill {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          flex: 0 0 auto;
          padding: 7px 11px;
          border: 1px solid #A8EA00;
          border-radius: 999px;
          color: #B7F34D;
          background: rgba(167, 224, 0, 0.06);
          font-size: 12px;
          font-weight: 750;
          white-space: nowrap;
        }
        .wd-active-pill svg { width: 14px; height: 14px; }
        /* Каждый показатель занимает отдельную строку на всю ширину панели. */
        .wd-metrics {
          display: grid;
          grid-template-columns: minmax(0, 1fr);
          gap: 9px;
        }
        .wd-metric {
          display: flex;
          align-items: center;
          gap: 14px;
          width: 100%;
          min-width: 0;
          min-height: 78px;
          padding: 12px 16px;
          border: 1px solid #292929;
          border-radius: 16px;
          background: linear-gradient(145deg, #171717, #101010);
        }
        .wd-metric-icon {
          display: grid;
          place-items: center;
          width: 39px;
          height: 39px;
          flex: 0 0 39px;
          border-radius: 12px;
          color: #B7F34D;
          background: rgba(183, 243, 77, 0.09);
        }
        .wd-metric-icon.frozen {
          color: #C5CBD2;
          background: rgba(181, 190, 200, 0.1);
        }
        .wd-metric-copy { min-width: 0; }
        .wd-metric-label {
          color: #B7B7B7;
          font-size: 12px;
          line-height: 1.28;
        }
        .wd-metric-value {
          margin-top: 5px;
          color: #F4F4F4;
          font-size: 25px;
          font-weight: 800;
          line-height: 1;
          letter-spacing: -0.035em;
          overflow-wrap: anywhere;
        }
        .wd-metric-value.highlight { color: #B7F34D; }
        .wd-section-heading {
          display: flex;
          align-items: center;
          gap: 10px;
          margin: 18px 0 10px;
          color: #F4F4F4;
          font-size: 15px;
          line-height: 1.2;
          font-weight: 800;
        }
        .wd-section-heading::before {
          content: "";
          display: block;
          width: 6px;
          height: 25px;
          flex: 0 0 6px;
          border-radius: 5px;
          background: #B7F34D;
          box-shadow: 0 0 10px rgba(183, 243, 77, 0.14);
        }
        .wd-actions {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px;
        }
        .wd-actions.two { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .wd-action {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          min-width: 0;
          min-height: 61px;
          padding: 8px 10px;
          border: 1.5px solid #A8EA00;
          border-radius: 15px;
          color: #B7F34D;
          background: rgba(183, 243, 77, 0.025);
          font: inherit;
          font-size: 15px;
          font-weight: 800;
          line-height: 1.1;
          text-align: center;
          white-space: nowrap;
          opacity: 1;
          cursor: not-allowed;
        }
        .wd-action svg { flex: 0 0 auto; }
        .wd-action.buy,
        .wd-action.earn,
        .wd-action.locked {
          color: #22313C;
          border-color: #C9E9F7;
          background:
            linear-gradient(135deg, rgba(255,255,255,.92), rgba(207,232,245,.94) 26%, rgba(116,153,174,.9) 50%, rgba(229,246,255,.96) 74%, rgba(150,185,203,.95));
          box-shadow: inset 0 1px 3px rgba(255,255,255,.9), inset 0 -3px 8px rgba(54,85,105,.24), 0 0 12px rgba(170,220,245,.12);
          text-shadow: 0 1px 0 rgba(255,255,255,.4);
        }
        .wd-action.buy svg,
        .wd-action.earn svg,
        .wd-action.locked svg { color: #294253; }
        .wd-action:disabled { opacity: 1; }
        .wd-action-note {
          margin: 8px 2px 0;
          color: #929292;
          font-size: 11px;
          line-height: 1.4;
        }
        .wd-history-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 10px;
        }
        .wd-history-head .wd-section-heading { margin: 18px 0 0; }
        .wd-filters {
          display: flex;
          align-items: center;
          gap: 8px;
          flex: 0 0 auto;
        }
        .wd-filter {
          min-height: 34px;
          padding: 6px 12px;
          border: 1px solid #343434;
          border-radius: 999px;
          color: #D0D0D0;
          background: #080808;
          font: inherit;
          font-size: 12px;
          line-height: 1;
          white-space: nowrap;
          cursor: pointer;
        }
        .wd-filter.active {
          color: #B7F34D;
          border-color: #A8EA00;
          background: rgba(183, 243, 77, 0.055);
        }
        .wd-transactions {
          overflow: hidden;
          border: 1px solid #303030;
          border-radius: 15px;
          background: #090909;
        }
        .wd-transaction-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          min-width: 0;
          padding: 11px 13px;
        }
        .wd-transaction-row + .wd-transaction-row {
          border-top: 1px solid #303030;
        }
        .wd-transaction-main {
          display: flex;
          align-items: center;
          gap: 11px;
          min-width: 0;
        }
        .wd-transaction-icon {
          display: grid;
          place-items: center;
          width: 39px;
          height: 39px;
          flex: 0 0 39px;
          border: 1px solid currentColor;
          border-radius: 50%;
          color: #B7F34D;
          background: rgba(183, 243, 77, 0.035);
        }
        .wd-transaction-icon svg { stroke: currentColor; stroke-width: 1.8; }
        .wd-transaction-icon.outgoing {
          color: #FF4848;
          background: rgba(255, 72, 72, 0.035);
        }
        .wd-transaction-copy { min-width: 0; }
        .wd-transaction-title {
          color: #F3F3F3;
          font-size: 14px;
          font-weight: 800;
          line-height: 1.25;
        }
        .wd-transaction-subtitle {
          margin-top: 4px;
          color: #A6A6A6;
          font-size: 11px;
          line-height: 1.25;
          overflow-wrap: anywhere;
        }
        .wd-transaction-amount {
          flex: 0 0 auto;
          color: #B7F34D;
          font-size: 19px;
          font-weight: 850;
          line-height: 1.15;
          text-align: right;
          white-space: nowrap;
        }
        .wd-transaction-amount.outgoing { color: #FF4848; }
        .wd-empty {
          display: grid;
          place-items: center;
          min-height: 66px;
          padding: 14px;
          color: #8F8F8F;
          font-size: 13px;
          text-align: center;
        }
        .wd-all-history {
          width: 100%;
          min-height: 44px;
          margin-top: 10px;
          border: 1px solid #3A3A3A;
          border-radius: 13px;
          color: #B7F34D;
          background: transparent;
          font: inherit;
          font-size: 13px;
          font-weight: 800;
          cursor: pointer;
        }
        .wd-success {
          margin-top: 12px;
          padding: 11px 13px;
          border: 1px solid rgba(183, 243, 77, .25);
          border-radius: 11px;
          color: #D7F5A0;
          background: #172114;
          font-size: 12px;
          overflow-wrap: anywhere;
        }
        .wd-error {
          margin-top: 12px;
          padding: 11px 13px;
          border: 1px solid rgba(240, 100, 100, .2);
          border-radius: 11px;
          color: #F0A0A0;
          background: #251515;
          font-size: 12px;
        }
        .wd-history-controls {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 9px;
          margin: 12px 0;
        }
        .wd-history-controls label {
          display: grid;
          gap: 5px;
          color: #999;
          font-size: 11px;
        }
        .wd-history-controls select {
          width: 100%;
          min-height: 40px;
          padding: 0 9px;
          border: 1px solid #343434;
          border-radius: 9px;
          color: #EEE;
          background: #191919;
        }
        .wd-history-list { display: grid; gap: 8px; }
        .wd-history-item {
          display: flex;
          width: 100%;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 12px;
          border: 1px solid #292929;
          border-radius: 12px;
          color: #F4F4F4;
          background: #151515;
          text-align: left;
          cursor: pointer;
        }
        .wd-history-item.selected {
          border-color: #B7F34D;
          background: #1A2112;
        }
        .wd-history-details {
          display: grid;
          gap: 8px;
          margin-top: 12px;
          padding: 14px;
          border: 1px solid #3A3A3A;
          border-radius: 12px;
          color: #EEE;
          background: #171717;
          font-size: 12px;
        }
        .wd-history-details-line {
          display: flex;
          justify-content: space-between;
          gap: 10px;
        }
        .wd-back {
          padding: 7px 11px;
          border: 1px solid #343434;
          border-radius: 9px;
          color: #EDEDED;
          background: #191919;
          font-size: 12px;
          cursor: pointer;
        }
        .wd-load-more {
          width: 100%;
          min-height: 42px;
          margin-top: 12px;
          border: 1px solid #3A3A3A;
          border-radius: 11px;
          color: #B7F34D;
          background: #191919;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
        }
        @media (max-width: 520px) {
          .wallet-details-panel {
            margin-top: 14px;
            padding: 14px 12px;
            border-radius: 18px;
          }
          .wd-asset-head { margin-bottom: 12px; }
          .wd-asset-identity { gap: 8px; }
          .wd-asset-symbol { width: 34px; height: 34px; flex-basis: 34px; }
          .wd-asset-name { font-size: 18px; }
          .wd-asset-name small { font-size: 12px; }
          .wd-active-pill { padding: 6px 8px; font-size: 10px; }
          .wd-active-pill svg { width: 12px; height: 12px; }
          .wd-metrics { gap: 8px; }
          .wd-metric {
            display: flex;
            align-items: center;
            gap: 12px;
            min-height: 74px;
            padding: 11px 13px;
            border-radius: 14px;
          }
          .wd-metric-icon {
            width: 38px;
            height: 38px;
            flex-basis: 38px;
            margin: 0;
            border-radius: 11px;
          }
          .wd-metric-icon svg { width: 23px; height: 23px; }
          .wd-metric-copy { flex: 1 1 auto; }
          .wd-metric-label { font-size: 12px; line-height: 1.25; }
          .wd-metric-value { margin-top: 5px; font-size: 22px; }
          .wd-section-heading { margin-top: 16px; font-size: 13px; }
          .wd-actions { gap: 6px; }
          .wd-action {
            flex-direction: row;
            gap: 4px;
            min-height: 58px;
            padding: 6px 3px;
            border-radius: 12px;
            font-size: 10px;
            white-space: nowrap;
          }
          .wd-action.buy,
          .wd-action.earn,
          .wd-action.locked { gap: 3px; font-size: 9px; }
          .wd-action.buy svg,
          .wd-action.earn svg,
          .wd-action.locked svg { width: 18px; height: 18px; }
          .wd-action svg { width: 19px; height: 19px; }
          .wd-action-note { font-size: 10px; }
          .wd-history-head { align-items: flex-start; flex-direction: column; gap: 9px; }
          .wd-history-head .wd-section-heading { margin-top: 16px; }
          .wd-filters { width: 100%; gap: 6px; }
          .wd-filter { min-height: 31px; padding: 5px 10px; font-size: 11px; }
          .wd-transaction-row { gap: 7px; padding: 10px 9px; }
          .wd-transaction-main { gap: 8px; }
          .wd-transaction-icon { width: 33px; height: 33px; flex-basis: 33px; }
          .wd-transaction-icon svg { width: 19px; height: 19px; }
          .wd-transaction-title { font-size: 12px; }
          .wd-transaction-subtitle { font-size: 9px; }
          .wd-transaction-amount { font-size: 13px; }
        }
        .wd-action.wd-action-rub {
          cursor: pointer;
          color: #B7F34D;
          border-color: #A8EA00;
          background: rgba(183, 243, 77, 0.045);
          box-shadow: inset 0 0 18px rgba(183, 243, 77, 0.035), 0 0 10px rgba(183, 243, 77, 0.045);
        }
        .wd-action.wd-action-rub:hover {
          background: rgba(183, 243, 77, 0.10);
          box-shadow: 0 0 14px rgba(183, 243, 77, 0.12);
        }
        .wd-modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 10050;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 12px;
          background: rgba(0, 0, 0, .82);
          -webkit-backdrop-filter: blur(5px);
          backdrop-filter: blur(5px);
        }
        .wd-withdraw-modal {
          width: min(100%, 470px);
          max-height: min(92dvh, 860px);
          overflow-y: auto;
          overscroll-behavior: contain;
          padding: 16px;
          border: 1px solid #3D493B;
          border-radius: 20px;
          color: #F5F5F5;
          background: #080909;
          box-shadow: 0 18px 70px rgba(0,0,0,.7), 0 0 22px rgba(183,243,77,.07);
          scrollbar-width: thin;
          scrollbar-color: #46513E #101210;
        }
        .wd-modal-head {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 14px;
        }
        .wd-modal-title {
          margin: 0;
          color: #F5F5F5;
          font-size: 19px;
          line-height: 1.2;
          font-weight: 850;
          letter-spacing: -.025em;
        }
        .wd-modal-subtitle {
          margin-top: 4px;
          color: #969E96;
          font-size: 11px;
        }
        .wd-modal-close {
          display: grid;
          place-items: center;
          width: 34px;
          height: 34px;
          flex: 0 0 34px;
          border: 1px solid #343A34;
          border-radius: 10px;
          color: #D7DDD7;
          background: #131613;
          cursor: pointer;
        }
        .wd-modal-available {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 15px;
          padding: 13px;
          border: 1px solid #40563A;
          border-radius: 14px;
          background: linear-gradient(110deg, #121B13, #101510);
        }
        .wd-modal-available-icon {
          display: grid;
          place-items: center;
          width: 40px;
          height: 40px;
          flex: 0 0 40px;
          border-radius: 12px;
          color: #B7F34D;
          background: rgba(183,243,77,.09);
        }
        .wd-modal-available-label {
          color: #AAB4AA;
          font-size: 11px;
        }
        .wd-modal-available-value {
          margin-top: 3px;
          color: #B7F34D;
          font-size: 24px;
          line-height: 1.1;
          font-weight: 850;
          overflow-wrap: anywhere;
        }
        .wd-modal-label {
          display: block;
          margin: 13px 0 7px;
          color: #E5E9E5;
          font-size: 12px;
          font-weight: 750;
        }
        .wd-modal-amount-row {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto;
          gap: 8px;
        }
        .wd-modal-input,
        .wd-modal-select {
          display: block;
          width: 100%;
          min-width: 0;
          min-height: 46px;
          padding: 0 12px;
          border: 1px solid #3A423B;
          border-radius: 11px;
          outline: none;
          color: #F5F5F5;
          background: #111411;
          font: inherit;
          font-size: 14px;
          box-shadow: inset 0 1px 3px rgba(0,0,0,.28);
        }
        .wd-modal-input::placeholder { color: #727A72; }
        .wd-modal-input:focus,
        .wd-modal-select:focus {
          border-color: #A8EA00;
          box-shadow: 0 0 0 2px rgba(168,234,0,.10);
        }
        .wd-modal-max {
          min-width: 65px;
          min-height: 46px;
          padding: 0 13px;
          border: 1px solid #A8EA00;
          border-radius: 11px;
          color: #B7F34D;
          background: rgba(183,243,77,.05);
          font: inherit;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
        }
        .wd-method-list { display: grid; gap: 8px; }
        .wd-method-card {
          display: flex;
          align-items: center;
          gap: 11px;
          width: 100%;
          min-height: 63px;
          padding: 10px 12px;
          border: 1px solid #343B35;
          border-radius: 13px;
          color: #F1F4F1;
          background: #101311;
          text-align: left;
          cursor: pointer;
        }
        .wd-method-card.active {
          border: 1.5px solid #A8EA00;
          background: linear-gradient(110deg, rgba(183,243,77,.10), rgba(183,243,77,.025));
          box-shadow: 0 0 12px rgba(183,243,77,.07), inset 0 0 12px rgba(183,243,77,.025);
        }
        .wd-method-icon {
          display: grid;
          place-items: center;
          width: 40px;
          height: 40px;
          flex: 0 0 40px;
          border-radius: 11px;
          color: #B7F34D;
          background: #19221A;
        }
        .wd-method-copy { min-width: 0; flex: 1 1 auto; }
        .wd-method-title { font-size: 13px; font-weight: 800; }
        .wd-method-description { margin-top: 3px; color: #98A198; font-size: 10px; line-height: 1.3; }
        .wd-method-check {
          display: grid;
          place-items: center;
          width: 19px;
          height: 19px;
          flex: 0 0 19px;
          border: 1.5px solid #657066;
          border-radius: 50%;
          color: #101510;
          background: transparent;
        }
        .wd-method-card.active .wd-method-check {
          border-color: #B7F34D;
          background: #B7F34D;
        }
        .wd-method-check svg { width: 12px; height: 12px; stroke: currentColor; }
        .wd-modal-fields { display: grid; gap: 9px; }
        .wd-modal-field { min-width: 0; }
        .wd-modal-field .wd-modal-label { margin-top: 11px; }
        .wd-modal-city {
          display: flex;
          align-items: center;
          justify-content: space-between;
          min-height: 46px;
          padding: 0 12px;
          border: 1px solid #3A423B;
          border-radius: 11px;
          color: #F1F4F1;
          background: #111411;
          font-size: 14px;
          font-weight: 700;
        }
        .wd-modal-hint {
          margin: 7px 2px 0;
          color: #98A198;
          font-size: 10px;
          line-height: 1.45;
        }
        .wd-modal-summary {
          display: grid;
          gap: 9px;
          margin-top: 15px;
          padding: 12px;
          border: 1px solid #303730;
          border-radius: 12px;
          background: #111411;
        }
        .wd-modal-summary-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          color: #AAB4AA;
          font-size: 11px;
        }
        .wd-modal-summary-row strong { color: #F4F5F4; font-size: 13px; text-align: right; }
        .wd-modal-status {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 5px 8px;
          border: 1px solid #866019;
          border-radius: 999px;
          color: #F1BC44;
          background: rgba(241,188,68,.08);
          font-size: 10px;
          font-weight: 750;
          white-space: nowrap;
        }
        .wd-modal-submit {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          width: 100%;
          min-height: 52px;
          margin-top: 13px;
          border: 1px solid #C2F83B;
          border-radius: 13px;
          color: #11160B;
          background: linear-gradient(180deg, #C4F83B, #91D800);
          box-shadow: 0 0 16px rgba(183,243,77,.12), inset 0 1px 1px rgba(255,255,255,.55);
          font: inherit;
          font-size: 14px;
          font-weight: 900;
          cursor: pointer;
        }
        .wd-modal-submit:active { transform: translateY(1px); }
        .wd-modal-submit:disabled { opacity: .65; cursor: wait; transform: none; }
        .wd-modal-error,
        .wd-modal-notice {
          margin-top: 10px;
          padding: 10px 11px;
          border-radius: 10px;
          font-size: 11px;
          line-height: 1.45;
        }
        .wd-modal-error {
          border: 1px solid rgba(255,92,92,.28);
          color: #FFAAAA;
          background: rgba(96,25,25,.25);
        }
        .wd-modal-notice {
          border: 1px solid rgba(183,243,77,.25);
          color: #C6ECA0;
          background: rgba(183,243,77,.07);
        }
        .wd-modal-footnote {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          margin: 11px 2px 1px;
          color: #929B92;
          font-size: 10px;
          line-height: 1.45;
        }
        @media (max-width: 520px) {
          .wd-modal-backdrop { align-items: center; padding: 9px; }
          .wd-withdraw-modal { max-height: 92dvh; padding: 14px 12px; border-radius: 18px; }
          .wd-modal-title { font-size: 17px; }
          .wd-modal-available-value { font-size: 22px; }
          .wd-method-card { min-height: 59px; padding: 9px; }
          .wd-method-icon { width: 36px; height: 36px; flex-basis: 36px; }
        }
        @media (max-width: 360px) {
          .wd-asset-name { font-size: 16px; }
          .wd-active-pill { font-size: 9px; }
          .wd-metric { gap: 10px; padding: 10px 11px; }
          .wd-metric-icon { width: 34px; height: 34px; flex-basis: 34px; }
          .wd-metric-icon svg { width: 21px; height: 21px; }
          .wd-metric-label { font-size: 11px; }
          .wd-metric-value { font-size: 20px; }
          .wd-action { gap: 3px; font-size: 9px; }
          .wd-action.buy,
          .wd-action.earn,
          .wd-action.locked { font-size: 8px; }
          .wd-filters { gap: 4px; }
          .wd-filter { padding: 5px 8px; font-size: 10px; }
          .wd-transaction-amount { font-size: 12px; }
        }
      `}</style>

      {/* Название выбранного актива и статус. */}
      <div className="wd-asset-head">
        <div className="wd-asset-identity">
          <span className="wd-asset-symbol">
            <AssetIcon id={assetCode} size={38} />
          </span>
          <div className="wd-asset-name">
            {assetCode}
            <small> — {assetTitles[assetCode][language]}</small>
          </div>
        </div>

        <span className="wd-active-pill">
          <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="m3 8 3.2 3.2L13 4.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {mutedText.selected}
        </span>
      </div>

      {/* Три показателя расположены вертикально, каждый на всю ширину панели. */}
      <div className="wd-metrics">
        <div className="wd-metric">
          <span className="wd-metric-icon">
            <AssetIcon id={assetCode} size={23} />
          </span>
          <div className="wd-metric-copy">
            <div className="wd-metric-label">{mutedText.total}</div>
            <div className="wd-metric-value">
              {assetLoading && !balance
                ? "—"
                : formatAssetAmount(balance?.total_balance ?? "0", assetCode, language)}
            </div>
          </div>
        </div>

        <div className="wd-metric">
          <span className="wd-metric-icon frozen">
            <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="4" y="10" width="16" height="11" rx="2" />
              <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
            </svg>
          </span>
          <div className="wd-metric-copy">
            <div className="wd-metric-label">{mutedText.frozen}</div>
            <div className="wd-metric-value">
              {assetLoading && !balance
                ? "—"
                : formatAssetAmount(balance?.frozen_balance ?? "0", assetCode, language)}
            </div>
          </div>
        </div>

        <div className="wd-metric">
          <span className="wd-metric-icon">
            <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m12 3 9 5-9 5-9-5 9-5Z" />
              <path d="m3 12 9 5 9-5M3 16l9 5 9-5" />
            </svg>
          </span>
          <div className="wd-metric-copy">
            <div className="wd-metric-label">{mutedText.available}</div>
            <div className="wd-metric-value highlight">
              {assetLoading && !balance
                ? "—"
                : formatAssetAmount(balance?.available_balance ?? "0", assetCode, language)}
            </div>
          </div>
        </div>
      </div>

      {/* Операции: визуально повторяют утверждённый референс.
          Все кнопки остаются отключёнными до реализации серверной обработки. */}
      {!historyOpen && (
        <>
          <h3 className="wd-section-heading">{mutedText.operations}</h3>
          <div className={`wd-actions ${isBonus ? "two" : ""}`}>
            {isIVF && (
              <button
                type="button"
                disabled
                className="wd-action buy"
                aria-label={isEnglish ? "Buy IVF is not available yet" : "Покупка IVF пока недоступна"}
                title={isEnglish ? "Not available yet" : "Пока недоступно"}
              >
                <WalletActionIcon type="buy" />
                <span>{mutedText.buy} IVF</span>
                <span aria-hidden="true">🔒</span>
              </button>
            )}

            {isBonus ? (
              <>
                <button
                  type="button"
                  disabled
                  className="wd-action locked"
                  aria-label={isEnglish ? "Bonus spending is locked" : "Использование бонусов заморожено"}
                  title={isEnglish ? "Temporarily unavailable" : "Временно недоступно"}
                >
                  <WalletActionIcon type="spend" />
                  <span>{mutedText.spend}</span>
                  <span aria-hidden="true">🔒</span>
                </button>
                <button
                  type="button"
                  disabled
                  className="wd-action locked"
                  aria-label={isEnglish ? "Bonus exchange is locked" : "Обмен бонусов заморожен"}
                  title={isEnglish ? "Temporarily unavailable" : "Временно недоступно"}
                >
                  <WalletActionIcon type="exchange" />
                  <span>{mutedText.exchange}</span>
                  <span aria-hidden="true">🔒</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled
                  className="wd-action locked"
                  aria-label={isEnglish ? "Top up is not available yet" : "Пополнение пока недоступно"}
                  title={isEnglish ? "Not available yet" : "Пока недоступно"}
                >
                  <WalletActionIcon type="topup" />
                  <span>{mutedText.topup}</span>
                  <span aria-hidden="true">🔒</span>
                </button>
                <button
                  type="button"
                  disabled={(assetCode !== "RUB" && !isCryptoAsset) || assetLoading}
                  className={`wd-action ${isIVF || assetCode === "USD" || assetCode === "EUR" ? "locked" : ""} ${assetCode === "RUB" ? "wd-action-rub" : ""} ${isCryptoAsset ? "wd-action-rub" : ""}`}
                  aria-label={
                    assetCode === "RUB"
                      ? (isEnglish ? "Open RUB withdrawal form" : "Открыть форму вывода RUB")
                      : isCryptoAsset
                        ? (isEnglish ? `Open ${assetCode} withdrawal form` : `Открыть форму вывода ${assetCode}`)
                        : (isEnglish ? "Withdrawal is not available for this asset yet" : "Вывод для этого актива пока недоступен")
                  }
                  title={(assetCode === "RUB" || isCryptoAsset) ? undefined : (isEnglish ? "Not available yet" : "Пока недоступно")}
                  onClick={() => {
                    if (assetCode === "RUB" || isCryptoAsset) {
                      setWithdrawFormError(null);
                      setWithdrawFormNotice(null);
                      setWithdrawSuccessReference(null);
                      setWithdrawAmount("");
                      setCryptoWalletAddress("");
                      setWithdrawIdempotency(null);
                      setWithdrawModalOpen(true);
                    }
                  }}
                >
                  <WalletActionIcon type="withdraw" />
                  <span>{mutedText.withdraw}</span>
                  {(isIVF || assetCode === "USD" || assetCode === "EUR") && <span aria-hidden="true">🔒</span>}
                </button>
                {!isIVF && (
                  <button
                    type="button"
                    disabled
                    className="wd-action earn"
                    aria-label={isEnglish ? "Earn is not available yet" : "Заработать пока недоступно"}
                    title={isEnglish ? "Not available yet" : "Пока недоступно"}
                  >
                    <WalletActionIcon type="earn" />
                    <span>{mutedText.earn}</span>
                    <span aria-hidden="true">🔒</span>
                  </button>
                )}
              </>
            )}
          </div>
          <p className="wd-action-note">{mutedText.note}</p>
        </>
      )}

      {withdrawSuccessReference && (
        <div role="status" className="wd-success">
          {isEnglish
            ? `Withdrawal request ${withdrawSuccessReference} was created and is under review.`
            : `Заявка ${withdrawSuccessReference} создана и ожидает рассмотрения.`}
        </div>
      )}

      {assetError && (
        <div role="alert" className="wd-error">
          {assetError}
        </div>
      )}

      {/* История выбранного актива: фильтр, список и переход ко всей истории. */}
      {!historyOpen && (
        <>
          <div className="wd-history-head">
            <h3 className="wd-section-heading">{mutedText.history}</h3>
            <div className="wd-filters" aria-label={isEnglish ? "Transaction direction" : "Фильтр операций"}>
              {([
                ["all", mutedText.all],
                ["incoming", mutedText.incoming],
                ["outgoing", mutedText.outgoing],
              ] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={`wd-filter ${recentDirection === value ? "active" : ""}`}
                  aria-pressed={recentDirection === value}
                  onClick={() => setRecentDirection(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="wd-transactions">
            {assetLoading && recentTransactions.length === 0 ? (
              <div className="wd-empty">
                {isEnglish ? "Loading transactions…" : "Загружаем операции…"}
              </div>
            ) : visibleRecentTransactions.length === 0 ? (
              <div className="wd-empty">
                {recentDirection === "all"
                  ? mutedText.empty
                  : (isEnglish
                      ? "No transactions for this filter."
                      : "По этому фильтру операций нет.")}
              </div>
            ) : (
              visibleRecentTransactions.map((transaction) => {
                const incoming = transaction.direction === "incoming";
                const sign = incoming ? "+" : "−";
                const directionTitle = incoming
                  ? (isEnglish ? "Incoming" : "Поступление")
                  : (isEnglish ? "Outgoing" : "Списание");

                return (
                  <div key={transaction.id} className="wd-transaction-row">
                    <div className="wd-transaction-main">
                      <TransactionDirectionIcon incoming={incoming} />
                      <div className="wd-transaction-copy">
                        <div className="wd-transaction-title">{directionTitle}</div>
                        <div className="wd-transaction-subtitle">
                          {formatShortDate(transaction.created_at)} · {operationTitle(transaction, language)} · {transactionStatus(transaction.status, language)}
                        </div>
                      </div>
                    </div>
                    <div className={`wd-transaction-amount ${incoming ? "" : "outgoing"}`}>
                      {sign}{formatAssetAmount(transaction.amount, assetCode, language)} {assetCode}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <button type="button" className="wd-all-history" onClick={openHistory}>
            {mutedText.allHistory}
          </button>
        </>
      )}

      {/* Полный экран истории операций. */}
      {historyOpen && (
        <div style={{ marginTop: 18 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 14 }}>
            <h3 className="wd-section-heading" style={{ margin: 0 }}>
              {isEnglish ? "TRANSACTION HISTORY" : "ИСТОРИЯ ОПЕРАЦИЙ"}
            </h3>
            <button
              type="button"
              className="wd-back"
              onClick={() => {
                setHistoryOpen(false);
                setSelectedTransaction(null);
              }}
            >
              {isEnglish ? "Back" : "Назад"}
            </button>
          </div>

          <div className="wd-history-controls">
            <label>
              {isEnglish ? "DIRECTION" : "НАПРАВЛЕНИЕ"}
              <select
                value={historyDirection}
                onChange={(event) => changeDirection(event.target.value as "all" | "incoming" | "outgoing")}
              >
                <option value="all">{isEnglish ? "All" : "Все"}</option>
                <option value="incoming">{isEnglish ? "Incoming" : "Входящие"}</option>
                <option value="outgoing">{isEnglish ? "Outgoing" : "Исходящие"}</option>
              </select>
            </label>
            <label>
              {isEnglish ? "PERIOD" : "ПЕРИОД"}
              <select
                value={historyPeriod}
                onChange={(event) => changePeriod(event.target.value as "today" | "week" | "month" | "all")}
              >
                <option value="today">{isEnglish ? "Today" : "Сегодня"}</option>
                <option value="week">{isEnglish ? "7 days" : "7 дней"}</option>
                <option value="month">{isEnglish ? "30 days" : "30 дней"}</option>
                <option value="all">{isEnglish ? "All time" : "Всё время"}</option>
              </select>
            </label>
          </div>

          {historyError && (
            <div role="alert" className="wd-error">
              {historyError}
            </div>
          )}

          {historyTransactions.length === 0 && !historyLoading ? (
            <div className="wd-transactions">
              <div className="wd-empty">
                {isEnglish
                  ? "No transactions for the selected filters."
                  : "По выбранным фильтрам операций нет."}
              </div>
            </div>
          ) : (
            <div className="wd-history-list">
              {historyTransactions.map((transaction) => {
                const incoming = transaction.direction === "incoming";
                const sign = incoming ? "+" : "−";
                const isSelected = selectedTransaction?.id === transaction.id;

                return (
                  <button
                    key={transaction.id}
                    type="button"
                    className={`wd-history-item ${isSelected ? "selected" : ""}`}
                    onClick={() => setSelectedTransaction(isSelected ? null : transaction)}
                    aria-expanded={isSelected}
                  >
                    <span className="wd-transaction-main">
                      <TransactionDirectionIcon incoming={incoming} />
                      <span className="wd-transaction-copy">
                        <span className="wd-transaction-title">
                          {operationTitle(transaction, language)}
                        </span>
                        <span className="wd-transaction-subtitle">
                          {formatShortDate(transaction.created_at)} · {transactionStatus(transaction.status, language)}
                        </span>
                      </span>
                    </span>
                    <span className={`wd-transaction-amount ${incoming ? "" : "outgoing"}`}>
                      {sign}{formatAssetAmount(transaction.amount, assetCode, language)} {assetCode}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {selectedTransaction && (
            <div className="wd-history-details">
              <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 2 }}>
                {isEnglish ? "Transaction details" : "Детали операции"}
              </div>
              <div className="wd-history-details-line">
                <span style={{ color: "#999" }}>{isEnglish ? "Status" : "Статус"}</span>
                <span>{transactionStatus(selectedTransaction.status, language)}</span>
              </div>
              <div className="wd-history-details-line">
                <span style={{ color: "#999" }}>{isEnglish ? "Amount" : "Сумма"}</span>
                <strong>{formatAssetAmount(selectedTransaction.amount, assetCode, language)} {assetCode}</strong>
              </div>
              <div className="wd-history-details-line">
                <span style={{ color: "#999" }}>{isEnglish ? "Fee" : "Комиссия"}</span>
                <span>{formatAssetAmount(selectedTransaction.fee, assetCode, language)} {assetCode}</span>
              </div>
              <div className="wd-history-details-line">
                <span style={{ color: "#999" }}>{isEnglish ? "Created" : "Создана"}</span>
                <span style={{ textAlign: "right" }}>{formatTransactionDate(selectedTransaction.created_at, language)}</span>
              </div>
              {selectedTransaction.completed_at && (
                <div className="wd-history-details-line">
                  <span style={{ color: "#999" }}>{isEnglish ? "Completed" : "Завершена"}</span>
                  <span style={{ textAlign: "right" }}>{formatTransactionDate(selectedTransaction.completed_at, language)}</span>
                </div>
              )}
              {selectedTransaction.reference_code && (
                <div className="wd-history-details-line">
                  <span style={{ color: "#999" }}>{isEnglish ? "Reference" : "Номер операции"}</span>
                  <span style={{ textAlign: "right", overflowWrap: "anywhere" }}>{selectedTransaction.reference_code}</span>
                </div>
              )}
              {selectedTransaction.description && (
                <div style={{ paddingTop: 8, borderTop: "1px solid #303030", color: "#C5C5C5", lineHeight: 1.5 }}>
                  {selectedTransaction.description}
                </div>
              )}
            </div>
          )}

          {historyLoading && (
            <div className="wd-empty">
              {isEnglish ? "Loading…" : "Загрузка…"}
            </div>
          )}

          {!historyLoading && historyHasMore && (
            <button
              type="button"
              className="wd-load-more"
              onClick={() => void loadHistory(false)}
            >
              {isEnglish ? "Load more" : "Загрузить ещё"}
            </button>
          )}
        </div>
      )}

      {/* Модальное окно вывода RUB и криптоактивов. Проверка адреса выполняется сервером. */}
      {withdrawModalOpen && (assetCode === "RUB" || isCryptoAsset) && (
        <div
          className="wd-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeWithdrawModal();
            }
          }}
        >
          <section
            className="wd-withdraw-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="wd-withdraw-title"
          >
            <div className="wd-modal-head">
              <div>
                <h2 className="wd-modal-title" id="wd-withdraw-title">
                  {isEnglish ? "WITHDRAW FUNDS" : "ВЫВОД СРЕДСТВ"} ({assetCode})
                </h2>
                <div className="wd-modal-subtitle">
                  {assetCode === "RUB"
                    ? (isEnglish ? "Wallet / Russian Ruble" : "Кошелёк / Российский рубль")
                    : `${assetCode} / ${cryptoConfig?.networkLabel ?? ""}`}
                </div>
              </div>
              <button
                type="button"
                className="wd-modal-close"
                onClick={() => {
                  closeWithdrawModal();
                }}
                aria-label={isEnglish ? "Close withdrawal form" : "Закрыть форму вывода"}
              >
                <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <path d="m6 6 12 12M18 6 6 18" />
                </svg>
              </button>
            </div>

            <div className="wd-modal-available">
              <span className="wd-modal-available-icon">
                <AssetIcon id={assetCode} size={29} />
              </span>
              <div style={{ minWidth: 0 }}>
                <div className="wd-modal-available-label">
                  {isEnglish ? "AVAILABLE TO WITHDRAW" : "ДОСТУПНО ДЛЯ ВЫВОДА"}
                </div>
                <div className="wd-modal-available-value">
                  {assetLoading
                    ? "—"
                    : assetCode === "RUB"
                      ? `${formatAssetAmount(assetBalance?.available_balance ?? "0", "RUB", language)} ₽`
                      : `${assetBalance?.available_balance ?? "0"} ${assetCode}`}
                </div>
              </div>
            </div>

            <label className="wd-modal-label" htmlFor="wd-withdraw-amount">
              {isEnglish ? "Withdrawal amount" : "Сумма вывода"}
            </label>
            <div className="wd-modal-amount-row">
              <input
                id="wd-withdraw-amount"
                className="wd-modal-input"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder={assetCode === "RUB" ? "0,00 ₽" : `0 ${assetCode}`}
                value={withdrawAmount}
                onChange={(event) => {
                  const nextValue = assetCode === "RUB"
                    ? normalizeAmountInput(event.target.value, 2)
                    : normalizeAmountInput(event.target.value, cryptoConfig?.precision ?? 8);
                  setWithdrawAmount(nextValue);
                  setWithdrawFormError(null);
                  setWithdrawFormNotice(null);
                }}
              />
              <button
                type="button"
                className="wd-modal-max"
                onClick={() => {
                  const availableText = String(assetBalance?.available_balance ?? "0");
                  const available = Number(availableText);
                  setWithdrawAmount(assetCode === "RUB"
                    ? (available > 0 ? available.toFixed(2) : "0")
                    : (available > 0 ? availableText : "0"));
                  setWithdrawFormError(null);
                  setWithdrawFormNotice(null);
                }}
              >
                {isEnglish ? "Max" : "Макс."}
              </button>
            </div>

            {assetCode === "RUB" ? (
              <>
            <div className="wd-modal-label">
              {isEnglish ? "Receiving method" : "Способ получения"}
            </div>
            <div className="wd-method-list">
              <button
                type="button"
                className={`wd-method-card ${withdrawMethod === "sbp" ? "active" : ""}`}
                onClick={() => { setWithdrawMethod("sbp"); setWithdrawFormError(null); setWithdrawFormNotice(null); }}
                aria-pressed={withdrawMethod === "sbp"}
              >
                <span className="wd-method-icon">
                  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M7 3 3 12l4 9 10-9L7 3Z" />
                    <path d="m7 3 10 18M3 12h18" />
                  </svg>
                </span>
                <span className="wd-method-copy">
                  <span className="wd-method-title">СБП</span>
                  <span className="wd-method-description" style={{ display: "block" }}>
                    {isEnglish ? "Fast payment by phone number" : "Система быстрых платежей по номеру телефона"}
                  </span>
                </span>
                <span className="wd-method-check">
                  {withdrawMethod === "sbp" && <svg viewBox="0 0 16 16" fill="none"><path d="m3 8 3 3 7-7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                </span>
              </button>

              <button
                type="button"
                className={`wd-method-card ${withdrawMethod === "card" ? "active" : ""}`}
                onClick={() => { setWithdrawMethod("card"); setWithdrawFormError(null); setWithdrawFormNotice(null); }}
                aria-pressed={withdrawMethod === "card"}
              >
                <span className="wd-method-icon">
                  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2.5" y="4.5" width="19" height="15" rx="2.5" />
                    <path d="M3 9h18M6 15h5" />
                  </svg>
                </span>
                <span className="wd-method-copy">
                  <span className="wd-method-title">{isEnglish ? "Bank card" : "Банковская карта"}</span>
                  <span className="wd-method-description" style={{ display: "block" }}>
                    {isEnglish ? "Transfer by card number" : "Перевод по номеру карты"}
                  </span>
                </span>
                <span className="wd-method-check">
                  {withdrawMethod === "card" && <svg viewBox="0 0 16 16" fill="none"><path d="m3 8 3 3 7-7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                </span>
              </button>

              <button
                type="button"
                className={`wd-method-card ${withdrawMethod === "cash" ? "active" : ""}`}
                onClick={() => { setWithdrawMethod("cash"); setWithdrawFormError(null); setWithdrawFormNotice(null); }}
                aria-pressed={withdrawMethod === "cash"}
              >
                <span className="wd-method-icon">
                  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2.5" y="5" width="19" height="14" rx="2" />
                    <circle cx="12" cy="12" r="3" />
                    <path d="M6 8h.01M18 16h.01" />
                  </svg>
                </span>
                <span className="wd-method-copy">
                  <span className="wd-method-title">{isEnglish ? "Cash pickup" : "Получить наличными"}</span>
                  <span className="wd-method-description" style={{ display: "block" }}>
                    {isEnglish ? "Only in Syktyvkar" : "Только в Сыктывкаре"}
                  </span>
                </span>
                <span className="wd-method-check">
                  {withdrawMethod === "cash" && <svg viewBox="0 0 16 16" fill="none"><path d="m3 8 3 3 7-7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                </span>
              </button>
            </div>

            <div className="wd-modal-fields">
              <div className="wd-modal-label">
                {isEnglish ? "Recipient details" : "ДАННЫЕ ПОЛУЧАТЕЛЯ"}
              </div>

              {withdrawMethod === "sbp" && (
                <>
                  <div className="wd-modal-field">
                    <label className="wd-modal-label" htmlFor="wd-withdraw-sbp-phone">{isEnglish ? "Phone number" : "Номер телефона (СБП)"}</label>
                    <input
                      id="wd-withdraw-sbp-phone"
                      className="wd-modal-input"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="+7 (___) ___-__-__"
                      value={withdrawPhone}
                      onChange={(event) => { setWithdrawPhone(event.target.value); setWithdrawFormError(null); setWithdrawFormNotice(null); }}
                    />
                  </div>
                  <div className="wd-modal-field">
                    <label className="wd-modal-label" htmlFor="wd-withdraw-bank">{isEnglish ? "Recipient bank" : "Банк получателя"}</label>
                    <select
                      id="wd-withdraw-bank"
                      className="wd-modal-select"
                      value={withdrawBank}
                      onChange={(event) => { setWithdrawBank(event.target.value); setWithdrawFormError(null); setWithdrawFormNotice(null); }}
                    >
                      <option value="">{isEnglish ? "Select a bank" : "Выберите банк"}</option>
                      <option value="sberbank">Сбербанк</option>
                      <option value="tbank">Т-Банк</option>
                      <option value="vtb">ВТБ</option>
                      <option value="alfabank">Альфа-Банк</option>
                      <option value="other">{isEnglish ? "Other bank" : "Другой банк"}</option>
                    </select>
                  </div>
                  {withdrawBank === "other" && (
                    <div className="wd-modal-field">
                      <label className="wd-modal-label" htmlFor="wd-withdraw-other-bank">{isEnglish ? "Bank name" : "Название банка"}</label>
                      <input
                        id="wd-withdraw-other-bank"
                        className="wd-modal-input"
                        type="text"
                        autoComplete="off"
                        placeholder={isEnglish ? "Enter bank name" : "Введите название банка"}
                        value={withdrawOtherBank}
                        onChange={(event) => { setWithdrawOtherBank(event.target.value); setWithdrawFormError(null); setWithdrawFormNotice(null); }}
                      />
                    </div>
                  )}
                </>
              )}

              {withdrawMethod === "card" && (
                <>
                  <div className="wd-modal-field">
                    <label className="wd-modal-label" htmlFor="wd-withdraw-card">{isEnglish ? "Bank card number" : "Номер банковской карты"}</label>
                    <input
                      id="wd-withdraw-card"
                      className="wd-modal-input"
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={23}
                      placeholder="0000 0000 0000 0000"
                      value={withdrawCardNumber}
                      onChange={(event) => { setWithdrawCardNumber(event.target.value.replace(/[^0-9 ]/g, "")); setWithdrawFormError(null); setWithdrawFormNotice(null); }}
                    />
                  </div>
                  <div className="wd-modal-field">
                    <label className="wd-modal-label" htmlFor="wd-withdraw-card-holder">{isEnglish ? "Cardholder name" : "Имя и фамилия владельца карты"}</label>
                    <input
                      id="wd-withdraw-card-holder"
                      className="wd-modal-input"
                      type="text"
                      autoComplete="cc-name"
                      placeholder={isEnglish ? "As shown on the card" : "Как указано на карте"}
                      value={withdrawCardHolder}
                      onChange={(event) => { setWithdrawCardHolder(event.target.value); setWithdrawFormError(null); setWithdrawFormNotice(null); }}
                    />
                  </div>
                </>
              )}

              {withdrawMethod === "cash" && (
                <>
                  <div className="wd-modal-field">
                    <label className="wd-modal-label" htmlFor="wd-withdraw-fullname">{isEnglish ? "Full name" : "Фамилия, имя, отчество"}</label>
                    <input
                      id="wd-withdraw-fullname"
                      className="wd-modal-input"
                      type="text"
                      autoComplete="name"
                      placeholder={isEnglish ? "Enter your full name" : "Введите ФИО полностью"}
                      value={withdrawFullName}
                      onChange={(event) => { setWithdrawFullName(event.target.value); setWithdrawFormError(null); setWithdrawFormNotice(null); }}
                    />
                  </div>
                  <div className="wd-modal-field">
                    <label className="wd-modal-label" htmlFor="wd-withdraw-cash-phone">{isEnglish ? "Phone number" : "Номер телефона"}</label>
                    <input
                      id="wd-withdraw-cash-phone"
                      className="wd-modal-input"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="+7 (___) ___-__-__"
                      value={withdrawPhone}
                      onChange={(event) => { setWithdrawPhone(event.target.value); setWithdrawFormError(null); setWithdrawFormNotice(null); }}
                    />
                  </div>
                  <div className="wd-modal-field">
                    <label className="wd-modal-label">{isEnglish ? "Pickup city" : "Город получения"}</label>
                    <div className="wd-modal-city">
                      <span>Сыктывкар</span>
                      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#B7F34D" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="4" y="10" width="16" height="11" rx="2" />
                        <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
                      </svg>
                    </div>
                    <p className="wd-modal-hint">
                      {isEnglish ? "Cash pickup is available only in Syktyvkar." : "Получение наличных доступно только в городе Сыктывкар."}
                    </p>
                  </div>
                </>
              )}
            </div>
              </>
            ) : (
              <div className="wd-modal-fields">
                <div className="wd-modal-label">
                  {isEnglish ? "RECIPIENT WALLET ADDRESS" : "АДРЕС КОШЕЛЬКА ПОЛУЧАТЕЛЯ"}
                </div>
                <div className="wd-modal-field">
                  <label className="wd-modal-label" htmlFor="wd-crypto-wallet-address">
                    {isEnglish ? `${assetCode} wallet address` : `Адрес кошелька ${assetCode}`}
                  </label>
                  <input
                    id="wd-crypto-wallet-address"
                    className="wd-modal-input"
                    type="text"
                    inputMode="text"
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    maxLength={128}
                    placeholder={cryptoConfig?.addressPlaceholder ?? "Wallet address"}
                    value={cryptoWalletAddress}
                    onChange={(event) => {
                      setCryptoWalletAddress(event.target.value.trimStart());
                      setWithdrawFormError(null);
                      setWithdrawFormNotice(null);
                      setWithdrawIdempotency(null);
                    }}
                  />
                </div>
                <div className="wd-modal-hint">
                  {isEnglish
                    ? `Network: ${cryptoConfig?.networkLabel}. Send only to an address on this network. The address will be checked by the server.`
                    : `Сеть: ${cryptoConfig?.networkLabel}. Указывай только адрес этой сети. Корректность адреса дополнительно проверит сервер.`}
                </div>
              </div>
            )}

            <div className="wd-modal-summary">
              <div className="wd-modal-summary-row">
                <span>{isEnglish ? "Request amount" : "Сумма заявки"}</span>
                <strong>{withdrawAmount || "0"} {assetCode}</strong>
              </div>
              <div className="wd-modal-summary-row">
                <span>{isEnglish ? "Status after submission" : "Статус после отправки"}</span>
                <span className="wd-modal-status">
                  <span aria-hidden="true">◷</span>
                  {isEnglish ? "Under review" : "На рассмотрении"}
                </span>
              </div>
            </div>

            {withdrawFormError && (
              <div className="wd-modal-error" role="alert">{withdrawFormError}</div>
            )}
            {withdrawFormNotice && (
              <div className="wd-modal-notice" role="status">{withdrawFormNotice}</div>
            )}

            <button
              type="button"
              className="wd-modal-submit"
              onClick={() => {
                if (assetCode === "RUB") {
                  void handleWithdrawSubmit();
                } else {
                  void handleCryptoWithdrawSubmit();
                }
              }}
              disabled={withdrawSubmitting}
              aria-busy={withdrawSubmitting}
            >
              <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m22 2-7 20-4-9-9-4Z" />
                <path d="M22 2 11 13" />
              </svg>
              {withdrawSubmitting
                ? (isEnglish ? "Sending…" : "Отправляем…")
                : (isEnglish ? "Submit request" : "Отправить заявку")}
            </button>

            <div className="wd-modal-footnote">
              <span aria-hidden="true">ⓘ</span>
              <span>
                {assetCode === "RUB"
                  ? (isEnglish
                    ? "The request will be sent securely and reserved funds will be unavailable until it is reviewed."
                    : "После отправки заявка появится в истории со статусом «На рассмотрении». Сумма будет зарезервирована до решения по заявке.")
                  : (isEnglish
                    ? `The ${assetCode} request will be reviewed manually. The amount will be reserved until a decision is made. No coins are sent automatically.`
                    : `Заявка на вывод ${assetCode} будет рассмотрена администратором. Сумма зарезервируется до принятия решения. Автоматическая отправка монет пока не выполняется.`)}
              </span>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}

export default function WalletFlipCard({
  user,
  language,
  sessionToken,
  showDetails = false,
}: WalletFlipCardProps) {

  // Балансы всех активов, загружаемые с сервера.
  const [balances, setBalances] = useState<WalletBalance[]>([]);
  const [balanceRefreshVersion, setBalanceRefreshVersion] = useState(0);

  // Выбранный актив
  const [selectedAsset, setSelectedAsset] = useState<Asset>(
    MAIN_ASSETS[0]
  );

  // Состояние переворота карты
  const [isFlipped, setIsFlipped] = useState(false);

  // Загружаем все десять балансов для крупного числа на карте.
  useEffect(() => {
    let isCurrent = true;

    if (!sessionToken) {
      setBalances([]);
      return () => {
        isCurrent = false;
      };
    }

    getWalletBalances(sessionToken)
      .then((result) => {
        if (isCurrent) setBalances(result);
      })
      .catch((error) => {
        // Детальная ошибка отображается в панели кошелька.
        console.error("IVFORGE wallet balances error:", error);
      });

    return () => {
      isCurrent = false;
    };
  }, [sessionToken, balanceRefreshVersion]);

  const selectedBalance = balances.find(
    (balance) => balance.asset_code === selectedAsset.id
  );

  const mainBalance = selectedBalance
    ? formatAssetAmount(selectedBalance.total_balance, selectedAsset.id, language)
    : "0";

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
    : language === "ru"
      ? "Telegram username отсутствует"
      : "Telegram username unavailable";


  // Номер участника
  const memberNumber = formatMemberNumber(
    user.member_number
  );


  // Выбор актива
  function selectAsset(asset: Asset) {
    setSelectedAsset(asset);
    setIsFlipped(false);
  }


  // Переворот карты
  function toggleCard() {
    setIsFlipped((previous) => !previous);
  }


  // ====================================================
  // 8. ОТОБРАЖЕНИЕ КАРТЫ
  // ====================================================

  return (

    <section
      className="wallet-flip-section"
      aria-label="IVFORGE Wallet"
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

            {/* Заголовок и глаз */}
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


            {/* Крупный баланс без текстового обозначения */}
            <div className="wallet-main-balance">

              <div className="wallet-main-icon">
                <AssetIcon
                  id={selectedAsset.id}
                  size={48}
                />
              </div>

              <div className="wallet-balance-value">
                {mainBalance}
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
                      {language === "en" && asset.titleEn
                        ? asset.titleEn
                        : asset.title}
                    </span>

                    {asset.subtitle && (
                      <span className="wallet-asset-subtitle">
                        {language === "en" && asset.subtitleEn
                          ? asset.subtitleEn
                          : asset.subtitle}
                      </span>
                    )}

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


              {/* Данные владельца */}
              <div className="member-card-details">

                <div className="member-card-name">
                  {fullName || "IVFORGE MEMBER"}
                </div>

                <div className="member-card-username">
                  {username}
                </div>

              </div>


              {/* Номер и статус */}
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


              {/* Возврат к кошельку */}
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

      {/* Подробная панель включается только в разделе «Кошелёк». */}
      {showDetails && !isFlipped && (
        <WalletDetailsPanel
          key={selectedAsset.id}
          sessionToken={sessionToken}
          assetCode={selectedAsset.id as WalletAssetCode}
          language={language}
          onWalletUpdated={() => setBalanceRefreshVersion((version) => version + 1)}
        />
      )}

    </section>
  );
}
