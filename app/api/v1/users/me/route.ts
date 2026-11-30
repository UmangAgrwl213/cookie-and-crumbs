import { NextResponse } from "next/server";
import { getCurrentUserId } from "@/lib/clerk";
import { prisma } from "@/lib/prisma";
import { updateProfileSchema } from "@/lib/schemas/order";
import { normalizeIndianPhone } from "@/lib/india";
import { syncCurrentUser } from "@/lib/services/user";

export async function GET() {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Sign in required" } },
      { status: 401 }
    );
  }

  const user = await syncCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Profile not found" } },
      { status: 404 }
    );
  }
  return NextResponse.json(user);
}

export async function PATCH(request: Request) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Sign in required" } },
      { status: 401 }
    );
  }

  const synced = await syncCurrentUser();
  if (!synced) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Profile not found" } },
      { status: 404 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_BODY",
          message: "Invalid profile update",
          fields: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 }
    );
  }

  const { phone, ...rest } = parsed.data;
  const normalizedPhone =
    phone === undefined ? undefined : phone === "" ? null : normalizeIndianPhone(phone);

  const updated = await prisma.user.update({
    where: { id: synced.id },
    data: {
      ...rest,
      ...(normalizedPhone !== undefined ? { phone: normalizedPhone } : {}),
    },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      dietaryPreferences: true,
      marketingOptIn: true,
      defaultAddressId: true,
    },
  });
  return NextResponse.json(updated);
}
