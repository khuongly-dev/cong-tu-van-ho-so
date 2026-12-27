import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/logo";
import { supportEmail } from "@/lib/contact";

export function SiteFooter() {
  return (
    <footer className="border-t bg-muted/30">
      <div className="mx-auto max-w-7xl space-y-10 px-6 py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="col-span-full lg:col-span-2">
            <Logo uniColor />
            <p className="mt-4 max-w-sm text-sm text-muted-foreground">
              Study abroad applications made clear, from quote to approval. We support students from choosing a school to
              completing their application.
            </p>
          </div>

          <div>
            <span className="text-sm font-medium text-foreground">Contact</span>
            <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <Mail className="size-4 shrink-0" />
                <span>{supportEmail}</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="size-4 shrink-0" />
                <span>1900 636 999</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="size-4 shrink-0" />
                <span>Sydney NSW 2000, Australia</span>
              </li>
            </ul>
          </div>

          <div>
            <span className="text-sm font-medium text-foreground">Links</span>
            <ul className="mt-4 space-y-3 text-sm">
              <li>
                <Link href="/" className="text-muted-foreground duration-150 hover:text-primary">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/schools" className="text-muted-foreground duration-150 hover:text-primary">
                  School requirements
                </Link>
              </li>
              <li>
                <Link href="/portal" className="text-muted-foreground duration-150 hover:text-primary">
                  Student portal
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="text-muted-foreground duration-150 hover:text-primary">
                  Privacy policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t pt-6">
          <p className="text-sm text-muted-foreground">
            &copy; 2026 FlyHigh. Sample website for educational purposes.
          </p>
        </div>
      </div>
    </footer>
  );
}
