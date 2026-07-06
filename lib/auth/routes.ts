export const PROTECTED_PREFIXES = [
  "/today",
  "/ideas",
  "/calendar",
  "/tasks",
  "/goals",
  "/me",
  "/settings",
  "/onboarding",
] as const;

export const APP_PREFIXES = [
  "/today",
  "/ideas",
  "/calendar",
  "/tasks",
  "/goals",
  "/me",
  "/settings",
] as const;

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function isAppPath(pathname: string): boolean {
  return APP_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}
