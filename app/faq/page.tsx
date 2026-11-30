import { InfoPageShell } from "@/components/molecules/InfoPageShell";

export default function FaqPage() {
  return (
    <InfoPageShell
      eyebrow="Support"
      title="Frequently Asked Questions"
      intro="Everything you need to know about our small-batch bakes, allergens, and delivery windows."
      sections={[
        {
          heading: "How far in advance should I order?",
          body: "Cookies, morning buns, and preserves require 1 day lead time. Celebration cakes require 2–3 days, and custom multi-tier cakes require 3–5 days.",
        },
        {
          heading: "Are all of your bakes 100% eggless?",
          body: "Yes! Cookie & Crumbs is a purely eggless bakery—every cookie, cake, pastry, and preserve is 100% egg-free, and no eggs ever enter our kitchen. Our kitchen does handle wheat, dairy, and tree nuts (including pistachios and almonds).",
        },
        {
          heading: "How should I store my cookies and pastries?",
          body: "Keep cookies in an airtight container at room temperature for up to 3 days, or warm in a 160°C oven for 3 minutes before serving. Cakes keep refrigerated for up to 4 days.",
        },
      ]}
      cta={{ label: "Contact Us", href: "/contact" }}
    />
  );
}
