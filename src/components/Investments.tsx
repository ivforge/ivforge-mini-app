
import { useCallback, useEffect, useState } from "react";

import {
  getInvestmentProducts,
  getMyInvestments,
  InvestmentApiError,
} from "../investmentsApi";
import type { InvestmentProduct, Investment } from "../investmentsApi";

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
  },
  en: {
    title: "Investments",
    activeTitle: "MY ACTIVE INVESTMENTS",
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

function formatOption(value: string): string {
  const labels: Record<string, string> = {
    monthly: "Ежемесячно",
    maturity: "В конце срока",
    daily: "Ежедневно",
    transfer: "Перевод",
    cash: "Наличные",
    bank: "Банковский перевод",
    crypto: "Криптовалютный перевод",
  };

  return labels[value] || value;
}

function InvestmentCard({
  investment,
  language,
}: {
  investment: Investment;
  language: "ru" | "en";
}) {
  const t = TEXT[language];

  return (
    <article
      style={{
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

function ProductCard({
  product,
  language,
}: {
  product: InvestmentProduct;
  language: "ru" | "en";
}) {
  const t = TEXT[language];

  const description = getProductDescription(product, language);

  return (
    <article
      style={{
        padding: "19px",
        borderRadius: "18px",
        border: `1px solid ${COLORS.border}`,
        background: COLORS.card,
        marginBottom: "12px",
      }}
    >
      <div
        style={{
          fontSize: "16px",
          fontWeight: 750,
          color: COLORS.text,
          marginBottom: "9px",
        }}
      >
        {getProductName(product, language)}
      </div>

      {description && (
        <p
          style={{
            color: COLORS.muted,
            fontSize: "13px",
            lineHeight: 1.55,
            margin: "0 0 17px",
            whiteSpace: "pre-line",
          }}
        >
          {description}
        </p>
      )}

      <div style={productInfoGrid}>
        <div>
          <div style={smallLabel}>{t.term}</div>
          <div style={valueStyle}>
            {product.min_term_months}–{product.max_term_months} {t.months}
          </div>
        </div>

        <div>
          <div style={smallLabel}>{t.productType}</div>
          <div style={valueStyle}>{product.product_type}</div>
        </div>
      </div>

      <div style={{ marginTop: "17px" }}>
        <div style={smallLabel}>{t.availableAssets}</div>

        <div style={tagContainer}>
          {product.allowed_assets.map((asset) => (
            <span key={asset} style={tagStyle}>
              {asset}
            </span>
          ))}
        </div>
      </div>

      <div style={{ marginTop: "16px" }}>
        <div style={smallLabel}>{t.minimum}</div>

        <div style={tagContainer}>
          {Object.entries(product.minimum_amounts).map(
            ([asset, amount]) => (
              <span key={asset} style={tagStyle}>
                {formatAmount(amount, asset)}
              </span>
            ),
          )}
        </div>
      </div>

      <div style={{ marginTop: "16px" }}>
        <div style={smallLabel}>{t.payoutModes}</div>

        <div style={tagContainer}>
          {product.allowed_payout_modes.map((mode) => (
            <span key={mode} style={tagStyle}>
              {language === "ru"
                ? formatOption(mode)
                : mode}
            </span>
          ))}
        </div>
      </div>

      <div style={{ marginTop: "16px" }}>
        <div style={smallLabel}>{t.fundingMethods}</div>

        <div style={tagContainer}>
          {product.allowed_funding_methods.map((method) => (
            <span key={method} style={tagStyle}>
              {language === "ru"
                ? formatOption(method)
                : method}
            </span>
          ))}
        </div>
      </div>

      {product.location_restriction && (
        <div style={{ marginTop: "16px" }}>
          <div style={smallLabel}>{t.location}</div>
          <div style={valueStyle}>
            {product.location_restriction}
          </div>
        </div>
      )}
    </article>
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

const productInfoGrid: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr",
  gap: "16px",
};

const tagContainer: React.CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: "7px",
  marginTop: "8px",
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

export default function Investments({
  language,
  sessionToken,
}: InvestmentsProps) {
  const t = TEXT[language];

  const [products, setProducts] = useState<InvestmentProduct[]>([]);
  const [investments, setInvestments] = useState<Investment[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeInvestmentIndex, setActiveInvestmentIndex] = useState(0);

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
      const [productsResult, investmentsResult] = await Promise.all([
        getInvestmentProducts(sessionToken),
        getMyInvestments(sessionToken, {
          page: 1,
          pageSize: 50,
        }),
      ]);

      setProducts(productsResult);
      setInvestments(investmentsResult.investments);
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
        <h2 style={sectionTitle}>{t.productsTitle}</h2>

        {products.length === 0 ? (
          <div style={emptyStyle}>{t.noProducts}</div>
        ) : (
          products.map((product) => (
            <ProductCard
              key={product.code}
              product={product}
              language={language}
            />
          ))
        )}
      </section>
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
