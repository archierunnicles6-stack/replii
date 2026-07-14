const ADMIN_EMAIL = (
  import.meta.env.VITE_ADMIN_EMAIL as string | undefined
)?.trim()
  .toLowerCase();

export function isAdminUser(email: string | null | undefined): boolean {
  if (!ADMIN_EMAIL || !email?.trim()) return false;
  return email.trim().toLowerCase() === ADMIN_EMAIL;
}
