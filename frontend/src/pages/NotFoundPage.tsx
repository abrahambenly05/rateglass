import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center gap-5 py-12 text-center">
      <svg
        viewBox="0 0 220 150"
        className="h-auto w-56"
        role="img"
        aria-label="A glass prism splitting a beam of light into three rays"
      >
        <path d="M10 78 L88 78" stroke="#C4B5FD" strokeWidth="4" strokeLinecap="round" />
        <path
          d="M110 22 L150 112 H70 Z"
          fill="#EDE9FE"
          stroke="#7C3AED"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <path d="M132 80 L210 52" stroke="#7C3AED" strokeWidth="4" strokeLinecap="round" />
        <path d="M134 88 L210 92" stroke="#A78BFA" strokeWidth="4" strokeLinecap="round" />
        <path
          d="M132 96 L200 130"
          stroke="#C4B5FD"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="2 10"
        />
      </svg>

      <span className="text-8xl font-bold tracking-tighter text-primary">404</span>
      <h1 className="text-3xl font-bold">This page slipped through the glass</h1>
      <p className="max-w-md text-lg text-muted">
        The link may be broken or the page may have moved. The rates are still where you left them.
      </p>

      <div className="mt-2 flex flex-wrap justify-center gap-3">
        <Link
          to="/"
          className="rounded-xl bg-primary px-5 py-3.5 font-semibold text-white hover:bg-primary-dark"
        >
          Back to home
        </Link>
        <Link
          to="/converter"
          className="rounded-xl border border-accent bg-surface px-5 py-3.5 font-semibold text-primary-dark hover:bg-soft"
        >
          Open converter
        </Link>
      </div>
    </section>
  );
}
