import Link from "next/link";
import { unstable_cache } from "next/cache";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { FilterSidebar } from "@/components/molecules/FilterSidebar";
import { ProductGrid } from "@/components/molecules/ProductGrid";
import { cn } from "@/lib/utils";

export const revalidate = 60;

interface PageProps {
  params: Promise<{ slug: string }>;
}

const getCategoryPageData = unstable_cache(
  async (slug: string) => {
    const isAll = slug === "all";

    const allCategories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, slug: true, name: true, description: true },
    });

    const category = isAll
      ? null
      : allCategories.find((c) => c.slug === slug) ?? null;

    if (!isAll && !category) {
      return { notFound: true as const };
    }

    const products = await prisma.product.findMany({
      where: isAll
        ? { isActive: true }
        : { isActive: true, categoryId: category!.id },
      include: {
        images: { where: { isPrimary: true }, take: 1 },
        variants: { where: { inStock: true }, orderBy: { sortOrder: "asc" } },
      },
      orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
      take: 48,
    });

    const flavorSet = new Set<string>();
    let minPrice = Infinity;
    let maxPrice = 0;

    for (const p of products) {
      if (p.basePriceCents < minPrice) minPrice = p.basePriceCents;
      if (p.basePriceCents > maxPrice) maxPrice = p.basePriceCents;
      for (const v of p.variants) {
        if (v.flavor) flavorSet.add(v.flavor);
      }
    }

    return {
      notFound: false as const,
      isAll,
      category,
      allCategories,
      products,
      flavors: Array.from(flavorSet).map((flavor) => ({ flavor })),
      priceRange: {
        min: minPrice === Infinity ? 0 : minPrice,
        max: maxPrice,
      },
    };
  },
  ["category-page-data"],
  { revalidate: 60, tags: ["catalog"] }
);

export default async function CategoryPage({ params }: PageProps) {
  const { slug } = await params;
  const data = await getCategoryPageData(slug);

  if (data.notFound) notFound();

  const { isAll, category, allCategories, products, flavors, priceRange } = data;

  return (
    <div className="container-tight py-8">
      <div className="mb-6">
        <h1 className="font-display text-4xl font-medium">
          {isAll ? "All Baked Goods" : category!.name}
        </h1>
        <p className="mt-2 text-muted-foreground">
          {isAll
            ? "Small-batch cookies, cakes, pastries, preserves, and curated gift boxes baked fresh daily."
            : category!.description}
        </p>
      </div>

      <nav aria-label="Category filter" className="mb-8 flex flex-wrap gap-2">
        <Link
          href="/category/all"
          prefetch={true}
          className={cn(
            "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
            isAll
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-background text-foreground/80 hover:border-primary/60 hover:text-foreground"
          )}
        >
          All
        </Link>
        {allCategories.map((cat) => (
          <Link
            key={cat.id}
            href={`/category/${cat.slug}`}
            prefetch={true}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
              !isAll && cat.slug === slug
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-foreground/80 hover:border-primary/60 hover:text-foreground"
            )}
          >
            {cat.name}
          </Link>
        ))}
      </nav>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[280px_1fr]">
        <FilterSidebar facets={flavors} priceRange={priceRange} />
        <ProductGrid
          initialProducts={products.map((p) => ({
            id: p.id,
            slug: p.slug,
            name: p.name,
            priceCents: p.basePriceCents,
            defaultVariantId: p.variants[0]?.id,
            image: p.images[0]
              ? { publicId: p.images[0].publicId, alt: p.images[0].alt }
              : undefined,
          }))}
        />
      </div>
    </div>
  );
}
