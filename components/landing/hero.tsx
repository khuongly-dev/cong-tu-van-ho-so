import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function Hero() {
  return (
    <section className="pt-44">
      <div className="mx-auto max-w-7xl px-6">
        <h1 className="max-w-2xl text-balance text-5xl font-medium tracking-tight md:text-6xl lg:mt-16">
          Study abroad applications made clear, from quote to approval
        </h1>

        <p className="mt-6 max-w-2xl text-balance text-muted-foreground md:text-lg">
          See your price as soon as you fill in the form, submit documents online and find out which schools&apos;
          minimum scores you meet.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button
            size="lg"
            nativeButton={false}
            render={<Link href="#quote">Get a quote</Link>}
          />
          <Button
            variant="outline"
            size="lg"
            nativeButton={false}
            render={<Link href="/portal">Open the portal</Link>}
          />
        </div>

        <div className="relative mt-10 overflow-hidden rounded-3xl shadow-2xl shadow-black/10 ring-1 ring-foreground/6.5 sm:mt-14">
          <Image
            src="https://images.unsplash.com/photo-1541339907198-e08756dedf3f?q=80&w=2400&auto=format&fit=crop"
            alt="Students throwing their graduation caps after completing a study abroad programme"
            width={2400}
            height={1000}
            priority
            className="aspect-21/9 w-full object-cover"
          />
        </div>
      </div>
    </section>
  );
}
