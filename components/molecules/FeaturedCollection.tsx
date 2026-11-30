"use client";

import { ProductCard, type ProductCardImage } from "@/components/molecules/ProductCard";
import { SkeletonBlock } from "@/components/skeletons/SkeletonBlock";
import { Button } from "@/components/atoms/Button";
import { useProducts } from "@/lib/hooks/use-products";
import Link from "next/link";

export interface FeaturedProduct {
  id: string;
  slug: string;
  name: string;
  priceCents: number;
  compareAtCents?: number;
  defaultVariantId?: string;
  image?: ProductCardImage;
  badge?: "new" | "limited" | "sold-out" | "bestseller";
  rating?: { average: number; count: number };
}

const FALLBACK_PRODUCTS: FeaturedProduct[] = [
  {
    id: "demo-1",
    slug: "classic-chocolate-chip",
    name: "Classic Chocolate Chip",
    priceCents: 18000,
    badge: "bestseller",
    image: { publicId: "/images/products/classic-chocolate-chip.jpg", alt: "Classic Chocolate Chip" },
    rating: { average: 4.9, count: 214 },
  },
  {
    id: "demo-2",
    slug: "burnt-sugar-cheesecake",
    name: "Burnt Sugar Cheesecake",
    priceCents: 165000,
    image: { publicId: "/images/products/burnt-sugar-cheesecake.jpg", alt: "Burnt Sugar Cheesecake" },
  },
  {
    id: "demo-3",
    slug: "morning-bun",
    name: "Morning Bun",
    priceCents: 19000,
    badge: "new",
    image: { publicId: "/images/products/morning-bun.jpg", alt: "Morning Bun" },
    rating: { average: 4.9, count: 87 },
  },
  {
    id: "demo-4",
    slug: "espresso-tiramisu",
    name: "Espresso Tiramisu",
    priceCents: 185000,
    image: { publicId: "/images/products/espresso-tiramisu.jpg", alt: "Espresso Tiramisu" },
    rating: { average: 4.8, count: 156 },
  },
];

export function FeaturedCollection({ initialProducts }: { initialProducts?: FeaturedProduct[] }) {
  const hasInitial = Boolean(initialProducts && initialProducts.length > 0);
  const { data, isLoading, isError } = useProducts({ sort: "featured", limit: 8 });
  const products = hasInitial
    ? initialProducts!
    : data?.products && data.products.length > 0
      ? data.products
      : isError || !isLoading
        ? FALLBACK_PRODUCTS
        : [];
  const showSkeleton = !hasInitial && isLoading;

  return (
    <section className="container-tight py-16 md:py-24" aria-labelledby="featured-heading">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-10">
        <div>
          <p className="text-sm font-medium uppercase tracking-wider text-primary mb-2">From our ovens</p>
          <h2 id="featured-heading" className="font-display text-3xl md:text-4xl font-medium">
            Featured This Week
          </h2>
        </div>
        <Button asChild variant="outline">
          <Link href="/category/all">View All</Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
        {showSkeleton
          ? Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex flex-col gap-3">
                <SkeletonBlock width="100%" height={300} />
                <SkeletonBlock width="70%" height={16} className="!h-4" />
                <SkeletonBlock width="30%" height={14} className="!h-3.5" />
              </div>
            ))
          : products.map((product, index) => (
              <ProductCard key={product.id} product={product} priority={index < 4} />
            ))}
      </div>
    </section>
  );
}