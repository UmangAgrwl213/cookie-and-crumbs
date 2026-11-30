import { InfoPageShell } from "@/components/molecules/InfoPageShell";

export default function WholesalePage() {
  return (
    <InfoPageShell
      eyebrow="Company"
      title="Wholesale & Café Partners"
      intro="Partner with Cookie & Crumbs for daily pastry deliveries to your café, restaurant, or office."
      sections={[
        {
          heading: "Morning Pastry Program",
          body: "We deliver laminated morning buns, preserve danishes, and cookies before 7:30 AM Tuesday through Saturday.",
        },
        {
          heading: "Corporate & Event Gifting",
          body: "Custom-branded keepsake gift boxes available for client appreciation, team milestones, and conferences.",
        },
      ]}
      cta={{ label: "Inquire About Wholesale", href: "/contact" }}
    />
  );
}
