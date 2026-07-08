import { create } from "zustand";
import type { CartItem, Product } from "../types";
import { apiFetch, ApiError } from "../utils/api";
import { useInventoryStore } from "./inventoryStore";
import { generatePlaceholderImage } from "../utils/placeholderImage";

interface CartItemResponse {
  id: number;
  productId: number;
  name: string;
  price: number;
  imageUrl: string | null;
  quantity: number;
  availableStock: number;
}

interface MutationResult {
  ok: boolean;
  error?: string;
}

interface CartState {
  items: CartItem[];
  loading: boolean;
  error: string | null;
  fetchCart: () => Promise<void>;
  addToCart: (product: Product) => Promise<MutationResult>;
  updateQuantity: (cartItemId: number, quantity: number) => Promise<MutationResult>;
  removeItem: (cartItemId: number) => Promise<MutationResult>;
  clearLocal: () => void;
  totalItems: () => number;
  subtotal: () => number;
}

function toCartItem(response: CartItemResponse): CartItem {
  return {
    id: response.id,
    productId: response.productId,
    name: response.name,
    price: response.price,
    quantity: response.quantity,
    availableStock: response.availableStock,
    image: response.imageUrl || generatePlaceholderImage(String(response.productId), response.name),
  };
}

async function refreshAfterMutation(get: () => CartState) {
  await Promise.all([get().fetchCart(), useInventoryStore.getState().fetchProducts()]);
}

function errorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) return err.message;
  return fallback;
}

export const useCartStore = create<CartState>()((set, get) => ({
  items: [],
  loading: false,
  error: null,

  fetchCart: async () => {
    set({ loading: true, error: null });
    try {
      const response = await apiFetch<CartItemResponse[]>("/api/cart");
      set({ items: response.map(toCartItem), loading: false });
    } catch (err) {
      set({ error: errorMessage(err, "Failed to load cart"), loading: false });
    }
  },

  addToCart: async (product) => {
    try {
      await apiFetch("/api/cart", {
        method: "POST",
        body: JSON.stringify({ productId: product.id, quantity: 1 }),
      });
      await refreshAfterMutation(get);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errorMessage(err, "Could not add item to cart") };
    }
  },

  updateQuantity: async (cartItemId, quantity) => {
    try {
      await apiFetch(`/api/cart/${cartItemId}`, {
        method: "PUT",
        body: JSON.stringify({ quantity }),
      });
      await refreshAfterMutation(get);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errorMessage(err, "Could not update quantity") };
    }
  },

  removeItem: async (cartItemId) => {
    try {
      await apiFetch(`/api/cart/${cartItemId}`, { method: "DELETE" });
      await refreshAfterMutation(get);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errorMessage(err, "Could not remove item") };
    }
  },

  clearLocal: () => set({ items: [] }),

  totalItems: () => get().items.reduce((sum, i) => sum + i.quantity, 0),

  subtotal: () => get().items.reduce((sum, i) => sum + i.price * i.quantity, 0),
}));
