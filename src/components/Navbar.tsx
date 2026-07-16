"use client";

import Image from "next/image";
import Link from "next/link";
import { RepliiLogo } from "./RepliiLogo";
import { DownloadLink } from "./DownloadLink";
import { useIsMobileDevice } from "@/hooks/useIsMobileDevice";
import { PRICING_PAGE_BG_CLASS } from "@/lib/brand";

const LANDING_LOGO = { width: 1652, height: 460 } as const;

export function Navbar({
  variant = "solid",
}: {
  variant?: "landing" | "solid" | "pricing";
}) {
  const isLanding = variant === "landing";
  const isPricing = variant === "pricing";
  const isMobile = useIsMobileDevice();
  // On mobile landing, the hero owns the "Get the desktop app" CTA — hide nav duplicate.
  const showNavDownload = !(isLanding && isMobile);

  return (
    <header
      className={
        isLanding
          ? "relative z-50 w-full"
          : isPricing
            ? `fixed top-0 z-50 w-full ${PRICING_PAGE_BG_CLASS}`
            : "fixed top-0 z-50 w-full bg-white"
      }
    >
      <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-3 px-4 sm:h-[72px] sm:gap-6 sm:px-6">
        <Link href="/" className="flex min-w-0 shrink items-center">
          {isLanding ? (
            <Image
              src="/replii-landing-logo.png"
              alt="Replii"
              width={LANDING_LOGO.width}
              height={LANDING_LOGO.height}
              priority
              draggable={false}
              className="h-7 w-auto max-w-[140px] object-contain object-left sm:h-8 sm:max-w-none"
            />
          ) : (
            <RepliiLogo variant="wordmark" className="h-6 w-auto sm:h-7" />
          )}
        </Link>

        {showNavDownload ? (
          <div className="shrink-0">
            <DownloadLink size="sm" />
          </div>
        ) : null}
      </div>
    </header>
  );
}
