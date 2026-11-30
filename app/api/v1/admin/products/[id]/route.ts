import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkAdminAccess } from "@/lib/clerk";

const DEFAULT_BLUR_DATA_URL =
  "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCI+PHJlY3Qgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiBmaWxsPSIjZjJlMWQwIi8+PC9zdmc+";

const updateProductSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  description: z.string().min(1).optional(),
  basePriceCents: z.number().int().nonnegative().optional(),
  categoryId: z.string().min(1).optional(),
  leadTimeDays: z.number().int().min(0).max(30).optional(),
  isActive: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  images: z
    .array(
      z.object({
        publicId: z.string().min(1),
        alt: z.string().default(""),
        isPrimary: z.boolean().default(false),
      })
    )
    .optional(),
  variants: z
    .array(
      z.object({
        name: z.string().min(1),
        flavor: z.string().min(1),
        priceCents: z.number().int().nonnegative(),
        inStock: z.boolean().default(true),
      })
    )
    .optional(),
});

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const access = await checkAdminAccess();
  if (!access.authorized) {
    return NextResponse.json(
      { error: { code: access.status === 401 ? "UNAUTHORIZED" : "FORBIDDEN", message: "Admin access required." } },
      { status: access.status }
    );
  }

  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Invalid JSON body." } },
      { status: 400 }
    );
  }

  const parsed = updateProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid product update payload.",
          fields: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 }
    );
  }

  const data = parsed.data;

  try {
    const existing = await prisma.product.findUnique({
      where: { id },
      include: { category: { select: { slug: true } } },
    });
    if (!existing) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Product not found." } },
        { status: 404 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (data.images !== undefined) {
        await tx.productImage.deleteMany({ where: { productId: id } });
        if (data.images.length > 0) {
          const hasPrimary = data.images.some((i) => i.isPrimary);
          await tx.productImage.createMany({
            data: data.images.map((img, idx) => ({
              productId: id,
              publicId: img.publicId.trim(),
              alt: img.alt.trim() || data.name || existing.name,
              width: 1200,
              height: 1200,
              blurDataUrl: DEFAULT_BLUR_DATA_URL,
              sortOrder: idx,
              isPrimary: hasPrimary ? img.isPrimary : idx === 0,
            })),
          });
        }
      }

      if (data.variants !== undefined) {
        await tx.productVariant.deleteMany({ where: { productId: id } });
        if (data.variants.length > 0) {
          await tx.productVariant.createMany({
            data: data.variants.map((v, idx) => ({
              productId: id,
              name: v.name.trim(),
              flavor: v.flavor.trim(),
              priceCents: v.priceCents,
              inStock: v.inStock,
              sortOrder: idx,
            })),
          });
        }
      }

      return tx.product.update({
        where: { id },
        data: {
          ...(data.name !== undefined ? { name: data.name.trim() } : {}),
          ...(data.description !== undefined ? { description: data.description.trim() } : {}),
          ...(data.basePriceCents !== undefined ? { basePriceCents: data.basePriceCents } : {}),
          ...(data.categoryId !== undefined ? { categoryId: data.categoryId } : {}),
          ...(data.leadTimeDays !== undefined ? { leadTimeDays: data.leadTimeDays } : {}),
          ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
          ...(data.isFeatured !== undefined ? { isFeatured: data.isFeatured } : {}),
        },
        include: {
          category: { select: { id: true, name: true, slug: true } },
          images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
          variants: { orderBy: { sortOrder: "asc" } },
        },
      });
    });

    revalidateTag("catalog");
    revalidatePath("/");
    revalidatePath("/category/all");
    revalidatePath(`/category/${existing.category.slug}`);
    revalidatePath(`/category/${updated.category.slug}`);
    revalidatePath(`/product/${updated.slug}`);

    return NextResponse.json({ product: updated });
  } catch (err) {
    console.error("Failed to update product:", err);
    return NextResponse.json(
      { error: { code: "UPDATE_FAILED", message: "Failed to update product." } },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const access = await checkAdminAccess();
  if (!access.authorized) {
    return NextResponse.json(
      { error: { code: access.status === 401 ? "UNAUTHORIZED" : "FORBIDDEN", message: "Admin access required." } },
      { status: access.status }
    );
  }

  const { id } = await params;

  try {
    const existing = await prisma.product.findUnique({
      where: { id },
      include: { category: { select: { slug: true } } },
    });
    if (!existing) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Product not found." } },
        { status: 404 }
      );
    }

    await prisma.product.delete({ where: { id } });

    revalidateTag("catalog");
    revalidatePath("/");
    revalidatePath("/category/all");
    revalidatePath(`/category/${existing.category.slug}`);
    revalidatePath(`/product/${existing.slug}`);

    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("Failed to delete product:", err);
    return NextResponse.json(
      { error: { code: "DELETE_FAILED", message: "Failed to delete product." } },
      { status: 500 }
    );
  }
}
