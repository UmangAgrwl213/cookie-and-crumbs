"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, CheckCircle2, Clock, Loader2, MapPin, Phone, Plus, Store, Truck } from "lucide-react";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { ADDRESS_TYPES, DELIVERY_SLOTS, INDIAN_STATES } from "@/lib/india";
import { useCartStore } from "@/lib/stores/cart";
import { cn, formatPrice } from "@/lib/utils";

interface CartItem {
  id: string;
  name: string;
  quantity: number;
  unitPriceCents: number;
}

interface Address {
  id: string;
  name: string;
  phone?: string | null;
  addressType?: string;
  line1: string;
  line2?: string | null;
  landmark?: string | null;
  city: string;
  state: string;
  postalCode: string;
  deliveryInstructions?: string | null;
  isDefault?: boolean;
}

interface CheckoutStepperProps {
  steps: string[];
  currentStep: number;
  completedSteps: number[];
  cart: { id?: string; items: CartItem[] };
  user?: { name: string; email: string; phone: string };
  addresses: Address[];
}

function defaultDeliveryDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export function CheckoutStepper({
  steps,
  currentStep,
  cart,
  user,
  addresses: initialAddresses,
}: CheckoutStepperProps) {
  const [step, setStep] = useState(currentStep);
  const [contactName, setContactName] = useState(user?.name ?? "");
  const [contactEmail, setContactEmail] = useState(user?.email ?? "");
  const [contactPhone, setContactPhone] = useState(user?.phone ?? "");

  const [addresses, setAddresses] = useState<Address[]>(initialAddresses);
  const [selectedAddressId, setSelectedAddressId] = useState<string>(
    initialAddresses.find((a) => a.isDefault)?.id ?? initialAddresses[0]?.id ?? ""
  );
  const [deliveryMethod, setDeliveryMethod] = useState<"courier" | "pickup">("courier");
  const [deliveryDate, setDeliveryDate] = useState(defaultDeliveryDate);
  const [deliverySlot, setDeliverySlot] = useState<string>(DELIVERY_SLOTS[0]);
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"upi" | "card" | "cod">("upi");

  const [showNewAddress, setShowNewAddress] = useState(initialAddresses.length === 0);
  const [savingAddr, setSavingAddr] = useState(false);
  const [addrError, setAddrError] = useState<string | null>(null);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<{
    orderNumber?: string;
    orderId: string;
    totalCents: number;
    estimatedDelivery: string;
  } | null>(null);
  const clearCart = useCartStore((s) => s.clearCart);
  const [newAddr, setNewAddr] = useState({
    name: user?.name ?? "",
    phone: user?.phone ?? "",
    addressType: "Home" as "Home" | "Work" | "Other",
    line1: "",
    line2: "",
    landmark: "",
    city: "",
    state: "Maharashtra",
    postalCode: "",
    deliveryInstructions: "",
  });

  const subtotalCents = cart.items.reduce(
    (sum, i) => sum + i.unitPriceCents * i.quantity,
    0
  );
  const shippingCents = deliveryMethod === "pickup" || subtotalCents >= 99900 ? 0 : 9900;
  const totalCents = subtotalCents + shippingCents;

  const selectedAddress = addresses.find((a) => a.id === selectedAddressId);

  const handleSaveNewAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAddr(true);
    setAddrError(null);
    try {
      const res = await fetch("/api/v1/users/me/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...newAddr, country: "IN", isDefault: addresses.length === 0 }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Could not save address.");
      const created: Address = json.address;
      setAddresses((prev) => [created, ...prev]);
      setSelectedAddressId(created.id);
      setShowNewAddress(false);
    } catch (err) {
      setAddrError(err instanceof Error ? err.message : "Could not save address.");
    } finally {
      setSavingAddr(false);
    }
  };

  const handlePlaceOrder = async () => {
    setOrderError(null);
    if (!cart.id) {
      setOrderError("Your cart session could not be verified. Please refresh and try again.");
      return;
    }
    if (deliveryMethod === "courier" && !selectedAddressId) {
      setOrderError("Please select or save a delivery address first.");
      setStep(1);
      return;
    }

    setPlacingOrder(true);
    const idempotencyKey = `ord-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const addressId = deliveryMethod === "pickup" ? "pickup" : selectedAddressId;

    try {
      const res = await fetch("/api/v1/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify({
          cartId: cart.id,
          shippingAddressId: addressId,
          billingAddressId: addressId,
          paymentMethodId: `pm_${paymentMethod}`,
          deliveryMethod,
          deliveryDate,
          deliverySlot,
          recipientPhone: contactPhone.trim() || undefined,
          deliveryInstructions: deliveryNotes.trim() || undefined,
          idempotencyKey,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message ?? "Could not place order.");
      }
      clearCart();
      setPlacedOrder(json);
    } catch (err) {
      setOrderError(err instanceof Error ? err.message : "Could not place order.");
    } finally {
      setPlacingOrder(false);
    }
  };

  if (placedOrder) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-emerald-200 bg-card p-8 text-center shadow-sm space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
        </div>
        <h2 className="font-display text-3xl font-medium">Order Confirmed!</h2>
        <p className="text-sm text-muted-foreground">
          Thank you, <span className="font-medium text-foreground">{contactName || "Guest"}</span>.
          Your 100% eggless bakes are scheduled for{" "}
          <span className="font-medium text-foreground">
            {new Date(deliveryDate).toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </span>{" "}
          ({deliverySlot}).
        </p>
        <div className="rounded-xl border border-border bg-background p-4 text-sm space-y-1">
          {placedOrder.orderNumber && (
            <p>
              Order Number: <strong className="font-mono">{placedOrder.orderNumber}</strong>
            </p>
          )}
          <p>
            Total: <strong className="tabular-nums">{formatPrice(placedOrder.totalCents)}</strong>
          </p>
        </div>
        <div className="pt-2 flex flex-wrap justify-center gap-3">
          <Button asChild className="bg-[#B8823D] hover:bg-[#8F631F] text-white">
            <Link href="/account">View Order in Account</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/category/all">Continue Shopping</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_340px]">
      <div>
        <div className="mb-8 flex items-center gap-2 overflow-x-auto pb-1">
          {steps.map((s, i) => (
            <div key={s} className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => i < step && setStep(i)}
                className={cn(
                  "flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                  i === step && "bg-[#B8823D] text-white",
                  i < step && "bg-[#2A1B14] text-[#FAF4EA] cursor-pointer",
                  i > step && "bg-muted text-muted-foreground cursor-default"
                )}
              >
                <span>{i < step ? "✓" : i + 1}</span>
                <span>{s}</span>
              </button>
              {i < steps.length - 1 && (
                <div className={cn("h-0.5 w-6 mx-1", i < step ? "bg-[#2A1B14]" : "bg-muted")} />
              )}
            </div>
          ))}
        </div>

        {step === 0 && (
          <div className="space-y-4 rounded-2xl border border-border bg-card p-6">
            <h2 className="font-display text-2xl font-medium">Contact Information</h2>
            <p className="text-sm text-muted-foreground">
              We&rsquo;ll send order updates and coordinate delivery on your mobile number.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium mb-1.5" htmlFor="chk-name">
                  Full Name *
                </label>
                <Input
                  id="chk-name"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Recipient name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" htmlFor="chk-phone">
                  Mobile Number (+91) *
                </label>
                <Input
                  id="chk-phone"
                  type="tel"
                  required
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+91 9876543210"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5" htmlFor="chk-email">
                Email Address *
              </label>
              <Input
                id="chk-email"
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-6 rounded-2xl border border-border bg-card p-6">
            <div>
              <h2 className="font-display text-2xl font-medium mb-3">Delivery Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setDeliveryMethod("courier")}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border p-4 text-left transition-all",
                    deliveryMethod === "courier"
                      ? "border-[#2A1B14] bg-[#2A1B14] text-[#FAF4EA]"
                      : "border-border bg-background hover:border-primary/60"
                  )}
                >
                  <Truck className="h-5 w-5 shrink-0" />
                  <div>
                    <span className="block text-sm font-semibold">Doorstep Delivery</span>
                    <span className="block text-xs opacity-80">Local courier across India</span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setDeliveryMethod("pickup")}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border p-4 text-left transition-all",
                    deliveryMethod === "pickup"
                      ? "border-[#2A1B14] bg-[#2A1B14] text-[#FAF4EA]"
                      : "border-border bg-background hover:border-primary/60"
                  )}
                >
                  <Store className="h-5 w-5 shrink-0" />
                  <div>
                    <span className="block text-sm font-semibold">Bakery Pickup</span>
                    <span className="block text-xs opacity-80">Free counter pickup</span>
                  </div>
                </button>
              </div>
            </div>

            {deliveryMethod === "courier" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Select Delivery Address</h3>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setShowNewAddress((v) => !v)}
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" />
                    Add New Address
                  </Button>
                </div>

                {addresses.length > 0 && (
                  <div className="space-y-2.5">
                    {addresses.map((addr) => {
                      const active = addr.id === selectedAddressId;
                      const handlePlaceOrder = async () => {
    setOrderError(null);
    if (!cart.id) {
      setOrderError("Your cart session could not be verified. Please refresh and try again.");
      return;
    }
    if (deliveryMethod === "courier" && !selectedAddressId) {
      setOrderError("Please select or save a delivery address first.");
      setStep(1);
      return;
    }

    setPlacingOrder(true);
    const idempotencyKey = `ord-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const addressId = deliveryMethod === "pickup" ? "pickup" : selectedAddressId;

    try {
      const res = await fetch("/api/v1/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify({
          cartId: cart.id,
          shippingAddressId: addressId,
          billingAddressId: addressId,
          paymentMethodId: `pm_${paymentMethod}`,
          deliveryMethod,
          deliveryDate,
          deliverySlot,
          recipientPhone: contactPhone.trim() || undefined,
          deliveryInstructions: deliveryNotes.trim() || undefined,
          idempotencyKey,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message ?? "Could not place order.");
      }
      clearCart();
      setPlacedOrder(json);
    } catch (err) {
      setOrderError(err instanceof Error ? err.message : "Could not place order.");
    } finally {
      setPlacingOrder(false);
    }
  };

  if (placedOrder) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-emerald-200 bg-card p-8 text-center shadow-sm space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
        </div>
        <h2 className="font-display text-3xl font-medium">Order Confirmed!</h2>
        <p className="text-sm text-muted-foreground">
          Thank you, <span className="font-medium text-foreground">{contactName || "Guest"}</span>.
          Your 100% eggless bakes are scheduled for{" "}
          <span className="font-medium text-foreground">
            {new Date(deliveryDate).toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </span>{" "}
          ({deliverySlot}).
        </p>
        <div className="rounded-xl border border-border bg-background p-4 text-sm space-y-1">
          {placedOrder.orderNumber && (
            <p>
              Order Number: <strong className="font-mono">{placedOrder.orderNumber}</strong>
            </p>
          )}
          <p>
            Total: <strong className="tabular-nums">{formatPrice(placedOrder.totalCents)}</strong>
          </p>
        </div>
        <div className="pt-2 flex flex-wrap justify-center gap-3">
          <Button asChild className="bg-[#B8823D] hover:bg-[#8F631F] text-white">
            <Link href="/account">View Order in Account</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/category/all">Continue Shopping</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => setSelectedAddressId(addr.id)}
                          className={cn(
                            "w-full rounded-xl border p-4 text-left transition-all",
                            active
                              ? "border-[#B8823D] bg-[#F3E8D6] ring-2 ring-[#B8823D]/30"
                              : "border-border bg-background hover:border-primary/50"
                          )}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-sm">
                              {addr.name}{" "}
                              {addr.addressType && (
                                <span className="ml-1.5 rounded-full border border-border px-2 py-0.5 text-[11px]">
                                  {addr.addressType}
                                </span>
                              )}
                            </span>
                            {active && <Check className="h-4 w-4 text-[#B8823D]" />}
                          </div>
                          {addr.phone && (
                            <p className="text-xs text-foreground/80 mt-0.5">{addr.phone}</p>
                          )}
                          <p className="text-sm text-muted-foreground mt-1">
                            {addr.line1}
                            {addr.line2 ? `, ${addr.line2}` : ""}
                            {addr.landmark ? ` (Near ${addr.landmark})` : ""}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {addr.city}, {addr.state} — {addr.postalCode}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}

                {showNewAddress && (
                  <form
                    onSubmit={handleSaveNewAddress}
                    className="space-y-3 rounded-xl border border-border bg-background p-4"
                  >
                    <div className="flex gap-2">
                      {ADDRESS_TYPES.map((type) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setNewAddr((p) => ({ ...p, addressType: type }))}
                          className={cn(
                            "rounded-full border px-3 py-1 text-xs font-medium",
                            newAddr.addressType === type
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border"
                          )}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                    {addrError && <p className="text-xs text-destructive">{addrError}</p>}
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Input
                        required
                        placeholder="Recipient Name *"
                        value={newAddr.name}
                        onChange={(e) => setNewAddr((p) => ({ ...p, name: e.target.value }))}
                      />
                      <Input
                        required
                        type="tel"
                        placeholder="Mobile (+91 9876543210) *"
                        value={newAddr.phone}
                        onChange={(e) => setNewAddr((p) => ({ ...p, phone: e.target.value }))}
                      />
                    </div>
                    <Input
                      required
                      placeholder="Flat / House No. / Building *"
                      value={newAddr.line1}
                      onChange={(e) => setNewAddr((p) => ({ ...p, line1: e.target.value }))}
                    />
                    <Input
                      placeholder="Area / Street / Locality"
                      value={newAddr.line2}
                      onChange={(e) => setNewAddr((p) => ({ ...p, line2: e.target.value }))}
                    />
                    <Input
                      placeholder="Nearby Landmark"
                      value={newAddr.landmark}
                      onChange={(e) => setNewAddr((p) => ({ ...p, landmark: e.target.value }))}
                    />
                    <div className="grid gap-2 sm:grid-cols-3">
                      <Input
                        required
                        placeholder="City *"
                        value={newAddr.city}
                        onChange={(e) => setNewAddr((p) => ({ ...p, city: e.target.value }))}
                      />
                      <select
                        value={newAddr.state}
                        onChange={(e) => setNewAddr((p) => ({ ...p, state: e.target.value }))}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      >
                        {INDIAN_STATES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                      <Input
                        required
                        maxLength={6}
                        placeholder="PIN Code (6 digits) *"
                        value={newAddr.postalCode}
                        onChange={(e) => setNewAddr((p) => ({ ...p, postalCode: e.target.value }))}
                      />
                    </div>
                    <Button type="submit" size="sm" disabled={savingAddr}>
                      {savingAddr ? "Saving..." : "Save & Use Address"}
                    </Button>
                  </form>
                )}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium mb-1.5" htmlFor="chk-date">
                  Preferred Date
                </label>
                <Input
                  id="chk-date"
                  type="date"
                  min={defaultDeliveryDate()}
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" htmlFor="chk-slot">
                  Delivery Time Slot
                </label>
                <select
                  id="chk-slot"
                  value={deliverySlot}
                  onChange={(e) => setDeliverySlot(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {DELIVERY_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5" htmlFor="chk-notes">
                Delivery Instructions (optional)
              </label>
              <Input
                id="chk-notes"
                value={deliveryNotes}
                onChange={(e) => setDeliveryNotes(e.target.value)}
                placeholder="e.g. Call on arrival, leave with security guard"
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4 rounded-2xl border border-border bg-card p-6">
            <h2 className="font-display text-2xl font-medium">Payment Method</h2>
            <div className="space-y-2.5">
              {[
                { id: "upi" as const, label: "UPI (GPay, PhonePe, Paytm)", note: "Instant payment" },
                { id: "card" as const, label: "Credit / Debit Card", note: "Visa, Mastercard, RuPay" },
                { id: "cod" as const, label: "Cash / UPI on Delivery", note: "Pay when your bake arrives" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPaymentMethod(opt.id)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-xl border p-4 text-left transition-all",
                    paymentMethod === opt.id
                      ? "border-[#B8823D] bg-[#F3E8D6] ring-2 ring-[#B8823D]/30"
                      : "border-border bg-background hover:border-primary/50"
                  )}
                >
                  <div>
                    <span className="block text-sm font-semibold">{opt.label}</span>
                    <span className="block text-xs text-muted-foreground">{opt.note}</span>
                  </div>
                  {paymentMethod === opt.id && <Check className="h-4 w-4 text-[#B8823D]" />}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4 rounded-2xl border border-border bg-card p-6">
            <h2 className="font-display text-2xl font-medium">Review Your Order</h2>
            <div className="space-y-3 rounded-xl border border-border bg-background p-4 text-sm">
              <div className="flex items-center gap-2 font-medium">
                <Phone className="h-4 w-4 text-primary" />
                <span>
                  {contactName} · {contactPhone || "No phone provided"}
                </span>
              </div>
              <div className="flex items-start gap-2 text-muted-foreground">
                <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <div>
                  {deliveryMethod === "pickup" ? (
                    <span>Bakery Counter Pickup</span>
                  ) : selectedAddress ? (
                    <>
                      <span>
                        {selectedAddress.line1}
                        {selectedAddress.line2 ? `, ${selectedAddress.line2}` : ""}
                        {selectedAddress.landmark ? ` (Near ${selectedAddress.landmark})` : ""}
                      </span>
                      <p>
                        {selectedAddress.city}, {selectedAddress.state} — {selectedAddress.postalCode}
                      </p>
                    </>
                  ) : (
                    <span>No delivery address selected</span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Clock className="h-4 w-4 text-primary" />
                <span>
                  {new Date(deliveryDate).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}{" "}
                  · {deliverySlot}
                </span>
              </div>
              {deliveryNotes && (
                <p className="text-xs italic text-muted-foreground">Note: {deliveryNotes}</p>
              )}
            </div>
          </div>
        )}

        {orderError && (
          <p role="alert" className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
            {orderError}
          </p>
        )}

        <div className="mt-6 flex justify-between">
          {step > 0 ? (
            <Button variant="outline" onClick={() => setStep(step - 1)} disabled={placingOrder}>
              Back
            </Button>
          ) : (
            <div />
          )}
          {step < steps.length - 1 ? (
            <Button
              onClick={() => {
                setOrderError(null);
                if (step === 1 && deliveryMethod === "courier" && !selectedAddressId) {
                  setOrderError("Please select or save a delivery address before continuing.");
                  return;
                }
                setStep(step + 1);
              }}
              className="bg-[#B8823D] hover:bg-[#8F631F] text-white"
            >
              Continue
            </Button>
          ) : (
            <Button
              onClick={handlePlaceOrder}
              disabled={placingOrder}
              className="bg-[#B8823D] hover:bg-[#8F631F] text-white"
            >
              {placingOrder ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Placing Order...
                </>
              ) : (
                "Place Order"
              )}
            </Button>
          )}
        </div>
      </div>

      <aside className="rounded-xl border border-border bg-card p-6 h-fit">
        <h3 className="font-semibold mb-4">Order Summary</h3>
        <ul className="space-y-3 mb-4">
          {cart.items.map((item) => (
            <li key={item.id} className="flex justify-between text-sm">
              <span>
                {item.name} × {item.quantity}
              </span>
              <span className="tabular-nums">
                {formatPrice(item.unitPriceCents * item.quantity)}
              </span>
            </li>
          ))}
        </ul>
        <div className="border-t border-border pt-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatPrice(subtotalCents)}</span>
          </div>
          <div className="flex justify-between">
            <span>Delivery</span>
            <span className="tabular-nums">
              {shippingCents === 0 ? "Free" : formatPrice(shippingCents)}
            </span>
          </div>
          <div className="flex justify-between font-semibold text-base pt-2 border-t border-border">
            <span>Total</span>
            <span className="tabular-nums">{formatPrice(totalCents)}</span>
          </div>
        </div>
      </aside>
    </div>
  );
}
