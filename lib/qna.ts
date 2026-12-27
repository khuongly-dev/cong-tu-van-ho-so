// The QnA list the chatbot is allowed to answer from.
// To teach the chatbot something new, just add a { question, answer } pair here.
// The chatbot will NOT answer anything outside this list.

import { formatVnd, servicePackages } from "@/lib/quote";

export interface QnA {
  question: string;
  answer: string;
}

export const qna: QnA[] = [
  {
    question: "What does the service include?",
    answer:
      "We handle checking your scores against school requirements, reviewing your documents and advising on school choice, in 2 packages: Basic and Comprehensive.",
  },
  {
    question: "How long until I get a result?",
    answer:
      "Once all your documents are submitted and valid, you see how your scores compare with school requirements right away. An advisor will then call you within 24 hours to confirm.",
  },
  {
    question: "How much does it cost?",
    answer:
      // Prices come from lib/quote.ts so the chatbot always matches the quote form.
      servicePackages.map((p) => `${p.name} package: ${formatVnd(p.price)}`).join(", ") +
      ". See the quote section on this page for what each package includes.",
  },
  {
    question: "What documents do I need?",
    answer:
      "Just 3 things: your transcript (PDF), a photo of your IELTS certificate, and a photo of your national ID or passport.",
  },
];

// Fixed answer for questions outside the QnA list.
export const fallbackAnswer =
  "I do not have enough information to answer that accurately. Please leave a request in the quote form on this page and an advisor will get in touch!";
