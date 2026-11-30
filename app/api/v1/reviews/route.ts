import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { syncCurrentUser } from "@/lib/services/user";

const createReviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  body: z.string().min(5, "Review must be at least 5 characters").max(1000),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const productId = searchParams.get("productId");

  const reviews = await prisma.review.findMany({
    where: {
      status: "APPROVED",
      ...(productId ? { productId } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 12,
    select: {
      id: true,
      rating: true,
      body: true,
      verifiedPurchase: true,
      createdAt: true,
      user: { select: { name: true } },
    },
  });

  return NextResponse.json({ reviews });
}

export async function POST(request: Request) {
  const user = await syncCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Sign in to leave a review." } },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = createReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_BODY",
          message: "Please provide a rating (1–5) and review text.",
          fields: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 }
    );
  }

  const hasPurchased = await prisma.orderItem.findFirst({
    where: {
      productId: parsed.data.productId,
      order: { userId: user.id },
    },
    select: { id: true },
  });

  const review = await prisma.review.create({
    data: {
      productId: parsed.data.productId,
      userId: user.id,
      rating: parsed.data.rating,
      body: parsed.data.body.trim(),
      verifiedPurchase: Boolean(hasPurchased),
      status: "APPROVED",
    },
  });

  return NextResponse.json({ review }, { status: 201 });
}
