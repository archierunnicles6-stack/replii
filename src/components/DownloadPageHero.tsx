"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { getDownloadInfo } from "@/lib/download";
import { useDownloadPlatform } from "@/hooks/useDownloadPlatform";
import { useIsMobileDevice } from "@/hooks/useIsMobileDevice";
import { DownloadLink } from "./DownloadLink";
import { OpenRepliiButton } from "./OpenRepliiButton";
import type { DownloadPlatform } from "@/lib/platform";

function PlatformToggle({
  platform,
  onChange,
}: {
  platform: DownloadPlatform;
  onChange: (platform: DownloadPlatform) => void;
}) {
  return (
    <div className="mt-6 inline-flex rounded-full border border-zinc-200 bg-white p-1">
      {(["mac", "windows"] as const).map((value) => (
        <button
          key={value}
          type="button"
          onClick={() => onChange(value)}
          className={`rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors ${
            platform === value
              ? "bg-zinc-900 text-white"
              : "text-zinc-600 hover:text-zinc-900"
          }`}
        >
          {value === "mac" ? "macOS" : "Windows"}
        </button>
      ))}
    </div>
  );
}

export function DownloadPageHero() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const platform = useDownloadPlatform();
  const isMobile = useIsMobileDevice();
  const { longLabel } = getDownloadInfo(platform);
  const isWindows = platform === "windows";

  function setPlatform(next: DownloadPlatform) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("platform", next);
    router.replace(`/download?${params.toString()}`, { scroll: false });
  }

  return (
    <>
      <h1 className="mt-3 text-[1.75rem] font-semibold tracking-tight text-zinc-900 sm:text-3xl md:text-4xl">
        {isMobile
          ? "Replii is a desktop app"
          : `Run Replii on your ${isWindows ? "PC" : "Mac"}`}
      </h1>
      <p className="mt-4 text-[15px] leading-relaxed text-zinc-500">
        {isMobile
          ? "The native app runs on Mac and Windows with live coaching, meeting notes, and playbooks. Open this page on your computer to download, or try the web app below."
          : "The full native app — live coaching overlay, dashboard, meeting notes, and custom playbooks. Or use the web app in your browser with live mic and tab audio."}
      </p>

      {!isMobile ? (
        <PlatformToggle platform={platform} onChange={setPlatform} />
      ) : null}

      <div className="mt-10 flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          {!isMobile ? (
            <>
              <DownloadLink
                platform={platform}
                adaptForMobile={false}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-zinc-900 px-6 text-[14px] font-medium text-white transition-colors hover:bg-zinc-800 sm:w-auto"
              >
                {longLabel}
              </DownloadLink>
              <OpenRepliiButton platform={platform} />
            </>
          ) : null}
          <Link
            href="/app"
            className="inline-flex h-11 w-full items-center justify-center rounded-full border border-zinc-200 bg-white px-6 text-[14px] font-medium text-zinc-700 transition-colors hover:bg-zinc-50 sm:w-auto"
          >
            Open web app
          </Link>
        </div>
        {isMobile ? (
          <p className="text-[13px] leading-snug text-zinc-500">
            Installers for Mac (.dmg) and Windows (.exe) are available when you visit
            from a computer.
          </p>
        ) : null}
      </div>
    </>
  );
}
