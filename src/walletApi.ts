
/*
=========================================================
 IVFORGE — WALLET API
=========================================================

Назначение:
- Получение всех балансов.
- Получение данных выбранного актива.
- Получение истории операций.
- Передача токена действующей сессии IVFORGE.

Важно:
- Токен передаётся только в памяти приложения.
- localStorage и sessionStorage не используются.
- Финансовые операции через этот модуль не выполняются.
*/

// ======================================================
// 1. НАСТРОЙКИ SUPABASE
// ======================================================

// Публичный адрес проекта Supabase.
const SUPABASE_URL =
  "https://marhmsnekygjdyopdifa.supabase.co";

// Публичный ключ проекта.
// Это publishable key, не секретный service_role.
const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_nZwmsuyGGHBj_ucweLTTpA_kOTg8Lb0";

// Название серверной функции кошелька.
const WALLET_FUNCTION_URL =
  `${SUPABASE_URL}/functions/v1/wallet-data`;

// ======================================================
// 2. ТИПЫ АКТИВОВ
// ======================================================

export type WalletAssetCode =
  | "IVF"
  | "RUB"
  | "USD"
  | "EUR"
  | "BONUS"
  | "USDT"
  | "GRAMM"
  | "BTC"
  | "SOL"
  | "ETH";

// ======================================================
// 3. ТИПЫ ДАННЫХ БАЛАНСА
// ======================================================

export interface WalletBalance {
  asset_code: WalletAssetCode;

  // Общий баланс.
  total_balance: string;

  // Замороженный баланс.
  frozen_balance: string;

  // Доступный баланс.
  available_balance: string;

  // Дата последнего обновления.
  updated_at: string | null;
}

// ======================================================
// 4. ТИПЫ ИСТОРИИ ОПЕРАЦИЙ
// ======================================================

export type WalletDirection =
  | "incoming"
  | "outgoing";

export type WalletTransactionStatus =
  | "pending"
  | "completed"
  | "failed"
  | "cancelled";

export interface WalletTransaction {
  id: string;
  asset_code: WalletAssetCode;
  direction: WalletDirection;
  operation_type: string;

  // Денежные значения получаем строками,
  // чтобы не терять точность при обработке чисел.
  amount: string;
  fee: string;

  status: WalletTransactionStatus;

  title: string | null;
  description: string | null;
  reference_code: string | null;

  created_at: string;
  completed_at: string | null;
}

// ======================================================
// 5. ТИПЫ КУРСОРНОЙ ПАГИНАЦИИ
// ======================================================

export interface WalletHistoryCursor {
  created_at: string;
  id: string;
}

export interface WalletHistoryPagination {
  page_size: number;
  has_more: boolean;
  next_cursor: WalletHistoryCursor | null;
}

export interface WalletHistoryResult {
  asset_code: WalletAssetCode;

  filters: {
    direction: "all" | "incoming" | "outgoing";
    period: "today" | "week" | "month" | "all";
  };

  transactions: WalletTransaction[];

  pagination: WalletHistoryPagination;
}

// ======================================================
// 6. ТИПЫ ОТВЕТОВ СЕРВЕРА
// ======================================================

interface WalletServerError {
  code?: string;
  message?: string;
}

interface WalletServerResponse<T> {
  success?: boolean;
  data?: T;

  error?: WalletServerError;
}

// ======================================================
// 7. ОБЩАЯ ОШИБКА API
// ======================================================

export class WalletApiError extends Error {
  code: string;
  status: number;

  constructor(
    message: string,
    code: string,
    status: number
  ) {
    super(message);

    this.name = "WalletApiError";
    this.code = code;
    this.status = status;
  }
}

// ======================================================
// 8. ОБЩИЙ ЗАПРОС К СЕРВЕРУ
// ======================================================

async function requestWalletData<T>(
  sessionToken: string,
  body: Record<string, unknown>
): Promise<T> {

  // Проверяем наличие корректного токена IVFORGE.
  if (
    typeof sessionToken !== "string" ||
    !/^[0-9a-f]{64}$/i.test(sessionToken)
  ) {
    throw new WalletApiError(
      "Не удалось подтвердить сессию IVFORGE.",
      "SESSION_TOKEN_INVALID",
      401
    );
  }

  let response: Response;

  try {

    response = await fetch(
      WALLET_FUNCTION_URL,
      {
        method: "POST",

        headers: {
          // Публичный ключ Supabase.
          apikey: SUPABASE_PUBLISHABLE_KEY,

          // Собственный токен сессии IVFORGE.
          Authorization: `Bearer ${sessionToken}`,

          "Content-Type": "application/json"
        },

        body: JSON.stringify(body),

        // Запрещаем использование кэшированных ответов.
        cache: "no-store"
      }
    );

  } catch {

    throw new WalletApiError(
      "Не удалось связаться с сервером кошелька. Проверьте соединение.",
      "WALLET_NETWORK_ERROR",
      0
    );
  }

  let result: WalletServerResponse<T>;

  try {

    result = await response.json();

  } catch {

    throw new WalletApiError(
      "Сервер вернул некорректный ответ.",
      "WALLET_INVALID_RESPONSE",
      response.status
    );
  }

  // Проверяем HTTP-статус и результат функции.
  if (
    !response.ok ||
    result.success !== true ||
    result.data === undefined
  ) {

    const serverMessage =
      typeof result.error?.message === "string"
        ? result.error.message
        : "Не удалось получить данные кошелька.";

    const serverCode =
      typeof result.error?.code === "string"
        ? result.error.code
        : "WALLET_REQUEST_FAILED";

    throw new WalletApiError(
      serverMessage,
      serverCode,
      response.status
    );
  }

  return result.data;
}

// ======================================================
// 9. ПОЛУЧЕНИЕ ВСЕХ БАЛАНСОВ
// ======================================================

export async function getWalletBalances(
  sessionToken: string
): Promise<WalletBalance[]> {

  const result = await requestWalletData<{
    balances: WalletBalance[];
  }>(
    sessionToken,
    {
      action: "get_balances"
    }
  );

  return result.balances;
}

// ======================================================
// 10. ПОЛУЧЕНИЕ ВЫБРАННОГО АКТИВА
// ======================================================

export async function getWalletAsset(
  sessionToken: string,
  assetCode: WalletAssetCode
): Promise<{
  balance: WalletBalance;
  transactions: WalletTransaction[];
}> {

  return await requestWalletData<{
    balance: WalletBalance;
    transactions: WalletTransaction[];
  }>(
    sessionToken,
    {
      action: "get_asset",
      asset_code: assetCode
    }
  );
}

// ======================================================
// 11. ПОЛУЧЕНИЕ ПОЛНОЙ ИСТОРИИ
// ======================================================

export async function getWalletHistory(
  sessionToken: string,
  options: {
    assetCode: WalletAssetCode;

    direction?: "all" | "incoming" | "outgoing";

    period?: "today" | "week" | "month" | "all";

    cursor?: WalletHistoryCursor | null;
  }
): Promise<WalletHistoryResult> {

  return await requestWalletData<WalletHistoryResult>(
    sessionToken,
    {
      action: "get_history",

      asset_code: options.assetCode,

      direction: options.direction ?? "all",

      period: options.period ?? "all",

      cursor: options.cursor ?? null
    }
  );
}
