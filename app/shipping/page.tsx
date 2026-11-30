import { InfoPageShell } from "@/components/molecules/InfoPageShell";

export default function ShippingPage() {
  return (
    <InfoPageShell
      eyebrow="Support"
      title="Shipping & Delivery"
      intro="Freshness comes first. Every order is baked the morning of dispatch or pickup."
      sections={[
        {
          heading: "Local Courier Delivery",
          body: "Same-day local courier is available Tuesday–Saturday for orders placed before the daily cutoff. Free local delivery on orders over ₹999.",
        },
        {
          heading: "Nationwide Cookie & Preserve Boxes",
          body: "Cookies, preserves, and keepsake gift boxes ship via 2-day express in insulated packaging so they arrive ready to enjoy.",
        },
        {
          heading: "Bakery Pickup",
          body: "Pick up fresh from our kitchen counter at 12 Bakers Lane during open hours—no shipping fee and your order is held until closing.",
        },
      ]}
      cta={{ label: "Explore Menu", href: "/category/all" }}
    />
  );
}
