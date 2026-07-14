const REFRESH_MS = 30_000;
const OCR_MAX_CHARS = 4000;

let cachedText = "";
let cachedAt = 0;

/**
 * Screen context stays local. Screenshots are never uploaded for OCR —
 * that would send user desktop content to a third party without an explicit control.
 */
export async function getScreenContext(_force = false): Promise<string> {
  return cachedText.slice(0, OCR_MAX_CHARS);
}

export function clearScreenContext(): void {
  cachedText = "";
  cachedAt = 0;
}

export function formatScreenContextBlock(screenContent: string): string {
  const text = screenContent.trim();
  if (!text) return "";
  return `On-screen context (may help answer):\n${text}`;
}

/** No-op refresh — kept for API compatibility. */
export async function refreshScreenContext(): Promise<string> {
  cachedAt = Date.now();
  return cachedText;
}

void REFRESH_MS;
