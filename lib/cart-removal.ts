import { type CartItem, useCartStore } from "./stores/cart";

export async function saveCartRemoval(itemId: string) {
  const response = await fetch(`/api/v1/cart/items/${encodeURIComponent(itemId)}`, {
    method: "DELETE",
    keepalive: true,
  });
  if (!response.ok) throw new Error("Could not save cart removal");
  useCartStore.getState().confirmRemoval(itemId);
}

export async function retryCartRemovals(cartId: string | null, serverItemIds: string[] = []) {
  const { pendingRemovals } = useCartStore.getState();
  await Promise.all(
    Object.entries(pendingRemovals)
      .filter(([itemId, pendingCartId]) =>
        (cartId !== null && pendingCartId === cartId) || serverItemIds.includes(itemId)
      )
      .map(([itemId]) => saveCartRemoval(itemId)),
  );
}

export async function saveCartAddition(
  cartId: string | null,
  item: Pick<CartItem, "productId" | "variantId" | "quantity" | "config">,
) {
  await retryCartRemovals(cartId);
  const response = await fetch("/api/v1/cart", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(item),
  });
  if (!response.ok) throw new Error("We could not sync that to your cart.");

  const data: { cartId: string; items: CartItem[] } = await response.json();
  useCartStore.getState().setCart(data.cartId, data.items);
}
