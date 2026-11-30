import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkAdminAccess } from "@/lib/clerk";

const createCategorySchema = z.object({
  name: z.string().min(1, "Category name is required").max(80),
  slug: z
    .string()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Slug may only contain lowercase letters, numbers, and hyphens")
    .optional(),
  description: z.string().max(300).optional(),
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
    const categories = await prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        _count: { select: { products: true } },
      },
    });
    return NextResponse.json({ categories });
  } catch (err) {
    console.error("Failed to list categories:", err);
    return NextResponse.json(
      { error: { code: "INTERNAL", message: "Failed to load categories." } },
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

  const parsed = createCategorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Please provide a valid category name.",
          fields: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const baseSlug = data.slug || slugify(data.name) || `category-${Date.now()}`;

  try {
    const existing = await prisma.category.findUnique({ where: { slug: baseSlug } });
    if (existing) {
      return NextResponse.json(
        { error: { code: "DUPLICATE_SLUG", message: `Category "${baseSlug}" already exists.` } },
        { status: 409 }
      );
    }

    const maxSort = await prisma.category.aggregate({ _max: { sortOrder: true } });
    const category = await prisma.category.create({
      data: {
        name: data.name.trim(),
        slug: baseSlug,
        description: data.description?.trim() || null,
        sortOrder: (maxSort._max.sortOrder ?? -1) + 1,
        isActive: true,
      },
    });

    revalidateTag("catalog");
    revalidatePath("/");
    revalidatePath("/category/all");
    revalidatePath(`/category/${category.slug}`);
    revalidatePath("/admin");

    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    console.error("Failed to create category:", err);
    return NextResponse.json(
      { error: { code: "CREATE_FAILED", message: "Failed to create category." } },
      { status: 500 }
    );
  }
}
