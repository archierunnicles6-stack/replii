"use client";

import { CommandKeysGraphic } from "./CommandKeysGraphic";
import { DownloadLink } from "./DownloadLink";
import { useIsMobileDevice } from "@/hooks/useIsMobileDevice";

export function CTA({
  className = "bg-[#f7f8fa]",
  showGlow = true,
}: {
  className?: string;
  showGlow?: boolean;
}) {
  const isMobile = useIsMobileDevice();

  return (
    <section className={`relative overflow-hidden ${className}`}>
      {showGlow ? (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 80% 60% at 50% 0%, rgba(191, 219, 254, 0.45) 0%, rgba(247, 248, 250, 0) 70%)",
          }}
          aria-hidden
        />
      ) : null}

      <div className="relative mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-8 px-4 py-16 sm:gap-12 sm:px-6 sm:py-24 md:flex-row md:items-center md:py-32">
        <div className="w-full max-w-[560px]">
          <h2 className="text-[1.65rem] font-semibold leading-[1.2] tracking-[-0.03em] text-[#0a0a0a] sm:text-[2rem] sm:leading-[1.15] md:text-[2.5rem]">
            Sales AI that helps during the call, not after.
          </h2>
          <p className="mt-3 text-[15px] text-[#6b7c93] sm:mt-4 sm:text-[16px] md:text-[17px]">
            {isMobile
              ? "Replii runs on Mac and Windows. Open this page on your computer to download."
              : "Try Replii on your next call today."}
          </p>
          <div className="mt-7 sm:mt-8">
            <DownloadLink />
          </div>
        </div>

        <CommandKeysGraphic className="relative hidden h-[200px] w-[240px] shrink-0 md:block" />
      </div>
    </section>
  );
}
