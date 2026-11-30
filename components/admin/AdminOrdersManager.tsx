"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  Package,
  Phone,
  Search,
  Truck,
} from "lucide-react";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { cn, formatPrice } from "@/lib/utils";

export type OrderStatusValue =
  | "PENDING_PAYMENT"
  | "PAID"
  | "IN_PREPARATION"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED"
  | "REFUNDED";

export interface AdminOrderItem {
  id: string;
  name: string;
  quantity: number;
  unitPriceCents: number;
  config: unknown;
}

export interface AdminOrder {
  id: string;
  orderNumber: string;
  status: OrderStatusValue;
  currency: string;
  subtotalCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  deliveryMethod: "COURIER" | "PICKUP";
  deliveryDate: string | null;
  deliverySlot: string | null;
  recipientPhone: string | null;
  deliveryInstructions: string | null;
  stripePaymentIntentId: string | null;
  createdAt: string;
  user: {
    name: string | null;
    email: string;
    phone: string | null;
  } | null;
  shippingAddress: {
    name: string;
    phone: string | null;
    addressType: string;
    line1: string;
    line2: string | null;
    landmark: string | null;
    city: string;
    state: string;
    postalCode: string;
  };
  items: AdminOrderItem[];
}

interface AdminOrdersManagerProps {
  initialOrders: AdminOrder[];
  dbError?: string | null;
}

