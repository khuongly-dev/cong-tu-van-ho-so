import type { countries, DegreeLevel, RequestStatus, ServicePackage } from "@/lib/quote";

// The code uses English values, but the `requests` table still stores the original Vietnamese ones
// (its check constraints only accept those). This file is the only place that translates between the two.
// To store English values instead, migrate the rows and constraints, then delete this file.

type Country = (typeof countries)[number];

const country: Record<Country, string> = {
  "United States": "Mỹ",
  "United Kingdom": "Anh",
  Australia: "Úc",
  Canada: "Canada",
  "South Korea": "Hàn Quốc",
  Japan: "Nhật Bản",
};

const degreeLevel: Record<DegreeLevel, string> = {
  high_school: "thpt",
  bachelor: "dai_hoc",
  master: "thac_si",
};

const servicePackage: Record<ServicePackage, string> = {
  basic: "co_ban",
  comprehensive: "toan_dien",
};

const requestStatus: Record<RequestStatus, string> = {
  pending: "cho_duyet",
  approved: "da_duyet",
  rejected: "tu_choi",
};

function keyOf<K extends string>(codes: Record<K, string>, stored: string): K | undefined {
  return (Object.keys(codes) as K[]).find((key) => codes[key] === stored);
}

export const toDb = { country, degreeLevel, servicePackage, requestStatus };

export const fromDb = {
  country: (stored: string): string => keyOf(country, stored) ?? stored,
  degreeLevel: (stored: string): string => keyOf(degreeLevel, stored) ?? stored,
  servicePackage: (stored: string) => keyOf(servicePackage, stored) ?? (stored as ServicePackage),
  requestStatus: (stored: string): RequestStatus => keyOf(requestStatus, stored) ?? "pending",
};
