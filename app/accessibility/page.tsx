import { InfoPageShell } from "@/components/molecules/InfoPageShell";

export default function AccessibilityPage() {
  return (
    <InfoPageShell
      eyebrow="Legal"
      title="Accessibility Statement"
      intro="Cookie & Crumbs is committed to making our online bakery accessible to everyone."
      sections={[
        {
          heading: "Our Commitment",
          body: "We aim to conform to WCAG 2.1 AA standards across keyboard navigation, color contrast, and screen-reader labels. If you encounter any barrier, please email hello@cookieandcrumbs.com.",
        },
      ]}
      cta={{ label: "Report an Issue", href: "/contact" }}
    />
  );
}
