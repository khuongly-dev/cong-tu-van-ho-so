import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/login-form";
import { Logo } from "@/components/logo";
import { Card } from "@/components/ui/card";
import { isAdmin } from "@/lib/admin-auth";

export const metadata: Metadata = {
  title: "Admin sign-in | FlyHigh",
  robots: { index: false },
};

// Outside the (dashboard) group so it has no admin menu and is not blocked by requireAdmin().
export default async function AdminLoginPage() {
  if (await isAdmin()) redirect("/admin/requests");

  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-muted/30 px-6 py-16">
      <Link href="/" aria-label="Back to homepage">
        <Logo uniColor />
      </Link>
      <Card className="mt-8 w-full max-w-sm p-8">
        <h1 className="text-2xl font-medium tracking-tight">Admin sign-in</h1>
        <p className="mt-2 text-sm text-muted-foreground">For the FlyHigh advising team.</p>
        <AdminLoginForm />
      </Card>
      <p className="mt-6 text-sm text-muted-foreground">
        Are you a student?{" "}
        <Link href="/login" className="text-primary underline underline-offset-4">
          Open the student portal
        </Link>
      </p>
    </main>
  );
}
