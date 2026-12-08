import { useEffect, useMemo, useRef, useState } from "react";
import InvestmentAdminSection from "./InvestmentAdminSection";
import {
  adjustWalletAdminBalance,
  createWalletOperationKey,
  getWalletAdminAuditLog,
  getWalletAdminMember,
  getWalletAdminMembers,
  getWalletAdminPendingWithdrawals,
  getWalletAdminTables,
  getWalletAdminTable,
  manageWalletAdminReservation,
  processWalletAdminWithdrawal,
  type WalletAdminAuditEntry,
  type WalletAdminMember,
  type WalletAdminMemberDetail,
  type WalletAdminPendingWithdrawal,
  type WalletAdminReservation,
  type WalletAdminReservationType,
  type WalletAdminRole,
  type WalletAdminTableInfo,
  type WalletAdminTableKey,
  type WalletAdminTableColumn,
  type WalletAssetCode,
} from "../walletApi";

// ============================================================
// IVFORGE — АДМИНИСТРАТИВНАЯ ПАНЕЛЬ
// Просмотр заявок, управление участниками и балансами,
// журнал ручных корректировок.
// ============================================================

type Language = "ru" | "en";
type AdminSection = "requests" | "investments" | "members" | "audit" | "database";
type AdjustmentOperation = "credit" | "debit";

interface AdminPanelProps {
  sessionToken: string;
  role: WalletAdminRole;
  language: Language;
  onBack: () => void;
}

const ASSETS: Array<{ code: WalletAssetCode; label: string }> = [
  { code: "IVF", label: "IVFORGE" },
  { code: "RUB", label: "Российский рубль" },
  { code: "USD", label: "Доллар США" },
  { code: "EUR", label: "Евро" },
  { code: "BONUS", label: "Бонусы" },
  { code: "USDT", label: "Tether" },
  { code: "GRAMM", label: "GRAMM" },
  { code: "BTC", label: "Bitcoin" },
  { code: "SOL", label: "Solana" },
  { code: "ETH", label: "Ethereum" },
];

const COPY = {
  ru: {
    title: "АДМИНИСТРИРОВАНИЕ",
    subtitle: "Центр управления IVFORGE",
    back: "Назад",
    requests: "Заявки",
    investments: "Инвестиции",
    members: "Участники",
    audit: "Журнал",
    database: "База данных",
    databaseTitle: "Таблицы базы данных",
    databaseSearch: "Поиск по записям",
    databaseSelect: "Выберите таблицу",
    databaseNoRows: "Записей не найдено",
    databaseRecords: "Всего записей",
    databaseAuto: "Автообновление каждые 10 секунд",
    databaseUpdated: "Обновлено",
    databaseSort: "Сортировать по",
    databaseAscending: "По возрастанию",
    databaseDescending: "По убыванию",
    databaseHidden: "Скрытые системные поля",
    databaseReadOnly: "Просмотр без прямого редактирования. Финансовые и системные изменения выполняются через защищённые операции.",
    pending: "Ожидают решения",
    noRequests: "Ожидающих заявок нет",
    refresh: "Обновить",
    showDetails: "Реквизиты получателя",
    hideDetails: "Скрыть реквизиты",
    member: "Участник",
    memberNumber: "Номер участника",
    memberSearch: "Поиск по имени, username или номеру",
    search: "Найти",
    noMembers: "Участники не найдены",
    previous: "Назад",
    next: "Далее",
    page: "Страница",
    balance: "Балансы участника",
    total: "Общий",
    frozen: "Заморожено",
    available: "Доступно",
    adjust: "Изменить баланс",
    credit: "Начислить",
    debit: "Списать",
    asset: "Актив",
    amount: "Сумма",
    reason: "Причина операции",
    reasonPlaceholder: "Укажите причину корректировки",
    confirm: "Подтвердить",
    cancel: "Отмена",
    close: "Закрыть",
    approve: "Одобрить",
    reject: "Отклонить",
    rejectReason: "Причина отклонения",
    rejectPlaceholder: "Обязательно укажите причину",
    confirmApprove: "Подтвердить одобрение заявки?",
    confirmReject: "Подтвердить отклонение заявки?",
    operationSuccess: "Операция успешно выполнена",
    requestSuccess: "Заявка обработана",
    loading: "Загрузка…",
    error: "Не удалось выполнить запрос",
    noAudit: "Записей пока нет",
    before: "До операции",
    after: "После операции",
    admin: "Администратор",
    target: "Участник",
    statusPending: "На рассмотрении",
    statusCompleted: "Выполнена",
    statusRejected: "Отклонена",
    cash: "Наличные · Сыктывкар",
    card: "Банковская карта",
    sbp: "СБП",
    cryptoWithdrawal: "Криптовывод",
    network: "Сеть",
    walletAddress: "Адрес кошелька",
    ownerOnly: "Ручное изменение балансов доступно только владельцу IVFORGE.",
    frozenWarning: "Замороженные средства нельзя изменять вручную.",
    freeze: "Заморозить",
    release: "Освободить",
    reservationTitle: "Управление резервом",
    reservationType: "Тип резерва",
    withdrawalReserve: "Вывод средств",
    investmentReserve: "Инвестиция",
    manualReserve: "Ручной резерв",
    systemReserve: "Системный резерв",
    noReservations: "Активных резервов нет.",
    reserveAmount: "Сумма резерва",
    reserveReason: "Причина заморозки / освобождения",
    reserveReasonPlaceholder: "Укажите назначение резерва или причину освобождения",
    reserveLockedHint: "Системные резервы закрываются только соответствующей операцией. Ручное освобождение недоступно.",
    emptySearch: "Введите запрос для поиска участников.",
  },
  en: {
    title: "ADMINISTRATION",
    subtitle: "IVFORGE Control Center",
    back: "Back",
    requests: "Requests",
    investments: "Investments",
    members: "Members",
    audit: "Audit log",
    database: "Database",
    databaseTitle: "Database tables",
    databaseSearch: "Search records",
    databaseSelect: "Choose a table",
    databaseNoRows: "No records found",
    databaseRecords: "Total records",
    databaseAuto: "Auto-refresh every 10 seconds",
    databaseUpdated: "Updated",
    databaseSort: "Sort by",
    databaseAscending: "Ascending",
    databaseDescending: "Descending",
    databaseHidden: "Hidden system fields",
    databaseReadOnly: "Read-only view. Financial and system changes are performed through protected operations.",
    pending: "Awaiting decision",
    noRequests: "No pending requests",
    refresh: "Refresh",
    showDetails: "Recipient details",
    hideDetails: "Hide details",
    member: "Member",
    memberNumber: "Member number",
    memberSearch: "Search by name, username or number",
    search: "Search",
    noMembers: "No members found",
    previous: "Previous",
    next: "Next",
    page: "Page",
    balance: "Member balances",
    total: "Total",
    frozen: "Frozen",
    available: "Available",
    adjust: "Adjust balance",
    credit: "Credit",
    debit: "Debit",
    asset: "Asset",
    amount: "Amount",
    reason: "Operation reason",
    reasonPlaceholder: "Enter adjustment reason",
    confirm: "Confirm",
    cancel: "Cancel",
    close: "Close",
    approve: "Approve",
    reject: "Reject",
    rejectReason: "Rejection reason",
    rejectPlaceholder: "A reason is required",
    confirmApprove: "Approve this withdrawal request?",
    confirmReject: "Reject this withdrawal request?",
    operationSuccess: "Operation completed successfully",
    requestSuccess: "Request processed",
    loading: "Loading…",
    error: "Request failed",
    noAudit: "No records yet",
    before: "Before",
    after: "After",
    admin: "Administrator",
    target: "Member",
    statusPending: "Pending review",
    statusCompleted: "Completed",
    statusRejected: "Rejected",
    cash: "Cash · Syktyvkar",
    card: "Bank card",
    sbp: "SBP",
    cryptoWithdrawal: "Crypto withdrawal",
    network: "Network",
    walletAddress: "Wallet address",
    ownerOnly: "Manual balance adjustments are available to the IVFORGE owner only.",
    frozenWarning: "Frozen funds cannot be changed manually.",
    freeze: "Freeze",
    release: "Release",
    reservationTitle: "Reservation management",
    reservationType: "Reservation type",
    withdrawalReserve: "Withdrawal",
    investmentReserve: "Investment",
    manualReserve: "Manual reserve",
    systemReserve: "System reserve",
    noReservations: "No active reservations.",
    reserveAmount: "Reserved amount",
    reserveReason: "Freeze / release reason",
    reserveReasonPlaceholder: "Enter the purpose of the reserve or release reason",
    reserveLockedHint: "System reservations are closed only by their corresponding workflow. Manual release is unavailable.",
    emptySearch: "Enter a search term to find members.",
  },
};

