import { useEffect, useState } from "react";
import {
  getWalletAsset,
  getWalletBalances,
  getWalletHistory,
  type WalletAssetCode,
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
    pending: { ru: "В обработке", en: "Pending" },
    completed: { ru: "Выполнена", en: "Completed" },
    failed: { ru: "Ошибка", en: "Failed" },
    cancelled: { ru: "Отменена", en: "Cancelled" },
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

function WalletDetailsPanel({
  sessionToken,
  assetCode,
  language,
}: {
  sessionToken?: string;
  assetCode: WalletAssetCode;
  language: "ru" | "en";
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

  const isEnglish = language === "en";
  const isBonus = assetCode === "BONUS";
  const isIVF = assetCode === "IVF";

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
            : (isEnglish ? "Could not load the asset." : "Не удалось загрузить актив.")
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
    } catch (error) {
      setHistoryError(
        error instanceof Error
          ? error.message
          : (isEnglish ? "Could not load operation history." : "Не удалось загрузить историю операций.")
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

  const panelStyle = {
    marginTop: 22,
    padding: 18,
    border: "1px solid #292929",
    borderRadius: 18,
    background: "#101010",
    color: "#F4F4F4",
  } as const;

  const metricGridStyle = {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(125px, 1fr))",
    gap: 10,
    marginTop: 16,
  } as const;

  const metricStyle = {
    minWidth: 0,
    padding: "14px 12px",
    border: "1px solid #292929",
    borderRadius: 13,
    background: "#171717",
  } as const;

  const mutedStyle = {
    color: "#999999",
    fontSize: 12,
    letterSpacing: "0.04em",
  } as const;

  const actionButtonStyle = {
    minHeight: 44,
    padding: "0 14px",
    border: "1px solid #343434",
    borderRadius: 12,
    background: "#1A1A1A",
    color: "#777777",
    fontSize: 13,
    fontWeight: 600,
    cursor: "not-allowed",
    opacity: 0.72,
  } as const;

  const balance = assetBalance;

  return (
    <section className="wallet-details-panel" style={panelStyle}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div>
          <div style={{ ...mutedStyle, marginBottom: 5 }}>
            {isEnglish ? "SELECTED ASSET" : "ВЫБРАННЫЙ АКТИВ"}
          </div>
          <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700 }}>
            {assetCode === "BONUS" ? (isEnglish ? "Bonuses" : "Бонусы") : assetCode}
          </h2>
        </div>
        {assetLoading && (
          <span style={{ color: "#B7F34D", fontSize: 12 }}>
            {isEnglish ? "Updating…" : "Обновление…"}
          </span>
        )}
      </div>

      <div style={metricGridStyle}>
        <div style={metricStyle}>
          <div style={mutedStyle}>{isEnglish ? "TOTAL" : "ВСЕГО"}</div>
          <div style={{ marginTop: 8, fontSize: 20, fontWeight: 700, overflowWrap: "anywhere" }}>
            {formatAssetAmount(balance?.total_balance ?? "0", assetCode, language)}
          </div>
        </div>
        <div style={metricStyle}>
          <div style={mutedStyle}>{isEnglish ? "FROZEN" : "ЗАМОРОЖЕНО"}</div>
          <div style={{ marginTop: 8, fontSize: 20, fontWeight: 700, overflowWrap: "anywhere" }}>
            {formatAssetAmount(balance?.frozen_balance ?? "0", assetCode, language)}
          </div>
        </div>
        <div style={metricStyle}>
          <div style={mutedStyle}>{isEnglish ? "AVAILABLE" : "ДОСТУПНО"}</div>
          <div style={{ marginTop: 8, color: "#B7F34D", fontSize: 20, fontWeight: 700, overflowWrap: "anywhere" }}>
            {formatAssetAmount(balance?.available_balance ?? "0", assetCode, language)}
          </div>
        </div>
      </div>

      {/* Операционные кнопки пока отображаются как недоступные.
          Серверные механизмы пополнения/вывода ещё не подключены. */}
      {!historyOpen && (
        <div style={{ marginTop: 16 }}>
          <div style={{ ...mutedStyle, marginBottom: 9 }}>
            {isEnglish ? "ACTIONS" : "ОПЕРАЦИИ"}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(125px, 1fr))", gap: 9 }}>
            {isBonus ? (
              <>
                <button type="button" disabled style={actionButtonStyle}>
                  {isEnglish ? "Spend bonuses" : "Потратить"}
                </button>
                <button type="button" disabled style={actionButtonStyle}>
                  {isEnglish ? "Exchange to IVF" : "Обменять на IVF"}
                </button>
              </>
            ) : (
              <>
                <button type="button" disabled style={actionButtonStyle}>
                  {isEnglish ? "Top up" : "Пополнить"}
                </button>
                <button type="button" disabled style={actionButtonStyle}>
                  {isEnglish ? "Withdraw" : "Вывести"}
                </button>
                {isIVF && (
                  <button
                    type="button"
                    disabled
                    aria-label={isEnglish ? "Buy IVF is not available yet" : "Покупка IVF пока недоступна"}
                    style={{ ...actionButtonStyle, borderColor: "#3B4650", color: "#8B969F" }}
                  >
                    ❄ {isEnglish ? "Buy IVF" : "Купить IVF"}
                  </button>
                )}
              </>
            )}
          </div>
          <div style={{ ...mutedStyle, marginTop: 8, letterSpacing: 0 }}>
            {isEnglish
              ? "Wallet operations will be enabled after their secure processing is implemented."
              : "Операции станут доступны после подключения безопасной серверной обработки."}
          </div>
        </div>
      )}

      {assetError && (
        <div role="alert" style={{ marginTop: 14, padding: 12, borderRadius: 10, background: "#251515", color: "#F0A0A0", fontSize: 13 }}>
          {assetError}
        </div>
      )}

      {!historyOpen && (
        <div style={{ marginTop: 22 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 10 }}>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>
              {isEnglish ? "RECENT ACTIVITY" : "ПОСЛЕДНИЕ ОПЕРАЦИИ"}
            </h3>
            <span style={mutedStyle}>{recentTransactions.length}/3</span>
          </div>

          {assetLoading && recentTransactions.length === 0 ? (
            <div style={{ padding: 16, color: "#999999", fontSize: 13 }}>
              {isEnglish ? "Loading transactions…" : "Загружаем операции…"}
            </div>
          ) : recentTransactions.length === 0 ? (
            <div style={{ padding: 16, border: "1px solid #292929", borderRadius: 12, color: "#999999", fontSize: 13 }}>
              {isEnglish ? "No transactions yet." : "Операций пока нет."}
            </div>
          ) : (
            <div style={{ display: "grid", gap: 8 }}>
              {recentTransactions.map((transaction) => {
                const incoming = transaction.direction === "incoming";
                const sign = incoming ? "+" : "−";
                return (
                  <div key={transaction.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "12px 10px", border: "1px solid #292929", borderRadius: 12, background: "#151515" }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, overflowWrap: "anywhere" }}>
                        {operationTitle(transaction, language)}
                      </div>
                      <div style={{ ...mutedStyle, marginTop: 4, letterSpacing: 0 }}>
                        {formatTransactionDate(transaction.created_at, language)} · {transactionStatus(transaction.status, language)}
                      </div>
                    </div>
                    <div style={{ flexShrink: 0, color: incoming ? "#B7F34D" : "#F1F1F1", fontSize: 13, fontWeight: 700, textAlign: "right" }}>
                      {sign}{formatAssetAmount(transaction.amount, assetCode, language)} {assetCode}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={openHistory}
            style={{ width: "100%", minHeight: 44, marginTop: 12, border: "1px solid #3A3A3A", borderRadius: 12, background: "transparent", color: "#B7F34D", fontSize: 13, fontWeight: 700, cursor: "pointer" }}
          >
            {isEnglish ? "View all transactions" : "Вся история операций"}
          </button>
        </div>
      )}

      {historyOpen && (
        <div style={{ marginTop: 18 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontSize: 16 }}>
              {isEnglish ? "TRANSACTION HISTORY" : "ИСТОРИЯ ОПЕРАЦИЙ"}
            </h3>
            <button
              type="button"
              onClick={() => {
                setHistoryOpen(false);
                setSelectedTransaction(null);
              }}
              style={{ border: "1px solid #343434", borderRadius: 9, padding: "7px 10px", background: "#191919", color: "#EDEDED", cursor: "pointer", fontSize: 12 }}
            >
              {isEnglish ? "Back" : "Назад"}
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(135px, 1fr))", gap: 8, marginBottom: 12 }}>
            <label style={{ display: "grid", gap: 5, color: "#999999", fontSize: 11 }}>
              {isEnglish ? "DIRECTION" : "НАПРАВЛЕНИЕ"}
              <select
                value={historyDirection}
                onChange={(event) => changeDirection(event.target.value as "all" | "incoming" | "outgoing")}
                style={{ width: "100%", minHeight: 40, padding: "0 9px", border: "1px solid #343434", borderRadius: 9, background: "#191919", color: "#EEEEEE" }}
              >
                <option value="all">{isEnglish ? "All" : "Все"}</option>
                <option value="incoming">{isEnglish ? "Incoming" : "Входящие"}</option>
                <option value="outgoing">{isEnglish ? "Outgoing" : "Исходящие"}</option>
              </select>
            </label>
            <label style={{ display: "grid", gap: 5, color: "#999999", fontSize: 11 }}>
              {isEnglish ? "PERIOD" : "ПЕРИОД"}
              <select
                value={historyPeriod}
                onChange={(event) => changePeriod(event.target.value as "today" | "week" | "month" | "all")}
                style={{ width: "100%", minHeight: 40, padding: "0 9px", border: "1px solid #343434", borderRadius: 9, background: "#191919", color: "#EEEEEE" }}
              >
                <option value="today">{isEnglish ? "Today" : "Сегодня"}</option>
                <option value="week">{isEnglish ? "7 days" : "7 дней"}</option>
                <option value="month">{isEnglish ? "30 days" : "30 дней"}</option>
                <option value="all">{isEnglish ? "All time" : "Всё время"}</option>
              </select>
            </label>
          </div>

          {historyError && (
            <div role="alert" style={{ marginBottom: 10, padding: 11, borderRadius: 9, background: "#251515", color: "#F0A0A0", fontSize: 13 }}>
              {historyError}
            </div>
          )}

          {historyTransactions.length === 0 && !historyLoading ? (
            <div style={{ padding: 16, border: "1px solid #292929", borderRadius: 12, color: "#999999", fontSize: 13 }}>
              {isEnglish ? "No transactions for the selected filters." : "По выбранным фильтрам операций нет."}
            </div>
          ) : (
            <div style={{ display: "grid", gap: 8 }}>
              {historyTransactions.map((transaction) => {
                const incoming = transaction.direction === "incoming";
                const sign = incoming ? "+" : "−";
                const isSelected = selectedTransaction?.id === transaction.id;
                return (
                  <button
                    key={transaction.id}
                    type="button"
                    onClick={() => setSelectedTransaction(isSelected ? null : transaction)}
                    aria-expanded={isSelected}
                    style={{ display: "flex", width: "100%", alignItems: "center", justifyContent: "space-between", gap: 12, padding: 12, border: `1px solid ${isSelected ? "#B7F34D" : "#292929"}`, borderRadius: 12, background: isSelected ? "#1A2112" : "#151515", color: "#F4F4F4", textAlign: "left", cursor: "pointer" }}
                  >
                    <span style={{ minWidth: 0 }}>
                      <span style={{ display: "block", fontSize: 13, fontWeight: 600, overflowWrap: "anywhere" }}>
                        {operationTitle(transaction, language)}
                      </span>
                      <span style={{ display: "block", marginTop: 4, color: "#999999", fontSize: 11 }}>
                        {formatTransactionDate(transaction.created_at, language)}
                      </span>
                    </span>
                    <span style={{ flexShrink: 0, color: incoming ? "#B7F34D" : "#F1F1F1", fontSize: 13, fontWeight: 700 }}>
                      {sign}{formatAssetAmount(transaction.amount, assetCode, language)} {assetCode}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {selectedTransaction && (
            <div style={{ marginTop: 12, padding: 14, border: "1px solid #3A3A3A", borderRadius: 12, background: "#171717" }}>
              <div style={{ fontWeight: 700, marginBottom: 10 }}>
                {isEnglish ? "Transaction details" : "Детали операции"}
              </div>
              <div style={{ display: "grid", gap: 8, fontSize: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                  <span style={mutedStyle}>{isEnglish ? "Status" : "Статус"}</span>
                  <span>{transactionStatus(selectedTransaction.status, language)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                  <span style={mutedStyle}>{isEnglish ? "Amount" : "Сумма"}</span>
                  <strong>{formatAssetAmount(selectedTransaction.amount, assetCode, language)} {assetCode}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                  <span style={mutedStyle}>{isEnglish ? "Fee" : "Комиссия"}</span>
                  <span>{formatAssetAmount(selectedTransaction.fee, assetCode, language)} {assetCode}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                  <span style={mutedStyle}>{isEnglish ? "Created" : "Создана"}</span>
                  <span style={{ textAlign: "right" }}>{formatTransactionDate(selectedTransaction.created_at, language)}</span>
                </div>
                {selectedTransaction.completed_at && (
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                    <span style={mutedStyle}>{isEnglish ? "Completed" : "Завершена"}</span>
                    <span style={{ textAlign: "right" }}>{formatTransactionDate(selectedTransaction.completed_at, language)}</span>
                  </div>
                )}
                {selectedTransaction.reference_code && (
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                    <span style={mutedStyle}>{isEnglish ? "Reference" : "Номер операции"}</span>
                    <span style={{ textAlign: "right", overflowWrap: "anywhere" }}>{selectedTransaction.reference_code}</span>
                  </div>
                )}
                {selectedTransaction.description && (
                  <div style={{ paddingTop: 8, borderTop: "1px solid #303030", color: "#C5C5C5", lineHeight: 1.5 }}>
                    {selectedTransaction.description}
                  </div>
                )}
              </div>
            </div>
          )}

          {historyLoading && (
            <div style={{ padding: 14, color: "#999999", textAlign: "center", fontSize: 12 }}>
              {isEnglish ? "Loading…" : "Загрузка…"}
            </div>
          )}

          {!historyLoading && historyHasMore && (
            <button
              type="button"
              onClick={() => void loadHistory(false)}
              style={{ width: "100%", minHeight: 42, marginTop: 12, border: "1px solid #3A3A3A", borderRadius: 11, background: "#191919", color: "#B7F34D", fontSize: 13, fontWeight: 700, cursor: "pointer" }}
            >
              {isEnglish ? "Load more" : "Загрузить ещё"}
            </button>
          )}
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
  }, [sessionToken]);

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
        />
      )}

    </section>
  );
}

