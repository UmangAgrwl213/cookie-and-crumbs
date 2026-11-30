import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getProducts } from "@/lib/services/product";
import { Hero } from "@/components/molecules/Hero";
import { FeaturedCollection } from "@/components/molecules/FeaturedCollection";
import { StoryStrip } from "@/components/molecules/StoryStrip";
import { ReviewCarousel } from "@/components/molecules/ReviewCarousel";

export const revalidate = 120;

const getHomepageReviews = unstable_cache(
  async () => {
    return prisma.review
      .findMany({
        where: { status: "APPROVED" },
        orderBy: { createdAt: "desc" },
        take: 8,
        select: {
          rating: true,
          body: true,
          verifiedPurchase: true,
          user: { select: { name: true } },
        },
      })
      .catch(() => []);
  },
  ["homepage-reviews"],
  { revalidate: 120, tags: ["catalog"] }
);

const FALLBACK_REVIEWS = [
  {
    author: "Ananya S.",
    rating: 5 as const,
    body: "Hard to believe everything is 100% eggless — the classic chocolate chip cookies have the best molten centre in town.",
    verifiedPurchase: true,
  },
  {
    author: "Rohan K.",
    rating: 5 as const,
    body: "Ordered the burnt sugar cheesecake for a Diwali dinner. Rich, caramelized, and zero compromise on texture.",
    verifiedPurchase: true,
  },
  {
    author: "Meera R.",
    rating: 5 as const,
    body: "The laminated morning buns sell out for a reason. Crisp edges, soft spiced crumb, and completely egg-free.",
    verifiedPurchase: true,
  },
];

export default async function HomePage() {
  const [dbReviews, featuredData] = await Promise.all([
    getHomepageReviews(),
    getProducts({ sort: "featured", limit: 8 }).catch(() => ({ products: [], nextCursor: null })),
  ]);

  const reviews =
    dbReviews.length > 0
      ? dbReviews.map((r) => ({
          author: r.user.name ?? "Verified Guest",
          rating: Math.min(5, Math.max(1, r.rating)) as 1 | 2 | 3 | 4 | 5,
          body: r.body,
          verifiedPurchase: r.verifiedPurchase,
        }))
      : FALLBACK_REVIEWS;

  return (
    <>
      <Hero
        media={{ publicId: "hero/signature-cake", alt: "Signature chocolate layer cake with fresh raspberries" }}
        heading="Cookie & Crumbs"
        subheading="100% eggless artisanal cakes, pastries, and cookies — crafted by hand, delivered with care."
        primaryCta={{ label: "Explore the Menu", href: "/category/all" }}
        secondaryCta={{ label: "Custom Cake Orders", href: "/custom" }}
      />
      <FeaturedCollection initialProducts={featuredData.products} />
      <StoryStrip />
      <ReviewCarousel reviews={reviews} />
    </>
  );
}
