import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { listSchools } from "@/lib/school-store";

export const metadata: Metadata = {
  title: "School requirements | FlyHigh",
  description: "Minimum GPA and IELTS scores for each school FlyHigh checks student profiles against.",
};

export default async function SchoolsPage() {
  const schools = await listSchools();

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 pb-24 pt-32">
        <h1 className="text-3xl font-medium tracking-tight">School requirements</h1>
        <p className="mt-3 text-muted-foreground">
          The minimum scores we compare your profile with. You need to meet both the GPA and the IELTS score.
        </p>

        <Card className="mt-8">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>School</TableHead>
                <TableHead className="text-right">GPA (out of 10)</TableHead>
                <TableHead className="text-right">IELTS</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {schools.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} className="py-8 text-center text-muted-foreground">
                    No schools to show yet.
                  </TableCell>
                </TableRow>
              )}
              {schools.map((school) => (
                <TableRow key={school.id}>
                  <TableCell className="whitespace-normal">
                    <span className="font-medium">{school.name}</span>
                    <span className="block text-muted-foreground">{school.country}</span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{school.minGpa.toFixed(1)}</TableCell>
                  <TableCell className="text-right tabular-nums">{school.minIelts.toFixed(1)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>

        <p className="mt-4 text-sm text-muted-foreground">
          These scores are for reference only. Meeting them does not guarantee admission, which each school decides.
        </p>

        <Button className="mt-8" nativeButton={false} render={<Link href="/portal">Check your scores</Link>} />
      </main>
      <SiteFooter />
    </>
  );
}
