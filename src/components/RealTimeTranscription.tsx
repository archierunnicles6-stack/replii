const stats = [
  {
    value: "12+",
    title: "Languages",
    description:
      "We support over 12 different languages, including English, Chinese, Spanish, and more.",
  },
  {
    value: "300ms",
    title: "Response time",
    description:
      "We have the fastest live transcription available. Test us against any other competitor.",
  },
  {
    value: "95%",
    title: "Transcription accuracy",
    description:
      "Trusted by many teams for reliable transcription. All processed with industry-leading accuracy.",
  },
];

const summary = [
  "Discovery call with enterprise prospect on Q4 pipeline expansion.",
  "Archie walked through Replii's real-time coaching and manager review workflow.",
  "Dylan asked about CRM integration, security, and team rollout timeline.",
  "Next step: send pricing proposal and schedule a technical demo for the buying committee.",
];

export function RealTimeTranscription() {
  return (
    <section id="transcription" className="border-t border-[#f0f0f2] bg-white">
      <div className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 sm:py-24 md:py-32">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <TranscriptMockup />

          <div>
            <h2 className="text-[1.65rem] font-semibold leading-[1.2] tracking-[-0.03em] text-[#0a0a0a] sm:text-[2rem] sm:leading-[1.15] md:text-[2.5rem]">
              Real-time transcription
            </h2>

            <div className="mt-8 divide-y divide-[#ececef] sm:mt-10">
              {stats.map((stat) => (
                <div
                  key={stat.title}
                  className="grid grid-cols-1 gap-2 py-5 first:pt-0 last:pb-0 min-[400px]:grid-cols-[72px_1fr] min-[400px]:gap-5 sm:grid-cols-[88px_1fr] sm:gap-6 sm:py-7 md:grid-cols-[104px_1fr] md:gap-8"
                >
                  <p className="text-[1.75rem] font-semibold leading-none tracking-[-0.03em] text-[#0a0a0a] sm:text-[2rem] md:text-[2.25rem]">
                    {stat.value}
                  </p>
                  <div>
                    <h3 className="text-[14px] font-semibold text-[#0a0a0a] sm:text-[15px] md:text-[16px]">
                      {stat.title}
                    </h3>
                    <p className="mt-1.5 text-[13px] leading-[1.65] text-[#71717a] sm:mt-2 sm:text-[14px] md:text-[15px]">
                      {stat.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function TranscriptMockup() {
  return (
    <div className="rounded-[20px] bg-[#eef2f7] p-3 sm:rounded-[28px] sm:p-5 md:p-7">
      <div className="overflow-hidden rounded-[16px] border border-[#e4e4e7] bg-white shadow-[0_20px_60px_rgba(15,23,42,0.08)] sm:rounded-[22px]">
        <div className="border-b border-[#f0f0f2] px-4 py-3.5 sm:px-5 sm:py-4 md:px-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <p className="text-[12px] font-medium text-[#a1a1aa]">Thursday, Oct 24</p>
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex -space-x-2">
                <Avatar color="#4b8bf5" />
                <Avatar color="#7c3aed" />
                <Avatar color="#f59e0b" />
              </div>
              <span className="truncate text-[12px] text-[#a1a1aa]">Archie and Dylan, +3 more</span>
            </div>
          </div>

          <h3 className="mt-3 max-w-[420px] text-[1rem] font-semibold leading-[1.35] tracking-[-0.02em] text-[#0a0a0a] sm:mt-4 sm:text-[1.05rem] md:text-[1.15rem]">
            Strategic Sales Growth and Client Relationship Management
          </h3>

          <div className="mt-3 flex flex-wrap gap-2 sm:mt-4">
            <Tab label="Summary" active />
            <Tab label="Transcript" />
            <Tab label="Chats" />
          </div>
        </div>

        <div className="space-y-3 px-4 py-4 sm:px-5 sm:py-5 md:px-6 md:py-6">
          {summary.map((line, index) => (
            <p key={index} className="text-[12.5px] leading-[1.65] text-[#52525b] sm:text-[13px]">
              {line}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}

function Avatar({ color }: { color: string }) {
  return (
    <span
      className="inline-flex h-6 w-6 rounded-full border-2 border-white"
      style={{ backgroundColor: color }}
      aria-hidden
    />
  );
}

function Tab({ label, active = false }: { label: string; active?: boolean }) {
  return (
    <span
      className={
        active
          ? "rounded-full bg-[#f4f4f5] px-3 py-1 text-[12px] font-medium text-[#0a0a0a]"
          : "rounded-full px-3 py-1 text-[12px] font-medium text-[#a1a1aa]"
      }
    >
      {label}
    </span>
  );
}
