import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkAdminAccess } from "@/lib/clerk";

export async function GET() {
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

  try {
    const orders = await prisma.order.findMany({
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        shippingAddress: true,
        items: true,
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return NextResponse.json({ orders });
  } catch (err) {
    console.error("Failed to fetch admin orders:", err);
    return NextResponse.json(
      { error: { code: "INTERNAL", message: "Failed to load orders." } },
      { status: 500 }
    );
  }
}
