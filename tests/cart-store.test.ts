import { beforeEach, describe, expect, it } from "vitest";
import { useCartStore } from "../lib/stores/cart";

describe("cart revisions", () => {
  beforeEach(() => {
    useCartStore.setState({ items: [], cartId: null, revision: 0 });
  });

  it("changes when an item is removed so an older snapshot can be rejected", () => {
    useCartStore.getState().addItem({ productId: "cake", name: "Cake", quantity: 1, unitPriceCents: 100 });
    const revisionAtFetch = useCartStore.getState().revision;
    useCartStore.getState().removeItem(useCartStore.getState().items[0].itemId);
    expect(useCartStore.getState().revision).toBeGreaterThan(revisionAtFetch);
    expect(useCartStore.getState().items).toEqual([]);
  });
});
