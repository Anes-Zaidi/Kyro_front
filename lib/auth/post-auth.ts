import { isAppPath } from "@/lib/auth/routes";

const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_API_URL ??
  process.env.BACKEND_API_URL ??
  "http://localhost:4000";

export const APP_ROUTES = [
  "/today",
  "/ideas",
  "/calendar",
  "/tasks",
  "/goals",
  "/me",
  "/settings",
] as const;

export async function hasProfile(accessToken: string): Promise<boolean> {
  try {
    const res = await fetch(`${BACKEND_URL}/api/profile`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
    if (res.status === 404) return false;
    if (res.ok) return true;
    // Backend unreachable or other error — don't send existing users to onboarding
    return true;
  } catch {
    return true;
  }
}

/** Default destination after auth when no explicit `next` param is set. */
export async function resolvePostAuthDestination(
  accessToken: string | undefined,
): Promise<string> {
  if (!accessToken) return "/onboarding";
  const profileExists = await hasProfile(accessToken);
  return profileExists ? "/today?tab=chat" : "/onboarding";
}

function nextPathname(nextParam: string): string {
  const q = nextParam.indexOf("?");
  return q === -1 ? nextParam : nextParam.slice(0, q);
}

/** Honor `next` only for app routes when the user already has a profile. */
export async function resolvePostAuthRedirect(
  nextParam: string | null | undefined,
  accessToken: string | undefined,
): Promise<string> {
  if (
    nextParam &&
    nextParam.startsWith("/") &&
    !nextParam.startsWith("//") &&
    isAppPath(nextPathname(nextParam)) &&
    accessToken &&
    (await hasProfile(accessToken))
  ) {
    return nextParam;
  }

  return resolvePostAuthDestination(accessToken);
}

/** Client-side post-login redirect (password sign-in). */
export async function resolveClientPostAuthDestination(
  nextParam: string | null,
): Promise<string> {
  const { createClient } = await import("@/lib/supabase/client");
  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const token = session?.access_token;
  if (!token) return "/login";
  return resolvePostAuthRedirect(nextParam, token);
}
