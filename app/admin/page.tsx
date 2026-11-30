import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { checkAdminAccess } from "@/lib/clerk";
import { Button } from "@/components/atoms/Button";
import { AdminMenuManager, type AdminCategory, type AdminProduct } from "@/components/admin/AdminMenuManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Menu & Pricing | Cookie & Crumbs",
};

export default async function AdminPage() {
  const access = await checkAdminAccess();

  if (!access.authorized) {
    if (access.status === 401) {
      redirect("/sign-in");
    }

    return (
      <div className="container-tight py-20 flex justify-center">
        <div className="max-w-md w-full rounded-2xl border border-border bg-card p-8 text-center shadow-sm space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-medium">Admin Access Restricted</h1>
          <p className="text-sm text-muted-foreground">
            Signed in as <span className="font-medium text-foreground">{access.email ?? "unknown"}</span>.
            Only the authorized bakery administrator account can access this page.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <Button asChild variant="outline">
              <Link href="/">Back to Storefront</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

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
