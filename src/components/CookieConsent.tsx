"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LEGAL_ROUTES } from "@/content/legal/config";
import { brandSolidButtonClassName } from "@/lib/brand";
import {
  COOKIE_CONSENT_EVENT,
  COOKIE_CONSENT_OPEN_EVENT,
  DEFAULT_ACCEPTED_CONSENT,
  DEFAULT_REJECTED_CONSENT,
  hasStoredConsent,
  readCookieConsent,
  saveCookieConsent,
  type CookieConsentPreferences,
} from "@/lib/cookie-consent";

type PreferenceState = Pick<
  CookieConsentPreferences,
  "functional" | "analytics" | "marketing"
>;

const preferenceOptions: {
  key: keyof PreferenceState;
  title: string;
  description: string;
}[] = [
  {
    key: "functional",
    title: "Functional",
    description:
      "Remember non-essential preferences (currently unused beyond consent storage).",
  },
  {
    key: "analytics",
    title: "Analytics",
    description: "Reserved for future use — we do not load analytics scripts today.",
  },
  {
    key: "marketing",
    title: "Marketing",
    description: "Reserved for future use — we do not load marketing pixels today.",
  },
];

/** Prevents a double banner if mounted from both layout and the landing page. */
let activeCookieConsentMounts = 0;

function Toggle({
  checked,
  disabled,
  onChange,
  label,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
        checked ? "bg-[#4A90E2]" : "bg-[#d7dce5]"
      } ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
    >
      <span
        className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
}

const secondaryButtonClassName =
  "inline-flex h-11 items-center justify-center rounded-xl border border-[#d7dce5] bg-white px-4 text-[14px] font-medium text-[#1a1f2c] transition-colors hover:border-[#b8c0cc] hover:bg-[#f7f8fa]";

