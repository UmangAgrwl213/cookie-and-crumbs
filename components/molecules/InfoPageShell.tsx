import Link from "next/link";
import { Button } from "@/components/atoms/Button";

interface InfoSection {
  heading: string;
  body: string;
}

interface InfoPageShellProps {
  eyebrow: string;
  title: string;
  intro: string;
  sections: InfoSection[];
  cta?: { label: string; href: string };
}

export function InfoPageShell({ eyebrow, title, intro, sections, cta }: InfoPageShellProps) {
  return (
    <div className="container-tight py-12 md:py-16">
      <div className="mx-auto max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-2">
          {eyebrow}
        </p>
        <h1 className="font-display text-4xl md:text-5xl font-medium">{title}</h1>
        <p className="mt-4 text-lg text-muted-foreground leading-relaxed">{intro}</p>

        <div className="mt-10 space-y-6">
          {sections.map((section) => (
            <section
              key={section.heading}
              className="rounded-xl border border-border bg-card p-6 shadow-xs"
            >
              <h2 className="font-display text-xl font-medium">{section.heading}</h2>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{section.body}</p>
            </section>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          {cta && (
            <Button asChild>
              <Link href={cta.href}>{cta.label}</Link>
            </Button>
          )}
          <Button asChild variant="outline">
            <Link href="/category/all">Browse the Menu</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
