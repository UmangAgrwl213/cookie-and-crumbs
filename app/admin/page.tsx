import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { AdminMenuManager, type AdminCategory, type AdminProduct } from "@/components/admin/AdminMenuManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Menu & Pricing | Cookie & Crumbs",
};

export default async function AdminPage() {
  let products: AdminProduct[] = [];
  let categories: AdminCategory[] = [];
  let dbError: string | null = null;

  try {
    const [rawProducts, rawCategories] = await Promise.all([
      prisma.product.findMany({
        include: {
          category: { select: { id: true, name: true, slug: true } },
          images: {
            orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
            select: { id: true, publicId: true, alt: true, isPrimary: true },
          },
          variants: {
            orderBy: { sortOrder: "asc" },
            select: { id: true, name: true, flavor: true, priceCents: true, inStock: true },
          },
        },
        orderBy: [{ createdAt: "desc" }],
      }),
      prisma.category.findMany({
        orderBy: { sortOrder: "asc" },
        select: { id: true, name: true, slug: true },
      }),
    ]);

    products = rawProducts;
    categories = rawCategories;
  } catch (err) {
    dbError = err instanceof Error ? err.message : "Could not connect to database.";
  }

  return (
    <AdminMenuManager
      initialProducts={products}
      categories={categories}
      dbError={dbError}
    />
  );
}
