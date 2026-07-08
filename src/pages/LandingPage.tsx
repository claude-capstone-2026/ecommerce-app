import { useEffect, useMemo, useState } from "react";
import { useInventoryStore } from "../store/inventoryStore";
import { ProductCard } from "../components/ProductCard";

function ProductCardSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="aspect-square w-full bg-slate-200" />
      <div className="space-y-3 p-4">
        <div className="h-3 w-1/3 rounded bg-slate-200" />
        <div className="h-4 w-2/3 rounded bg-slate-200" />
        <div className="h-3 w-full rounded bg-slate-200" />
        <div className="h-9 w-full rounded-lg bg-slate-200" />
      </div>
    </div>
  );
}

export function LandingPage() {
  const products = useInventoryStore((state) => state.products);
  const loading = useInventoryStore((state) => state.loading);
  const error = useInventoryStore((state) => state.error);
  const fetchProducts = useInventoryStore((state) => state.fetchProducts);
  const [activeCategory, setActiveCategory] = useState<string>("All");

  useEffect(() => {
    if (products.length === 0) {
      fetchProducts();
    }
  }, [products.length, fetchProducts]);

  const categories = useMemo(() => {
    const unique = new Set(products.map((p) => p.category ?? "General"));
    return ["All", ...Array.from(unique)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (activeCategory === "All") return products;
    return products.filter((p) => (p.category ?? "General") === activeCategory);
  }, [products, activeCategory]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <section className="mb-10 overflow-hidden rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 px-6 py-12 text-white sm:px-10">
        <h1 className="max-w-xl text-3xl font-bold sm:text-4xl">
          Everything you need, delivered to your door.
        </h1>
        <p className="mt-3 max-w-lg text-brand-100">
          Browse our curated catalog of electronics, apparel, home goods, and more &mdash; all in
          one place.
        </p>
      </section>

      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Couldn&apos;t load products: {error}.{" "}
          <button onClick={() => fetchProducts()} className="font-medium underline">
            Retry
          </button>
        </div>
      )}

      {!loading && products.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                activeCategory === category
                  ? "bg-brand-600 text-white"
                  : "bg-white text-slate-600 border border-slate-300 hover:bg-slate-100"
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {loading
          ? Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} />)
          : filteredProducts.map((product) => <ProductCard key={product.id} product={product} />)}
      </div>
    </div>
  );
}
