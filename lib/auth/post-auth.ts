const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_API_URL ??
  process.env.BACKEND_API_URL ??
  "http://localhost:4000";

export const APP_ROUTES = [
  "/today",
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
    return res.ok;
  } catch {
    return false;
  }
}

/** Default destination after auth when no explicit `next` param is set. */
export async function resolvePostAuthDestination(
  accessToken: string | undefined,
): Promise<string> {
  if (!accessToken) return "/onboarding";
  const profileExists = await hasProfile(accessToken);
  return profileExists ? "/today" : "/onboarding";
}

/** Client-side post-login redirect (password sign-in). */
export async function resolveClientPostAuthDestination(
  nextParam: string | null,
): Promise<string> {
  if (nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")) {
    return nextParam;
  }

  const { createClient } = await import("@/lib/supabase/client");
  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const token = session?.access_token;
  if (!token) return "/login";
  return resolvePostAuthDestination(token);
}
