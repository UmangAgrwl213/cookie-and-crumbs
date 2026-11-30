import { InfoPageShell } from "@/components/molecules/InfoPageShell";

export default function TermsPage() {
  return (
    <InfoPageShell
      eyebrow="Legal"
      title="Terms of Service"
      intro="Terms governing orders, custom cake deposits, and use of Cookie & Crumbs."
      sections={[
        {
          heading: "Orders & Lead Times",
          body: "All products are baked to order. Selected delivery or pickup dates are subject to kitchen capacity and minimum lead times.",
        },
        {
          heading: "Pricing & Availability",
          body: "Menu prices and seasonal offerings may change based on ingredient availability.",
        },
      ]}
    />
  );
}
