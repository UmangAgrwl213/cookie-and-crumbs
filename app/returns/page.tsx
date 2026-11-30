import { InfoPageShell } from "@/components/molecules/InfoPageShell";
import { BAKERY_INFO } from "@/lib/bakery-info";

export default function ReturnsPage() {
  return (
    <InfoPageShell
      eyebrow="Support"
      title="Freshness Guarantee & Returns"
      intro="We stand behind every bake that leaves our ovens."
      sections={[
        {
          heading: "Damaged or Incorrect Orders",
          body: `If your order arrives damaged in transit or isn't what you ordered, send a photo to ${BAKERY_INFO.email} within 24 hours of delivery and we will remake or refund it promptly.`,
        },
        {
          heading: "Cancellations & Rescheduling",
          body: "Standard orders can be rescheduled or cancelled up to 24 hours before the scheduled bake date. Custom cakes require 72 hours notice.",
        },
      ]}
      cta={{ label: "Contact Support", href: "/contact" }}
    />
  );
}
