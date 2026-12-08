import { useCallback, useEffect, useMemo, useState } from "react";
import {
  getInvestmentAdminRequests,
  transitionInvestmentAdminRequest,
  confirmInvestmentAdminPayment,
  getInvestmentAdminPayouts,
  confirmInvestmentAdminPayout,
  type InvestmentAdminRequest,
  type InvestmentAdminPayout,
} from "../investmentsApi";

type Language = "ru" | "en";
type FilterStatus = "all" | "submitted" | "contacted" | "awaiting_payment" | "opened" | "rejected" | "cancelled";

const STATUS_LABELS: Record<FilterStatus, { ru: string; en: string }> = {
  all: { ru: "Все", en: "All" },
  submitted: { ru: "Новые", en: "New" },
  contacted: { ru: "Связались", en: "Contacted" },
  awaiting_payment: { ru: "Ожидают оплаты", en: "Awaiting payment" },
  opened: { ru: "Вклад открыт", en: "Opened" },
  rejected: { ru: "Отклонены", en: "Rejected" },
  cancelled: { ru: "Отменены", en: "Cancelled" },
};

const STATUS_COLOR: Record<string, string> = {
  submitted: "#e7bd60",
  contacted: "#8bb7e8",
  awaiting_payment: "#e7bd60",
  opened: "#b5f34d",
  rejected: "#e58c8c",
  cancelled: "#929b92",
};

