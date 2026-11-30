import { redirect } from "next/navigation";
import { hasValidClerk } from "@/lib/clerk";
import { syncCurrentUser } from "@/lib/services/user";
import { AccountManager, type AccountUser } from "@/components/account/AccountManager";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  let accountUser: AccountUser | null = null;

  if (hasValidClerk) {
    const synced = await syncCurrentUser().catch(() => null);
    if (!synced) redirect("/sign-in");

    accountUser = {
      id: synced.id,
      email: synced.email,
      name: synced.name,
      phone: synced.phone,
      dietaryPreferences: synced.dietaryPreferences,
      marketingOptIn: synced.marketingOptIn,
      defaultAddressId: synced.defaultAddressId,
      addresses: synced.addresses,
      orders: synced.orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        status: o.status,
        totalCents: o.totalCents,
        createdAt: o.createdAt.toISOString(),
      })),
    };
  }

  return <AccountManager user={accountUser} clerkEnabled={hasValidClerk} />;
}
