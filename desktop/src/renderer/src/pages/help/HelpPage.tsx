import { PageHeader } from "../../components/ui";

const FAQ = [
  {
    q: "How do I start Landed on a interview?",
    a: "Click Start Landed from the dashboard or Upcoming tab. The overlay appears on your screen and begins listening automatically.",
  },
  {
    q: "Is my call history saved?",
    a: "Every call is saved with transcripts, coaching suggestions, and interview scores. Review past sessions in your dashboard to see what worked.",
  },
  {
    q: "Does Landed join my calls?",
    a: "Never. Landed runs locally on your machine. No bots, no extra participants.",
  },
  {
    q: "Which interview modes should I use?",
    a: "Use Discovery for first calls, Demo for product walkthroughs, Negotiation for pricing conversations, and Enterprise for multi-stakeholder deals.",
  },
  {
    q: "How do I customize coaching for my team?",
    a: "Go to Customize Landed to switch modes, edit the system prompt, and upload playbooks or battlecards.",
  },
];

export function HelpPage() {
  return (
    <div className="max-w-2xl">
      <PageHeader
        title="Help Center"
        description="Everything you need to pass more interviews with Landed."
      />

      <div className="space-y-4">
        {FAQ.map((item) => (
          <details
            key={item.q}
            className="group rounded-2xl border border-zinc-200 bg-white"
          >
            <summary className="cursor-pointer px-5 py-4 text-[14px] font-medium text-zinc-900">
              {item.q}
            </summary>
            <p className="border-t border-zinc-100 px-5 pb-4 pt-3 text-[13px] leading-relaxed text-zinc-600">
              {item.a}
            </p>
          </details>
        ))}
      </div>

      <div className="mt-8 rounded-2xl border border-zinc-200 bg-zinc-50 p-6 text-center">
        <p className="text-[14px] font-medium text-zinc-800">Need more help?</p>
        <p className="mt-1 text-[13px] text-zinc-500">
          Email support@landed-ai.com — we respond within 24 hours.
        </p>
      </div>
    </div>
  );
}
