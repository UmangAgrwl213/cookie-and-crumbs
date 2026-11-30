import { InfoPageShell } from "@/components/molecules/InfoPageShell";

export default function PressPage() {
  return (
    <InfoPageShell
      eyebrow="Company"
      title="Press & Media"
      intro="Stories, seasonal features, and media inquiries for Cookie & Crumbs."
      sections={[
        {
          heading: "Media Kit & Interviews",
          body: "For high-resolution photography, tasting boxes, or interviews with our head pastry chef, reach out to hello@cookieandcrumbs.com.",
        },
      ]}
      cta={{ label: "Contact Press Team", href: "/contact" }}
    />
  );
}
