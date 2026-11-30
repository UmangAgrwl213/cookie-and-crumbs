import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkAdminAccess } from "@/lib/clerk";

const updateOrderStatusSchema = z.object({
  status: z.enum([
    "PENDING_PAYMENT",
    "PAID",
    "IN_PREPARATION",
    "OUT_FOR_DELIVERY",
    "DELIVERED",
    "CANCELLED",
    "REFUNDED",
  ]),
});

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const access = await checkAdminAccess();
  if (!access.authorized) {
    return NextResponse.json(
      {
        error: {
          code: access.status === 401 ? "UNAUTHORIZED" : "FORBIDDEN",
          message: "Admin access required.",
        },
      },
      { status: access.status }
    );
  }

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const parsed = updateOrderStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "INVALID_BODY", message: "Invalid order status." } },
      { status: 400 }
    );
  }

  try {
    const updated = await prisma.order.update({
      where: { id },
      data: { status: parsed.data.status },
      select: { id: true, status: true },
    });
    return NextResponse.json({ order: updated });
  } catch (err) {
    console.error("Failed to update order status:", err);
    return NextResponse.json(
      { error: { code: "UPDATE_FAILED", message: "Failed to update order status." } },
      { status: 500 }
    );
  }
}