const ru = {
  title: "Инвестиции",
  applicationsTab: "Заявки",
  payoutsTab: "Выплаты",
  applicationsCount: "Активные вклады",
  openInvestmentsCount: "Активные вклады",
  pendingCount: "Ожидают",
  paidCount: "Выплачено",
  payoutFilterAll: "Все",
  payoutFilterPending: "Ожидают",
  payoutFilterPaid: "Выплачены",
  payoutDetails: "Подробности",
  payoutHide: "Свернуть",
  refresh: "Обновить",
  search: "Поиск по номеру, имени или Telegram",
  empty: "Заявок с таким статусом пока нет",
  loading: "Загружаем заявки…",
  details: "Подробности",
  hide: "Свернуть",
  date: "Дата подачи",
  member: "Участник",
  product: "Продукт",
  amount: "Сумма",
  term: "Срок",
  rate: "Ставка",
  payout: "Режим выплат",
  funding: "Способ внесения",
  memberNo: "Номер участника",
  telegram: "Telegram",
  contact: "Отметить: связались",
  payment: "Отправить инструкции по оплате",
  reject: "Отклонить заявку",
  paymentLabel: "Инструкции по оплате для пользователя",
  notesLabel: "Внутренний комментарий (необязательно)",
  rejectLabel: "Причина отклонения",
  confirmPayment: "Подтвердить поступление и открыть вклад",
  receivedAmount: "Фактически полученная сумма",
  evidenceReference: "Номер операции / документа",
  confirmationNote: "Комментарий о проверке поступления",
  evidenceHint: "Обязательно: укажите номер банковской операции, чека или документа (не менее 3 символов).",
  confirmationHint: "Обязательно: кратко опишите, как проверено фактическое поступление средств (не менее 3 символов).",
  confirmWarning: "Подтверждайте только после фактической проверки поступления денег. Сумма должна совпадать с заявкой.",
  confirmSuccess: "Поступление подтверждено, вклад открыт",
  payoutsTitle: "График инвестиционных выплат",
  payoutsLoading: "Загружаем выплаты…",
  payoutsEmpty: "Выплат пока нет",
  payoutDate: "Дата выплаты",
  payoutType: "Тип выплаты",
  payoutUser: "Пользователь",
  payoutInvestment: "Вклад",
  payoutIncome: "Доход",
  payoutPrincipal: "Основной капитал",
  payoutTotal: "К зачислению",
  payoutPending: "Не выплачено",
  payoutPaid: "Выплачено",
  payoutConfirm: "Подтвердить выплату",
  payoutConfirmTitle: "Подтверждение фактической выплаты",
  payoutConfirmWarning: "Подтверждайте только после фактического перечисления денег на внутренний баланс IVFORGE.",
  payoutConfirmNote: "Комментарий к выплате",
  payoutConfirmHint: "Укажите основание или краткую заметку (не менее 3 символов).",
  payoutConfirmSuccess: "Выплата зачислена на доступный баланс пользователя",
  payoutMonthly: "Ежемесячный доход",
  payoutMaturity: "Возврат капитала и доход",
  payoutRefresh: "Обновить выплаты",
  save: "Сохранить",
  cancel: "Отмена",
  success: "Статус заявки обновлён",
  error: "Не удалось выполнить действие",
  required: "Заполните обязательное поле",
  submitted: "Новая заявка",
  contacted: "Связались",
  awaiting_payment: "Ожидает оплаты",
  opened: "Вклад открыт",
  rejected: "Отклонена",
  cancelled: "Отменена",
  monthly: "Ежемесячно",
  at_end: "В конце срока",
  daily: "Ежедневно",
  cash: "Наличными",
  transfer: "Перевод",
  other: "Другой способ",
};
const en = {
  title: "Investments",
  applicationsTab: "Applications",
  payoutsTab: "Payouts",
  applicationsCount: "Active investments",
  openInvestmentsCount: "Active investments",
  pendingCount: "Pending",
  paidCount: "Paid",
  payoutFilterAll: "All",
  payoutFilterPending: "Pending",
  payoutFilterPaid: "Paid",
  payoutDetails: "Details",
  payoutHide: "Hide",
  refresh: "Refresh",
  search: "Search by reference, name or Telegram",
  empty: "No applications for this status",
  loading: "Loading applications…",
  details: "Details",
  hide: "Hide",
  date: "Submitted",
  member: "Member",
  product: "Product",
  amount: "Amount",
  term: "Term",
  rate: "Rate",
  payout: "Payout mode",
  funding: "Funding method",
  memberNo: "Member number",
  telegram: "Telegram",
  contact: "Mark as contacted",
  payment: "Send payment instructions",
  reject: "Reject application",
  paymentLabel: "Payment instructions for user",
  notesLabel: "Internal note (optional)",
  rejectLabel: "Rejection reason",
  confirmPayment: "Confirm receipt and open investment",
  receivedAmount: "Actually received amount",
  evidenceReference: "Transaction / document reference",
  confirmationNote: "Note about payment verification",
  evidenceHint: "Required: enter the bank transaction, receipt or document reference (at least 3 characters).",
  confirmationHint: "Required: briefly describe how the actual receipt of funds was verified (at least 3 characters).",
  confirmWarning: "Confirm only after verifying that the funds were actually received. The amount must match the application.",
  confirmSuccess: "Payment confirmed and investment opened",
  payoutsTitle: "Investment payout schedule",
  payoutsLoading: "Loading payouts…",
  payoutsEmpty: "No payouts found",
  payoutDate: "Payout date",
  payoutType: "Payout type",
  payoutUser: "User",
  payoutInvestment: "Investment",
  payoutIncome: "Income",
  payoutPrincipal: "Principal",
  payoutTotal: "To credit",
  payoutPending: "Unpaid",
  payoutPaid: "Paid",
  payoutConfirm: "Confirm payout",
  payoutConfirmTitle: "Confirm actual payout",
  payoutConfirmWarning: "Confirm only after the funds have actually been credited to the user's IVFORGE internal balance.",
  payoutConfirmNote: "Payout note",
  payoutConfirmHint: "Enter a reason or short note (at least 3 characters).",
  payoutConfirmSuccess: "Payout credited to the user's available balance",
  payoutMonthly: "Monthly income",
  payoutMaturity: "Principal and income at maturity",
  payoutRefresh: "Refresh payouts",
  save: "Save",
  cancel: "Cancel",
  success: "Application status updated",
  error: "Action failed",
  required: "Complete the required field",
  submitted: "New application",
  contacted: "Contacted",
  awaiting_payment: "Awaiting payment",
  opened: "Investment opened",
  rejected: "Rejected",
  cancelled: "Cancelled",
  monthly: "Monthly",
  at_end: "At maturity",
  daily: "Daily",
  cash: "Cash",
  transfer: "Transfer",
  other: "Other",
};

type ActionMode = "contacted" | "awaiting_payment" | "rejected" | "confirm_payment" | null;

function dateLabel(value: string, language: Language) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(language === "ru" ? "ru-RU" : "en-GB", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  }).format(date);
}

function amountLabel(value: string, asset: string, language: Language) {
  const number = Number(value);
  return `${Number.isFinite(number) ? number.toLocaleString(language === "ru" ? "ru-RU" : "en-GB", { maximumFractionDigits: 8 }) : value} ${asset}`;
}

