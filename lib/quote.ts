// Options and prices for the quote form on the homepage.
// Shared by the UI (display) and the server (app/actions/quote.ts computes the price and validates input),
// so a price changed here changes in both places. The price saved in the database is the price when the customer submitted.

export type ServicePackage = "basic" | "comprehensive";

// Status of a quote request (the `status` column of `requests`). Labels and colours are in
// components/status-badge.tsx (requestStatusMeta). Values stored in the database are mapped in lib/db-codes.ts.
export const requestStatuses = ["pending", "approved", "rejected"] as const;
export type RequestStatus = (typeof requestStatuses)[number];

export function isRequestStatus(value: unknown): value is RequestStatus {
  return (requestStatuses as readonly unknown[]).includes(value);
}

export const countries = [
  "United States",
  "United Kingdom",
  "Australia",
  "Canada",
  "South Korea",
  "Japan",
] as const;

export const degreeLevels = [
  { value: "high_school", label: "High school" },
  { value: "bachelor", label: "Bachelor's" },
  { value: "master", label: "Master's" },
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
    id: "basic",
    name: "Basic",
    price: 15_000_000,
    description: "A good fit if your application is simple and most of your documents are ready.",
    benefits: [
      "Automatic check against school requirements",
      "Document validation (transcript, IELTS, ID or passport)",
      "Email support within 24 hours",
      "1 free resubmission",
    ],
  },
  {
    id: "comprehensive",
    name: "Comprehensive",
    price: 30_000_000,
    description: "Full support from choosing a school to submitting your application.",
    benefits: [
      "Everything in the Basic package",
      "1-on-1 school selection advice",
      "Unlimited application reviews",
      "Priority phone and email support",
      "Weekly progress updates",
    ],
  },
];

export function formatVnd(value: number) {
  return `${value.toLocaleString("en-US")} VND`;
}
