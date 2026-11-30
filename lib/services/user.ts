import { prisma } from "@/lib/prisma";
import { getCurrentUserId, getUserProfile } from "@/lib/clerk";

export async function syncCurrentUser() {
  const clerkId = await getCurrentUserId();
  if (!clerkId) return null;

  let user = await prisma.user.findUnique({
    where: { clerkId },
    include: {
      addresses: { orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] },
      orders: { orderBy: { createdAt: "desc" }, take: 20 },
    },
  });

  if (!user) {
    const profile = await getUserProfile(clerkId);
    const email = profile.email || `${clerkId}@clerk.local`;
    user = await prisma.user.upsert({
      where: { clerkId },
      update: {
        ...(profile.email ? { email: profile.email } : {}),
        ...(profile.name ? { name: profile.name } : {}),
      },
      create: {
        clerkId,
        email,
        name: profile.name,
      },
      include: {
        addresses: { orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] },
        orders: { orderBy: { createdAt: "desc" }, take: 20 },
      },
    });
  }

  return user;
}