export default function InvestmentAdminSection({ sessionToken, language }: { sessionToken: string; language: Language }) {
  const t = language === "ru" ? ru : en;
  const [requests, setRequests] = useState<InvestmentAdminRequest[]>([]);
  const [filter, setFilter] = useState<FilterStatus>("all");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [actionRequest, setActionRequest] = useState<InvestmentAdminRequest | null>(null);
  const [actionMode, setActionMode] = useState<ActionMode>(null);
  const [paymentInstructions, setPaymentInstructions] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [receivedAmount, setReceivedAmount] = useState("");
  const [evidenceReference, setEvidenceReference] = useState("");
  const [confirmationNote, setConfirmationNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [payouts, setPayouts] = useState<InvestmentAdminPayout[]>([]);
  const [payoutsLoading, setPayoutsLoading] = useState(true);
  const [selectedPayout, setSelectedPayout] = useState<InvestmentAdminPayout | null>(null);
  const [payoutConfirmationNote, setPayoutConfirmationNote] = useState("");
  const [activeSection, setActiveSection] = useState<"applications" | "payouts">("applications");
  const [payoutFilter, setPayoutFilter] = useState<"all" | "pending" | "paid">("pending");
  const [expandedPayout, setExpandedPayout] = useState<string | null>(null);

  const loadPayouts = useCallback(async () => {
    setPayoutsLoading(true);
    try {
      const result = await getInvestmentAdminPayouts(sessionToken, { page: 1, pageSize: 100, status: "all" });
      setPayouts(result.payouts);
    } catch (e) {
      setError(e instanceof Error ? e.message : t.error);
    } finally {
      setPayoutsLoading(false);
    }
  }, [sessionToken, t.error]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getInvestmentAdminRequests(sessionToken, { page: 1, pageSize: 100, status: filter });
      setRequests(result.requests);
    } catch (e) {
      setError(e instanceof Error ? e.message : t.error);
    } finally {
      setLoading(false);
    }
  }, [sessionToken, filter, t.error]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => { void loadPayouts(); }, [loadPayouts]);

  const openInvestmentCount = useMemo(() => requests.filter((request) => request.status === "opened").length, [requests]);
  const pendingPayoutCount = useMemo(() => payouts.filter((payout) => payout.status !== "paid").length, [payouts]);
  const paidPayoutCount = useMemo(() => payouts.filter((payout) => payout.status === "paid").length, [payouts]);
  const visiblePayouts = useMemo(() => payouts.filter((payout) => {
    if (payoutFilter === "pending") return payout.status !== "paid";
    if (payoutFilter === "paid") return payout.status === "paid";
    return true;
  }), [payouts, payoutFilter]);

  const visibleRequests = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return requests;
    return requests.filter((request) => {
      const requester = request.requester;
      return [
        request.reference_code,
        request.product_name_snapshot,
        request.asset_code,
        requester?.name,
        requester?.username,
        requester?.telegram_id,
        requester?.member_number,
      ].some((value) => String(value ?? "").toLowerCase().includes(query));
    });
  }, [requests, search]);

  function openAction(request: InvestmentAdminRequest, mode: Exclude<ActionMode, null>) {
    setActionRequest(request);
    setActionMode(mode);
    setPaymentInstructions("");
    setAdminNotes("");
    setRejectionReason("");
    setReceivedAmount(request.requested_amount);
    setEvidenceReference("");
    setConfirmationNote("");
    setError("");
  }

  async function submitAction() {
    if (!actionRequest || !actionMode || actionMode === "confirm_payment") return;
    if (actionMode === "awaiting_payment" && paymentInstructions.trim().length < 3) {
      setError(t.required);
      return;
    }
    if (actionMode === "rejected" && rejectionReason.trim().length < 3) {
      setError(t.required);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await transitionInvestmentAdminRequest(sessionToken, {
        requestId: actionRequest.id,
        newStatus: actionMode,
        paymentInstructions: actionMode === "awaiting_payment" ? paymentInstructions.trim() : null,
        adminNotes: adminNotes.trim() || null,
        rejectionReason: actionMode === "rejected" ? rejectionReason.trim() : null,
      });
      setSuccess(t.success);
      setActionRequest(null);
      setActionMode(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : t.error);
    } finally {
      setBusy(false);
    }
  }

  async function submitPaymentConfirmation() {
    if (!actionRequest || actionMode !== "confirm_payment") return;

    const amount = receivedAmount.trim();
    if (!/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(amount) || Number(amount) <= 0) {
      setError(t.required);
      return;
    }
    if (evidenceReference.trim().length < 3 || confirmationNote.trim().length < 3) {
      setError(t.required);
      return;
    }

    setBusy(true);
    setError("");
    try {
      await confirmInvestmentAdminPayment(sessionToken, {
        requestId: actionRequest.id,
        receivedAmount: amount,
        evidenceReference: evidenceReference.trim(),
        confirmationNote: confirmationNote.trim(),
      });
      setSuccess(t.confirmSuccess);
      setActionRequest(null);
      setActionMode(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : t.error);
    } finally {
      setBusy(false);
    }
  }

  async function submitPayoutConfirmation() {
    if (!selectedPayout) return;
    if (payoutConfirmationNote.trim().length < 3) {
      setError(t.required);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await confirmInvestmentAdminPayout(sessionToken, {
        payoutId: selectedPayout.id,
        confirmationNote: payoutConfirmationNote.trim(),
      });
      setSuccess(t.payoutConfirmSuccess);
      setSelectedPayout(null);
      setPayoutConfirmationNote("");
      await loadPayouts();
    } catch (e) {
      setError(e instanceof Error ? e.message : t.error);
    } finally {
      setBusy(false);
    }
  }

  const styles = `
    .iv-invest-admin{color:#eef2ed;width:100%;display:grid;gap:12px}
    .iv-invest-admin *{box-sizing:border-box}
    .iv-invest-admin-head{display:flex;justify-content:space-between;align-items:center;gap:10px}
    .iv-invest-admin-title{font-size:15px;font-weight:800;margin:0}
    .iv-invest-admin-muted{font-size:11px;color:#929d93;line-height:1.45}
    .iv-invest-admin-btn,.iv-invest-admin-filter{border:1px solid #333c34;background:#151916;color:#e8eee8;border-radius:10px;padding:9px 11px;font-size:11px;font-weight:700}
    .iv-invest-admin-filters{display:flex;gap:6px;overflow-x:auto;padding-bottom:3px}
    .iv-invest-admin-filter{white-space:nowrap;color:#aab4aa}
    .iv-invest-admin-filter.active{border-color:#a6e94a;color:#c5f76c;background:#182119}
    .iv-invest-admin-search,.iv-invest-admin-textarea{width:100%;background:#0d110e;border:1px solid #364137;border-radius:11px;padding:11px;color:#f0f3ef;font:inherit;font-size:12px}
    .iv-invest-admin-card{background:#111512;border:1px solid #303a31;border-radius:15px;padding:13px;display:grid;gap:9px}
    .iv-invest-admin-top{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
    .iv-invest-admin-ref{color:#b5f34d;font-size:10px;font-weight:800;overflow-wrap:anywhere}
    .iv-invest-admin-status{border-radius:999px;padding:5px 8px;font-size:9px;font-weight:800;border:1px solid currentColor;white-space:nowrap}
    .iv-invest-admin-amount{font-size:21px;font-weight:850}
    .iv-invest-admin-actions{display:flex;gap:7px;flex-wrap:wrap}
    .iv-invest-admin-actions button{flex:1;min-width:120px}
    .iv-invest-admin-btn.primary{background:#b5f34d;color:#10150d;border-color:#b5f34d}
    .iv-invest-admin-btn.danger{border-color:#754444;color:#f09a9a}
    .iv-invest-admin-details{border-top:1px solid #29312b;padding-top:10px;display:grid;gap:8px}
    .iv-invest-admin-row{display:flex;justify-content:space-between;gap:12px;font-size:11px}
    .iv-invest-admin-row span{color:#89958b}
    .iv-invest-admin-row strong{text-align:right;overflow-wrap:anywhere;max-width:65%}
    .iv-invest-admin-overlay{position:fixed;inset:0;background:rgba(0,0,0,.8);z-index:11000;display:flex;align-items:center;justify-content:center;padding:15px}
    .iv-invest-admin-modal{width:100%;max-width:440px;max-height:88vh;overflow:auto;background:#101411;border:1px solid #455343;border-radius:17px;padding:16px}
    .iv-invest-admin-label{display:block;color:#9da89e;font-size:10px;font-weight:750;margin:12px 0 6px}
    .iv-invest-admin-textarea{min-height:84px;resize:vertical}
    .iv-invest-admin-input{width:100%;background:#0d110e;border:1px solid #364137;border-radius:11px;padding:11px;color:#f0f3ef;font:inherit;font-size:12px}
    .iv-invest-admin-warning{padding:10px;border-radius:10px;background:#282316;border:1px solid #65542e;color:#e8d39a;font-size:11px;line-height:1.45}
    .iv-invest-admin-modal-actions{display:flex;gap:8px;margin-top:14px}
    .iv-invest-admin-modal-actions button{flex:1}
    .iv-invest-admin-alert{padding:10px;border-radius:10px;background:#2a1b1b;border:1px solid #694141;color:#f0b0b0;font-size:11px}
    .iv-invest-admin-success{padding:10px;border-radius:10px;background:#172318;border:1px solid #405b3a;color:#b5f34d;font-size:11px}
    .iv-invest-admin-payouts{display:grid;gap:9px;margin-top:12px;padding-top:13px;border-top:1px solid #303a31}
    .iv-invest-admin-payout-card{background:#101612;border:1px solid #354238;border-radius:13px;padding:12px;display:grid;gap:7px}
    .iv-invest-admin-payout-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px}
    .iv-invest-admin-payout-cell{background:#0b100c;border-radius:9px;padding:8px;display:grid;gap:3px;min-width:0}
    .iv-invest-admin-payout-cell span{font-size:9px;color:#8f9b90}
    .iv-invest-admin-payout-cell strong{font-size:11px;overflow-wrap:anywhere}
    .iv-invest-admin-payout-status{font-size:10px;font-weight:800}
    .iv-invest-admin-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
    .iv-invest-admin-summary-card{min-width:0;border:1px solid #303a31;background:#111512;border-radius:12px;padding:10px 8px;display:grid;gap:3px;text-align:left;color:#eef2ed}
    .iv-invest-admin-summary-card.active{border-color:#a6e94a;background:#172018}
    .iv-invest-admin-summary-card strong{font-size:18px;color:#b5f34d}
    .iv-invest-admin-summary-card span{font-size:9px;color:#929d93;overflow-wrap:anywhere}
    .iv-invest-admin-summary-card.static{cursor:default}
    .iv-invest-admin-tabs{display:grid;grid-template-columns:1fr 1fr;gap:5px;padding:4px;background:#0b100c;border:1px solid #29312b;border-radius:12px}
    .iv-invest-admin-tab{border:0;border-radius:9px;padding:10px;background:transparent;color:#9da89e;font-size:12px;font-weight:800}
    .iv-invest-admin-tab.active{background:#b5f34d;color:#10150d}
    .iv-invest-admin-payout-brief{display:flex;justify-content:space-between;align-items:center;gap:8px}
    .iv-invest-admin-payout-brief strong{font-size:14px}
    .iv-invest-admin-payout-brief span{font-size:10px;color:#929d93;text-align:right}
    .iv-invest-admin-payout-toggle{width:100%}
    @media(max-width:420px){.iv-invest-admin-actions{display:grid;grid-template-columns:1fr}.iv-invest-admin-actions button{width:100%}}
  `;
  const formatStatus = (status: string) => (t as Record<string, string>)[status] ?? status;
  const formatPayout = (mode: string) => (t as Record<string, string>)[mode] ?? mode;
  const formatFunding = (mode: string) => (t as Record<string, string>)[mode] ?? mode;

  return (
    <section className="iv-invest-admin">
      <style>{styles}</style>
      <div className="iv-invest-admin-head">
        <h2 className="iv-invest-admin-title">{t.title}</h2>
        <button type="button" className="iv-invest-admin-btn" onClick={() => { if (activeSection === "payouts") void loadPayouts(); else void load(); }} disabled={activeSection === "payouts" ? payoutsLoading : loading}>{t.refresh}</button>
      </div>
      {error && !actionRequest && !selectedPayout && <div className="iv-invest-admin-alert">{error}</div>}
      {success && <div className="iv-invest-admin-success">{success}</div>}
      <div className="iv-invest-admin-summary">
        <button type="button" className={`iv-invest-admin-summary-card ${activeSection === "applications" ? "active" : ""}`} onClick={() => setActiveSection("applications")}>
          <strong>{openInvestmentCount}</strong><span>{t.openInvestmentsCount}</span>
        </button>
        <button type="button" className={`iv-invest-admin-summary-card ${activeSection === "payouts" ? "active" : ""}`} onClick={() => { setActiveSection("payouts"); setPayoutFilter("pending"); }}>
          <strong>{pendingPayoutCount}</strong><span>{t.pendingCount}</span>
        </button>
        <div className="iv-invest-admin-summary-card static"><strong>{paidPayoutCount}</strong><span>{t.paidCount}</span></div>
      </div>
      <div className="iv-invest-admin-tabs">
        <button type="button" className={`iv-invest-admin-tab ${activeSection === "applications" ? "active" : ""}`} onClick={() => setActiveSection("applications")}>{t.applicationsTab}</button>
        <button type="button" className={`iv-invest-admin-tab ${activeSection === "payouts" ? "active" : ""}`} onClick={() => setActiveSection("payouts")}>{t.payoutsTab}</button>
      </div>
      {activeSection === "applications" && <>
      <input className="iv-invest-admin-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t.search}/>
      <div className="iv-invest-admin-filters">
        {(Object.keys(STATUS_LABELS) as FilterStatus[]).map((status) => (
          <button type="button" key={status} className={`iv-invest-admin-filter ${filter === status ? "active" : ""}`} onClick={() => setFilter(status)}>
            {STATUS_LABELS[status][language]}
          </button>
        ))}
      </div>
      {loading && requests.length === 0 && <div className="iv-admin-empty">{t.loading}</div>}
      {!loading && visibleRequests.length === 0 && <div className="iv-admin-empty">{t.empty}</div>}
      {visibleRequests.map((request) => {
        const requester = request.requester;
        const isExpanded = expanded === request.id;
        const username = requester?.username ? String(requester.username).replace(/^@/, "") : "";
        const telegramLink = username ? `https://t.me/${username}` : requester?.telegram_id ? `tg://user?id=${requester.telegram_id}` : null;
        const displayName = requester?.name || (username ? `@${username}` : (language === "ru" ? "Пользователь" : "User"));
        const isPending = request.status === "submitted" || request.status === "contacted" || request.status === "awaiting_payment";
        return (
          <article className="iv-invest-admin-card" key={request.id}>
            <div className="iv-invest-admin-top">
              <div>
                <div className="iv-invest-admin-ref">{request.reference_code || request.id}</div>
                <div className="iv-invest-admin-muted">{displayName} {requester?.member_number ? `· #${requester.member_number}` : ""}</div>
              </div>
              <span className="iv-invest-admin-status" style={{ color: STATUS_COLOR[request.status] || "#aab4aa" }}>{formatStatus(request.status)}</span>
            </div>
            <div className="iv-invest-admin-amount">{amountLabel(request.requested_amount, request.asset_code, language)}</div>
            <div className="iv-invest-admin-muted">{request.product_name_snapshot} · {request.term_months} {language === "ru" ? "мес." : "months"} · {dateLabel(request.created_at, language)}</div>
            <div className="iv-invest-admin-actions">
              <button type="button" className="iv-invest-admin-btn" onClick={() => setExpanded(isExpanded ? null : request.id)}>{isExpanded ? t.hide : t.details}</button>
              {telegramLink && <a className="iv-invest-admin-btn" href={telegramLink} target="_blank" rel="noreferrer" style={{ textAlign: "center", textDecoration: "none" }}>{t.telegram}</a>}
            </div>
            {isExpanded && (
              <div className="iv-invest-admin-details">
                <div className="iv-invest-admin-row"><span>{t.member}</span><strong>{displayName}</strong></div>
                <div className="iv-invest-admin-row"><span>{t.memberNo}</span><strong>{requester?.member_number ?? "—"}</strong></div>
                <div className="iv-invest-admin-row"><span>{t.telegram}</span><strong>{username ? `@${username}` : requester?.telegram_id ?? "—"}</strong></div>
                <div className="iv-invest-admin-row"><span>{t.product}</span><strong>{request.product_name_snapshot}</strong></div>
                <div className="iv-invest-admin-row"><span>{t.amount}</span><strong>{amountLabel(request.requested_amount, request.asset_code, language)}</strong></div>
                <div className="iv-invest-admin-row"><span>{t.term}</span><strong>{request.term_months} {language === "ru" ? "месяцев" : "months"}</strong></div>
                <div className="iv-invest-admin-row"><span>{t.rate}</span><strong>{request.monthly_rate_percent}%</strong></div>
                <div className="iv-invest-admin-row"><span>{t.payout}</span><strong>{formatPayout(request.payout_mode)}</strong></div>
                <div className="iv-invest-admin-row"><span>{t.funding}</span><strong>{formatFunding(request.funding_method)}</strong></div>
                <div className="iv-invest-admin-row"><span>{t.date}</span><strong>{dateLabel(request.created_at, language)}</strong></div>
                {request.admin_notes && <div className="iv-invest-admin-muted">{request.admin_notes}</div>}
                {request.payment_instructions && <div className="iv-invest-admin-muted">{request.payment_instructions}</div>}
                {request.rejection_reason && <div className="iv-invest-admin-alert">{request.rejection_reason}</div>}
                {isPending && (
                  <div className="iv-invest-admin-actions">
                    {request.status === "submitted" && <button type="button" className="iv-invest-admin-btn" onClick={() => openAction(request, "contacted")}>{t.contact}</button>}
                    {request.status !== "awaiting_payment" && <button type="button" className="iv-invest-admin-btn primary" onClick={() => openAction(request, "awaiting_payment")}>{t.payment}</button>}
                    {request.status === "awaiting_payment" && <button type="button" className="iv-invest-admin-btn primary" onClick={() => openAction(request, "confirm_payment")}>{t.confirmPayment}</button>}
                    <button type="button" className="iv-invest-admin-btn danger" onClick={() => openAction(request, "rejected")}>{t.reject}</button>
                  </div>
                )}
              </div>
            )}
          </article>
        );
      })}
      </>}
      {activeSection === "payouts" && <section className="iv-invest-admin-payouts">
        <div className="iv-invest-admin-head">
          <h3 className="iv-invest-admin-title">{t.payoutsTitle}</h3>
          <button type="button" className="iv-invest-admin-btn" onClick={() => void loadPayouts()} disabled={payoutsLoading}>{t.payoutRefresh}</button>
        </div>
        <div className="iv-invest-admin-filters">
          {(["pending", "paid", "all"] as const).map((status) => (
            <button type="button" key={status} className={`iv-invest-admin-filter ${payoutFilter === status ? "active" : ""}`} onClick={() => setPayoutFilter(status)}>
              {status === "pending" ? `${t.payoutFilterPending} (${pendingPayoutCount})` : status === "paid" ? `${t.payoutFilterPaid} (${paidPayoutCount})` : t.payoutFilterAll}
            </button>
          ))}
        </div>
        {payoutsLoading && payouts.length === 0 && <div className="iv-invest-admin-muted">{t.payoutsLoading}</div>}
        {!payoutsLoading && visiblePayouts.length === 0 && <div className="iv-admin-empty">{t.payoutsEmpty}</div>}
        {visiblePayouts.map((payout) => {
          const paid = payout.status === "paid";
          const userName = payout.requester?.name || (payout.requester?.username ? `@${payout.requester.username}` : payout.profile_id);
          const investmentName = payout.investment?.product_name_snapshot || payout.investment?.reference_code || payout.investment_id;
          const payoutTypeLabel = payout.payout_type === "maturity" ? t.payoutMaturity : t.payoutMonthly;
          const payoutIsExpanded = expandedPayout === payout.id;
          return (
            <article className="iv-invest-admin-payout-card" key={payout.id}>
              <div className="iv-invest-admin-top">
                <div>
                  <div className="iv-invest-admin-ref">{payout.reference_code}</div>
                  <div className="iv-invest-admin-muted">{userName}</div>
                </div>
                <span className="iv-invest-admin-payout-status" style={{ color: paid ? "#b5f34d" : "#e7bd60" }}>
                  {paid ? t.payoutPaid : t.payoutPending}
                </span>
              </div>
              <div className="iv-invest-admin-payout-brief">
                <strong>{amountLabel(payout.total_amount || String(Number(payout.income_amount) + Number(payout.principal_amount)), payout.asset_code, language)}</strong>
                <span>{dateLabel(payout.scheduled_for, language)}</span>
              </div>
              <button type="button" className="iv-invest-admin-btn iv-invest-admin-payout-toggle" onClick={() => setExpandedPayout(payoutIsExpanded ? null : payout.id)}>{payoutIsExpanded ? t.payoutHide : t.payoutDetails}</button>
              {payoutIsExpanded && <>
              <div className="iv-invest-admin-muted">{investmentName} · {payoutTypeLabel}</div>
              <div className="iv-invest-admin-payout-grid">
                <div className="iv-invest-admin-payout-cell"><span>{t.payoutDate}</span><strong>{dateLabel(payout.scheduled_for, language)}</strong></div>
                <div className="iv-invest-admin-payout-cell"><span>{t.payoutTotal}</span><strong>{amountLabel(payout.total_amount || String(Number(payout.income_amount) + Number(payout.principal_amount)), payout.asset_code, language)}</strong></div>
                <div className="iv-invest-admin-payout-cell"><span>{t.payoutIncome}</span><strong>{amountLabel(payout.income_amount, payout.asset_code, language)}</strong></div>
                <div className="iv-invest-admin-payout-cell"><span>{t.payoutPrincipal}</span><strong>{amountLabel(payout.principal_amount, payout.asset_code, language)}</strong></div>
              </div>
              {paid && payout.paid_at && <div className="iv-invest-admin-muted">{t.payoutPaid}: {dateLabel(payout.paid_at, language)}</div>}
              {!paid && (
                <button type="button" className="iv-invest-admin-btn primary" onClick={() => { setSelectedPayout(payout); setPayoutConfirmationNote(""); setError(""); }}>
                  {t.payoutConfirm}
                </button>
              )}
              </>}
            </article>
          );
        })}
      </section>}
      {selectedPayout && (
        <div className="iv-invest-admin-overlay" role="presentation">
          <div className="iv-invest-admin-modal" role="dialog" aria-modal="true">
            <h3 style={{ margin: 0, fontSize: 15 }}>{t.payoutConfirmTitle}</h3>
            <div className="iv-invest-admin-warning" style={{ marginTop: 12 }}>{t.payoutConfirmWarning}</div>
            <div className="iv-invest-admin-details" style={{ marginTop: 12 }}>
              <div className="iv-invest-admin-row"><span>{t.payoutDate}</span><strong>{dateLabel(selectedPayout.scheduled_for, language)}</strong></div>
              <div className="iv-invest-admin-row"><span>{t.payoutTotal}</span><strong>{amountLabel(selectedPayout.total_amount || String(Number(selectedPayout.income_amount) + Number(selectedPayout.principal_amount)), selectedPayout.asset_code, language)}</strong></div>
            </div>
            <label className="iv-invest-admin-label">{t.payoutConfirmNote} *</label>
            <textarea className="iv-invest-admin-textarea" value={payoutConfirmationNote} onChange={(event) => setPayoutConfirmationNote(event.target.value)} maxLength={500} minLength={3} required />
            <div className="iv-invest-admin-muted">{t.payoutConfirmHint}</div>
            {error && <div className="iv-invest-admin-alert" style={{ marginTop: 10 }}>{error}</div>}
            <div className="iv-invest-admin-modal-actions">
              <button type="button" className="iv-invest-admin-btn" onClick={() => setSelectedPayout(null)}>{t.cancel}</button>
              <button type="button" className="iv-invest-admin-btn primary" disabled={busy} onClick={() => void submitPayoutConfirmation()}>
                {busy ? (language === "ru" ? "Обрабатываем…" : "Processing…") : t.payoutConfirm}
              </button>
            </div>
          </div>
        </div>
      )}
      {actionRequest && actionMode && (
        <div className="iv-invest-admin-overlay" role="presentation">
          <div
            className="iv-invest-admin-modal"
            role="dialog"
            aria-modal="true"
          >
            <h3 style={{ margin: 0, fontSize: 15 }}>{actionMode === "contacted" ? t.contact : actionMode === "awaiting_payment" ? t.payment : actionMode === "confirm_payment" ? t.confirmPayment : t.reject}</h3>
            {actionMode === "awaiting_payment" && <>
              <label className="iv-invest-admin-label">{t.paymentLabel}</label>
              <textarea className="iv-invest-admin-textarea" value={paymentInstructions} onChange={(e) => setPaymentInstructions(e.target.value)} />
            </>}
            {actionMode === "confirm_payment" && <>
              <div className="iv-invest-admin-warning" style={{ marginTop: 12 }}>{t.confirmWarning}</div>
              <label className="iv-invest-admin-label">{t.receivedAmount} ({actionRequest.asset_code})</label>
              <input className="iv-invest-admin-input" inputMode="decimal" value={receivedAmount} onChange={(e) => setReceivedAmount(e.target.value)} />
              <label className="iv-invest-admin-label">{t.evidenceReference} *</label>
              <input className="iv-invest-admin-input" value={evidenceReference} onChange={(e) => setEvidenceReference(e.target.value)} maxLength={200} required minLength={3} />
              <div className="iv-invest-admin-muted">{t.evidenceHint}</div>
              <label className="iv-invest-admin-label">{t.confirmationNote} *</label>
              <textarea className="iv-invest-admin-textarea" value={confirmationNote} onChange={(e) => setConfirmationNote(e.target.value)} maxLength={500} required minLength={3} />
              <div className="iv-invest-admin-muted">{t.confirmationHint}</div>
            </>}
            {actionMode === "rejected" && <>
              <label className="iv-invest-admin-label">{t.rejectLabel}</label>
              <textarea className="iv-invest-admin-textarea" value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)} />
            </>}
            <label className="iv-invest-admin-label">{t.notesLabel}</label>
            <textarea className="iv-invest-admin-textarea" value={adminNotes} onChange={(e) => setAdminNotes(e.target.value)} />
            {error && <div className="iv-invest-admin-alert" style={{ marginTop: 10 }}>{error}</div>}
            <div className="iv-invest-admin-modal-actions">
              <button type="button" className="iv-invest-admin-btn" onClick={() => { setActionRequest(null); setActionMode(null); }}>{t.cancel}</button>
              <button
                type="button"
                className="iv-invest-admin-btn primary"
                disabled={busy}
                onClick={() => {
                  if (busy) return;
                  if (actionMode === "confirm_payment") {
                    void submitPaymentConfirmation();
                  } else {
                    void submitAction();
                  }
                }}
              >
                {busy ? (language === "ru" ? "Обрабатываем…" : "Processing…") : t.save}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
