"use client";

import { useEffect, useRef } from "react";
import { useAuth } from "@clerk/nextjs";
import { retryCartRemovals } from "@/lib/cart-removal";
import { type CartItem, useCartStore } from "@/lib/stores/cart";

export function AuthenticatedCartSync() {
  const { isLoaded, userId } = useAuth();
  return <CartSync isLoaded={isLoaded} ownerId={userId ?? null} />;
}

export function CartSync({ isLoaded = true, ownerId = null }: {
  isLoaded?: boolean;
  ownerId?: string | null;
}) {
  const previousOwner = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    if (!isLoaded) return;

    if (previousOwner.current !== undefined && previousOwner.current !== ownerId) {
      useCartStore.getState().clearCart();
    }
    previousOwner.current = ownerId;

    const controller = new AbortController();
    let ownsSync = false;
    const sync = async () => {
      const { revision, isSyncing } = useCartStore.getState();
      if (isSyncing) return;

      ownsSync = true;
      useCartStore.getState().setSyncing(true);
      try {
        const response = await fetch("/api/v1/cart", { signal: controller.signal });
        if (!response.ok) return;
        const data: { cartId: string; items: CartItem[] } = await response.json();
        const state = useCartStore.getState();
        if (controller.signal.aborted || state.revision !== revision) return;

        state.setCart(data.cartId, data.items);
        await retryCartRemovals(data.cartId, data.items.map((item) => item.itemId));
      } catch {
        // Keep pending removals for the next sync when the connection returns.
      } finally {
        if (ownsSync) {
          ownsSync = false;
          useCartStore.getState().setSyncing(false);
        }
      }
    };

    void sync();
    window.addEventListener("online", sync);
    return () => {
      controller.abort();
      if (ownsSync) {
        ownsSync = false;
        useCartStore.getState().setSyncing(false);
      }
      window.removeEventListener("online", sync);
    };
  }, [isLoaded, ownerId]);

  return null;
}
