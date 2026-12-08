
import { useCallback, useEffect, useState } from "react";

import {
  getInvestmentProducts,
  getMyInvestments,
  getMyInvestmentRequests,
  getMyInvestmentPayouts,
  createInvestmentRequest,
  createInvestmentOperationKey,
  InvestmentApiError,
} from "../investmentsApi";
import type { InvestmentProduct, Investment, InvestmentPayout } from "../investmentsApi";

interface InvestmentsProps {
  language: "ru" | "en";
  sessionToken?: string;
}

const COLORS = {
  background: "#080A08",
  card: "#111411",
  cardSecondary: "#151915",
  border: "#303830",
  text: "#F1F4EF",
  muted: "#929B91",
  accent: "#B6FF00",
  danger: "#FF7777",
};

const TEXT = {
  ru: {
    title: "Инвестиции",
    activeTitle: "МОИ АКТИВНЫЕ ВКЛАДЫ",
    requestsTitle: "МОИ ЗАЯВКИ",
    noRequests: "У вас пока нет инвестиционных заявок",
    requestDetails: "Подробнее о заявке",
    investmentDetails: "Информация о вкладе",
    payoutSchedule: "ГРАФИК ВЫПЛАТ",
    payoutDate: "Дата выплаты",
    payoutAmount: "Сумма",
    payoutStatus: "Статус выплаты",
    payoutPaid: "Выплачено",
    payoutInProgress: "В процессе",
    payoutUnpaid: "Ожидает выплаты",
    payoutWindowNotice: "Выплаты обрабатываются администратором с 20 по 25 число. В этот период статус может отображаться как «В процессе» до подтверждения выплаты.",
    payoutsLoading: "Загружаем график выплат...",
    payoutsError: "Не удалось загрузить график выплат.",
    noPayouts: "График выплат пока не сформирован.",
    requestDate: "Дата подачи",
    requestProduct: "Продукт",
    requestAmount: "Сумма",
    requestRate: "Ставка",
    requestFunding: "Способ внесения",
    requestPayout: "Режим выплат",
    requestPaymentInfo: "Информация по оплате",
    requestRejection: "Причина отклонения",
    statusSubmitted: "На рассмотрении",
    statusContacted: "Администратор связался",
    statusAwaitingPayment: "Ожидает оплаты",
    statusOpened: "Вклад открыт",
    statusRejected: "Отклонена",
    statusCancelled: "Отменена",
    productsTitle: "ИНВЕСТИЦИОННЫЕ ПРОДУКТЫ",
    noInvestments: "У вас пока нет открытых вкладов",
    noInvestmentsHint:
      "Выберите инвестиционный продукт ниже, чтобы ознакомиться с условиями.",
    noProducts: "Сейчас нет доступных инвестиционных продуктов.",
    loading: "Загружаем инвестиционные данные...",
    error: "Не удалось загрузить инвестиционные данные.",
    retry: "Повторить",
    amount: "Сумма вклада",
    rate: "Ставка",
    term: "Срок",
    opened: "Дата открытия",
    maturity: "Дата завершения",
    asset: "Валюта",
    minimum: "Минимальная сумма",
    availableAssets: "Доступные активы",
    payoutModes: "Варианты выплат",
    fundingMethods: "Способы пополнения",
    months: "мес.",
    active: "Активен",
    details: "Условия продукта",
    productType: "Тип продукта",
    location: "Место оформления",
    unknown: "Не указано",
    open: "Открыть вклад",
    applicationTitle: "Заявка на открытие вклада",
    chooseAsset: "Выберите актив",
    chooseTerm: "Срок вклада",
    enterAmount: "Сумма вклада",
    choosePayout: "Режим выплаты дохода",
    chooseFunding: "Способ внесения средств",
    transfer: "Перевод",
    cash: "Наличными",
    estimatedMonthly: "Доход за полный месяц",
    estimatedTotal: "Ориентировочный доход за весь срок",
    estimatedAtEnd: "Доход будет выплачен в конце срока",
    minAmount: "Минимальная сумма",
    submit: "Отправить заявку",
    submitting: "Отправляем...",
    close: "Закрыть",
    amountInvalid: "Введите корректную сумму не ниже минимальной.",
    selectAll: "Заполните все параметры заявки.",
    submittedTitle: "Заявка отправлена!",
    submittedText: "Заявка принята и ожидает рассмотрения администратором.",
    requestNumber: "Номер заявки",
    requestStatus: "Статус",
    pending: "На рассмотрении",
    contactAdmin: "Связаться с администратором",
    backToCatalog: "Вернуться к продуктам",
    submitError: "Не удалось отправить заявку. Попробуйте ещё раз.",
    cashLocation: "Оформление наличного вклада доступно только в Сыктывкаре.",
    termsNotice: "Отправка заявки не списывает средства и не открывает вклад. После отправки с вами свяжется администратор.",
  },
  en: {
    title: "Investments",
    activeTitle: "MY ACTIVE INVESTMENTS",
    requestsTitle: "MY APPLICATIONS",
    noRequests: "You don't have any investment applications yet",
    requestDetails: "Application details",
    investmentDetails: "Investment details",
    payoutSchedule: "PAYOUT SCHEDULE",
    payoutDate: "Payment date",
    payoutAmount: "Amount",
    payoutStatus: "Payout status",
    payoutPaid: "Paid",
    payoutInProgress: "In progress",
    payoutUnpaid: "Awaiting payment",
    payoutWindowNotice: "Payouts are processed by the administrator from the 20th to the 25th. During this period, the status may show In progress until the payout is confirmed.",
    payoutsLoading: "Loading payout schedule...",
    payoutsError: "Unable to load payout schedule.",
    noPayouts: "No payout schedule is available yet.",
    requestDate: "Submission date",
    requestProduct: "Product",
    requestAmount: "Amount",
    requestRate: "Rate",
    requestFunding: "Funding method",
    requestPayout: "Payout mode",
    requestPaymentInfo: "Payment information",
    requestRejection: "Rejection reason",
    statusSubmitted: "Under review",
    statusContacted: "Administrator contacted",
    statusAwaitingPayment: "Awaiting payment",
    statusOpened: "Investment opened",
    statusRejected: "Rejected",
    statusCancelled: "Cancelled",
    productsTitle: "INVESTMENT PRODUCTS",
    noInvestments: "You don't have any active investments yet",
    noInvestmentsHint:
      "Choose an investment product below to explore its terms.",
    noProducts: "There are currently no available investment products.",
    loading: "Loading investment data...",
    error: "Unable to load investment data.",
    retry: "Retry",
    amount: "Investment amount",
    rate: "Rate",
    term: "Term",
    opened: "Opened",
    maturity: "Maturity date",
    asset: "Asset",
    minimum: "Minimum amount",
    availableAssets: "Available assets",
    payoutModes: "Payout options",
    fundingMethods: "Funding methods",
    months: "months",
    active: "Active",
    details: "Product terms",
    productType: "Product type",
    location: "Location",
    unknown: "Not specified",
    open: "Open investment",
    applicationTitle: "Investment application",
    chooseAsset: "Choose asset",
    chooseTerm: "Investment term",
    enterAmount: "Investment amount",
    choosePayout: "Income payout mode",
    chooseFunding: "Funding method",
    transfer: "Transfer",
    cash: "Cash",
    estimatedMonthly: "Income for a full month",
    estimatedTotal: "Estimated income for the full term",
    estimatedAtEnd: "Income will be paid at maturity",
    minAmount: "Minimum amount",
    submit: "Submit application",
    submitting: "Submitting...",
    close: "Close",
    amountInvalid: "Enter a valid amount at least equal to the minimum.",
    selectAll: "Complete all application fields.",
    submittedTitle: "Application submitted!",
    submittedText: "Your application has been received and is awaiting administrator review.",
    requestNumber: "Application number",
    requestStatus: "Status",
    pending: "Under review",
    contactAdmin: "Contact administrator",
    backToCatalog: "Back to products",
    submitError: "Unable to submit the application. Please try again.",
    cashLocation: "Cash investments are available in Syktyvkar only.",
    termsNotice: "Submitting an application does not debit funds or open an investment. An administrator will contact you.",
  },
};

