# DuHocVui - Cổng Tiếp Nhận Hồ Sơ Du Học

DuHocVui giúp một trung tâm tư vấn du học nhận khách và xử lý hồ sơ trên cùng một website:

- **Học viên** hỏi đáp với chatbot, xem giá dịch vụ ngay, nộp giấy tờ online và biết mình đạt điểm chuẩn của trường nào.
- **Đội ngũ tư vấn** xem và duyệt yêu cầu báo giá, đọc lại các cuộc hội thoại với khách, không phải nhập tay thông tin từ giấy tờ.

Đây là dự án mẫu của một khoá lập trình 6 tuần, chưa sẵn sàng để nhận khách thật (xem [Giới hạn hiện tại](#giới-hạn-hiện-tại)).

## Tính năng chính

### Trang chủ (`/`)

- **Chatbot hỏi đáp** dùng Gemini, chỉ trả lời theo bộ câu hỏi trong [`lib/qna.ts`](lib/qna.ts). Lịch sử chat được lưu lại.
- **Form báo giá**: khách chọn quốc gia, bậc học và gói dịch vụ, thấy giá ngay, và yêu cầu được lưu vào database. Giá do server tính theo [`lib/quote.ts`](lib/quote.ts): gói Cơ bản 15.000.000đ, gói Toàn diện 30.000.000đ.

### Cổng hồ sơ (`/portal`)

- **Đăng nhập bằng Google** ở `/login`, không cần mật khẩu. Mỗi tài khoản có một hồ sơ riêng, database (RLS) chỉ cho xem hồ sơ của chính mình.
- **Nộp 3 giấy tờ**: bảng điểm (PDF), chứng chỉ IELTS (ảnh), CMND/hộ chiếu (ảnh), mỗi file tối đa 4 MB.
- **Đọc giấy tờ tự động**: Gemini trích xuất thông tin. Hệ thống chỉ lưu thông tin đọc được, không lưu file gốc.
- **Kiểm tra hợp lệ** bằng quy tắc trong code: thiếu giấy tờ, thông tin không đọc được, IELTS quá 2 năm, họ tên hoặc ngày sinh không khớp.
- **Đối chiếu điểm chuẩn**: khi hồ sơ đủ và hợp lệ, so GPA và IELTS với yêu cầu của từng trường.
- **Gợi ý học bổng**: Gemini tra cứu bảng học bổng của các trường mà học viên đạt.

### Trang quản trị (`/admin`)

Đăng nhập bằng email và mật khẩu ở `/admin/login`, chỉ dành cho tài khoản trong bảng `admin_users`.

| Trang | Nội dung |
|---|---|
| `/admin/requests` | Yêu cầu báo giá, có nút Duyệt / Từ chối |
| `/admin/schools` | Trường tham chiếu và điểm chuẩn |
| `/admin/conversations` | Lịch sử hội thoại với chatbot |
| `/admin/profiles` | Hồ sơ học viên (**đang là dữ liệu mẫu**) |

### Tự động hoá qua Make.com

App gửi dữ liệu tới webhook Make.com khi có yêu cầu báo giá mới và khi admin bấm Duyệt. Email báo giá và email mời đăng nhập được soạn và gửi trong Make.com, không nằm trong repo này.

## Chạy thử trên máy

**Cần có:** [Node.js](https://nodejs.org) 20.9 trở lên, một project [Supabase](https://supabase.com) và một API key của [Gemini](https://aistudio.google.com/apikey).

1. Cài thư viện:

   ```bash
   npm install
   ```

2. Tạo file `.env` từ file mẫu, rồi điền giá trị theo bảng bên dưới:

   ```bash
   cp .env.example .env
   ```

3. Chạy app:

   ```bash
   npm run dev
   ```

4. Mở [http://localhost:3000](http://localhost:3000).

### Biến môi trường

| Biến | Dùng để | Nếu để trống |
|---|---|---|
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | Đọc và lưu dữ liệu | Chat và form báo giá không hoạt động, `/portal` và phần lớn trang `/admin` báo lỗi |
| `SUPABASE_PUBLISHABLE_KEY` | Đăng nhập bằng Google | `/login` và `/portal` báo lỗi |
| `GEMINI_API_KEY` | Chatbot, đọc giấy tờ, gợi ý học bổng | Các tính năng này không hoạt động |
| `MAKE_QUOTE_WEBHOOK_URL` | Báo cho Make.com khi có yêu cầu mới | Bỏ qua bước gửi, yêu cầu vẫn được lưu |
| `MAKE_APPROVAL_WEBHOOK_URL` | Báo cho Make.com khi yêu cầu được duyệt | Bỏ qua bước gửi, trạng thái vẫn được đổi |
| `NEXT_PUBLIC_SITE_URL` | Địa chỉ website trong link đăng nhập gửi cho khách | Dùng địa chỉ trên Vercel, hoặc `http://localhost:3000` khi chạy trên máy |

Không đưa file `.env` lên GitHub, và không thêm tiền tố `NEXT_PUBLIC_` cho các khoá bí mật: làm vậy sẽ để lộ khoá xuống trình duyệt.

### Database

Repo **chưa kèm file SQL để tạo bảng**. App cần một project Supabase đã có sẵn:

- Các bảng `admin_users`, `conversations`, `messages`, `requests`, `student_profiles`, `student_documents`, `schools`, `scholarships`
- View `conversation_summaries`

Cấu trúc các cột nằm trong [`lib/database.types.ts`](lib/database.types.ts). Các bảng chứa dữ liệu khách hàng phải bật Row Level Security. Riêng `student_profiles` và `student_documents` có policy cho người đăng nhập xem dòng của chính mình (`auth.uid()` = `id` / `profile_id`); các bảng còn lại không cấp quyền cho trình duyệt.

### Đăng nhập Google

Trong Supabase, bật provider **Google** ở Authentication → Sign In / Providers, và thêm `http://localhost:3000/**` cùng `https://<địa-chỉ-website>/**` vào Authentication → URL Configuration → Redirect URLs.

### Tạo tài khoản quản trị

Không có trang đăng ký. Với mỗi người trong đội:

1. Trong Supabase, vào Authentication → Users → **Add user** → **Create new user**, nhập email và mật khẩu, bật **Auto Confirm User**.
2. Vào SQL Editor, chạy (thay email):

   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users where email = 'email-cua-ban@example.com';
   ```

Muốn thu quyền thì xoá dòng của người đó trong bảng `admin_users`.

### Các lệnh khác

| Lệnh | Tác dụng |
|---|---|
| `npm run lint` | Kiểm tra lỗi code |
| `npm run build` | Tạo bản chạy thật |
| `npm run start` | Chạy bản vừa build |

## Giới hạn hiện tại

- **Webhook không tự gửi lại** nếu Make.com lỗi, chỉ ghi vào log.

## Lộ trình

- [x] Tuần 1: Giao diện
- [x] Tuần 2: Chatbot dùng Gemini
- [x] Tuần 3: Lưu dữ liệu trên Supabase, form báo giá, trang quản trị
- [ ] Tuần 4: Đọc giấy tờ và đối chiếu điểm chuẩn (còn `/admin/profiles` chưa nối dữ liệu thật)
- [ ] Tuần 5: Tự động gửi email qua Make.com (app đã gửi webhook, đang hoàn thiện phần email)
- [x] Tuần 6: Đăng nhập bằng Google, khoá `/portal`; đăng nhập bằng email và mật khẩu, khoá `/admin`

## Công nghệ

- [Next.js 16](https://nextjs.org) (App Router), React 19, TypeScript, Tailwind CSS v4
- [shadcn/ui](https://ui.shadcn.com) trên nền [Base UI](https://base-ui.com), khối giao diện từ [Tailark](https://tailark.com)
- [Supabase](https://supabase.com) (database), [Gemini](https://ai.google.dev) (AI), [Make.com](https://www.make.com) (tự động hoá)
