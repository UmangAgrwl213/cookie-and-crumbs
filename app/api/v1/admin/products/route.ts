import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkAdminAccess } from "@/lib/clerk";

const DEFAULT_BLUR_DATA_URL =
  "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCI+PHJlY3Qgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiBmaWxsPSIjZjJlMWQwIi8+PC9zdmc+";

const adminImageSchema = z.object({
  publicId: z.string().min(1, "Image URL or path is required"),
  alt: z.string().default(""),
  isPrimary: z.boolean().default(false),
});

const adminVariantSchema = z.object({
  name: z.string().min(1, "Variant name is required"),
  flavor: z.string().min(1, "Flavor is required"),
  priceCents: z.number().int().nonnegative(),
  inStock: z.boolean().default(true),
});

const createProductSchema = z.object({
  name: z.string().min(1, "Product name is required").max(120),
  slug: z
    .string()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Slug may only contain lowercase letters, numbers, and hyphens")
    .optional(),
  description: z.string().min(1, "Description is required"),
  basePriceCents: z.number().int().nonnegative(),
  categoryId: z.string().min(1, "Category is required"),
  leadTimeDays: z.number().int().min(0).max(30).default(1),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  images: z.array(adminImageSchema).default([]),
  variants: z.array(adminVariantSchema).default([]),
});

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function GET() {
  const access = await checkAdminAccess();
  if (!access.authorized) {
    return NextResponse.json(
      { error: { code: access.status === 401 ? "UNAUTHORIZED" : "FORBIDDEN", message: "Admin access required." } },
      { status: access.status }
    );
  }

  try {
    const [products, categories] = await Promise.all([
      prisma.product.findMany({
        include: {
          category: { select: { id: true, name: true, slug: true } },
          images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
          variants: { orderBy: { sortOrder: "asc" } },
        },
        orderBy: [{ createdAt: "desc" }],
      }),
      prisma.category.findMany({
        orderBy: { sortOrder: "asc" },
        select: { id: true, name: true, slug: true },
      }),
    ]);

    return NextResponse.json({ products, categories });
  } catch (err) {
    console.error("Failed to fetch admin products:", err);
    return NextResponse.json(
      { error: { code: "INTERNAL", message: "Failed to fetch products." } },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const access = await checkAdminAccess();
  if (!access.authorized) {
    return NextResponse.json(
      { error: { code: access.status === 401 ? "UNAUTHORIZED" : "FORBIDDEN", message: "Admin access required." } },
      { status: access.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Invalid JSON body." } },
      { status: 400 }
    );
  }

  const parsed = createProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Please check the product fields.",
          fields: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const baseSlug = data.slug || slugify(data.name) || `product-${Date.now()}`;

  try {
    const existing = await prisma.product.findUnique({ where: { slug: baseSlug } });
    const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const normalizedImages = data.images.map((img, idx) => ({
      publicId: img.publicId.trim(),
      alt: img.alt.trim() || data.name,
      width: 1200,
      height: 1200,
      blurDataUrl: DEFAULT_BLUR_DATA_URL,
      sortOrder: idx,
      isPrimary: data.images.some((i) => i.isPrimary) ? img.isPrimary : idx === 0,
    }));

    const normalizedVariants =
      data.variants.length > 0
        ? data.variants.map((v, idx) => ({
            name: v.name.trim(),
            flavor: v.flavor.trim(),
            priceCents: v.priceCents,
            inStock: v.inStock,
            sortOrder: idx,
          }))
        : [
            {
              name: "Standard",
              flavor: data.name,
              priceCents: data.basePriceCents,
              inStock: true,
              sortOrder: 0,
            },
          ];

    const created = await prisma.product.create({
      data: {
        name: data.name.trim(),
        slug,
        description: data.description.trim(),
        basePriceCents: data.basePriceCents,
        categoryId: data.categoryId,
        leadTimeDays: data.leadTimeDays,
        isActive: data.isActive,
        isFeatured: data.isFeatured,
        images: normalizedImages.length > 0 ? { create: normalizedImages } : undefined,
        variants: { create: normalizedVariants },
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
        variants: { orderBy: { sortOrder: "asc" } },
      },
    });

    revalidateTag("catalog");
    revalidatePath("/");
    revalidatePath("/category/all");
    revalidatePath(`/category/${created.category.slug}`);
    revalidatePath(`/product/${created.slug}`);

    return NextResponse.json({ product: created }, { status: 201 });
  } catch (err) {
    console.error("Failed to create product:", err);
    return NextResponse.json(
      { error: { code: "CREATE_FAILED", message: "Failed to create product." } },
      { status: 500 }
    );
  }
}
