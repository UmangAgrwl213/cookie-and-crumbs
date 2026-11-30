import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { syncCurrentUser } from "@/lib/services/user";
import { CheckoutStepper } from "@/components/molecules/CheckoutStepper";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const user = await syncCurrentUser().catch(() => null);
  if (!user) redirect("/sign-in");

  const cart = await prisma.cart.findUnique({
    where: { userId: user.id },
    include: { items: { include: { product: true, variant: true } } },
  });

  if (!cart || cart.items.length === 0) redirect("/category/all");

  const checkoutCart = {
    id: cart.id,
    items: cart.items.map((item) => ({
      id: item.id,
      name: item.product.name,
      quantity: item.quantity,
      unitPriceCents: item.variant?.priceCents ?? item.product.basePriceCents,
    })),
  };

  return (
    <div className="container-tight py-8">
      <h1 className="font-display text-3xl font-medium mb-8">Checkout</h1>
      <CheckoutStepper
        steps={["Contact", "Delivery", "Payment", "Review"]}
        currentStep={0}
        completedSteps={[]}
        cart={checkoutCart}
        user={{
          name: user.name ?? "",
          email: user.email,
          phone: user.phone ?? "",
        }}
        addresses={user.addresses}
      />
    </div>
  );
}