function formatDate(
  value: string | null | undefined,
  language: "ru" | "en",
): string {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat(
    language === "ru" ? "ru-RU" : "en-GB",
    {
      day: "numeric",
      month: "long",
      year: "numeric",
    },
  ).format(date);
}

function formatAmount(value: string | number, asset: string): string {
  const normalized = String(value);

  return `${normalized} ${asset}`;
}

function getProductName(
  product: InvestmentProduct,
  language: "ru" | "en",
): string {
  return language === "ru"
    ? product.name_ru
    : product.name_en || product.name_ru;
}

function getProductDescription(
  product: InvestmentProduct,
  language: "ru" | "en",
): string {
  const description =
    language === "ru"
      ? product.description_ru
      : product.description_en || product.description_ru;

  return description || "";
}

function getInvestmentStatus(
  status: string,
  language: "ru" | "en",
): string {
  if (language === "en") {
    const statuses: Record<string, string> = {
      active: "Active",
      opened: "Opened",
      completed: "Completed",
      matured: "Matured",
      closed: "Closed",
      cancelled: "Cancelled",
    };

    return statuses[status] || status;
  }

  const statuses: Record<string, string> = {
    active: "Активен",
    opened: "Открыт",
    completed: "Завершён",
    matured: "Завершён",
    closed: "Закрыт",
    cancelled: "Отменён",
  };

  return statuses[status] || status;
}

function getStatusColor(status: string): string {
  if (["active", "opened"].includes(status)) {
    return COLORS.accent;
  }

  if (["completed", "matured", "closed"].includes(status)) {
    return "#929B91";
  }

  return COLORS.danger;
}

function InvestmentCard({
  investment,
  language,
  onClick,
}: {
  investment: Investment;
  language: "ru" | "en";
  onClick: () => void;
}) {
  const t = TEXT[language];

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick();
        }
      }}
      aria-label={`${t.investmentDetails}: ${investment.product_name_snapshot}`}
      style={{
        cursor: "pointer",
        minWidth: "min(84vw, 340px)",
        maxWidth: "340px",
        flex: "0 0 auto",
        padding: "20px",
        borderRadius: "20px",
        border: `1px solid ${COLORS.border}`,
        background: COLORS.card,
        scrollSnapAlign: "start",
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "12px",
          marginBottom: "20px",
        }}
      >
        <span
          style={{
            color: COLORS.text,
            fontWeight: 750,
            fontSize: "16px",
          }}
        >
          {investment.product_name_snapshot}
        </span>

        <span
          style={{
            color: getStatusColor(investment.status),
            fontSize: "11px",
            fontWeight: 750,
            whiteSpace: "nowrap",
          }}
        >
          ● {getInvestmentStatus(investment.status, language)}
        </span>
      </div>

      <div
        style={{
          color: COLORS.accent,
          fontSize: "27px",
          fontWeight: 800,
          letterSpacing: "-0.7px",
          marginBottom: "22px",
          overflowWrap: "anywhere",
        }}
      >
        {formatAmount(investment.principal_amount, investment.asset_code)}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "18px 12px",
        }}
      >
        <div>
          <div style={smallLabel}>{t.rate}</div>
          <div style={valueStyle}>
            {investment.monthly_rate_percent}%
          </div>
        </div>

        <div>
          <div style={smallLabel}>{t.term}</div>
          <div style={valueStyle}>
            {investment.term_months} {t.months}
          </div>
        </div>

        <div>
          <div style={smallLabel}>{t.opened}</div>
          <div style={smallValue}>
            {formatDate(investment.opened_at, language)}
          </div>
        </div>

        <div>
          <div style={smallLabel}>{t.maturity}</div>
          <div style={smallValue}>
            {formatDate(investment.maturity_at, language)}
          </div>
        </div>
      </div>

      <div
        style={{
          marginTop: "20px",
          paddingTop: "14px",
          borderTop: `1px solid ${COLORS.border}`,
          color: COLORS.muted,
          fontSize: "11px",
        }}
      >
        {investment.reference_code}
      </div>
    </article>
  );
}

