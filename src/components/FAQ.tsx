"use client";

import { useState } from "react";

export type FaqItem = {
  q: string;
  a: string;
};

const defaultFaqs: FaqItem[] = [
  {
    q: "Why real-time vs. a regular AI notetaker?",
    a: "Most AI tools summarize calls after they end. Replii coaches you during the call — when you actually need the words. It's the difference between a post-game recap and a coach in your ear.",
  },
  {
    q: "Who is Replii for?",
    a: "Replii is built for sales reps, account executives, and founders who run live calls and want sharper responses without sounding scripted.",
  },
  {
    q: "Is Replii free?",
    a: "Replii offers a free starter tier with limited AI responses. Pro and Lifetime unlock unlimited coaching, custom playbooks, and 24/7 support.",
  },
  {
    q: "Is my call history saved?",
    a: "Every call is saved with transcripts, coaching suggestions, and deal scores. Review past sessions in your dashboard to see what worked.",
  },
  {
    q: "What languages and apps are supported?",
    a: "Replii works on Mac and Windows with Zoom, Google Meet, Microsoft Teams, Webex, and any browser-based calling tool. Real-time transcription is available across 12+ languages. The native app is desktop-only.",
  },
  {
    q: "Can I talk to customer support?",
    a: "Yes. Pro and Lifetime customers get 24/7 support. Email us anytime at support@replii.ai.",
  },
];

export function FAQ({
  faqs = defaultFaqs,
  id = "faq",
  className = "bg-white",
}: {
  faqs?: readonly FaqItem[];
  id?: string;
  className?: string;
}) {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <section id={id} className={className}>
      <div className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 sm:py-24 md:py-32">
        <h2 className="text-[1.65rem] font-semibold tracking-[-0.03em] text-[#0a0a0a] sm:text-[2rem] md:text-[2.5rem]">
          Frequently asked questions
        </h2>

        <div className="mt-8 border-t border-[#ececef] sm:mt-12">
          {faqs.map((faq, i) => (
            <div key={faq.q} className="border-b border-[#ececef]">
              <button
                type="button"
                onClick={() => setOpen(open === i ? null : i)}
                className="flex min-h-[52px] w-full items-center justify-between gap-4 py-4 text-left sm:gap-6 sm:py-5 md:py-6"
              >
                <span className="text-[14px] font-normal text-[#0a0a0a] sm:text-[15px] md:text-[16px]">
                  {faq.q}
                </span>
                <ChevronIcon
                  className={`h-4 w-4 shrink-0 text-[#a1a1aa] transition-transform duration-200 ${
                    open === i ? "rotate-180" : ""
                  }`}
                />
              </button>
              {open === i ? (
                <p className="pb-4 pr-8 text-[13px] leading-[1.65] text-[#71717a] sm:pb-5 sm:pr-10 sm:text-[14px] md:pb-6 md:text-[15px]">
                  {faq.a}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ChevronIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}
