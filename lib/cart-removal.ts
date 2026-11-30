import { type CartItem, useCartStore } from "./stores/cart";

type CartSnapshot = { cartId: string; items: CartItem[] };

export async function fetchCartSnapshot(signal?: AbortSignal): Promise<CartSnapshot> {
  const response = await fetch("/api/v1/cart", {
    cache: "no-store",
    redirect: "error",
    signal,
  });
  if (!response.ok) throw new Error("Could not load cart");
  return response.json();
}

export async function saveCartRemoval(itemId: string) {
  const { pendingRemovals } = useCartStore.getState();
  const cartId = pendingRemovals[itemId];
  if (!cartId) throw new Error("The cart must sync before this removal can be saved.");

  const response = await fetch(`/api/v1/cart/items/${encodeURIComponent(itemId)}`, {
    method: "DELETE",
    headers: { "X-Cart-Id": cartId },
    keepalive: true,
    redirect: "error",
  });
  if (!response.ok) throw new Error("Could not save cart removal");
  const confirmation = await response.json();
  if (confirmation?.ok !== true || confirmation.cartId !== cartId || confirmation.itemId !== itemId) {
    throw new Error("Could not confirm cart removal");
  }
  useCartStore.getState().confirmRemoval(itemId);
}

export async function retryCartRemovals(cartId: string | null, serverItemIds: string[] = []) {
  if (!cartId) return;

  const { pendingRemovals, assignRemovalCart } = useCartStore.getState();
  const matchingRemovals = Object.entries(pendingRemovals).filter(([itemId, pendingCartId]) =>
    pendingCartId === cartId || (pendingCartId === null && serverItemIds.includes(itemId))
  );
  await Promise.all(
    matchingRemovals.map(([itemId, pendingCartId]) => {
      if (pendingCartId === null) assignRemovalCart(itemId, cartId);
      return saveCartRemoval(itemId);
    }),
  );
}

export async function saveCartAddition(
  cartId: string | null,
  item: Pick<CartItem, "productId" | "variantId" | "quantity" | "config">,
) {
  if (Object.values(useCartStore.getState().pendingRemovals).includes(null)) {
    const current = await fetchCartSnapshot();
    await retryCartRemovals(current.cartId, current.items.map((line) => line.itemId));
  } else {
    await retryCartRemovals(cartId);
  }
  const response = await fetch("/api/v1/cart", {
    method: "POST",
    redirect: "error",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(item),
  });
  if (!response.ok) throw new Error("We could not sync that to your cart.");

  const data: CartSnapshot = await response.json();
  useCartStore.getState().setCart(data.cartId, data.items);
}
