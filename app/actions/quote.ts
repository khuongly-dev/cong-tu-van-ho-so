"use server";

import { after } from "next/server";
import { toDb } from "@/lib/db-codes";
import { countries, degreeLevels, servicePackages } from "@/lib/quote";
import { sendQuoteWebhook } from "@/lib/make-webhook";
import { supabaseAdmin } from "@/lib/supabase-admin";

// Server Action of the quote form on the homepage (components/landing/quote-form.tsx).
// Runs on the server: computes the price from lib/quote.ts (never trusts a price from the browser),
// validates the input, then saves it to the `requests` table with the secret key. The browser never touches the database.
// Note: anyone can call this with a direct POST, so all input must be checked again here.

export interface QuoteInput {
  fullName: string;
  country: string;
  degreeLevel: string;
  package: string;
  email: string;
  phone: string;
}

export type QuoteResult =
  | { ok: true; quote: number; packageName: string }
  | { ok: false; error: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Vietnamese numbers: 0xxxxxxxxx or +84xxxxxxxxx (spaces, dots and hyphens allowed).
const PHONE = /^(\+84|0)\d{9,10}$/;

export async function submitQuote(input: QuoteInput): Promise<QuoteResult> {
  const fullName = String(input?.fullName ?? "").trim().replace(/\s+/g, " ");
  const country = String(input?.country ?? "");
  const degreeLevel = String(input?.degreeLevel ?? "");
  const email = String(input?.email ?? "").trim().toLowerCase();
  const phone = String(input?.phone ?? "").replace(/[\s.-]/g, "");
  const pkg = servicePackages.find((p) => p.id === input?.package);

  const selectedCountry = countries.find((c) => c === country);
  if (!selectedCountry) {
    return { ok: false, error: "Please choose the country you want to study in." };
  }
  const degree = degreeLevels.find((l) => l.value === degreeLevel);
  if (!degree) {
    return { ok: false, error: "Invalid degree level." };
  }
  if (!pkg) {
    return { ok: false, error: "Invalid service package." };
  }
  if (!fullName || fullName.length > 100) {
    return { ok: false, error: "Please enter your full name (up to 100 characters)." };
  }
  if (email.length > 254 || !EMAIL.test(email)) {
    return { ok: false, error: "Please enter a valid email address." };
  }
  if (!PHONE.test(phone)) {
    return { ok: false, error: "Please enter a valid Vietnamese phone number (for example 0901234567)." };
  }

  const { error } = await supabaseAdmin().from("requests").insert({
    full_name: fullName,
    country: toDb.country[selectedCountry],
    degree_level: toDb.degreeLevel[degree.value],
    package: toDb.servicePackage[pkg.id],
    quote: pkg.price,
    email,
    phone,
  });
  if (error) {
    console.error("Supabase error:", error);
    return { ok: false, error: "Your request could not be sent. Please try again in a few minutes." };
  }

  // Runs after the result is returned, so the customer sees the price without waiting for Make.com.
  after(() =>
    sendQuoteWebhook({ full_name: fullName, email, package: pkg.name, quote: pkg.price }),
  );

  return { ok: true, quote: pkg.price, packageName: pkg.name };
}
