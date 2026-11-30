import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { normalizeIndianPhone } from "@/lib/india";
import { addressSchema } from "@/lib/schemas/order";
import { syncCurrentUser } from "@/lib/services/user";

const createAddressSchema = addressSchema.extend({
  isDefault: z.boolean().default(false),
});

export async function POST(request: Request) {
  const user = await syncCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Sign in required" } },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = createAddressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_BODY",
          message: "Please fill in all required address fields.",
          fields: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 }
    );
  }

  const shouldBeDefault = parsed.data.isDefault || user.addresses.length === 0;

  const address = await prisma.$transaction(async (tx) => {
    if (shouldBeDefault) {
      await tx.address.updateMany({
        where: { userId: user.id },
        data: { isDefault: false },
      });
    }

    const created = await tx.address.create({
      data: {
        userId: user.id,
        name: parsed.data.name.trim(),
        phone: normalizeIndianPhone(parsed.data.phone),
        addressType: parsed.data.addressType,
        line1: parsed.data.line1.trim(),
        line2: parsed.data.line2?.trim() || null,
        landmark: parsed.data.landmark?.trim() || null,
        city: parsed.data.city.trim(),
        state: parsed.data.state.trim(),
        postalCode: parsed.data.postalCode.trim(),
        country: "IN",
        deliveryInstructions: parsed.data.deliveryInstructions?.trim() || null,
        isDefault: shouldBeDefault,
      },
    });

    if (shouldBeDefault) {
      await tx.user.update({
        where: { id: user.id },
        data: { defaultAddressId: created.id },
      });
    }

    return created;
  });

  return NextResponse.json({ address }, { status: 201 });
}

export async function PATCH(request: Request) {
  const user = await syncCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Sign in required" } },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const addressId = typeof body?.addressId === "string" ? body.addressId : "";
  if (!addressId) {
    return NextResponse.json(
      { error: { code: "INVALID_BODY", message: "addressId is required" } },
      { status: 400 }
    );
  }

  const owned = user.addresses.find((a) => a.id === addressId);
  if (!owned) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Address not found" } },
      { status: 404 }
    );
  }

  await prisma.$transaction([
    prisma.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } }),
    prisma.address.update({ where: { id: addressId }, data: { isDefault: true } }),
    prisma.user.update({ where: { id: user.id }, data: { defaultAddressId: addressId } }),
  ]);

  return NextResponse.json({ defaultAddressId: addressId });
}

export async function DELETE(request: Request) {
  const user = await syncCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Sign in required" } },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const addressId = searchParams.get("id") ?? "";
  const owned = user.addresses.find((a) => a.id === addressId);
  if (!owned) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Address not found" } },
      { status: 404 }
    );
  }

  await prisma.address.delete({ where: { id: addressId } });
  return NextResponse.json({ deleted: true });
}
