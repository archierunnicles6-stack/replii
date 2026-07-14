export const subprocessors = [
  {
    name: "Supabase",
    purpose: "Authentication, database, and account management",
    location: "United States / EU (project-dependent)",
    website: "https://supabase.com/privacy",
  },
  {
    name: "OpenAI",
    purpose: "AI inference and speech transcription for coaching features",
    location: "United States",
    website: "https://openai.com/policies/privacy-policy",
  },
  {
    name: "Stripe",
    purpose: "Payment processing and subscription billing",
    location: "United States / Ireland",
    website: "https://stripe.com/privacy",
  },
  {
    name: "Google",
    purpose: "Optional OAuth sign-in (Google account authentication)",
    location: "United States",
    website: "https://policies.google.com/privacy",
  },
  {
    name: "Vercel",
    purpose: "Website hosting and edge content delivery",
    location: "United States",
    website: "https://vercel.com/legal/privacy-policy",
  },
] as const;
