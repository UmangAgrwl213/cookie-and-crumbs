import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export interface CartItem {
  itemId: string;
  productId: string;
  variantId?: string;
  name: string;
  quantity: number;
  unitPriceCents: number;
  image?: { publicId: string; alt: string };
  config?: Record<string, unknown>;
}

interface CartState {
  items: CartItem[];
  cartId: string | null;
  isOpen: boolean;
  isSyncing: boolean;
  revision: number;
  pendingRemovals: Record<string, string | null>;

  addItem: (item: Omit<CartItem, "itemId">) => void;
  removeItem: (itemId: string) => void;
  assignRemovalCart: (itemId: string, cartId: string) => void;
  confirmRemoval: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  updateConfig: (itemId: string, config: Record<string, unknown>) => void;
  clearCart: () => void;
  setCart: (cartId: string, items: CartItem[]) => void;
  mergeCart: (serverItems: CartItem[]) => void;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  setSyncing: (syncing: boolean) => void;

  subtotalCents: () => number;
  itemCount: () => number;
}

function stableConfig(config: Record<string, unknown> | undefined): string {
  if (!config) return "";
  const entries = Object.entries(config)
    .filter(([, v]) => v !== undefined && v !== "")
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return entries.length === 0 ? "" : JSON.stringify(Object.fromEntries(entries));
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      cartId: null,
      isOpen: false,
      isSyncing: false,
      revision: 0,
      pendingRemovals: {},

      addItem: (item) =>
        set((state) => {
          const existingIndex = state.items.findIndex(
            (i) =>
              i?.productId === item?.productId &&
              (i.variantId ?? null) === (item.variantId ?? null) &&
              stableConfig(i.config) === stableConfig(item.config)
          );
          if (existingIndex >= 0) {
            const newItems = [...state.items];
            newItems[existingIndex] = {
              ...newItems[existingIndex],
              quantity: newItems[existingIndex].quantity + item.quantity,
            };
            return { items: newItems, revision: state.revision + 1 };
          }
          return { items: [...state.items, { ...item, itemId: `item_${Date.now()}` }], revision: state.revision + 1 };
        }),

      removeItem: (itemId) =>
        set((state) => ({
          items: state.items.filter((i) => i.itemId !== itemId),
          revision: state.revision + 1,
          pendingRemovals: itemId.startsWith("item_")
            ? state.pendingRemovals
            : { ...state.pendingRemovals, [itemId]: state.cartId },
        })),

      assignRemovalCart: (itemId, cartId) =>
        set((state) => ({
          pendingRemovals: { ...state.pendingRemovals, [itemId]: cartId },
        })),

      confirmRemoval: (itemId) =>
        set((state) => {
          const pendingRemovals = { ...state.pendingRemovals };
          delete pendingRemovals[itemId];
          return { pendingRemovals, revision: state.revision + 1 };
        }),

      updateQuantity: (itemId, quantity) =>
        set((state) => ({
          revision: state.revision + 1,
          items: state.items.map((i) =>
            i.itemId === itemId ? { ...i, quantity: Math.max(1, quantity) } : i
          ),
        })),

      updateConfig: (itemId, config) =>
        set((state) => ({
          revision: state.revision + 1,
          items: state.items.map((i) => (i.itemId === itemId ? { ...i, config } : i)),
        })),

      clearCart: () => set((state) => ({ items: [], cartId: null, revision: state.revision + 1 })),

      setCart: (cartId, items) =>
        set((state) => ({
          cartId,
          items: items.filter((item) => !Object.hasOwn(state.pendingRemovals, item.itemId)),
        })),

      mergeCart: (serverItems) =>
        set((state) => {
          const merged = [...serverItems];
          for (const localItem of state.items) {
            const exists = merged.some(
              (s) =>
                s?.productId === localItem?.productId &&
                (s.variantId ?? null) === (localItem.variantId ?? null) &&
                stableConfig(s.config) === stableConfig(localItem.config)
            );
            if (!exists) merged.push(localItem);
          }
          return { items: merged };
        }),

      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),
      setSyncing: (isSyncing) => set({ isSyncing }),

      subtotalCents: () => get().items.reduce((sum, i) => sum + i.unitPriceCents * i.quantity, 0),
      itemCount: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
    }),
    {
      name: "cookie-crumbs-cart",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        items: state.items,
        cartId: state.cartId,
        pendingRemovals: state.pendingRemovals,
      }),
    }
  )
);

export function CartProvider({ children }: { children: React.ReactNode }) {
  return children;
}
