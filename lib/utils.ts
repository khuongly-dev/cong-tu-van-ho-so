import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Hiển thị thời gian theo giờ Việt Nam, bất kể server chạy ở múi giờ nào (Vercel dùng UTC).
const dateTimeFormat = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
})

const timeFormat = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "2-digit",
  minute: "2-digit",
})

export function formatDateTime(value: string) {
  return dateTimeFormat.format(new Date(value))
}

export function formatTime(value: string) {
  return timeFormat.format(new Date(value))
}
