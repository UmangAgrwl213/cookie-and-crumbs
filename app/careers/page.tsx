import { InfoPageShell } from "@/components/molecules/InfoPageShell";

export default function CareersPage() {
  return (
    <InfoPageShell
      eyebrow="Company"
      title="Careers at Cookie & Crumbs"
      intro="We're always glad to meet thoughtful bakers, pastry cooks, and hospitality-minded counter staff."
      sections={[
        {
          heading: "Morning Baker & Lamination Lead",
          body: "Full-time early morning shift crafting sourdough-leavened laminated doughs, morning buns, and seasonal danishes.",
        },
        {
          heading: "Counter & Packaging Associate",
          body: "Part-time and full-time roles greeting guests, pulling espresso, and packing keepsake gift boxes with care.",
        },
      ]}
      cta={{ label: "Send Your Resume", href: "/contact" }}
    />
  );
}
