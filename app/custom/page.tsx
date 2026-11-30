"use client";

import Link from "next/link";
import { useState } from "react";
import { Cake, Check } from "lucide-react";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";

export default function CustomOrdersPage() {
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="container-tight py-12 md:py-16">
      <div className="mx-auto max-w-2xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1 text-xs font-medium text-primary mb-4">
          <Cake className="h-3.5 w-3.5" aria-hidden="true" />
          Bespoke Celebration Cakes
        </div>
        <h1 className="font-display text-4xl md:text-5xl font-medium">
          Custom Cake Orders
        </h1>
        <p className="mt-3 text-muted-foreground">
          Weddings, birthdays, and milestone dinners—made to order with European butter, single-origin
          chocolate, and seasonal fruit. Please allow 3–5 days lead time.
        </p>

        {submitted ? (
          <div className="mt-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-emerald-950">
            <div className="flex items-center gap-2 font-medium text-lg">
              <Check className="h-5 w-5 text-emerald-700" aria-hidden="true" />
              Inquiry Received
            </div>
            <p className="mt-2 text-sm text-emerald-900">
              Our pastry team will review your event details and reply within 24 hours with a custom
              tasting &amp; pricing quote.
            </p>
            <div className="mt-6 flex gap-3">
              <Button onClick={() => setSubmitted(false)} variant="outline">
                Submit Another Inquiry
              </Button>
              <Button asChild>
                <Link href="/category/cakes">Browse Ready-to-Order Cakes</Link>
              </Button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="mt-8 space-y-5 rounded-2xl border border-border bg-card p-6 md:p-8 shadow-sm"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium mb-1.5" htmlFor="co-name">
                  Your Name *
                </label>
                <Input id="co-name" required placeholder="Aarav Sharma" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" htmlFor="co-email">
                  Email *
                </label>
                <Input id="co-email" type="email" required placeholder="aarav@example.com" />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-medium mb-1.5" htmlFor="co-date">
                  Event Date *
                </label>
                <Input id="co-date" type="date" required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" htmlFor="co-guests">
                  Weight &amp; Servings
                </label>
                <select
                  id="co-guests"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option>500 g (Serves 4–6)</option>
                  <option>1 kg (Serves 8–12)</option>
                  <option>2 kg (2-Tier Celebration)</option>
                  <option>3 kg+ (Multi-Tier Wedding / Event)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" htmlFor="co-flavor">
                  Flavor Profile
                </label>
                <select
                  id="co-flavor"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option>Dark Chocolate &amp; Raspberry</option>
                  <option>Burnt Sugar &amp; Vanilla Bean</option>
                  <option>Espresso Tiramisu</option>
                  <option>Pistachio &amp; Rosewater</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5" htmlFor="co-notes">
                Inscription, Dietary Needs &amp; Design Notes
              </label>
              <textarea
                id="co-notes"
                rows={4}
                placeholder="Tell us about colors, inscription text, or allergies..."
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            <Button type="submit" size="lg">
              Request Custom Cake Quote
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
