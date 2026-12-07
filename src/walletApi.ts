/*
=========================================================
 IVFORGE — WALLET API
=========================================================

Единый клиентский модуль для безопасного обмена данными
с Edge Functions Supabase.

Поддерживает:
- все балансы кошелька;
- данные выбранного актива;
- историю операций с фильтрами и пагинацией;
- создание заявки на вывод RUB.

Токен сессии передаётся только в памяти приложения.
Персональные реквизиты отправляются только в Edge Function,
где шифруются до сохранения в базе данных.
*/

// ======================================================
// 1. НАСТРОЙКИ SUPABASE
// ======================================================

const SUPABASE_URL =
  "https://marhmsnekygjdyopdifa.supabase.co";

// Публичный publishable key. Секретный service_role здесь
// никогда не хранится и не передаётся в браузер.
const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_nZwmsuyGGHBj_ucweLTTpA_kOTg8Lb0";

const WALLET_DATA_URL =
  `${SUPABASE_URL}/functions/v1/wallet-data`;

const WALLET_WITHDRAWAL_URL =
  `${SUPABASE_URL}/functions/v1/wallet-withdrawal`;

// ======================================================
// 2. ТИПЫ АКТИВОВ И БАЛАНСОВ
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

export interface WalletBalance {
  asset_code: WalletAssetCode;
  total_balance: string;
  frozen_balance: string;
  available_balance: string;
  updated_at: string | null;
}

// ======================================================
// 3. ТИПЫ ИСТОРИИ ОПЕРАЦИЙ
// ======================================================

export type WalletDirection = "incoming" | "outgoing";

export type WalletTransactionStatus =
  | "pending"
  | "completed"
  | "failed"
  | "cancelled"
  | "rejected";

export interface WalletTransaction {
  id: string;
  asset_code: WalletAssetCode;
  direction: WalletDirection;
  operation_type: string;
  amount: string;
  fee: string;
  status: WalletTransactionStatus;
  title: string | null;
  description: string | null;
  reference_code: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface WalletHistoryCursor {
  created_at: string;
  id: string;
}

export interface WalletHistoryResult {
  asset_code: WalletAssetCode;
  filters: {
    direction: "all" | "incoming" | "outgoing";
    period: "today" | "week" | "month" | "all";
  };
  transactions: WalletTransaction[];
  pagination: {
    page_size: number;
    has_more: boolean;
    next_cursor: WalletHistoryCursor | null;
  };
}

// ======================================================
// 4. ТИПЫ ЗАЯВКИ НА ВЫВОД RUB
// ======================================================

export type RubWithdrawalMethod = "sbp" | "card" | "cash";

export interface CreateRubWithdrawalRequest {
  asset_code: "RUB";
  amount: string;
  method: RubWithdrawalMethod;
  recipient: Record<string, string>;
  idempotency_key: string;
}

export interface RubWithdrawalResult {
  success: true;
  duplicate: boolean;
  transaction: {
    id: string;
    reference_code: string;
    asset_code?: "RUB";
    amount: string | number;
    direction?: "outgoing";
    operation_type?: "withdrawal";
    status: WalletTransactionStatus;
    created_at: string;
  };
  balance: {
    total_balance: string | number;
    frozen_balance: string | number;
    available_balance: string | number;
  };
}

// ======================================================
// 5. ЕДИНЫЙ КЛАСС ОШИБОК API
// ======================================================

export class WalletApiError extends Error {
  code: string;
  status: number;

  constructor(message: string, code: string, status: number) {
    super(message);
    this.name = "WalletApiError";
    this.code = code;
    this.status = status;
  }
}

interface WalletErrorPayload {
  success?: boolean;
  error?: {
    code?: string;
    message?: string;
  };
}

// ======================================================
// 6. ОБЩИЙ ЗАПРОС К EDGE FUNCTION
// ======================================================

async function requestEdgeFunction<T>(
  url: string,
  sessionToken: string,
  body: Record<string, unknown>,
): Promise<T> {
  if (
    typeof sessionToken !== "string" ||
    !/^[a-f0-9]{64}$/i.test(sessionToken)
  ) {
    throw new WalletApiError(
      "Не удалось подтвердить сессию IVFORGE.",
      "SESSION_TOKEN_INVALID",
      401,
    );
  }

  let response: Response;

  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${sessionToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new WalletApiError(
      "Не удалось связаться с сервером кошелька. Проверьте соединение.",
      "WALLET_NETWORK_ERROR",
      0,
    );
  }

  let payload: (WalletErrorPayload & { data?: T }) | null = null;

  try {
    payload = await response.json();
  } catch {
    throw new WalletApiError(
      "Сервер вернул некорректный ответ.",
      "WALLET_INVALID_RESPONSE",
      response.status,
    );
  }

  if (
    !response.ok ||
    payload?.success !== true ||
    payload.data === undefined
  ) {
    throw new WalletApiError(
      payload?.error?.message ?? "Не удалось выполнить запрос к кошельку.",
      payload?.error?.code ?? "WALLET_REQUEST_FAILED",
      response.status,
    );
  }

  return payload.data;
}

// ======================================================
// 7. ПОЛУЧЕНИЕ ВСЕХ БАЛАНСОВ
// ======================================================

export async function getWalletBalances(
  sessionToken: string,
): Promise<WalletBalance[]> {
  const result = await requestEdgeFunction<{
    balances: WalletBalance[];
  }>(WALLET_DATA_URL, sessionToken, {
    action: "get_balances",
  });

  return result.balances;
}

// ======================================================
// 8. ПОЛУЧЕНИЕ ВЫБРАННОГО АКТИВА
// ======================================================

export async function getWalletAsset(
  sessionToken: string,
  assetCode: WalletAssetCode,
): Promise<{
  balance: WalletBalance;
  transactions: WalletTransaction[];
}> {
  return await requestEdgeFunction<{
    balance: WalletBalance;
    transactions: WalletTransaction[];
  }>(WALLET_DATA_URL, sessionToken, {
    action: "get_asset",
    asset_code: assetCode,
  });
}

// ======================================================
// 9. ПОЛУЧЕНИЕ ПОЛНОЙ ИСТОРИИ ОПЕРАЦИЙ
// ======================================================

export async function getWalletHistory(
  sessionToken: string,
  options: {
    assetCode: WalletAssetCode;
    direction?: "all" | "incoming" | "outgoing";
    period?: "today" | "week" | "month" | "all";
    cursor?: WalletHistoryCursor | null;
  },
): Promise<WalletHistoryResult> {
  return await requestEdgeFunction<WalletHistoryResult>(
    WALLET_DATA_URL,
    sessionToken,
    {
      action: "get_history",
      asset_code: options.assetCode,
      direction: options.direction ?? "all",
      period: options.period ?? "all",
      cursor: options.cursor ?? null,
    },
  );
}

// ======================================================
// 10. СОЗДАНИЕ ЗАЯВКИ НА ВЫВОД RUB
// ======================================================

export async function createRubWithdrawal(
  sessionToken: string,
  request: CreateRubWithdrawalRequest,
): Promise<RubWithdrawalResult> {
  return await requestEdgeFunction<RubWithdrawalResult>(
    WALLET_WITHDRAWAL_URL,
    sessionToken,
    request as unknown as Record<string, unknown>,
  );
}
