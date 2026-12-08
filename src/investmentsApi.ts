
/**
 * =========================================================
 * IVFORGE — INVESTMENTS API
 * =========================================================
 *
 * Отдельный клиентский модуль инвестиционного раздела.
 * Использует существующую Edge Function wallet-investments.
 *
 * Не изменяет и не заменяет Wallet API.
 */

const SUPABASE_URL =
  "https://marhmsnekygjdyopdifa.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_nZwmsuyGGHBj_ucweLTTpA_kOTg8Lb0";

const INVESTMENTS_URL =
  `${SUPABASE_URL}/functions/v1/wallet-investments`;

// =========================================================
// 1. ТИПЫ ИНВЕСТИЦИОННЫХ ПРОДУКТОВ
// =========================================================

export interface InvestmentProduct {
  code: string;
  name_ru: string;
  name_en: string;
  description_ru: string | null;
  description_en: string | null;

  product_type: string;

  base_rates_by_payout_mode: Record<string, unknown>;
  rate_step_percent: string | number;

  min_term_months: number;
  max_term_months: number;

  allowed_assets: string[];
  minimum_amounts: Record<string, string | number>;

  allowed_payout_modes: string[];
  allowed_funding_methods: string[];

  location_restriction: string | null;

  is_active: boolean;
  sort_order: number;
}

// =========================================================
// 2. ТИПЫ ЗАЯВОК
// =========================================================

export type InvestmentRequestStatus =
  | "submitted"
  | "contacted"
  | "awaiting_payment"
  | "opened"
  | "rejected"
  | "cancelled";

export interface InvestmentRequest {
  id: string;
  reference_code: string | null;
  profile_id: string;

  product_code: string;
  product_name_snapshot: string;

  asset_code: string;
  requested_amount: string;

  term_months: number;
  payout_mode: string;
  monthly_rate_percent: string | number;

  funding_method: string;
  status: InvestmentRequestStatus;

  terms_snapshot: Record<string, unknown> | null;

  payment_instructions: string | null;
  rejection_reason: string | null;

  assigned_admin_profile_id: string | null;

  created_at: string;
  updated_at: string;

  contacted_at: string | null;
  opened_at: string | null;
  rejected_at: string | null;
}

export interface InvestmentRequestsResult {
  requests: InvestmentRequest[];
  pagination: InvestmentPagination;
}

// =========================================================
// 3. ТИПЫ ОТКРЫТЫХ ВКЛАДОВ
// =========================================================

export interface Investment {
  id: string;
  reference_code: string;
  request_id: string;
  profile_id: string;

  product_code: string;
  product_name_snapshot: string;

  asset_code: string;
  principal_amount: string;

  term_months: number;
  monthly_rate_percent: string | number;

  payout_mode: string;
  funding_method: string;

  terms_snapshot: Record<string, unknown> | null;

  opened_at: string;
  maturity_at: string;

  status: string;

  created_at: string;
  updated_at: string;
}

export interface InvestmentsResult {
  investments: Investment[];
  pagination: InvestmentPagination;
}

// =========================================================
// 4. ТИПЫ ГРАФИКА ВЫПЛАТ
// =========================================================

export interface InvestmentPayout {
  id: string;
  reference_code: string;

  investment_id: string;
  profile_id: string;

  payout_number: number;
  payout_type: string;

  asset_code: string;

  accrual_start_at: string | null;
  accrual_end_at: string | null;

  scheduled_for: string;

  payment_window_start: string | null;
  payment_window_end: string | null;

  income_amount: string;
  principal_amount: string;
  total_amount: string;

  status: string;

  created_at: string;
  paid_at: string | null;
}

export interface InvestmentPayoutsResult {
  payouts: InvestmentPayout[];
  pagination: InvestmentPagination;
}

// =========================================================
// 5. ОБЩИЕ ТИПЫ
// =========================================================

export interface InvestmentPagination {
  page: number;
  page_size: number;
  total: number;
  has_more: boolean;
}

export interface InvestmentCreateRequest {
  product_code: string;
  asset_code: string;
  requested_amount: string;
  term_months: number;
  payout_mode: string;
  funding_method: string;
  idempotency_key: string;
}

// =========================================================
// 6. ОШИБКИ API
// =========================================================

export class InvestmentApiError extends Error {
  code: string;
  status: number;

  constructor(
    message: string,
    code: string,
    status: number,
  ) {
    super(message);

    this.name = "InvestmentApiError";
    this.code = code;
    this.status = status;
  }
}

interface InvestmentErrorPayload {
  success?: boolean;

  error?: {
    code?: string;
    message?: string;
  };
}

// =========================================================
// 7. ОБЩИЙ ЗАПРОС К EDGE FUNCTION
// =========================================================

