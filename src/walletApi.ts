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

const WALLET_ADMIN_URL =
  `${SUPABASE_URL}/functions/v1/wallet-admin`;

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
// 4A. ТИПЫ ЗАЯВКИ НА КРИПТОВАЛЮТНЫЙ ВЫВОД
// ======================================================

export type WalletCryptoAssetCode = "USDT" | "GRAMM" | "BTC" | "SOL" | "ETH";
export type WalletCryptoNetwork = "TRC20" | "TON" | "BITCOIN" | "SOLANA" | "ETHEREUM";

export interface CreateCryptoWithdrawalRequest {
  asset_code: WalletCryptoAssetCode;
  amount: string;
  network: WalletCryptoNetwork;
  wallet_address: string;
  idempotency_key: string;
}

export interface CryptoWithdrawalResult {
  success: true;
  duplicate: boolean;
  transaction: {
    id: string;
    reference_code: string;
    asset_code: WalletCryptoAssetCode;
    amount: string | number;
    direction: "outgoing";
    operation_type: "withdrawal";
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


// ======================================================
// 10A. СОЗДАНИЕ ЗАЯВКИ НА КРИПТОВАЛЮТНЫЙ ВЫВОД
// ======================================================

export async function createCryptoWithdrawal(
  sessionToken: string,
  request: CreateCryptoWithdrawalRequest,
): Promise<CryptoWithdrawalResult> {
  return await requestEdgeFunction<CryptoWithdrawalResult>(
    WALLET_WITHDRAWAL_URL,
    sessionToken,
    request as unknown as Record<string, unknown>,
  );
}


// ======================================================
// 11. ТИПЫ АДМИНИСТРАТИВНОЙ ПАНЕЛИ
// ======================================================

export type WalletAdminRole = "owner" | "admin";
export type WalletAdminDecision = "approve" | "reject";
export type WalletAdminAdjustmentOperation = "credit" | "debit";
export type WalletAdminReservationType = "withdrawal" | "investment";
export type WalletAdminReservationAction = "freeze" | "release";

export interface WalletAdminAccess {
  is_admin: boolean;
  role: WalletAdminRole;
}

export interface WalletAdminRequester {
  first_name: string | null;
  last_name: string | null;
  username: string | null;
  member_number: number | string | null;
}

export type WalletAdminWithdrawalAsset = "RUB" | "USDT" | "GRAMM" | "BTC" | "SOL" | "ETH";
export type WalletAdminCryptoNetwork = "TRC20" | "TON" | "BITCOIN" | "SOLANA" | "ETHEREUM";

export interface WalletAdminPendingWithdrawal {
  id: string;
  reference_code: string | null;
  asset_code: WalletAdminWithdrawalAsset;
  amount: string | number;
  fee: string | number;
  status: "pending";
  title: string | null;
  description: string | null;
  created_at: string;
  method: RubWithdrawalMethod | "crypto";
  network: WalletAdminCryptoNetwork | null;
  recipient: Record<string, string>;
  requester: WalletAdminRequester | null;
}

export interface WalletAdminMember {
  id: string;
  first_name: string | null;
  last_name: string | null;
  username: string | null;
  member_number: number | string | null;
  app_language?: string | null;
  is_premium?: boolean;
  balances: Array<{
    asset_code: WalletAssetCode;
    total_balance: string;
    frozen_balance: string;
    available_balance: string;
  }>;
}

export interface WalletAdminMembersResult {
  members: WalletAdminMember[];
  pagination: {
    page: number;
    page_size: number;
    total: number;
    has_more: boolean;
  };
}

export interface WalletAdminReservation {
  id: string;
  asset_code: WalletAssetCode;
  reservation_type: WalletAdminReservationType;
  amount: string;
  status: "active";
  reason: string | null;
  created_at: string;
  is_manual: boolean;
}

export interface WalletAdminMemberDetail {
  profile: {
    id: string;
    first_name: string | null;
    last_name: string | null;
    username: string | null;
    member_number: number | string | null;
    language_code?: string | null;
    app_language?: string | null;
    is_premium?: boolean;
  };
  balances: WalletBalance[];
  reservations: WalletAdminReservation[];
}

export interface WalletAdminBalanceAdjustmentRequest {
  target_profile_id: string;
  asset_code: WalletAssetCode;
  operation: WalletAdminAdjustmentOperation;
  amount: string;
  reason: string;
  idempotency_key: string;
}

export interface WalletAdminReservationRequest {
  target_profile_id: string;
  asset_code: WalletAssetCode;
  reservation_action: WalletAdminReservationAction;
  reservation_type: WalletAdminReservationType;
  amount?: string;
  reservation_id?: string;
  reason: string;
  idempotency_key: string;
}

export interface WalletAdminReservationResult {
  success: boolean;
  duplicate?: boolean;
  reservation?: {
    id: string;
    profile_id: string;
    asset_code: WalletAssetCode;
    reservation_type: WalletAdminReservationType;
    amount: string | number;
    status: "active" | "released" | "settled" | "cancelled";
  };
  balance?: {
    total_balance: string | number;
    frozen_balance: string | number;
    available_balance: string | number;
  };
}

export interface WalletAdminBalanceAdjustmentResult {
  success: boolean;
  duplicate: boolean;
  audit_id?: string;
  transaction: {
    id: string;
    reference_code: string;
    asset_code: WalletAssetCode;
    operation: WalletAdminAdjustmentOperation;
    amount: string | number;
    status: "completed";
  };
  balance: {
    total_balance: string | number;
    frozen_balance: string | number;
    available_balance: string | number;
  };
}

export interface WalletAdminAuditEntry {
  id: string;
  event_type: "adjustment" | "withdrawal" | "reservation";
  admin_profile_id: string | null;
  target_profile_id: string;
  transaction_id: string | null;
  idempotency_key: string | null;
  operation: WalletAdminAdjustmentOperation | "withdrawal" | WalletAdminReservationAction;
  reservation_type?: WalletAdminReservationType;
  asset_code: WalletAssetCode;
  amount: string | number;
  reason: string;
  created_at: string;
  admin: WalletAdminRequester | null;
  target: WalletAdminRequester | null;

  // Дополнительные поля ручной корректировки.
  before_total_balance?: string | number;
  before_frozen_balance?: string | number;
  before_available_balance?: string | number;
  after_total_balance?: string | number;
  after_frozen_balance?: string | number;
  after_available_balance?: string | number;

  // Дополнительные поля заявки на вывод.
  status?: WalletTransactionStatus;
  decision?: WalletAdminDecision | null;
  method?: RubWithdrawalMethod | null;
  reference_code?: string | null;
  processed_at?: string | null;
}

// ======================================================
// 12. ОБЩИЙ ЗАПРОС К АДМИНИСТРАТИВНОЙ ФУНКЦИИ
// ======================================================

async function requestWalletAdmin<T>(
  sessionToken: string,
  body: Record<string, unknown>,
): Promise<T> {
  return await requestEdgeFunction<T>(
    WALLET_ADMIN_URL,
    sessionToken,
    body,
  );
}

// ======================================================
// 13. ПРОВЕРКА ПРАВ АДМИНИСТРАТОРА
// ======================================================

export async function checkWalletAdminAccess(
  sessionToken: string,
): Promise<WalletAdminAccess> {
  return await requestWalletAdmin<WalletAdminAccess>(
    sessionToken,
    { action: "check_access" },
  );
}

// ======================================================
// 14. ПОЛУЧЕНИЕ ОЖИДАЮЩИХ ЗАЯВОК НА ВЫВОД
// ======================================================

export async function getWalletAdminPendingWithdrawals(
  sessionToken: string,
  limit = 50,
): Promise<{
  requests: WalletAdminPendingWithdrawal[];
  count: number;
  limit: number;
}> {
  return await requestWalletAdmin(
    sessionToken,
    { action: "list_pending", limit },
  );
}

// ======================================================
// 15. ОДОБРЕНИЕ ИЛИ ОТКЛОНЕНИЕ ЗАЯВКИ
// ======================================================

export async function processWalletAdminWithdrawal(
  sessionToken: string,
  request: {
    transaction_id: string;
    decision: WalletAdminDecision;
    rejection_reason?: string;
  },
): Promise<{
  success: boolean;
  transaction: Record<string, unknown>;
  balance: Record<string, unknown>;
}> {
  return await requestWalletAdmin(
    sessionToken,
    {
      action: "process",
      transaction_id: request.transaction_id,
      decision: request.decision,
      rejection_reason: request.rejection_reason ?? null,
    },
  );
}

// ======================================================
// 16. СПИСОК УЧАСТНИКОВ
// ======================================================

export async function getWalletAdminMembers(
  sessionToken: string,
  options: {
    page?: number;
    pageSize?: number;
    search?: string;
  } = {},
): Promise<WalletAdminMembersResult> {
  return await requestWalletAdmin(
    sessionToken,
    {
      action: "list_members",
      page: options.page ?? 1,
      page_size: options.pageSize ?? 20,
      search: options.search ?? "",
    },
  );
}

// ======================================================
// 17. ПРОФИЛЬ И БАЛАНСЫ УЧАСТНИКА
// ======================================================

export async function getWalletAdminMember(
  sessionToken: string,
  targetProfileId: string,
): Promise<WalletAdminMemberDetail> {
  return await requestWalletAdmin(
    sessionToken,
    {
      action: "get_member",
      target_profile_id: targetProfileId,
    },
  );
}

// ======================================================
// 18. РУЧНАЯ КОРРЕКТИРОВКА БАЛАНСА — ТОЛЬКО OWNER
// ======================================================

export async function adjustWalletAdminBalance(
  sessionToken: string,
  request: WalletAdminBalanceAdjustmentRequest,
): Promise<WalletAdminBalanceAdjustmentResult> {
  return await requestWalletAdmin(
    sessionToken,
    {
      action: "adjust_balance",
      target_profile_id: request.target_profile_id,
      asset_code: request.asset_code,
      operation: request.operation,
      amount: request.amount,
      reason: request.reason,
      idempotency_key: request.idempotency_key,
    },
  );
}

// ======================================================
// 19. РУЧНАЯ ЗАМОРОЗКА / ОСВОБОЖДЕНИЕ РЕЗЕРВА — ТОЛЬКО OWNER
// ======================================================

export async function manageWalletAdminReservation(
  sessionToken: string,
  request: WalletAdminReservationRequest,
): Promise<WalletAdminReservationResult> {
  return await requestWalletAdmin(
    sessionToken,
    {
      action: "manage_reservation",
      target_profile_id: request.target_profile_id,
      asset_code: request.asset_code,
      reservation_action: request.reservation_action,
      reservation_type: request.reservation_type,
      ...(request.amount !== undefined ? { amount: request.amount } : {}),
      ...(request.reservation_id ? { reservation_id: request.reservation_id } : {}),
      reason: request.reason,
      idempotency_key: request.idempotency_key,
    },
  );
}

// ======================================================
// 19. ЖУРНАЛ АДМИНИСТРАТИВНЫХ КОРРЕКТИРОВОК
// ======================================================

export async function getWalletAdminAuditLog(
  sessionToken: string,
  limit = 50,
): Promise<{
  entries: WalletAdminAuditEntry[];
  count: number;
}> {
  return await requestWalletAdmin(
    sessionToken,
    { action: "list_audit", limit },
  );
}

// ======================================================
// 20. КЛЮЧ ИДЕМПОТЕНТНОСТИ ДЛЯ НОВОЙ АДМИН-ОПЕРАЦИИ
// ======================================================

export function createWalletOperationKey(): string {
  return crypto.randomUUID();
}


// ======================================================
// 21. ТИПЫ УНИВЕРСАЛЬНОГО ПРОСМОТРА ТАБЛИЦ
// ======================================================

export type WalletAdminTableKey =
  | "profiles"
  | "wallet_balances"
  | "wallet_transactions"
  | "app_sessions"
  | "telegram_auth_replays"
  | "ivforge_admins"
  | "ivforge_admin_audit_log"
  | "wallet_balance_reservations"
  | "ivforge_reservation_audit_log";

export interface WalletAdminTableColumn {
  name: string;
  type: string;
  label: string;
}

export interface WalletAdminTableHiddenColumn {
  name: string;
  reason: string;
}

export interface WalletAdminTableInfo {
  key: WalletAdminTableKey;
  label: string;
  columns: WalletAdminTableColumn[];
  hidden_columns: WalletAdminTableHiddenColumn[];
  read_only: boolean;
}

export interface WalletAdminTablesResult {
  tables: WalletAdminTableInfo[];
}

export interface WalletAdminTableResult {
  table: WalletAdminTableKey;
  label: string;
  columns: WalletAdminTableColumn[];
  hidden_columns: WalletAdminTableHiddenColumn[];
  rows: Array<Record<string, unknown>>;
  pagination: {
    page: number;
    page_size: number;
    total: number;
    has_more: boolean;
  };
  sort: {
    column: string;
    direction: "asc" | "desc";
  };
  fetched_at: string;
}

// ======================================================
// 22. ПОЛУЧЕНИЕ СПИСКА ДОСТУПНЫХ ТАБЛИЦ
// ======================================================

export async function getWalletAdminTables(
  sessionToken: string,
): Promise<WalletAdminTablesResult> {
  return await requestWalletAdmin(
    sessionToken,
    { action: "list_tables" },
  );
}

// ======================================================
// 23. ПОЛУЧЕНИЕ ЗАПИСЕЙ ВЫБРАННОЙ ТАБЛИЦЫ
// ======================================================

export async function getWalletAdminTable(
  sessionToken: string,
  options: {
    table: WalletAdminTableKey;
    page?: number;
    pageSize?: number;
    search?: string;
    sortBy?: string;
    sortDirection?: "asc" | "desc";
  },
): Promise<WalletAdminTableResult> {
  return await requestWalletAdmin(
    sessionToken,
    {
      action: "list_table",
      table: options.table,
      page: options.page ?? 1,
      page_size: options.pageSize ?? 25,
      search: options.search ?? "",
      ...(options.sortBy ? { sort_by: options.sortBy } : {}),
      ...(options.sortDirection ? { sort_direction: options.sortDirection } : {}),
    },
  );
}
