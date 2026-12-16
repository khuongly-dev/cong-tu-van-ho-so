// Lựa chọn và bảng giá của form báo giá trên trang chủ.
// Dùng chung cho giao diện (hiển thị) và server (app/actions/quote.ts tính giá, kiểm tra dữ liệu),
// nên đổi giá ở đây là đổi ở cả hai nơi. Giá lưu vào database là giá tại thời điểm khách gửi.

export type ServicePackage = "co_ban" | "toan_dien";

// Trạng thái của một yêu cầu báo giá (cột `status` bảng `requests`). Nhãn/màu hiển thị nằm ở
// components/status-badge.tsx (requestStatusMeta).
export const requestStatuses = ["cho_duyet", "da_duyet", "tu_choi"] as const;
export type RequestStatus = (typeof requestStatuses)[number];

export function isRequestStatus(value: unknown): value is RequestStatus {
  return (requestStatuses as readonly unknown[]).includes(value);
}

export const countries = [
  "Mỹ",
  "Anh",
  "Úc",
  "Canada",
  "Hàn Quốc",
  "Nhật Bản",
] as const;

export const degreeLevels = [
  { value: "thpt", label: "THPT" },
  { value: "dai_hoc", label: "Đại học" },
  { value: "thac_si", label: "Thạc sĩ" },
] as const;

export type DegreeLevel = (typeof degreeLevels)[number]["value"];

export interface ServiceOption {
  id: ServicePackage;
  name: string;
  price: number;
  description: string;
  benefits: string[];
}

export const servicePackages: ServiceOption[] = [
  {
    id: "co_ban",
    name: "Cơ bản",
    price: 15_000_000,
    description: "Phù hợp nếu hồ sơ của bạn đơn giản và đã chuẩn bị sẵn phần lớn giấy tờ.",
    benefits: [
      "Đối chiếu điểm chuẩn tự động",
      "Kiểm tra hợp lệ giấy tờ (bảng điểm, IELTS, CMND/hộ chiếu)",
      "Hỗ trợ qua email trong 24h",
      "1 lần nộp lại hồ sơ miễn phí",
    ],
  },
  {
    id: "toan_dien",
    name: "Toàn diện",
    price: 30_000_000,
    description: "Đồng hành trọn gói từ tư vấn trường đến nộp hồ sơ.",
    benefits: [
      "Toàn bộ quyền lợi gói Cơ bản",
      "Tư vấn chọn trường 1:1 với chuyên viên",
      "Rà soát hồ sơ không giới hạn số lần",
      "Hỗ trợ ưu tiên qua điện thoại + email",
      "Theo dõi tiến độ xét duyệt hằng tuần",
    ],
  },
];

export function formatVnd(value: number) {
  return value.toLocaleString("vi-VN") + "₫";
}
