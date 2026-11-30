import { InfoPageShell } from "@/components/molecules/InfoPageShell";

export default function CookiesPolicyPage() {
  return (
    <InfoPageShell
      eyebrow="Legal"
      title="Cookie Policy"
      intro="Cookie & Crumbs uses essential browser cookies (plus the edible kind)."
      sections={[
        {
          heading: "Essential Cookies",
          body: "We use essential session cookies to keep items in your shopping cart and maintain your signed-in session.",
        },
      ]}
    />
  );
}
