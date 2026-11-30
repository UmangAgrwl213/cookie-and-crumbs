import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { generateOrderNumber } from "@/lib/utils";
import { createOrderSchema } from "@/lib/schemas/order";
import { hasValidStripe, stripe } from "@/lib/stripe";
import { revalidatePrices, calculateShipping } from "@/lib/services/pricing";
import { syncCurrentUser } from "@/lib/services/user";
import { normalizeIndianPhone } from "@/lib/india";
import { BAKERY_INFO } from "@/lib/bakery-info";

export async function POST(request: Request) {
  const idempotencyKey = request.headers.get("Idempotency-Key");
  if (!idempotencyKey || idempotencyKey.length < 8) {
    return NextResponse.json(
      { error: { code: "MISSING_IDEMPOTENCY_KEY", message: "Idempotency-Key header required" } },
      { status: 400 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "INVALID_BODY", message: "Invalid order payload", fields: parsed.error.flatten().fieldErrors } },
      { status: 400 }
    );
  }

  const dbUser = await syncCurrentUser().catch(() => null);
  const userId = dbUser?.id ?? null;
  if (!userId) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } }, { status: 401 });
  }

  try {
    const existing = await prisma.order.findUnique({ where: { idempotencyKey } });
    if (existing) {
      return NextResponse.json(
        { orderId: existing.id, status: existing.status, clientSecret: null },
        { status: 200 }
      );
    }

    const cart = await prisma.cart.findUnique({
      where: { id: parsed.data.cartId, userId },
      include: {
        items: {
          include: {
            product: { select: { id: true, name: true, basePriceCents: true } },
            variant: { select: { id: true, priceCents: true } },
          },
        },
      },
    });
    if (!cart || cart.items.length === 0) {
      return NextResponse.json({ error: { code: "EMPTY_CART", message: "Cart is empty" } }, { status: 400 });
    }

    const validated = await revalidatePrices(
      cart.items.map((item) => ({
        productId: item.productId,
        variantId: item.variantId ?? undefined,
        quantity: item.quantity,
        config: item.config ?? undefined,
      }))
    );

    const stale = validated.find((v) => v.unitPriceCents === null);
    if (stale) {
      return NextResponse.json(
        { error: { code: "STALE_PRICE", message: "Some items have changed price or are no longer available" } },
        { status: 409 }
      );
    }

    const names = new Map(
      cart.items.map((item) => [`${item.productId}:${item.variantId ?? "none"}`, item.product.name])
    );

    const orderItems: Prisma.OrderItemCreateManyOrderInput[] = validated.map((item) => ({
      productId: item.productId,
      variantId: item.variantId ?? null,
      name: names.get(`${item.productId}:${item.variantId ?? "none"}`) ?? "Unknown Product",
      quantity: item.quantity,
      unitPriceCents: item.unitPriceCents!,
      config: (item.config as Prisma.InputJsonValue) ?? undefined,
    }));

    const subtotalCents = orderItems.reduce((sum, i) => sum + i.unitPriceCents * i.quantity, 0);
    const shippingCents =
      parsed.data.deliveryMethod === "pickup" ? 0 : calculateShipping(subtotalCents);
    const totalCents = subtotalCents + shippingCents;

    let shippingAddressId = parsed.data.shippingAddressId;
    if (shippingAddressId === "pickup") {
      const pickupAddr = await prisma.address.create({
        data: {
          userId,
          name: dbUser?.name ?? "Bakery Pickup",
          phone: parsed.data.recipientPhone
            ? normalizeIndianPhone(parsed.data.recipientPhone)
            : dbUser?.phone ?? null,
          addressType: "Pickup",
          line1: BAKERY_INFO.addressLine1,
          city: "Madhepura",
          state: "Bihar",
          postalCode: "852113",
          country: "IN",
          isDefault: false,
        },
      });
      shippingAddressId = pickupAddr.id;
    }

    const order = await prisma.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        userId,
        status: "PENDING_PAYMENT",
        subtotalCents,
        shippingCents,
        taxCents: 0,
        totalCents,
        currency: "INR",
        shippingAddressId,
        billingAddressId: shippingAddressId,
        deliveryMethod: parsed.data.deliveryMethod === "courier" ? "COURIER" : "PICKUP",
        deliveryDate: parsed.data.deliveryDate ? new Date(parsed.data.deliveryDate) : null,
        deliverySlot: parsed.data.deliverySlot ?? null,
        recipientPhone: parsed.data.recipientPhone
          ? normalizeIndianPhone(parsed.data.recipientPhone)
          : dbUser?.phone ?? null,
        deliveryInstructions: parsed.data.deliveryInstructions?.trim() || null,
        idempotencyKey,
        items: { createMany: { data: orderItems } },
      },
    });

    let clientSecret: string | null = null;
    if (hasValidStripe) {
      const intent = await stripe.paymentIntents.create(
        {
          amount: totalCents,
          currency: "inr",
          payment_method: parsed.data.paymentMethodId,
          metadata: { orderId: order.id },
          automatic_payment_methods: { enabled: true },
        },
        { idempotencyKey }
      );
      clientSecret = intent.client_secret;
      await prisma.order.update({
        where: { id: order.id },
        data: { stripePaymentIntentId: intent.id },
      });
    }

    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });

    return NextResponse.json(
      {
        orderId: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        clientSecret,
        totalCents,
        currency: "INR",
        estimatedDelivery: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: { code: "INTERNAL", message: "Failed to create order" } }, { status: 500 });
  }
}