export function CookieConsent() {
  const titleId = useId();
  const preferencesRef = useRef<HTMLDivElement>(null);
  const [isPrimaryMount, setIsPrimaryMount] = useState(false);
  const [portalEl, setPortalEl] = useState<HTMLElement | null>(null);
  const [showBanner, setShowBanner] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [preferences, setPreferences] = useState<PreferenceState>({
    functional: false,
    analytics: false,
    marketing: false,
  });

  const syncPreferencesFromStorage = useCallback(() => {
    const stored = readCookieConsent();
    if (!stored) return;
    setPreferences({
      functional: stored.functional,
      analytics: stored.analytics,
      marketing: stored.marketing,
    });
  }, []);

  const closeAll = useCallback(() => {
    setShowPreferences(false);
    if (!hasStoredConsent()) {
      setShowBanner(true);
      return;
    }
    setShowBanner(false);
  }, []);

  const applyConsent = useCallback((next: PreferenceState) => {
    saveCookieConsent(next);
    setShowPreferences(false);
    setShowBanner(false);
  }, []);

  const acceptAll = useCallback(() => {
    applyConsent({
      functional: DEFAULT_ACCEPTED_CONSENT.functional,
      analytics: DEFAULT_ACCEPTED_CONSENT.analytics,
      marketing: DEFAULT_ACCEPTED_CONSENT.marketing,
    });
  }, [applyConsent]);

  const rejectAll = useCallback(() => {
    applyConsent({
      functional: DEFAULT_REJECTED_CONSENT.functional,
      analytics: DEFAULT_REJECTED_CONSENT.analytics,
      marketing: DEFAULT_REJECTED_CONSENT.marketing,
    });
  }, [applyConsent]);

  const savePreferences = useCallback(() => {
    applyConsent(preferences);
  }, [applyConsent, preferences]);

  const openPreferences = useCallback(() => {
    syncPreferencesFromStorage();
    setShowPreferences(true);
    setShowBanner(false);
  }, [syncPreferencesFromStorage]);

  useEffect(() => {
    activeCookieConsentMounts += 1;
    const primary = activeCookieConsentMounts === 1;
    setIsPrimaryMount(primary);

    if (!primary) {
      return () => {
        activeCookieConsentMounts = Math.max(0, activeCookieConsentMounts - 1);
      };
    }

    setPortalEl(document.body);

    const reveal = () => {
      if (hasStoredConsent()) {
        syncPreferencesFromStorage();
        setShowBanner(false);
        return;
      }
      setShowBanner(true);
    };

    reveal();
    // Backup tick — ensures reveal still runs if the first pass races hydration.
    const timeoutId = window.setTimeout(reveal, 0);

    return () => {
      window.clearTimeout(timeoutId);
      activeCookieConsentMounts = Math.max(0, activeCookieConsentMounts - 1);
    };
  }, [syncPreferencesFromStorage]);

  useEffect(() => {
    if (!isPrimaryMount) return;
    const handleOpen = () => openPreferences();
    window.addEventListener(COOKIE_CONSENT_OPEN_EVENT, handleOpen);
    return () => window.removeEventListener(COOKIE_CONSENT_OPEN_EVENT, handleOpen);
  }, [isPrimaryMount, openPreferences]);

  useEffect(() => {
    if (!isPrimaryMount) return;
    const handleUpdated = () => syncPreferencesFromStorage();
    window.addEventListener(COOKIE_CONSENT_EVENT, handleUpdated);
    return () => window.removeEventListener(COOKIE_CONSENT_EVENT, handleUpdated);
  }, [isPrimaryMount, syncPreferencesFromStorage]);

  useEffect(() => {
    if (!isPrimaryMount || !showPreferences) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const dialog = preferencesRef.current;
    const focusable = dialog?.querySelector<HTMLElement>(
      'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
    );
    focusable?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeAll();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [isPrimaryMount, showPreferences, closeAll]);

  if (!isPrimaryMount || !portalEl || (!showBanner && !showPreferences)) {
    return null;
  }

  return createPortal(
    <>
      {showBanner ? (
        <div
          data-testid="cookie-consent-banner"
          role="dialog"
          aria-modal="false"
          aria-labelledby={titleId}
          aria-label="Cookie consent"
          className="fixed inset-x-0 bottom-0 z-[9999] border-t border-[#e4e7ec] bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(15,23,42,0.12)] sm:p-5 sm:pb-5"        >
          <div className="mx-auto flex max-w-[1200px] flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
            <div className="min-w-0 flex-1">
              <p
                id={titleId}
                className="text-[15px] font-semibold tracking-[-0.01em] text-[#0a0a0a]"
              >
                We value your privacy
              </p>
              <p className="mt-1 text-[14px] leading-relaxed text-[#5f6b7a]">
                We use essential cookies and local storage to run the site and
                remember your choices. Optional cookies stay off until you opt
                in. Read our{" "}
                <Link
                  href={LEGAL_ROUTES.cookies}
                  className="font-medium text-[#1a1f2c] underline underline-offset-2 hover:text-[#0a0a0a]"
                >
                  cookie policy
                </Link>
                .
              </p>
            </div>

            <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={acceptAll}
                className={`${brandSolidButtonClassName} h-11 px-5 text-[14px]`}
              >
                Accept all
              </button>
              <button
                type="button"
                onClick={rejectAll}
                className={secondaryButtonClassName}
              >
                Reject all
              </button>
              <button
                type="button"
                onClick={openPreferences}
                className={secondaryButtonClassName}
              >
                Manage cookies
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {showPreferences ? (
        <div className="fixed inset-0 z-[10000] flex items-end justify-center p-4 sm:items-center sm:p-6">
          <button
            type="button"
            aria-label="Close cookie preferences"
            className="absolute inset-0 bg-[#0a0a0a]/35"
            onClick={closeAll}
          />
          <div
            ref={preferencesRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cookie-preferences-title"
            className="relative w-full max-w-[480px] rounded-2xl border border-[#e4e7ec] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.18)]"
          >
            <h2
              id="cookie-preferences-title"
              className="text-[18px] font-semibold tracking-[-0.02em] text-[#0a0a0a]"
            >
              Manage cookies
            </h2>
            <p className="mt-2 text-[14px] leading-relaxed text-[#5f6b7a]">
              Choose which optional cookies we can use. Strictly necessary
              cookies are always active because they are required for the site
              to work.
            </p>

            <div className="mt-5 space-y-3">
              <div className="flex items-start justify-between gap-4 rounded-xl border border-[#eef1f5] bg-[#fafbfc] p-4">
                <div>
                  <p className="text-[14px] font-medium text-[#0a0a0a]">
                    Strictly necessary
                  </p>
                  <p className="mt-1 text-[13px] leading-relaxed text-[#5f6b7a]">
                    Required for security, load balancing, and core site
                    functionality.
                  </p>
                </div>
                <Toggle
                  checked
                  disabled
                  onChange={() => undefined}
                  label="Strictly necessary cookies"
                />
              </div>

              {preferenceOptions.map((option) => (
                <div
                  key={option.key}
                  className="flex items-start justify-between gap-4 rounded-xl border border-[#eef1f5] p-4"
                >
                  <div>
                    <p className="text-[14px] font-medium text-[#0a0a0a]">
                      {option.title}
                    </p>
                    <p className="mt-1 text-[13px] leading-relaxed text-[#5f6b7a]">
                      {option.description}
                    </p>
                  </div>
                  <Toggle
                    checked={preferences[option.key]}
                    onChange={(checked) =>
                      setPreferences((current) => ({
                        ...current,
                        [option.key]: checked,
                      }))
                    }
                    label={`${option.title} cookies`}
                  />
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
              <button
                type="button"
                onClick={savePreferences}
                className={`${brandSolidButtonClassName} h-11 px-5 text-[14px]`}
              >
                Save preferences
              </button>
              <button
                type="button"
                onClick={acceptAll}
                className={secondaryButtonClassName}
              >
                Accept all
              </button>
              <button
                type="button"
                onClick={rejectAll}
                className={secondaryButtonClassName}
              >
                Reject all
              </button>
            </div>

            <p className="mt-4 text-[13px] text-[#5f6b7a]">
              Learn more in our{" "}
              <Link
                href={LEGAL_ROUTES.cookies}
                className="font-medium text-[#1a1f2c] underline underline-offset-2 hover:text-[#0a0a0a]"
              >
                Cookie Policy
              </Link>
              .
            </p>
          </div>
        </div>
      ) : null}
    </>,
    portalEl,
  );
}
