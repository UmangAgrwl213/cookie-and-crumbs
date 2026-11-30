import { InfoPageShell } from "@/components/molecules/InfoPageShell";
import { BAKERY_INFO } from "@/lib/bakery-info";

export default function LocationsPage() {
  return (
    <InfoPageShell
      eyebrow="Visit Us"
      title="Bakery Locations"
      intro="Stop by for 100% eggless warm cookies straight from the deck oven, laminated morning buns, and espresso."
      sections={[
        {
          heading: `Flagship Bakehouse — ${BAKERY_INFO.addressLine1}`,
          body: `${BAKERY_INFO.fullAddress}. Hours: ${BAKERY_INFO.hours}. Phone: ${BAKERY_INFO.phone}.`,
        },
        {
          heading: "Pickup & Local Courier",
          body: `Order online for same-day local courier or counter pickup at ${BAKERY_INFO.fullAddress}.`,
        },
      ]}
      cta={{ label: "Get Directions / Contact", href: "/contact" }}
    />
  );
}
