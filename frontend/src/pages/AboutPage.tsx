import type { ReactNode } from "react";
import { Link } from "react-router-dom";

const SOURCES = [
  {
    name: "European Central Bank",
    description:
      "Euro reference rates for major world currencies, published every working day, with a long history.",
  },
  {
    name: "Bank Indonesia",
    description:
      "Rupiah reference rates published every working day, the most relevant source for IDR pairs.",
  },
];

const STEPS = [
  {
    title: "Scheduled sync",
    description:
      "Twice every weekday, a sync job fetches the latest rates from both sources and saves them.",
  },
  {
    title: "Stored history",
    description:
      "Every rate is kept in the database, so charts load fast even if a source is down.",
  },
  {
    title: "Alerts checked",
    description: "After each sync, your alerts are compared with the new rates.",
  },
];

const LINK_CLASS = "font-semibold text-primary-dark hover:underline";

const FAQS: { question: string; answer: ReactNode }[] = [
  {
    question: "What is a reference rate?",
    answer:
      "An official rate a central bank publishes for information. Banks and money changers add their own margin, so the rate you get when exchanging money will be different.",
  },
  {
    question: "Are the rates real-time?",
    answer:
      "No. They update once per working day. On weekends and holidays you'll see the last published rate.",
  },
  {
    question: "Why do ECB and Bank Indonesia show different numbers?",
    answer: (
      <>
        They publish at different times of day and use different market snapshots. The{" "}
        <Link to="/compare" className={LINK_CLASS}>
          Compare
        </Link>{" "}
        page shows the gap for each pair.
      </>
    ),
  },
  {
    question: "Which currencies are supported?",
    answer: (
      <>
        20 currencies against the Indonesian Rupiah. Not every currency is published by both
        sources: Bank Indonesia does not publish INR, and the ECB does not publish SAR. See the full
        list on the{" "}
        <Link to="/currencies" className={LINK_CLASS}>
          Currencies
        </Link>{" "}
        page.
      </>
    ),
  },
  {
    question: "How do rate alerts work?",
    answer:
      "Set a target for a currency pair and choose above or below. Alerts are checked twice every weekday, right after the latest rates are saved, and you get a notification when a target is reached.",
  },
  {
    question: "Can I buy or send money with RateGlass?",
    answer:
      "No. RateGlass only shows information. It never asks for bank, card or payment details.",
  },
  {
    question: "Is it free?",
    answer: "Yes. An account is only needed to save favorites and set alerts.",
  },
];

export function AboutPage() {
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-12">
      <section className="flex flex-col gap-4">
        <span className="self-start rounded-full bg-soft px-3 py-1.5 text-sm font-semibold text-primary-dark">
          About
        </span>
        <h1 className="text-4xl leading-tight font-bold tracking-tight">
          A clear view of official reference rates
        </h1>
        <p className="max-w-2xl text-lg leading-relaxed text-muted">
          RateGlass collects the daily reference rates published by central banks, stores their
          history, and shows them in one simple dashboard. It's a self-study project built with
          React, FastAPI and PostgreSQL.
        </p>
      </section>

      <section aria-labelledby="sources-heading" className="flex flex-col gap-4">
        <h2 id="sources-heading" className="text-2xl font-bold">
          Where the data comes from
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {SOURCES.map((source) => (
            <div
              key={source.name}
              className="flex flex-col gap-2 rounded-3xl border border-line bg-surface p-6"
            >
              <h3 className="text-lg font-bold">{source.name}</h3>
              <p className="text-muted">{source.description}</p>
            </div>
          ))}
        </div>
        <p className="text-sm text-muted">
          Both are fetched through the free, open-source{" "}
          <a href="https://frankfurter.dev" target="_blank" rel="noreferrer" className={LINK_CLASS}>
            Frankfurter API
          </a>
          .
        </p>
      </section>

      <section aria-labelledby="steps-heading" className="flex flex-col gap-4">
        <h2 id="steps-heading" className="text-2xl font-bold">
          How it works
        </h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              className="flex flex-col gap-3 rounded-3xl border border-line bg-surface p-6"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">
                {index + 1}
              </span>
              <h3 className="text-lg font-bold">{step.title}</h3>
              <p className="text-muted">{step.description}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="faq-heading" className="flex flex-col gap-4">
        <h2 id="faq-heading" className="text-2xl font-bold">
          Frequently asked questions
        </h2>
        <div className="flex flex-col gap-3">
          {FAQS.map((faq) => (
            <details
              key={faq.question}
              className="group rounded-2xl border border-line bg-surface px-6 py-4 open:border-primary"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
                {faq.question}
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5 shrink-0 text-primary transition-transform group-open:rotate-180"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </summary>
              <p className="mt-3 leading-relaxed text-muted">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
