import { hasProfile } from "@/lib/auth/post-auth";
import { isAppPath, isProtectedPath } from "@/lib/auth/routes";
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublishableKey, getSupabaseUrl } from "./env";

export async function updateSession(request: NextRequest) {
  const { pathname } = request.nextUrl;

  try {
    let supabaseResponse = NextResponse.next({ request });

    const supabase = createServerClient(
      getSupabaseUrl(),
      getSupabasePublishableKey(),
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) =>
              request.cookies.set(name, value),
            );
            supabaseResponse = NextResponse.next({ request });
            cookiesToSet.forEach(({ name, value, options }) =>
              supabaseResponse.cookies.set(name, value, options),
            );
          },
        },
      },
    );

    let session: Awaited<
      ReturnType<typeof supabase.auth.getSession>
    >["data"]["session"] = null;

    try {
      const { data } = await supabase.auth.getSession();
      session = data.session;
    } catch {
      // fail open below
    }

    let user = session?.user ?? null;

    try {
      const {
        data: { user: validatedUser },
      } = await supabase.auth.getUser();
      if (validatedUser) {
        user = validatedUser;
      }
    } catch {
      // keep session user if any
    }

    const isProtected = isProtectedPath(pathname);
    const returnPath = `${pathname}${request.nextUrl.search}`;

    if (isProtected && !user) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.search = "";
      loginUrl.searchParams.set("next", returnPath);
      return NextResponse.redirect(loginUrl);
    }

    if (user && session?.access_token) {
      const profileExists = await hasProfile(session.access_token);

      const needsOnboarding =
        !profileExists &&
        (isAppPath(pathname) ||
          pathname === "/" ||
          pathname === "/login" ||
          pathname === "/signup");

      if (needsOnboarding) {
        const onboardingUrl = request.nextUrl.clone();
        onboardingUrl.pathname = "/onboarding";
        onboardingUrl.search = "";
        return NextResponse.redirect(onboardingUrl);
      }

      if (pathname === "/onboarding" && profileExists) {
        const retestOnboarding =
          request.nextUrl.searchParams.get("retest") === "1";
        if (!retestOnboarding) {
          const todayUrl = request.nextUrl.clone();
          todayUrl.pathname = "/today";
          todayUrl.search = "";
          return NextResponse.redirect(todayUrl);
        }
      }
    }

    return supabaseResponse;
  } catch {
    return NextResponse.next({ request });
  }
}
