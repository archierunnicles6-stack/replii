"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/** Forward Supabase OAuth params from the browser to the Replii desktop app. */
export function AuthCallbackRedirect() {
  const [opened, setOpened] = useState(false);
  const [deepLink, setDeepLink] = useState<string | null>(null);

  useEffect(() => {
    const query = window.location.search;
    const hash = window.location.hash;
    setDeepLink(`replii://auth/callback${query}${hash}`);
  }, []);

  useEffect(() => {
    if (!deepLink) return;
    const timer = window.setTimeout(() => {
      window.location.replace(deepLink);
      setOpened(true);
    }, 100);
    return () => window.clearTimeout(timer);
  }, [deepLink]);

  if (!deepLink) return null;

  return (
    <div className="mt-8 w-full max-w-sm space-y-4">
      <a
        href={deepLink}
        className="inline-flex h-11 w-full items-center justify-center rounded-full bg-zinc-900 text-[15px] font-medium text-white transition-opacity hover:opacity-90"
      >
        Open Replii
      </a>
      {opened ? (
        <p className="text-[13px] leading-relaxed text-zinc-500">
          If Replii did not open automatically, click the button above or switch back to the
          Replii app. Don&apos;t have the app yet?{" "}
          <Link href="/download" className="font-medium text-zinc-800 underline-offset-2 hover:underline">
            Download Replii
          </Link>
          .
        </p>
      ) : null}
    </div>
  );
}