const STATUS_LABELS: Record<OrderStatusValue, string> = {
  PENDING_PAYMENT: "Pending Payment",
  PAID: "Paid",
  IN_PREPARATION: "In Preparation",
  OUT_FOR_DELIVERY: "Out for Delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

const STATUS_STYLE: Record<OrderStatusValue, string> = {
  PENDING_PAYMENT: "border-amber-300 bg-amber-50 text-amber-900",
  PAID: "border-emerald-300 bg-emerald-50 text-emerald-900",
  IN_PREPARATION: "border-sky-300 bg-sky-50 text-sky-900",
  OUT_FOR_DELIVERY: "border-indigo-300 bg-indigo-50 text-indigo-900",
  DELIVERED: "border-emerald-400 bg-emerald-100 text-emerald-950",
  CANCELLED: "border-destructive/30 bg-destructive/10 text-destructive",
  REFUNDED: "border-border bg-muted text-muted-foreground",
};

const PAID_STATUSES = new Set<OrderStatusValue>([
  "PAID",
  "IN_PREPARATION",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
]);

export function AdminOrdersManager({ initialOrders, dbError }: AdminOrdersManagerProps) {
  const [orders, setOrders] = useState<AdminOrder[]>(initialOrders);
  const [statusFilter, setStatusFilter] = useState<"ALL" | OrderStatusValue>("ALL");
  const [search, setSearch] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const stats = useMemo(() => {
    let totalRevenueCents = 0;
    let paidCount = 0;
    let pendingCount = 0;
    let activeFulfillment = 0;

    for (const o of orders) {
      if (PAID_STATUSES.has(o.status)) {
        totalRevenueCents += o.totalCents;
        paidCount += 1;
      }
      if (o.status === "PENDING_PAYMENT") pendingCount += 1;
      if (o.status === "IN_PREPARATION" || o.status === "OUT_FOR_DELIVERY") {
        activeFulfillment += 1;
      }
    }

    return {
      totalOrders: orders.length,
      totalRevenueCents,
      paidCount,
      pendingCount,
      activeFulfillment,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== "ALL" && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        (o.user?.name ?? "").toLowerCase().includes(q) ||
        (o.user?.email ?? "").toLowerCase().includes(q) ||
        o.shippingAddress.name.toLowerCase().includes(q) ||
        (o.recipientPhone ?? o.shippingAddress.phone ?? "").toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, search]);

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatusValue) => {
    setUpdatingId(orderId);
    const prev = orders;
    setOrders((curr) =>
      curr.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
    );

    try {
      const res = await fetch(`/api/v1/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error("Failed");
    } catch {
      setOrders(prev);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="container-tight py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-1">
            Bakery Admin
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-medium">
            Orders &amp; Payments
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Track customer orders, payment status, delivery addresses, and fulfillment progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button asChild variant="outline">
            <Link href="/admin">Menu &amp; Pricing</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/category/all">View Storefront</Link>
          </Button>
        </div>
      </div>

      {dbError && (
        <div className="mb-6 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
          <strong>Database error:</strong> {dbError}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Total Orders</span>
            <Package className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 font-display text-2xl font-medium tabular-nums">
            {stats.totalOrders}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Paid Revenue ({stats.paidCount})</span>
            <CreditCard className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-2 font-display text-2xl font-medium tabular-nums">
            {formatPrice(stats.totalRevenueCents)}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Pending Payment</span>
            <Clock className="h-4 w-4 text-amber-700" />
          </div>
          <p className="mt-2 font-display text-2xl font-medium tabular-nums">
            {stats.pendingCount}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>In Kitchen / Transit</span>
            <Truck className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 font-display text-2xl font-medium tabular-nums">
            {stats.activeFulfillment}
          </p>
        </div>
      </div>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, name, phone..."
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(["ALL", "PAID", "PENDING_PAYMENT", "IN_PREPARATION", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"] as const).map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  statusFilter === st
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background hover:border-primary/60"
                )}
              >
                {st === "ALL" ? `All (${orders.length})` : STATUS_LABELS[st]}
              </button>
            )
          )}
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="rounded-xl border border-border bg-card py-16 text-center text-sm text-muted-foreground">
          No orders found yet.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const isPaid = PAID_STATUSES.has(order.status);
            const phone =
              order.recipientPhone ?? order.shippingAddress.phone ?? order.user?.phone;

            return (
              <div
                key={order.id}
                className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-lg font-medium">
                        {order.orderNumber}
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
                          STATUS_STYLE[order.status]
                        )}
                      >
                        {isPaid && <CheckCircle2 className="h-3 w-3" />}
                        {STATUS_LABELS[order.status]}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {order.deliveryMethod === "PICKUP" ? "Bakery Pickup" : "Doorstep Delivery"}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Placed{" "}
                      {new Date(order.createdAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                      {order.stripePaymentIntentId && (
                        <> · Payment ID: {order.stripePaymentIntentId}</>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-display text-xl font-semibold tabular-nums">
                      {formatPrice(order.totalCents)}
                    </span>
                    <select
                      value={order.status}
                      disabled={updatingId === order.id}
                      onChange={(e) =>
                        handleStatusChange(order.id, e.target.value as OrderStatusValue)
                      }
                      aria-label={`Status for order ${order.orderNumber}`}
                      className="h-9 rounded-md border border-input bg-background px-2.5 text-xs font-medium"
                    >
                      {(Object.keys(STATUS_LABELS) as OrderStatusValue[]).map((st) => (
                        <option key={st} value={st}>
                          {STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2 text-sm">
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Customer &amp; Delivery
                    </p>
                    <p className="font-medium">
                      {order.shippingAddress.name}
                      {order.user?.email ? ` (${order.user.email})` : ""}
                    </p>
                    {phone && (
                      <p className="flex items-center gap-1.5 text-xs text-foreground/80">
                        <Phone className="h-3.5 w-3.5 text-primary" />
                        {phone}
                      </p>
                    )}
                    <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                      <MapPin className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                      <span>
                        {order.shippingAddress.line1}
                        {order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ""}
                        {order.shippingAddress.landmark
                          ? ` (Near ${order.shippingAddress.landmark})`
                          : ""}
                        {" — "}
                        {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
                        {order.shippingAddress.postalCode}
                      </span>
                    </p>
                    {(order.deliveryDate || order.deliverySlot) && (
                      <p className="text-xs text-muted-foreground">
                        Slot:{" "}
                        {order.deliveryDate
                          ? new Date(order.deliveryDate).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })
                          : ""}{" "}
                        {order.deliverySlot ?? ""}
                      </p>
                    )}
                    {order.deliveryInstructions && (
                      <p className="text-xs italic text-muted-foreground">
                        Note: {order.deliveryInstructions}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Items ({order.items.length})
                    </p>
                    <ul className="space-y-1">
                      {order.items.map((item) => (
                        <li key={item.id} className="flex justify-between text-xs">
                          <span>
                            {item.quantity} × {item.name}
                          </span>
                          <span className="tabular-nums font-medium">
                            {formatPrice(item.unitPriceCents * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="border-t border-border pt-1.5 mt-1.5 flex justify-between text-xs text-muted-foreground">
                      <span>
                        Delivery: {order.shippingCents === 0 ? "Free" : formatPrice(order.shippingCents)}
                      </span>
                      <span>
                        Payment:{" "}
                        <strong className={isPaid ? "text-emerald-700" : "text-amber-700"}>
                          {isPaid ? "Processed" : STATUS_LABELS[order.status]}
                        </strong>
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
