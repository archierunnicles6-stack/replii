export type DownloadPlatform = "mac" | "windows";

function resolveUserAgent(userAgent?: string): string {
  return userAgent ?? (typeof navigator !== "undefined" ? navigator.userAgent : "");
}

/** True for phones and tablets — the native app is desktop-only. */
export function isMobileDevice(userAgent?: string): boolean {
  const ua = resolveUserAgent(userAgent);
  if (!ua) return false;
  if (/Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
    return true;
  }
  // iPadOS 13+ often reports as Macintosh; treat touch Macs as mobile for download UX.
  if (
    typeof navigator !== "undefined" &&
    /Macintosh/i.test(ua) &&
    Number(navigator.maxTouchPoints || 0) > 1
  ) {
    return true;
  }
  return /iPad/i.test(ua);
}

/** Detect the visitor's desktop OS for download CTAs. Defaults to Mac during SSR. */
export function detectDownloadPlatform(userAgent?: string): DownloadPlatform {
  const ua = resolveUserAgent(userAgent);
  if (/Windows/i.test(ua)) return "windows";
  return "mac";
}