function InvestmentDetails({
  investment,
  payouts,
  payoutsLoading,
  payoutsError,
  language,
  onClose,
}: {
  investment: Investment;
  payouts: InvestmentPayout[];
  payoutsLoading: boolean;
  payoutsError: boolean;
  language: "ru" | "en";
  onClose: () => void;
}) {
  const t = TEXT[language];
  const ru = language === "ru";
  const detail = (label: string, value: string) => (
    <div style={{ display: "flex", justifyContent: "space-between", gap: "14px", padding: "11px 0", borderBottom: `1px solid ${COLORS.border}` }}>
      <span style={{ color: COLORS.muted, fontSize: "12px" }}>{label}</span>
      <strong style={{ color: COLORS.text, fontSize: "12px", textAlign: "right", overflowWrap: "anywhere" }}>{value}</strong>
    </div>
  );

  return (
    <div role="dialog" aria-modal="true" aria-label={t.investmentDetails}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      style={{ position: "fixed", inset: 0, zIndex: 10001, display: "flex", alignItems: "flex-end", justifyContent: "center", padding: "12px", background: "rgba(0,0,0,0.82)", backdropFilter: "blur(7px)" }}>
      <div style={{ width: "100%", maxWidth: "540px", maxHeight: "90vh", overflowY: "auto", boxSizing: "border-box", padding: "22px", borderRadius: "24px 24px 18px 18px", border: `1px solid ${COLORS.border}`, background: "linear-gradient(160deg, #171C17 0%, #090B09 75%)", boxShadow: "0 20px 70px rgba(0,0,0,0.55)" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", marginBottom: "18px" }}>
          <div style={{ color: COLORS.text, fontSize: "18px", fontWeight: 850 }}>{t.investmentDetails}</div>
          <button type="button" onClick={onClose} style={{ border: `1px solid ${COLORS.border}`, borderRadius: "10px", background: COLORS.cardSecondary, color: COLORS.text, padding: "8px 12px", cursor: "pointer" }}>{t.close}</button>
        </div>
        <div style={{ color: COLORS.text, fontSize: "17px", fontWeight: 850, marginBottom: "8px" }}>{investment.product_name_snapshot}</div>
        <div style={{ color: COLORS.accent, fontSize: "26px", fontWeight: 900, marginBottom: "12px", overflowWrap: "anywhere" }}>{formatAmount(investment.principal_amount, investment.asset_code)}</div>
        {detail(t.requestStatus, getInvestmentStatus(investment.status, language))}
        {detail(t.opened, formatDate(investment.opened_at, language))}
        {detail(t.maturity, formatDate(investment.maturity_at, language))}
        {detail(t.rate, `${investment.monthly_rate_percent}%${ru ? " в месяц" : " per month"}`)}
        {detail(t.term, `${investment.term_months} ${t.months}`)}
        {detail(ru ? "Номер вклада" : "Investment reference", investment.reference_code)}
        <div style={{ marginTop: "24px", marginBottom: "12px", color: COLORS.text, fontSize: "12px", fontWeight: 900, letterSpacing: "0.8px" }}>{t.payoutSchedule}</div>
        {payoutsLoading ? (
          <div style={{ padding: "18px", borderRadius: "12px", background: COLORS.card, color: COLORS.muted, fontSize: "12px" }}>{t.payoutsLoading}</div>
        ) : payoutsError ? (
          <div style={{ padding: "18px", borderRadius: "12px", background: COLORS.card, color: COLORS.danger, fontSize: "12px" }}>{t.payoutsError}</div>
        ) : payouts.length === 0 ? (
          <div style={{ padding: "18px", borderRadius: "12px", background: COLORS.card, color: COLORS.muted, fontSize: "12px" }}>{t.noPayouts}</div>
        ) : (
          <div style={{ border: `1px solid ${COLORS.border}`, borderRadius: "13px", overflow: "hidden" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr auto", gap: "8px", padding: "11px 10px", background: COLORS.cardSecondary, color: COLORS.muted, fontSize: "10px", fontWeight: 800 }}>
              <span>{t.payoutDate}</span><span>{t.payoutAmount}</span><span>{t.payoutStatus}</span>
            </div>
            {payouts.map((payout) => {
              const paid = payout.status === "paid";
              const inProgress = !paid && Boolean(payout.payment_window_start && payout.payment_window_end);
              const statusColor = paid ? COLORS.accent : inProgress ? "#E7B85B" : COLORS.muted;
              const statusLabel = paid ? t.payoutPaid : inProgress ? t.payoutInProgress : t.payoutUnpaid;
              const amount = payout.total_amount && Number(payout.total_amount) > 0 ? payout.total_amount : payout.income_amount;
              return (
                <div key={payout.id} style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr auto", gap: "8px", alignItems: "center", padding: "12px 10px", borderTop: `1px solid ${COLORS.border}` }}>
                  <span style={{ color: COLORS.text, fontSize: "11px" }}>{formatDate(payout.scheduled_for, language)}</span>
                  <span style={{ color: COLORS.text, fontSize: "11px", fontWeight: 750, overflowWrap: "anywhere" }}>{formatAmount(amount, payout.asset_code)}</span>
                  <span style={{ color: statusColor, fontSize: "10px", fontWeight: 800, whiteSpace: "nowrap" }}>{statusLabel}</span>
                </div>
              );
            })}
          </div>
        )}
        {payouts.some((payout) => payout.status !== "paid" && payout.payment_window_start && payout.payment_window_end) && (
          <div style={{ marginTop: "10px", padding: "11px 12px", borderRadius: "10px", background: COLORS.cardSecondary, border: `1px solid ${COLORS.border}`, color: COLORS.muted, fontSize: "11px", lineHeight: 1.55 }}>
            {t.payoutWindowNotice}
          </div>
        )}
      </div>
    </div>
  );
}

function getRateValue(product: InvestmentProduct, mode: string, term: number): number | null {
  const raw = product.base_rates_by_payout_mode?.[mode];
  const baseRate = typeof raw === "number" ? raw : Number(raw);
  const step = Number(product.rate_step_percent ?? 0);

  if (!Number.isFinite(baseRate) || baseRate <= 0 || !Number.isFinite(step)) {
    return null;
  }

  return baseRate + step * (term - 6);
}

function formatRate(value: number, language: "ru" | "en"): string {
  return new Intl.NumberFormat(language === "ru" ? "ru-RU" : "en-GB", {
    maximumFractionDigits: 2,
  }).format(value);
}

function getProductRateSummary(
  product: InvestmentProduct,
  language: "ru" | "en",
): string {
  const values: number[] = [];

  for (const mode of product.allowed_payout_modes || []) {
    const minRate = getRateValue(product, mode, product.min_term_months);
    const maxRate = getRateValue(product, mode, product.max_term_months);
    if (minRate !== null) values.push(minRate);
    if (maxRate !== null) values.push(maxRate);
  }

  if (!values.length) return language === "ru" ? "Уточняется" : "To be confirmed";

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.abs(max - min) < 0.000001
    ? `${formatRate(min, language)}%`
    : `${formatRate(min, language)}–${formatRate(max, language)}%`;

  return `${range} / ${language === "ru" ? "мес." : "mo."}`;
}

function getPayoutModeLabel(mode: string, language: "ru" | "en"): string {
  const labels: Record<string, { ru: string; en: string }> = {
    monthly: { ru: "Ежемесячно", en: "Monthly" },
    maturity: { ru: "В конце срока", en: "At maturity" },
    daily: { ru: "Ежедневно", en: "Daily" },
  };
  return labels[mode]?.[language] || mode;
}

function ProductCard({
  product,
  language,
  onSelect,
  onOpen,
}: {
  product: InvestmentProduct;
  language: "ru" | "en";
  onSelect: () => void;
  onOpen: () => void;
}) {
  const description = getProductDescription(product, language);
  const shortDescription = description.split("\n").filter(Boolean)[0] ||
    (language === "ru" ? "Инвестиционный продукт IVFORGE" : "IVFORGE investment product");

  return (
    <article
      style={{
        position: "relative",
        overflow: "hidden",
        padding: "19px",
        borderRadius: "20px",
        border: `1px solid ${COLORS.border}`,
        background: "linear-gradient(145deg, #151A15 0%, #0D100D 72%)",
        marginBottom: "12px",
        boxShadow: "0 10px 28px rgba(0,0,0,0.18)",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: "-42px",
          right: "-38px",
          width: "125px",
          height: "125px",
          borderRadius: "50%",
          background: "rgba(182,255,0,0.055)",
          filter: "blur(12px)",
          pointerEvents: "none",
        }}
      />
      <div style={{ position: "relative" }}>
        <div
          style={{
            color: COLORS.text,
            fontSize: "17px",
            fontWeight: 800,
            letterSpacing: "-0.25px",
            marginBottom: "10px",
          }}
        >
          {getProductName(product, language)}
        </div>

        <div
          style={{
            color: COLORS.accent,
            fontSize: "27px",
            lineHeight: 1.15,
            fontWeight: 850,
            letterSpacing: "-0.8px",
            marginBottom: "8px",
            textShadow: "0 0 22px rgba(182,255,0,0.12)",
          }}
        >
          {getProductRateSummary(product, language)}
        </div>

        <p
          style={{
            color: COLORS.muted,
            fontSize: "12px",
            lineHeight: 1.5,
            margin: "0 0 17px",
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {shortDescription}
        </p>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            paddingTop: "13px",
            borderTop: `1px solid ${COLORS.border}`,
          }}
        >
          <span style={{ color: COLORS.muted, fontSize: "11px", fontWeight: 600 }}>
            {product.min_term_months}–{product.max_term_months} {language === "ru" ? "мес." : "months"}
          </span>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <button
              type="button"
              onClick={onSelect}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                border: `1px solid ${COLORS.border}`,
                borderRadius: "11px",
                padding: "10px 12px",
                background: "rgba(255,255,255,0.025)",
                color: COLORS.text,
                fontSize: "11px",
                fontWeight: 750,
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              {language === "ru" ? "Подробнее" : "Details"}
            </button>
            <button
              type="button"
              onClick={onOpen}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid rgba(182,255,0,0.6)",
                borderRadius: "11px",
                padding: "10px 12px",
                background: COLORS.accent,
                color: "#10140B",
                fontSize: "11px",
                fontWeight: 850,
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              {TEXT[language].open}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

function ProductDetails({
  product,
  language,
  onClose,
}: {
  product: InvestmentProduct;
  language: "ru" | "en";
  onClose: () => void;
}) {
  const ru = language === "ru";
  const description = getProductDescription(product, language);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={getProductName(product, language)}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10000,
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        padding: "12px",
        background: "rgba(0,0,0,0.78)",
        backdropFilter: "blur(7px)",
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "520px",
          maxHeight: "88vh",
          overflowY: "auto",
          boxSizing: "border-box",
          padding: "22px",
          borderRadius: "24px 24px 18px 18px",
          border: `1px solid ${COLORS.border}`,
          background: "linear-gradient(160deg, #171C17 0%, #090B09 75%)",
          boxShadow: "0 24px 70px rgba(0,0,0,0.55)",
          color: COLORS.text,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", gap: "14px", alignItems: "flex-start" }}>
          <div>
            <div style={{ color: COLORS.muted, fontSize: "10px", fontWeight: 800, letterSpacing: "1px", marginBottom: "8px" }}>
              {ru ? "ИНВЕСТИЦИОННЫЙ ПРОДУКТ" : "INVESTMENT PRODUCT"}
            </div>
            <div style={{ color: COLORS.text, fontSize: "21px", fontWeight: 850, lineHeight: 1.2 }}>
              {getProductName(product, language)}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={ru ? "Закрыть" : "Close"}
            style={{ width: "34px", height: "34px", flex: "0 0 auto", borderRadius: "50%", border: `1px solid ${COLORS.border}`, background: "#101410", color: COLORS.text, fontSize: "20px", cursor: "pointer" }}
          >
            ×
          </button>
        </div>

        <div style={{ margin: "20px 0", padding: "17px", borderRadius: "17px", border: "1px solid rgba(182,255,0,0.24)", background: "rgba(182,255,0,0.055)" }}>
          <div style={{ color: COLORS.muted, fontSize: "11px", marginBottom: "7px" }}>
            {ru ? "ДОХОДНОСТЬ" : "RETURN"}
          </div>
          <div style={{ color: COLORS.accent, fontSize: "29px", fontWeight: 850, letterSpacing: "-0.7px" }}>
            {getProductRateSummary(product, language)}
          </div>
          <div style={{ color: COLORS.muted, fontSize: "11px", marginTop: "5px" }}>
            {ru ? "Итоговая ставка зависит от срока и режима выплат" : "Final rate depends on term and payout mode"}
          </div>
        </div>

        {description && <p style={{ color: COLORS.muted, fontSize: "13px", lineHeight: 1.6, whiteSpace: "pre-line", margin: "0 0 20px" }}>{description}</p>}

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "20px" }}>
          <div style={detailTileStyle}>
            <div style={smallLabel}>{ru ? "Срок" : "Term"}</div>
            <div style={valueStyle}>{product.min_term_months}–{product.max_term_months} {ru ? "мес." : "months"}</div>
          </div>
          <div style={detailTileStyle}>
            <div style={smallLabel}>{ru ? "Активы" : "Assets"}</div>
            <div style={valueStyle}>{product.allowed_assets.join(", ")}</div>
          </div>
        </div>

        <div style={{ marginBottom: "18px" }}>
          <div style={detailHeadingStyle}>{ru ? "СТАВКИ ПО РЕЖИМАМ ВЫПЛАТ" : "RATES BY PAYOUT MODE"}</div>
          {(product.allowed_payout_modes || []).map((mode) => {
            const first = getRateValue(product, mode, product.min_term_months);
            const last = getRateValue(product, mode, product.max_term_months);
            return (
              <div key={mode} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", padding: "11px 0", borderBottom: `1px solid ${COLORS.border}` }}>
                <span style={{ color: COLORS.muted, fontSize: "12px" }}>{getPayoutModeLabel(mode, language)}</span>
                <strong style={{ color: COLORS.accent, fontSize: "13px", textAlign: "right" }}>
                  {first === null || last === null ? (ru ? "Уточняется" : "To be confirmed") : `${formatRate(first, language)}${Math.abs(last - first) > 0.000001 ? `–${formatRate(last, language)}` : ""}%`}
                </strong>
              </div>
            );
          })}
        </div>

        <div style={{ marginBottom: "18px" }}>
          <div style={detailHeadingStyle}>{ru ? "МИНИМАЛЬНАЯ СУММА" : "MINIMUM AMOUNT"}</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "7px" }}>
            {Object.entries(product.minimum_amounts || {}).map(([asset, amount]) => (
              <span key={asset} style={tagStyle}>{formatAmount(amount, asset)}</span>
            ))}
          </div>
        </div>

        {product.location_restriction && (
          <div style={{ marginBottom: "16px" }}>
            <div style={detailHeadingStyle}>{ru ? "МЕСТО ОФОРМЛЕНИЯ" : "LOCATION"}</div>
            <div style={valueStyle}>{product.location_restriction}</div>
          </div>
        )}

        <div style={{ color: COLORS.muted, fontSize: "11px", lineHeight: 1.5, paddingTop: "13px", borderTop: `1px solid ${COLORS.border}` }}>
          {ru ? "Заявка не списывает средства и не открывает вклад. После отправки с вами свяжется администратор для дальнейшего оформления." : "Submitting a request does not debit funds or open an investment. An administrator will contact you to continue the process."}
        </div>
      </div>
    </div>
  );
}


function getAssetPrecision(asset: string): number {
  const precision: Record<string, number> = {
    RUB: 2, USD: 2, EUR: 2, USDT: 6, GRAMM: 9, BTC: 8, SOL: 9, ETH: 18,
  };
  return precision[asset] ?? 2;
}

function formatMoney(value: number, asset: string, language: "ru" | "en"): string {
  return `${new Intl.NumberFormat(language === "ru" ? "ru-RU" : "en-GB", {
    maximumFractionDigits: getAssetPrecision(asset),
  }).format(value)} ${asset}`;
}

function getFundingLabel(method: string, language: "ru" | "en"): string {
  if (method === "cash") return language === "ru" ? "Наличными" : "Cash";
  if (method === "transfer") return language === "ru" ? "Перевод" : "Transfer";
  return method;
}

function InvestmentApplication({
  product,
  language,
  sessionToken,
  onClose,
}: {
  product: InvestmentProduct;
  language: "ru" | "en";
  sessionToken?: string;
  onClose: () => void;
}) {
  const t = TEXT[language];
  const ru = language === "ru";
  const isCashProduct = product.code === "cash_fixed";
  const assets = isCashProduct ? ["RUB"] : product.allowed_assets;
  const terms = isCashProduct
    ? [12]
    : Array.from(
        { length: Math.max(0, product.max_term_months - product.min_term_months + 1) },
        (_, index) => product.min_term_months + index,
      );
  const payoutModes = isCashProduct ? ["monthly"] : product.allowed_payout_modes;
  const fundingMethods = isCashProduct ? ["cash"] : product.allowed_funding_methods;

  const [asset, setAsset] = useState(assets[0] || "");
  const [term, setTerm] = useState(terms[0] || product.min_term_months);
  const [payoutMode, setPayoutMode] = useState(payoutModes[0] || "");
  const [fundingMethod, setFundingMethod] = useState(fundingMethods[0] || "");
  const [amount, setAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedReference, setSubmittedReference] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState(
    () => createInvestmentOperationKey(),
  );

  const minimum = Number(product.minimum_amounts?.[asset] ?? 0);
  const cashMinimum = isCashProduct ? Math.max(minimum, 450000) : minimum;
  const effectiveMinimum = cashMinimum;
  const normalizedAmount = amount.trim().replace(",", ".");
  const amountNumber = normalizedAmount ? Number(normalizedAmount) : 0;
  const rate = getRateValue(product, payoutMode, term);
  const monthlyIncome = rate !== null && amountNumber > 0
    ? amountNumber * rate / 100
    : 0;
  const estimatedTotal = monthlyIncome * term;
  const validAmount = Number.isFinite(amountNumber) &&
    amountNumber >= effectiveMinimum &&
    new RegExp(`^\\d+(?:\\.\\d{0,${getAssetPrecision(asset)}})?$`).test(normalizedAmount);

  const submit = async () => {
    if (!sessionToken || !asset || !payoutMode || !fundingMethod || !validAmount) {
      setError(!validAmount ? t.amountInvalid : t.selectAll);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const result = await createInvestmentRequest(sessionToken, {
        product_code: product.code,
        asset_code: asset,
        requested_amount: normalizedAmount,
        term_months: term,
        payout_mode: payoutMode,
        funding_method: fundingMethod,
        idempotency_key: idempotencyKey,
      });

      const requestObject = result.request && typeof result.request === "object"
        ? result.request as Record<string, unknown>
        : result;
      const reference = typeof requestObject.reference_code === "string"
        ? requestObject.reference_code
        : typeof requestObject.id === "string"
          ? requestObject.id
          : null;

      if (!reference) {
        throw new Error("REQUEST_REFERENCE_MISSING");
      }
      setSubmittedReference(reference);
    } catch (submitError) {
      console.error("IVFORGE investment application failed:", submitError);
      setError(
        submitError instanceof InvestmentApiError
          ? submitError.message
          : t.submitError,
      );
    } finally {
      setSubmitting(false);
    }
  };

  const contactMessage = submittedReference
    ? (ru
      ? `Здравствуйте! Я отправил заявку на открытие инвестиционного вклада № ${submittedReference}. Прошу связаться со мной для дальнейшего оформления.`
      : `Hello! I submitted an investment application № ${submittedReference}. Please contact me to continue.`)
    : "";
  const contactUrl = `https://t.me/ivforge?text=${encodeURIComponent(contactMessage)}`;

  const inputStyle: React.CSSProperties = {
    width: "100%",
    boxSizing: "border-box",
    border: `1px solid ${COLORS.border}`,
    borderRadius: "12px",
    padding: "13px 14px",
    background: "#090C09",
    color: COLORS.text,
    fontSize: "15px",
    outline: "none",
  };
  const labelStyle: React.CSSProperties = {
    display: "block",
    color: COLORS.muted,
    fontSize: "11px",
    fontWeight: 700,
    marginBottom: "8px",
  };
  const optionStyle = (selected: boolean): React.CSSProperties => ({
    border: `1px solid ${selected ? "rgba(182,255,0,0.7)" : COLORS.border}`,
    borderRadius: "11px",
    padding: "10px 12px",
    background: selected ? "rgba(182,255,0,0.09)" : COLORS.cardSecondary,
    color: selected ? COLORS.accent : COLORS.text,
    fontSize: "12px",
    fontWeight: 750,
    cursor: "pointer",
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={submittedReference ? t.submittedTitle : t.applicationTitle}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10001,
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        padding: "10px",
        background: "rgba(0,0,0,0.82)",
        backdropFilter: "blur(8px)",
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !submitting) onClose();
      }}
    >
      <div style={{
        width: "100%",
        maxWidth: "540px",
        maxHeight: "92vh",
        overflowY: "auto",
        boxSizing: "border-box",
        padding: "20px",
        border: `1px solid ${COLORS.border}`,
        borderRadius: "23px 23px 16px 16px",
        background: "linear-gradient(160deg, #171C17 0%, #090B09 76%)",
        color: COLORS.text,
        boxShadow: "0 25px 80px rgba(0,0,0,0.65)",
      }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "12px", marginBottom: "20px" }}>
          <div>
            <div style={{ color: COLORS.muted, fontSize: "10px", fontWeight: 800, letterSpacing: "0.9px", marginBottom: "7px" }}>
              {ru ? "IVFORGE • ИНВЕСТИЦИИ" : "IVFORGE • INVESTMENTS"}
            </div>
            <div style={{ fontSize: "20px", fontWeight: 850 }}>{submittedReference ? t.submittedTitle : t.applicationTitle}</div>
            {!submittedReference && <div style={{ color: COLORS.accent, fontSize: "13px", fontWeight: 750, marginTop: "5px" }}>{getProductName(product, language)}</div>}
          </div>
          {!submittedReference && (
            <button type="button" onClick={onClose} disabled={submitting} aria-label={t.close} style={{ border: `1px solid ${COLORS.border}`, background: "#101410", color: COLORS.text, width: "34px", height: "34px", borderRadius: "50%", fontSize: "20px", cursor: "pointer" }}>×</button>
          )}
        </div>

        {submittedReference ? (
          <div>
            <div style={{ textAlign: "center", padding: "12px 4px 20px" }}>
              <div style={{ color: COLORS.accent, fontSize: "42px", lineHeight: 1, marginBottom: "14px" }}>✓</div>
              <div style={{ color: COLORS.muted, fontSize: "13px", lineHeight: 1.55 }}>{t.submittedText}</div>
            </div>
            <div style={{ padding: "15px", border: `1px solid ${COLORS.border}`, borderRadius: "14px", background: COLORS.card }}>
              <div style={{ color: COLORS.muted, fontSize: "10px", marginBottom: "6px" }}>{t.requestNumber}</div>
              <div style={{ color: COLORS.accent, fontSize: "17px", fontWeight: 850, overflowWrap: "anywhere" }}>{submittedReference}</div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "15px", gap: "12px" }}>
                <span style={{ color: COLORS.muted, fontSize: "12px" }}>{t.requestStatus}</span>
                <span style={{ color: COLORS.accent, fontSize: "12px", fontWeight: 800 }}>● {t.pending}</span>
              </div>
            </div>
            <a href={contactUrl} target="_blank" rel="noreferrer" style={{
              display: "flex", alignItems: "center", justifyContent: "center",
              marginTop: "16px", padding: "15px", borderRadius: "13px",
              background: COLORS.accent, color: "#10140B", fontSize: "13px",
              fontWeight: 850, textDecoration: "none",
            }}>{t.contactAdmin}</a>
            <button type="button" onClick={onClose} style={{
              width: "100%", marginTop: "10px", padding: "13px",
              border: `1px solid ${COLORS.border}`, borderRadius: "12px",
              background: "transparent", color: COLORS.text, fontSize: "12px",
              fontWeight: 750, cursor: "pointer",
            }}>{t.backToCatalog}</button>
          </div>
        ) : (
          <>
            <div style={{ display: "grid", gap: "17px" }}>
              <div>
                <label style={labelStyle}>{t.chooseAsset}</label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {assets.map((item) => (
                    <button type="button" key={item} onClick={() => { setAsset(item); setAmount(""); setError(null); setIdempotencyKey(createInvestmentOperationKey()); }} style={optionStyle(asset === item)}>{item}</button>
                  ))}
                </div>
              </div>

              <div>
                <label style={labelStyle}>{t.chooseTerm}</label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {terms.map((item) => (
                    <button type="button" key={item} onClick={() => { setTerm(item); setError(null); setIdempotencyKey(createInvestmentOperationKey()); }} style={optionStyle(term === item)}>{item} {t.months}</button>
                  ))}
                </div>
              </div>

              <div>
                <label style={labelStyle}>{t.enterAmount}</label>
                <input
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={amount}
                  onChange={(event) => { setAmount(event.target.value.replace(/[^\d.,]/g, "")); setError(null); setIdempotencyKey(createInvestmentOperationKey()); }}
                  placeholder={`${t.minAmount}: ${formatAmount(effectiveMinimum, asset)}`}
                  style={inputStyle}
                />
                <div style={{ color: COLORS.muted, fontSize: "10px", marginTop: "7px" }}>
                  {t.minAmount}: {formatAmount(effectiveMinimum, asset)}
                </div>
              </div>

              <div>
                <label style={labelStyle}>{t.choosePayout}</label>
                <div style={{ display: "grid", gap: "8px" }}>
                  {payoutModes.map((mode) => (
                    <button type="button" key={mode} onClick={() => { setPayoutMode(mode); setError(null); setIdempotencyKey(createInvestmentOperationKey()); }} style={{ ...optionStyle(payoutMode === mode), textAlign: "left" }}>
                      {getPayoutModeLabel(mode, language)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={labelStyle}>{t.chooseFunding}</label>
                <div style={{ display: "grid", gap: "8px" }}>
                  {fundingMethods.map((method) => (
                    <button type="button" key={method} onClick={() => { setFundingMethod(method); setError(null); setIdempotencyKey(createInvestmentOperationKey()); }} style={{ ...optionStyle(fundingMethod === method), textAlign: "left" }}>
                      {getFundingLabel(method, language)}
                    </button>
                  ))}
                </div>
                {isCashProduct && <div style={{ color: COLORS.muted, fontSize: "10px", marginTop: "7px" }}>{t.cashLocation}</div>}
              </div>

              <div style={{ padding: "15px", borderRadius: "15px", border: "1px solid rgba(182,255,0,0.22)", background: "rgba(182,255,0,0.045)" }}>
                <div style={{ color: COLORS.muted, fontSize: "10px", fontWeight: 800, letterSpacing: "0.8px", marginBottom: "12px" }}>{ru ? "ПРЕДВАРИТЕЛЬНЫЙ РАСЧЁТ" : "ESTIMATED CALCULATION"}</div>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", marginBottom: "9px" }}>
                  <span style={{ color: COLORS.muted, fontSize: "11px" }}>{t.rate}</span>
                  <strong style={{ color: COLORS.accent, fontSize: "13px" }}>{rate === null ? "—" : `${formatRate(rate, language)}%`}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", marginBottom: "9px" }}>
                  <span style={{ color: COLORS.muted, fontSize: "11px" }}>{t.estimatedMonthly}</span>
                  <strong style={{ color: COLORS.text, fontSize: "12px" }}>{amountNumber > 0 && rate !== null ? formatMoney(monthlyIncome, asset, language) : "—"}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
                  <span style={{ color: COLORS.muted, fontSize: "11px" }}>{t.estimatedTotal}</span>
                  <strong style={{ color: COLORS.text, fontSize: "12px", textAlign: "right" }}>{amountNumber > 0 && rate !== null ? formatMoney(estimatedTotal, asset, language) : "—"}</strong>
                </div>
                {payoutMode === "maturity" && <div style={{ color: COLORS.muted, fontSize: "10px", marginTop: "10px" }}>{t.estimatedAtEnd}</div>}
                {payoutMode === "daily" && <div style={{ color: COLORS.muted, fontSize: "10px", marginTop: "10px" }}>{ru ? "Расчёт ежедневных начислений зависит от фактического количества дней каждого месяца." : "Daily accrual depends on the actual number of days in each month."}</div>}
              </div>

              <div style={{ color: COLORS.muted, fontSize: "10px", lineHeight: 1.5 }}>{t.termsNotice}</div>
              {error && <div role="alert" style={{ color: COLORS.danger, fontSize: "12px", lineHeight: 1.4 }}>{error}</div>}
            </div>

            <div style={{ position: "sticky", bottom: "-20px", margin: "17px -20px -20px", padding: "12px 20px 20px", background: "linear-gradient(180deg, rgba(9,11,9,0.88), #090B09 30%)", borderTop: `1px solid ${COLORS.border}` }}>
              <button type="button" onClick={() => void submit()} disabled={submitting || !validAmount || !sessionToken || !asset || !payoutMode || !fundingMethod} style={{
                width: "100%", padding: "15px", border: "none", borderRadius: "13px",
                background: submitting || !validAmount ? "#53613D" : COLORS.accent,
                color: "#10140B", fontSize: "13px", fontWeight: 900,
                cursor: submitting || !validAmount ? "not-allowed" : "pointer",
                opacity: submitting ? 0.75 : 1,
              }}>{submitting ? t.submitting : t.submit}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const smallLabel: React.CSSProperties = {
  color: COLORS.muted,
  fontSize: "11px",
  marginBottom: "6px",
};

const valueStyle: React.CSSProperties = {
  color: COLORS.text,
  fontSize: "14px",
  fontWeight: 700,
  overflowWrap: "anywhere",
};

const smallValue: React.CSSProperties = {
  color: COLORS.text,
  fontSize: "12px",
  fontWeight: 600,
  lineHeight: 1.4,
};

const tagStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  padding: "7px 10px",
  borderRadius: "9px",
  border: `1px solid ${COLORS.border}`,
  background: COLORS.cardSecondary,
  color: COLORS.text,
  fontSize: "11px",
  fontWeight: 650,
};

const detailTileStyle: React.CSSProperties = {
  minWidth: 0,
  padding: "13px",
  borderRadius: "13px",
  border: `1px solid ${COLORS.border}`,
  background: "rgba(255,255,255,0.025)",
};

const detailHeadingStyle: React.CSSProperties = {
  color: COLORS.muted,
  fontSize: "10px",
  fontWeight: 800,
  letterSpacing: "0.8px",
  marginBottom: "9px",
};


function getRequestStatusLabel(status: string, language: "ru" | "en"): string {
  const labels: Record<string, { ru: string; en: string }> = {
    submitted: { ru: "На рассмотрении", en: "Under review" },
    contacted: { ru: "Администратор связался", en: "Administrator contacted" },
    awaiting_payment: { ru: "Ожидает оплаты", en: "Awaiting payment" },
    opened: { ru: "Вклад открыт", en: "Investment opened" },
    rejected: { ru: "Отклонена", en: "Rejected" },
    cancelled: { ru: "Отменена", en: "Cancelled" },
  };
  return labels[status]?.[language] ?? status;
}

function getRequestStatusColor(status: string): string {
  if (status === "opened") return COLORS.accent;
  if (status === "rejected" || status === "cancelled") return COLORS.danger;
  if (status === "awaiting_payment" || status === "contacted") return "#E7B85B";
  return COLORS.muted;
}

function InvestmentRequestCard({
  request,
  language,
}: {
  request: import("../investmentsApi").InvestmentRequest;
  language: "ru" | "en";
}) {
  const t = TEXT[language];
  const ru = language === "ru";
  const [expanded, setExpanded] = useState(false);
  const statusColor = getRequestStatusColor(request.status);
  const date = new Date(request.created_at);
  const dateLabel = Number.isNaN(date.getTime())
    ? request.created_at
    : new Intl.DateTimeFormat(ru ? "ru-RU" : "en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(date);
  const payoutLabel = request.payout_mode === "monthly"
    ? (ru ? "Ежемесячно" : "Monthly")
    : request.payout_mode === "at_end"
      ? (ru ? "В конце срока" : "At maturity")
      : request.payout_mode;
  const fundingLabel = request.funding_method === "cash"
    ? (ru ? "Наличными" : "Cash")
    : request.funding_method === "transfer"
      ? (ru ? "Перевод" : "Transfer")
      : request.funding_method;

  const detailRow = (label: string, value: string) => (
    <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", padding: "8px 0" }}>
      <span style={{ color: COLORS.muted, fontSize: "12px" }}>{label}</span>
      <span style={{ color: COLORS.text, fontSize: "12px", fontWeight: 700, textAlign: "right" }}>{value}</span>
    </div>
  );

  return (
    <div style={{
      border: `1px solid ${COLORS.border}`,
      borderRadius: "15px",
      background: COLORS.card,
      padding: "15px",
      marginBottom: "10px",
    }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "12px" }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ color: COLORS.muted, fontSize: "10px", fontWeight: 750, letterSpacing: "0.5px", marginBottom: "7px" }}>
            {request.reference_code || request.id}
          </div>
          <div style={{ color: COLORS.text, fontSize: "15px", fontWeight: 800, marginBottom: "5px" }}>
            {request.product_name_snapshot}
          </div>
          <div style={{ color: COLORS.text, fontSize: "18px", fontWeight: 850 }}>
            {formatMoney(Number(request.requested_amount), request.asset_code, language)}
          </div>
        </div>
        <span style={{
          flexShrink: 0,
          border: `1px solid ${statusColor}55`,
          borderRadius: "999px",
          padding: "6px 9px",
          color: statusColor,
          background: `${statusColor}12`,
          fontSize: "10px",
          fontWeight: 800,
          textAlign: "center",
        }}>
          {getRequestStatusLabel(request.status, language)}
        </span>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: "10px", marginTop: "13px", paddingTop: "11px", borderTop: `1px solid ${COLORS.border}` }}>
        <span style={{ color: COLORS.muted, fontSize: "11px" }}>{dateLabel}</span>
        <button type="button" onClick={() => setExpanded((value) => !value)} style={{
          border: 0, background: "transparent", color: COLORS.accent, fontSize: "11px", fontWeight: 800, padding: 0,
        }}>
          {expanded ? (ru ? "Свернуть" : "Hide") : (ru ? "Подробнее ↓" : "Details ↓")}
        </button>
      </div>
      {expanded && (
        <div style={{ marginTop: "10px", borderTop: `1px solid ${COLORS.border}`, paddingTop: "8px" }}>
          {detailRow(t.requestDate, dateLabel)}
          {detailRow(t.requestProduct, request.product_name_snapshot)}
          {detailRow(t.requestAmount, formatMoney(Number(request.requested_amount), request.asset_code, language))}
          {detailRow(t.term, `${request.term_months} ${t.months}`)}
          {detailRow(t.requestRate, `${Number(request.monthly_rate_percent).toLocaleString(ru ? "ru-RU" : "en-GB")}%`)}
          {detailRow(t.requestPayout, payoutLabel)}
          {detailRow(t.requestFunding, fundingLabel)}
          {request.payment_instructions && (
            <div style={{ marginTop: "8px", padding: "11px", borderRadius: "10px", background: COLORS.cardSecondary }}>
              <div style={{ color: COLORS.muted, fontSize: "10px", fontWeight: 800, marginBottom: "6px" }}>{t.requestPaymentInfo}</div>
              <div style={{ color: COLORS.text, fontSize: "12px", lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{request.payment_instructions}</div>
            </div>
          )}
          {request.rejection_reason && (
            <div style={{ marginTop: "8px", padding: "11px", borderRadius: "10px", background: "rgba(255,119,119,0.08)" }}>
              <div style={{ color: COLORS.danger, fontSize: "10px", fontWeight: 800, marginBottom: "6px" }}>{t.requestRejection}</div>
              <div style={{ color: COLORS.text, fontSize: "12px", lineHeight: 1.5 }}>{request.rejection_reason}</div>
            </div>
          )}
          {request.status !== "opened" && request.status !== "rejected" && request.status !== "cancelled" && (
            <a
              href={`https://t.me/ivforge?text=${encodeURIComponent(ru
                ? `Здравствуйте! Прошу уточнить статус моей инвестиционной заявки № ${request.reference_code || request.id}.`
                : `Hello! Please update me on my investment application № ${request.reference_code || request.id}.`)}`}
              target="_blank"
              rel="noreferrer"
              style={{ display: "block", marginTop: "12px", textAlign: "center", border: `1px solid ${COLORS.accent}`, borderRadius: "10px", padding: "11px", color: COLORS.accent, textDecoration: "none", fontSize: "12px", fontWeight: 800 }}
            >
              {t.contactAdmin}
            </a>
          )}
        </div>
      )}
    </div>
  );
}

export default function Investments({
  language,
  sessionToken,
}: InvestmentsProps) {
  const t = TEXT[language];

  const [products, setProducts] = useState<InvestmentProduct[]>([]);
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [requests, setRequests] = useState<import("../investmentsApi").InvestmentRequest[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeInvestmentIndex, setActiveInvestmentIndex] = useState(0);
  const [selectedProduct, setSelectedProduct] = useState<InvestmentProduct | null>(null);
  const [applicationProduct, setApplicationProduct] = useState<InvestmentProduct | null>(null);
  const [selectedInvestment, setSelectedInvestment] = useState<Investment | null>(null);
  const [investmentPayouts, setInvestmentPayouts] = useState<InvestmentPayout[]>([]);
  const [payoutsLoading, setPayoutsLoading] = useState(false);
  const [payoutsError, setPayoutsError] = useState(false);

  const openInvestmentDetails = async (investment: Investment) => {
    setSelectedInvestment(investment);
    setInvestmentPayouts([]);
    setPayoutsLoading(true);
    setPayoutsError(false);
    if (!sessionToken) {
      setPayoutsLoading(false);
      setPayoutsError(true);
      return;
    }
    try {
      const result = await getMyInvestmentPayouts(sessionToken, {
        page: 1,
        pageSize: 100,
        investmentId: investment.id,
      });
      setInvestmentPayouts(result.payouts);
    } catch (err) {
      console.error("IVFORGE investment payout loading failed:", err);
      setPayoutsError(true);
    } finally {
      setPayoutsLoading(false);
    }
  };

  const loadData = useCallback(async () => {
    if (!sessionToken) {
      setError(
        language === "ru"
          ? "Не найдена активная сессия IVFORGE."
          : "Active IVFORGE session not found.",
      );
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [productsResult, investmentsResult, requestsResult] = await Promise.all([
        getInvestmentProducts(sessionToken),
        getMyInvestments(sessionToken, {
          page: 1,
          pageSize: 50,
        }),
        getMyInvestmentRequests(sessionToken, {
          page: 1,
          pageSize: 50,
        }),
      ]);

      setProducts(productsResult);
      setInvestments(investmentsResult.investments);
      setRequests(requestsResult.requests);
      setActiveInvestmentIndex(0);
    } catch (err) {
      console.error("IVFORGE investments loading failed:", err);

      if (err instanceof InvestmentApiError) {
        setError(err.message);
      } else {
        setError(t.error);
      }
    } finally {
      setLoading(false);
    }
  }, [sessionToken, language, t.error]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const activeInvestments = investments.filter((investment) =>
    ["active", "opened"].includes(investment.status),
  );

  if (loading) {
    return (
      <div style={pageStyle}>
        <h1 style={pageTitle}>{t.title}</h1>
        <div style={messageStyle}>{t.loading}</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={pageStyle}>
        <h1 style={pageTitle}>{t.title}</h1>

        <div style={messageStyle}>
          <div style={{ color: COLORS.danger, marginBottom: "15px" }}>
            {error}
          </div>

          <button
            type="button"
            onClick={() => void loadData()}
            style={retryButton}
          >
            {t.retry}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={pageStyle}>
      <h1 style={pageTitle}>{t.title}</h1>

      <section style={sectionStyle}>
        <h2 style={sectionTitle}>{t.activeTitle}</h2>

        {activeInvestments.length === 0 ? (
          <div style={emptyStyle}>
            <div
              style={{
                fontSize: "15px",
                fontWeight: 750,
                color: COLORS.text,
                marginBottom: "8px",
              }}
            >
              {t.noInvestments}
            </div>

            <div
              style={{
                color: COLORS.muted,
                fontSize: "13px",
                lineHeight: 1.5,
              }}
            >
              {t.noInvestmentsHint}
            </div>
          </div>
        ) : (
          <>
            <div
              id="ivforge-investments-carousel"
              style={carouselStyle}
              onScroll={(event) => {
                const element = event.currentTarget;
                const firstCard = element.firstElementChild as HTMLElement | null;

                if (!firstCard) return;

                const cardWidth = firstCard.offsetWidth + 12;

                setActiveInvestmentIndex(
                  Math.min(
                    activeInvestments.length - 1,
                    Math.max(0, Math.round(element.scrollLeft / cardWidth)),
                  ),
                );
              }}
            >
              {activeInvestments.map((investment) => (
                <InvestmentCard
                  key={investment.id}
                  investment={investment}
                  language={language}
                  onClick={() => void openInvestmentDetails(investment)}
                />
              ))}
            </div>

            {activeInvestments.length > 1 && (
              <div style={dotsContainer}>
                {activeInvestments.map((investment, index) => (
                  <button
                    key={investment.id}
                    type="button"
                    aria-label={`Investment ${index + 1}`}
                    onClick={() => {
                      const container = document.getElementById(
                        "ivforge-investments-carousel",
                      );

                      const card = container?.children[index] as
                        | HTMLElement
                        | undefined;

                      card?.scrollIntoView({
                        behavior: "smooth",
                        block: "nearest",
                        inline: "start",
                      });
                    }}
                    style={{
                      ...dotStyle,
                      background:
                        index === activeInvestmentIndex
                          ? COLORS.accent
                          : "#424A40",
                    }}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </section>

      <section style={sectionStyle}>
        <h2 style={sectionTitle}>{t.requestsTitle}</h2>
        {requests.filter((request) => request.status !== "opened").length === 0 ? (
          <div style={emptyStyle}>{t.noRequests}</div>
        ) : (
          requests.filter((request) => request.status !== "opened").map((request) => (
            <InvestmentRequestCard
              key={request.id}
              request={request}
              language={language}
            />
          ))
        )}
      </section>

      <section style={sectionStyle}>
        <h2 style={sectionTitle}>{t.productsTitle}</h2>

        {products.length === 0 ? (
          <div style={emptyStyle}>{t.noProducts}</div>
        ) : (
          products.map((product) => (
            <ProductCard
              key={product.code}
              product={product}
              language={language}
              onSelect={() => setSelectedProduct(product)}
              onOpen={() => setApplicationProduct(product)}
            />
          ))
        )}
      </section>

      {selectedInvestment && (
        <InvestmentDetails
          investment={selectedInvestment}
          payouts={investmentPayouts}
          payoutsLoading={payoutsLoading}
          payoutsError={payoutsError}
          language={language}
          onClose={() => setSelectedInvestment(null)}
        />
      )}

      {selectedProduct && (
        <ProductDetails
          product={selectedProduct}
          language={language}
          onClose={() => setSelectedProduct(null)}
        />
      )}

      {applicationProduct && (
        <InvestmentApplication
          product={applicationProduct}
          language={language}
          sessionToken={sessionToken}
          onClose={() => setApplicationProduct(null)}
        />
      )}
    </div>
  );
}

const pageStyle: React.CSSProperties = {
  width: "100%",
  minWidth: 0,
  boxSizing: "border-box",
  padding: "4px 0 28px",
  color: COLORS.text,
};

const pageTitle: React.CSSProperties = {
  margin: "0 0 27px",
  color: COLORS.text,
  fontSize: "25px",
  fontWeight: 800,
  letterSpacing: "-0.5px",
};

const sectionStyle: React.CSSProperties = {
  marginBottom: "30px",
  minWidth: 0,
};

const sectionTitle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "9px",
  margin: "0 0 15px",
  color: COLORS.text,
  fontSize: "12px",
  fontWeight: 800,
  letterSpacing: "0.8px",
};

const messageStyle: React.CSSProperties = {
  padding: "22px",
  borderRadius: "16px",
  border: `1px solid ${COLORS.border}`,
  background: COLORS.card,
  color: COLORS.muted,
  fontSize: "13px",
  textAlign: "center",
};

const emptyStyle: React.CSSProperties = {
  padding: "22px",
  borderRadius: "16px",
  border: `1px solid ${COLORS.border}`,
  background: COLORS.card,
  color: COLORS.muted,
  fontSize: "13px",
  lineHeight: 1.5,
};

const carouselStyle: React.CSSProperties = {
  display: "flex",
  gap: "12px",
  overflowX: "auto",
  overflowY: "hidden",
  scrollSnapType: "x mandatory",
  scrollBehavior: "smooth",
  paddingBottom: "8px",
  scrollbarWidth: "none",
};

const dotsContainer: React.CSSProperties = {
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  gap: "8px",
  marginTop: "13px",
};

const dotStyle: React.CSSProperties = {
  width: "7px",
  height: "7px",
  padding: 0,
  border: "none",
  borderRadius: "50%",
  cursor: "pointer",
};

const retryButton: React.CSSProperties = {
  padding: "11px 22px",
  border: "none",
  borderRadius: "10px",
  background: COLORS.accent,
  color: "#10140B",
  fontSize: "13px",
  fontWeight: 800,
  cursor: "pointer",
};
