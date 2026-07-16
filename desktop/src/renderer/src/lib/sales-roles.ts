export const SALES_ROLE_OPTIONS = [
  "Software Engineer",
  "Product Manager",
  "Designer",
  "Data / Analytics",
  "Marketing",
  "Sales / GTM",
  "Operations",
  "Student / New grad",
  "Career switcher",
  "Other",
] as const;

export type SalesRole = (typeof SALES_ROLE_OPTIONS)[number];
