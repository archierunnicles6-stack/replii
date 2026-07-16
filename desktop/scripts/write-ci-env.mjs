import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(__dirname, "..", ".env");

/** Public client config only — never bake OpenAI / Stripe / service-role secrets. */
const KEYS = [
  "VITE_SUPABASE_URL",
  "VITE_SUPABASE_ANON_KEY",
  "VITE_LEGAL_BASE_URL",
  "VITE_API_BASE_URL",
  "VITE_GOOGLE_CLIENT_ID",
];

const DEFAULTS = {
  VITE_LEGAL_BASE_URL: "https://landed-ai.com",
  VITE_API_BASE_URL: "https://landed-lac.vercel.app",
  VITE_GOOGLE_CLIENT_ID:
    "821453006387-snrakrrq6n17m5pde2nfshmnf8nanmc6.apps.googleusercontent.com",
};

const REQUIRED = ["VITE_SUPABASE_URL", "VITE_SUPABASE_ANON_KEY"];

const lines = [
  "# Generated for CI / release packaging — public client config only.",
  "# OpenAI runs server-side via VITE_API_BASE_URL. Never put secret keys here.",
];
const missing = [];

for (const key of KEYS) {
  const value = process.env[key]?.trim() || DEFAULTS[key] || "";
  if (!value && REQUIRED.includes(key)) {
    missing.push(key);
  }
  lines.push(`${key}=${value}`);
}

if (missing.length > 0) {
  console.error("[landed] Missing required env for desktop packaging:");
  for (const key of missing) {
    console.error(`  ${key}`);
  }
  console.error(
    "[landed] Set GitHub Actions secrets or export vars locally before packaging.",
  );
  process.exit(1);
}

writeFileSync(envPath, `${lines.join("\n")}\n`, "utf8");
console.log(`[landed] Wrote ${envPath} for packaging (${KEYS.length} public keys).`);
