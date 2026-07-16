export const COOKIE_CONSENT_VERSION = 1;
export const COOKIE_CONSENT_STORAGE_KEY = "replii-cookie-consent";
export const COOKIE_CONSENT_EVENT = "replii-cookie-consent-updated";
export const COOKIE_CONSENT_OPEN_EVENT = "replii-cookie-consent-open";

export type CookieCategory = "functional" | "analytics" | "marketing";

export type CookieConsentPreferences = {
  version: number;
  timestamp: string;
  necessary: true;
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
};

export const DEFAULT_REJECTED_CONSENT: CookieConsentPreferences = {
  version: COOKIE_CONSENT_VERSION,
  timestamp: "",
  necessary: true,
  functional: false,
  analytics: false,
  marketing: false,
};

export const DEFAULT_ACCEPTED_CONSENT: CookieConsentPreferences = {
  version: COOKIE_CONSENT_VERSION,
  timestamp: "",
  necessary: true,
  functional: true,
  analytics: true,
  marketing: true,
};

function parseStoredConsent(raw: string | null): CookieConsentPreferences | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as CookieConsentPreferences;
    if (parsed.version !== COOKIE_CONSENT_VERSION) return null;
    if (typeof parsed.functional !== "boolean") return null;
    if (typeof parsed.analytics !== "boolean") return null;
    if (typeof parsed.marketing !== "boolean") return null;
    return {
      version: COOKIE_CONSENT_VERSION,
      timestamp: typeof parsed.timestamp === "string" ? parsed.timestamp : "",
      necessary: true,
      functional: parsed.functional,
      analytics: parsed.analytics,
      marketing: parsed.marketing,
    };
  } catch {
    return null;
  }
}

export function hasStoredConsent(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return parseStoredConsent(localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY)) !== null;
  } catch {
    return false;
  }
}

export function readCookieConsent(): CookieConsentPreferences | null {
  if (typeof window === "undefined") return null;
  try {
    return parseStoredConsent(localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function saveCookieConsent(
  preferences: Omit<CookieConsentPreferences, "version" | "timestamp" | "necessary">,
): CookieConsentPreferences {
  const consent: CookieConsentPreferences = {
    version: COOKIE_CONSENT_VERSION,
    timestamp: new Date().toISOString(),
    necessary: true,
    functional: preferences.functional,
    analytics: preferences.analytics,
    marketing: preferences.marketing,
  };

  try {
    localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, JSON.stringify(consent));
  } catch {
    // Private mode / quota — still notify listeners so UI can close.
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(COOKIE_CONSENT_EVENT, { detail: consent }),
    );
  }

  return consent;
}

export function hasConsent(category: CookieCategory): boolean {
  const consent = readCookieConsent();
  if (!consent) return false;
  return consent[category];
}

export function openCookiePreferences() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(COOKIE_CONSENT_OPEN_EVENT));
}
