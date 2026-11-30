"use client";

import { useEffect, useRef } from "react";
import { useAuth } from "@clerk/nextjs";
import { useCartStore } from "@/lib/stores/cart";

/**
 * CartSync – runs once on initial mount (and when auth state changes) to hydrate
 * the zustand cart store from the server DB, replacing any stale localStorage
 * items. If the cart is currently syncing (user is adding an item), the fetch
 * is skipped to avoid overwriting the in-flight optimistic update.
 */
export function CartSync() {
  const { isLoaded, isSignedIn } = useAuth();
  const setCart = useCartStore((s) => s.setCart);
  const clearCart = useCartStore((s) => s.clearCart);
  const prevSignedIn = useRef<boolean | null>(null);
  // Generation counter — incremented on each sync attempt; stale callbacks are ignored
  const generationRef = useRef(0);

  useEffect(() => {
    if (!isLoaded) return;

    // If user just signed out, clear local cart
    if (prevSignedIn.current === true && !isSignedIn) {
      clearCart();
      prevSignedIn.current = false;
      return;
    }
    prevSignedIn.current = isSignedIn ?? false;

    // Only sync when signed in (guests keep localStorage items)
    if (!isSignedIn) return;

    const generation = ++generationRef.current;
    const revision = useCartStore.getState().revision;

    const controller = new AbortController();
    fetch("/api/v1/cart", { signal: controller.signal })
      .then((r) => r.json())
      .then((data: { cartId: string | null; items: Parameters<typeof setCart>[1] }) => {
        // Ignore stale responses (a newer sync was triggered)
        if (generation !== generationRef.current || revision !== useCartStore.getState().revision || useCartStore.getState().isSyncing) return;
        if (data.cartId) {
          setCart(data.cartId, data.items);
        }
      })
      .catch(() => undefined); // silently ignore network errors / aborts

    return () => controller.abort();
  }, [isLoaded, isSignedIn, setCart, clearCart]);

  return null;
}
