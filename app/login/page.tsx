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
  title: "Đăng nhập | DuHocVui",
  description: "Đăng nhập bằng tài khoản Google để vào cổng hồ sơ du học.",
};

// Email mời đăng nhập gửi qua Make.com trỏ tới trang này (getLoginLink trong lib/make-webhook.ts).
export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await getCurrentUser()) redirect("/portal");
  const { error } = await searchParams;

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-6 pb-24 pt-32">
        <Card className="w-full max-w-sm p-8 text-center">
          <LogoMark className="mx-auto size-9" />
          <h1 className="mt-6 text-2xl font-medium tracking-tight">Đăng nhập cổng hồ sơ</h1>
          <p className="mt-2 text-balance text-sm text-muted-foreground">
            Dùng tài khoản Google của bạn để nộp giấy tờ và theo dõi kết quả hồ sơ.
          </p>

          {error && (
            <p className="mt-6 text-sm text-red-600" role="alert">
              Chưa đăng nhập được, bạn thử lại nhé.
            </p>
          )}

          <form action={signInWithGoogle} className="mt-6">
            <GoogleSignInButton />
          </form>

          <p className="mt-6 text-balance text-xs text-muted-foreground">
            Xem cách chúng tôi dùng thông tin của bạn trong{" "}
            <Link href="/privacy" className="text-primary underline underline-offset-4">
              Chính sách quyền riêng tư
            </Link>
            .
          </p>
        </Card>
      </main>
      <SiteFooter />
    </>
  );
}
