import { InfoPageShell } from "@/components/molecules/InfoPageShell";
import { BAKERY_INFO } from "@/lib/bakery-info";

export default function PrivacyPage() {
  return (
    <InfoPageShell
      eyebrow="Legal"
      title="Privacy Policy"
      intro="How Cookie & Crumbs collects, uses, and protects your personal information."
      sections={[
        {
          heading: "Information We Collect",
          body: "We collect only the details needed to fulfill your bakery orders, process payments securely via Stripe, and send order updates.",
        },
        {
          heading: "Your Choices",
          body: `You may request access to or deletion of your account data at any time by contacting ${BAKERY_INFO.email}.`,
        },
      ]}
    />
  );
}
