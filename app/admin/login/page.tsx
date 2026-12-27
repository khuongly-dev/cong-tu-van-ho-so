import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/login-form";
import { Logo } from "@/components/logo";
import { Card } from "@/components/ui/card";
import { isAdmin } from "@/lib/admin-auth";

export const metadata: Metadata = {
  title: "Đăng nhập quản trị | DuHocVui",
  robots: { index: false },
};

// Nằm ngoài nhóm (dashboard) để không có thanh menu quản trị và không bị requireAdmin() chặn.
export default async function AdminLoginPage() {
  if (await isAdmin()) redirect("/admin/requests");

  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-muted/30 px-6 py-16">
      <Link href="/" aria-label="Về trang chủ">
        <Logo uniColor />
      </Link>
      <Card className="mt-8 w-full max-w-sm p-8">
        <h1 className="text-2xl font-medium tracking-tight">Đăng nhập quản trị</h1>
        <p className="mt-2 text-sm text-muted-foreground">Dành cho đội ngũ tư vấn DuHocVui.</p>
        <AdminLoginForm />
      </Card>
      <p className="mt-6 text-sm text-muted-foreground">
        Bạn là học viên?{" "}
        <Link href="/login" className="text-primary underline underline-offset-4">
          Vào cổng hồ sơ
        </Link>
      </p>
    </main>
  );
}
