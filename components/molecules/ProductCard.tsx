"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Check, Plus, Star } from "lucide-react";
import { Button } from "@/components/atoms/Button";
import { Badge, type BadgeVariantType } from "@/components/atoms/Badge";
import { getImageUrl } from "@/lib/cloudinary";
import { useCartStore } from "@/lib/stores/cart";
import { saveCartAddition } from "@/lib/cart-removal";
import { useToast } from "@/lib/hooks/use-toast";
import { cn, formatPrice } from "@/lib/utils";

export interface ProductCardImage {
  publicId: string;
  alt: string;
  blurDataUrl?: string;
}

interface ProductCardProps {
  product: {
    id: string;
    slug: string;
    name: string;
    priceCents: number;
    compareAtCents?: number;
    image?: ProductCardImage;
    badge?: "new" | "limited" | "sold-out" | "bestseller";
    rating?: { average: number; count: number };
    defaultVariantId?: string;
  };
  variant?: "grid" | "carousel" | "compact";
  priority?: boolean;
  onQuickAdd?: (productId: string) => void;
  enableQuickAdd?: boolean;
}

const badgeLabel: Record<string, string> = {
  new: "New",
  limited: "Limited",
  "sold-out": "Sold Out",
  bestseller: "Bestseller",
};

export function ProductCard({
  product,
  variant = "grid",
  priority = false,
  onQuickAdd,
  enableQuickAdd = true,
}: ProductCardProps) {
  const [added, setAdded] = useState(false);
  const { toast } = useToast();
  const addItem = useCartStore((s) => s.addItem);
  const isSyncing = useCartStore((s) => s.isSyncing);

  const isSoldOut = product.badge === "sold-out";
  const showQuickAdd = !isSoldOut && (Boolean(onQuickAdd) || enableQuickAdd);

  const handleQuickAdd = async () => {
    if (isSoldOut || useCartStore.getState().isSyncing) return;
    if (onQuickAdd) {
      onQuickAdd(product.id);
    } else {
      const { cartId, items: previousItems, setSyncing } = useCartStore.getState();
      setSyncing(true);
      addItem({
        productId: product.id,
        variantId: product.defaultVariantId,
        name: product.name,
        quantity: 1,
        unitPriceCents: product.priceCents,
        image: product.image
          ? { publicId: product.image.publicId, alt: product.image.alt }
          : undefined,
      });
      try {
        await saveCartAddition(cartId, {
          productId: product.id,
          variantId: product.defaultVariantId,
          quantity: 1,
        });
      } catch {
        if (useCartStore.getState().cartId === cartId) {
          useCartStore.setState({ items: previousItems });
        }
        toast({ title: "Could not add item", description: "Please try again.", variant: "destructive" });
        return;
      } finally {
        setSyncing(false);
      }
    }
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  };

  return (
    <div
      className={cn(
        "group relative flex flex-col",
        variant === "compact" && "max-w-[220px]"
      )}
    >
      <div className="product-tile shadow-sm">
        <Link href={`/product/${product.slug}`} className="block relative" aria-label={product.name}>
          {product.image ? (
            <Image
              src={getImageUrl(product.image.publicId, {
                width: variant === "compact" ? 400 : 800,
                height: variant === "compact" ? 400 : 800,
                crop: "fill",
              })}
              alt={product.image.alt}
              width={variant === "compact" ? 400 : 800}
              height={variant === "compact" ? 400 : 800}
              sizes={variant === "compact" ? "220px" : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"}
              loading={priority ? "eager" : "lazy"}
              className={cn(
                "aspect-square w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]",
                isSoldOut && "opacity-50 saturate-50"
              )}
            />
          ) : (
            <div className="aspect-square w-full bg-muted flex items-center justify-center text-xs text-muted-foreground">
              No image
            </div>
          )}
        </Link>

        {product.badge && !isSoldOut && (
          <Badge variant={product.badge as BadgeVariantType} className="absolute left-3 top-3 z-10">
            {badgeLabel[product.badge]}
          </Badge>
        )}
        {isSoldOut && (
          <Badge variant="soldout" className="absolute left-3 top-3 z-10">
            Sold Out
          </Badge>
        )}

        {showQuickAdd && (
          <Button
            size="sm"
            onClick={handleQuickAdd}
            disabled={isSyncing}
            className={cn(
              "absolute bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] shadow-md transition-all duration-200 active:scale-[0.98]",
              added
                ? "opacity-100 bg-emerald-700 hover:bg-emerald-700 text-white"
                : "opacity-95 sm:opacity-0 sm:translate-y-1 sm:group-hover:opacity-100 sm:group-hover:translate-y-0 focus-visible:opacity-100"
            )}
            aria-label={`Quick add ${product.name} to cart`}
          >
            {added ? (
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-4 h-4" aria-hidden="true" />
                Added
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <Plus className="w-4 h-4" aria-hidden="true" />
                Quick Add
              </span>
            )}
          </Button>
        )}
      </div>

      <div className="mt-3 flex flex-col gap-1">
        <Link
          href={`/product/${product.slug}`}
          className={cn(
            "font-medium leading-snug hover:text-primary transition-colors",
            variant === "compact" ? "text-sm" : "text-base"
          )}
        >
          {product.name}
        </Link>
        <div className="flex items-center justify-between">
          <div className="flex items-baseline gap-2">
            <span className="tabular-nums font-semibold">{formatPrice(product.priceCents)}</span>
            {product.compareAtCents && (
              <span className="text-sm text-muted-foreground line-through">
                {formatPrice(product.compareAtCents)}
              </span>
            )}
          </div>
          {product.rating && (
            <span className="flex items-center gap-1 text-sm text-muted-foreground" aria-label={`Rated ${product.rating.average} out of 5`}>
              <Star className="w-4 h-4 fill-primary text-primary" aria-hidden="true" />
              <span className="tabular-nums">{product.rating.average.toFixed(1)}</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
