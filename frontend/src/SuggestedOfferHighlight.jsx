export default function SuggestedOfferHighlight({ title, savingKg, description, variant = "card" }) {
  if (!title) return null;

  return (
    <div className={`suggested-offer suggested-offer--${variant}`}>
      <div className="suggested-offer__head">
        <span className="suggested-offer__badge">
          <span className="suggested-offer__icon" aria-hidden="true">
            ★
          </span>
          Suggested offer
        </span>
        {savingKg > 0 && (
          <span className="suggested-offer__saving">{savingKg.toLocaleString()} kg CO₂/yr</span>
        )}
      </div>
      <p className="suggested-offer__title">{title}</p>
      {description && variant === "modal" && <p className="suggested-offer__desc">{description}</p>}
    </div>
  );
}
