import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/safe-redirect";

/**
 * OAuth (PKCE) callback: exchanges the authorization code for a session cookie,
 * then routes first-time users to onboarding and returning users to their destination.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"));
  const fail = (code: string) => NextResponse.redirect(`${origin}/login?error=${code}&next=${encodeURIComponent(next)}`);

  const providerError = searchParams.get("error");
  if (providerError) {
    // e.g. access_denied when the user cancels on the Google/Apple screen.
    return fail(providerError === "access_denied" ? "cancelled" : "provider_error");
  }

  const code = searchParams.get("code");
  if (!code) return fail("missing_code");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) return fail(error?.message?.includes("expired") ? "link_expired" : "exchange_failed");

  const { data: profile } = await supabase.from("profiles").select("onboarding_step").eq("id", data.user.id).maybeSingle();
  const destination = !profile || profile.onboarding_step !== "done"
    ? `/onboarding${next.startsWith("/join/") ? `?next=${encodeURIComponent(next)}` : ""}`
    : next;
  return NextResponse.redirect(`${origin}${destination}`);
}
