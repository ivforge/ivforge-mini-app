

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
