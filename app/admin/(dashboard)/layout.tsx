import { AdminSidebar, AdminMobileNav } from "@/components/admin/sidebar";

// Kiểm tra quyền nằm ở từng trang (requireAdmin trong lib/admin-auth.ts), không nằm ở đây.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <AdminSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminMobileNav />
        <main className="flex-1 px-6 py-8 md:px-10 md:py-10">{children}</main>
      </div>
    </div>
  );
}
