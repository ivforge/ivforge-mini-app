import { useEffect, useMemo, useState } from "react";
import {
  adjustWalletAdminBalance,
  createWalletOperationKey,
  getWalletAdminAuditLog,
  getWalletAdminMember,
  getWalletAdminMembers,
  getWalletAdminPendingWithdrawals,
  processWalletAdminWithdrawal,
  type WalletAdminAuditEntry,
  type WalletAdminMember,
  type WalletAdminMemberDetail,
  type WalletAdminPendingWithdrawal,
  type WalletAdminRole,
  type WalletAssetCode,
} from "../walletApi";

// ============================================================
// IVFORGE — АДМИНИСТРАТИВНАЯ ПАНЕЛЬ
// Просмотр заявок, управление участниками и балансами,
// журнал ручных корректировок.
// ============================================================

type Language = "ru" | "en";
type AdminSection = "requests" | "members" | "audit";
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
    members: "Участники",
    audit: "Журнал",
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
    ownerOnly: "Ручное изменение балансов доступно только владельцу IVFORGE.",
    frozenWarning: "Замороженные средства нельзя изменять вручную.",
    emptySearch: "Введите запрос для поиска участников.",
  },
  en: {
    title: "ADMINISTRATION",
    subtitle: "IVFORGE Control Center",
    back: "Back",
    requests: "Requests",
    members: "Members",
    audit: "Audit log",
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
    ownerOnly: "Manual balance adjustments are available to the IVFORGE owner only.",
    frozenWarning: "Frozen funds cannot be changed manually.",
    emptySearch: "Enter a search term to find members.",
  },
};

function formatNumber(value: string | number, maximumFractionDigits = 8): string {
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
  return method.toUpperCase();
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

  const isOwner = role === "owner";
  const selectedMemberName = useMemo(
    () => displayName(selectedMember?.profile),
    [selectedMember],
  );

  async function loadRequests() {
    setLoading(true);
    setErrorMessage("");
    try {
      const result = await getWalletAdminPendingWithdrawals(sessionToken, 100);
      setRequests(result.requests);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : text.error);
    } finally {
      setLoading(false);
    }
  }

  async function loadMembers(page = memberPage, search = appliedSearch) {
    setLoading(true);
    setErrorMessage("");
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
      setErrorMessage(error instanceof Error ? error.message : text.error);
    } finally {
      setLoading(false);
    }
  }

  async function loadAudit() {
    setLoading(true);
    setErrorMessage("");
    try {
      const result = await getWalletAdminAuditLog(sessionToken, 50);
      setAuditEntries(result.entries);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : text.error);
    } finally {
      setLoading(false);
    }
  }

  async function refreshCurrentSection() {
    if (section === "requests") await loadRequests();
    if (section === "members") await loadMembers();
    if (section === "audit") await loadAudit();
  }

  useEffect(() => {
    void refreshCurrentSection();
    // Запрос выполняется при переключении раздела и изменении страницы.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section, memberPage, appliedSearch, sessionToken]);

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

  const styles = `
    .iv-admin{color:#eef2ed;width:100%;max-width:760px;margin:0 auto;padding:4px 0 28px;font-family:inherit}
    .iv-admin *{box-sizing:border-box}
    .iv-admin-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:4px 0 18px}
    .iv-admin-title{font-size:19px;font-weight:800;letter-spacing:.08em;margin:0}
    .iv-admin-subtitle{font-size:12px;color:#8f9a90;margin-top:5px}
    .iv-admin-role{border:1px solid #536a3e;background:#18231a;color:#b5f34d;border-radius:999px;padding:7px 10px;font-size:10px;font-weight:800;letter-spacing:.08em;white-space:nowrap}
    .iv-admin-back,.iv-admin-refresh,.iv-admin-tab,.iv-admin-button,.iv-admin-pagebtn{border:1px solid #333c34;background:#151916;color:#e8eee8;border-radius:12px;padding:10px 12px;font-weight:650;font-size:13px;cursor:pointer}
    .iv-admin-back{margin-bottom:14px}
    .iv-admin-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin-bottom:16px}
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
    .iv-admin-auditmeta{font-size:11px;color:#9aa59b;line-height:1.55}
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
        <button type="button" className={`iv-admin-tab ${section === "members" ? "active" : ""}`} onClick={() => { setSection("members"); setSelectedMember(null); setErrorMessage(""); }}>
          {text.members}
        </button>
        <button type="button" className={`iv-admin-tab ${section === "audit" ? "active" : ""}`} onClick={() => { setSection("audit"); setSelectedMember(null); setErrorMessage(""); }}>
          {text.audit}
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
                <div className="iv-admin-amount">−{formatNumber(request.amount, 2)} ₽</div>
                <div className="iv-admin-name">{requesterName}</div>
                <div className="iv-admin-muted">
                  {methodLabel(request.method, text)} · {formatDate(request.created_at, language)}
                </div>
                <button type="button" className="iv-admin-link" style={{ marginTop: 12 }} onClick={() => setExpandedRequest(expanded ? null : request.id)}>
                  {expanded ? text.hideDetails : text.showDetails} {expanded ? "↑" : "↓"}
                </button>
                {expanded && (
                  <div className="iv-admin-details">
                    {Object.entries(recipient).map(([key, value]) => (
                      <div className="iv-admin-detailrow" key={key}>
                        <span>{key.replaceAll("_", " ")}</span>
                        <strong>{value}</strong>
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
                  {isOwner && <button type="button" className="iv-admin-button full" onClick={() => { setAdjustmentAsset(balance.asset_code); setAdjustmentOpen(true); setErrorMessage(""); }}>＋ {text.adjust}</button>}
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
          {auditEntries.map((entry) => (
            <article className="iv-admin-card" key={entry.id}>
              <div className="iv-admin-row">
                <span className="iv-admin-ref">{entry.asset_code}</span>
                <span className={`iv-admin-status`} style={{ color: entry.operation === "credit" ? "#b5f34d" : "#efa0a0", borderColor: entry.operation === "credit" ? "#405b3a" : "#704343" }}>
                  {entry.operation === "credit" ? text.credit : text.debit}
                </span>
              </div>
              <div className="iv-admin-amount">{entry.operation === "credit" ? "+" : "−"}{formatNumber(entry.amount)} {entry.asset_code}</div>
              <div className="iv-admin-muted">{entry.reason}</div>
              <div className="iv-admin-divider" />
              <div className="iv-admin-auditmeta">
                {text.admin}: {displayName(entry.admin)}<br />
                {text.target}: {displayName(entry.target)}<br />
                {formatDate(entry.created_at, language)}
              </div>
              <div className="iv-admin-balance">
                <div className="iv-admin-balancebox"><small>{text.before}</small><strong>{formatNumber(entry.before_total_balance)}</strong></div>
                <div className="iv-admin-balancebox"><small>{text.after}</small><strong>{formatNumber(entry.after_total_balance)}</strong></div>
                <div className="iv-admin-balancebox"><small>{text.available}</small><strong>{formatNumber(entry.after_available_balance)}</strong></div>
              </div>
            </article>
          ))}
        </>
      )}

      {decisionRequest && (
        <div className="iv-admin-modalback" role="presentation">
          <div className="iv-admin-modal" role="dialog" aria-modal="true" aria-labelledby="iv-admin-decision-title">
            <h3 id="iv-admin-decision-title">{decision === "approve" ? text.confirmApprove : text.confirmReject}</h3>
            <p className="iv-admin-muted">{decisionRequest.reference_code} · {formatNumber(decisionRequest.amount, 2)} ₽</p>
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