async function requestInvestmentFunction<T>(
  sessionToken: string,
  body: Record<string, unknown>,
): Promise<T> {
  if (
    typeof sessionToken !== "string" ||
    !/^[a-f0-9]{64}$/i.test(sessionToken)
  ) {
    throw new InvestmentApiError(
      "Не удалось подтвердить сессию IVFORGE.",
      "SESSION_TOKEN_INVALID",
      401,
    );
  }

  let response: Response;

  try {
    response = await fetch(INVESTMENTS_URL, {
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
    throw new InvestmentApiError(
      "Не удалось связаться с инвестиционным сервисом. Проверьте соединение.",
      "INVESTMENT_NETWORK_ERROR",
      0,
    );
  }

  let payload:
    | (InvestmentErrorPayload & { data?: T })
    | null = null;

  try {
    payload = await response.json();
  } catch {
    throw new InvestmentApiError(
      "Сервер вернул некорректный ответ.",
      "INVESTMENT_INVALID_RESPONSE",
      response.status,
    );
  }

  if (
    !response.ok ||
    payload?.success !== true ||
    payload.data === undefined
  ) {
    throw new InvestmentApiError(
      payload?.error?.message ??
        "Не удалось выполнить запрос к инвестиционному сервису.",

      payload?.error?.code ??
        "INVESTMENT_REQUEST_FAILED",

      response.status,
    );
  }

  return payload.data;
}

// =========================================================
// 8. КАТАЛОГ ИНВЕСТИЦИОННЫХ ПРОДУКТОВ
// =========================================================

export async function getInvestmentProducts(
  sessionToken: string,
): Promise<InvestmentProduct[]> {
  const result = await requestInvestmentFunction<{
    products: InvestmentProduct[];
  }>(
    sessionToken,
    {
      action: "list_products",
    },
  );

  return result.products;
}

// =========================================================
// 9. СОЗДАНИЕ ЗАЯВКИ
// =========================================================

export async function createInvestmentRequest(
  sessionToken: string,
  request: InvestmentCreateRequest,
): Promise<Record<string, unknown>> {
  return await requestInvestmentFunction(
    sessionToken,
    {
      action: "create_request",

      product_code: request.product_code,
      asset_code: request.asset_code,

      requested_amount: request.requested_amount,
      term_months: request.term_months,

      payout_mode: request.payout_mode,
      funding_method: request.funding_method,

      idempotency_key: request.idempotency_key,
    },
  );
}

// =========================================================
// 10. МОИ ЗАЯВКИ
// =========================================================

export async function getMyInvestmentRequests(
  sessionToken: string,
  options: {
    page?: number;
    pageSize?: number;
  } = {},
): Promise<InvestmentRequestsResult> {
  return await requestInvestmentFunction(
    sessionToken,
    {
      action: "list_my_requests",

      page: options.page ?? 1,
      page_size: options.pageSize ?? 50,
    },
  );
}

// =========================================================
// 11. МОИ ОТКРЫТЫЕ ВКЛАДЫ
// =========================================================

export async function getMyInvestments(
  sessionToken: string,
  options: {
    page?: number;
    pageSize?: number;
  } = {},
): Promise<InvestmentsResult> {
  return await requestInvestmentFunction(
    sessionToken,
    {
      action: "list_my_investments",

      page: options.page ?? 1,
      page_size: options.pageSize ?? 50,
    },
  );
}

// =========================================================
// 12. ГРАФИК ВЫПЛАТ
// =========================================================

export async function getMyInvestmentPayouts(
  sessionToken: string,
  options: {
    page?: number;
    pageSize?: number;
    investmentId?: string;
  } = {},
): Promise<InvestmentPayoutsResult> {
  return await requestInvestmentFunction(
    sessionToken,
    {
      action: "list_my_payouts",

      page: options.page ?? 1,
      page_size: options.pageSize ?? 100,

      ...(options.investmentId
        ? { investment_id: options.investmentId }
        : {}),
    },
  );
}

// =========================================================
// 13. КЛЮЧ ИДЕМПОТЕНТНОСТИ
// =========================================================

export function createInvestmentOperationKey(): string {
  return crypto.randomUUID();
}


// =========================================================
// 13. АДМИНИСТРАТИВНЫЕ ИНВЕСТИЦИОННЫЕ ЗАЯВКИ
// =========================================================

export interface InvestmentAdminRequester {
  id: string;
  name: string | null;
  username: string | null;
  telegram_id: string | number | null;
  member_number: string | number | null;
  language_code: string | null;
}

export interface InvestmentAdminRequest extends InvestmentRequest {
  admin_notes: string | null;
  requester: InvestmentAdminRequester | null;
}

export interface InvestmentAdminRequestsResult {
  requests: InvestmentAdminRequest[];
  pagination: InvestmentPagination;
}

export interface InvestmentAdminPayout {
  id: string;
  reference_code: string;
  investment_id: string;
  profile_id: string;
  payout_number: number;
  payout_type: string;
  asset_code: string;
  scheduled_for: string;
  payment_window_start: string | null;
  payment_window_end: string | null;
  income_amount: string;
  principal_amount: string;
  total_amount: string;
  status: "pending" | "paid" | "cancelled";
  created_at: string;
  paid_at: string | null;
  wallet_transaction_id: string | null;
  investment: {
    id: string;
    reference_code: string;
    product_name_snapshot: string;
    principal_amount: string;
    term_months: number;
    monthly_rate_percent: string | number;
    asset_code: string;
    status: string;
  } | null;
  requester: {
    id: string;
    name: string | null;
    username: string | null;
    member_number: string | number | null;
    language_code: string | null;
  } | null;
}

export interface InvestmentAdminPayoutsResult {
  payouts: InvestmentAdminPayout[];
  pagination: InvestmentPagination;
}

export async function getInvestmentAdminPayouts(
  sessionToken: string,
  options: { page?: number; pageSize?: number; status?: "all" | "pending" | "paid" } = {},
): Promise<InvestmentAdminPayoutsResult> {
  return requestInvestmentFunction(sessionToken, {
    action: "admin_list_payouts",
    page: options.page ?? 1,
    page_size: options.pageSize ?? 100,
    status: options.status ?? "all",
  });
}

export async function confirmInvestmentAdminPayout(
  sessionToken: string,
  request: { payoutId: string; confirmationNote: string },
): Promise<Record<string, unknown>> {
  return requestInvestmentFunction(sessionToken, {
    action: "admin_confirm_payout",
    payout_id: request.payoutId,
    confirmation_note: request.confirmationNote,
  });
}

export async function getInvestmentAdminRequests(
  sessionToken: string,
  options: { page?: number; pageSize?: number; status?: string } = {},
): Promise<InvestmentAdminRequestsResult> {
  return requestInvestmentFunction(sessionToken, {
    action: "admin_list_requests",
    page: options.page ?? 1,
    page_size: options.pageSize ?? 50,
    status: options.status ?? "all",
  });
}

export async function transitionInvestmentAdminRequest(
  sessionToken: string,
  request: {
    requestId: string;
    newStatus: "contacted" | "awaiting_payment" | "rejected";
    paymentInstructions?: string | null;
    adminNotes?: string | null;
    rejectionReason?: string | null;
  },
): Promise<Record<string, unknown>> {
  return requestInvestmentFunction(sessionToken, {
    action: "admin_transition_request",
    request_id: request.requestId,
    new_status: request.newStatus,
    payment_instructions: request.paymentInstructions ?? null,
    admin_notes: request.adminNotes ?? null,
    rejection_reason: request.rejectionReason ?? null,
  });
}

export interface ConfirmInvestmentAdminPaymentInput {
  requestId: string;
  receivedAmount: string;
  evidenceReference: string;
  confirmationNote: string;
}

export async function confirmInvestmentAdminPayment(
  sessionToken: string,
  request: ConfirmInvestmentAdminPaymentInput,
): Promise<Record<string, unknown>> {
  return requestInvestmentFunction(sessionToken, {
    action: "admin_confirm_payment",
    request_id: request.requestId,
    received_amount: request.receivedAmount,
    evidence_reference: request.evidenceReference,
    confirmation_note: request.confirmationNote,
  });
}


// =========================================================
// 14. АДМИНИСТРАТИВНОЕ СОЗДАНИЕ ИНДИВИДУАЛЬНОГО ВКЛАДА
// =========================================================

export interface InvestmentAdminUser {
  id: string;
  telegram_id: string | number | null;
  username: string | null;
  first_name: string | null;
  last_name: string | null;
  member_number: string | number | null;
  language_code: string | null;
}

export interface InvestmentAdminUsersResult {
  users: InvestmentAdminUser[];
  pagination: InvestmentPagination;
}

export async function getInvestmentAdminUsers(
  sessionToken: string,
  options: { page?: number; pageSize?: number; search?: string } = {},
): Promise<InvestmentAdminUsersResult> {
  return requestInvestmentFunction(sessionToken, {
    action: "admin_list_users",
    page: options.page ?? 1,
    page_size: options.pageSize ?? 50,
    search: options.search ?? "",
  });
}

export interface CreateInvestmentAdminInput {
  target_profile_id: string;
  product_code: string;
  asset_code: string;
  requested_amount: string;
  monthly_rate_percent: string;
  payout_mode: string;
  opened_date: string;
  maturity_date: string;
  idempotency_key: string;
  confirmation_note?: string;
}

export async function createInvestmentAdmin(
  sessionToken: string,
  request: CreateInvestmentAdminInput,
): Promise<Record<string, unknown>> {
  return requestInvestmentFunction(sessionToken, {
    action: "admin_create_investment",
    ...request,
  });
}
