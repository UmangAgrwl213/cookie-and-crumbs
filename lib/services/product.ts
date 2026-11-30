import { Prisma } from "@prisma/client";
import { unstable_cache } from "next/cache";
import { prisma, withDbRetry } from "@/lib/prisma";
import type { ProductQuery } from "@/lib/schemas/product";

const cardInclude = {
  images: {
    where: { isPrimary: true },
    take: 1,
  },
  variants: { where: { inStock: true }, orderBy: { sortOrder: "asc" as const } },
} satisfies Prisma.ProductInclude;

export type ProductCardRecord = Prisma.ProductGetPayload<{ include: typeof cardInclude }>;

function toCard(product: ProductCardRecord) {
  const image = product.images[0];
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    priceCents: product.basePriceCents,
    defaultVariantId: product.variants[0]?.id,
    image: image ? { publicId: image.publicId, alt: image.alt } : undefined,
    badge: (!product.isFeatured && product.sortOrder === 0 && product.isActive
      ? ("new" as const)
      : undefined),
  };
}

export const getProducts = unstable_cache(
  async (query: ProductQuery) => {
    const { q, category, sort, cursor, limit, priceMin, priceMax } = query;

    const where: Prisma.ProductWhereInput = {
      isActive: true,
    };

    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { category: { name: { contains: q, mode: "insensitive" } } },
      ];
    }

    if (category && category !== "all") {
      where.category = { slug: category };
    }
    if (priceMin !== undefined || priceMax !== undefined) {
      where.basePriceCents = {};
      if (priceMin !== undefined) where.basePriceCents.gte = priceMin;
      if (priceMax !== undefined) where.basePriceCents.lte = priceMax;
    }

    const orderBy: Prisma.ProductOrderByWithRelationInput =
      sort === "price_asc"
        ? { basePriceCents: "asc" }
        : sort === "price_desc"
          ? { basePriceCents: "desc" }
          : sort === "newest"
            ? { createdAt: "desc" }
            : { isFeatured: "desc" };

    const products = await withDbRetry(() =>
      prisma.product.findMany({
        where,
        include: cardInclude,
        orderBy,
        take: limit + 1,
        ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      })
    );

    const hasMore = products.length > limit;
    const page = hasMore ? products.slice(0, limit) : products;

    return {
      products: page.map(toCard),
      nextCursor: hasMore ? page[page.length - 1]?.id ?? null : null,
    };
  },
  ["products-list"],
  { revalidate: 120, tags: ["catalog"] }
);

export const getProductBySlug = unstable_cache(
  async (slug: string) => {
    const product = await withDbRetry(() =>
      prisma.product.findUnique({
        where: { slug },
        include: {
          category: true,
          images: { orderBy: { sortOrder: "asc" } },
          variants: { orderBy: { sortOrder: "asc" } },
        },
      })
    );
    return product;
  },
  ["product-by-slug"],
  { revalidate: 120, tags: ["catalog"] }
);

export const getRelatedProducts = unstable_cache(
  async (productId: string, categoryId: string, limit = 4) => {
    return withDbRetry(() =>
      prisma.product.findMany({
        where: { isActive: true, categoryId, id: { not: productId } },
        include: cardInclude,
        take: limit,
      })
    );
  },
  ["related-products"],
  { revalidate: 120, tags: ["catalog"] }
);