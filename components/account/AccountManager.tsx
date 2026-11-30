"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Loader2, MapPin, Plus, ShoppingBag, Star, Trash2, User } from "lucide-react";
import { UserButton } from "@clerk/nextjs";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { ADDRESS_TYPES, INDIAN_STATES } from "@/lib/india";
import { cn, formatPrice } from "@/lib/utils";

export interface AccountAddress {
  id: string;
  name: string;
  phone: string | null;
  addressType: string;
  line1: string;
  line2: string | null;
  landmark: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  deliveryInstructions: string | null;
  isDefault: boolean;
}

export interface AccountOrder {
  id: string;
  orderNumber: string;
  status: string;
  totalCents: number;
  createdAt: string;
}

export interface AccountUser {
  id: string;
  email: string;
  name: string | null;
  phone: string | null;
  dietaryPreferences: string[];
  marketingOptIn: boolean;
  defaultAddressId: string | null;
  addresses: AccountAddress[];
  orders: AccountOrder[];
}

interface AccountManagerProps {
  user: AccountUser | null;
  clerkEnabled: boolean;
}

const DIETARY_OPTIONS = ["Nut-Free", "Gluten-Friendly", "Low Sugar", "Vegan Options"];

export function AccountManager({ user, clerkEnabled }: AccountManagerProps) {
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [dietary, setDietary] = useState<string[]>(user?.dietaryPreferences ?? []);
  const [marketingOptIn, setMarketingOptIn] = useState(user?.marketingOptIn ?? false);
  const [savingProfile, setSavingProfile] = useState(false);

  const [addresses, setAddresses] = useState<AccountAddress[]>(user?.addresses ?? []);
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [addrForm, setAddrForm] = useState({
    name: user?.name ?? "",
    phone: user?.phone ?? "",
    addressType: "Home" as "Home" | "Work" | "Other",
    line1: "",
    line2: "",
    landmark: "",
    city: "",
    state: "Maharashtra",
    postalCode: "",
    country: "IN",
    deliveryInstructions: "",
    isDefault: false,
  });
  const [savingAddr, setSavingAddr] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const toggleDietary = (item: string) => {
    setDietary((prev) =>
      prev.includes(item) ? prev.filter((d) => d !== item) : [...prev, item]
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/v1/users/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          dietaryPreferences: dietary,
          marketingOptIn,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Failed to update profile.");
      setFeedback({ type: "success", text: "Profile preferences saved." });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Could not save profile.",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingAddr(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/v1/users/me/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(addrForm),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Failed to save address.");

      const created: AccountAddress = json.address;
      setAddresses((prev) => {
        const base = created.isDefault ? prev.map((a) => ({ ...a, isDefault: false })) : prev;
        return [created, ...base];
      });
      setAddrForm({
        name: name || "",
        phone: phone || "",
        addressType: "Home",
        line1: "",
        line2: "",
        landmark: "",
        city: "",
        state: "Maharashtra",
        postalCode: "",
        country: "IN",
        deliveryInstructions: "",
        isDefault: false,
      });
      setShowAddAddress(false);
      setFeedback({ type: "success", text: "Delivery address added." });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Could not add address.",
      });
    } finally {
      setSavingAddr(false);
    }
  };

  const handleSetDefault = async (addressId: string) => {
    setAddresses((prev) => prev.map((a) => ({ ...a, isDefault: a.id === addressId })));
    await fetch("/api/v1/users/me/addresses", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ addressId }),
    });
  };

  const handleDeleteAddress = async (addressId: string) => {
    const res = await fetch(`/api/v1/users/me/addresses?id=${encodeURIComponent(addressId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setAddresses((prev) => prev.filter((a) => a.id !== addressId));
    }
  };

  return (
    <div className="container-tight py-12">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-1">
            Customer Account
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-medium">
            {user?.name ? `Welcome back, ${user.name}` : "Your Account"}
          </h1>
          {user?.email && <p className="mt-1 text-sm text-muted-foreground">{user.email}</p>}
        </div>

        {clerkEnabled ? (
          <UserButton />
        ) : (
          <Button asChild variant="outline">
            <Link href="/sign-in">Sign In Setup</Link>
          </Button>
        )}
      </div>

      {!clerkEnabled && (
        <div className="mb-8 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
          <strong>Clerk Authentication not configured yet:</strong> Add your real{" "}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
            NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
          </code>{" "}
          and{" "}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
            CLERK_SECRET_KEY
          </code>{" "}
          in <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">.env.local</code>{" "}
          and enable Google in Clerk&rsquo;s Social Connections to activate customer login &amp; DB
          sync.
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className={cn(
            "mb-6 rounded-lg border px-4 py-3 text-sm",
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-destructive/30 bg-destructive/10 text-destructive"
          )}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-6 shadow-xs">
          <div className="flex items-center gap-2 mb-5">
            <User className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2 className="font-display text-xl font-medium">Profile &amp; Preferences</h2>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5" htmlFor="acct-name">
                Full Name
              </label>
              <Input
                id="acct-name"
                value={name}
                disabled={!user}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5" htmlFor="acct-phone">
                Mobile Number (+91)
              </label>
              <Input
                id="acct-phone"
                type="tel"
                value={phone}
                disabled={!user}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 9876543210"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Used for delivery rider coordination and order updates.
              </p>
            </div>

            <div>
              <span className="block text-sm font-medium mb-2">
                Dietary Preferences (All bakes are 100% eggless)
              </span>
              <div className="flex flex-wrap gap-2">
                {DIETARY_OPTIONS.map((opt) => {
                  const active = dietary.includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={!user}
                      onClick={() => toggleDietary(opt)}
                      className={cn(
                        "rounded-full border px-3.5 py-1 text-xs font-medium transition-colors",
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background hover:border-primary/60"
                      )}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                disabled={!user}
                checked={marketingOptIn}
                onChange={(e) => setMarketingOptIn(e.target.checked)}
                className="h-4 w-4 rounded border-input"
              />
              Send me seasonal menu drops and weekend bake alerts
            </label>

            <div>
              <Button type="submit" disabled={!user || savingProfile}>
                {savingProfile ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4 mr-2" />
                    Save Profile
                  </>
                )}
              </Button>
            </div>
          </form>
        </section>

        <section className="rounded-2xl border border-border bg-card p-6 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-primary" aria-hidden="true" />
              <h2 className="font-display text-xl font-medium">Saved Addresses</h2>
            </div>
            {user && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setShowAddAddress((v) => !v)}
              >
                <Plus className="w-4 h-4 mr-1" />
                Add Address
              </Button>
            )}
          </div>

          {showAddAddress && (
            <form
              onSubmit={handleAddAddress}
              className="mb-5 space-y-3 rounded-xl border border-border bg-background p-4"
            >
              <div className="flex gap-2">
                {ADDRESS_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setAddrForm((p) => ({ ...p, addressType: type }))}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                      addrForm.addressType === type
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card hover:border-primary/60"
                    )}
                  >
                    {type}
                  </button>
                ))}
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <Input
                  required
                  placeholder="Recipient Name *"
                  value={addrForm.name}
                  onChange={(e) => setAddrForm((p) => ({ ...p, name: e.target.value }))}
                />
                <Input
                  required
                  type="tel"
                  placeholder="Mobile (+91 9876543210) *"
                  value={addrForm.phone}
                  onChange={(e) => setAddrForm((p) => ({ ...p, phone: e.target.value }))}
                />
              </div>

              <Input
                required
                placeholder="Flat / House No. / Building *"
                value={addrForm.line1}
                onChange={(e) => setAddrForm((p) => ({ ...p, line1: e.target.value }))}
              />
              <Input
                placeholder="Area / Street / Sector"
                value={addrForm.line2}
                onChange={(e) => setAddrForm((p) => ({ ...p, line2: e.target.value }))}
              />
              <Input
                placeholder="Nearby Landmark (e.g. Near Metro Gate 2)"
                value={addrForm.landmark}
                onChange={(e) => setAddrForm((p) => ({ ...p, landmark: e.target.value }))}
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <Input
                  required
                  placeholder="City *"
                  value={addrForm.city}
                  onChange={(e) => setAddrForm((p) => ({ ...p, city: e.target.value }))}
                />
                <select
                  required
                  value={addrForm.state}
                  onChange={(e) => setAddrForm((p) => ({ ...p, state: e.target.value }))}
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
                  value={addrForm.postalCode}
                  onChange={(e) => setAddrForm((p) => ({ ...p, postalCode: e.target.value }))}
                />
              </div>
              <Input
                placeholder="Delivery instructions (e.g. Leave with security, ring bell once)"
                value={addrForm.deliveryInstructions}
                onChange={(e) =>
                  setAddrForm((p) => ({ ...p, deliveryInstructions: e.target.value }))
                }
              />
              <div className="flex justify-end gap-2">
                <Button type="button" size="sm" variant="ghost" onClick={() => setShowAddAddress(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={savingAddr}>
                  {savingAddr ? "Saving..." : "Save Address"}
                </Button>
              </div>
            </form>
          )}

          {addresses.length === 0 ? (
            <p className="text-sm text-muted-foreground">No saved delivery addresses yet.</p>
          ) : (
            <div className="space-y-3">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-border bg-background p-4"
                >
                  <div className="text-sm">
                    <div className="flex flex-wrap items-center gap-2 font-medium">
                      <span>{addr.name}</span>
                      <span className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground">
                        {addr.addressType}
                      </span>
                      {addr.isDefault && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                          <Star className="h-3 w-3 fill-primary" />
                          Default
                        </span>
                      )}
                    </div>
                    {addr.phone && (
                      <p className="text-xs font-medium text-foreground/80 mt-0.5">{addr.phone}</p>
                    )}
                    <p className="text-muted-foreground mt-1">
                      {addr.line1}
                      {addr.line2 ? `, ${addr.line2}` : ""}
                    </p>
                    {addr.landmark && (
                      <p className="text-xs text-muted-foreground">Landmark: {addr.landmark}</p>
                    )}
                    <p className="text-muted-foreground">
                      {addr.city}, {addr.state} — {addr.postalCode}, India
                    </p>
                    {addr.deliveryInstructions && (
                      <p className="text-xs text-muted-foreground mt-1 italic">
                        Note: {addr.deliveryInstructions}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    {!addr.isDefault && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleSetDefault(addr.id)}
                        className="text-xs"
                      >
                        Set Default
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDeleteAddress(addr.id)}
                      className="text-destructive hover:text-destructive"
                      aria-label="Delete address"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="mt-8 rounded-2xl border border-border bg-card p-6 shadow-xs">
        <div className="flex items-center gap-2 mb-5">
          <ShoppingBag className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2 className="font-display text-xl font-medium">Order History</h2>
        </div>

        {!user || user.orders.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            You haven&rsquo;t placed any orders yet.{" "}
            <Link href="/category/all" className="text-primary underline underline-offset-4">
              Explore the menu
            </Link>
          </p>
        ) : (
          <div className="space-y-3">
            {user.orders.map((order) => (
              <div
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background p-4"
              >
                <div>
                  <span className="font-medium">Order {order.orderNumber}</span>
                  <p className="text-xs text-muted-foreground">
                    {new Date(order.createdAt).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    {order.status}
                  </span>
                  <span className="font-semibold tabular-nums">
                    {formatPrice(order.totalCents)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
