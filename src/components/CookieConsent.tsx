"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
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

function InfoIcon() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 20 20"
      className="mt-0.5 h-5 w-5 shrink-0 text-[#4A90E2]"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <circle cx="10" cy="10" r="7.25" />
      <path d="M10 9.25v4.5" strokeLinecap="round" />
      <circle cx="10" cy="6.75" r="0.75" fill="currentColor" stroke="none" />
    </svg>
  );
}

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
  "rounded-xl border border-[#d7dce5] bg-white px-4 py-2.5 text-[14px] font-medium text-[#1a1f2c] transition-colors hover:border-[#b8c0cc] hover:bg-[#f7f8fa]";

export function CookieConsent() {
  const titleId = useId();
  const preferencesRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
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

  const applyConsent = useCallback(
    (next: PreferenceState) => {
      saveCookieConsent(next);
      setShowPreferences(false);
      setShowBanner(false);
    },
    [],
  );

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
    setMounted(true);
    if (!hasStoredConsent()) {
      setShowBanner(true);
      return;
    }
    syncPreferencesFromStorage();
  }, [syncPreferencesFromStorage]);

  useEffect(() => {
    const handleOpen = () => {
      openPreferences();
    };

    window.addEventListener(COOKIE_CONSENT_OPEN_EVENT, handleOpen);
    return () => window.removeEventListener(COOKIE_CONSENT_OPEN_EVENT, handleOpen);
  }, [openPreferences]);

  useEffect(() => {
    const handleUpdated = () => {
      syncPreferencesFromStorage();
    };

    window.addEventListener(COOKIE_CONSENT_EVENT, handleUpdated);
    return () => window.removeEventListener(COOKIE_CONSENT_EVENT, handleUpdated);
  }, [syncPreferencesFromStorage]);

  useEffect(() => {
    if (!showPreferences) return;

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
  }, [showPreferences, closeAll]);

  if (!mounted || (!showBanner && !showPreferences)) return null;

  return (
    <>
      {showBanner ? (
        <div
          role="dialog"
          aria-modal="false"
          aria-labelledby={titleId}
          aria-label="Cookie consent"
          className="fixed bottom-4 left-4 z-[100] w-[calc(100%-2rem)] max-w-[440px] animate-fade-up rounded-2xl border border-[#e4e7ec] bg-white/95 p-5 shadow-[0_12px_40px_rgba(15,23,42,0.12)] backdrop-blur-sm sm:bottom-6 sm:left-6 sm:p-6"
        >
          <div className="flex gap-3">
            <InfoIcon />
            <div>
              <p
                id={titleId}
                className="text-[15px] font-semibold tracking-[-0.01em] text-[#0a0a0a]"
              >
                We value your privacy
              </p>
              <p className="mt-1.5 text-[14px] leading-relaxed text-[#5f6b7a]">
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
          </div>

          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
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
              className={`${secondaryButtonClassName} h-11`}
            >
              Reject all
            </button>
            <button
              type="button"
              onClick={openPreferences}
              className={`${secondaryButtonClassName} h-11`}
            >
              Manage cookies
            </button>
          </div>
        </div>
      ) : null}

      {showPreferences ? (
        <div className="fixed inset-0 z-[110] flex items-end justify-center p-4 sm:items-center sm:p-6">
          <button
            type="button"
            aria-label="Close cookie preferences"
            className="absolute inset-0 bg-[#0a0a0a]/35 backdrop-blur-[2px]"
            onClick={closeAll}
          />
          <div
            ref={preferencesRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cookie-preferences-title"
            className="relative w-full max-w-[480px] animate-fade-up rounded-2xl border border-[#e4e7ec] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.18)]"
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
                className={`${secondaryButtonClassName} h-11`}
              >
                Accept all
              </button>
              <button
                type="button"
                onClick={rejectAll}
                className={`${secondaryButtonClassName} h-11`}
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
    </>
  );
}
