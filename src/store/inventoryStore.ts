import { create } from "zustand";
import type { Product } from "../types";
import { apiFetch } from "../utils/api";
import { generatePlaceholderImage } from "../utils/placeholderImage";

interface ProductResponse {
  id: number;
  name: string;
  description: string;
  price: number;
  imageUrl: string | null;
  stock: number;
  category: string | null;
}

interface InventoryState {
  products: Product[];
  loading: boolean;
  error: string | null;
  fetchProducts: () => Promise<void>;
  getProduct: (id: number) => Product | undefined;
}

function toProduct(response: ProductResponse): Product {
  return {
    id: response.id,
    name: response.name,
    description: response.description,
    price: response.price,
    category: response.category,
    stock: response.stock,
    image: response.imageUrl || generatePlaceholderImage(String(response.id), response.name),
  };
}

export const useInventoryStore = create<InventoryState>()((set, get) => ({
  products: [],
  loading: false,
  error: null,

  fetchProducts: async () => {
    set({ loading: true, error: null });
    try {
      const response = await apiFetch<ProductResponse[]>("/api/products");
      set({ products: response.map(toProduct), loading: false });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : "Failed to load products", loading: false });
    }
  },

  getProduct: (id) => get().products.find((p) => p.id === id),
}));
