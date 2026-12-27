import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { signInWithGoogle } from "@/app/actions/auth";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { LogoMark } from "@/components/logo";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Card } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/supabase-auth";

export const metadata: Metadata = {
  title: "Sign in | FlyHigh",
  description: "Sign in with your Google account to open the study abroad application portal.",
};

// The invitation email sent through Make.com points to this page (getLoginLink in lib/make-webhook.ts).
export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await getCurrentUser()) redirect("/portal");
  const { error } = await searchParams;

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-6 pb-24 pt-32">
        <Card className="w-full max-w-sm p-8 text-center">
          <LogoMark className="mx-auto size-9" />
          <h1 className="mt-6 text-2xl font-medium tracking-tight">Sign in to the portal</h1>
          <p className="mt-2 text-balance text-sm text-muted-foreground">
            Use your Google account to submit documents and follow your application.
          </p>

          {error && (
            <p className="mt-6 text-sm text-red-600" role="alert">
              Sign-in failed. Please try again.
            </p>
          )}

          <form action={signInWithGoogle} className="mt-6">
            <GoogleSignInButton />
          </form>

          <p className="mt-6 text-balance text-xs text-muted-foreground">
            See how we use your information in our{" "}
            <Link href="/privacy" className="text-primary underline underline-offset-4">
              Privacy policy
            </Link>
            .
          </p>
        </Card>
      </main>
      <SiteFooter />
    </>
  );
}
