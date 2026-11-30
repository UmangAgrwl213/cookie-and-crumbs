import Link from "next/link";
import { MapPin, Phone, Clock, ExternalLink } from "lucide-react";
import { Button } from "@/components/atoms/Button";
import { BAKERY_INFO } from "@/lib/bakery-info";

export default function LocationsPage() {
  return (
    <div className="container-tight py-12 md:py-16">
      <div className="mx-auto max-w-4xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-2">
          Visit Us
        </p>
        <h1 className="font-display text-4xl md:text-5xl font-medium">Bakery Location</h1>
        <p className="mt-4 text-lg text-muted-foreground leading-relaxed">
          Stop by for 100% eggless warm cookies straight from the oven, laminated morning buns,
          and custom celebration cakes.
        </p>

        <div className="mt-10 grid gap-8 md:grid-cols-2 items-start">
          <div className="space-y-4 rounded-2xl border border-border bg-card p-6 shadow-xs">
            <h2 className="font-display text-2xl font-medium">{BAKERY_INFO.name}</h2>
            <div className="space-y-3 text-sm text-muted-foreground">
              <p className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                <span>{BAKERY_INFO.fullAddress}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                <span>{BAKERY_INFO.phone}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                <span>{BAKERY_INFO.hours}</span>
              </p>
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <Button asChild>
                <a
                  href={BAKERY_INFO.mapsQueryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open in Google Maps
                  <ExternalLink className="h-4 w-4 ml-2" aria-hidden="true" />
                </a>
              </Button>
              <Button asChild variant="outline">
                <Link href="/contact">Contact Us</Link>
              </Button>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs aspect-[4/3]">
            <iframe
              title="Cookie & Crumbs Location Map"
              src={BAKERY_INFO.mapsEmbedUrl}
              className="h-full w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
