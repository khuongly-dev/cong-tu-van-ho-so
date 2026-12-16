// Bộ QnA mà chatbot được phép dựa vào để trả lời.
// Muốn chatbot biết thêm điều gì, chỉ cần thêm một cặp { question, answer } vào đây.
// Chatbot sẽ KHÔNG trả lời những gì nằm ngoài danh sách này.

import { formatVnd, servicePackages } from "@/lib/quote";

export interface QnA {
  question: string;
  answer: string;
}

export const qna: QnA[] = [
  {
    question: "Dịch vụ này gồm những gì?",
    answer:
      "Bên mình lo phần đối chiếu điểm chuẩn, kiểm tra hồ sơ và tư vấn chọn trường, chia làm 2 gói: Cơ bản và Toàn diện.",
  },
  {
    question: "Bao lâu thì có kết quả xét duyệt?",
    answer:
      "Nộp đủ giấy tờ là có kết quả đối chiếu điểm chuẩn ngay. Sau đó tư vấn viên sẽ gọi xác nhận lại với bạn trong vòng 24h.",
  },
  {
    question: "Chi phí dịch vụ là bao nhiêu?",
    answer:
      // Giá lấy từ lib/quote.ts để chatbot luôn khớp với form báo giá.
      servicePackages.map((p, i) => `${i ? "gói" : "Gói"} ${p.name} ${formatVnd(p.price)}`).join(", ") +
      " nhé. Bạn kéo lên phần báo giá phía trên để xem chi tiết quyền lợi từng gói.",
  },
  {
    question: "Tôi cần chuẩn bị giấy tờ gì?",
    answer:
      "3 thứ thôi: bảng điểm (PDF), ảnh chứng chỉ IELTS, và ảnh CMND/CCCD hoặc hộ chiếu.",
  },
];

// Câu trả lời cố định khi câu hỏi nằm ngoài bộ QnA.
export const fallbackAnswer =
  "Câu này mình chưa có thông tin để trả lời chính xác. Bạn để lại yêu cầu ở form báo giá phía trên, tư vấn viên sẽ liên hệ hỗ trợ bạn nhé!";
