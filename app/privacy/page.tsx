import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { supportEmail } from "@/lib/contact";

export const metadata: Metadata = {
  title: "Chính sách quyền riêng tư | DuHocVui",
  description: "DuHocVui thu thập thông tin gì, dùng để làm gì, lưu ở đâu và cách yêu cầu xoá dữ liệu.",
};

// Khi sản phẩm thu thập thêm dữ liệu hoặc gửi dữ liệu cho dịch vụ mới, cập nhật nội dung và ngày ở đây.
const updatedAt = "27/12/2026";

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 pb-24 pt-32">
        <h1 className="text-3xl font-medium tracking-tight">Chính sách quyền riêng tư</h1>
        <p className="mt-2 text-sm text-muted-foreground">Cập nhật lần cuối: {updatedAt}</p>

        <div className="mt-10 space-y-10 leading-relaxed text-muted-foreground [&_h2]:text-lg [&_h2]:font-medium [&_h2]:text-foreground [&_strong]:font-medium [&_strong]:text-foreground">
          <section>
            <h2>Thông tin chúng tôi thu thập</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li>
                <strong>Tài khoản Google:</strong> email và tên của bạn, khi bạn đăng nhập bằng Google.
              </li>
              <li>
                <strong>Thông tin bạn điền ở form báo giá:</strong> họ tên, email, số điện thoại, quốc gia, bậc học và gói dịch
                vụ bạn chọn.
              </li>
              <li>
                <strong>Giấy tờ bạn tải lên:</strong> bảng điểm, chứng chỉ IELTS, CMND/CCCD hoặc hộ chiếu. Hệ thống đọc
                và lưu các thông tin cần thiết như họ tên, ngày sinh, điểm số và số giấy tờ, không lưu file gốc.
              </li>
              <li>
                <strong>Nội dung trò chuyện</strong> với chatbot trên trang chủ.
              </li>
            </ul>
          </section>

          <section>
            <h2>Mục đích sử dụng</h2>
            <p className="mt-3">
              Chúng tôi dùng các thông tin trên để xử lý hồ sơ du học của bạn: báo giá, liên hệ tư vấn, kiểm tra giấy tờ,
              đối chiếu điểm chuẩn các trường và gợi ý học bổng.
            </p>
          </section>

          <section>
            <h2>Nơi lưu trữ và xử lý</h2>
            <p className="mt-3">
              Dữ liệu được lưu trên <strong>Supabase</strong>, dịch vụ cơ sở dữ liệu đám mây. Giấy tờ bạn tải lên, điểm số
              và câu hỏi cho chatbot được gửi tới <strong>Google Gemini</strong> để đọc nội dung, gợi ý học bổng và trả
              lời bạn. Khi bạn gửi yêu cầu báo giá hoặc yêu cầu được duyệt, họ tên, email và thông tin báo giá được gửi qua{" "}
              <strong>Make.com</strong> để gửi email cho bạn.
            </p>
            <p className="mt-3">
              Website dùng cookie để giữ bạn đăng nhập và nhận ra cuộc trò chuyện của bạn khi bạn quay lại.
            </p>
          </section>

          <section>
            <h2>Yêu cầu xoá dữ liệu</h2>
            <p className="mt-3">
              Để xoá dữ liệu của mình, bạn gửi email tới{" "}
              <a href={`mailto:${supportEmail}`} className="font-medium text-primary underline underline-offset-4">
                {supportEmail}
              </a>
              , ghi rõ email hoặc số điện thoại bạn đã dùng để chúng tôi tìm đúng thông tin.
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
