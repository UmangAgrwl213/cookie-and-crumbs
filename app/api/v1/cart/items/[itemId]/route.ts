import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionId } from "@/lib/session";
import { updateCartItemSchema } from "@/lib/schemas/cart";
import { updateItem } from "@/lib/services/cart";
import { getOrSyncDbUserId } from "@/lib/services/user";

type Params = Promise<{ itemId: string }>;

async function verifyCartOwnership(itemId: string, userId: string | null, sessionId: string | undefined) {
  const cartItem = await prisma.cartItem.findUnique({
    where: { id: itemId },
    select: { cartId: true, cart: { select: { userId: true, sessionId: true } } },
  });
  if (!cartItem) return false;
  if (userId && cartItem.cart.userId === userId) return true;
  if (sessionId && cartItem.cart.sessionId === sessionId) return true;
  return false;
}

export async function PATCH(request: NextRequest, { params }: { params: Params }) {
  const { itemId } = await params;
  const userId = await getOrSyncDbUserId();
  const sessionId = userId ? undefined : await getSessionId();

  if (!(await verifyCartOwnership(itemId, userId, sessionId))) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Cart item not found" } }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateCartItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "INVALID_BODY", message: "Invalid update", fields: parsed.error.flatten().fieldErrors } },
      { status: 400 }
    );
  }

  try {
    await updateItem(itemId, parsed.data);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Cart item not found" } }, { status: 404 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Params }) {
  const { itemId } = await params;
  try {
    const userId = await getOrSyncDbUserId();
    const sessionId = userId ? undefined : await getSessionId();
    if (!userId && !sessionId) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Cart session not found" } }, { status: 404 });
    }

    const owner = userId ? { userId } : { sessionId };
    const cart = await prisma.cart.findUnique({
      where: owner,
      select: { id: true },
    });
    const expectedCartId = request.headers.get("x-cart-id");
    if (!cart || (expectedCartId && expectedCartId !== cart.id)) {
      return NextResponse.json({ error: { code: "CART_CHANGED", message: "The active cart has changed" } }, { status: 409 });
    }

    await prisma.cartItem.deleteMany({
      where: { id: itemId, cart: { id: cart.id, ...owner } },
    });
    return NextResponse.json({ ok: true, cartId: cart.id, itemId });
  } catch {
    return NextResponse.json({ error: { code: "INTERNAL", message: "Could not remove cart item" } }, { status: 500 });
  }
}
