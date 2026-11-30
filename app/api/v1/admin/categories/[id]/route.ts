import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkAdminAccess } from "@/lib/clerk";

const updateCategorySchema = z.object({
  name: z.string().min(1).max(80).optional(),
  description: z.string().max(300).nullable().optional(),
  isActive: z.boolean().optional(),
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

  const parsed = updateCategorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid category update." } },
      { status: 400 }
    );
  }

  try {
    const category = await prisma.category.update({
      where: { id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name.trim() } : {}),
        ...(parsed.data.description !== undefined
          ? { description: parsed.data.description?.trim() || null }
          : {}),
        ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
      },
    });

    revalidateTag("catalog");
    revalidatePath("/");
    revalidatePath("/category/all");
    revalidatePath(`/category/${category.slug}`);
    revalidatePath("/admin");

    return NextResponse.json({ category });
  } catch (err) {
    console.error("Failed to update category:", err);
    return NextResponse.json(
      { error: { code: "UPDATE_FAILED", message: "Failed to update category." } },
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
    const count = await prisma.product.count({ where: { categoryId: id } });
    if (count > 0) {
      return NextResponse.json(
        {
          error: {
            code: "CATEGORY_IN_USE",
            message: `Move or delete the ${count} product(s) in this category first.`,
          },
        },
        { status: 409 }
      );
    }

    const deleted = await prisma.category.delete({ where: { id } });

    revalidateTag("catalog");
    revalidatePath("/");
    revalidatePath("/category/all");
    revalidatePath(`/category/${deleted.slug}`);
    revalidatePath("/admin");

    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("Failed to delete category:", err);
    return NextResponse.json(
      { error: { code: "DELETE_FAILED", message: "Failed to delete category." } },
      { status: 500 }
    );
  }
}
