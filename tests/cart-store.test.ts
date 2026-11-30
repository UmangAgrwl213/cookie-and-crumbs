import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { retryCartRemovals, saveCartAddition, saveCartRemoval } from "../lib/cart-removal";
import { useCartStore } from "../lib/stores/cart";

vi.hoisted(() => {
  const values = new Map<string, string>();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
    },
  });
});

function deleted(itemId: string, cartId = "cart-a") {
  return Response.json({ ok: true, itemId, cartId });
}

describe("cart revisions", () => {
  beforeEach(() => {
    useCartStore.setState({ items: [], cartId: null, revision: 0, pendingRemovals: {} });
  });

  afterEach(() => vi.unstubAllGlobals());

  it("changes when an item is removed so an older snapshot can be rejected", () => {
    useCartStore.getState().addItem({ productId: "cake", name: "Cake", quantity: 1, unitPriceCents: 100 });
    const revisionAtFetch = useCartStore.getState().revision;
    useCartStore.getState().removeItem(useCartStore.getState().items[0].itemId);
    expect(useCartStore.getState().revision).toBeGreaterThan(revisionAtFetch);
    expect(useCartStore.getState().items).toEqual([]);
  });

  it("keeps an unconfirmed removal hidden after reload and retries it for the same cart", async () => {
    const item = { itemId: "server-line", productId: "cake", name: "Cake", quantity: 1, unitPriceCents: 100 };
    const { setCart, removeItem } = useCartStore.getState();
    setCart("cart-a", [item]);
    removeItem(item.itemId);

    const fetch = vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(deleted(item.itemId));
    vi.stubGlobal("fetch", fetch);
    await expect(saveCartRemoval(item.itemId)).rejects.toThrow();

    const persisted = localStorage.getItem("cookie-crumbs-cart")!;
    useCartStore.setState({ pendingRemovals: {} });
    localStorage.setItem("cookie-crumbs-cart", persisted);
    await useCartStore.persist.rehydrate();

    setCart("cart-a", [item]);
    expect(useCartStore.getState().items).toEqual([]);
    await retryCartRemovals("cart-b");
    expect(fetch).toHaveBeenCalledTimes(1);
    await retryCartRemovals("cart-a", [item.itemId]);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(useCartStore.getState().pendingRemovals).toEqual({});
  });

  it("saves every pending deletion before adding a product", async () => {
    const removed = { itemId: "old-cake", productId: "cake", name: "Cake", quantity: 1, unitPriceCents: 100 };
    const otherRemoved = { ...removed, itemId: "old-cookie" };
    const added = { ...removed, itemId: "new-line", productId: "pistachio" };
    const { setCart, removeItem } = useCartStore.getState();
    setCart("cart-a", [removed, otherRemoved]);
    removeItem(removed.itemId);
    removeItem(otherRemoved.itemId);

    let finishDelete!: (response: Response) => void;
    const lastDelete = new Promise<Response>((resolve) => { finishDelete = resolve; });
    const fetch = vi.fn()
      .mockResolvedValueOnce(deleted(removed.itemId))
      .mockReturnValueOnce(lastDelete)
      .mockResolvedValueOnce(Response.json({ cartId: "cart-a", items: [added] }));
    vi.stubGlobal("fetch", fetch);

    const save = saveCartAddition("cart-a", { productId: added.productId, quantity: 1 });
    expect(fetch.mock.calls.map(([, request]) => request.method)).toEqual(["DELETE", "DELETE"]);
    finishDelete(deleted(otherRemoved.itemId));
    await save;

    expect(fetch.mock.calls.map(([, request]) => request.method)).toEqual(["DELETE", "DELETE", "POST"]);
    expect(useCartStore.getState().items).toEqual([added]);
  });

  it("keeps the removal pending when deletion returns HTML or confirms a different cart", async () => {
    const item = { itemId: "old-cake", productId: "cake", name: "Cake", quantity: 1, unitPriceCents: 100 };
    const { setCart, removeItem } = useCartStore.getState();
    setCart("cart-a", [item]);
    removeItem(item.itemId);
    const fetch = vi.fn()
      .mockResolvedValueOnce(new Response("<html>Sign in</html>"))
      .mockResolvedValueOnce(deleted(item.itemId, "cart-b"));
    vi.stubGlobal("fetch", fetch);

    await expect(saveCartRemoval(item.itemId)).rejects.toThrow();
    await expect(saveCartAddition("cart-a", { productId: "pistachio", quantity: 1 })).rejects.toThrow();
    expect(fetch.mock.calls.map(([, request]) => request.method)).toEqual(["DELETE", "DELETE"]);
    expect(fetch.mock.calls[0][1]).toMatchObject({ redirect: "error", headers: { "X-Cart-Id": "cart-a" } });
    expect(useCartStore.getState().pendingRemovals).toEqual({ [item.itemId]: "cart-a" });
    setCart("cart-a", [item]);
    expect(useCartStore.getState().items).toEqual([]);
  });
});
