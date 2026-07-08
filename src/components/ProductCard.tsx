import { useState } from "react";
import type { Product } from "../types";
import { formatCurrency } from "../utils/format";
import { useCartStore } from "../store/cartStore";
import { Button } from "./Button";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const addToCart = useCartStore((state) => state.addToCart);
  const [status, setStatus] = useState<"idle" | "adding" | "added">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const outOfStock = product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock <= 5;

  async function handleAddToCart() {
    setStatus("adding");
    setErrorMessage(null);
    const result = await addToCart(product);
    if (result.ok) {
      setStatus("added");
      window.setTimeout(() => setStatus("idle"), 1200);
    } else {
      setStatus("idle");
      setErrorMessage(result.error ?? "Could not add item to cart");
      window.setTimeout(() => setErrorMessage(null), 2500);
    }
  }

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      <div className="relative aspect-square w-full overflow-hidden bg-slate-100">
        <img
          src={product.image}
          alt={product.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {outOfStock && (
          <span className="absolute left-2 top-2 rounded-full bg-slate-900/80 px-2 py-1 text-xs font-medium text-white">
            Out of stock
          </span>
        )}
        {!outOfStock && lowStock && (
          <span className="absolute left-2 top-2 rounded-full bg-amber-500 px-2 py-1 text-xs font-medium text-white">
            Only {product.stock} left
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <span className="text-xs font-medium uppercase tracking-wide text-brand-600">
          {product.category ?? "General"}
        </span>
        <h3 className="text-sm font-semibold text-slate-900">{product.name}</h3>
        <p className="line-clamp-2 flex-1 text-sm text-slate-500">{product.description}</p>

        <div className="mt-2 flex items-center justify-between">
          <span className="text-lg font-bold text-slate-900">{formatCurrency(product.price)}</span>
          <span className="text-xs text-slate-400">{product.stock} in stock</span>
        </div>

        {errorMessage && <p className="text-xs font-medium text-red-600">{errorMessage}</p>}

        <Button
          onClick={handleAddToCart}
          disabled={outOfStock || status === "adding"}
          fullWidth
          variant={status === "added" ? "secondary" : "primary"}
        >
          {outOfStock
            ? "Out of stock"
            : status === "adding"
              ? "Adding…"
              : status === "added"
                ? "Added ✓"
                : "Add to Cart"}
        </Button>
      </div>
    </div>
  );
}
