"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Gift } from "lucide-react";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { useCartStore } from "@/lib/stores/cart";
import { cn, formatPrice } from "@/lib/utils";

const AMOUNTS = [50000, 100000, 150000, 250000, 500000];

export default function GiftCardsPage() {
  const [amountCents, setAmountCents] = useState(100000);
  const [recipientEmail, setRecipientEmail] = useState("");
  const [note, setNote] = useState("");
  const [added, setAdded] = useState(false);

  const addItem = useCartStore((s) => s.addItem);
  const openCart = useCartStore((s) => s.openCart);

  const handleAddGiftCard = (e: React.FormEvent) => {
    e.preventDefault();
    addItem({
      productId: `gift-card-${amountCents}`,
      name: `Cookie & Crumbs Digital Gift Card (${formatPrice(amountCents)})`,
      quantity: 1,
      unitPriceCents: amountCents,
      image: {
        publicId: "/images/products/signature-gift-box.jpg",
        alt: "Cookie & Crumbs Gift Card",
      },
      config: {
        flavor: "Digital Gift Card",
        giftNote: note.trim() || undefined,
      },
    });
    setAdded(true);
    openCart();
    setTimeout(() => setAdded(false), 1600);
  };

  return (
    <div className="container-tight py-12 md:py-16">
      <div className="mx-auto max-w-2xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1 text-xs font-medium text-primary mb-4">
          <Gift className="h-3.5 w-3.5" aria-hidden="true" />
          Digital &amp; Keepsake Gifting
        </div>
        <h1 className="font-display text-4xl md:text-5xl font-medium">
          Share Something Sweet
        </h1>
        <p className="mt-3 text-muted-foreground">
          Send an instant digital gift card for birthdays, thank-yous, or weekend pastry runs—or
          browse our curated keepsake gift boxes.
        </p>

        <form
          onSubmit={handleAddGiftCard}
          className="mt-8 space-y-6 rounded-2xl border border-border bg-card p-6 md:p-8 shadow-sm"
        >
          <div>
            <span className="block text-sm font-medium mb-3">Select Amount</span>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
              {AMOUNTS.map((cents) => (
                <button
                  key={cents}
                  type="button"
                  onClick={() => setAmountCents(cents)}
                  className={cn(
                    "rounded-lg border py-2.5 text-sm font-semibold tabular-nums transition-colors",
                    amountCents === cents
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background hover:border-primary/60"
                  )}
                >
                  {formatPrice(cents)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="gc-email">
              Recipient Email (optional)
            </label>
            <Input
              id="gc-email"
              type="email"
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              placeholder="friend@example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="gc-note">
              Personal Message (optional)
            </label>
            <textarea
              id="gc-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Enjoy a box of warm cookies on us!"
              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button type="submit" size="lg">
              {added ? (
                <>
                  <Check className="w-4 h-4 mr-2" aria-hidden="true" />
                  Added to Cart
                </>
              ) : (
                `Add ${formatPrice(amountCents)} Gift Card`
              )}
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/category/gift-boxes">Shop Gift Boxes</Link>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
