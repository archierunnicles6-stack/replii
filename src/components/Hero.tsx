"use client";

import { HeroAppPreview } from "./HeroAppPreview";
import { DownloadLink } from "./DownloadLink";
import { useIsMobileDevice } from "@/hooks/useIsMobileDevice";

export function Hero() {
  const isMobile = useIsMobileDevice();

  return (
    <section
      id="download"
      className="relative overflow-hidden px-0 pb-12 pt-4 sm:pb-16 sm:pt-6 md:pb-24 md:pt-10"
    >
      <div className="relative mx-auto flex max-w-[1200px] flex-col items-center px-4 text-center sm:px-6">
        <h1 className="max-w-[720px] text-balance text-[2.25rem] font-semibold leading-[1.12] tracking-[-0.03em] text-[#1a1a1a] sm:text-[3.25rem] md:text-[4rem]">
          Everything You Need.
          <br />
          Before You Ask.
        </h1>

        <p className="mt-4 max-w-[560px] text-[15px] leading-[1.6] text-[#666666] sm:mt-5 sm:text-[16px] md:text-[17px]">
          Replii coaches your reps in real time — surfacing the right words during live
          calls and logging every session for your review.
        </p>

        <div className="mt-7 flex w-full max-w-md flex-col items-center gap-2.5 sm:mt-8 sm:gap-3">
          <DownloadLink />
          {isMobile ? (
            <p className="max-w-[320px] text-[13px] leading-snug text-[#6b7280]">
              Desktop app for Mac &amp; Windows. Open this page on your computer to
              install.
            </p>
          ) : null}
        </div>

        <div className="mt-10 w-full sm:mt-14 md:mt-16">
          <HeroAppPreview />
        </div>
      </div>
    </section>
  );
}