function formatNumber(value: string | number | null | undefined, maximumFractionDigits = 8): string {
  // В некоторых полях журнала значение может отсутствовать.
  // В таком случае показываем прочерк, а не передаём undefined в NumberFormat.
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  if (!Number.isFinite(number)) return String(value);
  return new Intl.NumberFormat("ru-RU", {
    maximumFractionDigits,
  }).format(number);
}

function displayName(value: {
  first_name?: string | null;
  last_name?: string | null;
  username?: string | null;
  member_number?: string | number | null;
} | null | undefined): string {
  if (!value) return "—";
  const name = [value.first_name, value.last_name].filter(Boolean).join(" ").trim();
  return name || (value.username ? `@${value.username}` : `IVF-${String(value.member_number ?? "").padStart(6, "0")}`);
}

function methodLabel(method: string, text: typeof COPY.ru): string {
  if (method === "sbp") return text.sbp;
  if (method === "card") return text.card;
  if (method === "cash") return text.cash;
  if (method === "crypto") return text.cryptoWithdrawal;
  return method.toUpperCase();
}

function networkLabel(network: string | null): string {
  if (!network) return "—";
  const labels: Record<string, string> = {
    TRC20: "TRC20",
    TON: "TON",
    BITCOIN: "Bitcoin",
    SOLANA: "Solana",
    ETHEREUM: "Ethereum",
  };
  return labels[network] ?? network;
}

function withdrawalAmountLabel(request: WalletAdminPendingWithdrawal): string {
  const fractionDigits = request.asset_code === "RUB" ? 2 : 8;
  const unit = request.asset_code === "RUB" ? "₽" : request.asset_code;
  return `${formatNumber(request.amount, fractionDigits)} ${unit}`;
}

function recipientFieldLabel(key: string, language: Language): string {
  if (key === "wallet_address") return language === "ru" ? "Адрес кошелька" : "Wallet address";
  return key.replaceAll("_", " ");
}

function statusLabel(status: string, text: typeof COPY.ru): string {
  if (status === "pending") return text.statusPending;
  if (status === "completed") return text.statusCompleted;
  if (status === "rejected") return text.statusRejected;
  return status;
}

function formatDate(value: string, language: Language): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(language === "ru" ? "ru-RU" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatDatabaseValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Да / Yes" : "Нет / No";
  if (typeof value === "object") {
    try { return JSON.stringify(value); } catch { return "[object]"; }
  }
  return String(value);
}

