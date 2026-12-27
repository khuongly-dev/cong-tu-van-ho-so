import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { supportEmail } from "@/lib/contact";

export const metadata: Metadata = {
  title: "Privacy policy | FlyHigh",
  description: "What information FlyHigh collects, why, where it is stored and how to request deletion.",
};

// Update the content and the date here whenever the product collects new data or sends data to a new service.
const updatedAt = "27 December 2026";

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 pb-24 pt-32">
        <h1 className="text-3xl font-medium tracking-tight">Privacy policy</h1>
        <p className="mt-2 text-sm text-muted-foreground">Last updated: {updatedAt}</p>

        <div className="mt-10 space-y-10 leading-relaxed text-muted-foreground [&_h2]:text-lg [&_h2]:font-medium [&_h2]:text-foreground [&_strong]:font-medium [&_strong]:text-foreground">
          <section>
            <h2>Information we collect</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li>
                <strong>Google account:</strong> your email and name, when you sign in with Google.
              </li>
              <li>
                <strong>Quote form details:</strong> your full name, email, phone number, and the country, degree level and
                service package you choose.
              </li>
              <li>
                <strong>Documents you upload:</strong> transcript, IELTS certificate, national ID or passport. The system reads
                and stores the information it needs, such as your name, date of birth, scores and document number. It does
                not store the original files.
              </li>
              <li>
                <strong>Your conversations</strong> with the chatbot on the homepage.
              </li>
            </ul>
          </section>

          <section>
            <h2>How we use it</h2>
            <p className="mt-3">
              We use this information to process your study abroad application: giving quotes, contacting you with advice,
              checking documents, comparing your scores with school requirements and suggesting scholarships.
            </p>
          </section>

          <section>
            <h2>Where it is stored and processed</h2>
            <p className="mt-3">
              Data is stored in <strong>Supabase</strong>, a cloud database service. The documents you upload, your scores
              and your chatbot questions are sent to <strong>Google Gemini</strong> to read the content, suggest scholarships
              and answer you. When you request a quote or your request is approved, your name, email and quote details are
              sent through <strong>Make.com</strong> to email you.
            </p>
            <p className="mt-3">
              This website uses cookies to keep you signed in and to recognise your conversation when you return.
            </p>
          </section>

          <section>
            <h2>Requesting deletion</h2>
            <p className="mt-3">
              To have your data deleted, send an email to{" "}
              <a href={`mailto:${supportEmail}`} className="font-medium text-primary underline underline-offset-4">
                {supportEmail}
              </a>
              . Please include the email or phone number you used so we can find the right information.
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
