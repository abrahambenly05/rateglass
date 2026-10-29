export function Footer() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-3 px-6 py-6 text-sm text-muted">
        <span>
          <strong className="text-ink">RateGlass</strong> · Exchange rates, crystal clear
        </span>
        <span>
          Reference rates from ECB and Bank Indonesia via Frankfurter. Not transaction rates.
        </span>
      </div>
    </footer>
  );
}