export default function AdminPanel({
  sessionToken,
  role,
  language,
  onBack,
}: AdminPanelProps) {
  const text = COPY[language];

  const [section, setSection] = useState<AdminSection>("requests");
  const [requests, setRequests] = useState<WalletAdminPendingWithdrawal[]>([]);
  const [members, setMembers] = useState<WalletAdminMember[]>([]);
  const [auditEntries, setAuditEntries] = useState<WalletAdminAuditEntry[]>([]);

  // Универсальный просмотр таблиц public через защищённую Edge Function.
  const [databaseTables, setDatabaseTables] = useState<WalletAdminTableInfo[]>([]);
  const [databaseTableKey, setDatabaseTableKey] = useState<WalletAdminTableKey | "">("");
  const [databaseColumns, setDatabaseColumns] = useState<WalletAdminTableColumn[]>([]);
  const [databaseHiddenColumns, setDatabaseHiddenColumns] = useState<Array<{ name: string; reason: string }>>([]);
  const [databaseRows, setDatabaseRows] = useState<Array<Record<string, unknown>>>([]);
  const [databasePage, setDatabasePage] = useState(1);
  const [databasePageCount, setDatabasePageCount] = useState(1);
  const [databaseTotal, setDatabaseTotal] = useState(0);
  const [databaseSearch, setDatabaseSearch] = useState("");
  const [appliedDatabaseSearch, setAppliedDatabaseSearch] = useState("");
  const [databaseSortColumn, setDatabaseSortColumn] = useState("");
  const [databaseSortDirection, setDatabaseSortDirection] = useState<"asc" | "desc">("desc");
  const [databaseFetchedAt, setDatabaseFetchedAt] = useState<string | null>(null);
  const autoRefreshInFlight = useRef(false);

  const [memberPage, setMemberPage] = useState(1);
  const [memberPageCount, setMemberPageCount] = useState(0);
  const [memberSearch, setMemberSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [selectedMember, setSelectedMember] = useState<WalletAdminMemberDetail | null>(null);
  const [expandedRequest, setExpandedRequest] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [decisionRequest, setDecisionRequest] = useState<WalletAdminPendingWithdrawal | null>(null);
  const [decision, setDecision] = useState<"approve" | "reject">("approve");
  const [rejectionReason, setRejectionReason] = useState("");
  const [adjustmentOpen, setAdjustmentOpen] = useState(false);
  const [adjustmentOperation, setAdjustmentOperation] = useState<AdjustmentOperation>("credit");
  const [adjustmentAsset, setAdjustmentAsset] = useState<WalletAssetCode>("RUB");
  const [adjustmentAmount, setAdjustmentAmount] = useState("");
  const [adjustmentReason, setAdjustmentReason] = useState("");
  const [reservationOpen, setReservationOpen] = useState(false);
  const [reservationMode, setReservationMode] = useState<"freeze" | "release">("freeze");
  const [reservationType, setReservationType] = useState<WalletAdminReservationType>("investment");
  const [reservationAsset, setReservationAsset] = useState<WalletAssetCode>("RUB");
  const [reservationAmount, setReservationAmount] = useState("");
  const [reservationReason, setReservationReason] = useState("");
  const [reservationId, setReservationId] = useState<string | null>(null);
  const [reservationTarget, setReservationTarget] = useState<WalletAdminReservation | null>(null);

  const isOwner = role === "owner";
  const selectedMemberName = useMemo(
    () => displayName(selectedMember?.profile),
    [selectedMember],
  );

  async function loadRequests(silent = false) {
    if (!silent) { setLoading(true); setErrorMessage(""); }
    try {
      const result = await getWalletAdminPendingWithdrawals(sessionToken, 100);
      setRequests(result.requests);
    } catch (error) {
      if (!silent) setErrorMessage(error instanceof Error ? error.message : text.error);
    } finally {
      if (!silent) setLoading(false);
    }
  }

  async function loadMembers(page = memberPage, search = appliedSearch, silent = false) {
    if (!silent) { setLoading(true); setErrorMessage(""); }
    try {
      const result = await getWalletAdminMembers(sessionToken, {
        page,
        pageSize: 20,
        search,
      });
      setMembers(result.members);
      setMemberPage(result.pagination.page);
      setMemberPageCount(Math.max(1, Math.ceil(result.pagination.total / result.pagination.page_size)));
    } catch (error) {
      if (!silent) setErrorMessage(error instanceof Error ? error.message : text.error);
    } finally {
      if (!silent) setLoading(false);
    }
  }

  async function loadAudit(silent = false) {
    if (!silent) { setLoading(true); setErrorMessage(""); }
    try {
      const result = await getWalletAdminAuditLog(sessionToken, 50);
      setAuditEntries(result.entries);
    } catch (error) {
      if (!silent) setErrorMessage(error instanceof Error ? error.message : text.error);
    } finally {
      if (!silent) setLoading(false);
    }
  }

  async function loadDatabase(silent = false) {
    if (!silent) {
      setLoading(true);
      setErrorMessage("");
    }

    try {
      // Каталог загружается один раз за время жизни панели.
      let tables = databaseTables;
      if (tables.length === 0) {
        const catalog = await getWalletAdminTables(sessionToken);
        tables = catalog.tables;
        setDatabaseTables(tables);
      }

      const activeTable = databaseTableKey || tables[0]?.key;
      if (!activeTable) {
        setDatabaseRows([]);
        setDatabaseColumns([]);
        setDatabaseTotal(0);
        return;
      }
      if (!databaseTableKey) setDatabaseTableKey(activeTable);

      const result = await getWalletAdminTable(sessionToken, {
        table: activeTable,
        page: databasePage,
        pageSize: 25,
        search: appliedDatabaseSearch,
        sortBy: databaseSortColumn || undefined,
        sortDirection: databaseSortColumn ? databaseSortDirection : undefined,
      });

      setDatabaseRows(result.rows);
      setDatabaseColumns(result.columns);
      setDatabaseHiddenColumns(result.hidden_columns);
      setDatabaseTotal(result.pagination.total);
      setDatabasePage(result.pagination.page);
      setDatabasePageCount(Math.max(1, Math.ceil(result.pagination.total / result.pagination.page_size)));
      setDatabaseSortColumn(result.sort.column);
      setDatabaseSortDirection(result.sort.direction);
      setDatabaseFetchedAt(result.fetched_at);
    } catch (error) {
      if (!silent) setErrorMessage(error instanceof Error ? error.message : text.error);
    } finally {
      if (!silent) setLoading(false);
    }
  }

  async function refreshCurrentSection(silent = false) {
    if (silent && autoRefreshInFlight.current) return;
    if (silent) autoRefreshInFlight.current = true;
    try {
      if (section === "requests") await loadRequests(silent);
      if (section === "members") {
        if (selectedMember) {
          try {
            const fresh = await getWalletAdminMember(sessionToken, selectedMember.profile.id);
            setSelectedMember(fresh);
          } catch {
            // При временной сетевой ошибке оставляем уже показанную карточку.
          }
        } else {
          await loadMembers(memberPage, appliedSearch, silent);
        }
      }
      if (section === "audit") await loadAudit(silent);
      if (section === "database") await loadDatabase(silent);
    } finally {
      if (silent) autoRefreshInFlight.current = false;
    }
  }

  useEffect(() => {
    void refreshCurrentSection();
    // Активный раздел автоматически синхронизируется с сервером каждые 10 секунд.
    const timer = window.setInterval(() => {
      void refreshCurrentSection(true);
    }, 10000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section, memberPage, appliedSearch, sessionToken, selectedMember?.profile.id,
      databaseTableKey, databasePage, appliedDatabaseSearch, databaseSortColumn, databaseSortDirection]);

  async function openMember(profileId: string) {
    setLoading(true);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const detail = await getWalletAdminMember(sessionToken, profileId);
      setSelectedMember(detail);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : text.error);
    } finally {
      setLoading(false);
    }
  }

  function openDecision(
    request: WalletAdminPendingWithdrawal,
    nextDecision: "approve" | "reject",
  ) {
    setDecisionRequest(request);
    setDecision(nextDecision);
    setRejectionReason("");
    setErrorMessage("");
    setSuccessMessage("");
  }

  async function submitDecision() {
    if (!decisionRequest) return;
    if (decision === "reject" && rejectionReason.trim().length < 3) {
      setErrorMessage(text.rejectPlaceholder);
      return;
    }

    setBusyId(decisionRequest.id);
    setErrorMessage("");
    try {
      await processWalletAdminWithdrawal(sessionToken, {
        transaction_id: decisionRequest.id,
        decision,
        rejection_reason: decision === "reject" ? rejectionReason.trim() : undefined,
      });
      setDecisionRequest(null);
      setSuccessMessage(text.requestSuccess);
      await loadRequests();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : text.error);
    } finally {
      setBusyId(null);
    }
  }

  async function submitAdjustment() {
    if (!selectedMember) return;
    const parsedAmount = adjustmentAmount.trim().replace(",", ".");
    if (!/^\d+(?:\.\d+)?$/.test(parsedAmount) || Number(parsedAmount) <= 0) {
      setErrorMessage(language === "ru" ? "Введите корректную сумму больше нуля." : "Enter a valid amount greater than zero.");
      return;
    }
    if (adjustmentReason.trim().length < 3) {
      setErrorMessage(language === "ru" ? "Укажите причину операции." : "Enter an operation reason.");
      return;
    }

    setBusyId(`adjust-${selectedMember.profile.id}`);
    setErrorMessage("");
    try {
      await adjustWalletAdminBalance(sessionToken, {
        target_profile_id: selectedMember.profile.id,
        asset_code: adjustmentAsset,
        operation: adjustmentOperation,
        amount: parsedAmount,
        reason: adjustmentReason.trim(),
        idempotency_key: createWalletOperationKey(),
      });
      const fresh = await getWalletAdminMember(sessionToken, selectedMember.profile.id);
      setSelectedMember(fresh);
      setAdjustmentOpen(false);
      setAdjustmentAmount("");
      setAdjustmentReason("");
      setSuccessMessage(text.operationSuccess);
      if (section === "audit") await loadAudit();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : text.error);
    } finally {
      setBusyId(null);
    }
  }

  function openFreezeReservation(assetCode: WalletAssetCode) {
    setReservationMode("freeze");
    setReservationType("investment");
    setReservationAsset(assetCode);
    setReservationAmount("");
    setReservationReason("");
    setReservationId(null);
    setReservationTarget(null);
    setErrorMessage("");
    setSuccessMessage("");
    setReservationOpen(true);
  }

  function openReleaseReservation(reservation: WalletAdminReservation) {
    if (!reservation.is_manual) return;
    setReservationMode("release");
    setReservationType(reservation.reservation_type);
    setReservationAsset(reservation.asset_code);
    setReservationAmount(reservation.amount);
    setReservationReason("");
    setReservationId(reservation.id);
    setReservationTarget(reservation);
    setErrorMessage("");
    setSuccessMessage("");
    setReservationOpen(true);
  }

  async function submitReservation() {
    if (!selectedMember) return;
    const parsedAmount = reservationAmount.trim().replace(",", ".");
    if (reservationMode === "freeze" && (!/^\d+(?:\.\d+)?$/.test(parsedAmount) || Number(parsedAmount) <= 0)) {
      setErrorMessage(language === "ru" ? "Введите корректную сумму больше нуля." : "Enter a valid amount greater than zero.");
      return;
    }
    if (reservationReason.trim().length < 3) {
      setErrorMessage(language === "ru" ? "Укажите причину операции." : "Enter an operation reason.");
      return;
    }
    if (reservationMode === "release" && (!reservationId || !reservationTarget?.is_manual)) {
      setErrorMessage(language === "ru" ? "Этот резерв нельзя освободить вручную." : "This reservation cannot be released manually.");
      return;
    }

    setBusyId(`reservation-${selectedMember.profile.id}`);
    setErrorMessage("");
    try {
      await manageWalletAdminReservation(sessionToken, {
        target_profile_id: selectedMember.profile.id,
        asset_code: reservationAsset,
        reservation_action: reservationMode,
        reservation_type: reservationType,
        ...(reservationMode === "freeze" ? { amount: parsedAmount } : { reservation_id: reservationId ?? undefined }),
        reason: reservationReason.trim(),
        idempotency_key: createWalletOperationKey(),
      });
      const fresh = await getWalletAdminMember(sessionToken, selectedMember.profile.id);
      setSelectedMember(fresh);
      setReservationOpen(false);
      setReservationAmount("");
      setReservationReason("");
      setReservationId(null);
      setReservationTarget(null);
      setSuccessMessage(text.operationSuccess);
      if (section === "audit") await loadAudit();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : text.error);
    } finally {
      setBusyId(null);
    }
  }

  const styles = `
    .iv-admin{color:#eef2ed;width:100%;max-width:760px;margin:0 auto;padding:4px 0 28px;font-family:inherit}
    .iv-admin *{box-sizing:border-box}
    .iv-admin-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:4px 0 18px}
    .iv-admin-title{font-size:19px;font-weight:800;letter-spacing:.08em;margin:0}
    .iv-admin-subtitle{font-size:12px;color:#8f9a90;margin-top:5px}
    .iv-admin-role{border:1px solid #536a3e;background:#18231a;color:#b5f34d;border-radius:999px;padding:7px 10px;font-size:10px;font-weight:800;letter-spacing:.08em;white-space:nowrap}
    .iv-admin-back,.iv-admin-refresh,.iv-admin-tab,.iv-admin-button,.iv-admin-pagebtn{border:1px solid #333c34;background:#151916;color:#e8eee8;border-radius:12px;padding:10px 12px;font-weight:650;font-size:13px;cursor:pointer}
    .iv-admin-back{margin-bottom:14px}
    .iv-admin-tabs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px;margin-bottom:16px}
    .iv-admin-tab{padding:12px 6px;font-size:12px;color:#aab4aa}
    .iv-admin-tab.active{border-color:#a6e94a;color:#c5f76c;background:#182119;box-shadow:inset 0 0 0 1px rgba(181,243,77,.12)}
    .iv-admin-toolbar{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}
    .iv-admin-section-title{font-size:14px;font-weight:750;margin:0}
    .iv-admin-count{font-size:11px;color:#b5f34d;background:#1a251b;border:1px solid #354c32;border-radius:999px;padding:5px 9px}
    .iv-admin-card{background:#111512;border:1px solid #303a31;border-radius:16px;padding:14px;margin-bottom:10px}
    .iv-admin-row{display:flex;justify-content:space-between;align-items:center;gap:10px}
    .iv-admin-ref{color:#b5f34d;font-size:11px;font-weight:750;letter-spacing:.04em}
    .iv-admin-status{border:1px solid #806d36;background:#2b2414;color:#f1d27d;border-radius:999px;padding:5px 8px;font-size:10px;font-weight:700}
    .iv-admin-amount{font-size:25px;font-weight:800;letter-spacing:-.03em;margin:12px 0 4px;color:#f4f7f3}
    .iv-admin-name{font-weight:700;font-size:14px;margin:3px 0}
    .iv-admin-muted{font-size:12px;color:#98a399;line-height:1.45}
    .iv-admin-divider{height:1px;background:#29312b;margin:12px 0}
    .iv-admin-link{color:#b5f34d;background:none;border:0;padding:0;font-size:12px;font-weight:700;cursor:pointer}
    .iv-admin-details{background:#0b0f0c;border:1px solid #28352a;border-radius:12px;padding:11px;margin-top:12px;display:grid;gap:9px}
    .iv-admin-detailrow{display:flex;justify-content:space-between;gap:12px;font-size:12px;align-items:flex-start}
    .iv-admin-detailrow span:first-child{color:#89958b}
    .iv-admin-detailrow strong{text-align:right;overflow-wrap:anywhere;max-width:65%}
    .iv-admin-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:13px}
    .iv-admin-button:disabled,.iv-admin-pagebtn:disabled{opacity:.42;cursor:not-allowed}
    .iv-admin-button.green{background:#b5f34d;color:#10150d;border-color:#b5f34d}
    .iv-admin-button.red{border-color:#754444;color:#f09a9a;background:#211515}
    .iv-admin-button.full{width:100%;margin-top:10px}
    .iv-admin-search{display:flex;gap:8px;margin-bottom:12px}
    .iv-admin-input,.iv-admin-select,.iv-admin-textarea{width:100%;min-width:0;background:#0d110e;border:1px solid #364137;border-radius:11px;padding:12px;color:#f0f3ef;font:inherit;font-size:13px;outline:none}
    .iv-admin-input:focus,.iv-admin-select:focus,.iv-admin-textarea:focus{border-color:#a8e94c;box-shadow:0 0 0 2px rgba(181,243,77,.1)}
    .iv-admin-textarea{resize:vertical;min-height:84px}
    .iv-admin-label{font-size:10px;color:#9da89e;font-weight:750;letter-spacing:.08em;display:block;margin:11px 0 6px}
    .iv-admin-member{display:flex;align-items:center;gap:12px;cursor:pointer;text-align:left;width:100%;color:inherit}
    .iv-admin-avatar{width:38px;height:38px;border-radius:50%;background:#1b281b;border:1px solid #40563a;color:#b5f34d;display:grid;place-items:center;font-size:13px;font-weight:800;flex:none}
    .iv-admin-membermain{flex:1;min-width:0}
    .iv-admin-membername{font-size:13px;font-weight:750;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .iv-admin-membermeta{font-size:11px;color:#929d93;margin-top:4px}
    .iv-admin-balance{display:grid;grid-template-columns:1fr 1fr 1fr;gap:7px;margin-top:11px}
    .iv-admin-balancebox{background:#0b100c;border:1px solid #29342b;border-radius:10px;padding:9px;min-width:0}
    .iv-admin-balancebox small{display:block;color:#8d998f;font-size:9px;margin-bottom:5px}
    .iv-admin-balancebox strong{font-size:12px;overflow-wrap:anywhere}
    .iv-admin-pages{display:flex;justify-content:space-between;align-items:center;margin-top:13px;gap:10px}
    .iv-admin-empty{border:1px dashed #3a463b;border-radius:15px;padding:25px 14px;text-align:center;color:#95a096;font-size:13px}
    .iv-admin-alert{border-radius:11px;padding:10px 12px;font-size:12px;margin:10px 0;background:#2a1b1b;border:1px solid #694141;color:#f0b0b0}
    .iv-admin-success{border-radius:11px;padding:10px 12px;font-size:12px;margin:10px 0;background:#172318;border:1px solid #405b3a;color:#b5f34d}
    .iv-admin-modalback{position:fixed;inset:0;background:rgba(0,0,0,.78);z-index:10000;display:flex;align-items:center;justify-content:center;padding:16px}
    .iv-admin-modal{width:100%;max-width:440px;max-height:88vh;overflow:auto;background:#101411;border:1px solid #455343;border-radius:18px;padding:17px;box-shadow:0 18px 60px rgba(0,0,0,.55)}
    .iv-admin-modal h3{margin:0;font-size:16px}
    .iv-admin-modalfoot{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:15px}
    .iv-admin-balancegrid{display:grid;gap:8px;margin-top:12px}
    .iv-admin-balanceitem{border:1px solid #2e3930;background:#0c100d;border-radius:12px;padding:11px}
    .iv-admin-balanceitem strong{font-size:13px}
    .iv-admin-reservations{display:grid;gap:8px;margin-top:12px;padding-top:10px;border-top:1px solid #283229}
    .iv-admin-reservation{background:#101612;border:1px solid #29382c;border-radius:10px;padding:10px;display:grid;gap:5px}
    .iv-admin-reservation strong{font-size:11px}
    .iv-admin-reservation .iv-admin-muted{font-size:10px}
    .iv-admin-auditmeta{font-size:11px;color:#9aa59b;line-height:1.55}
    .iv-admin-db-controls{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px}
    .iv-admin-db-controls .wide{grid-column:1/-1}
    .iv-admin-db-info{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0 12px}
    .iv-admin-db-row{background:#101511;border:1px solid #303a31;border-radius:14px;padding:12px;margin-bottom:9px}
    .iv-admin-db-rowhead{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:9px}
    .iv-admin-db-index{font-size:10px;color:#b5f34d;font-weight:800;letter-spacing:.06em}
    .iv-admin-db-grid{display:grid;grid-template-columns:1fr;gap:7px}
    .iv-admin-db-cell{display:grid;grid-template-columns:minmax(105px,38%) minmax(0,1fr);gap:10px;padding:7px 8px;border-radius:8px;background:#0b100c;border:1px solid #252f27}
    .iv-admin-db-cell span{font-size:10px;color:#8f9b90;overflow-wrap:anywhere}
    .iv-admin-db-cell strong{font-size:11px;font-weight:600;color:#e8eee8;text-align:right;overflow-wrap:anywhere;word-break:break-word}
    .iv-admin-db-hidden{margin:12px 0;padding:11px;border:1px solid #3b443b;background:#141914;border-radius:11px}
    .iv-admin-db-hidden strong{display:block;font-size:11px;margin-bottom:5px;color:#c7d0c7}
    .iv-admin-db-hidden p{font-size:10px;color:#929e93;margin:4px 0;overflow-wrap:anywhere}
    .iv-admin-db-note{font-size:10px;color:#a6b1a6;line-height:1.5;margin:8px 0 12px}
    @media(max-width:520px){.iv-admin-tabs{grid-template-columns:repeat(2,minmax(0,1fr))}.iv-admin-db-controls{grid-template-columns:1fr}.iv-admin-db-controls .wide{grid-column:auto}}
    @media(max-width:420px){.iv-admin-balance{grid-template-columns:1fr}.iv-admin-balancebox{display:flex;align-items:center;justify-content:space-between;gap:8px}.iv-admin-balancebox small{margin:0}.iv-admin-search{flex-direction:column}.iv-admin-search .iv-admin-button{width:100%}.iv-admin-title{font-size:17px}}
  `;

  return (
    <section className="iv-admin">
      <style>{styles}</style>

      <button type="button" className="iv-admin-back" onClick={onBack}>
        ← {text.back}
      </button>

      <div className="iv-admin-head">
        <div>
          <h1 className="iv-admin-title">{text.title}</h1>
          <div className="iv-admin-subtitle">{text.subtitle}</div>
        </div>
        <span className="iv-admin-role">{role.toUpperCase()}</span>
      </div>

      <div className="iv-admin-tabs">
        <button type="button" className={`iv-admin-tab ${section === "requests" ? "active" : ""}`} onClick={() => { setSection("requests"); setSelectedMember(null); setErrorMessage(""); }}>
          {text.requests}
        </button>
        <button type="button" className={`iv-admin-tab ${section === "investments" ? "active" : ""}`} onClick={() => { setSection("investments"); setSelectedMember(null); setErrorMessage(""); }}>
          {text.investments}
        </button>
        <button type="button" className={`iv-admin-tab ${section === "members" ? "active" : ""}`} onClick={() => { setSection("members"); setSelectedMember(null); setErrorMessage(""); }}>
          {text.members}
        </button>
        <button type="button" className={`iv-admin-tab ${section === "audit" ? "active" : ""}`} onClick={() => { setSection("audit"); setSelectedMember(null); setErrorMessage(""); }}>
          {text.audit}
        </button>
        <button type="button" className={`iv-admin-tab ${section === "database" ? "active" : ""}`} onClick={() => { setSection("database"); setSelectedMember(null); setErrorMessage(""); }}>
          {text.database}
        </button>
      </div>

      {errorMessage && <div className="iv-admin-alert" role="alert">{errorMessage}</div>}
      {successMessage && <div className="iv-admin-success" role="status">{successMessage}</div>}

      {section === "requests" && (
        <>
          <div className="iv-admin-toolbar">
            <h2 className="iv-admin-section-title">{text.pending}</h2>
            <button type="button" className="iv-admin-refresh" onClick={() => void loadRequests()} disabled={loading}>{text.refresh}</button>
          </div>
          {loading && requests.length === 0 ? <div className="iv-admin-empty">{text.loading}</div> : null}
          {!loading && requests.length === 0 ? <div className="iv-admin-empty">{text.noRequests}</div> : null}
          {requests.map((request) => {
            const requesterName = displayName(request.requester);
            const expanded = expandedRequest === request.id;
            const recipient = request.recipient ?? {};
            return (
              <article className="iv-admin-card" key={request.id}>
                <div className="iv-admin-row">
                  <span className="iv-admin-ref">{request.reference_code ?? request.id}</span>
                  <span className="iv-admin-status">{statusLabel(request.status, text)}</span>
                </div>
                <div className="iv-admin-amount">−{withdrawalAmountLabel(request)}</div>
                <div className="iv-admin-name">{requesterName}</div>
                <div className="iv-admin-muted">
                  {methodLabel(request.method, text)}
                  {request.method === "crypto" ? ` · ${networkLabel(request.network)}` : ""}
                  {` · ${formatDate(request.created_at, language)}`}
                </div>
                <button type="button" className="iv-admin-link" style={{ marginTop: 12 }} onClick={() => setExpandedRequest(expanded ? null : request.id)}>
                  {expanded ? text.hideDetails : text.showDetails} {expanded ? "↑" : "↓"}
                </button>
                {expanded && (
                  <div className="iv-admin-details">
                    {request.method === "crypto" && (
                      <div className="iv-admin-detailrow"><span>{text.network}</span><strong>{networkLabel(request.network)}</strong></div>
                    )}
                    {Object.entries(recipient).map(([key, value]) => (
                      <div className="iv-admin-detailrow" key={key}>
                        <span>{recipientFieldLabel(key, language)}</span>
                        <strong style={key === "wallet_address" ? { overflowWrap: "anywhere", textAlign: "right" } : undefined}>{value}</strong>
                      </div>
                    ))}
                    <div className="iv-admin-detailrow"><span>{text.memberNumber}</span><strong>{request.requester?.member_number ?? "—"}</strong></div>
                    {request.requester?.username && <div className="iv-admin-detailrow"><span>Telegram</span><strong>@{request.requester.username}</strong></div>}
                  </div>
                )}
                <div className="iv-admin-actions">
                  <button type="button" className="iv-admin-button green" onClick={() => openDecision(request, "approve")} disabled={busyId === request.id}>{text.approve}</button>
                  <button type="button" className="iv-admin-button red" onClick={() => openDecision(request, "reject")} disabled={busyId === request.id}>{text.reject}</button>
                </div>
              </article>
            );
          })}
        </>
      )}

      {section === "investments" && (
        <InvestmentAdminSection sessionToken={sessionToken} language={language} />
      )}

      {section === "members" && !selectedMember && (
        <>
          <div className="iv-admin-toolbar">
            <h2 className="iv-admin-section-title">{text.members}</h2>
            <button type="button" className="iv-admin-refresh" onClick={() => void loadMembers(1, appliedSearch)} disabled={loading}>{text.refresh}</button>
          </div>
          <form className="iv-admin-search" onSubmit={(event) => { event.preventDefault(); setMemberPage(1); setAppliedSearch(memberSearch.trim()); }}>
            <input className="iv-admin-input" value={memberSearch} onChange={(event) => setMemberSearch(event.target.value)} placeholder={text.memberSearch} />
            <button type="submit" className="iv-admin-button green">{text.search}</button>
          </form>
          {loading && members.length === 0 ? <div className="iv-admin-empty">{text.loading}</div> : null}
          {!loading && members.length === 0 ? <div className="iv-admin-empty">{text.noMembers}</div> : null}
          {members.map((member) => {
            const rub = member.balances.find((balance) => balance.asset_code === "RUB");
            return (
              <button type="button" className="iv-admin-card iv-admin-member" key={member.id} onClick={() => void openMember(member.id)}>
                <span className="iv-admin-avatar">{(member.first_name?.[0] ?? "I").toUpperCase()}</span>
                <span className="iv-admin-membermain">
                  <span className="iv-admin-membername" style={{ display: "block" }}>{displayName(member)}</span>
                  <span className="iv-admin-membermeta" style={{ display: "block" }}>
                    IVF-{String(member.member_number ?? "0").padStart(6, "0")} {member.username ? `· @${member.username}` : ""}
                  </span>
                  <span className="iv-admin-membermeta" style={{ display: "block", marginTop: 5 }}>
                    RUB: {formatNumber(rub?.total_balance ?? "0", 2)} ₽
                  </span>
                </span>
                <span aria-hidden="true">›</span>
              </button>
            );
          })}
          <div className="iv-admin-pages">
            <button className="iv-admin-pagebtn" type="button" disabled={memberPage <= 1 || loading} onClick={() => setMemberPage((page) => Math.max(1, page - 1))}>{text.previous}</button>
            <span className="iv-admin-muted">{text.page} {memberPage} / {memberPageCount || 1}</span>
            <button className="iv-admin-pagebtn" type="button" disabled={memberPage >= memberPageCount || loading} onClick={() => setMemberPage((page) => Math.min(memberPageCount, page + 1))}>{text.next}</button>
          </div>
        </>
      )}

      {section === "members" && selectedMember && (
        <>
          <button type="button" className="iv-admin-back" onClick={() => setSelectedMember(null)}>← {text.members}</button>
          <div className="iv-admin-card">
            <div className="iv-admin-ref">IVF-{String(selectedMember.profile.member_number ?? "0").padStart(6, "0")}</div>
            <div className="iv-admin-amount" style={{ fontSize: 20 }}>{selectedMemberName}</div>
            <div className="iv-admin-muted">{selectedMember.profile.username ? `@${selectedMember.profile.username}` : "Telegram username —"}</div>
            <div className="iv-admin-divider" />
            <div className="iv-admin-section-title">{text.balance}</div>
            <div className="iv-admin-balancegrid">
              {selectedMember.balances.map((balance) => (
                <div className="iv-admin-balanceitem" key={balance.asset_code}>
                  <div className="iv-admin-row">
                    <strong>{balance.asset_code}</strong>
                    <strong>{formatNumber(balance.total_balance)} </strong>
                  </div>
                  <div className="iv-admin-balance">
                    <div className="iv-admin-balancebox"><small>{text.total}</small><strong>{formatNumber(balance.total_balance)}</strong></div>
                    <div className="iv-admin-balancebox"><small>{text.frozen}</small><strong>{formatNumber(balance.frozen_balance)}</strong></div>
                    <div className="iv-admin-balancebox"><small>{text.available}</small><strong>{formatNumber(balance.available_balance)}</strong></div>
                  </div>
                  {isOwner && (
                    <>
                      <button type="button" className="iv-admin-button full" onClick={() => { setAdjustmentAsset(balance.asset_code); setAdjustmentOpen(true); setErrorMessage(""); }}>＋ {text.adjust}</button>
                      <button type="button" className="iv-admin-button full" onClick={() => openFreezeReservation(balance.asset_code)}>＋ {text.freeze}</button>
                    </>
                  )}
                  <div className="iv-admin-reservations">
                    <div className="iv-admin-muted" style={{ fontWeight: 750 }}>{language === "ru" ? "Активные резервы" : "Active reservations"}</div>
                    {selectedMember.reservations.filter((reservation) => reservation.asset_code === balance.asset_code).length === 0 ? (
                      <div className="iv-admin-muted">{text.noReservations}</div>
                    ) : selectedMember.reservations.filter((reservation) => reservation.asset_code === balance.asset_code).map((reservation) => (
                      <div className="iv-admin-reservation" key={reservation.id}>
                        <div className="iv-admin-row">
                          <strong>{reservation.reservation_type === "investment" ? text.investmentReserve : text.withdrawalReserve}</strong>
                          <strong>{formatNumber(reservation.amount)} {reservation.asset_code}</strong>
                        </div>
                        <div className="iv-admin-muted">{reservation.is_manual ? text.manualReserve : text.systemReserve} · {formatDate(reservation.created_at, language)}</div>
                        {reservation.reason ? <div className="iv-admin-muted" style={{ marginTop: 4 }}>{reservation.reason}</div> : null}
                        {isOwner && reservation.is_manual ? (
                          <button type="button" className="iv-admin-link" style={{ marginTop: 7 }} onClick={() => openReleaseReservation(reservation)}>{text.release}</button>
                        ) : null}
                      </div>
                    ))}
                    {selectedMember.reservations.some((reservation) => reservation.asset_code === balance.asset_code && !reservation.is_manual) ? (
                      <div className="iv-admin-muted" style={{ marginTop: 5 }}>{text.reserveLockedHint}</div>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
            {!isOwner && <div className="iv-admin-muted" style={{ marginTop: 12 }}>{text.ownerOnly}</div>}
          </div>
        </>
      )}

      {section === "audit" && (
        <>
          <div className="iv-admin-toolbar">
            <h2 className="iv-admin-section-title">{text.audit}</h2>
            <button type="button" className="iv-admin-refresh" onClick={() => void loadAudit()} disabled={loading}>{text.refresh}</button>
          </div>
          {loading && auditEntries.length === 0 ? <div className="iv-admin-empty">{text.loading}</div> : null}
          {!loading && auditEntries.length === 0 ? <div className="iv-admin-empty">{text.noAudit}</div> : null}
          {auditEntries.map((entry) => {
            // Отдельно показываем события ручной заморозки и освобождения резервов.
            if (entry.event_type === "reservation") {
              const isFreeze = entry.operation === "freeze";
              const kind = entry.reservation_type === "investment" ? text.investmentReserve : text.withdrawalReserve;
              return (
                <article className="iv-admin-card" key={`reservation-${entry.id}`}>
                  <div className="iv-admin-row">
                    <span className="iv-admin-ref">{entry.asset_code} · {kind}</span>
                    <span className="iv-admin-status" style={{ color: isFreeze ? "#f1d27d" : "#b5f34d", borderColor: isFreeze ? "#806d36" : "#405b3a" }}>{isFreeze ? text.freeze : text.release}</span>
                  </div>
                  <div className="iv-admin-amount">{isFreeze ? "−" : "+"}{formatNumber(entry.amount)} {entry.asset_code}</div>
                  <div className="iv-admin-muted">{entry.reason}</div>
                  <div className="iv-admin-divider" />
                  <div className="iv-admin-auditmeta">
                    {text.admin}: {displayName(entry.admin)}<br />
                    {text.target}: {displayName(entry.target)}<br />
                    {formatDate(entry.created_at, language)}
                  </div>
                  <div className="iv-admin-balance">
                    <div className="iv-admin-balancebox"><small>{text.total}</small><strong>{formatNumber(entry.after_total_balance ?? "—")}</strong></div>
                    <div className="iv-admin-balancebox"><small>{text.frozen}</small><strong>{formatNumber(entry.after_frozen_balance ?? "—")}</strong></div>
                    <div className="iv-admin-balancebox"><small>{text.available}</small><strong>{formatNumber(entry.after_available_balance ?? "—")}</strong></div>
                  </div>
                </article>
              );
            }

            // Заявки на вывод берутся из wallet_transactions,
            // а ручные корректировки — из ivforge_admin_audit_log.
            if (entry.event_type === "withdrawal") {
              const statusColor = entry.status === "completed"
                ? "#b5f34d"
                : entry.status === "rejected"
                  ? "#efa0a0"
                  : entry.status === "pending"
                    ? "#f1d27d"
                    : "#aab4aa";
              const statusBorder = entry.status === "completed"
                ? "#405b3a"
                : entry.status === "rejected"
                  ? "#704343"
                  : entry.status === "pending"
                    ? "#806d36"
                    : "#465047";

              return (
                <article className="iv-admin-card" key={`withdrawal-${entry.id}`}>
                  <div className="iv-admin-row">
                    <span className="iv-admin-ref">{entry.reference_code ?? entry.id}</span>
                    <span className="iv-admin-status" style={{ color: statusColor, borderColor: statusBorder }}>
                      {entry.status ? statusLabel(entry.status, text) : (language === "ru" ? "Неизвестный статус" : "Unknown status")}
                    </span>
                  </div>
                  <div className="iv-admin-amount">−{formatNumber(entry.amount, 2)} ₽</div>
                  <div className="iv-admin-muted">
                    {language === "ru" ? "Вывод RUB" : "RUB withdrawal"} · {methodLabel(entry.method ?? "", text)}
                  </div>
                  <div className="iv-admin-divider" />
                  <div className="iv-admin-auditmeta">
                    {text.target}: {displayName(entry.target)}<br />
                    {text.admin}: {entry.admin ? displayName(entry.admin) : (language === "ru" ? "Ожидает решения" : "Awaiting decision")}<br />
                    {language === "ru" ? "Создана" : "Created"}: {formatDate(entry.created_at, language)}
                    {entry.processed_at ? <><br />{language === "ru" ? "Обработана" : "Processed"}: {formatDate(entry.processed_at, language)}</> : null}
                  </div>
                  {entry.status === "rejected" && entry.reason ? (
                    <div className="iv-admin-details">
                      <div className="iv-admin-muted">{language === "ru" ? "Причина отклонения" : "Rejection reason"}</div>
                      <strong style={{ fontSize: 12, overflowWrap: "anywhere" }}>{entry.reason}</strong>
                    </div>
                  ) : null}
                </article>
              );
            }

            const isCredit = entry.operation === "credit";
            return (
              <article className="iv-admin-card" key={`adjustment-${entry.id}`}>
                <div className="iv-admin-row">
                  <span className="iv-admin-ref">{entry.asset_code}</span>
                  <span className="iv-admin-status" style={{ color: isCredit ? "#b5f34d" : "#efa0a0", borderColor: isCredit ? "#405b3a" : "#704343" }}>
                    {isCredit ? text.credit : text.debit}
                  </span>
                </div>
                <div className="iv-admin-amount">{isCredit ? "+" : "−"}{formatNumber(entry.amount)} {entry.asset_code}</div>
                <div className="iv-admin-muted">{entry.reason}</div>
                <div className="iv-admin-divider" />
                <div className="iv-admin-auditmeta">
                  {text.admin}: {displayName(entry.admin)}<br />
                  {text.target}: {displayName(entry.target)}<br />
                  {formatDate(entry.created_at, language)}
                </div>
                <div className="iv-admin-balance">
                  <div className="iv-admin-balancebox"><small>{text.before}</small><strong>{formatNumber(entry.before_total_balance ?? "—")}</strong></div>
                  <div className="iv-admin-balancebox"><small>{text.after}</small><strong>{formatNumber(entry.after_total_balance ?? "—")}</strong></div>
                  <div className="iv-admin-balancebox"><small>{text.available}</small><strong>{formatNumber(entry.after_available_balance ?? "—")}</strong></div>
                </div>
              </article>
            );
          })}
        </>
      )}

      {section === "database" && (
        <>
          <div className="iv-admin-toolbar">
            <h2 className="iv-admin-section-title">{text.databaseTitle}</h2>
            <button type="button" className="iv-admin-refresh" onClick={() => void loadDatabase()} disabled={loading}>{text.refresh}</button>
          </div>

          <div className="iv-admin-db-controls">
            <select
              className="iv-admin-select wide"
              value={databaseTableKey}
              onChange={(event) => {
                setDatabaseTableKey(event.target.value as WalletAdminTableKey);
                setDatabasePage(1);
                setDatabaseSearch("");
                setAppliedDatabaseSearch("");
                setDatabaseSortColumn("");
                setDatabaseSortDirection("desc");
              }}
              aria-label={text.databaseSelect}
            >
              {databaseTables.map((table) => (
                <option key={table.key} value={table.key}>{table.label} · {table.key}</option>
              ))}
            </select>

            <form className="iv-admin-search wide" onSubmit={(event) => {
              event.preventDefault();
              setDatabasePage(1);
              setAppliedDatabaseSearch(databaseSearch.trim());
            }}>
              <input
                className="iv-admin-input"
                value={databaseSearch}
                onChange={(event) => setDatabaseSearch(event.target.value)}
                placeholder={text.databaseSearch}
                maxLength={80}
              />
              <button type="submit" className="iv-admin-button green">{text.search}</button>
            </form>

            <select
              className="iv-admin-select"
              value={databaseSortColumn}
              onChange={(event) => { setDatabaseSortColumn(event.target.value); setDatabasePage(1); }}
              aria-label={text.databaseSort}
            >
              <option value="">{text.databaseSort}</option>
              {databaseColumns.map((column) => (
                <option key={column.name} value={column.name}>{column.label}</option>
              ))}
            </select>
            <select
              className="iv-admin-select"
              value={databaseSortDirection}
              onChange={(event) => { setDatabaseSortDirection(event.target.value as "asc" | "desc"); setDatabasePage(1); }}
              aria-label={text.databaseAscending}
            >
              <option value="asc">{text.databaseAscending}</option>
              <option value="desc">{text.databaseDescending}</option>
            </select>
          </div>

          <div className="iv-admin-db-info">
            <span className="iv-admin-count">{text.databaseRecords}: {databaseTotal.toLocaleString(language === "ru" ? "ru-RU" : "en-GB")}</span>
            <span className="iv-admin-muted">{text.databaseAuto}</span>
            {databaseFetchedAt ? <span className="iv-admin-muted">{text.databaseUpdated}: {formatDate(databaseFetchedAt, language)}</span> : null}
          </div>

          <p className="iv-admin-db-note">{text.databaseReadOnly}</p>

          {databaseHiddenColumns.length > 0 && (
            <div className="iv-admin-db-hidden">
              <strong>{text.databaseHidden}</strong>
              {databaseHiddenColumns.map((column) => (
                <p key={column.name}><b>{column.name}</b> — {column.reason}</p>
              ))}
            </div>
          )}

          {loading && databaseRows.length === 0 ? <div className="iv-admin-empty">{text.loading}</div> : null}
          {!loading && databaseRows.length === 0 ? <div className="iv-admin-empty">{text.databaseNoRows}</div> : null}

          {databaseRows.map((row, index) => {
            const keyValue = row.id ?? row.profile_id ?? `${databaseTableKey}-${index}`;
            return (
              <article className="iv-admin-db-row" key={String(keyValue)}>
                <div className="iv-admin-db-rowhead">
                  <span className="iv-admin-db-index">{databaseTableKey} · #{(databasePage - 1) * 25 + index + 1}</span>
                  <span className="iv-admin-muted">{String(keyValue)}</span>
                </div>
                <div className="iv-admin-db-grid">
                  {databaseColumns.map((column) => (
                    <div className="iv-admin-db-cell" key={column.name}>
                      <span>{column.label}<br /><small>{column.name}</small></span>
                      <strong>{formatDatabaseValue(row[column.name])}</strong>
                    </div>
                  ))}
                </div>
              </article>
            );
          })}

          <div className="iv-admin-pages">
            <button className="iv-admin-pagebtn" type="button" disabled={databasePage <= 1 || loading} onClick={() => setDatabasePage((page) => Math.max(1, page - 1))}>{text.previous}</button>
            <span className="iv-admin-muted">{text.page} {databasePage} / {databasePageCount}</span>
            <button className="iv-admin-pagebtn" type="button" disabled={databasePage >= databasePageCount || loading} onClick={() => setDatabasePage((page) => Math.min(databasePageCount, page + 1))}>{text.next}</button>
          </div>
        </>
      )}

      {decisionRequest && (
        <div className="iv-admin-modalback" role="presentation">
          <div className="iv-admin-modal" role="dialog" aria-modal="true" aria-labelledby="iv-admin-decision-title">
            <h3 id="iv-admin-decision-title">{decision === "approve" ? text.confirmApprove : text.confirmReject}</h3>
            <p className="iv-admin-muted">{decisionRequest.reference_code} · {withdrawalAmountLabel(decisionRequest)}</p>
            {decisionRequest.method === "crypto" ? (
              <div className="iv-admin-details" style={{ marginTop: 10 }}>
                <div className="iv-admin-detailrow"><span>{text.network}</span><strong>{networkLabel(decisionRequest.network)}</strong></div>
                <div className="iv-admin-detailrow"><span>{text.walletAddress}</span><strong style={{ overflowWrap: "anywhere", textAlign: "right" }}>{decisionRequest.recipient?.wallet_address ?? "—"}</strong></div>
              </div>
            ) : null}
            {decision === "reject" && (
              <>
                <label className="iv-admin-label">{text.rejectReason}</label>
                <textarea className="iv-admin-textarea" value={rejectionReason} onChange={(event) => setRejectionReason(event.target.value)} placeholder={text.rejectPlaceholder} maxLength={500} />
              </>
            )}
            <div className="iv-admin-modalfoot">
              <button type="button" className="iv-admin-button" onClick={() => setDecisionRequest(null)} disabled={!!busyId}>{text.cancel}</button>
              <button type="button" className={`iv-admin-button ${decision === "approve" ? "green" : "red"}`} onClick={() => void submitDecision()} disabled={!!busyId || (decision === "reject" && rejectionReason.trim().length < 3)}>
                {busyId ? text.loading : text.confirm}
              </button>
            </div>
          </div>
        </div>
      )}

      {reservationOpen && selectedMember && (
        <div className="iv-admin-modalback" role="presentation">
          <div className="iv-admin-modal" role="dialog" aria-modal="true" aria-labelledby="iv-admin-reservation-title">
            <h3 id="iv-admin-reservation-title">{reservationMode === "freeze" ? text.freeze : text.release} · {text.reservationTitle}</h3>
            <p className="iv-admin-muted">{selectedMemberName}</p>
            <label className="iv-admin-label">{text.asset}</label>
            <select className="iv-admin-select" value={reservationAsset} onChange={(event) => setReservationAsset(event.target.value as WalletAssetCode)} disabled={reservationMode === "release"}>
              {ASSETS.map((asset) => <option value={asset.code} key={asset.code}>{asset.code} · {asset.label}</option>)}
            </select>
            <label className="iv-admin-label">{text.reservationType}</label>
            <select className="iv-admin-select" value={reservationType} onChange={(event) => setReservationType(event.target.value as WalletAdminReservationType)} disabled={reservationMode === "release"}>
              <option value="withdrawal">{text.withdrawalReserve}</option>
              <option value="investment">{text.investmentReserve}</option>
            </select>
            {reservationMode === "freeze" ? (
              <>
                <label className="iv-admin-label">{text.reserveAmount}</label>
                <input className="iv-admin-input" inputMode="decimal" value={reservationAmount} onChange={(event) => setReservationAmount(event.target.value)} placeholder="0.00" />
              </>
            ) : (
              <div className="iv-admin-details">
                <div className="iv-admin-detailrow"><span>{text.reserveAmount}</span><strong>{formatNumber(reservationTarget?.amount ?? reservationAmount)} {reservationAsset}</strong></div>
                <div className="iv-admin-detailrow"><span>{language === "ru" ? "Резерв" : "Reservation"}</span><strong>{reservationTarget?.id ?? "—"}</strong></div>
              </div>
            )}
            <label className="iv-admin-label">{text.reserveReason}</label>
            <textarea className="iv-admin-textarea" value={reservationReason} onChange={(event) => setReservationReason(event.target.value)} placeholder={text.reserveReasonPlaceholder} maxLength={500} />
            {reservationMode === "release" ? <p className="iv-admin-muted">{text.manualReserve}. {text.reserveLockedHint}</p> : null}
            <div className="iv-admin-modalfoot">
              <button type="button" className="iv-admin-button" onClick={() => setReservationOpen(false)} disabled={!!busyId}>{text.cancel}</button>
              <button type="button" className={`iv-admin-button ${reservationMode === "freeze" ? "green" : "red"}`} onClick={() => void submitReservation()} disabled={!!busyId || reservationReason.trim().length < 3 || (reservationMode === "freeze" && reservationAmount.trim().length === 0)}>
                {busyId ? text.loading : text.confirm}
              </button>
            </div>
          </div>
        </div>
      )}

      {adjustmentOpen && selectedMember && (
        <div className="iv-admin-modalback" role="presentation">
          <div className="iv-admin-modal" role="dialog" aria-modal="true" aria-labelledby="iv-admin-adjust-title">
            <h3 id="iv-admin-adjust-title">{text.adjust}</h3>
            <p className="iv-admin-muted">{selectedMemberName}</p>
            <div className="iv-admin-actions">
              <button type="button" className={`iv-admin-button ${adjustmentOperation === "credit" ? "green" : ""}`} onClick={() => setAdjustmentOperation("credit")}>{text.credit}</button>
              <button type="button" className={`iv-admin-button ${adjustmentOperation === "debit" ? "red" : ""}`} onClick={() => setAdjustmentOperation("debit")}>{text.debit}</button>
            </div>
            <label className="iv-admin-label">{text.asset}</label>
            <select className="iv-admin-select" value={adjustmentAsset} onChange={(event) => setAdjustmentAsset(event.target.value as WalletAssetCode)}>
              {ASSETS.map((asset) => <option value={asset.code} key={asset.code}>{asset.code} · {asset.label}</option>)}
            </select>
            <label className="iv-admin-label">{text.amount}</label>
            <input className="iv-admin-input" inputMode="decimal" value={adjustmentAmount} onChange={(event) => setAdjustmentAmount(event.target.value)} placeholder="0.00" />
            <label className="iv-admin-label">{text.reason}</label>
            <textarea className="iv-admin-textarea" value={adjustmentReason} onChange={(event) => setAdjustmentReason(event.target.value)} placeholder={text.reasonPlaceholder} maxLength={500} />
            <p className="iv-admin-muted">{text.frozenWarning}</p>
            <div className="iv-admin-modalfoot">
              <button type="button" className="iv-admin-button" onClick={() => setAdjustmentOpen(false)} disabled={!!busyId}>{text.cancel}</button>
              <button type="button" className="iv-admin-button green" onClick={() => void submitAdjustment()} disabled={!!busyId || adjustmentAmount.trim().length === 0 || adjustmentReason.trim().length < 3}>
                {busyId ? text.loading : text.confirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
