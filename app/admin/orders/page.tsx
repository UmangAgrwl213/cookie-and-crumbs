import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { checkAdminAccess } from "@/lib/clerk";
import { Button } from "@/components/atoms/Button";
import {
  AdminOrdersManager,
  type AdminOrder,
} from "@/components/admin/AdminOrdersManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Orders & Payments | Cookie & Crumbs",
};

export default async function AdminOrdersPage() {
  const access = await checkAdminAccess();

  if (!access.authorized) {
    if (access.status === 401) {
      redirect("/sign-in");
    }

    return (
      <div className="container-tight py-20 flex justify-center">
        <div className="max-w-md w-full rounded-2xl border border-border bg-card p-8 text-center shadow-sm space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-medium">Admin Access Restricted</h1>
          <p className="text-sm text-muted-foreground">
            Only the authorized bakery administrator account can view orders and payments.
          </p>
          <Button asChild variant="outline">
            <Link href="/">Back to Storefront</Link>
          </Button>
        </div>
      </div>
    );
  }

  let orders: AdminOrder[] = [];
  let dbError: string | null = null;

  try {
    const rawOrders = await prisma.order.findMany({
      include: {
        user: { select: { name: true, email: true, phone: true } },
        shippingAddress: {
          select: {
            name: true,
            phone: true,
            addressType: true,
            line1: true,
            line2: true,
            landmark: true,
            city: true,
            state: true,
            postalCode: true,
          },
        },
        items: {
          select: {
            id: true,
            name: true,
            quantity: true,
            unitPriceCents: true,
            config: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    orders = rawOrders.map((o) => ({
      ...o,
      deliveryDate: o.deliveryDate ? o.deliveryDate.toISOString() : null,
      createdAt: o.createdAt.toISOString(),
    }));
  } catch (err) {
    dbError = err instanceof Error ? err.message : "Could not load orders.";
  }

  return <AdminOrdersManager initialOrders={orders} dbError={dbError} />;
}
