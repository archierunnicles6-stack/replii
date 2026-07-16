import { DownloadLink } from "./DownloadLink";

export function Hero() {
  return (
    <section id="download" className="relative overflow-hidden pb-16 pt-6 md:pb-24 md:pt-10">
      <div className="relative mx-auto flex max-w-[1200px] flex-col items-center px-6 text-center">
        <h1 className="max-w-[720px] text-balance text-[2.75rem] font-semibold leading-[1.1] tracking-[-0.03em] text-[#1a1a1a] sm:text-[3.5rem] md:text-[4rem]">
          Ace every interview.
          <br />
          Never get stuck again.
        </h1>

        <p className="mt-5 max-w-[560px] text-[16px] leading-[1.6] text-[#666666] md:text-[17px]">
          Landed is your live AI interview coach — real-time answers and talking
          points while you interview, so you stay sharp under pressure.
        </p>

        <div className="mt-8 flex w-full max-w-md flex-col items-center gap-3">
          <DownloadLink
            platform="mac"
            className="inline-flex h-12 w-full max-w-[320px] items-center justify-center gap-2.5 rounded-full bg-[#111111] text-[15px] font-medium text-white transition-colors hover:bg-black"
          />
          <DownloadLink
            platform="windows"
            className="inline-flex h-12 w-full max-w-[320px] items-center justify-center gap-2.5 rounded-full bg-[#111111] text-[15px] font-medium text-white transition-colors hover:bg-black"
          />
        </div>
      </div>
    </section>
  );
}
